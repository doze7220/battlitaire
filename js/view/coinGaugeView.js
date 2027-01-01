/**
 * 責務: 行動のゲージのすぐ下の、金貨のゲージ（ブロック・「GOLD」のラベル・満タンの数のバッジ。弓兵・罠に換える間は「BOW」「TRAP」の見た目）と、ターンの頭の金貨の「+N」の印を描く。
 * 状態は変えず、値は呼ぶ側から受け取る。ルール層・anim は実行時に import しない。位置は配置（`Layout.coinGauge`）が持つ。
 */

import { suitLook } from './suitStyle.js';

/**
 * 金貨のゲージの描画に渡す値。
 * @typedef {Object} CoinGaugeValues
 * @property {number} coins 金貨の表示値
 * @property {number} per 満タンの金貨（1 ブロック＝金貨 1 枚）
 * @property {{ amount: number, alpha: number, rise: number }|null} income ターンの頭の金貨の「+N」の印（`amount` は足した量、`alpha` は濃さ、`rise` は浮いた高さ（px））。null なら描かない
 * @property {string|null} into 効いている控えの英雄が金貨を換える先（`'bowmen'`・`'traps'`。null は換えない）。文字とマスの色を `COIN_INTO_LOOKS` で選ぶ
 */

/** ブロックの縁の色。 */
const EDGE_COLOR = 'rgba(0, 0, 0, 0.8)';
/** ブロックの縁の線の太さ。 */
const EDGE_WIDTH = 2;
/** 空のブロックの色（行動のゲージの空のブロックと同じ。試遊で決め直す）。 */
const EMPTY_COLOR = 'rgba(255, 255, 255, 0.12)';
/** 文字の縁取りの色。 */
const TEXT_STROKE_COLOR = '#101418';
/** ラベルのフォント（試遊で決め直す）。 */
const LABEL_FONT = 'bold 13px sans-serif';
/** ラベルとバッジの数字の縁取りの線の太さ。 */
const LABEL_STROKE_WIDTH = 4;
/** 換えないときの見え方（ラベルの文字・基本の色（金貨のスートの色）・満タンを超えた分を重ねる色。重ねる色はラベルの文字にも使う）。 */
const COIN_LOOK = Object.freeze({ label: 'GOLD', base: '#e0a030', over: '#fff0a0' });
/** 金貨が換わる間の見え方（換わる先ごと。項目は `COIN_LOOK` と同じ）。基本の色は弓兵が剣、罠が盾のスートの色。重ねる色はその明るい色（試遊で決め直す）。 */
const COIN_INTO_LOOKS = Object.freeze({
  bowmen: Object.freeze({ label: 'BOW', base: suitLook('sword').color, over: '#ffb0a8' }),
  traps: Object.freeze({ label: 'TRAP', base: suitLook('shield').color, over: '#b0d4ff' }),
});
/** バッジの塗りの色。 */
const BADGE_COLOR = '#e02424';
/** バッジの縁の色（塗ったブロックの上でも見えるよう白。試遊で決め直す）。 */
const BADGE_EDGE_COLOR = '#ffffff';
/** バッジの縁の線の太さ。 */
const BADGE_EDGE_WIDTH = 1.5;
/** バッジを1つずつ並べる最大の個数（最後のブロックの中に収まる数）。超えたら丸1つと「×N」にまとめる。試遊で決め直す。 */
const BADGE_MAX = 5;
/** まとめたバッジの数字「×N」のフォント（試遊で決め直す）。 */
const BADGE_COUNT_FONT = 'bold 16px sans-serif';
/** 「+N」の印のフォント（試遊で決め直す）。 */
const INCOME_FONT = 'bold 22px sans-serif';
/** 「+N」の印の縁取りの線の太さ。 */
const INCOME_STROKE_WIDTH = 5;
/** 「+N」の印の中心と、ゲージの上端との間（px。試遊で決め直す）。 */
const INCOME_GAP = 14;

/**
 * 縁取りの文字を描く（縦は中央）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} text 文字
 * @param {number} x 基準の x
 * @param {number} y 中心 y
 * @param {CanvasTextAlign} align 横の寄せ
 * @param {string} font フォント
 * @param {string} color 文字の色
 * @param {number} strokeWidth 縁取りの線の太さ
 * @returns {void}
 */
function drawOutlinedText(ctx, text, x, y, align, font, color, strokeWidth) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = TEXT_STROKE_COLOR;
  ctx.fillStyle = color;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

/**
 * バッジの赤い丸を1つ描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').Rect} r バッジの矩形
 * @returns {void}
 */
function drawBadge(ctx, r) {
  ctx.beginPath();
  ctx.arc(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, 0, Math.PI * 2);
  ctx.fillStyle = BADGE_COLOR;
  ctx.fill();
  ctx.strokeStyle = BADGE_EDGE_COLOR;
  ctx.lineWidth = BADGE_EDGE_WIDTH;
  ctx.stroke();
}

/**
 * ブロックを描く。v = max(0, floor(coins))。v < per は先頭（左端）から v 個を基本の色で塗り、v >= per は全部を基本の色で塗って、先頭から v % per 個を別の色で重ねる。per が 0 以下なら空のブロックだけ。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').Rect[]} blocks ブロックの矩形（先頭が左端）
 * @param {number} v 金貨の数
 * @param {number} per 満タンの金貨
 * @param {{ base: string, over: string }} look 色
 * @returns {void}
 */
function drawBlocks(ctx, blocks, v, per, look) {
  const baseCount = per > 0 ? Math.min(blocks.length, v) : 0;
  const overCount = per > 0 && v >= per ? v % per : 0;
  blocks.forEach((r, i) => {
    ctx.fillStyle = i < overCount ? look.over : i < baseCount ? look.base : EMPTY_COLOR;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = EDGE_COLOR;
    ctx.lineWidth = EDGE_WIDTH;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
  });
}

/**
 * 金貨のゲージを描く（ブロック → ラベル → バッジ → 「+N」の印）。状態は変えない。
 * バッジの数は満タンの数 floor(v / per)。`BADGE_MAX` 個以下なら赤い丸をその数だけ右端から並べ、超えたら右端の丸1つと「×N」を描く。
 * 「+N」の印は、先頭のブロックの右端の上に、浮いた分 `rise` だけ上げ、`alpha` で薄くして描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').CoinGaugeLayout} layout 金貨のゲージの配置
 * @param {CoinGaugeValues} values 表示する値
 * @returns {void}
 */
export function drawCoinGauge(ctx, layout, { coins, per, income, into }) {
  const look = into === null ? COIN_LOOK : COIN_INTO_LOOKS[into];
  const v = Math.max(0, Math.floor(coins));
  ctx.save();
  drawBlocks(ctx, layout.blocks, v, per, look);
  drawOutlinedText(ctx, look.label, layout.label.x, layout.label.y, 'left', LABEL_FONT, look.over, LABEL_STROKE_WIDTH);
  const fulls = per > 0 ? Math.floor(v / per) : 0;
  if (fulls > BADGE_MAX) {
    drawBadge(ctx, layout.badge(0));
    drawOutlinedText(ctx, `×${fulls}`, layout.badgeCount.x, layout.badgeCount.y, 'right', BADGE_COUNT_FONT, look.over, LABEL_STROKE_WIDTH);
  } else {
    for (let i = 0; i < fulls; i++) drawBadge(ctx, layout.badge(i));
  }
  const root = layout.blocks[0];
  if (income !== null && root !== undefined) {
    ctx.globalAlpha = Math.min(1, Math.max(0, income.alpha));
    drawOutlinedText(ctx, `+${income.amount}`, root.x + root.w, root.y - INCOME_GAP - income.rise, 'right', INCOME_FONT, look.over, INCOME_STROKE_WIDTH);
  }
  ctx.restore();
}
