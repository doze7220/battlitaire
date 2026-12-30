/** 責務: 1つのスレッドの入口。受けた `RunTask` を `playRun` に渡し、結果とかかった時間を返すだけ。 */

import { performance } from 'node:perf_hooks';
import { parentPort } from 'node:worker_threads';

import { playRun } from './run.mjs';

parentPort.on('message', (/** @type {import('./run.mjs').RunTask} */ task) => {
  const start = performance.now();
  const result = playRun(task);
  // 時間は結果に混ぜない（結果は同じ頼みなら何度でも同じ）
  parentPort.postMessage({ result, ms: performance.now() - start });
});
