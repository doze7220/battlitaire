/**
 * 責務: 城の守りの印（城を包む淡い光のドーム）を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。ドームの大きさは配置の値を読むだけで、ここで求め直さない。
 */

import { heroLook } from './heroStyle.js';

/** ドームの塗りの濃さ（0〜1。試遊で決め直す初期値）。 */
const GUARD_FILL_ALPHA = 0.22;
/** ドームの縁の濃さ（0〜1。試遊で決め直す初期値）。 */
const GUARD_EDGE_ALPHA = 0.8;
/** ドームの縁の太さ（px。試遊で決め直す初期値）。 */
const GUARD_EDGE_WIDTH = 4;

/**
 * 城の守りの印を描く。配置のドームの楕円の上半分を、守った英雄の玉の色で淡く塗り、縁を引く。
 * 防いだ段の敵の攻撃が止まる位置（`TroopLayout.guardHitX`）と同じ楕円を読む。引数は書き換えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ cx: number, baseY: number, rx: number, ry: number }} dome 守りのドームの楕円（`BattleLayout.castleGuard`）
 * @param {{ heroId: string }|null} guard 城の守り（`game.castleGuard()` か演出の見た目の値。null なら何も描かない）
 * @returns {void}
 */
export function drawCastleGuard(ctx, dome, guard) {
  if (guard === null) return;
  const color = heroLook(guard.heroId).orbColor;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(dome.cx, dome.baseY, dome.rx, dome.ry, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.globalAlpha = GUARD_FILL_ALPHA;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = GUARD_EDGE_ALPHA;
  ctx.strokeStyle = color;
  ctx.lineWidth = GUARD_EDGE_WIDTH;
  ctx.stroke();
  ctx.restore();
}
