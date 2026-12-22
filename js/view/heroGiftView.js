/**
 * 責務: 英雄をもらう画面（暗幕・見出し・もらう英雄の板・タップの案内）を描く。ゲームを読んで描く内容の組み立て（model）も持つ。
 * 状態は変えず、ルール層・anim は実行時に import しない（型の参照だけ）。
 */

import { drawChoiceBackdrop, drawPanel, choicePanelStroke } from './upgradeChoiceView.js';
import { HERO_GIFT_TEXT, heroGiftResultText } from './upgradeText.js';
import { drawHeroFigure } from './heroFigure.js';
import { heroGuideLines, heroStarText } from './heroText.js';
import { wrapRichText, drawRichLines } from './howToRichText.js';

/** 名前のフォント。試遊で決め直す。 */
const NAME_FONT = 'bold 40px sans-serif';
/** 名前の色。試遊で決め直す。 */
const NAME_COLOR = '#ffffff';
/** ★のフォント。試遊で決め直す。 */
const STAR_FONT = '36px sans-serif';
/** ★の色。試遊で決め直す。 */
const STAR_COLOR = '#ffd84a';
/** 結果の文字のフォント。試遊で決め直す。 */
const RESULT_FONT = 'bold 34px sans-serif';
/** 結果の文字の色。試遊で決め直す。 */
const RESULT_COLOR = '#ffd24a';
/** タップの案内のフォント。試遊で決め直す。 */
const HINT_FONT = 'bold 28px sans-serif';
/** タップの案内の色。試遊で決め直す。 */
const HINT_COLOR = '#f0f0f0';
/**
 * 説明の文の見た目（折り返しに渡す。色の付く言葉は使わない）。試遊で決め直す。
 * @type {import('./howToRichText.js').RichTextStyle}
 */
const GUIDE_STYLE = Object.freeze({
  font: '28px sans-serif',
  toneFont: '28px sans-serif',
  color: '#c8ccd4',
  toneColors: Object.freeze({}),
});

/**
 * 英雄をもらう画面の描く内容。
 * @typedef {Object} HeroGiftModel
 * @property {string} kind 3択の表の種類（見出しと色を引くキー）
 * @property {string} heroId もらう英雄の識別子
 * @property {string} name 英雄の名前
 * @property {number} star 英雄の★の数
 * @property {string} result 結果の文字（仲間になった・レベルが上がった）
 * @property {string} guide 英雄の説明の1行目
 */

/**
 * ゲームを読んで もらう画面の描く内容を作る（状態は変えない。`heroGift` と設定の値を並べるだけで、レベルを数え直さない）。
 * `game.upgradeOffer.heroGift` が null でないときだけ呼ぶ。
 * @param {{
 *   config: { heroes: Object<string, { name: string, star: number }> },
 *   upgradeOffer: { kind: string, heroGift: { id: string, raise: string, level: number, nextLevel: number } },
 * }} game ゲーム
 * @returns {HeroGiftModel} 描く内容
 */
export function heroGiftModel(game) {
  const gift = game.upgradeOffer.heroGift;
  const { name, star } = game.config.heroes[gift.id];
  return {
    kind: game.upgradeOffer.kind,
    heroId: gift.id,
    name,
    star,
    result: heroGiftResultText(gift),
    guide: heroGuideLines(gift.id)[0] ?? '',
  };
}

/**
 * 英雄をもらう画面を描く。状態は変えない。
 * 絵はもらった後なので本当の絵を出す（シルエットは使わない）。説明の文は折り返し、横に縮めない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./heroGiftLayout.js').HeroGiftLayout} layout 配置
 * @param {HeroGiftModel} model 描く内容
 * @param {{ backdrop: number, panel: { alpha: number, scale: number }, hint: boolean }} look 見た目（HeroGiftLook）
 * @returns {void}
 */
export function drawHeroGiftScreen(ctx, layout, model, look) {
  drawChoiceBackdrop(ctx, layout, model.kind, HERO_GIFT_TEXT.heading, look.backdrop);

  const { panel, parts } = layout;
  ctx.save();
  ctx.globalAlpha = ctx.globalAlpha * look.panel.alpha;
  ctx.translate(panel.x + panel.w / 2, panel.y + panel.h / 2);
  ctx.scale(look.panel.scale, look.panel.scale);
  ctx.translate(-panel.w / 2, -panel.h / 2);
  drawPanel(ctx, { x: 0, y: 0, w: panel.w, h: panel.h }, choicePanelStroke(model.kind));
  drawHeroFigure(ctx, { id: model.heroId, unlocked: true }, parts.frame, parts.picture, parts.radius, null);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = NAME_FONT;
  ctx.fillStyle = NAME_COLOR;
  ctx.fillText(model.name, parts.textX, parts.nameY, parts.textW);
  ctx.font = STAR_FONT;
  ctx.fillStyle = STAR_COLOR;
  ctx.fillText(heroStarText(model.star), parts.textX, parts.starY, parts.textW);
  ctx.font = RESULT_FONT;
  ctx.fillStyle = RESULT_COLOR;
  ctx.fillText(model.result, parts.textX, parts.resultY, parts.textW);
  const lines = wrapRichText(ctx, model.guide, parts.guideW, parts.guideHang, GUIDE_STYLE);
  drawRichLines(ctx, lines, parts.guideX, parts.guideY, parts.guideLineH, GUIDE_STYLE);
  ctx.restore();

  if (look.hint) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = HINT_FONT;
    ctx.fillStyle = HINT_COLOR;
    ctx.fillText(HERO_GIFT_TEXT.hint, layout.hint.x, layout.hint.y);
    ctx.restore();
  }
}
