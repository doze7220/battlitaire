/**
 * 責務: マスターの定数の表（1行＝遊びの釣り合いに効く1つずつの値。札と盤面・放つ計算・城・金貨のゲージ・城の修理・精鋭・激昂・★ごとの最初の1体・点の内訳の数・英雄の記録の初め・英雄の休み）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝行の識別子（`RULES` の置き場所をもとに小文字と `_` で書いた名前。点の内訳は `score_<項目>_<値の名前>`、★ごとの点は `score_strong_star_<★>`、英雄の休みは `hero_rest_stages_star_<★>`。`RULES` の形が変わっても変えない）、
 * `value`＝値（数・真偽・文字。文字はほかの表の `id`＝敵の基本データの表の `id`・英雄の表の `id`）、`memo`＝説明（コードは読まない）。
 * ★ごとの最初の1体（`star_order_first_star_<★>`）をここに置く理由: 最初の1体は「ゲームで最初のその★の敵」なので、★ごとに1つの値になる。排出テーブルの行に書くと同じ事実が何度も並ぶ。その ACT の顔ぶれにいなければ、その ACT の顔ぶれから選ぶ。並び方の名前（`motion`・`bag`）は選び方の決まりなので `js/rules/config.js` の `starOrders` に残す。
 * この分け方にした理由: ほかの値と組にならない1つずつの値は、1行に1つ置けば列が `value` の1つで済み、スプレッドシートの1シートにそのまま写せるので、1つの表にまとめた。
 * この表の行はどれも `RULES` の組み立て（`js/rules/config.js`）が `id` で引くので、`flag` を 0 にすると起動の時点で Error になる（値を外すときは組み立ての側も直す）。
 */

/**
 * 定数の表。1行＝1つの値（並びは `RULES` のキーの順）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, value: number|boolean|string, memo: string}>>}
 */
export const CONSTANTS = Object.freeze([
  Object.freeze({ flag: 1, id: 'min_rank', value: 1, memo: 'カードの最小の数字（各スートの札の数字の下限）。RULES.minRank' }),
  Object.freeze({ flag: 1, id: 'max_rank', value: 7, memo: 'カードの最大の数字（各スートの札の数字の上限。1 から 7 までなら各スート 7 枚）。RULES.maxRank' }),
  Object.freeze({ flag: 1, id: 'rank_wrap', value: true, memo: '数字の一周: 列の一番上が最小の数字のとき最大の数字を置けるか（真なら 1 の上に 7）。RULES.rankWrap' }),
  Object.freeze({ flag: 1, id: 'column_count', value: 4, memo: '列の数（盤面に並ぶ列の本数）。RULES.columnCount' }),
  Object.freeze({ flag: 1, id: 'hand_size', value: 1, memo: '控えの枠の数（山札から引いた札を置いておける枚数。初めの値。強化で増える分は含まない）。RULES.handSize' }),
  Object.freeze({ flag: 1, id: 'joker_count', value: 1, memo: '英雄の枠1つの初めのジョーカーの枚数（1つ目の枠は ACT バフで増える分を jokerCountsOf が足す）。RULES.jokerCount' }),
  Object.freeze({ flag: 1, id: 'visible_count', value: 1, memo: '山札で表向きに見える枚数。RULES.visibleCount' }),
  Object.freeze({ flag: 1, id: 'base_actions', value: 5, memo: '1フェーズの基本の行動回数（初めの値。金貨のゲージの換算・強化で増える分は含まない）。RULES.baseActions' }),
  Object.freeze({ flag: 1, id: 'release_bonus_per_card', value: 1, memo: '束の補正（足す量）の係数: 同じスートの区切りの枚数 − 1 につき足す量。足す量 = min(最大, この値 × (同じスートの区切りの枚数 − 1))、加算量 = 合計 + 足す量（初めの値。強化で増える分は含まない）。RULES.releaseBonus.perCard' }),
  Object.freeze({ flag: 1, id: 'release_bonus_max', value: 6, memo: '束の補正（足す量）の上限。足す量 = min(この値, 1枚ごとの量 × (同じスートの区切りの枚数 − 1))（初めの値。強化で増える分は含まない）。RULES.releaseBonus.max' }),
  Object.freeze({ flag: 1, id: 'all_suits_bonus', value: 1, memo: '4スートそろいの加算量: 放った列にすべてのスートが1枚以上あるとき、それぞれのゲージに足す量（0 で効果なし。初めの値。強化で増える分は含まない）。RULES.allSuitsBonus' }),
  Object.freeze({ flag: 1, id: 'castle_max_hp', value: 50, memo: '城の最大 HP（ゲーム開始時の城の HP でもある。初めの値。強化で増える分は含まない）。RULES.castleMaxHp' }),
  Object.freeze({ flag: 1, id: 'star_order_first_star_2', value: 'giant', memo: '★2 の敵の並びで、最初に出る敵（敵の基本データの表の id。巨人）。ゲームで最初のその★の敵なので、★ごとに1つの値。その ACT の顔ぶれにいなければ、その ACT の顔ぶれから選ぶ。RULES.starOrders[2].first' }),
  Object.freeze({ flag: 1, id: 'star_order_first_star_3', value: 'griffon', memo: '★3 の敵の並びで、最初に出る敵（敵の基本データの表の id。グリフォン）。ゲームで最初のその★の敵なので、★ごとに1つの値。その ACT の顔ぶれにいなければ、その ACT の顔ぶれから選ぶ。RULES.starOrders[3].first' }),
  Object.freeze({ flag: 1, id: 'act_map_width_max', value: 3, memo: 'ACT の地図の1つの段に並ぶ地点の数の上限（その★の敵の種類が足りなければ少なくなる）。RULES.actMap.widthMax' }),
  Object.freeze({ flag: 1, id: 'act_map_exits_max', value: 2, memo: 'ACT の地図の1つの地点（出発点の砦を含む）から出る道の数の上限。RULES.actMap.exitsMax' }),
  Object.freeze({ flag: 1, id: 'muscle_conversion_per', value: 5, memo: '金貨のゲージの換算: 金貨がこの量ごとに行動回数 +1。金貨を弓兵に換える英雄が効く間は、弓兵1人に換える量にも使う（この間は行動回数は増えない）。RULES.muscleConversion.per' }),
  Object.freeze({ flag: 1, id: 'muscle_conversion_max_bonus', value: 2, memo: '金貨のゲージの換算で増える行動回数の上限（最大 +この値）。RULES.muscleConversion.maxBonus' }),
  Object.freeze({ flag: 1, id: 'bowman_power', value: 1, memo: '城の弓兵（控えの英雄が金貨を換えた弓兵）1人の攻撃の量。RULES.bowmanPower' }),
  Object.freeze({ flag: 1, id: 'rage_from_turn', value: 16, memo: '激昂が始まる戦闘のターン。敵の攻撃の倍率（%）= 100 + 1ターンごとに上がる倍率 × (戦闘のターン − この値 + 1)。RULES.rage.fromTurn' }),
  Object.freeze({ flag: 1, id: 'rage_step_percent', value: 20, memo: '激昂で1ターンごとに上がる倍率（%）。敵の攻撃の倍率（%）= 100 + この値 × (戦闘のターン − 始まるターン + 1)。RULES.rage.stepPercent' }),
  Object.freeze({ flag: 1, id: 'castle_repair_percent', value: 30, memo: '城の修理で戻す量: 城の最大 HP に対する百分率（整数。量は切り捨て）。RULES.castleRepairPercent' }),
  Object.freeze({ flag: 1, id: 'elite_base_power', value: 1, memo: '精鋭の能力の初めの値（精鋭1体のポイント = 1 + 能力。初めの値。強化で増える分は含まない）。RULES.eliteBasePower' }),
  Object.freeze({ flag: 1, id: 'elite_chance_total_max_percent', value: 100, memo: '道中と ACT バフを合わせた精鋭の確率の上限（百分率。合計はこの値で頭打ち）。RULES.eliteChanceTotalMaxPercent' }),
  Object.freeze({ flag: 1, id: 'action_chance_total_max_percent', value: 100, memo: '道中と ACT バフを合わせた行動の発動率の上限（百分率。合計はこの値で頭打ち）。RULES.actionChanceTotalMaxPercent' }),
  Object.freeze({ flag: 1, id: 'score_defeat_base', value: 500, memo: '点の内訳『討伐』の基本の点。討伐 = この値 + (ステージの番号 − 1) × 1ステージごとの点。RULES.scoreItems.defeat.base' }),
  Object.freeze({ flag: 1, id: 'score_defeat_per_stage', value: 20, memo: '点の内訳『討伐』の1ステージごとの上乗せ。討伐 = 基本の点 + (ステージの番号 − 1) × この値。RULES.scoreItems.defeat.perStage' }),
  Object.freeze({ flag: 1, id: 'score_strong_star_1', value: 0, memo: '点の内訳『強敵』の★1 の敵の点（表にない★は 0）。RULES.scoreItems.strong.byStar[1]' }),
  Object.freeze({ flag: 1, id: 'score_strong_star_2', value: 200, memo: '点の内訳『強敵』の★2 の敵の点（表にない★は 0）。RULES.scoreItems.strong.byStar[2]' }),
  Object.freeze({ flag: 1, id: 'score_strong_star_3', value: 400, memo: '点の内訳『強敵』の★3 の敵の点（表にない★は 0）。RULES.scoreItems.strong.byStar[3]' }),
  Object.freeze({ flag: 1, id: 'score_strong_boss', value: 600, memo: '点の内訳『強敵』のボスの行の敵を倒したときの点（★の表は見ない）。RULES.scoreItems.strong.boss' }),
  Object.freeze({ flag: 1, id: 'score_turns_base', value: 500, memo: '点の内訳『ターン』の基本の点。ターン = max(最低の点, この値 − 1ターンごとの減点 × 使ったターン数)。RULES.scoreItems.turns.base' }),
  Object.freeze({ flag: 1, id: 'score_turns_per_turn', value: 25, memo: '点の内訳『ターン』の1ターンごとの減点。ターン = max(最低の点, 基本の点 − この値 × 使ったターン数)。RULES.scoreItems.turns.perTurn' }),
  Object.freeze({ flag: 1, id: 'score_turns_min', value: 0, memo: '点の内訳『ターン』の最低の点。ターン = max(この値, 基本の点 − 1ターンごとの減点 × 使ったターン数)。RULES.scoreItems.turns.min' }),
  Object.freeze({ flag: 1, id: 'score_combo_cards', value: 5, memo: '点の内訳『コンボ』の条件: その戦闘でこの枚数以上の区切りを放っていれば点が付く。RULES.scoreItems.combo.cards' }),
  Object.freeze({ flag: 1, id: 'score_combo_points', value: 50, memo: '点の内訳『コンボ』の点: その戦闘で条件の枚数以上の区切りを放っていれば付く点。RULES.scoreItems.combo.points' }),
  Object.freeze({ flag: 1, id: 'score_no_damage_points', value: 25, memo: '点の内訳『無傷』の点: その戦闘で城が1度も被害を受けていなければ付く点。RULES.scoreItems.noDamage.points' }),
  Object.freeze({ flag: 1, id: 'start_hero_id', value: 'newbie', memo: '英雄の記録の初め: 保存がないとき解放済み・選ばれている英雄（英雄の表の id。見習い勇者）。RULES.startHero.id' }),
  Object.freeze({ flag: 1, id: 'start_hero_level', value: 1, memo: '英雄の記録の初め: 保存がないときの上の英雄のレベル。RULES.startHero.level' }),
  Object.freeze({ flag: 1, id: 'hero_rest_stages_star_1', value: 0, memo: '★1 の英雄が出撃した後に休むステージの数（初めの英雄の★は 0 のままにする）。RULES.heroRestStages[1]' }),
  Object.freeze({ flag: 1, id: 'hero_rest_stages_star_2', value: 1, memo: '★2 の英雄が出撃した後に休むステージの数。RULES.heroRestStages[2]' }),
  Object.freeze({ flag: 1, id: 'hero_rest_stages_star_3', value: 2, memo: '★3 の英雄が出撃した後に休むステージの数。RULES.heroRestStages[3]' }),
]);
