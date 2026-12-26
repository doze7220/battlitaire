/**
 * 責務: マスターの英雄のスキルデータの表（1行＝英雄の値1つ。レベルごとの値は1行＝1レベル）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝`<英雄の識別子を小文字と _ に直したもの>_<値の名前>`（レベルごとの値は後ろに `_<level>`。`saint_repair_percent_1`・`martial_artist_power_start`）、
 * `hero_id`＝英雄の表（`js/master/heroes.js`）の `id`（そのまま）、`level`＝レベル（1 から。レベルによらない値は空）、`value_name`＝値の名前、`value`＝値（数・文字）、
 * `memo`＝`<英雄の名前>: <値の意味と単位>`（レベルごとの値は `（Lv N）`。コードは読まない）。
 * 値の名前と `RULES.heroes` の設定の置き場の対応は `js/rules/buildHeroes.js` の `HERO_VALUE_DEFS`、英雄に要る値は同じファイルの `HERO_EFFECT_NEEDS`・`HERO_AFTER_NEEDS` だけが持つ（ここには書き写さない）。英雄が持たない値は行を書かない。
 * レベルごとの値は列（Lv1〜Lv5）にせず、1行＝1レベルで書く（レベルの上限を増やしても列を足さずに済む）。`level` は 1 から抜けなく・重ならずに並べ、行の並びによらず `level` の順に並ぶ。
 * 英雄のレベルの上限は、その英雄のレベルごとの行の数で決まる（値の名前ごとに数え、いちばん多い数。レベルごとの値がなければ 1。行を足すと上限が上がる）。値の名前ごとの行は「1 から上限まで全部」か「Lv1 の1行だけ（全レベル同じ値。`levelValueOf`・`heroPowerOf` が最後の値を使う）」のどちらかで、どちらでもなければ起動で Error になる（`js/rules/buildHeroes.js`）。
 * 2行以上あるレベルごとの値が1種類だけの英雄（Lv1 の1行だけの値は数えない。武道家も当たる）は、その値の最後のレベルの行を書き忘れると上限が下がるだけで Error にならない。行を消すときは上限を目で確かめる。
 * `link_suit`（放つ計算でつなぐスート）の行は、効き目 `income` の英雄では要る値で、消すと起動で Error になる。ほかの英雄では消しても起動で Error にならない（行を消すと、その英雄の札が区切りを切るようになる）。
 * レベルごとの値は、試遊で決め直す値である（今の並びは仮）。行の並びに意味はない（組み立てる並びは `buildHeroes.js` が決める）。
 * この分け方にした理由: 英雄によって持つ値の種類も数もレベルごとの並びの長さも違うので、1行＝1値にすれば、1つの表に並べ切れる。
 * 英雄を外すとき（`flag` を 0 にするとき。`js/master/heroes.js` の先頭のコメントを参照）は、英雄の表のその英雄の行と、この表のその英雄の行も `flag` を 0 にする。
 */

/**
 * 英雄のスキルデータの表。1行＝英雄の値1つ（並びの扱いは先頭のコメントを参照）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, hero_id: string, level: number|null, value_name: string, value: number|string, memo: string}>>}
 */
export const HERO_SKILLS = Object.freeze([
  Object.freeze({ flag: 1, id: 'newbie_unit', hero_id: 'newbie', level: null, value_name: 'unit', value: 'attack', memo: '見習い勇者: 兵のゲージ（attack＝攻撃）' }),
  Object.freeze({ flag: 1, id: 'newbie_power_start', hero_id: 'newbie', level: null, value_name: 'power_start', value: 1, memo: '見習い勇者: 兵の強さの初め（ポイント）' }),
  Object.freeze({ flag: 1, id: 'newbie_power_step', hero_id: 'newbie', level: null, value_name: 'power_step', value: 1, memo: '見習い勇者: 放つたびに兵の強さが伸びる量（ポイント）' }),
  Object.freeze({ flag: 1, id: 'newbie_power_cap_1', hero_id: 'newbie', level: 1, value_name: 'power_cap', value: 10, memo: '見習い勇者: 兵の強さの伸びの上限（ポイント。強さは 初めの値 ＋ この値 まで）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'newbie_power_cap_2', hero_id: 'newbie', level: 2, value_name: 'power_cap', value: 15, memo: '見習い勇者: 兵の強さの伸びの上限（ポイント。強さは 初めの値 ＋ この値 まで）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'newbie_power_cap_3', hero_id: 'newbie', level: 3, value_name: 'power_cap', value: 20, memo: '見習い勇者: 兵の強さの伸びの上限（ポイント。強さは 初めの値 ＋ この値 まで）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'newbie_power_cap_4', hero_id: 'newbie', level: 4, value_name: 'power_cap', value: 25, memo: '見習い勇者: 兵の強さの伸びの上限（ポイント。強さは 初めの値 ＋ この値 まで）（Lv 4）' }),
  Object.freeze({ flag: 1, id: 'newbie_power_cap_5', hero_id: 'newbie', level: 5, value_name: 'power_cap', value: 30, memo: '見習い勇者: 兵の強さの伸びの上限（ポイント。強さは 初めの値 ＋ この値 まで）（Lv 5）' }),
  Object.freeze({ flag: 1, id: 'saint_repair_percent_1', hero_id: 'saint', level: 1, value_name: 'repair_percent', value: 0, memo: '聖女: 防いだ量のうち城の修理に回す割合（百分率）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'saint_repair_percent_2', hero_id: 'saint', level: 2, value_name: 'repair_percent', value: 50, memo: '聖女: 防いだ量のうち城の修理に回す割合（百分率）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'saint_repair_percent_3', hero_id: 'saint', level: 3, value_name: 'repair_percent', value: 100, memo: '聖女: 防いだ量のうち城の修理に回す割合（百分率）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'berserker_unit', hero_id: 'berserker', level: null, value_name: 'unit', value: 'attack', memo: '狂戦士: 束の兵を付け替えるゲージ（attack＝攻撃）' }),
  Object.freeze({ flag: 1, id: 'berserker_bonus_percent_1', hero_id: 'berserker', level: 1, value_name: 'bonus_percent', value: 0, memo: '狂戦士: 区切りごとの量への上乗せの割合（百分率）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'berserker_bonus_percent_2', hero_id: 'berserker', level: 2, value_name: 'bonus_percent', value: 20, memo: '狂戦士: 区切りごとの量への上乗せの割合（百分率）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'berserker_bonus_percent_3', hero_id: 'berserker', level: 3, value_name: 'bonus_percent', value: 40, memo: '狂戦士: 区切りごとの量への上乗せの割合（百分率）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'merchant_gauge', hero_id: 'merchant', level: null, value_name: 'gauge', value: 'muscle', memo: '商人: ターンの頭に足すゲージ（muscle＝力こぶ）' }),
  Object.freeze({ flag: 1, id: 'merchant_income_amount_1', hero_id: 'merchant', level: 1, value_name: 'income_amount', value: 1, memo: '商人: ターンの頭に足す量（ポイント）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'merchant_income_amount_2', hero_id: 'merchant', level: 2, value_name: 'income_amount', value: 2, memo: '商人: ターンの頭に足す量（ポイント）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'merchant_income_amount_3', hero_id: 'merchant', level: 3, value_name: 'income_amount', value: 3, memo: '商人: ターンの頭に足す量（ポイント）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'merchant_income_amount_4', hero_id: 'merchant', level: 4, value_name: 'income_amount', value: 4, memo: '商人: ターンの頭に足す量（ポイント）（Lv 4）' }),
  Object.freeze({ flag: 1, id: 'merchant_income_amount_5', hero_id: 'merchant', level: 5, value_name: 'income_amount', value: 5, memo: '商人: ターンの頭に足す量（ポイント）（Lv 5）' }),
  Object.freeze({ flag: 1, id: 'merchant_link_suit', hero_id: 'merchant', level: null, value_name: 'link_suit', value: 'muscle', memo: '商人: 放つ計算で金貨の札1枚として数えるスート（muscle＝金貨）' }),
  Object.freeze({ flag: 1, id: 'elf_archer_power_1', hero_id: 'elf', level: 1, value_name: 'archer_power', value: 2, memo: 'エルフ: 城の弓兵が攻防で与える剣の強さ（ポイント）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'elf_archer_power_2', hero_id: 'elf', level: 2, value_name: 'archer_power', value: 3, memo: 'エルフ: 城の弓兵が攻防で与える剣の強さ（ポイント）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'elf_archer_power_3', hero_id: 'elf', level: 3, value_name: 'archer_power', value: 4, memo: 'エルフ: 城の弓兵が攻防で与える剣の強さ（ポイント）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'elf_archer_power_4', hero_id: 'elf', level: 4, value_name: 'archer_power', value: 5, memo: 'エルフ: 城の弓兵が攻防で与える剣の強さ（ポイント）（Lv 4）' }),
  Object.freeze({ flag: 1, id: 'elf_archer_power_5', hero_id: 'elf', level: 5, value_name: 'archer_power', value: 6, memo: 'エルフ: 城の弓兵が攻防で与える剣の強さ（ポイント）（Lv 5）' }),
  Object.freeze({ flag: 1, id: 'cavalry_unit', hero_id: 'cavalry', level: null, value_name: 'unit', value: 'attack', memo: '騎兵: 兵のゲージ（attack＝攻撃）' }),
  Object.freeze({ flag: 1, id: 'cavalry_vanguard_power_1', hero_id: 'cavalry', level: 1, value_name: 'vanguard_power', value: 7, memo: '騎兵: 出る兵の強さ（ポイント）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'cavalry_vanguard_power_2', hero_id: 'cavalry', level: 2, value_name: 'vanguard_power', value: 8, memo: '騎兵: 出る兵の強さ（ポイント）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'cavalry_vanguard_power_3', hero_id: 'cavalry', level: 3, value_name: 'vanguard_power', value: 9, memo: '騎兵: 出る兵の強さ（ポイント）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'cavalry_vanguard_power_4', hero_id: 'cavalry', level: 4, value_name: 'vanguard_power', value: 10, memo: '騎兵: 出る兵の強さ（ポイント）（Lv 4）' }),
  Object.freeze({ flag: 1, id: 'cavalry_vanguard_power_5', hero_id: 'cavalry', level: 5, value_name: 'vanguard_power', value: 11, memo: '騎兵: 出る兵の強さ（ポイント）（Lv 5）' }),
  Object.freeze({ flag: 1, id: 'paladin_unit', hero_id: 'paladin', level: null, value_name: 'unit', value: 'defense', memo: '聖騎士: 束の兵を付け替えるゲージ（defense＝防御）' }),
  Object.freeze({ flag: 1, id: 'paladin_bonus_percent_1', hero_id: 'paladin', level: 1, value_name: 'bonus_percent', value: 0, memo: '聖騎士: 区切りごとの量への上乗せの割合（百分率）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'paladin_bonus_percent_2', hero_id: 'paladin', level: 2, value_name: 'bonus_percent', value: 20, memo: '聖騎士: 区切りごとの量への上乗せの割合（百分率）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'paladin_bonus_percent_3', hero_id: 'paladin', level: 3, value_name: 'bonus_percent', value: 40, memo: '聖騎士: 区切りごとの量への上乗せの割合（百分率）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'warder_barrier_amount_1', hero_id: 'warder', level: 1, value_name: 'barrier_amount', value: 2, memo: '結界師: 城の結界が受け止める量（ポイント）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'warder_barrier_amount_2', hero_id: 'warder', level: 2, value_name: 'barrier_amount', value: 3, memo: '結界師: 城の結界が受け止める量（ポイント）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'warder_barrier_amount_3', hero_id: 'warder', level: 3, value_name: 'barrier_amount', value: 4, memo: '結界師: 城の結界が受け止める量（ポイント）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'warder_barrier_amount_4', hero_id: 'warder', level: 4, value_name: 'barrier_amount', value: 5, memo: '結界師: 城の結界が受け止める量（ポイント）（Lv 4）' }),
  Object.freeze({ flag: 1, id: 'warder_barrier_amount_5', hero_id: 'warder', level: 5, value_name: 'barrier_amount', value: 6, memo: '結界師: 城の結界が受け止める量（ポイント）（Lv 5）' }),
  Object.freeze({ flag: 1, id: 'foreman_unit', hero_id: 'foreman', level: null, value_name: 'unit', value: 'heal', memo: '親方: 兵のゲージ（heal＝修理）' }),
  Object.freeze({ flag: 1, id: 'foreman_mend_amount_1', hero_id: 'foreman', level: 1, value_name: 'mend_amount', value: 2, memo: '親方: 攻防の修理の段で城が直る量（ポイント）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'foreman_mend_amount_2', hero_id: 'foreman', level: 2, value_name: 'mend_amount', value: 4, memo: '親方: 攻防の修理の段で城が直る量（ポイント）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'foreman_mend_amount_3', hero_id: 'foreman', level: 3, value_name: 'mend_amount', value: 6, memo: '親方: 攻防の修理の段で城が直る量（ポイント）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'foreman_troop_power_1', hero_id: 'foreman', level: 1, value_name: 'troop_power', value: 7, memo: '親方: 出る修理の兵の強さ（ポイント）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'foreman_troop_power_2', hero_id: 'foreman', level: 2, value_name: 'troop_power', value: 9, memo: '親方: 出る修理の兵の強さ（ポイント）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'foreman_troop_power_3', hero_id: 'foreman', level: 3, value_name: 'troop_power', value: 11, memo: '親方: 出る修理の兵の強さ（ポイント）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'foreman_link_suit', hero_id: 'foreman', level: null, value_name: 'link_suit', value: 'potion', memo: '親方: 放つ計算で修理の札1枚として数えるスート（potion＝ハンマー）' }),
  Object.freeze({ flag: 1, id: 'prophet_peek_count_1', hero_id: 'prophet', level: 1, value_name: 'peek_count', value: 1, memo: '予言者: 山札の一番上に足して見える枚数（枚）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'prophet_peek_count_2', hero_id: 'prophet', level: 2, value_name: 'peek_count', value: 2, memo: '予言者: 山札の一番上に足して見える枚数（枚）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'prophet_peek_count_3', hero_id: 'prophet', level: 3, value_name: 'peek_count', value: 3, memo: '予言者: 山札の一番上に足して見える枚数（枚）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'prophet_peek_count_4', hero_id: 'prophet', level: 4, value_name: 'peek_count', value: 4, memo: '予言者: 山札の一番上に足して見える枚数（枚）（Lv 4）' }),
  Object.freeze({ flag: 1, id: 'prophet_peek_count_5', hero_id: 'prophet', level: 5, value_name: 'peek_count', value: 5, memo: '予言者: 山札の一番上に足して見える枚数（枚）（Lv 5）' }),
  Object.freeze({ flag: 1, id: 'martial_artist_unit', hero_id: 'martialArtist', level: null, value_name: 'unit', value: 'attack', memo: '武道家: 兵のゲージ（attack＝攻撃）' }),
  Object.freeze({ flag: 1, id: 'martial_artist_power_start', hero_id: 'martialArtist', level: null, value_name: 'power_start', value: 6, memo: '武道家: 兵の強さ（ポイント。伸びないのでいつも同じ）' }),
  Object.freeze({ flag: 1, id: 'martial_artist_power_step', hero_id: 'martialArtist', level: null, value_name: 'power_step', value: 0, memo: '武道家: 放つたびに兵の強さが伸びる量（ポイント。伸びない）' }),
  Object.freeze({ flag: 1, id: 'martial_artist_power_cap_1', hero_id: 'martialArtist', level: 1, value_name: 'power_cap', value: 0, memo: '武道家: 兵の強さの伸びの上限（ポイント。伸びないので 0。どのレベルもこの1行を使う）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'martial_artist_hand_return_chance_1', hero_id: 'martialArtist', level: 1, value_name: 'hand_return_chance', value: 0.3, memo: '武道家: 攻防の後に控えへ戻る確率（0〜1）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'martial_artist_hand_return_chance_2', hero_id: 'martialArtist', level: 2, value_name: 'hand_return_chance', value: 0.4, memo: '武道家: 攻防の後に控えへ戻る確率（0〜1）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'martial_artist_hand_return_chance_3', hero_id: 'martialArtist', level: 3, value_name: 'hand_return_chance', value: 0.5, memo: '武道家: 攻防の後に控えへ戻る確率（0〜1）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'martial_artist_hand_return_chance_4', hero_id: 'martialArtist', level: 4, value_name: 'hand_return_chance', value: 0.6, memo: '武道家: 攻防の後に控えへ戻る確率（0〜1）（Lv 4）' }),
  Object.freeze({ flag: 1, id: 'martial_artist_hand_return_chance_5', hero_id: 'martialArtist', level: 5, value_name: 'hand_return_chance', value: 0.8, memo: '武道家: 攻防の後に控えへ戻る確率（0〜1）（Lv 5）' }),
  Object.freeze({ flag: 1, id: 'general_unit', hero_id: 'general', level: null, value_name: 'unit', value: 'attack', memo: '将軍: 精鋭の確率を上げる兵のゲージ（attack＝攻撃）' }),
  Object.freeze({ flag: 1, id: 'general_elite_add_percent_1', hero_id: 'general', level: 1, value_name: 'elite_add_percent', value: 10, memo: '将軍: 今の精鋭の確率に足す値（百分率）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'general_elite_add_percent_2', hero_id: 'general', level: 2, value_name: 'elite_add_percent', value: 15, memo: '将軍: 今の精鋭の確率に足す値（百分率）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'general_elite_add_percent_3', hero_id: 'general', level: 3, value_name: 'elite_add_percent', value: 20, memo: '将軍: 今の精鋭の確率に足す値（百分率）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'general_elite_add_percent_4', hero_id: 'general', level: 4, value_name: 'elite_add_percent', value: 25, memo: '将軍: 今の精鋭の確率に足す値（百分率）（Lv 4）' }),
  Object.freeze({ flag: 1, id: 'general_elite_add_percent_5', hero_id: 'general', level: 5, value_name: 'elite_add_percent', value: 30, memo: '将軍: 今の精鋭の確率に足す値（百分率）（Lv 5）' }),
  Object.freeze({ flag: 1, id: 'general_elite_factor', hero_id: 'general', level: null, value_name: 'elite_factor', value: 2, memo: '将軍: 足した後の精鋭の確率に掛ける倍率（倍）' }),
  Object.freeze({ flag: 1, id: 'enchanter_card_extra_1', hero_id: 'enchanter', level: 1, value_name: 'card_extra', value: 1, memo: '強化術師: 束の数字の札1枚ごとに増やす兵の量（ポイント）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'enchanter_card_extra_2', hero_id: 'enchanter', level: 2, value_name: 'card_extra', value: 2, memo: '強化術師: 束の数字の札1枚ごとに増やす兵の量（ポイント）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'enchanter_card_extra_3', hero_id: 'enchanter', level: 3, value_name: 'card_extra', value: 3, memo: '強化術師: 束の数字の札1枚ごとに増やす兵の量（ポイント）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'assassin_unit', hero_id: 'assassin', level: null, value_name: 'unit', value: 'attack', memo: '暗殺者: 兵のゲージ（attack＝攻撃）' }),
  Object.freeze({ flag: 1, id: 'assassin_pierce_power_1', hero_id: 'assassin', level: 1, value_name: 'pierce_power', value: 6, memo: '暗殺者: 出る兵の強さ（ポイント）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'assassin_pierce_power_2', hero_id: 'assassin', level: 2, value_name: 'pierce_power', value: 7, memo: '暗殺者: 出る兵の強さ（ポイント）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'assassin_pierce_power_3', hero_id: 'assassin', level: 3, value_name: 'pierce_power', value: 8, memo: '暗殺者: 出る兵の強さ（ポイント）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'assassin_pierce_power_4', hero_id: 'assassin', level: 4, value_name: 'pierce_power', value: 9, memo: '暗殺者: 出る兵の強さ（ポイント）（Lv 4）' }),
  Object.freeze({ flag: 1, id: 'assassin_pierce_power_5', hero_id: 'assassin', level: 5, value_name: 'pierce_power', value: 10, memo: '暗殺者: 出る兵の強さ（ポイント）（Lv 5）' }),
  Object.freeze({ flag: 1, id: 'avenger_riposte_percent_1', hero_id: 'avenger', level: 1, value_name: 'riposte_percent', value: 50, memo: '復讐者: 盾が受けた量のうち敵に返す割合（百分率）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'avenger_riposte_percent_2', hero_id: 'avenger', level: 2, value_name: 'riposte_percent', value: 75, memo: '復讐者: 盾が受けた量のうち敵に返す割合（百分率）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'avenger_riposte_percent_3', hero_id: 'avenger', level: 3, value_name: 'riposte_percent', value: 100, memo: '復讐者: 盾が受けた量のうち敵に返す割合（百分率）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'alchemist_unit', hero_id: 'alchemist', level: null, value_name: 'unit', value: 'muscle', memo: '錬金術師: 束の兵を付け替え、本人の金貨も足すゲージ（muscle＝力こぶ）' }),
  Object.freeze({ flag: 1, id: 'alchemist_bonus_percent_1', hero_id: 'alchemist', level: 1, value_name: 'bonus_percent', value: 0, memo: '錬金術師: 区切りごとの量への上乗せの割合（百分率）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'alchemist_bonus_percent_2', hero_id: 'alchemist', level: 2, value_name: 'bonus_percent', value: 20, memo: '錬金術師: 区切りごとの量への上乗せの割合（百分率）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'alchemist_bonus_percent_3', hero_id: 'alchemist', level: 3, value_name: 'bonus_percent', value: 40, memo: '錬金術師: 区切りごとの量への上乗せの割合（百分率）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'alchemist_mint_amount_1', hero_id: 'alchemist', level: 1, value_name: 'mint_amount', value: 5, memo: '錬金術師: 本人が生む金貨の量（ポイント）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'alchemist_mint_amount_2', hero_id: 'alchemist', level: 2, value_name: 'mint_amount', value: 10, memo: '錬金術師: 本人が生む金貨の量（ポイント）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'alchemist_mint_amount_3', hero_id: 'alchemist', level: 3, value_name: 'mint_amount', value: 15, memo: '錬金術師: 本人が生む金貨の量（ポイント）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'beast_tamer_unit', hero_id: 'beastTamer', level: null, value_name: 'unit', value: 'attack', memo: '獣使い: 束の金貨を付け替える先のゲージ（attack＝攻撃）' }),
  Object.freeze({ flag: 1, id: 'beast_tamer_convert_from', hero_id: 'beastTamer', level: null, value_name: 'convert_from', value: 'muscle', memo: '獣使い: 付け替える元のゲージ（muscle＝力こぶ）' }),
  Object.freeze({ flag: 1, id: 'beast_tamer_card_extra_1', hero_id: 'beastTamer', level: 1, value_name: 'card_extra', value: 1, memo: '獣使い: 束の金貨の札1枚ごとに増やす兵の量（ポイント）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'beast_tamer_card_extra_2', hero_id: 'beastTamer', level: 2, value_name: 'card_extra', value: 2, memo: '獣使い: 束の金貨の札1枚ごとに増やす兵の量（ポイント）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'beast_tamer_card_extra_3', hero_id: 'beastTamer', level: 3, value_name: 'card_extra', value: 3, memo: '獣使い: 束の金貨の札1枚ごとに増やす兵の量（ポイント）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'beast_tamer_card_extra_4', hero_id: 'beastTamer', level: 4, value_name: 'card_extra', value: 4, memo: '獣使い: 束の金貨の札1枚ごとに増やす兵の量（ポイント）（Lv 4）' }),
  Object.freeze({ flag: 1, id: 'beast_tamer_card_extra_5', hero_id: 'beastTamer', level: 5, value_name: 'card_extra', value: 5, memo: '獣使い: 束の金貨の札1枚ごとに増やす兵の量（ポイント）（Lv 5）' }),
  Object.freeze({ flag: 1, id: 'dwarf_unit', hero_id: 'dwarf', level: null, value_name: 'unit', value: 'defense', memo: 'ドワーフ: 束の金貨を付け替える先のゲージ（defense＝防御）' }),
  Object.freeze({ flag: 1, id: 'dwarf_convert_from', hero_id: 'dwarf', level: null, value_name: 'convert_from', value: 'muscle', memo: 'ドワーフ: 付け替える元のゲージ（muscle＝力こぶ）' }),
  Object.freeze({ flag: 1, id: 'dwarf_card_extra_1', hero_id: 'dwarf', level: 1, value_name: 'card_extra', value: 1, memo: 'ドワーフ: 束の金貨の札1枚ごとに増やす兵の量（ポイント）（Lv 1）' }),
  Object.freeze({ flag: 1, id: 'dwarf_card_extra_2', hero_id: 'dwarf', level: 2, value_name: 'card_extra', value: 2, memo: 'ドワーフ: 束の金貨の札1枚ごとに増やす兵の量（ポイント）（Lv 2）' }),
  Object.freeze({ flag: 1, id: 'dwarf_card_extra_3', hero_id: 'dwarf', level: 3, value_name: 'card_extra', value: 3, memo: 'ドワーフ: 束の金貨の札1枚ごとに増やす兵の量（ポイント）（Lv 3）' }),
  Object.freeze({ flag: 1, id: 'dwarf_card_extra_4', hero_id: 'dwarf', level: 4, value_name: 'card_extra', value: 4, memo: 'ドワーフ: 束の金貨の札1枚ごとに増やす兵の量（ポイント）（Lv 4）' }),
  Object.freeze({ flag: 1, id: 'dwarf_card_extra_5', hero_id: 'dwarf', level: 5, value_name: 'card_extra', value: 5, memo: 'ドワーフ: 束の金貨の札1枚ごとに増やす兵の量（ポイント）（Lv 5）' }),
]);
