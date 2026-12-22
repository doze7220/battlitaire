/**
 * 責務: 錬金術師の体の仮の絵（手書きのつなぎのスプライト。革色のゴーグル付きの帽子・青い液の丸いフラスコ・足元の小さい土の拳。右向き・原点は足元）。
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
 * @param {number} x 中心 x
 * @param {number} y 中心 y
 * @param {number} r 半径
 * @param {string} fill 塗りの色
 * @param {number} width 縁の太さ
 * @returns {void}
 */
function disc(ctx, x, y, r, fill, width) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.stroke();
}

export default {
  /** 線の太さを含めた絵の範囲（枠に収める所と焼き付けが読む）。 */
  bounds: { minX: -26.5, minY: -62.5, maxX: 48, maxY: 4 },

  /**
   * 錬金術師を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    // 体（外の縁が半径 24）
    disc(ctx, 0, -20, 22, '#ffffff', 4);
    // 帽子（丸い山とつば）
    polygon(ctx, [[-19, -37], [-16, -52], [-7, -61], [8, -61], [17, -52], [19, -37]], '#9a5b2c', 3);
    polygon(ctx, [[-25, -39], [25, -39], [23, -33], [-23, -33]], '#7a4420', 3);
    // ゴーグル（帯と2つのレンズ）
    polygon(ctx, [[-17, -50], [17, -50], [18, -44], [-18, -44]], '#4a2a12', 2);
    disc(ctx, -5, -47, 6, '#c9a03c', 2);
    disc(ctx, 11, -47, 6, '#c9a03c', 2);
    disc(ctx, -5, -47, 3, '#9af0ff', 1);
    disc(ctx, 11, -47, 3, '#9af0ff', 1);
    // フラスコの光
    ctx.save();
    ctx.globalAlpha *= 0.35;
    ctx.beginPath();
    ctx.arc(32, -25, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#33c6ff';
    ctx.fill();
    ctx.restore();
    // 丸いフラスコ（首・胴・青い液・口の栓）
    polygon(ctx, [[28, -45], [36, -45], [36, -33], [28, -33]], '#e8fbff', 2);
    disc(ctx, 32, -23, 13, '#e8fbff', 2.5);
    ctx.beginPath();
    ctx.arc(32, -23, 10.5, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = '#33c6ff';
    ctx.fill();
    polygon(ctx, [[27, -50], [37, -50], [36, -45], [28, -45]], '#7a4420', 2);
    // 液の泡
    disc(ctx, 29, -31, 2, '#9af0ff', 1);
    disc(ctx, 33, -39, 1.5, '#9af0ff', 1);
    // フラスコを持つ手
    disc(ctx, 20, -21, 5, '#ffffff', 2.5);
    // 足元の小さい土の拳
    polygon(ctx, [[29, 2], [28, -4], [32, -7], [34, -5], [37, -7], [40, -5], [43, -7], [46, -4], [46, 2]], '#a9522c', 3);
    ctx.beginPath();
    ctx.moveTo(34, -5);
    ctx.lineTo(34, -1);
    ctx.moveTo(40, -5);
    ctx.lineTo(40, -1);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  },
};
