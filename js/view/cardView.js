/**
 * 責務: カード1枚の表（ジョーカーの札の表を含む。決まった数字は渡された値を出すだけ）・裏・めくれ（横幅を縮めた表裏）・空き枠・強調の枠・色の重ねなど、カード単位の見た目を描く。
 * 表の枠と裏はスプライト（spriteView.js）で描き、内訳・合計・ジョーカーの英雄の絵・レベル・強さは渡された値のまま描く。状態は変えず、ルール層は実行時に import しない。
 */

import { suitLook } from './suitStyle.js';
import { heroLook } from './heroStyle.js';
import { SPRITE_IDS, SIDES, drawSpriteCentered, drawSpriteStretched, drawUnitFit } from './spriteView.js';

const CORNER_RADIUS = 8;
const RANK_FONT = 'bold 24px sans-serif';
/** カードの短い辺に対する、スートの絵の長い辺の割合 */
const SUIT_ART_RATIO = 0.5;
const RANK_OFFSET_X = 8;
const RANK_OFFSET_Y = 6;
/**
 * 元の数字・内訳・合計の3つがそろえる文字の下の線（札の上端からの距離）。試遊で決め直す初期値。
 */
const RANK_BASELINE_Y = 27;
/** 内訳（+カード強化・+コンボ数値）の文字・元の数字の右に空ける幅・項の間の幅。試遊で決め直す初期値 */
const BREAKDOWN_FONT = 'bold 15px sans-serif';
const BREAKDOWN_GAP_X = 3;
const BREAKDOWN_ITEM_GAP_X = 3;
/** カード強化の色（オレンジ）・コンボ数値の色（水色）・内訳の縁取りの色と太さ。試遊で決め直す初期値 */
const BONUS_COLOR = '#ff8a1f';
const COMBO_COLOR = '#7fd4ff';
const BONUS_OUTLINE_COLOR = 'rgba(20, 20, 20, 0.9)';
const BONUS_OUTLINE_WIDTH = 3;
/** 右上の合計（強さ）の文字・色・縁取り・札の右端からの距離・左の内訳との間の幅。試遊で決め直す初期値 */
const TOTAL_FONT = 'bold 20px sans-serif';
const TOTAL_COLOR = '#ffffff';
/** 強さがそれ以上伸びないジョーカーの、右上の強さの色。試遊で決め直す初期値 */
const TOTAL_MAXED_COLOR = '#ff5a4a';
const TOTAL_OUTLINE_COLOR = '#222222';
const TOTAL_OUTLINE_WIDTH = 4;
const TOTAL_OFFSET_X = 7;
const TOTAL_GAP_X = 4;
/** 合計が変わったときの光り: 拡大の増分（光り 1 のとき 1 + この値 倍）・光りの色・ぼかしの最大。試遊で決め直す初期値 */
const TOTAL_GLOW_SCALE = 0.3;
const TOTAL_GLOW_COLOR = '#fff3a0';
const TOTAL_GLOW_BLUR = 14;
/** ジョーカーの札の中央の英雄の絵を収める矩形の、札の幅・高さに対する割合。試遊で決め直す初期値 */
const JOKER_ART_W_RATIO = 0.7;
const JOKER_ART_H_RATIO = 0.5;
/** ジョーカーの札の右下のレベルの文字・右端と下端の余白。試遊で決め直す初期値 */
const JOKER_LEVEL_FONT = 'bold 16px sans-serif';
const JOKER_LEVEL_OFFSET_X = 8;
const JOKER_LEVEL_OFFSET_Y = 6;
/** ジョーカーの札の表の文字（左上は決まった数字つき「4 Joker」・未定なら「Joker」、中央は英雄の絵がないときだけ「Joker」）。色（右下の「Lv◯」にも使う）・大きさは試遊で決め直す値 */
const JOKER_LABEL = 'Joker';
const JOKER_FONT = 'bold 20px sans-serif';
const JOKER_CENTER_FONT = 'bold 26px sans-serif';
export const JOKER_COLOR = '#7a3cc8';
const EMPTY_STROKE = '#8a9a8a';
const EMPTY_LINE_WIDTH = 2;
/** 空の列の枠の破線の形（線と間の長さ。drawEmptySlot が ctx.setLineDash に渡す）。 */
const EMPTY_DASH = [6, 5];
const EMPTY_FONT = '16px sans-serif';
const EMPTY_TEXT_COLOR = '#8a9a8a';
const HIGHLIGHT_LINE_WIDTH = 4;
const HIGHLIGHT_MARGIN = 3;

/**
 * 角丸矩形のパスを現在のパスとして作る（描画はしない）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 左端
 * @param {number} y 上端
 * @param {number} w 幅
 * @param {number} h 高さ
 * @param {number} r 角の半径
 * @returns {void}
 */
export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * 札の表に出す値（ルール層の答えをそのまま渡す。足し算・割り振り・強さの計算は描く側でしない）。どの項目も省略できる。
 * @typedef {Object} CardFaceValues
 * @property {import('../rules/release.js').CardTotal|null} [total] 数字の札の合計と内訳（null・省略なら左上の数字だけを描く。ジョーカーでは使わない）
 * @property {number|null} [jokerRank] ジョーカーの決まった数字（`game.jokerRank(card)` をそのまま。未定・ジョーカーでない札では null）
 * @property {import('../rules/heroes.js').JokerHero|null} [hero] ジョーカーの札に出す英雄の値（null・省略なら中央は「Joker」の文字）
 * @property {number} [glow] 合計の光りの強さ（0〜1。0・省略なら光らせない。数字の札の合計だけに使う）
 */

/**
 * 何も渡さないときの「札の表に出す値」（凍結した空の値）。
 * @type {Readonly<CardFaceValues>}
 */
export const NO_FACE = Object.freeze({});

/**
 * 右上の数字（数字の札の合計・ジョーカーの英雄の強さ）を右寄せで描き、文字の左端の x を返す。
 * glow が 0 より大きいときは、右下の点（右端・下の線）を軸に拡大して光らせる。左端の x は拡大しない大きさで返す。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 札の左端
 * @param {number} y 札の上端
 * @param {number} w 札の幅
 * @param {number} value 出す数
 * @param {number} glow 光りの強さ（0〜1）
 * @param {string} [color=TOTAL_COLOR] 文字の色
 * @returns {number} 文字の左端の x（拡大しない大きさ）
 */
function drawCornerTotal(ctx, x, y, w, value, glow, color = TOTAL_COLOR) {
  const text = String(value);
  const rightX = x + w - TOTAL_OFFSET_X;
  const baseY = y + RANK_BASELINE_Y;
  ctx.save();
  ctx.font = TOTAL_FONT;
  const width = ctx.measureText(text).width;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = TOTAL_OUTLINE_WIDTH;
  ctx.strokeStyle = TOTAL_OUTLINE_COLOR;
  ctx.fillStyle = color;
  ctx.translate(rightX, baseY);
  if (glow > 0) {
    const k = 1 + TOTAL_GLOW_SCALE * glow;
    ctx.scale(k, k);
    ctx.shadowColor = TOTAL_GLOW_COLOR;
    ctx.shadowBlur = TOTAL_GLOW_BLUR * glow;
  }
  ctx.strokeText(text, 0, 0);
  ctx.fillText(text, 0, 0);
  ctx.restore();
  return rightX - width;
}

/**
 * カードの表を描く。表の枠はスートごとのスプライト、その上に数字・合計・中央の絵を重ねる。
 * 数字の札: 左上に元の数字と内訳（+カード強化・+コンボ数値。0 の項は出さない）、右上に合計（`face.total.total`）、中央にスートの絵。
 * 内訳は合計の左端までに収まらなければ横に縮める。`face.total` がなければ左上の数字だけを描く。
 * ジョーカーの札（`card.joker === true`。札の形を読むだけ）: 左上に「Joker」（決まった数字があれば「4 Joker」）、中央に英雄の体の絵（`face.hero` がなければ「Joker」の文字）、右下に「Lv◯」、右上に強さ（`face.hero.power` が null でなければ。`face.hero.maxed` が真なら赤）。体の絵は今の姿（`face.hero.formId`）の絵。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 左端
 * @param {number} y 上端
 * @param {number} w 幅
 * @param {number} h 高さ
 * @param {import('../rules/card.js').Card} card 描くカード
 * @param {CardFaceValues} [face] 札の表に出す値（既定 NO_FACE）
 * @returns {void}
 */
export function drawCardFace(ctx, x, y, w, h, card, face = NO_FACE) {
  if (card.joker === true) {
    drawJokerFace(ctx, x, y, w, h, face);
    return;
  }
  const look = suitLook(card.suit);
  drawSpriteStretched(ctx, look.frame, x, y, w, h);

  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = look.color;
  ctx.font = RANK_FONT;
  const rankText = String(card.rank);
  const total = face.total ?? null;
  if (total === null) {
    ctx.textBaseline = 'top';
    ctx.fillText(rankText, x + RANK_OFFSET_X, y + RANK_OFFSET_Y);
    ctx.restore();
  } else {
    const baseY = y + RANK_BASELINE_Y;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(rankText, x + RANK_OFFSET_X, baseY);
    const rankWidth = ctx.measureText(rankText).width;
    ctx.restore();
    const totalLeft = drawCornerTotal(ctx, x, y, w, total.total, face.glow ?? 0);
    drawBreakdown(ctx, x + RANK_OFFSET_X + rankWidth + BREAKDOWN_GAP_X, baseY, totalLeft - TOTAL_GAP_X, total);
  }

  if (look.sprite !== null) {
    drawSpriteCentered(ctx, look.sprite, x + w / 2, y + h / 2, Math.min(w, h) * SUIT_ART_RATIO);
  }
}

/**
 * 内訳（+カード強化・+コンボ数値。0 の項は飛ばす）を左から並べて描く。自然な幅が使える幅を超えるときは横にだけ縮める。使える幅が 0 以下なら描かない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} startX 内訳の左端
 * @param {number} baseY 文字の下の線
 * @param {number} limitX 内訳の使える右端
 * @param {import('../rules/release.js').CardTotal} total 合計と内訳
 * @returns {void}
 */
function drawBreakdown(ctx, startX, baseY, limitX, total) {
  const items = [];
  if (total.upgrade > 0) items.push({ text: `+${total.upgrade}`, color: BONUS_COLOR });
  if (total.combo > 0) items.push({ text: `+${total.combo}`, color: COMBO_COLOR });
  const avail = limitX - startX;
  if (items.length === 0 || avail <= 0) return;
  ctx.save();
  ctx.font = BREAKDOWN_FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = BONUS_OUTLINE_WIDTH;
  ctx.strokeStyle = BONUS_OUTLINE_COLOR;
  let natural = 0;
  for (const item of items) {
    item.offset = natural;
    natural += ctx.measureText(item.text).width + BREAKDOWN_ITEM_GAP_X;
  }
  natural -= BREAKDOWN_ITEM_GAP_X;
  ctx.translate(startX, baseY);
  if (natural > avail) ctx.scale(avail / natural, 1);
  for (const item of items) {
    ctx.strokeText(item.text, item.offset, 0);
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, item.offset, 0);
  }
  ctx.restore();
}

/**
 * ジョーカーの札の表を描く（drawCardFace から呼ぶ）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 左端
 * @param {number} y 上端
 * @param {number} w 幅
 * @param {number} h 高さ
 * @param {CardFaceValues} face 札の表に出す値
 * @returns {void}
 */
function drawJokerFace(ctx, x, y, w, h, face) {
  drawSpriteStretched(ctx, SPRITE_IDS.cardFrontJoker, x, y, w, h);
  const hero = face.hero ?? null;
  const jokerRank = face.jokerRank ?? null;
  let maxWidth;
  if (hero !== null && hero.power !== null) {
    const left = drawCornerTotal(ctx, x, y, w, hero.power, 0, hero.maxed ? TOTAL_MAXED_COLOR : TOTAL_COLOR);
    maxWidth = Math.max(0, left - TOTAL_GAP_X - (x + RANK_OFFSET_X));
  }
  ctx.save();
  ctx.fillStyle = JOKER_COLOR;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = JOKER_FONT;
  ctx.fillText(jokerRank === null ? JOKER_LABEL : `${jokerRank} ${JOKER_LABEL}`, x + RANK_OFFSET_X, y + RANK_OFFSET_Y, maxWidth);
  if (hero === null) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = JOKER_CENTER_FONT;
    ctx.fillText(JOKER_LABEL, x + w / 2, y + h / 2);
  } else {
    const aw = w * JOKER_ART_W_RATIO;
    const ah = h * JOKER_ART_H_RATIO;
    drawUnitFit(ctx, heroLook(hero.formId).body, { x: x + (w - aw) / 2, y: y + (h - ah) / 2, w: aw, h: ah }, SIDES.own);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.font = JOKER_LEVEL_FONT;
    ctx.fillText(`Lv${hero.level}`, x + w - JOKER_LEVEL_OFFSET_X, y + h - JOKER_LEVEL_OFFSET_Y);
  }
  ctx.restore();
}

/**
 * カードの裏を、裏のスプライト（card_back）を矩形に合わせて描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 左端
 * @param {number} y 上端
 * @param {number} w 幅
 * @param {number} h 高さ
 * @returns {void}
 */
export function drawCardBack(ctx, x, y, w, h) {
  drawSpriteStretched(ctx, SPRITE_IDS.cardBack, x, y, w, h);
}

/**
 * カードの中心を軸に横幅だけ縮めて、裏か表を描く。scaleX が 0 以下なら何も描かない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 左端（縮める前の矩形）
 * @param {number} y 上端
 * @param {number} w 幅（縮める前）
 * @param {number} h 高さ
 * @param {import('../rules/card.js').Card} card 表を描くときのカード
 * @param {number} scaleX 横幅の比率（0〜1）
 * @param {boolean} faceUp true なら表、false なら裏
 * @param {CardFaceValues} [face] 表のときに drawCardFace へ渡す札の表に出す値（既定 NO_FACE）
 * @returns {void}
 */
export function drawCardFlip(ctx, x, y, w, h, card, scaleX, faceUp, face = NO_FACE) {
  if (scaleX <= 0) return;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(scaleX, 1);
  if (faceUp) drawCardFace(ctx, -w / 2, -h / 2, w, h, card, face);
  else drawCardBack(ctx, -w / 2, -h / 2, w, h);
  ctx.restore();
}

/**
 * 空き枠（点線の角丸枠と短い文字）を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 左端
 * @param {number} y 上端
 * @param {number} w 幅
 * @param {number} h 高さ
 * @param {string} label 枠の中央に出す短い文字（空文字なら出さない）
 * @returns {void}
 */
export function drawEmptySlot(ctx, x, y, w, h, label) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, CORNER_RADIUS);
  ctx.setLineDash(EMPTY_DASH);
  ctx.lineWidth = EMPTY_LINE_WIDTH;
  ctx.strokeStyle = EMPTY_STROKE;
  ctx.stroke();
  if (label) {
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = EMPTY_FONT;
    ctx.fillStyle = EMPTY_TEXT_COLOR;
    ctx.fillText(label, x + w / 2, y + h / 2);
  }
  ctx.restore();
}

/**
 * カードの角丸の形に色を重ねる（明滅などの色の重ね）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 左端
 * @param {number} y 上端
 * @param {number} w 幅
 * @param {number} h 高さ
 * @param {string} color 重ねる色（CSS 色文字列）
 * @param {number} alpha 濃さ（0〜1）
 * @returns {void}
 */
export function drawCardTint(ctx, x, y, w, h, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  roundRectPath(ctx, x, y, w, h, CORNER_RADIUS);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/**
 * 強調の枠（カードの外側を囲む太い角丸枠）を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} x 囲む対象の左端
 * @param {number} y 囲む対象の上端
 * @param {number} w 囲む対象の幅
 * @param {number} h 囲む対象の高さ
 * @param {string} color 枠の色（CSS 色文字列）
 * @returns {void}
 */
export function drawHighlight(ctx, x, y, w, h, color) {
  ctx.save();
  roundRectPath(
    ctx,
    x - HIGHLIGHT_MARGIN,
    y - HIGHLIGHT_MARGIN,
    w + HIGHLIGHT_MARGIN * 2,
    h + HIGHLIGHT_MARGIN * 2,
    CORNER_RADIUS + HIGHLIGHT_MARGIN,
  );
  ctx.lineWidth = HIGHLIGHT_LINE_WIDTH;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.restore();
}
