/**
 * 責務: 英雄の姿が変わる演出（中央の札の光と「〜になった！」の文字・見本の札の出方）の時間と大きさの倍率を1か所に凍結して持つ。
 * これらの数値は、ほかのファイルに書かない。
 */

/**
 * 姿が変わる演出の設定（時間の単位はミリ秒）。時刻 0 が演出の始まり。区切りの間に何が出るかは `heroChangeShow.js` が決める。
 * `swapMs + flashFadeMs` と `swapMs + callPopMs + callFadeMs` は `totalMs` 以下にする。
 * @typedef {Object} HeroChangeAnim
 * @property {number} totalMs 始まりから終わりまでの長さ。試遊で決め直す。
 * @property {number} swapMs 光が一番強くなり、名前・絵・強さが替わる時刻。試遊で決め直す。
 * @property {number} flashFadeMs `swapMs` から光が消えるまでの長さ。試遊で決め直す。
 * @property {number} callPopMs 文字がぽんと出る（大きさが戻る）時間。試遊で決め直す。
 * @property {number} callPopScale 文字が出る瞬間の大きさの倍率（1 へ戻る）。試遊で決め直す。
 * @property {number} callFadeMs 文字が終わりで薄くなる時間。試遊で決め直す。
 * @property {number} guestFromScale 見本の札（魅了で伸びた英雄の、中央に出すだけの札）が出る瞬間の、置き場所に対する大きさの倍率（1 へ寄る。`waitingCards.js` の `addGuest`）。試遊で決め直す。
 */

/**
 * 姿が変わる演出の設定。
 * @type {Readonly<HeroChangeAnim>}
 */
export const HERO_CHANGE_ANIM = Object.freeze({
  totalMs: 1600,
  swapMs: 600,
  flashFadeMs: 400,
  callPopMs: 180,
  callPopScale: 1.25,
  callFadeMs: 250,
  guestFromScale: 0.7,
});
