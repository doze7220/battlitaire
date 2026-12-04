/**
 * 責務: 首を持つ敵の首の時間割（落ちる・噛むとき伸びる・全回復で生える・首ごとの数字の出る時刻）と全回復の段（HP の表示の変化）の記録を作り、時計から首の姿勢を求める。
 * 描画も状態の変更も行わず、首の数・噛む先・量はルール層の値（段に写した出来事）を読むだけで決め直さない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { createHpChange } from './hpTrack.js';
import { clamp01 } from './easing.js';

/**
 * 首1本の時間割。時刻はすべて演出の時計（ms）。
 * @typedef {Object} HeadTrackEntry
 * @property {boolean} initial 攻防の始めに見えていたか（`before.heads.count` より小さい番号）
 * @property {number|null} fallAt 落ち始める時刻（敵の HP の表示の変化で、初めて `fallAt` の境目を超えて下がる変化の始まり。落ちなければ null）
 * @property {number|null} growAt 生え始める時刻（全回復の段の始め。見えていない・落ちた首だけ。なければ null）
 * @property {number|null} lungeAt 噛んで当たる時刻（その首の行を持つ段の最初のきっかけ。段がなければ null）
 * @property {{taken: number, castle: number, at: number, row: number}|null} label 首ごとの数字（`taken`・`castle` は段に写した行の値、`at` は出る時刻＝`lungeAt`、`row` は同じ時刻の首のうち番号の順の何番目か。行がなければ null）
 */

/**
 * 首の時間割。
 * @typedef {Object} HeadTrack
 * @property {number} total 首の最大の数（`before.heads.total`）
 * @property {HeadTrackEntry[]} heads 首の番号の順の時間割
 */

/**
 * 全回復の段を組み立てる。段の始めから `regrowMs` かけて敵の HP の表示を最大まで上げる。組み立て中の状態は受け取らず、書き換えない
 * （`state.enemyChanges`・`state.enemyShown`・`state.cueTimes` に入れるのは `battleTimeline.js` の包み関数 `addRegrowStep`）。量は段の `amount`（出来事 `enemyRegen` の量の写し）を使うだけで、数え直さない。
 * @param {number} enemyShown 段の始めの敵の HP の表示値
 * @param {import('./battleSteps.js').BattleStep} step 段 `regrow`（`amount` は全回復の量）
 * @param {number} t 段の始め（ms）
 * @returns {{duration: number, cueTimes: number[], change: import('./hpTrack.js').HpChange}} 段の長さ（ms）・きっかけの時刻（`[t]`）・HP の表示の変化
 */
export function addRegrow(enemyShown, step, t) {
  const duration = BATTLE_ANIM.regrowMs;
  return {
    duration,
    cueTimes: [t],
    change: createHpChange({ from: enemyShown, to: enemyShown + step.amount, start: t, duration }),
  };
}

/**
 * 段のきっかけの時刻（最初のきっかけ。なければ段の始め）。
 * @param {import('./battleTimeline.js').TimedStep} step 時刻つきの段
 * @returns {number} 時刻（ms）
 */
function cueOf(step) {
  return step.cueTimes.length > 0 ? step.cueTimes[0] : step.start;
}

/**
 * 首の時間割を作る。首ごとに、落ちる時刻・噛んで当たる（伸びる・数字が出る）時刻・生える時刻・首ごとの数字を求める。
 * 首の数（`before.heads`）・噛む先（`before.bites`）・量・受け止めた量・城へ行った量（段に写した出来事 `enemyAttack.bites`）はルール層の値を読むだけで、ここでは決め直さない
 * （数えるのは時刻だけ）。
 * * 落ちる時刻: 首 i（攻防の始めに見えている首）は、敵の HP の表示の変化のうち、初めて `from > fallAt[i] かつ to <= fallAt[i]` になる変化の始まり（`fallAt` は `before.heads.fallAt`）。
 * * 伸びる時刻・数字の出る時刻: その首の行（`bites` の `head` が合う行。`taken` と `castle` がどちらも 0 の行は数えない）を持つ段の `cueTimes[0]`（なければ `start`）。行を持つ段がない首（量 0 など）は伸びず、数字も出ない。
 * * 数字の `row`: 同じ時刻に出る首のうち、首の番号の順の何番目か（0 から）。重ならないよう呼ぶ側が上へずらす。
 * * 生える時刻: 全回復の段 `regrow` の始め。見えていない首・落ちた首だけ。
 * @param {import('./battleSteps.js').BattleSnapshot} before 攻防の前の値（`heads`）
 * @param {import('./battleTimeline.js').TimedStep[]} timedSteps 時刻つきの段
 * @param {import('./hpTrack.js').HpChange[]} enemyHpChanges 敵の HP の表示の変化（時刻の順）
 * @returns {HeadTrack|null} 首の時間割。首を持たない敵（`before.heads` が null・なし）は null
 */
export function buildHeadTrack(before, timedSteps, enemyHpChanges) {
  const view = before.heads ?? null;
  if (view === null) return null;
  const regrowStep = timedSteps.find((step) => step.type === 'regrow');
  const growTime = regrowStep === undefined ? null : cueOf(regrowStep);
  /** @type {HeadTrackEntry[]} */
  const heads = [];
  for (let i = 0; i < view.total; i++) {
    const initial = i < view.count;
    let fallAt = null;
    if (initial) {
      const change = enemyHpChanges.find((c) => c.from > view.fallAt[i] && c.to <= view.fallAt[i]);
      if (change !== undefined) fallAt = change.start;
    }
    let lungeAt = null;
    let label = null;
    for (const step of timedSteps) {
      if (step.bites === undefined) continue;
      const row = step.bites.find((b) => b.head === i && (b.taken > 0 || b.castle > 0));
      if (row === undefined) continue;
      lungeAt = cueOf(step);
      label = { taken: row.taken, castle: row.castle, at: lungeAt, row: 0 };
      break;
    }
    const growAt = growTime !== null && (!initial || fallAt !== null) ? growTime : null;
    heads.push({ initial, fallAt, growAt, lungeAt, label });
  }
  /** @type {Map<number, number>} */
  const rowsAt = new Map();
  for (const entry of heads) {
    if (entry.label === null) continue;
    const row = rowsAt.get(entry.label.at) ?? 0;
    entry.label.row = row;
    rowsAt.set(entry.label.at, row + 1);
  }
  return { total: view.total, heads };
}

/**
 * 噛んで伸びる割合（0〜1）。当たる時刻の `headLungeLeadMs` 手前から 0 → 1、当たる時刻から `headLungeBackMs` で 1 → 0。
 * @param {number} at 当たる時刻（ms）
 * @param {number} clock 演出の時計（ms）
 * @returns {number} 伸びた割合
 */
function lungeReach(at, clock) {
  const T = BATTLE_ANIM;
  if (clock < at) return T.headLungeLeadMs > 0 ? clamp01(1 - (at - clock) / T.headLungeLeadMs) : 0;
  return T.headLungeBackMs > 0 ? clamp01(1 - (clock - at) / T.headLungeBackMs) : 0;
}

/**
 * 時計から全部の首の姿勢を求める（状態を持たない。呼ぶたびに新しい並びを返す）。
 * 見えている首は休んだ姿勢。落ちる首は `fallAt` から `headFallMs` で傾き・下がり・消える。生える首は `growAt` から `regrowMs` で大きさ 0 → 1。
 * 噛む首は当たる時刻に向けて伸びて戻る。首ごとの数字は出る時刻から `headLabelMs` の間だけ `label` を持ち、`rise` は `headLabelRise` × 経過の割合、`alpha` は 1 → 0。`taken`・`castle` は時間割の値をそのまま写す。
 * @param {HeadTrack} track 首の時間割
 * @param {number} clock 演出の時計（ms）
 * @returns {import('../view/headView.js').HeadPose[]} 首の番号の順の姿勢
 */
export function sampleHeads(track, clock) {
  const T = BATTLE_ANIM;
  return track.heads.map((entry) => {
    let alpha = entry.initial ? 1 : 0;
    let scale = 1;
    let drop = 0;
    let tilt = 0;
    if (entry.fallAt !== null && clock >= entry.fallAt) {
      const u = clamp01((clock - entry.fallAt) / T.headFallMs);
      alpha = 1 - u;
      drop = T.headFallDrop * u;
      tilt = T.headFallTilt * u;
    }
    if (entry.growAt !== null && clock >= entry.growAt) {
      alpha = 1;
      drop = 0;
      tilt = 0;
      scale = clamp01((clock - entry.growAt) / T.regrowMs);
    }
    const reach = entry.lungeAt !== null && alpha > 0 ? lungeReach(entry.lungeAt, clock) : 0;
    let label = null;
    if (entry.label !== null && clock >= entry.label.at && clock < entry.label.at + T.headLabelMs) {
      const u = (clock - entry.label.at) / T.headLabelMs;
      label = { taken: entry.label.taken, castle: entry.label.castle, alpha: 1 - u, rise: T.headLabelRise * u, row: entry.label.row };
    }
    return { alpha, scale, reach, drop, tilt, label };
  });
}

/**
 * 首の動きの終わりの時刻（落ちきる・生えきる・伸びて戻りきる・数字が消える時刻の最大）。
 * @param {HeadTrack|null} track 首の時間割（null なら首を持たない敵）
 * @returns {number} 時刻（ms。null・動きがなければ 0）
 */
export function headTrackEnd(track) {
  if (track === null) return 0;
  const T = BATTLE_ANIM;
  let end = 0;
  for (const entry of track.heads) {
    if (entry.fallAt !== null) end = Math.max(end, entry.fallAt + T.headFallMs);
    if (entry.growAt !== null) end = Math.max(end, entry.growAt + T.regrowMs);
    if (entry.lungeAt !== null) end = Math.max(end, entry.lungeAt + T.headLungeBackMs);
    if (entry.label !== null) end = Math.max(end, entry.label.at + T.headLabelMs);
  }
  return end;
}
