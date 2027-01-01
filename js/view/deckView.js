/**
 * 責務: 山札（一番上の表またはめくれ・その上に重ねる裏の札の重なり・選択枠・「捨てる」表示）と捨て札（一番上の表・縁の重なり・枚数・ジョーカーの印）の見た目を描く。
 * 山札の左下に精鋭の確率と能力を出す。予言者の常駐で持ち上げた2枚目以降（表向き）も描く。状態は変えず、ルール層は実行時に import しない。
 */

import { JOKER_COLOR, NO_FACE, drawCardBack, drawCardFace, drawCardFlip, drawEmptySlot, drawHighlight, roundRectPath } from './cardView.js';
import { ELITE_BODY_COLOR, ELITE_ACCENT_COLOR } from './eliteStyle.js';
import { suitLook } from './suitStyle.js';

const ELITE_FONT = 'bold 12px sans-serif';
const ELITE_COLOR = '#ffffff';
const ELITE_MARGIN = 2;
const ELITE_PAD = 2;
const ELITE_DOT_R = 4;
const ELITE_DOT_GAP = 2;
const ELITE_BOARD_H = 18;
const ELITE_BOARD_FILL = 'rgba(0, 0, 0, 0.6)';
const ELITE_BOARD_CORNER = 4;

const SELECT_COLOR = '#ffd84a';
const EMPTY_LABEL = '空';
const DISCARD_LABEL = '捨て札';
const DISCARD_CORNER = 8;
/** 捨て札の下の札の縁の線の色と太さ。ずらす幅がこの値（px）より狭いときは、線で色がつぶれるので引かない。試遊で決め直す */
const DISCARD_EDGE_LINE_COLOR = 'rgba(0, 0, 0, 0.55)';
const DISCARD_EDGE_LINE_WIDTH = 1;
const DISCARD_EDGE_LINE_MIN_STEP = 2.5;
/** 捨て札の枚数の板の塗り・数字の色とフォント。試遊で決め直す */
const DISCARD_PLATE_FILL = '#3b3f3b';
const DISCARD_COUNT_COLOR = '#ffffff';
const DISCARD_COUNT_FONT = 'bold 18px sans-serif';
/** ジョーカーが混ざっている印（丸に「J」）の文字・フォント・半径・板との間。試遊で決め直す */
const DISCARD_JOKER_TEXT = 'J';
const DISCARD_JOKER_FONT = 'bold 13px sans-serif';
const DISCARD_JOKER_R = 9;
const DISCARD_JOKER_GAP = 4;
const BAND_TEXT = '捨てる';
const BAND_H = 36;
const BAND_FILL = 'rgba(160, 30, 30, 0.85)';
const BAND_FONT = 'bold 20px sans-serif';
const BAND_COLOR = '#ffffff';

/**
 * 山札の表示用の状態。
 * @typedef {Object} DeckViewState
 * @property {boolean} selected 選択中か
 * @property {boolean} discardMode 「捨てる」の帯を出すか
 * @property {{ scaleX: number, faceUp: boolean }|null} [flip] めくれ中の見た目（null か未指定なら普通の表）
 * @property {(card: import('../rules/card.js').Card) => import('./cardView.js').CardFaceValues} [faceOf] 札 → 札の表に出す値（未指定なら NO_FACE を返す）
 * @property {{ percent: number, power: number, capped: boolean, raised: boolean }|null} [elite] そのスートの精鋭の状態（null か未指定、または percent が 0 なら出さない）
 * @property {{ cards: import('../rules/card.js').Card[], lift: number }|null} [peek] 持ち上げて見せる札（先頭が2枚目。ルール層の `game.peekCards` の答え）と持ち上がりの割合（0〜1。`DeckPeek.look()`）。null か未指定なら持ち上げない
 */

/**
 * 山札を描く。見えるカードの先頭を表で描き、その上へ裏の札を重ねて残りの枚数を見せる。空なら空き枠と「空」（重なりは描かない）。左下には精鋭の角の表示（elite があり percent が 0 でないとき）を出す。
 * 描く順は「裏の札の重なり → 持ち上げた札 → 表の札（めくれ）／空き枠 → 精鋭の角 → 選択枠 → 「捨てる」の帯」。
 * 裏の札は遠い札から手前の札の順に、`stack.step` ずつ上へずらして描く（表の札が一番手前）。持ち上げた札（`peek`）は遠い札から手前の札の順に、k 枚目（1 から）を `stack.peekStep × k × lift` だけ上へずらして表向きに描く（`lift` が 0 なら表の札の後ろに隠れる）。渡された値は読むだけで書き換えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} rect 山札の表の札の矩形（裏の札の重なりはこの上へ伸びる）
 * @param {import('../rules/card.js').Card[]} visibleCards 見えるカード（先頭が一番上）
 * @param {number} hiddenCount 見えない残りの枚数（重ねる裏の札の枚数。`stack.maxCards` を上限にする）
 * @param {import('./layout.js').DeckStackLayout} stack 裏の札の重なりの形（`Layout.deckStack`）
 * @param {DeckViewState} state 表示用の状態
 * @returns {void}
 */
export function drawDeck(ctx, rect, visibleCards, hiddenCount, stack, { selected, discardMode, flip, faceOf = () => NO_FACE, elite = null, peek = null }) {
  const { x, y, w, h } = rect;
  if (visibleCards.length === 0) {
    drawEmptySlot(ctx, x, y, w, h, EMPTY_LABEL);
  } else {
    const backs = Math.min(Math.max(0, hiddenCount), stack.maxCards);
    for (let k = backs; k >= 1; k--) drawCardBack(ctx, x, y - stack.step * k, w, h);
    if (peek !== null && peek.cards.length > 0) {
      for (let k = peek.cards.length; k >= 1; k--) {
        const card = peek.cards[k - 1];
        drawCardFace(ctx, x, y - stack.peekStep * k * peek.lift, w, h, card, faceOf(card));
      }
    }
    const face = faceOf(visibleCards[0]);
    if (flip) drawCardFlip(ctx, x, y, w, h, visibleCards[0], flip.scaleX, flip.faceUp, face);
    else drawCardFace(ctx, x, y, w, h, visibleCards[0], face);
  }
  if (elite !== null && elite.percent > 0) drawEliteCorner(ctx, rect, elite);
  if (selected) drawHighlight(ctx, x, y, w, h, SELECT_COLOR);
  if (discardMode) {
    ctx.save();
    ctx.fillStyle = BAND_FILL;
    ctx.fillRect(x, y + (h - BAND_H) / 2, w, BAND_H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = BAND_FONT;
    ctx.fillStyle = BAND_COLOR;
    ctx.fillText(BAND_TEXT, x + w / 2, y + h / 2);
    ctx.restore();
  }
}

/**
 * 山札の矩形の左下に、青い丸・確率「20%」・能力「 +2」（能力を取っているとき）を暗い板の上に描く。
 * 札がめくれても動かず、札の左下の数字・マークに重なる。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} rect 山札の表の札の矩形
 * @param {{ percent: number, power: number, capped: boolean, raised: boolean }} elite 精鋭の状態
 * @returns {void}
 */
function drawEliteCorner(ctx, rect, elite) {
  const { x, y, h } = rect;
  const percentText = `${elite.percent}%`;
  const powerText = elite.raised ? ` +${elite.power}` : '';
  ctx.save();
  ctx.font = ELITE_FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const percentW = ctx.measureText(percentText).width;
  const powerW = powerText === '' ? 0 : ctx.measureText(powerText).width;
  const boardX = x + ELITE_MARGIN;
  const boardY = y + h - ELITE_MARGIN - ELITE_BOARD_H;
  const boardW = ELITE_PAD * 2 + ELITE_DOT_R * 2 + ELITE_DOT_GAP + percentW + powerW;
  const midY = boardY + ELITE_BOARD_H / 2;
  roundRectPath(ctx, boardX, boardY, boardW, ELITE_BOARD_H, ELITE_BOARD_CORNER);
  ctx.fillStyle = ELITE_BOARD_FILL;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(boardX + ELITE_PAD + ELITE_DOT_R, midY, ELITE_DOT_R, 0, Math.PI * 2);
  ctx.fillStyle = ELITE_BODY_COLOR;
  ctx.fill();
  const textX = boardX + ELITE_PAD + ELITE_DOT_R * 2 + ELITE_DOT_GAP;
  ctx.fillStyle = elite.capped ? ELITE_ACCENT_COLOR : ELITE_COLOR;
  ctx.fillText(percentText, textX, midY);
  if (powerText !== '') {
    ctx.fillStyle = ELITE_COLOR;
    ctx.fillText(powerText, textX + percentW, midY);
  }
  ctx.restore();
}

/**
 * 捨て札を描く。一番上の札を表で、下の札は縁だけを上へずらして重ねる（縁はスートの色、ジョーカーは別の色）。枚数は札の下寄りの板に出し、ジョーカーが混ざっていれば板の左に印を付ける。0枚なら空き枠。
 * ずらす幅は `stack.step`。全部が `stack.room` に収まらない枚数になったら、収まる幅まで詰める。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} rect 一番上の札の矩形（下の札の重なりはこの上へ伸びる）
 * @param {import('../rules/card.js').Card[]} cards 捨て札にある札（最後が一番上。着いていない札は呼ぶ側が除く）
 * @param {import('./layout.js').DiscardStackLayout} stack 重なりの形と枚数の板（`Layout.discardStack`）
 * @param {(card: import('../rules/card.js').Card) => import('./cardView.js').CardFaceValues} faceOf 札 → 札の表に出す値
 * @returns {void}
 */
export function drawDiscard(ctx, rect, cards, stack, faceOf) {
  const { x, y, w, h } = rect;
  if (cards.length === 0) {
    drawEmptySlot(ctx, x, y, w, h, DISCARD_LABEL);
    return;
  }
  const under = cards.length - 1;
  const step = under === 0 ? 0 : Math.min(stack.step, stack.room / under);
  ctx.save();
  ctx.lineWidth = DISCARD_EDGE_LINE_WIDTH;
  ctx.strokeStyle = DISCARD_EDGE_LINE_COLOR;
  for (let i = 0; i < under; i++) {
    const card = cards[i];
    roundRectPath(ctx, x, y - step * (under - i), w, h, DISCARD_CORNER);
    ctx.fillStyle = card.joker === true ? JOKER_COLOR : suitLook(card.suit).color;
    ctx.fill();
    if (step >= DISCARD_EDGE_LINE_MIN_STEP) ctx.stroke();
  }
  ctx.restore();
  const top = cards[under];
  drawCardFace(ctx, x, y, w, h, top, faceOf(top));
  drawDiscardCount(ctx, stack.count, cards.length, cards.some((card) => card.joker === true));
}

/**
 * 捨て札の枚数の板と、ジョーカーが混ざっている印（板の左の丸に「J」）を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} plate 板の矩形
 * @param {number} count 枚数
 * @param {boolean} hasJoker ジョーカーが混ざっているか
 * @returns {void}
 */
function drawDiscardCount(ctx, plate, count, hasJoker) {
  const midY = plate.y + plate.h / 2;
  ctx.save();
  roundRectPath(ctx, plate.x, plate.y, plate.w, plate.h, plate.h / 2);
  ctx.fillStyle = DISCARD_PLATE_FILL;
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = DISCARD_COUNT_COLOR;
  ctx.font = DISCARD_COUNT_FONT;
  ctx.fillText(String(count), plate.x + plate.w / 2, midY);
  if (hasJoker) {
    const cx = plate.x - DISCARD_JOKER_GAP - DISCARD_JOKER_R;
    ctx.beginPath();
    ctx.arc(cx, midY, DISCARD_JOKER_R, 0, Math.PI * 2);
    ctx.fillStyle = JOKER_COLOR;
    ctx.fill();
    ctx.strokeStyle = DISCARD_COUNT_COLOR;
    ctx.lineWidth = DISCARD_EDGE_LINE_WIDTH;
    ctx.stroke();
    ctx.fillStyle = DISCARD_COUNT_COLOR;
    ctx.font = DISCARD_JOKER_FONT;
    ctx.fillText(DISCARD_JOKER_TEXT, cx, midY);
  }
  ctx.restore();
}
