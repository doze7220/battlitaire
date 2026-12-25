/**
 * 責務: 獣使いの束の金貨が替わった剣の兵の、狼の仮の絵（手書きのつなぎのスプライト。四つ足の茶色の毛・赤い首巻き。右向き・原点は足元）。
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
  bounds: { minX: -40, minY: -57, maxX: 40.5, maxY: 4 },

  /**
   * 狼の兵を描く。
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
    // 手前の耳
    polygon(ctx, [[17, -44], [27, -55], [29, -39]], '#8a5a30', 3);
    polygon(ctx, [[21, -45], [25, -50], [26, -43]], '#e6c79a', 1);
    // 目
    oval(ctx, 21, -35, 2.5, 3, '#1a1008', 1);
    // 赤い首巻き
    polygon(ctx, [[3, -30], [12, -23], [24, -21], [22, -15], [16, -6], [10, -16], [2, -22]], '#e02a2a', 2.5);
    ctx.restore();
  },
};
