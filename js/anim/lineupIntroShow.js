/**
 * 始まりの場面の段（ACT の題・場面・消え）と時計、タップで飛ばす扱い、見た目の値（暗幕・題・中身の濃さ・中央の添字・✗ の進み・案内・敵の名前を出すか）を持ち答える。
 * 描画・ゲームの状態の変更・音は行わない。
 */

import { LINEUP_INTRO_ANIM } from './lineupIntroConfig.js';
import { clamp01, lerp, easeOutCubic } from './easing.js';

/**
 * 始まりの場面の見た目の値。`LineupIntroShow` が毎回同じ入れ物に書いて返す。
 * 題の倍率・濃さと ✗ の倍率（`crossScale`）・濃さ（`crossAlpha`）はここで求め、view は使うだけで補間しない。
 * @typedef {Object} LineupIntroLook
 * @property {number} dim 暗幕の進み（0〜1。1 のとき最も濃い）
 * @property {number} titleAlpha ACT の題の濃さ（題の間だけ。ほかは 0）
 * @property {number} titleScale ACT の題の倍率（題の間だけ。ほかは 1）
 * @property {number} contentAlpha 場面の中身の濃さ（0〜1）
 * @property {number} centerIndex 中央に置く並びの添字（小数）
 * @property {number} crossIndex ✗ が今付いていく添字（✗ の動きがなければ -1）
 * @property {number} crossProgress ✗ の進み（0〜1）
 * @property {number} crossScale その ✗ の今の倍率
 * @property {number} crossAlpha その ✗ の今の濃さ
 * @property {boolean} hint 「タップで開始」を出すか
 * @property {boolean} enemyName 今の敵の名前を出すか（列のずれがなければ初めから真。あれば、ずれが終わってから真。消えの間も真）
 */

/**
 * 場面の段。
 * @typedef {'title'|'lineup'|'closing'|'done'} LineupIntroPhase
 */

/**
 * 始まりの場面の段・時計・見た目を持つ。
 * 題を出すのは `currentIndex === 0`（ACT の中のステージ1）、✗ と列のずれを出すのは `currentIndex > 0`
 * （ACT の番号では分岐しない）。落ち着く前のタップは終わりまで飛ばし、落ち着いた後のタップで消え始める。
 * 題の途中のタップはすぐ場面へ進む。
 */
export class LineupIntroShow {
  /**
   * @param {number} currentIndex 並びの中の今のステージの添字（`ActLineup.currentIndex`）
   */
  constructor(currentIndex) {
    /** @type {number} */
    this.currentIndex = currentIndex;
    /** @type {boolean} ✗ とずれの動きを出すか */
    this.moving = currentIndex > 0;
    /** @type {LineupIntroPhase} */
    this.phase = currentIndex === 0 ? 'title' : 'lineup';
    /** @type {number} 今の段の中の時計（ミリ秒） */
    this.clock = 0;
    /** @type {boolean} ACT の題から続いた場面か */
    this.fromTitle = false;
    /** @type {LineupIntroLook} */
    this.lookValues = {
      dim: 0,
      titleAlpha: 0,
      titleScale: 1,
      contentAlpha: 0,
      centerIndex: currentIndex,
      crossIndex: -1,
      crossProgress: 0,
      crossScale: 1,
      crossAlpha: 0,
      hint: false,
      enemyName: false,
    };
    this.sample();
  }

  /**
   * 時計を進める。題が終われば場面へ、消えが終われば `'done'` へ移る。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    if (this.phase === 'done') return;
    this.clock += dt;
    if (this.phase === 'title' && this.clock >= LINEUP_INTRO_ANIM.titleMs) {
      this.enterLineup();
    } else if (this.phase === 'closing' && this.clock >= LINEUP_INTRO_ANIM.closeMs) {
      this.phase = 'done';
      this.clock = 0;
    }
    this.sample();
  }

  /**
   * タップを受ける（どこを押してもよい）。題の間はすぐ場面へ、落ち着く前は落ち着いた形へ、
   * 落ち着いた後は消え始める。消えと終わりでは何もしない。
   * @returns {void}
   */
  tap() {
    if (this.phase === 'title') {
      this.enterLineup();
    } else if (this.phase === 'lineup') {
      if (this.clock < this.settleMs()) {
        this.clock = this.settleMs();
      } else {
        this.phase = 'closing';
        this.clock = 0;
      }
    }
    this.sample();
  }

  /**
   * 場面が落ち着く（中身が現れ、✗ とずれの動きが終わる）までの時計の長さ。
   * @returns {number} ミリ秒
   */
  settleMs() {
    const a = LINEUP_INTRO_ANIM;
    return a.contentInMs + (this.moving ? a.crossMs + a.shiftPauseMs + a.shiftMs : 0);
  }

  /**
   * 場面が落ち着いたか（場面の段で、時計が `settleMs()` に届いている。英雄の枠を押せる・「タップで開始」を出す条件）。
   * @returns {boolean} 落ち着いていれば `true`
   */
  isSettled() {
    return this.phase === 'lineup' && this.clock >= this.settleMs();
  }

  /**
   * 場面が消え終わったか。
   * @returns {boolean} `'done'` なら真
   */
  isDone() {
    return this.phase === 'done';
  }

  /**
   * 見た目の値を返す（毎回同じ入れ物。呼び出し側は書き換えない）。
   * @returns {LineupIntroLook}
   */
  look() {
    return this.lookValues;
  }

  /**
   * ACT の題から場面の段へ移る。
   * @returns {void}
   */
  enterLineup() {
    this.phase = 'lineup';
    this.clock = 0;
    this.fromTitle = true;
  }

  /**
   * 今の段・時計から見た目の値を入れ物に書く。
   * @returns {void}
   */
  sample() {
    const a = LINEUP_INTRO_ANIM;
    const v = this.lookValues;
    const phase = this.phase;
    const clock = this.clock;
    let dim = 0;
    let titleAlpha = 0;
    let titleScale = 1;
    let contentAlpha = 0;
    if (phase === 'title') {
      const fadeIn = clamp01(clock / a.titleFadeInMs);
      const fadeOut = clamp01((a.titleMs - clock) / a.titleFadeOutMs);
      dim = fadeIn;
      titleAlpha = Math.min(fadeIn, fadeOut);
      titleScale = lerp(a.titleScaleFrom, 1, easeOutCubic(fadeIn));
    } else if (phase === 'lineup') {
      const inP = clamp01(clock / a.contentInMs);
      dim = this.fromTitle ? 1 : inP;
      contentAlpha = inP;
    } else if (phase === 'closing') {
      const out = 1 - clamp01(clock / a.closeMs);
      dim = out;
      contentAlpha = out;
    }
    v.dim = dim;
    v.titleAlpha = titleAlpha;
    v.titleScale = titleScale;
    v.contentAlpha = contentAlpha;

    // 場面の動き（✗・ずれ）。題・消え・終わりでは、題の間は未開始・それ以外は終わった形
    let crossP = 0;
    let shiftP = 0;
    if (phase === 'lineup') {
      const t = clock - a.contentInMs;
      crossP = clamp01(t / a.crossMs);
      shiftP = clamp01((t - a.crossMs - a.shiftPauseMs) / a.shiftMs);
    } else if (phase === 'closing' || phase === 'done') {
      crossP = 1;
      shiftP = 1;
    }
    if (this.moving) {
      const ce = easeOutCubic(crossP);
      v.centerIndex = this.currentIndex - 1 + easeOutCubic(shiftP);
      v.crossIndex = this.currentIndex - 1;
      v.crossProgress = crossP;
      v.crossScale = lerp(a.crossScaleFrom, 1, ce);
      v.crossAlpha = crossP;
    } else {
      v.centerIndex = this.currentIndex;
      v.crossIndex = -1;
      v.crossProgress = 0;
      v.crossScale = 1;
      v.crossAlpha = 0;
    }
    v.hint = this.isSettled();
    v.enemyName = !this.moving || shiftP >= 1;
  }
}
