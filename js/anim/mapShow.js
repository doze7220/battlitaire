/**
 * 責務: 地図の画面の段（ACT の題 → 現れ → 道を選ぶ → 兵の移動と工事 → 消え）と時計を持ち、見た目の値を求める。
 * 描画・ゲームの状態の変更・音は行わない（工事の音の合図は `takeCues` で渡す）。
 */
import { fortDoneAt, hammerTimes, marchLook, marchTotalMs } from './fortMarch.js';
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
 * @property {import('./fortMarch.js').MarchLook|null} march 修理の兵の移動と工事の見た目（道を選ぶ前は null）
 */

/**
 * 工事の音の合図（とんかちの何回目か・砦が建った）。
 * @typedef {{ type: 'hammer', index: number }|{ type: 'done' }} MapCue
 */

/**
 * 地図の画面の段。
 * @typedef {'title'|'open'|'choose'|'march'|'closing'|'done'} MapPhase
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
    /** @type {ReadonlyArray<{ x: number, y: number }>|null} 兵が進む点の列（道を選ぶまで null） */
    this.path = null;
    /** @type {MapCue[]} まだ渡していない音の合図 */
    this.cues = [];
  }

  /**
   * 時計を進め、段が終わっていれば次の段へ移る。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    if (this.phase === 'march') this.pushCues(this.clock, this.clock + dt);
    this.clock += dt;
    this.age += dt;
    if (this.clock >= this.phaseMs()) this.next();
  }

  /**
   * 時計が before から after へ進む間に来た工事の音の合図をためる。
   * @param {number} before 進む前の時計
   * @param {number} after 進んだ後の時計
   * @returns {void}
   */
  pushCues(before, after) {
    hammerTimes().forEach((at, index) => {
      if (before < at && at <= after) this.cues.push({ type: 'hammer', index });
    });
    if (before < fortDoneAt() && fortDoneAt() <= after) this.cues.push({ type: 'done' });
  }

  /**
   * たまった音の合図を取り出して空にする。
   * @returns {MapCue[]} 合図（来た順）
   */
  takeCues() {
    const { cues } = this;
    this.cues = [];
    return cues;
  }

  /**
   * 今の段の長さ。
   * @returns {number} ミリ秒（選ぶ段と終わりは、時計では終わらない）
   */
  phaseMs() {
    if (this.phase === 'title') return MAP_ANIM.titleMs;
    if (this.phase === 'open') return MAP_ANIM.fadeInMs + (this.crossed ? MAP_ANIM.crossMs : 0);
    if (this.phase === 'march') return marchTotalMs();
    if (this.phase === 'closing') return MAP_ANIM.closeMs;
    return Infinity;
  }

  /**
   * 次の段へ移る。
   * @returns {void}
   */
  next() {
    if (this.phase === 'title') this.fromTitle = true;
    this.phase = /** @type {Record<string, MapPhase>} */ ({ title: 'open', open: 'choose', choose: 'march', march: 'closing', closing: 'done' })[this.phase];
    this.clock = 0;
  }

  /**
   * タップで、題か現れか、兵の移動と工事を飛ばす。
   * @returns {void}
   */
  skip() {
    if (this.phase === 'title' || this.phase === 'open' || this.phase === 'march') this.next();
  }

  /**
   * 道を選べるか（選べる段に入ってすぐの短い間は、まだ選べない）。
   * @returns {boolean} 選べれば true
   */
  isChoosing() {
    return this.phase === 'choose' && this.clock >= MAP_ANIM.chooseGuardMs;
  }

  /**
   * 道を選んだ後へ進む（兵の移動を始める）。
   * @param {ReadonlyArray<{ x: number, y: number }>} path 前の砦の足元から新しい砦の足元までの点の列
   * @returns {void}
   */
  leave(path) {
    if (this.phase !== 'choose') return;
    this.path = path;
    this.next();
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
      march: this.path === null ? null : marchLook(this.path, phase === 'march' ? clock : marchTotalMs()),
    };
  }
}
