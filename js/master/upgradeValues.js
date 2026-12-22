/**
 * 責務: マスターの強化の値の表（1行＝強化の値1つ。幅・量・上限・対象のスート・数字・前提の強化など）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝`<強化の識別子を小文字と _ に直したもの>_<値の名前>`（`elite_sword_range_min`・`rank1_cards_amount`）、
 * `upgrade_id`＝強化の表（`js/master/upgrades.js`）の `id`（そのまま。`eliteSword`）、`value_name`＝値の名前、`value`＝値（数・文字）、
 * `memo`＝`<強化の呼び名>: <値の意味と単位>`（コードは読まない。`after`・`requires` は指す強化の名前を添える）。
 * 値の名前と `RULES.upgrades` の設定の置き場の対応は `js/rules/buildUpgrades.js` の `UPGRADE_VALUE_DEFS` だけが持つ（ここには書き写さない）。
 * 幅は最小と最大の2行（`range_min`・`range_max`）で書く。強化が持たない値は行を書かない。行の並びに意味はない（組み立てる並びは `buildUpgrades.js` が決める）。
 * `after`・`requires` の行は、消しても起動で Error にならない（行を消すと、その条件なしで3択に出る）。`elitePower` の `requires` も同じで、道中の能力の行だけが書く条件（ACT バフの能力の行は書かない。出せるかはそのゲージの合わせた確率で決まる）。
 * ACT バフ（強化の表で `star` が 1 以上の行）の値も同じ書き方で、`id` は `<強化の識別子を小文字と _ に直したもの>_<値の名前>`（`elite_sword_star1_range_min`）。上限の値（`max_percent`・`max_count`）はその行だけの上限（1回しか取らないので実際には効かないが、効き方が要る値なので書く）。
 * この分け方にした理由: 強化によって持つ値の種類も数も違うので、1行＝1値にすれば、何十あっても1つの表に並べ切れる（強化ごとに列を持つと空の列だらけになる）。
 * 強化を外すとき（`flag` を 0 にするとき）は、その強化のこの表の行も `flag` を 0 にする（`js/master/upgrades.js` の先頭のコメントを参照）。
 */

/**
 * 強化の値の表。1行＝強化の値1つ（行の並びの意味は先頭のコメントを参照）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, upgrade_id: string, value_name: string, value: number|string, memo: string}>>}
 */
export const UPGRADE_VALUES = Object.freeze([
  // 城の最大 HP
  Object.freeze({ flag: 1, id: 'castle_max_hp_range_min', upgrade_id: 'castleMaxHp', value_name: 'range_min', value: 5, memo: '城の最大 HP: 1回に増える最大 HP（ポイント）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'castle_max_hp_range_max', upgrade_id: 'castleMaxHp', value_name: 'range_max', value: 10, memo: '城の最大 HP: 1回に増える最大 HP（ポイント）の幅の最大' }),
  // 毎ターン 剣の兵
  Object.freeze({ flag: 1, id: 'auto_sword_gauge', upgrade_id: 'autoSword', value_name: 'gauge', value: 'attack', memo: '毎ターン 剣の兵: 足すゲージ（attack＝攻撃）' }),
  Object.freeze({ flag: 1, id: 'auto_sword_amount', upgrade_id: 'autoSword', value_name: 'amount', value: 1, memo: '毎ターン 剣の兵: 毎ターン足すゲージの量（ポイント）' }),
  // 毎ターン 盾の兵
  Object.freeze({ flag: 1, id: 'auto_shield_gauge', upgrade_id: 'autoShield', value_name: 'gauge', value: 'defense', memo: '毎ターン 盾の兵: 足すゲージ（defense＝防御）' }),
  Object.freeze({ flag: 1, id: 'auto_shield_amount', upgrade_id: 'autoShield', value_name: 'amount', value: 1, memo: '毎ターン 盾の兵: 毎ターン足すゲージの量（ポイント）' }),
  // 毎ターン ハンマーの兵
  Object.freeze({ flag: 1, id: 'auto_hammer_gauge', upgrade_id: 'autoHammer', value_name: 'gauge', value: 'heal', memo: '毎ターン ハンマーの兵: 足すゲージ（heal＝修理）' }),
  Object.freeze({ flag: 1, id: 'auto_hammer_amount', upgrade_id: 'autoHammer', value_name: 'amount', value: 1, memo: '毎ターン ハンマーの兵: 毎ターン足すゲージの量（ポイント）' }),
  // 剣の精鋭の確率
  Object.freeze({ flag: 1, id: 'elite_sword_gauge', upgrade_id: 'eliteSword', value_name: 'gauge', value: 'attack', memo: '剣の精鋭の確率: 精鋭になる兵のゲージ（attack＝攻撃）' }),
  Object.freeze({ flag: 1, id: 'elite_sword_range_min', upgrade_id: 'eliteSword', value_name: 'range_min', value: 5, memo: '剣の精鋭の確率: 1回に上がる確率（百分率）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'elite_sword_range_max', upgrade_id: 'eliteSword', value_name: 'range_max', value: 10, memo: '剣の精鋭の確率: 1回に上がる確率（百分率）の幅の最大' }),
  Object.freeze({ flag: 1, id: 'elite_sword_max_percent', upgrade_id: 'eliteSword', value_name: 'max_percent', value: 50, memo: '剣の精鋭の確率: 確率の合計の上限（百分率）' }),
  // 剣の精鋭の能力
  Object.freeze({ flag: 1, id: 'elite_sword_power_gauge', upgrade_id: 'eliteSwordPower', value_name: 'gauge', value: 'attack', memo: '剣の精鋭の能力: 能力が増える精鋭のゲージ（attack＝攻撃）' }),
  Object.freeze({ flag: 1, id: 'elite_sword_power_amount', upgrade_id: 'eliteSwordPower', value_name: 'amount', value: 1, memo: '剣の精鋭の能力: 精鋭1体のポイントに足す量（ポイント）' }),
  Object.freeze({ flag: 1, id: 'elite_sword_power_requires', upgrade_id: 'eliteSwordPower', value_name: 'requires', value: 'eliteSword', memo: '剣の精鋭の能力: これを1回以上取った後だけ出る強化（強化の表の id。剣の精鋭の確率）' }),
  // 盾の精鋭の確率
  Object.freeze({ flag: 1, id: 'elite_shield_gauge', upgrade_id: 'eliteShield', value_name: 'gauge', value: 'defense', memo: '盾の精鋭の確率: 精鋭になる兵のゲージ（defense＝防御）' }),
  Object.freeze({ flag: 1, id: 'elite_shield_range_min', upgrade_id: 'eliteShield', value_name: 'range_min', value: 5, memo: '盾の精鋭の確率: 1回に上がる確率（百分率）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'elite_shield_range_max', upgrade_id: 'eliteShield', value_name: 'range_max', value: 10, memo: '盾の精鋭の確率: 1回に上がる確率（百分率）の幅の最大' }),
  Object.freeze({ flag: 1, id: 'elite_shield_max_percent', upgrade_id: 'eliteShield', value_name: 'max_percent', value: 50, memo: '盾の精鋭の確率: 確率の合計の上限（百分率）' }),
  // 盾の精鋭の能力
  Object.freeze({ flag: 1, id: 'elite_shield_power_gauge', upgrade_id: 'eliteShieldPower', value_name: 'gauge', value: 'defense', memo: '盾の精鋭の能力: 能力が増える精鋭のゲージ（defense＝防御）' }),
  Object.freeze({ flag: 1, id: 'elite_shield_power_amount', upgrade_id: 'eliteShieldPower', value_name: 'amount', value: 1, memo: '盾の精鋭の能力: 精鋭1体のポイントに足す量（ポイント）' }),
  Object.freeze({ flag: 1, id: 'elite_shield_power_requires', upgrade_id: 'eliteShieldPower', value_name: 'requires', value: 'eliteShield', memo: '盾の精鋭の能力: これを1回以上取った後だけ出る強化（強化の表の id。盾の精鋭の確率）' }),
  // ハンマーの精鋭の確率
  Object.freeze({ flag: 1, id: 'elite_hammer_gauge', upgrade_id: 'eliteHammer', value_name: 'gauge', value: 'heal', memo: 'ハンマーの精鋭の確率: 精鋭になる兵のゲージ（heal＝修理）' }),
  Object.freeze({ flag: 1, id: 'elite_hammer_range_min', upgrade_id: 'eliteHammer', value_name: 'range_min', value: 5, memo: 'ハンマーの精鋭の確率: 1回に上がる確率（百分率）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'elite_hammer_range_max', upgrade_id: 'eliteHammer', value_name: 'range_max', value: 10, memo: 'ハンマーの精鋭の確率: 1回に上がる確率（百分率）の幅の最大' }),
  Object.freeze({ flag: 1, id: 'elite_hammer_max_percent', upgrade_id: 'eliteHammer', value_name: 'max_percent', value: 50, memo: 'ハンマーの精鋭の確率: 確率の合計の上限（百分率）' }),
  // ハンマーの精鋭の能力
  Object.freeze({ flag: 1, id: 'elite_hammer_power_gauge', upgrade_id: 'eliteHammerPower', value_name: 'gauge', value: 'heal', memo: 'ハンマーの精鋭の能力: 能力が増える精鋭のゲージ（heal＝修理）' }),
  Object.freeze({ flag: 1, id: 'elite_hammer_power_amount', upgrade_id: 'eliteHammerPower', value_name: 'amount', value: 1, memo: 'ハンマーの精鋭の能力: 精鋭1体のポイントに足す量（ポイント）' }),
  Object.freeze({ flag: 1, id: 'elite_hammer_power_requires', upgrade_id: 'eliteHammerPower', value_name: 'requires', value: 'eliteHammer', memo: 'ハンマーの精鋭の能力: これを1回以上取った後だけ出る強化（強化の表の id。ハンマーの精鋭の確率）' }),
  // 剣の札
  Object.freeze({ flag: 1, id: 'sword_cards_suit', upgrade_id: 'swordCards', value_name: 'suit', value: 'sword', memo: '剣の札: 対象のスート（スートの識別子）' }),
  Object.freeze({ flag: 1, id: 'sword_cards_amount', upgrade_id: 'swordCards', value_name: 'amount', value: 1, memo: '剣の札: 札すべての +◯ が増える量（ポイント）' }),
  // 盾の札
  Object.freeze({ flag: 1, id: 'shield_cards_suit', upgrade_id: 'shieldCards', value_name: 'suit', value: 'shield', memo: '盾の札: 対象のスート（スートの識別子）' }),
  Object.freeze({ flag: 1, id: 'shield_cards_amount', upgrade_id: 'shieldCards', value_name: 'amount', value: 1, memo: '盾の札: 札すべての +◯ が増える量（ポイント）' }),
  // ハンマーの札
  Object.freeze({ flag: 1, id: 'hammer_cards_suit', upgrade_id: 'hammerCards', value_name: 'suit', value: 'potion', memo: 'ハンマーの札: 対象のスート（スートの識別子）' }),
  Object.freeze({ flag: 1, id: 'hammer_cards_amount', upgrade_id: 'hammerCards', value_name: 'amount', value: 1, memo: 'ハンマーの札: 札すべての +◯ が増える量（ポイント）' }),
  // 金貨の札
  Object.freeze({ flag: 1, id: 'gold_cards_suit', upgrade_id: 'goldCards', value_name: 'suit', value: 'muscle', memo: '金貨の札: 対象のスート（スートの識別子）' }),
  Object.freeze({ flag: 1, id: 'gold_cards_amount', upgrade_id: 'goldCards', value_name: 'amount', value: 1, memo: '金貨の札: 札すべての +◯ が増える量（ポイント）' }),
  // 数字 1 の札
  Object.freeze({ flag: 1, id: 'rank1_cards_rank', upgrade_id: 'rank1Cards', value_name: 'rank', value: 1, memo: '数字 1 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank1_cards_amount', upgrade_id: 'rank1Cards', value_name: 'amount', value: 1, memo: '数字 1 の札: 札すべての +◯ が増える量（ポイント）' }),
  // 数字 2 の札
  Object.freeze({ flag: 1, id: 'rank2_cards_rank', upgrade_id: 'rank2Cards', value_name: 'rank', value: 2, memo: '数字 2 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank2_cards_amount', upgrade_id: 'rank2Cards', value_name: 'amount', value: 1, memo: '数字 2 の札: 札すべての +◯ が増える量（ポイント）' }),
  // 数字 3 の札
  Object.freeze({ flag: 1, id: 'rank3_cards_rank', upgrade_id: 'rank3Cards', value_name: 'rank', value: 3, memo: '数字 3 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank3_cards_amount', upgrade_id: 'rank3Cards', value_name: 'amount', value: 1, memo: '数字 3 の札: 札すべての +◯ が増える量（ポイント）' }),
  // 数字 4 の札
  Object.freeze({ flag: 1, id: 'rank4_cards_rank', upgrade_id: 'rank4Cards', value_name: 'rank', value: 4, memo: '数字 4 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank4_cards_amount', upgrade_id: 'rank4Cards', value_name: 'amount', value: 1, memo: '数字 4 の札: 札すべての +◯ が増える量（ポイント）' }),
  // 数字 5 の札
  Object.freeze({ flag: 1, id: 'rank5_cards_rank', upgrade_id: 'rank5Cards', value_name: 'rank', value: 5, memo: '数字 5 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank5_cards_amount', upgrade_id: 'rank5Cards', value_name: 'amount', value: 1, memo: '数字 5 の札: 札すべての +◯ が増える量（ポイント）' }),
  // 数字 6 の札
  Object.freeze({ flag: 1, id: 'rank6_cards_rank', upgrade_id: 'rank6Cards', value_name: 'rank', value: 6, memo: '数字 6 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank6_cards_amount', upgrade_id: 'rank6Cards', value_name: 'amount', value: 1, memo: '数字 6 の札: 札すべての +◯ が増える量（ポイント）' }),
  // 数字 7 の札
  Object.freeze({ flag: 1, id: 'rank7_cards_rank', upgrade_id: 'rank7Cards', value_name: 'rank', value: 7, memo: '数字 7 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank7_cards_amount', upgrade_id: 'rank7Cards', value_name: 'amount', value: 1, memo: '数字 7 の札: 札すべての +◯ が増える量（ポイント）' }),
  // 4スートそろい
  Object.freeze({ flag: 1, id: 'all_suits_amount', upgrade_id: 'allSuits', value_name: 'amount', value: 1, memo: '4スートそろい: 足し分が増える量（ポイント）' }),
  Object.freeze({ flag: 1, id: 'all_suits_max_count', upgrade_id: 'allSuits', value_name: 'max_count', value: 3, memo: '4スートそろい: 取れる回数の上限（回）' }),
  // コンボ
  Object.freeze({ flag: 1, id: 'combo_amount', upgrade_id: 'combo', value_name: 'amount', value: 1, memo: 'コンボ: 束の補正の1枚ごとの量が伸びる量（ポイント）' }),
  Object.freeze({ flag: 1, id: 'combo_max_count', upgrade_id: 'combo', value_name: 'max_count', value: 3, memo: 'コンボ: 取れる回数の上限（回）' }),
  Object.freeze({ flag: 1, id: 'combo_preview_cards', upgrade_id: 'combo', value_name: 'preview_cards', value: 5, memo: 'コンボ: 選択肢の説明が前後を出す束の枚数（枚）' }),
  // アクションポイント
  Object.freeze({ flag: 1, id: 'action_chance_range_min', upgrade_id: 'actionChance', value_name: 'range_min', value: 5, memo: 'アクションポイント: 1回に上がる発動率（百分率）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'action_chance_range_max', upgrade_id: 'actionChance', value_name: 'range_max', value: 10, memo: 'アクションポイント: 1回に上がる発動率（百分率）の幅の最大' }),
  Object.freeze({ flag: 1, id: 'action_chance_max_percent', upgrade_id: 'actionChance', value_name: 'max_percent', value: 50, memo: 'アクションポイント: 発動率の合計の上限（百分率）' }),
  Object.freeze({ flag: 1, id: 'action_chance_actions', upgrade_id: 'actionChance', value_name: 'actions', value: 1, memo: 'アクションポイント: 発動したときに増える行動の数（回）' }),
  // 次の戦闘の間の行動
  Object.freeze({ flag: 1, id: 'battle_action_amount', upgrade_id: 'battleAction', value_name: 'amount', value: 1, memo: '次の戦闘の間の行動: 次の戦闘の間に増える行動の数（回）' }),
  Object.freeze({ flag: 1, id: 'battle_action_after', upgrade_id: 'battleAction', value_name: 'after', value: 'actionChance', memo: '次の戦闘の間の行動: 上限に着いた後だけ出す強化（強化の表の id。アクションポイント）' }),
  // 控えの枠
  Object.freeze({ flag: 1, id: 'hand_slot_amount', upgrade_id: 'handSlot', value_name: 'amount', value: 1, memo: '控えの枠: 増える控えの枠の数（枠）' }),
  Object.freeze({ flag: 1, id: 'hand_slot_max_count', upgrade_id: 'handSlot', value_name: 'max_count', value: 1, memo: '控えの枠: 取れる回数の上限（回）' }),
  // ★1 城の最大 HP（castleMaxHpStar1）
  Object.freeze({ flag: 1, id: 'castle_max_hp_star1_range_min', upgrade_id: 'castleMaxHpStar1', value_name: 'range_min', value: 10, memo: '★1 城の最大 HP: 1回に増える最大 HP（ポイント）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'castle_max_hp_star1_range_max', upgrade_id: 'castleMaxHpStar1', value_name: 'range_max', value: 20, memo: '★1 城の最大 HP: 1回に増える最大 HP（ポイント）の幅の最大' }),
  // ★1 毎ターン 剣の兵（autoSwordStar1）
  Object.freeze({ flag: 1, id: 'auto_sword_star1_gauge', upgrade_id: 'autoSwordStar1', value_name: 'gauge', value: 'attack', memo: '★1 毎ターン 剣の兵: 足すゲージ（attack）' }),
  Object.freeze({ flag: 1, id: 'auto_sword_star1_amount', upgrade_id: 'autoSwordStar1', value_name: 'amount', value: 2, memo: '★1 毎ターン 剣の兵: 毎ターン足すゲージの量（ポイント）' }),
  // ★1 毎ターン 盾の兵（autoShieldStar1）
  Object.freeze({ flag: 1, id: 'auto_shield_star1_gauge', upgrade_id: 'autoShieldStar1', value_name: 'gauge', value: 'defense', memo: '★1 毎ターン 盾の兵: 足すゲージ（defense）' }),
  Object.freeze({ flag: 1, id: 'auto_shield_star1_amount', upgrade_id: 'autoShieldStar1', value_name: 'amount', value: 2, memo: '★1 毎ターン 盾の兵: 毎ターン足すゲージの量（ポイント）' }),
  // ★1 毎ターン ハンマーの兵（autoHammerStar1）
  Object.freeze({ flag: 1, id: 'auto_hammer_star1_gauge', upgrade_id: 'autoHammerStar1', value_name: 'gauge', value: 'heal', memo: '★1 毎ターン ハンマーの兵: 足すゲージ（heal）' }),
  Object.freeze({ flag: 1, id: 'auto_hammer_star1_amount', upgrade_id: 'autoHammerStar1', value_name: 'amount', value: 2, memo: '★1 毎ターン ハンマーの兵: 毎ターン足すゲージの量（ポイント）' }),
  // ★1 数字 1 の札（rank1CardsStar1）
  Object.freeze({ flag: 1, id: 'rank1_cards_star1_rank', upgrade_id: 'rank1CardsStar1', value_name: 'rank', value: 1, memo: '★1 数字 1 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank1_cards_star1_amount', upgrade_id: 'rank1CardsStar1', value_name: 'amount', value: 2, memo: '★1 数字 1 の札: 札すべての +◯ が増える量（ポイント）' }),
  // ★1 数字 2 の札（rank2CardsStar1）
  Object.freeze({ flag: 1, id: 'rank2_cards_star1_rank', upgrade_id: 'rank2CardsStar1', value_name: 'rank', value: 2, memo: '★1 数字 2 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank2_cards_star1_amount', upgrade_id: 'rank2CardsStar1', value_name: 'amount', value: 2, memo: '★1 数字 2 の札: 札すべての +◯ が増える量（ポイント）' }),
  // ★1 数字 3 の札（rank3CardsStar1）
  Object.freeze({ flag: 1, id: 'rank3_cards_star1_rank', upgrade_id: 'rank3CardsStar1', value_name: 'rank', value: 3, memo: '★1 数字 3 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank3_cards_star1_amount', upgrade_id: 'rank3CardsStar1', value_name: 'amount', value: 2, memo: '★1 数字 3 の札: 札すべての +◯ が増える量（ポイント）' }),
  // ★1 数字 4 の札（rank4CardsStar1）
  Object.freeze({ flag: 1, id: 'rank4_cards_star1_rank', upgrade_id: 'rank4CardsStar1', value_name: 'rank', value: 4, memo: '★1 数字 4 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank4_cards_star1_amount', upgrade_id: 'rank4CardsStar1', value_name: 'amount', value: 2, memo: '★1 数字 4 の札: 札すべての +◯ が増える量（ポイント）' }),
  // ★1 数字 5 の札（rank5CardsStar1）
  Object.freeze({ flag: 1, id: 'rank5_cards_star1_rank', upgrade_id: 'rank5CardsStar1', value_name: 'rank', value: 5, memo: '★1 数字 5 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank5_cards_star1_amount', upgrade_id: 'rank5CardsStar1', value_name: 'amount', value: 2, memo: '★1 数字 5 の札: 札すべての +◯ が増える量（ポイント）' }),
  // ★1 数字 6 の札（rank6CardsStar1）
  Object.freeze({ flag: 1, id: 'rank6_cards_star1_rank', upgrade_id: 'rank6CardsStar1', value_name: 'rank', value: 6, memo: '★1 数字 6 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank6_cards_star1_amount', upgrade_id: 'rank6CardsStar1', value_name: 'amount', value: 2, memo: '★1 数字 6 の札: 札すべての +◯ が増える量（ポイント）' }),
  // ★1 数字 7 の札（rank7CardsStar1）
  Object.freeze({ flag: 1, id: 'rank7_cards_star1_rank', upgrade_id: 'rank7CardsStar1', value_name: 'rank', value: 7, memo: '★1 数字 7 の札: 対象の数字' }),
  Object.freeze({ flag: 1, id: 'rank7_cards_star1_amount', upgrade_id: 'rank7CardsStar1', value_name: 'amount', value: 2, memo: '★1 数字 7 の札: 札すべての +◯ が増える量（ポイント）' }),
  // ★1 剣の精鋭の確率（eliteSwordStar1）
  Object.freeze({ flag: 1, id: 'elite_sword_star1_gauge', upgrade_id: 'eliteSwordStar1', value_name: 'gauge', value: 'attack', memo: '★1 剣の精鋭の確率: 精鋭になる兵のゲージ（attack）' }),
  Object.freeze({ flag: 1, id: 'elite_sword_star1_range_min', upgrade_id: 'eliteSwordStar1', value_name: 'range_min', value: 10, memo: '★1 剣の精鋭の確率: 1回に上がる確率（百分率）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'elite_sword_star1_range_max', upgrade_id: 'eliteSwordStar1', value_name: 'range_max', value: 20, memo: '★1 剣の精鋭の確率: 1回に上がる確率（百分率）の幅の最大' }),
  Object.freeze({ flag: 1, id: 'elite_sword_star1_max_percent', upgrade_id: 'eliteSwordStar1', value_name: 'max_percent', value: 100, memo: '★1 剣の精鋭の確率: この行だけの確率の上限（百分率。1回しか取らないので実際には効かない）' }),
  // ★1 盾の精鋭の確率（eliteShieldStar1）
  Object.freeze({ flag: 1, id: 'elite_shield_star1_gauge', upgrade_id: 'eliteShieldStar1', value_name: 'gauge', value: 'defense', memo: '★1 盾の精鋭の確率: 精鋭になる兵のゲージ（defense）' }),
  Object.freeze({ flag: 1, id: 'elite_shield_star1_range_min', upgrade_id: 'eliteShieldStar1', value_name: 'range_min', value: 10, memo: '★1 盾の精鋭の確率: 1回に上がる確率（百分率）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'elite_shield_star1_range_max', upgrade_id: 'eliteShieldStar1', value_name: 'range_max', value: 20, memo: '★1 盾の精鋭の確率: 1回に上がる確率（百分率）の幅の最大' }),
  Object.freeze({ flag: 1, id: 'elite_shield_star1_max_percent', upgrade_id: 'eliteShieldStar1', value_name: 'max_percent', value: 100, memo: '★1 盾の精鋭の確率: この行だけの確率の上限（百分率。1回しか取らないので実際には効かない）' }),
  // ★1 ハンマーの精鋭の確率（eliteHammerStar1）
  Object.freeze({ flag: 1, id: 'elite_hammer_star1_gauge', upgrade_id: 'eliteHammerStar1', value_name: 'gauge', value: 'heal', memo: '★1 ハンマーの精鋭の確率: 精鋭になる兵のゲージ（heal）' }),
  Object.freeze({ flag: 1, id: 'elite_hammer_star1_range_min', upgrade_id: 'eliteHammerStar1', value_name: 'range_min', value: 10, memo: '★1 ハンマーの精鋭の確率: 1回に上がる確率（百分率）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'elite_hammer_star1_range_max', upgrade_id: 'eliteHammerStar1', value_name: 'range_max', value: 20, memo: '★1 ハンマーの精鋭の確率: 1回に上がる確率（百分率）の幅の最大' }),
  Object.freeze({ flag: 1, id: 'elite_hammer_star1_max_percent', upgrade_id: 'eliteHammerStar1', value_name: 'max_percent', value: 100, memo: '★1 ハンマーの精鋭の確率: この行だけの確率の上限（百分率。1回しか取らないので実際には効かない）' }),
  // ★1 剣の精鋭の能力（eliteSwordPowerStar1）
  Object.freeze({ flag: 1, id: 'elite_sword_power_star1_gauge', upgrade_id: 'eliteSwordPowerStar1', value_name: 'gauge', value: 'attack', memo: '★1 剣の精鋭の能力: 能力が増える精鋭のゲージ（attack）' }),
  Object.freeze({ flag: 1, id: 'elite_sword_power_star1_amount', upgrade_id: 'eliteSwordPowerStar1', value_name: 'amount', value: 2, memo: '★1 剣の精鋭の能力: 精鋭1体のポイントに足す量（ポイント）' }),
  // ★1 盾の精鋭の能力（eliteShieldPowerStar1）
  Object.freeze({ flag: 1, id: 'elite_shield_power_star1_gauge', upgrade_id: 'eliteShieldPowerStar1', value_name: 'gauge', value: 'defense', memo: '★1 盾の精鋭の能力: 能力が増える精鋭のゲージ（defense）' }),
  Object.freeze({ flag: 1, id: 'elite_shield_power_star1_amount', upgrade_id: 'eliteShieldPowerStar1', value_name: 'amount', value: 2, memo: '★1 盾の精鋭の能力: 精鋭1体のポイントに足す量（ポイント）' }),
  // ★1 ハンマーの精鋭の能力（eliteHammerPowerStar1）
  Object.freeze({ flag: 1, id: 'elite_hammer_power_star1_gauge', upgrade_id: 'eliteHammerPowerStar1', value_name: 'gauge', value: 'heal', memo: '★1 ハンマーの精鋭の能力: 能力が増える精鋭のゲージ（heal）' }),
  Object.freeze({ flag: 1, id: 'elite_hammer_power_star1_amount', upgrade_id: 'eliteHammerPowerStar1', value_name: 'amount', value: 2, memo: '★1 ハンマーの精鋭の能力: 精鋭1体のポイントに足す量（ポイント）' }),
  // ★1 控えの枠（handSlotStar1）
  Object.freeze({ flag: 1, id: 'hand_slot_star1_amount', upgrade_id: 'handSlotStar1', value_name: 'amount', value: 1, memo: '★1 控えの枠: 増える控えの枠の数（枠）' }),
  Object.freeze({ flag: 1, id: 'hand_slot_star1_max_count', upgrade_id: 'handSlotStar1', value_name: 'max_count', value: 1, memo: '★1 控えの枠: 取れる回数の上限（回）' }),
  // ★2 剣の札（swordCardsStar2）
  Object.freeze({ flag: 1, id: 'sword_cards_star2_suit', upgrade_id: 'swordCardsStar2', value_name: 'suit', value: 'sword', memo: '★2 剣の札: 対象のスート（スートの識別子）' }),
  Object.freeze({ flag: 1, id: 'sword_cards_star2_amount', upgrade_id: 'swordCardsStar2', value_name: 'amount', value: 2, memo: '★2 剣の札: 札すべての +◯ が増える量（ポイント）' }),
  // ★2 盾の札（shieldCardsStar2）
  Object.freeze({ flag: 1, id: 'shield_cards_star2_suit', upgrade_id: 'shieldCardsStar2', value_name: 'suit', value: 'shield', memo: '★2 盾の札: 対象のスート（スートの識別子）' }),
  Object.freeze({ flag: 1, id: 'shield_cards_star2_amount', upgrade_id: 'shieldCardsStar2', value_name: 'amount', value: 2, memo: '★2 盾の札: 札すべての +◯ が増える量（ポイント）' }),
  // ★2 ハンマーの札（hammerCardsStar2）
  Object.freeze({ flag: 1, id: 'hammer_cards_star2_suit', upgrade_id: 'hammerCardsStar2', value_name: 'suit', value: 'potion', memo: '★2 ハンマーの札: 対象のスート（スートの識別子）' }),
  Object.freeze({ flag: 1, id: 'hammer_cards_star2_amount', upgrade_id: 'hammerCardsStar2', value_name: 'amount', value: 2, memo: '★2 ハンマーの札: 札すべての +◯ が増える量（ポイント）' }),
  // ★2 金貨の札（goldCardsStar2）
  Object.freeze({ flag: 1, id: 'gold_cards_star2_suit', upgrade_id: 'goldCardsStar2', value_name: 'suit', value: 'muscle', memo: '★2 金貨の札: 対象のスート（スートの識別子）' }),
  Object.freeze({ flag: 1, id: 'gold_cards_star2_amount', upgrade_id: 'goldCardsStar2', value_name: 'amount', value: 2, memo: '★2 金貨の札: 札すべての +◯ が増える量（ポイント）' }),
  // ★2 アクションポイント（actionChanceStar2）
  Object.freeze({ flag: 1, id: 'action_chance_star2_range_min', upgrade_id: 'actionChanceStar2', value_name: 'range_min', value: 10, memo: '★2 アクションポイント: 1回に上がる発動率（百分率）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'action_chance_star2_range_max', upgrade_id: 'actionChanceStar2', value_name: 'range_max', value: 20, memo: '★2 アクションポイント: 1回に上がる発動率（百分率）の幅の最大' }),
  Object.freeze({ flag: 1, id: 'action_chance_star2_max_percent', upgrade_id: 'actionChanceStar2', value_name: 'max_percent', value: 100, memo: '★2 アクションポイント: この行だけの発動率の上限（百分率。1回しか取らないので実際には効かない）' }),
  Object.freeze({ flag: 1, id: 'action_chance_star2_actions', upgrade_id: 'actionChanceStar2', value_name: 'actions', value: 1, memo: '★2 アクションポイント: 発動したときに増える行動の数（回）' }),
  // ★2 コンボ（comboStar2）
  Object.freeze({ flag: 1, id: 'combo_star2_amount', upgrade_id: 'comboStar2', value_name: 'amount', value: 1, memo: '★2 コンボ: 束の補正の1枚ごとの量が伸びる量（ポイント）' }),
  Object.freeze({ flag: 1, id: 'combo_star2_max_count', upgrade_id: 'comboStar2', value_name: 'max_count', value: 1, memo: '★2 コンボ: 取れる回数の上限（回）' }),
  Object.freeze({ flag: 1, id: 'combo_star2_preview_cards', upgrade_id: 'comboStar2', value_name: 'preview_cards', value: 5, memo: '★2 コンボ: 選択肢の説明が前後を出す束の枚数（枚）' }),
  // ★2 全ての兵（allTroopsStar2）
  Object.freeze({ flag: 1, id: 'all_troops_star2_amount', upgrade_id: 'allTroopsStar2', value_name: 'amount', value: 1, memo: '★2 全ての兵: 全部の札の +◯ が増える量（ポイント）' }),
  // ★2 剣の精鋭の確率（eliteSwordStar2）
  Object.freeze({ flag: 1, id: 'elite_sword_star2_gauge', upgrade_id: 'eliteSwordStar2', value_name: 'gauge', value: 'attack', memo: '★2 剣の精鋭の確率: 精鋭になる兵のゲージ（attack）' }),
  Object.freeze({ flag: 1, id: 'elite_sword_star2_range_min', upgrade_id: 'eliteSwordStar2', value_name: 'range_min', value: 50, memo: '★2 剣の精鋭の確率: 1回に上がる確率（百分率）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'elite_sword_star2_range_max', upgrade_id: 'eliteSwordStar2', value_name: 'range_max', value: 50, memo: '★2 剣の精鋭の確率: 1回に上がる確率（百分率）の幅の最大' }),
  Object.freeze({ flag: 1, id: 'elite_sword_star2_max_percent', upgrade_id: 'eliteSwordStar2', value_name: 'max_percent', value: 100, memo: '★2 剣の精鋭の確率: この行だけの確率の上限（百分率。1回しか取らないので実際には効かない）' }),
  // ★2 盾の精鋭の確率（eliteShieldStar2）
  Object.freeze({ flag: 1, id: 'elite_shield_star2_gauge', upgrade_id: 'eliteShieldStar2', value_name: 'gauge', value: 'defense', memo: '★2 盾の精鋭の確率: 精鋭になる兵のゲージ（defense）' }),
  Object.freeze({ flag: 1, id: 'elite_shield_star2_range_min', upgrade_id: 'eliteShieldStar2', value_name: 'range_min', value: 50, memo: '★2 盾の精鋭の確率: 1回に上がる確率（百分率）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'elite_shield_star2_range_max', upgrade_id: 'eliteShieldStar2', value_name: 'range_max', value: 50, memo: '★2 盾の精鋭の確率: 1回に上がる確率（百分率）の幅の最大' }),
  Object.freeze({ flag: 1, id: 'elite_shield_star2_max_percent', upgrade_id: 'eliteShieldStar2', value_name: 'max_percent', value: 100, memo: '★2 盾の精鋭の確率: この行だけの確率の上限（百分率。1回しか取らないので実際には効かない）' }),
  // ★2 ハンマーの精鋭の確率（eliteHammerStar2）
  Object.freeze({ flag: 1, id: 'elite_hammer_star2_gauge', upgrade_id: 'eliteHammerStar2', value_name: 'gauge', value: 'heal', memo: '★2 ハンマーの精鋭の確率: 精鋭になる兵のゲージ（heal）' }),
  Object.freeze({ flag: 1, id: 'elite_hammer_star2_range_min', upgrade_id: 'eliteHammerStar2', value_name: 'range_min', value: 50, memo: '★2 ハンマーの精鋭の確率: 1回に上がる確率（百分率）の幅の最小' }),
  Object.freeze({ flag: 1, id: 'elite_hammer_star2_range_max', upgrade_id: 'eliteHammerStar2', value_name: 'range_max', value: 50, memo: '★2 ハンマーの精鋭の確率: 1回に上がる確率（百分率）の幅の最大' }),
  Object.freeze({ flag: 1, id: 'elite_hammer_star2_max_percent', upgrade_id: 'eliteHammerStar2', value_name: 'max_percent', value: 100, memo: '★2 ハンマーの精鋭の確率: この行だけの確率の上限（百分率。1回しか取らないので実際には効かない）' }),
  // ★2 城のシールド（castleShieldStar2）
  Object.freeze({ flag: 1, id: 'castle_shield_star2_amount', upgrade_id: 'castleShieldStar2', value_name: 'amount', value: 3, memo: '★2 城のシールド: 城のシールドの量（ポイント）' }),
  // ★2 勝利後の回復（victoryHealStar2）
  Object.freeze({ flag: 1, id: 'victory_heal_star2_amount', upgrade_id: 'victoryHealStar2', value_name: 'amount', value: 10, memo: '★2 勝利後の回復: 勝利後に回復する城の HP（ポイント）' }),
  // ★3 常時 行動（steadyActionsStar3）
  Object.freeze({ flag: 1, id: 'steady_actions_star3_amount', upgrade_id: 'steadyActionsStar3', value_name: 'amount', value: 1, memo: '★3 常時 行動: 毎ターンの基本の行動回数に足す数（回）' }),
  // ★3 城が一度だけ倒れない（castleEndureStar3）
  Object.freeze({ flag: 1, id: 'castle_endure_star3_amount', upgrade_id: 'castleEndureStar3', value_name: 'amount', value: 30, memo: '★3 城が一度だけ倒れない: 残る HP の最大 HP に対する百分率（切り捨て。最低 1）' }),

  // ★3 控えに置くが無料（freeHoldStar3）
  Object.freeze({ flag: 1, id: 'free_hold_star3_amount', upgrade_id: 'freeHoldStar3', value_name: 'amount', value: 1, memo: '★3 控えに置くが無料: 控えに置くときに減る行動の数（回）' }),

  // ★3 ジョーカーがすぐ戻る（jokerReturnStar3）
  Object.freeze({ flag: 1, id: 'joker_return_star3_amount', upgrade_id: 'jokerReturnStar3', value_name: 'amount', value: 1, memo: '★3 ジョーカーがすぐ戻る: 1戦闘に控えへ戻る回数（回）' }),

  // ★3 総攻撃（releaseAllStar3）
  Object.freeze({ flag: 1, id: 'release_all_star3_amount', upgrade_id: 'releaseAllStar3', value_name: 'amount', value: 1, memo: '★3 総攻撃: 1ターンに総攻撃できる回数（回）' }),

  // ★3 状態異常防御（ailmentGuardStar3）
  Object.freeze({ flag: 1, id: 'ailment_guard_star3_amount', upgrade_id: 'ailmentGuardStar3', value_name: 'amount', value: 1, memo: '★3 状態異常防御: 1戦闘に敵の妨害を防ぐ回数（回）' }),

  // ★3 列（columnSlotStar3）
  Object.freeze({ flag: 1, id: 'column_slot_star3_amount', upgrade_id: 'columnSlotStar3', value_name: 'amount', value: 1, memo: '★3 列: 増える列の数（本）' }),

  // ★3 ジョーカー（extraJokerStar3）
  Object.freeze({ flag: 1, id: 'extra_joker_star3_amount', upgrade_id: 'extraJokerStar3', value_name: 'amount', value: 1, memo: '★3 ジョーカー: 増えるジョーカーの札の枚数（枚）' }),

  // ★3 英雄を2種類同時に選べる（heroSlotStar3）
  Object.freeze({ flag: 1, id: 'hero_slot_star3_amount', upgrade_id: 'heroSlotStar3', value_name: 'amount', value: 1, memo: '★3 英雄の枠: 増える英雄の枠の数（つ。英雄の枠は2つまで）' }),
]);
