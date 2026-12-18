/**
 * 責務: ネクロマンサー（necromancer）1種の見え方の値（絵・子の亡者の絵と大きさ・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * ネクロマンサーの見え方（絵の敵。亡者は `minion` で持ち、`horde` は null）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const necromancerLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'necromancer',
    width: 110.3,
    height: 160,
    centerDx: -23,
    bottomDy: 55,
    shield: Object.freeze({ cx: 0.59, cy: 0.39, w: 0.7, h: 0.3 }),
    hit: 0.85,
    mouth: null,
    shieldMax: null,
    shieldCount: null,
    minScale: 1,
  }),
  horde: null,
  minion: Object.freeze({
    skin: Object.freeze({ body: 'undead', bake: 'undead' }),
    size: 24,
  }),
  siege: null,
  show: Object.freeze({
    body: 'figure',
    attacks: Object.freeze({ default: 'strike' }),
    heavy: Object.freeze([]),
    charge: Object.freeze([]),
    dents: false,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: null,
    flight: null,
  }),
  // 子を持つ敵の並び: main は1枚目に攻撃の側と「+子」（攻撃の側がなければ子だけの札）、2枚目に防御。sub はサブ行動予告エリアの印の札、兵器の札
  intent: Object.freeze({
    main: Object.freeze([
      Object.freeze(['attack', 'minions']),
      Object.freeze(['defense']),
    ]),
    sub: Object.freeze([
      Object.freeze(['mark']),
      Object.freeze(['siege']),
    ]),
  }),
});
