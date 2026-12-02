/**
 * 責務: 飛ぶ敵の攻防で、飛び上がり・飛び去り・舞い戻りの段の差し込みと、その時間割の脚（絵の上下の高さ）、飛び去った絵への空振りの剣の動きを持つ。
 * 描画も状態の変更（ゲームの状態）も行わない。飛び方の値は enemyShows.js、脚の式は figureDash.js、剣の進みは troopRoster.js に任せる。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { enemyFlight } from './enemyShows.js';
import { riseTo } from './figureDash.js';
import { chargePoints } from './troopRoster.js';

/**
 * 飛ぶ段の種類 → その脚の先の高さと長さを飛び方の値から求める関数。
 * `soar` は強襲の前に飛び上がる、`flyAway` は段の上へ飛び去る、`flyBack` は元の位置へ舞い戻る。
 * @type {Readonly<Record<string, function(Readonly<import('../looks/enemyLooks.js').FlightLook>): {rise: number, ms: number}>>}
 */
const FLIGHT_LEGS = Object.freeze({
  soar: (flight) => ({ rise: flight.riseHeight, ms: flight.riseMs }),
  flyAway: (flight) => ({ rise: flight.leaveHeight, ms: flight.leaveMs }),
  flyBack: (flight) => ({ rise: 0, ms: flight.landMs }),
});

/**
 * 飛ぶ段（`soar`・`flyAway`・`flyBack`）を差し込んだ新しい並びを返す。
 * 見せ方が `soars` なら、最初の `dash` の段の前に `{ type: 'soar', amount: 0 }`（`dash` がなければ入れない）。
 * 行動が空振り（`action.evade`）なら、先頭に `{ type: 'flyAway', amount: 0 }`、最後に（城が落ちていなければ）`{ type: 'flyBack', amount: 0 }`。
 * 空振りは予告の `evade`（ルール層が決めた値）を読むだけで、中の種類などから決め直さない。
 * @param {import('./battleSteps.js').BattleStep[]} steps 段の並び（書き換えない）
 * @param {{evade?: boolean}} action 敵の行動（予告。`evade` を読む）
 * @param {Readonly<import('./enemyShows.js').AttackShow>} show 攻撃の見せ方（`soars` を読む）
 * @param {boolean} lost 城が落ちるか
 * @returns {import('./battleSteps.js').BattleStep[]} 差し込んだ後の新しい並び（飛ぶ段がなければ渡された並びをそのまま返す）
 */
export function insertFlightSteps(steps, action, show, lost) {
  const evades = action.evade === true;
  const soarAt = show.soars ? steps.findIndex((step) => step.type === 'dash') : -1;
  if (soarAt < 0 && !evades) return steps;
  /** @type {import('./battleSteps.js').BattleStep[]} */
  const out = [];
  if (evades) out.push({ type: 'flyAway', amount: 0 });
  steps.forEach((step, index) => {
    if (index === soarAt) out.push({ type: 'soar', amount: 0 });
    out.push(step);
  });
  if (evades && !lost) out.push({ type: 'flyBack', amount: 0 });
  return out;
}

/**
 * 飛ぶ段の脚（絵の上下の高さの動き）を足す。きっかけの時刻はない。
 * @param {import('./enemyBody.js').EnemyBody} body 敵の体（絵の駆け寄りの記録 `dash` に足す）
 * @param {string} typeId 敵の種類の識別子（飛び方の値を引く）
 * @param {string} type 段の種類（`soar`・`flyAway`・`flyBack`）
 * @param {number} t 段の始め（ms）
 * @returns {number} 段の長さ（ms）
 * @throws {Error} 未知の段の種類、駆け寄れない体（`body.dash` が null）、飛び方の値のない敵のとき
 */
export function addFlightLeg(body, typeId, type, t) {
  if (!Object.prototype.hasOwnProperty.call(FLIGHT_LEGS, type)) {
    throw new Error(`flightShow: 未知の飛ぶ段の種類 ${type}`);
  }
  if (body.dash === null) throw new Error(`flightShow: 飛べない敵の体です（${typeId}）`);
  const leg = FLIGHT_LEGS[type](enemyFlight(typeId));
  return riseTo(body.dash, leg.rise, leg.ms, t);
}

/**
 * 剣が空振りする段。残りの剣を前から `amount` ポイントぶん、飛び去った絵の当たる位置（`body.hitX`）へ進め、
 * 着いても落ちずに残し（`keep`）、最後に使われなかった兵と一緒に城へ帰す。名簿の `strikes` にもヒットマークにも足さないので、ダメージの数字・光・HP の減りは出ない。
 * @param {import('./enemyBody.js').EnemyBody} body 敵の体（`hitX` を読む）
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（攻撃の兵を動かす）
 * @param {number} amount 空振りする剣の量（ポイント）
 * @param {number} t 段の始め（ms）
 * @returns {number} 段の長さ（ms。最後に着いた時刻 − t ＋ `BATTLE_ANIM.clashMs`。着く兵がいなければ `clashMs`）
 * @throws {Error} 絵のない体（`body.hitX` が null）、攻撃の兵のポイントが足りないとき
 */
export function swingAtNothing(body, roster, amount, t) {
  if (body.hitX === null) throw new Error('swingAtNothing: 絵のない体です');
  const hits = chargePoints(roster, 'attack', amount, body.hitX, t, BATTLE_ANIM.hitMoveMs, 'hit', true);
  const last = hits.length > 0 ? hits[hits.length - 1].time : t;
  return last - t + BATTLE_ANIM.clashMs;
}
