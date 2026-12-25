/**
 * 責務: 獣使いの束の金貨が替わった剣の精鋭の、鎧を着けた狼の仮の絵（手書きのつなぎのスプライト。狼の兵に鉄の兜・赤い房・金の縁の胸当て。右向き・原点は足元）。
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
  bounds: { minX: -40, minY: -58, maxX: 40.5, maxY: 4 },

  /**
   * 狼の精鋭を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    // 尾（後ろで跳ね上げる）
    polygon(ctx, [[-20, -24], [-30, -31], [-33, -41], [-30, -50], [-38, -42], [-38, -30], [-31, -20], [-22, -15]], '#8a5a30', 3);
    // 奥の脚
    polygon(ctx, [[-15, -16], [-8, -16], [-8, 2], [-14, 2]], '#6a4222', 2.5);
    polygon(ctx, [[8, -16], [15, -16], [16, 2], [10, 2]], '#6a4222', 2.5);
    // 胴
    oval(ctx, -5, -19, 22, 12, '#8a5a30', 3.5);
    // 手前の脚
    polygon(ctx, [[-25, -18], [-16, -18], [-18, -5], [-16, 2], [-24, 2], [-25, -7]], '#8a5a30', 3);
    polygon(ctx, [[1, -16], [10, -16], [9, -3], [12, 2], [2, 2]], '#8a5a30', 3);
    // 奥の耳
    polygon(ctx, [[5, -42], [7, -55], [18, -45]], '#6a4222', 3);
    // 頭と鼻先
    oval(ctx, 17, -33, 14, 13, '#8a5a30', 3.5);
    polygon(ctx, [[23, -39], [37, -33], [36, -27], [24, -22], [20, -29]], '#e6c79a', 2.5);
    oval(ctx, 36, -32, 3, 2.5, '#1a1008', 1);
    // 口の線と牙
    ctx.beginPath();
    ctx.moveTo(35, -27);
    ctx.lineTo(25, -26);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    polygon(ctx, [[29, -26], [33, -26], [31, -21]], '#ffffff', 1);
    // 目
    oval(ctx, 22, -33, 2.5, 2.5, '#1a1008', 1);
    // 金の縁の胸当て
    polygon(ctx, [[2, -29], [13, -23], [26, -22], [23, -12], [13, -6], [2, -13]], '#ffcc33', 2.5);
    polygon(ctx, [[5, -24], [13, -20], [22, -19], [20, -13], [13, -10], [5, -15]], '#aab6c4', 1.5);
    oval(ctx, 13, -15, 2.5, 2.5, '#ffcc33', 1);
    // 鉄の兜と赤い房
    polygon(ctx, [[14, -49], [10, -56], [1, -55], [-3, -47], [4, -49], [7, -43]], '#e02a2a', 2);
    polygon(ctx, [[4, -37], [6, -46], [13, -51], [23, -51], [30, -45], [32, -38], [20, -40]], '#aab6c4', 3);
    polygon(ctx, [[3, -40], [20, -43], [33, -40], [32, -36], [20, -39], [4, -35]], '#ffcc33', 1.5);
    // 兜から出る手前の耳
    polygon(ctx, [[19, -49], [27, -56], [29, -45]], '#8a5a30', 2.5);
    ctx.restore();
  },
};
