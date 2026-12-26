/**
 * 責務: 罠師の体の仮の絵（手書きのつなぎのスプライト。耳当ての付いた茶色の毛皮帽子・紫の胴着・背負った網・手に提げたトラばさみ。右向き・原点は足元）。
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
  bounds: { minX: -42, minY: -68, maxX: 48, maxY: 7 },

  /**
   * 罠師を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    // 背負った網（丸くまとめた袋と、斜めの網目）
    oval(ctx, -22, -30, 18, 21, '#d8c79a', 3);
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of [[-37, -40, -16, -12], [-30, -48, -8, -22], [-39, -28, -28, -12], [-37, -20, -14, -48], [-28, -11, -7, -40]]) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // 体（外の縁が半径 24）
    oval(ctx, 0, -20, 22, 22, '#ffffff', 4);
    // 目
    oval(ctx, 6, -28, 2.2, 3.2, '#000000', 1);
    oval(ctx, 15, -28, 2.2, 3.2, '#000000', 1);
    // 紫の胴着と、網を掛ける肩ひも
    polygon(ctx, [[-22, -21], [-6, -17], [8, -18], [22, -23], [20, -9], [12, -1], [-12, -1], [-20, -9]], '#6b4fa0', 3);
    polygon(ctx, [[-20, -30], [-14, -33], [8, -5], [1, -3]], '#8a5a30', 2);
    // 毛皮帽子（丸い山と、ふち、後ろの耳当て）
    polygon(ctx, [[-20, -40], [-18, -54], [-8, -63], [6, -64], [18, -56], [22, -42]], '#8a5a30', 3);
    polygon(ctx, [[-23, -44], [24, -46], [25, -37], [-22, -35]], '#c9975c', 3);
    polygon(ctx, [[-23, -39], [-12, -38], [-13, -22], [-20, -19], [-25, -25]], '#c9975c', 3);
    // 手に提げたトラばさみの鎖
    ctx.beginPath();
    ctx.moveTo(29, -27);
    ctx.lineTo(31, -17);
    ctx.lineWidth = 3;
    ctx.stroke();
    // トラばさみ（半円の顎に、内向きの歯）
    polygon(ctx, [[18, -17], [22, -14], [25, -10], [28, -14], [31, -10], [34, -14], [37, -10], [40, -14], [44, -17], [42, -6], [36, -1], [26, -1], [20, -6]], '#9aa6b2', 3);
    // 罠を持つ手
    oval(ctx, 29, -27, 5.5, 5.5, '#ffffff', 3);
    ctx.restore();
  },
};
