/**
 * 責務: グリフォン（griffon）1種の見え方の値（絵・攻防の見せ方・急降下と飛び立つの値・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * グリフォンの見え方（絵の敵。ふつうの攻撃は打撃、強襲 `swoop` は上から急降下する。口はない）。
 * 値は初期値で、試遊で決め直す。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const griffonLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'griffon',
    width: 160.6,
    height: 200,
    lift: 0,
    shield: Object.freeze({ cx: 0.53, cy: 0.49, w: 0.6, h: 0.3 }),
    hit: 0.85,
    mouth: null,
    intent: Object.freeze({ x: 0.75, gap: null }),
    shieldMax: null,
    shieldCount: null,
    minScale: 1,
  }),
  horde: null,
  minion: null,
  siege: null,
  show: Object.freeze({
    body: 'figure',
    attacks: Object.freeze({ default: 'strike', swoop: 'swoop' }),
    heavy: Object.freeze(['swoop']),
    charge: Object.freeze([]),
    dents: false,
    swordsReturn: false,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    // 急降下（強襲）の駆け寄り。goMs＝上から一番目の的まで降りる時間、advanceMs＝次の的（剣の兵・城）へ詰める時間、backMs＝元の位置へ戻る時間
    dash: Object.freeze({ goMs: 380, backMs: 600, advanceMs: 200, hops: 0, backHops: 0, advanceHops: 0, hopHeight: 0, power: 2.4 }),
    flight: Object.freeze({ riseHeight: 200, riseMs: 450, leaveHeight: 420, leaveMs: 500, landMs: 550 }),
  }),
  intent: Object.freeze({
    cards: Object.freeze([
      Object.freeze(['attack', 'strikeOrder', 'defense']),
      Object.freeze(['mark']),
      Object.freeze(['siege']),
    ]),
  }),
});
