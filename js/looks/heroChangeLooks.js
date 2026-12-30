/**
 * 責務: 英雄の姿が変わる演出の見え方（札に重ねる光の色・濃さ・広がりと、「〜になった！」の文字の色・字体・位置）を凍結して持つ。
 * 何も import しない値の表だけで、描く関数は持たない。描くのは js/view/heroChangeView.js。
 */

/**
 * 姿が変わる演出の見え方。試遊で決め直す。
 * @type {Readonly<{lightColor: string, lightAlpha: number, spreadPx: number, spreadSteps: number, spreadAlpha: number, radius: number, textGap: number, font: string, textColor: string, strokeColor: string, strokeWidth: number, maxW: number}>}
 * - lightColor: 光の色
 * - lightAlpha: 光が一番強い時の、札の上に重ねる濃さ（0〜1）
 * - spreadPx: 光が一番強い時に札の外へ広がる幅（px）
 * - spreadSteps: 外の光を重ねる段の数
 * - spreadAlpha: 外の光の1段の濃さ（0〜1。段が重なる内側ほど濃く見える）
 * - radius: 光の角丸の、札の端での半径（px）
 * - textGap: 文字の中心から、札の並びの上端までの上への距離（px）
 * - font: 文字の字体
 * - textColor: 文字の色
 * - strokeColor: 文字の縁の色
 * - strokeWidth: 文字の縁の太さ（px）
 * - maxW: 文字の最大の幅（px）
 */
export const HERO_CHANGE_LOOKS = Object.freeze({
  lightColor: '#fffbe0',
  lightAlpha: 0.95,
  spreadPx: 18,
  spreadSteps: 4,
  spreadAlpha: 0.25,
  radius: 7,
  textGap: 30,
  font: 'bold 40px sans-serif',
  textColor: '#ffe36a',
  strokeColor: 'rgba(62, 28, 0, 0.95)',
  strokeWidth: 7,
  maxW: 360,
});
