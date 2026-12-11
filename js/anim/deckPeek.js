/**
 * 予言者の常駐で山札の2枚目以降が持ち上がる動き（山札ごとの時計）を持ち、時計を進め、山札ごとの持ち上がりの割合を答える。
 * どの山札を見せるかは渡された番号の並びを読むだけで決めない。描画も、ゲームの状態・ルール層に触れることもしない。
 */

import { ANIM_TIMING } from './animConfig.js';
import { clamp01, easeOutCubic } from './easing.js';

/**
 * 山札ごとの持ち上がりの時計。
 */
export class DeckPeek {
  /** どの山札も持ち上がっていない状態で作る。 */
  constructor() {
    /** 山札の番号 → 持ち上がり始めてからの時間（ms）。
     * @type {Map<number, number>} */
    this.clocks = new Map();
  }

  /**
   * 時計を進める。新しく入った山札は 0 から持ち上がり、外れた山札は時計を捨てる（戻るときは動きなし）。
   * @param {number} dt 経過時間（ms）
   * @param {number[]} decks 持ち上げて見せる山札の番号（シーンが `peekDecksFor` で求めた並び）
   * @returns {void}
   */
  update(dt, decks) {
    for (const d of [...this.clocks.keys()]) {
      if (!decks.includes(d)) this.clocks.delete(d);
    }
    for (const d of decks) {
      const clock = this.clocks.get(d);
      this.clocks.set(d, clock === undefined ? 0 : clock + dt);
    }
  }

  /**
   * 山札ごとの持ち上がりの割合を求める。
   * @returns {Map<number, number>} 山札の番号 → 持ち上がりの割合（0〜1。1 で並べ終わった位置）。持ち上げない山札は入らない
   */
  look() {
    const ms = ANIM_TIMING.deckPeekMs;
    const out = new Map();
    for (const [d, clock] of this.clocks) {
      out.set(d, easeOutCubic(clamp01(ms > 0 ? clock / ms : 1)));
    }
    return out;
  }
}
