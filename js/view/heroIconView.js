/**
 * 責務: 英雄のアイコン1つ（地と絵・暗くする幕・見ている枠・選ばれている枠・★・短いレベル・選ばれている印の文字（開く側が決める）・休みの「あと N」）を描く。
 * 状態は変えず、渡された行・矩形・焼き付けと、配置（heroListLayout.js）・文字（heroText.js）だけから描く。名前と説明の文は描かない。
 */
import { roundRectPath } from './cardView.js';
import { drawHeroFigure } from './heroFigure.js';
import { HERO_LIST_LAYOUT } from './heroListLayout.js';
import { heroShortLevelText, heroShortRestText, heroStarText } from './heroText.js';

/** 暗くする幕の色。試遊で決め直す値。 @type {string} */
const DIM_FILL = 'rgba(0, 0, 0, 0.55)';
/** 見ている枠の色（白）。試遊で決め直す値。 @type {string} */
const VIEWED_COLOR = '#ffffff';
/** 選ばれている枠の色（金）。試遊で決め直す値。 @type {string} */
const SELECTED_COLOR = '#ffd84a';
/** 枠の太さ（見ている枠・選ばれている枠とも）。試遊で決め直す値。 @type {number} */
const FRAME_WIDTH = 4;
/** 文字の縁取りの色。試遊で決め直す値。 @type {string} */
const OUTLINE_COLOR = '#000000';
/** 文字の縁取りの太さ。試遊で決め直す値。 @type {number} */
const OUTLINE_WIDTH = 4;
/** ★のフォント。試遊で決め直す値。 @type {string} */
const STAR_FONT = 'bold 22px sans-serif';
/** ★の色。試遊で決め直す値。 @type {string} */
const STAR_COLOR = '#ffd84a';
/** 短いレベルのフォント。試遊で決め直す値。 @type {string} */
const LEVEL_FONT = 'bold 22px sans-serif';
/** 短いレベルの色。試遊で決め直す値。 @type {string} */
const LEVEL_COLOR = '#ffffff';
/** 「選択中」のフォント。試遊で決め直す値。 @type {string} */
const SELECTED_FONT = 'bold 18px sans-serif';
/** 「選択中」の色。試遊で決め直す値。 @type {string} */
const SELECTED_TEXT_COLOR = '#ffd84a';

/** 休みの「あと N」のフォント。試遊で決め直す値。 @type {string} */
const REST_FONT = 'bold 26px sans-serif';
/** 休みの「あと N」の色。試遊で決め直す値。 @type {string} */
const REST_COLOR = '#ffffff';

/**
 * アイコン1つの描く内容。
 * `silhouette` は未解放のときに描く焼き付け（`iconParts.picture` の大きさで作ったもの。解放済みや未作成なら null）。
 * @typedef {Object} HeroIconInfo
 * @property {{ id: string, unlocked: boolean, star: number, level: number, selected: boolean, rest?: number }} row 一覧の行（HeroRecordRow の形。休みのある場所から開くときは `rest` も持つ）
 * @property {boolean} viewed 説明に見ている英雄か
 * @property {boolean} dimmed 暗くする条件に当たるか（開く側が決める）
 * @property {string|null} badge 右下に出す印の文字（「選択中」「2人目」など。開く側が決める。null なら描かない）
 * @property {{ draw: function(CanvasRenderingContext2D): void }|null} silhouette 未解放のときに描く焼き付け
 */

/**
 * 縁取りつきの文字を描く（先に `strokeText`、後に `fillText`）。
 * @param {CanvasRenderingContext2D} ctx 描画先（font・textAlign・textBaseline は設定済み）
 * @param {string} text 文字
 * @param {number} x 位置 x
 * @param {number} y 位置 y
 * @param {string} color 文字の色
 * @returns {void}
 */
function outlinedText(ctx, text, x, y, color) {
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = OUTLINE_WIDTH;
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/**
 * 枠の線を、矩形の内側 `offset` の所に描く（線の太さの半分だけ内側に寄せ、矩形の外へはみ出さない）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, width: number, height: number }} box アイコンの矩形
 * @param {number} offset 矩形の縁から枠の外側までの距離
 * @param {string} color 線の色
 * @param {number} radius アイコンの角の半径
 * @returns {void}
 */
function strokeInner(ctx, box, offset, color, radius) {
  const half = FRAME_WIDTH / 2;
  const d = offset + half;
  ctx.strokeStyle = color;
  ctx.lineWidth = FRAME_WIDTH;
  roundRectPath(ctx, box.x + d, box.y + d, box.width - d * 2, box.height - d * 2, Math.max(0, radius - d));
  ctx.stroke();
}

/**
 * 英雄のアイコン1つを描く（地と絵 → 暗くする幕 → 枠 → ★ → レベル → 休み → 選択中）。
 * `rect` は MenuPicture が渡す `{ x, y, w, h }`。状態は変えず、英雄の識別子で分岐しない。
 * 見ている枠（白）は外側、選ばれている枠（金）はいつも `FRAME_WIDTH` だけ一段内側に描き、どちらも `rect` の内側に収める。
 * 絵の矩形は `iconParts.picture` を読み（焼き付ける側と同じ。ここで `pad` を引き直さない）、文字の位置も `iconParts` を読む。
 * 印（`icon.badge`。null なら描かない）は右下のレベルの一段上（左寄せ）に置き、重ならない。
 * 解放済みで `row.rest` が 1 以上なら、暗くする幕の上の中央に「あと N」を縁取りの太字で描く（`rest` を持たない行・未解放では描かない）。
 * 金の枠は `icon.row.selected` だけで決める（印の文字は開く側が決めた `icon.badge`）。未解放（`row.unlocked` が偽）ならレベルを描かない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} rect アイコンの画面の矩形
 * @param {HeroIconInfo} icon 描く内容
 * @returns {void}
 */
export function drawHeroIcon(ctx, rect, icon) {
  const P = HERO_LIST_LAYOUT.iconParts;
  const box = { x: rect.x, y: rect.y, width: rect.w, height: rect.h };
  const picture = {
    x: rect.x + P.picture.x,
    y: rect.y + P.picture.y,
    width: P.picture.width,
    height: P.picture.height,
  };
  ctx.save();
  drawHeroFigure(ctx, icon.row, box, picture, P.radius, icon.silhouette);
  if (icon.dimmed) {
    ctx.fillStyle = DIM_FILL;
    roundRectPath(ctx, box.x, box.y, box.width, box.height, P.radius);
    ctx.fill();
  }
  if (icon.viewed) strokeInner(ctx, box, 0, VIEWED_COLOR, P.radius);
  if (icon.row.selected) strokeInner(ctx, box, FRAME_WIDTH, SELECTED_COLOR, P.radius);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = STAR_FONT;
  outlinedText(ctx, heroStarText(icon.row.star), box.x + P.starX, box.y + P.starY, STAR_COLOR);
  if (icon.row.unlocked) {
    ctx.textAlign = 'right';
    ctx.font = LEVEL_FONT;
    outlinedText(ctx, heroShortLevelText(icon.row.level), box.x + P.levelX, box.y + P.levelY, LEVEL_COLOR);
  }
  if (icon.row.unlocked && (icon.row.rest ?? 0) > 0) {
    ctx.textAlign = 'center';
    ctx.font = REST_FONT;
    outlinedText(ctx, heroShortRestText(/** @type {number} */ (icon.row.rest)), box.x + P.restX, box.y + P.restY, REST_COLOR);
  }
  if (icon.badge !== null) {
    ctx.textAlign = 'left';
    ctx.font = SELECTED_FONT;
    outlinedText(ctx, icon.badge, box.x + P.selectedX, box.y + P.selectedY, SELECTED_TEXT_COLOR);
  }
  ctx.restore();
}
