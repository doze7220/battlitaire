/**
 * 責務: ゴブリン（goblins）1種の見え方の値（群れの絵・攻防の見せ方・速さ）を凍結して持つ。
 * 何も import しない。
 */

/**
 * ゴブリンの見え方（群れの標準の大きさと範囲）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const goblinsLook = Object.freeze({
  figure: null,
  horde: Object.freeze({
    skin: Object.freeze({ body: 'goblin', item: null, bake: 'goblin' }),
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
    swordsReturn: false,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: null,
  }),
});
