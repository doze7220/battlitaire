/** くじ袋の決まりで敵を1体選ぶ純粋関数（袋の中は全部が1回ずつ・直前と同じ敵を続けない）と、袋の位置の分け方。乱数は呼ばず何も覚えない。 */
import { seededIndex, STREAM } from './seededIndex.js';

/**
 * 「同じ ACT の中の何番目か」を、袋の番号と袋の何番目かに分ける。
 * @param {number} position 同じ ACT の中で、同じ★のステージが何番目か（0 以上の整数）。
 * @param {number} size 袋の大きさ（1 以上の整数）。
 * @returns {{bag: number, slot: number}} 袋の番号と袋の何番目か（どちらも 0 から）。
 * @throws {Error} position・size が条件を満たさないとき。
 */
export function bagSlotOf(position, size) {
  if (!Number.isInteger(position) || position < 0) throw new Error('bagSlotOf: position は 0 以上の整数です');
  if (!Number.isInteger(size) || size < 1) throw new Error('bagSlotOf: size は 1 以上の整数です');
  return { bag: Math.floor(position / size), slot: position % size };
}

/**
 * くじ袋の決まりで1体を選ぶ。種・表の値・前に出た敵だけから決まる。
 * 決まり（ここだけで守る）:
 * - 袋は ACT の始まりで新しくなる（袋の番号・袋の何番目かは ACT の中で数える）。袋の大きさは候補 `members` の数。
 * - 袋の中は全部が1回ずつ: 同じ ACT の `past` の数を `bagSlotOf` で分け、今の袋で出た敵（同じ ACT の `past` の最後の `slot` 個）を除いた残りを候補にする。
 * - 続けて同じ敵を出さない: 直前の同じ★の敵（ACT をまたぐ）を候補から除く。除くと空になる（候補が1体だけ）ときは除かない。
 * - 残った候補から `seededIndex(seed, STREAM.bag, stageNumber, 数)` で1体選ぶ。
 * @param {{seed: number, stageNumber: number, actIndex: number, members: readonly string[], past: readonly {actIndex: number, typeId: string}[]}} input 選び方に要る値。
 *   `seed` 種（整数）。`stageNumber` 通しのステージの番号。`actIndex` 今の ACT の表の行の番号。`members` 今の ACT のその★の候補（空でない）。
 *   `past` これまでに出た同じ★の敵（出た順。ACT をまたぐ）。
 * @returns {string} 敵の種類の識別子。
 */
export function bagTypeIdOf({ seed, stageNumber, actIndex, members, past }) {
  const sameAct = past.filter((p) => p.actIndex === actIndex);
  const { slot } = bagSlotOf(sameAct.length, members.length);
  const used = sameAct.slice(sameAct.length - slot).map((p) => p.typeId);
  let candidates = members.filter((m) => !used.includes(m));
  // 今の袋で出た敵（`slot` 個）は袋の大きさより必ず少ないので、候補が空になることはなく、ここは通らない。
  if (candidates.length === 0) candidates = [...members];
  if (past.length > 0) {
    const apart = candidates.filter((m) => m !== past[past.length - 1].typeId);
    if (apart.length > 0) candidates = apart;
  }
  return candidates[seededIndex(seed, STREAM.bag, stageNumber, candidates.length)];
}
