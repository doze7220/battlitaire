/**
 * 1回の放つの、札1枚ごと・区切りごとの玉の記録（玉に変わる・上る・合体・式・飛ぶ・弾ける、束に効く英雄の光の時刻と位置）を組み立て、
 * 時計から見た目（玉に変わる前の札・玉・式。飛ぶときに2つに分かれる玉は2つ目の玉も）を求める。時刻の式（待つ札が中央へ動き始める時刻を含む）はここだけに置く。描画も状態の変更もしない。
 */
import { ANIM_TIMING } from './animConfig.js';
import { clamp01, lerp, easeOutCubic, easeInOutQuad } from './easing.js';

/**
 * 放った札1枚の記録。
 * @typedef {Object} OrbCard
 * @property {*} card 札（描画側が表の札として描く）。
 * @property {{x:number,y:number,w:number,h:number}} rect 放つ前の列での札の矩形。
 * @property {number} convertAt 玉に変わる時刻（時計の値）。この時刻から列の位置には描かない（玉にならない札は `departAt` と同じ値）。
 * @property {number|null} segment 属する玉の番号（`ReleaseOrbs.segments` の添字。放った札の順の区切りと英雄の並びの番号）。玉にならない札（待つ札だけ）は null。
 * @property {number|null} departAt 待つ札が画面の中央へ動き始める時刻（玉になる札は `convertAt`）。待たない札は null。
 * @property {import('../rules/heroes.js').JokerHero|null} hero 待つ札の、放った時の英雄の値（待たない札は null）。
 */

/**
 * 区切り1つ・英雄1体（大きい玉1つ）の記録。
 * @typedef {Object} OrbSegment
 * @property {{type: 'segment'|'hero'|'effect', index: number}} part 結果の何か（`ReleasePart` の `type`・`index`。`segments`・`heroes`・`effects` の番号）。
 * @property {{id: string, power: number|null}|null} hero 英雄の玉なら識別子と強さ。識別子は、兵を出す英雄の玉が放った時の姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値）、兵を出さない効き目の玉が英雄の識別子（強さは null）。区切りの玉は null。
 * @property {string|null} suit スート（英雄の玉・効き目の玉は null）。
 * @property {string|null} gauge 玉の飛ぶ先のゲージ（`ReleaseResult.sequence` の `gauge`。行き先が変わった区切りは先のゲージ。効き目の玉の `null` は城へ飛ぶ。`toBundle` が真の玉は `null` でも飛ばない）。
 * @property {number} sum 札の合計（英雄の玉・効き目の玉は 0）。
 * @property {number} bonus 足す量（英雄の玉・効き目の玉は 0）。
 * @property {number} amount 式に出す加算量（英雄の玉は着く人数 1、効き目の玉は 0）。行き先が変わって兵が増える区切りは、変わった後の人数 `converted.amount`。2つのゲージに分かれる区切りは、分ける前の量 `split.total`（着く兵の数はこの値ではなく、結果の区切りの `amount`）。
 * @property {boolean} effect 兵を出さない効き目の玉か（兵は着かない。ただし `mintSegment` のある玉は、その区切りの量の兵が着く（消えた分は引く）。式は `elitePercent`・`mint`・`recruits` のどれかがあるときだけ出す）。
 * @property {boolean} toBundle 放った束に効く効き目の玉か（飛ばずに合体する位置で弾ける。`target` は `point`、`arriveAt` は `flyStart` と同じ）。
 * @property {number} heroBonus 区切りの合計に含まれる英雄の足し分（`ReleaseSegment.heroBonus`。英雄の玉・効き目の玉は 0）。
 * @property {number|null} elitePercent 効き目の玉が式の場所に出す、束の精鋭の確率の百分率（`BoostedEffectRelease.elitePercent`。ほかは null）。
 * @property {number|null} mint 効き目の玉が式の場所に出し、着いたときに `gauge` の表示値へ足す、英雄本人の金貨の量（`HeroEffectRelease.mint`。区切り・英雄の玉と、持たない効き目の玉は null）。ただし `mintSegment` のある玉は表示値へ足さず、その区切りの量の兵が着く（消えた分は引く。分かれる玉の `mint` は分ける前の量）。
 * @property {number|null} base 式に出す上乗せ前の量。束の兵を付け替えて上乗せした区切りは `ReleaseSegment.reshaped.base`、行き先が変わって兵が増える区切りは上乗せ前の量（上乗せがなければ区切りの `amount`）。それ以外は null。
 * @property {import('../rules/release.js').ReleaseConverted|null} converted 行き先が変わった区切りの値（`ReleaseSegment.converted`。着く兵はこの `amount` で、全員ふつうの兵。なければ null）。
 * @property {boolean} turned 着く兵が、束の付け替えで元のゲージから替わった兵か（兵の姿を選ぶ印。区切りの玉は `ReleaseSegment.turned`、本人の金貨が兵になった効き目の玉はその区切りの `turned`。ほかは false）。
 * @property {number|null} mintSegment 本人の金貨が兵になった玉・つないだ札の量の玉・追加の兵の玉の、その量の区切りの番号（`BoostedEffectRelease.mintSegment`。精鋭の数・消えた数・燃える炎はこの番号で読む。ほかの玉は null）。
 * @property {{x:number,y:number}} point 合体する位置（玉の中心）。
 * @property {{x:number,y:number}} target 飛ぶ先（玉の中心）。
 * @property {{x:number,y:number}|null} pairTarget 2つ目の玉の飛ぶ先（飛び始めるときに2つに分かれる玉だけ。自分の区切り（効き目の玉は `mintSegment` の区切り）の `split.pair` の区切りのゲージの陣地。ほかは null）。
 * @property {number|null} recruits 追加の兵の玉が式の場所に出す、追加の兵の数（`HeroEffectRelease.recruits`。ほかの玉は null）。
 * @property {number} gatherAt 小さい玉が全部集まる時刻。
 * @property {number} mergeEnd 合体が終わる時刻（式を出し始める）。
 * @property {number} flyStart 飛び始める時刻（式を消す）。
 * @property {number} arriveAt 飛ぶ先に着く時刻。
 * @property {number} burstEnd 弾け終わる時刻。
 */

/**
 * 束に効く英雄の玉から、効いた区切りの玉へ飛ぶ光1つの記録。
 * @typedef {Object} OrbBoost
 * @property {string} hero 英雄の識別子（光の色を決める）。
 * @property {{x:number,y:number}} from 飛び始める位置（英雄の玉の合体する位置）。
 * @property {{x:number,y:number}} to 着く位置（区切りの玉の合体する位置）。
 * @property {number} startAt 飛び始める時刻（両方の玉が合体し終えた時刻の遅い方）。
 * @property {number} arriveAt 着く時刻。
 * @property {number} burstEnd 弾け終わる時刻。
 */

/**
 * 1回の放つの玉の記録。
 * @typedef {Object} ReleaseOrbs
 * @property {OrbCard[]} cards 玉になる札と待つ札。列の下から順。
 * @property {OrbSegment[]} segments 玉。放った札の順の区切り・英雄・効き目（`ReleaseResult.sequence` の順）。
 * @property {number} smallSize 小さい玉の直径。
 * @property {number} bigSize 大きい玉の直径。
 * @property {number} burstSize 弾け切ったときの直径。
 * @property {number} smallBurstSize 小さい玉（光）が弾け切ったときの直径。
 * @property {OrbBoost[]} boosts 束に効く英雄の光（なければ空）。
 * @property {number} arcRise 飛ぶ弧の持ち上がり。
 * @property {number} labelDir 式を出す向き（1 = 玉の右、-1 = 左、0 = 玉の中央に重ねる）。
 * @property {number|null} labelMaxW 式の最大の幅（null は限らない）。
 * @property {number} holdUntil 最後に玉になる札が玉に変わる時刻（玉になる札がなければ放った時刻）。
 * @property {number} endTime 全部の玉（区切り・英雄・効き目の玉と光）の弾け終わる時刻と、待つ札の `departAt` の一番遅いもの。
 * @property {number[]} chainTimes 札が玉に変わる時刻（昇順。添字+1 が何枚目か）。
 */

/**
 * 列の位置に描く札（玉に変わる前の札と、中央へ動き始める前の玉にならない待つ札）の見た目。
 * @typedef {Object} OrbCardLook
 * @property {*} card 札。
 * @property {number} x 左上 x。
 * @property {number} y 左上 y。
 * @property {number} w 幅。
 * @property {number} h 高さ。
 * @property {import('../rules/heroes.js').JokerHero|null} hero 待つ札の、放った時の英雄の値（待たない札は null。あれば描く側は札の今の値より優先する）。
 */

/**
 * 玉の見た目（束に効く英雄の光も同じ形）。
 * @typedef {Object} OrbLook
 * @property {string|null} suit スート（色を決める。英雄の玉・効き目の玉・光は null）。
 * @property {string|null} hero 英雄の玉・効き目の玉・光の色を決める識別子（兵を出す英雄の玉は放った時の姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値）、効き目の玉と光は英雄の識別子。区切りの玉は null）。
 * @property {number} x 中心 x。
 * @property {number} y 中心 y。
 * @property {number} size 直径。
 * @property {number} alpha 濃さ（0〜1）。
 */

/**
 * 式の見た目。
 * @typedef {Object} FormulaLook
 * @property {number} sum 札の合計。
 * @property {number} bonus 足す量。
 * @property {number} amount 加算量。
 * @property {number} heroBonus 合計に含まれる英雄の足し分（区切りの玉。ほかは 0）。
 * @property {number|null} elitePercent 束の精鋭の確率の百分率（効き目の玉だけ。ほかは null。あれば式の代わりにこれを出す）。
 * @property {number|null} mint 英雄本人の金貨の量（効き目の玉だけ。ほかは null。あれば式の代わりにこれを出す）。
 * @property {number|null} base 上乗せ前の量（付け替えて上乗せした区切りだけ。なければ null）。
 * @property {number|null} heroPower 英雄の玉の強さ（区切りの玉は null）。
 * @property {number} x 玉の中心 x。
 * @property {number} y 玉の中心 y。
 * @property {number} gap 玉の半径（玉から文字までの間の基準）。
 * @property {number} dir 式を出す向き（1 = 右、-1 = 左、0 = 玉の中央に重ねる）。
 * @property {number|null} maxW 式の最大の幅（null は限らない）。
 * @property {number} [recruits] 追加の兵の数（追加の兵の玉の式だけが持つ。あれば式の代わりにこれを出す）。
 */

/**
 * ある時計での放つ演出の見た目。
 * @typedef {Object} ReleaseOrbsLook
 * @property {OrbCardLook[]} cards 列の位置に描く札（玉に変わる前の札と、中央へ動き始める前の玉にならない待つ札）。
 * @property {OrbLook[]} orbs 玉（小さい玉・大きい玉・弾ける玉）。
 * @property {FormulaLook[]} formulas 出している式。
 */

/**
 * 区間の進み具合（0〜1）。長さが 0 以下なら 1。
 * @param {number} clock 時計。
 * @param {number} start 区間の始め。
 * @param {number} length 区間の長さ。
 * @returns {number} 進み具合。
 */
function progress(clock, start, length) {
  return length <= 0 ? 1 : clamp01((clock - start) / length);
}

/**
 * 玉が飛ぶ弧（2次ベジェ）の上の位置を求める。区切りの玉と4スートそろいの玉で共用する。
 * @param {{x:number,y:number}} from 飛び始める位置（玉の中心）。
 * @param {{x:number,y:number}} to 飛ぶ先（玉の中心）。
 * @param {number} rise 弧の持ち上がり（px）。
 * @param {number} u 進み具合（イージング前の 0〜1。中で `easeInOutQuad` を掛ける）。
 * @returns {{x:number,y:number}} 位置（玉の中心）。
 */
export function flyPoint(from, to, rise, u) {
  const e = easeInOutQuad(u);
  const cx = (from.x + to.x) / 2;
  const cy = Math.min(from.y, to.y) - rise;
  const a = (1 - e) * (1 - e);
  const b = 2 * (1 - e) * e;
  const c = e * e;
  return { x: a * from.x + b * cx + c * to.x, y: a * from.y + b * cy + c * to.y };
}

/**
 * 待つ札に `departAt` と `hero` を記録し、玉にならない待つ札は `cards` の束の順の位置へ足す（`createReleaseOrbs` の内部の口。時刻の決め方はそちらのコメント）。
 * @param {OrbCard[]} cards 玉になる札の記録（書き換える）。
 * @param {{cards: Array<*>, waiting?: Array<{cardIndex: number, hero: import('../rules/heroes.js').JokerHero|null}>}} release 放った結果。
 * @param {{cardRects:Array<{x:number,y:number,w:number,h:number}>}} geometry 放つ演出の配置。
 * @param {number} t0 放った時計の値。
 * @returns {number} 待つ札の `departAt` の一番遅いもの（待つ札がなければ `t0`）。
 */
function addWaitingCards(cards, release, geometry, t0) {
  const convertTimes = new Map(cards.map((oc) => [oc.card, oc.convertAt]));
  let latest = t0;
  for (const { cardIndex, hero } of release.waiting ?? []) {
    const card = release.cards[cardIndex];
    let entry = cards.find((oc) => oc.card === card);
    if (entry === undefined) {
      let below = cardIndex - 1;
      while (below >= 0 && !convertTimes.has(release.cards[below])) below -= 1;
      const at = below >= 0 ? convertTimes.get(release.cards[below]) : t0 + ANIM_TIMING.orbStartDelayMs;
      entry = { card, rect: geometry.cardRects[cardIndex], convertAt: at, segment: null, departAt: null, hero: null };
      const above = cards.findIndex((oc) => release.cards.indexOf(oc.card) > cardIndex);
      cards.splice(above < 0 ? cards.length : above, 0, entry);
    }
    entry.departAt = entry.convertAt;
    entry.hero = hero;
    latest = Math.max(latest, entry.departAt);
  }
  return latest;
}

/**
 * 1回の放つの玉の記録を組み立てる。玉は `release.sequence`（放った札の順の区切りと英雄）の順に作る。
 * 区切りの玉は `release.segments[part.index]`、英雄の玉は `release.heroes[part.index]`、効き目の玉は `release.effects[part.index]` を読むだけ（英雄の強さ・人数を数え直さない）。
 * 英雄の玉は、ジョーカーの札1枚が玉に変わり（`cards: [release.cards[hero.cardIndex]]`）、`suit: null`・`sum: 0`・`bonus: 0`・`amount: 1`・`hero: {id, power}` になる（`id` は放った時の姿の `formId`。玉の色はこれで引く）。
 * 効き目の玉（兵を出さない）も、ジョーカーの札1枚が英雄の色の玉になり、`hero: {id, power: null}`・`suit: null`・`gauge: part.gauge`（`null` は城）・`amount: 0`・`effect: true` で、式は `elitePercent`（`effect.elitePercent`）か `mint`（`effect.mint`。英雄本人の金貨の量。`amount` には入れない）か `recruits`（`effect.recruits`。追加の兵の数）があるときだけ出す。
 * `effect.toBundle` が真の玉は飛ばない（`target` は合体する位置、`arriveAt` は `flyStart`）。その玉から `effect.boostedSegments` の区切りの玉へ、光の記録 `boosts` を1つずつ作る（効いた区切りは結果を読むだけで求め直さない）。札を持たず玉にならない本人の金貨の区切りへの光は、その区切りを `mintSegment` に持つ効き目の玉へ飛ぶ。分けたもう片方の区切り（`split.pair`）への光は、もとの区切りの玉へ飛ぶ。どの玉も持たない区切り（4スートそろいの分のもう片方など）への光は作らない。
 * `split`（金貨を2つのゲージの兵に分けた区切り）を持つ区切りの玉は、式の `amount` を `split.total` にする。`split.pair` があれば（効き目の玉は `mintSegment` の区切りのもの）、その区切りのゲージの陣地 `geometry.campTargets` を `pairTarget` にする（分け方は結果を読むだけで求め直さない）。
 * 札を持たない効き目の玉（`cardIndex` が null。追加の兵の玉と、控えの英雄が足す金貨の玉）は札なしで作り、時刻は最後の札に合わせる。追加の兵の玉は `recruits`、金貨の玉は `mint` を持つ。
 * 効き目の玉の `mintSegment` は `effect.mintSegment ?? null`。`turned` は、区切りの玉は `seg.turned === true`、`mintSegment` のある効き目の玉は `release.segments[mintSegment].turned === true`、ほかは false。
 * 区切りの玉の `heroBonus` は `seg.heroBonus`（省略は 0）。
 * 区切りの玉の `base` は `seg.reshaped?.base ?? null`（付け替えて上乗せした区切りの、式に出す上乗せ前の量）。
 * 区切りの玉の `gauge` は `sequence` の `gauge`（飛ぶ先。色は元のスートのまま）、`converted` は `seg.converted ?? null`。
 * `converted.amount > converted.points` の区切りだけ、式の `amount` を `converted.amount`、`base` を `seg.reshaped?.base ?? seg.amount` にする（量・割合は結果を読むだけで求め直さない）。
 * 札の矩形は札の並びの番号（`release.cards.indexOf(card)`）で引く（ジョーカーが区切りの間にあっても位置がずれない）。玉に変わる時刻の順は今の `k`。
 * 玉の合体する位置・飛ぶ先は `geometry` の `mergePoints[s]`・`targets[s]`（`s` は `sequence` の番号）。
 * 待つ札（`release.waiting`）には、中央へ動き始める時刻 `departAt` と放った時の `hero` を記録する。玉になる札は玉に変わる時刻。
 * 玉にならない待つ札（同じ枠の2枚目・兵も効き目も出ない英雄）は `segment: null` で `cards` の束の順の位置に入れ、束を下へたどって最初に見つかった玉になる札の `convertAt` を `departAt` にする（下になければ `t0 + orbStartDelayMs`）。
 * 玉にならない札は、玉・式・`chainTimes`・`holdUntil` の計算に入れない。
 * @param {{cards: Array<*>, segments: Array<{suit: string, gauge: string, cards: Array<*>, sum: number, bonus: number, amount: number, heroBonus?: number, reshaped?: {base: number, boost: number}, turned?: boolean, converted?: {gauge: string, points: number, amount: number}, split?: {total: number, pair: (number|null)}}>, heroes?: Array<{heroId: string, formId: string, gauge: string, power: number, cardIndex: number}>, effects?: Array<{heroId: string, cardIndex: (number|null), gauge: string|null, toBundle?: boolean, boostedSegments?: number[], elitePercent?: number|null, mint?: number, mintSegment?: number, recruits?: number}>, sequence: Array<{type: 'segment'|'hero'|'effect', index: number, gauge: string|null}>, waiting?: Array<{cardIndex: number, hero: import('../rules/heroes.js').JokerHero|null}>}} release 放った結果（`ReleaseResult` の `cards`・`segments`・`heroes`・`effects`・`sequence`・`waiting`。`waiting` は束の下から順）
 * @param {{cardRects:Array<{x:number,y:number,w:number,h:number}>, mergePoints:Array<{x:number,y:number}>, targets:Array<{x:number,y:number}>, campTargets?:Object<string, {x:number,y:number}>, smallSize:number, bigSize:number, burstSize:number, smallBurstSize:number, arcRise:number, labelDir:number, labelMaxW:(number|null)}} geometry 放つ演出の配置。
 * @param {number} t0 放った時計の値。
 * @returns {ReleaseOrbs} 玉の記録。
 */
export function createReleaseOrbs(release, geometry, t0) {
  const heroes = release.heroes ?? [];
  const effects = release.effects ?? [];
  const parts = release.sequence.map((part) => {
    if (part.type === 'effect') {
      const effect = effects[part.index];
      return { part, hero: null, effect, seg: null, cards: effect.cardIndex === null ? [] : [release.cards[effect.cardIndex]] };
    }
    if (part.type === 'hero') {
      const hero = heroes[part.index];
      return { part, hero, effect: null, seg: null, cards: [release.cards[hero.cardIndex]] };
    }
    const seg = release.segments[part.index];
    return { part, hero: null, effect: null, seg, cards: seg.cards };
  });
  const total = parts.reduce((n, p) => n + p.cards.length, 0);
  const stagger = total <= 1
    ? 0
    : Math.min(ANIM_TIMING.orbConvertStaggerMs, ANIM_TIMING.orbConvertMaxMs / (total - 1));
  /** @type {OrbCard[]} */
  const cards = [];
  /** @type {OrbSegment[]} */
  const segs = [];
  /** @type {number[]} */
  const chainTimes = [];
  let k = 0;
  let lastConvert = t0;
  /** 区切りの値 `split` から、2つ目の玉の飛ぶ先を引く（分かれない区切りは null。そのときは `campTargets` を読まない） */
  const pairTargetOf = (split) => ((split?.pair ?? null) === null ? null : geometry.campTargets[release.segments[split.pair].gauge]);
  parts.forEach((p, s) => {
    p.cards.forEach((card) => {
      const convertAt = t0 + ANIM_TIMING.orbStartDelayMs + k * stagger;
      cards.push({ card, rect: geometry.cardRects[release.cards.indexOf(card)], convertAt, segment: s, departAt: null, hero: null });
      chainTimes.push(convertAt);
      lastConvert = convertAt;
      k += 1;
    });
    const gatherAt = lastConvert + ANIM_TIMING.orbRiseMs;
    const mergeEnd = gatherAt + ANIM_TIMING.orbMergeMs;
    const flyStart = mergeEnd + ANIM_TIMING.orbFormulaMs;
    const toBundle = p.effect?.toBundle === true;
    const arriveAt = toBundle ? flyStart : flyStart + ANIM_TIMING.orbFlyMs;
    const timing = {
      point: geometry.mergePoints[s],
      target: toBundle ? geometry.mergePoints[s] : geometry.targets[s],
      gatherAt,
      mergeEnd,
      flyStart,
      arriveAt,
      burstEnd: arriveAt + ANIM_TIMING.orbBurstMs,
    };
    const partRef = { type: p.part.type, index: p.part.index };
    if (p.effect !== null) {
      const mintSegment = p.effect.mintSegment ?? null;
      segs.push({
        part: partRef,
        hero: { id: p.effect.heroId, power: null },
        suit: null,
        gauge: p.part.gauge,
        sum: 0,
        bonus: 0,
        amount: 0,
        effect: true,
        toBundle,
        heroBonus: 0,
        elitePercent: p.effect.elitePercent ?? null,
        mint: p.effect.mint ?? null,
        base: null,
        converted: null,
        turned: mintSegment !== null && release.segments[mintSegment].turned === true,
        mintSegment,
        pairTarget: mintSegment === null ? null : pairTargetOf(release.segments[mintSegment].split),
        recruits: p.effect.recruits ?? null,
        ...timing,
      });
    } else if (p.hero !== null) {
      segs.push({
        part: partRef,
        hero: { id: p.hero.formId, power: p.hero.power },
        suit: null,
        gauge: p.part.gauge,
        sum: 0,
        bonus: 0,
        amount: 1,
        effect: false,
        toBundle,
        heroBonus: 0,
        elitePercent: null,
        mint: null,
        base: null,
        converted: null,
        turned: false,
        mintSegment: null,
        pairTarget: null,
        recruits: null,
        ...timing,
      });
    } else {
      const converted = p.seg.converted ?? null;
      const grown = converted !== null && converted.amount > converted.points;
      segs.push({
        part: partRef,
        hero: null,
        suit: p.seg.suit,
        gauge: p.part.gauge,
        sum: p.seg.sum,
        bonus: p.seg.bonus,
        amount: grown ? converted.amount : p.seg.split?.total ?? p.seg.amount,
        effect: false,
        toBundle,
        heroBonus: p.seg.heroBonus ?? 0,
        elitePercent: null,
        mint: null,
        base: p.seg.reshaped?.base ?? (grown ? p.seg.amount : null),
        converted,
        turned: p.seg.turned === true,
        mintSegment: null,
        pairTarget: pairTargetOf(p.seg.split),
        recruits: null,
        ...timing,
      });
    }
  });
  // `cards` に玉にならない札を入れる前の値で決める（操作を止める時間は、玉になる札だけで決まる）
  const holdUntil = lastConvert;
  const departEnd = addWaitingCards(cards, release, geometry, t0);
  /** @type {OrbBoost[]} */
  const boosts = [];
  parts.forEach((p, s) => {
    if (!segs[s].toBundle) return;
    const source = segs[s];
    const orbOf = (i) => segs.find((seg) => (seg.part.type === 'segment' && seg.part.index === i) || seg.mintSegment === i);
    for (const i of p.effect.boostedSegments ?? []) {
      // 分けたもう片方の区切りは玉を持たないので、もとの区切りの玉を行き先にする
      const dest = orbOf(i) ?? orbOf(release.segments.findIndex((seg) => seg.split?.pair === i));
      if (dest === undefined) continue;
      const startAt = Math.max(source.mergeEnd, dest.mergeEnd);
      const arriveAt = startAt + ANIM_TIMING.orbBoostMs;
      boosts.push({ hero: source.hero.id, from: source.point, to: dest.point, startAt, arriveAt, burstEnd: arriveAt + ANIM_TIMING.orbBoostBurstMs });
    }
  });
  const endTime = [...segs, ...boosts].reduce((latest, orb) => Math.max(latest, orb.burstEnd), departEnd);
  return {
    cards,
    segments: segs,
    smallSize: geometry.smallSize,
    bigSize: geometry.bigSize,
    burstSize: geometry.burstSize,
    smallBurstSize: geometry.smallBurstSize,
    boosts,
    arcRise: geometry.arcRise,
    labelDir: geometry.labelDir,
    labelMaxW: geometry.labelMaxW,
    holdUntil,
    endTime,
    chainTimes,
  };
}

/**
 * 時計から見た目を求め、out の各配列へ push する。
 * @param {ReleaseOrbs} orbs 玉の記録。
 * @param {number} clock 時計の値。
 * @param {ReleaseOrbsLook} out 書き込み先（呼び出し側が毎回空の配列を渡す）。
 * @returns {void}
 */
export function sampleReleaseOrbs(orbs, clock, out) {
  for (const oc of orbs.cards) {
    const seg = oc.segment === null ? null : orbs.segments[oc.segment];
    if (clock < oc.convertAt) {
      out.cards.push({ card: oc.card, x: oc.rect.x, y: oc.rect.y, w: oc.rect.w, h: oc.rect.h, hero: oc.hero });
    } else if (seg !== null && clock < seg.gatherAt) {
      const e = easeOutCubic(progress(clock, oc.convertAt, ANIM_TIMING.orbRiseMs));
      const cx = oc.rect.x + oc.rect.w / 2;
      const cy = oc.rect.y + oc.rect.h / 2;
      out.orbs.push({
        suit: seg.suit,
        hero: seg.hero === null ? null : seg.hero.id,
        x: lerp(cx, seg.point.x, e),
        y: lerp(cy, seg.point.y, e),
        size: orbs.smallSize,
        alpha: 1,
      });
    }
  }
  for (const seg of orbs.segments) {
    const { point, target, pairTarget } = seg;
    // 分かれる玉は、飛び始めてから弾け終わるまで2つ描く
    const targets = pairTarget === null ? [target] : [target, pairTarget];
    if (clock < seg.gatherAt || clock >= seg.burstEnd) continue;
    if (clock < seg.mergeEnd) {
      const p = easeOutCubic(progress(clock, seg.gatherAt, ANIM_TIMING.orbMergeMs));
      out.orbs.push({ suit: seg.suit, hero: seg.hero === null ? null : seg.hero.id, x: point.x, y: point.y, size: lerp(orbs.smallSize, orbs.bigSize, p), alpha: 1 });
    } else if (clock < seg.flyStart) {
      out.orbs.push({ suit: seg.suit, hero: seg.hero === null ? null : seg.hero.id, x: point.x, y: point.y, size: orbs.bigSize, alpha: 1 });
      if (seg.effect && seg.elitePercent === null && seg.mint === null && seg.recruits === null) continue;
      out.formulas.push({
        sum: seg.sum,
        bonus: seg.bonus,
        amount: seg.amount,
        heroBonus: seg.heroBonus,
        elitePercent: seg.elitePercent,
        mint: seg.mint,
        base: seg.base,
        heroPower: seg.hero === null ? null : seg.hero.power,
        x: point.x,
        y: point.y,
        gap: orbs.bigSize / 2,
        dir: orbs.labelDir,
        maxW: orbs.labelMaxW,
        ...(seg.recruits === null ? {} : { recruits: seg.recruits }),
      });
    } else if (clock < seg.arriveAt) {
      for (const to of targets) {
        const p = flyPoint(point, to, orbs.arcRise, progress(clock, seg.flyStart, ANIM_TIMING.orbFlyMs));
        out.orbs.push({ suit: seg.suit, hero: seg.hero === null ? null : seg.hero.id, x: p.x, y: p.y, size: orbs.bigSize, alpha: 1 });
      }
    } else {
      const p = progress(clock, seg.arriveAt, ANIM_TIMING.orbBurstMs);
      for (const to of targets) {
        out.orbs.push({ suit: seg.suit, hero: seg.hero === null ? null : seg.hero.id, x: to.x, y: to.y, size: lerp(orbs.bigSize, orbs.burstSize, p), alpha: 1 - p });
      }
    }
  }
  // 光は玉の上に重ねるので、玉より後に足す
  for (const boost of orbs.boosts) {
    const { hero, from, to } = boost;
    if (clock < boost.startAt || clock >= boost.burstEnd) continue;
    if (clock < boost.arriveAt) {
      const e = easeInOutQuad(progress(clock, boost.startAt, ANIM_TIMING.orbBoostMs));
      out.orbs.push({ suit: null, hero, x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e), size: orbs.smallSize, alpha: 1 });
    } else {
      const p = progress(clock, boost.arriveAt, ANIM_TIMING.orbBoostBurstMs);
      out.orbs.push({ suit: null, hero, x: to.x, y: to.y, size: lerp(orbs.smallSize, orbs.smallBurstSize, p), alpha: 1 - p });
    }
  }
}
