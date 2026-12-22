/**
 * 責務: 盤面の印（状態異常防御がまだ使えることを背景に出す星と丸）の大きさと濃さを凍結して持つ。
 * 何も import しない値の表だけで、描く関数は持たない。場所は js/view/ailmentGuardMarkView.js が列の配置から求める。
 */

/**
 * 盤面の印の見た目。試遊で決め直す。
 * @type {Readonly<{size: number, alpha: number}>}
 * - size: 印の直径（px。絵の範囲の長い方の辺）
 * - alpha: 濃さ（0〜1。印全体を1枚の絵として薄くする）
 */
export const AILMENT_GUARD_MARK_LOOKS = Object.freeze({
  size: 400,
  alpha: 0.15,
});
