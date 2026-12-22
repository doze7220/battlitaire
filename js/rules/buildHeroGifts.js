/**
 * 責務: ACT の表・もらえる英雄の表（マスター）から、`RULES.heroGifts`（ACT ごとの、もらえる英雄を引く段の並び）を組み立てる純粋関数（ルール層）。
 * 表は `config.js` が引数で渡す（マスターを import しない）。候補の決め方と抽選そのものは `heroGift.js` が行う。
 */

/*
 * 足すときに書き足す所: ACT を足して英雄を出すときは、もらえる英雄の表（`js/master/heroGifts.js`）にその ACT の行を足す（行の無い ACT は英雄が出ない）。
 *
 * 確かめない線: 段の中の★の釣り合い・その★の英雄がいるかは確かめない（`masterRows.js` の「確かめない線」と同じ）。
 * 確かめるのは、列の型（`act_id` は文字・`step` と `star` は 1 以上の整数・`only_new` は真偽）、`act_id` → ACT の表、同じ ACT の同じ段に同じ★が2行、段が 1 から続くこと。
 */

import { activeRows, rowByRef } from './masterRows.js';
import { deepFreeze } from './deepFreeze.js';

/**
 * 段の中の候補の条件1つ。
 * @typedef {Object} HeroGiftEntry
 * @property {number} star 候補にする★。
 * @property {boolean} onlyNew 真なら、まだ仲間でない英雄だけを候補にする。
 */

/**
 * ACT の表・もらえる英雄の表から、`RULES.heroGifts` の形を組み立てる。
 * ACT の表の行の順（`RULES.acts` と同じ添字）に、その ACT の段の並び（段の順。段ごとに★の小さい順の `{ star, onlyNew }` の並び）を並べる。
 * 行の無い ACT は空の並び。返す物は深く凍結する。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} actTable ACT の表（`js/master/acts.js` の `ACTS`）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} giftTable もらえる英雄の表（`js/master/heroGifts.js` の `HERO_GIFTS`）
 * @returns {ReadonlyArray<ReadonlyArray<ReadonlyArray<Readonly<HeroGiftEntry>>>>} 凍結した `RULES.heroGifts` の形
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、列の型・指す先・★の重なり・段の抜けのとき（どの文にも表の名前と行の `id`、段の抜けは ACT の `id` を含める）
 */
export function buildHeroGifts(actTable, giftTable) {
  const actRows = activeRows(actTable, 'acts');
  const giftRows = activeRows(giftTable, 'heroGifts');

  /** @type {Map<string, Map<number, HeroGiftEntry[]>>} */
  const byAct = new Map();
  for (const row of giftRows) {
    const where = `表 heroGifts の行 ${row.id}`;
    if (typeof row.act_id !== 'string') {
      throw new Error(`${where}: act_id が文字ではありません`);
    }
    if (typeof row.step !== 'number' || !Number.isInteger(row.step) || row.step < 1) {
      throw new Error(`${where}: step が 1 以上の整数ではありません`);
    }
    if (typeof row.star !== 'number' || !Number.isInteger(row.star) || row.star < 1) {
      throw new Error(`${where}: star が 1 以上の整数ではありません`);
    }
    if (typeof row.only_new !== 'boolean') {
      throw new Error(`${where}: only_new が真偽ではありません`);
    }
    rowByRef(actTable, 'acts', row.act_id, `${where}（列 act_id）`);
    const steps = byAct.get(row.act_id) ?? new Map();
    const entries = steps.get(row.step) ?? [];
    if (entries.some((entry) => entry.star === row.star)) {
      throw new Error(`${where}: ACT ${row.act_id} の段 ${row.step} に ★${row.star} が2行あります`);
    }
    entries.push({ star: row.star, onlyNew: row.only_new });
    steps.set(row.step, entries);
    byAct.set(row.act_id, steps);
  }

  const result = actRows.map((act) => {
    const steps = byAct.get(act.id);
    if (steps === undefined) return [];
    return Array.from({ length: steps.size }, (_, index) => {
      const entries = steps.get(index + 1);
      if (entries === undefined) {
        throw new Error(`表 heroGifts: ACT ${act.id} の段が 1 から続いていません（段 ${index + 1} がありません）`);
      }
      return entries.sort((a, b) => a.star - b.star);
    });
  });
  return deepFreeze(result);
}
