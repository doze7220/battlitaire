/**
 * 責務: 魔王（demonLord）1種の見え方の値（絵・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 魔王の見え方（絵の敵。ふつうの攻撃は打撃、メテオは空から岩を落とす大きな一撃。口から炎は出さず、振りかぶらない）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const demonLordLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'demonLord',
    width: 160.6,
    height: 200,
    centerDx: -18,
    bottomDy: 29,
    shield: Object.freeze({ cx: 0.53, cy: 0.49, w: 0.6, h: 0.3 }),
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
    attacks: Object.freeze({ default: 'strike', meteor: 'meteor' }),
    heavy: Object.freeze(['meteor']),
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
      Object.freeze(['meteor']),
      Object.freeze(['mark']),
      Object.freeze(['siege']),
    ]),
  }),
});
