/**
 * 責務: ACT の表とステージの表から、ACT の構成（ステージ数・ボス・★の抽選）・使う排出テーブル・背景の識別子・ステージごとの値（伸び・3択の種類）を組み立てる純粋関数（ルール層）。
 * ステージの表を ACT の構成の正本として読む。表は `config.js` が引数で渡す（マスターを import しない）。
 */

/*
 * 足すときに書き足す所（ACT・ステージ）
 * - ステージを足す: ステージの表（`js/master/stages.js`）に行を足す（`stage_no` は ACT の中で 1 から抜けなく、ボスは最後に1つ）。
 * - ACT を足す: ACT の表（`js/master/acts.js`）に行を足し、その `id` を `act_id` にしたステージの行を足す。
 *
 * 通しの並び: ACT の表の行の順 → `stage_no`。`stageSpecs` の添字 ＝ 通しの番号 − 1。
 * 確かめない線: 背景の識別子が見え方の表にあるかは確かめない（`tools/` の確かめのスクリプトが見る）。
 */

import { activeRows, rowById } from './masterRows.js';
import { poolStarsOf } from './buildEnemyPools.js';
import { deepFreeze } from './deepFreeze.js';

/**
 * 値が `min` 以上の整数かどうか。
 * @param {unknown} value 調べる値
 * @param {number} min 下限
 * @returns {boolean} `min` 以上の整数なら true
 */
function isIntAtLeast(value, min) {
  return typeof value === 'number' && Number.isInteger(value) && value >= min;
}

/**
 * ステージの行1つの値を確かめる（ACT・種類・排出テーブル・ボスの敵・伸び・3択の種類）。
 * @param {import('./masterRows.js').MasterRow} row ステージの行
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} actTable ACT の表
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} enemyTable 敵の基本データの表
 * @param {Readonly<Record<string, unknown>>} poolStars `buildPoolStars` の答え
 * @param {ReadonlyArray<string>} offerKinds 3択の表の種類の識別子の並び
 * @returns {void}
 * @throws {Error} 決まりに合わないとき（文に表の名前とステージの行の `id` を含む）
 */
function assertStageRow(row, actTable, enemyTable, poolStars, offerKinds) {
  const where = `ステージの行 ${row.id}`;
  try {
    rowById(actTable, 'acts', /** @type {string} */ (row.act_id));
  } catch (error) {
    throw new Error(`${where}: act_id ${row.act_id} が ACT の表で引けません（${error.message}）`, { cause: error });
  }
  if (!isIntAtLeast(row.stage_no, 1)) {
    throw new Error(`${where}: stage_no が 1 以上の整数ではありません`);
  }
  for (const column of ['hp_percent', 'attack_bonus', 'defense_bonus']) {
    if (!isIntAtLeast(row[column], 0)) {
      throw new Error(`${where}: ${column} が 0 以上の整数ではありません`);
    }
  }
  if (row.kind !== 'normal' && row.kind !== 'boss') {
    throw new Error(`${where}: kind が normal・boss のどちらでもありません`);
  }
  if (row.kind === 'normal') {
    if (typeof row.pool_id !== 'string') {
      throw new Error(`${where}: 通常のステージの pool_id が文字ではありません`);
    }
    if (row.boss_enemy_id !== null) {
      throw new Error(`${where}: 通常のステージの boss_enemy_id が空ではありません`);
    }
    try {
      poolStarsOf(/** @type {any} */ (poolStars), row.pool_id);
    } catch (error) {
      throw new Error(`${where}: pool_id ${row.pool_id} が排出テーブルで引けません（${error.message}）`, { cause: error });
    }
  } else {
    if (typeof row.boss_enemy_id !== 'string') {
      throw new Error(`${where}: ボスのステージの boss_enemy_id が文字ではありません`);
    }
    if (row.pool_id !== null) {
      throw new Error(`${where}: ボスのステージの pool_id が空ではありません`);
    }
    let enemyRow;
    try {
      enemyRow = rowById(enemyTable, 'enemies', row.boss_enemy_id);
    } catch (error) {
      throw new Error(`${where}: boss_enemy_id ${row.boss_enemy_id} が敵の基本データの表で引けません（${error.message}）`, { cause: error });
    }
    if (enemyRow.boss !== true) {
      throw new Error(`${where}: boss_enemy_id の敵 ${enemyRow.id} はボスではありません`);
    }
  }
  if (typeof row.offer_kind !== 'string' || !offerKinds.includes(row.offer_kind)) {
    throw new Error(`${where}: offer_kind ${row.offer_kind} が3択の表の種類にありません`);
  }
}

/**
 * 1つの ACT のステージの行（`stage_no` の順）から、ステージ数・ボス・使う排出テーブルを決める。
 * @param {import('./masterRows.js').MasterRow} actRow ACT の行
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} stageRows その ACT のステージの行（`stage_no` の昇順）
 * @returns {{stages: number, boss: string, poolId: string}} ステージ数・ボスの敵の識別子・使う排出テーブルの `id`
 * @throws {Error} ステージが無い・`stage_no` が 1 から抜けなく並ばない・ボスが最後に1つでない・通常のステージが無い・通常のステージの `pool_id` が違うとき（文に ACT の `id` を含む）
 */
function actShapeOf(actRow, stageRows) {
  const where = `ACT ${actRow.id}`;
  if (stageRows.length === 0) {
    throw new Error(`${where}: ステージの行が1行もありません`);
  }
  stageRows.forEach((row, at) => {
    if (row.stage_no !== at + 1) {
      throw new Error(`${where}: stage_no が 1 から抜け・重なりなく並びません（ステージの行 ${row.id} の stage_no ${row.stage_no}。${at + 1} のはず）`);
    }
  });
  const bosses = stageRows.filter((row) => row.kind === 'boss');
  if (bosses.length !== 1 || bosses[0] !== stageRows[stageRows.length - 1]) {
    throw new Error(`${where}: ボスのステージは最後に1つだけ必要です（ボスの行 ${bosses.map((row) => row.id).join('・') || 'なし'}）`);
  }
  const normals = stageRows.filter((row) => row.kind === 'normal');
  if (normals.length === 0) {
    throw new Error(`${where}: 通常のステージの行が1行もありません（使う排出テーブルが決まりません）`);
  }
  const poolId = /** @type {string} */ (normals[0].pool_id);
  const other = normals.find((row) => row.pool_id !== poolId);
  if (other !== undefined) {
    throw new Error(`${where}: 通常のステージの pool_id が違います（ステージの行 ${normals[0].id} は ${poolId}、${other.id} は ${other.pool_id}）`);
  }
  return { stages: stageRows.length, boss: /** @type {string} */ (bosses[0].boss_enemy_id), poolId };
}

/**
 * ACT の表とステージの表から、`RULES.acts`・`actPools`・`actBackdrops`・`stageSpecs` を組み立てる。
 * ACT の順は ACT の表の行の順、通しの並びは ACT の順 → `stage_no`。ステージ数・ボスはステージの表の行から決まる。
 * ACT の番号・`id`・ステージの種類の値で分岐する if は書かない。返す物は深く凍結する。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} actTable ACT の表（`js/master/acts.js` の `ACTS`）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} stageTable ステージの表（`js/master/stages.js` の `STAGES`）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} enemyTable 敵の基本データの表（`js/master/enemies.js` の `ENEMIES`）
 * @param {Readonly<Record<string, any>>} poolStars `buildPoolStars` の答え
 * @param {ReadonlyArray<string>} offerKinds 3択の表の種類の識別子の並び（`RULES.upgradeOffers` のキー）
 * @returns {Readonly<{acts: ReadonlyArray<Readonly<{stages: number, boss: string, stars: any}>>, actPools: ReadonlyArray<string>, actBackdrops: ReadonlyArray<string>, stageSpecs: ReadonlyArray<Readonly<{bonus: Readonly<{hpPercent: number, attack: number, defense: number}>, offerKind: string}>>}>} 凍結した、ACT の順の `acts`・`actPools`・`actBackdrops` と、通しの順の `stageSpecs`（添字 ＝ 通しの番号 − 1）
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、ステージの行・ACT の行の値が決まりに合わないとき（文に表の名前と行の `id`、ACT に関するものは ACT の `id` を含む）
 */
export function buildStages(actTable, stageTable, enemyTable, poolStars, offerKinds) {
  const actRows = activeRows(actTable, 'acts');
  const stageRows = activeRows(stageTable, 'stages');
  for (const row of stageRows) {
    assertStageRow(row, actTable, enemyTable, poolStars, offerKinds);
  }

  const acts = [];
  const actPools = [];
  const actBackdrops = [];
  const stageSpecs = [];
  for (const actRow of actRows) {
    if (typeof actRow.backdrop_id !== 'string' || actRow.backdrop_id === '') {
      throw new Error(`ACT ${actRow.id}: backdrop_id が空でない文字ではありません`);
    }
    const ownRows = stageRows
      .filter((row) => row.act_id === actRow.id)
      .sort((a, b) => /** @type {number} */ (a.stage_no) - /** @type {number} */ (b.stage_no));
    const shape = actShapeOf(actRow, ownRows);
    acts.push({ stages: shape.stages, boss: shape.boss, stars: poolStarsOf(/** @type {any} */ (poolStars), shape.poolId) });
    actPools.push(shape.poolId);
    actBackdrops.push(actRow.backdrop_id);
    for (const row of ownRows) {
      stageSpecs.push({
        bonus: { hpPercent: row.hp_percent, attack: row.attack_bonus, defense: row.defense_bonus },
        offerKind: row.offer_kind,
      });
    }
  }
  return deepFreeze({ acts, actPools, actBackdrops, stageSpecs });
}
