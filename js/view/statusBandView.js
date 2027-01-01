/**
 * 責務: 一番上の帯（スコアの合計と、メニューを開く歯車）を描く。
 * 状態は変えず、値は呼ぶ側から受け取る。ルール層・anim は実行時に import しない。押せる範囲は配置（`StatusBandLayout.gearHit`）が持つ。
 */

import { formatScore } from './scoreText.js';

/** 帯の塗りの色（試遊で決め直す）。 */
const BAND_COLOR = '#14251e';
/** スコアの見出しの文字。 */
const SCORE_LABEL = 'SCORE';
/** スコアの見出しのフォント。 */
const SCORE_LABEL_FONT = 'bold 16px sans-serif';
/** スコアの見出しの色（試遊で決め直す）。 */
const SCORE_LABEL_COLOR = '#a9c7b7';
/** スコアの数字のフォント。 */
const SCORE_VALUE_FONT = 'bold 23px sans-serif';
/** スコアの数字の色（試遊で決め直す）。 */
const SCORE_VALUE_COLOR = '#ffe27a';
/** 歯車の色（試遊で決め直す）。 */
const GEAR_COLOR = '#e9f1ec';
/** 歯車の歯の数。 */
const GEAR_TEETH = 8;
/** 歯車の歯の付け根の半径の、歯の先の半径に対する割合。 */
const GEAR_ROOT_RATIO = 0.74;
/** 歯車の真ん中の穴の半径の、歯の先の半径に対する割合。 */
const GEAR_HOLE_RATIO = 0.34;
/** 歯1つ分の角度のうち、歯の付け根・歯の先が占める割合。 */
const GEAR_TOOTH_RATIO = Object.freeze({ root: 0.6, tip: 0.4 });

/**
 * 歯車を描く（穴は帯の色が見える）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, size: number }} gear 中心と大きさ（歯の先までの直径）
 * @returns {void}
 */
function drawGear(ctx, gear) {
  const tip = gear.size / 2;
  const root = tip * GEAR_ROOT_RATIO;
  const pitch = (Math.PI * 2) / GEAR_TEETH;
  /** 中心から半径 r・角度 a の点へ線を引く。 */
  const lineTo = (r, a) => ctx.lineTo(gear.x + Math.cos(a) * r, gear.y + Math.sin(a) * r);
  ctx.beginPath();
  for (let i = 0; i < GEAR_TEETH; i++) {
    const a = pitch * i;
    lineTo(root, a - (pitch * GEAR_TOOTH_RATIO.root) / 2);
    lineTo(tip, a - (pitch * GEAR_TOOTH_RATIO.tip) / 2);
    lineTo(tip, a + (pitch * GEAR_TOOTH_RATIO.tip) / 2);
    lineTo(root, a + (pitch * GEAR_TOOTH_RATIO.root) / 2);
  }
  ctx.closePath();
  const hole = tip * GEAR_HOLE_RATIO;
  ctx.moveTo(gear.x + hole, gear.y);
  ctx.arc(gear.x, gear.y, hole, 0, Math.PI * 2);
  ctx.fillStyle = GEAR_COLOR;
  ctx.fill('evenodd');
}

/**
 * 一番上の帯を描く（帯の塗り → スコアの見出しと数字 → 歯車）。状態は変えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').StatusBandLayout} layout 帯の配置
 * @param {number} score 見せるスコアの合計
 * @returns {void}
 */
export function drawStatusBand(ctx, layout, score) {
  const { band, scoreLabel, scoreValue, gear } = layout;
  ctx.save();
  ctx.fillStyle = BAND_COLOR;
  ctx.fillRect(band.x, band.y, band.w, band.h);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = SCORE_LABEL_FONT;
  ctx.fillStyle = SCORE_LABEL_COLOR;
  ctx.fillText(SCORE_LABEL, scoreLabel.x, scoreLabel.y);
  ctx.font = SCORE_VALUE_FONT;
  ctx.fillStyle = SCORE_VALUE_COLOR;
  ctx.fillText(formatScore(score), scoreValue.x, scoreValue.y);
  drawGear(ctx, gear);
  ctx.restore();
}
