/**
 * 責務: 敵が次の形態へ変身する演出の時計を持ち、始まったか・終わったかと、時計から求めた見た目の値（元と次の形態の絵と影・光・震え・光の弾の濃さ）を返す。
 * どの敵かは知らない。描かない。ゲームの状態に触れない。
 */

import { TRANSFORM_ANIM } from './transformConfig.js';
import { clamp01, lerp } from './easing.js';

/**
 * 変身の見た目の値。
 * @typedef {Object} TransformLook
 * @property {boolean} fromFigure 元の形態の絵を描くか（半透明にはしない）
 * @property {number} fromShadow 元の形態の影の濃さ（0〜1）
 * @property {number} toShadow 次の形態の影の濃さ（0〜1）
 * @property {boolean} toFigure 次の形態の絵を描くか（半透明にはしない）
 * @property {number} light 光の強さ（0〜1）
 * @property {number} dx 震えの横のずれ（論理座標の px。絵と影に同じ値をかける）
 * @property {number} orbAlpha 行動の積み上げの光の弾にかける濃さ（1 から 0 へ薄れる）
 */

/**
 * 震えの幅と光の強さを時刻から求める（始め 0 → `shadowFromMs` で始めの値 → `swapFromMs` で最大 → `revealFromMs` まで最大 → 終わりで 0）。
 * @param {number} clock 時刻（ms。0〜`totalMs`）
 * @param {number} start `shadowFromMs` の時点の値
 * @param {number} peak 最大の値
 * @returns {number} 値
 */
function swellAt(clock, start, peak) {
  const { totalMs, shadowFromMs, swapFromMs, revealFromMs } = TRANSFORM_ANIM;
  if (clock < shadowFromMs) return lerp(0, start, clock / shadowFromMs);
  if (clock < swapFromMs) return lerp(start, peak, (clock - shadowFromMs) / (swapFromMs - shadowFromMs));
  if (clock < revealFromMs) return peak;
  return lerp(peak, 0, clamp01((clock - revealFromMs) / (totalMs - revealFromMs)));
}

/**
 * 時刻から変身の見た目を求める（純粋）。絵の入れ替えは影の濃さが 1 の間に行う。
 * 影の形が替わる間は、前半で次の形態の影が濃くなりきり、後半で元の形態の影が消える。`totalMs` 以後は次の形態の絵が、ずれなしで立っているだけになる。
 * @param {number} clock 変身を始めてからの時刻（ms。0 より前は 0、`totalMs` より後は `totalMs` として扱う）
 * @returns {TransformLook} 見た目の値
 */
export function sampleTransform(clock) {
  const { totalMs, shadowFromMs, swapFromMs, revealFromMs, shakeStartPx, shakePx, shakePeriodMs, lightStart } = TRANSFORM_ANIM;
  const t = Math.min(Math.max(clock, 0), totalMs);
  const midMs = (swapFromMs + revealFromMs) / 2;
  let fromShadow = 0;
  let toShadow = 0;
  if (t >= revealFromMs) {
    toShadow = 1 - clamp01((t - revealFromMs) / (totalMs - revealFromMs));
  } else if (t >= swapFromMs) {
    fromShadow = 1 - clamp01((t - midMs) / (revealFromMs - midMs));
    toShadow = clamp01((t - swapFromMs) / (midMs - swapFromMs));
  } else {
    fromShadow = clamp01((t - shadowFromMs) / (swapFromMs - shadowFromMs));
  }
  const width = swellAt(t, shakeStartPx, shakePx);
  return {
    fromFigure: t < swapFromMs,
    fromShadow,
    toShadow,
    toFigure: t >= revealFromMs,
    light: swellAt(t, lightStart, 1),
    // 幅が 0 のときは掛け算をしない（-0 を返さない）
    dx: width === 0 ? 0 : width * Math.sin((t / shakePeriodMs) * Math.PI * 2),
    orbAlpha: 1 - clamp01(t / shadowFromMs),
  };
}

/** 変身の演出の時計。`start` で始め、`update` で進め、`skip` で終わりまで飛ばす。 */
export class TransformShow {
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
    this.clock = Math.min(this.clock + ms, TRANSFORM_ANIM.totalMs);
  }

  /**
   * 終わりまで飛ばす（始まる前は何もしない）。
   * @returns {void}
   */
  skip() {
    if (!this.started) return;
    this.clock = TRANSFORM_ANIM.totalMs;
  }

  /**
   * 始まったかを返す。
   * @returns {boolean} `start` の後なら true
   */
  isStarted() {
    return this.started;
  }

  /**
   * 終わったかを返す。
   * @returns {boolean} 時計が `totalMs` に着いていれば true（始まる前は false）
   */
  isOver() {
    return this.started && this.clock >= TRANSFORM_ANIM.totalMs;
  }

  /**
   * 時計から見た目の値を求める。
   * @returns {TransformLook} 見た目の値
   */
  look() {
    return sampleTransform(this.clock);
  }
}
