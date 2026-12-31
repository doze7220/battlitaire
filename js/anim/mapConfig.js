/** 責務: 地図の画面の動き（ACT の題・現れ・✗・選べる地点の輪・消え）の長さと見え方の値を1か所に凍結して持つ。時間はミリ秒。試遊で決め直す。 */

/**
 * 地図の画面の動きの設定。演出の速さの設定には合わせない（一定の長さ）。
 * @typedef {Object} MapAnim
 * @property {number} titleMs ACT の題の全体の長さ
 * @property {number} titleFadeMs ACT の題が現れる・消える長さ
 * @property {number} titleScaleFrom ACT の題が現れ始めるときの倍率
 * @property {number} fadeInMs 地図が現れる長さ
 * @property {number} crossMs 倒した敵に ✗ が付く長さ
 * @property {number} crossScaleFrom ✗ が現れ始めるときの倍率
 * @property {number} pulseMs 選べる地点の輪がふくらんで戻る長さ
 * @property {number} dashSpeed 選べる道の破線が流れる速さ（1秒あたりの px）
 * @property {number} closeMs 地図が消える長さ
 */

/**
 * 地図の画面の動きの設定（凍結）。
 * @type {Readonly<MapAnim>}
 */
export const MAP_ANIM = Object.freeze({
  titleMs: 1300,
  titleFadeMs: 220,
  titleScaleFrom: 0.8,
  fadeInMs: 250,
  crossMs: 350,
  crossScaleFrom: 1.9,
  pulseMs: 1100,
  dashSpeed: 40,
  closeMs: 300,
});
