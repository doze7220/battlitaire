/**
 * 責務: 攻城兵器を持つ敵の種類ごとの、兵器の絵の配置（絵・中心 x・高さ・剣が当たる位置・石の出る位置・予告の札を下げる量）の表を持ち、そこから配置を組み立てる。
 * 状態は持たず、import するのは spriteView.js だけ（ルール層・anim は import しない）。
 */

import { SPRITE_IDS, spriteFitRect } from './spriteView.js';

/**
 * 兵器の絵の配置の表の行（兵器を持つ敵だけが持つ）。
 * @typedef {Object} SiegePlaceDef
 * @property {string} sprite スプライトの識別子（SPRITE_IDS の値）
 * @property {number} cx 絵の中心の x
 * @property {number} height 絵の高さ
 * @property {number} hit 剣が当たって止まる x の、絵の矩形の幅に対する割合（左端から）
 * @property {{ x: number, y: number }} shot 石が出る位置の、絵の矩形に対する割合（x は左端から、y は上端から）
 * @property {number} intentDy 最上部の兵器の HP ゲージの行の分だけ、予告の札を下げる量（px）
 */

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
 * 敵の種類の識別子 → 兵器の絵の配置の行（兵器を持つ敵だけが持つ。行がないのに兵器を持つ敵を描くと Error）。試遊で決め直す値。
 * 侵略軍の兵（高さ 24）より大きく、巨人・ゴーレム（高さ 200）より小さい。
 * @type {Readonly<Record<string, Readonly<SiegePlaceDef>>>}
 */
export const SIEGE_PLACES = Object.freeze({
  invaders: Object.freeze({
    sprite: SPRITE_IDS.catapult,
    cx: 556,
    height: 96,
    hit: 0.15,
    shot: Object.freeze({ x: 0.15, y: 0.1 }),
    intentDy: 14,
  }),
});

/**
 * 兵器を持つ敵の種類ごとの兵器の絵の配置を作る。
 * @param {Object} params 引数
 * @param {number} params.groundY 地面の下端の y（絵の足元）
 * @returns {Readonly<Record<string, Readonly<SiegePlace>>>} 識別子 → 配置（凍結）
 */
export function createSiegePlaces({ groundY }) {
  /** @type {Record<string, Readonly<SiegePlace>>} */
  const places = {};
  for (const typeId of Object.keys(SIEGE_PLACES)) {
    const def = SIEGE_PLACES[typeId];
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
