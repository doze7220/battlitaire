/**
 * 責務: 行動の決まり `hoard`（防御を溜めて体当たり。ゴーレム）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { tackleAction, steadyAttackAction, fortifyAction, crouchAction } from '../enemyActions.js';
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
 * 防御を溜めて体当たり（ゴーレム）。状態 `untilFortify`＝いま予告したターンから次の防御を取るの番まであと何ターンか（null＝並びが未開始＝戦闘の始まり・体当たりの後）、
 * `fortifiesLeft`＝身をかがめるまでに残る防御を取るの回数（null は同じく未開始）、`tackleNext`＝次のターンが体当たりか（身をかがめるを予告したターンだけ真）。
 * 状態の形は `untilFortify`・`fortifiesLeft` が null か 0 以上の整数、`tackleNext` が真偽値。
 * 乱数は、並びの始まりのターン（戦闘の1ターン目・体当たりの次のターン）は最初の防御を取るのターン1回・防御を取る回数1回を先に引き、続けて 攻撃は量1回・防御を取るは量1回→次の間隔1回・身をかがめるは0回・体当たりは量1回。
 * 体当たりの次のターンから、戦闘の始まりと同じ数え方で始め直す。数え下ろしは持たない。隙は体当たりのターン（溜めを攻撃に移す行動）。
 * 並びは「（攻撃）→ 防御を取る →（攻撃）→ 防御を取る →…→ 身をかがめる → 体当たり」の繰り返し。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const hoardBehavior = Object.freeze({
  initialState: () => ({ untilFortify: null, fortifiesLeft: null, tackleNext: false }),
  isState: (state) =>
    isPlainObject(state) &&
    (state.untilFortify === null || (Number.isInteger(state.untilFortify) && state.untilFortify >= 0)) &&
    (state.fortifiesLeft === null || (Number.isInteger(state.fortifiesLeft) && state.fortifiesLeft >= 0)) &&
    typeof state.tackleNext === 'boolean',
  planNext: (behavior, state, random, unit) => {
    if (state.tackleNext) {
      return {
        action: tackleAction(behavior, random, unit),
        state: { untilFortify: null, fortifiesLeft: null, tackleNext: false },
      };
    }
    let remaining;
    let left;
    if (state.untilFortify === null) {
      const first = rollAmount(behavior.firstFortifyTurn, random);
      const count = rollAmount(behavior.fortifyCount, random);
      remaining = first - 1;
      left = count;
    } else {
      remaining = state.untilFortify - 1;
      left = state.fortifiesLeft;
    }
    if (remaining > 0) {
      return {
        action: steadyAttackAction(behavior, random, unit),
        state: { untilFortify: remaining, fortifiesLeft: left, tackleNext: false },
      };
    }
    if (left > 0) {
      const action = fortifyAction(behavior, random, unit);
      const interval = rollAmount(behavior.fortifyInterval, random);
      return { action, state: { untilFortify: interval, fortifiesLeft: left - 1, tackleNext: false } };
    }
    return { action: crouchAction(), state: { untilFortify: null, fortifiesLeft: null, tackleNext: true } };
  },
  countdown: () => null,
  isOpening: (action) => action.spendStock === true,
  variants: () => Object.freeze(['fortify', 'crouch', 'tackle']),
});
