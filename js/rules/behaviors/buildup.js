/**
 * 責務: 行動の決まり `buildup`（溜めて大攻撃。狼の群れ）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { chargeAction, heavyAction, steadyAttackAction } from '../enemyActions.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 溜めて大攻撃の決まり。状態 `turnsToHeavy` は null か 0 以上の整数、`chargeTurns` は 0 以上の整数。
 * 乱数は、溜めていないターンは溜める抽選1回（外れれば量1回が続く）・溜めの続きは0回・大攻撃は量1回・大攻撃の次は量1回。
 * 数え下ろしは、溜めが2ターン以上の敵の溜めのターン中だけ（溜めていないターン・大攻撃のターン・溜めが1ターンの敵では null）。隙は常に真。
 * `turnsToHeavy` はその予告のターンから大攻撃まであと何ターンか（null＝溜めていない、0＝大攻撃のターン）、`chargeTurns` はその溜めの長さ（溜めていなければ 0）。
 * 溜めていないターンは溜める確率で抽選し、当たれば溜める（振りかぶり・中の種類 `charge`・量 0）を設定のターン数続け、その次のターンに大攻撃（攻撃・中の種類 `heavy`）、外れればふつうの攻撃。大攻撃の次のターンはふつうの攻撃。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const buildupBehavior = Object.freeze({
  initialState: () => ({ turnsToHeavy: null, chargeTurns: 0 }),
  isState: (state) =>
    isPlainObject(state) &&
    (state.turnsToHeavy === null || (Number.isInteger(state.turnsToHeavy) && state.turnsToHeavy >= 0)) &&
    Number.isInteger(state.chargeTurns) &&
    state.chargeTurns >= 0,
  planNext: (behavior, state, random, unit) => {
    const idle = { turnsToHeavy: null, chargeTurns: 0 };
    if (state.turnsToHeavy !== null && state.turnsToHeavy >= 2) {
      return {
        action: chargeAction(),
        state: { turnsToHeavy: state.turnsToHeavy - 1, chargeTurns: state.chargeTurns },
      };
    }
    if (state.turnsToHeavy === 1) {
      return {
        action: heavyAction(behavior, random, unit),
        state: { turnsToHeavy: 0, chargeTurns: state.chargeTurns },
      };
    }
    if (state.turnsToHeavy === 0) {
      return { action: steadyAttackAction(behavior, random, unit), state: idle };
    }
    if (random() < behavior.chargeChance) {
      return {
        action: chargeAction(),
        state: { turnsToHeavy: behavior.chargeTurns, chargeTurns: behavior.chargeTurns },
      };
    }
    return { action: steadyAttackAction(behavior, random, unit), state: idle };
  },
  countdown: (behavior, state) =>
    state.chargeTurns >= 2 && state.turnsToHeavy !== null && state.turnsToHeavy >= 1 ? state.turnsToHeavy : null,
  isOpening: () => true,
  variants: () => Object.freeze(['charge', 'heavy']),
});
