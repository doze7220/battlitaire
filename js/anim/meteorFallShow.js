/**
 * メテオの岩の見せ方の時間割。打撃の段の並びに段 `meteorFall` を差し込み、岩の脚（落ちる・押し進む）と消える時刻を記録し、時計から岩の見た目の値を求める。
 * 的の決め方は `dashSteps.js` の `STRIKE_TARGETS`、位置は兵の配置と名簿から読む。打撃の段・当たりの時刻は変えず、描画も状態の変更もしない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { STRIKE_TARGETS } from './dashSteps.js';
import { frontTroopX } from './troopRoster.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 岩の脚1本（空から最初の的へ落ちる、または前の的から次の的へ押し進む）。
 * @typedef {Object} MeteorLeg
 * @property {number} start 出る時刻（ms）
 * @property {number} end 的に着く時刻（ms。次の打撃の段の始め）
 * @property {number} fromX 出る位置の x
 * @property {number} fromY 出る位置の y
 * @property {number} toX 着く位置の x
 * @property {number} toY 着く位置の y
 */

/**
 * 岩の記録。
 * @typedef {Object} MeteorTrack
 * @property {MeteorLeg[]} legs 脚の並び（時刻の昇順。1本目が落ちる脚）
 * @property {number} fadeStart 消え始める時刻（ms。`finishMeteorTrack` が決める）
 */

/**
 * 時計からの岩の見た目の値。
 * @typedef {Object} MeteorLook
 * @property {number} x 中心の x
 * @property {number} y 中心の y
 * @property {number} backX 尾を伸ばす向き（長さ 1 の向きの x）
 * @property {number} backY 尾を伸ばす向き（長さ 1 の向きの y）
 * @property {boolean} moving 脚を進んでいる間なら true（尾を描く）
 * @property {number} scale 大きさの倍率（消える間に大きくなる）
 * @property {number} alpha 濃さ（0〜1）
 */

/**
 * 打撃の段の並びに、段 `meteorFall`（`to` は的。`STRIKE_TARGETS` の値）を差し込んだ新しい並びを返す。
 * 的が前の打撃と同じ打撃の段の前には差し込まない。打撃の段がなければ段は足されない（岩は出ない）。
 * @param {import('./battleSteps.js').BattleStep[]} steps 段の並び（書き換えない）
 * @returns {import('./battleSteps.js').BattleStep[]} 差し込んだ後の新しい並び
 */
export function insertMeteorFallSteps(steps) {
  /** @type {import('./battleSteps.js').BattleStep[]} */
  const out = [];
  let previous = null;
  for (const step of steps) {
    if (Object.prototype.hasOwnProperty.call(STRIKE_TARGETS, step.type)) {
      const to = STRIKE_TARGETS[step.type](step);
      if (to !== previous) out.push({ type: 'meteorFall', amount: 0, to });
      previous = to;
    }
    out.push(step);
  }
  return out;
}

/**
 * 的の位置を求める。守り（結界を含む）は守りの縁の当たりの範囲の中心、城は城の当たりの範囲の中心、
 * 先頭で受け止める勇者（`bulwark`）は立つ所の x と兵が当たる高さの中央から、岩が勇者を隠さないように来た側へずらした所（`BATTLE_STAGE_LOOKS.meteor` の `bulwarkDx`・`bulwarkDy`）、
 * 兵の種類（盾の兵など）は一番前の兵の x と兵が当たる高さの中央（兵がいなければ城）。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（読むだけ）
 * @param {string} to 的
 * @returns {{x: number, y: number}} 位置
 */
function targetPoint(roster, to) {
  const { guardHitArea, castleHitArea, contactTop, contactBottom } = roster.layout;
  /**
   * 当たりの範囲の中心を返す。
   * @param {{x: number, y: number, w: number, h: number}} area 当たりの範囲
   * @returns {{x: number, y: number}} 中心の位置
   */
  const center = (area) => ({ x: area.x + area.w / 2, y: area.y + area.h / 2 });
  if (to === 'guard') return center(guardHitArea);
  if (to === 'bulwark') {
    const { bulwarkDx, bulwarkDy } = BATTLE_STAGE_LOOKS.meteor;
    return { x: roster.layout.bulwarkX + bulwarkDx, y: (contactTop + contactBottom) / 2 + bulwarkDy };
  }
  if (to !== 'castle') {
    const x = frontTroopX(roster, to);
    if (x !== null) return { x, y: (contactTop + contactBottom) / 2 };
  }
  return center(castleHitArea);
}

/**
 * 段 `meteorFall` の脚を記録する。1つ目の脚は空（的から `BATTLE_STAGE_LOOKS.meteor.startDx`・`startDy` ずれた所）から落ち、
 * 2つ目からは前の的から押し進む。段の後には `stepGapMs` が入るので、脚は「段の終わり + `stepGapMs`」＝次の打撃の段の始めに着く。
 * @param {MeteorTrack|null} track 今の記録（1つ目なら null）
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（読むだけ）
 * @param {import('./battleSteps.js').BattleStep} step 段（`to` は的）
 * @param {number} t 段の開始時刻（ms）
 * @returns {{track: MeteorTrack, duration: number}} 脚を足した記録と段の長さ（ms）
 */
export function addMeteorFall(track, roster, step, t) {
  const legs = track === null ? [] : track.legs;
  const to = targetPoint(roster, step.to);
  const last = legs.length > 0 ? legs[legs.length - 1] : null;
  const { startDx, startDy } = BATTLE_STAGE_LOOKS.meteor;
  const from = last === null ? { x: to.x + startDx, y: to.y + startDy } : { x: last.toX, y: last.toY };
  const duration = last === null ? BATTLE_ANIM.meteorFallMs : BATTLE_ANIM.meteorPushMs;
  const end = t + duration + BATTLE_ANIM.stepGapMs;
  legs.push({ start: t, end, fromX: from.x, fromY: from.y, toX: to.x, toY: to.y });
  return { track: { legs, fadeStart: end }, duration };
}

/**
 * 段がすべて組み上がった後に、岩が消え始める時刻を最後の打撃の段の終わりにする（脚の着く時刻より前にはしない）。
 * @param {MeteorTrack|null} track 記録
 * @param {Array<{type: string, end: number}>} timedSteps 時刻つきの段の並び
 * @returns {void}
 */
export function finishMeteorTrack(track, timedSteps) {
  if (track === null) return;
  for (const step of timedSteps) {
    if (Object.prototype.hasOwnProperty.call(STRIKE_TARGETS, step.type)) {
      track.fadeStart = Math.max(track.fadeStart, step.end);
    }
  }
}

/**
 * 岩が消え終わる時刻を返す。
 * @param {MeteorTrack|null} track 記録
 * @returns {number} 時刻（ms。記録がなければ 0）
 */
export function meteorTrackEnd(track) {
  return track === null ? 0 : track.fadeStart + BATTLE_ANIM.meteorFadeMs;
}

/**
 * 時計から岩の見た目の値を求める。落ちる脚はだんだん速く、押し進む脚は同じ速さで進み、着いた後は的に留まる。
 * `fadeStart` からは `meteorFadeMs` で大きく（`BATTLE_STAGE_LOOKS.meteor.burstScale` 倍まで）薄くなって消える。
 * @param {MeteorTrack|null} track 記録
 * @param {number} clock 演出の時計（ms）
 * @returns {MeteorLook|null} 見た目の値（記録がない・出る前・消えた後は null）
 */
export function sampleMeteor(track, clock) {
  if (track === null || clock < track.legs[0].start || clock >= meteorTrackEnd(track)) return null;
  let index = 0;
  while (index + 1 < track.legs.length && clock >= track.legs[index + 1].start) index += 1;
  const leg = track.legs[index];
  const u = Math.min(1, (clock - leg.start) / (leg.end - leg.start));
  const p = index === 0 ? u * u : u;
  const dx = leg.toX - leg.fromX;
  const dy = leg.toY - leg.fromY;
  const length = Math.hypot(dx, dy) || 1;
  const fade = Math.max(0, (clock - track.fadeStart) / BATTLE_ANIM.meteorFadeMs);
  return {
    x: leg.fromX + dx * p,
    y: leg.fromY + dy * p,
    backX: -dx / length,
    backY: -dy / length,
    moving: u < 1,
    scale: 1 + (BATTLE_STAGE_LOOKS.meteor.burstScale - 1) * fade,
    alpha: 1 - fade,
  };
}
