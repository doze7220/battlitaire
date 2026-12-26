/**
 * 責務: 傭兵団長の体の仮の絵（手書きのつなぎのスプライト。赤い羽根の付いた鉄の兜・赤いえり巻き・肩に担いだ大剣・腰の金貨の袋。右向き・原点は足元）。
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
  bounds: { minX: -45, minY: -78, maxX: 32, maxY: 6 },

  /**
   * 傭兵団長を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    // 肩に担いだ大剣の刃（体の後ろを通り、左上に出る）
    polygon(ctx, [[10, -21], [-34, -65], [-43, -66], [-42, -57], [2, -13]], '#c9d0d8', 3);
    // 体（外の縁が半径 24）
    oval(ctx, 0, -20, 22, 22, '#ffffff', 4);
    // 目
    oval(ctx, 6, -29, 2.2, 3.2, '#000000', 1);
    oval(ctx, 15, -29, 2.2, 3.2, '#000000', 1);
    // 赤いえり巻きと、後ろに垂れる端
    polygon(ctx, [[-19, -24], [-29, -13], [-25, -7], [-18, -11], [-13, -18]], '#b3261e', 3);
    polygon(ctx, [[-22, -23], [-6, -19], [8, -18], [22, -23], [21, -14], [8, -9], [-6, -10], [-21, -15]], '#d13a2f', 3);
    // 赤い羽根（兜の後ろへなびく）
    polygon(ctx, [[-1, -61], [-6, -71], [-17, -76], [-30, -72], [-37, -63], [-27, -66], [-19, -65], [-10, -59]], '#d13a2f', 3);
    // 鉄の兜
    polygon(ctx, [[-23, -36], [-20, -51], [-11, -60], [0, -63], [11, -60], [20, -51], [23, -37], [17, -38], [0, -39], [-16, -38]], '#8b95a3', 3);
    polygon(ctx, [[-4, -66], [4, -66], [5, -60], [-5, -60]], '#5f6875', 2);
    // 腰の金貨の袋
    polygon(ctx, [[-17, -14], [-10, -14], [-8, -9], [-4, -4], [-6, 2], [-13, 4], [-21, 2], [-23, -4], [-19, -9]], '#a9743a', 3);
    oval(ctx, -13.5, -3, 4, 4, '#ffd84a', 2);
    // 大剣の鍔・握り・柄頭と、握る手
    polygon(ctx, [[10, -22], [14, -18], [6, -8], [2, -12]], '#5f6875', 3);
    polygon(ctx, [[11, -15], [25, -6], [22, -2], [8, -11]], '#8b5a2b', 2);
    oval(ctx, 26, -3, 3.5, 3.5, '#ffd84a', 2);
    oval(ctx, 19, -9, 6, 6, '#ffffff', 3);
    ctx.restore();
  },
};
