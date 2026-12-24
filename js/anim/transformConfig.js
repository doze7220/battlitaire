/**
 * 責務: 敵が次の形態へ変身する演出の時間・震え・光の強さを1か所に凍結して持つ。
 * これらの数値は、ほかのファイルに書かない。
 */

/**
 * 変身の演出の設定（時間の単位はミリ秒、長さは論理座標の px）。区切りの間に何が出るかは `transformShow.js` の `sampleTransform` が決める。
 * @typedef {Object} TransformAnim
 * @property {number} totalMs 演出全体の長さ。効果音 `transform` の長さと同じにする（音の終わりに次の曲の頭をつなぐ）。
 * @property {number} shadowFromMs 元の形態の影が濃くなり始める時刻。ここまでに震えが始まり、光の弾が消える。
 * @property {number} swapFromMs 影の形が替わり始める時刻（元の形態の絵が消える）。震えと光はここで一番強い。
 * @property {number} revealFromMs 次の形態の影が晴れ始める時刻（次の形態の絵が出る）。震えと光はここから弱まり、終わりで 0 になる。
 * @property {number} shakeStartPx `shadowFromMs` の時点の震えの幅（中心からの片側）。試遊で決め直す。
 * @property {number} shakePx 震えの一番大きい幅（中心からの片側）。試遊で決め直す。
 * @property {number} shakePeriodMs 震えの1往復の長さ。試遊で決め直す。
 * @property {number} lightStart `shadowFromMs` の時点の光の強さ（0〜1。一番強いときが 1）。試遊で決め直す。
 */

/**
 * 変身の演出の設定。
 * @type {Readonly<TransformAnim>}
 */
export const TRANSFORM_ANIM = Object.freeze({
  totalMs: 3850,
  shadowFromMs: 500,
  swapFromMs: 1600,
  revealFromMs: 2800,
  shakeStartPx: 2,
  shakePx: 7,
  shakePeriodMs: 90,
  lightStart: 0.25,
});
