/**
 * 責務: 帝国兵（imperialSoldiers）1種の見え方の値（群れの絵・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 帝国兵の見え方（群れの標準の大きさと範囲）。絵と焼き付けは帝国軍・皇帝と同じ識別子で、焼き付けの1枚を共有する。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const imperialSoldiersLook = Object.freeze({
  figure: null,
  horde: Object.freeze({
    skin: Object.freeze({ body: 'imperial', bake: 'imperial' }),
    attackSkin: Object.freeze({ body: 'imperialSword', bake: 'imperialSword' }),
    guardSkin: Object.freeze({ body: 'imperialShield', bake: 'imperialShield' }),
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
