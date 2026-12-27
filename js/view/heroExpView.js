/**
 * 責務: 経験値の画面（英雄の板・入った量の文・経験値の棒と次のレベルまでの文字）を描き、描く内容（model）をゲームから組み立てる。
 * 状態は変えず、経験値とレベルを数え直さない。ルール層・anim は実行時に import しない（型の参照だけ）。
 */

import { drawHeroPanelScreen } from './heroGiftView.js';
import { choicePanelStroke } from './upgradeChoiceView.js';
import { heroGiftResultText } from './upgradeText.js';
import { HERO_EXP_TEXT, heroNowLevelText, heroBossCountText, heroExpGainText } from './heroText.js';

/** 暗幕・見出し・板の縁の色を引く表の種類（もらう画面と同じ金色系）。 */
const LOOK_KIND = 'actBuff';
/** 入った量の文のフォント。試遊で決め直す。 */
const LINE_FONT = 'bold 30px sans-serif';
/** 入った量の文の色。試遊で決め直す。 */
const LINE_COLOR = '#f0f0f0';
/** 棒の下地の色。試遊で決め直す。 */
const BAR_BACK_COLOR = '#3a3f4a';
/** 棒の縁の太さ。試遊で決め直す。 */
const BAR_LINE_WIDTH = 3;
/** 棒の右の文字のフォント。試遊で決め直す。 */
const COUNT_FONT = 'bold 32px sans-serif';
/** 棒の右の文字の色。試遊で決め直す。 */
const COUNT_COLOR = '#ffffff';

/**
 * 経験値の画面の描く内容。
 * @typedef {import('./heroGiftView.js').HeroPanelBase & {
 *   gainText: string,
 *   ratio: number,
 *   countText: string,
 * }} HeroExpModel
 * `gainText` は入った量の文、`ratio` は棒の割合（0〜1）、`countText` は棒の右の文字。
 */

/**
 * ゲームを読んで経験値の画面の描く内容を作る（状態は変えない。`heroExpGain` と設定の値を並べるだけ）。
 * `game.heroExpGain` が null でないときだけ呼ぶ。
 * @param {{
 *   config: { heroes: Object<string, { name: string, star: number }> },
 *   heroExpGain: import('../rules/heroExp.js').HeroExpGain,
 * }} game ゲーム
 * @returns {HeroExpModel} 描く内容
 */
export function heroExpModel(game) {
  const { id, amount, level, nextLevel, nextExp, need } = game.heroExpGain;
  const { name, star } = game.config.heroes[id];
  return {
    kind: LOOK_KIND,
    heading: HERO_EXP_TEXT.heading,
    heroId: id,
    name,
    star,
    result: nextLevel > level
      ? heroGiftResultText({ raise: 'level', level, nextLevel })
      : heroNowLevelText(nextLevel),
    gainText: heroExpGainText(amount),
    ratio: need === null ? 1 : nextExp / need,
    countText: need === null ? HERO_EXP_TEXT.maxLevel : heroBossCountText(nextExp, need),
  };
}

/**
 * 経験値の画面を描く。状態は変えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./heroExpLayout.js').HeroExpLayout} layout 配置
 * @param {HeroExpModel} model 描く内容
 * @param {{ backdrop: number, panel: { alpha: number, scale: number }, hint: boolean }} look 見た目（HeroGiftLook）
 * @returns {void}
 */
export function drawHeroExpScreen(ctx, layout, model, look) {
  const { line, bar, count } = layout.body;
  drawHeroPanelScreen(ctx, layout, model, look, () => {
    ctx.font = LINE_FONT;
    ctx.fillStyle = LINE_COLOR;
    ctx.fillText(model.gainText, line.x, line.y, line.w);

    ctx.fillStyle = BAR_BACK_COLOR;
    ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
    ctx.fillStyle = choicePanelStroke(model.kind);
    ctx.fillRect(bar.x, bar.y, bar.w * model.ratio, bar.h);
    ctx.lineWidth = BAR_LINE_WIDTH;
    ctx.strokeStyle = COUNT_COLOR;
    ctx.strokeRect(bar.x, bar.y, bar.w, bar.h);

    ctx.font = COUNT_FONT;
    ctx.fillStyle = COUNT_COLOR;
    ctx.fillText(model.countText, count.x, count.y, count.w);
  });
}
