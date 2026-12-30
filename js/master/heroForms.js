/**
 * 責務: マスターの英雄の姿の表（1行＝初めの姿の後に変わる姿1つ。名前・変わるのに要るレベル・その姿の強さの決まり・敵の攻撃を先頭で受け止めるか）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝姿の識別子（英雄の識別子と同じ値にしない）、`hero_id`＝英雄の表（`js/master/heroes.js`）の `id`、`name`＝その姿の名前（画面に出る）、
 * `need_level`＝この姿になるのに要るレベル、`power_from`＝この姿になる強さ（前の姿の最大と同じ値）、`power_step`＝この姿で放つたびに伸びる強さ、`power_max`＝この姿の強さの最大、`bulwark`＝この姿が敵の攻撃を一番先に受け止めるか（真偽。`true` にできるのは、剣の兵（英雄の値 `unit` が `attack`）を出す英雄の姿だけ）、`memo`＝説明（コードは読まない）。
 * 行の並びに意味がある: 同じ英雄の行は上から順に変わる（初めの姿は行に書かない）。
 * この分け方にした理由: 姿が変わる英雄は一部で、姿ごとに名前・強さの決まり・受け止める力をまとめて持つので、英雄の表・英雄のスキルデータの表とは別の表にした。
 */

/**
 * 英雄の姿の表。1行＝姿1つ（行の並びの意味は先頭のコメントを参照）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, hero_id: string, name: string, need_level: number, power_from: number, power_step: number, power_max: number, bulwark: boolean, memo: string}>>}
 */
export const HERO_FORMS = Object.freeze([
  Object.freeze({ flag: 1, id: 'brave', hero_id: 'newbie', name: '勇者', need_level: 5, power_from: 31, power_step: 2, power_max: 100, bulwark: true, memo: '見習い勇者: 強さ 31 で変わる姿（放つたびに +2、最大 100）' }),
  Object.freeze({ flag: 1, id: 'true_brave', hero_id: 'newbie', name: '真の勇者', need_level: 5, power_from: 100, power_step: 0, power_max: 100, bulwark: true, memo: '見習い勇者: 強さ 100 で変わる姿（強さは伸びない）' }),
]);
