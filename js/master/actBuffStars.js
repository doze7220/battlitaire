/**
 * 責務: マスターの ACT バフの★の割合の表（1行＝ACT×★。ACT バフの札1枚でその★を引く百分率）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝`<act_id>_star_<★>`（`act1_star_1`）、`act_id`＝ACT の表（`js/master/acts.js`）の `id`、
 * `star`＝★（1 以上の整数）、`percent`＝その ACT でその★を引く百分率（0 以上。同じ ACT の合計が 0 でなければ、合計が 100 でなくてもよい＝重みとして引く）、`memo`＝説明（コードは読まない）。
 * 行の並びに意味はない（`js/rules/buildActBuffStars.js` が ACT の表の順・★の小さい順に並べる）。
 * ACT を足すときは、その ACT の行を★の数だけ足す。
 * この分け方にした理由: ACT ごとに★の数が増えても行で足せ、列を足さずに済むので、1行＝ACT×★の表にした。
 */

/**
 * ACT バフの★の割合の表。1行＝ACT×★。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, act_id: string, star: number, percent: number, memo: string}>>}
 */
export const ACT_BUFF_STARS = Object.freeze([
  Object.freeze({ flag: 1, id: 'act1_star_1', act_id: 'act1', star: 1, percent: 50, memo: 'ACT1 の ★1 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act1_star_2', act_id: 'act1', star: 2, percent: 40, memo: 'ACT1 の ★2 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act1_star_3', act_id: 'act1', star: 3, percent: 10, memo: 'ACT1 の ★3 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act2_star_1', act_id: 'act2', star: 1, percent: 45, memo: 'ACT2 の ★1 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act2_star_2', act_id: 'act2', star: 2, percent: 40, memo: 'ACT2 の ★2 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act2_star_3', act_id: 'act2', star: 3, percent: 15, memo: 'ACT2 の ★3 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act3_star_1', act_id: 'act3', star: 1, percent: 35, memo: 'ACT3 の ★1 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act3_star_2', act_id: 'act3', star: 2, percent: 45, memo: 'ACT3 の ★2 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act3_star_3', act_id: 'act3', star: 3, percent: 20, memo: 'ACT3 の ★3 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act4_star_1', act_id: 'act4', star: 1, percent: 25, memo: 'ACT4 の ★1 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act4_star_2', act_id: 'act4', star: 2, percent: 45, memo: 'ACT4 の ★2 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act4_star_3', act_id: 'act4', star: 3, percent: 30, memo: 'ACT4 の ★3 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act5_star_1', act_id: 'act5', star: 1, percent: 15, memo: 'ACT5 の ★1 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act5_star_2', act_id: 'act5', star: 2, percent: 45, memo: 'ACT5 の ★2 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act5_star_3', act_id: 'act5', star: 3, percent: 40, memo: 'ACT5 の ★3 を引く百分率' }),
  Object.freeze({ flag: 1, id: 'act6_star_1', act_id: 'act6', star: 1, percent: 15, memo: 'ACT6 の ★1 を引く百分率（通常は使わない。DEBUG の ACT バフ用に ACT5 と同じ値）' }),
  Object.freeze({ flag: 1, id: 'act6_star_2', act_id: 'act6', star: 2, percent: 45, memo: 'ACT6 の ★2 を引く百分率（通常は使わない。DEBUG の ACT バフ用に ACT5 と同じ値）' }),
  Object.freeze({ flag: 1, id: 'act6_star_3', act_id: 'act6', star: 3, percent: 40, memo: 'ACT6 の ★3 を引く百分率（通常は使わない。DEBUG の ACT バフ用に ACT5 と同じ値）' }),
]);
