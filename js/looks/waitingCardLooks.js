/**
 * 責務: 攻防の後まで待つ札（画面の中央に並べる札）の見え方（周りの光の色・広がり・濃さ・段数と、上下の揺れの幅）を凍結して持つ。
 * 何も import しない値の表だけで、描く関数は持たない。描くのは js/view/waitingCardView.js。
 */

/**
 * 待っている札の見え方。試遊で決め直す。
 * 札の下端に揺れ（`swayPx`）と光（`glowSpread`）を足しても、山札の表の札の上端に届かない値にする。
 * @type {Readonly<{glowColor: string, glowSpread: number, glowAlpha: number, glowSteps: number, glowRadius: number, swayPx: number}>}
 * - glowColor: 光の色
 * - glowSpread: 光が札の外へ広がる幅（px。10 以内）
 * - glowAlpha: 光の1段の濃さ（0〜1。段が重なる内側ほど濃く見える）
 * - glowSteps: 光を重ねる段の数
 * - glowRadius: 光の角丸の、札のすぐ外側での半径（px。広がった分だけ大きくする）
 * - swayPx: 上下の揺れの幅（px。中心から片側。3 以内）
 */
export const WAITING_CARD_LOOKS = Object.freeze({
  glowColor: '#fff3a0',
  glowSpread: 9,
  glowAlpha: 0.14,
  glowSteps: 4,
  glowRadius: 7,
  swayPx: 3,
});
