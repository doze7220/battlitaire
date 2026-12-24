/**
 * 責務: 行動の決まり `confuse`（混乱の周期。毒キノコ）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { steadyAttackAction, heavyAction, bigGuardAction, confusedAction } from '../enemyActions.js';
import { rollAmount } from '../amountRoll.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 混乱の周期（毒キノコ）。状態 `untilConfuse` は、いま予告したターンから次の混乱のターンまでのターン数（0 なら次のターンの予告で混乱。null はその戦闘でまだ予告していない）。
 * ふつうのターンは攻撃（防御は `createIntent` が抽選）。混乱のターンは強い攻撃（`heavy`）か厚い守り（`bigGuard`）に混乱の印の求めを付ける。
 * 状態の形は `untilConfuse` が null か 0 以上の整数。
 * 乱数は、戦闘の最初のターンは最初の混乱のターンの抽選1回→（ふつうなら）攻撃の量1回、ふつうのターンは攻撃の量1回、混乱のターンは強い攻撃か厚い守りかの抽選1回→量1回→次の混乱までの間隔1回。印の列の選び方は乱数を呼ばない。
 * 数え下ろしは持たない。隙は強い攻撃のターンだけ。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const confuseBehavior = Object.freeze({
  initialState: () => ({ untilConfuse: null }),
  isState: (state) =>
    isPlainObject(state) &&
    (state.untilConfuse === null || (Number.isInteger(state.untilConfuse) && state.untilConfuse >= 0)),
  planNext: (behavior, state, random, unit) => {
    const remaining = state.untilConfuse === null
      ? rollAmount(behavior.firstConfuseTurn, random) - 1
      : state.untilConfuse - 1;
    if (remaining > 0) {
      return { action: steadyAttackAction(behavior, random, unit), state: { untilConfuse: remaining } };
    }
    const base = random() < behavior.heavyChance
      ? heavyAction(behavior, random, unit)
      : bigGuardAction(behavior, random, unit);
    return { action: confusedAction(base), state: { untilConfuse: rollAmount(behavior.confuseInterval, random) } };
  },
  countdown: () => null,
  isOpening: (action) => action.variant === 'heavy',
  variants: () => Object.freeze(['heavy', 'bigGuard']),
});
