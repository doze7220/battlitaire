/**
 * 責務: ゴブリンキング（goblinKing）1種の見え方の値（絵・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * ゴブリンキングの見え方（ハリボテのボス。絵の敵で、毎ターンふつうの打撃だけ。振りかぶらない）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const goblinKingLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'goblinKing',
    width: 180,
    height: 147,
    centerDx: 0,
    bottomDy: 70,
    shield: Object.freeze({ cx: 0.5, cy: 0.5, w: 0.6, h: 0.3 }),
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
