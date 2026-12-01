/**
 * 責務: ネクロマンサー（necromancer）1種の見え方の値（絵・子の亡者の絵と大きさ・攻防の見せ方・速さ）を凍結して持つ。
 * 何も import しない。
 */

/**
 * ネクロマンサーの見え方（絵の敵。亡者は `minion` で持ち、`horde` は null。本体に当たった剣は城へ帰る）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const necromancerLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'necromancer',
    height: 160,
    lift: 0,
    shield: Object.freeze({ cx: 0.41, cy: 0.39, w: 0.7, h: 0.3 }),
    hit: 0.15,
    mouth: null,
    intent: Object.freeze({ x: 0.32, gap: null }),
    shieldMax: null,
    shieldCount: null,
    minScale: 1,
  }),
  horde: null,
  minion: Object.freeze({
    skin: Object.freeze({ body: 'undead', item: null, bake: 'undead' }),
    size: 24,
  }),
  siege: null,
  show: Object.freeze({
    body: 'figure',
    attacks: Object.freeze({ default: 'strike' }),
    heavy: Object.freeze([]),
    charge: Object.freeze([]),
    dents: false,
    swordsReturn: true,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: null,
  }),
});
