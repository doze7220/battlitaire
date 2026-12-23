/**
 * 責務: デス詠唱の準備のターンの攻防で、「中断まで」の残りが減る記録と「中断！」の時刻の記録を時間割の敵の HP の変化から作り、時計から残りと「中断！」の見た目を求める。メテオの量の減り（`meteorPowerShow.js`）と「不発！」も、この記録と式を共用する。
 * 残りは HP の変化の写しで、中断したかを判定し直さない。「中断！」の時刻は HP の変化の写しで決め直さず、文字の長さ・濃さの式と終わりの時刻（`chantTrackEnd`）だけを持つ。位置は作らず、描画も状態の変更もしない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { easeOutBack, lerp } from './easing.js';

/**
 * 「中断まで」の残りが減る1回の記録。
 * @typedef {Object} ChantDrop
 * @property {number} time 減る時刻（ms。敵の HP の表示値の変化の開始時刻）
 * @property {number} left この時刻以降の残り（0 以上の整数）
 */

/**
 * デス詠唱の準備のターンの攻防の演出の記録（時間割の組み立てで作る）。チャージのターンのメテオの量の記録（`buildMeteorPowerTrack`）も同じ形で、「残り」は量、「中断！」は「不発！」と読み替える。
 * @typedef {Object} ChantTrack
 * @property {number} line 中断の線（攻防の前の予告の `breakLine` の写し。残りの初期値）
 * @property {ChantDrop[]} drops 残りが減る記録（時刻の昇順）
 * @property {number|null} breakAt 残りが初めて 0 になる時刻（ms。届かなければ null）。「中断！」が出る時刻
 */

/**
 * 「中断！」の文字（メテオの「不発！」も共用）の時計での見た目。
 * @typedef {Object} ChantCallLook
 * @property {number} scale 文字の倍率
 * @property {number} alpha 濃さ（0〜1）
 */

/**
 * 「中断まで」の減りと「中断！」の記録を作る（`meteorPowerShow.js` がメテオの量の減りと「不発！」の記録にも共用する）。敵の HP の表示値の変化（`enemyHpChanges`）のうち減る変化（`from > to`）を開始時刻の順に読み、
 * `left = max(0, left − (from − to))` を `time = start` に記録し、`left` が初めて 0 になった時刻を `breakAt` にする。
 * 減り方・時刻は時間割が出来事 `enemyDamage` の量から作った HP の変化の写しで、ダメージを数え直さない（増える変化＝全回復は読まない）。
 * @param {{line: number}|null} chant 攻防の前の写しの `chant`（予告の `breakLine` が整数のときだけ非 null。省かれた古い写しは null）
 * @param {import('./hpTrack.js').HpChange[]} enemyChanges 敵の HP の表示値の変化
 * @returns {ChantTrack|null} 記録（`chant` が null なら null）
 */
export function buildChantTrack(chant, enemyChanges) {
  if (chant === null) return null;
  const drops = [];
  let left = chant.line;
  let breakAt = null;
  const falls = enemyChanges.filter((change) => change.from > change.to).sort((a, b) => a.start - b.start);
  for (const change of falls) {
    left = Math.max(0, left - (change.from - change.to));
    drops.push({ time: change.start, left });
    if (left === 0 && breakAt === null) breakAt = change.start;
  }
  return { line: chant.line, drops, breakAt };
}

/**
 * 時計の値での「中断まで」の残りを求める（時刻 `time` が時計以前の最後の記録の `left`。まだ減っていなければ中断の線）。メテオの量の表示値もこれで求める。
 * @param {ChantTrack} track 記録
 * @param {number} clock 時計の値（ms）
 * @returns {number} 残り（0 以上の整数）
 */
export function chantLeftAt(track, clock) {
  let left = track.line;
  for (const drop of track.drops) {
    if (drop.time > clock) break;
    left = drop.left;
  }
  return left;
}

/**
 * 時計の値での「中断！」の見た目を求める（位置は作らない。位置は view が求める）。メテオの「不発！」の見た目にも共用する。
 * `breakAt` からの経過で、倍率は `chantBreakCallPopScale` から 1 へ `easeOutBack`（`chantBreakCallPopMs`）、濃さは終わりの `chantBreakCallFadeMs` で 1 → 0。
 * `chantBreakCallMs` を過ぎれば（`breakAt` より前も）null。記録がない・`breakAt` がない（届かなかった）ときも null。
 * @param {ChantTrack|null} track 記録（なければ null）
 * @param {number} clock 時計の値（ms）
 * @returns {ChantCallLook|null} 見た目（出ていないときは null）
 */
export function chantCallLook(track, clock) {
  if (track === null || track.breakAt === null) return null;
  const { chantBreakCallMs, chantBreakCallPopMs, chantBreakCallFadeMs, chantBreakCallPopScale } = BATTLE_ANIM;
  const elapsed = clock - track.breakAt;
  if (elapsed < 0 || elapsed >= chantBreakCallMs) return null;
  const pop = Math.min(1, elapsed / chantBreakCallPopMs);
  const fadeFrom = chantBreakCallMs - chantBreakCallFadeMs;
  return {
    scale: lerp(chantBreakCallPopScale, 1, easeOutBack(pop)),
    alpha: elapsed > fadeFrom ? Math.max(0, (chantBreakCallMs - elapsed) / chantBreakCallFadeMs) : 1,
  };
}

/**
 * 「中断！」（メテオの「不発！」も共用）が消える時刻（演出の終わりに含める）。
 * @param {ChantTrack|null} track 記録（なければ null）
 * @returns {number} `breakAt + chantBreakCallMs`（ms。記録がない・`breakAt` がないときは 0）
 */
export function chantTrackEnd(track) {
  if (track === null || track.breakAt === null) return 0;
  return track.breakAt + BATTLE_ANIM.chantBreakCallMs;
}
