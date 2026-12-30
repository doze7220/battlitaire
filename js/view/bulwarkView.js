/**
 * 責務: 先頭で受け止める勇者の上の、受け止めた量の呼びの文字（「受け止め 25」）を描く。
 * 状態は変えず、量を数え直さない。ルール層・anim は実行時に import しない。位置は兵の配置と渡された足元の y、見え方の値から求める。
 */

import { bulwarkTakenText } from './battleText.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 勇者の上に受け止めた量を縁取りの文字で描く。
 * 文字の下端の中央は、x が立つ所（`troops.bulwarkX`）、y が足元（`call.footY`）から体の大きさと強さの数字（`heroPowerLabel`）の分、さらに見え方の `gap` だけ上の所。
 * 倍率（`call.scale`）はその下端を基準に（強さの数字に重ならないよう上へ大きくなる）、濃さ（`call.alpha`）は透明度にかける。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {{ total: number, scale: number, alpha: number, footY: number }|null} call 受け止めた量の呼び（`BattleLook.bulwark`。null なら描かない）
 * @returns {void}
 */
export function drawBulwarkCall(ctx, battleLayout, call) {
  if (call === null) return;
  const look = BATTLE_STAGE_LOOKS.bulwarkCall;
  const label = BATTLE_STAGE_LOOKS.heroPowerLabel;
  const { bulwarkX, size } = battleLayout.troops;
  const text = bulwarkTakenText(call.total);
  ctx.save();
  ctx.globalAlpha = call.alpha;
  ctx.translate(bulwarkX, call.footY - size - label.gap - label.size - look.gap);
  ctx.scale(call.scale, call.scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.font = look.font;
  ctx.lineJoin = 'round';
  ctx.lineWidth = look.strokeWidth;
  ctx.strokeStyle = look.strokeColor;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = look.color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
