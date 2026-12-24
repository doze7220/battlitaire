/**
 * 責務: 行動の決まり `brood`（親と子の局面ごとの行動。猪の親子）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）と、局面ごとの表。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import {
  protectAction,
  rushAction,
  rageAction,
  bigRushAction,
  steadyAttackAction,
} from '../enemyActions.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 親子の敵（`brood`）の、局面 → 次の行動の決め方の表。表にない局面（`null` など）は呼ぶ側が Error にする。
 * 各行は (設定, 状態, 乱数, 1体のポイント) から行動を返す。
 * - `together`（子がいる間）: 毎ターン乱数2回。`random() < protectChance` なら守る（量1回）、外れれば子の攻撃（量1回）。
 * - `enraged`（怒り）: 直前が `rage` なら大突進（1回）、直前が `bigRush` なら突進（1回）、それ以外は `random() < rageChance` なら怒りを溜める（抽選1回）、外れれば突進（抽選1回＋量1回）。
 * - `young`（子だけ）: 子の攻撃（量1回）。
 * @type {Readonly<Object<string, (behavior: any, state: { lastVariant: string|null }, random: () => number, unit: number) => import('../combatants.js').EnemyAction>>}
 */
const BROOD_PLANS = Object.freeze({
  together: (behavior, state, random, unit) =>
    random() < behavior.protectChance
      ? protectAction(behavior, random, unit)
      : steadyAttackAction(behavior, random, unit),
  enraged: (behavior, state, random, unit) => {
    if (state.lastVariant === 'rage') return bigRushAction(behavior, random, unit);
    if (state.lastVariant === 'bigRush') return rushAction(behavior, random, unit);
    if (random() < behavior.rageChance) return rageAction();
    return rushAction(behavior, random, unit);
  },
  young: (behavior, state, random, unit) => steadyAttackAction(behavior, random, unit),
});

/**
 * 親と子の決まり。状態の形は `lastVariant` が null か 'protect'・'rush'・'rage'・'bigRush'。
 * 次の行動の決め方の最後の引数 `situation`（局面。`together`・`enraged`・`young`）でこのファイルの表 `BROOD_PLANS` を引く（表にない局面は Error）。
 * 乱数は局面ごと（together: 毎ターン2回。enraged: 溜めの抽選のターンは溜める1回・突進2回、大突進1回、大突進の次の突進1回。young: 1回）。
 * 数え下ろしは持たない。隙は守る以外のターン。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const broodBehavior = Object.freeze({
  initialState: () => ({ lastVariant: null }),
  isState: (state) =>
    isPlainObject(state) && [null, 'protect', 'rush', 'rage', 'bigRush'].includes(state.lastVariant),
  planNext: (behavior, state, random, unit, situation = null) => {
    const plan = BROOD_PLANS[situation];
    if (!plan) throw new Error(`unknown brood situation: ${situation}`);
    const action = plan(behavior, state, random, unit);
    return { action, state: { lastVariant: action.variant ?? null } };
  },
  countdown: () => null,
  isOpening: (action) => action.kind !== 'guard',
  variants: () => Object.freeze(['protect', 'rush', 'rage', 'bigRush']),
  readsSituation: true,
});
