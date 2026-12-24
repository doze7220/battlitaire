/**
 * 責務: 行動の決まり `awaken`（咆哮から始まり、爪・吸い込む・闇のブレス。ダークドラゴン）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か・設定の確かめ）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { clawAction, roarAction } from '../enemyActions.js';
import { inhaleBehavior } from './inhale.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 咆哮から始まる決まり。状態 `lastVariant` は 'roar'・'claw'・'inhale'・'breath' のどれか（初期値 null は形の確かめを通らない＝戦闘の始まりの値）。
 * 戦闘の始まりは咆哮（乱数は呼ばない）、咆哮の次は爪（吸い込むの抽選をしない。乱数は爪の量の1回）。
 * それ以外の移り方と乱数は `inhale` の `planNext` にそのまま任せる。数え下ろしは持たない。隙は咆哮と吸い込むのターン。
 * ブレスは札を燃やさないので、設定の確かめ（`specError`）は `breath.burn` が書かれていれば誤りにする。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const awakenBehavior = Object.freeze({
  initialState: () => ({ lastVariant: null }),
  isState: (state) => isPlainObject(state) && ['roar', 'claw', 'inhale', 'breath'].includes(state.lastVariant),
  planNext: (behavior, state, random, unit) => {
    if (state.lastVariant !== null && state.lastVariant !== 'roar') {
      return inhaleBehavior.planNext(behavior, state, random, unit);
    }
    const action = state.lastVariant === null ? roarAction() : clawAction(behavior, random, unit);
    return { action, state: { lastVariant: action.variant } };
  },
  countdown: () => null,
  isOpening: (action) => action.variant === 'roar' || action.variant === 'inhale',
  variants: () => Object.freeze(['roar', 'claw', 'inhale', 'breath']),
  specError: (behavior) => (behavior.breath.burn === undefined
    ? null
    : 'awaken のブレスは札を燃やさないので、breath_burn・breath_burn_all・breath_burn_fire は書きません'),
});
