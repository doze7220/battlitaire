/**
 * 責務: ヒュドラ（hydra）1種の見え方の値（胴体の絵・首の絵と置き場所・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * ヒュドラの見え方（絵の敵。攻撃は打撃で駆け寄らない。首を最大4本、胴体の絵の上に重ねて描く）。
 * `figure.heads.spots` は首の番号の順（盾・剣・修理・城の首）の付け根の位置（右向きの絵の座標で、体の枠に対する割合）。
 * 予告の札の `bites` は首ごとの噛む先と量、`omen` は構えの次の行動の文字、`regen` は全回復の準備の文字。値はすべて初期値で、試遊で決め直す。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const hydraLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'hydra',
    width: 160.6,
    height: 200,
    lift: 0,
    shield: Object.freeze({ cx: 0.53, cy: 0.49, w: 0.6, h: 0.3 }),
    hit: 0.85,
    mouth: null,
    intent: Object.freeze({ x: 0.75, gap: null }),
    shieldMax: null,
    shieldCount: null,
    minScale: 1,
    heads: Object.freeze({
      sprite: 'hydraHead',
      height: 80,
      reach: 40,
      spots: Object.freeze([
        Object.freeze({ x: 0.8, y: 0.40 }),
        Object.freeze({ x: 0.68, y: 0.30 }),
        Object.freeze({ x: 0.56, y: 0.22 }),
        Object.freeze({ x: 0.44, y: 0.16 }),
      ]),
    }),
  }),
  horde: null,
  minion: null,
  siege: null,
  show: Object.freeze({
    body: 'figure',
    attacks: Object.freeze({ default: 'strike' }),
    heavy: Object.freeze([]),
    charge: Object.freeze(['brace']),
    dents: false,
    swordsReturn: false,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: null,
    flight: null,
  }),
  intent: Object.freeze({
    cards: Object.freeze([
      Object.freeze(['attack', 'bites', 'omen', 'regen', 'defense']),
      Object.freeze(['mark']),
      Object.freeze(['siege']),
    ]),
  }),
});
