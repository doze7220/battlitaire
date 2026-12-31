/** 責務: 地図の画面の文字を1つ描く（フォント・色・縁は引数の見え方で決まる）。状態は変えず、`ctx` の状態は戻す。 */

/**
 * 文字の見え方（`stroke` があれば縁を先に描く）。
 * @typedef {{ font: string, color: string, stroke?: string, strokeWidth?: number }} MapTextStyle
 */

/**
 * 文字を描く。y は文字の中心。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} text 文字
 * @param {number} x 基準の x
 * @param {number} y 中心の y
 * @param {Readonly<MapTextStyle>} style 見え方
 * @param {CanvasTextAlign} [align] 横の揃え
 * @param {number} [maxWidth] 最大の幅（省くと制限なし）
 * @returns {void}
 */
export function drawMapText(ctx, text, x, y, style, align = 'center', maxWidth = Infinity) {
  ctx.save();
  ctx.font = style.font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const width = Math.min(maxWidth, ctx.measureText(text).width);
  if (style.stroke !== undefined) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = style.strokeWidth;
    ctx.strokeStyle = style.stroke;
    ctx.strokeText(text, x, y, width);
  }
  ctx.fillStyle = style.color;
  ctx.fillText(text, x, y, width);
  ctx.restore();
}
