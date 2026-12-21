/**
 * 責務: エルダーリッチ（elderLich）1種の見え方の値（絵・子の亡者の絵と大きさ・攻防の見せ方・速さ・予告の札の並び。ふだんは攻撃＋亡者と防御、準備のターンは亡者・防御・デスの量、スタンは「スタン」＋亡者、デスは「デス」の文字＋攻撃＋亡者と防御）を凍結して持つ。
 * 何も import しない。
 */

/**
 * エルダーリッチの見え方（ACT2 のボス。絵の敵で、ふだんはふつうの打撃（振りかぶらない）。ときどきデス詠唱の準備・スタン・デスのターンがある。亡者は `minion` で持ち、`horde` は null）。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const elderLichLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'elderLich',
    width: 110.3,
    height: 160,
    centerDx: 0,
    bottomDy: 62,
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
  // 子を持つ敵の並び: main は1枚目に「デス」の文字（デスのターンだけ）・攻撃の側・「+子」（攻撃の側がなければ子だけの札。スタンは「スタン」＋子）、2枚目に防御、3枚目にデスの量（準備のターンだけ）。sub はサブ行動予告エリアの印の札、兵器の札
  intent: Object.freeze({
    main: Object.freeze([
      Object.freeze(['omen', 'attack', 'minions']),
      Object.freeze(['defense']),
      Object.freeze(['chant']),
    ]),
    sub: Object.freeze([
      Object.freeze(['mark']),
      Object.freeze(['siege']),
    ]),
  }),
});
