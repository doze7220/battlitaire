/**
 * 時間割が記録したきっかけの時刻（cueTimes・敵の攻撃の最初の段の start・HP の変化の記録）を、音を合わせるきっかけの並びと「HP が 0 になる時刻」にするだけの純粋関数。
 * 時刻の式は持たない（式は時間割 `battleTimeline.js` の1か所）。音の名前も持たず、`Sound` を import せず、描画も状態の変更もしない。
 */

import { hpChangeEnd } from './hpTrack.js';

/**
 * 音を合わせるきっかけ。
 * @typedef {Object} BattleCue
 * @property {number} time きっかけの時刻（演出の時計の ms）
 * @property {string} type 段の種類（'block'・'enemyBlock'・'shieldBlock'・'castleHit'・'enemyHit'・'pierceHit'（敵の守りを抜ける兵の当たりごと）・'riposteHit'（英雄の返しが当たる時刻）・'heal'・'burn'・'emberLight'（持ち場に残り火が付く段の始め）・'strikeBlock'・'strikeCastle'・'strikeIntercept'・'siegeHit'・'legionHit'・'diggerHit'（剣が穴掘りに当たる段の当たりごと）・'burrowRaid'（穴掘りが城を直接攻撃する段の当たりの時刻）・'siegeFire'・'bulwarkBlock'（先頭で受け止める勇者が敵の側の兵・子を受ける段）・'strikeBulwark'（勇者が打撃を受ける段）・'siegeBulwark'（勇者に兵器の石が着く時刻）・'beguile'（魅了（小）の段の始め）・'petrify'（石化の視線の段の始め）・'death'（デスの段の始め）・'regrow'（全回復の段の始め）・'guardRepair'（守りの修理の段の始め））、または敵の攻撃の始まり（'enemyAttackStart'）
 */

/**
 * 敵の攻撃の段の種類（`BattleStep` の `heavy` の説明と同じ8つ）。この最初の段の start が 'enemyAttackStart' のきっかけの時刻になる。
 * @type {ReadonlySet<string>}
 */
export const ENEMY_ATTACK_STEP_TYPES = Object.freeze(
  new Set(['enemyMarch', 'bulwarkBlock', 'strikeBulwark', 'block', 'castleHit', 'strikeBlock', 'strikeCastle', 'strikeIntercept']),
);

/**
 * 時間割の段が持つ cueTimes から、きっかけの並びを作る（cueTimes が空の段はきっかけを作らない）。
 * さらに、敵の攻撃の段（`ENEMY_ATTACK_STEP_TYPES`）のうち最初の段の start に、種類 'enemyAttackStart' のきっかけを1つ足す（なければ足さない）。
 * 狼の群れは `enemyMarch` の始め、駆け寄る敵（強襲のグリフォンを含む）は駆け寄った後の最初の打撃の始め、ブレスは炎が出始めるときになる。
 * @param {import('./battleTimeline.js').TimedStep[]} timedSteps 時刻つきの段
 * @returns {BattleCue[]} 時刻の昇順のきっかけ
 */
export function buildBattleCues(timedSteps) {
  /** @type {BattleCue[]} */
  const cues = [];
  let attackStartAdded = false;
  for (const step of timedSteps) {
    for (const time of step.cueTimes) cues.push({ time, type: step.type });
    if (!attackStartAdded && ENEMY_ATTACK_STEP_TYPES.has(step.type)) {
      attackStartAdded = true;
      cues.push({ time: step.start, type: 'enemyAttackStart' });
    }
  }
  cues.sort((a, b) => a.time - b.time);
  return cues;
}

/**
 * HP が 0 になる時刻を、時間割の HP の変化の記録から読む（時刻の式は持たない）。
 * 城の変化の並びから、`to <= 0` で、その後に `to > 0` の変化（倒れずに残るときの HP の戻り）が続かない最初の変化を探し、あればその終わり（`hpChangeEnd`）。
 * その後に城の HP が戻る変化が続く 0 は数えない（残った攻防では城の 0 を決着と見ず、BGM を止めない。残った後の兵器の一撃で 0 になれば、その時刻）。
 * なければ敵の変化の並びで `to <= 0` の最初の変化を同じく探す。
 * @param {import('./hpTrack.js').HpChange[]} castleHpChanges 城の HP の変化（時刻の順）
 * @param {import('./hpTrack.js').HpChange[]} enemyHpChanges 敵の HP の変化（時刻の順）
 * @returns {number|null} HP が 0 になる時刻（演出の時計の ms）。決着も敵の撃破もない攻防は null
 */
export function knockoutTime(castleHpChanges, enemyHpChanges) {
  const castle = castleHpChanges.find(
    (change, index) => change.to <= 0 && !castleHpChanges.slice(index + 1).some((later) => later.to > 0),
  );
  if (castle !== undefined) return hpChangeEnd(castle);
  const enemy = enemyHpChanges.find((change) => change.to <= 0);
  if (enemy !== undefined) return hpChangeEnd(enemy);
  return null;
}
