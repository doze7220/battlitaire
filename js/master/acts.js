/**
 * 責務: マスターの ACT の表（1行＝1ACT。ACT ごとの戦闘の段の背景の識別子）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * `id` と `backdrop_id` は同じ文字でも別の表の別の物なので、片方からもう片方を作らない。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝ACT の識別子（一度決めたら変えない。番号はコードが読まない）、
 * `backdrop_id`＝戦闘の段の背景の識別子（`js/looks/battleStageLooks.js` の `backdrops` のキー）、`memo`＝説明（コードは読まない）。
 * 行の並びが ACT の順（通しのステージの並びの ACT の区切りもこの順）。ACT の番号の列は持たない。
 * ステージ数・ボス・使う排出テーブルはステージの表（`js/master/stages.js`）が持つので、ここには書かない。背景の絵の名前は見え方の側（`backdrops`）にある。
 * ACT を `flag` 0 で外すときは、その ACT のステージの行も `flag` 0 にする。
 * この分け方にした理由: 背景は ACT に1つの値なので、ステージの行に何度も書かず、1行1ACT の別の表にした。
 */

/**
 * ACT の表。1行＝1ACT（行の並びが ACT の順）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, backdrop_id: string, memo: string}>>}
 */
export const ACTS = Object.freeze([
  Object.freeze({ flag: 1, id: 'act1', backdrop_id: 'act1', memo: 'ACT1（ゴブリンキング）。背景は昼（仮）' }),
  Object.freeze({ flag: 1, id: 'act2', backdrop_id: 'act2', memo: 'ACT2（エルダーリッチ）。背景は夜（仮）' }),
  Object.freeze({ flag: 1, id: 'act3', backdrop_id: 'act3', memo: 'ACT3（皇帝）。背景は昼（仮）' }),
  Object.freeze({ flag: 1, id: 'act4', backdrop_id: 'act4', memo: 'ACT4（ドラゴン）。背景は夕方（仮）' }),
  Object.freeze({ flag: 1, id: 'act5', backdrop_id: 'act5', memo: 'ACT5（黒騎士）。背景は夜（仮）' }),
  Object.freeze({ flag: 1, id: 'act6', backdrop_id: 'act6', memo: 'ACT6（魔王）。背景は夜（仮）' }),
]);
