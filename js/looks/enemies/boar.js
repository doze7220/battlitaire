/**
 * 責務: 猪の親子（boar）1種の見え方の値（親の絵・子のうり坊の群れ・攻防の見せ方・速さ・駆け寄り・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 猪の親子の見え方。親は絵（`figure`）、子のうり坊は群れ（`horde`。`bands: true` で親の絵の上下の帯に並べる）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const boarLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'boar',
    width: 136.0,
    height: 100,
    lift: 45,
    shield: Object.freeze({ cx: 0.65, cy: 0.55, w: 0.55, h: 0.6 }),
    hit: 0.88,
    mouth: null,
    intent: Object.freeze({ x: 0.5, gap: null }),
    shieldMax: null,
    shieldCount: null,
    minScale: 1,
  }),
  horde: Object.freeze({
    skin: Object.freeze({ body: 'uribo', bake: 'uribo' }),
    attackSkin: Object.freeze({ body: 'uriboSword', bake: 'uriboSword' }),
    guardSkin: Object.freeze({ body: 'uriboShield', bake: 'uriboShield' }),
    place: Object.freeze({
      size: 24,
      bands: true,
      area: null,
      enemy: Object.freeze({ x: 455, w: 45 }),
      enemyGuard: Object.freeze({ x: 525, w: 35 }),
    }),
  }),
  minion: null,
  siege: null,
  show: Object.freeze({
    body: 'brood',
    attacks: Object.freeze({ default: 'march', rush: 'dash', bigRush: 'dash' }),
    heavy: Object.freeze(['bigRush']),
    charge: Object.freeze(['rage']),
    dents: false,
    swordsReturn: false,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: Object.freeze({ goMs: 450, backMs: 650, advanceMs: 220, hops: 0, backHops: 0, advanceHops: 0, hopHeight: 0, power: 2.4 }),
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
