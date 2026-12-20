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
