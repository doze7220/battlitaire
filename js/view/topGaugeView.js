/**
 * 責務: 画面の最上部のゲージ（城と敵の HP・城の減った最大 HP・敵の名前とレベルと「激昂」・「TURN」の区画と戦闘ごとのターン番号・攻城兵器の HP ゲージ）を描く。
 * 状態は変えず、値は呼ぶ側から受け取る。ルール層・anim は実行時に import しない。
 */

import { roundRectPath } from './cardView.js';
import { enemyLabelText, rageLabelText, siegeGaugeText } from './battleText.js';

/**
 * 最上部のゲージの描画に渡す値。
 * @typedef {Object} TopGaugeValues
 * @property {number} turn いまの敵との戦闘で何ターン目か（1 から）
 * @property {{ hp: number, maxHp: number, lostMaxHp?: number }} castle 城の HP（表示値）と本来の最大 HP と、減った最大 HP（表示値。省くと 0。HP ゲージの外側の端から塗る）
 * @property {{ name: string, hp: number, maxHp: number }} enemy 敵の名前と HP（表示値）と最大 HP
 * @property {number} level 敵のレベル（ステージの番号。名前に「Lv」を付けて描く）
 * @property {{ enraged: boolean, percent: number }} rage 敵の激昂（ルール層の RageStatus と同じ形。enraged のとき percent は倍率の百分率の整数）
 * @property {{ hp: number, maxHp: number }|null} [siege] 攻城兵器の HP（表示値）と最大 HP（兵器がなければ null か省く。あるときだけ右上の敵の予告の下にゲージと文字を描く。ゲージの空の部分は敵の HP ゲージと同じ色で左端が根元、文字は右詰め）
 */

/** @type {string} フェーズの見出しの文字。 */
const PHASE_LABEL = 'TURN';

/** @type {string} 「TURN」の区画の塗りの色（試遊で決め直す）。 */
const TURN_BOX_FILL = 'rgba(0, 0, 0, 0.45)';
/** @type {string} 「TURN」の区画の枠の色（試遊で決め直す）。 */
const TURN_BOX_STROKE = '#ffe680';
/** @type {number} 「TURN」の区画の枠の太さ（試遊で決め直す）。 */
const TURN_BOX_LINE_WIDTH = 3;
/** @type {number} 「TURN」の区画の角の丸み（試遊で決め直す）。 */
const TURN_BOX_RADIUS = 10;

/** @type {string} 城の HP ゲージの色（試遊で決め直す）。 */
const CASTLE_COLOR = '#3d8bff';
/** @type {string} 敵の HP ゲージの色（試遊で決め直す）。 */
const ENEMY_COLOR = '#e8453c';
/** @type {string} HP ゲージの空の部分の色（試遊で決め直す）。 */
const HP_EMPTY_COLOR = '#1c2130';
/** @type {string} 城の HP ゲージの、減った最大 HP の部分の色（濃い赤。試遊で決め直す）。 */
const CASTLE_LOST_COLOR = '#7a1420';
/** @type {string} ゲージの縁の色。 */
const EDGE_COLOR = 'rgba(0, 0, 0, 0.8)';
/** @type {number} ゲージの縁の線の太さ。 */
const EDGE_WIDTH = 2;
/** @type {string} 文字の縁取りの色。 */
const TEXT_STROKE_COLOR = '#101418';
/** @type {number} 文字の縁取りの線の太さ。 */
const TEXT_STROKE_WIDTH = 6;
/** @type {string} 文字の色。 */
const TEXT_COLOR = '#ffffff';
/** @type {string} HP の数字のフォント。 */
const HP_FONT = 'bold 28px sans-serif';
/** @type {string} 「PHASE」のフォント。 */
const PHASE_LABEL_FONT = 'bold 16px sans-serif';
/** @type {string} フェーズの番号のフォント。 */
const PHASE_VALUE_FONT = 'bold 30px sans-serif';

/** @type {string} 攻城兵器の HP ゲージの色（茶色の橙。試遊で決め直す）。 */
const SIEGE_COLOR = '#d0883a';
/** @type {string} 「攻城兵器 15」のフォント。 */
const SIEGE_FONT = 'bold 16px sans-serif';
/** @type {number} 「攻城兵器 15」の縁取りの線の太さ。 */
const SIEGE_TEXT_STROKE_WIDTH = 4;

/** @type {string} 敵の名前・「激昂」のフォント。 */
const ENEMY_LABEL_FONT = 'bold 20px sans-serif';
/** @type {number} 敵の名前・「激昂」の縁取りの線の太さ。 */
const ENEMY_LABEL_STROKE_WIDTH = 5;
/** @type {number} 激昂の間、敵の名前の右端と「激昂」の文字の左端の間に最低でも空ける幅（px。両方の縁取りの分を含む。試遊で決め直す）。 */
const RAGE_NAME_GAP = 10;
/** @type {string} 「激昂」の文字の色（試遊で決め直す）。 */
const RAGE_COLOR = '#ff7a4d';

/**
 * 値を 0〜1 に収める。
 * @param {number} v 値
 * @returns {number} 0〜1 に収めた値
 */
function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

/**
 * HP の満たす割合を求める。割合 = clamp(hp / maxHp, 0, 1)。maxHp が 0 以下なら 0。
 * @param {number} hp HP
 * @param {number} maxHp 最大 HP
 * @returns {number} 満たす割合（0〜1）
 */
function hpRatio(hp, maxHp) {
  if (!(maxHp > 0)) return 0;
  return clamp01(hp / maxHp);
}

/**
 * 根元の側から割合ぶんだけ塗る。fromRight が true なら右端が根元（左へ伸びる）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} bar ゲージの矩形
 * @param {number} ratio 満たす割合（0〜1）
 * @param {boolean} fromRight 右端を根元にするか
 * @param {string} color 塗る色
 * @returns {void}
 */
function fillFromRoot(ctx, bar, ratio, fromRight, color) {
  const w = bar.w * ratio;
  if (w <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(fromRight ? bar.x + bar.w - w : bar.x, bar.y, w, bar.h);
}

/**
 * HP ゲージを描く。空の部分を暗い色で塗り、外側の端から塗る部分（指定があるとき）を重ね、満ちた部分を外側の端から根元（中央）へ縮む形で塗り、縁を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} bar ゲージの矩形
 * @param {number} ratio 満たす割合（0〜1）
 * @param {boolean} fromRight 右端が根元か（城は true、敵は false）
 * @param {string} color 満たす部分の色
 * @param {number} [outerRatio] 外側の端（根元の反対の端）から塗る割合（0〜1。省くと塗らない）
 * @param {string} [outerColor] 外側の端から塗る部分の色（省くと塗らない）
 * @returns {void}
 */
function drawHpBar(ctx, bar, ratio, fromRight, color, outerRatio, outerColor) {
  ctx.fillStyle = HP_EMPTY_COLOR;
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  if (outerRatio !== undefined && outerColor !== undefined) fillFromRoot(ctx, bar, outerRatio, !fromRight, outerColor);
  fillFromRoot(ctx, bar, ratio, fromRight, color);
  ctx.strokeStyle = EDGE_COLOR;
  ctx.lineWidth = EDGE_WIDTH;
  ctx.strokeRect(bar.x, bar.y, bar.w, bar.h);
}

/**
 * 縁取りつきの白い文字を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} text 文字
 * @param {number} x 基準の x
 * @param {number} y 中心 y
 * @param {CanvasTextAlign} align 横の寄せ
 * @param {string} font フォント
 * @param {string} [color] 文字の色（省くと白）
 * @param {number} [strokeWidth] 縁取りの線の太さ（省くと TEXT_STROKE_WIDTH）
 * @param {number} [maxW] 文字の最大の幅（省くと縮めない）
 * @returns {void}
 */
function drawOutlinedText(ctx, text, x, y, align, font, color = TEXT_COLOR, strokeWidth = TEXT_STROKE_WIDTH, maxW) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = TEXT_STROKE_COLOR;
  ctx.fillStyle = color;
  if (maxW === undefined) {
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  } else {
    ctx.strokeText(text, x, y, maxW);
    ctx.fillText(text, x, y, maxW);
  }
}

/**
 * 「TURN」の区画（角丸の塗りと枠）を描く。文字より先に呼ぶ。
 * 押せるボタンの見た目。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} box 区画の矩形
 * @returns {void}
 */
function drawTurnBox(ctx, box) {
  roundRectPath(ctx, box.x, box.y, box.w, box.h, TURN_BOX_RADIUS);
  ctx.fillStyle = TURN_BOX_FILL;
  ctx.fill();
  ctx.strokeStyle = TURN_BOX_STROKE;
  ctx.lineWidth = TURN_BOX_LINE_WIDTH;
  ctx.stroke();
}

/**
 * 敵の名前とレベル（左詰め）と、激昂の間の「激昂」の文字（右詰め）を同じ行に描く。
 * 激昂の間は、名前の最大の幅を「激昂」の文字の左端の手前までに縮める（名前が長いときだけ字が横に詰まる）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').TopGaugeLayout} topLayout 最上部のゲージの配置
 * @param {string} nameText 敵の名前とレベルの文字
 * @param {string|null} rageText 「激昂」の文字（激昂していなければ null）
 * @returns {void}
 */
function drawEnemyLabel(ctx, topLayout, nameText, rageText) {
  const { enemyName, rage } = topLayout;
  let nameMaxW = enemyName.maxW;
  if (rageText !== null) {
    ctx.font = ENEMY_LABEL_FONT;
    const rageLeft = rage.x - ctx.measureText(rageText).width;
    nameMaxW = Math.min(nameMaxW, rageLeft - RAGE_NAME_GAP - enemyName.x);
  }
  drawOutlinedText(ctx, nameText, enemyName.x, enemyName.y, 'left', ENEMY_LABEL_FONT, TEXT_COLOR, ENEMY_LABEL_STROKE_WIDTH, nameMaxW);
  if (rageText !== null) {
    drawOutlinedText(ctx, rageText, rage.x, rage.y, 'right', ENEMY_LABEL_FONT, RAGE_COLOR, ENEMY_LABEL_STROKE_WIDTH);
  }
}

/**
 * 画面の最上部のゲージ（城と敵の HP・HP の数字・敵の名前とレベルと「激昂」・「TURN」の区画と戦闘ごとのターン番号）を描く。状態は変えない。
 * 左右の外側の端の HP の数字は縁取りの文字。敵の名前とレベルは左詰め、「激昂」は右詰め。段取りの間も攻防の演出中も同じ場所に描く。
 * 「激昂」は敵が激昂しているあいだだけ描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').TopGaugeLayout} topLayout 最上部のゲージの配置
 * @param {TopGaugeValues} values 表示する値
 * @returns {void}
 */
export function drawTopGauges(ctx, topLayout, values) {
  ctx.save();
  drawTurnBox(ctx, topLayout.turnBox);
  drawHpBar(
    ctx, topLayout.castleBar, hpRatio(values.castle.hp, values.castle.maxHp), true, CASTLE_COLOR,
    hpRatio(values.castle.lostMaxHp ?? 0, values.castle.maxHp), CASTLE_LOST_COLOR,
  );
  drawHpBar(ctx, topLayout.enemyBar, hpRatio(values.enemy.hp, values.enemy.maxHp), false, ENEMY_COLOR);
  drawOutlinedText(ctx, String(values.castle.hp), topLayout.castleValue.x, topLayout.castleValue.y, 'left', HP_FONT);
  drawOutlinedText(ctx, String(values.enemy.hp), topLayout.enemyValue.x, topLayout.enemyValue.y, 'right', HP_FONT);
  drawOutlinedText(ctx, PHASE_LABEL, topLayout.phaseLabel.x, topLayout.phaseLabel.y, 'center', PHASE_LABEL_FONT);
  drawEnemyLabel(
    ctx, topLayout, enemyLabelText(values.enemy.name, values.level),
    values.rage.enraged ? rageLabelText(values.rage.percent) : null,
  );
  if (values.siege !== undefined && values.siege !== null) {
    drawHpBar(ctx, topLayout.siegeBar, hpRatio(values.siege.hp, values.siege.maxHp), false, SIEGE_COLOR);
    drawOutlinedText(
      ctx, siegeGaugeText(values.siege.hp), topLayout.siegeText.x, topLayout.siegeText.y, 'right', SIEGE_FONT,
      TEXT_COLOR, SIEGE_TEXT_STROKE_WIDTH,
    );
  }
  drawOutlinedText(ctx, String(values.turn), topLayout.phaseValue.x, topLayout.phaseValue.y, 'center', PHASE_VALUE_FONT);
  ctx.restore();
}
