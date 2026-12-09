/**
 * 責務: 群れ（HP の数の兵。狼の群れ・猪の親子の子のうり坊を含む）で描く敵の種類ごとの、群れの兵の絵の組（HP の群れ・攻撃の兵・守りの兵）の表を見え方（ENEMY_LOOKS の horde）から作り、引くだけ。
 * 状態は変えず、import するのは js/looks/enemyLooks.js だけ（ルール層・anim は import しない）。
 */
/**
 * 足すときに書き足す所（群れの兵の絵の項目）:
 * - 項目を足すときは、見え方の `HordeLook`（`js/looks/enemyLooks.js`）・群れの敵の見え方の値・`js/view/hordeSkins.js` の `HORDE_SKIN_ROLES` の並びと `HordeSkinSet` の項目を足す。
 * - 新しい項目を描く兵の種類は、`js/view/troopView.js` の `TROOP_LOOKS` に行を足し、その行の `horde` に項目名を書く（行がないと絵として使われない）。
 */

import { ENEMY_LOOKS } from '../looks/enemyLooks.js';

/**
 * 群れの兵の絵（`js/looks/enemyLooks.js` の `SkinLook`）。
 * @typedef {import('../looks/enemyLooks.js').SkinLook} HordeSkin
 */

/**
 * 群れの敵1種の絵の組（`HORDE_SKIN_ROLES` の全項目を持つ）。
 * @typedef {Object} HordeSkinSet
 * @property {Readonly<HordeSkin>} skin HP の群れ（兵の種類 goblin。敵の本体として並ぶ兵）の絵
 * @property {Readonly<HordeSkin>} attackSkin 攻撃の兵（兵の種類 enemy）の絵
 * @property {Readonly<HordeSkin>} guardSkin 守りの兵（兵の種類 enemyGuard）の絵
 */

/**
 * 群れの絵の組の項目名の並び（`HordeSkinSet` の項目。`TROOP_LOOKS` の群れの行の `horde` が指す名前）。
 * @type {ReadonlyArray<string>}
 */
export const HORDE_SKIN_ROLES = Object.freeze(['skin', 'attackSkin', 'guardSkin']);

/**
 * 敵の種類の識別子 → 群れの兵の絵の組の凍結した表。見え方の `horde` を持つ敵（群れで描く敵と、親の絵と子の群れを持つ猪の親子）だけが持つ。
 * 作るとき、`HORDE_SKIN_ROLES` のどれかが見え方にない敵があれば Error（足し忘れを起動時に見つける）。
 * 子の絵は `horde` とは別に `minion` に持つので、ここには入らない。
 * 大きさ・並ぶ場所は同じ区切りの `horde.place`（`hordePlaces.js` の `createHordePlaces` が組み立てる）。
 * @type {Readonly<Record<string, Readonly<HordeSkinSet>>>}
 */
export const HORDE_SKINS = Object.freeze(
  Object.fromEntries(
    Object.entries(ENEMY_LOOKS)
      .filter(([, look]) => look.horde !== null)
      .map(([typeId, look]) => {
        const set = {};
        for (const role of HORDE_SKIN_ROLES) {
          if (look.horde[role] === undefined) throw new Error(`群れの敵の絵の項目がありません: ${typeId}.${role}`);
          set[role] = look.horde[role];
        }
        return [typeId, Object.freeze(set)];
      }),
  ),
);

/**
 * 敵の種類の群れの兵の絵を引く。
 * @param {string|null} typeId 敵の種類の識別子（null なら表にない扱い）
 * @param {string} [role='skin'] 絵の項目名（`HORDE_SKIN_ROLES` のどれか。既定は HP の群れの絵）
 * @returns {Readonly<HordeSkin>|null} 群れの兵の絵。表にないとき null
 * @throws {Error} role が `HORDE_SKIN_ROLES` にないとき
 */
export function hordeSkinOf(typeId, role = 'skin') {
  if (!HORDE_SKIN_ROLES.includes(role)) throw new Error(`未知の群れの絵の項目: ${role}`);
  if (typeId === null || !Object.prototype.hasOwnProperty.call(HORDE_SKINS, typeId)) return null;
  return HORDE_SKINS[typeId][role];
}

/**
 * 敵の種類が群れで描かれるかを返す。
 * @param {string} typeId 敵の種類の識別子
 * @returns {boolean} 群れで描くなら true
 */
export function isHordeEnemy(typeId) {
  return hordeSkinOf(typeId) !== null;
}
