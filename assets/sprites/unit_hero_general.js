/**
 * 責務: 将軍の体の仮の絵（手書きのつなぎのスプライト。紅のマント・黒い兜と羽根・指揮の旗。右向き・原点は足元）。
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
  bounds: { minX: -43, minY: -69, maxX: 48, maxY: 5 },

  /**
   * 将軍を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    // マント
    polygon(ctx, [[-10, -38], [-28, -30], [-41, 2], [-28, -2], [-18, 3], [-4, -6]], '#8c1028', 3);
    // 体（外の縁が半径 24）
    circle(ctx, 0, -20, 22, '#ffffff', 4);
    // 胸の金の留め具
    circle(ctx, -15, -24, 4, '#ffcc33', 2);
    // 兜の羽根
    ctx.beginPath();
    ctx.moveTo(-2, -50);
    ctx.quadraticCurveTo(-8, -72, -32, -60);
    ctx.quadraticCurveTo(-20, -60, -28, -48);
    ctx.quadraticCurveTo(-16, -56, -8, -46);
    ctx.closePath();
    ctx.fillStyle = '#e0203c';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    // 兜
    ctx.beginPath();
    ctx.arc(0, -31, 22, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#24242c';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    // 兜の金の縁と前立て
    polygon(ctx, [[-23, -35], [23, -35], [23, -30], [-23, -30]], '#ffcc33', 2);
    polygon(ctx, [[10, -52], [15, -44], [10, -38], [5, -44]], '#ffcc33', 2);
    // 旗の柄と穂先
    polygon(ctx, [[28, -62], [32, -62], [32, 2], [28, 2]], '#8b5a2b', 2);
    circle(ctx, 30, -63, 4, '#ffcc33', 2);
    // 指揮の旗
    polygon(ctx, [[32, -59], [46, -56], [40, -49], [46, -42], [32, -40]], '#e0203c', 2);
    // 手
    circle(ctx, 29, -17, 6, '#ffffff', 3);
    ctx.restore();
  },
};
