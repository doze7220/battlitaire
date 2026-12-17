/**
 * 責務: 3択の表・枠の重みの表（マスター）から、`RULES.upgradeOffers`（3択の表の種類ごとの設定）を組み立てる純粋関数（ルール層）。
 * 表は `config.js` が引数で渡す（マスターを import しない）。3択の表の種類の識別子で分岐する if は書かない（枠で引くか★で引くかは表の `star_slot` の列で決める）。
 */

/*
 * 足すときに書き足す所（3択の表の種類・枠）
 * - 3択の表の種類を足す: 3択の表（`js/master/upgradeOffers.js`）に1行と、枠で引く表（`star_slot` が空）なら枠の重みの表（`js/master/upgradeOfferSlots.js`）にその種類の行（1行以上）。★で引く表（`star_slot` が文字）は枠の重みの表に行を書かず、`star_slot` に強化の表の `slot` を書く。ほかに書き足す所は `config.js` の先頭の「足すときに書き足す所（3択の表の種類）」を参照。
 * - 枠を足す: 枠の重みの表にその種類の行（同じ種類に同じ枠は2行書けない）。行の並びが、組み立てる `slots` のキーの順。
 *
 * 確かめない線: 値の範囲・意味（枠の重みが 0 以上か、枠の識別子が強化の表・`UPGRADE_SLOT_TEXT` にあるか、`choice_count` が枠の数に足りるかなど）は確かめない（`masterRows.js` の「確かめない線」と同じ）。
 * 確かめるのは、列の型（`choice_count` は 1 以上の整数・`repair`・`hero_slot` は真偽・`star_slot` は `null` か文字・`slot` は文字・`weight` は数）、枠の重みの表 → 3択の表、同じ表に同じ枠が2行、枠の行が1行もない枠で引く3択の表、枠の行がある★で引く3択の表。
 * ステージの表の `offer_kind` が3択の表にあるかは `buildStages` が確かめる（答えのキーの並びを渡す）。
 */

import { activeRows, rowByRef } from './masterRows.js';
import { deepFreeze } from './deepFreeze.js';

/**
 * 3択の表・枠の重みの表から、`RULES.upgradeOffers` の形（3択の表の種類の識別子 → `UpgradeOfferSpec`）を組み立てる。
 * キーの順は3択の表の行の順、`slots` のキーの順は枠の重みの表のその種類の行の順（`flag` が 0 の行は飛ばす）。1つの中のキーの順は `slots`・`choiceCount`・`repair`・`heroSlot`・`starSlot`（★で引く表の `slots` は空のオブジェクト）。返す物は深く凍結する。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} offerTable 3択の表（`js/master/upgradeOffers.js` の `UPGRADE_OFFERS`）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} slotTable 枠の重みの表（`js/master/upgradeOfferSlots.js` の `UPGRADE_OFFER_SLOTS`）
 * @returns {Readonly<Record<string, Readonly<Record<string, any>>>>} 凍結した `RULES.upgradeOffers` の形
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、列の型・指す先・枠の重なり・枠の行の無い3択の表のとき（どの文にも表の名前と行の `id` を含める）
 */
export function buildUpgradeOffers(offerTable, slotTable) {
  const offerRows = activeRows(offerTable, 'upgradeOffers');
  const slotRows = activeRows(slotTable, 'upgradeOfferSlots');

  /** @type {Map<string, Record<string, number>>} */
  const slotsByOffer = new Map();
  for (const row of slotRows) {
    const where = `表 upgradeOfferSlots の行 ${row.id}`;
    if (typeof row.offer_id !== 'string') {
      throw new Error(`${where}: offer_id が文字ではありません`);
    }
    if (typeof row.slot !== 'string') {
      throw new Error(`${where}: slot が文字ではありません`);
    }
    if (typeof row.weight !== 'number') {
      throw new Error(`${where}: weight が数ではありません`);
    }
    rowByRef(offerTable, 'upgradeOffers', row.offer_id, `${where}（列 offer_id）`);
    const slots = slotsByOffer.get(row.offer_id) ?? {};
    if (Object.hasOwn(slots, row.slot)) {
      throw new Error(`${where}: 3択の表 ${row.offer_id} に枠 ${row.slot} が2行あります`);
    }
    slots[row.slot] = row.weight;
    slotsByOffer.set(row.offer_id, slots);
  }

  /** @type {Record<string, Record<string, any>>} */
  const offers = {};
  for (const row of offerRows) {
    const where = `表 upgradeOffers の行 ${row.id}`;
    if (typeof row.choice_count !== 'number' || !Number.isInteger(row.choice_count) || row.choice_count < 1) {
      throw new Error(`${where}: choice_count が 1 以上の整数ではありません`);
    }
    if (typeof row.repair !== 'boolean') {
      throw new Error(`${where}: repair が真偽ではありません`);
    }
    if (typeof row.hero_slot !== 'boolean') {
      throw new Error(`${where}: hero_slot が真偽ではありません`);
    }
    if (row.star_slot !== null && typeof row.star_slot !== 'string') {
      throw new Error(`${where}: star_slot が null か文字ではありません`);
    }
    let slots = slotsByOffer.get(row.id);
    if (row.star_slot === null) {
      if (slots === undefined) {
        throw new Error(`${where}: 枠の重みの表 upgradeOfferSlots にこの3択の表の枠の行がありません`);
      }
    } else {
      if (slots !== undefined) {
        throw new Error(`${where}: star_slot が文字の3択の表（★で引く表）に、枠の重みの表 upgradeOfferSlots の枠の行があります`);
      }
      slots = {};
    }
    offers[row.id] = { slots, choiceCount: row.choice_count, repair: row.repair, heroSlot: row.hero_slot, starSlot: row.star_slot };
  }
  return deepFreeze(offers);
}
