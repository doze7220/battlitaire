/**
 * 責務: 首を持つ敵の首の時間割（ぽこっと跳ねて落ちる・全回復で薄い状態から現れる・首ごとの数字の出る時刻）と全回復の段（HP の表示の変化）の記録を作り、時計から首の姿勢を求める。
 * 描画も状態の変更も行わず、首の数・噛む先・量はルール層の値（段に写した出来事）を読むだけで決め直さない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { createHpChange } from './hpTrack.js';
import { clamp01 } from './easing.js';
import { createTroopUnit, sampleTroop, setTroopEnd } from './troopMotion.js';

/**
 * 落ちる首の見た目を `sampleTroop` から受け取る作業用の入れ物（呼ぶたびにオブジェクトを作らない。`sampleHeads` の中だけで使い、読み終えたら捨てる）。
 * @type {import('./troopMotion.js').TroopSample}
 */
const FALL_SCRATCH = { visible: false, x: 0, footY: 0, sortY: 0, tilt: 0, alpha: 1, idle: false, wounded: false };

/**
 * 首1本の時間割。時刻はすべて演出の時計（ms）。
 * @typedef {Object} HeadTrackEntry
 * @property {boolean} initial 攻防の始めに見えていたか（`before.heads.count` より小さい番号）
 * @property {import('./troopMotion.js').TroopUnit|null} fall 落ちる首の1体分の動き（種類 `figure`。始まりの点は首の絵の上端 `top`、落ち始める時刻は敵の HP の表示の変化で初めて `fallAt` の境目を超えて下がる変化の始まり、消える y は段の下端。落ちなければ null）
 * @property {number|null} growAt 生え始める時刻（全回復の段の始め。見えていない・落ちた首だけ。なければ null）
 * @property {{taken: number, castle: number, at: number, row: number}|null} label 首ごとの数字（`taken`・`castle` は段に写した行の値、`at` は出る時刻＝その首の行を持つ段の最初のきっかけ、`row` は同じ時刻の首のうち番号の順の何番目か。行がなければ null）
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
 * 首の時間割を作る。首ごとに、落ちる動き・生える時刻・首ごとの数字（出る時刻つき）を求める。
 * 首の数（`before.heads`）・噛む先（`before.bites`）・量・受け止めた量・城へ行った量（段に写した出来事 `enemyAttack.bites`）はルール層の値を読むだけで、ここでは決め直さない
 * （数えるのは時刻だけ）。
 * * 落ちる動き: 首 i（攻防の始めに見えている首）は、敵の HP の表示の変化のうち、初めて `from > fallAt[i] かつ to <= fallAt[i]` になる変化の始まり（`fallAt` は `before.heads.fallAt`）から、
 *   倒れる体（`enemyBody.js` の `fall`）と同じ作り方で落ちる（`createTroopUnit('figure', …)` を首の絵の上端 `top` に置き、`setTroopEnd(…, 'fall', 落ち始める時刻, 段の下端の y)`）。式・値は `troopMotion.js` のものだけを使う。
 * * 数字の出る時刻: その首の行（`bites` の `head` が合う行。`taken` と `castle` がどちらも 0 の行は数えない）を持つ段の `cueTimes[0]`（なければ `start`）。行を持つ段がない首（量 0 など）は数字も出ない。
 * * 数字の `row`: 同じ時刻に出る首のうち、首の番号の順の何番目か（0 から）。重ならないよう呼ぶ側が上へずらす。
 * * 生える時刻: 全回復の段 `regrow` の始め。見えていない首・落ちた首だけ。
 * @param {import('./battleSteps.js').BattleSnapshot} before 攻防の前の値（`heads`）
 * @param {import('./battleTimeline.js').TimedStep[]} timedSteps 時刻つきの段
 * @param {import('./hpTrack.js').HpChange[]} enemyHpChanges 敵の HP の表示の変化（時刻の順）
 * @param {import('../view/layout.js').BattleLayout} battleLayout 戦闘の段の配置（`enemyFigures[typeId].heads` の首の上端 `top` と、段の下端 `area` を読む）
 * @param {string} typeId 敵の種類の識別子
 * @returns {HeadTrack|null} 首の時間割。首を持たない敵（`before.heads` が null・なし）は null
 * @throws {Error} 首を持つ敵なのに、絵の配置の首がない・数が `total` より少ないとき
 */
export function buildHeadTrack(before, timedSteps, enemyHpChanges, battleLayout, typeId) {
  const view = before.heads ?? null;
  if (view === null) return null;
  const figure = Object.prototype.hasOwnProperty.call(battleLayout.enemyFigures, typeId) ? battleLayout.enemyFigures[typeId] : null;
  const places = figure === null ? null : figure.heads;
  if (places === null || places.length < view.total) {
    throw new Error(`buildHeadTrack: 敵 ${typeId} の絵の配置の首（${places === null ? 'なし' : places.length}）が首の数 ${view.total} より少ないです`);
  }
  const fallOutY = battleLayout.area.y + battleLayout.area.h;
  const regrowStep = timedSteps.find((step) => step.type === 'regrow');
  const growTime = regrowStep === undefined ? null : cueOf(regrowStep);
  /** @type {HeadTrackEntry[]} */
  const heads = [];
  for (let i = 0; i < view.total; i++) {
    const initial = i < view.count;
    let fall = null;
    if (initial) {
      const change = enemyHpChanges.find((c) => c.from > view.fallAt[i] && c.to <= view.fallAt[i]);
      if (change !== undefined) {
        fall = createTroopUnit('figure', i, places[i].top.x, places[i].top.y, 0, 0);
        setTroopEnd(fall, 'fall', change.start, fallOutY);
      }
    }
    let label = null;
    for (const step of timedSteps) {
      if (step.bites === undefined) continue;
      const row = step.bites.find((b) => b.head === i && (b.taken > 0 || b.castle > 0));
      if (row === undefined) continue;
      label = { taken: row.taken, castle: row.castle, at: cueOf(step), row: 0 };
      break;
    }
    const growAt = growTime !== null && (!initial || fall !== null) ? growTime : null;
    heads.push({ initial, fall, growAt, label });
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
 * 時計から全部の首の姿勢を求める（状態を持たない。呼ぶたびに新しい並びを返す）。
 * 見えている首は休んだ姿勢。落ちる首は `fall`（倒れる体と同じ、ぽこっと跳ねてから加速して落ちる動き。傾かず、薄くならず、段の下で消える）に従って `drop` が増える。
 * 生える首は `growAt` から `regrowMs` で `alpha` 0 → 1（`drop` は 0。まだ落ちている途中の首も、`growAt` からはこの形）。伸びる動きはない。
 * 首ごとの数字は出る時刻から `headLabelMs` の間だけ `label` を持ち、`rise` は `headLabelRise` × 経過の割合、`alpha` は 1 → 0。`taken`・`castle` は時間割の値をそのまま写す。
 * @param {HeadTrack} track 首の時間割
 * @param {number} clock 演出の時計（ms）
 * @param {number} bodyDy 体の絵のずれ（px。`figure.dy`。首は体と同じずれの中で描かれるので、落ちる首の `drop` からこれを引き、首が自分の動きだけで落ちるようにする）
 * @returns {import('../view/headView.js').HeadPose[]} 首の番号の順の姿勢
 */
export function sampleHeads(track, clock, bodyDy) {
  const T = BATTLE_ANIM;
  return track.heads.map((entry) => {
    let alpha = entry.initial ? 1 : 0;
    let drop = 0;
    if (entry.fall !== null && entry.fall.end !== null && clock >= entry.fall.end.time) {
      sampleTroop(entry.fall, clock, FALL_SCRATCH);
      if (FALL_SCRATCH.visible) {
        drop = FALL_SCRATCH.footY - entry.fall.homeY - bodyDy;
      } else {
        alpha = 0;
      }
    }
    if (entry.growAt !== null && clock >= entry.growAt) {
      alpha = clamp01((clock - entry.growAt) / T.regrowMs);
      drop = 0;
    }
    let label = null;
    if (entry.label !== null && clock >= entry.label.at && clock < entry.label.at + T.headLabelMs) {
      const u = (clock - entry.label.at) / T.headLabelMs;
      label = { taken: entry.label.taken, castle: entry.label.castle, alpha: 1 - u, rise: T.headLabelRise * u, row: entry.label.row };
    }
    return { alpha, drop, label };
  });
}

/**
 * 首の動きの終わりの時刻（落ちきる・生えきる・数字が消える時刻の最大）。落ちる首は見えなくなる時刻（`fall.end.doneAt`。生える首＝`growAt` がある首は数えない）。
 * @param {HeadTrack|null} track 首の時間割（null なら首を持たない敵）
 * @returns {number} 時刻（ms。null・動きがなければ 0）
 */
export function headTrackEnd(track) {
  if (track === null) return 0;
  const T = BATTLE_ANIM;
  let end = 0;
  for (const entry of track.heads) {
    if (entry.growAt !== null) {
      end = Math.max(end, entry.growAt + T.regrowMs);
    } else if (entry.fall !== null && entry.fall.end !== null) {
      end = Math.max(end, entry.fall.end.doneAt);
    }
    if (entry.label !== null) end = Math.max(end, entry.label.at + T.headLabelMs);
  }
  return end;
}
