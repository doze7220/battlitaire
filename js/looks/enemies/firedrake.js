/**
 * 責務: ファイアドレイク（firedrake）1種の見え方の値（絵・口の位置・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * ファイアドレイクの見え方（絵の敵。爪は打撃、ブレス `breath` は口から炎を出す）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const firedrakeLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'firedrake',
    height: 200,
    lift: 0,
    shield: Object.freeze({ cx: 0.47, cy: 0.49, w: 0.6, h: 0.3 }),
    hit: 0.15,
    mouth: Object.freeze({ x: 0.03, y: 0.3 }),
    intent: Object.freeze({ x: 0.25, gap: null }),
    shieldMax: null,
    shieldCount: null,
    minScale: 1,
  }),
  horde: null,
  minion: null,
  siege: null,
  show: Object.freeze({
    body: 'figure',
    attacks: Object.freeze({ default: 'strike', breath: 'flames' }),
    heavy: Object.freeze(['breath']),
    charge: Object.freeze(['inhale']),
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
