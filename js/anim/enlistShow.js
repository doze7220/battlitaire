/**
 * 責務: 段取りの間に金貨が弓兵・罠に換わる見せ方（まだ見せていない分を戻して作る金貨と換わる先ごとの表示の数、換わる先の順番の記録、玉を待たない換わりの残りの記録、増えた合図の「+N」の印）。
 * 時計は持たず、時刻は引数で受ける。表示の数は別に持たず、ルール層の値から毎回作る。描画せず、ゲームの状態に触れない。
 */

import { ANIM_TIMING } from './animConfig.js';
import { createGaugeCount, sampleGaugeCount, gaugeCountEnd } from './gaugeCount.js';

/**
 * 金貨の玉が着くのを待っている換わりの数。
 * @param {number} coins ルール層の金貨から、まだ着いていない金貨を引いた値（換わる分が飛んでいる間は負）
 * @param {number} per 1つに換える金貨の量（1 以上）
 * @returns {number} 数（0 以上の整数）
 */
function awaitedCount(coins, per) {
  return Math.ceil(Math.max(0, -coins) / per);
}

/**
 * 金貨が換わる見せ方の記録。
 * 換わる先の名前（`good`）は呼ぶ側の値の項目名をそのまま回し、ここでは名前を書かない。
 */
export class EnlistShow {
  /** 記録が空の状態で作る。 */
  constructor() {
    /** @type {{good: string, count: number}[]} 玉を待つ換わりの、換わる先の順番（古い → 新しい）。最後から「今待っている数」だけがまだ見せていない分 */
    this.awaited = [];
    /** @type {import('./gaugeCount.js').GaugeCount[]} 玉を待たない換わり（0 から数まで、見せた数を数え上げる。`gauge` は換わる先の名前） */
    this.exchanges = [];
    /** @type {{good: string, amount: number, at: number}[]} 「+N」の印（換わる先・増えた数・出る時刻） */
    this.marks = [];
  }

  /**
   * 操作で換わった数を、金貨の玉を待つ分と待たない分に分け、待つ分を換わる先の順番の記録に足す（放つ操作も、放たない操作もここだけを通る）。
   * 待つ分は「操作の後に待っている数 − 操作の前に待っていた数」。足す前に、もう見せ終わった古い分を、記録の合計が操作の前の数と同じになるまで頭から捨てる。
   * @param {Object<string, number>} enlisted 操作で換わった数（換わる先ごと。操作の結果の `enlisted`）
   * @param {number} coins 操作の後の金貨から、まだ着いていない金貨を引いた値
   * @param {number} per 1つに換える金貨の量
   * @returns {{now: Object<string, number>, awaited: Object<string, number>}} 換わる先ごとの、玉を待たずに換わる数（`addExchange` に足す）と玉を待つ数
   */
  record(enlisted, coins, per) {
    const total = Object.values(enlisted).reduce((sum, n) => sum + n, 0);
    const before = awaitedCount(coins + per * total, per);
    let excess = this.awaited.reduce((sum, e) => sum + e.count, 0) - before;
    while (excess > 0) {
      const head = this.awaited[0];
      const take = Math.min(head.count, excess);
      head.count -= take;
      excess -= take;
      if (head.count === 0) this.awaited.shift();
    }
    let immediate = total - (awaitedCount(coins, per) - before);
    /** @type {Object<string, number>} */
    const now = {};
    /** @type {Object<string, number>} */
    const awaited = {};
    for (const [good, count] of Object.entries(enlisted)) {
      now[good] = Math.min(immediate, count);
      immediate -= now[good];
      awaited[good] = count - now[good];
      if (awaited[good] > 0) this.awaited.push({ good, count: awaited[good] });
    }
    return { now, awaited };
  }

  /**
   * 玉を待たない換わり（控えに置いた・別の英雄が離れた・ターンの頭）を足す。いくつでも `enlistMs` で見せ終わる。
   * @param {string} good 換わる先
   * @param {number} count 見せる数（1 以上）
   * @param {number} start 換わり始める時刻（ms）
   * @returns {number} 見せ終わる時刻（ms）
   */
  addExchange(good, count, start) {
    const exchange = createGaugeCount({ gauge: good, from: 0, to: count, delay: start, duration: ANIM_TIMING.enlistMs });
    this.exchanges.push(exchange);
    return gaugeCountEnd(exchange);
  }

  /**
   * 「+N」の印を足す。
   * @param {string} good 換わる先
   * @param {number} amount 増えた数（1 以上）
   * @param {number} at 出る時刻（ms）
   * @returns {void}
   */
  addMark(good, amount, at) {
    this.marks.push({ good, amount, at });
  }

  /**
   * 終わった記録を外す（換わる先の順番の記録は時刻では外さず、`record` が捨てる）。
   * @param {number} clock 今の時刻（ms）
   * @returns {void}
   */
  prune(clock) {
    this.exchanges = this.exchanges.filter((e) => gaugeCountEnd(e) > clock);
    this.marks = this.marks.filter((m) => m.at + ANIM_TIMING.enlistMarkMs > clock);
  }

  /**
   * 表示する金貨と、換わる先ごとの数・印を求める（段取りの間の表示の数はここだけで作る）。状態は変えない。
   * まだ換わって見せていない数 `q[換わる先]`＝順番の記録の最後から「今待っている数」のうちその換わる先の分 + 玉を待たない換わりの残り + まだ見せていないターンの頭の分とし、金貨は `coins + per × (q の合計)`、数はルール層の数 − `q`。
   * 順番の記録で足りない分（DEBUG の「すべて外す」で換わった分）は、今効いている換わる先 `into` に数える。`into` が null のとき（や `into` の数で足りないとき）は、`goods` の項目の順に、数が残っている換わる先に数える。
   * `q` は今ある数を超えず、表示の金貨は 0 を下回らない（DEBUG の敵の切り替えで数が消えた後に、残った記録で食い違わないように）。
   * 「+N」の印は、換わる先ごとに、出た中で一番新しい1つだけを返す（次の印が出る時刻に前の印は消える）。
   * @param {{coins: number, per: number, into: (string|null), goods: Object<string, number>, heldTurn: Object<string, number>}} values `coins` はルール層の金貨からまだ着いていない金貨を引いた値、`per` は1つに換える金貨の量、`into` は今効いている換わる先、`goods` はルール層の換わる先ごとの数（換わる先をすべて持つ）、`heldTurn` は TURN の表示の前でまだ見せていないターンの頭の数
   * @param {number} clock 今の時刻（ms）
   * @returns {{coins: number, goods: Object<string, {count: number, marks: {amount: number, alpha: number, rise: number}[]}>}} 表示の金貨と、換わる先ごとの数・印
   */
  shown({ coins, per, into, goods, heldTurn }, clock) {
    const names = Object.keys(goods);
    /** @type {Object<string, number>} */
    const hidden = {};
    for (const good of names) hidden[good] = heldTurn[good] ?? 0;
    for (const e of this.exchanges) hidden[e.gauge] += e.to - sampleGaugeCount(e, clock);
    let unseen = awaitedCount(coins, per);
    for (let i = this.awaited.length - 1; i >= 0 && unseen > 0; i--) {
      const take = Math.min(this.awaited[i].count, unseen);
      hidden[this.awaited[i].good] += take;
      unseen -= take;
    }
    for (const good of names) hidden[good] = Math.min(hidden[good], goods[good]);
    for (const good of into === null ? names : [into, ...names]) {
      const take = Math.min(unseen, goods[good] - hidden[good]);
      hidden[good] += take;
      unseen -= take;
    }
    /** @type {Object<string, {count: number, marks: {amount: number, alpha: number, rise: number}[]}>} */
    const out = {};
    let total = 0;
    for (const good of names) {
      let latest = null;
      for (const m of this.marks) {
        if (m.good === good && m.at <= clock && (latest === null || m.at >= latest.at)) latest = m;
      }
      const marks = [];
      if (latest !== null) {
        const u = (clock - latest.at) / ANIM_TIMING.enlistMarkMs;
        const amount = Math.min(latest.amount, goods[good]);
        if (u < 1 && amount > 0) marks.push({ amount, alpha: 1 - u, rise: ANIM_TIMING.enlistMarkRise * u });
      }
      out[good] = { count: goods[good] - hidden[good], marks };
      total += hidden[good];
    }
    return { coins: Math.max(0, coins + per * total), goods: out };
  }
}
