/**
 * 責務: マスターの3択の表（1行＝3択の表の種類1つ。強化の札の数・城の修理の札・先に英雄をもらうか）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝3択の表の種類の識別子（今のまま。`normal`・`actBuff`。ステージの表の `offer_kind` が指す）、
 * `choice_count`＝強化の札の数（修理の札は含まない。1 以上の整数）、`repair`＝城の修理の札を出すか、`hero_gift`＝この表で選ぶ前に、英雄を1人もらうか（だれがもらえるかはもらえる英雄の表 `js/master/heroGifts.js`）、
 * `star_slot`＝空（`null`）なら枠の重みの表で枠 → 強化と引く表、文字なら「★で引く表」でその値の枠（強化の表の `slot`）の強化を★の割合（`js/master/actBuffStars.js`）で引く表、`memo`＝説明（コードは読まない）。
 * 行の並びに意味がある: `RULES.upgradeOffers` のキーの順（ステージの表の `offer_kind` が指せる種類の並び）。
 * 枠と枠の重みは枠の重みの表（`js/master/upgradeOfferSlots.js`）に書き、この表には書かない。ただし `star_slot` が文字の表（★で引く表）は枠の重みの表を使わず、枠の行を書いてはならない。
 * 3択の表の種類を外すとき（`flag` を 0 にするとき）は、枠の重みの表のその種類の行も `flag` を 0 にし、ステージの表（`js/master/stages.js`）の `offer_kind` でその種類を指す行も直す。 DEBUG の操作（`js/rules/debugControls.js` の `openActBuff`）が `'actBuff'` を直接指しているので、`actBuff` を外すときはここも見直す。
 * この分け方にした理由: 枠の数は種類ごとに違い、1つの表の列にすると空のセルが出るので、枠の重みは1行＝3択の表×枠の別の表にした。
 */

/**
 * 3択の表。1行＝3択の表の種類1つ（行の並びの意味は先頭のコメントを参照）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, choice_count: number, repair: boolean, hero_gift: boolean, star_slot: string|null, memo: string}>>}
 */
export const UPGRADE_OFFERS = Object.freeze([
  Object.freeze({ flag: 1, id: 'normal', choice_count: 3, repair: true, hero_gift: false, star_slot: null, memo: '通常の3択: 強化3枚と城の修理の札（英雄はもらえない）' }),
  Object.freeze({ flag: 1, id: 'actBuff', choice_count: 3, repair: false, hero_gift: true, star_slot: 'actBuff', memo: 'ACT バフ: 先に英雄を1人もらい、ACT バフ3つから選ぶ（★で引く。城の修理の札なし）' }),
]);
