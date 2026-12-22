/**
 * 責務: マスターのもらえる英雄の表（1行＝ACT×段×★。ACT のボスを倒したときにもらえる英雄の引く順・★・まだ仲間でない英雄だけか）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝`<act_id>_step_<段>_star_<★>`（`act1_step_1_star_2`）、`act_id`＝ACT の表（`js/master/acts.js`）の `id`、
 * `step`＝引く段（1 から抜けなく。小さい段から見て、候補がいる最初の段で1人引く）、`star`＝その段の候補にする★（1 以上の整数）、
 * `only_new`＝真ならその★のうちまだ仲間でない英雄だけを候補にする、`memo`＝説明（コードは読まない）。
 * 同じ ACT の同じ `step` の行は1つの候補にまとめる。行の無い ACT は英雄が出ない。
 * 英雄の名前は書かない（英雄を足すと★から自動で候補に入る）。レベルが上限の英雄を外すことと抽選は `js/rules/heroGift.js` が行う。
 * この分け方にした理由: 段ごとに★を何個でもまとめられ、列を足さずに行で変えられるので、1行＝ACT×段×★の表にした。
 */

/**
 * もらえる英雄の表。1行＝ACT×段×★。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, act_id: string, step: number, star: number, only_new: boolean, memo: string}>>}
 */
export const HERO_GIFTS = Object.freeze([
  Object.freeze({ flag: 1, id: 'act1_step_1_star_2', act_id: 'act1', step: 1, star: 2, only_new: false, memo: 'ACT1 の 1 段目: ★2 の英雄' }),
  Object.freeze({ flag: 1, id: 'act1_step_2_star_3', act_id: 'act1', step: 2, star: 3, only_new: false, memo: 'ACT1 の 2 段目: ★3 の英雄' }),
  Object.freeze({ flag: 1, id: 'act2_step_1_star_2', act_id: 'act2', step: 1, star: 2, only_new: false, memo: 'ACT2 の 1 段目: ★2 の英雄' }),
  Object.freeze({ flag: 1, id: 'act2_step_2_star_3', act_id: 'act2', step: 2, star: 3, only_new: false, memo: 'ACT2 の 2 段目: ★3 の英雄' }),
  Object.freeze({ flag: 1, id: 'act3_step_1_star_3', act_id: 'act3', step: 1, star: 3, only_new: false, memo: 'ACT3 の 1 段目: ★3 の英雄' }),
  Object.freeze({ flag: 1, id: 'act3_step_2_star_2', act_id: 'act3', step: 2, star: 2, only_new: false, memo: 'ACT3 の 2 段目: ★2 の英雄' }),
  Object.freeze({ flag: 1, id: 'act4_step_1_star_3', act_id: 'act4', step: 1, star: 3, only_new: false, memo: 'ACT4 の 1 段目: ★3 の英雄' }),
  Object.freeze({ flag: 1, id: 'act4_step_2_star_2', act_id: 'act4', step: 2, star: 2, only_new: false, memo: 'ACT4 の 2 段目: ★2 の英雄' }),
  Object.freeze({ flag: 1, id: 'act5_step_1_star_2', act_id: 'act5', step: 1, star: 2, only_new: true, memo: 'ACT5 の 1 段目: まだ仲間でない ★2 の英雄' }),
  Object.freeze({ flag: 1, id: 'act5_step_1_star_3', act_id: 'act5', step: 1, star: 3, only_new: true, memo: 'ACT5 の 1 段目: まだ仲間でない ★3 の英雄' }),
  Object.freeze({ flag: 1, id: 'act5_step_2_star_2', act_id: 'act5', step: 2, star: 2, only_new: false, memo: 'ACT5 の 2 段目: ★2 の英雄' }),
  Object.freeze({ flag: 1, id: 'act5_step_2_star_3', act_id: 'act5', step: 2, star: 3, only_new: false, memo: 'ACT5 の 2 段目: ★3 の英雄' }),
]);
