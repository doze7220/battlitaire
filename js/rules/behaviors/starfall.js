/**
 * 責務: 行動の決まり `starfall`（ふだんは攻撃と防御、次にチャージ、終わるとメテオ。チャージの間に量を 0 にするとスタン）の実装
 * （状態の初期値・形の確かめ・次の行動・数え下ろし・隙か・攻防の後の状態・設定の確かめ）。渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { rollAmount } from '../amountRoll.js';
import { gatherAction, meteorAction, meteorCalmAction, stunAction } from '../enemyActions.js';
import { gatherPowerOf, meteorPowerAfter, meteorSpecError } from '../enemyMeteor.js';

/** 状態 `step` の取りうる値（`start` は戦闘の始まりでまだ予告していない）。 */
const STEPS = Object.freeze(['start', 'calm', 'gather', 'meteor', 'stun']);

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
 * ふだんのターンの行動と状態を作る（乱数は攻撃の量の1回）。
 * @param {{ attackRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} unit 1体のポイント（量はこの倍数）
 * @param {number} turnsLeft このターンを含む、チャージまでの残りターン（1 以上の整数）
 * @returns {{ action: import('../combatants.js').EnemyAction, state: object }} 行動と状態
 */
function planCalm(behavior, random, unit, turnsLeft) {
  return {
    action: meteorCalmAction(behavior, random, unit, turnsLeft),
    state: { step: 'calm', turnsLeft, power: 0 },
  };
}

/**
 * チャージのターンの行動と状態を作る（乱数は呼ばない）。
 * @param {number} power いまのメテオの量（0 以上の整数）
 * @param {number} turnsLeft このターンを含む、メテオまでの残りターン（1 以上の整数）
 * @returns {{ action: import('../combatants.js').EnemyAction, state: object }} 行動と状態
 */
function planGather(power, turnsLeft) {
  return { action: gatherAction(power, turnsLeft), state: { step: 'gather', turnsLeft, power } };
}

/**
 * ふだん → チャージ → メテオを繰り返す決まり。チャージの間に量が 0 になると不発で、次のターンはスタンする。
 * 状態は `{ step, turnsLeft, power }`（初期値 `{ step: 'start', turnsLeft: 0, power: 0 }`。3項目をいつも持つ）:
 * - `step`: いま予告したターンの種類（`'start'`＝戦闘の始まりでまだ予告していない・`'calm'`＝ふだん・`'gather'`＝チャージ・`'meteor'`・`'stun'`）。
 * - `turnsLeft`: いま予告したターンを含む残りターン。`calm`・`gather` は 1 以上、ほかは 0。
 * - `power`: メテオの量。`gather` は 0 以上、`meteor` は 1 以上、ほかは 0。
 * 次の行動と乱数（すべて渡された `random`）を呼ぶ順と回数:
 * - `start`・`meteor`・`stun`: ふだんの1ターン目。ふだんの長さ → 攻撃の量（計2回）。
 * - `calm`（`turnsLeft` 2 以上）: ふだん（`turnsLeft` − 1）。攻撃の量（計1回）。
 * - `calm`（`turnsLeft` 1）: チャージの1ターン目（量は長さ × `perTurn`）。チャージの長さ（計1回）。
 * - `gather`: 量が 0 ならスタン、残り 1 ならメテオ、ほかはチャージ（`turnsLeft` − 1）。乱数は呼ばない。
 *   量が 0 かを `turnsLeft` より先に見るので、最後のチャージのターンに 0 にしたときもスタンになる。
 * 長さは 1体のポイントに丸めない（`rollAmount` の unit 1）。防御は決まりの外の `createIntent` が抽選する（ふだんだけ乱数2回）。
 * 数え下ろしは持たない（null。残りのターンは予告の `meteor` で見せる）。隙は `gather`・`meteor`・`stun`。
 * 攻防の後の状態（`afterBattle`）: `step` が `'gather'` のときだけ `power` を `meteorPowerAfter` の値にする（ほかは同じ状態を返す）。乱数は呼ばない。
 * 設定の確かめ（`specError`）: `meteorSpecError`（`enemyMeteor.js`）。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const starfallBehavior = Object.freeze({
  initialState: () => ({ step: 'start', turnsLeft: 0, power: 0 }),
  isState: (state) => {
    if (!isPlainObject(state)) return false;
    if (!STEPS.includes(/** @type {string} */ (state.step))) return false;
    if (!isNonNegativeInteger(state.turnsLeft) || !isNonNegativeInteger(state.power)) return false;
    switch (state.step) {
      case 'calm':
        return state.turnsLeft >= 1 && state.power === 0;
      case 'gather':
        return state.turnsLeft >= 1;
      case 'meteor':
        return state.turnsLeft === 0 && state.power >= 1;
      default:
        return state.turnsLeft === 0 && state.power === 0;
    }
  },
  planNext: (behavior, state, random, unit) => {
    if (state.step === 'calm') {
      if (state.turnsLeft > 1) return planCalm(behavior, random, unit, state.turnsLeft - 1);
      const turns = rollAmount(behavior.meteor.gatherTurns, random);
      return planGather(gatherPowerOf(behavior.meteor, turns), turns);
    }
    if (state.step === 'gather') {
      if (state.power === 0) return { action: stunAction(), state: { step: 'stun', turnsLeft: 0, power: 0 } };
      if (state.turnsLeft === 1) {
        return { action: meteorAction(state.power), state: { step: 'meteor', turnsLeft: 0, power: state.power } };
      }
      return planGather(state.power, state.turnsLeft - 1);
    }
    return planCalm(behavior, random, unit, rollAmount(behavior.meteor.calmTurns, random));
  },
  countdown: () => null,
  isOpening: (action) => action.variant === 'gather' || action.variant === 'meteor' || action.variant === 'stun',
  variants: () => Object.freeze(['gather', 'meteor', 'stun']),
  afterBattle: (behavior, state, intent, calc) =>
    state.step === 'gather' ? { ...state, power: meteorPowerAfter(state.power, calc.events) } : state,
  specError: (behavior) => meteorSpecError(behavior.meteor),
});
