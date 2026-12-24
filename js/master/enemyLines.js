/**
 * 責務: マスターの敵のせりふの表（1行＝せりふ1つ。どの敵が、どのきっかけの何回目に何を言うか）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝`<敵の識別子を小文字と _ に直したもの>_<きっかけ>_<相手（あれば）>_<回>`、
 * `enemy_id`＝敵の基本データの表（`js/master/enemies.js`）の `id`（そのまま。`demonLord`）、
 * `trigger`＝きっかけの名前（`battle_start`・`action_start`・`defeated`・`count_up`。`js/rules/enemyLines.js` の `LINE_TRIGGERS`）、
 * `target`＝きっかけの相手（`action_start` は行動の中の種類 `variant`、`count_up` は積み上げの種類。相手のないきっかけは `null`）、
 * `nth`＝その戦闘で何回目に言うか（1 以上の整数）、`text`＝言う文（改行は `\n`。行の数と字数の上限は `js/rules/buildEnemyLines.js` の `LINE_TEXT_LIMIT`）、
 * `memo`＝説明（コードは読まない）。
 * この分け方にした理由: 敵のスキルデータの表は1行＝値1つで、きっかけ・相手・回・文を1組で持つせりふとは形が違うので、1行＝せりふ1つの別の表にした。
 *
 * 足すときに書き足す所: この表に1行足すだけ（合わない行は起動の時点で Error）。行を足すだけでは型の番号（`js/rules/saveVersion.js` の `SAVE_VERSION`）の `ZZ` は上げない。
 * せりふの行がなかった敵に初めて足すと、その敵と戦っている途中の中断データだけが読み捨てになる。
 */

/**
 * 敵のせりふの表。1行＝せりふ1つ。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, enemy_id: string, trigger: string, target: string|null, nth: number, text: string, memo: string}>>}
 */
export const ENEMY_LINES = Object.freeze([
  // 魔王
  Object.freeze({ flag: 1, id: 'demon_lord_battle_start_1', enemy_id: 'demonLord', trigger: 'battle_start', target: null, nth: 1, text: 'よくぞ来た。\nその戦いぶり、見せてもらおう', memo: '魔王: 戦闘の始まり' }),
  Object.freeze({ flag: 1, id: 'demon_lord_action_start_gather_1', enemy_id: 'demonLord', trigger: 'action_start', target: 'gather', nth: 1, text: '天の星を、\nここへ招こう', memo: '魔王: 1回目のチャージに入ったとき' }),
  Object.freeze({ flag: 1, id: 'demon_lord_count_up_shield_1', enemy_id: 'demonLord', trigger: 'count_up', target: 'shield', nth: 1, text: 'ほう、硬いな。\nその守り、覚えておこう', memo: '魔王: 盾の数が増えたとき（1回目）' }),
  Object.freeze({ flag: 1, id: 'demon_lord_count_up_shield_2', enemy_id: 'demonLord', trigger: 'count_up', target: 'shield', nth: 2, text: 'また防いだか。我が鱗も、\n厚くなるというものだ', memo: '魔王: 盾の数が増えたとき（2回目）' }),
  Object.freeze({ flag: 1, id: 'demon_lord_count_up_sword_1', enemy_id: 'demonLord', trigger: 'count_up', target: 'sword', nth: 1, text: 'その程度の刃か。\n返し方を教えてやろう', memo: '魔王: 剣の数が増えたとき（1回目）' }),
  Object.freeze({ flag: 1, id: 'demon_lord_count_up_sword_2', enemy_id: 'demonLord', trigger: 'count_up', target: 'sword', nth: 2, text: '打つがよい。打たれた分だけ、\n我が爪は研がれる', memo: '魔王: 剣の数が増えたとき（2回目）' }),
  Object.freeze({ flag: 1, id: 'demon_lord_count_up_potion_1', enemy_id: 'demonLord', trigger: 'count_up', target: 'potion', nth: 1, text: '直すがよい。\n燃やしがいがある', memo: '魔王: 修理の数が増えたとき（1回目）' }),
  Object.freeze({ flag: 1, id: 'demon_lord_count_up_potion_2', enemy_id: 'demonLord', trigger: 'count_up', target: 'potion', nth: 2, text: '立派な城だ。\nさぞ、よく燃えるだろう', memo: '魔王: 修理の数が増えたとき（2回目）' }),
  Object.freeze({ flag: 1, id: 'demon_lord_defeated_1', enemy_id: 'demonLord', trigger: 'defeated', target: null, nth: 1, text: '仮の姿では、止まらぬか。\n我が真の牙で止めてくれよう', memo: '魔王: HP が 0 になったとき（変身の前）' }),
]);
