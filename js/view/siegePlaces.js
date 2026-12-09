/**
 * 責務: 敵の見え方（`js/looks/enemyLooks.js`）の `siege` から、攻城兵器を持つ敵ごとの兵器の絵の配置（体の枠・足元・剣が当たる位置・石の出る位置・予告の札を下げる量）を組み立てる。
 * 値の表も状態も持たず、import するのは spriteView.js と `js/looks/enemyLooks.js` だけ（ルール層・anim は import しない）。
 */

import { SIDES, sidePointX } from './spriteView.js';
import { ENEMY_LOOKS } from '../looks/enemyLooks.js';

/**
 * 兵器の絵の配置。
 * @typedef {Object} SiegePlace
 * @property {string} sprite スプライトの識別子（SPRITE_IDS の値）
 * @property {{ x: number, y: number }} foot 足元（基準点）の位置（x ＝ `siege.cx`、y ＝ groundY）
 * @property {'own'|'enemy'} side 陣営（`SIDES.enemy`。`drawUnit` に渡して敵の側で反転して描く）
 * @property {{ x: number, y: number, w: number, h: number }} rect 体の枠（足元を下端の中央に置いた矩形。絵の大きさには使わない）
 * @property {number} hitX 剣が当たって止まる足元の x（右向きの絵の座標の `hit` を `sidePointX` で画面の x にしたもの）
 * @property {{ x: number, y: number }} shotFrom 石が出る位置（x は `sidePointX`、y は体の枠の上端から）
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
    const rect = { x: def.cx - def.width / 2, y: groundY - def.height, w: def.width, h: def.height };
    places[typeId] = Object.freeze({
      sprite: def.sprite,
      foot: Object.freeze({ x: def.cx, y: groundY }),
      side: SIDES.enemy,
      rect: Object.freeze(rect),
      hitX: sidePointX(def.cx, SIDES.enemy, (def.hit - 0.5) * def.width),
      shotFrom: Object.freeze({
        x: sidePointX(def.cx, SIDES.enemy, (def.shot.x - 0.5) * def.width),
        y: rect.y + rect.h * def.shot.y,
      }),
      intentDy: def.intentDy,
    });
  }
  return Object.freeze(places);
}
