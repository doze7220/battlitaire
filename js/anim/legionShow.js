/**
 * 責務: 攻防の演出の軍勢の見せ方の記録（軍勢の数の表示値・剣が軍勢に当たる段の時刻・総攻撃で出た分・皇帝が倒れたときに残りを消す）と、演出の時計で引く表示値。
 * 段の量だけを使い、数え直さない。描画はせず、ルール層は import しない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { chargePairs, popTroops } from './troopRoster.js';
import { createHpChange, sampleHp } from './hpTrack.js';

/**
 * 攻防の軍勢の記録。`present` が偽なら空の記録（どの関数も何もしない。`addLegionHit` だけは Error）。
 * @typedef {Object} LegionBody
 * @property {boolean} present 攻防の前に軍勢を持つ敵だったか（写しの軍勢が null でなければ真）
 * @property {number} start 攻防の前の軍勢の人数（表示値の初期値。なければ 0）
 * @property {number} shown 時間割の組み立て中の、軍勢の数の今の表示値
 * @property {import('./hpTrack.js').HpChange[]} changes 軍勢の数の表示値の変化（時刻の順）
 * @property {boolean} ready 攻防の前の写しの「線以上か」（そのまま写す。なければ偽）
 */

/**
 * 軍勢の記録を作る。写しの軍勢が null なら空の記録（`present: false`）。
 * @param {{count: number, ready: boolean}|null} legion 攻防の前の軍勢の値（`Game.legionView()` の写し。軍勢を持たない敵は null）
 * @returns {LegionBody} 軍勢の記録
 */
export function createLegionBody(legion) {
  if (legion === null || legion === undefined) {
    return { present: false, start: 0, shown: 0, changes: [], ready: false };
  }
  return { present: true, start: legion.count, shown: legion.count, changes: [], ready: legion.ready };
}

/**
 * 剣が軍勢に当たる段。攻撃の兵が前から量のポイントぶん、軍勢の兵（`goblin`）と1対1で消し合い（`chargePairs`）、
 * 軍勢の数の表示値を当たりごとにそのポイントだけ減らす（長さ 0 の変化）。きっかけは当たりごとの時刻。
 * 量は段の量だけで、数え直さない。同じ形の式が `siegeShow.js` の `addSiegeHit` にもある。
 * @param {LegionBody} body 軍勢の記録
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {import('./battleSteps.js').BattleStep} step 段（`amount`）
 * @param {number} t 段の始め（ms）
 * @returns {{duration: number, cueTimes: number[]}} 段の長さ（ms）と、当たりの時刻（きっかけ。昇順）
 * @throws {Error} 軍勢がないとき、量が 1 未満のとき、攻撃の兵・軍勢の兵のポイントが足りないとき
 */
export function addLegionHit(body, roster, step, t) {
  if (!body.present) throw new Error('addLegionHit: 軍勢がありません');
  if (step.amount < 1) throw new Error('addLegionHit: 量が 1 未満です');
  const hits = chargePairs(roster, 'attack', 'goblin', step.amount, t, BATTLE_ANIM.hitMoveMs, 'hit');
  const first = hits[0].time;
  const last = hits[hits.length - 1].time;
  /** @type {number[]} */
  const cueTimes = [];
  for (const hit of hits) {
    const to = body.shown - hit.points;
    body.changes.push(createHpChange({ from: body.shown, to, start: hit.time, duration: 0 }));
    body.shown = to;
    cueTimes.push(hit.time);
  }
  const duration = first + Math.max(BATTLE_ANIM.hpMs, last - first) - t;
  return { duration, cueTimes };
}

/**
 * 総攻撃で出た人数だけ、時刻 t に軍勢の数の表示値を減らす（長さ 0 の変化）。軍勢がなければ・量が 1 未満なら何もしない。
 * 出る兵の動きは `enterEnemyTroops` の出る場所 `legion`（`swapTroops`）が作る。
 * @param {LegionBody} body 軍勢の記録
 * @param {number} amount 出た人数（段の量の写し）
 * @param {number} t 表示値が減る時刻（ms）
 * @returns {void}
 */
export function sortieLegion(body, amount, t) {
  if (!body.present || amount < 1) return;
  const to = body.shown - amount;
  body.changes.push(createHpChange({ from: body.shown, to, start: t, duration: 0 }));
  body.shown = to;
}

/**
 * 皇帝が倒れた時刻に、まだ終わっていない軍勢の兵（`goblin`）を全部落とし、同じ時刻に軍勢の数の表示値を 0 にする
 * （長さ 0 の変化。`sampleLegion` が読む。ルール層でも皇帝を倒すと軍勢は 0 になる）。
 * 軍勢がなければ何もしない。残りの兵がなければ兵は落とさず、表示値が 0 でなければ 0 にする記録だけを足す。
 * @param {LegionBody} body 軍勢の記録
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {number} time 落とす時刻（ms）
 * @returns {void}
 */
export function routLegion(body, roster, time) {
  if (!body.present) return;
  const left = (roster.ranked.goblin ?? []).filter((unit) => unit.end === null).length;
  if (left > 0) popTroops(roster, 'goblin', new Array(left).fill(time));
  if (body.shown !== 0) {
    body.changes.push(createHpChange({ from: body.shown, to: 0, start: time, duration: 0 }));
    body.shown = 0;
  }
}

/**
 * 演出の時計での軍勢の数の表示値。軍勢がなければ null。
 * @param {LegionBody} body 軍勢の記録
 * @param {number} clock 演出の時計（ms）
 * @returns {number|null} 表示値（なければ null）
 */
export function sampleLegion(body, clock) {
  if (!body.present) return null;
  return sampleHp(body.start, body.changes, clock);
}
