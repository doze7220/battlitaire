/**
 * 責務: 暗殺者の体の仮の絵（手書きのつなぎのスプライト。濃い灰青の頭巾と口布・なびく短い布・逆手の短剣2本。右向き・原点は足元）。
 * 本絵ができたら、同じファイル名で差し替える。何も import しない。
 */

/**
 * 多角形を塗って縁取る。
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
 * 円を塗って縁取る。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 中心の x
 * @param {number} y 中心の y
 * @param {number} r 半径
 * @param {string} fill 塗りの色
 * @param {number} width 縁の太さ
 * @returns {void}
 */
function circle(ctx, x, y, r, fill, width) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.stroke();
}

export default {
  /** 線の太さを含めた絵の範囲（枠に収める所と焼き付けが読む）。 */
  bounds: { minX: -46, minY: -59, maxX: 40, maxY: 6 },

  /**
   * 暗殺者を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    // なびく短い布（首の後ろ）
    polygon(ctx, [[-14, -22], [-30, -32], [-45, -30], [-36, -23], [-44, -16], [-26, -17], [-14, -12]], '#2c3650', 2);
    // 体（外の縁が半径 24）
    circle(ctx, 0, -20, 22, '#ffffff', 4);
    // 頭巾（とがった先が後ろに垂れる）
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.quadraticCurveTo(-22, -50, 0, -53);
    ctx.quadraticCurveTo(20, -52, 23, -30);
    ctx.lineTo(12, -34);
    ctx.quadraticCurveTo(-4, -38, -10, -28);
    ctx.lineTo(-14, -20);
    ctx.lineTo(-32, -44);
    ctx.lineTo(-22, -40);
    ctx.closePath();
    ctx.fillStyle = '#3d4a66';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    // 口布
    polygon(ctx, [[-10, -18], [23, -19], [18, -5], [2, -2], [-8, -9]], '#3d4a66', 3);
    // 後ろの手の短剣（逆手。刃は下の後ろ向き）
    polygon(ctx, [[-29, -11], [-21, -9], [-34, 3]], '#d8dde6', 2);
    polygon(ctx, [[-31, -14], [-18, -10], [-20, -6], [-32, -10]], '#c9a03c', 2);
    circle(ctx, -23, -15, 6, '#ffffff', 3);
    // 前の手の短剣（逆手。刃は下向き）
    polygon(ctx, [[24, -10], [33, -10], [37, 4]], '#d8dde6', 2);
    polygon(ctx, [[21, -12], [36, -12], [36, -8], [21, -8]], '#c9a03c', 2);
    circle(ctx, 28, -17, 6, '#ffffff', 3);
    ctx.restore();
  },
};
