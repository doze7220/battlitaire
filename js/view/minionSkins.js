/**
 * 責務: 子（次のターンに持ち越す攻撃のユニット）を持つ敵の種類ごとの、子の絵の表を見え方（ENEMY_LOOKS の minion.skin）から作り、引くだけ。
 * 状態は変えず、import するのは js/looks/enemyLooks.js だけ（ルール層・anim は import しない）。
 */

import { ENEMY_LOOKS } from '../looks/enemyLooks.js';

/**
 * 子の絵（`js/looks/enemyLooks.js` の `SkinLook`）。
 * @typedef {import('../looks/enemyLooks.js').SkinLook} MinionSkin
 */

/**
 * 敵の種類の識別子 → 子の絵の凍結した表。見え方の `minion` を持つ敵だけが持つ。
 * 子の絵は `horde` とは別に持つ（`HORDE_SKINS` には入らない。入ると群れの敵として描かれる）。
 * @type {Readonly<Record<string, Readonly<MinionSkin>>>}
 */
export const MINION_SKINS = Object.freeze(
  Object.fromEntries(
    Object.entries(ENEMY_LOOKS)
      .filter(([, look]) => look.minion !== null)
      .map(([typeId, look]) => [typeId, look.minion.skin]),
  ),
);

/**
 * 敵の種類の子の絵を引く。
 * @param {string|null} typeId 敵の種類の識別子（null なら表にない扱い）
 * @returns {Readonly<MinionSkin>|null} 子の絵。表にないとき null
 */
export function minionSkinOf(typeId) {
  if (typeId === null || !Object.prototype.hasOwnProperty.call(MINION_SKINS, typeId)) return null;
  return MINION_SKINS[typeId];
}
