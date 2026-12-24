/**
 * 責務: 敵のせりふの吹き出し（板・上向きのしっぽ・文）を、渡された見た目の値と配置（enemyLineLayout.js）だけで描く。盤面と攻防で共用する。
 * 状態は持たず変えない。ルール層は import しない。
 */

import { roundRectPath } from './cardView.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 敵のせりふの吹き出しを描く。倍率はしっぽの先を軸にかける。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./enemyLineLayout.js').EnemyLineLayout} lineLayout 吹き出しの配置
 * @param {import('../anim/enemyLineShow.js').EnemyLineLook|null} look 見た目の値（null なら何も描かない）
 * @returns {void}
 */
export function drawEnemyLine(ctx, lineLayout, look) {
  if (look === null) return;
  const { padX, padY, lineH, textSize, radius, tailW, tailH, fill, strokeColor, strokeWidth, textColor } = BATTLE_STAGE_LOOKS.enemyLine;
  const { centerX } = lineLayout;
  const box = lineLayout.boxFor(look.text);
  const half = strokeWidth / 2;
  const tipY = box.y - tailH;
  const tailLeft = centerX - tailW / 2;
  const tailRight = centerX + tailW / 2;
  ctx.save();
  ctx.globalAlpha *= look.alpha;
  ctx.translate(centerX, tipY);
  ctx.scale(look.scale, look.scale);
  ctx.translate(-centerX, -tipY);

  ctx.fillStyle = fill;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = strokeWidth;
  roundRectPath(ctx, box.x + half, box.y + half, box.w - strokeWidth, box.h - strokeWidth, radius - half);
  ctx.fill();
  ctx.stroke();

  // しっぽは板の後に塗って、付け根の縁を隠す
  ctx.beginPath();
  ctx.moveTo(tailLeft, box.y + half);
  ctx.lineTo(centerX, tipY);
  ctx.lineTo(tailRight, box.y + half);
  ctx.lineTo(tailRight, box.y + strokeWidth);
  ctx.lineTo(tailLeft, box.y + strokeWidth);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(tailLeft, box.y + half);
  ctx.lineTo(centerX, tipY);
  ctx.lineTo(tailRight, box.y + half);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${textSize}px sans-serif`;
  ctx.fillStyle = textColor;
  const lines = look.text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], centerX, box.y + padY + lineH * (i + 0.5), box.w - padX * 2);
  }
  ctx.restore();
}
