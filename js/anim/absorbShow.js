/**
 * 責務: 変身の前に光の弾が体へ吸い込まれる段の、時刻から見た目を求める純粋な関数（弾の動き・体の光・強くなった量の文字）を持つ。
 * 状態は持たない。弾の数は受け取らない（長さは数によらない）。位置は作らず、描かない。数値は `transformConfig.js`。
 */

import { TRANSFORM_ANIM } from './transformConfig.js';
import { clamp01, easeOutBack, lerp } from './easing.js';

/**
 * 吸い込まれる弾の時刻ごとの見た目（全部の弾に同じ値をかける）。
 * @typedef {Object} AbsorbLook
 * @property {number} elapsed 弾が動き出してからの時間（ms）
 * @property {number} progress 始まりの席から体の中央までの進み具合（0〜1。だんだん速くなる）
 * @property {number} scale 弾の大きさの倍率（1 から着く時の大きさへ）
 * @property {number} alpha 濃さ（0〜1。着く間際に薄れる）
 */

/**
 * 強くなった量の文字の時刻ごとの見た目。
 * @typedef {Object} LearnedCallLook
 * @property {number} scale 文字の倍率
 * @property {number} alpha 濃さ（0〜1）
 */

/**
 * 弾が吸い込まれる間の見た目を求める。時刻 0 が吸い込み終わりで、`-absorbMs` から動き出す。
 * @param {number} clock 変身の時計の値（ms。`-absorbMs` より前は `-absorbMs` として扱う）
 * @returns {AbsorbLook|null} 見た目（時刻が 0 以上なら null）
 */
export function absorbLookAt(clock) {
  if (clock >= 0) return null;
  const { absorbMs, absorbShrink, absorbFadeFrom } = TRANSFORM_ANIM;
  const elapsed = Math.max(0, absorbMs + clock);
  const t = clamp01(elapsed / absorbMs);
  const progress = t * t;
  return {
    elapsed,
    progress,
    scale: lerp(1, absorbShrink, progress),
    alpha: 1 - clamp01((progress - absorbFadeFrom) / (1 - absorbFadeFrom)),
  };
}

/**
 * 吸い込み終わりに体が光る強さを求める（時刻 0 で一番強く、`flashMs` で 0）。
 * @param {number} clock 変身の時計の値（ms）
 * @returns {number} 光の強さ（0〜`flashPeak`。時刻が負なら 0）
 */
export function absorbFlashAt(clock) {
  if (clock < 0) return 0;
  const { flashMs, flashPeak } = TRANSFORM_ANIM;
  return flashPeak * (1 - clamp01(clock / flashMs));
}

/**
 * 強くなった量の文字の時計での見た目を求める（位置は作らない。位置は view が求める）。
 * 倍率は `callPopScale` から 1 へ `easeOutBack`（`callPopMs`）、濃さは終わりの `callFadeMs` で 1 → 0。
 * @param {number} clock 変身の時計の値（ms）
 * @returns {LearnedCallLook|null} 見た目（時刻が負か `callMs` 以上なら null）
 */
export function learnedCallAt(clock) {
  const { callMs, callPopMs, callFadeMs, callPopScale } = TRANSFORM_ANIM;
  if (clock < 0 || clock >= callMs) return null;
  const pop = Math.min(1, clock / callPopMs);
  return {
    scale: lerp(callPopScale, 1, easeOutBack(pop)),
    alpha: clock > callMs - callFadeMs ? (callMs - clock) / callFadeMs : 1,
  };
}
