/**
 * 責務: 侵略軍（invaders）1種の見え方の値（群れの絵・大きさと並ぶ場所・攻城兵器の配置・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 侵略軍の見え方。群れは兵器の場所を空けて右へ寄せ、兵器（`siege`）は侵略軍の兵（高さ 24）より大きく、巨人・ゴーレム（高さ 200）より小さい。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const invadersLook = Object.freeze({
  figure: null,
  horde: Object.freeze({
    skin: Object.freeze({ body: 'invader', bake: 'invader' }),
    attackSkin: Object.freeze({ body: 'invaderSword', bake: 'invaderSword' }),
    guardSkin: Object.freeze({ body: 'invaderShield', bake: 'invaderShield' }),
    place: Object.freeze({
      size: 24,
      bands: false,
      area: Object.freeze({ x: 618, w: 80 }),
      enemy: Object.freeze({ x: 420, w: 36 }),
      enemyGuard: Object.freeze({ x: 466, w: 28 }),
    }),
  }),
  minion: null,
  siege: Object.freeze({
    sprite: 'catapult',
    cx: 556,
    width: 100.1,
    height: 96,
    hit: 0.85,
    shot: Object.freeze({ x: 0.85, y: 0.1 }),
    intentDy: 14,
  }),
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
