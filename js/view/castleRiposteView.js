/**
 * 責務: 返す印（城のそばの、英雄の玉の色の小さい丸と返る矢印）を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。位置は配置の点を読むだけで、ここで求め直さない。
 */

import { heroLook } from './heroStyle.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 返す印を描く。返しの英雄の玉の色の丸に縁を引き、中に、右（敵の側）から来て折り返し右へ戻る矢印を描く。引数は書き換えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number }} center 丸の中心（`BattleLayout.castleRiposte`）
 * @param {{ heroId: string }|null} riposte 返し（`game.castleRiposte()` か演出の見た目の値。null なら何も描かない）
 * @returns {void}
 */
export function drawCastleRiposte(ctx, center, riposte) {
  if (riposte === null) return;
  const look = BATTLE_STAGE_LOOKS.castleRiposte;
  const { x, y } = center;
  const r = look.radius;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = heroLook(riposte.heroId).orbColor;
  ctx.fill();
  ctx.lineWidth = look.rimWidth;
  ctx.strokeStyle = look.rimColor;
  ctx.stroke();
  // 返る矢印の軸（上を左へ進み、半円で折り返して下を右へ戻る）
  ctx.beginPath();
  ctx.moveTo(x + r * 0.5, y - r * 0.4);
  ctx.lineTo(x - r * 0.15, y - r * 0.4);
  ctx.arc(x - r * 0.15, y, r * 0.4, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(x + r * 0.25, y + r * 0.4);
  ctx.lineCap = 'round';
  ctx.lineWidth = look.arrowWidth;
  ctx.strokeStyle = look.arrowColor;
  ctx.stroke();
  // 矢じり（右向き）
  ctx.beginPath();
  ctx.moveTo(x + r * 0.72, y + r * 0.4);
  ctx.lineTo(x + r * 0.2, y + r * 0.08);
  ctx.lineTo(x + r * 0.2, y + r * 0.72);
  ctx.closePath();
  ctx.fillStyle = look.arrowColor;
  ctx.fill();
  ctx.restore();
}
