/**
 * 責務: 盗賊団（thieves）1種の見え方の値（群れの絵・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 盗賊団の見え方（群れの標準の大きさと範囲）。予告の札の1枚目に、城に通ったときの行動回数の減り（theft）を並べる。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const thievesLook = Object.freeze({
  figure: null,
  horde: Object.freeze({
    skin: Object.freeze({ body: 'thief', bake: 'thief' }),
    attackSkin: Object.freeze({ body: 'thiefSword', bake: 'thiefSword' }),
    guardSkin: Object.freeze({ body: 'thiefShield', bake: 'thiefShield' }),
    place: null,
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
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: null,
    flight: null,
  }),
  intent: Object.freeze({
    main: Object.freeze([
      Object.freeze(['attack', 'theft', 'defense']),
    ]),
    sub: Object.freeze([
      Object.freeze(['mark']),
      Object.freeze(['siege']),
    ]),
  }),
});
