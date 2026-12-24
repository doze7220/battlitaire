/**
 * 責務: 行動の決まり `muster`（ふだんの攻撃・総攻撃の構え・総攻撃。皇帝）の実装。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { steadyAttackAction, rallyAction, onslaughtAction } from '../enemyActions.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * ふだんの攻撃・総攻撃の構え・総攻撃を並べる決まり（皇帝）。状態は持たない（形はプレーンなオブジェクト）・数え下ろしは持たない。
 * 次の行動は次の順で決める（`legion` は駆けつけた後の軍勢の画面向けの値）:
 * 1. `legion` が null（軍勢を持たない敵）: ふつうの攻撃（乱数1回）。
 * 2. `legion.rally` が null でない（総攻撃のターン）: 総攻撃（乱数 0 回）。
 * 3. 軍勢が線以上で `random() < behavior.rallyChance`: 総攻撃の構え（抽選の 1 回と攻めてくる割合の 1 回で乱数 2 回）。
 * 4. それ以外: ふつうの攻撃（線以上で構えの抽選に外れたときは抽選の1回と量の1回で乱数 2 回、線より下は抽選をせず乱数 1 回）。
 * 隙はすべてのターン（防御を持たないので常に真）。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const musterBehavior = Object.freeze({
  initialState: () => ({}),
  isState: (state) => isPlainObject(state),
  planNext: (behavior, state, random, unit, situation, heads, legion) => {
    if (legion === null || legion === undefined) {
      return { action: steadyAttackAction(behavior, random, unit), state };
    }
    if (legion.rally !== null) {
      return { action: onslaughtAction(legion.rally, legion.count), state };
    }
    if (legion.count >= legion.line && random() < behavior.rallyChance) {
      return { action: rallyAction(behavior, random, legion.count), state };
    }
    return { action: steadyAttackAction(behavior, random, unit), state };
  },
  countdown: () => null,
  isOpening: () => true,
  variants: () => Object.freeze(['rally', 'onslaught']),
});
