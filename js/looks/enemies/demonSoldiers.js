/**
 * 責務: 魔族の兵（demonSoldiers）1種の見え方の値（群れの絵・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 魔族の兵の見え方（群れの標準の大きさと範囲）。
 * 体が黒いので、夜の背景に溶けないよう、絵の輪郭の線を明るい色で描く。絵を差し替えるときも輪郭を明るくする。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const demonSoldiersLook = Object.freeze({
  figure: null,
  horde: Object.freeze({
    skin: Object.freeze({ body: 'demon', bake: 'demon' }),
    attackSkin: Object.freeze({ body: 'demonSword', bake: 'demonSword' }),
    guardSkin: Object.freeze({ body: 'demonShield', bake: 'demonShield' }),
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
      Object.freeze(['attack', 'defense']),
    ]),
    sub: Object.freeze([
      Object.freeze(['mark']),
      Object.freeze(['siege']),
    ]),
  }),
});
