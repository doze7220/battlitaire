/**
 * 責務: 英雄の姿が変わる演出の描画（変わる札に重ねる光と、札の並びの上の「〜になった！」の縁取りの文字）。
 * 時間は持たず、渡された札の見た目と演出の値で描くだけ。状態は変えず、ルール層・anim は実行時に import しない（型の参照だけ）。色と位置は `heroChangeLooks.js`。
 */

import { roundRectPath } from './cardView.js';
import { HERO_CHANGE_LOOKS } from '../looks/heroChangeLooks.js';

/**
 * 札1枚に光（外へ広がる淡い光と、札の上に重ねる光）を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./waitingCardView.js').WaitingCardLook} card 札の見た目
 * @param {number} light 光の強さ（0〜1）
 * @returns {void}
 */
function drawCardLight(ctx, card, light) {
  const { lightColor, lightAlpha, spreadPx, spreadSteps, spreadAlpha, radius } = HERO_CHANGE_LOOKS;
  if (light <= 0) return;
  ctx.save();
  ctx.fillStyle = lightColor;
  const base = ctx.globalAlpha;
  ctx.globalAlpha = base * spreadAlpha * light;
  for (let i = spreadSteps; i >= 1; i--) {
    const d = (spreadPx * light * i) / spreadSteps;
    roundRectPath(ctx, card.x - d, card.y - d, card.w + d * 2, card.h + d * 2, radius + d);
    ctx.fill();
  }
  ctx.globalAlpha = base * lightAlpha * light;
  roundRectPath(ctx, card.x, card.y, card.w, card.h, radius);
  ctx.fill();
  ctx.restore();
}

/**
 * 変わる札の光と文字を描く。中央の待つ札を描いた直後に呼ぶ。
 * 文字は、渡された札の並びの左右の中央で、一番上の札の上端より `textGap` 上に置く。札が無いか `look` が null なら何も描かない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {ReadonlyArray<import('./waitingCardView.js').WaitingCardLook>} cards 変わる札の見た目だけ（待つ札の全部ではない）
 * @param {import('../anim/heroChangeShow.js').HeroChangeLook|null} look 演出の値（始まる前は null）
 * @param {string} text 文字（`heroText.js` の `heroFormText`）
 * @returns {void}
 */
export function drawHeroChange(ctx, cards, look, text) {
  if (look === null || cards.length === 0) return;
  for (const card of cards) drawCardLight(ctx, card, look.light);
  if (look.call === null) return;
  const { textGap, font, textColor, strokeColor, strokeWidth, maxW } = HERO_CHANGE_LOOKS;
  const left = Math.min(...cards.map((card) => card.x));
  const right = Math.max(...cards.map((card) => card.x + card.w));
  const top = Math.min(...cards.map((card) => card.y));
  ctx.save();
  ctx.globalAlpha *= look.call.alpha;
  ctx.translate((left + right) / 2, top - textGap);
  ctx.scale(look.call.scale, look.call.scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font;
  ctx.lineJoin = 'round';
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = textColor;
  ctx.strokeText(text, 0, 0, maxW);
  ctx.fillText(text, 0, 0, maxW);
  ctx.restore();
}
