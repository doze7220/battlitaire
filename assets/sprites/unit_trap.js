/**
 * 責務: 罠の体の仮の絵（手書きのつなぎのスプライト。地面に置いた、木の台に鉄のとげが並ぶ罠。原点は接地面の中央）。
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

export default {
  /** 線の太さを含めた絵の範囲（枠に収める所と焼き付けが読む）。 */
  bounds: { minX: -27, minY: -27, maxX: 27, maxY: 3 },

  /**
   * 罠を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    // 奥の列のとげ
    polygon(ctx, [[-19, -8], [-13, -22], [-7, -8]], '#9aa6b2', 3);
    polygon(ctx, [[7, -8], [13, -22], [19, -8]], '#9aa6b2', 3);
    // 木の台
    polygon(ctx, [[-25, -7], [-20, -11], [20, -11], [25, -7], [23, 0], [-23, 0]], '#8a5a30', 3);
    // 手前の列のとげ
    polygon(ctx, [[-23, -5], [-17, -19], [-11, -5]], '#e3e9ef', 3);
    polygon(ctx, [[-7, -5], [0, -25], [7, -5]], '#e3e9ef', 3);
    polygon(ctx, [[11, -5], [17, -19], [23, -5]], '#e3e9ef', 3);
    ctx.restore();
  },
};
