/**
 * 城の減った最大 HP（ゲージの赤い部分）の表示値の変化を、段の印（`maxHpLost`・`maxHpBack`）と組み立て済みの HP の表示値の変化から作る。
 * 量は段の写しをそのまま使って数え直さず、描画も状態の変更も行わない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { createHpChange, hpChangeEnd } from './hpTrack.js';

/**
 * 赤い部分の表示値の記録。
 * @typedef {Object} MaxHpTrack
 * @property {number} start 表示値の初期値（攻防の前の減った最大 HP）
 * @property {number} shown いまの表示値（組み立ての途中の値）
 * @property {import('./hpTrack.js').HpChange[]} changes 表示値の変化（時刻の順。`sampleHp` で引く）
 */

/**
 * 段の種類ごとの、赤い部分の動かし方。
 * @typedef {Object} MaxHpRule
 * @property {'maxHpLost'|'maxHpBack'} mark 読む印（`maxHpLost` は赤い部分が増え、`maxHpBack` は縮む）
 * @property {'castle'|'enemy'} hp 時刻の元にする HP の表示値の変化
 * @property {(change: import('./hpTrack.js').HpChange, step: import('./battleSteps.js').BattleStep) => {start: number, duration: number}} time その段の HP の変化（最後のもの）から、赤い部分の始まりと長さを決める
 * @property {boolean} extends 赤い部分が動き終わるまで段の長さを延ばすか
 */

/**
 * HP の変化と同じ時刻に同じ長さで動く（城の被害・倒れない。段は延ばさない）。
 * @param {import('./hpTrack.js').HpChange} change その段の城の HP の表示値の変化（最後のもの）
 * @returns {{start: number, duration: number}} 赤い部分の始まり（ms）と長さ（ms）
 */
const withHp = (change) => ({ start: change.start, duration: change.duration });

/**
 * 修理の段: HP が増えるなら増え終わってから、増えない（量 0）なら HP の変化の始まりから動く。
 * @param {import('./hpTrack.js').HpChange} change その段の城の HP の表示値の変化（最後のもの）
 * @param {import('./battleSteps.js').BattleStep} step 段（回復量 `amount` を読む）
 * @returns {{start: number, duration: number}} 赤い部分の始まり（ms）と長さ（ms）
 */
const afterRepair = (change, step) => ({ start: step.amount === 0 ? change.start : hpChangeEnd(change), duration: BATTLE_ANIM.hpMs });

/**
 * 倒した当たり: 敵の HP の表示が減り終わってから動く。
 * @param {import('./hpTrack.js').HpChange} change その段の敵の HP の表示値の変化（最後のもの）
 * @returns {{start: number, duration: number}} 赤い部分の始まり（ms）と長さ（ms）
 */
const afterHit = (change) => ({ start: hpChangeEnd(change), duration: BATTLE_ANIM.hpMs });

/** @type {Readonly<MaxHpRule>} 城の被害 */
const DAMAGE_RULE = Object.freeze({ mark: 'maxHpLost', hp: 'castle', time: withHp, extends: false });
/** @type {Readonly<MaxHpRule>} 倒れない */
const ENDURE_RULE = Object.freeze({ mark: 'maxHpBack', hp: 'castle', time: withHp, extends: false });
/** @type {Readonly<MaxHpRule>} 修理・親方・聖女 */
const REPAIR_RULE = Object.freeze({ mark: 'maxHpBack', hp: 'castle', time: afterRepair, extends: true });
/** @type {Readonly<MaxHpRule>} 敵を倒した当たり */
const DEFEAT_RULE = Object.freeze({ mark: 'maxHpBack', hp: 'enemy', time: afterHit, extends: true });

/**
 * 段の種類ごとの動かし方の表。印を持つ段の種類を足すときはここに足す。
 * @type {Readonly<Record<string, Readonly<MaxHpRule>>>}
 */
const RULES = Object.freeze({
  castleHit: DAMAGE_RULE,
  strikeCastle: DAMAGE_RULE,
  endure: ENDURE_RULE,
  heal: REPAIR_RULE,
  guardRepair: REPAIR_RULE,
  enemyHit: DEFEAT_RULE,
  pierceHit: DEFEAT_RULE,
  riposteHit: DEFEAT_RULE,
});

/**
 * 赤い部分の表示値の記録を作る。
 * @param {number} initial 攻防の前の減った最大 HP
 * @returns {MaxHpTrack} 変化のない記録
 */
export function createMaxHpTrack(initial) {
  return { start: initial, shown: initial, changes: [] };
}

/**
 * 段1つ分の赤い部分の変化を記録に足し、段の長さを返す。段の builder の直後に呼ぶ（HP の表示値の変化がそろった後）。
 * 印（`maxHpLost`・`maxHpBack`）のない段は、何も足さず渡された長さをそのまま返す。
 * @param {MaxHpTrack} track 記録（変化と表示値を足す）
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {{castle: import('./hpTrack.js').HpChange[], enemy: import('./hpTrack.js').HpChange[]}} hpChanges この段の builder が足した城と敵の HP の表示値の変化
 * @param {number} t 段の開始時刻（ms）
 * @param {number} duration builder が返した段の長さ（ms）
 * @returns {number} 段の長さ（ms。赤い部分が動き終わるまで延ばす段は、長い方）
 * @throws {Error} 印を持つ段の種類が表にないとき／印を持つ段に時刻の元の HP の変化がないとき
 */
export function addMaxHpStep(track, step, hpChanges, t, duration) {
  if (step.maxHpLost === undefined && step.maxHpBack === undefined) return duration;
  const rule = RULES[step.type];
  if (rule === undefined) throw new Error(`addMaxHpStep: 城の最大 HP の印を持てない段です（${step.type}）`);
  const change = hpChanges[rule.hp].at(-1);
  if (change === undefined) throw new Error(`addMaxHpStep: 段に HP の表示値の変化がありません（${step.type}）`);
  const { start, duration: moveMs } = rule.time(change, step);
  const to = rule.mark === 'maxHpLost' ? track.shown + step.maxHpLost : track.shown - step.maxHpBack;
  track.changes.push(createHpChange({ from: track.shown, to, start, duration: moveMs }));
  track.shown = to;
  return rule.extends ? Math.max(duration, start + moveMs - t) : duration;
}
