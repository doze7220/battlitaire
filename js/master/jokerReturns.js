/**
 * 責務: マスターのジョーカーの戻る確率の表（1行＝捨て札に行ってから山札を作り直した回数ごとの、ジョーカーが山札に混ざる確率）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝`joker_return_<回数>`、`refill_count`＝捨て札に行ってから山札を作り直した回数（1 から）、
 * `chance`＝その回にジョーカーが山札に混ざる確率（0〜1）、`memo`＝説明（コードは読まない）。
 * 行の並びに意味はない（見やすいように `refill_count` の順に書く）。`returnChances` の並びは `refill_count` の順（添字 ＋ 1 ＝ 回数）で決まる。回数が表より多いときは `refill_count` が最大の行の値を使う（決まりは `js/rules/jokerDeck.js`）。
 * `refill_count` は 1 から抜けなく・重ならずに並べる（違えば起動で Error）。外せるのは `refill_count` が最大の行だけ（`flag` を 0 にする）。途中の行を外すと回数が抜けるので起動で Error になる。
 * この分け方にした理由: 回数で引く値の並びで、行を足して伸ばすものなので、「ほかの値と組にならない1つずつの値」の定数の表（`js/master/constants.js`）とは形が違い、独立した表にした。
 */

/**
 * ジョーカーの戻る確率の表。1行＝作り直しの回数（並びの扱いは先頭のコメントを参照）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, refill_count: number, chance: number, memo: string}>>}
 */
export const JOKER_RETURNS = Object.freeze([
  Object.freeze({ flag: 1, id: 'joker_return_1', refill_count: 1, chance: 0.25, memo: '山札の作り直し1回目: ジョーカーが山札に混ざる確率' }),
  Object.freeze({ flag: 1, id: 'joker_return_2', refill_count: 2, chance: 0.5, memo: '山札の作り直し2回目: ジョーカーが山札に混ざる確率' }),
  Object.freeze({ flag: 1, id: 'joker_return_3', refill_count: 3, chance: 0.75, memo: '山札の作り直し3回目: ジョーカーが山札に混ざる確率' }),
  Object.freeze({ flag: 1, id: 'joker_return_4', refill_count: 4, chance: 1, memo: '山札の作り直し4回目（以降も同じ）: ジョーカーが山札に混ざる確率' }),
]);
