/** 責務: 通しの行とステージの行を CSV（`runs.csv`・`stages.csv`。UTF-8 の BOM 付き・改行 CRLF）にして、フォルダに書き出すこと。 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { HERO_SLOT_COUNT } from '../../js/rules/card.js';
import { RULES } from '../../js/rules/config.js';

/** Excel が UTF-8 と分かるための、ファイルの先頭の印 */
const BOM = '\uFEFF';

/** 回の結果の書き方 */
const STATUS_TEXT = Object.freeze({ clear: 'クリア', fell: '落ちた', cutoff: '打ち切り', error: 'Error' });

/** ステージの行の区分の書き方 */
const PART_TEXT = Object.freeze({ before: '初めて落ちるまで', after: '落ちた後' });

/**
 * 列。見出しと、行からセルの値を作る関数（null は空のセル）。
 * @template T
 * @typedef {[string, (row: T) => (string|number|null)]} Column
 */

/**
 * 真偽を 1・0 にする。
 * @param {boolean|null} value 値
 * @returns {number|null} 1・0（null はそのまま）
 */
function flagOf(value) {
  return value === null ? null : Number(value);
}

/**
 * 敵の名前。
 * @param {string|null} id 敵の種類の識別子
 * @returns {string|null} 名前
 */
function enemyName(id) {
  return id === null ? null : RULES.enemies[id].name;
}

/** `runs.csv` の列（1行＝1回の通し）。 @type {Column<import('./run.mjs').RunRow>[]} */
const RUN_COLUMNS = [
  ['攻守', (r) => r.bias],
  ['読み', (r) => r.depth],
  ['種', (r) => r.seed],
  ['結果', (r) => STATUS_TEXT[r.status]],
  ['初めて落ちたステージ', (r) => r.fallStage],
  ['初めて落ちた敵id', (r) => r.fallEnemy],
  ['初めて落ちた敵', (r) => enemyName(r.fallEnemy)],
  ['到達ステージ', (r) => r.reach],
  ['初めて落ちるまでのターン数', (r) => r.turnsToFall],
  ['初めて落ちるまでの操作の数', (r) => r.opsToFall],
  ['落ちた後のステージ数', (r) => r.stagesAfterFall],
  ['落ちた後のターン数', (r) => r.turnsAfterFall],
  ['見習い勇者の最後の強さ', (r) => r.newbiePower],
  ['勇者になった', (r) => flagOf(r.newbieBrave)],
  ['強さが最大に届いた', (r) => flagOf(r.newbieMaxed)],
  ['打ち切り・Errorのステージ', (r) => r.errorStage],
  ['打ち切り・Errorのターン', (r) => r.errorTurn],
  ['Errorの文', (r) => r.errorMessage],
];

/** `stages.csv` の列（1行＝1回の中の1ステージ）。英雄は枠ごとに3列。 @type {Column<import('./run.mjs').StageRow>[]} */
const STAGE_COLUMNS = [
  ['攻守', (r) => r.bias],
  ['読み', (r) => r.depth],
  ['種', (r) => r.seed],
  ['結果', (r) => STATUS_TEXT[r.status]],
  ['区分', (r) => PART_TEXT[r.part]],
  ['通し', (r) => r.stage],
  ['ACT', (r) => r.act],
  ['ACT内のステージ', (r) => r.actStage],
  ['敵id', (r) => r.enemy],
  ['敵', (r) => enemyName(r.enemy)],
  ['勝った', (r) => flagOf(r.won)],
  ['ターン数', (r) => r.turns],
  ['激昂', (r) => flagOf(r.rage)],
  ['減った城のHP', (r) => r.castleLost],
  ['城の最大HP', (r) => r.castleMax],
  ['落ちた回数', (r) => r.fellEnemies.length],
  ['落ちた敵id', (r) => r.fellEnemies.join(';')],
  ['落ちた敵', (r) => r.fellEnemies.map(enemyName).join(';')],
  ...Array.from({ length: HERO_SLOT_COUNT }, (_, slot) => [
    [`英雄${slot + 1}id`, (r) => r.heroes[slot] ?? null],
    [`英雄${slot + 1}`, (r) => (r.heroes[slot] ? RULES.heroes[r.heroes[slot]].name : null)],
    [`英雄${slot + 1}の放った回数`, (r) => r.heroReleases[slot] ?? null],
  ]).flat(),
  ['変身の後だけの行', (r) => flagOf(r.continued)],
];

/**
 * 1つのセル。カンマ・引用符・改行があれば引用符で囲む。
 * @param {string|number|null} value 値
 * @returns {string} セルの文字
 */
function cellText(value) {
  const text = value === null ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * 行の並びを CSV の全文にする。
 * @template T
 * @param {Column<T>[]} columns 列
 * @param {readonly T[]} rows 行
 * @returns {string} BOM 付きの全文
 */
function csvText(columns, rows) {
  const lines = [columns.map(([header]) => header), ...rows.map((row) => columns.map(([, valueOf]) => valueOf(row)))];
  return `${BOM}${lines.map((cells) => cells.map(cellText).join(',')).join('\r\n')}\r\n`;
}

/**
 * `runs.csv` と `stages.csv` を書き出す。フォルダがなければ作り、同じ名前のファイルは上書きする。
 * @param {string} folder フォルダ
 * @param {readonly import('./run.mjs').RunRow[]} runRows 通しの行
 * @param {readonly import('./run.mjs').StageRow[]} stageRows ステージの行
 * @returns {void}
 * @throws {Error} フォルダを作れない・書けないとき
 */
export function writeCsv(folder, runRows, stageRows) {
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'runs.csv'), csvText(RUN_COLUMNS, runRows), 'utf8');
  writeFileSync(join(folder, 'stages.csv'), csvText(STAGE_COLUMNS, stageRows), 'utf8');
}
