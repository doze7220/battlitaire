/**
 * 英雄の絵とシルエットの出し分け（解放済みなら絵、未解放ならシルエットの焼き付け）を1か所で行う。
 * 焼き付けは渡されたものを描くだけで、持たない・手放さない。状態は変えない。
 */
import { drawUnitFit, SIDES } from './spriteView.js';
import { heroLook } from './heroStyle.js';
import { roundRectPath } from './cardView.js';
import { createSilhouetteBake } from './silhouetteBake.js';

/**
 * 地の色（初期値。試遊で決め直す）。未解放は黒より明るくし、暗くする幕を重ねても黒い形が見える明るさにする。
 * @type {Readonly<{unlocked: string, locked: string}>}
 */
const FIGURE_GROUND = Object.freeze({ unlocked: '#3a4256', locked: '#8a93a8' });

/**
 * 英雄のシルエットの見た目（初期値。試遊で決め直す）。色は不透明の黒。
 * @type {Readonly<{color: string, margin: number}>}
 */
const HERO_SILHOUETTE_LOOK = Object.freeze({ color: '#000000', margin: 4 });

/**
 * 英雄の絵のシルエットの焼き付けを作る。今の英雄の絵から作るので、絵のファイルを差し替えるとシルエットも変わる。
 * シーンの `init` か入力の処理から呼び、`draw`・`read` の中で呼ばない。使い終えたら呼ぶ側が `dispose()` で手放す。
 * `width`・`height` は `drawHeroFigure` に渡す `picture` の大きさと同じにすること
 * （枠の大きさを渡すと右下へずれてはみ出す）。その矩形は `heroListLayout.js` が持つ。
 * @param {string} heroId 英雄の識別子
 * @param {number} width 絵の矩形の幅
 * @param {number} height 絵の矩形の高さ
 * @returns {*} 焼き付け（`draw(ctx)`・`dispose()` を持つ。原点は絵の矩形の左上）
 */
export function openHeroSilhouette(heroId, width, height) {
  const body = heroLook(heroId).body;
  const draw = (ctx) => drawUnitFit(ctx, body, { x: 0, y: 0, w: width, h: height }, SIDES.own);
  return createSilhouetteBake(draw, width, height, HERO_SILHOUETTE_LOOK);
}

/**
 * 英雄の地と絵を描く。解放済み（`row.unlocked`）なら絵、未解放なら `silhouette`（`picture` の左上を原点に等倍）を描く。
 * `silhouette` が null なら地だけで、本当の絵は出さない。
 * `silhouette` は `openHeroSilhouette` に `picture` と同じ `width`・`height` を渡して作ったものを渡す。
 * 状態は変えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ id: string, formId?: string, unlocked: boolean }} row 英雄の行（`id`・`formId`・`unlocked` だけ読む。絵は `formId`（今の姿の識別子）があればその姿、なければ `id` の英雄の絵）
 * @param {{ x: number, y: number, width: number, height: number }} box 枠（地を塗る矩形）
 * @param {{ x: number, y: number, width: number, height: number }} picture 絵の矩形（`box` と同じ座標。余白は引いた後のもの）
 * @param {number} radius 地の角の半径
 * @param {{ draw: function(CanvasRenderingContext2D): void }|null} silhouette 未解放のときに描く焼き付け
 * @returns {void}
 */
export function drawHeroFigure(ctx, row, box, picture, radius, silhouette) {
  ctx.save();
  ctx.fillStyle = row.unlocked ? FIGURE_GROUND.unlocked : FIGURE_GROUND.locked;
  roundRectPath(ctx, box.x, box.y, box.width, box.height, radius);
  ctx.fill();
  if (row.unlocked) {
    drawUnitFit(
      ctx,
      heroLook(row.formId ?? row.id).body,
      { x: picture.x, y: picture.y, w: picture.width, h: picture.height },
      SIDES.own,
    );
  } else if (silhouette !== null) {
    ctx.translate(picture.x, picture.y);
    silhouette.draw(ctx);
  }
  ctx.restore();
}
