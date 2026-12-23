/**
 * 3択の候補の表（種類ごと）の引き方、敵を倒した後にどの表で出すか、修理の札を出すか、候補の抽選（枠で引く表・★で引く表（ACT バフ）。出せるかの判定 `isOfferable`）と、表が英雄をもらう表ならもらう英雄を引くこと（決め方は `heroGift.js`）、札の並び、候補の形の確かめ（ルール層。渡された乱数だけを使う）。
 */

import { drawHeroGift, isHeroGift } from './heroGift.js';
import { stageSpecOf } from './stageSpecs.js';
import { effectOf } from './upgradeEffects.js';
import { upgradeTotalsOf } from './upgradeBoosts.js';
import { upgradeIds, upgradeSpecOf, upgradeTakenOf, isUpgradeCapped, isUpgradeSpent } from './upgrades.js';

/**
 * 3択の候補1つ。
 * @typedef {Object} UpgradeChoice
 * @property {string} id 強化の種類の識別子。
 * @property {number} value 取ったときの値（3択が出たときに決まる）。
 */

/**
 * 3択の候補の一式。
 * @typedef {Object} UpgradeOffer
 * @property {string} kind 表の種類（設定 `upgradeOffers` のキー。`'normal'`＝通常の3択、`'actBuff'`＝ACT バフ）。画面はこれを読んで見出し・色を引く。
 * @property {import('./heroGift.js').HeroGift|null} heroGift 強化を選ぶ前にもらう英雄（もらわないときは null）。
 * @property {UpgradeChoice[]} choices 強化の候補（同じ強化は2つ出ない。`choiceCount` 個まで）。表の `starSlot` が `null` なら枠で引いた強化、文字ならその枠の★付きの強化（ACT バフ。`drawStarChoices`）。
 * @property {'stage'|'planning'} next 選んだ後の行き先（'stage'＝次のステージ、'planning'＝今の段取りへ戻る）。敵を倒した後は 'stage'、DEBUG の「3択を出す」は 'planning'。
 */

/**
 * 敵を倒した後にどの表で3択を引くかを決める。決めるのはここだけ（画面・シーンはボスか・最後の ACT かを数え直さず、候補の一式の `kind` を読む）。ACT の番号・敵の種類の識別子では分岐しない。
 * ステージの表（`js/master/stages.js`）の、そのステージの行の `offer_kind` が決める（`config.stageSpecs` の `offerKind`）。
 * 最後の ACT のボスは決着（段階 `'over'`）になり3択を始めないので、ここへは来ない。
 * @param {{ stageSpecs: ReadonlyArray<import('./config.js').StageSpec> }} config ルールの設定
 * @param {number} stageNumber 倒したステージの通しの番号（1 から）
 * @returns {string} 3択の表の種類（設定 `upgradeOffers` のキー）
 * @throws {Error} `stageNumber` が 1 以上・ステージの数以下の整数でないとき
 */
export function defeatOfferKind(config, stageNumber) {
  return stageSpecOf(config.stageSpecs, stageNumber).offerKind;
}

/**
 * 表の種類から3択の表（設定 `upgradeOffers` の行）を引く。
 * @param {{ upgradeOffers: Object<string, import('./config.js').UpgradeOfferSpec> }} config ルールの設定
 * @param {string} kind 表の種類
 * @returns {import('./config.js').UpgradeOfferSpec} 表
 * @throws {Error} `kind` が `upgradeOffers` のキーでないとき
 */
export function offerSpecOf(config, kind) {
  if (!Object.hasOwn(config.upgradeOffers, kind)) {
    throw new Error(`offerSpecOf: 知らない3択の表の種類です: ${kind}`);
  }
  return config.upgradeOffers[kind];
}

/**
 * 城の修理の札を出すかを答える。出すかを決めるのはここだけ。表の `repair` が真なら出す。強化がないときは、選べる札がない場面を作らないため、表によらず出す（画面・シーンの道を変えずに済む）。
 * @param {{ upgradeOffers: Object<string, import('./config.js').UpgradeOfferSpec> }} config ルールの設定
 * @param {UpgradeOffer} offer 3択の候補の一式
 * @returns {boolean} 修理の札を出すなら true
 */
export function offerHasRepair(config, offer) {
  return offer.choices.length === 0 || offerSpecOf(config, offer.kind).repair;
}

/**
 * 3択の候補の一式を引く。乱数の順は もらう英雄 → 強化。表の `heroGift` が真のときだけもらう英雄を引き（`heroGift.js` の `drawHeroGift`）、強化は常に `choiceCount` 個引く。
 * 表の `starSlot` が空なら枠で（`drawUpgradeChoices`）、文字なら★で（`drawStarChoices`）引く。
 * @param {{ upgrades: Object, upgradeOffers: Object<string, import('./config.js').UpgradeOfferSpec>, heroes: Object, heroGifts: ReadonlyArray<ReadonlyArray<ReadonlyArray<{star: number, onlyNew: boolean}>>>, actBuffStars: ReadonlyArray<ReadonlyArray<{star: number, percent: number}>>, gauges: readonly string[], eliteBasePower: number, eliteChanceTotalMaxPercent: number, actionChanceTotalMaxPercent: number }} config ルールの設定
 * @param {string} kind 表の種類
 * @param {'stage'|'planning'} next 選んだ後の行き先
 * @param {import('./actPlace.js').ActPlace} place 今のステージの ACT の中の位置
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} heroRaises 英雄ごとの、もらったら記録がどう変わるか
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @returns {UpgradeOffer} 候補の一式
 */
export function drawUpgradeOffer(config, kind, next, place, state, heroRaises, random) {
  const spec = offerSpecOf(config, kind);
  const heroGift = spec.heroGift ? drawHeroGift(config, place, heroRaises, random) : null;
  const count = spec.choiceCount;
  const choices =
    spec.starSlot === null
      ? drawUpgradeChoices(config, kind, state, random, count)
      : drawStarChoices(config, kind, place, state, random, count);
  return { kind, heroGift, choices, next };
}

/**
 * 札の並び（上から）を決める。札の並びを決めるのはここだけ（画面・シーンは数え直さない）。
 * 強化の番号 0〜、修理の札を出すなら最後に `'repair'`。値は `Game.chooseUpgrade` にそのまま渡す値。
 * @param {{ upgradeOffers: Object<string, import('./config.js').UpgradeOfferSpec> }} config ルールの設定
 * @param {UpgradeOffer} offer 3択の候補の一式
 * @returns {Array<number|'repair'>} 札の並び
 */
export function offerCardsOf(config, offer) {
  /** @type {Array<number|'repair'>} */
  const cards = [];
  offer.choices.forEach((_, i) => cards.push(i));
  if (offerHasRepair(config, offer)) cards.push('repair');
  return cards;
}

/**
 * 重みから1つ選ぶ。`random()` は必ず1回呼ぶ。`r = random() × 合計` から重みを順に引き、負になった番号を返す（端は最後の番号）。
 * @param {number[]} weights 重みの並び（1つ以上）
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @returns {number} 選んだ番号
 */
export function pickWeighted(weights, random) {
  let total = 0;
  for (const w of weights) total += w;
  let r = random() * total;
  for (let i = 0; i < weights.length; i += 1) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}

/**
 * 3択の候補を抽選する（出せる強化は `isOfferable` が真の強化）。乱数の順: 枠（1つにつき1回）→ 枠の中の強化（1つにつき1回）→ 足りなければ埋める（1つにつき1回）→ 値（効き方の `roll`）。
 * 強化の種類は設定 `upgrades` の `slot` で枠に属し、枠の重みは表の種類 `kind` の行（`offerSpecOf` で引く `slots`。表の種類で分岐する if は書かない）。出せる強化のある枠（重み 0 でない）から、重みで枠を重ならないように最大 `count` 個選び（`pickWeighted`）、それぞれの枠の中から重みで強化を1つ選ぶ。
 * 枠が `count` 個に満たないときは、
 * 候補の枠（重みが 0 より大きく出せる強化がある枠）に属する、まだ選ばれていない出せる強化から重みで埋める（枠は選び直さない。重み 0 の枠の強化は出ない）。出せる強化が足りなければ候補は少なくなる（なければ空）。
 * 値（`roll`）には取った記録と、道中と ACT バフを合わせた値（頭で1回求める `upgradeTotalsOf`）も渡す。`count`（引く強化の数）は呼ぶ側の `drawUpgradeOffer` が決める（表の `choiceCount`）。
 * @param {{ upgrades: Object, upgradeOffers: Object<string, import('./config.js').UpgradeOfferSpec>, gauges: readonly string[], eliteBasePower: number, eliteChanceTotalMaxPercent: number, actionChanceTotalMaxPercent: number }} config ルールの設定
 * @param {string} kind 表の種類（設定 `upgradeOffers` のキー）
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} count 引く強化の数
 * @returns {UpgradeChoice[]} 候補（0〜`count` 個。同じ強化は重ならない）
 */
export function drawUpgradeChoices(config, kind, state, random, count) {
  const { slots: slotWeights } = offerSpecOf(config, kind);
  const totals = upgradeTotalsOf(config, state);
  const offerable = upgradeIds(config).filter((id) => isOfferable(config, state, id, totals));
  const slots = Object.keys(slotWeights).filter(
    (slot) =>
      slotWeights[slot] > 0 && offerable.some((id) => upgradeSpecOf(config, id).slot === slot),
  );
  /** @type {string[]} */
  const picked = [];
  const slotPool = [...slots];
  const slotOrder = [];
  while (slotOrder.length < Math.min(count, slots.length)) {
    const i = pickWeighted(slotPool.map((s) => slotWeights[s]), random);
    slotOrder.push(slotPool[i]);
    slotPool.splice(i, 1);
  }
  for (const slot of slotOrder) {
    const pool = offerable.filter((id) => upgradeSpecOf(config, id).slot === slot);
    picked.push(pool[pickWeighted(pool.map((id) => upgradeSpecOf(config, id).weight), random)]);
  }
  while (picked.length < count) {
    const pool = offerable.filter(
      (id) => !picked.includes(id) && slots.includes(upgradeSpecOf(config, id).slot),
    );
    if (pool.length === 0) break;
    picked.push(pool[pickWeighted(pool.map((id) => upgradeSpecOf(config, id).weight), random)]);
  }
  return picked.map((id) => {
    const spec = upgradeSpecOf(config, id);
    return { id, value: effectOf(spec).roll(spec, random, upgradeTakenOf(state, id), totals) };
  });
}

/**
 * ある強化が今の3択に出せるかを答える。出せるかを決めるのはここだけ（道中の抽選 `drawUpgradeChoices` も ACT バフの抽選 `drawStarChoices` もこれを呼ぶ。画面・シーン・DEBUG で数え直さない）。
 * 重み > 0・使い切っていない（`isUpgradeSpent`。★の無い強化は常に偽）・効き方の `canOffer`・`requires` の強化を1回以上取っている・`after` の強化が上限、のすべてが真のとき出せる。
 * @param {{ upgrades: Object, gauges?: readonly string[] }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {string} id 強化の種類の識別子
 * @param {import('./upgradeBoosts.js').UpgradeTotals} totals 道中と ACT バフを合わせた値（`upgradeTotalsOf`）
 * @returns {boolean} 出せるなら true
 */
export function isOfferable(config, state, id, totals) {
  const spec = upgradeSpecOf(config, id);
  const taken = upgradeTakenOf(state, id);
  if (spec.weight <= 0 || isUpgradeSpent(spec, taken)) return false;
  if (!effectOf(spec).canOffer(spec, taken, totals)) return false;
  if (spec.requires !== undefined && upgradeTakenOf(state, spec.requires).count <= 0) return false;
  return spec.after === undefined || isUpgradeCapped(config, state, spec.after);
}

/**
 * 引いた★から、候補を探す★の順を決める。引いた★以下の★を大きい順、続けて引いた★より上の★を小さい順（例: ★2 を引き、候補が★1・★2 になければ★3）。
 * @param {number} drawn 引いた★
 * @param {readonly number[]} stars 候補のある★（重なりなし）
 * @returns {number[]} 探す順の★（`stars` の要素だけ）
 */
export function starFallbackOrder(drawn, stars) {
  const lower = stars.filter((s) => s <= drawn).sort((a, b) => b - a);
  const upper = stars.filter((s) => s > drawn).sort((a, b) => a - b);
  return [...lower, ...upper];
}

/**
 * ★で引く表（表の `starSlot` が文字の表）の候補を抽選する。候補は `slot` が表の `starSlot` で `isOfferable` が真の強化（強化の表の順）。ACT バフの★を引くのはここだけ。
 * 札1枚ごとに、まだ選んでいない候補が無ければ終わる（乱数を呼ばない）。あれば ★を今の ACT の割合（`config.actBuffStars[place.actIndex]`）で引き（1回）→ `starFallbackOrder` の順で最初に候補のある★を決め → その★の候補から `weight` で1つ選ぶ（1回）。
 * 選び終えた後に、選んだ順に値（効き方の `roll`）を決める。乱数の順: ★ → 強化（札ごと）→ 値。同じ強化は重ならない。
 * @param {{ upgrades: Object, upgradeOffers: Object<string, import('./config.js').UpgradeOfferSpec>, actBuffStars: ReadonlyArray<ReadonlyArray<{star: number, percent: number}>>, gauges: readonly string[], eliteBasePower: number, eliteChanceTotalMaxPercent: number, actionChanceTotalMaxPercent: number }} config ルールの設定
 * @param {string} kind 表の種類（設定 `upgradeOffers` のキー。`starSlot` が文字の表）
 * @param {import('./actPlace.js').ActPlace} place 今のステージの ACT の中の位置
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} count 引く強化の数
 * @returns {UpgradeChoice[]} 候補（0〜`count` 個。同じ強化は重ならない）
 */
export function drawStarChoices(config, kind, place, state, random, count) {
  const { starSlot } = offerSpecOf(config, kind);
  const starRows = config.actBuffStars[place.actIndex];
  const totals = upgradeTotalsOf(config, state);
  const offerable = upgradeIds(config).filter(
    (id) => upgradeSpecOf(config, id).slot === starSlot && isOfferable(config, state, id, totals),
  );
  /** @type {string[]} */
  const picked = [];
  while (picked.length < count) {
    const pool = offerable.filter((id) => !picked.includes(id));
    if (pool.length === 0) break;
    const drawn = starRows[pickWeighted(starRows.map((r) => r.percent), random)].star;
    const stars = [...new Set(pool.map((id) => upgradeSpecOf(config, id).star))];
    const star = starFallbackOrder(drawn, stars)[0];
    const starPool = pool.filter((id) => upgradeSpecOf(config, id).star === star);
    picked.push(starPool[pickWeighted(starPool.map((id) => upgradeSpecOf(config, id).weight), random)]);
  }
  return picked.map((id) => {
    const spec = upgradeSpecOf(config, id);
    return { id, value: effectOf(spec).roll(spec, random, upgradeTakenOf(state, id), totals) };
  });
}

/**
 * 候補に、使い切った（取り済みの）★の強化が入っていないかを確かめる（例外を投げない）。中断データを戻すとき、取った ACT バフが候補に残っていないかを見る。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {UpgradeOffer} offer 3択の候補の一式（形は `isUpgradeOffer` で確かめ済み）
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {boolean} 使い切った強化が無ければ true
 */
export function offerChoicesFresh(config, offer, state) {
  return offer.choices.every((c) => !isUpgradeSpent(upgradeSpecOf(config, c.id), upgradeTakenOf(state, c.id)));
}

/**
 * 値が3択の候補の一式の形か確かめる（例外を投げない）。もらう英雄は null か `heroGift.js` の `isHeroGift`（表の `heroGift` が偽なのにあれば偽）。強化の候補は `choiceCount` 個以下。
 * @param {unknown} value 確かめる値
 * @param {{ upgrades: Object, heroes: Object, upgradeOffers: Object<string, import('./config.js').UpgradeOfferSpec> }} config ルールの設定
 * @returns {boolean} 形が合えば true
 */
export function isUpgradeOffer(value, config) {
  if (typeof value !== 'object' || value === null) return false;
  if (typeof value.kind !== 'string' || !Object.hasOwn(config.upgradeOffers, value.kind)) return false;
  if (value.next !== 'stage' && value.next !== 'planning') return false;
  const spec = config.upgradeOffers[value.kind];
  if (value.heroGift !== null && (!spec.heroGift || !isHeroGift(value.heroGift, config))) return false;
  const choices = value.choices;
  if (!Array.isArray(choices) || choices.length > spec.choiceCount) return false;
  const seen = new Set();
  for (const c of choices) {
    if (typeof c !== 'object' || c === null) return false;
    if (typeof c.id !== 'string' || !Object.hasOwn(config.upgrades, c.id) || seen.has(c.id)) return false;
    const slot = config.upgrades[c.id].slot;
    if (spec.starSlot !== null ? slot !== spec.starSlot : !Object.hasOwn(spec.slots, slot)) return false;
    if (!Number.isInteger(c.value) || c.value < 0) return false;
    seen.add(c.id);
  }
  return true;
}
