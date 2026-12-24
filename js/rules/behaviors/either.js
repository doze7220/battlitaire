/**
 * 責務: 行動の決まり `either`（攻撃か防御。骸骨）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { bigGuardAction, guardAction, steadyAttackAction } from '../enemyActions.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 攻撃か防御の決まり。状態の形はプレーンなオブジェクト（中身は持たない）。
 * 乱数は、攻撃の抽選1回→当たれば量1回、外れれば大防御の抽選1回→量1回。数え下ろしは持たない。隙は攻撃のターン。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const eitherBehavior = Object.freeze({
  initialState: () => ({}),
  isState: (state) => isPlainObject(state),
  planNext: (behavior, state, random, unit) => {
    let action;
    if (random() < behavior.attackChance) {
      action = steadyAttackAction(behavior, random, unit);
    } else if (random() < behavior.bigGuardChance) {
      action = bigGuardAction(behavior, random, unit);
    } else {
      action = guardAction(behavior, random, unit);
    }
    return { action, state };
  },
  countdown: () => null,
  isOpening: (action) => action.kind === 'attack',
  variants: () => Object.freeze(['bigGuard']),
});
