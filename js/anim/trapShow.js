/**
 * 責務: 攻防の間の罠（金貨を換えた分）の体の記録（当たりで後ろの家から消える・空いた前の家に現れる）。数と「−N」は goodsCountTrack.js の記録を持つ。
 * 量と当たりの時刻は受けるだけで数え直さない。描画もゲームの状態の変更もせず、乱数は使わない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { createGoodsCount, dropGoodsCount, goodsCountEnd, sampleGoodsCount } from './goodsCountTrack.js';

/**
 * 罠の体1つの記録。
 * @typedef {Object} TrapBody
 * @property {number} x 接地面の中央の x
 * @property {number} y 接地面の中央の y
 * @property {number} appearAt 現れ始める時刻（ms）
 * @property {number} appearMs 濃くなる時間（ms。0 ならすぐ）
 * @property {number|null} snapAt 消え始める時刻（ms。消えなければ null）
 */

/**
 * 罠の記録。
 * 置いてある体は、いつも配置の家の前から詰まって並ぶ（次の盤面が数だけ前の家から置くのと同じ並びにするため、消えるのは後ろの家から、現れるのは空いた前の家から）。
 * @typedef {Object} TrapTrack
 * @property {import('../view/layout.js').TroopLayout} layout 兵の配置（罠の家 `trapHomes`）
 * @property {(TrapBody|null)[]} slots 家ごとの置いてある体（家の数だけ。空いた家は null）
 * @property {TrapBody[]} bodies 作った体の全部（見た目を引く元）
 * @property {import('./goodsCountTrack.js').GoodsCountTrack} numbers 数の表示値と「−N」の記録
 */

/**
 * 家 `index` に体を1つ置く。
 * @param {TrapTrack} track 記録（その場で書き換える）
 * @param {number} index 家の番号
 * @param {number} t 現れ始める時刻（ms）
 * @param {number} appearMs 濃くなる時間（ms。0 ならすぐ）
 * @returns {void}
 */
function placeBody(track, index, t, appearMs) {
  const home = track.layout.trapHomes[index];
  const body = { x: home.x, y: home.y, appearAt: t, appearMs, snapAt: null };
  track.slots[index] = body;
  track.bodies.push(body);
}

/**
 * 攻防の前の罠から記録を作る（体は家の数まで、時刻 0 から置いてある）。
 * @param {{count: number}|null} before 攻防の前の罠（写し `BattleSnapshot.traps`。なければ null）
 * @param {import('../view/layout.js').TroopLayout} layout 兵の配置
 * @returns {TrapTrack|null} 記録（罠がなければ null。ほかの関数は null なら何もしない）
 */
export function createTrapTrack(before, layout) {
  if (before === null || before.count <= 0) return null;
  /** @type {TrapTrack} */
  const track = { layout, slots: layout.trapHomes.map(() => null), bodies: [], numbers: createGoodsCount(before.count) };
  const bodies = Math.min(before.count, layout.trapHomes.length);
  for (let i = 0; i < bodies; i++) placeBody(track, i, 0, 0);
  return track;
}

/**
 * 罠が受ける当たり。置いてある体のうち消えた数まで（後ろの家から）を当たりの時刻に消し、数の表示値を減らして「−N」を1つ出す。
 * 消えた後に置いてある体が「残りの数と家の数の小さい方」より少なければ、空いた家に、最後の体が消え始める時刻から濃くなって現れる。
 * @param {TrapTrack|null} track 記録（その場で書き換える）
 * @param {number} amount 消える数（段の `traps`。0 以下なら何もしない）
 * @param {number[]} times 当たった時刻（ms）の昇順（1 つ以上）
 * @returns {void}
 */
export function dropTraps(track, amount, times) {
  if (track === null || amount <= 0) return;
  const standing = track.slots.reduce((sum, body) => sum + (body === null ? 0 : 1), 0);
  const snaps = Math.min(amount, standing);
  let lastSnap = times[0];
  for (let k = 0; k < snaps; k++) {
    const index = standing - 1 - k;
    const body = track.slots[index];
    lastSnap = Math.max(times[Math.floor((k * times.length) / snaps)], body.appearAt);
    body.snapAt = lastSnap;
    track.slots[index] = null;
  }
  dropGoodsCount(track.numbers, amount, times);
  const bodies = Math.min(track.numbers.count, track.layout.trapHomes.length);
  for (let i = standing - snaps; i < bodies; i++) placeBody(track, i, lastSnap, BATTLE_ANIM.trapAppearMs);
}

/**
 * 消える・現れる動きと、数の表示の変化と「−N」がすべて終わる時刻。
 * @param {TrapTrack|null} track 記録
 * @returns {number} 時刻（ms。記録がなければ 0）
 */
export function trapTrackEnd(track) {
  if (track === null) return 0;
  let end = goodsCountEnd(track.numbers);
  for (const body of track.bodies) {
    end = Math.max(end, body.appearAt + body.appearMs);
    if (body.snapAt !== null) end = Math.max(end, body.snapAt + BATTLE_ANIM.trapSnapMs);
  }
  return end;
}

/**
 * 時計の値での罠の見た目を作る（状態は変えない）。消える体は少し広がりながら薄くなる。
 * @param {TrapTrack|null} track 記録
 * @param {number} clock 時計（ms）
 * @returns {import('../view/castleTrapView.js').CastleTrapLook|null} 数・見えている体・印（記録がなければ null）
 */
export function sampleTraps(track, clock) {
  if (track === null) return null;
  const bodies = [];
  for (const body of track.bodies) {
    if (clock < body.appearAt) continue;
    const u = body.snapAt === null || clock < body.snapAt ? 0 : (clock - body.snapAt) / BATTLE_ANIM.trapSnapMs;
    if (u >= 1) continue;
    const appear = body.appearMs > 0 ? Math.min(1, (clock - body.appearAt) / body.appearMs) : 1;
    const scale = 1 + (BATTLE_ANIM.trapSnapScale - 1) * u;
    bodies.push({ x: body.x, footY: body.y, sortY: body.y, tilt: 0, alpha: appear * (1 - u), scaleX: scale, scaleY: scale });
  }
  const { count, marks } = sampleGoodsCount(track.numbers, clock);
  return { count, bodies, marks };
}
