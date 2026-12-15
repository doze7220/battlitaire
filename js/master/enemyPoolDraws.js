/**
 * 責務: マスターの敵の排出テーブルの★の抽選の表（1行＝テーブルの中の★の抽選1つ。どの★がどれだけ出やすくなるか、どれにも外れたときの★）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝行の識別子（`<pool_id>_…`）、`pool_id`＝排出テーブルの `id`（`act1`〜`act6`。今は ACT ごとに1つずつ（1つのテーブルを複数の ACT が指しても Error にはならない）。中身の表 `js/master/enemyPoolMembers.js` の `pool_id` と同じ）、
 * `star`＝当たったときの★、`rise_percent`＝1ステージごとに上がる確率の量（百分率）、`memo`＝説明（コードは読まない）。
 * `rise_percent` が空の行は「どの抽選にも外れたときの★」で、テーブルに1行だけ置く（外れたときの★は抽選の行の数に数えない）。
 * 行の並びに意味がある: 抽選の行は表の順に引く（先の行が当たれば後の行は引かない）。並べ替えると同じ種でも★が変わる。
 * ★が出たら確率を 0 に戻す決まり（その★以上の★が出たら戻る）は表に書かず、`js/rules/buildEnemyPools.js` にある。
 * 抽選の行の数の最大（全テーブルの中の最大）が乱数の番号の幅になる。抽選の行を増やす・減らして最大が変わると、同じ種でも★が変わる。
 * この分け方にした理由: 1つのテーブルが何行にもなるので、テーブルの `id`（`pool_id`）と行の `id` を分けた。抽選と中身は行の数も意味も違うので、別の表（中身は `js/master/enemyPoolMembers.js`）にした。
 * 外れたときの★の行を `flag` 0 にして、テーブルに1行でなくなると起動で Error になる。
 */

/**
 * 排出テーブルの★の抽選の表。1行＝テーブルの中の★の抽選1つ（行の並びの意味は先頭のコメントを参照）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, pool_id: string, star: number, rise_percent: number|null, memo: string}>>}
 */
export const ENEMY_POOL_DRAWS = Object.freeze([
  Object.freeze({ flag: 1, id: 'act1_star_2', pool_id: 'act1', star: 2, rise_percent: 30, memo: 'ACT1 用: ★2 の抽選。1ステージごとに rise_percent の値（%）ずつ上がる（出たら 0 に戻る）' }),
  Object.freeze({ flag: 1, id: 'act1_base', pool_id: 'act1', star: 1, rise_percent: null, memo: 'ACT1 用: どの抽選にも外れたときの★（★1）' }),
  Object.freeze({ flag: 1, id: 'act2_star_2', pool_id: 'act2', star: 2, rise_percent: 30, memo: 'ACT2 用: ★2 の抽選。1ステージごとに rise_percent の値（%）ずつ上がる（出たら 0 に戻る）' }),
  Object.freeze({ flag: 1, id: 'act2_base', pool_id: 'act2', star: 1, rise_percent: null, memo: 'ACT2 用: どの抽選にも外れたときの★（★1）' }),
  Object.freeze({ flag: 1, id: 'act3_star_3', pool_id: 'act3', star: 3, rise_percent: 10, memo: 'ACT3 用: ★3 の抽選。1ステージごとに rise_percent の値（%）ずつ上がる（出たら 0 に戻る）' }),
  Object.freeze({ flag: 1, id: 'act3_star_2', pool_id: 'act3', star: 2, rise_percent: 30, memo: 'ACT3 用: ★2 の抽選。1ステージごとに rise_percent の値（%）ずつ上がる（★3 か★2 が出たら 0 に戻る）' }),
  Object.freeze({ flag: 1, id: 'act3_base', pool_id: 'act3', star: 1, rise_percent: null, memo: 'ACT3 用: どの抽選にも外れたときの★（★1）' }),
  Object.freeze({ flag: 1, id: 'act4_star_3', pool_id: 'act4', star: 3, rise_percent: 15, memo: 'ACT4 用: ★3 の抽選。1ステージごとに rise_percent の値（%）ずつ上がる（出たら 0 に戻る）' }),
  Object.freeze({ flag: 1, id: 'act4_star_2', pool_id: 'act4', star: 2, rise_percent: 30, memo: 'ACT4 用: ★2 の抽選。1ステージごとに rise_percent の値（%）ずつ上がる（★3 か★2 が出たら 0 に戻る）' }),
  Object.freeze({ flag: 1, id: 'act4_base', pool_id: 'act4', star: 1, rise_percent: null, memo: 'ACT4 用: どの抽選にも外れたときの★（★1）' }),
  Object.freeze({ flag: 1, id: 'act5_star_3', pool_id: 'act5', star: 3, rise_percent: 20, memo: 'ACT5 用: ★3 の抽選。1ステージごとに rise_percent の値（%）ずつ上がる（出たら 0 に戻る）' }),
  Object.freeze({ flag: 1, id: 'act5_star_2', pool_id: 'act5', star: 2, rise_percent: 30, memo: 'ACT5 用: ★2 の抽選。1ステージごとに rise_percent の値（%）ずつ上がる（★3 か★2 が出たら 0 に戻る）' }),
  Object.freeze({ flag: 1, id: 'act5_base', pool_id: 'act5', star: 1, rise_percent: null, memo: 'ACT5 用: どの抽選にも外れたときの★（★1）' }),
  Object.freeze({ flag: 1, id: 'act6_star_3', pool_id: 'act6', star: 3, rise_percent: 25, memo: 'ACT6 用: ★3 の抽選。1ステージごとに rise_percent の値（%）ずつ上がる（出たら 0 に戻る）' }),
  Object.freeze({ flag: 1, id: 'act6_star_2', pool_id: 'act6', star: 2, rise_percent: 40, memo: 'ACT6 用: ★2 の抽選。1ステージごとに rise_percent の値（%）ずつ上がる（★3 か★2 が出たら 0 に戻る）' }),
  Object.freeze({ flag: 1, id: 'act6_base', pool_id: 'act6', star: 1, rise_percent: null, memo: 'ACT6 用: どの抽選にも外れたときの★（★1）' }),
]);
