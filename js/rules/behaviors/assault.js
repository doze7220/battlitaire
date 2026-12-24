/**
 * 責務: 行動の決まり `assault`（毎ターン攻撃だけ。使う敵は `js/master/enemies.js` の `behavior` の列で決まる）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { steadyAttackAction } from '../enemyActions.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 毎ターン攻撃だけの決まり（防御しない）。乱数は量の抽選の1回だけ。状態は持たない（形はプレーンなオブジェクト）・数え下ろしは持たない。
 * 隙はすべてのターン（防御は常に 0）。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const assaultBehavior = Object.freeze({
  initialState: () => ({}),
  isState: (state) => isPlainObject(state),
  planNext: (behavior, state, random, unit) => ({
    action: steadyAttackAction(behavior, random, unit),
    state,
  }),
  countdown: () => null,
  isOpening: () => true,
  variants: () => Object.freeze([]),
});
