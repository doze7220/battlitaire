/**
 * メテオの岩（放射グラデーションの岩・外の光・尾）を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。位置と濃さは演出の見た目の値、大きさと色は `BATTLE_STAGE_LOOKS.meteor` から求める。
 */

import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 放射グラデーションで丸を1つ塗る。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 中心の x
 * @param {number} y 中心の y
 * @param {number} radius 半径（px）
 * @param {ReadonlyArray<readonly [number, string]>} stops 色の区切り（位置 0〜1 と色。中心が 0）
 * @returns {void}
 */
function fillRadial(ctx, x, y, radius, stops) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * 進んでいる岩の尾を描く。岩の幅から後ろへ細くなる三角で、先へ行くほど透ける。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('../anim/meteorFallShow.js').MeteorLook} meteor 見た目の値
 * @returns {void}
 */
function drawTail(ctx, meteor) {
  const look = BATTLE_STAGE_LOOKS.meteor;
  const tipX = meteor.x + meteor.backX * look.tailLength;
  const tipY = meteor.y + meteor.backY * look.tailLength;
  const sideX = -meteor.backY * look.radius;
  const sideY = meteor.backX * look.radius;
  const gradient = ctx.createLinearGradient(meteor.x, meteor.y, tipX, tipY);
  gradient.addColorStop(0, look.tailColor);
  gradient.addColorStop(1, look.tailEndColor);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(meteor.x + sideX, meteor.y + sideY);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(meteor.x - sideX, meteor.y - sideY);
  ctx.closePath();
  ctx.fill();
}

/**
 * メテオの岩を、尾・外の光・岩の順に重ねて描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('../anim/meteorFallShow.js').MeteorLook|null} meteor 見た目の値（`BattleLook.meteor`。null なら描かない）
 * @returns {void}
 */
export function drawMeteor(ctx, meteor) {
  if (meteor === null) return;
  const look = BATTLE_STAGE_LOOKS.meteor;
  ctx.save();
  ctx.globalAlpha = meteor.alpha;
  if (meteor.moving) drawTail(ctx, meteor);
  fillRadial(ctx, meteor.x, meteor.y, look.glowRadius * meteor.scale, [
    [0, look.glowColor],
    [1, look.glowEdgeColor],
  ]);
  fillRadial(ctx, meteor.x, meteor.y, look.radius * meteor.scale, [
    [0, look.coreColor],
    [look.midStop, look.midColor],
    [1, look.rimColor],
  ]);
  ctx.restore();
}
