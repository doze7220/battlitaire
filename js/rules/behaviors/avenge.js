/**
 * 責務: 行動の決まり `avenge`（毎ターン斬り、決まったターンに溜まった量の復讐の剣を放つ。防御しない）の実装
 * （状態の初期値・形の確かめ・次の行動・数え下ろし・隙か・攻防の後の状態・設定の確かめ）。渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { revengeAction, slashAction } from '../enemyActions.js';
import { revengeStockAfter, rollRevengeTurnsLeft } from '../enemyRevenge.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 値が 0 以上の整数か。
 * @param {unknown} value 調べる値
 * @returns {boolean} 0 以上の整数なら true
 */
function isNonNegativeInteger(value) {
  return Number.isInteger(value) && /** @type {number} */ (value) >= 0;
}

/**
 * 値が 0〜1 の数か。
 * @param {unknown} value 調べる値
 * @returns {boolean} 合えば true
 */
function isRatio(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;
}

/**
 * 与えたダメージを溜めて、決まったターンにそのまま返す決まり（黒騎士）。行動は「斬る」と「復讐の剣」の2つで、防御はしない。
 * 状態は `{ turnsLeft, stock }`（初期値 `{ turnsLeft: null, stock: 0 }`）:
 * - `turnsLeft`: いま予告したターンから復讐の剣までの残りターン（0 ならいまのターンが復讐の剣）。`null` は戦闘の始まりでまだ決めていない。
 * - `stock`: 溜まった量（本体に通ったダメージの合計。0 以上の整数）。
 * 次の行動と乱数（すべて渡された `random`）を呼ぶ順と回数:
 * 1) 来るターン: 前の `turnsLeft` が `null`（戦闘の始まり）か 0（前のターンが復讐の剣）なら `rollRevengeTurnsLeft` で決め直す
 *    （回数はその JSDoc）。ほかは 1 減らす（乱数は呼ばない）。
 * 2) 行動: 新しい `turnsLeft` が 0 なら復讐の剣（`revengeAction(stock)`。乱数は呼ばない）、ほかは斬る（`slashAction`。量の抽選で1回）。
 * 順は「来るターン → 斬るの量」。状態の `stock` は次の行動を決めても変わらない。
 * 数え下ろしは持たない（null。残りのターンは予告の `revenge` で見せる）。隙はすべてのターン（防御は常に 0）。
 * 攻防の後の状態（`afterBattle`）: `stock` を `revengeStockAfter` の値にする。`turnsLeft` は変えず、乱数も呼ばない
 * （復讐の剣のターンの `turnsLeft: 0` が残るので、次の `planNext` が決め直す）。
 * 設定の確かめ（`specError`）: `revenge` がプレーンなオブジェクトで、`chance`・`chanceRise` が 0〜1 の数、
 * `waitTurns` が 0 以上の整数、`lastTurn` が `waitTurns + 1` 以上の整数であること。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const avengeBehavior = Object.freeze({
  initialState: () => ({ turnsLeft: null, stock: 0 }),
  isState: (state) => isPlainObject(state)
    && (state.turnsLeft === null || isNonNegativeInteger(state.turnsLeft))
    && isNonNegativeInteger(state.stock),
  planNext: (behavior, state, random, unit) => {
    const turnsLeft = state.turnsLeft === null || state.turnsLeft === 0
      ? rollRevengeTurnsLeft(behavior.revenge, random)
      : state.turnsLeft - 1;
    const action = turnsLeft === 0
      ? revengeAction(state.stock)
      : slashAction(behavior, random, unit, state.stock, turnsLeft);
    return { action, state: { turnsLeft, stock: state.stock } };
  },
  countdown: () => null,
  isOpening: () => true,
  variants: () => Object.freeze(['revenge']),
  afterBattle: (behavior, state, intent, calc) => ({ ...state, stock: revengeStockAfter(state, calc.events) }),
  specError: (behavior) => {
    const revenge = behavior.revenge;
    if (!isPlainObject(revenge)) return '復讐の剣 behavior.revenge は { chance, chanceRise, waitTurns, lastTurn } の組にしてください';
    if (!isRatio(revenge.chance)) return '復讐の剣の確率 behavior.revenge.chance は 0〜1 の数にしてください';
    if (!isRatio(revenge.chanceRise)) return '復讐の剣の確率の上がり幅 behavior.revenge.chanceRise は 0〜1 の数にしてください';
    if (!isNonNegativeInteger(revenge.waitTurns)) return '復讐の剣が来ないターン behavior.revenge.waitTurns は 0 以上の整数にしてください';
    if (!Number.isInteger(revenge.lastTurn) || revenge.lastTurn < revenge.waitTurns + 1) {
      return '復讐の剣が必ず来るターン behavior.revenge.lastTurn は、来ないターン waitTurns + 1 以上の整数にしてください';
    }
    return null;
  },
});
