/**
 * ACT の地図の、砦の工事で上がる煙の絵（もくもくした雲1つ）。原点は煙の中心で、範囲は x −32〜32・y −28〜28。
 * つなぎの絵。同じ範囲で描いた絵に差し替えられる。
 */

/** 煙のふくらみ（x・y・半径）。 */
const PUFFS = [[-15, 6, 14], [13, 8, 15], [0, -8, 17], [-1, 10, 14]];

export default {
  /** 絵を描く。 @param {CanvasRenderingContext2D} ctx 描画先 */
  draw(ctx) {
    ctx.save();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#a98e6b';
    ctx.fillStyle = '#fffaf0';
    for (const [x, y, r] of PUFFS) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const [x, y, r] of PUFFS) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },
};
