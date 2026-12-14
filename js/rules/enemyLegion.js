/**
 * 責務: 軍勢（皇帝の前に溜まり、別に数える当たり判定）の状態の初期値・上限と線・ターンの始まりに駆けつける数・画面向けの値・攻防の入力と前にいる人数・当たる量・攻めてくる人数・攻防の結果の人数・攻防の後の状態・形の確かめ・DEBUG の人数の書き換え。
 * 渡された乱数だけを使う純粋な関数（ルール層。import は `js/rules/` の中だけ）。
 */

import { rollAmount } from './amountRoll.js';
import { rageStatusOf, ragedAmount } from './enemyRage.js';

/**
 * 軍勢の状態（`enemy.legion`。軍勢を持たない敵はいつも null）。
 * @typedef {Object} LegionState
 * @property {number} count 今の軍勢の人数（0 以上の整数）
 * @property {number|null} rally 次のターンに総攻撃で攻めてくる人数（総攻撃の予定がないときは null）
 * @property {number} arrived このターンの始まりに駆けつけた人数（攻防の後は 0）
 */

/**
 * 画面・演出向けの軍勢の値。駆けつける前の人数の引き算はここだけに置き、画面・演出は読むだけにする。
 * @typedef {Object} LegionView
 * @property {number} count 今の軍勢の人数
 * @property {number} cap 軍勢の上限
 * @property {number} line 総攻撃の構えを取れる線（この人数以上）
 * @property {number|null} rally 次のターンに総攻撃で攻めてくる人数（予定がなければ null）
 * @property {number} arrived このターンの始まりに駆けつけた人数
 * @property {number} before このターンに駆けつける前の人数（`count − arrived`）
 * @property {boolean} ready 軍勢が線以上いるか（`count >= line`）
 * @property {boolean} beforeReady 駆けつける前の人数が線以上か（`before >= line`）
 */

/**
 * 攻防の入力としての軍勢。
 * @typedef {Object} LegionBattleInput
 * @property {number} count 攻防の前の軍勢の人数
 * @property {number} sends 総攻撃で攻める人数（総攻撃のターンだけ `min(予告の量, count)`、ほかは 0）
 * @property {boolean} onslaught 総攻撃のターンか
 */

/**
 * 攻防の結果としての軍勢。
 * @typedef {Object} LegionBattleResult
 * @property {number} count 攻防の後の軍勢の人数
 * @property {number} hit 剣が軍勢に当たった量（人数）
 */

/**
 * 設定が軍勢を持つか。
 * @param {{ legion?: object }} spec 敵の設定
 * @returns {boolean} `legion` があれば真
 */
export function hasLegion(spec) {
  return spec.legion !== undefined && spec.legion !== null;
}

/**
 * 軍勢の状態の初期値を作る。軍勢を持たない敵は null。
 * @param {{ legion?: object }} spec 敵の設定
 * @returns {LegionState|null} 軍勢の状態
 */
export function createLegionState(spec) {
  return hasLegion(spec) ? { count: 0, rally: null, arrived: 0 } : null;
}

/**
 * 軍勢の上限（最大 HP の `capPercent` %、切り捨て）。上限を求めるのはここだけ。
 * @param {{ legion: { capPercent: number } }} spec 軍勢を持つ敵の設定
 * @param {number} maxHp ステージの加算の後の今の敵の最大 HP
 * @returns {number} 上限の人数
 */
export function legionCapOf(spec, maxHp) {
  return Math.floor((maxHp * spec.legion.capPercent) / 100);
}

/**
 * 総攻撃の構えを取れる線（最大 HP の `linePercent` %、切り上げ）。線を求めるのはここだけ。
 * @param {{ legion: { linePercent: number } }} spec 軍勢を持つ敵の設定
 * @param {number} maxHp ステージの加算の後の今の敵の最大 HP
 * @returns {number} 線の人数
 */
export function legionLineOf(spec, maxHp) {
  return Math.ceil((maxHp * spec.legion.linePercent) / 100);
}

/**
 * 画面・演出向けの値を作る。軍勢を持たない敵（`legion` が null）は null。
 * 駆けつける前の人数 `before`（`count − arrived`）の引き算はここだけに置き、画面・演出は読むだけにする。
 * @param {{ legion?: object }} spec 敵の設定
 * @param {LegionState|null} legion 軍勢の状態
 * @param {number} maxHp ステージの加算の後の今の敵の最大 HP
 * @returns {LegionView|null} 画面向けの値（毎回新しいオブジェクト）
 */
export function legionViewOf(spec, legion, maxHp) {
  if (legion === null) return null;
  const line = legionLineOf(spec, maxHp);
  return {
    count: legion.count,
    cap: legionCapOf(spec, maxHp),
    line,
    rally: legion.rally,
    arrived: legion.arrived,
    before: legion.count - legion.arrived,
    ready: legion.count >= line,
    beforeReady: legion.count - legion.arrived >= line,
  };
}

/**
 * ターンの始まりに軍勢が駆けつけた後の状態を返す。
 * 軍勢を持たない敵（null）は乱数を呼ばず null。総攻撃のターン（`rally !== null`）は駆けつけず（乱数なし）、`arrived: 0`。
 * それ以外は乱数を必ず1回呼び（上限に達していても呼ぶ）、激昂の倍率をかけ（ステージの加算は付けない）、上限を超える分は来ない。
 * @param {{ legion?: { arriveRange: { min: number, max: number }, capPercent: number }}} spec 敵の設定
 * @param {LegionState|null} legion 駆けつける前の軍勢の状態
 * @param {number} maxHp ステージの加算の後の今の敵の最大 HP
 * @param {number} battleTurn 戦闘のターン数（1 から）
 * @param {{ fromTurn: number, stepPercent: number }} rage 激昂の設定
 * @param {() => number} random 乱数の関数
 * @returns {LegionState|null} 駆けつけた後の軍勢の状態
 */
export function arriveLegion(spec, legion, maxHp, battleTurn, rage, random) {
  if (legion === null) return null;
  if (legion.rally !== null) return { ...legion, arrived: 0 };
  const base = rollAmount(spec.legion.arriveRange, random);
  const raged = ragedAmount(base, rageStatusOf(rage, battleTurn).percent, 1);
  const arrived = Math.max(0, Math.min(raged, legionCapOf(spec, maxHp) - legion.count));
  return { count: legion.count + arrived, rally: null, arrived };
}

/**
 * 攻防の入力としての軍勢を作る。軍勢を持たない敵（null）は null。
 * @param {{ legion?: object }} spec 敵の設定
 * @param {LegionState|null} legion 軍勢の状態
 * @param {{ fromLegion?: true, amount: number }} intent 敵の予告
 * @returns {LegionBattleInput|null} 攻防の入力
 */
export function legionBattleInput(spec, legion, intent) {
  if (legion === null) return null;
  const onslaught = intent.fromLegion === true;
  return { count: legion.count, sends: onslaught ? Math.min(intent.amount, legion.count) : 0, onslaught };
}

/**
 * 剣の前にいる軍勢の人数。先制でない攻防は総攻撃で出た兵が先に場を離れるので `count − sends`、先制の攻防は `count`。
 * @param {LegionBattleInput|null} input 攻防の入力
 * @param {boolean} firstStrike 先制の攻防か
 * @returns {number} 前にいる人数（軍勢を持たない敵は 0）
 */
export function legionFrontOf(input, firstStrike) {
  if (input === null) return 0;
  return firstStrike ? input.count : input.count - input.sends;
}

/**
 * 剣が軍勢に当たる量（1ポイントで1人）。
 * @param {number} front 前にいる軍勢の人数
 * @param {number} swords 前の段を通った後の剣の量
 * @returns {number} 軍勢に当たる量（0 以上）
 */
export function legionHitOf(front, swords) {
  return Math.max(0, Math.min(front, swords));
}

/**
 * 総攻撃で攻めてくる人数。総攻撃でなければ 0。先制の攻防では先に軍勢に当たった量を引く（先制でない攻防は `hitBefore` に 0 を渡す）。
 * @param {LegionBattleInput|null} input 攻防の入力
 * @param {number} hitBefore 先に軍勢に当たった量
 * @returns {number} 攻めてくる人数
 */
export function legionAttackersOf(input, hitBefore) {
  if (input === null || !input.onslaught) return 0;
  return Math.max(0, input.sends - hitBefore);
}

/**
 * 攻防の結果の軍勢を作る。攻防の後の軍勢の人数の式はここだけに置く（`battle.js` は呼ぶだけで数え直さない）。
 * 敵を倒したら 0、そうでなければ `count − attackers − hit`（`attackers` は `legionAttackersOf` の値、`hit` は剣が軍勢に当たった量。0 を下回らない）。
 * @param {LegionBattleInput|null} input 攻防の入力
 * @param {number} attackers 総攻撃で攻めた人数（総攻撃でなければ 0）
 * @param {number} hit 剣が軍勢に当たった量
 * @param {boolean} defeated 敵を倒したか
 * @returns {LegionBattleResult|null} 攻防の結果（軍勢を持たない敵は null）
 */
export function legionResultOf(input, attackers, hit, defeated) {
  if (input === null) return null;
  if (defeated) return { count: 0, hit };
  return { count: input.count - attackers - hit, hit };
}

/**
 * 攻防の後の軍勢の状態を返す。軍勢を持たない敵（null）は null。倒したら空に戻す。
 * 予告が `rally`（構え）を持てば、次のターンの総攻撃の人数を `max(0, rally − 軍勢に当たった量)` にし、持たなければ null に戻す。
 * @param {{ legion?: object }} spec 敵の設定
 * @param {LegionState|null} legion 攻防の前の軍勢の状態
 * @param {{ rally?: number }} intent 攻防を行った予告
 * @param {{ enemyDefeated: boolean, legion: LegionBattleResult|null }} calc 攻防の結果
 * @returns {LegionState|null} 攻防の後の軍勢の状態
 */
export function legionAfterBattle(spec, legion, intent, calc) {
  if (legion === null) return null;
  if (calc.enemyDefeated) return { count: 0, rally: null, arrived: 0 };
  return {
    count: calc.legion.count,
    rally: Number.isInteger(intent.rally) ? Math.max(0, intent.rally - calc.legion.hit) : null,
    arrived: 0,
  };
}

/**
 * 軍勢の状態の形を確かめる（中断データ用）。持つ敵はプレーンなオブジェクトで、`count`・`arrived` が 0 以上の整数、`rally` が null か 0 以上の整数。
 * 持たない敵は null であること。設定の数値（上限）とは比べない。
 * @param {{ legion?: object }} spec 敵の設定
 * @param {unknown} legion 確かめる値
 * @returns {boolean} 形が正しければ真
 */
export function isLegionShape(spec, legion) {
  if (!hasLegion(spec)) return legion === null;
  if (legion === null || typeof legion !== 'object' || Array.isArray(legion)) return false;
  const isCount = (v) => Number.isInteger(v) && v >= 0;
  return isCount(legion.count) && isCount(legion.arrived) && (legion.rally === null || isCount(legion.rally));
}

/**
 * 軍勢の人数を書き換えた状態を返す（DEBUG 用）。0 以上・上限以下に収める。
 * @param {{ legion: { capPercent: number } }} spec 軍勢を持つ敵の設定
 * @param {LegionState} legion 軍勢の状態
 * @param {number} count 新しい人数
 * @param {number} maxHp ステージの加算の後の今の敵の最大 HP
 * @returns {LegionState} 新しい軍勢の状態
 */
export function withLegionCount(spec, legion, count, maxHp) {
  return { ...legion, count: Math.min(Math.max(0, count), legionCapOf(spec, maxHp)) };
}

/**
 * 予告の人数を今の軍勢の数以下に合わせる（DEBUG 用）。総攻撃（`fromLegion`）は量を、構え（`rally`）は人数を、軍勢の数以下にする。
 * どちらでもなければ予告そのものを返す。
 * @template {{ amount: number, baseAmount?: number, fromLegion?: true, rally?: number }} T
 * @param {T} intent 予告
 * @param {LegionState} legion 軍勢の状態
 * @returns {T} 合わせた予告（変えないときは同じオブジェクト）
 */
export function intentWithLegion(intent, legion) {
  let next = intent;
  if (intent.fromLegion === true) {
    const amount = Math.min(intent.amount, legion.count);
    next = { ...next, amount, baseAmount: amount };
  }
  if (Number.isInteger(intent.rally)) {
    next = { ...next, rally: Math.min(intent.rally, legion.count) };
  }
  return next;
}
