/**
 * 責務: マスターの敵の排出テーブルの中身の表（1行＝テーブルの中の敵1体。どのテーブルにどの敵が出るか、同じ★の中の候補の並び）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝行の識別子（`<pool_id>_<enemy_id を小文字と _ に直したもの>`）、`pool_id`＝排出テーブルの `id`（`act1`・`act2`・`act3`。★の抽選の表 `js/master/enemyPoolDraws.js` の `pool_id` と同じ）、
 * `enemy_id`＝敵の基本データの表（`js/master/enemies.js`）の `id`（そのまま）、`memo`＝説明（★と名前。コードは読まない）。どの列も空は不可。
 * 行の並びに意味がある: 行の並びが、そのテーブルの★の候補の並びになる（くじ袋の中身・動きの組の中の番号）。並べ替えると同じ種でも出る敵が変わる。
 * 同じ★の敵は、どのテーブルでも同じ敵・同じ順にする（同じ★の中の何番目かが ACT をまたいで続くため。違えば起動で Error になる）。
 * テーブルに入れるのは、そのテーブルの★の抽選で出る★の敵だけ（ボスは入れない）。
 * ★は敵の基本データの表だけが持つので、この表に★の列は持たない（`memo` の★は説明だけ）。重み（出やすさ）の列もない（くじ袋は全部が1回ずつ）。
 * この分け方にした理由: ★の抽選（行の数も意味も違う）はテーブルごとに別の表（`js/master/enemyPoolDraws.js`）に置き、この表は1行1体にして、テーブルの敵の数が増えても列が増えないようにした。
 * 敵を外すとき（敵の基本データの表の `flag` を 0 にするとき）は、この表のその敵の行も `flag` を 0 にする（残っていると起動で Error になる）。
 */

/**
 * 排出テーブルの中身の表。1行＝テーブルの中の敵1体（行の並びの意味は先頭のコメントを参照）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, pool_id: string, enemy_id: string, memo: string}>>}
 */
export const ENEMY_POOL_MEMBERS = Object.freeze([
  Object.freeze({ flag: 1, id: 'act1_goblins', pool_id: 'act1', enemy_id: 'goblins', memo: 'ACT1 用: ★1 ゴブリンの軍勢' }),
  Object.freeze({ flag: 1, id: 'act1_ogres', pool_id: 'act1', enemy_id: 'ogres', memo: 'ACT1 用: ★1 オーガの軍勢' }),
  Object.freeze({ flag: 1, id: 'act1_wolf', pool_id: 'act1', enemy_id: 'wolf', memo: 'ACT1 用: ★1 狼の群れ' }),
  Object.freeze({ flag: 1, id: 'act1_boar', pool_id: 'act1', enemy_id: 'boar', memo: 'ACT1 用: ★1 猪の親子' }),
  Object.freeze({ flag: 1, id: 'act1_skeletons', pool_id: 'act1', enemy_id: 'skeletons', memo: 'ACT1 用: ★1 骸骨の軍勢' }),
  Object.freeze({ flag: 1, id: 'act1_slime', pool_id: 'act1', enemy_id: 'slime', memo: 'ACT1 用: ★1 スライム' }),
  Object.freeze({ flag: 1, id: 'act1_giant', pool_id: 'act1', enemy_id: 'giant', memo: 'ACT1 用: ★2 巨人' }),
  Object.freeze({ flag: 1, id: 'act1_mushroom', pool_id: 'act1', enemy_id: 'mushroom', memo: 'ACT1 用: ★2 毒キノコ' }),
  Object.freeze({ flag: 1, id: 'act1_necromancer', pool_id: 'act1', enemy_id: 'necromancer', memo: 'ACT1 用: ★2 ネクロマンサー' }),
  Object.freeze({ flag: 1, id: 'act1_golem', pool_id: 'act1', enemy_id: 'golem', memo: 'ACT1 用: ★2 ゴーレム' }),
  Object.freeze({ flag: 1, id: 'act1_imperials', pool_id: 'act1', enemy_id: 'imperials', memo: 'ACT1 用: ★2 帝国軍' }),
  Object.freeze({ flag: 1, id: 'act1_salamander', pool_id: 'act1', enemy_id: 'salamander', memo: 'ACT1 用: ★2 サラマンダー' }),
  Object.freeze({ flag: 1, id: 'act2_goblins', pool_id: 'act2', enemy_id: 'goblins', memo: 'ACT2 用: ★1 ゴブリンの軍勢' }),
  Object.freeze({ flag: 1, id: 'act2_ogres', pool_id: 'act2', enemy_id: 'ogres', memo: 'ACT2 用: ★1 オーガの軍勢' }),
  Object.freeze({ flag: 1, id: 'act2_wolf', pool_id: 'act2', enemy_id: 'wolf', memo: 'ACT2 用: ★1 狼の群れ' }),
  Object.freeze({ flag: 1, id: 'act2_boar', pool_id: 'act2', enemy_id: 'boar', memo: 'ACT2 用: ★1 猪の親子' }),
  Object.freeze({ flag: 1, id: 'act2_skeletons', pool_id: 'act2', enemy_id: 'skeletons', memo: 'ACT2 用: ★1 骸骨の軍勢' }),
  Object.freeze({ flag: 1, id: 'act2_slime', pool_id: 'act2', enemy_id: 'slime', memo: 'ACT2 用: ★1 スライム' }),
  Object.freeze({ flag: 1, id: 'act2_giant', pool_id: 'act2', enemy_id: 'giant', memo: 'ACT2 用: ★2 巨人' }),
  Object.freeze({ flag: 1, id: 'act2_mushroom', pool_id: 'act2', enemy_id: 'mushroom', memo: 'ACT2 用: ★2 毒キノコ' }),
  Object.freeze({ flag: 1, id: 'act2_necromancer', pool_id: 'act2', enemy_id: 'necromancer', memo: 'ACT2 用: ★2 ネクロマンサー' }),
  Object.freeze({ flag: 1, id: 'act2_golem', pool_id: 'act2', enemy_id: 'golem', memo: 'ACT2 用: ★2 ゴーレム' }),
  Object.freeze({ flag: 1, id: 'act2_imperials', pool_id: 'act2', enemy_id: 'imperials', memo: 'ACT2 用: ★2 帝国軍' }),
  Object.freeze({ flag: 1, id: 'act2_salamander', pool_id: 'act2', enemy_id: 'salamander', memo: 'ACT2 用: ★2 サラマンダー' }),
  Object.freeze({ flag: 1, id: 'act2_griffon', pool_id: 'act2', enemy_id: 'griffon', memo: 'ACT2 用: ★3 グリフォン' }),
  Object.freeze({ flag: 1, id: 'act2_basilisk', pool_id: 'act2', enemy_id: 'basilisk', memo: 'ACT2 用: ★3 バジリスク' }),
  Object.freeze({ flag: 1, id: 'act2_hydra', pool_id: 'act2', enemy_id: 'hydra', memo: 'ACT2 用: ★3 ヒュドラ' }),
  Object.freeze({ flag: 1, id: 'act2_siren', pool_id: 'act2', enemy_id: 'siren', memo: 'ACT2 用: ★3 セイレーン' }),
  Object.freeze({ flag: 1, id: 'act3_giant', pool_id: 'act3', enemy_id: 'giant', memo: 'ACT3 用: ★2 巨人' }),
  Object.freeze({ flag: 1, id: 'act3_mushroom', pool_id: 'act3', enemy_id: 'mushroom', memo: 'ACT3 用: ★2 毒キノコ' }),
  Object.freeze({ flag: 1, id: 'act3_necromancer', pool_id: 'act3', enemy_id: 'necromancer', memo: 'ACT3 用: ★2 ネクロマンサー' }),
  Object.freeze({ flag: 1, id: 'act3_golem', pool_id: 'act3', enemy_id: 'golem', memo: 'ACT3 用: ★2 ゴーレム' }),
  Object.freeze({ flag: 1, id: 'act3_imperials', pool_id: 'act3', enemy_id: 'imperials', memo: 'ACT3 用: ★2 帝国軍' }),
  Object.freeze({ flag: 1, id: 'act3_salamander', pool_id: 'act3', enemy_id: 'salamander', memo: 'ACT3 用: ★2 サラマンダー' }),
  Object.freeze({ flag: 1, id: 'act3_griffon', pool_id: 'act3', enemy_id: 'griffon', memo: 'ACT3 用: ★3 グリフォン' }),
  Object.freeze({ flag: 1, id: 'act3_basilisk', pool_id: 'act3', enemy_id: 'basilisk', memo: 'ACT3 用: ★3 バジリスク' }),
  Object.freeze({ flag: 1, id: 'act3_hydra', pool_id: 'act3', enemy_id: 'hydra', memo: 'ACT3 用: ★3 ヒュドラ' }),
  Object.freeze({ flag: 1, id: 'act3_siren', pool_id: 'act3', enemy_id: 'siren', memo: 'ACT3 用: ★3 セイレーン' }),
]);
