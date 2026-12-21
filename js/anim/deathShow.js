/**
 * 責務: デスで場の自軍の兵が全員倒れ、同じ位置から亡者（寝返った骸骨）として起き上がって待つ場所へ歩く見せ方（段 `death` の組み立て）。
 * 人数・ポイントは段（出来事 `death`）の写しで、名簿と照合するだけで数え直さない。描画も状態の変更もせず、乱数は使わない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { enterTroops, staggerDelay } from './troopRoster.js';
import { setTroopEnd } from './troopMotion.js';

/**
 * 倒れるゲージの順（盾 → 剣 → 修理）。見せ方の順で、時間・大きさの値ではない。
 * @type {readonly string[]}
 */
export const DEATH_FALL_ORDER = Object.freeze(['defense', 'attack', 'heal']);

/**
 * 段 `death` の組み立て。名簿のまだ終わり方の決まっていない自軍の兵（城の弓兵 `archer` は除く）を、盾の前から → 剣の前から → 修理の前から
 * の1列に並べ、k 番目（n 体のうち）を `t + deathDelayMs + staggerDelay(k, n, deathStaggerMs, deathStaggerMaxMs)` に「その場で消える」
 * 終わり方（`setTroopEnd(unit, 'vanish', …)`）にし、同じ時刻・同じ足元の位置から亡者（`minionBorn`）を1体ずつ出して
 * 待つ場所（陣地 `minion`）へ `deathWalkMs` かけて歩かせる（`raiseFallen` と同じ見せ方。寝返った骸骨と亡者は見分けない）。
 * 各ゲージの中の倒れる順は名簿の前から（ふつうの兵 → 精鋭 → 英雄）。
 * 兵が多いとき（数百体）も全員を1体ずつ倒して1体ずつ亡者に替える（まとめて見せない）。倒れた兵はその時刻に消えて同じ数の亡者に置き換わるだけなので、
 * 名簿の兵の数は攻防の前の自軍の兵の数を超えて増えない。倒れる遅れの広がりは `deathStaggerMaxMs` で頭打ちなので、段の長さは
 * `deathDelayMs + deathStaggerMaxMs + deathAfterMs` を超えない。人数・ポイントは段の `dead`・`amounts` との照合だけで、数え直さない。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（その場で書き換える）
 * @param {{ dead: { attack: number, defense: number, heal: number }, amounts: { attack: number, defense: number, heal: number } }} step 段 `death`（出来事 `death` の写し）
 * @param {number} t 段の始まりの時刻（ms）
 * @returns {{ duration: number, riseEnd: number }} 段の長さ（ms。最後の兵が倒れる時刻 − t + `deathAfterMs`。兵がいなければ `deathDelayMs + deathAfterMs`）と、
 *   亡者が全員待つ場所に着く時刻（ms。亡者がいなければ 0）
 * @throws {Error} 名簿のまだ終わっていない兵の人数・ポイントの合計が段の `dead`・`amounts` と違うとき、人数が 1 以上で配置に子の陣地（`campBands.minion`）がないとき
 */
export function fallDeadTroops(roster, step, t) {
  const { deathDelayMs, deathStaggerMs, deathStaggerMaxMs, deathWalkMs, deathAfterMs } = BATTLE_ANIM;
  const line = [];
  for (const gauge of DEATH_FALL_ORDER) {
    const living = (roster.ranked[gauge] ?? []).filter((unit) => unit.end === null && !unit.archer);
    const expectCount = step.dead[gauge] ?? 0;
    if (living.length !== expectCount) {
      throw new Error(`fallDeadTroops: 生きた兵の人数 ${gauge}=${living.length} が即死する人数 ${expectCount} と違います`);
    }
    const total = living.reduce((sum, unit) => sum + unit.points, 0);
    const expectPoints = step.amounts[gauge] ?? 0;
    if (total !== expectPoints) {
      throw new Error(`fallDeadTroops: 生きた兵のポイント ${gauge}=${total} が即死する量 ${expectPoints} と違います`);
    }
    line.push(...living);
  }
  const n = line.length;
  if (n === 0) return { duration: deathDelayMs + deathAfterMs, riseEnd: 0 };
  if (!Object.prototype.hasOwnProperty.call(roster.layout.campBands, 'minion')) {
    throw new Error('fallDeadTroops: 配置に子の陣地（campBands.minion）がありません');
  }
  let last = t + deathDelayMs;
  let riseEnd = 0;
  line.forEach((unit, k) => {
    const time = t + deathDelayMs + staggerDelay(k, n, deathStaggerMs, deathStaggerMaxMs);
    setTroopEnd(unit, 'vanish', time, roster.layout.fallOutY);
    const { x, y } = unit.end;
    const arrived = enterTroops(roster, 'minionBorn', [{ points: 1, wounded: false }], x, y, time, deathWalkMs);
    riseEnd = Math.max(riseEnd, arrived);
    last = Math.max(last, time);
  });
  return { duration: last - t + deathAfterMs, riseEnd };
}
