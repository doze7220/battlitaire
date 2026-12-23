/**
 * 責務: 黒騎士（blackKnight）1種の見え方の値（絵・攻防の見せ方・駆け寄り・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 黒騎士の見え方（ボス。絵の敵で、斬るはふつうの打撃、復讐の剣は駆け寄る重い攻撃。振りかぶらない。復讐の剣の量と残りターンはサブ行動予告エリアの札）。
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
    attacks: Object.freeze({ default: 'strike', revenge: 'dash' }),
    heavy: Object.freeze(['revenge']),
    charge: Object.freeze([]),
    dents: false,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: Object.freeze({ goMs: 450, backMs: 650, advanceMs: 220, hops: 0, backHops: 0, advanceHops: 0, hopHeight: 0, power: 2.4 }),
    flight: null,
  }),
  intent: Object.freeze({
    main: Object.freeze([
      Object.freeze(['attack', 'defense']),
    ]),
    sub: Object.freeze([
      Object.freeze(['revenge']),
      Object.freeze(['mark']),
      Object.freeze(['siege']),
    ]),
  }),
});
