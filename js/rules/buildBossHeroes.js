/**
 * 責務: ボスから出る英雄の表（マスター）から、ボスごとの ACT バフの英雄の枠に出る英雄の並び（`buildEnemies` の `offerHeroes` の元）を組み立てる純粋関数（ルール層）。
 * 表は `config.js` が引数で渡す（マスターを import しない）。ボス・英雄の識別子で分岐する if は書かない。
 */

/*
 * 足すときに書き足す所（ボスから出る英雄）
 * - ボスに英雄を出す・英雄を足す: ボスから出る英雄の表（`js/master/bossHeroes.js`）に行。行の並びが、そのボスの英雄の枠に出る英雄の並び。ほかに書き足す所は `config.js` の先頭の「足すときに書き足す所（英雄の種類）」・「ボスを足すとき」を参照。
 *
 * 確かめない線: 値の範囲・意味（英雄の数が3択の札の数に足りるか、ボスの敵が ACT のボスとして使われているかなど）は確かめない（`masterRows.js` の「確かめない線」と同じ）。
 * 確かめるのは、列の型（`boss_enemy_id`・`hero_id` は文字）、ボスから出る英雄の表 → 敵の基本データの表・英雄の表、同じボスに同じ英雄が2行。
 * 指す敵がボスかは `buildEnemies` が確かめる（ボスでない敵は Error）。
 */

import { activeRows, rowByRef } from './masterRows.js';
import { deepFreeze } from './deepFreeze.js';

/**
 * ボスから出る英雄の表から、ボスの敵の識別子 → 英雄の識別子の並びを組み立てる（`buildEnemies` の3つ目の引数の形）。
 * キーの順・並びの順は表の行の順（`flag` が 0 の行は飛ばす）。行のないボスはキーに現れない。返す物は深く凍結する。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} bossHeroTable ボスから出る英雄の表（`js/master/bossHeroes.js` の `BOSS_HEROES`）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} enemyTable 敵の基本データの表（`js/master/enemies.js` の `ENEMIES`）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} heroTable 英雄の表（`js/master/heroes.js` の `HEROES`）
 * @returns {Readonly<Record<string, ReadonlyArray<string>>>} 凍結した、ボスの敵の `id` → 英雄の `id` の並び
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、列の型・指す先（敵・英雄が無い・`flag` が 0）・同じボスに同じ英雄が2行のとき（どの文にも表の名前 bossHeroes と行の `id` を含める）
 */
export function buildBossHeroes(bossHeroTable, enemyTable, heroTable) {
  const rows = activeRows(bossHeroTable, 'bossHeroes');

  /** @type {Record<string, string[]>} */
  const heroesByBoss = {};
  for (const row of rows) {
    const where = `表 bossHeroes の行 ${row.id}`;
    if (typeof row.boss_enemy_id !== 'string') {
      throw new Error(`${where}: boss_enemy_id が文字ではありません`);
    }
    if (typeof row.hero_id !== 'string') {
      throw new Error(`${where}: hero_id が文字ではありません`);
    }
    rowByRef(enemyTable, 'enemies', row.boss_enemy_id, `${where}（列 boss_enemy_id）`);
    rowByRef(heroTable, 'heroes', row.hero_id, `${where}（列 hero_id）`);
    const heroIds = heroesByBoss[row.boss_enemy_id] ?? [];
    if (heroIds.includes(row.hero_id)) {
      throw new Error(`${where}: ボス ${row.boss_enemy_id} に英雄 ${row.hero_id} が2行あります`);
    }
    heroIds.push(row.hero_id);
    heroesByBoss[row.boss_enemy_id] = heroIds;
  }
  return deepFreeze(heroesByBoss);
}
