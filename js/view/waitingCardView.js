/**
 * 責務: 攻防の後まで待つ札（中央に並ぶ札と、そこへ向かう・そこから去る札）を、周りの光とともに渡された位置と倍率で描く。
 * 状態は変えず、位置・揺れ・どの札が待つかは決めない。ルール層は実行時に import しない。
 */

import { drawCardFace, roundRectPath, NO_FACE } from './cardView.js';
import { WAITING_CARD_LOOKS } from '../looks/waitingCardLooks.js';

/**
 * 描く札1枚の見た目。
 * @typedef {Object} WaitingCardLook
 * @property {import('../rules/card.js').Card} card 札
 * @property {import('../rules/heroes.js').JokerHero|null} [hero] 放った時の英雄の値（姿が変わった攻防では、`changeHeroes` で変わった後の値に替わる。あれば `faceOf` の `hero` より優先する）
 * @property {number} x 左端
 * @property {number} y 上端
 * @property {number} w 描く幅
 * @property {number} h 描く高さ
 * @property {number} scale 札の中身の倍率（枠・絵・文字を同じ割合で縮める。0 より大きい）
 * @property {number} glow 光の濃さの割合（0〜1。0 なら光を描かない）
 */

/**
 * 札の周りの淡い光を、少しずつ広げた角丸を薄く重ねて描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {WaitingCardLook} look 札の見た目
 * @returns {void}
 */
function drawGlow(ctx, look) {
  const { glowColor, glowSpread, glowAlpha, glowSteps, glowRadius } = WAITING_CARD_LOOKS;
  if (look.glow <= 0) return;
  ctx.save();
  ctx.globalAlpha *= glowAlpha * look.glow;
  ctx.fillStyle = glowColor;
  for (let i = glowSteps; i >= 1; i--) {
    const d = (glowSpread * i) / glowSteps;
    roundRectPath(ctx, look.x - d, look.y - d, look.w + d * 2, look.h + d * 2, glowRadius + d);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * 待っている札の並びを描く。並びは放った順で渡し、後ろから描いて先に放った札を手前にする。
 * 盤面と攻防の演出の両方がこの関数で描く。同じフレームに同じ札を2回渡さない（光が濃くなる）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {WaitingCardLook[]} cards 描く札（放った順）
 * @param {(card: import('../rules/card.js').Card) => import('./cardView.js').CardFaceValues} [faceOf] 札 → 札の表に出す値（既定は NO_FACE を返す）
 * @returns {void}
 */
export function drawWaitingCards(ctx, cards, faceOf = () => NO_FACE) {
  for (let i = cards.length - 1; i >= 0; i--) {
    const look = cards[i];
    const face = faceOf(look.card);
    const hero = look.hero ?? null;
    drawGlow(ctx, look);
    ctx.save();
    ctx.translate(look.x, look.y);
    ctx.scale(look.scale, look.scale);
    drawCardFace(ctx, 0, 0, look.w / look.scale, look.h / look.scale, look.card, hero === null ? face : { ...face, hero });
    ctx.restore();
  }
}
