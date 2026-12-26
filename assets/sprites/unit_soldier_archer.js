/**
 * 責務: 金貨が換わった弓兵の仮の絵（手書きのつなぎのスプライト。白い丸い体・緑の頭巾・弓・矢筒。右向き・原点は足元）。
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
  ctx.stroke();
}

/**
 * 楕円を塗って黒く縁取る。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 中心 x
 * @param {number} y 中心 y
 * @param {number} rx 横の半径
 * @param {number} ry 縦の半径
 * @param {string} fill 塗りの色
 * @param {number} width 縁の太さ
 * @returns {void}
 */
function oval(ctx, x, y, rx, ry, fill, width) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.stroke();
}

export default {
  /** 線の太さを含めた絵の範囲（枠に収める所と焼き付けが読む）。 */
  bounds: { minX: -39, minY: -61, maxX: 36, maxY: 5 },

  /**
   * 弓兵を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    // 矢の羽根と矢筒（体の後ろに斜めに背負う）
    polygon(ctx, [[-31, -38], [-34, -47], [-27, -44], [-24, -38]], '#f2efe6', 2);
    polygon(ctx, [[-26, -40], [-27, -50], [-21, -45], [-20, -40]], '#d13a2f', 2);
    polygon(ctx, [[-33, -38], [-21, -43], [-8, -11], [-20, -6]], '#8a5a30', 3);
    // 体
    oval(ctx, 0, -20, 21, 21, '#ffffff', 4);
    // 目
    oval(ctx, 6, -27, 2.2, 3.2, '#000000', 1);
    oval(ctx, 15, -27, 2.2, 3.2, '#000000', 1);
    // 緑のえり
    polygon(ctx, [[-20, -16], [-6, -12], [8, -12], [20, -18], [17, -7], [2, -2], [-15, -6]], '#2e8b57', 3);
    // 緑の頭巾（先が後ろへ垂れる）
    polygon(ctx, [[-20, -19], [-24, -32], [-36, -44], [-20, -46], [-10, -55], [3, -57], [15, -50], [23, -34], [14, -37], [2, -38], [-8, -32], [-11, -17]], '#2e8b57', 3);
    // 弓の弦
    ctx.beginPath();
    ctx.moveTo(19, -45);
    ctx.lineTo(19, 1);
    ctx.lineWidth = 2;
    ctx.stroke();
    // 弓（黒い縁の上に木の色を重ねる）
    ctx.beginPath();
    ctx.moveTo(19, -45);
    ctx.quadraticCurveTo(40, -22, 19, 1);
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = '#a9743a';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.strokeStyle = '#000000';
    // 弓を持つ手
    oval(ctx, 29, -22, 5, 5, '#ffffff', 2.5);
    ctx.restore();
  },
};
