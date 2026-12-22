/**
 * 責務: 復讐者の体の仮の絵（手書きのつなぎのスプライト。暗い赤茶の鎧兜と割れた角・トゲの付いた盾。右向き・原点は足元）。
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
  bounds: { minX: -37, minY: -69, maxX: 48, maxY: 6 },

  /**
   * 復讐者を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    // 体（外の縁が半径 24）
    circle(ctx, 0, -20, 22, '#ffffff', 4);
    // 胴の鎧
    ctx.beginPath();
    ctx.arc(0, -20, 22, Math.PI * 0.15, Math.PI * 0.85);
    ctx.closePath();
    ctx.fillStyle = '#6e2a22';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    // 後ろの角（折れずに残った角）
    polygon(ctx, [[-16, -44], [-30, -50], [-32, -66], [-23, -57], [-8, -52]], '#e8dcc0', 2);
    // 前の角（割れて短い）
    polygon(ctx, [[8, -52], [18, -60], [18, -55], [23, -57], [22, -52], [27, -52], [18, -44]], '#e8dcc0', 2);
    // 兜
    ctx.beginPath();
    ctx.arc(0, -31, 22, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#6e2a22';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    // 兜の縁
    polygon(ctx, [[-23, -35], [23, -35], [23, -30], [-23, -30]], '#46201c', 2);
    // 後ろの手
    circle(ctx, -26, -14, 6, '#ffffff', 3);
    // 盾のトゲ
    polygon(ctx, [[37, -36], [47, -33], [39, -27]], '#d8dde6', 2);
    polygon(ctx, [[39, -21], [47, -16], [39, -11]], '#d8dde6', 2);
    polygon(ctx, [[36, -5], [45, 2], [32, 0]], '#d8dde6', 2);
    // 盾
    polygon(ctx, [[14, -35], [28, -40], [40, -35], [40, -10], [28, 3], [14, -10]], '#8a3428', 3);
    circle(ctx, 27, -20, 5, '#d8dde6', 2);
    ctx.restore();
  },
};
