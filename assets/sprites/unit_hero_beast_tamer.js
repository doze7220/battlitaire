/**
 * 責務: 獣使いの体の仮の絵（手書きのつなぎのスプライト。獣の耳の付いた茶色の毛皮のフードと肩掛け・手に持つ角笛。右向き・原点は足元）。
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
  bounds: { minX: -34, minY: -68, maxX: 49, maxY: 5 },

  /**
   * 獣使いを描く。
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
    // 毛皮の肩掛け（裾はぎざぎざ）
    polygon(ctx, [[-23, -24], [-31, -10], [-24, -11], [-26, 1], [-17, -5], [-14, 3], [-8, -8], [-2, -5], [-4, -20]], '#8a5a30', 3);
    // 耳
    polygon(ctx, [[-21, -44], [-20, -66], [-4, -52]], '#8a5a30', 3);
    polygon(ctx, [[-17, -49], [-17, -59], [-10, -52]], '#e6c79a', 1);
    polygon(ctx, [[6, -52], [21, -66], [23, -43]], '#8a5a30', 3);
    polygon(ctx, [[12, -52], [18, -59], [19, -49]], '#e6c79a', 1);
    // 毛皮のフード（額の縁はぎざぎざ）
    polygon(ctx, [[-25, -20], [-25, -38], [-17, -51], [-6, -56], [8, -56], [19, -50], [25, -37], [20, -34], [14, -39], [9, -33], [3, -40], [-3, -34], [-9, -39], [-16, -26]], '#8a5a30', 3);
    // 角笛（先が広がる曲がった角）
    polygon(ctx, [[18, -15], [25, -21], [32, -25], [37, -34], [39, -44], [47, -39], [45, -26], [38, -16], [28, -11]], '#f3e3bd', 3);
    polygon(ctx, [[39, -44], [47, -39], [45, -34], [38, -39]], '#c9952e', 2);
    polygon(ctx, [[28, -23], [34, -15], [30, -12], [25, -20]], '#c9952e', 1.5);
    // 角笛を持つ手
    oval(ctx, 23, -15, 6, 6, '#ffffff', 3);
    ctx.restore();
  },
};
