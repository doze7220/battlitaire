/**
 * 責務: 行動の積み上げの光の弾が生まれて飛ぶ記録（生まれる時刻と所・着く時刻）を作り、時計から回っている数・飛んでいる弾・薄れ方を求める。
 * 当たりの時刻と位置は当たりの記録の写し。着く先の位置は作らない（描画が求める）。数えの判定・描画・状態の変更はしない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { clamp01, easeInOutQuad } from './easing.js';
import { hpChangeEnd } from './hpTrack.js';

/**
 * 飛ぶ弾1個の記録。
 * @typedef {Object} StudyOrb
 * @property {string} kind 行動の積み上げの種類（`countUps` の写し）
 * @property {number} index その種類の何個目か（0 から。攻防の前の数）
 * @property {number} start 弾が生まれて飛び始める時刻（ms）
 * @property {number} end 弾が着いて回り始める時刻（ms。`start` の `studyOrbFlyMs` 後）
 * @property {number} fromX 生まれる所の x
 * @property {number} fromY 生まれる所の y
 */

/**
 * 行動の積み上げの弾の記録（時間割の `study`）。
 * @typedef {Object} StudyTrack
 * @property {Readonly<Record<string, number>>} counts 攻防の前の種類ごとの数
 * @property {StudyOrb[]} orbs 飛ぶ弾（`countUps` の順。増えない攻防は空）
 */

/**
 * 飛んでいる弾1個の見た目。
 * @typedef {Object} StudyFlightLook
 * @property {string} kind 種類
 * @property {number} index その種類の何個目か（0 から）
 * @property {number} progress 生まれた所から着く席への進み具合（0 から 1）
 * @property {number} fromX 生まれた所の x
 * @property {number} fromY 生まれた所の y
 */

/**
 * 行動の積み上げの弾の時計での見た目。
 * @typedef {Object} StudyLook
 * @property {Record<string, number>} counts 種類ごとの回っている数（攻防の前の数 + 着いた弾）
 * @property {StudyFlightLook[]} flying 飛んでいる弾
 * @property {number} alpha 弾全体の濃さ（敵の体が倒れるのに合わせて 1 から 0。倒れなければ 1）
 */

/**
 * 弾が生まれる時刻と所。
 * @typedef {Object} StudyBirth
 * @property {number} time 時刻（ms）
 * @property {number} x x
 * @property {number} y y
 */

/**
 * 弾の記録を作る材料（段がすべて組み上がった後の値）。
 * @typedef {Object} StudySource
 * @property {ReadonlyArray<import('./battleTimeline.js').TimedStep>} steps 時刻つきの段
 * @property {import('./impactLog.js').ImpactLog} impacts 当たりの記録（段の番号は `steps` の添字）
 * @property {ReadonlyArray<import('./hpTrack.js').HpChange>} castleHpChanges 城の HP の表示値の変化
 * @property {{x: number, y: number, w: number, h: number}} castleArea 城の当たりの範囲（`castleHitArea`）
 * @property {number} stepEnd 段の終わりの時刻（ms）
 */

/**
 * 条件に合う段の当たりのうち、時刻が最後のもの（同じ時刻なら後に記録したもの）。
 * @param {StudySource} source 材料
 * @param {(step: import('./battleTimeline.js').TimedStep) => boolean} match 段の条件
 * @returns {StudyBirth|null} 当たりの時刻と位置。条件に合う段の当たりがなければ null
 */
function lastImpactOf({ steps, impacts }, match) {
  let found = null;
  for (let i = 0; i < impacts.time.length; i++) {
    if (!match(steps[impacts.step[i]])) continue;
    if (found === null || impacts.time[i] >= found.time) found = { time: impacts.time[i], x: impacts.x[i], y: impacts.y[i] };
  }
  return found;
}

/**
 * 種類ごとの、弾が生まれる時刻と所を引く表。見つからなければ null を返す。`COUNT_KINDS`（`js/rules/enemyLines.js`）に種類を足すときは、ここにも行を足す。
 * `shield` は盾の兵の受け止めの段の最後の当たりで、その段がなければ守り・結界が防いだ段の最後の当たり。`sword` は敵の防御に当たる段の最後の当たり。
 * `potion` は城の HP の表示が増える最後の変化の終わりで、所は城の当たりの範囲の中心。
 * @type {Readonly<Record<string, (source: StudySource) => StudyBirth|null>>}
 */
const BIRTHS = Object.freeze({
  shield: (source) => {
    const blocks = (step) => step.type === 'strikeBlock' || step.type === 'block';
    const guarded = (step) => step.guarded === true && (step.type === 'strikeCastle' || step.type === 'castleHit');
    return lastImpactOf(source, source.steps.some(blocks) ? blocks : guarded);
  },
  sword: (source) => lastImpactOf(source, (step) => step.type === 'shieldBlock' || step.type === 'enemyBlock'),
  potion: ({ castleHpChanges, castleArea }) => {
    const ends = castleHpChanges.filter((change) => change.to > change.from).map(hpChangeEnd);
    return ends.length > 0 ? { time: Math.max(...ends), x: castleArea.x + castleArea.w / 2, y: castleArea.y + castleArea.h / 2 } : null;
  },
});

/**
 * 飛ぶ弾の記録を作る。`null` を返すのは数えない敵（攻防の前の数が null）のときだけで、数える敵は `countUps` が空でも
 * 弾の並びが空の記録を返す（回っている数と薄れ方を出すため）。
 * 生まれる当たり・変化が見つからないときは、段の終わりの時刻と城の当たりの範囲の中心にする。
 * @param {ReadonlyArray<string>} countUps この攻防で数が増える種類の並び（`BattleResult.countUps`）
 * @param {Readonly<Record<string, number>>|null} counts 攻防の前の種類ごとの数（`BattleSnapshot.study`。数えない敵は null）
 * @param {StudySource} source 段がすべて組み上がった後の値
 * @returns {StudyTrack|null} 記録
 */
export function buildStudyTrack(countUps, counts, source) {
  if (counts === null) return null;
  const { castleArea, stepEnd } = source;
  const orbs = countUps.map((kind) => {
    const birth = BIRTHS[kind](source) ?? { time: stepEnd, x: castleArea.x + castleArea.w / 2, y: castleArea.y + castleArea.h / 2 };
    return { kind, index: counts[kind], start: birth.time, end: birth.time + BATTLE_ANIM.studyOrbFlyMs, fromX: birth.x, fromY: birth.y };
  });
  return { counts: { ...counts }, orbs };
}

/**
 * 最後の弾が着く時刻を返す（演出の終わりに含める）。
 * @param {StudyTrack|null} track 記録（数えない敵は null）
 * @returns {number} 時刻（ms。弾がなければ 0）
 */
export function studyTrackEnd(track) {
  if (track === null) return 0;
  return track.orbs.reduce((latest, orb) => Math.max(latest, orb.end), 0);
}

/**
 * その種類の弾が着く時刻を返す（せりふのきっかけ `count_up` の時刻）。
 * @param {StudyTrack|null} track 記録（数えない敵は null）
 * @param {string} kind 種類
 * @returns {number|null} 時刻（ms。その種類の弾がなければ null）
 */
export function studyArriveAt(track, kind) {
  return track?.orbs.find((orb) => orb.kind === kind)?.end ?? null;
}

/**
 * 時計の値での見た目を返す。飛んでいるのは `start` 以上 `end` 未満の弾で、進み具合は `easeInOutQuad`。`end` 以上の弾は回っている数に足す。
 * @param {StudyTrack} track 記録
 * @param {number} clock 時計の値（ms）
 * @param {number|null} fallAt 敵の体が倒れ始める時刻（ms。倒れなければ null）
 * @param {number} goneAt 敵の体が倒れ終わる時刻（ms）
 * @returns {StudyLook} 見た目
 */
export function studyLook(track, clock, fallAt, goneAt) {
  const counts = { ...track.counts };
  const flying = [];
  for (const orb of track.orbs) {
    if (clock >= orb.end) {
      counts[orb.kind] += 1;
    } else if (clock >= orb.start) {
      const progress = easeInOutQuad((clock - orb.start) / (orb.end - orb.start));
      flying.push({ kind: orb.kind, index: orb.index, progress, fromX: orb.fromX, fromY: orb.fromY });
    }
  }
  let alpha = 1;
  if (fallAt !== null && clock >= fallAt) alpha = goneAt > fallAt ? 1 - clamp01((clock - fallAt) / (goneAt - fallAt)) : 0;
  return { counts, flying, alpha };
}
