/**
 * 責務: フェーズの頭のゲージの戻しと力こぶの換算（行動回数、または弓兵の人数の決定）、
 * およびターンの頭に足す量を替えたときの差を求める純粋な計算。
 */

import { enlistBowmen } from './bowmen.js';

/**
 * フェーズの頭の計算結果。
 * @typedef {Object} PhaseStart
 * @property {Object<string, number>} gauges 新しいゲージ（`config.gauges` の順。残すゲージ以外は0、力こぶは換算分を引いた値）
 * @property {number} bonusActions 力こぶの換算で増える行動回数
 * @property {number} muscleSpent 換算で使った力こぶの量
 * @property {number} actions このフェーズの行動回数（基本 + 増加分）
 * @property {number} bowmen 金貨を換えて増える弓兵の人数（換えないときは 0）
 */

/**
 * 今のゲージから、次のフェーズの頭のゲージと行動回数を求める。引数は書き換えない。
 * `enlists` が真（金貨を弓兵に換える控えの英雄が効いている）なら、力こぶの換算の代わりに、足した後の金貨を弓兵に換える（`bowmen.js` の `enlistBowmen`。行動回数は基本のまま）。
 * 順は 戻し → `gains` を足す → 力こぶの換算（足した後の値で求める）。`gains` が空なら、換算は戻す前の値と同じ値で求める（金貨のゲージは残すゲージのため。結果は今と変わらない）。
 * @param {Object<string, number>} gauges 今のゲージ
 * @param {{ gauges: readonly string[], keptGauges: readonly string[], baseActions: number, muscleConversion: { gauge: string, per: number, maxBonus: number } }} config ルールの設定
 * @param {Object<string, number>} [gains] 戻しの後・換算の前に足す量（`{ ゲージ: 量 }`。常駐の英雄の金貨など。既定は `{}`）
 * @param {boolean} [enlists] 金貨を行動回数の代わりに弓兵に換えるか（既定は偽）
 * @returns {PhaseStart} 計算結果
 */
export function computePhaseStart(gauges, config, gains = {}, enlists = false) {
  const { gauge, per, maxBonus } = config.muscleConversion;

  /** @type {Object<string, number>} */
  const next = {};
  for (const key of config.gauges) {
    next[key] = config.keptGauges.includes(key) ? (gauges[key] ?? 0) : 0;
    next[key] += gains[key] ?? 0;
  }
  let bonusActions = 0;
  let muscleSpent = 0;
  let bowmen = 0;
  if (enlists) {
    const enlisted = enlistBowmen(next[gauge] ?? 0, per);
    bowmen = enlisted.count;
    next[gauge] = enlisted.left;
  } else {
    bonusActions = Math.min(Math.floor((next[gauge] ?? 0) / per), maxBonus);
    muscleSpent = bonusActions * per;
    next[gauge] = (next[gauge] ?? 0) - muscleSpent;
  }

  return {
    gauges: next,
    bonusActions,
    muscleSpent,
    actions: config.baseActions + bonusActions,
    bowmen,
  };
}

/**
 * ターンの頭に効く値（足す量 `gains` と、金貨を弓兵に換えるか `enlists`）を `before` から `after` に替えたときの、ゲージごとの差と行動回数の差と弓兵の人数の差を求める。引数は書き換えない。
 * `computePhaseStart` を `before` と `after` で1回ずつ計算し、`after` − `before` を返す（換算の上限・端数も `computePhaseStart` のまま合う）。
 * `gauges` は替える前のターンの頭の計算の前のゲージ。差を今のゲージ・行動回数に足すと、`after` で直接計算したのと同じになる。
 * @param {Object<string, number>} gauges ターンの頭の計算の前のゲージ
 * @param {{ gauges: readonly string[], keptGauges: readonly string[], baseActions: number, muscleConversion: { gauge: string, per: number, maxBonus: number } }} config ルールの設定
 * @param {{ gains: Object<string, number>, enlists: boolean }} before 前の英雄の、ターンの頭に効く値
 * @param {{ gains: Object<string, number>, enlists: boolean }} after 新しい英雄の、ターンの頭に効く値
 * @returns {{ gauges: Object<string, number>, actions: number, bowmen: number }} ゲージごとの差（`config.gauges` の順）と行動回数の差と弓兵の人数の差
 */
export function phaseStartShift(gauges, config, before, after) {
  const from = computePhaseStart(gauges, config, before.gains, before.enlists);
  const to = computePhaseStart(gauges, config, after.gains, after.enlists);
  /** @type {Object<string, number>} */
  const diff = {};
  for (const key of config.gauges) diff[key] = to.gauges[key] - from.gauges[key];
  return { gauges: diff, actions: to.actions - from.actions, bowmen: to.bowmen - from.bowmen };
}
