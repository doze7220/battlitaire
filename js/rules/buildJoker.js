/**
 * 責務: ジョーカーの戻る確率の表（マスター）から、`RULES.joker`（ジョーカーの設定）を組み立てる純粋関数（ルール層）。
 * 表は `config.js` が引数で渡す（マスターを import しない）。
 */

/*
 * 足すときに書き足す所（ジョーカーの戻る確率）
 * - 回数を足す: ジョーカーの戻る確率の表（`js/master/jokerReturns.js`）に、`refill_count` を最後の次の番号にした行を足す（書き足す所はこの表だけ）。
 *
 * 確かめない線: 確率が 0〜1 の範囲か（値の範囲・意味）は確かめない（`masterRows.js` の「確かめない線」と同じ）。
 * 確かめるのは、列の型（`chance` は数）、`refill_count` が 1 から抜け・重なりなく並ぶこと、行が1行以上あること。
 * 回数が表より多いときに最後の値を使う決まりは `jokerDeck.js` が持つ。
 */

import { activeRows } from './masterRows.js';
import { rowsInCountOrder } from './valueRows.js';
import { deepFreeze } from './deepFreeze.js';

/**
 * ジョーカーの戻る確率の表から、`RULES.joker` の形を組み立てる。
 * `returnChances` は `refill_count` の順（1 回目から）の `chance` の並び。返す物は深く凍結する。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} returnTable ジョーカーの戻る確率の表（`js/master/jokerReturns.js` の `JOKER_RETURNS`）
 * @returns {Readonly<{returnChances: readonly number[]}>} 凍結した `RULES.joker` の形
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、`chance` が数でないとき、`refill_count` が 1 から抜け・重なるとき、有効な行が無いとき（どの文にも表の名前を、行の誤りならその行の `id` も含める）
 */
export function buildJoker(returnTable) {
  const rows = activeRows(returnTable, 'jokerReturns');
  for (const row of rows) {
    if (typeof row.chance !== 'number') {
      throw new Error(`表 jokerReturns の行 ${row.id}: chance が数ではありません`);
    }
  }
  const sorted = rowsInCountOrder(rows, 'refill_count', '表 jokerReturns');
  if (sorted.length === 0) {
    throw new Error('表 jokerReturns: 有効な行がありません（refill_count 1 の行が要ります）');
  }
  return deepFreeze({ returnChances: sorted.map((row) => row.chance) });
}
