/**
 * 3択の候補の表（種類ごと）の引き方、敵を倒した後にどの表で出すか、修理の札を出すか、候補の抽選（枠 → 枠の中の強化 → 足りなければ埋める → 値。`after`・`requires` の条件つき）と、候補の形の確かめ（ルール層。渡された乱数だけを使う）。
 */

import { effectOf } from './upgradeEffects.js';
import { upgradeIds, upgradeSpecOf, upgradeTakenOf, isUpgradeCapped } from './upgrades.js';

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
 * @property {UpgradeChoice[]} choices 候補（同じ強化は2つ出ない）。
 * @property {'stage'|'planning'} next 選んだ後の行き先（'stage'＝次のステージ、'planning'＝今の段取りへ戻る）。敵を倒した後は 'stage'、DEBUG の「3択を出す」は 'planning'。
 */

/**
 * 敵を倒した後にどの表で3択を引くかを決める。決めるのはここだけ（画面・シーンはボスか・最後の ACT かを数え直さず、候補の一式の `kind` を読む）。ACT の番号・敵の種類の識別子では分岐しない。
 * 最後の ACT のボスは決着（段階 `'over'`）になり3択を始めないので、ここへは来ない。
 * @param {import('./actPlace.js').ActPlace} place 今のステージの ACT の中の位置（`Game.actPlace()` の答え）
 * @returns {'normal'|'actBuff'} ボスなら `'actBuff'`、そうでなければ `'normal'`
 */
export function defeatOfferKind(place) {
  return place.boss ? 'actBuff' : 'normal';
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
 * 城の修理の札を出すかを答える。出すかを決めるのはここだけ。表の `repair` が真なら出す。候補が0のときは、選べる札がない場面を作らないため、表によらず出す（画面・シーンの道を変えずに済む）。
 * @param {{ upgradeOffers: Object<string, import('./config.js').UpgradeOfferSpec> }} config ルールの設定
 * @param {UpgradeOffer} offer 3択の候補の一式
 * @returns {boolean} 修理の札を出すなら true
 */
export function offerHasRepair(config, offer) {
  return offer.choices.length === 0 || offerSpecOf(config, offer.kind).repair;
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
 * 3択の候補を抽選する（出せる強化は、重み > 0・`canOffer` が真・`after` があればその強化が上限・`requires` があればその強化を1回以上取っている）。乱数の順: 枠（1つにつき1回）→ 枠の中の強化（1つにつき1回）→ 足りなければ埋める（1つにつき1回）→ 値（効き方の `roll`）。
 * 強化の種類は設定 `upgrades` の `slot` で枠に属し、枠の重みと候補の数は表の種類 `kind` の行（`offerSpecOf` で引く `slots`・`choiceCount`。表の種類で分岐する if は書かない）。出せる強化のある枠（重み 0 でない）から、重みで枠を重ならないように最大 `choiceCount` 個選び（`pickWeighted`）、それぞれの枠の中から重みで強化を1つ選ぶ。
 * 枠が `choiceCount` 個に満たないときは、
 * 候補の枠（重みが 0 より大きく出せる強化がある枠）に属する、まだ選ばれていない出せる強化から重みで埋める（枠は選び直さない。重み 0 の枠の強化は出ない）。出せる強化が足りなければ候補は少なくなる（なければ空）。
 * 値（`roll`）には取った記録も渡す。
 * @param {{ upgrades: Object, upgradeOffers: Object<string, import('./config.js').UpgradeOfferSpec> }} config ルールの設定
 * @param {string} kind 表の種類（設定 `upgradeOffers` のキー）
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @returns {UpgradeChoice[]} 候補（0〜その表の `choiceCount` 個。同じ強化は重ならない）
 */
export function drawUpgradeChoices(config, kind, state, random) {
  const { slots: slotWeights, choiceCount: n } = offerSpecOf(config, kind);
  const offerable = upgradeIds(config).filter((id) => {
    const spec = upgradeSpecOf(config, id);
    if (spec.weight <= 0 || !effectOf(spec).canOffer(spec, upgradeTakenOf(state, id))) return false;
    if (spec.requires !== undefined && upgradeTakenOf(state, spec.requires).count <= 0) return false;
    return spec.after === undefined || isUpgradeCapped(config, state, spec.after);
  });
  const slots = Object.keys(slotWeights).filter(
    (slot) =>
      slotWeights[slot] > 0 && offerable.some((id) => upgradeSpecOf(config, id).slot === slot),
  );
  /** @type {string[]} */
  const picked = [];
  const slotPool = [...slots];
  const slotOrder = [];
  while (slotOrder.length < Math.min(n, slots.length)) {
    const i = pickWeighted(slotPool.map((s) => slotWeights[s]), random);
    slotOrder.push(slotPool[i]);
    slotPool.splice(i, 1);
  }
  for (const slot of slotOrder) {
    const pool = offerable.filter((id) => upgradeSpecOf(config, id).slot === slot);
    picked.push(pool[pickWeighted(pool.map((id) => upgradeSpecOf(config, id).weight), random)]);
  }
  while (picked.length < n) {
    const pool = offerable.filter(
      (id) => !picked.includes(id) && slots.includes(upgradeSpecOf(config, id).slot),
    );
    if (pool.length === 0) break;
    picked.push(pool[pickWeighted(pool.map((id) => upgradeSpecOf(config, id).weight), random)]);
  }
  return picked.map((id) => {
    const spec = upgradeSpecOf(config, id);
    return { id, value: effectOf(spec).roll(spec, random, upgradeTakenOf(state, id)) };
  });
}

/**
 * 値が3択の候補の一式の形か確かめる（例外を投げない）。
 * @param {unknown} value 確かめる値
 * @param {{ upgrades: Object, upgradeOffers: Object<string, import('./config.js').UpgradeOfferSpec> }} config ルールの設定
 * @returns {boolean} 形が合えば true
 */
export function isUpgradeOffer(value, config) {
  if (typeof value !== 'object' || value === null) return false;
  if (typeof value.kind !== 'string' || !Object.hasOwn(config.upgradeOffers, value.kind)) return false;
  if (value.next !== 'stage' && value.next !== 'planning') return false;
  const choices = value.choices;
  if (!Array.isArray(choices) || choices.length > config.upgradeOffers[value.kind].choiceCount) return false;
  const seen = new Set();
  for (const c of choices) {
    if (typeof c !== 'object' || c === null) return false;
    if (typeof c.id !== 'string' || !Object.hasOwn(config.upgrades, c.id) || seen.has(c.id)) return false;
    if (!Number.isInteger(c.value) || c.value < 0) return false;
    seen.add(c.id);
  }
  return true;
}
