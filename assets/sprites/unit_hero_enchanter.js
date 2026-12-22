/**
 * 責務: 強化術師の体の仮の絵（手書きのつなぎのスプライト。黄緑のとんがり帽子・開いた本・光る上向きの矢印。右向き・原点は足元）。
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

export default {
  /** 線の太さを含めた絵の範囲（枠に収める所と焼き付けが読む）。 */
  bounds: { minX: -29, minY: -69, maxX: 48, maxY: 4 },

  /**
   * 強化術師を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // 体（外の縁が半径 24）
    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.arc(0, -20, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
    // とんがり帽子（つば・先の折れた山・帯）
    ctx.beginPath();
    ctx.ellipse(0, -38, 26, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#b6f03c';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    polygon(ctx, [[-17, -39], [-5, -61], [-24, -67], [4, -66], [17, -39]], '#b6f03c', 3);
    polygon(ctx, [[-15, -43], [15, -43], [12, -49], [-11, -49]], '#4f7a12', 2);
    // 矢印の光
    ctx.save();
    ctx.globalAlpha *= 0.35;
    ctx.beginPath();
    ctx.arc(32, -43, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#f4ff7a';
    ctx.fill();
    ctx.restore();
    // 上向きの矢印
    ctx.strokeStyle = '#3d5a0a';
    polygon(ctx, [[32, -56], [42, -44], [36, -44], [36, -29], [28, -29], [28, -44], [22, -44]], '#eaff4a', 2);
    // 開いた本（表紙・左右のページ）
    ctx.strokeStyle = '#000000';
    polygon(ctx, [[17, -23], [32, -19], [47, -23], [47, -7], [32, -3], [17, -7]], '#7a4a22', 2);
    polygon(ctx, [[19, -24], [32, -20], [32, -7], [19, -11]], '#fff8dc', 1.5);
    polygon(ctx, [[45, -24], [32, -20], [32, -7], [45, -11]], '#fff8dc', 1.5);
    // 本を持つ手
    ctx.beginPath();
    ctx.arc(20, -7, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  },
};
