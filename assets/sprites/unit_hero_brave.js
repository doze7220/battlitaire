/**
 * 責務: 勇者の体の仮の絵（手書きのつなぎのスプライト。金の額飾り・青いマント・前に立てて持つ大きな剣。右向き・原点は足元）。真の勇者も同じ絵を使う。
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
  bounds: { minX: -43, minY: -74, maxX: 49, maxY: 7 },

  /**
   * 勇者を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @returns {void}
   */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000000';
    // 後ろになびく青いマント
    polygon(ctx, [[-6, -41], [-24, -36], [-35, -20], [-41, 3], [-30, -2], [-23, 5], [-12, -2], [2, -12]], '#2f6fe0', 3);
    // 体（外の縁が半径 24）
    oval(ctx, 0, -20, 22, 22, '#ffffff', 4);
    // 目
    oval(ctx, 6, -26, 2.2, 3.2, '#000000', 1);
    oval(ctx, 15, -26, 2.2, 3.2, '#000000', 1);
    // マントの襟と胸の金の留め具
    polygon(ctx, [[-22, -23], [-8, -16], [10, -15], [22, -20], [20, -11], [6, -8], [-12, -9], [-21, -14]], '#2f6fe0', 3);
    oval(ctx, 9, -12, 4.5, 4.5, '#ffd84a', 2);
    // 茶色の前髪
    polygon(ctx, [[-20, -33], [-18, -47], [-6, -55], [2, -50], [10, -54], [20, -44], [21, -34], [8, -39], [-6, -36]], '#8a5a30', 3);
    // 金の額飾り（帯・中央の山形・赤い石）
    polygon(ctx, [[-21, -38], [6, -40], [10, -50], [15, -40], [21, -39], [22, -33], [-21, -32]], '#ffd84a', 2.5);
    oval(ctx, 10.5, -38, 3, 3.5, '#e8453c', 1.5);
    // 大きな剣（刃・しのぎの線・鍔・握り）
    polygon(ctx, [[23, -31], [32, -62], [45, -72], [45, -56], [34, -28]], '#dbe6f2', 3);
    ctx.beginPath();
    ctx.moveTo(29, -32);
    ctx.lineTo(41, -65);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    polygon(ctx, [[15, -34], [19, -39], [43, -28], [40, -22]], '#ffd84a', 2.5);
    polygon(ctx, [[25, -28], [32, -25], [27, -13], [21, -16]], '#8a5a30', 2.5);
    oval(ctx, 23, -12, 4, 4, '#ffd84a', 2.5);
    // 剣を持つ手
    oval(ctx, 27, -22, 6, 6, '#ffffff', 3);
    ctx.restore();
  },
};
