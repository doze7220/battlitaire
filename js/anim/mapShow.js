/**
 * 責務: 地図の画面の段（ACT の題 → 現れ → 道を選ぶ → 消え）と時計を持ち、見た目の値を求める。
 * 描画・ゲームの状態の変更・音は行わない。
 */
import { MAP_ANIM } from './mapConfig.js';
import { clamp01, lerp, easeOutCubic } from './easing.js';

/**
 * 地図の画面の見た目の値。
 * @typedef {Object} MapLook
 * @property {number} alpha 画面全体の濃さ
 * @property {number} titleAlpha ACT の題の濃さ（題の間だけ。ほかは 0）
 * @property {number} titleScale ACT の題の倍率
 * @property {number} contentAlpha 紙の上の物（道の進み・見出し・英雄の枠）の濃さ
 * @property {number} crossScale 最後に倒した敵の ✗ の倍率
 * @property {number} crossAlpha 最後に倒した敵の ✗ の濃さ
 * @property {number} pulse 選べる地点の輪のふくらみ（0〜1）
 * @property {number} dashOffset 選べる道の破線の流れた長さ（px）
 */

/**
 * 地図の画面の段。
 * @typedef {'title'|'open'|'choose'|'closing'|'done'} MapPhase
 */

/** 地図の画面の段と時計。 */
export class MapShow {
  /**
   * @param {{ titled: boolean, crossed: boolean }} options `titled`＝ACT の題を出すか、`crossed`＝倒したばかりの敵がいるか（✗ が付くのを見せる）
   */
  constructor({ titled, crossed }) {
    /** @type {MapPhase} 今の段 */
    this.phase = titled ? 'title' : 'open';
    /** @type {boolean} ✗ が付くのを見せるか */
    this.crossed = crossed;
    /** @type {boolean} 題から続いたか（続いたときは、紙はもう見えている） */
    this.fromTitle = false;
    /** @type {number} 今の段の中の時計（ミリ秒） */
    this.clock = 0;
    /** @type {number} 画面を開いてからの時計（輪と破線の動きに使う） */
    this.age = 0;
  }

  /**
   * 時計を進め、段が終わっていれば次の段へ移る。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    this.clock += dt;
    this.age += dt;
    if (this.clock >= this.phaseMs()) this.next();
  }

  /**
   * 今の段の長さ。
   * @returns {number} ミリ秒（選ぶ段と終わりは、時計では終わらない）
   */
  phaseMs() {
    if (this.phase === 'title') return MAP_ANIM.titleMs;
    if (this.phase === 'open') return MAP_ANIM.fadeInMs + (this.crossed ? MAP_ANIM.crossMs : 0);
    if (this.phase === 'closing') return MAP_ANIM.closeMs;
    return Infinity;
  }

  /**
   * 次の段へ移る。
   * @returns {void}
   */
  next() {
    if (this.phase === 'title') this.fromTitle = true;
    this.phase = /** @type {Record<string, MapPhase>} */ ({ title: 'open', open: 'choose', choose: 'closing', closing: 'done' })[this.phase];
    this.clock = 0;
  }

  /**
   * タップで、題か現れを飛ばす。
   * @returns {void}
   */
  skip() {
    if (this.phase === 'title' || this.phase === 'open') this.next();
  }

  /**
   * 道を選べる段か。
   * @returns {boolean} 選べれば true
   */
  isChoosing() {
    return this.phase === 'choose';
  }

  /**
   * 道を選んだ後へ進む。
   * @returns {void}
   */
  leave() {
    if (this.phase === 'choose') this.next();
  }

  /**
   * 消え終わったか。
   * @returns {boolean} 消え終わっていれば true
   */
  isDone() {
    return this.phase === 'done';
  }

  /**
   * 今の見た目の値（毎回新しいオブジェクト）。
   * @returns {MapLook} 見た目
   */
  look() {
    const a = MAP_ANIM;
    const { phase, clock } = this;
    const opening = phase === 'open' ? clamp01(clock / a.fadeInMs) : 1;
    const crossP = phase === 'open' && this.crossed ? clamp01((clock - a.fadeInMs) / a.crossMs) : 1;
    const titleIn = clamp01(clock / a.titleFadeMs);
    let alpha = 1;
    if (phase === 'title') alpha = titleIn;
    else if (phase === 'open' && !this.fromTitle) alpha = opening;
    else if (phase === 'closing') alpha = 1 - clamp01(clock / a.closeMs);
    else if (phase === 'done') alpha = 0;
    return {
      alpha,
      titleAlpha: phase === 'title' ? Math.min(titleIn, clamp01((a.titleMs - clock) / a.titleFadeMs)) : 0,
      titleScale: lerp(a.titleScaleFrom, 1, easeOutCubic(titleIn)),
      contentAlpha: phase === 'title' ? 0 : opening,
      crossScale: lerp(a.crossScaleFrom, 1, easeOutCubic(crossP)),
      crossAlpha: crossP,
      pulse: (1 - Math.cos((this.age / a.pulseMs) * Math.PI * 2)) / 2,
      dashOffset: (this.age / 1000) * a.dashSpeed,
    };
  }
}
