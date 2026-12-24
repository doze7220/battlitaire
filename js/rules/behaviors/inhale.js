/**
 * 責務: 行動の決まり `inhale`（吸い込んでからブレス。サラマンダー・ドラゴン）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か・設定の確かめ）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { breathAction, clawAction, inhaleAction } from '../enemyActions.js';
import { isBurnShape } from '../cardBurn.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 吸い込んでからブレスの決まり。状態 `lastVariant` は 'claw'・'inhale'・'breath' のどれか（初期値 null は形の確かめを通らない＝戦闘の始まりの値）。
 * 乱数は、ブレス・爪は量の抽選、それ以外は吸い込むの抽選→外れなら爪の量。数え下ろしは持たない。隙は吸い込むターン。
 * 直前の予告が吸い込むなら必ずブレス、ブレスなら必ず爪、それ以外（敵が出た最初のフェーズを含む）は毎フェーズ確率で吸い込むを予告し、外れれば爪。
 * 直前に予告した行動を決まりの状態に持つ（予告の時点で進める）。
 * 設定の確かめ（`specError`）: `breath.burn` が枚数の幅か全部かのどちらか片方の形で、火を残す印 `fire` は無いか `true`（`isBurnShape`。書き忘れ・両方書きもここで見つかる）。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const inhaleBehavior = Object.freeze({
  initialState: () => ({ lastVariant: null }),
  isState: (state) => isPlainObject(state) && ['claw', 'inhale', 'breath'].includes(state.lastVariant),
  planNext: (behavior, state, random, unit) => {
    let action;
    if (state.lastVariant === 'inhale') {
      action = breathAction(behavior, random, unit);
    } else if (state.lastVariant === 'breath') {
      action = clawAction(behavior, random, unit);
    } else if (random() < behavior.inhaleChance) {
      action = inhaleAction();
    } else {
      action = clawAction(behavior, random, unit);
    }
    return { action, state: { lastVariant: action.variant } };
  },
  countdown: () => null,
  isOpening: (action) => action.variant === 'inhale',
  variants: () => Object.freeze(['claw', 'inhale', 'breath']),
  specError: (behavior) => (isBurnShape(behavior.breath.burn)
    ? null
    : 'breath.burn は枚数の幅（breath_burn_min・breath_burn_max。0 以上の整数で最小 ≤ 最大）か全部（breath_burn_all）のどちらか片方を書きます（火を残す breath_burn_fire は、その指定に足して true を書きます）'),
});
