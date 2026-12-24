/**
 * 責務: 行動の決まり `glare`（目が光ってから石化の視線。バジリスク）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { gazeAction, glintAction, steadyAttackAction } from '../enemyActions.js';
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
 * 目が光ってから石化の視線の決まり（ふつう・目が光る・石化の視線の並び）。
 * 状態 `{ untilGlint, follow }`: `untilGlint` はいま予告したターンから次に目が光るターンまでのターン数（null は並びが未開始＝戦闘の始まり）、
 * `follow` は次のターンが決まっているか（'gaze'＝目が光るの次は石化の視線、null＝決まっていない）。初期値 `{ untilGlint: null, follow: null }`。
 * 並び: 戦闘の最初は `firstGlintTurn` の幅のターン目に目が光る（それまではふつう）→ 石化の視線 → 視線の後に `glintInterval` の幅のターン数のふつうが続き、また目が光る。
 * 例（最初 2・間隔 2）: 1 ふつう → 2 目が光る → 3 視線 → 4 ふつう → 5 ふつう → 6 目が光る → 7 視線 …（視線から次の視線までは間隔 + 2 ターン）。
 * 乱数: 戦闘の最初のターンは最初の目が光るの抽選1回＋ふつうの量1回、ふつうは量1回、目が光るは量1回、視線は間隔の抽選1回（量は引かない）。数え下ろしは持たない。
 * 隙は目が光る・視線のターン（防御を張らない。防御の乱数も呼ばない）。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const glareBehavior = Object.freeze({
  initialState: () => ({ untilGlint: null, follow: null }),
  isState: (state) =>
    isPlainObject(state) &&
    (state.untilGlint === null || (Number.isInteger(state.untilGlint) && state.untilGlint >= 0)) &&
    (state.follow === null || state.follow === 'gaze'),
  planNext: (behavior, state, random, unit) => {
    if (state.follow === 'gaze') {
      const action = gazeAction();
      const interval = rollAmount(behavior.glintInterval, random);
      return { action, state: { untilGlint: interval + 1, follow: null } };
    }
    const until = state.untilGlint === null ? rollAmount(behavior.firstGlintTurn, random) : state.untilGlint;
    const remaining = until - 1;
    if (remaining > 0) {
      return { action: steadyAttackAction(behavior, random, unit), state: { untilGlint: remaining, follow: null } };
    }
    return { action: glintAction(behavior, random, unit), state: { untilGlint: 0, follow: 'gaze' } };
  },
  countdown: () => null,
  isOpening: (action) => action.variant === 'glint' || action.variant === 'gaze',
  variants: () => Object.freeze(['glint', 'gaze']),
});
