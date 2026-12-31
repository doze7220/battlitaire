/**
 * 責務: 地図の上を修理の兵の大勢が次の砦の場所へ移り、とんかちで工事をして、砦が建つまでの見た目（兵・煙・砦）を時計の値だけから求める。
 * 道の点は引数で受け取る。乱数・描画・音は使わない（とんかちの合図の時刻だけを答える）。
 */
import { MARCH_ANIM } from './mapConfig.js';
import { clamp01, easeInOutQuad, easeOutBack, easeOutCubic, lerp } from './easing.js';

/**
 * 兵1人の見た目。
 * @typedef {{ x: number, y: number, tilt: number, left: boolean }} MarchSoldier 足元の x・y、傾き（ラジアン）、左を向くか
 */

/**
 * 煙1つの見た目。
 * @typedef {{ x: number, y: number, scale: number, alpha: number }} MarchSmoke 中心の x・y、倍率、濃さ
 */

/**
 * 移動と工事の見た目。
 * @typedef {Object} MarchLook
 * @property {MarchSoldier[]} soldiers 兵（奥から手前の順）
 * @property {MarchSmoke[]} smoke 煙（古い順）
 * @property {{ grow: number, bounce: number }|null} fort 建つ砦の高さの倍率と幅の倍率（まだなら null）
 */

/**
 * 番号から 0〜1 の決まったばらつきを作る（乱数の代わり）。
 * @param {number} n 番号
 * @returns {number} 0 以上 1 未満
 */
function scatter(n) {
  const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
}

/**
 * 折れ線の上の、始まりから割合 p の所を求める。
 * @param {ReadonlyArray<{ x: number, y: number }>} path 点の列（2つ以上）
 * @param {number} p 割合（0〜1）
 * @returns {{ x: number, y: number, dx: number }} 点と、そこでの進む向きの x
 */
export function pointOnPath(path, p) {
  const lengths = path.slice(1).map((b, i) => Math.hypot(b.x - path[i].x, b.y - path[i].y));
  let rest = lengths.reduce((sum, v) => sum + v, 0) * p;
  let at = 0;
  while (at < lengths.length - 1 && rest > lengths[at]) {
    rest -= lengths[at];
    at += 1;
  }
  const t = lengths[at] === 0 ? 0 : clamp01(rest / lengths[at]);
  return { x: lerp(path[at].x, path[at + 1].x, t), y: lerp(path[at].y, path[at + 1].y, t), dx: path[at + 1].x - path[at].x };
}

/**
 * とんかちを打つ時刻（演出の始まりからのミリ秒）。
 * @returns {number[]} 時刻（早い順）
 */
export function hammerTimes() {
  const { marchMs, hammerGapMs, hammerCount, hammerLeadMs } = MARCH_ANIM;
  return Array.from({ length: hammerCount }, (_, i) => marchMs + hammerLeadMs + i * hammerGapMs);
}

/**
 * 砦が建つ時刻（演出の始まりからのミリ秒）。
 * @returns {number} 時刻
 */
export function fortDoneAt() {
  const times = hammerTimes();
  return times[times.length - 1] + MARCH_ANIM.hammerGapMs;
}

/**
 * 移動と工事の全体の長さ。
 * @returns {number} ミリ秒
 */
export function marchTotalMs() {
  return fortDoneAt() + MARCH_ANIM.doneMs;
}

/**
 * 兵1人の見た目を求める。道の間は列になって跳ね、着くと工事の場所の周りに散ってとんかちを振り、建つと跳んで喜ぶ。
 * @param {ReadonlyArray<{ x: number, y: number }>} path 前の砦の足元から新しい砦の足元までの点の列
 * @param {number} i 兵の番号
 * @param {number} clock 演出の時計（ミリ秒）
 * @returns {MarchSoldier} 見た目
 */
function soldierLook(path, i, clock) {
  const a = MARCH_ANIM;
  const p = easeInOutQuad(clamp01((clock - i * a.soldierGapMs) / (a.marchMs - (a.soldiers - 1) * a.soldierGapMs)));
  const on = pointOnPath(path, p);
  const site = path[path.length - 1];
  const spread = (i + 0.5) / a.soldiers;
  const angle = spread * Math.PI * 2 + scatter(i) * 0.5;
  const home = { x: site.x + Math.cos(angle) * a.siteRadiusX, y: site.y + Math.sin(angle) * a.siteRadiusY };
  const arrive = clamp01((p - a.spreadFrom) / (1 - a.spreadFrom));
  const lane = { x: on.x + (scatter(i + 20) - 0.5) * a.laneWidth, y: on.y + (scatter(i + 40) - 0.5) * a.laneWidth };
  const x = lerp(lane.x, home.x, arrive);
  const y = lerp(lane.y, home.y, arrive);
  if (p < 1) return { x, y: y - Math.abs(Math.sin(clock / a.hopMs + i)) * a.hopHeight, tilt: 0, left: on.dx < 0 };
  const left = home.x > site.x;
  if (clock >= fortDoneAt()) return { x, y: y - Math.abs(Math.sin((clock - fortDoneAt()) / a.cheerMs + i)) * a.cheerHeight, tilt: 0, left };
  const beat = ((clock - a.marchMs - a.hammerLeadMs) / a.hammerGapMs + (i % 2) * 0.5 + 8) % 1;
  return { x, y, tilt: (left ? -1 : 1) * lerp(a.swing, -a.swing, easeOutCubic(beat)), left };
}

/**
 * 煙の見た目を求める。とんかちのたびに少し、砦が建つ時にまとめて出て、ふくらみながら消える。
 * @param {{ x: number, y: number }} site 新しい砦の足元
 * @param {number} clock 演出の時計（ミリ秒）
 * @returns {MarchSmoke[]} 煙
 */
function smokeLook(site, clock) {
  const a = MARCH_ANIM;
  const smoke = [];
  const bursts = [...hammerTimes().map((at) => ({ at, count: a.smokePerHit, wide: a.smokeReach })), { at: fortDoneAt(), count: a.smokeAtDone, wide: a.smokeReachAtDone }];
  bursts.forEach(({ at, count, wide }, b) => {
    const p = (clock - at) / a.smokeMs;
    if (p < 0 || p >= 1) return;
    for (let k = 0; k < count; k += 1) {
      const n = b * 11 + k;
      const angle = ((k + scatter(n)) / count) * Math.PI * 2;
      const reach = easeOutCubic(p) * wide * (0.6 + scatter(n + 60) * 0.6);
      smoke.push({
        x: site.x + Math.cos(angle) * reach,
        y: site.y - a.smokeLift + Math.sin(angle) * reach * 0.55 - p * a.smokeRise,
        scale: lerp(0.35, 0.9, easeOutCubic(p)) * (0.7 + scatter(n + 90) * 0.5),
        alpha: 1 - p * p,
      });
    }
  });
  return smoke;
}

/**
 * 砦の見た目を求める。とんかちのたびに少しずつ伸び、最後にぽんと建つ。
 * @param {number} clock 演出の時計（ミリ秒）
 * @returns {{ grow: number, bounce: number }|null} 高さ・幅の倍率。まだなら null
 */
function fortLook(clock) {
  const a = MARCH_ANIM;
  const done = fortDoneAt();
  if (clock >= done) {
    const p = easeOutBack(clamp01((clock - done) / a.popMs));
    return { grow: lerp(a.halfBuilt, 1, p), bounce: lerp(a.halfBuilt + 0.35, 1, p) };
  }
  const hits = hammerTimes().filter((at) => clock >= at).length;
  return hits === 0 ? null : { grow: (hits / a.hammerCount) * a.halfBuilt, bounce: a.halfBuilt + 0.35 };
}

/**
 * 移動と工事の見た目を求める。
 * @param {ReadonlyArray<{ x: number, y: number }>} path 前の砦の足元から新しい砦の足元までの点の列
 * @param {number} clock 演出の時計（ミリ秒）
 * @returns {MarchLook} 見た目
 */
export function marchLook(path, clock) {
  const soldiers = Array.from({ length: MARCH_ANIM.soldiers }, (_, i) => soldierLook(path, i, clock));
  return { soldiers: soldiers.sort((p, q) => p.y - q.y), smoke: smokeLook(path[path.length - 1], clock), fort: fortLook(clock) };
}
