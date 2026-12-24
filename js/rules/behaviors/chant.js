/**
 * 責務: 行動の決まり `chant`（ふだんは毎ターン攻撃と防御、ときどきデス詠唱の準備に入り、次のターンは中断ならスタン・そうでなければデス）の実装
 * （状態の初期値・形の確かめ・次の行動・数え下ろし・隙か・攻防の後の状態・設定の確かめ）。渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { rollAmount } from '../amountRoll.js';
import { chantAction, deathAction, steadyAttackAction, stunAction } from '../enemyActions.js';
import { isChantBroken } from '../enemyChant.js';

/** 状態 `step` の取りうる値（`start` は戦闘の始まりでまだ予告していない）。 */
const STEPS = Object.freeze(['start', 'normal', 'chant', 'stun', 'death']);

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
 * 値が 1 以上の整数か。
 * @param {unknown} value 調べる値
 * @returns {boolean} 1 以上の整数なら true
 */
function isPositiveInteger(value) {
  return Number.isInteger(value) && /** @type {number} */ (value) >= 1;
}

/**
 * 量の幅 `{ min, max }` が 0 以上の整数で最小 ≤ 最大か。
 * @param {unknown} range 調べる値
 * @returns {boolean} 合えば true
 */
function isIntegerRange(range) {
  return isPlainObject(range) && isNonNegativeInteger(range.min) && isNonNegativeInteger(range.max) && range.min <= range.max;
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
 * ふだんは毎ターン攻撃と防御を出し、ときどきデス詠唱の準備に入る決まり（エルダーリッチ）。
 * 状態は `{ step, rest, amount, percent, broken }`（初期値 `{ step: 'start', rest: 0, amount: null, percent: null, broken: null }`）:
 * - `step`: いま予告したターンの種類（`'start'`＝戦闘の始まりでまだ予告していない・`'normal'`・`'chant'`＝準備・`'stun'`・`'death'`）。
 *   戦闘の 1 ターン目は準備に入らない決まりを、ターン数の直書きでなく `'start'` で表す。
 * - `rest`: このターンの後に、準備に入らないターンがあと何ターンか（0 以上の整数）。スタン・デスのターンに `chant.restTurns` を写し、ふだんのターンごとに 1 減らす。
 *   設定を状態に写すので、DEBUG で `restTurns` を変えても今の間は変わらず、次のスタン・デスから効く。
 * - `amount`・`percent`: 準備のターンに引いたふだんの攻撃の量（加算の前）と、そのとき写したデスの倍率（`deathPercent`）。準備のターンだけ整数、ほかは null。
 *   中断データから再開してもデスの量が同じになるように状態に持つ。
 * - `broken`: 準備のターンの攻防で中断したか。準備のターンで攻防の前は null、攻防の後（`afterBattle`）に真偽値。ほかは null。
 * 次の行動と乱数（すべて渡された `random`）を呼ぶ順と回数:
 * 1) 前の状態の `step` が `'chant'`（前のターンが準備）: 乱数は呼ばない。`broken === true` ならスタン（`stunAction`）、それ以外はデス（`deathAction(amount, percent)`）。
 *    返す状態は `{ step: 'stun'|'death', rest: chant.restTurns, amount: null, percent: null, broken: null }`。
 * 2) 準備に入れるターン（`step` が `'start'` でなく、`rest` が 0）: `random()` を1回（r）。r < `chant.chance` なら準備
 *    （量を `rollAmount(attackRange, random, unit)` で引く。計2回。`chantAction(量, chant.deathPercent)`。状態 `{ step: 'chant', rest: 0, amount, percent: deathPercent, broken: null }`）。
 *    それ以外はふだん（`steadyAttackAction`。計2回。状態 `{ step: 'normal', rest: 0, ... }`）。
 * 3) 準備に入れないターン（`step` が `'start'`＝1 ターン目、または `rest` が 1 以上）: ふだん（`steadyAttackAction`。計1回）。状態 `{ step: 'normal', rest: max(0, rest − 1), ... }`。
 * 防御は決まりの外の `createIntent` が抽選する（スタンの行動だけ隙で、防御 0・乱数なし）。
 * 1 ターンの決まりの乱数の回数: 1 ターン目 1／準備に入れるふだんのターン 2／準備に入れないふだんのターン 1／準備のターン 2／スタン 0／デス 0（防御は含まない）。
 * 例（`restTurns` 3）: 4 ターン目がスタンなら状態の `rest` は 3 になり、5・6・7 ターン目はふだん（`rest` 2・1・0）、8 ターン目から抽選する。
 * 数え下ろしは持たない（null）。隙は `variant === 'stun'` だけ。親子の局面・首・軍勢は読まない。
 * 攻防の後の状態（`afterBattle`）: `step` が `'chant'` のときだけ `broken` に `isChantBroken(intent, calc)` を入れる（攻防ごとに1回。ほかは同じ状態を返す）。乱数は呼ばない。
 * 設定の確かめ（`specError`）: `attackRange` が 0 以上の整数で最小 ≤ 最大、`chant` がプレーンなオブジェクトで、
 * `chance` が 0〜1 の数、`restTurns` が 0 以上の整数、`breakPercent` が 1〜100 の整数、`deathPercent` が 1 以上の整数であること。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const chantBehavior = Object.freeze({
  initialState: () => ({ step: 'start', rest: 0, amount: null, percent: null, broken: null }),
  isState: (state) => {
    if (!isPlainObject(state)) return false;
    if (!STEPS.includes(/** @type {string} */ (state.step))) return false;
    if (!isNonNegativeInteger(state.rest)) return false;
    if (state.amount !== null && !isNonNegativeInteger(state.amount)) return false;
    if (state.percent !== null && !isPositiveInteger(state.percent)) return false;
    if (state.broken !== null && typeof state.broken !== 'boolean') return false;
    if (state.step === 'chant' && (!Number.isInteger(state.amount) || !Number.isInteger(state.percent))) return false;
    return true;
  },
  planNext: (behavior, state, random, unit) => {
    const chant = behavior.chant;
    if (state.step === 'chant') {
      const action = state.broken === true ? stunAction() : deathAction(state.amount, state.percent);
      return {
        action,
        state: { step: state.broken === true ? 'stun' : 'death', rest: chant.restTurns, amount: null, percent: null, broken: null },
      };
    }
    if (state.step !== 'start' && state.rest === 0) {
      if (random() < chant.chance) {
        const amount = rollAmount(behavior.attackRange, random, unit);
        return {
          action: chantAction(amount, chant.deathPercent),
          state: { step: 'chant', rest: 0, amount, percent: chant.deathPercent, broken: null },
        };
      }
      return {
        action: steadyAttackAction(behavior, random, unit),
        state: { step: 'normal', rest: 0, amount: null, percent: null, broken: null },
      };
    }
    return {
      action: steadyAttackAction(behavior, random, unit),
      state: { step: 'normal', rest: Math.max(0, state.rest - 1), amount: null, percent: null, broken: null },
    };
  },
  countdown: () => null,
  isOpening: (action) => action.variant === 'stun',
  variants: () => Object.freeze(['chant', 'stun', 'death']),
  afterBattle: (behavior, state, intent, calc) =>
    state.step === 'chant' ? { ...state, broken: isChantBroken(intent, calc) } : state,
  specError: (behavior) => {
    if (!isIntegerRange(behavior.attackRange)) {
      return '攻撃の幅 behavior.attackRange は 0 以上の整数で最小 ≤ 最大にしてください';
    }
    const chant = behavior.chant;
    if (!isPlainObject(chant)) return 'デス詠唱 behavior.chant は { chance, restTurns, breakPercent, deathPercent } の組にしてください';
    if (!isRatio(chant.chance)) return 'デス詠唱の確率 behavior.chant.chance は 0〜1 の数にしてください';
    if (!isNonNegativeInteger(chant.restTurns)) return 'スタン・デスの後に詠唱しないターン behavior.chant.restTurns は 0 以上の整数にしてください';
    if (!Number.isInteger(chant.breakPercent) || chant.breakPercent < 1 || chant.breakPercent > 100) {
      return '中断の線 behavior.chant.breakPercent は 1〜100 の整数にしてください';
    }
    if (!isPositiveInteger(chant.deathPercent)) return 'デスの倍率 behavior.chant.deathPercent は 1 以上の整数にしてください';
    return null;
  },
});
