/**
 * 責務: マスターの強化の表（1行＝道中の強化1種。属する枠・枠の中の重み・効き方）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝強化の識別子（今のまま。`eliteSword`）、`slot`＝属する枠の識別子（枠の重みの表 `js/master/upgradeOfferSlots.js` の `slot`）、
 * `star`＝`null` なら道中の強化、1〜3 なら ACT バフの★、
 * `weight`＝枠の中で選ばれる重み（0 なら出ない）、`effect`＝効き方の種類（`js/rules/upgradeEffects.js` の `UPGRADE_EFFECTS` のキー）、`memo`＝強化の説明（コードは読まない）。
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
]);
