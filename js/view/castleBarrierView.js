/**
 * 責務: 城の結界の印（城を包む破線の縁の淡い楕円と、その上の結界の量の数字）を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。楕円の大きさは配置の値（守りのドームと同じ `BattleLayout.castleGuard`）を読むだけで、ここで求め直さない。
 */

import { heroLook } from './heroStyle.js';
import { drawShieldCount } from './shieldCountView.js';

/** 結界の塗りの濃さ（0〜1。試遊で決め直す初期値）。 */
const BARRIER_FILL_ALPHA = 0.12;
/** 結界の縁の濃さ（0〜1。試遊で決め直す初期値）。 */
const BARRIER_EDGE_ALPHA = 0.9;
/** 結界の縁の太さ（px。試遊で決め直す初期値）。 */
const BARRIER_EDGE_WIDTH = 3;
/** 結界の縁の破線（線の長さ・空きの長さ。px。試遊で決め直す初期値）。 */
const BARRIER_EDGE_DASH = Object.freeze([10, 6]);
/** 数字の右端の、楕円の中心からの横のずれ（px。試遊で決め直す初期値）。 */
const BARRIER_COUNT_DX = 14;
/** 数字の中心の、楕円の頂からの上のずれ（px。試遊で決め直す初期値）。 */
const BARRIER_COUNT_GAP = 18;

/** 英雄の結界がない（城のシールドだけ）ときの結界の色（試遊で決め直す初期値）。 */
const CASTLE_SHIELD_COLOR = '#8fd3ff';

/**
 * 城の結界の印を描く。守りのドームと同じ楕円の上半分を結界師の玉の色（英雄がいなければ城のシールドの色）で淡く塗って破線の縁を引き、楕円の頂の上に結界の量の数字を描く。
 * 量が 0 以下か null なら何も描かない（受け止めで量が尽きると消える）。引数は書き換えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ cx: number, baseY: number, rx: number, ry: number }} dome 結界の楕円（`BattleLayout.castleGuard`）
 * @param {{ heroId: string|null, amount: number }|null} barrier 城の結界（`game.castleBarrier()` か演出の見た目の値 `look.castleBarrier`。null か量が 0 以下なら何も描かない）
 * @returns {void}
 */
export function drawCastleBarrier(ctx, dome, barrier) {
  if (barrier === null || !(barrier.amount > 0)) return;
  const color = barrier.heroId === null ? CASTLE_SHIELD_COLOR : heroLook(barrier.heroId).orbColor;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(dome.cx, dome.baseY, dome.rx, dome.ry, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.globalAlpha = BARRIER_FILL_ALPHA;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = BARRIER_EDGE_ALPHA;
  ctx.strokeStyle = color;
  ctx.lineWidth = BARRIER_EDGE_WIDTH;
  ctx.setLineDash(BARRIER_EDGE_DASH);
  ctx.stroke();
  ctx.restore();
  drawShieldCount(ctx, { x: dome.cx + BARRIER_COUNT_DX, y: dome.baseY - dome.ry - BARRIER_COUNT_GAP }, barrier.amount);
}
