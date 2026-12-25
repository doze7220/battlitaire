/**
 * 責務: 同じ当たりの音を短い間（`HIT_SE_GAP_MS`）に何度も鳴らさないように間引く判断。この判断はここだけで行う。
 * 音の名前ごとの、前に鳴らしてからの時間だけを持つ。`Sound` は触らない（鳴らすのは `soundCues.js`）。
 */
import { HIT_SE_GAP_MS } from '../audio/soundConfig.js';

/** 当たりの音の間引き。攻防ごとに1つ作る。 */
export class HitSeGate {
  /** 記録のない状態で作る。 */
  constructor() {
    /** @type {Map<string, number>} 音の名前 → 前に鳴らしてからの時間（ミリ秒） */
    this.elapsedByName = new Map();
  }

  /**
   * 記録のある名前の時間を進める。音が重なるかは実際の時間で決まるので、演出の速さの倍率を掛けない `dt` を渡す。
   * @param {number} dt 経過時間（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    for (const [name, elapsed] of this.elapsedByName) this.elapsedByName.set(name, elapsed + dt);
  }

  /**
   * この音を今鳴らしてよいかを答える。よいときは時間を 0 にして数え直し、間引くときは何も変えない。
   * @param {string} name 音の名前（`SOUND_FILES` の名前）
   * @returns {boolean} 記録がないか、前に鳴らしてから `HIT_SE_GAP_MS` 以上たっていれば true
   */
  tryPass(name) {
    const elapsed = this.elapsedByName.get(name);
    if (elapsed !== undefined && elapsed < HIT_SE_GAP_MS) return false;
    this.elapsedByName.set(name, 0);
    return true;
  }
}
