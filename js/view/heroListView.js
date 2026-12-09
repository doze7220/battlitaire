/**
 * 責務: 英雄の一覧の窓の見た目（行の絵＝地と枠・体の絵・名前・レベル・印・説明の行、行に重ねる透明なボタンの押した見た目）を描く関数と、窓に渡す look（HERO_LIST_LOOK）を持つ。
 * 状態は変えず、渡された行（HeroRecordRow の形）・矩形と、配置（heroListLayout.js）・文字（heroText.js）・見た目の表（heroStyle.js）だけから描く。ルール層は JSDoc の型の参照だけ。
 */
import { MENU_LOOK } from './menuLook.js';
import { drawUnitFit, SIDES } from './spriteView.js';
import { heroLook } from './heroStyle.js';
import { roundRectPath } from './cardView.js';
import { HERO_LIST_TEXT, heroGuideLines, heroLevelText } from './heroText.js';
import { HERO_LIST_LAYOUT } from './heroListLayout.js';

/** 行の地の色。試遊で決め直す値。 @type {string} */
const ROW_FILL = '#2a2f3d';
/** 行の角の丸み。試遊で決め直す値。 @type {number} */
const ROW_RADIUS = 16;
/** ふつうの枠の色。試遊で決め直す値。 @type {string} */
const BORDER_COLOR = '#6b7388';
/** ふつうの枠の太さ。試遊で決め直す値。 @type {number} */
const BORDER_WIDTH = 3;
/** 選択中の枠の色（金）。試遊で決め直す値。 @type {string} */
const SELECTED_BORDER_COLOR = '#ffd84a';
/** 選択中の枠の太さ。試遊で決め直す値。 @type {number} */
const SELECTED_BORDER_WIDTH = 8;
/** 未解放の枠の色（暗い）。試遊で決め直す値。 @type {string} */
const LOCKED_BORDER_COLOR = '#3a3e4a';
/** 未解放の行の地の色（暗い）。試遊で決め直す値。 @type {string} */
const LOCKED_FILL = '#1a1d26';
/** 未解放の体の絵の不透明度。試遊で決め直す値。 @type {number} */
const LOCKED_ALPHA = 0.35;
/** 名前のフォント（太字）。試遊で決め直す値。 @type {string} */
const NAME_FONT = 'bold 44px sans-serif';
/** 名前の色。試遊で決め直す値。 @type {string} */
const NAME_COLOR = '#ffffff';
/** レベルのフォント。試遊で決め直す値。 @type {string} */
const LEVEL_FONT = '32px sans-serif';
/** レベルの色。試遊で決め直す値。 @type {string} */
const LEVEL_COLOR = '#d8dcea';
/** 印（選択中・未解放）のフォント。試遊で決め直す値。 @type {string} */
const BADGE_FONT = 'bold 30px sans-serif';
/** 選択中の印の色。試遊で決め直す値。 @type {string} */
const SELECTED_BADGE_COLOR = '#ffd84a';
/** 未解放の印の色。試遊で決め直す値。 @type {string} */
const LOCKED_BADGE_COLOR = '#9aa0b0';
/** 説明の行のフォント。試遊で決め直す値。 @type {string} */
const GUIDE_FONT = '28px sans-serif';
/** 説明の行の色。試遊で決め直す値。 @type {string} */
const GUIDE_COLOR = '#c4c9d8';
/** 押している間に重ねる色。試遊で決め直す値。 @type {string} */
const PRESSED_FILL = 'rgba(255, 255, 255, 0.18)';

/**
 * 英雄の一覧の行1つの絵を描く（地と枠 → 体の絵 → 名前 → レベル → 印 → 説明の行）。
 * 渡された行と矩形、配置・文字・見た目の表だけを使い、状態は変えない。英雄の識別子で分岐しない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} rect 行の画面の矩形（MenuPicture が渡す）
 * @param {{ id: string, name: string, level: number, maxLevel: number, unlocked: boolean, selected: boolean }} row 一覧の行（HeroRecordRow の形）
 * @returns {void}
 */
export function drawHeroRow(ctx, rect, row) {
  const L = HERO_LIST_LAYOUT.row;
  ctx.save();
  // 地と枠
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, ROW_RADIUS);
  ctx.fillStyle = row.unlocked ? ROW_FILL : LOCKED_FILL;
  ctx.fill();
  if (row.selected) {
    ctx.strokeStyle = SELECTED_BORDER_COLOR;
    ctx.lineWidth = SELECTED_BORDER_WIDTH;
  } else {
    ctx.strokeStyle = row.unlocked ? BORDER_COLOR : LOCKED_BORDER_COLOR;
    ctx.lineWidth = BORDER_WIDTH;
  }
  // 枠は線の太さの半分だけ内側に寄せ、外側半分が領域の切り取りで欠けないようにする
  const lw = ctx.lineWidth;
  roundRectPath(ctx, rect.x + lw / 2, rect.y + lw / 2, rect.w - lw, rect.h - lw, Math.max(0, ROW_RADIUS - lw / 2));
  ctx.stroke();

  // 体の絵
  ctx.save();
  if (!row.unlocked) ctx.globalAlpha = LOCKED_ALPHA;
  // 絵の実際の範囲を矩形に収めて描く（英雄は自軍の側なので反転しない）
  drawUnitFit(ctx, heroLook(row.id).body, {
    x: rect.x + L.body.x,
    y: rect.y + L.body.y,
    w: L.body.width,
    h: L.body.height,
  }, SIDES.own);
  ctx.restore();

  // 文字
  const textW = Math.max(0, rect.w - L.textX - L.pad);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = NAME_FONT;
  ctx.fillStyle = NAME_COLOR;
  ctx.fillText(row.name, rect.x + L.textX, rect.y + L.nameY, textW);
  ctx.font = LEVEL_FONT;
  ctx.fillStyle = LEVEL_COLOR;
  ctx.fillText(heroLevelText(row.level, row.maxLevel), rect.x + L.textX, rect.y + L.levelY, textW);
  if (row.selected || !row.unlocked) {
    ctx.font = BADGE_FONT;
    ctx.fillStyle = row.selected ? SELECTED_BADGE_COLOR : LOCKED_BADGE_COLOR;
    ctx.fillText(row.selected ? HERO_LIST_TEXT.selected : HERO_LIST_TEXT.locked, rect.x + L.textX, rect.y + L.badgeY, textW);
  }

  // 説明の行
  const guideW = Math.max(0, rect.w - L.guideX - L.pad);
  ctx.font = GUIDE_FONT;
  ctx.fillStyle = GUIDE_COLOR;
  heroGuideLines(row.id).forEach((line, i) => {
    ctx.fillText(line, rect.x + L.guideX, rect.y + L.guideY + i * L.guidePitch, guideW);
  });
  ctx.restore();
}

/**
 * 押す所（行の絵に重ねる透明なボタン）の見た目。押している（かつ押せる）ときだけ矩形を薄く塗り、それ以外は何も描かない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, width: number, height: number, pressed: boolean, enabled: boolean }} info エンジンが渡すボタンの情報
 * @returns {void}
 */
function drawPressOverlay(ctx, info) {
  if (!(info.pressed && info.enabled)) return;
  ctx.save();
  ctx.fillStyle = PRESSED_FILL;
  roundRectPath(ctx, info.x, info.y, info.width, info.height, ROW_RADIUS);
  ctx.fill();
  ctx.restore();
}

/**
 * 英雄の一覧の窓の見た目（Ui.createWindow の look に渡す）。
 * この look はこの窓の value・button の全部に効く（英雄の一覧の窓の部品は行の絵（MenuPicture を返す表示）と押す所だけなので、
 * value は MENU_LOOK.value の絵を描く分だけが使われる）。value は MENU_LOOK.value をそのまま渡し、MenuPicture を描く処理は書き写さない。
 */
export const HERO_LIST_LOOK = Object.freeze({ value: MENU_LOOK.value, button: drawPressOverlay });
