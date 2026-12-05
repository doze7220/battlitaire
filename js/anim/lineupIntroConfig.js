/**
 * 始まりの場面（ACT の題・場面の現れ・✗・列のずれ・消え）の長さと見え方の値を1か所に凍結して持つ。
 * 演出の長さの数値はほかのファイルに書かない。値は試遊で決め直す。
 */

/**
 * 始まりの場面の演出の設定。すべて試遊で決め直す値。時間はミリ秒で正の値。
 * 演出の速さの設定には合わせない（3択の画面と同じく一定の長さ）。
 * 長さどうしの条件: `titleFadeInMs + titleFadeOutMs <= titleMs`。
 * @typedef {Object} LineupIntroAnim
 * @property {number} titleMs ACT の題の全体の長さ
 * @property {number} titleFadeInMs ACT の題が現れる長さ（暗幕が濃くなる長さでもある）
 * @property {number} titleFadeOutMs ACT の題が消える長さ（`titleMs` の終わり）
 * @property {number} titleScaleFrom ACT の題が現れ始めるときの倍率
 * @property {number} contentInMs 場面の中身が現れる長さ（題から続くときは暗幕は濃いまま）
 * @property {number} crossMs ✗ が付く長さ
 * @property {number} crossScaleFrom ✗ が現れ始めるときの倍率
 * @property {number} shiftPauseMs ✗ が付いてから列がずれ始めるまで
 * @property {number} shiftMs 列が1つ分ずれる長さ
 * @property {number} closeMs 場面が消える長さ
 */

/**
 * 始まりの場面の演出の設定（凍結）。
 * @type {Readonly<LineupIntroAnim>}
 */
export const LINEUP_INTRO_ANIM = Object.freeze({
  titleMs: 1500,
  titleFadeInMs: 200,
  titleFadeOutMs: 250,
  titleScaleFrom: 0.8,
  contentInMs: 250,
  crossMs: 300,
  crossScaleFrom: 1.8,
  shiftPauseMs: 150,
  shiftMs: 400,
  closeMs: 250,
});
