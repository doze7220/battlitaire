/**
 * 責務: マスターの枠の重みの表（1行＝3択の表の種類×枠。その表で枠が選ばれる重み）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝`<offer_id を小文字と _ に直したもの>_<slot>`（`act_buff_castle`）、`offer_id`＝3択の表の `id`（`js/master/upgradeOffers.js`）、
 * `slot`＝枠の識別子（強化の表 `js/master/upgrades.js` の `slot`）、`weight`＝枠の重み（0 なら出ない）、`memo`＝表の呼び名と枠の名前（コードは読まない）。
 * 行の並びに意味がある: 同じ `offer_id` の行の並びが、その表の `slots` の枠の並び（組み立て後のキーの順。並べ替えると同じ乱数の種でも出る枠が変わる）。スプレッドシートで並べ替えない。
 * ここに書かない枠の強化は、その3択の表には出ない。★で引く3択の表（3択の表の `star_slot` が空でない行）の行はこの表に書かない（`act_buff_*` の4行は `flag` 0 で残している。`id` は使い回さない）。
 * 3択の表の種類（`flag` が 1 で `star_slot` が空の表）には、枠の行が1行以上要る。枠を外すとき（`flag` を 0 にするとき）は、その枠の強化が3択に出なくなることに注意する（枠の名前の文は `js/view/upgradeText.js` の `UPGRADE_SLOT_TEXT`）。
 * この分け方にした理由: 枠の数は3択の表の種類ごとに違うので、3択の表の列にせず、1行＝種類×枠の別の表にした。
 */

/**
 * 枠の重みの表。1行＝3択の表の種類×枠（行の並びの意味は先頭のコメントを参照）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, offer_id: string, slot: string, weight: number, memo: string}>>}
 */
export const UPGRADE_OFFER_SLOTS = Object.freeze([
  Object.freeze({ flag: 1, id: 'normal_castle', offer_id: 'normal', slot: 'castle', weight: 1, memo: '通常の3択: 城の枠' }),
  Object.freeze({ flag: 1, id: 'normal_troop', offer_id: 'normal', slot: 'troop', weight: 1, memo: '通常の3択: 兵士の枠' }),
  Object.freeze({ flag: 1, id: 'normal_card', offer_id: 'normal', slot: 'card', weight: 1, memo: '通常の3択: カードの枠' }),
  Object.freeze({ flag: 1, id: 'normal_special', offer_id: 'normal', slot: 'special', weight: 0.5, memo: '通常の3択: 特別の枠' }),
  Object.freeze({ flag: 0, id: 'act_buff_castle', offer_id: 'actBuff', slot: 'castle', weight: 1, memo: 'ACT バフ: 城の枠（使わない。ACT バフは★で引く）' }),
  Object.freeze({ flag: 0, id: 'act_buff_troop', offer_id: 'actBuff', slot: 'troop', weight: 1, memo: 'ACT バフ: 兵士の枠（使わない。ACT バフは★で引く）' }),
  Object.freeze({ flag: 0, id: 'act_buff_card', offer_id: 'actBuff', slot: 'card', weight: 1, memo: 'ACT バフ: カードの枠（使わない。ACT バフは★で引く）' }),
  Object.freeze({ flag: 0, id: 'act_buff_special', offer_id: 'actBuff', slot: 'special', weight: 0.5, memo: 'ACT バフ: 特別の枠（使わない。ACT バフは★で引く）' }),
]);
