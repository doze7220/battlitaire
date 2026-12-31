/** 責務: 地図の画面の動き（ACT の題・現れ・✗・選べる地点の輪・修理の兵の移動と工事・消え）の長さと見え方の値を1か所に凍結して持つ。時間はミリ秒。試遊で決め直す。 */

/**
 * 地図の画面の動きの設定。演出の速さの設定には合わせない（一定の長さ）。
 * @typedef {Object} MapAnim
 * @property {number} titleMs ACT の題の全体の長さ
 * @property {number} titleFadeMs ACT の題が現れる・消える長さ
 * @property {number} titleScaleFrom ACT の題が現れ始めるときの倍率
 * @property {number} fadeInMs 地図が現れる長さ
 * @property {number} crossMs 倒した敵に ✗ が付く長さ
 * @property {number} crossScaleFrom ✗ が現れ始めるときの倍率
 * @property {number} chooseGuardMs 選べるようになってから、タップを受け始めるまでの間（題・現れを飛ばす連打で道が決まらないように）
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
  chooseGuardMs: 200,
  pulseMs: 1100,
  dashSpeed: 40,
  closeMs: 300,
});

/**
 * 修理の兵の移動と工事の設定。全体は約2秒。
 * @typedef {Object} MarchAnim
 * @property {number} soldiers 兵の人数
 * @property {number} marchMs 全員が前の砦から新しい砦の場所へ移り終わるまでの長さ
 * @property {number} soldierGapMs 1人ごとの出発の遅れ
 * @property {number} laneWidth 道の上の列のばらつきの幅（px）
 * @property {number} spreadFrom 工事の場所の周りへ散り始める、道の割合
 * @property {number} siteRadiusX 工事の場所の周りに立つ輪の横の半径（px）
 * @property {number} siteRadiusY 工事の場所の周りに立つ輪の縦の半径（px）
 * @property {number} hopMs 歩く跳ねの速さ（正弦の1ラジアンの長さ）
 * @property {number} hopHeight 歩く跳ねの高さ（px）
 * @property {number} hammerLeadMs 着いてから最初のとんかちまでの間
 * @property {number} hammerGapMs とんかちの間隔
 * @property {number} hammerCount とんかちの回数
 * @property {number} swing とんかちを振る傾き（ラジアン）
 * @property {number} smokeMs 煙が消えるまでの長さ
 * @property {number} smokePerHit とんかち1回の煙の数
 * @property {number} smokeAtDone 砦が建つ時の煙の数
 * @property {number} smokeReach 煙の広がり（px）
 * @property {number} smokeReachAtDone 砦が建つ時の煙の広がり（px）
 * @property {number} smokeLift 煙が出る所の足元からの高さ（px）
 * @property {number} smokeRise 煙がのぼる高さ（px）
 * @property {number} halfBuilt 工事の間に伸びる砦の高さの倍率
 * @property {number} popMs 砦がぽんと建つ長さ
 * @property {number} cheerMs 喜んで跳ねる速さ（正弦の1ラジアンの長さ）
 * @property {number} cheerHeight 喜んで跳ねる高さ（px）
 * @property {number} doneMs 砦が建ってから地図が消え始めるまでの長さ
 */

/**
 * 修理の兵の移動と工事の設定（凍結）。
 * @type {Readonly<MarchAnim>}
 */
export const MARCH_ANIM = Object.freeze({
  soldiers: 14,
  marchMs: 850,
  soldierGapMs: 24,
  laneWidth: 24,
  spreadFrom: 0.75,
  siteRadiusX: 48,
  siteRadiusY: 17,
  hopMs: 42,
  hopHeight: 7,
  hammerLeadMs: 40,
  hammerGapMs: 160,
  hammerCount: 4,
  swing: 0.4,
  smokeMs: 380,
  smokePerHit: 3,
  smokeAtDone: 8,
  smokeReach: 40,
  smokeReachAtDone: 66,
  smokeLift: 26,
  smokeRise: 16,
  halfBuilt: 0.6,
  popMs: 260,
  cheerMs: 50,
  cheerHeight: 9,
  doneMs: 560,
});
