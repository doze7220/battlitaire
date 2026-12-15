/**
 * 責務: マスターのステージの表（1行＝1ステージ。ACT の構成の正本と、ステージごとの敵の強さの伸び・クリア時の3択の種類）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝ステージの識別子（`<act_id>_<2桁の番号>`。一度決めたら変えない鍵。番号はコードが読まない）、`act_id`＝ACT の表（`js/master/acts.js`）の `id`、
 * `stage_no`＝ACT の中の順番（1 から。画面の STAGE M と同じ）、`kind`＝`normal`（通常）か `boss`（ボス）、`pool_id`＝使う敵の排出テーブルの `id`（通常のステージだけ。ボスは空）、
 * `boss_enemy_id`＝出るボスの敵の基本データの表（`js/master/enemies.js`）の `id`（ボスのステージだけ。通常は空）、
 * `hp_percent`＝元の最大 HP に足す割合（百分率）、`attack_bonus`＝攻撃の値に足す量、`defense_bonus`＝防御の量に足す量、
 * `offer_kind`＝クリア時（敵を倒した後）の3択の表（`js/master/upgradeOffers.js`）の `id`（`normal`・`actBuff`。`RULES.upgradeOffers` のキーになる）、`memo`＝説明（コードは読まない）。
 * この表が ACT の構成の正本: ACT のステージ数はその `act_id` の行の数、ボスはボスの行の `boss_enemy_id` が指す敵になる（ACT の表には書かない）。
 * 伸びの3列は、前のステージからの増え幅ではなく、そのステージで元の値に足す合計。
 * 通しの並びは「ACT の表の行の順 → `stage_no`」で決まり、この表の行の並びに意味はない（見やすいようにその順に書く）。
 * 決まり（破ると起動で Error）: `stage_no` は ACT ごとに 1 から抜けなく並ぶ。ボスは ACT ごとに最後（`stage_no` が最大）に1つ。同じ ACT の通常のステージは同じ `pool_id` を指す。
 * `act_id` と `pool_id` は同じ文字（`act1` など）でも別の表の別の物なので、片方からもう片方を作らない。
 * ステージを `flag` 0 で外すときは、後ろの `stage_no` を詰めて 1 から抜けなく並べ直す。
 * この分け方にした理由: 強さの伸び・3択の種類などステージごとに違う値を1行1ステージに並べ、ACT のステージ数とボスも行から決まるようにして、同じ事実を2か所に書かないため。排出テーブルとボスの敵は指す表が違うので列を分けた。
 */

/**
 * ステージの表。1行＝1ステージ（行の並びに意味はない。通しの並びは先頭のコメントのとおり）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, act_id: string, stage_no: number, kind: 'normal'|'boss', pool_id: string|null, boss_enemy_id: string|null, hp_percent: number, attack_bonus: number, defense_bonus: number, offer_kind: string, memo: string}>>}
 */
export const STAGES = Object.freeze([
  Object.freeze({ flag: 1, id: 'act1_01', act_id: 'act1', stage_no: 1, kind: 'normal', pool_id: 'act1', boss_enemy_id: null, hp_percent: 0, attack_bonus: 0, defense_bonus: 0, offer_kind: 'normal', memo: 'ACT1 の 1 ステージ目（排出テーブル: ACT1 用）' }),
  Object.freeze({ flag: 1, id: 'act1_02', act_id: 'act1', stage_no: 2, kind: 'normal', pool_id: 'act1', boss_enemy_id: null, hp_percent: 2, attack_bonus: 0, defense_bonus: 0, offer_kind: 'normal', memo: 'ACT1 の 2 ステージ目（排出テーブル: ACT1 用）' }),
  Object.freeze({ flag: 1, id: 'act1_03', act_id: 'act1', stage_no: 3, kind: 'normal', pool_id: 'act1', boss_enemy_id: null, hp_percent: 4, attack_bonus: 0, defense_bonus: 0, offer_kind: 'normal', memo: 'ACT1 の 3 ステージ目（排出テーブル: ACT1 用）' }),
  Object.freeze({ flag: 1, id: 'act1_04', act_id: 'act1', stage_no: 4, kind: 'normal', pool_id: 'act1', boss_enemy_id: null, hp_percent: 6, attack_bonus: 0, defense_bonus: 0, offer_kind: 'normal', memo: 'ACT1 の 4 ステージ目（排出テーブル: ACT1 用）' }),
  Object.freeze({ flag: 1, id: 'act1_05', act_id: 'act1', stage_no: 5, kind: 'boss', pool_id: null, boss_enemy_id: 'goblinKing', hp_percent: 8, attack_bonus: 0, defense_bonus: 0, offer_kind: 'actBuff', memo: 'ACT1 のボス: ゴブリンキング（ハリボテ）' }),
  Object.freeze({ flag: 1, id: 'act2_01', act_id: 'act2', stage_no: 1, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 20, attack_bonus: 3, defense_bonus: 0, offer_kind: 'normal', memo: 'ACT2 の 1 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_02', act_id: 'act2', stage_no: 2, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 23, attack_bonus: 3, defense_bonus: 0, offer_kind: 'normal', memo: 'ACT2 の 2 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_03', act_id: 'act2', stage_no: 3, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 26, attack_bonus: 3, defense_bonus: 0, offer_kind: 'normal', memo: 'ACT2 の 3 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_04', act_id: 'act2', stage_no: 4, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 29, attack_bonus: 3, defense_bonus: 0, offer_kind: 'normal', memo: 'ACT2 の 4 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_05', act_id: 'act2', stage_no: 5, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 32, attack_bonus: 3, defense_bonus: 0, offer_kind: 'normal', memo: 'ACT2 の 5 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_06', act_id: 'act2', stage_no: 6, kind: 'boss', pool_id: null, boss_enemy_id: 'elderLich', hp_percent: 35, attack_bonus: 3, defense_bonus: 0, offer_kind: 'actBuff', memo: 'ACT2 のボス: エルダーリッチ（ハリボテ）' }),
  Object.freeze({ flag: 1, id: 'act3_01', act_id: 'act3', stage_no: 1, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 45, attack_bonus: 7, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT3 の 1 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_02', act_id: 'act3', stage_no: 2, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 48, attack_bonus: 7, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT3 の 2 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_03', act_id: 'act3', stage_no: 3, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 51, attack_bonus: 7, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT3 の 3 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_04', act_id: 'act3', stage_no: 4, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 54, attack_bonus: 7, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT3 の 4 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_05', act_id: 'act3', stage_no: 5, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 57, attack_bonus: 7, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT3 の 5 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_06', act_id: 'act3', stage_no: 6, kind: 'boss', pool_id: null, boss_enemy_id: 'emperor', hp_percent: 60, attack_bonus: 7, defense_bonus: 1, offer_kind: 'actBuff', memo: 'ACT3 のボス: 皇帝' }),
  Object.freeze({ flag: 1, id: 'act4_01', act_id: 'act4', stage_no: 1, kind: 'normal', pool_id: 'act4', boss_enemy_id: null, hp_percent: 70, attack_bonus: 12, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT4 の 1 ステージ目（排出テーブル: ACT4 用）' }),
  Object.freeze({ flag: 1, id: 'act4_02', act_id: 'act4', stage_no: 2, kind: 'normal', pool_id: 'act4', boss_enemy_id: null, hp_percent: 74, attack_bonus: 12, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT4 の 2 ステージ目（排出テーブル: ACT4 用）' }),
  Object.freeze({ flag: 1, id: 'act4_03', act_id: 'act4', stage_no: 3, kind: 'normal', pool_id: 'act4', boss_enemy_id: null, hp_percent: 78, attack_bonus: 12, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT4 の 3 ステージ目（排出テーブル: ACT4 用）' }),
  Object.freeze({ flag: 1, id: 'act4_04', act_id: 'act4', stage_no: 4, kind: 'normal', pool_id: 'act4', boss_enemy_id: null, hp_percent: 82, attack_bonus: 12, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT4 の 4 ステージ目（排出テーブル: ACT4 用）' }),
  Object.freeze({ flag: 1, id: 'act4_05', act_id: 'act4', stage_no: 5, kind: 'normal', pool_id: 'act4', boss_enemy_id: null, hp_percent: 86, attack_bonus: 12, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT4 の 5 ステージ目（排出テーブル: ACT4 用）' }),
  Object.freeze({ flag: 1, id: 'act4_06', act_id: 'act4', stage_no: 6, kind: 'normal', pool_id: 'act4', boss_enemy_id: null, hp_percent: 90, attack_bonus: 12, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT4 の 6 ステージ目（排出テーブル: ACT4 用）' }),
  Object.freeze({ flag: 1, id: 'act4_07', act_id: 'act4', stage_no: 7, kind: 'boss', pool_id: null, boss_enemy_id: 'dragon', hp_percent: 94, attack_bonus: 12, defense_bonus: 1, offer_kind: 'actBuff', memo: 'ACT4 のボス: ドラゴン（ハリボテ）' }),
  Object.freeze({ flag: 1, id: 'act5_01', act_id: 'act5', stage_no: 1, kind: 'normal', pool_id: 'act5', boss_enemy_id: null, hp_percent: 105, attack_bonus: 18, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT5 の 1 ステージ目（排出テーブル: ACT5 用）' }),
  Object.freeze({ flag: 1, id: 'act5_02', act_id: 'act5', stage_no: 2, kind: 'normal', pool_id: 'act5', boss_enemy_id: null, hp_percent: 109, attack_bonus: 18, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT5 の 2 ステージ目（排出テーブル: ACT5 用）' }),
  Object.freeze({ flag: 1, id: 'act5_03', act_id: 'act5', stage_no: 3, kind: 'normal', pool_id: 'act5', boss_enemy_id: null, hp_percent: 113, attack_bonus: 18, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT5 の 3 ステージ目（排出テーブル: ACT5 用）' }),
  Object.freeze({ flag: 1, id: 'act5_04', act_id: 'act5', stage_no: 4, kind: 'normal', pool_id: 'act5', boss_enemy_id: null, hp_percent: 117, attack_bonus: 18, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT5 の 4 ステージ目（排出テーブル: ACT5 用）' }),
  Object.freeze({ flag: 1, id: 'act5_05', act_id: 'act5', stage_no: 5, kind: 'normal', pool_id: 'act5', boss_enemy_id: null, hp_percent: 121, attack_bonus: 18, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT5 の 5 ステージ目（排出テーブル: ACT5 用）' }),
  Object.freeze({ flag: 1, id: 'act5_06', act_id: 'act5', stage_no: 6, kind: 'normal', pool_id: 'act5', boss_enemy_id: null, hp_percent: 125, attack_bonus: 18, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT5 の 6 ステージ目（排出テーブル: ACT5 用）' }),
  Object.freeze({ flag: 1, id: 'act5_07', act_id: 'act5', stage_no: 7, kind: 'boss', pool_id: null, boss_enemy_id: 'blackKnight', hp_percent: 129, attack_bonus: 18, defense_bonus: 2, offer_kind: 'actBuff', memo: 'ACT5 のボス: 黒騎士（ハリボテ）' }),
  Object.freeze({ flag: 1, id: 'act6_01', act_id: 'act6', stage_no: 1, kind: 'normal', pool_id: 'act6', boss_enemy_id: null, hp_percent: 140, attack_bonus: 25, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT6 の 1 ステージ目（排出テーブル: ACT6 用）' }),
  Object.freeze({ flag: 1, id: 'act6_02', act_id: 'act6', stage_no: 2, kind: 'normal', pool_id: 'act6', boss_enemy_id: null, hp_percent: 145, attack_bonus: 25, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT6 の 2 ステージ目（排出テーブル: ACT6 用）' }),
  Object.freeze({ flag: 1, id: 'act6_03', act_id: 'act6', stage_no: 3, kind: 'normal', pool_id: 'act6', boss_enemy_id: null, hp_percent: 150, attack_bonus: 25, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT6 の 3 ステージ目（排出テーブル: ACT6 用）' }),
  Object.freeze({ flag: 1, id: 'act6_04', act_id: 'act6', stage_no: 4, kind: 'normal', pool_id: 'act6', boss_enemy_id: null, hp_percent: 155, attack_bonus: 25, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT6 の 4 ステージ目（排出テーブル: ACT6 用）' }),
  Object.freeze({ flag: 1, id: 'act6_05', act_id: 'act6', stage_no: 5, kind: 'normal', pool_id: 'act6', boss_enemy_id: null, hp_percent: 160, attack_bonus: 25, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT6 の 5 ステージ目（排出テーブル: ACT6 用）' }),
  Object.freeze({ flag: 1, id: 'act6_06', act_id: 'act6', stage_no: 6, kind: 'normal', pool_id: 'act6', boss_enemy_id: null, hp_percent: 165, attack_bonus: 25, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT6 の 6 ステージ目（排出テーブル: ACT6 用）' }),
  Object.freeze({ flag: 1, id: 'act6_07', act_id: 'act6', stage_no: 7, kind: 'normal', pool_id: 'act6', boss_enemy_id: null, hp_percent: 170, attack_bonus: 25, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT6 の 7 ステージ目（排出テーブル: ACT6 用）' }),
  Object.freeze({ flag: 1, id: 'act6_08', act_id: 'act6', stage_no: 8, kind: 'boss', pool_id: null, boss_enemy_id: 'demonLord', hp_percent: 175, attack_bonus: 25, defense_bonus: 2, offer_kind: 'actBuff', memo: 'ACT6 のボス: 魔王（ハリボテ）' }),
]);
