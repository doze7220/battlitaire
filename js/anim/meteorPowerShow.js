/**
 * 責務: チャージのターンの攻防で、メテオの量が減る記録と「不発！」の時刻の記録を、予告のメテオの値の写しと敵の HP の変化から作る。
 * 減る式は `chantShow.js` の `buildChantTrack` を呼んで共用し、量は数え直さない。位置は作らず、描画も状態の変更もしない。
 */

import { buildChantTrack } from './chantShow.js';

/**
 * メテオの量の減りと「不発！」の記録を作る。チャージのターン（`power` が数で `turnsLeft` が 1 以上）だけ記録を持つ。
 * 記録の形は `ChantTrack` で、`line` は攻防の前の量、`drops` の `left` はその時刻以降の量、`breakAt` は「不発！」が出る時刻。
 * 時計での量は `chantLeftAt`、文字の見た目は `chantCallLook`、文字が消える時刻は `chantTrackEnd`（いずれも `chantShow.js`）で求める。
 * 敵を倒した攻防（敵の HP の表示値が 0 になる）と、初めから量が 0 の攻防では「不発！」を出さない（`breakAt` が null）。
 * @param {{power: number|null, turnsLeft: number}|null} meteor 攻防の前の写しの `meteor`（予告の `meteor` の写し。メテオを持たない予告・省かれた古い写しは null）
 * @param {import('./hpTrack.js').HpChange[]} enemyChanges 敵の HP の表示値の変化
 * @returns {import('./chantShow.js').ChantTrack|null} 記録（チャージのターンでなければ null）
 */
export function buildMeteorPowerTrack(meteor, enemyChanges) {
  if (meteor === null || meteor.power === null || meteor.turnsLeft < 1) return null;
  const track = buildChantTrack({ line: meteor.power }, enemyChanges);
  const silent = meteor.power === 0 || enemyChanges.some((change) => change.to <= 0);
  return silent ? { ...track, breakAt: null } : track;
}
