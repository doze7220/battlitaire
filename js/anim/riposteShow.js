/**
 * 責務: 英雄の返しで盾の兵から敵の体へ飛ぶ光の記録（出る時刻・着く時刻・着く位置）と、時計から見える光の進み具合を求める。
 * 着く時刻と位置は呼ぶ側（`battleTimeline.js`）が渡す。出る位置は作らない（描画が求める）。描画も状態の変更もしない。
 */

import { easeInOutQuad } from './easing.js';

/**
 * 光1本の記録。
 * @typedef {Object} RiposteLight
 * @property {number} start 光が盾の兵の当たる位置から出る時刻（ms）
 * @property {number} end 光が敵に着いて消える時刻（ms。敵の HP の表示・体・数字が動く時刻と同じ）
 * @property {number} toX 着く位置の x（返しの当たりの位置）
 * @property {number} toY 着く位置の y
 */

/**
 * 返しの光の演出の記録（時間割の `riposte`）。
 * @typedef {Object} RiposteTrack
 * @property {RiposteLight[]} lights 光の記録（足した順＝出る時刻の昇順。返しが親と子に分かれる攻防は2本）
 */

/**
 * 見える光1本の見た目（出る位置は作らない）。
 * @typedef {Object} RiposteLightLook
 * @property {number} progress 出る位置から着く位置への進み具合（0 から 1）
 * @property {number} toX 着く位置の x
 * @property {number} toY 着く位置の y
 */

/**
 * 光を1本足した記録を返す（`track` があればそれに足して返し、なければ新しく作る）。
 * @param {RiposteTrack|null} track これまでの記録（まだ1本もなければ null）
 * @param {number} start 光が出る時刻（ms）
 * @param {number} end 光が敵に着く時刻（ms。`start` より後）
 * @param {{x: number, y: number}} to 着く位置
 * @returns {RiposteTrack} 記録
 */
export function addRiposteLight(track, start, end, to) {
  const result = track ?? { lights: [] };
  result.lights.push({ start, end, toX: to.x, toY: to.y });
  return result;
}

/**
 * 時計の値で見える光を返す。出る時刻から着く時刻の手前までの光だけで、進み具合は `easeInOutQuad((clock − start) / (end − start))`。
 * @param {RiposteTrack} track 記録
 * @param {number} clock 時計の値（ms）
 * @returns {RiposteLightLook[]} 見える光の並び（足した順）
 */
export function sampleRiposte(track, clock) {
  return track.lights
    .filter((light) => clock >= light.start && clock < light.end)
    .map((light) => ({ progress: easeInOutQuad((clock - light.start) / (light.end - light.start)), toX: light.toX, toY: light.toY }));
}

/**
 * 最後の光が着く時刻を返す（演出の終わりに含める）。
 * @param {RiposteTrack|null} track 記録（なければ null）
 * @returns {number} 時刻（ms。光がなければ 0）
 */
export function riposteEnd(track) {
  if (track === null) return 0;
  return track.lights.reduce((latest, light) => Math.max(latest, light.end), 0);
}
