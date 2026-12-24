/**
 * 責務: 変身の演出で、受け継いで強くなった量の文字（スートの絵と縁取りの文字の行）を城と敵の体の間に縦に並べて描く。
 * 量は計算せず、状態は変えない。ルール層・anim は実行時に import しない（型の参照だけ）。位置と色は `battleStageLooks.js` の `learnedCall`。
 */

import { learnedPowerText } from './battleText.js';
import { suitLook } from './suitStyle.js';
import { drawSpriteCentered } from './spriteView.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 強くなった量の文字を1行ずつ縦に並べて描く。置き場は元の形態の体の枠の左上からのずれで決める。
 * 倍率（`call.scale`）は行の並び全体の中心を基準に、濃さ（`call.alpha`）は透明度にかける。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {string} fromTypeId 元の形態の敵の種類の識別子（置き場の基準の体の枠を引く）
 * @param {string} toTypeId 次の形態の敵の種類の識別子（敵ごとの表示名を引く）
 * @param {ReadonlyArray<import('../rules/enemyLearned.js').LearnedRow>} rows 強くなった量の行（`result.transform.learned`）
 * @param {import('../anim/absorbShow.js').LearnedCallLook|null} call 文字の倍率と濃さ（null か `rows` が空なら何も描かない）
 * @returns {void}
 */
export function drawLearnedCall(ctx, battleLayout, fromTypeId, toTypeId, rows, call) {
  if (call === null || rows.length === 0) return;
  const { rect } = battleLayout.enemyFigures[fromTypeId];
  const look = BATTLE_STAGE_LOOKS.learnedCall;
  const textDx = look.iconSize + look.gap;
  const halfW = (textDx + look.maxW) / 2;
  const halfH = (look.pitch * (rows.length - 1)) / 2;
  ctx.save();
  ctx.globalAlpha *= call.alpha;
  ctx.translate(rect.x + look.dx + halfW, rect.y + look.dy + halfH);
  ctx.scale(call.scale, call.scale);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = look.font;
  ctx.lineJoin = 'round';
  ctx.lineWidth = look.strokeWidth;
  ctx.strokeStyle = look.strokeColor;
  ctx.fillStyle = look.color;
  rows.forEach((row, i) => {
    const y = i * look.pitch - halfH;
    const { sprite } = suitLook(row.kind);
    if (sprite !== null) drawSpriteCentered(ctx, sprite, look.iconSize / 2 - halfW, y, look.iconSize);
    const text = learnedPowerText(row, toTypeId);
    ctx.strokeText(text, textDx - halfW, y, look.maxW);
    ctx.fillText(text, textDx - halfW, y, look.maxW);
  });
  ctx.restore();
}
