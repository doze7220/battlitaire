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
 *
 * 出力の読み方（Markdown）: 条件 → 比べの表 → 遊び手ごとの表（全体・ステージごと・英雄）→ 回数の合計（打ち切り・Error の一覧）の順。
 * - 到達ステージは、初めて落ちたステージの通しの番号（クリアは最後のステージの次の番号。一番先の欄は「クリア」と出す）。
 * - クリアターンは、落ちる前に勝った1ステージあたりのターン数。通しの長さは、初めて落ちるまで（クリアはクリアまで）。
 * - ステージごとの表の「前」は初めて落ちるまで（落ちたステージを含む）、「後」は落ちた後。英雄の表は落ちた後を含む。
 * - 守り手は激昂と時間を払っているので、少し先まで行くだけなら守りが強すぎるとは見ない。
 *
 * CSV（`tools/autoPlay/csv.mjs`。表の数字は全部この2つから計算し直せる。数え方は `tools/autoPlay/totals.mjs`。真偽は 1・0、ないものは空）:
 * - `runs.csv`（1行＝1回の通し）: 攻守・読み・種・結果・初めて落ちたステージと敵・到達ステージ・初めて落ちるまでのターン数と操作の数・落ちた後のステージ数とターン数・見習い勇者の最後の強さ・勇者になったか・強さが最大に届いたか・打ち切り／Error の所と文。
 * - `stages.csv`（1行＝1回の中の1ステージ）: 攻守・読み・種・結果・区分（初めて落ちるまで／落ちた後）・ステージ・敵・勝ったか・ターン数・激昂・減った城の HP と城の最大 HP・落ちた敵・枠ごとの英雄と放った回数・変身の後だけの行か。
 *
 * 落ちた後の扱い: 初めて落ちたステージがその回の結果。落ちた敵は倒した扱いにして（城の HP を最大まで戻し、3択・英雄・経験値をもらって）
 * 最後のステージまで続ける（`tools/autoPlay/afterFall.mjs`）。打ち切り（1ステージが長すぎる）と Error の回は、回数のほかの数字に入れない。
 *
 * 遊び手の考え方（人に見える物だけを持つ写しで考える。重みは `tools/autoPlay/playerValues.mjs`）:
 * - 攻守 0 は予告の攻撃を見ずに早く倒す。50 は受けきれない分だけ守る。100 は守りと直しを先にし、盾とハンマーの束を育てる。
 * - 読み 0 は、放つ束だけを決めて、ほかは適当に置く。読み 1 は、2手の組を比べて1手目を打つことを繰り返す。
 * - 上手な人の遊びではなく、3人を比べて山谷を見るための物差しである。
 *
 * 時間の目安（論理コア 12 の PC、`--jobs` 6）: 引数なしは約 1 分。100 回ずつの3人の比べは約 5〜6 分（PC の空き具合で変わる）。
 */

import { performance } from 'node:perf_hooks';

import { parseArgs, USAGE } from './autoPlay/args.mjs';
import { writeCsv } from './autoPlay/csv.mjs';
import { runTasks } from './autoPlay/pool.mjs';
import { reportText } from './autoPlay/report.mjs';
import { compareTotalsOf, styleTotalsOf } from './autoPlay/totals.mjs';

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
 * 結果を集計して表を標準出力に出し、`--csv` があれば CSV を書き出す。
 * @param {import('./autoPlay/args.mjs').Conditions} conditions 条件
 * @param {import('./autoPlay/run.mjs').RunResult[]} results 頼んだ順の結果
 * @returns {void}
 */
function outputResults(conditions, results) {
  const { styles, csv } = conditions;
  const runRows = results.map((result) => result.run);
  const stageRows = results.flatMap((result) => result.stages);
  process.stdout.write(reportText({
    conditions,
    compare: compareTotalsOf(styles, runRows, stageRows),
    details: styles.map((style) => styleTotalsOf(style, runRows, stageRows)),
    runRows,
    unknownEffects: [...new Set(results.flatMap((result) => result.unknownEffects))],
  }));
  if (csv !== null) {
    writeCsv(csv, runRows, stageRows);
    process.stderr.write(`CSV を書き出しました: ${csv}\n`);
  }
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
  outputResults(conditions, await playAll(conditions));
}

try {
  await main();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
}
