/**
 * 責務: 群れ（HP の数の兵。狼の群れ・猪の親子の子のうり坊を含む）で描く敵の種類ごとの、群れの兵の絵の表を見え方（ENEMY_LOOKS の horde.skin）から作り、引くだけ。
 * 状態は変えず、import するのは js/looks/enemyLooks.js だけ（ルール層・anim は import しない）。
 */

import { ENEMY_LOOKS } from '../looks/enemyLooks.js';

/**
 * 群れの兵の絵（`js/looks/enemyLooks.js` の `SkinLook`）。
 * @typedef {import('../looks/enemyLooks.js').SkinLook} HordeSkin
 */

/**
 * 敵の種類の識別子 → 群れの兵の絵の凍結した表。見え方の `horde` を持つ敵（群れで描く敵と、親の絵と子の群れを持つ猪の親子）だけが持つ。
 * 子の絵は `horde` とは別に `minion` に持つので、ここには入らない。
 * 大きさ・並ぶ場所は同じ区切りの `horde.place`（`hordePlaces.js` の `createHordePlaces` が組み立てる）。
 * @type {Readonly<Record<string, Readonly<HordeSkin>>>}
 */
export const HORDE_SKINS = Object.freeze(
  Object.fromEntries(
    Object.entries(ENEMY_LOOKS)
      .filter(([, look]) => look.horde !== null)
      .map(([typeId, look]) => [typeId, look.horde.skin]),
  ),
);

/**
 * 敵の種類の群れの兵の絵を引く。
 * @param {string|null} typeId 敵の種類の識別子（null なら表にない扱い）
 * @returns {Readonly<HordeSkin>|null} 群れの兵の絵。表にないとき null
 */
export function hordeSkinOf(typeId) {
  if (typeId === null || !Object.prototype.hasOwnProperty.call(HORDE_SKINS, typeId)) return null;
  return HORDE_SKINS[typeId];
}

/**
 * 敵の種類が群れで描かれるかを返す。
 * @param {string} typeId 敵の種類の識別子
 * @returns {boolean} 群れで描くなら true
 */
export function isHordeEnemy(typeId) {
  return hordeSkinOf(typeId) !== null;
}
