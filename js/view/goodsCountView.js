/**
 * 責務: 金貨が換わった物（弓兵・罠）の数の数字と、その上の増減の印（「+N」「−N」）を描く。
 * 状態は変えず、何も import しない。数字の位置・見え方・そろえる向き・値は受けた物を使い、ここで決めない。
 */

/**
 * 増減の印（数の数字の上に出す「+N」「−N」）。
 * @typedef {Object} GoodsMark
 * @property {number} amount 増減の数（正は「+N」、負は「−N」。0 は渡さない）
 * @property {number} rise 出た位置からの持ち上がり（px。上が正）
 * @property {number} alpha 濃さ（0〜1）
 */

/**
 * 数字と印の見え方の値（`BATTLE_STAGE_LOOKS.castle.bowmen`・`castle.traps` のうち、ここで読む項目）。
 * @typedef {Object} GoodsCountStyle
 * @property {number} labelSize 数字の大きさ（px）
 * @property {string} labelColor 数字の色
 * @property {number} markSize 印の大きさ（px）
 * @property {number} markGap 印と数字の間（px）
 * @property {string} gainColor 「+N」の色
 * @property {string} lossColor 「−N」の色
 * @property {string} stroke 縁の色
 * @property {number} strokeWidth 縁の太さ（px）
 */

/**
 * 数字の文字を、縁取りつきで描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<GoodsCountStyle>} style 見え方の値
 * @param {string} text 文字
 * @param {number} x そろえる点の x
 * @param {number} centerY 中心の y
 * @param {number} size 文字の大きさ（px）
 * @param {string} color 文字の色
 * @returns {void}
 */
function drawNumber(ctx, style, text, x, centerY, size, color) {
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = style.strokeWidth;
  ctx.strokeStyle = style.stroke;
  ctx.fillStyle = color;
  ctx.strokeText(text, x, centerY);
  ctx.fillText(text, x, centerY);
}

/**
 * 数の数字（0 なら出さない）、増減の印の順に描く。引数は書き換えない。印は数字の上に同じそろえ方で重ね、`rise` だけ持ち上げる。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<{ x: number, y: number }>} label 数字のそろえる点（x）と中心の高さ（y）
 * @param {'right'|'center'} align `label.x` にそろえる所（右端・中央）
 * @param {Readonly<GoodsCountStyle>} style 見え方の値
 * @param {number} count 数字に出す数
 * @param {ReadonlyArray<Readonly<GoodsMark>>} marks 増減の印の並び
 * @returns {void}
 */
export function drawGoodsCount(ctx, label, align, style, count, marks) {
  const { x, y } = label;
  ctx.save();
  ctx.textAlign = align;
  if (count > 0) drawNumber(ctx, style, String(count), x, y, style.labelSize, style.labelColor);
  for (const mark of marks) {
    ctx.save();
    ctx.globalAlpha = mark.alpha;
    const text = mark.amount > 0 ? `+${mark.amount}` : `−${-mark.amount}`;
    drawNumber(ctx, style, text, x, y - (style.labelSize + style.markSize) / 2 - style.markGap - mark.rise, style.markSize, mark.amount > 0 ? style.gainColor : style.lossColor);
    ctx.restore();
  }
  ctx.restore();
}
