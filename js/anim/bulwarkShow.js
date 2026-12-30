/**
 * 責務: 先頭で受け止める兵の攻防の動き（前に立つ・敵の側の兵の当たり・打撃・石の的）と、受け止めた量の呼びの記録、時計からの呼びの見た目を持つ。
 * 量は段の写しだけを使い、数え直さない。描画も状態の変更（ゲームの状態）も行わない。立つ所は配置（`bulwarkX`・`bulwarkPosts`）を読むだけで決めない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { chargePoints } from './troopRoster.js';
import { addTroopLeg } from './troopMotion.js';
import { strikeTimes } from './enemyAttacks.js';
import { addHitMark } from './hitMarks.js';
import { easeOutBack, lerp } from './easing.js';

/**
 * 受け止めの記録（時間割の組み立てで作り、足していく）。
 * @typedef {Object} BulwarkTrack
 * @property {Array<{time: number, points: number}>} hits 受けた時刻（ms）と量
 * @property {Array<{start: number, last: number}>} calls 当たりの段ごとの呼び（最初と最後の当たりの時刻 ms。足した順）
 * @property {number} footY 立っている兵のうち一番上の足元の y（`standBulwark` が入れる。呼びの位置の基準）
 */

/**
 * 受け止めた量の呼びの時計での見た目。
 * @typedef {Object} BulwarkCallLook
 * @property {number} total その時計までに受けた量の合計
 * @property {number} scale 文字の倍率
 * @property {number} alpha 濃さ（0〜1）
 * @property {number} footY 一番上の受け止める兵の足元の y
 */

/**
 * 段の当たりの組み立ての結果。
 * @typedef {Object} BulwarkStepResult
 * @property {number} duration 段の長さ（ms）
 * @property {number[]} cueTimes きっかけの時刻（最初の当たり。当たりがなければ空）
 */

/**
 * 受け止めの記録を作る。
 * @param {{bulwark?: {total: number, formIds: string[]}|null}} before 攻防の前の写し（`bulwark` を読む）
 * @returns {BulwarkTrack|null} 記録（受け止める兵がいなければ null）
 */
export function createBulwarkTrack(before) {
  if (before.bulwark === null || before.bulwark === undefined) return null;
  return { hits: [], calls: [], footY: 0 };
}

/**
 * まだ終わっていない受け止める兵（`bulwark`）を返す。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @returns {import('./troopMotion.js').TroopUnit[]} 兵（作った順）
 * @throws {Error} いないとき（出来事と名簿の食い違い）
 */
function standingOf(roster) {
  const units = roster.units.filter((unit) => unit.bulwark && unit.end === null);
  if (units.length === 0) throw new Error('bulwarkShow: 受け止める兵が名簿にいません');
  return units;
}

/**
 * 受け止める兵を前の立つ所（`bulwarkPosts`）へ `bulwarkStandMs` で動かす（もう立っている兵は動かさない）。
 * @param {BulwarkTrack} track 記録（`footY` を書く）
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（兵に脚を足す）
 * @param {number} t 段の始め（ms）
 * @returns {number} 段の長さ（ms。動かす兵がいなければ 0）
 * @throws {Error} 受け止める兵がいないとき
 */
export function standBulwark(track, roster, t) {
  const units = standingOf(roster);
  const posts = roster.layout.bulwarkPosts(units.length);
  track.footY = posts[0].y;
  let end = t;
  units.forEach((unit, i) => {
    const { x, y } = posts[i];
    if (unit.x === x && unit.y === y) return;
    addTroopLeg(unit, Math.max(t, unit.freeAt), x, y, BATTLE_ANIM.bulwarkStandMs);
    end = Math.max(end, unit.freeAt);
  });
  return end - t;
}

/**
 * 当たりの呼びを1つ足す。
 * @param {BulwarkTrack} track 記録
 * @param {number} start 最初の当たりの時刻（ms）
 * @param {number} last 最後の当たりの時刻（ms）
 * @returns {void}
 */
function addCall(track, start, last) {
  track.calls.push({ start, last });
}

/**
 * 敵の側の兵・炎・子を受ける段。段の種類（`step.kind`）の兵を前から `step.amount` ポイント、受け止める兵の前（`bulwarkX + contactGap`）へ進める。
 * @param {BulwarkTrack} track 記録
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {import('./battleSteps.js').BattleStep} step 段（`amount`・`kind`。`kind` がなければ敵の攻撃の兵）
 * @param {number} t 段の始め（ms）
 * @param {number} moveMs 移動の時間（ms）
 * @returns {BulwarkStepResult} 段の長さときっかけ
 * @throws {Error} 進む兵のポイントが足りないとき
 */
export function addBulwarkBlock(track, roster, step, t, moveMs) {
  const { bulwarkX, contactGap } = roster.layout;
  const hits = chargePoints(roster, step.kind ?? 'enemy', step.amount, bulwarkX + contactGap, t, moveMs);
  if (hits.length === 0) return { duration: 0, cueTimes: [] };
  for (const hit of hits) track.hits.push({ time: hit.time, points: hit.points });
  const first = hits[0].time;
  const last = hits[hits.length - 1].time;
  addCall(track, first, last);
  return { duration: last - t + BATTLE_ANIM.clashMs, cueTimes: [first] };
}

/**
 * 絵の敵の打撃を受ける段。立っている兵ごとにヒットマークを1つ（時刻は打撃の時刻）出し、受けた量は最初の時刻に全部入れる。
 * @param {BulwarkTrack} track 記録
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（読むだけ）
 * @param {import('./hitMarks.js').HitMarkList} marks ヒットマークの記録（足す）
 * @param {import('./battleSteps.js').BattleStep} step 段（`amount`）
 * @param {number} t 段の始め（ms）
 * @returns {BulwarkStepResult} 段の長さときっかけ
 * @throws {Error} 受け止める兵がいないとき
 */
export function addStrikeBulwark(track, roster, marks, step, t) {
  const units = standingOf(roster);
  const times = strikeTimes(units.length, t).map((time, k) => Math.max(time, units[k].freeAt));
  units.forEach((unit, k) => {
    const size = unit.size > 0 ? unit.size : roster.layout.size;
    addHitMark(marks, unit.x, unit.y - size / 2, times[k]);
  });
  const first = Math.min(...times);
  const last = Math.max(...times);
  track.hits.push({ time: first, points: step.amount });
  addCall(track, first, last);
  return { duration: last - t + BATTLE_ANIM.clashMs, cueTimes: [first] };
}

/**
 * 立っている受け止める兵の体の中心の平均を返す（兵器の石の的）。`standBulwark` の後に呼ぶ。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（読むだけ）
 * @returns {{x: number, y: number}} 位置
 * @throws {Error} 受け止める兵がいないとき
 */
export function bulwarkPoint(roster) {
  const units = standingOf(roster);
  let x = 0;
  let y = 0;
  for (const unit of units) {
    x += unit.x;
    y += unit.y - (unit.size > 0 ? unit.size : roster.layout.size) / 2;
  }
  return { x: x / units.length, y: y / units.length };
}

/**
 * 兵器の石を受けた当たりを記録する。
 * @param {BulwarkTrack} track 記録
 * @param {number} points 受けた量
 * @param {number} time 石が着く時刻（ms）
 * @returns {void}
 */
export function noteBulwark(track, points, time) {
  track.hits.push({ time, points });
  addCall(track, time, time);
}

/**
 * 時計の値での受け止めの呼びの見た目を求める。量はその時計までに受けた合計。
 * 呼びは当たりの段ごとに出直し（倍率は `bulwarkCallPopScale` から 1 へ `bulwarkCallPopMs`）、最後の当たりから `bulwarkCallMs` で消える
 * （終わりの `bulwarkCallFadeMs` で濃さ 1 → 0）。
 * @param {BulwarkTrack|null} track 記録
 * @param {number} clock 演出の時計（ms）
 * @returns {BulwarkCallLook|null} 見た目（記録がない・出ていないときは null）
 */
export function bulwarkCallLook(track, clock) {
  if (track === null) return null;
  const { bulwarkCallMs, bulwarkCallPopMs, bulwarkCallFadeMs, bulwarkCallPopScale } = BATTLE_ANIM;
  let call = null;
  for (const c of track.calls) {
    if (c.start <= clock && (call === null || c.start >= call.start)) call = c;
  }
  if (call === null || clock >= call.last + bulwarkCallMs) return null;
  let total = 0;
  for (const hit of track.hits) {
    if (hit.time <= clock) total += hit.points;
  }
  const pop = Math.min(1, (clock - call.start) / bulwarkCallPopMs);
  return {
    total,
    scale: lerp(bulwarkCallPopScale, 1, easeOutBack(pop)),
    alpha: Math.min(1, (call.last + bulwarkCallMs - clock) / bulwarkCallFadeMs),
    footY: track.footY,
  };
}

/**
 * 呼びが全部消える時刻を返す（演出の終わりの時刻に含める）。
 * @param {BulwarkTrack|null} track 記録
 * @returns {number} 時刻（ms。記録がない・当たりがなければ 0）
 */
export function bulwarkTrackEnd(track) {
  if (track === null || track.calls.length === 0) return 0;
  return Math.max(...track.calls.map((call) => call.last)) + BATTLE_ANIM.bulwarkCallMs;
}
