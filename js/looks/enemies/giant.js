/**
 * 責務: 巨人（giant）1種の見え方の値（絵・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 巨人の見え方（絵の敵。打撃で攻め、振りかぶりでため、`default` が大きな一撃）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const giantLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'giant',
    width: 137.9,
    height: 200,
    lift: 0,
    shield: Object.freeze({ cx: 0.59, cy: 0.39, w: 0.7, h: 0.3 }),
    hit: 0.85,
    mouth: null,
    intent: Object.freeze({ x: 0.68, gap: null }),
    shieldMax: null,
    shieldCount: null,
    minScale: 1,
  }),
  horde: null,
  minion: null,
  siege: null,
  show: Object.freeze({
    body: 'figure',
    attacks: Object.freeze({ default: 'strike' }),
    heavy: Object.freeze(['default']),
    charge: Object.freeze(['default']),
    dents: false,
    swordsReturn: false,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: null,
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
