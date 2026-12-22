/**
 * 責務: 見ている英雄1人の説明（絵の枠・名前・★・レベル・休み・説明の文）を描き、出す文字を決める。
 * 状態は変えず、渡された行・矩形・焼き付けと、配置（heroListLayout.js）・文字（heroText.js。上げた前後のレベルは upgradeText.js）だけから描く。
 */
import { drawHeroFigure } from './heroFigure.js';
import { HERO_LIST_LAYOUT } from './heroListLayout.js';
import { HERO_LIST_TEXT, heroGuideLines, heroLevelText, heroRestText, heroStarText } from './heroText.js';
import { wrapRichText, drawRichLines } from './howToRichText.js';
import { heroGiftResultText } from './upgradeText.js';

/** 名前のフォント（太字）。試遊で決め直す値。 @type {string} */
const NAME_FONT = 'bold 44px sans-serif';
/** 名前の色。試遊で決め直す値。 @type {string} */
const NAME_COLOR = '#ffffff';
/** ★のフォント。試遊で決め直す値。 @type {string} */
const STAR_FONT = '36px sans-serif';
/** ★の色。試遊で決め直す値。 @type {string} */
const STAR_COLOR = '#ffd84a';
/** レベルのフォント。試遊で決め直す値。 @type {string} */
const LEVEL_FONT = '32px sans-serif';
/** レベルの色。試遊で決め直す値。 @type {string} */
const LEVEL_COLOR = '#d8dcea';
/** 上げた前後のレベルのフォント（太字）。試遊で決め直す値。 @type {string} */
const RAISED_FONT = 'bold 36px sans-serif';
/** 上げた前後のレベルの色。試遊で決め直す値。 @type {string} */
const RAISED_COLOR = '#ffd84a';
/** 休みの文字のフォント（太字）。試遊で決め直す値。 @type {string} */
const REST_FONT = 'bold 28px sans-serif';
/** 休みの文字の色。試遊で決め直す値。 @type {string} */
const REST_COLOR = '#ff9a8a';
/**
 * 説明の文の見た目（折り返しに渡す。色の付く言葉は使わない）。試遊で決め直す値。
 * @type {import('./howToRichText.js').RichTextStyle}
 */
const GUIDE_STYLE = Object.freeze({
  font: '28px sans-serif',
  toneFont: '28px sans-serif',
  color: '#c4c9d8',
  toneColors: Object.freeze({}),
});

/**
 * 説明に出す文字。`level` が null のときはレベルを出さない。`raised` は `level` が上げた前後の文字かどうか（目立たせて描く）。`rest` は休みの文字（休みでなければ null）。`paragraphs` は1要素が1段落。
 * @typedef {{ name: string, level: string|null, raised: boolean, rest: string|null, paragraphs: ReadonlyArray<string> }} HeroDetailTexts
 */

/**
 * 説明に出す文字を決める（出す文字を決める所はここだけ）。
 * 未解放（`row.unlocked` が偽）なら名前は「？？？」・文は「まだ仲間になっていない英雄」の1段落・レベルと休みは出さない。
 * 解放済みで `row.rest` が 1 以上なら休みの文字を出す。解放済みで `row.raised` があれば、レベルは上げた前後の文字（`heroGiftResultText`）にする。
 * @param {{ id: string, name: string, level: number, maxLevel: number, unlocked: boolean, rest?: number, raised?: { raise: string, level: number, nextLevel: number }|null }} row 一覧の行
 * @returns {HeroDetailTexts} 出す文字
 */
function detailTexts(row) {
  if (!row.unlocked) {
    return { name: HERO_LIST_TEXT.lockedName, level: null, raised: false, rest: null, paragraphs: [HERO_LIST_TEXT.lockedGuide] };
  }
  const rest = (row.rest ?? 0) > 0 ? heroRestText(/** @type {number} */ (row.rest)) : null;
  const raised = row.raised ?? null;
  const level = raised === null ? heroLevelText(row.level, row.maxLevel) : heroGiftResultText(raised);
  return { name: row.name, level, raised: raised !== null, rest, paragraphs: heroGuideLines(row.id) };
}

/**
 * 見ている英雄1人の説明を描く（絵 → 名前 → ★ → レベル → 休み → 説明の文）。
 * 休み（解放済みで `row.rest` が 1 以上）のときだけ、レベルの下に休みの文字を太字で描く（幅は `textWidth` まで）。
 * `rect` は MenuPicture が渡す `{ x, y, w, h }`。`silhouette` は未解放のときの焼き付け
 * （`detailParts.picture` の大きさで作ったもの。解放済みや未作成なら null）。
 * 説明の文は `wrapRichText`・`drawRichLines` で段落ごとに折り返して続けて描き、横に縮めない。
 * 名前だけは幅に収まらないとき `fillText` の最大の幅で縮める（★・レベルは縮めない）。
 * 絵の矩形は `detailParts.picture`（枠の左上から）に枠の位置を足して求め、焼き付ける側と同じ `picture` を読む（ここで `pad` を引き直さない）。
 * 状態は変えず、英雄の識別子で分岐しない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} rect 説明の画面の矩形
 * @param {{ id: string, name: string, star: number, level: number, maxLevel: number, unlocked: boolean, rest?: number, raised?: { raise: string, level: number, nextLevel: number }|null }} row 見ている英雄の行（HeroRecordRow の形。休みのある場所から開くときは `rest` も持つ。レベルを上げた行は `raised` も持つ）
 * @param {{ draw: function(CanvasRenderingContext2D): void }|null} silhouette 未解放のときに描く焼き付け
 * @returns {void}
 */
export function drawHeroDetail(ctx, rect, row, silhouette) {
  const P = HERO_LIST_LAYOUT.detailParts;
  const texts = detailTexts(row);
  ctx.save();
  drawHeroFigure(
    ctx,
    row,
    { x: rect.x + P.frame.x, y: rect.y + P.frame.y, width: P.frame.width, height: P.frame.height },
    {
      x: rect.x + P.frame.x + P.picture.x,
      y: rect.y + P.frame.y + P.picture.y,
      width: P.picture.width,
      height: P.picture.height,
    },
    P.radius,
    silhouette,
  );

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = NAME_FONT;
  ctx.fillStyle = NAME_COLOR;
  ctx.fillText(texts.name, rect.x + P.textX, rect.y + P.nameY, P.textWidth);
  ctx.font = STAR_FONT;
  ctx.fillStyle = STAR_COLOR;
  ctx.fillText(heroStarText(row.star), rect.x + P.textX, rect.y + P.starY);
  if (texts.level !== null) {
    ctx.font = texts.raised ? RAISED_FONT : LEVEL_FONT;
    ctx.fillStyle = texts.raised ? RAISED_COLOR : LEVEL_COLOR;
    ctx.fillText(texts.level, rect.x + P.textX, rect.y + P.levelY);
  }
  if (texts.rest !== null) {
    ctx.font = REST_FONT;
    ctx.fillStyle = REST_COLOR;
    ctx.fillText(texts.rest, rect.x + P.textX, rect.y + P.restY, P.textWidth);
  }

  let top = rect.y + P.guideY;
  for (const paragraph of texts.paragraphs) {
    const lines = wrapRichText(ctx, paragraph, P.guideWidth, P.guideHang, GUIDE_STYLE);
    drawRichLines(ctx, lines, rect.x, top, P.guideLineH, GUIDE_STYLE);
    top += lines.length * P.guideLineH;
  }
  ctx.restore();
}
