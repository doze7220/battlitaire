/**
 * 責務: 毒キノコ（mushroom）1種の見え方の値（絵・攻防の見せ方・速さ・駆け寄り・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 毒キノコの見え方（絵の敵）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const mushroomLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'mushroom',
    width: 150.5,
    height: 120,
    centerDx: -18.5,
    bottomDy: 34,
    shield: Object.freeze({ cx: 0.5, cy: 0.55, w: 0.75, h: 0.5 }),
    hit: 0.88,
    mouth: null,
    shieldMax: null,
    shieldCount: null,
    minScale: 1,
  }),
  horde: null,
  minion: null,
  siege: null,
  show: Object.freeze({
    body: 'figure',
    attacks: Object.freeze({ default: 'dash' }),
    heavy: Object.freeze(['heavy']),
    charge: Object.freeze([]),
    dents: false,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: Object.freeze({ goMs: 750, backMs: 750, advanceMs: 300, hops: 3, backHops: 3, advanceHops: 1, hopHeight: 45, power: 1 }),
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
