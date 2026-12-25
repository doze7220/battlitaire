/**
 * 責務: ドワーフの体の仮の絵（手書きのつなぎのスプライト。飾りの少ない鉄の丸い兜・胸まで届く赤茶の大きいひげ・つるはし。右向き・原点は足元）。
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
  bounds: { minX: -28, minY: -68, maxX: 52, maxY: 5 },

  /**
   * ドワーフを描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    // 体（外の縁が半径 24）
    oval(ctx, 0, -20, 22, 22, '#ffffff', 4);
    // つるはしの柄
    polygon(ctx, [[27, -56], [33, -56], [33, 2], [27, 2]], '#8b5a2b', 2);
    // つるはしの頭（両端がとがる鉄）
    polygon(ctx, [[10, -48], [19, -61], [30, -66], [41, -61], [50, -48], [39, -55], [30, -57], [21, -55]], '#8b95a3', 3);
    // 大きいひげ（胸まで届く）
    polygon(ctx, [[-19, -30], [-8, -27], [4, -31], [16, -27], [24, -32], [24, -18], [20, -8], [14, -10], [9, 2], [3, -5], [-3, 1], [-8, -10], [-15, -9], [-20, -19]], '#b4481c', 3);
    // 口ひげと鼻
    polygon(ctx, [[-6, -26], [4, -31], [8, -31], [20, -25], [12, -22], [6, -25], [1, -21]], '#d0642c', 2);
    oval(ctx, 8, -31, 5, 4.5, '#f0b890', 2);
    // 鉄の丸い兜
    polygon(ctx, [[-23, -41], [-20, -53], [-11, -61], [0, -64], [11, -61], [20, -53], [23, -41]], '#8b95a3', 3);
    polygon(ctx, [[-26, -44], [26, -44], [26, -38.5], [-26, -38.5]], '#5f6875', 3);
    // つるはしを持つ手
    oval(ctx, 30, -17, 6, 6, '#ffffff', 3);
    ctx.restore();
  },
};
