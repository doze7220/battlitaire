/**
 * 責務: 行き先が変わった兵の小さいゴーレムの仮の絵（手書きのつなぎのスプライト。赤茶の四角い体・大きい拳・青く光る目と胸の印。右向き・原点は足元）。
 * 本絵ができたら、同じファイル名で差し替える。何も import しない。
 */

/**
 * 多角形を塗って黒く縁取る。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {ReadonlyArray<ReadonlyArray<number>>} points 頂点（[x, y]）の並び
 * @param {string} fill 塗りの色
 * @param {number} width 縁の太さ
 * @returns {void}
 */
function polygon(ctx, points, fill, width) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.strokeStyle = '#000000';
  ctx.stroke();
}

/**
 * 青い光（薄い円の光と、中の明るい四角）を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 中心 x
 * @param {number} y 中心 y
 * @param {number} half 明るい四角の半分の辺
 * @returns {void}
 */
function glow(ctx, x, y, half) {
  ctx.save();
  ctx.globalAlpha *= 0.4;
  ctx.beginPath();
  ctx.arc(x, y, half * 2, 0, Math.PI * 2);
  ctx.fillStyle = '#33c6ff';
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#9af0ff';
  ctx.fillRect(x - half, y - half, half * 2, half * 2);
}

export default {
  /** 線の太さを含めた絵の範囲（枠に収める所と焼き付けが読む）。 */
  bounds: { minX: -32.5, minY: -55.5, maxX: 37.5, maxY: 3.5 },

  /**
   * ゴーレムの兵を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // 奥の拳
    polygon(ctx, [[-31, -24], [-19, -26], [-14, -18], [-17, -8], [-28, -7], [-31, -13]], '#7a3a20', 3);
    // 足
    polygon(ctx, [[-17, -8], [-4, -8], [-3, 2], [-18, 2]], '#7a3a20', 3);
    polygon(ctx, [[4, -8], [17, -8], [18, 2], [3, 2]], '#7a3a20', 3);
    // 胴（四角い）
    polygon(ctx, [[-20, -40], [20, -40], [21, -7], [-21, -7]], '#a9522c', 4);
    // 頭（四角い。前寄り）
    polygon(ctx, [[-9, -54], [16, -54], [17, -37], [-10, -37]], '#bf6a3c', 3);
    // 青く光る目
    glow(ctx, 2, -46, 2.5);
    glow(ctx, 11, -46, 2.5);
    // 青く光る胸の印（ひし形）
    ctx.save();
    ctx.globalAlpha *= 0.4;
    ctx.beginPath();
    ctx.arc(1, -23, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#33c6ff';
    ctx.fill();
    ctx.restore();
    polygon(ctx, [[1, -31], [8, -23], [1, -15], [-6, -23]], '#6fe0ff', 2);
    // 前の大きい拳
    polygon(ctx, [[18, -26], [30, -28], [36, -20], [36, -9], [29, -4], [18, -6], [14, -15]], '#8f4526', 3);
    // 拳の指の筋
    ctx.beginPath();
    ctx.moveTo(29, -19);
    ctx.lineTo(36, -19);
    ctx.moveTo(29, -12);
    ctx.lineTo(36, -12);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
    ctx.restore();
  },
};
