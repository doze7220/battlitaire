/**
 * 責務: 行動の決まり `cycle`（周期の攻撃。巨人）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { cycleAttackAction, windupAction } from '../enemyActions.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 周期の攻撃の決まり。状態 `countdown` は 0 以上の整数（初期値 null は形の確かめを通らない＝戦闘の始まりの値）。
 * 乱数は攻撃のフェーズだけ量の抽選（振りかぶりは呼ばない）。数え下ろしは `countdown`。隙は攻撃のターン。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const cycleBehavior = Object.freeze({
  initialState: () => ({ countdown: null }),
  isState: (state) => isPlainObject(state) && Number.isInteger(state.countdown) && state.countdown >= 0,
  planNext: (behavior, state, random, unit) => {
    const countdown =
      state.countdown === null || state.countdown <= 0 ? behavior.cycleLength - 1 : state.countdown - 1;
    const action =
      countdown === 0
        ? cycleAttackAction(behavior, random, unit)
        : windupAction();
    return { action, state: { countdown } };
  },
  countdown: (behavior, state) => state.countdown,
  isOpening: (action) => action.kind === 'attack',
});
