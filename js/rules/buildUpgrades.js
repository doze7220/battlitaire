/**
 * 責務: 強化の表・強化の値の表（マスター）から、`RULES.upgrades`（強化の種類の設定）を組み立てる純粋関数（ルール層）。
 * 値の名前と設定の置き場の対応はこのファイルの `UPGRADE_VALUE_DEFS` だけ。表は `config.js` が引数で渡す（マスターを import しない）。
 */

/*
 * 足すときに書き足す所（強化の値の名前・効き方）
 * - 新しい値の名前: `UPGRADE_VALUE_DEFS` に1行（並びの順が、組み立てる強化1つの中のキーの順）と、`config.js` の型の説明（`UpgradeSpec`）。
 * - 新しい効き方（`js/rules/upgradeEffects.js` の `UPGRADE_EFFECTS` に1行足したとき）: `UPGRADE_EFFECT_NEEDS` に同じキーの1行（その効き方が使う値の名前の並び）。
 * - 行き先を指す値（ほかの強化の `id` を書く値）が新しいとき: `UPGRADE_REF_VALUES` に値の名前（指す先を強化の表で確かめる）。
 * - 行の足し方（強化の表・強化の値の表）は `js/master/upgrades.js`・`js/master/upgradeValues.js` の先頭のコメントを参照。
 * - 消しても起動で Error にならない値（`UPGRADE_OPTIONAL_VALUES`）は、行の消し忘れが起動でも `tools/` の確かめでも見つからない。行を消す・足すときは、要る行がそろっているかを目で確かめる。
 *
 * 確かめない線: 値の範囲・意味（最小 ≤ 最大、ゲージ・スート・枠の識別子が使う側の一覧にあるかなど）は確かめない（`masterRows.js` の「確かめない線」と同じ）。
 * 確かめるのは、列の型（`star` は `null` か 1 以上の整数）、`effect` が `UPGRADE_EFFECT_NEEDS` にあるか、値の過不足、値の表 → 強化の表、`after`・`requires` の値 → 強化の表。
 */

import { activeRows, rowByRef } from './masterRows.js';
import { groupRowsByRef, readValueRows } from './valueRows.js';
import { deepFreeze } from './deepFreeze.js';

/**
 * 値の名前と設定の置き場の対応（この対応を持つのはこの表だけ）。並びの順が、組み立てる強化1つの中のキーの順（`slot`・`star`・`weight`・`effect` の後ろに続く）。
 * 値の意味は `config.js` の型の説明（`UpgradeSpec`）を参照する（ここには書き写さない）。
 * @type {ReadonlyArray<Readonly<import('./valueRows.js').ValueDef>>}
 */
const UPGRADE_VALUE_DEFS = Object.freeze([
  ['gauge', ['gauge'], 'text'],
  ['suit', ['suit'], 'text'],
  ['rank', ['rank'], 'number'],
  ['range', ['range'], 'range'],
  ['amount', ['amount'], 'number'],
  ['max_percent', ['maxPercent'], 'number'],
  ['max_count', ['maxCount'], 'number'],
  ['preview_cards', ['previewCards'], 'number'],
  ['actions', ['actions'], 'number'],
  ['after', ['after'], 'text'],
  ['requires', ['requires'], 'text'],
].map(([name, path, kind]) => Object.freeze({ name, path: Object.freeze(path), kind })));

/**
 * 効き方の種類 → その効き方が要る値の名前（`UPGRADE_VALUE_DEFS` の `name`）。ここにない効き方は Error。
 * 要る値は `js/rules/upgradeEffects.js` の各効き方が読む設定の項目から決めた。
 * `elitePower` の `requires` は要る値にしない（道中の行は書き、ACT バフの行は書かない。無ければ条件なし。出せるかはそのゲージの合わせた確率で決まる）。
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const UPGRADE_EFFECT_NEEDS = Object.freeze(Object.fromEntries(Object.entries({
  castleMaxHp: ['range'],
  autoTroop: ['gauge', 'amount'],
  eliteChance: ['gauge', 'range', 'max_percent'],
  elitePower: ['gauge', 'amount'],
  cardSuit: ['suit', 'amount'],
  cardRank: ['rank', 'amount'],
  cardAll: ['amount'],
  castleShield: ['amount'],
  victoryHeal: ['amount'],
  allSuitsBoost: ['amount', 'max_count'],
  comboBoost: ['amount', 'max_count', 'preview_cards'],
  actionChance: ['range', 'max_percent', 'actions'],
  battleActions: ['amount'],
  steadyActions: ['amount'],
  castleEndure: ['amount'],
  handSlot: ['amount', 'max_count'],
  freeHold: ['amount'],
  jokerReturn: ['amount'],
  releaseAll: ['amount'],
  ailmentGuard: ['amount'],
  columnSlot: ['amount'],
  extraJoker: ['amount'],
  heroSlot: ['amount'],
}).map(([effect, needs]) => [effect, Object.freeze(needs)])));

/**
 * 無くてもよい値の名前（行が無くても Error にしない）。どの効き方にも付けられる出し方の条件で、効き方から決まらない。
 * 行を消すと、その条件なしで3択に出る（`elitePower` の `requires` も同じ。道中の行は書き、ACT バフの行は書かない）。
 * @type {ReadonlyArray<string>}
 */
const UPGRADE_OPTIONAL_VALUES = Object.freeze(['after', 'requires']);

/**
 * 値がほかの強化の `id` を指す値の名前（指す先は強化の表で確かめる）。
 * @type {ReadonlyArray<string>}
 */
const UPGRADE_REF_VALUES = Object.freeze(['after', 'requires']);

/**
 * 強化の表・強化の値の表から、`RULES.upgrades` の形（強化の識別子 → `UpgradeSpec`）を組み立てる。
 * キーの順は強化の表の行の順（`flag` が 0 の行は飛ばす）。強化の識別子・効き方で分岐しない。返す物は深く凍結する。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} upgradeTable 強化の表（`js/master/upgrades.js` の `UPGRADES`）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} valueTable 強化の値の表（`js/master/upgradeValues.js` の `UPGRADE_VALUES`）
 * @returns {Readonly<Record<string, Readonly<Record<string, any>>>>} 凍結した `RULES.upgrades` の形
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、列の型・効き方・値の過不足・指す先が決まりに合わないとき（どの文にも表の名前と行の `id` を含める）
 */
export function buildUpgrades(upgradeTable, valueTable) {
  const upgradeRows = activeRows(upgradeTable, 'upgrades');
  const valuesByUpgrade = groupRowsByRef(upgradeTable, 'upgrades', valueTable, 'upgradeValues', 'upgrade_id');

  /** @type {Record<string, Record<string, any>>} */
  const upgrades = {};
  for (const row of upgradeRows) {
    const id = row.id;
    const where = `表 upgrades の行 ${id}`;
    if (typeof row.slot !== 'string') {
      throw new Error(`${where}: slot が文字ではありません`);
    }
    if (row.star !== null && !(Number.isInteger(row.star) && row.star >= 1)) {
      throw new Error(`${where}: star が null でも 1 以上の整数でもありません`);
    }
    if (typeof row.weight !== 'number') {
      throw new Error(`${where}: weight が数ではありません`);
    }
    if (typeof row.effect !== 'string') {
      throw new Error(`${where}: effect が文字ではありません`);
    }
    if (!Object.hasOwn(UPGRADE_EFFECT_NEEDS, row.effect)) {
      throw new Error(`${where}: 効き方 ${row.effect} は UPGRADE_EFFECT_NEEDS にありません`);
    }
    const valueRowsOfUpgrade = valuesByUpgrade.get(id) ?? [];
    const values = readValueRows(where, UPGRADE_VALUE_DEFS, valueRowsOfUpgrade, UPGRADE_EFFECT_NEEDS[row.effect], UPGRADE_OPTIONAL_VALUES);
    for (const valueRow of valueRowsOfUpgrade) {
      if (UPGRADE_REF_VALUES.includes(valueRow.value_name)) {
        rowByRef(upgradeTable, 'upgrades', valueRow.value, `表 upgradeValues の行 ${valueRow.id}（列 value）`);
      }
    }
    upgrades[id] = { slot: row.slot, star: row.star, weight: row.weight, effect: row.effect, ...values };
  }
  return deepFreeze(upgrades);
}
