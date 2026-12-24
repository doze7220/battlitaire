/**
 * 責務: 行動の決まり `soar`（飛び立ってから強襲。グリフォン）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { landedAction, steadyAttackAction, swoopAction, takeoffAction } from '../enemyActions.js';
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
 * 飛び立ってから強襲の決まり（ふつう・飛び立つ・強襲・隙の並び）。
 * 状態 `{ untilTakeoff, follow }`: `untilTakeoff` はいま予告したターンから次に飛び立つターンまでのターン数（null は並びが未開始＝戦闘の始まり）、
 * `follow` は次のターンが決まっているか（'swoop'＝飛び立つの次は強襲、'landed'＝強襲の次は隙、null＝決まっていない）。初期値 `{ untilTakeoff: null, follow: null }`。
 * 並び: 戦闘の最初は `firstTakeoffTurn` の幅のターン目に飛び立つ（それまではふつう）→ 強襲 → 隙 → 隙を含めて `takeoffInterval` の幅のターンの後に次の飛び立つ。
 * 例（最初 2・間隔 3）: 1 ふつう → 2 飛び立つ → 3 強襲 → 4 隙 → 5 ふつう → 6 ふつう → 7 飛び立つ → 8 強襲 → 9 隙 …
 * 乱数: 戦闘の最初のターンは最初の飛び立つの抽選1回＋ふつうの量1回、ふつうは量1回、飛び立つは0回、強襲は量1回、隙は量1回＋間隔の抽選1回。数え下ろしは持たない。
 * 隙は飛び立つ・強襲・隙のターン（防御を張らない。防御の乱数も呼ばない）。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const soarBehavior = Object.freeze({
  initialState: () => ({ untilTakeoff: null, follow: null }),
  isState: (state) =>
    isPlainObject(state) &&
    (state.untilTakeoff === null || (Number.isInteger(state.untilTakeoff) && state.untilTakeoff >= 0)) &&
    (state.follow === null || state.follow === 'swoop' || state.follow === 'landed'),
  planNext: (behavior, state, random, unit) => {
    if (state.follow === 'swoop') {
      return { action: swoopAction(behavior, random, unit), state: { untilTakeoff: 0, follow: 'landed' } };
    }
    if (state.follow === 'landed') {
      const action = landedAction(behavior, random, unit);
      const interval = rollAmount(behavior.takeoffInterval, random);
      return { action, state: { untilTakeoff: interval, follow: null } };
    }
    const until = state.untilTakeoff === null ? rollAmount(behavior.firstTakeoffTurn, random) : state.untilTakeoff;
    const remaining = until - 1;
    if (remaining > 0) {
      return { action: steadyAttackAction(behavior, random, unit), state: { untilTakeoff: remaining, follow: null } };
    }
    return { action: takeoffAction(), state: { untilTakeoff: 0, follow: 'swoop' } };
  },
  countdown: () => null,
  isOpening: (action) => action.variant === 'takeoff' || action.variant === 'swoop' || action.variant === 'landed',
  variants: () => Object.freeze(['takeoff', 'swoop', 'landed']),
});
