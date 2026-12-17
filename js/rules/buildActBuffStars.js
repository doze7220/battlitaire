/**
 * 責務: ACT の表・ACT バフの★の割合の表（マスター）から、`RULES.actBuffStars`（ACT ごとの★の割合）を組み立てる純粋関数（ルール層）。
 * 表は `config.js` が引数で渡す（マスターを import しない）。★の抽選そのものは `upgradeOffer.js` が行う。
 */

/*
 * 足すときに書き足す所: ACT を足すときは ACT の表（`js/master/acts.js`）に1行と、★の割合の表（`js/master/actBuffStars.js`）にその ACT の行（★の数だけ）。
 * ★を足すときは、★の割合の表に各 ACT のその★の行（行の無い ACT があれば、その★は出ない）。
 *
 * 確かめない線: `percent` の釣り合い（合計が 100 か）・★が抜けなく並ぶかは確かめない（`masterRows.js` の「確かめない線」と同じ）。
 * 確かめるのは、列の型（`act_id` は文字・`star` は 1 以上の整数・`percent` は 0 以上の数）、`act_id` → ACT の表、同じ ACT に同じ★が2行、行の無い ACT、`percent` の合計が 0 の ACT。
 */

import { activeRows, rowByRef } from './masterRows.js';
import { deepFreeze } from './deepFreeze.js';

/**
 * ACT の表・ACT バフの★の割合の表から、`RULES.actBuffStars` の形を組み立てる。
 * ACT の表の行の順（`RULES.acts` と同じ添字）に、その ACT の `{ star, percent }` を★の小さい順に並べた配列を並べる。返す物は深く凍結する。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} actTable ACT の表（`js/master/acts.js` の `ACTS`）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} starTable ★の割合の表（`js/master/actBuffStars.js` の `ACT_BUFF_STARS`）
 * @returns {ReadonlyArray<ReadonlyArray<Readonly<{star: number, percent: number}>>>} 凍結した `RULES.actBuffStars` の形
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、列の型・指す先・★の重なり・行の無い ACT・合計が 0 の ACT のとき（どの文にも表の名前と行の `id`（ACT は ACT の `id`）を含める）
 */
export function buildActBuffStars(actTable, starTable) {
  const actRows = activeRows(actTable, 'acts');
  const starRows = activeRows(starTable, 'actBuffStars');

  /** @type {Map<string, Array<{star: number, percent: number}>>} */
  const byAct = new Map();
  for (const row of starRows) {
    const where = `表 actBuffStars の行 ${row.id}`;
    if (typeof row.act_id !== 'string') {
      throw new Error(`${where}: act_id が文字ではありません`);
    }
    if (typeof row.star !== 'number' || !Number.isInteger(row.star) || row.star < 1) {
      throw new Error(`${where}: star が 1 以上の整数ではありません`);
    }
    if (typeof row.percent !== 'number' || row.percent < 0) {
      throw new Error(`${where}: percent が 0 以上の数ではありません`);
    }
    rowByRef(actTable, 'acts', row.act_id, `${where}（列 act_id）`);
    const list = byAct.get(row.act_id) ?? [];
    if (list.some((entry) => entry.star === row.star)) {
      throw new Error(`${where}: ACT ${row.act_id} に ★${row.star} が2行あります`);
    }
    list.push({ star: row.star, percent: row.percent });
    byAct.set(row.act_id, list);
  }

  const result = actRows.map((act) => {
    const list = byAct.get(act.id);
    if (list === undefined) {
      throw new Error(`表 actBuffStars: ACT ${act.id} の行がありません`);
    }
    if (list.reduce((sum, entry) => sum + entry.percent, 0) <= 0) {
      throw new Error(`表 actBuffStars: ACT ${act.id} の percent の合計が 0 です`);
    }
    return list.sort((a, b) => a.star - b.star);
  });
  return deepFreeze(result);
}
