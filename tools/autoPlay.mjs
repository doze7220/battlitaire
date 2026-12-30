/** 責務: 画面なしの通しプレイの道具の入口。引数を読み、回を配り、結果を出す順だけを持つ開発用のスクリプト。 */
/**
 * 実行: `node tools/autoPlay.mjs [引数]`（ゲームの実行時には読まない。`tools/check.mjs` の検査の対象外）。
 * 引数なしは、攻め手（攻守 0）・通常（50）・守り手（100）の3人を、同じ種の組で回す。引数（どれも値を1つ取る）:
 * - `--runs <回数>`: 1人あたりの回数（1以上の整数）
 * - `--seed <8桁の数>`: 始めの種。2回目からは1ずつ足す
 * - `--heroes <id:レベル,…>`: 最初から持っている英雄とレベル
 * - `--prefer <id,…>`: 優先して使う英雄（先に書いたほど優先）
 * - `--bias <0〜100>`: 攻守の傾向。指定すると、その1人だけを回す
 * - `--depth <0か1>`: 読みの深さ
 * - `--jobs <数>`: 同時に動かす数（結果は変わらない）
 * - `--csv <フォルダ>`: CSV を書き出すフォルダ
 * 既定の値は使い方の文（`tools/autoPlay/args.mjs` の `USAGE`）。知らない引数・範囲の外の値は、理由と使い方の文を標準エラーに出して終了コード 1。
 * 標準出力は結果だけ（`--jobs` を変えても同じ）。進み具合とかかった時間は標準エラーに出す。
 */

import { performance } from 'node:perf_hooks';

import { parseArgs, USAGE } from './autoPlay/args.mjs';
import { runTasks } from './autoPlay/pool.mjs';

/**
 * 条件から回の頼みを作る。性格の順、その中は種の順（どの性格も同じ種の組）。
 * @param {import('./autoPlay/args.mjs').Conditions} conditions 条件
 * @returns {import('./autoPlay/run.mjs').RunTask[]} 頼みの並び
 */
function tasksOf({ runs, seed, heroes, prefer, styles }) {
  return styles.flatMap((style) => Array.from({ length: runs }, (_, i) => ({ seed: seed + i, style, heroes, prefer })));
}

/**
 * 回を動かし、進み具合とかかった時間を標準エラーに出す。
 * @param {import('./autoPlay/args.mjs').Conditions} conditions 条件
 * @returns {Promise<import('./autoPlay/run.mjs').RunResult[]>} 頼んだ順の結果
 */
async function playAll(conditions) {
  const { runs, styles, jobs } = conditions;
  const tasks = tasksOf(conditions);
  const styleMs = styles.map(() => 0);
  const start = performance.now();
  process.stderr.write(`同時に動かす数: ${jobs}\n`);
  const results = await runTasks(tasks, jobs, (done, index, ms) => {
    styleMs[Math.floor(index / runs)] += ms;
    process.stderr.write(`進み: ${done}/${tasks.length}\n`);
  });
  process.stderr.write(`かかった時間: ${((performance.now() - start) / 1000).toFixed(1)} 秒\n`);
  styles.forEach(({ bias, depth }, i) => {
    process.stderr.write(`攻守 ${bias}（読み ${depth}）の1回あたりの計算: ${(styleMs[i] / runs / 1000).toFixed(2)} 秒\n`);
  });
  return results;
}

/**
 * 入口。誤った引数は、理由と使い方の文を出して終了コード 1。
 * @returns {Promise<void>}
 */
async function main() {
  const { conditions, error } = parseArgs(process.argv.slice(2));
  if (error !== undefined) {
    process.stderr.write(`${error}\n\n${USAGE}\n`);
    process.exitCode = 1;
    return;
  }
  const results = await playAll(conditions);
  // 仮の出力（集計と表・CSV ができたら置き換える）
  process.stdout.write(`${JSON.stringify(results.map((result) => result.run), null, 2)}\n`);
}

try {
  await main();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
}
