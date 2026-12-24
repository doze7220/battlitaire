/**
 * 責務: 行動の決まり `reign`（取り巻きを連れた王。毎ターン攻撃と防御、ときどき攻撃 0 で守りを固める・穴を掘る）の実装（状態 `{ dug }` の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か・設定の確かめ）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { digAction, hunkerAction, reignAction } from '../enemyActions.js';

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
 * 毎ターン攻撃と防御を同時に出す決まり（ゴブリンキング）。数え下ろしは持たない・隙はない。
 * 状態は `{ dug }`（`dug` は、このターンの予告が穴を掘る行動か。初期値 `{ dug: false }`。掘った次のターンは続けて掘らない）。
 * 乱数の順と回数: 最初に `random()` を1回呼ぶ（r）。この1回を区切って使う。
 * 1) 掘れるターン（`behavior.burrow` があり、前の状態の `dug` が偽）: r < `burrow.chance` なら穴を掘る（`digAction` が防御を引く。計2回）。
 *    r < `burrow.chance + hunkerChance` なら攻撃 0 のターン（守りを固める。計1回）。それ以外はふつうのターン（`reignAction`。攻撃の量が2回目。最大なら防御 0 で計2回、最大でなければ防御を引いて計3回）。
 *    `chance + hunkerChance` が 1 を超えても穴を掘るが先に取る（Error にしない）。
 * 2) 掘れないターン（掘った次のターン、または `behavior.burrow` がない）: r < `hunkerChance` なら攻撃 0、それ以外はふつう。
 * 穴掘りの数の抽選（1回）は行動の決まりの外（`enemyTurn.js` の `TURN_ADVANCES` の行 `burrow`）で、予告を作った後に呼ぶ。
 * `behavior.burrow` を持たない設定は、r < `hunkerChance` で攻撃 0（計1回）、それ以外はふつう（計2〜3回）。
 * 局面 `situation` は読まない（取り巻きが 0 になっても行動は変わらない）。
 * 設定の確かめ（`specError`）: `attackRange`・`guardRange` が整数で最小 ≤ 最大、`attackRange.min` ≥ 1、`guardRange.min` ≥ 0、`guardRange.max` ≥ 1、
 * `hunkerChance` が 0〜1 の数、`burrow`（あれば）の `chance` が 0〜1 の数・`count` の min・max が 1 以上の整数で min ≤ max・`power` が 1 以上の整数であること。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const reignBehavior = Object.freeze({
  initialState: () => ({ dug: false }),
  isState: (state) => isPlainObject(state) && typeof state.dug === 'boolean',
  planNext: (behavior, state, random, unit) => {
    const r = random();
    const burrow = behavior.burrow;
    if (burrow && !state.dug && r < burrow.chance) {
      return { action: digAction(behavior, random, unit), state: { dug: true } };
    }
    const hunkerLimit = burrow && !state.dug ? burrow.chance + behavior.hunkerChance : behavior.hunkerChance;
    const action = r < hunkerLimit ? hunkerAction(behavior, unit) : reignAction(behavior, random, unit);
    return { action, state: { dug: false } };
  },
  countdown: () => null,
  isOpening: () => false,
  variants: (behavior) => Object.freeze(behavior.burrow ? ['hunker', 'dig'] : ['hunker']),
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
    const burrow = behavior.burrow;
    if (burrow !== undefined) {
      if (!isPlainObject(burrow)) return '穴掘り behavior.burrow は { chance, count, power } の組にしてください';
      if (typeof burrow.chance !== 'number' || !Number.isFinite(burrow.chance) || burrow.chance < 0 || burrow.chance > 1) {
        return '穴を掘る確率 behavior.burrow.chance は 0〜1 の数にしてください';
      }
      if (!isIntegerRange(burrow.count) || burrow.count.min < 1) {
        return '穴掘りの数 behavior.burrow.count は 1 以上の整数で最小 ≤ 最大にしてください';
      }
      if (!Number.isInteger(burrow.power) || burrow.power < 1) {
        return '穴掘り1体のダメージ behavior.burrow.power は 1 以上の整数にしてください';
      }
    }
    return null;
  },
});
