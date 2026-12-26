/**
 * 責務: 段取りの間に金貨が弓兵に換わる見せ方（まだ見せていない分を戻して作る金貨と弓兵の表示の数、玉を待たない換わりの残りの記録、増えた合図の「+N」の印）。
 * 時計は持たず、時刻は引数で受ける。表示の数は別に持たず、ルール層の値から毎回作る。描画せず、ゲームの状態に触れない。
 */

import { ANIM_TIMING } from './animConfig.js';
import { createGaugeCount, sampleGaugeCount, gaugeCountEnd } from './gaugeCount.js';

/** @type {string} 換わりの残りの数え上げに付ける識別子（ゲージではない）。 */
const EXCHANGE_ID = 'bowmen';

/**
 * 金貨の玉が着くのを待っている換わりの人数。
 * @param {number} coins ルール層の金貨から、まだ着いていない金貨を引いた値（換わる分が飛んでいる間は負）
 * @param {number} per 弓兵1人に換える金貨の量（1 以上）
 * @returns {number} 人数（0 以上の整数）
 */
function awaitedBowmen(coins, per) {
  return Math.ceil(Math.max(0, -coins) / per);
}

/**
 * 金貨が換わる見せ方の記録。
 */
export class EnlistShow {
  /** 記録が空の状態で作る。 */
  constructor() {
    /** @type {import('./gaugeCount.js').GaugeCount[]} 玉を待たない換わり（0 から人数まで、見せた人数を数え上げる） */
    this.exchanges = [];
    /** @type {{amount: number, at: number}[]} 「+N」の印（増えた人数・出る時刻） */
    this.marks = [];
  }

  /**
   * 玉を待たない換わり（控えに置いた・別の英雄が離れた・ターンの頭）を足す。何人でも `enlistMs` で見せ終わる。
   * @param {number} count 見せる人数（1 以上）
   * @param {number} start 換わり始める時刻（ms）
   * @returns {number} 見せ終わる時刻（ms）
   */
  addExchange(count, start) {
    const exchange = createGaugeCount({ gauge: EXCHANGE_ID, from: 0, to: count, delay: start, duration: ANIM_TIMING.enlistMs });
    this.exchanges.push(exchange);
    return gaugeCountEnd(exchange);
  }

  /**
   * 操作で換わった人数のうち、金貨の玉を待たずに換わる人数を求める（飛んでいる金貨で換わる分は `shown` の式が見せるので、二重に数えない）。
   * @param {number} count 操作で換わった人数
   * @param {number} coins 操作の後の金貨から、まだ着いていない金貨を引いた値
   * @param {number} per 弓兵1人に換える金貨の量
   * @returns {number} `addExchange` に足す人数（0 以上）
   */
  unawaited(count, coins, per) {
    return count - (awaitedBowmen(coins, per) - awaitedBowmen(coins + per * count, per));
  }

  /**
   * 「+N」の印を足す。
   * @param {number} amount 増えた人数（1 以上）
   * @param {number} at 出る時刻（ms）
   * @returns {void}
   */
  addMark(amount, at) {
    this.marks.push({ amount, at });
  }

  /**
   * 終わった記録を外す。
   * @param {number} clock 今の時刻（ms）
   * @returns {void}
   */
  prune(clock) {
    this.exchanges = this.exchanges.filter((e) => gaugeCountEnd(e) > clock);
    this.marks = this.marks.filter((m) => m.at + ANIM_TIMING.enlistMarkMs > clock);
  }

  /**
   * 表示する金貨・弓兵の人数・印を求める（段取りの間の表示の数はここだけで作る）。状態は変えない。
   * まだ換わって見せていない人数 `q`＝玉を待っている人数 + 玉を待たない換わりの残り + まだ見せていないターンの頭の人数とし、金貨は `coins + per × q`、弓兵は `bowmen − q`。
   * 「+N」の印は、出た中で一番新しい1つだけを返す（次の印が出る時刻に前の印は消える）。
   * `q` は今いる弓兵を超えない（DEBUG の敵の切り替えで弓兵が消えた後に、残った記録で食い違わないように）。
   * @param {{coins: number, per: number, bowmen: number, heldTurn: number}} values `coins` はルール層の金貨からまだ着いていない金貨を引いた値、`per` は弓兵1人に換える金貨の量、`bowmen` はルール層の弓兵の人数、`heldTurn` は TURN の表示の前でまだ見せていないターンの頭の人数
   * @param {number} clock 今の時刻（ms）
   * @returns {{coins: number, count: number, marks: {amount: number, alpha: number, rise: number}[]}} 表示の金貨・弓兵の人数・印
   */
  shown({ coins, per, bowmen, heldTurn }, clock) {
    const rest = this.exchanges.reduce((sum, e) => sum + e.to - sampleGaugeCount(e, clock), 0);
    const hidden = Math.min(awaitedBowmen(coins, per) + rest + heldTurn, bowmen);
    let latest = null;
    for (const m of this.marks) {
      if (m.at <= clock && (latest === null || m.at >= latest.at)) latest = m;
    }
    const marks = [];
    if (latest !== null) {
      const u = (clock - latest.at) / ANIM_TIMING.enlistMarkMs;
      const amount = Math.min(latest.amount, bowmen);
      if (u < 1 && amount > 0) marks.push({ amount, alpha: 1 - u, rise: ANIM_TIMING.enlistMarkRise * u });
    }
    return { coins: coins + per * hidden, count: bowmen - hidden, marks };
  }
}
