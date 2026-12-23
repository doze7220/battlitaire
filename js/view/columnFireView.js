/**
 * 責務: 列に残る火の炎（空き枠の中心でゆらぐ炎）を描く。
 * 状態を持たず、どの列に火があるかは判断しない（呼ぶ側が渡す）。ルール層は import しない。
 */

import { COLUMN_FIRE_LOOKS } from '../looks/columnFireLooks.js';
import { SPRITE_IDS, drawSpriteCentered } from './spriteView.js';

/**
 * 火の列の空き枠の中心に炎を描く。大きさは gameTime の sin でゆらす（列の番号ごとにずらす）。
 * ctx の状態は drawSpriteCentered が save・restore するので、外に漏れない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').ColumnLayout} columnLayout 列の配置
 * @param {number} column 列の番号（ゆらぎのずれに使う）
 * @param {boolean} lifted 札を持ち上げていて置ける列か（真なら炎を大きくする）
 * @param {number} gameTime ゲーム内の累積時間（ms。エンジンが draw に渡す time.gameTime）
 * @returns {void}
 */
export function drawColumnFire(ctx, columnLayout, column, lifted, gameTime) {
  const { x, y, cardW, cardH } = columnLayout;
  const L = COLUMN_FIRE_LOOKS;
  const phase = gameTime / L.swayMs + column * L.swayColumnShift;
  const sway = 1 + L.swayRatio * Math.sin(phase * Math.PI * 2);
  const size = cardW * (lifted ? L.liftedSize : L.size) * sway;
  drawSpriteCentered(ctx, SPRITE_IDS.fire, x + cardW / 2, y + cardH / 2, size);
}
