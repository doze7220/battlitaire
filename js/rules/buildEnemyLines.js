/**
 * 責務: 敵のせりふの表（マスター）から `RULES.enemyLines`（敵の識別子 → せりふの行の並び）を組み立て、行の誤りを起動の時点で Error にする純粋関数（ルール層）。
 * 表は `config.js` が引数で渡す（マスターを import しない）。いつ・どれを言うかは `enemyLines.js` が決める。
 */

import { activeRows, rowByRef } from './masterRows.js';
import { deepFreeze } from './deepFreeze.js';
import { behaviorVariants } from './enemyBehaviors.js';
import { COUNT_KINDS, LINE_TRIGGERS } from './enemyLines.js';

/**
 * せりふの文の長さの上限（`rows`＝行の数、`chars`＝1行の字数。半角も1字と数える）。
 * @type {Readonly<{rows: number, chars: number}>}
 */
export const LINE_TEXT_LIMIT = Object.freeze({ rows: 2, chars: 14 });

/**
 * きっかけの相手（列 `target`）が、きっかけの種類と敵に合うかを確かめる。
 * @param {import('./masterRows.js').MasterRow} row せりふの表の行（`enemy_id`・`trigger` は確かめ済み）
 * @param {Readonly<Record<string, { behavior: { type: string } }>>} enemies 組み立て済みの `RULES.enemies`
 * @param {string} where Error の文の頭
 * @returns {void}
 * @throws {Error} 合わないとき
 */
function assertTarget(row, enemies, where) {
  const kind = LINE_TRIGGERS[row.trigger];
  if (kind === 'none') {
    if (row.target !== null) {
      throw new Error(`${where}: きっかけ ${row.trigger} の target は空（null）にしてください`);
    }
    return;
  }
  if (typeof row.target !== 'string' || row.target === '') {
    throw new Error(`${where}: きっかけ ${row.trigger} の target が空でない文字ではありません`);
  }
  if (kind === 'variant' && !behaviorVariants(enemies[row.enemy_id].behavior).includes(row.target)) {
    throw new Error(`${where}: target ${row.target} は、敵 ${row.enemy_id} の行動の決まりが出す中の種類ではありません`);
  }
  if (kind === 'count' && !COUNT_KINDS.includes(row.target)) {
    throw new Error(`${where}: target ${row.target} は積み上げの種類（${COUNT_KINDS.join('・')}）ではありません`);
  }
}

/**
 * せりふの文の形（空の行がない・行の数と字数が `LINE_TEXT_LIMIT` まで）を確かめる。
 * @param {unknown} text 列 `text` の値
 * @param {string} where Error の文の頭
 * @returns {void}
 * @throws {Error} 合わないとき
 */
function assertText(text, where) {
  if (typeof text !== 'string') {
    throw new Error(`${where}: text が文字ではありません`);
  }
  const lines = text.split('\n');
  if (lines.some((line) => line.trim() === '')) {
    throw new Error(`${where}: text に空の行があります`);
  }
  if (lines.length > LINE_TEXT_LIMIT.rows) {
    throw new Error(`${where}: text の行の数が ${LINE_TEXT_LIMIT.rows} を超えています`);
  }
  if (lines.some((line) => [...line].length > LINE_TEXT_LIMIT.chars)) {
    throw new Error(`${where}: text の1行の字数が ${LINE_TEXT_LIMIT.chars} を超えています`);
  }
}

/**
 * 敵のせりふの表から、`RULES.enemyLines` の形を組み立てる。行の並びは表の順。せりふの行がない敵はキーを持たない。返す物は深く凍結する。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} lineTable 敵のせりふの表（`js/master/enemyLines.js` の `ENEMY_LINES`）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} enemyTable 敵の基本データの表（`js/master/enemies.js` の `ENEMIES`）
 * @param {Readonly<Record<string, { behavior: { type: string } }>>} enemies 組み立て済みの `RULES.enemies`（行動の中の種類の確かめに使う）
 * @returns {Readonly<Record<string, ReadonlyArray<Readonly<import('./enemyLines.js').EnemyLineRow>>>>} 凍結した `RULES.enemyLines` の形
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、行の `enemy_id`・`trigger`・`target`・`nth`・`text` が合わないとき・行が重なるとき（どの文も `表 enemyLines の行 <id>` で始める）
 */
export function buildEnemyLines(lineTable, enemyTable, enemies) {
  /** @type {Record<string, import('./enemyLines.js').EnemyLineRow[]>} */
  const result = {};
  /** @type {Map<string, string>} 敵・きっかけ・相手・回の組 → 行の `id` */
  const used = new Map();
  for (const row of activeRows(lineTable, 'enemyLines')) {
    const where = `表 enemyLines の行 ${row.id}`;
    if (typeof row.enemy_id !== 'string') {
      throw new Error(`${where}: enemy_id が文字ではありません`);
    }
    rowByRef(enemyTable, 'enemies', row.enemy_id, `${where}（列 enemy_id）`);
    if (!Object.hasOwn(LINE_TRIGGERS, row.trigger)) {
      throw new Error(`${where}: trigger ${row.trigger} はきっかけの名前（${Object.keys(LINE_TRIGGERS).join('・')}）ではありません`);
    }
    assertTarget(row, enemies, where);
    if (!Number.isInteger(row.nth) || row.nth < 1) {
      throw new Error(`${where}: nth が 1 以上の整数ではありません`);
    }
    const key = JSON.stringify([row.enemy_id, row.trigger, row.target, row.nth]);
    if (used.has(key)) {
      throw new Error(`${where}: 行 ${used.get(key)} と同じ敵・きっかけ・相手・回です`);
    }
    used.set(key, row.id);
    assertText(row.text, where);
    (result[row.enemy_id] ??= []).push({ id: row.id, trigger: row.trigger, target: row.target, nth: row.nth, text: row.text });
  }
  return deepFreeze(result);
}
