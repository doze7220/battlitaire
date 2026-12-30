/** 責務: 回を分けてスレッドで同時に動かし、頼んだ順に結果を並べること。 */

import { Worker } from 'node:worker_threads';

/** 1つのスレッドの若い世代の領域の上限（MB）。写しを大量に作って捨てるので、広げて掃除の回数を減らす */
const YOUNG_GENERATION_MB = 64;

/**
 * 頼みを空いたスレッドに順に渡して動かす。結果の順は頼みの順で、スレッドの数や終わる順に左右されない。
 * @param {readonly import('./run.mjs').RunTask[]} tasks 頼みの並び
 * @param {number} jobs 同時に動かす数（1以上の整数）
 * @param {(done: number, index: number, ms: number) => void} [onProgress]
 *   1回終わるごとに呼ぶ（終わった回の数、終わった頼みの番号、その回の計算にかかったミリ秒）
 * @returns {Promise<import('./run.mjs').RunResult[]>} 頼んだ順の結果
 * @throws {Error} スレッド自体が壊れたとき（回の中の Error は結果の `status` になる）
 */
export function runTasks(tasks, jobs, onProgress) {
  return new Promise((resolve, reject) => {
    const results = new Array(tasks.length);
    const workers = [];
    let next = 0;
    let done = 0;
    let finished = false;

    /** 全部のスレッドを止めて、結果か Error を返す（1回だけ）。 @param {Error|null} error 失敗の理由 */
    const finish = (error) => {
      if (finished) return;
      finished = true;
      for (const worker of workers) worker.terminate();
      if (error === null) resolve(results);
      else reject(error);
    };

    if (tasks.length === 0) {
      finish(null);
      return;
    }

    for (let n = 0; n < Math.min(jobs, tasks.length); n += 1) {
      const worker = new Worker(new URL('./worker.mjs', import.meta.url), {
        resourceLimits: { maxYoungGenerationSizeMb: YOUNG_GENERATION_MB },
      });
      workers.push(worker);
      let index = -1;
      /** まだ渡していない頼みがあれば、このスレッドに渡す。 */
      const give = () => {
        if (next >= tasks.length) return;
        index = next;
        next += 1;
        worker.postMessage(tasks[index]);
      };
      worker.on('message', ({ result, ms }) => {
        results[index] = result;
        done += 1;
        onProgress?.(done, index, ms);
        if (done === tasks.length) finish(null);
        else give();
      });
      worker.on('error', finish);
      worker.on('messageerror', finish);
      // 止めるのはこちらだけなので、その前に終わったら壊れている
      worker.on('exit', (code) => finish(new Error(`スレッドが途中で終わりました（終了コード ${code}）`)));
      give();
    }
  });
}
