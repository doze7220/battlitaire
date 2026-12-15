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
  Object.freeze({ flag: 1, id: 'act1_03', act_id: 'act1', stage_no: 3, kind: 'normal', pool_id: 'act1', boss_enemy_id: null, hp_percent: 4, attack_bonus: 1, defense_bonus: 0, offer_kind: 'normal', memo: 'ACT1 の 3 ステージ目（排出テーブル: ACT1 用）' }),
  Object.freeze({ flag: 1, id: 'act1_04', act_id: 'act1', stage_no: 4, kind: 'normal', pool_id: 'act1', boss_enemy_id: null, hp_percent: 6, attack_bonus: 1, defense_bonus: 0, offer_kind: 'normal', memo: 'ACT1 の 4 ステージ目（排出テーブル: ACT1 用）' }),
  Object.freeze({ flag: 1, id: 'act1_05', act_id: 'act1', stage_no: 5, kind: 'normal', pool_id: 'act1', boss_enemy_id: null, hp_percent: 8, attack_bonus: 2, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT1 の 5 ステージ目（排出テーブル: ACT1 用）' }),
  Object.freeze({ flag: 1, id: 'act1_06', act_id: 'act1', stage_no: 6, kind: 'normal', pool_id: 'act1', boss_enemy_id: null, hp_percent: 10, attack_bonus: 2, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT1 の 6 ステージ目（排出テーブル: ACT1 用）' }),
  Object.freeze({ flag: 1, id: 'act1_07', act_id: 'act1', stage_no: 7, kind: 'normal', pool_id: 'act1', boss_enemy_id: null, hp_percent: 12, attack_bonus: 3, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT1 の 7 ステージ目（排出テーブル: ACT1 用）' }),
  Object.freeze({ flag: 1, id: 'act1_08', act_id: 'act1', stage_no: 8, kind: 'normal', pool_id: 'act1', boss_enemy_id: null, hp_percent: 14, attack_bonus: 4, defense_bonus: 1, offer_kind: 'normal', memo: 'ACT1 の 8 ステージ目（排出テーブル: ACT1 用）' }),
  Object.freeze({ flag: 1, id: 'act1_09', act_id: 'act1', stage_no: 9, kind: 'normal', pool_id: 'act1', boss_enemy_id: null, hp_percent: 16, attack_bonus: 5, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT1 の 9 ステージ目（排出テーブル: ACT1 用）' }),
  Object.freeze({ flag: 1, id: 'act1_10', act_id: 'act1', stage_no: 10, kind: 'boss', pool_id: null, boss_enemy_id: 'emperor', hp_percent: 18, attack_bonus: 5, defense_bonus: 2, offer_kind: 'actBuff', memo: 'ACT1 のボス: 皇帝' }),
  Object.freeze({ flag: 1, id: 'act2_01', act_id: 'act2', stage_no: 1, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 20, attack_bonus: 6, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT2 の 1 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_02', act_id: 'act2', stage_no: 2, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 22, attack_bonus: 7, defense_bonus: 2, offer_kind: 'normal', memo: 'ACT2 の 2 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_03', act_id: 'act2', stage_no: 3, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 24, attack_bonus: 8, defense_bonus: 3, offer_kind: 'normal', memo: 'ACT2 の 3 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_04', act_id: 'act2', stage_no: 4, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 26, attack_bonus: 9, defense_bonus: 3, offer_kind: 'normal', memo: 'ACT2 の 4 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_05', act_id: 'act2', stage_no: 5, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 28, attack_bonus: 10, defense_bonus: 3, offer_kind: 'normal', memo: 'ACT2 の 5 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_06', act_id: 'act2', stage_no: 6, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 30, attack_bonus: 12, defense_bonus: 3, offer_kind: 'normal', memo: 'ACT2 の 6 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_07', act_id: 'act2', stage_no: 7, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 32, attack_bonus: 13, defense_bonus: 4, offer_kind: 'normal', memo: 'ACT2 の 7 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_08', act_id: 'act2', stage_no: 8, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 34, attack_bonus: 14, defense_bonus: 4, offer_kind: 'normal', memo: 'ACT2 の 8 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_09', act_id: 'act2', stage_no: 9, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 36, attack_bonus: 15, defense_bonus: 4, offer_kind: 'normal', memo: 'ACT2 の 9 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_10', act_id: 'act2', stage_no: 10, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 38, attack_bonus: 17, defense_bonus: 4, offer_kind: 'normal', memo: 'ACT2 の 10 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_11', act_id: 'act2', stage_no: 11, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 40, attack_bonus: 18, defense_bonus: 5, offer_kind: 'normal', memo: 'ACT2 の 11 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_12', act_id: 'act2', stage_no: 12, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 42, attack_bonus: 19, defense_bonus: 5, offer_kind: 'normal', memo: 'ACT2 の 12 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_13', act_id: 'act2', stage_no: 13, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 44, attack_bonus: 20, defense_bonus: 5, offer_kind: 'normal', memo: 'ACT2 の 13 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_14', act_id: 'act2', stage_no: 14, kind: 'normal', pool_id: 'act2', boss_enemy_id: null, hp_percent: 46, attack_bonus: 22, defense_bonus: 5, offer_kind: 'normal', memo: 'ACT2 の 14 ステージ目（排出テーブル: ACT2 用）' }),
  Object.freeze({ flag: 1, id: 'act2_15', act_id: 'act2', stage_no: 15, kind: 'boss', pool_id: null, boss_enemy_id: 'blackKnight', hp_percent: 48, attack_bonus: 23, defense_bonus: 6, offer_kind: 'actBuff', memo: 'ACT2 のボス: 黒騎士（ハリボテ）' }),
  Object.freeze({ flag: 1, id: 'act3_01', act_id: 'act3', stage_no: 1, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 50, attack_bonus: 24, defense_bonus: 6, offer_kind: 'normal', memo: 'ACT3 の 1 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_02', act_id: 'act3', stage_no: 2, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 52, attack_bonus: 25, defense_bonus: 6, offer_kind: 'normal', memo: 'ACT3 の 2 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_03', act_id: 'act3', stage_no: 3, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 54, attack_bonus: 27, defense_bonus: 6, offer_kind: 'normal', memo: 'ACT3 の 3 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_04', act_id: 'act3', stage_no: 4, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 56, attack_bonus: 28, defense_bonus: 7, offer_kind: 'normal', memo: 'ACT3 の 4 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_05', act_id: 'act3', stage_no: 5, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 58, attack_bonus: 29, defense_bonus: 7, offer_kind: 'normal', memo: 'ACT3 の 5 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_06', act_id: 'act3', stage_no: 6, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 60, attack_bonus: 30, defense_bonus: 7, offer_kind: 'normal', memo: 'ACT3 の 6 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_07', act_id: 'act3', stage_no: 7, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 62, attack_bonus: 32, defense_bonus: 7, offer_kind: 'normal', memo: 'ACT3 の 7 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_08', act_id: 'act3', stage_no: 8, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 64, attack_bonus: 33, defense_bonus: 8, offer_kind: 'normal', memo: 'ACT3 の 8 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_09', act_id: 'act3', stage_no: 9, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 66, attack_bonus: 34, defense_bonus: 8, offer_kind: 'normal', memo: 'ACT3 の 9 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_10', act_id: 'act3', stage_no: 10, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 68, attack_bonus: 35, defense_bonus: 8, offer_kind: 'normal', memo: 'ACT3 の 10 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_11', act_id: 'act3', stage_no: 11, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 70, attack_bonus: 37, defense_bonus: 8, offer_kind: 'normal', memo: 'ACT3 の 11 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_12', act_id: 'act3', stage_no: 12, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 72, attack_bonus: 38, defense_bonus: 9, offer_kind: 'normal', memo: 'ACT3 の 12 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_13', act_id: 'act3', stage_no: 13, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 74, attack_bonus: 39, defense_bonus: 9, offer_kind: 'normal', memo: 'ACT3 の 13 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_14', act_id: 'act3', stage_no: 14, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 76, attack_bonus: 40, defense_bonus: 9, offer_kind: 'normal', memo: 'ACT3 の 14 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_15', act_id: 'act3', stage_no: 15, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 78, attack_bonus: 42, defense_bonus: 9, offer_kind: 'normal', memo: 'ACT3 の 15 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_16', act_id: 'act3', stage_no: 16, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 80, attack_bonus: 43, defense_bonus: 10, offer_kind: 'normal', memo: 'ACT3 の 16 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_17', act_id: 'act3', stage_no: 17, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 82, attack_bonus: 44, defense_bonus: 10, offer_kind: 'normal', memo: 'ACT3 の 17 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_18', act_id: 'act3', stage_no: 18, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 84, attack_bonus: 45, defense_bonus: 10, offer_kind: 'normal', memo: 'ACT3 の 18 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_19', act_id: 'act3', stage_no: 19, kind: 'normal', pool_id: 'act3', boss_enemy_id: null, hp_percent: 86, attack_bonus: 47, defense_bonus: 10, offer_kind: 'normal', memo: 'ACT3 の 19 ステージ目（排出テーブル: ACT3 用）' }),
  Object.freeze({ flag: 1, id: 'act3_20', act_id: 'act3', stage_no: 20, kind: 'boss', pool_id: null, boss_enemy_id: 'demonLord', hp_percent: 88, attack_bonus: 48, defense_bonus: 11, offer_kind: 'actBuff', memo: 'ACT3 のボス: 魔王（ハリボテ）' }),
]);
