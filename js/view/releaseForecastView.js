/**
 * 責務: 放つボタンの上の、放つ束の合計（2行2列。左上が剣・右上が盾・左下が修理・右下が金貨の、アイコンと数字）を描く。
 * 状態は変えず、合計は呼ぶ側から受け取る。ルール層は実行時に import しない。位置は配置（`Layout.releaseForecasts`）が持つ。
 */

import { roundRectPath } from './cardView.js';
import { suitLook } from './suitStyle.js';
import { drawSpriteCentered } from './spriteView.js';

/** 板に並べるスートの識別子（左上・右上・左下・右下の順）。 */
const CELL_SUITS = Object.freeze(['sword', 'shield', 'potion', 'muscle']);
/** 板の塗りの色（試遊で決め直す）。 */
const PLATE_FILL = 'rgba(10, 20, 15, 0.45)';
/** 板の角の丸み。 */
const PLATE_CORNER = 8;
/** アイコンの大きさ（試遊で決め直す）。 */
const ICON_SIZE = 21;
/** 数字のフォント（試遊で決め直す）。 */
const NUMBER_FONT = 'bold 19px sans-serif';
/** 数字の色。 */
const NUMBER_COLOR = '#ffffff';
/** 数字の縁取りの色。 */
const NUMBER_STROKE_COLOR = '#101418';
/** 数字の縁取りの線の太さ。 */
const NUMBER_STROKE_WIDTH = 4;

/**
 * 放つ束の合計を描く。合計のキーがないスートの所は空けておき、どのスートもなければ板も描かない。
 * 数字は右寄せで、2桁まではアイコンに重ならない。3桁はアイコンに重なる。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').ReleaseForecastLayout} layout 1つの列の合計の配置
 * @param {Object<string, number>} sums ゲージの識別子 → 合計（ルール層の `Game.releaseForecast` の答え）
 * @param {Readonly<Object<string, string>>} suitGauge スートの識別子 → ゲージの識別子
 * @returns {void}
 */
export function drawReleaseForecast(ctx, layout, sums, suitGauge) {
  if (Object.keys(sums).length === 0) return;
  const { plate, cells } = layout;
  ctx.save();
  roundRectPath(ctx, plate.x, plate.y, plate.w, plate.h, PLATE_CORNER);
  ctx.fillStyle = PLATE_FILL;
  ctx.fill();
  ctx.font = NUMBER_FONT;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = NUMBER_STROKE_WIDTH;
  ctx.strokeStyle = NUMBER_STROKE_COLOR;
  ctx.fillStyle = NUMBER_COLOR;
  CELL_SUITS.forEach((suit, i) => {
    const sum = sums[suitGauge[suit]];
    if (sum === undefined) return;
    const cell = cells[i];
    const { sprite } = suitLook(suit);
    if (sprite !== null) drawSpriteCentered(ctx, sprite, cell.iconX, cell.y, ICON_SIZE);
    ctx.strokeText(String(sum), cell.numberRight, cell.y);
    ctx.fillText(String(sum), cell.numberRight, cell.y);
  });
  ctx.restore();
}
