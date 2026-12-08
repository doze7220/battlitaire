/**
 * 責務: 列のカードから「放ったときのゲージの加算量」を求める純粋な計算（状態は変えない。強化の足し分を受ける）。
 * 同じスートが続く区切りごとに足す量と加算量を出し、4スートそろい（全スート）の足す量も求める。束の補正の式もここに置く（式は `scaledReleaseBonus`・`bundleBonus` の1か所）。ジョーカーは区切りを切り（つなぐスートを渡されたときはそのスートの1枚として区切りに数える）、合計に足さない。束の兵の付け替えと上乗せ（`reshapeRelease`）も持つ。
 */

import { isJoker } from './card.js';

/**
 * 同じスートが続く1つの区切りの計算結果。
 * @typedef {Object} ReleaseSegment
 * @property {string} suit 区切りのスート
 * @property {string} gauge 加算先のゲージの識別子（`config.suitGauge` による）
 * @property {import('./card.js').Card[]} cards 区切りに含まれるふつうの札（列の下から順。つないだジョーカーは入れない＝ジョーカーだけの区切りは空）
 * @property {number} sum 区切りの数字の合計（強化の札の +◯ を含む。つないだジョーカーは足さない）
 * @property {number} count 区切りの枚数（つないだジョーカーを含む）
 * @property {number} bonus 足す量（`min(max, perCard × (count - 1))`）
 * @property {number} amount 加算量（`sum + bonus`。付け替えた区切りは上乗せ後の `base + boost`）
 * @property {{ base: number, boost: number }} [reshaped] 付け替えた区切りだけ。`base` は上乗せ前の加算量（`sum + bonus`）、`boost` は上乗せの量。`gauge` は付け替え先
 */

/**
 * 放つ計算の全体の結果。
 * @typedef {Object} ReleaseCalc
 * @property {ReleaseSegment[]} segments 区切りの配列（列の下から順）
 * @property {Object<string, number>} gains ゲージごとの加算量（`config.gauges` の全キーを含む。4スートそろいの加算を含む）
 * @property {AllSuitsBonus|null} allSuits 4スートそろいの加算。そろわない・量が 0 以下なら `null`
 */

/**
 * 4スートそろい（放った列に全スートが1枚以上ある）の加算。
 * @typedef {Object} AllSuitsBonus
 * @property {number} amount 各ゲージに足す量（設定の `allSuitsBonus` + 足し分。1回の放つで1度だけ足す）
 * @property {Array<{ suit: string, gauge: string }>} parts 足すスートと加算先のゲージ（`config.suits` の順）
 */

/**
 * 放つ計算に受ける強化の足し分。
 * @typedef {Object} ReleaseBoost
 * @property {(card: import('./card.js').Card) => number} cardBonus 札の +◯（区切りの合計に足す）
 * @property {number} comboSteps 束の補正の段（`perCard`・`max` に `× (1 + 段)`）
 * @property {number} allSuitsExtra 4スートそろいの足し分
 */

/**
 * 強化の足し分なし（今までと同じ計算）。
 * @type {Readonly<ReleaseBoost>}
 */
export const NO_RELEASE_BOOST = Object.freeze({ cardBonus: () => 0, comboSteps: 0, allSuitsExtra: 0 });

/**
 * 束の補正の係数に、強化の段を掛ける。
 * @param {{ perCard: number, max: number }} releaseBonus 設定の束の補正の係数
 * @param {number} steps 束の補正の段（0 以上の整数）
 * @returns {{ perCard: number, max: number }} `perCard × (1 + steps)`・`max × (1 + steps)`
 */
export function scaledReleaseBonus(releaseBonus, steps) {
  return { perCard: releaseBonus.perCard * (1 + steps), max: releaseBonus.max * (1 + steps) };
}

/**
 * 同じスートの区切り1つの束の補正（足す量）。
 * @param {number} count 区切りの枚数
 * @param {{ perCard: number, max: number }} bonus 束の補正の係数（段を掛けた後）
 * @returns {number} `min(max, perCard × (count − 1))`
 */
export function bundleBonus(count, bonus) {
  return Math.min(bonus.max, bonus.perCard * (count - 1));
}

/**
 * 放った列に全スートが1枚以上あり、足す量が 0 より大きいときの加算を求める。
 * ジョーカー（`suit: null`）は数えない（スートを持たない。スートの集合に `null` が入るだけで、全スートの判定には効かない）。
 * @param {import('./card.js').Card[]} cards 列のカード
 * @param {{ suits: readonly string[], suitGauge: Object<string, string>, allSuitsBonus: number }} config ルールの設定
 * @param {number} extra 4スートそろいの足し分
 * @returns {AllSuitsBonus|null} 加算。そろわない・量が 0 以下なら `null`
 */
function computeAllSuits(cards, config, extra) {
  const amount = config.allSuitsBonus + extra;
  if (!(amount > 0)) return null;
  const present = new Set(cards.map((card) => card.suit));
  if (!config.suits.every((suit) => present.has(suit))) return null;
  return {
    amount,
    parts: config.suits.map((suit) => ({ suit, gauge: config.suitGauge[suit] })),
  };
}

/**
 * 列のカード（下から順）から、区切りごとの足す量・加算量とゲージごとの加算量を求める。
 * 引数は書き換えない。
 * ジョーカーは区切りを切り、合計・枚数・束の補正・ゲージに入らない（剣 → Joker → 剣 は剣1枚の区切りが2つ）。
 * つなぐスートを渡されたときは、ジョーカーをそのスートの札1枚として区切りに数える（同じスートの区切りにつながり、枚数と束の補正に入る。
 * 数字の合計・札の +◯ には入らない。ほかのスートの札とは区切りが切れ、ジョーカーだけの区切り（`cards` 空・枚数 1・合計 0）になる。
 * 例: 修理・修理・Joker・修理 は修理4枚の区切り、剣・Joker・剣 は剣1枚・修理（Joker だけ）・剣1枚）。
 * 4スートそろいの判定にはどちらも数えない（スートを持たない）。区切りでのジョーカーの扱いを決めるのはここだけ。
 * @param {import('./card.js').Card[]} cards 列のカード（[0] が一番下）
 * @param {{ suits: readonly string[], gauges: readonly string[], suitGauge: Object<string, string>, releaseBonus: { perCard: number, max: number }, allSuitsBonus: number }} config ルールの設定
 * @param {ReleaseBoost} [boost] 強化の足し分（札の +◯・束の補正の段・4スートそろいの足し分。省くと足し分なし）
 * @param {string|null} [linkSuit] ジョーカーをつなぐスート（英雄の種類の表の値。`heroes.js` の `heroLinkSuitOf` が引き、`Game.releaseColumn` が渡す。省く・`null` はつながない）
 * @returns {ReleaseCalc} 計算結果
 */
export function computeRelease(cards, config, boost = NO_RELEASE_BOOST, linkSuit = null) {
  /** @type {ReleaseSegment[]} */
  const segments = [];
  /** @type {ReleaseSegment|null} */
  let current = null;

  for (const card of cards) {
    if (isJoker(card)) {
      if (linkSuit === null) {
        current = null;
        continue;
      }
      if (current === null || current.suit !== linkSuit) {
        current = {
          suit: linkSuit,
          gauge: config.suitGauge[linkSuit],
          cards: [],
          sum: 0,
          count: 0,
          bonus: 0,
          amount: 0,
        };
        segments.push(current);
      }
      current.count += 1;
      continue;
    }
    if (current === null || current.suit !== card.suit) {
      current = {
        suit: card.suit,
        gauge: config.suitGauge[card.suit],
        cards: [],
        sum: 0,
        count: 0,
        bonus: 0,
        amount: 0,
      };
      segments.push(current);
    }
    current.cards.push(card);
    current.sum += card.rank + boost.cardBonus(card);
    current.count += 1;
  }

  /** @type {Object<string, number>} */
  const gains = {};
  for (const gauge of config.gauges) {
    gains[gauge] = 0;
  }

  const bonus = scaledReleaseBonus(config.releaseBonus, boost.comboSteps);
  for (const seg of segments) {
    seg.bonus = bundleBonus(seg.count, bonus);
    seg.amount = seg.sum + seg.bonus;
    gains[seg.gauge] = (gains[seg.gauge] ?? 0) + seg.amount;
  }

  const allSuits = computeAllSuits(cards, config, boost.allSuitsExtra);
  if (allSuits !== null) {
    for (const part of allSuits.parts) {
      gains[part.gauge] = (gains[part.gauge] ?? 0) + allSuits.amount;
    }
  }

  return { segments, gains, allSuits };
}

/**
 * 放つ計算の結果の兵を、付け替え先のゲージに替えて区切りごとに量を上乗せする（狂戦士）。
 * 付け替え・上乗せの量を求めるのはここだけ（区切り・束の補正・4スートそろいの判定は `computeRelease` のもとの札のまま。
 * 区切りごとに切り捨て。4スートそろいは区切りでないので上乗せしない）。引数は書き換えない。
 * @param {ReleaseCalc} calc `computeRelease` の結果
 * @param {import('./heroes.js').HeroReshape|null} reshape 付け替え。`null` なら `calc` をそのまま返す
 * @param {{ gauges: readonly string[] }} config ルールの設定
 * @returns {ReleaseCalc} 付け替え・上乗せの後の結果（`gains` は付け替え先だけに量が入る）
 */
export function reshapeRelease(calc, reshape, config) {
  if (reshape === null || reshape === undefined) return calc;

  const segments = calc.segments.map((seg) => {
    const boost = Math.floor((seg.amount * reshape.percent) / 100);
    return {
      ...seg,
      gauge: reshape.gauge,
      amount: seg.amount + boost,
      reshaped: { base: seg.amount, boost },
    };
  });

  const allSuits =
    calc.allSuits === null
      ? null
      : { ...calc.allSuits, parts: calc.allSuits.parts.map((part) => ({ ...part, gauge: reshape.gauge })) };

  /** @type {Object<string, number>} */
  const gains = {};
  for (const gauge of config.gauges) {
    gains[gauge] = 0;
  }
  let total = 0;
  for (const seg of segments) total += seg.amount;
  if (allSuits !== null) total += allSuits.amount * allSuits.parts.length;
  gains[reshape.gauge] = (gains[reshape.gauge] ?? 0) + total;

  return { segments, gains, allSuits };
}
