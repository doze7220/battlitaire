/**
 * 責務: 持ち場の残り火の見え方（炎の大きさ・ゆらぎ・「火N」の色）を凍結して持つ。
 * 何も import しない値の表だけで、描く関数は持たない。描くのは js/view/emberView.js と js/view/troopCountView.js。
 */

/**
 * 残り火の見た目。試遊で決め直す。
 * @type {Readonly<{sizeRatio: number, swayRatio: number, swayMs: number, swaySlotShift: number, countColor: string}>}
 * - sizeRatio: 炎の大きさ（兵の大きさ `troops.size` に対する割合。絵の範囲の長い方の辺＝縦）
 * - swayRatio: ゆらぎの大きさ（炎の大きさに対する割合。大きさをこの幅で増減する）
 * - swayMs: ゆらぎの周期（ms）
 * - swaySlotShift: 炎ごとのゆらぎのずれ（周期に対する割合。家の番号を掛ける）
 * - countColor: 人数の表示の「火N」の文字の色
 */
export const EMBER_LOOKS = Object.freeze({
  sizeRatio: 0.9,
  swayRatio: 0.08,
  swayMs: 600,
  swaySlotShift: 0.37,
  countColor: '#ff7a3c',
});
