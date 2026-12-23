/**
 * 責務: 列に残る火の見え方（炎の大きさ・ゆらぎ・置ける列の枠の色）を凍結して持つ。
 * 何も import しない値の表だけで、描く関数は持たない。描くのは js/view/columnFireView.js と js/view/columnView.js。
 */

/**
 * 火の列の見た目。試遊で決め直す。
 * @type {Readonly<{size: number, liftedSize: number, swayRatio: number, swayMs: number, swayColumnShift: number, placeableColor: string}>}
 * - size: 炎の大きさ（札の幅に対する割合。絵の範囲の長い方の辺＝縦）
 * - liftedSize: 札を持ち上げている間（置ける列として強調する間）の炎の大きさ（同じく札の幅に対する割合）
 * - swayRatio: ゆらぎの大きさ（炎の大きさに対する割合。大きさをこの幅で増減する）
 * - swayMs: ゆらぎの周期（ms）
 * - swayColumnShift: 列ごとのゆらぎのずれ（周期に対する割合。列の番号を掛ける）
 * - placeableColor: 火の列が置ける列のときの枠の色
 */
export const COLUMN_FIRE_LOOKS = Object.freeze({
  size: 1.1,
  liftedSize: 1.4,
  swayRatio: 0.06,
  swayMs: 700,
  swayColumnShift: 0.3,
  placeableColor: '#ff4a2e',
});
