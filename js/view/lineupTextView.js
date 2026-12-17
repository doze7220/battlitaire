/**
 * 責務: 始まりの場面の文字を1つ描く（フォント・そろえ・色・縁・最大の幅は引数で決まる）。
 * 状態は変えず、`ctx` の状態は戻す。
 */
import { LINEUP_INTRO_LOOK } from './lineupIntroLayout.js';

/**
 * 始まりの場面の文字を描く（`ctx` の状態は戻す）。縁取りは `strokeWidth` が 0 より大きいときだけ（縁 → 中身の順）。
 * 縁の色は `LINEUP_INTRO_LOOK.textStroke`、角は丸。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} text 文字
 * @param {number} x 基準の x
 * @param {number} y 中心の y
 * @param {{ font: string, color: string }} style フォントと色
 * @param {CanvasTextAlign} align 横の揃え
 * @param {number} strokeWidth 縁の太さ（0 で縁なし）
 * @param {number} [maxWidth] 最大の幅（省略で制限なし）
 * @returns {void}
 */
export function drawLineupText(ctx, text, x, y, style, align, strokeWidth, maxWidth) {
  ctx.save();
  ctx.font = style.font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (strokeWidth > 0) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = LINEUP_INTRO_LOOK.textStroke;
    if (maxWidth === undefined) ctx.strokeText(text, x, y);
    else ctx.strokeText(text, x, y, maxWidth);
  }
  ctx.fillStyle = style.color;
  if (maxWidth === undefined) ctx.fillText(text, x, y);
  else ctx.fillText(text, x, y, maxWidth);
  ctx.restore();
}
