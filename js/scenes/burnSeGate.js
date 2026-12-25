/**
 * 責務: 燃える音を短い間（`BURN_SE_GAP_MS`）に続けて鳴らさないように間引く判断。この判断はここだけで行う。
 * 前に鳴らしてからの時間だけを持つ。`Sound` は触らない（鳴らすのは `soundCues.js` の `playBurnSe`）。
 */
import { BURN_SE_GAP_MS } from '../audio/soundConfig.js';

/** 燃える音の間引き。盤面のシーンが1つ作り、攻防の演出のシーンへも渡す（攻防と段取りをまたいで同じ1つで数える）。 */
export class BurnSeGate {
  /** まだ一度も鳴らしていない状態で作る。 */
  constructor() {
    /** @type {number} 前に鳴らしてからの時間（ミリ秒。まだ鳴らしていなければ Infinity） */
    this.elapsed = Infinity;
  }

  /**
   * 時間を進める。音が重なるかは実際の時間で決まるので、演出の速さの倍率を掛けない `dt` を渡す。
   * 呼ぶのは最前面のシーンの `update`（`BoardScene`・`BattleShowScene`）で、1ティックに1回。
   * @param {number} dt 経過時間（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    this.elapsed += dt;
  }

  /**
   * 燃える音を今鳴らしてよいかを答える。よいときは時間を 0 にして数え直し、間引くときは何も変えない。
   * @returns {boolean} 前に鳴らしてから `BURN_SE_GAP_MS` 以上たっていれば true
   */
  tryPass() {
    if (this.elapsed < BURN_SE_GAP_MS) return false;
    this.elapsed = 0;
    return true;
  }
}
