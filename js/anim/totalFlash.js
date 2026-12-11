/**
 * 札の右上の合計が変わった札を光らせる合図: 操作の前後の合計の写しを比べて光らせる札を選び、時計を進め、札ごとの光りの強さを答える。
 * 描画も、ゲームの状態を変えることも、ルール層の import もしない（写すときは渡された game の問い合わせを読むだけ）。
 */

import { ANIM_TIMING } from './animConfig.js';
import { clamp01 } from './easing.js';

/**
 * 札1枚の合計の写し。
 * @typedef {Object} TotalEntry
 * @property {number} column 札が載っている列の番号
 * @property {number} total 札の合計（`CardTotal.total`）
 */

/**
 * 列の数字の札の合計を写し取る（読むだけ。`game.columns` と `game.cardTotals()` を読む）。
 * @param {import('../rules/Game.js').Game} game ゲームの状態
 * @returns {Map<number, TotalEntry>} 札の id → 列の番号と合計（ジョーカーは入らない）
 */
export function snapshotTotals(game) {
  const totals = game.cardTotals();
  const out = new Map();
  game.columns.forEach((col, column) => {
    for (const card of col) {
      const t = totals.get(card.id);
      if (t !== undefined) out.set(card.id, { column, total: t.total });
    }
  });
  return out;
}

/**
 * 操作の前後の写しを比べて、光らせる札を選ぶ。
 * 両方の写しにあり、列の番号が同じで合計が違う札だけが入る。置いた札（操作前に列にない）・移した束の札（列が変わる）は入らない。
 * @param {Map<number, TotalEntry>} before 操作の前の写し
 * @param {Map<number, TotalEntry>} after 操作の後の写し
 * @returns {number[]} 光らせる札の id の並び
 */
export function changedTotalIds(before, after) {
  const ids = [];
  for (const [id, now] of after) {
    const prev = before.get(id);
    if (prev !== undefined && prev.column === now.column && prev.total !== now.total) ids.push(id);
  }
  return ids;
}

/**
 * 光らせる札の時計。時計が `totalFlashDelayMs` から `totalFlashMs` の間だけ光る（強さは 1 から 0 へ）。
 */
export class TotalFlash {
  /** 光らせる札が無い状態で作る。 */
  constructor() {
    /** 光らせる札の id。
     * @type {number[]} */
    this.ids = [];
    /** 始めてからの時間（ms。光らせる札がなければ使わない）。
     * @type {number} */
    this.clock = 0;
  }

  /**
   * 光らせ始める。空なら何もしない（光っている途中の札を消さない）。空でなければ札を入れ替え、時計を 0 に戻す。
   * @param {number[]} ids 光らせる札の id の並び
   * @returns {void}
   */
  start(ids) {
    if (ids.length === 0) return;
    this.ids = [...ids];
    this.clock = 0;
  }

  /**
   * 時計を進める。
   * @param {number} dt 経過時間（ms）
   * @returns {void}
   */
  update(dt) {
    this.clock += dt;
  }

  /**
   * 札ごとの光りの強さを求める。
   * @returns {Map<number, number>} 札の id → 光りの強さ（0 より大きく 1 以下。1 から 0 へ下がる）。光っていないときは空
   */
  look() {
    const out = new Map();
    const delay = ANIM_TIMING.totalFlashDelayMs;
    const ms = ANIM_TIMING.totalFlashMs;
    if (this.ids.length === 0 || this.clock < delay || this.clock >= delay + ms) return out;
    const glow = 1 - clamp01(ms > 0 ? (this.clock - delay) / ms : 1);
    if (glow <= 0) return out;
    for (const id of this.ids) out.set(id, glow);
    return out;
  }
}
