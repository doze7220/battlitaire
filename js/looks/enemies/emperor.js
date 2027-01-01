/**
 * 責務: 皇帝（emperor）1種の見え方の値（絵・軍勢の兵（敵の種類 `imperialSoldiers`（帝国兵）とは別）の群れ・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * 皇帝の見え方。皇帝は絵（`figure`）、軍勢の兵は群れ（`horde`。`bands: true` で皇帝の絵の上下の帯に並べる）。
 * ふだんは剣の軍勢の兵が画面の外から攻めてき（`march`）、総攻撃は軍勢の並んでいた場所から押し寄せ（`sortie`）、構えのターンは振りかぶる（`charge`）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const emperorLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'emperor',
    width: 137.9,
    height: 200,
    centerDx: -18,
    bottomDy: 32,
    shield: Object.freeze({ cx: 0.59, cy: 0.39, w: 0.7, h: 0.3 }),
    hit: 0.85,
    mouth: null,
    shieldMax: null,
    shieldCount: null,
    legionCount: Object.freeze({ x: -0.1, y: 0.79 }),
    minScale: 1,
  }),
  horde: Object.freeze({
    skin: Object.freeze({ body: 'imperial', bake: 'imperial' }),
    attackSkin: Object.freeze({ body: 'imperialSword', bake: 'imperialSword' }),
    guardSkin: Object.freeze({ body: 'imperialShield', bake: 'imperialShield' }),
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
    body: 'legion',
    attacks: Object.freeze({ default: 'march', onslaught: 'sortie' }),
    heavy: Object.freeze(['onslaught']),
    charge: Object.freeze(['rally']),
    dents: false,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: null,
    flight: null,
  }),
  intent: Object.freeze({
    main: Object.freeze([
      Object.freeze(['attack', 'defense', 'rally']),
    ]),
    sub: Object.freeze([
      Object.freeze(['mark']),
      Object.freeze(['siege']),
    ]),
  }),
});
