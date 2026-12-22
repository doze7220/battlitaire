/**
 * 責務: マスターの強化の表（1行＝道中の強化か ACT バフ1種。属する枠・枠（または★）の中の重み・効き方）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝強化の識別子（今のまま。`eliteSword`）、`slot`＝属する枠の識別子（枠の重みの表 `js/master/upgradeOfferSlots.js` の `slot`）、
 * `star`＝`null` なら道中の強化、1〜3 なら ACT バフの★、
 * `weight`＝枠の中（ACT バフは同じ★の中）で選ばれる重み（0 なら出ない）、`effect`＝効き方の種類（`js/rules/upgradeEffects.js` の `UPGRADE_EFFECTS` のキー）、`memo`＝強化の説明（コードは読まない）。
 * ACT バフの行の書き方: `slot` は `'actBuff'`（ACT バフ専用の枠。通常の3択の枠の重みの表には書かない）、`star` は 1〜3、`weight` は同じ★の中で選ばれる重み、`id` は `<道中の強化に似た名前>Star<★>`（`castleMaxHpStar1`）。
 * ACT バフは1回取るとその回はもう出ず、取れない。道中の強化の上限の外に積む。足す手順は `js/rules/config.js` の先頭の「足すときに書き足す所（ACT バフ）」を参照。
 * 強化の効き目の値（幅・量・上限・対象のスート・数字など）は強化の値の表（`js/master/upgradeValues.js`）に1行＝1値で書く。
 * 行の並びに意味がある: `RULES.upgrades` の一覧の並びで、枠の中の抽選の並びにもなる（並べ替えると、同じ乱数の種でも出る候補が変わる）。スプレッドシートで並べ替えない。
 * 強化の名前・選択肢の説明の文は `js/view/upgradeText.js` にある（ここには書かない）。
 * この分け方にした理由: 強化によって持つ値の種類も数も違うので、強化の表は枠・重み・効き方だけにし、値は別の表に1行＝1値で並べた（列が空だらけにならない）。
 * 強化を外すとき（`flag` を 0 にするとき）は、強化の値の表のその強化の行も `flag` を 0 にし、`after`・`requires` でその強化を指す行（強化の値の表）も直す。
 */

/**
 * 強化の表。1行＝強化1種（行の並びの意味は先頭のコメントを参照）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, slot: string, star: number|null, weight: number, effect: string, memo: string}>>}
 */
export const UPGRADES = Object.freeze([
  Object.freeze({ flag: 1, id: 'castleMaxHp', slot: 'castle', star: null, weight: 3, effect: 'castleMaxHp', memo: '城の最大 HP: 城の枠: 城の最大 HP が増える（取ると最大・今の HP とも増える）' }),
  Object.freeze({ flag: 1, id: 'autoSword', slot: 'castle', star: null, weight: 2, effect: 'autoTroop', memo: '毎ターン 剣の兵: 城の枠の自動兵士: 次のターンの頭から毎ターン、攻撃のゲージに足す（取った回数ぶん）' }),
  Object.freeze({ flag: 1, id: 'autoShield', slot: 'castle', star: null, weight: 2, effect: 'autoTroop', memo: '毎ターン 盾の兵: 城の枠の自動兵士: 次のターンの頭から毎ターン、防御のゲージに足す（取った回数ぶん）' }),
  Object.freeze({ flag: 1, id: 'autoHammer', slot: 'castle', star: null, weight: 2, effect: 'autoTroop', memo: '毎ターン ハンマーの兵: 城の枠の自動兵士: 次のターンの頭から毎ターン、修理のゲージに足す（取った回数ぶん）' }),
  Object.freeze({ flag: 1, id: 'eliteSword', slot: 'troop', star: null, weight: 2, effect: 'eliteChance', memo: '剣の精鋭の確率: 兵士の枠の精鋭の確率: 攻撃のゲージの兵が放たれたとき、確率で精鋭になる（上限に着くと3択に出ない）' }),
  Object.freeze({ flag: 1, id: 'eliteSwordPower', slot: 'troop', star: null, weight: 1, effect: 'elitePower', memo: '剣の精鋭の能力: 兵士の枠の精鋭の能力: 精鋭1体のポイントが増える（上限なし。requires の確率を1回以上取った後だけ3択に出る）' }),
  Object.freeze({ flag: 1, id: 'eliteShield', slot: 'troop', star: null, weight: 2, effect: 'eliteChance', memo: '盾の精鋭の確率: 兵士の枠の精鋭の確率: 防御のゲージの兵が放たれたとき、確率で精鋭になる（上限に着くと3択に出ない）' }),
  Object.freeze({ flag: 1, id: 'eliteShieldPower', slot: 'troop', star: null, weight: 1, effect: 'elitePower', memo: '盾の精鋭の能力: 兵士の枠の精鋭の能力: 精鋭1体のポイントが増える（上限なし。requires の確率を1回以上取った後だけ3択に出る）' }),
  Object.freeze({ flag: 1, id: 'eliteHammer', slot: 'troop', star: null, weight: 2, effect: 'eliteChance', memo: 'ハンマーの精鋭の確率: 兵士の枠の精鋭の確率: 修理のゲージの兵が放たれたとき、確率で精鋭になる（上限に着くと3択に出ない）' }),
  Object.freeze({ flag: 1, id: 'eliteHammerPower', slot: 'troop', star: null, weight: 1, effect: 'elitePower', memo: 'ハンマーの精鋭の能力: 兵士の枠の精鋭の能力: 精鋭1体のポイントが増える（上限なし。requires の確率を1回以上取った後だけ3択に出る）' }),
  Object.freeze({ flag: 1, id: 'swordCards', slot: 'card', star: null, weight: 0.5, effect: 'cardSuit', memo: '剣の札: カードの枠のスートの札: そのスートの札すべての +◯ が増える' }),
  Object.freeze({ flag: 1, id: 'shieldCards', slot: 'card', star: null, weight: 0.5, effect: 'cardSuit', memo: '盾の札: カードの枠のスートの札: そのスートの札すべての +◯ が増える' }),
  Object.freeze({ flag: 1, id: 'hammerCards', slot: 'card', star: null, weight: 0.5, effect: 'cardSuit', memo: 'ハンマーの札: カードの枠のスートの札: そのスートの札すべての +◯ が増える' }),
  Object.freeze({ flag: 1, id: 'goldCards', slot: 'card', star: null, weight: 0.5, effect: 'cardSuit', memo: '金貨の札: カードの枠のスートの札: そのスートの札すべての +◯ が増える' }),
  Object.freeze({ flag: 1, id: 'rank1Cards', slot: 'card', star: null, weight: 1, effect: 'cardRank', memo: '数字 1 の札: カードの枠の数字の札: その数字の札すべての +◯ が増える' }),
  Object.freeze({ flag: 1, id: 'rank2Cards', slot: 'card', star: null, weight: 1, effect: 'cardRank', memo: '数字 2 の札: カードの枠の数字の札: その数字の札すべての +◯ が増える' }),
  Object.freeze({ flag: 1, id: 'rank3Cards', slot: 'card', star: null, weight: 1, effect: 'cardRank', memo: '数字 3 の札: カードの枠の数字の札: その数字の札すべての +◯ が増える' }),
  Object.freeze({ flag: 1, id: 'rank4Cards', slot: 'card', star: null, weight: 1, effect: 'cardRank', memo: '数字 4 の札: カードの枠の数字の札: その数字の札すべての +◯ が増える' }),
  Object.freeze({ flag: 1, id: 'rank5Cards', slot: 'card', star: null, weight: 1, effect: 'cardRank', memo: '数字 5 の札: カードの枠の数字の札: その数字の札すべての +◯ が増える' }),
  Object.freeze({ flag: 1, id: 'rank6Cards', slot: 'card', star: null, weight: 1, effect: 'cardRank', memo: '数字 6 の札: カードの枠の数字の札: その数字の札すべての +◯ が増える' }),
  Object.freeze({ flag: 1, id: 'rank7Cards', slot: 'card', star: null, weight: 1, effect: 'cardRank', memo: '数字 7 の札: カードの枠の数字の札: その数字の札すべての +◯ が増える' }),
  Object.freeze({ flag: 1, id: 'allSuits', slot: 'card', star: null, weight: 0.5, effect: 'allSuitsBoost', memo: '4スートそろい: カードの枠: 4スートそろいの足し分が増える' }),
  Object.freeze({ flag: 1, id: 'combo', slot: 'card', star: null, weight: 1, effect: 'comboBoost', memo: 'コンボ: カードの枠: 束の補正の1枚ごとの量と上限が伸びる' }),
  Object.freeze({ flag: 1, id: 'actionChance', slot: 'special', star: null, weight: 2, effect: 'actionChance', memo: 'アクションポイント: 特別の枠: ターンの始まりに発動率で行動が増える' }),
  Object.freeze({ flag: 1, id: 'battleAction', slot: 'special', star: null, weight: 2, effect: 'battleActions', memo: '次の戦闘の間の行動: 特別の枠: 次の戦闘の間、行動が増える（after の強化が上限に着いた後だけ出る）' }),
  Object.freeze({ flag: 1, id: 'handSlot', slot: 'special', star: null, weight: 1, effect: 'handSlot', memo: '控えの枠: 特別の枠: 控えの枠が増える' }),
  Object.freeze({ flag: 1, id: 'castleMaxHpStar1', slot: 'actBuff', star: 1, weight: 84, effect: 'castleMaxHp', memo: '★1 ACT バフ: 城の最大 HP: 取ると最大・今の HP とも増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'autoSwordStar1', slot: 'actBuff', star: 1, weight: 28, effect: 'autoTroop', memo: '★1 ACT バフ: 毎ターン 剣の兵: 次のターンの頭から毎ターン attack のゲージに足す（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'autoShieldStar1', slot: 'actBuff', star: 1, weight: 28, effect: 'autoTroop', memo: '★1 ACT バフ: 毎ターン 盾の兵: 次のターンの頭から毎ターン defense のゲージに足す（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'autoHammerStar1', slot: 'actBuff', star: 1, weight: 28, effect: 'autoTroop', memo: '★1 ACT バフ: 毎ターン ハンマーの兵: 次のターンの頭から毎ターン heal のゲージに足す（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'rank1CardsStar1', slot: 'actBuff', star: 1, weight: 12, effect: 'cardRank', memo: '★1 ACT バフ: 数字 1 の札: その数字の札すべての +◯ が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'rank2CardsStar1', slot: 'actBuff', star: 1, weight: 12, effect: 'cardRank', memo: '★1 ACT バフ: 数字 2 の札: その数字の札すべての +◯ が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'rank3CardsStar1', slot: 'actBuff', star: 1, weight: 12, effect: 'cardRank', memo: '★1 ACT バフ: 数字 3 の札: その数字の札すべての +◯ が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'rank4CardsStar1', slot: 'actBuff', star: 1, weight: 12, effect: 'cardRank', memo: '★1 ACT バフ: 数字 4 の札: その数字の札すべての +◯ が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'rank5CardsStar1', slot: 'actBuff', star: 1, weight: 12, effect: 'cardRank', memo: '★1 ACT バフ: 数字 5 の札: その数字の札すべての +◯ が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'rank6CardsStar1', slot: 'actBuff', star: 1, weight: 12, effect: 'cardRank', memo: '★1 ACT バフ: 数字 6 の札: その数字の札すべての +◯ が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'rank7CardsStar1', slot: 'actBuff', star: 1, weight: 12, effect: 'cardRank', memo: '★1 ACT バフ: 数字 7 の札: その数字の札すべての +◯ が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'eliteSwordStar1', slot: 'actBuff', star: 1, weight: 28, effect: 'eliteChance', memo: '★1 ACT バフ: 剣の精鋭の確率: attack のゲージの兵が放たれたとき、確率で精鋭になる（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'eliteShieldStar1', slot: 'actBuff', star: 1, weight: 28, effect: 'eliteChance', memo: '★1 ACT バフ: 盾の精鋭の確率: defense のゲージの兵が放たれたとき、確率で精鋭になる（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'eliteHammerStar1', slot: 'actBuff', star: 1, weight: 28, effect: 'eliteChance', memo: '★1 ACT バフ: ハンマーの精鋭の確率: heal のゲージの兵が放たれたとき、確率で精鋭になる（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'eliteSwordPowerStar1', slot: 'actBuff', star: 1, weight: 28, effect: 'elitePower', memo: '★1 ACT バフ: 剣の精鋭の能力: 精鋭1体のポイントが増える（requires は書かない。そのゲージの合わせた確率が 0 より大きいときだけ出る）（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'eliteShieldPowerStar1', slot: 'actBuff', star: 1, weight: 28, effect: 'elitePower', memo: '★1 ACT バフ: 盾の精鋭の能力: 精鋭1体のポイントが増える（requires は書かない。そのゲージの合わせた確率が 0 より大きいときだけ出る）（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'eliteHammerPowerStar1', slot: 'actBuff', star: 1, weight: 28, effect: 'elitePower', memo: '★1 ACT バフ: ハンマーの精鋭の能力: 精鋭1体のポイントが増える（requires は書かない。そのゲージの合わせた確率が 0 より大きいときだけ出る）（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'handSlotStar1', slot: 'actBuff', star: 1, weight: 84, effect: 'handSlot', memo: '★1 ACT バフ: 控えの枠: 控えの枠が増える（道中の控えの枠とは別に数える）（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'swordCardsStar2', slot: 'actBuff', star: 2, weight: 21, effect: 'cardSuit', memo: '★2 ACT バフ: 剣の札: そのスートの札すべての +◯ が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'shieldCardsStar2', slot: 'actBuff', star: 2, weight: 21, effect: 'cardSuit', memo: '★2 ACT バフ: 盾の札: そのスートの札すべての +◯ が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'hammerCardsStar2', slot: 'actBuff', star: 2, weight: 21, effect: 'cardSuit', memo: '★2 ACT バフ: ハンマーの札: そのスートの札すべての +◯ が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'goldCardsStar2', slot: 'actBuff', star: 2, weight: 21, effect: 'cardSuit', memo: '★2 ACT バフ: 金貨の札: そのスートの札すべての +◯ が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'actionChanceStar2', slot: 'actBuff', star: 2, weight: 84, effect: 'actionChance', memo: '★2 ACT バフ: アクションポイント: ターンの始まりに発動率で行動が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'comboStar2', slot: 'actBuff', star: 2, weight: 84, effect: 'comboBoost', memo: '★2 ACT バフ: コンボ: 束の補正の1枚ごとの量と上限が伸びる（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'allTroopsStar2', slot: 'actBuff', star: 2, weight: 84, effect: 'cardAll', memo: '★2 ACT バフ: 全ての兵: 4スートすべての札の +◯ が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'eliteSwordStar2', slot: 'actBuff', star: 2, weight: 28, effect: 'eliteChance', memo: '★2 ACT バフ: 剣の精鋭の確率: attack のゲージの兵が放たれたとき、確率で精鋭になる（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'eliteShieldStar2', slot: 'actBuff', star: 2, weight: 28, effect: 'eliteChance', memo: '★2 ACT バフ: 盾の精鋭の確率: defense のゲージの兵が放たれたとき、確率で精鋭になる（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'eliteHammerStar2', slot: 'actBuff', star: 2, weight: 28, effect: 'eliteChance', memo: '★2 ACT バフ: ハンマーの精鋭の確率: heal のゲージの兵が放たれたとき、確率で精鋭になる（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'castleShieldStar2', slot: 'actBuff', star: 2, weight: 84, effect: 'castleShield', memo: '★2 ACT バフ: 城のシールド: 毎ターン、攻防で受け止める城の結界が増える（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'victoryHealStar2', slot: 'actBuff', star: 2, weight: 84, effect: 'victoryHeal', memo: '★2 ACT バフ: 勝利後の回復: 戦闘に勝つと城の HP が回復する（道中の上限の外に積む・その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'steadyActionsStar3', slot: 'actBuff', star: 3, weight: 84, effect: 'steadyActions', memo: '★3 ACT バフ: 常時 行動: 取った次のターンの頭から、毎ターンの基本の行動回数が増える（その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'castleEndureStar3', slot: 'actBuff', star: 3, weight: 84, effect: 'castleEndure', memo: '★3 ACT バフ: 城が一度だけ倒れない: 1回の遊びで1回だけ、城の HP が 0 になる攻撃を受けても最大 HP の百分率で残る（その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'freeHoldStar3', slot: 'actBuff', star: 3, weight: 84, effect: 'freeHold', memo: '★3 ACT バフ: 控えに置くが無料: 取ったその場から、山札の札を控えに置いても行動を使わない（その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'jokerReturnStar3', slot: 'actBuff', star: 3, weight: 84, effect: 'jokerReturn', memo: '★3 ACT バフ: ジョーカーがすぐ戻る: 1戦闘に決まった回数、放ったジョーカーが攻防の後に控えの空いた枠へ戻る（その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'releaseAllStar3', slot: 'actBuff', star: 3, weight: 84, effect: 'releaseAll', memo: '★3 ACT バフ: 総攻撃: 取るとすぐ、1ターンに決まった回数、行動1で放てる列を全部一度に放てる（その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'ailmentGuardStar3', slot: 'actBuff', star: 3, weight: 84, effect: 'ailmentGuard', memo: '★3 ACT バフ: 状態異常防御: 1戦闘に決まった回数、最初に実際に起きる敵の妨害（石化・歌の魅了・魅了（小）・混乱・札が燃える・盗む）を自動で防ぐ（その回に1回だけ）' }),
  Object.freeze({ flag: 1, id: 'columnSlotStar3', slot: 'actBuff', star: 3, weight: 84, effect: 'columnSlot', memo: '★3 ACT バフ: 列: 取るとその場で右端に空の列が増える（その回に1回だけ）' }),
  // 並びの決まり: 「すべて外す」は表の順に untake を呼ぶので、次の行は必ず「列」（columnSlotStar3）の行より後ろに置く（列を戻して5本目の札を捨て札へ移してから、2枚目のジョーカーを取り除く）。
  Object.freeze({ flag: 1, id: 'extraJokerStar3', slot: 'actBuff', star: 3, weight: 84, effect: 'extraJoker', memo: '★3 ACT バフ: ジョーカー: 取るとその場で1つ目の枠の英雄のジョーカーの札が山札に増える（その回に1回だけ）' }),
  // 並びの決まり: 次の行（英雄の枠）は `extraJokerStar3` の行の後ろ（表の最後）に置く。外すは `extraJoker` が1つ目の枠の札だけ、`heroSlot` が2つ目の枠と2人目の札だけを取り除くので、どちらが先でも外した後のジョーカーは1つ目の枠の札1枚だけになる。
  Object.freeze({ flag: 1, id: 'heroSlotStar3', slot: 'actBuff', star: 3, weight: 84, effect: 'heroSlot', memo: '★3 ACT バフ: 英雄を2種類同時に選べる: 次のステージから始まりの場面で英雄を2人選べる（その回に1回だけ）' }),
]);
