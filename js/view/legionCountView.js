/**
 * 責務: 軍勢の数の数字（「軍勢 N」）を絵の近くの決まった位置に縁取りつきで描く。線以上の間は色を変える。
 * 状態は変えず、ルール層・anim は import しない。
 */

import { legionCountText } from './battleText.js';

/** 数字のフォント。 */
const LEGION_COUNT_FONT = 'bold 24px sans-serif';
/** 数字の芯の色（白）。 */
const LEGION_COUNT_COLOR = '#ffffff';
/** 軍勢が線以上いる間の数字の芯の色（橙）。 */
const LEGION_COUNT_READY_COLOR = '#ff7a4d';
/** 数字の縁取りの色（濃い灰）。 */
const LEGION_COUNT_OUTLINE_COLOR = '#1a1a1a';
/** 数字の縁取りの太さ（px）。 */
const LEGION_COUNT_OUTLINE_WIDTH = 6;

/**
 * 軍勢の数の数字「軍勢 N」を描く（中央揃え。縦は中央）。`spot` が null なら何も描かない。
 * 文字は `battleText.js` の `legionCountText`。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number }|null} spot 数字の位置（x は中央、y は中心。`EnemyFigure.legionCount`）
 * @param {number} count 出す軍勢の人数
 * @param {boolean} ready 軍勢が線以上か（真なら色を変える）
 * @returns {void}
 */
export function drawLegionCount(ctx, spot, count, ready) {
  if (spot === null) return;
  const text = legionCountText(count);
  ctx.save();
  ctx.font = LEGION_COUNT_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = LEGION_COUNT_OUTLINE_WIDTH;
  ctx.strokeStyle = LEGION_COUNT_OUTLINE_COLOR;
  ctx.strokeText(text, spot.x, spot.y);
  ctx.fillStyle = ready ? LEGION_COUNT_READY_COLOR : LEGION_COUNT_COLOR;
  ctx.fillText(text, spot.x, spot.y);
  ctx.restore();
}
