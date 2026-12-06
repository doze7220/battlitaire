/**
 * 絵の敵の駆け寄り・戻り・上下の高さの記録（脚の並び）を作り、時計からの横のずれと上下の高さ・跳ねの高さを求める。
 * 行き先の x の式と、駆け寄りの進み方・上下の高さ・跳ねの式はここだけに置く。描画も状態の変更もしない。
 */

import { easeInOutQuad } from './easing.js';
import { frontTroopX } from './troopRoster.js';

/**
 * 駆け寄り・戻り・上下の高さの1区間（脚）。横のずれ `dx` は絵の元の位置からの右向きの距離（px。左へ行くと負）。上下の高さは元の位置からの上向きの高さ（px）。
 * @typedef {Object} DashLeg
 * @property {number} start 脚の始まりの時刻（ms）
 * @property {number} end 脚の終わりの時刻（ms）
 * @property {number} fromDx 元の横のずれ
 * @property {number} toDx 先の横のずれ
 * @property {number} fromRise 元の上下の高さ（px。上向きが正）
 * @property {number} toRise 先の上下の高さ（px。上向きが正）
 * @property {number} hops 跳ねの回数
 * @property {number} hopHeight 跳ねの高さ（px）
 * @property {number|null} power 進み具合の累乗（null なら `easeInOutQuad`）
 */

/**
 * 絵の駆け寄りの記録。
 * @typedef {Object} FigureDash
 * @property {DashLeg[]} legs 脚の並び（時刻の昇順）
 * @property {number} dx 作るときだけ使う。最後の脚の終わりの横のずれ（いま駆け寄っている位置）
 * @property {number} rise 作るときだけ使う。最後の脚の終わりの上下の高さ（px。上向きが正。いま上がっている高さ）
 */

/**
 * 時計からの駆け寄りの見た目の入れ物（`sampleFigureDash` が書き込む）。
 * @typedef {Object} FigureDashLook
 * @property {number} dx 横のずれ（px）
 * @property {number} lift 上下の高さと跳ねの持ち上がりの合計（px。上向きが正）
 */

/**
 * 自軍のある種類の一番前の兵の右（絵の左の縁が着く x）を返す。兵がいなければ城に当たる位置。行き先の `defense`・`attack`・`heal` が共有する。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {string} kind 兵の種類（`defense`・`attack`・`heal`）
 * @returns {number} 絵の左の縁が着く x
 */
function frontTroopTarget(roster, kind) {
  const x = frontTroopX(roster, kind);
  return x === null ? roster.layout.castleHitX : x + roster.layout.contactGap;
}

/**
 * 行き先の名前 → 絵の左の縁が着く x を求める関数の表。
 * `castle` は城に当たる位置、`guard` は守りのドームの縁（`guardHitX`。守りで防いだ打撃の行き先）、`defense`・`attack`・`heal` はその種類の一番前の兵の右（兵がいなければ `castle`）。
 * @type {Readonly<Record<string, function(import('./troopRoster.js').TroopRoster): number>>}
 */
const DASH_TARGETS = Object.freeze({
  castle: (roster) => roster.layout.castleHitX,
  guard: (roster) => roster.layout.guardHitX,
  defense: (roster) => frontTroopTarget(roster, 'defense'),
  attack: (roster) => frontTroopTarget(roster, 'attack'),
  heal: (roster) => frontTroopTarget(roster, 'heal'),
});

/**
 * 駆け寄りの記録を作る（脚はまだない）。
 * @returns {FigureDash}
 */
export function createFigureDash() {
  return { legs: [], dx: 0, rise: 0 };
}

/**
 * 駆け寄りの脚を足す。上下の高さは 0 へ戻る（高さのない敵は 0 のまま）。
 * @param {FigureDash} dash 記録
 * @param {number} start 始まりの時刻（ms）
 * @param {number} duration 長さ（ms）
 * @param {number} toDx 先の横のずれ
 * @param {number} hops 跳ねの回数
 * @param {number} hopHeight 跳ねの高さ（px）
 * @param {number|null} power 進み具合の累乗（null なら戻りの進み方）
 * @returns {number} 脚の長さ（ms）
 */
function addDashLeg(dash, start, duration, toDx, hops, hopHeight, power) {
  dash.legs.push({ start, end: start + duration, fromDx: dash.dx, toDx, fromRise: dash.rise, toRise: 0, hops, hopHeight, power });
  dash.dx = toDx;
  dash.rise = 0;
  return duration;
}

/**
 * 絵を行き先へ駆け寄らせる脚を足す。絵の左の縁（`contactX`）が行き先の x に着く横のずれにする。
 * すでに駆け寄っている（最初の行きの後）ときの2本目は、短く詰める（`advanceMs`・`advanceHops`）。
 * 上がった後（`riseTo` の脚の後）の最初の行きは `goMs`（`riseTo` の脚は `power` が null なので最初の行きとみなされる）で、高さは 0 へ降りる。
 * @param {FigureDash} dash 記録
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（行き先の兵（盾・剣・修理）・城の位置を読む）
 * @param {number} contactX 絵の左の縁の x（駆け寄る前の位置。体の倍率をかけた値）
 * @param {string} to 行き先の名前（`castle`・`guard`・`defense`・`attack`・`heal`）
 * @param {Readonly<import('../looks/enemyLooks.js').DashLook>} style 駆け寄りの値（`enemyShows.js` の `enemyDash` で引いた値）
 * @param {number} t 段の始め（ms）
 * @returns {number} 段の長さ（ms）
 * @throws {Error} 未知の行き先のとき
 */
export function dashForward(dash, roster, contactX, to, style, t) {
  if (!Object.prototype.hasOwnProperty.call(DASH_TARGETS, to)) {
    throw new Error(`figureDash: 未知の駆け寄りの行き先 ${to}`);
  }
  const toDx = DASH_TARGETS[to](roster) - contactX;
  const last = dash.legs.length > 0 ? dash.legs[dash.legs.length - 1] : null;
  const advancing = last !== null && last.power !== null;
  return advancing
    ? addDashLeg(dash, t, style.advanceMs, toDx, style.advanceHops, style.hopHeight, style.power)
    : addDashLeg(dash, t, style.goMs, toDx, style.hops, style.hopHeight, style.power);
}

/**
 * 絵を元の位置へ戻す脚を足す（上下の高さも 0 へ戻る）。
 * @param {FigureDash} dash 記録
 * @param {Readonly<import('../looks/enemyLooks.js').DashLook>} style 駆け寄りの値（`enemyShows.js` の `enemyDash` で引いた値）
 * @param {number} t 段の始め（ms）
 * @returns {number} 段の長さ（ms）
 */
export function dashBack(dash, style, t) {
  return addDashLeg(dash, t, style.backMs, 0, style.backHops, style.hopHeight, null);
}

/**
 * 絵を上下へ動かす脚を足す（横のずれはそのまま、高さだけ `toRise` へ動く。進み方は `easeInOutQuad`）。
 * @param {FigureDash} dash 記録
 * @param {number} toRise 先の上下の高さ（px。上向きが正。0 で元の高さ）
 * @param {number} duration 長さ（ms）
 * @param {number} t 段の始め（ms）
 * @returns {number} 段の長さ（ms）
 */
export function riseTo(dash, toRise, duration, t) {
  dash.legs.push({ start: t, end: t + duration, fromDx: dash.dx, toDx: dash.dx, fromRise: dash.rise, toRise, hops: 0, hopHeight: 0, power: null });
  dash.rise = toRise;
  return duration;
}

/**
 * 時計からの横のずれ・上下の高さと跳ねの高さ（`lift` にまとめる）を `out` に書き込む（オブジェクトを作らない）。
 * 脚の間（段の隙間）は直前の脚の先のまま。最初の脚の前は 0。
 * @param {FigureDash} dash 記録
 * @param {number} clock 時計の値（ms）
 * @param {FigureDashLook} out 書き込み先
 * @returns {void}
 */
export function sampleFigureDash(dash, clock, out) {
  out.dx = 0;
  out.lift = 0;
  for (let i = dash.legs.length - 1; i >= 0; i--) {
    const leg = dash.legs[i];
    if (clock < leg.start) continue;
    if (clock >= leg.end) {
      out.dx = leg.toDx;
      out.lift = leg.toRise;
      return;
    }
    const u = (clock - leg.start) / (leg.end - leg.start);
    const p = leg.power === null ? easeInOutQuad(u) : Math.pow(u, leg.power);
    out.dx = leg.fromDx + (leg.toDx - leg.fromDx) * p;
    const rise = leg.fromRise + (leg.toRise - leg.fromRise) * p;
    out.lift = leg.hops > 0 ? rise + leg.hopHeight * Math.abs(Math.sin(Math.PI * leg.hops * u)) : rise;
    return;
  }
}
