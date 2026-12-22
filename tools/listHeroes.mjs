/**
 * 責務: 英雄ごとの★・レベルの上限・レベルごとの値を Markdown の表で出す開発用のスクリプト。
 * ルール層（`js/rules/`）を読むだけで、ファイルは書かない。ゲームの値は書き写さず、設定 `RULES.heroes` からゲームと同じ引き方（`levelValueOf`）で出す。
 */
/**
 * 実行: `node tools/listHeroes.mjs`（一覧の Markdown の表を出す。引数はない。引数を付けると使い方の文を出して終了コード 1）。ゲームの実行時には読まない（`tools/check.mjs` の検査の対象外）。
 * 表は1行＝英雄の値1つで、英雄の並びは `RULES.heroes` の順。出すのはレベルごとの値（設定の項目のうち並びのもの）だけで、レベルによらない値は出さない。
 * Lv1 の1行だけの値は全レベルに同じ値が出る。英雄の上限より先のレベルは「—」。レベルごとの値を持たない英雄は、値の名前と値が「—」の1行になる。
 * 値の名前はスキルデータの表の `value_name`（設定の項目の名前から `HeroSpec` の決まりで直す。`repairPercents` → `repair_percent`、`power.caps` → `power_cap`）。
 */
import { RULES } from '../js/rules/config.js';
import { levelValueOf } from '../js/rules/heroes.js';

/** 使い方の文。 */
const USAGE = [
  '使い方:',
  '  node tools/listHeroes.mjs    英雄の一覧（★・レベルの上限・レベルごとの値の Markdown の表）',
].join('\n');

/** 出す値がないマスの文字。 */
const NONE = '—';

/**
 * Markdown の表の文字を作る。
 * @param {readonly string[]} headers 見出しの並び
 * @param {readonly (readonly string[])[]} rows 行の並び（各行は見出しと同じ数のセル）
 * @returns {string} 表（行の終わりは改行で、最後の改行は付けない）
 */
function tableText(headers, rows) {
  const lines = [`| ${headers.join(' | ')} |`, `| ${headers.map(() => '---').join(' | ')} |`];
  for (const row of rows) lines.push(`| ${row.join(' | ')} |`);
  return lines.join('\n');
}

/**
 * 設定の項目の道筋を、スキルデータの表の `value_name` の書き方に直す（`_` つなぎの小文字にして、末尾の複数形の s を取る）。
 * @param {readonly string[]} path 設定の項目の道筋（例: `['power', 'caps']`）
 * @returns {string} 値の名前（例: `power_cap`）
 */
function valueNameOf(path) {
  return path.join('_').replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`).replace(/s$/, '');
}

/**
 * 英雄の設定から、レベルごとの値（並びの項目）を設定のキーの順に集める（入れ子の項目もたどる）。
 * @param {Readonly<Record<string, any>>} object 英雄の種類の設定か、その中の入れ子の項目
 * @param {readonly string[]} [parents] ここまでの道筋
 * @returns {{name: string, values: readonly number[]}[]} 値の名前とレベルごとの並び
 */
function levelValuesOf(object, parents = []) {
  return Object.entries(object).flatMap(([key, value]) => {
    const path = [...parents, key];
    if (Array.isArray(value)) return [{ name: valueNameOf(path), values: value }];
    if (value !== null && typeof value === 'object') return levelValuesOf(value, path);
    return [];
  });
}

/**
 * 英雄の一覧の全文を作る。
 * @returns {string} Markdown の文
 */
function listText() {
  const heroes = Object.values(RULES.heroes);
  const levels = Array.from({ length: Math.max(...heroes.map((spec) => spec.maxLevel)) }, (_, i) => i + 1);
  const rows = heroes.flatMap((spec) => {
    const found = levelValuesOf(spec);
    const list = found.length > 0 ? found : [{ name: NONE, values: null }];
    return list.map(({ name, values }) => [
      spec.name,
      `★${spec.star}`,
      `${spec.maxLevel}`,
      name,
      ...levels.map((level) => (values === null || level > spec.maxLevel ? NONE : `${levelValueOf(values, level)}`)),
    ]);
  });
  return [
    '## 英雄の一覧',
    '',
    tableText(['英雄', '★', '上限', '値の名前', ...levels.map((level) => `Lv${level}`)], rows),
  ].join('\n');
}

/**
 * 入口。引数がなければ一覧を出し、あれば使い方を出して終了コード 1。
 * @returns {void}
 */
function main() {
  if (process.argv.length > 2) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  console.log(listText());
}

main();
