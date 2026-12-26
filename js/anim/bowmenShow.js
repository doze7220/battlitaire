/**
 * 責務: 攻防の間の城の弓兵（金貨を換えた分）の体・人数の表示値・「−N」の印を、名簿と別の記録で持つ（走り出し・落ちる・戻る・補う）。
 * 量と当たりの時刻は受けるだけで数え直さない。描画もゲームの状態の変更もせず、乱数は使わない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { createHpChange, hpChangeEnd, sampleHp } from './hpTrack.js';
import { createTroopUnit, sampleTroop, setTroopEnd } from './troopMotion.js';
import { spawnBowmen } from './troopRoster.js';

/**
 * 城の弓兵の記録。
 * 立っている体は、いつも配置の家の前から詰まって並ぶ（次の盤面が人数だけ前の家から立てるのと同じ並びにするため、落ちるのは後ろの家から、補うのは空いた前の家から）。
 * @typedef {Object} BowmenTrack
 * @property {import('../view/layout.js').TroopLayout} layout 兵の配置（体の家 `bowmenHomes`・落ちて消える y）
 * @property {(import('./troopMotion.js').TroopUnit|null)[]} slots 家ごとの立っている体（家の数だけ。空いた家・走り出している家は null）
 * @property {import('./troopMotion.js').TroopUnit[]} units 作った体の全部（見た目を引く元）
 * @property {number[]} out 走り出していて城に戻っていない体の家の番号
 * @property {number} count 組み立て中の今の人数
 * @property {number} start 攻防の前の人数
 * @property {import('./hpTrack.js').HpChange[]} changes 人数の表示値の変化
 * @property {{amount: number, at: number}[]} marks 「−N」の印（人数の増減（負）と出る時刻）
 */

/**
 * 家 `index` に体を1つ立てる。
 * @param {BowmenTrack} track 記録（その場で書き換える）
 * @param {number} index 家の番号
 * @param {number} t 現れ始める時刻（ms）
 * @param {number} appearMs 濃くなる時間（ms。0 ならすぐ）
 * @returns {void}
 */
function standBody(track, index, t, appearMs) {
  const home = track.layout.bowmenHomes[index];
  const unit = createTroopUnit('attack', index, home.x, home.y, t, appearMs);
  track.slots[index] = unit;
  track.units.push(unit);
}

/**
 * 立っている体の数。
 * @param {BowmenTrack} track 記録
 * @returns {number} 体の数
 */
function standingCount(track) {
  return track.slots.reduce((sum, unit) => sum + (unit === null ? 0 : 1), 0);
}

/**
 * 攻防の前の弓兵から記録を作る（体は家の数まで、時刻 0 から立っている）。
 * @param {{count: number, power: number}|null} before 攻防の前の弓兵（写し `BattleSnapshot.bowmen`。いなければ null）
 * @param {import('../view/layout.js').TroopLayout} layout 兵の配置
 * @returns {BowmenTrack|null} 記録（弓兵がいなければ null。ほかの関数は null なら何もしない）
 */
export function createBowmenTrack(before, layout) {
  if (before === null || before.count <= 0) return null;
  /** @type {BowmenTrack} */
  const track = {
    layout,
    slots: layout.bowmenHomes.map(() => null),
    units: [],
    out: [],
    count: before.count,
    start: before.count,
    changes: [],
    marks: [],
  };
  const bodies = Math.min(before.count, layout.bowmenHomes.length);
  for (let i = 0; i < bodies; i++) standBody(track, i, 0, 0);
  return track;
}

/**
 * 突撃の始めに、城の立っている体をその場で消し、同じ家から名簿の `attack` に弓兵の兵を出す（`spawnBowmen`。矢の量を体に均等に割り、余りは前の体から1ずつ）。
 * 出した後は、エルフの弓兵と同じく名簿の兵として走って当たる。突撃の段の行進（`marchSquad`）より前に呼ぶ。
 * 弓兵の矢は `march` の段の `bowmen` でここから走り出すので、突撃の段を通らずに矢を当てる段を作らない（名簿のポイントが足りなくなる）。
 * @param {BowmenTrack|null} track 記録（その場で書き換える）
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（その場で書き換える）
 * @param {number} amount 矢の量（突撃の段の `bowmen`）
 * @param {number} t 突撃の段の始め（ms）
 * @returns {void}
 */
export function launchBowmen(track, roster, amount, t) {
  if (track === null || amount <= 0) return;
  const n = Math.min(standingCount(track), amount);
  const homes = [];
  const points = [];
  for (let i = 0; i < n; i++) {
    const unit = track.slots[i];
    setTroopEnd(unit, 'vanish', Math.max(t, unit.appearAt), track.layout.fallOutY);
    track.slots[i] = null;
    track.out.push(i);
    homes.push(track.layout.bowmenHomes[i]);
    points.push(Math.floor(amount / n) + (i < amount % n ? 1 : 0));
  }
  spawnBowmen(roster, homes, points, t);
}

/**
 * 走り出していた体を城に戻す（濃くなって現れる）。戻っていれば何もしない。弓兵の受ける段と、段がすべて終わった後に呼ぶ。
 * 戻り始める時刻は呼ぶ側が決める（名簿の弓兵が見えなくなる時刻 `bowmenGoneAt` に合わせる）。
 * @param {BowmenTrack|null} track 記録（その場で書き換える）
 * @param {number} t 戻り始める時刻（ms）
 * @returns {void}
 */
export function returnBowmen(track, t) {
  if (track === null) return;
  for (const index of track.out) standBody(track, index, t, BATTLE_ANIM.bowmenReturnMs);
  track.out = [];
}

/**
 * 弓兵が受ける当たり。立っている体のうち落ちた人数まで（後ろの家から）を当たりの時刻に跳ねて落とし、人数の表示値を減らして「−N」を1つ出す（見える印は、出た中で一番新しい1つ。`sampleBowmen`）。
 * 落ちた後に立っている体が「残りの人数と家の数の小さい方」より少なければ、空いた家に、最後の体が落ちる時刻から濃くなって現れる。
 * 走り出した体があれば、先に `returnBowmen` で戻しておく。
 * @param {BowmenTrack|null} track 記録（その場で書き換える）
 * @param {number} amount 落ちる人数（段の `bowmen`。0 以下なら何もしない）
 * @param {number[]} times 当たった時刻（ms）の昇順（1 つ以上）
 * @returns {void}
 */
export function dropBowmen(track, amount, times) {
  if (track === null || amount <= 0) return;
  const first = times[0];
  const last = times[times.length - 1];
  const standing = standingCount(track);
  const falls = Math.min(amount, standing);
  let lastFall = first;
  for (let k = 0; k < falls; k++) {
    const index = standing - 1 - k;
    const unit = track.slots[index];
    lastFall = Math.max(times[Math.floor((k * times.length) / falls)], unit.appearAt);
    setTroopEnd(unit, 'fall', lastFall, track.layout.fallOutY);
    track.slots[index] = null;
  }
  const remaining = track.count - amount;
  const bodies = Math.min(remaining, track.layout.bowmenHomes.length);
  for (let i = standing - falls; i < bodies; i++) standBody(track, i, lastFall, BATTLE_ANIM.bowmenReturnMs);
  track.changes.push(createHpChange({ from: track.count, to: remaining, start: first, duration: Math.max(BATTLE_ANIM.hpMs, last - first) }));
  track.marks.push({ amount: -amount, at: first });
  track.count = remaining;
}

/**
 * 落ちる・戻る・補う動きと、人数の表示の変化と「−N」がすべて終わる時刻。
 * @param {BowmenTrack|null} track 記録
 * @returns {number} 時刻（ms。記録がなければ 0）
 */
export function bowmenTrackEnd(track) {
  if (track === null) return 0;
  let end = 0;
  for (const unit of track.units) {
    end = Math.max(end, unit.appearAt + unit.appearMs);
    if (unit.end !== null) end = Math.max(end, unit.end.doneAt);
  }
  for (const change of track.changes) end = Math.max(end, hpChangeEnd(change));
  for (const mark of track.marks) end = Math.max(end, mark.at + BATTLE_ANIM.bowmenMarkMs);
  return end;
}

/**
 * 時計の値での城の弓兵の見た目を作る（状態は変えない）。「−N」は出た中で一番新しい1つだけを返す（次の印が出る時刻に前の印は消える）。
 * @param {BowmenTrack|null} track 記録
 * @param {number} clock 時計（ms）
 * @returns {import('../view/castleBowmenView.js').CastleBowmenLook|null} 人数・見えている体・印（記録がなければ null）
 */
export function sampleBowmen(track, clock) {
  if (track === null) return null;
  const out = { visible: false, x: 0, footY: 0, sortY: 0, tilt: 0, alpha: 1, idle: false, wounded: false };
  const bodies = [];
  for (const unit of track.units) {
    sampleTroop(unit, clock, out);
    if (out.visible) bodies.push({ x: out.x, footY: out.footY, sortY: out.sortY, tilt: out.tilt, alpha: out.alpha, scaleX: 1, scaleY: 1 });
  }
  let latest = null;
  for (const mark of track.marks) {
    if (mark.at <= clock && (latest === null || mark.at >= latest.at)) latest = mark;
  }
  const marks = [];
  const u = latest === null ? 1 : (clock - latest.at) / BATTLE_ANIM.bowmenMarkMs;
  if (u < 1) marks.push({ amount: latest.amount, alpha: 1 - u, rise: BATTLE_ANIM.bowmenMarkRise * u });
  return { count: sampleHp(track.start, track.changes, clock), bodies, marks };
}
