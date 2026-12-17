/**
 * 責務: 城が倒れずに残ったときの「不屈！」の文字を、城の絵の上に描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。位置は城の絵の原点と見え方の値から求める。
 */

import { endureCallText } from './battleText.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 城の絵の上に「不屈！」の文字を縁取りで描く。位置は城の絵の原点（`battleLayout.castlePlace`）から `BATTLE_STAGE_LOOKS.endure` の `offsetX`・`offsetY` だけずらした所で、字体・色・縁は同じ表の値。
 * 倍率（`call.scale`）は文字の中心を基準に、濃さ（`call.alpha`）は透明度にかける。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {{ scale: number, alpha: number }|null} call 文字の倍率と濃さ（`BattleLook.endure`。null なら描かない）
 * @returns {void}
 */
export function drawEndureCall(ctx, battleLayout, call) {
  if (call === null) return;
  const look = BATTLE_STAGE_LOOKS.endure;
  const place = battleLayout.castlePlace;
  const text = endureCallText();
  ctx.save();
  ctx.globalAlpha = call.alpha;
  ctx.translate(place.x + look.offsetX, place.y + look.offsetY);
  ctx.scale(call.scale, call.scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = look.font;
  ctx.lineJoin = 'round';
  ctx.lineWidth = look.strokeWidth;
  ctx.strokeStyle = look.strokeColor;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = look.color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
