/**
 * 責務: 保存データの型の番号を Storage に読み書きし、起動のときに保存された番号と今の番号を比べて、違う桁に応じた範囲の保存を消す唯一の所。
 * どの桁で何を消すかの判断は rules/saveVersion.js の持ち分（ここは結果の通りに、持ち主の消す口を呼んで番号を書くだけ）。設定は消さない。
 * シーンの補助（Scene を継承しない）。
 */
import { Engine, Storage } from 'oz';
import { SAVE_VERSION, saveResetOf } from '../rules/saveVersion.js';
import { clearSuspend } from './suspendStore.js';
import { clearBestScores } from './bestStore.js';
import { clearHeroRecord } from './heroStore.js';

/** 型の番号を Storage に入れる名前（このファイルだけが使う）。 @type {string} */
const SAVE_VERSION_NAME = 'saveVersion';

/**
 * Storage.open の defaults に足す名前と既定値（番号なし）。
 * 既定値を今の番号（SAVE_VERSION）にしてはならない。Storage.open は保存にない名前を既定値で答えるので、
 * 番号のない今までの保存が「同じ番号」に見えて、何も消えなくなる。番号なしは null で表す。
 * @type {Readonly<{saveVersion: null}>}
 */
export const SAVE_VERSION_DEFAULTS = Object.freeze({ [SAVE_VERSION_NAME]: null });

/**
 * 保存された型の番号と今の番号（SAVE_VERSION）を比べ、違う桁に応じて英雄の記録・ベスト・中断データを消し、最後に今の番号を保存する。
 * Engine.start の直後に js/main.js から1回だけ呼ぶ。中断データ・ベスト・英雄の記録を読むより前に済ませる。
 * デバッグ（Engine.debug が真）では消さず、番号も保存しない（次にふつうに開いたときに行う）。番号が同じなら何も消さず、何も書かない。
 * 番号は消した後に書く（途中でページが閉じても、次の起動でもう一度消し直せる）。設定は消さない。
 * @returns {void}
 */
export function applySaveVersion() {
  if (Engine.debug) return;
  const reset = saveResetOf(Storage.get(SAVE_VERSION_NAME));
  if (reset === null) return;
  if (reset.heroRecord) clearHeroRecord();
  if (reset.bestScores) clearBestScores();
  if (reset.suspend) clearSuspend();
  Storage.set(SAVE_VERSION_NAME, SAVE_VERSION);
}
