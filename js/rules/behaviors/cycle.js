/**
 * 責務: 行動の決まり `cycle`（振りかぶってから攻撃。長さは振りかぶるたびに選ぶ。巨人）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か・設定の確かめ）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { rollAmount } from '../amountRoll.js';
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
 * 値が 1 以上の整数か。
 * @param {unknown} value 調べる値
 * @returns {boolean} 1 以上の整数なら true
 */
function isPositiveInteger(value) {
  return Number.isInteger(value) && value >= 1;
}

/**
 * 振りかぶってから攻撃する決まり。振りかぶるたびに、長さ L（ターン数）を設定 `windupTurns` の幅から等確率で選ぶ。
 * 状態は `{ countdown, windupTurns, amount, percent }`:
 * - `countdown`: 攻撃までの残りターン（振りかぶりのターンは L, L−1, …, 1、攻撃のターンは 0。初期値 null は形の確かめを通らない＝戦闘の始まりの値）。
 * - `windupTurns`: 今の振りかぶりの長さ L（1 以上の整数）。
 * - `amount`: 振りかぶりの始まりに抽選した攻撃の量（加算の前・割合の前。`attackRange` から1体のポイントの倍数）。
 * - `percent`: 振りかぶりの始まりに設定 `windupPercents[L]` から写した長さの割合（1 以上の整数）。
 *   状態に写すので、DEBUG で割合を変えても今の振りかぶりは変わらず、次の振りかぶりから効く（中断データから再開しても同じ量になる）。
 * 乱数は振りかぶりの始まりのターン（`countdown` が null か 0 以下）だけ、「長さ → 量」の順に2回呼ぶ。続きのターン・攻撃のターンは呼ばない。
 * 数え下ろしは `countdown`。隙は攻撃のターン。
 * 設定の確かめ（`specError`）: `windupTurns` の最小・最大が 1 以上の整数で最小 ≤ 最大、
 * かつ最小〜最大のどの長さにも `windupPercents` に 1 以上の整数の割合があること。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const cycleBehavior = Object.freeze({
  initialState: () => ({ countdown: null, windupTurns: null, amount: null, percent: null }),
  isState: (state) =>
    isPlainObject(state) &&
    Number.isInteger(state.countdown) &&
    state.countdown >= 0 &&
    isPositiveInteger(state.windupTurns) &&
    state.countdown <= state.windupTurns &&
    Number.isInteger(state.amount) &&
    state.amount >= 0 &&
    isPositiveInteger(state.percent),
  planNext: (behavior, state, random, unit) => {
    if (state.countdown === null || state.countdown <= 0) {
      const windupTurns = rollAmount(behavior.windupTurns, random);
      const amount = rollAmount(behavior.attackRange, random, unit);
      const percent = behavior.windupPercents[windupTurns];
      return {
        action: windupAction(amount, percent),
        state: { countdown: windupTurns, windupTurns, amount, percent },
      };
    }
    const countdown = state.countdown - 1;
    const action =
      countdown === 0 ? cycleAttackAction(state.amount, state.percent) : windupAction(state.amount, state.percent);
    return {
      action,
      state: { countdown, windupTurns: state.windupTurns, amount: state.amount, percent: state.percent },
    };
  },
  countdown: (behavior, state) => state.countdown,
  isOpening: (action) => action.kind === 'attack',
  variants: () => Object.freeze([]),
  specError: (behavior) => {
    const turns = behavior.windupTurns;
    if (!isPlainObject(turns) || !isPositiveInteger(turns.min) || !isPositiveInteger(turns.max) || turns.min > turns.max) {
      return '振りかぶりの長さ behavior.windupTurns は 1 以上の整数で最小 ≤ 最大にしてください';
    }
    const percents = isPlainObject(behavior.windupPercents) ? behavior.windupPercents : {};
    for (let t = turns.min; t <= turns.max; t += 1) {
      if (!isPositiveInteger(percents[t])) {
        return `振りかぶりの長さ ${t} ターンの割合 behavior.windupPercents[${t}] が 1 以上の整数ではありません`;
      }
    }
    return null;
  },
});
