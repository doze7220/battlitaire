/**
 * 英雄をもらう画面の時計・タップを受けるかと、見た目の値（暗幕・板の濃さと倍率・案内を出すか）を持ち答える。
 * 描画・ゲームの状態の変更は行わない。
 */

import { HERO_GIFT_ANIM } from './upgradeChoiceConfig.js';
import { clamp01, lerp, easeOutCubic } from './easing.js';

/**
 * 英雄をもらう画面の見た目。
 * @typedef {Object} HeroGiftLook
 * @property {number} backdrop 暗幕の進み（0〜1）
 * @property {{ alpha: number, scale: number }} panel 板の濃さ（0〜1）と、板の中心にかける倍率
 * @property {boolean} hint タップで進む案内を出すか
 */

/**
 * 英雄をもらう画面の動きの管理。時計だけを持つ。
 */
export class HeroGiftShow {
  /**
   * 出したばかりの状態で作る。
   */
  constructor() {
    /** @type {number} もらう画面を出してからの経過時間（ミリ秒） */
    this.clock = 0;
  }

  /**
   * 時計を進める。
   * @param {number} ms 経過時間（ミリ秒）
   * @returns {void}
   */
  update(ms) {
    this.clock += ms;
  }

  /**
   * タップを受けるか（出てから受けない長さが経ったか）。
   * @returns {boolean} 受けるなら true
   */
  isReady() {
    return this.clock >= HERO_GIFT_ANIM.lockMs;
  }

  /**
   * 見た目（時計だけから求める。毎回新しいオブジェクトを返す）。
   * @returns {HeroGiftLook} 暗幕・板・案内
   */
  look() {
    const A = HERO_GIFT_ANIM;
    const t = easeOutCubic(clamp01(this.clock / A.panelMs));
    return {
      backdrop: clamp01(this.clock / A.backdropMs),
      panel: { alpha: t, scale: lerp(A.panelFromScale, 1, t) },
      hint: this.isReady(),
    };
  }
}
