/**
 * 責務: 敵が次の形態へ変身する演出（弾の吸い込みと強くなった量の文字を含む）の時間・大きさ・震え・光の強さを1か所に凍結して持つ。
 * これらの数値は、ほかのファイルに書かない。
 */

/**
 * 変身の演出の設定（時間の単位はミリ秒、長さは論理座標の px）。区切りの間に何が出るかは `transformShow.js` の `sampleTransform` と `absorbShow.js` が決める。時刻 0 が変身の始まりで、弾の吸い込みはその前（負の時刻）に置く。
 * @typedef {Object} TransformAnim
 * @property {number} totalMs 時刻 0 から変身の終わりまでの長さ（吸い込みは含まない）。効果音 `transform` の長さと同じにする（音の終わりに次の曲の頭をつなぐ）。
 * @property {number} shadowFromMs 元の形態の影が濃くなり始める時刻。ここまでに震えが始まり、光の弾が消える。
 * @property {number} swapFromMs 影の形が替わり始める時刻（元の形態の絵が消える）。震えと光はここで一番強い。
 * @property {number} revealFromMs 次の形態の影が晴れ始める時刻（次の形態の絵が出る）。震えと光はここから弱まり、終わりで 0 になる。
 * @property {number} shakeStartPx `shadowFromMs` の時点の震えの幅（中心からの片側）。試遊で決め直す。
 * @property {number} shakePx 震えの一番大きい幅（中心からの片側）。試遊で決め直す。
 * @property {number} shakePeriodMs 震えの1往復の長さ。試遊で決め直す。
 * @property {number} lightStart `shadowFromMs` の時点の光の強さ（0〜1。一番強いときが 1）。試遊で決め直す。
 * @property {number} absorbMs 光の弾が動き出してから体に着くまでの長さ（弾の数によらない）。試遊で決め直す。
 * @property {number} absorbShrink 体に着く時の弾の大きさの倍率。試遊で決め直す。
 * @property {number} absorbFadeFrom 弾が薄れ始める進み具合（0〜1 未満）。試遊で決め直す。
 * @property {number} flashMs 弾が着いた時の体の光が消えるまでの長さ。試遊で決め直す。
 * @property {number} flashPeak 弾が着いた時の体の光の強さ（0〜1）。試遊で決め直す。
 * @property {number} callMs 強くなった量の文字が出てから消えるまでの時間。試遊で決め直す。
 * @property {number} callPopMs 強くなった量の文字がぽんと出る（大きさが戻る）時間。試遊で決め直す。
 * @property {number} callPopScale 強くなった量の文字が出る瞬間の大きさの倍率（1 へ戻る）。試遊で決め直す。
 * @property {number} callFadeMs 強くなった量の文字が終わりで薄くなる時間。試遊で決め直す。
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
  absorbMs: 600,
  absorbShrink: 0.4,
  absorbFadeFrom: 0.8,
  flashMs: 350,
  flashPeak: 0.9,
  callMs: 2000,
  callPopMs: 180,
  callPopScale: 1.2,
  callFadeMs: 300,
});
