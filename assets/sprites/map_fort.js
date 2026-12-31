/**
 * ACT の地図に立つ小さな砦の絵（石の塔・門・旗）。原点は砦の足元の中央で、範囲は x −40〜40・y −92〜6。
 * つなぎの絵。同じ範囲で描いた絵に差し替えられる。
 */

/** 角の丸い四角を塗って縁取る。 @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} w @param {number} h @param {string} fill */
function block(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.fill();
  ctx.stroke();
}

export default {
  /** 絵を描く。 @param {CanvasRenderingContext2D} ctx 描画先 */
  draw(ctx) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#4b3a2c';
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.lineTo(0, -88);
    ctx.stroke();
    ctx.fillStyle = '#d9483b';
    ctx.beginPath();
    ctx.moveTo(1, -89);
    ctx.quadraticCurveTo(14, -90, 27, -80);
    ctx.quadraticCurveTo(14, -76, 1, -73);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const x of [-15, -4, 7]) block(ctx, x, -68, 8, 12, '#cfc7b8');
    block(ctx, -16, -60, 32, 34, '#ddd6c8');
    for (const x of [-37, -27, 19, 29]) block(ctx, x, -42, 8, 10, '#bdb4a3');
    block(ctx, -37, -34, 74, 38, '#cbc2b1');
    ctx.fillStyle = '#6b4a2c';
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(-10, -12);
    ctx.arc(0, -12, 10, Math.PI, 0);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4b3a2c';
    ctx.fillRect(-3, -50, 6, 11);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(75, 58, 44, 0.5)';
    for (const [x, y] of [[-30, -22], [-24, -8], [22, -20], [18, -6]]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 9, y);
      ctx.stroke();
    }
    ctx.restore();
  },
};
