/**
 * 英雄の板を出す画面（英雄をもらう画面と経験値の画面が共有する）の時計・タップを受けるかと、見た目の値（暗幕・板の濃さと倍率・案内を出すか）を持ち答える。
 * 描画・ゲームの状態の変更は行わない。
 */

import { HERO_GIFT_ANIM } from './upgradeChoiceConfig.js';
import { clamp01, lerp, easeOutCubic } from './easing.js';

/**
 * 英雄をもらう画面・経験値の画面の見た目。
 * @typedef {Object} HeroGiftLook
 * @property {number} backdrop 暗幕の進み（0〜1）
 * @property {{ alpha: number, scale: number }} panel 板の濃さ（0〜1）と、板の中心にかける倍率
 * @property {boolean} hint タップで進む案内を出すか
 */

/**
 * 英雄をもらう画面・経験値の画面の動きの管理。時計と、暗幕がもう出ているかを持つ。
 */
export class HeroGiftShow {
  /**
   * 出したばかりの状態で作る。
   * @param {boolean} [backdropShown] 暗幕がもう出ているか（暗幕の出ている画面から替わるとき true。暗幕を一度消さないため）
   */
  constructor(backdropShown = false) {
    /** @type {number} 画面を出してからの経過時間（ミリ秒） */
    this.clock = 0;
    /** @type {boolean} 暗幕がもう出ているか（true なら暗幕の進みははじめから 1） */
    this.backdropShown = backdropShown;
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
   * 見た目（時計と `backdropShown` だけから求める。毎回新しいオブジェクトを返す）。
   * @returns {HeroGiftLook} 暗幕・板・案内
   */
  look() {
    const A = HERO_GIFT_ANIM;
    const t = easeOutCubic(clamp01(this.clock / A.panelMs));
    return {
      backdrop: this.backdropShown ? 1 : clamp01(this.clock / A.backdropMs),
      panel: { alpha: t, scale: lerp(A.panelFromScale, 1, t) },
      hint: this.isReady(),
    };
  }
}
