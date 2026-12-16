/**
 * 責務: 城に通った攻撃で行動回数が減るときの、城から敵へ飛ぶ金貨の記録（出る時刻・着く時刻）と、時計から見える金貨の進み具合を求める。
 * 減る数は段の `stolen`（攻防の結果の `stolenActions` の写し）を読むだけで、決め直さない。位置は作らない（描画が求める）。描画も状態の変更もしない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { easeOutCubic } from './easing.js';
import { staggerDelay } from './troopRoster.js';

/**
 * 金貨1枚の記録。
 * @typedef {Object} TheftCoin
 * @property {number} start 金貨が城から出る時刻（ms）
 * @property {number} end 金貨が敵に着いて消える時刻（ms）
 */

/**
 * 金貨が飛ぶ演出の記録（時間割の `theft`）。
 * @typedef {Object} TheftTrack
 * @property {TheftCoin[]} coins 金貨の記録（番号の順。出る時刻の昇順）
 */

/**
 * 見える金貨1枚の見た目（位置は作らない）。
 * @typedef {Object} TheftCoinLook
 * @property {number} index 金貨の番号（0 から。着く位置を縦にずらす元）
 * @property {number} progress 城から敵への進み具合（0 から 1）
 */

/**
 * 金貨が飛ぶ記録を作る。枚数は `stolen × theftCoinsPerAction`。k 枚目（全体 n 枚）は `hitAt + staggerDelay(k, n, theftCoinStaggerMs, theftCoinStaggerMaxMs)` に出て、`theftCoinFlyMs` 後に着く。
 * @param {number} stolen 減る行動回数（1 以上の整数。段の `stolen`）
 * @param {number} hitAt 金貨が出始める時刻（ms。城の HP の表示が減り始める時刻）
 * @returns {TheftTrack} 記録
 */
export function buildTheftTrack(stolen, hitAt) {
  const { theftCoinsPerAction, theftCoinFlyMs, theftCoinStaggerMs, theftCoinStaggerMaxMs } = BATTLE_ANIM;
  const count = stolen * theftCoinsPerAction;
  const coins = [];
  for (let k = 0; k < count; k++) {
    const start = hitAt + staggerDelay(k, count, theftCoinStaggerMs, theftCoinStaggerMaxMs);
    coins.push({ start, end: start + theftCoinFlyMs });
  }
  return { coins };
}

/**
 * 時計の値で見える金貨を返す。出る時刻から着く時刻の手前までの金貨だけで、進み具合は `easeOutCubic((clock − start) / theftCoinFlyMs)`。
 * @param {TheftTrack} track 記録
 * @param {number} clock 時計の値（ms）
 * @returns {TheftCoinLook[]} 見える金貨の並び（番号の順）
 */
export function sampleTheft(track, clock) {
  const looks = [];
  track.coins.forEach((coin, index) => {
    if (clock < coin.start || clock >= coin.end) return;
    looks.push({ index, progress: easeOutCubic((clock - coin.start) / BATTLE_ANIM.theftCoinFlyMs) });
  });
  return looks;
}

/**
 * 最後の金貨が着く時刻を返す（演出の終わりに含める）。
 * @param {TheftTrack|null} track 記録（なければ null）
 * @returns {number} 時刻（ms。金貨がなければ 0）
 */
export function theftEnd(track) {
  if (track === null) return 0;
  return track.coins.reduce((latest, coin) => Math.max(latest, coin.end), 0);
}
