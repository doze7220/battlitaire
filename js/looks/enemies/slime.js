/**
 * 責務: スライム（slime）1種の見え方の値（絵・子の絵と大きさ・攻防の見せ方・速さ・駆け寄り・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * スライムの見え方（絵の敵。子は `minion` で持ち、`horde` は null。体に当たるとへこみ、HP が減ると縮む）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const slimeLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'slime',
    width: 150.5,
    height: 120,
    centerDx: -70.5,
    bottomDy: 55.5,
    shield: Object.freeze({ cx: 0.5, cy: 0.55, w: 0.75, h: 0.5 }),
    hit: 0.88,
    mouth: null,
    shieldMax: null,
    shieldCount: null,
    minScale: 0.5,
  }),
  horde: null,
  minion: Object.freeze({
    skin: Object.freeze({ body: 'slimeChild', bake: 'slimeChild' }),
    size: 24,
  }),
  siege: null,
  show: Object.freeze({
    body: 'figure',
    attacks: Object.freeze({ default: 'dash' }),
    heavy: Object.freeze([]),
    charge: Object.freeze([]),
    dents: true,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: Object.freeze({ goMs: 750, backMs: 750, advanceMs: 300, hops: 3, backHops: 3, advanceHops: 1, hopHeight: 45, power: 1 }),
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
