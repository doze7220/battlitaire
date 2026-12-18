/**
 * 責務: 狼の群れ（wolf）1種の見え方の値（群れの絵・大きさと並ぶ場所・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 狼の群れの見え方（`place` の値は標準と同じ。試遊で決め直す。群れの体がための姿勢を見せる）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const wolfLook = Object.freeze({
  figure: null,
  horde: Object.freeze({
    skin: Object.freeze({ body: 'wolf', bake: 'wolf' }),
    attackSkin: Object.freeze({ body: 'wolfSword', bake: 'wolfSword' }),
    guardSkin: Object.freeze({ body: 'wolfShield', bake: 'wolfShield' }),
    place: Object.freeze({
      size: 24,
      bands: false,
      area: Object.freeze({ x: 580, w: 110 }),
      enemy: Object.freeze({ x: 455, w: 45 }),
      enemyGuard: Object.freeze({ x: 525, w: 35 }),
    }),
  }),
  minion: null,
  siege: null,
  show: Object.freeze({
    body: 'horde',
    attacks: Object.freeze({ default: 'march' }),
    heavy: Object.freeze(['heavy']),
    charge: Object.freeze(['charge']),
    dents: false,
    hordeCharge: true,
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
