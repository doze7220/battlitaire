/**
 * 責務: 列のカードから「放ったときのゲージの加算量」を求める純粋な計算（状態は変えない。強化と英雄の札1枚ごとの足し分を受ける）。
 * 同じスートが続く区切りごとに足す量と加算量を出し、4スートそろい（全スート）の足す量も求める。束の補正の式もここに置く（式は `scaledReleaseBonus`・`bundleBonus` の1か所）。ジョーカーは区切りを切り（札の枠のつなぐスートを渡されたときはそのスートの1枚として区切りに数える）、合計に足さない。つないだ札の量の足し込みと別の区切りへの取り出し（`detachLinks`）、束の兵の付け替えと上乗せ（`reshapeRelease`）、札ごとの合計と内訳（加算量の札ごとの割り振り。`columnCardTotals`）も持つ。
 */

import { isJoker, heroSlotOf } from './card.js';

/**
 * 同じスートが続く1つの区切りの計算結果。
 * @typedef {Object} ReleaseSegment
 * @property {string|null} suit 区切りのスート（`null` は付け替えで兵になった本人の金貨の区切り（`reshapeRelease` が足す）と、`releaseMuster.js` が足す本人の金貨・追加の兵の区切りだけ。`detachLinks`・`releaseMuster.js` が分けた区切りは、もとの区切り・part のスート）
 * @property {string} gauge 加算先のゲージの識別子（`config.suitGauge` による）
 * @property {import('./card.js').Card[]} cards 区切りに含まれるふつうの札（列の下から順。つないだジョーカーは入れない＝ジョーカーだけの区切りは空）
 * @property {number} sum 区切りの数字の合計（強化の札の +◯ と `heroBonus` を含む。つないだジョーカーは、`computeRelease` に渡した `linkGains` の量だけを足す）
 * @property {number} heroBonus 区切りの英雄の足し分の合計（数字の札の枚数 × `ReleaseBoost.heroCardBonus`。`sum` に含む。付け替えの後も残る）
 * @property {number} count 区切りの枚数（つないだジョーカーを含む。付け替えで兵になった本人の金貨の区切りは札を持たないので 0 で、束の記録には数えられない（`releaseMuster.js` が足す本人の金貨・追加の兵・4スートそろいのもう片方の区切りも 0）。`detachLinks` が取り出した区切りと、`releaseMuster.js` が区切りから分けたもう片方の区切りは、もとの区切りと同じ枚数）
 * @property {number} bonus 足す量（`min(max, perCard × (count - 1))`。数字の札を持たない区切り（つないだジョーカーだけ）は 0）
 * @property {number} amount 加算量（`sum + bonus`。付け替えた区切りは上乗せ後の `base + boost`。`split` を持つ区切りは分けた後の片方の兵の量で、分ける前の量は `split.total`）
 * @property {{ base: number, boost: number }} [reshaped] 付け替えた区切りだけ。`base` は上乗せ前の加算量（`sum + bonus`）、`boost` は上乗せの量（百分率の上乗せと札1枚ごとに増やす量の和）。`gauge` は付け替え先
 * @property {true} [turned] 元のゲージを選ぶ付け替え（`HeroReshape.from` が `null` でない）で替えた区切りと、本人の金貨の区切りだけ（兵の姿を選ぶ印。ほかはキーを持たない）
 * @property {number} [mintCard] 付け替えで兵になった本人の金貨の区切りと、つないだ札の量の区切り（`detachLinks` が付ける）と、兵に分けた本人の金貨の先の区切り（`releaseMuster.js`）だけ。放った札の並びの中の、その英雄のジョーカーの札の位置
 * @property {Array<{ cardIndex: number, amount: number }>} [links] つないだ札の量を足した区切りだけの、札の位置と量（`computeRelease` が付け、`detachLinks` が外すので放った結果には出ない）
 * @property {import('./releaseMuster.js').ReleaseSplit} [split] 金貨を兵に分けた区切りの先の方と、追加の兵の先の区切りだけ（付けるのは `releaseMuster.js`。ここでは付けない）
 * @property {ReleaseConverted} [converted] 控えの英雄で行き先が変わった区切りだけ（付けるのは `releaseConvert.js`。ここでは付けない）。`gauge`・`amount` は変わる前のまま
 */

/**
 * 行き先が変わった玉（区切りか、4スートそろいの part）の値。
 * @typedef {Object} ReleaseConverted
 * @property {string} gauge 先のゲージの識別子
 * @property {number} points 変わる前のポイント（石像で消えた分を引き、精鋭の強さを含む）
 * @property {number} amount 変わった後の人数（全員ふつうの兵）
 */

/**
 * 放つ計算の全体の結果。
 * @typedef {Object} ReleaseCalc
 * @property {ReleaseSegment[]} segments 区切りの配列（列の下から順）
 * @property {Object<string, number>} gains ゲージごとの加算量（`config.gauges` の全キーを含む。4スートそろいの加算を含む。`releaseMuster.js` を通した後は、兵に分けた金貨と追加の兵を含む）
 * @property {AllSuitsBonus|null} allSuits 4スートそろいの加算。そろわない・量が 0 以下なら `null`
 */

/**
 * 4スートそろい（放った列に全スートが1枚以上ある）の加算。
 * @typedef {Object} AllSuitsBonus
 * @property {number} amount 各ゲージに足す量（設定の `allSuitsBonus` + 足し分。1回の放つで1度だけ足す。自分の量 `amount` を持つ part は、そちらの量）
 * @property {Array<{ suit: string, gauge: string, amount?: number, split?: import('./releaseMuster.js').ReleaseSplit, turned?: true, converted?: ReleaseConverted }>} parts 足すスートと加算先のゲージ（`config.suits` の順。`turned` は区切りの `turned` と同じ印で、元のゲージを選ぶ付け替えで替えた part だけ。`converted` は控えの英雄で行き先が変わった part だけで、`releaseConvert.js` が付ける。`amount`（この part だけの量）と `split` は金貨を兵に分けた part だけで、`releaseMuster.js` が付ける。part ごとの量は `part.amount ?? allSuits.amount` で読む）
 */

/**
 * 放つ計算に受ける足し分（強化と、放つ束だけに効く英雄の足し分）。
 * @typedef {Object} ReleaseBoost
 * @property {(card: import('./card.js').Card) => number} cardBonus 札の +◯（区切りの合計に足す）
 * @property {number} comboSteps 束の補正の段（`perCard`・`max` に `× (1 + 段)`）
 * @property {number} allSuitsExtra 4スートそろいの足し分
 * @property {number} heroCardBonus 数字の札1枚ごとの英雄の足し分（ふだん 0。束の補正・4スートそろいの量は変えない）
 */

/**
 * 強化と英雄の足し分なし。
 * @type {Readonly<ReleaseBoost>}
 */
export const NO_RELEASE_BOOST = Object.freeze({ cardBonus: () => 0, comboSteps: 0, allSuitsExtra: 0, heroCardBonus: 0 });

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
 * 区切り1つの組み立て結果（列の中の位置で持つ）。
 * @typedef {Object} CardRun
 * @property {string} suit 区切りのスート
 * @property {number[]} members 区切りに数える札の列の中の位置（下から順。つないだジョーカーを含む）
 */

/**
 * 列のカード（下から順）を区切りに分ける。区切りの扱い（ジョーカーで切る・つなぐ）を決めるのはここだけ。
 * ジョーカーは区切りを切る（剣 → Joker → 剣 は剣1枚の区切りが2つ。ジョーカーはどの区切りにも入らない）。
 * つなぐスートは札ごとに決める: ジョーカー1枚ごとに `linkSuits[heroSlotOf(card)]`（その札の英雄の枠のつなぐスート）を引き、
 * スートがあればそのスートの札1枚として区切りに数える（同じスートの区切りにつながる。
 * ほかのスートの札とは区切りが切れ、ジョーカーだけの区切りになる）。`null`（引けない・空の枠・つなぐスートのない英雄）のジョーカーは区切りを切る。スートが変われば区切りを切る。
 * 例（修理は親方のつなぐスート、騎兵はつなぐスートなし）: 修理・修理・親方の J・修理 は修理4枚の区切り、剣・親方の J・剣 は剣1枚・修理（親方の J だけ）・剣1枚、
 * 修理・親方の J・騎兵の J・修理 は 修理2枚の区切り（修理・親方の J）・修理1枚の区切り（騎兵の J で切れる）。
 * 引数は書き換えない。
 * @param {import('./card.js').Card[]} cards 列のカード（[0] が一番下）
 * @param {ReadonlyArray<string|null>} linkSuits 枠ごとのつなぐスート（添字＝枠の番号。`heroes.js` の `heroLinkSuitsOf` の値）。`null` はつながない
 * @returns {CardRun[]} 区切りの並び（列の下から順）
 */
function runsOf(cards, linkSuits) {
  /** @type {CardRun[]} */
  const runs = [];
  /** @type {CardRun|null} */
  let current = null;

  cards.forEach((card, index) => {
    if (isJoker(card)) {
      const linkSuit = linkSuits[/** @type {number} */ (heroSlotOf(card))] ?? null;
      if (linkSuit === null) {
        current = null;
        return;
      }
      if (current === null || current.suit !== linkSuit) {
        current = { suit: linkSuit, members: [] };
        runs.push(current);
      }
      current.members.push(index);
      return;
    }
    if (current === null || current.suit !== card.suit) {
      current = { suit: card.suit, members: [] };
      runs.push(current);
    }
    current.members.push(index);
  });
  return runs;
}

/**
 * 数字の札1枚の合計と内訳（札の上に出す値）。
 * @typedef {Object} CardTotal
 * @property {number} base 元の数字（card.rank）
 * @property {number} upgrade カード強化と英雄の足し分（`boost.cardBonus(card) + boost.heroCardBonus`。札の上に出す値では英雄の足し分は 0）
 * @property {number} combo コンボ数値（束の補正の割り振り + 4スートそろいの割り振り。列にない札は 0）
 * @property {number} total 合計（base + upgrade + combo）
 */

/**
 * 数字の札1枚の値（コンボ数値なし）。数字の札だけを受ける（ジョーカーの扱いは持たない）。
 * 英雄の札1枚ごとの足し分（`boost.heroCardBonus`）を足すのはここだけ（ジョーカーには呼ばないので、つなぐスートのある札にも付かない）。
 * @param {import('./card.js').Card} card 数字の札
 * @param {ReleaseBoost} boost 足し分（札の +◯ と英雄の足し分を使う）
 * @returns {CardTotal} `{ base: card.rank, upgrade: 札の +◯ + 英雄の足し分, combo: 0, total: base + upgrade }`
 */
export function looseCardTotal(card, boost) {
  const base = card.rank;
  const upgrade = boost.cardBonus(card) + boost.heroCardBonus;
  return { base, upgrade, combo: 0, total: base + upgrade };
}

/**
 * 列のカード（下から順）から、区切りごとの足す量・加算量とゲージごとの加算量を求める。
 * 引数は書き換えない。
 * 区切りの組み立て（ジョーカーで切る・つなぐ）は `runsOf` に任せる。ジョーカーは合計・札の +◯ に入らない
 * （つないだジョーカーは枚数と束の補正に入る。ジョーカーだけの区切りは `cards` 空・合計 0 で、
 * つなぐスートでジョーカーが2枚以上並んでも足す札がなく和が合わなくなるため、数字の札を持たない区切りの補正は 0 にする）。
 * 4スートそろいの判定にはどちらも数えない（スートを持たない）。
 * つないだジョーカーの位置が `linkGains` にあれば、その量を区切りの `sum` に足し、区切りの `links` に持つ（`cards`・`heroBonus` には入れないので、札ごとの足し分は付かない）。
 * @param {import('./card.js').Card[]} cards 列のカード（[0] が一番下）
 * @param {{ suits: readonly string[], gauges: readonly string[], suitGauge: Object<string, string>, releaseBonus: { perCard: number, max: number }, allSuitsBonus: number }} config ルールの設定
 * @param {ReleaseBoost} [boost] 足し分（札の +◯・束の補正の段・4スートそろいの足し分・英雄の札1枚ごとの足し分。省くと足し分なし）
 * @param {ReadonlyArray<string|null>} [linkSuits] 枠ごとのつなぐスートの並び（`heroes.js` の `heroLinkSuitsOf`。`Game` が `cardTotals`・`releaseColumn` の両方に同じ値を渡す。省くとつながない）
 * @param {ReadonlyArray<{ cardIndex: number, amount: number }>} [linkGains] つないだ札の量（`heroes.js` の `releaseSlotHeroes` の値。省くと空）
 * @returns {ReleaseCalc} 計算結果
 */
export function computeRelease(cards, config, boost = NO_RELEASE_BOOST, linkSuits = [], linkGains = []) {
  /** @type {ReleaseSegment[]} */
  const segments = runsOf(cards, linkSuits).map((run) => {
    /** @type {ReleaseSegment} */
    const seg = {
      suit: run.suit,
      gauge: config.suitGauge[run.suit],
      cards: [],
      sum: 0,
      heroBonus: 0,
      count: run.members.length,
      bonus: 0,
      amount: 0,
    };
    for (const index of run.members) {
      const card = cards[index];
      if (isJoker(card)) {
        const link = linkGains.find((gain) => gain.cardIndex === index);
        if (link) {
          seg.sum += link.amount;
          (seg.links ??= []).push({ cardIndex: index, amount: link.amount });
        }
        continue;
      }
      seg.cards.push(card);
      seg.sum += looseCardTotal(card, boost).total;
      seg.heroBonus += boost.heroCardBonus;
    }
    return seg;
  });

  /** @type {Object<string, number>} */
  const gains = {};
  for (const gauge of config.gauges) {
    gains[gauge] = 0;
  }

  const bonus = scaledReleaseBonus(config.releaseBonus, boost.comboSteps);
  for (const seg of segments) {
    seg.bonus = seg.cards.length === 0 ? 0 : bundleBonus(seg.count, bonus);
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
 * 区切りの束の補正を、区切りの下から k 番目ごとの分け前に分ける。
 * k 番目の分け前は `bundleBonus(k + 1, bonus) − bundleBonus(k, bonus)`（k = 0 は `bundleBonus(1, bonus)`）。和は `bundleBonus(count, bonus)` に等しい。
 * @param {number} count 区切りの枚数（つないだジョーカーを含む）
 * @param {{ perCard: number, max: number }} bonus 束の補正の係数（段を掛けた後）
 * @returns {number[]} 長さ `count` の分け前（下から順）
 */
function bundleShares(count, bonus) {
  const shares = [];
  for (let k = 0; k < count; k++) {
    shares.push(k === 0 ? bundleBonus(1, bonus) : bundleBonus(k + 1, bonus) - bundleBonus(k, bonus));
  }
  return shares;
}

/**
 * 列のカード（下から順）から、数字の札ごとの合計と内訳（コンボ数値の割り振り）を求める。引数は書き換えない。
 * コンボ数値 = 束の補正の分け前 + 4スートそろいの割り振り。
 * 束の補正は、区切り（`runsOf`）の下から2枚目から1枚ごとに `bundleShares` の分け前が付く（`bundleBonus` を呼ぶだけで式は書き写さない）。
 * k 番目がつないだジョーカーなら、分け前は同じ区切りのそれより上の最も近い数字の札、なければ下の最も近い数字の札に足す。
 * 区切りに数字の札がない（ジョーカーだけの区切り）ときはどこにも足さない（ジョーカーだけの区切りは `computeRelease` が補正を 0 にするので、和の決まりは崩れない）。
 * 4スートそろい（`computeAllSuits`）は、スートごとに列の下から最初のそのスートの札に `amount` を足す。
 * 和の決まり: 列の数字の札の `total` の和 = `computeRelease` の `segments` の `amount` の和 + `allSuits.amount × allSuits.parts.length`
 * （`reshapeRelease` の上乗せ・つないだ札の量（`computeRelease` の `linkGains`）・英雄の兵・石像で消える兵・精鋭の上振れは入れない）。
 * @param {import('./card.js').Card[]} cards 列のカード（[0] が一番下）
 * @param {{ suits: readonly string[], gauges: readonly string[], suitGauge: Object<string, string>, releaseBonus: { perCard: number, max: number }, allSuitsBonus: number }} config ルールの設定
 * @param {ReleaseBoost} [boost] 強化の足し分（省くと足し分なし）
 * @param {ReadonlyArray<string|null>} [linkSuits] 枠ごとのつなぐスートの並び（`computeRelease` と同じ。省くとつながない）
 * @returns {Array<CardTotal|null>} `cards` と同じ長さ。ジョーカーの位置は `null`
 */
export function columnCardTotals(cards, config, boost = NO_RELEASE_BOOST, linkSuits = []) {
  const totals = cards.map((card) => (isJoker(card) ? null : looseCardTotal(card, boost)));

  const bonus = scaledReleaseBonus(config.releaseBonus, boost.comboSteps);
  for (const run of runsOf(cards, linkSuits)) {
    const shares = bundleShares(run.members.length, bonus);
    run.members.forEach((index, k) => {
      let target = null;
      if (totals[index] !== null) {
        target = totals[index];
      } else {
        for (let j = k + 1; j < run.members.length && target === null; j++) {
          target = totals[run.members[j]];
        }
        for (let j = k - 1; j >= 0 && target === null; j--) {
          target = totals[run.members[j]];
        }
      }
      if (target !== null) target.combo += shares[k];
    });
  }

  const allSuits = computeAllSuits(cards, config, boost.allSuitsExtra);
  if (allSuits !== null) {
    for (const part of allSuits.parts) {
      const first = cards.findIndex((card) => card.suit === part.suit);
      if (first >= 0 && totals[first] !== null) totals[first].combo += allSuits.amount;
    }
  }

  for (const t of totals) {
    if (t !== null) t.total = t.base + t.upgrade + t.combo;
  }
  return totals;
}

/**
 * 放つ計算の結果の兵を、付け替え先のゲージに替えて区切りごとに量を上乗せする（混ぜて放つ型 `mix` の付け替え）。
 * 替えるのは `reshape.from` のゲージに行く区切りと part だけ（`null` は全部）で、合わないものは受けたオブジェクトのまま。
 * 上乗せは `floor(amount × percent / 100) + cardExtra × 区切りの数字の札の枚数`（つないだジョーカーには付かない）。
 * 兵になる本人の金貨 `turnedMints` は、1つごとに札を持たない区切りにして並びの最後に足す（ほかの区切りの番号は変わらない。玉にも束の記録にもならない）。
 * 付け替え・上乗せの量を求めるのはここだけ（区切り・束の補正・4スートそろいの判定は `computeRelease` のもとの札のまま。
 * 区切りごとに切り捨て。4スートそろいは区切りでないので上乗せしない）。引数は書き換えない。
 * @param {ReleaseCalc} calc `computeRelease` の結果
 * @param {import('./heroes.js').HeroReshape|null} reshape 付け替え。`null` なら `calc` をそのまま返す
 * @param {{ gauges: readonly string[] }} config ルールの設定
 * @param {ReadonlyArray<import('./heroes.js').TurnedMint>} [turnedMints] 兵になる本人の金貨（`heroes.js` の `releaseSlotHeroes` の値。省くと空）
 * @returns {ReleaseCalc} 付け替え・上乗せの後の結果（`gains` は替えた後の区切りと part をゲージごとに足し直した値）
 */
export function reshapeRelease(calc, reshape, config, turnedMints = []) {
  if (reshape === null || reshape === undefined) return calc;

  const { from } = reshape;
  const matches = (item) => from === null || item.gauge === from;
  // 元のゲージを選ぶ付け替えだけ印を付ける（全部を替える付け替えは結果の形を変えない）
  const mark = from === null ? {} : { turned: true };

  /** @type {ReleaseSegment[]} */
  const segments = calc.segments.map((seg) => {
    if (!matches(seg)) return seg;
    const boost = Math.floor((seg.amount * reshape.percent) / 100) + reshape.cardExtra * seg.cards.length;
    return {
      ...seg,
      gauge: reshape.gauge,
      amount: seg.amount + boost,
      reshaped: { base: seg.amount, boost },
      ...mark,
    };
  });
  for (const mint of turnedMints) {
    segments.push({
      suit: null,
      gauge: reshape.gauge,
      cards: [],
      sum: mint.amount,
      heroBonus: 0,
      count: 0,
      bonus: 0,
      amount: mint.amount,
      reshaped: { base: mint.amount, boost: 0 },
      turned: true,
      mintCard: mint.cardIndex,
    });
  }

  const allSuits =
    calc.allSuits === null
      ? null
      : { ...calc.allSuits, parts: calc.allSuits.parts.map((part) => (matches(part) ? { ...part, gauge: reshape.gauge, ...mark } : part)) };

  /** @type {Object<string, number>} */
  const gains = {};
  for (const gauge of config.gauges) {
    gains[gauge] = 0;
  }
  for (const seg of segments) gains[seg.gauge] = (gains[seg.gauge] ?? 0) + seg.amount;
  if (allSuits !== null) {
    for (const part of allSuits.parts) gains[part.gauge] = (gains[part.gauge] ?? 0) + allSuits.amount;
  }

  return { segments, gains, allSuits };
}

/**
 * つないだ札の量（区切りの `links`）を別の区切りに取り出す（玉ごとに兵を着かせるため。ゲージごとの量の合計は変わらない）。
 * 呼ぶ位置: 付け替えと上乗せ（`reshapeRelease`）の後。取り出すのはここだけ。引数は書き換えない。
 * 数字の札のある区切り: もとの区切りから量を引き（`sum`・`amount`・`reshaped.base`）、札のない区切り（`count`・`suit`・`gauge`・`turned` はもとと同じ、`mintCard` は札の位置）を並びの最後に足す。上乗せの分はもとの区切りに残る。
 * 数字の札のない区切り（つないだジョーカーだけ）: その区切り自身に `mintCard` を付ける（上乗せも含んだ量になる）。
 * @param {ReleaseCalc} calc `reshapeRelease` の結果
 * @returns {ReleaseCalc} どの区切りにも `links` がない結果（取り出す分がなければ `calc` そのまま）
 */
export function detachLinks(calc) {
  if (!calc.segments.some((seg) => seg.links)) return calc;

  /** @type {ReleaseSegment[]} */
  const detached = [];
  const segments = calc.segments.map((seg) => {
    if (!seg.links) return seg;
    const { links, ...rest } = seg;
    // 札のない区切りは、最初の1枚の分を自分に残す
    const own = seg.cards.length === 0 ? links[0] : null;
    let moved = 0;
    for (const link of own === null ? links : links.slice(1)) {
      moved += link.amount;
      detached.push({
        suit: seg.suit,
        gauge: seg.gauge,
        cards: [],
        sum: link.amount,
        heroBonus: 0,
        count: seg.count,
        bonus: 0,
        amount: link.amount,
        ...(seg.turned ? { turned: seg.turned } : {}),
        mintCard: link.cardIndex,
      });
    }
    return {
      ...rest,
      sum: seg.sum - moved,
      amount: seg.amount - moved,
      ...(seg.reshaped ? { reshaped: { base: seg.reshaped.base - moved, boost: seg.reshaped.boost } } : {}),
      ...(own === null ? {} : { mintCard: own.cardIndex }),
    };
  });

  return { segments: segments.concat(detached), gains: calc.gains, allSuits: calc.allSuits };
}
