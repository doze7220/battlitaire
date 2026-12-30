/**
 * 責務: 英雄の姿が変わる演出の時計を持ち、始まったか・入れ替わる時刻に着いたか・終わったかと、時計から求めた見た目の値（札の光と文字）を返す。
 * どの英雄かは知らない。描かない。ゲームの状態に触れない。
 */

import { HERO_CHANGE_ANIM } from './heroChangeConfig.js';
import { clamp01, easeOutBack, lerp } from './easing.js';

/**
 * 姿が変わる演出の見た目の値（`HeroChangeShow.look` が返す）。
 * @typedef {Object} HeroChangeLook
 * @property {number} light 札に重ねる光の強さ（0〜1。`swapMs` で 1）
 * @property {{ scale: number, alpha: number }|null} call 「〜になった！」の文字の倍率と濃さ（出ていないときは null）
 */

/**
 * 光の強さを時刻から求める（0 から `swapMs` で 1、そこから `flashFadeMs` で 0）。
 * @param {number} clock 時刻（ms）
 * @returns {number} 光の強さ（0〜1）
 */
function lightAt(clock) {
  const { swapMs, flashFadeMs } = HERO_CHANGE_ANIM;
  if (clock < swapMs) return clamp01(clock / swapMs);
  return 1 - clamp01((clock - swapMs) / flashFadeMs);
}

/**
 * 文字の倍率と濃さを時刻から求める（`swapMs` から終わりまで。倍率は `callPopScale` から 1 へ `easeOutBack`、濃さは終わりの `callFadeMs` で 1 → 0）。
 * @param {number} clock 時刻（ms）
 * @returns {{ scale: number, alpha: number }|null} 出ていない時刻は null
 */
function callAt(clock) {
  const { totalMs, swapMs, callPopMs, callPopScale, callFadeMs } = HERO_CHANGE_ANIM;
  if (clock < swapMs || clock >= totalMs) return null;
  const pop = Math.min(1, (clock - swapMs) / callPopMs);
  return {
    scale: lerp(callPopScale, 1, easeOutBack(pop)),
    alpha: clock > totalMs - callFadeMs ? (totalMs - clock) / callFadeMs : 1,
  };
}

/** 姿が変わる演出の時計。`start` で始め、`update` で進め、`skip` で終わりまで飛ばす。 */
export class HeroChangeShow {
  /** 始まっていない状態で作る。 */
  constructor() {
    /** @type {number} 時計（ms。0〜`totalMs`） */
    this.clock = 0;
    /** @type {boolean} 始まったか */
    this.started = false;
  }

  /**
   * 時刻 0 から始める。
   * @returns {void}
   */
  start() {
    this.clock = 0;
    this.started = true;
  }

  /**
   * 時計を進める（始まる前は進まない。`totalMs` で止まる）。
   * @param {number} ms 進める時間（ms）
   * @returns {void}
   */
  update(ms) {
    if (!this.started) return;
    this.clock = Math.min(this.clock + ms, HERO_CHANGE_ANIM.totalMs);
  }

  /**
   * 終わりまで飛ばす（始まる前は何もしない）。飛ばした後は `isSwapped` も `isOver` も true。
   * @returns {void}
   */
  skip() {
    if (!this.started) return;
    this.clock = HERO_CHANGE_ANIM.totalMs;
  }

  /**
   * 始まったかを返す。
   * @returns {boolean} `start` の後なら true
   */
  isStarted() {
    return this.started;
  }

  /**
   * 名前・絵・強さを替える時刻に着いたかを返す。
   * @returns {boolean} 時計が `swapMs` 以上なら true（始まる前は false）
   */
  isSwapped() {
    return this.started && this.clock >= HERO_CHANGE_ANIM.swapMs;
  }

  /**
   * 終わったかを返す。
   * @returns {boolean} 時計が `totalMs` に着いていれば true（始まる前は false）
   */
  isOver() {
    return this.started && this.clock >= HERO_CHANGE_ANIM.totalMs;
  }

  /**
   * 時計から見た目の値を求める。
   * @returns {HeroChangeLook} 見た目の値（始まる前は光 0・文字なし）
   */
  look() {
    return { light: lightAt(this.clock), call: callAt(this.clock) };
  }
}
