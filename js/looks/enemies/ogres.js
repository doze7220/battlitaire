/**
 * 責務: オーガ（ogres）1種の見え方の値（群れの絵・大きさと並ぶ場所・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * オーガの見え方（体が大きく、動きと止めが遅い）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const ogresLook = Object.freeze({
  figure: null,
  horde: Object.freeze({
    skin: Object.freeze({ body: 'ogre', bake: 'ogre' }),
    attackSkin: Object.freeze({ body: 'ogreSword', bake: 'ogreSword' }),
    guardSkin: Object.freeze({ body: 'ogreShield', bake: 'ogreShield' }),
    place: Object.freeze({
      size: 48,
      bands: false,
      area: Object.freeze({ x: 605, w: 75 }),
      enemy: Object.freeze({ x: 435, w: 30 }),
      enemyGuard: Object.freeze({ x: 525, w: 25 }),
    }),
  }),
  minion: null,
  siege: null,
  show: Object.freeze({
    body: 'horde',
    attacks: Object.freeze({ default: 'march' }),
    heavy: Object.freeze([]),
    charge: Object.freeze([]),
    dents: false,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1.5, stopScale: 2 }),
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
