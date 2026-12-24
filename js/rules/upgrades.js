/**
 * 取った強化の状態（種類 → 回数と効いた量）の生成・問い合わせ・取る・外す、上限・使い切り、「強化」タブの行、城の修理の量、取る前と後の値（ルール層。純粋な計算だけ）。
 * 敵を1体倒すたびに、強化を1つ選ぶ3択（通常の3択では「城を修理」も選べる。ボスの後は ACT バフ。表は設定の `upgradeOffers`）が出る。ルール層（`upgradeEffects.js`・`upgrades.js`・`upgradeOffer.js`・`Game.js`）が持ち、画面は読むだけ。種類ごとの分岐は `upgradeEffects.js` の表に任せる。
 */

import { effectOf } from './upgradeEffects.js';
import { repairCastle } from './castleHp.js';

/**
 * 取った強化の状態。取った種類だけが入る。★の付いた強化（ACT バフ）の回数は 1 まで（`isUpgradeSpent`）。
 * 強化で変わる値は、この状態から `upgrades.js` の `castleMaxHpBonus`・`turnGainsOf` と、`upgradeBoosts.js` の関数（並びは同じファイルの先頭）で求める。
 * @typedef {Object<string, import('./upgradeEffects.js').UpgradeTaken>} UpgradeState
 */

/**
 * 「強化」タブの1行ぶん。
 * @typedef {Object} UpgradeRow
 * @property {string} id 強化の種類の識別子。
 * @property {number} count 取った回数。
 * @property {number} amount 効いた量の合計。
 * @property {number} value 効き方の `status` の値。
 * @property {number} limit 効き方の `status` の2つ目の値（使わなければ 0）。
 * @property {number|null} star 強化の設定の `star`（道中の強化は `null`、ACT バフは★）。
 * @property {boolean|null} oneShotUsed 使い切りの効き目を使ったか（効き方の `oneShotUsed`。使い切りの効き目を持たない種類は `null`）。
 * @property {number|null} usesLeft この戦闘で残っている回数（効き方の `usesLeft`。回数を持たない種類は `null`）。
 */

/**
 * 城の修理の取る前と後。
 * @typedef {Object} RepairPreview
 * @property {number} amount 修理の量（HP を直す分と、減った最大 HP を戻す分の合計）。
 * @property {number} before 修理の前の HP。
 * @property {number} after 修理の後の HP。
 */

/**
 * 取った強化がない状態を作る。
 * @returns {UpgradeState} 空の状態
 */
export function createUpgradeState() {
  return {};
}

/**
 * 強化の種類の識別子の一覧（設定に書いた順）。
 * @param {{ upgrades: Object }} config ルールの設定
 * @returns {string[]} 識別子の並び
 */
export function upgradeIds(config) {
  return Object.keys(config.upgrades);
}

/**
 * 強化の種類の設定を引く。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {string} id 強化の種類の識別子
 * @returns {import('./config.js').UpgradeSpec} 設定
 * @throws {Error} 知らない識別子のとき
 */
export function upgradeSpecOf(config, id) {
  if (!Object.hasOwn(config.upgrades, id)) throw new Error(`unknown upgrade: ${id}`);
  return config.upgrades[id];
}

/**
 * ある種類の取った記録を返す（取っていなければ回数・量とも 0）。
 * @param {UpgradeState} state 取った強化の状態
 * @param {string} id 強化の種類の識別子
 * @returns {import('./upgradeEffects.js').UpgradeTaken} 記録の写し
 */
export function upgradeTakenOf(state, id) {
  const taken = Object.hasOwn(state, id) ? state[id] : null;
  return taken === null ? { count: 0, amount: 0 } : { count: taken.count, amount: taken.amount };
}

/**
 * 取った種類だけを、一覧の順に並べる。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {UpgradeState} state 取った強化の状態
 * @returns {{ id: string, count: number, amount: number }[]} 取った種類の並び
 */
export function takenUpgradeList(config, state) {
  const list = [];
  for (const id of upgradeIds(config)) {
    const taken = upgradeTakenOf(state, id);
    if (taken.count > 0) list.push({ id, count: taken.count, amount: taken.amount });
  }
  return list;
}

/**
 * 「強化」タブに出す行。道中の強化（`star` が `null`）を先に（一覧の順。回数 1 以上で、効き方の `status` の `shown` が真の種類だけ）、
 * 続けて★の付いた強化（ACT バフ。回数 1 以上ならいつも出し、値は取った量 `amount`、2つ目の値 `limit` は 0）を一覧の順に返す。
 * @param {{ config: Object, upgrades: UpgradeState, castle: { hp: number, maxHp: number }, endureUsed: boolean, jokerReturnsUsed: number, ailmentGuardsUsed: number, eliteStatus: () => Object }} game ゲーム（`eliteStatus` は精鋭の強化の `status` が読む。`endureUsed` は使い切りの印が読む。`jokerReturnsUsed`・`ailmentGuardsUsed` は残りの回数が読む）
 * @returns {UpgradeRow[]} 行の並び
 */
export function takenUpgradeRows(game) {
  const rows = [];
  const starRows = [];
  for (const id of upgradeIds(game.config)) {
    const taken = upgradeTakenOf(game.upgrades, id);
    if (taken.count < 1) continue;
    const spec = upgradeSpecOf(game.config, id);
    const effect = effectOf(spec);
    const oneShotUsed = effect.oneShotUsed(game, spec, taken);
    const usesLeft = effect.usesLeft(game, spec, taken);
    if (spec.star !== null) {
      starRows.push({ id, count: taken.count, amount: taken.amount, value: taken.amount, limit: 0, star: spec.star, oneShotUsed, usesLeft });
      continue;
    }
    const status = effect.status(game, spec, taken);
    if (status.shown) {
      rows.push({ id, count: taken.count, amount: taken.amount, value: status.value, limit: status.limit, star: null, oneShotUsed, usesLeft });
    }
  }
  return rows.concat(starRows);
}

/**
 * 強化を1つ取る。`game.upgrades` を新しいオブジェクトにして回数と量を足し、効き方の `take` を呼ぶ。
 * @param {{ config: Object, upgrades: UpgradeState, castle: { hp: number, maxHp: number } }} game ゲーム（効き方の `take` が読む・書く `decks`・`random`・`jokerState`・`hand`・`columns` などは `upgradeEffects.js` の `UpgradeTarget`）
 * @param {string} id 強化の種類の識別子
 * @param {number} value 効いた量（0 以上の整数）
 * @throws {Error} 知らない識別子、または値が 0 以上の整数でないとき
 */
export function takeUpgrade(game, id, value) {
  const spec = upgradeSpecOf(game.config, id);
  if (!Number.isInteger(value) || value < 0) throw new Error(`invalid upgrade value: ${value}`);
  const before = upgradeTakenOf(game.upgrades, id);
  game.upgrades = { ...game.upgrades, [id]: { count: before.count + 1, amount: before.amount + value } };
  effectOf(spec).take(game, spec, value);
}

/**
 * 取った強化をすべて外す（DEBUG 用）。種類ごとに効き方の `untake` を呼び、状態を空にする。
 * @param {{ config: Object, upgrades: UpgradeState, castle: { hp: number, maxHp: number } }} game ゲーム（効き方の `untake` が読む・書く `decks`・`discard`・`jokerState`・`hand`・`columns`・`endureUsed`・`waitingJokers`・`jokerReturnsUsed`・`ailmentGuardsUsed` などは `upgradeEffects.js` の `UpgradeTarget`。強化の表の順に外す）
 */
export function clearUpgrades(game) {
  for (const id of upgradeIds(game.config)) {
    const taken = upgradeTakenOf(game.upgrades, id);
    if (taken.count > 0) {
      const spec = upgradeSpecOf(game.config, id);
      effectOf(spec).untake(game, spec, taken);
    }
  }
  game.upgrades = {};
}

/**
 * DEBUG の「取る」ボタンで取る値（乱数なし）。
 * `totals`（道中と ACT バフを合わせた値）は呼ぶ側が `upgradeBoosts.js` の `upgradeTotalsOf` で渡す（このファイルは `upgradeBoosts.js` を import しない）。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {UpgradeState} state 取った強化の状態
 * @param {string} id 強化の種類の識別子
 * @param {import('./upgradeBoosts.js').UpgradeTotals} totals 道中と ACT バフを合わせた値
 * @returns {number} 値
 */
export function fixedUpgradeValue(config, state, id, totals) {
  const spec = upgradeSpecOf(config, id);
  return effectOf(spec).fixedValue(spec, upgradeTakenOf(state, id), totals);
}

/**
 * 強化を使い切ったか。★（`spec.star`）が `null` でない強化（ACT バフ）はその回に1回だけで、1回取るともう出ず・取れない。
 * 出すか（`upgradeOffer.js`）と DEBUG の「取る」（`isUpgradeCapped`）はこれで決める。★の無い強化では常に偽。
 * @param {import('./config.js').UpgradeSpec} spec 強化の設定
 * @param {import('./upgradeEffects.js').UpgradeTaken} taken 取った記録
 * @returns {boolean} 使い切っていれば true
 */
export function isUpgradeSpent(spec, taken) {
  return spec.star !== null && taken.count >= 1;
}

/**
 * 強化が上限に着いたか。
 * 取れる回数に上限がある強化は、上限に着くと効き方の `canOffer` が偽になり3択に出ない。DEBUG の「取る」も止まる。
 * ★の付いた強化（ACT バフ）は `isUpgradeSpent`（1回取ったら上限）。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {UpgradeState} state 取った強化の状態
 * @param {string} id 強化の種類の識別子
 * @returns {boolean} 上限なら true
 */
export function isUpgradeCapped(config, state, id) {
  const spec = upgradeSpecOf(config, id);
  const taken = upgradeTakenOf(state, id);
  if (spec.star !== null) return isUpgradeSpent(spec, taken);
  return effectOf(spec).isCapped(spec, taken);
}

/**
 * 強化で城の最大 HP に足している量の合計。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {UpgradeState} state 取った強化の状態
 * @returns {number} 足している量
 */
export function castleMaxHpBonus(config, state) {
  let total = 0;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    total += effectOf(spec).castleMaxHpBonus(spec, upgradeTakenOf(state, id));
  }
  return total;
}

/**
 * ターンの頭にゲージへ足す量（ゲージごとの合計。0 のゲージは入れない）。
 * 自動兵士: ルール層はゲージに足すだけ。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {UpgradeState} state 取った強化の状態
 * @returns {Object<string, number>} ゲージの識別子 → 量
 */
export function turnGainsOf(config, state) {
  /** @type {Object<string, number>} */
  const gains = {};
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    const part = effectOf(spec).turnGains(spec, upgradeTakenOf(state, id));
    for (const gauge of Object.keys(part)) {
      if (part[gauge] > 0) gains[gauge] = (gains[gauge] ?? 0) + part[gauge];
    }
  }
  return gains;
}

/**
 * 城を修理する量（本来の最大 HP の百分率を切り捨て、「本来の最大 − 今の HP」で頭打ち。HP が本来の最大なら 0）。
 * この頭打ちは、HP に直せる分（今の最大 − 今の HP）と、減った最大 HP に戻せる分を足した量。分け方は `castleHp.js` の `repairCastle` が決める。
 * 戻す割合の百分率は設定の `castleRepairPercent`。修理の量は結果の記録に入らない（結果の記録は修理の合計を持たず、点の項目にもない）。
 * @param {{ hp: number, maxHp: number }} castle 城
 * @param {number} percent 戻す割合の百分率
 * @returns {number} 修理の量
 */
export function castleRepairAmount(castle, percent) {
  return Math.min(Math.floor((castle.maxHp * percent) / 100), castle.maxHp - castle.hp);
}

/**
 * 強化を取る前と後の値（状態は変えない）。
 * @param {{ config: Object, upgrades: UpgradeState, castle: { hp: number, maxHp: number }, upgradeTotals: Function, eliteStatus: Function }} game ゲーム
 * @param {string} id 強化の種類の識別子
 * @param {number} value 取ったときの値
 * @returns {import('./upgradeEffects.js').UpgradePreview} 取る前と後
 */
export function upgradePreview(game, id, value) {
  const spec = upgradeSpecOf(game.config, id);
  return effectOf(spec).preview(game, spec, upgradeTakenOf(game.upgrades, id), value);
}

/**
 * 城の修理の量と前後の HP（状態は変えない）。後の HP は `castleHp.js` の `repairCastle` で直した値（今の最大まで）。
 * @param {import('./combatants.js').Castle} castle 城
 * @param {number} percent 戻す割合の百分率
 * @returns {RepairPreview} 修理の量と前後の HP
 */
export function castleRepairPreview(castle, percent) {
  const amount = castleRepairAmount(castle, percent);
  return { amount, before: castle.hp, after: repairCastle(castle, amount).hp };
}

/**
 * 値が取った強化の状態の形か確かめる（例外を投げない）。
 * @param {unknown} value 確かめる値
 * @param {{ upgrades: Object }} config ルールの設定
 * @returns {boolean} 形が合えば true
 */
export function isUpgradeState(value, config) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return false;
  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(config.upgrades, key)) return false;
    const taken = value[key];
    if (typeof taken !== 'object' || taken === null) return false;
    if (!Number.isInteger(taken.count) || taken.count < 1) return false;
    if (!Number.isInteger(taken.amount) || taken.amount < 0) return false;
    if (config.upgrades[key].star !== null && taken.count > 1) return false;
  }
  return true;
}
