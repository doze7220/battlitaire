/**
 * 責務: ゴブリンキング（goblinKing）1種の見え方の値（取り巻きを連れた小さな王。王は絵、取り巻きはゴブリンの群れで上下の帯に並ぶ。攻撃は剣のゴブリンが攻めてくる、守りは盾のゴブリンが陣地に並ぶ）を凍結して持つ。
 * 何も import しない。
 */

/**
 * ゴブリンキングの見え方（取り巻きを連れた小さな王。王は絵、取り巻きは上下の帯に並ぶゴブリンの群れ。
 * 攻撃は剣のゴブリンが攻めてくる、守りは盾のゴブリンが陣地に並ぶ）。置き場所・大きさの値はどれも試遊で決め直す。
 *
 * figure（発注者が絵を描くときの目安）:
 * - 絵の原点は全部の絵の敵と同じ置き場所で、王の体の枠は centerDx で原点から後ろ（画面の右）へずらしてある（守りの陣地と重ならないため）。
 * - 差し替える絵は、右向きのエディタの座標（エディタの px ＝ 画面の px × 2）で、体の枠の所に描く。今の値では x −226〜−154・y −40〜+32（幅・高さ 約 72）。体の枠の値を変えたら、描く所も合わせる。
 * - 今の絵は仮の絵（大きく、縮めずに描く）。差し替えるまでは体の枠からはみ出して見える。
 * - minScale は 1 のままにする（縮む軸は絵の原点なので、1 未満にすると王が原点の方へ寄って縮む）。
 *
 * burrow（穴を掘るときの穴掘りと穴。値はどれも試遊で決め直す）:
 * - wait は穴を掘ったターンに穴掘りが待つ足元の範囲（盾のゴブリンの陣地と王の間）。rows 段の格子を左の列から詰める。
 * - raid は次のターンに穴掘りが出る城の前の穴の範囲。城の体の右端（約 318）が盾の兵の陣地（x 300〜400）の左端より右にあり、城と盾の陣地の間に隙間がないので、盾の陣地の中の城に一番近い所（守りのドームの右の縁より右）に置く。jitterX・jitterY は穴の並びの番号から決まる散らしの幅。
 * - 絵を差し替えるときに見直す値: size（並べ方の段の間・剣が当たって止まる x・もぐるときの切り抜きの高さ）、wait（範囲と段の数）、raid（範囲と散らしの幅。穴の大きさが変わったら wait の段の間も見る）。時間は js/anim/battleAnimConfig.js の burrow* で、絵では変わらない。
 * - intent.sub の 'burrow' は、予告の札の部分の組み立てを足す作業で加える。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const goblinKingLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'goblinKing',
    width: 36,
    height: 36,
    centerDx: -95,
    bottomDy: 16,
    shield: null,
    hit: 0.85,
    mouth: null,
    shieldMax: null,
    shieldCount: null,
    minScale: 1,
  }),
  horde: Object.freeze({
    skin: Object.freeze({ body: 'goblin', bake: 'goblin' }),
    attackSkin: Object.freeze({ body: 'goblinSword', bake: 'goblinSword' }),
    guardSkin: Object.freeze({ body: 'goblinShield', bake: 'goblinShield' }),
    place: Object.freeze({
      size: 24,
      bands: true,
      area: null,
      enemy: Object.freeze({ x: 455, w: 45 }),
      enemyGuard: Object.freeze({ x: 525, w: 35 }),
      bandSpan: Object.freeze({ x: 590, w: 115 }),
    }),
  }),
  minion: null,
  siege: null,
  burrow: Object.freeze({
    sprite: 'goblinDigger',
    holeSprite: 'goblinHole',
    size: 24,
    wait: Object.freeze({ x: 575, y: 145, w: 45, h: 190, rows: 7 }),
    raid: Object.freeze({ x: 330, y: 175, w: 30, h: 130, rows: 5, jitterX: 8, jitterY: 6 }),
  }),
  show: Object.freeze({
    body: 'retinue',
    attacks: Object.freeze({ default: 'march' }),
    heavy: Object.freeze([]),
    charge: Object.freeze([]),
    dents: false,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: null,
    flight: null,
  }),
  intent: Object.freeze({
    main: Object.freeze([
      Object.freeze(['attack', 'defense']),
    ]),
    sub: Object.freeze([
      Object.freeze(['mark']),
      Object.freeze(['siege']),
    ]),
  }),
});
