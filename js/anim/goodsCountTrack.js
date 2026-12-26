/**
 * 責務: 攻防の間の、金貨が換わった物（弓兵・罠）の数の表示値の変化と「−N」の印の記録と、出た中で一番新しい印を選ぶこと。
 * 量と当たりの時刻は受けるだけで数え直さない。体は持たない。描画もゲームの状態の変更もしない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { createHpChange, hpChangeEnd, sampleHp } from './hpTrack.js';

/**
 * 換わった物の数の記録。
 * @typedef {Object} GoodsCountTrack
 * @property {number} count 組み立て中の今の数
 * @property {number} start 攻防の前の数
 * @property {import('./hpTrack.js').HpChange[]} changes 数の表示値の変化
 * @property {{amount: number, at: number}[]} marks 「−N」の印（数の増減（負）と出る時刻）
 */

/**
 * 攻防の前の数から記録を作る。
 * @param {number} start 攻防の前の数
 * @returns {GoodsCountTrack} 記録
 */
export function createGoodsCount(start) {
  return { count: start, start, changes: [], marks: [] };
}

/**
 * 当たりで数を減らす。表示値は最初の時刻から最後の時刻まで（下限 `hpMs`）で減り、「−N」を最初の時刻に1つ出す。
 * @param {GoodsCountTrack} track 記録（その場で書き換える）
 * @param {number} amount 減る数（1 以上）
 * @param {number[]} times 当たった時刻（ms）の昇順（1 つ以上）
 * @returns {void}
 */
export function dropGoodsCount(track, amount, times) {
  const first = times[0];
  const last = times[times.length - 1];
  const to = track.count - amount;
  track.changes.push(createHpChange({ from: track.count, to, start: first, duration: Math.max(BATTLE_ANIM.hpMs, last - first) }));
  track.marks.push({ amount: -amount, at: first });
  track.count = to;
}

/**
 * 数の表示の変化と「−N」がすべて終わる時刻。
 * @param {GoodsCountTrack} track 記録
 * @returns {number} 時刻（ms。変化も印もなければ 0）
 */
export function goodsCountEnd(track) {
  let end = 0;
  for (const change of track.changes) end = Math.max(end, hpChangeEnd(change));
  for (const mark of track.marks) end = Math.max(end, mark.at + BATTLE_ANIM.bowmenMarkMs);
  return end;
}

/**
 * 出た中で一番新しい印（同じ時刻なら後のもの）。次の印が出る時刻に前の印が消えるように、見せる印はこれ1つにする。
 * @template {{at: number}} T
 * @param {ReadonlyArray<T>} marks 印の並び
 * @param {number} clock 時計（ms）
 * @returns {T|null} 印（まだ1つも出ていなければ null）
 */
export function latestMark(marks, clock) {
  let latest = null;
  for (const mark of marks) {
    if (mark.at <= clock && (latest === null || mark.at >= latest.at)) latest = mark;
  }
  return latest;
}

/**
 * 時計の値での数と印を作る（状態は変えない）。「−N」は出た中で一番新しい1つだけを返す。
 * @param {GoodsCountTrack} track 記録
 * @param {number} clock 時計（ms）
 * @returns {{count: number, marks: {amount: number, alpha: number, rise: number}[]}} 表示の数と印
 */
export function sampleGoodsCount(track, clock) {
  const latest = latestMark(track.marks, clock);
  const marks = [];
  const u = latest === null ? 1 : (clock - latest.at) / BATTLE_ANIM.bowmenMarkMs;
  if (u < 1) marks.push({ amount: latest.amount, alpha: 1 - u, rise: BATTLE_ANIM.bowmenMarkRise * u });
  return { count: sampleHp(track.start, track.changes, clock), marks };
}
