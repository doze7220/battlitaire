/**
 * 責務: 敵の排出テーブルの2枚の表（★の抽選・中身）から、ACT ごとの★の抽選の決まりとテーブルの中身（★の候補の並び）を組み立てる純粋関数（ルール層）。
 * ★の抽選の確率を 0 に戻す決まり（`resetBy`）を持つのはこのファイルだけ。表は `config.js` が引数で渡す（マスターを import しない）。
 */

/*
 * 足すときに書き足す所（敵の排出テーブル）
 * - 排出テーブルを足す: ★の抽選の表（`js/master/enemyPoolDraws.js`）に同じ `pool_id` の行（外れたときの★の行を1行含む）、
 *   中身の表（`js/master/enemyPoolMembers.js`）に同じ `pool_id` の行を足し、`config.js` の `ACT_ROWS` の行の `pool` から指す。
 * - 同じ★の敵は、その★の敵を持つテーブルの間で同じ敵・同じ順にする（違えば `buildEnemyPools` が Error）。
 *
 * 確かめない線: 確率の範囲（0〜100）・★の値の範囲は確かめない（`masterRows.js` の「確かめない線」と同じ）。
 */

import { activeRows, rowById } from './masterRows.js';

/**
 * 値を深く凍結する（配列・プレーンなオブジェクトの中まで）。
 * @template T
 * @param {T} value 凍結する値
 * @returns {T} 同じ値（凍結済み）
 */
function deepFreeze(value) {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) {
      deepFreeze(child);
    }
    Object.freeze(value);
  }
  return value;
}

/**
 * 抽選の確率を 0 に戻す★の並び（`resetBy`）を決める。決まりは「その★以上の★が出たら 0 に戻る」。
 * 値は、テーブルの★（抽選の行の★を表の順、最後に外れたときの★）のうち、その行の★以上のものの並び。
 * 今の値の例: ACT1（抽選 ★2・外れ ★1）の★2 → `[2]`。ACT2（抽選 ★3・★2・外れ ★1）の★3 → `[3]`、★2 → `[3, 2]`。ACT3（抽選 ★3・外れ ★2）の★3 → `[3]`。
 * @param {ReadonlyArray<number>} tableStars テーブルの★（抽選の行の★を表の順、最後に外れたときの★）
 * @param {number} star 戻す対象の抽選の★
 * @returns {number[]} その★以上の★の並び（`tableStars` の順）
 */
function resetByOf(tableStars, star) {
  return tableStars.filter((each) => each >= star);
}

/**
 * 排出テーブルの★の抽選の表から、テーブルの `id`（`pool_id`）→ `ActStarsSpec`（`{ base, draws: [{ star, risePercent, resetBy }] }`）を組み立てる。
 * 抽選の行は表の順に `draws` へ入れ（`rise_percent` が空の行＝外れたときの★は `base`。`draws` に入れない）、キーの順は今の `ActStarsSpec` と同じ。
 * `resetBy` は `resetByOf` の決まりで決める。★・テーブルの `id` で分岐しない。返す物は深く凍結する。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} drawTable ★の抽選の表（`js/master/enemyPoolDraws.js` の `ENEMY_POOL_DRAWS`）
 * @returns {Readonly<Record<string, Readonly<{base: number, draws: ReadonlyArray<Readonly<{star: number, risePercent: number, resetBy: ReadonlyArray<number>}>>}>>>} 凍結した、テーブルの `id` → ★の抽選の決まり
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、`pool_id` が文字でないとき（行の `id` を含む）、`star`・`rise_percent` の型が違うとき・同じテーブルに同じ★の行が2つあるとき（`pool_id` と行の `id` を含む）、外れたときの★の行がテーブルに1行でないとき（`pool_id` を含み、2行以上なら行の `id` も含む）
 */
export function buildPoolStars(drawTable) {
  const rows = activeRows(drawTable, 'enemyPoolDraws');

  /** @type {Map<string, Array<import('./masterRows.js').MasterRow>>} */
  const rowsByPool = new Map();
  for (const row of rows) {
    if (typeof row.pool_id !== 'string') {
      throw new Error(`★の抽選の行 ${row.id}: pool_id が文字ではありません`);
    }
    if (typeof row.star !== 'number') {
      throw new Error(`排出テーブル ${row.pool_id}: ★の抽選の行 ${row.id} の star が数ではありません`);
    }
    if (row.rise_percent !== null && typeof row.rise_percent !== 'number') {
      throw new Error(`排出テーブル ${row.pool_id}: ★の抽選の行 ${row.id} の rise_percent が数か空ではありません`);
    }
    const list = rowsByPool.get(row.pool_id) ?? [];
    list.push(row);
    rowsByPool.set(row.pool_id, list);
  }

  /** @type {Record<string, any>} */
  const result = {};
  for (const [poolId, list] of rowsByPool) {
    const baseRows = list.filter((row) => row.rise_percent === null);
    if (baseRows.length !== 1) {
      throw new Error(`排出テーブル ${poolId}: どの抽選にも外れたときの★の行（rise_percent が空）が ${baseRows.length} 行あります（1行だけ要ります。行 ${baseRows.map((row) => row.id).join('・') || 'なし'}）`);
    }
    const seen = new Map();
    for (const row of list) {
      if (seen.has(row.star)) {
        throw new Error(`排出テーブル ${poolId}: ★${row.star} の行が重なっています（${seen.get(row.star)}・${row.id}）`);
      }
      seen.set(row.star, row.id);
    }
    const drawRows = list.filter((row) => row.rise_percent !== null);
    const tableStars = [...drawRows.map((row) => row.star), baseRows[0].star];
    result[poolId] = {
      base: baseRows[0].star,
      draws: drawRows.map((row) => ({ star: row.star, risePercent: row.rise_percent, resetBy: resetByOf(tableStars, row.star) })),
    };
  }
  return deepFreeze(result);
}

/**
 * 排出テーブルの中身の表から、テーブルの `id` → 敵の `id` の並び（表の順。★の候補の並びになる）を組み立てる。
 * 敵は `rowById` で敵の基本データの表から引き、★は基本データの表の `star` を使う（中身の表は★を持たない）。
 * 同じ★の顔ぶれ（敵と順）は、その★の敵を持つテーブルの間で同じでなければならない（同じ★の中の何番目かが ACT をまたいで続くため）。
 * 敵の識別子・テーブルの `id`・★の数字で分岐しない。返す物は深く凍結する。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} memberTable 中身の表（`js/master/enemyPoolMembers.js` の `ENEMY_POOL_MEMBERS`）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} enemyTable 敵の基本データの表（`js/master/enemies.js` の `ENEMIES`）
 * @param {Readonly<Record<string, Readonly<{base: number, draws: ReadonlyArray<Readonly<{star: number}>>}>>>} poolStars `buildPoolStars` の答え
 * @returns {Readonly<Record<string, ReadonlyArray<string>>>} 凍結した、テーブルの `id` → 敵の `id` の並び
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、`pool_id` が文字でないとき（行の `id` を含む）、`poolStars` にないテーブル・`enemy_id` が引けない・ボスの敵・同じテーブルに同じ敵が2行・中身が1行もないテーブル・テーブルの★に当たる敵が1体もいない・同じ★の顔ぶれがテーブルの間で違うとき（`pool_id` を含み、行に関する文は行の `id` も含む）
 */
export function buildEnemyPools(memberTable, enemyTable, poolStars) {
  const rows = activeRows(memberTable, 'enemyPoolMembers');

  /** @type {Map<string, string[]>} */
  const enemyIdsByPool = new Map();
  /** @type {Map<string, Map<string, number>>} テーブルの `id` → （敵の `id` → 基本データの表の★） */
  const starOfEnemy = new Map();
  /** @type {Map<string, Map<string, string>>} テーブルの `id` → （敵の `id` → 中身の行の `id`） */
  const rowIdsByPool = new Map();
  for (const row of rows) {
    if (typeof row.pool_id !== 'string') {
      throw new Error(`中身の行 ${row.id}: pool_id が文字ではありません`);
    }
    const poolId = row.pool_id;
    if (!Object.hasOwn(poolStars, poolId)) {
      throw new Error(`排出テーブル ${poolId}: 中身の行 ${row.id} のテーブルが ★の抽選の表にありません`);
    }
    let enemyRow;
    try {
      enemyRow = rowById(enemyTable, 'enemies', /** @type {string} */ (row.enemy_id));
    } catch (error) {
      throw new Error(`排出テーブル ${poolId}: 中身の行 ${row.id} の enemy_id ${row.enemy_id} が敵の基本データの表で引けません（${error.message}）`, { cause: error });
    }
    if (enemyRow.boss === true) {
      throw new Error(`排出テーブル ${poolId}: 中身の行 ${row.id} の敵 ${enemyRow.id} はボスです（ボスは排出テーブルに入れません）`);
    }
    const rowIds = rowIdsByPool.get(poolId) ?? new Map();
    if (rowIds.has(enemyRow.id)) {
      throw new Error(`排出テーブル ${poolId}: 敵 ${enemyRow.id} の行が重なっています（${rowIds.get(enemyRow.id)}・${row.id}）`);
    }
    rowIds.set(enemyRow.id, row.id);
    rowIdsByPool.set(poolId, rowIds);
    const list = enemyIdsByPool.get(poolId) ?? [];
    list.push(enemyRow.id);
    enemyIdsByPool.set(poolId, list);
    const stars = starOfEnemy.get(poolId) ?? new Map();
    stars.set(enemyRow.id, enemyRow.star);
    starOfEnemy.set(poolId, stars);
  }

  /** @type {Map<number, {poolId: string, enemyIds: string[]}>} ★ → 最初にその★の敵を見たテーブルとその顔ぶれ */
  const firstSeen = new Map();
  /** @type {Record<string, string[]>} */
  const result = {};
  for (const poolId of Object.keys(poolStars)) {
    const enemyIds = enemyIdsByPool.get(poolId);
    if (enemyIds === undefined) {
      throw new Error(`排出テーブル ${poolId}: 中身の行が1行もありません`);
    }
    const stars = /** @type {Map<string, number>} */ (starOfEnemy.get(poolId));
    const spec = poolStars[poolId];
    const tableStars = [...spec.draws.map((draw) => draw.star), spec.base];
    for (const star of tableStars) {
      if (!enemyIds.some((enemyId) => stars.get(enemyId) === star)) {
        throw new Error(`排出テーブル ${poolId}: ★${star} に当たる敵が中身にいません`);
      }
    }
    /** @type {Set<number>} */
    const starsInPool = new Set(stars.values());
    for (const star of starsInPool) {
      const members = enemyIds.filter((enemyId) => stars.get(enemyId) === star);
      const before = firstSeen.get(star);
      if (before === undefined) {
        firstSeen.set(star, { poolId, enemyIds: members });
      } else if (before.enemyIds.length !== members.length || before.enemyIds.some((enemyId, at) => enemyId !== members[at])) {
        throw new Error(`排出テーブル ${poolId}: ★${star} の顔ぶれ（${members.join('・')}）が排出テーブル ${before.poolId} の顔ぶれ（${before.enemyIds.join('・')}）と違います（同じ★の敵は同じ敵・同じ順にします）`);
      }
    }
    result[poolId] = [...enemyIds];
  }
  return deepFreeze(result);
}

/**
 * `buildPoolStars` の答えから、テーブルの `id` の★の抽選の決まりを引く。
 * @param {Readonly<Record<string, Readonly<{base: number, draws: ReadonlyArray<Readonly<{star: number, risePercent: number, resetBy: ReadonlyArray<number>}>>}>>>} poolStars `buildPoolStars` の答え
 * @param {string} poolId 排出テーブルの `id`（`pool_id`）
 * @returns {Readonly<{base: number, draws: ReadonlyArray<Readonly<{star: number, risePercent: number, resetBy: ReadonlyArray<number>}>>}>} そのテーブルの★の抽選の決まり
 * @throws {Error} `poolId` のテーブルが無いとき（文に `poolId` を含む）
 */
export function poolStarsOf(poolStars, poolId) {
  if (!Object.hasOwn(poolStars, poolId)) {
    throw new Error(`排出テーブル ${poolId}: ★の抽選の決まりがありません`);
  }
  return poolStars[poolId];
}
