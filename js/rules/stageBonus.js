/**
 * 責務: ステージの番号から敵の加算量（HP の百分率・攻撃・防御）をステージの行から引くことと、加算後の最大 HP の計算（純粋関数。ルール層）。
 * 加算量を引くのはこのファイルだけ。
 */

import { floorToUnit } from './unitPoints.js';
import { stageSpecOf } from './stageSpecs.js';

/**
 * ステージの加算量。
 * @typedef {Object} StageBonus
 * @property {number} hpPercent 最大 HP に足す百分率（0 以上の整数）
 * @property {number} attack 攻撃の値に足す量（0 以上の整数）
 * @property {number} defense 防御の量に足す量（0 以上の整数）
 */

/**
 * ステージの番号から加算量を引く（ステージの表の行の値そのもの。計算はしない）。
 * 返す物は設定の値そのものなので、読むだけで書き換えない。
 * @param {readonly Readonly<import('./config.js').StageSpec>[]} stageSpecs 通しの番号の順のステージの行（`RULES.stageSpecs`）
 * @param {number} stageNumber ステージの番号（1 以上の整数）
 * @returns {StageBonus} 加算量（どれも 0 以上の整数）
 * @throws {Error} 番号が範囲外のとき（`stageSpecOf` の Error）
 */
export function stageBonusOf(stageSpecs, stageNumber) {
  return stageSpecOf(stageSpecs, stageNumber).bonus;
}

/**
 * 加算後の最大 HP を求める。
 * @param {number} baseMaxHp 設定の最大 HP
 * @param {StageBonus} bonus ステージの加算量
 * @param {number} [unit] 1体のポイント（結果をこの倍数に切り捨てる。既定 1。1 では今と同じ値）
 * @returns {number} 加算後の最大 HP（切り捨て。unit の倍数）
 */
export function grownMaxHp(baseMaxHp, bonus, unit = 1) {
  return floorToUnit(Math.floor((baseMaxHp * (100 + bonus.hpPercent)) / 100), unit);
}
