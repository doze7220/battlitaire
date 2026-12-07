/**
 * 責務: 盤面の英雄の説明の窓（板・名前とレベルの行・説明の行）を、渡された値と配置（heroTipLayout.js）だけで描く。
 * 状態は持たず変えない。ルール層は import しない。
 */

import { roundRectPath } from './cardView.js';

/**
 * 英雄の説明の窓に出す値。
 * @typedef {Object} HeroTip
 * @property {string} title 名前とレベルの行
 * @property {ReadonlyArray<string>} lines 説明の行（HERO_GUIDE_TEXTS の行）
 */

/** 板の塗りの色（試遊で決め直す値）。 */
const PANEL_FILL = 'rgba(16, 20, 28, 0.94)';
/** 板の縁の色（試遊で決め直す値）。 */
const PANEL_STROKE = '#8a94a6';
/** 板の縁の太さ（試遊で決め直す値）。 */
const PANEL_LINE_WIDTH = 3;
/** 板の角の丸み（試遊で決め直す値）。 */
const PANEL_RADIUS = 16;
/** 名前とレベルの行のフォント（試遊で決め直す値）。 */
const TITLE_FONT = 'bold 24px sans-serif';
/** 名前とレベルの行の文字の色（試遊で決め直す値）。 */
const TITLE_COLOR = '#f0f0f0';
/** 説明の行のフォント（試遊で決め直す値）。 */
const LINE_FONT = '20px sans-serif';
/** 説明の行の文字の色（試遊で決め直す値）。 */
const LINE_COLOR = '#c8ccd4';

/**
 * 英雄の説明の窓を描く。渡された値を描くだけで、英雄の識別子で分岐せず、状態を変えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./heroTipLayout.js').HeroTipLayout} tipLayout 窓の配置
 * @param {HeroTip} tip 窓に出す値
 * @returns {void}
 */
export function drawHeroTip(ctx, tipLayout, tip) {
  const p = tipLayout.placeFor(tip.lines.length);
  const half = PANEL_LINE_WIDTH / 2;
  ctx.save();
  roundRectPath(ctx, p.box.x, p.box.y, p.box.w, p.box.h, PANEL_RADIUS);
  ctx.fillStyle = PANEL_FILL;
  ctx.fill();
  roundRectPath(ctx, p.box.x + half, p.box.y + half, p.box.w - PANEL_LINE_WIDTH, p.box.h - PANEL_LINE_WIDTH, PANEL_RADIUS - half);
  ctx.lineWidth = PANEL_LINE_WIDTH;
  ctx.strokeStyle = PANEL_STROKE;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = TITLE_FONT;
  ctx.fillStyle = TITLE_COLOR;
  ctx.fillText(tip.title, p.textX, p.titleY, p.textW);
  ctx.font = LINE_FONT;
  ctx.fillStyle = LINE_COLOR;
  for (let i = 0; i < tip.lines.length; i++) {
    ctx.fillText(tip.lines[i], p.textX, p.lineYs[i], p.textW);
  }
  ctx.restore();
}
