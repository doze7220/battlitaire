/**
 * 責務: 骸骨（skeletons）1種の見え方の値（群れの絵・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 骸骨の見え方（群れの標準の大きさと範囲）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const skeletonsLook = Object.freeze({
  figure: null,
  horde: Object.freeze({
    skin: Object.freeze({ body: 'skeleton', bake: 'skeleton' }),
    attackSkin: Object.freeze({ body: 'skeletonSword', bake: 'skeletonSword' }),
    guardSkin: Object.freeze({ body: 'skeletonShield', bake: 'skeletonShield' }),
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
