/**
 * 責務: 城が一度だけ倒れない（残る）段の演出の部品（段の長さと、時間割の記録から時計での「不屈！」の見た目。文字の見た目の値は「防いだ！」も同じものを使う）。
 * 残る HP の量は段の値（出来事 `endure` の写し）を読むだけで決め直さない。時刻の式はここと時間割 `battleTimeline.js` だけ。位置は作らず、描画も状態の変更もしない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { easeOutBack, lerp } from './easing.js';

/**
 * 「不屈！」の演出の記録（時間割の組み立てで作る）。
 * @typedef {Object} EndureTrack
 * @property {number} start 「不屈！」の文字が出る時刻（ms。城の HP が 0 のまま止まる間の後、HP が戻り始める時刻）
 */

/**
 * 「不屈！」の文字の時計での見た目。
 * @typedef {Object} EndureCallLook
 * @property {number} scale 文字の倍率
 * @property {number} alpha 濃さ（0〜1）
 */

/**
 * 城が残る段（`endure`）の長さ。HP が 0 で止まって戻るまでと、「不屈！」が消えるまでの長い方。
 * @returns {number} 段の長さ（ms）
 */
export function endureStepMs() {
  const { endureCallMs, endureDelayMs, endureRiseMs } = BATTLE_ANIM;
  return Math.max(endureCallMs, endureDelayMs + endureRiseMs);
}

/**
 * 時計の値での「不屈！」の見た目を求める（位置は作らない。位置は view が求める）。敵の妨害を防いだときの「防いだ！」（時間割の `ailmentGuard`）も同じ時間と値なので、これを使う。
 * `start` からの経過で、倍率は `endureCallPopScale` から 1 へ `easeOutBack`（`endureCallPopMs`）、濃さは終わりの `endureCallFadeMs` で 1 → 0。
 * `endureCallMs` を過ぎれば（`start` より前も）null。記録がなければ null。
 * @param {EndureTrack|null} track 記録（なければ null）
 * @param {number} clock 時計の値（ms）
 * @returns {EndureCallLook|null} 見た目（出ていないときは null）
 */
export function endureCallLook(track, clock) {
  if (track === null) return null;
  const { endureCallMs, endureCallPopMs, endureCallFadeMs, endureCallPopScale } = BATTLE_ANIM;
  const elapsed = clock - track.start;
  if (elapsed < 0 || elapsed >= endureCallMs) return null;
  const pop = Math.min(1, elapsed / endureCallPopMs);
  const fadeFrom = endureCallMs - endureCallFadeMs;
  return {
    scale: lerp(endureCallPopScale, 1, easeOutBack(pop)),
    alpha: elapsed > fadeFrom ? Math.max(0, (endureCallMs - elapsed) / endureCallFadeMs) : 1,
  };
}
