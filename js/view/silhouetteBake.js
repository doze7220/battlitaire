/**
 * 描いた絵を1色に塗りつぶしたシルエットの焼き付けを作る（ボスと英雄の両方から呼ぶ、シルエットの作り方の持ち主）。
 * 焼き付けは描き方の資源でゲームの状態ではない。状態は変えない。
 */
import { createPictureBake } from './troopBakes.js';

/**
 * シルエットの見た目。
 * @typedef {Object} SilhouetteLook
 * @property {string} color 塗りつぶす色
 * @property {number} margin 焼き付ける範囲を絵の矩形の外へ広げる余白（論理 px）
 */

/**
 * 絵を1色に塗りつぶした焼き付けを作る。
 * 作り方の決まり: シーンの `init` か入力の処理から呼び、`draw` の中で呼ばない。
 * `ctx.filter` は端末によって効かないので使わない。合成（`source-in`）は焼き付けのキャンバスの中だけで行う。
 * 重なった部品は1色になるが、絵の半透明の所は薄いまま残る。
 * 使い終えたら呼ぶ側が返り値の `dispose()` で手放す。
 * @param {function(CanvasRenderingContext2D): void} drawPicture 左上 (0, 0)・幅 `width`・高さ `height` の矩形に絵を描く関数
 * @param {number} width 絵の矩形の幅
 * @param {number} height 絵の矩形の高さ
 * @param {SilhouetteLook} look 塗りの色と余白
 * @returns {*} 焼き付け（`draw(ctx)`・`dispose()` を持つ。原点は絵の矩形の左上）
 */
export function createSilhouetteBake(drawPicture, width, height, look) {
  const { color, margin: m } = look;
  const source = (ctx) => {
    ctx.save();
    drawPicture(ctx);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(-2 * m, -2 * m, width + 4 * m, height + 4 * m);
    ctx.restore();
  };
  return createPictureBake(source, { minX: -m, minY: -m, maxX: width + m, maxY: height + m });
}
