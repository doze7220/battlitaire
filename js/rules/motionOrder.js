/** 動きの組の決まりで敵を1体選ぶ純粋関数（続けて同じ動き・同じ敵を出さず、ゲームの最初の回は違う動きを順に見せる）。 */
import { seededIndex, STREAM } from './seededIndex.js';

/**
 * 動きの組（今の ACT のその★の候補を `motionKeyOf` の鍵でまとめたもの）。
 * @typedef {Object} MotionGroup
 * @property {string} key 動きの組の鍵。
 * @property {string[]} typeIds その組の敵の種類の識別子（候補の並びの順。空でない）。
 */

/**
 * これまでに出た同じ★の敵1体分。
 * @typedef {Object} MotionPast
 * @property {number} actIndex 出た ACT の表の行の番号。
 * @property {string} typeId 敵の種類の識別子。
 * @property {string} key その敵の動きの組の鍵。
 */

/**
 * 動きの組の決まりで1体を選ぶ。種・表の値・前に出た敵だけから決まり、乱数・日付は読まない。
 * 決まり（ここだけで守る）:
 * 1. 続けて同じ動きを出さない: 直前の同じ★の動き（`past` の最後の `key`）と違う組だけを残す（1つも残らない＝動きが1種類しかない ACT は全部の組を残す）。
 * 2. ゲームの最初の回（`past` の数が `openingKeys` の数より小さい間）は、`openingKeys` にあり、まだ出ていない動きの組だけにする（当てはまる組がなければ 3 へ進む）。さらに、そのうち `nextKeys`（次の ACT の顔ぶれの鍵）にない組の数が `left` 以上なら、その組だけにする
 *    （次の ACT で出る動きを今の ACT で使い切らず、`openingKeys` の動きを全部、最初の回に見せられるようにする）。回数は `openingKeys` の数から決まり、ここに数・動きの名前を書かない。
 * 3. 2 に当たらない（最初の回を過ぎた・まだ出ていない組がない）ときは、今の ACT で出た数がいちばん少ない組だけにする。
 * 4. 残った組から `seededIndex(seed, STREAM.motion, stageNumber, 数)` で1つ選ぶ。
 * 5. 組の中の敵から、直前の同じ★の敵と同じ敵を除き（除くと空になるなら除かない。続けて同じ敵を出さない）、`seededIndex(seed, STREAM.member, stageNumber, 数)` で1体選ぶ。
 * @param {{seed: number, stageNumber: number, actIndex: number, groups: readonly MotionGroup[], past: readonly MotionPast[], openingKeys: readonly string[], nextKeys: readonly string[], left: number}} input 選び方に要る値。
 *   `seed` 種（整数）。`stageNumber` 通しのステージの番号。`actIndex` 今の ACT の表の行の番号。`groups` 今の ACT の候補の動きの組（空でない）。
 *   `past` これまでに出た同じ★の敵（出た順。ACT をまたぐ）。`openingKeys` その★が顔ぶれに初めて出る ACT の、動きの組の鍵（重ならない。最初の回に見せる組。なければ空）。
 *   `nextKeys` 次の ACT の顔ぶれにある動きの組の鍵（次の ACT がなければ空）。`left` このステージから ACT の終わりまでの同じ★のステージの数（このステージを含む）。
 * @returns {string} 敵の種類の識別子。
 */
export function motionTypeIdOf({ seed, stageNumber, actIndex, groups, past, openingKeys, nextKeys, left }) {
  const lastPast = past.length > 0 ? past[past.length - 1] : null;
  let pool = groups.filter((g) => lastPast === null || g.key !== lastPast.key);
  if (pool.length === 0) pool = [...groups];
  let narrowed = null;
  if (past.length < openingKeys.length) {
    const unseen = pool.filter((g) => openingKeys.includes(g.key) && !past.some((p) => p.key === g.key));
    if (unseen.length > 0) {
      const apart = unseen.filter((g) => !nextKeys.includes(g.key));
      narrowed = apart.length >= left ? apart : unseen;
    }
  }
  if (narrowed === null) {
    const countOf = (g) => past.filter((p) => p.actIndex === actIndex && p.key === g.key).length;
    const least = Math.min(...pool.map(countOf));
    narrowed = pool.filter((g) => countOf(g) === least);
  }
  const group = narrowed[seededIndex(seed, STREAM.motion, stageNumber, narrowed.length)];
  let typeIds = group.typeIds.filter((t) => lastPast === null || t !== lastPast.typeId);
  if (typeIds.length === 0) typeIds = group.typeIds;
  return typeIds[seededIndex(seed, STREAM.member, stageNumber, typeIds.length)];
}
