/**
 * 責務: 黒騎士（blackKnight）1種の見え方の値（絵・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 黒騎士の見え方（ハリボテのボス。絵の敵で、毎ターンふつうの打撃だけ。振りかぶらない）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const blackKnightLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'blackKnight',
    width: 137.9,
    height: 200,
    centerDx: -19.5,
    bottomDy: 26.5,
    shield: Object.freeze({ cx: 0.59, cy: 0.39, w: 0.7, h: 0.3 }),
    hit: 0.85,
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
    attacks: Object.freeze({ default: 'strike' }),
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
