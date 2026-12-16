/**
 * 責務: 英雄の表・英雄のスキルデータの表（マスター）から、`RULES.heroes`（英雄の種類の設定）を組み立てる純粋関数（ルール層）。
 * 値の名前と設定の置き場の対応・効き目と行き先ごとに要る値はこのファイルだけが持つ。表は `config.js` が引数で渡す（マスターを import しない）。
 */

/*
 * 足すときに書き足す所（英雄の値の名前・効き目・行き先）
 * - 新しい値の名前: `HERO_VALUE_DEFS` に1行（並びの順が、組み立てる英雄1人の中のキーの順。`name`・`star`・`type`・`effect`・`after` の後ろ、`maxLevel` の前に続く）と、`config.js` の型の説明（`HeroSpec`）。
 * - 新しい効き目（`js/rules/heroes.js` の `HERO_EFFECTS` に1行足したとき）: `HERO_EFFECT_NEEDS` に同じキーの1行（その効き目が使う値の名前の並び）。
 * - 新しい行き先（`js/rules/heroAfter.js` の `HERO_AFTERS` に1行足したとき）: `HERO_AFTER_NEEDS` に同じキーの1行（その行き先が使う値の名前の並び）。
 * - 行の足し方（英雄の表・英雄のスキルデータの表）は `js/master/heroes.js`・`js/master/heroSkills.js` の先頭のコメントを参照。
 * - 消しても起動で Error にならない値（`HERO_OPTIONAL_VALUES`）は、行の消し忘れが起動でも `tools/` の確かめでも見つからない。行を消す・足すときは、要る行がそろっているかを目で確かめる。
 * - 英雄1人の中のキーの順は、どの英雄も同じ（`HERO_VALUE_DEFS` の順）。英雄どうしの並びは英雄の表の行の順。
 *
 * 確かめない線: 値の範囲・意味（レベルごとの並びの長さ、ゲージ・スートの識別子が使う側の一覧にあるか、`type` が `HERO_TYPES` にあるかなど）は確かめない（`masterRows.js` の「確かめない線」と同じ）。
 * 確かめるのは、列の型、`star` が 1〜3 の整数か、`effect`・`after` が要る値の表にあるか、値の過不足、スキルデータの表 → 英雄の表、`level` の抜け・重なり、`max_level` を超える `level`。
 */

import { activeRows } from './masterRows.js';
import { groupRowsByRef, readValueRows } from './valueRows.js';
import { deepFreeze } from './deepFreeze.js';

/**
 * ★（`star`）の下限。表の列の確かめの線で、遊びの釣り合いの値ではない。
 * @type {number}
 */
const HERO_STAR_MIN = 1;

/**
 * ★（`star`）の上限。表の列の確かめの線で、遊びの釣り合いの値ではない。
 * @type {number}
 */
const HERO_STAR_MAX = 3;

/**
 * 値の名前と設定の置き場の対応（この対応を持つのはこの表だけ）。並びの順が、組み立てる英雄1人の中のキーの順（`name`・`star`・`type`・`effect`・`after` の後ろに続く）。
 * 値の意味は `config.js` の型の説明（`HeroSpec`）を参照する（ここには書き写さない）。
 * @type {ReadonlyArray<Readonly<import('./valueRows.js').ValueDef>>}
 */
const HERO_VALUE_DEFS = Object.freeze([
  ['unit', ['unit'], 'text'],
  ['gauge', ['gauge'], 'text'],
  ['power_start', ['power', 'start'], 'number'],
  ['power_step', ['power', 'step'], 'number'],
  ['power_cap', ['power', 'caps'], 'levels'],
  ['repair_percent', ['repairPercents'], 'levels'],
  ['bonus_percent', ['bonusPercents'], 'levels'],
  ['income_amount', ['incomeAmounts'], 'levels'],
  ['archer_power', ['archerPowers'], 'levels'],
  ['vanguard_power', ['vanguardPowers'], 'levels'],
  ['barrier_amount', ['barrierAmounts'], 'levels'],
  ['mend_amount', ['mendAmounts'], 'levels'],
  ['troop_power', ['troopPowers'], 'levels'],
  ['peek_count', ['peekCounts'], 'levels'],
  ['hand_return_chance', ['handReturnChances'], 'levels'],
  ['link_suit', ['linkSuit'], 'text'],
].map(([name, path, kind]) => Object.freeze({ name, path: Object.freeze(path), kind })));

/**
 * 効き目の種類 → その効き目が要る値の名前（`HERO_VALUE_DEFS` の `name`）。ここにない効き目は Error。
 * 要る値は `js/rules/heroes.js` の各効き目が読む設定の項目から決めた。
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const HERO_EFFECT_NEEDS = Object.freeze(Object.fromEntries(Object.entries({
  troop: ['unit', 'power_start', 'power_step', 'power_cap'],
  guard: ['repair_percent'],
  berserk: ['unit', 'bonus_percent'],
  income: ['gauge', 'income_amount'],
  archer: ['archer_power'],
  vanguard: ['unit', 'vanguard_power'],
  barrier: ['barrier_amount'],
  mend: ['unit', 'mend_amount', 'troop_power'],
  peek: ['peek_count'],
}).map(([effect, needs]) => [effect, Object.freeze(needs)])));

/**
 * 放った後の行き先の種類 → その行き先が要る値の名前（`HERO_VALUE_DEFS` の `name`）。ここにない行き先は Error。
 * 要る値は `js/rules/heroAfter.js` の各行き先が読む設定の項目から決めた。英雄が要る値は、効き目の分とこの分を合わせたもの。
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const HERO_AFTER_NEEDS = Object.freeze(Object.fromEntries(Object.entries({
  discard: [],
  hand: ['hand_return_chance'],
}).map(([after, needs]) => [after, Object.freeze(needs)])));

/**
 * 無くてもよい値の名前（行が無くても Error にしない）。放つ計算でつなぐスートは、どの効き目の英雄にも付けられ、効き目・行き先から決まらない。
 * 行を消すと、その英雄の札が区切りを切るようになる。
 * @type {ReadonlyArray<string>}
 */
const HERO_OPTIONAL_VALUES = Object.freeze(['link_suit']);

/**
 * 英雄の表・英雄のスキルデータの表から、`RULES.heroes` の形（英雄の識別子 → `HeroSpec`）を組み立てる。
 * キーの順は英雄の表の行の順（`flag` が 0 の行は飛ばす）。英雄1人の中のキーの順は `name`・`star`・`type`・`effect`・`after`・`HERO_VALUE_DEFS` の順の値・`maxLevel`。
 * 英雄の識別子・効き目・行き先で分岐しない。レベルごとの値は `level` の順に並べる（行の順によらない）。返す物は深く凍結する。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} heroTable 英雄の表（`js/master/heroes.js` の `HEROES`）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} skillTable 英雄のスキルデータの表（`js/master/heroSkills.js` の `HERO_SKILLS`）
 * @returns {Readonly<Record<string, Readonly<Record<string, any>>>>} 凍結した `RULES.heroes` の形
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、列の型・効き目・行き先・値の過不足・`level` が決まりに合わないとき、スキルデータの表が英雄の表を引けないとき（どの文にも表の名前と行の `id` を含める）
 */
export function buildHeroes(heroTable, skillTable) {
  const heroRows = activeRows(heroTable, 'heroes');
  const skillsByHero = groupRowsByRef(heroTable, 'heroes', skillTable, 'heroSkills', 'hero_id');

  /** @type {Record<string, Record<string, any>>} */
  const heroes = {};
  for (const row of heroRows) {
    const id = row.id;
    const where = `表 heroes の行 ${id}`;
    for (const column of ['name', 'type', 'effect', 'after']) {
      if (typeof row[column] !== 'string') {
        throw new Error(`${where}: ${column} が文字ではありません`);
      }
    }
    const star = row.star;
    if (typeof star !== 'number' || !Number.isInteger(star) || star < HERO_STAR_MIN || star > HERO_STAR_MAX) {
      throw new Error(`${where}: star が ${HERO_STAR_MIN}〜${HERO_STAR_MAX} の整数ではありません`);
    }
    const maxLevel = row.max_level;
    if (typeof maxLevel !== 'number' || !Number.isInteger(maxLevel) || maxLevel < 1) {
      throw new Error(`${where}: max_level が 1 以上の整数ではありません`);
    }
    const effect = /** @type {string} */ (row.effect);
    const after = /** @type {string} */ (row.after);
    if (!Object.hasOwn(HERO_EFFECT_NEEDS, effect)) {
      throw new Error(`${where}: 効き目 ${effect} は HERO_EFFECT_NEEDS にありません`);
    }
    if (!Object.hasOwn(HERO_AFTER_NEEDS, after)) {
      throw new Error(`${where}: 行き先 ${after} は HERO_AFTER_NEEDS にありません`);
    }
    const skillRows = skillsByHero.get(id) ?? [];
    for (const skillRow of skillRows) {
      if (typeof skillRow.level === 'number' && skillRow.level > maxLevel) {
        throw new Error(`${where}: 表 heroSkills の行 ${skillRow.id} の level ${skillRow.level} が max_level ${maxLevel} を超えています`);
      }
    }
    const needs = [...new Set([...HERO_EFFECT_NEEDS[effect], ...HERO_AFTER_NEEDS[after]])];
    const values = readValueRows(where, HERO_VALUE_DEFS, skillRows, needs, HERO_OPTIONAL_VALUES);
    heroes[id] = { name: row.name, star, type: row.type, effect, after, ...values, maxLevel };
  }
  return deepFreeze(heroes);
}
