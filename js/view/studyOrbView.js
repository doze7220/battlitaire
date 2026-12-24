/**
 * 責務: 行動の積み上げの光の弾の位置を求め、回っている弾と飛んでいる弾を描く（盤面と攻防で共用）。
 * 位置は渡された値とゲーム内の累積時間だけから求め、状態を持たず変えない。ルール層・anim は実行時に import しない。
 */

import { drawReleaseOrbs } from './orbView.js';
import { visibleBodyCenter } from './transformView.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 弾の描画に使う値。数えない敵は値そのものを null にする。
 * @typedef {Object} StudyDraw
 * @property {ReadonlyArray<string>} kinds 種類の並び（`studyViewOf` の `kinds`。種類はスートの識別子で、弾の色になる）
 * @property {number} max 種類ごとの上限
 * @property {Readonly<Record<string, number>>} counts 種類ごとの回っている数（攻防の間は `BattleLook.study.counts`）
 * @property {number} gameTime ゲーム内の累積時間（ms。回る角度を決める）
 * @property {ReadonlyArray<import('../anim/studyOrbShow.js').StudyFlightLook>} [flying] 飛んでいる弾（攻防の間だけ。省くと無し）
 * @property {number} [alpha] 弾全体の濃さ（省くと 1）
 * @property {import('../anim/absorbShow.js').AbsorbLook|null} [absorb] 回っている弾が体へ吸い込まれる間の見た目（変身の演出の間だけ。省く・null は道を回る）。回転を止めるため、渡す側は `gameTime` から `absorb.elapsed` を引く
 */

/**
 * 体と一緒に動くずれ。
 * @typedef {{ dx: number, dy: number }} StudyShift
 */

/**
 * 弾の席の「今の」位置を返す（純粋な関数。盤面・攻防・飛ぶ弾の行き先はどれもこれを使う）。
 * 道の上に `種類の数 × 上限` の席を等しい角度で並べ、種類 `k` の `n` 個目の席は
 * `種類の数 × ((n + k × floor(上限 / 種類の数)) mod 上限) + k`。上限が同じなら、弾が増えても前からの弾の席は変わらない。
 * @param {{ x: number, y: number, w: number, h: number }} rect 敵の体の枠（`enemyFigures` の `rect`）
 * @param {{ kinds: ReadonlyArray<string>, max: number, gameTime: number }} study 種類の並び・上限・ゲーム内の累積時間
 * @param {string} kind 種類
 * @param {number} n その種類の何個目か（0 から）
 * @returns {{ x: number, y: number, front: boolean }} 位置と、体より手前か
 */
export function studyOrbSpot(rect, { kinds, max, gameTime }, kind, n) {
  const look = BATTLE_STAGE_LOOKS.studyOrbs;
  const num = kinds.length;
  const k = kinds.indexOf(kind);
  const seat = num * ((n + k * Math.floor(max / num)) % max) + k;
  const angle = Math.PI * 2 * (gameTime / look.periodMs + seat / (num * max));
  const sin = Math.sin(angle);
  return {
    x: rect.x + rect.w / 2 + look.radiusX * Math.cos(angle),
    y: rect.y + rect.h * look.centerRatio + look.radiusY * sin,
    front: sin > 0,
  };
}

/**
 * 弾が体と一緒に動くずれを返す。攻防の間（`figure` あり）は絵が見えなければ描かず、絵のずれに合わせる。
 * 盤面（`figure` が null）は入りで見えない間と HP が 0 の間は描かず、入りのずれに合わせる。
 * @param {{ visible: boolean, dx: number, dy: number }|null} figure 攻防の間の敵の絵の見た目
 * @param {{ visible: boolean, dx: number }|null} entrance 段取りの間の敵の入りの見た目
 * @param {number} hp 敵の HP（盤面の判定だけに使う）
 * @returns {StudyShift|null} ずれ。描かないなら null
 */
export function studyBodyShift(figure, entrance, hp) {
  if (figure !== null) return figure.visible ? { dx: figure.dx, dy: figure.dy } : null;
  if (hp <= 0 || (entrance !== null && !entrance.visible)) return null;
  return { dx: entrance === null ? 0 : entrance.dx, dy: 0 };
}

/**
 * 飛んでいる弾を、体より手前に描く分と奥に描く分に分けて返す。生まれた所から着く席の今の位置へ、直線に `sin(πp)` の弧を足して飛ぶ。
 * 着く席が体の奥のときは、進み具合 `sinkFrom` から手前の分を薄く・奥の分を濃くして体の後ろへ沈ませる。
 * @param {{ x: number, y: number, w: number, h: number }} rect 敵の体の枠
 * @param {StudyDraw} study 弾の値
 * @param {StudyShift} shift 体のずれ（着く先だけに足す。生まれた所は画面の位置のまま）
 * @param {boolean} front 手前に描く分なら true
 * @returns {{ suit: string, x: number, y: number, size: number, alpha: number }[]} 描く玉
 */
function flightOrbs(rect, study, shift, front) {
  const look = BATTLE_STAGE_LOOKS.studyOrbs;
  const orbs = [];
  for (const orb of study.flying ?? []) {
    if (orb.index >= study.max) continue;
    const spot = studyOrbSpot(rect, study, orb.kind, orb.index);
    const sunk = spot.front ? 0 : Math.min(1, Math.max(0, (orb.progress - look.sinkFrom) / look.sinkSpan));
    const alpha = (study.alpha ?? 1) * (front ? 1 - sunk : sunk);
    if (alpha <= 0) continue;
    const p = orb.progress;
    orbs.push({
      suit: orb.kind,
      x: orb.fromX + (spot.x + shift.dx - orb.fromX) * p,
      y: orb.fromY + (spot.y + shift.dy - orb.fromY) * p - look.arcHeight * Math.sin(Math.PI * p),
      size: look.size,
      alpha,
    });
  }
  return orbs;
}

/**
 * 体の手前か奥の一方の弾を描く。回っている弾は `n < min(数, 上限)` の分で、奥のときは飛んでいる弾の沈む分も描く
 * （飛んでいる弾の手前の分は `drawStudyFlights`）。`study.absorb` があるときは、回っている弾を席の位置から見えている体の中央（`visibleBodyCenter`。吸い込みの後の体の光の中心）へ
 * `progress` で直線に動かし、大きさと濃さを掛ける（手前と奥の分け方は席のまま）。`study` が null・絵を持たない敵・`shift` が null なら何も描かない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {string} typeId 敵の種類の識別子
 * @param {StudyDraw|null} study 弾の値
 * @param {StudyShift|null} shift 体のずれ（`studyBodyShift`）
 * @param {boolean} front 手前を描くなら true、奥なら false
 * @returns {void}
 */
export function drawStudyOrbs(ctx, battleLayout, typeId, study, shift, front) {
  if (study === null || shift === null || !Object.prototype.hasOwnProperty.call(battleLayout.enemyFigures, typeId)) return;
  const fig = battleLayout.enemyFigures[typeId];
  const { rect } = fig;
  const size = BATTLE_STAGE_LOOKS.studyOrbs.size;
  const alpha = study.alpha ?? 1;
  const absorb = study.absorb ?? null;
  const sink = absorb === null ? null : visibleBodyCenter(fig);
  const orbs = [];
  for (const kind of study.kinds) {
    for (let n = 0; n < Math.min(study.counts[kind], study.max); n++) {
      const spot = studyOrbSpot(rect, study, kind, n);
      if (spot.front !== front) continue;
      const x = spot.x + shift.dx;
      const y = spot.y + shift.dy;
      if (absorb === null) {
        orbs.push({ suit: kind, x, y, size, alpha });
        continue;
      }
      orbs.push({
        suit: kind,
        x: x + (sink.x - x) * absorb.progress,
        y: y + (sink.y - y) * absorb.progress,
        size: size * absorb.scale,
        alpha: alpha * absorb.alpha,
      });
    }
  }
  if (!front) orbs.push(...flightOrbs(rect, study, shift, false));
  drawReleaseOrbs(ctx, { orbs, formulas: [], labels: [] });
}

/**
 * 飛んでいる弾の、体より手前の分を描く（兵より手前に描く）。`study` が null・絵を持たない敵・`shift` が null なら何も描かない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {string} typeId 敵の種類の識別子
 * @param {StudyDraw|null} study 弾の値
 * @param {StudyShift|null} shift 体のずれ（`studyBodyShift`）
 * @returns {void}
 */
export function drawStudyFlights(ctx, battleLayout, typeId, study, shift) {
  if (study === null || shift === null || !Object.prototype.hasOwnProperty.call(battleLayout.enemyFigures, typeId)) return;
  const { rect } = battleLayout.enemyFigures[typeId];
  drawReleaseOrbs(ctx, { orbs: flightOrbs(rect, study, shift, true), formulas: [], labels: [] });
}
