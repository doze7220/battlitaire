/**
 * 責務: 魅了（小）の光の弾（奪われた兵から敵へ飛ぶ・敵の後ろの待つ場所へ飛ぶ）と、敵の絵の上の「魅了！」の文字を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。位置は演出の進み具合と配置から求める。
 */

import { drawReleaseOrbs } from './orbView.js';
import { drawCharmFlyingGlow } from './charmView.js';
import { charmAbsorbSpot, charmIdleSpots } from './charmLayout.js';
import { beguileCallText } from './battleText.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 魅了（小）の光の弾を描く。弾ごとに、出発 `fromX`・`fromY` から行き先へ `progress` で直線に補間した位置に、光の縁 → 玉（色はスート）の順で描く。
 * 行き先は、吸い込む弾（`absorbed`）は `charmAbsorbSpot`、待つ弾は `charmIdleSpots(.., look.idle)[gauge][index]`（行き先が見つからない弾は描かない）。
 * 大きさと光の縁は `BATTLE_STAGE_LOOKS.charm` の値を使う。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {string} typeId 魅了（小）をした敵の種類の識別子
 * @param {import('../anim/beguileShow.js').BeguileLook} look 魅了（小）の見た目（`BattleLook.beguile`）
 * @returns {void}
 * @throws {Error} 敵の絵の行がないとき
 */
export function drawBeguileOrbs(ctx, battleLayout, typeId, look) {
  if (look.orbs.length === 0) return;
  const absorbSpot = charmAbsorbSpot(battleLayout, typeId);
  const idleSpots = look.idle === null ? {} : charmIdleSpots(battleLayout, typeId, look.idle);
  const size = BATTLE_STAGE_LOOKS.charm.orbSize;
  /** @type {{suit: string, x: number, y: number, size: number, alpha: number}[]} */
  const orbs = [];
  for (const orb of look.orbs) {
    const spot = orb.absorbed ? absorbSpot : idleSpots[orb.gauge]?.[orb.index];
    if (spot === undefined) continue;
    orbs.push({
      suit: /** @type {string} */ (orb.suit),
      x: orb.fromX + (spot.x - orb.fromX) * orb.progress,
      y: orb.fromY + (spot.y - orb.fromY) * orb.progress,
      size,
      alpha: orb.alpha,
    });
  }
  drawCharmFlyingGlow(ctx, orbs);
  drawReleaseOrbs(ctx, { orbs, formulas: [], labels: [] });
}

/**
 * 敵の絵の上に「魅了！」の文字を描く。位置は敵の体の枠に対する比（`BATTLE_STAGE_LOOKS.beguile.textX`・`textY`）で、中心 y は予告の下端（サブ行動予告エリアの下端。`battleLayout.intentBottom`）から `intentGapY` より上に出さない（予告の枠・サブ行動予告エリアに重ならないため）。字体・色・縁は同じ表の値。
 * 倍率（`call.scale`）は文字の中心を基準に、濃さ（`call.alpha`）は透明度にかける。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {string} typeId 魅了（小）をした敵の種類の識別子
 * @param {{ scale: number, alpha: number }|null} call 文字の倍率と濃さ（`BeguileLook.call`。null なら描かない）
 * @returns {void}
 * @throws {Error} 敵の絵の行がないとき
 */
export function drawBeguileCall(ctx, battleLayout, typeId, call) {
  if (call === null) return;
  if (!Object.prototype.hasOwnProperty.call(battleLayout.enemyFigures, typeId)) {
    throw new Error(`beguileView: 敵の絵の行がありません: ${typeId}`);
  }
  const rect = battleLayout.enemyFigures[typeId].rect;
  const look = BATTLE_STAGE_LOOKS.beguile;
  const text = beguileCallText();
  ctx.save();
  ctx.globalAlpha = call.alpha;
  ctx.translate(
    rect.x + rect.w * look.textX,
    Math.max(rect.y + rect.h * look.textY, battleLayout.intentBottom + look.intentGapY),
  );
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
