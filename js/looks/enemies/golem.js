/**
 * 責務: ゴーレム（golem）1種の見え方の値（絵・攻防の見せ方・速さ・駆け寄り・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * ゴーレムの見え方（絵の敵。シールドの印は上限 10 で数字を出し、体当たり `tackle` で駆け寄る）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const golemLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'golem',
    width: 137.9,
    height: 200,
    lift: 0,
    shield: Object.freeze({ cx: 0.59, cy: 0.39, w: 0.7, h: 0.3 }),
    hit: 0.85,
    mouth: null,
    intent: Object.freeze({ x: 0.68, gap: null }),
    shieldMax: 10,
    shieldCount: Object.freeze({ x: 1.03, y: 0.39 }),
    minScale: 1,
  }),
  horde: null,
  minion: null,
  siege: null,
  show: Object.freeze({
    body: 'figure',
    attacks: Object.freeze({ default: 'strike', tackle: 'dash' }),
    heavy: Object.freeze(['tackle']),
    charge: Object.freeze(['crouch']),
    dents: false,
    swordsReturn: false,
    hordeCharge: false,
    // この値は絵の敵のゴーレムではヒットストップが2倍になるだけ。`moveScale` は敵の側の兵が出る・進む動きの長さに効き、絵の敵には効かない。
    pace: Object.freeze({ moveScale: 1.5, stopScale: 2 }),
    dash: Object.freeze({ goMs: 450, backMs: 650, advanceMs: 220, hops: 0, backHops: 0, advanceHops: 0, hopHeight: 0, power: 2.4 }),
    flight: null,
  }),
  intent: Object.freeze({
    cards: Object.freeze([
      Object.freeze(['attack', 'defense']),
      Object.freeze(['mark']),
      Object.freeze(['siege']),
    ]),
  }),
});
