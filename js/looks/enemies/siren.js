/**
 * 責務: セイレーン（siren）1種の見え方の値（絵・口の位置・攻防の見せ方・速さ・予告の札の並び）を凍結して持つ。
 * 何も import しない。
 */

/**
 * セイレーンの見え方（絵の敵。攻撃は打撃で駆け寄らず、飛ばない）。
 * 歌い出す `sing` の攻防の頭にだけ、ための動き（体の短い動き）を見せる。魅了 `charm` の攻撃はふつうと同じ打撃で、札と始まりの文字で見分ける。
 * 予告の札の `omen` は「次は魅了」「魅了」の文字、`mark` は歌い出すの ♫ の印の札。
 * @type {import('../enemyLooks.js').EnemyLook}
 */
export const sirenLook = Object.freeze({
  figure: Object.freeze({
    sprite: 'siren',
    width: 160.6,
    height: 200,
    lift: 0,
    shield: Object.freeze({ cx: 0.53, cy: 0.49, w: 0.6, h: 0.3 }),
    hit: 0.85,
    mouth: Object.freeze({ x: 0.97, y: 0.3 }),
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
    attacks: Object.freeze({ default: 'strike' }),
    heavy: Object.freeze([]),
    charge: Object.freeze(['sing']),
    dents: false,
    swordsReturn: false,
    hordeCharge: false,
    pace: Object.freeze({ moveScale: 1, stopScale: 1 }),
    dash: null,
    flight: null,
  }),
  intent: Object.freeze({
    cards: Object.freeze([
      Object.freeze(['attack', 'omen', 'defense']),
      Object.freeze(['mark']),
      Object.freeze(['siege']),
    ]),
  }),
});
