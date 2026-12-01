/**
 * 責務: 敵の見え方（`js/looks/enemyLooks.js`）の `siege` から、攻城兵器を持つ敵ごとの兵器の絵の配置（絵の矩形・剣が当たる位置・石の出る位置・予告の札を下げる量）を組み立てる。
 * 値の表も状態も持たず、import するのは spriteView.js と `js/looks/enemyLooks.js` だけ（ルール層・anim は import しない）。
 */

import { spriteFitRect } from './spriteView.js';
import { ENEMY_LOOKS } from '../looks/enemyLooks.js';

/**
 * 兵器の絵の配置。
 * @typedef {Object} SiegePlace
 * @property {string} sprite スプライトの識別子（SPRITE_IDS の値）
 * @property {{ x: number, y: number, w: number, h: number }} rect 絵の矩形（足元が groundY）
 * @property {number} hitX 剣が当たって止まる足元の x（`rect.x + rect.w × hit`）
 * @property {{ x: number, y: number }} shotFrom 石が出る位置
 * @property {number} intentDy 予告の札を下げる量（px）
 */

/**
 * 兵器を持つ敵の種類ごとの兵器の絵の配置を作る。`ENEMY_LOOKS` のうち `siege` が null でない敵だけが持つ
 * （null なのに兵器を持つ敵を描くと Error（`siegeView.js`））。`layout.js` の `BattleLayout.siegePlaces` に持たれる。
 * @param {Object} params 引数
 * @param {number} params.groundY 地面の下端の y（絵の足元）
 * @returns {Readonly<Record<string, Readonly<SiegePlace>>>} 識別子 → 配置（凍結）
 */
export function createSiegePlaces({ groundY }) {
  /** @type {Record<string, Readonly<SiegePlace>>} */
  const places = {};
  for (const [typeId, look] of Object.entries(ENEMY_LOOKS)) {
    const def = look.siege;
    if (def === null) continue;
    const rect = spriteFitRect(def.sprite, def.cx, groundY, def.height);
    places[typeId] = Object.freeze({
      sprite: def.sprite,
      rect: Object.freeze(rect),
      hitX: rect.x + rect.w * def.hit,
      shotFrom: Object.freeze({ x: rect.x + rect.w * def.shot.x, y: rect.y + rect.h * def.shot.y }),
      intentDy: def.intentDy,
    });
  }
  return Object.freeze(places);
}
