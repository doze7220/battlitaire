/**
 * 責務: 敵が次の形態へ変身する演出の時計（光の弾の吸い込みは負の時刻）を持ち、始まったか・終わったかと、時計から求めた見た目の値（元と次の形態の絵と影・光・震え・弾の濃さと吸い込み・文字）を返す。
 * どの敵かは知らない。描かない。ゲームの状態に触れない。
 */

import { TRANSFORM_ANIM } from './transformConfig.js';
import { absorbFlashAt, absorbLookAt, learnedCallAt } from './absorbShow.js';
import { clamp01, lerp } from './easing.js';

/**
 * 変身そのものの見た目の値（`sampleTransform` が返す）。
 * @typedef {Object} TransformSample
 * @property {boolean} fromFigure 元の形態の絵を描くか（半透明にはしない）
 * @property {number} fromShadow 元の形態の影の濃さ（0〜1）
 * @property {number} toShadow 次の形態の影の濃さ（0〜1）
 * @property {boolean} toFigure 次の形態の絵を描くか（半透明にはしない）
 * @property {number} light 光の強さ（0〜1）
 * @property {number} dx 震えの横のずれ（論理座標の px。絵と影に同じ値をかける）
 * @property {number} orbAlpha 行動の積み上げの光の弾にかける濃さ（1 から 0 へ薄れる）
 */

/**
 * 変身の演出の見た目の値（`TransformShow.look` が返す）。変身そのものの値に、弾の吸い込みの値を足したもの。
 * @typedef {TransformSample & {
 *   absorb: import('./absorbShow.js').AbsorbLook|null,
 *   flash: number,
 *   call: import('./absorbShow.js').LearnedCallLook|null
 * }} TransformLook
 * `absorb` は弾が吸い込まれる間の見た目（それ以外と吸い込みがないときは null）、`flash` は弾が着いた時の体の光の強さ（0〜1）、
 * `call` は強くなった量の文字の見た目（出ていないときと吸い込みがないときは null）。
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
 * @returns {TransformSample} 見た目の値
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

/** 変身の演出の時計。`start` で始め、`update` で進め、`skip` で終わりまで飛ばす。時刻 0 が変身の始まりで、弾の吸い込みがあるときは負の時刻から始まる。 */
export class TransformShow {
  /** 始まっていない状態で作る。 */
  constructor() {
    /** @type {number} 時計（ms。`-absorbMs`〜`totalMs`。負の間は弾の吸い込み） */
    this.clock = 0;
    /** @type {boolean} 始まったか */
    this.started = false;
    /** @type {boolean} 弾の吸い込みから始めたか */
    this.absorbs = false;
  }

  /**
   * 始める。弾の吸い込みがあるときは、その長さだけ前の時刻（`-absorbMs`）から、ないときは時刻 0 から始める。
   * @param {boolean} [absorbs] 吸い込まれる弾があるか
   * @returns {void}
   */
  start(absorbs = false) {
    this.absorbs = absorbs;
    this.clock = absorbs ? -TRANSFORM_ANIM.absorbMs : 0;
    this.started = true;
  }

  /**
   * 時計を進める（始まる前は進まない。`totalMs` で止まる）。
   * @param {number} ms 進める時間（ms）
   * @returns {boolean} この回で時刻が負から 0 以上に変わった（吸い込みが終わって変身が始まった）ときだけ true。`skip` で飛び越えたときは返さない
   */
  update(ms) {
    if (!this.started) return false;
    const absorbing = this.clock < 0;
    this.clock = Math.min(this.clock + ms, TRANSFORM_ANIM.totalMs);
    return absorbing && this.clock >= 0;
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
    return {
      ...sampleTransform(this.clock),
      absorb: this.absorbs ? absorbLookAt(this.clock) : null,
      flash: this.absorbs ? absorbFlashAt(this.clock) : 0,
      call: this.absorbs ? learnedCallAt(this.clock) : null,
    };
  }
}
