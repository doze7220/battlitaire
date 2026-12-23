/**
 * 責務: 敵の絵のそばの呼びの文字（デス詠唱の「中断！」とメテオの「不発！」）を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。位置は敵の体の枠と見え方の値から求める。
 */

import { chantBreakCallText, meteorMisfireCallText } from './battleText.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 敵の絵のそばに呼びの文字を縁取りで描く。位置は敵の体の枠に対する比（`BATTLE_STAGE_LOOKS.chantBreak.textX`・`textY`）で、中心 y は予告の下端（サブ行動予告エリアの下端。`battleLayout.intentBottom`）から `intentGapY` より上に出さない（予告の枠・サブ行動予告エリアに重ならないため）。字体・色・縁は同じ表の値。
 * 倍率（`call.scale`）は文字の中心を基準に、濃さ（`call.alpha`）は透明度にかける。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {string} typeId 呼びの文字を出す敵の種類の識別子
 * @param {{ scale: number, alpha: number }|null} call 文字の倍率と濃さ（`ChantCallLook`。null なら描かない）
 * @param {string} text 呼びの文字
 * @returns {void}
 * @throws {Error} 敵の絵の行がないとき
 */
function drawEnemyCall(ctx, battleLayout, typeId, call, text) {
  if (call === null) return;
  if (!Object.prototype.hasOwnProperty.call(battleLayout.enemyFigures, typeId)) {
    throw new Error(`chantView: 敵の絵の行がありません: ${typeId}`);
  }
  const rect = battleLayout.enemyFigures[typeId].rect;
  const look = BATTLE_STAGE_LOOKS.chantBreak;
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

/**
 * 敵の絵のそばにデス詠唱の「中断！」の文字を描く（描き方は `drawEnemyCall`）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {string} typeId デス詠唱をした敵の種類の識別子
 * @param {{ scale: number, alpha: number }|null} call 文字の倍率と濃さ（`BattleLook.chant.call`。null なら描かない）
 * @returns {void}
 * @throws {Error} 敵の絵の行がないとき
 */
export function drawChantCall(ctx, battleLayout, typeId, call) {
  drawEnemyCall(ctx, battleLayout, typeId, call, chantBreakCallText());
}

/**
 * 敵の絵のそばにメテオの「不発！」の文字を描く（描き方は `drawEnemyCall`。位置・字体・色は「中断！」と同じ）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {string} typeId メテオが不発になった敵の種類の識別子
 * @param {{ scale: number, alpha: number }|null} call 文字の倍率と濃さ（`BattleLook.misfireCall`。null なら描かない）
 * @returns {void}
 * @throws {Error} 敵の絵の行がないとき
 */
export function drawMisfireCall(ctx, battleLayout, typeId, call) {
  drawEnemyCall(ctx, battleLayout, typeId, call, meteorMisfireCallText());
}
