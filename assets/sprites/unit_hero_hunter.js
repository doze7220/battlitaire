/**
 * 責務: 狩人の体の仮の絵（手書きのつなぎのスプライト。白い羽根の付いた緑のつば付き帽子・革の胴着・長い弓・背中の矢筒。右向き・原点は足元）。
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
  bounds: { minX: -42, minY: -80, maxX: 42, maxY: 6 },

  /**
   * 狩人を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    // 背中の矢筒から出る矢の羽根（3本）
    polygon(ctx, [[-33, -46], [-39, -57], [-31, -54], [-27, -46]], '#f2efe6', 2);
    polygon(ctx, [[-27, -47], [-29, -60], [-22, -54], [-21, -46]], '#f2efe6', 2);
    polygon(ctx, [[-37, -40], [-40, -49], [-33, -47], [-30, -41]], '#f2efe6', 2);
    // 矢筒（体の後ろに斜めに背負う）
    polygon(ctx, [[-38, -43], [-22, -49], [-8, -11], [-23, -5]], '#8a5a30', 3);
    // 体（外の縁が半径 24）
    oval(ctx, 0, -20, 22, 22, '#ffffff', 4);
    // 目
    oval(ctx, 6, -28, 2.2, 3.2, '#000000', 1);
    oval(ctx, 15, -28, 2.2, 3.2, '#000000', 1);
    // 革の胴着と帯
    polygon(ctx, [[-22, -23], [-9, -18], [2, -9], [13, -18], [22, -24], [20, -9], [12, -1], [-12, -1], [-20, -9]], '#a9743a', 3);
    polygon(ctx, [[-20, -10], [20, -10], [17, -5], [-17, -5]], '#5a3a1e', 2);
    // 帽子の羽根（後ろへ高く立つ）
    polygon(ctx, [[-8, -52], [-15, -67], [-25, -76], [-39, -77], [-33, -71], [-36, -68], [-29, -66], [-31, -62], [-19, -59], [-13, -50]], '#f2efe6', 3);
    // 緑の羽根帽子（先が前へとがる）
    polygon(ctx, [[-19, -42], [-17, -54], [-9, -62], [2, -63], [13, -55], [23, -45], [33, -37], [16, -39]], '#2e8b57', 3);
    // 帽子のつば
    polygon(ctx, [[-27, -38], [-18, -46], [0, -43], [18, -41], [34, -37], [20, -34], [0, -36], [-18, -35]], '#1f6b41', 3);
    // 弓の弦
    ctx.beginPath();
    ctx.moveTo(21, -50);
    ctx.lineTo(21, 2);
    ctx.lineWidth = 2;
    ctx.stroke();
    // 長い弓（黒い縁の上に木の色を重ねる）
    ctx.beginPath();
    ctx.moveTo(21, -50);
    ctx.quadraticCurveTo(48, -24, 21, 2);
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = '#a9743a';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#000000';
    // 弓を持つ手
    oval(ctx, 34, -24, 5.5, 5.5, '#ffffff', 3);
    ctx.restore();
  },
};
