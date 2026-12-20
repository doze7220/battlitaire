/**
 * 責務: 行動の決まり `reign`（取り巻きを連れた王。毎ターン攻撃と防御、ときどき攻撃 0 で守りを固める）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か・設定の確かめ）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { hunkerAction, reignAction } from '../enemyActions.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 量の幅 `{ min, max }` が整数で最小 ≤ 最大か。
 * @param {unknown} range 調べる値
 * @returns {boolean} 合えば true
 */
function isIntegerRange(range) {
  return isPlainObject(range) && Number.isInteger(range.min) && Number.isInteger(range.max) && range.min <= range.max;
}

/**
 * 毎ターン攻撃と防御を同時に出す決まり（ゴブリンキング）。状態は持たない（形はプレーンなオブジェクト）・数え下ろしは持たない・隙はない。
 * 乱数の順と回数: 1) 最初に `random()` を1回呼び、`behavior.hunkerChance` 未満なら攻撃 0 のターン（守りを固める。計1回）。
 * 2) 外れたら `reignAction` が攻撃の量を引く（2回目）。最大なら防御 0（計2回）。
 * 3) 最大でなければ防御を引く（計3回）。
 * 局面 `situation` は読まない（取り巻きが 0 になっても行動は変わらない）。
 * 設定の確かめ（`specError`）: `attackRange`・`guardRange` が整数で最小 ≤ 最大、`attackRange.min` ≥ 1、`guardRange.min` ≥ 0、`guardRange.max` ≥ 1、
 * `hunkerChance` が 0〜1 の数であること。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const reignBehavior = Object.freeze({
  initialState: () => ({}),
  isState: (state) => isPlainObject(state),
  planNext: (behavior, state, random, unit) => ({
    action: random() < behavior.hunkerChance ? hunkerAction(behavior, unit) : reignAction(behavior, random, unit),
    state,
  }),
  countdown: () => null,
  isOpening: () => false,
  specError: (behavior) => {
    if (!isIntegerRange(behavior.attackRange) || behavior.attackRange.min < 1) {
      return '攻撃の幅 behavior.attackRange は 1 以上の整数で最小 ≤ 最大にしてください';
    }
    if (!isIntegerRange(behavior.guardRange) || behavior.guardRange.min < 0 || behavior.guardRange.max < 1) {
      return '防御の幅 behavior.guardRange は 0 以上の整数で最小 ≤ 最大、最大は 1 以上にしてください';
    }
    const chance = behavior.hunkerChance;
    if (typeof chance !== 'number' || !Number.isFinite(chance) || chance < 0 || chance > 1) {
      return '守りを固める確率 behavior.hunkerChance は 0〜1 の数にしてください';
    }
    return null;
  },
});
