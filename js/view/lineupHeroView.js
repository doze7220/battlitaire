/**
 * 責務: 始まりの場面の英雄の枠（絵・★・名前・レベル・替えるボタン・誰が休みに入ったか）の内容の組み立てと描画。
 * 状態は変えず、ルール層は実行時に import しない（ゲームを読むだけ）。
 */
import { roundRectPath } from './cardView.js';
import { drawHeroFigure } from './heroFigure.js';
import { LINEUP_INTRO_LOOK } from './lineupIntroLayout.js';
import { LINEUP_INTRO_TEXT } from './lineupIntroText.js';
import { heroBenchedText, heroLevelText, heroStarText } from './heroText.js';

/**
 * 英雄の枠の描く内容（ゲームの写し。計算しない）。
 * @typedef {Object} LineupHeroModel
 * @property {string} id 選んでいる英雄の識別子
 * @property {string} name 名前
 * @property {number} star ★の数
 * @property {number} level レベル
 * @property {number} maxLevel レベルの上限
 * @property {boolean} changeable 替えてよいか（真のときだけボタンを描く）
 * @property {{ name: string, rest: number }|null} benched 休みに入って替わった英雄（いなければ null）
 */

/**
 * ゲームの選んでいる英雄・替えてよいか・休みで替わった英雄を写して、英雄の枠の内容を作る（計算しない）。
 * 替えた後の英雄が出るように、描くたびに呼ぶ。
 * @param {{
 *   hero: { id: string, level: number },
 *   config: { heroes: Readonly<Record<string, { name: string, star: number, maxLevel: number }>> },
 *   canChangeHero: function(): boolean,
 *   benchedHero: function(): ({ name: string, rest: number }|null),
 * }} game ゲーム（使う項目だけ）
 * @returns {LineupHeroModel} 描く内容
 */
export function lineupHeroModel(game) {
  const spec = game.config.heroes[game.hero.id];
  return {
    id: game.hero.id,
    name: spec.name,
    star: spec.star,
    level: game.hero.level,
    maxLevel: spec.maxLevel,
    changeable: game.canChangeHero(),
    benched: game.benchedHero(),
  };
}

/**
 * 英雄の枠の文字を描く（`ctx` の状態は戻す）。縁取りは `strokeWidth` が 0 より大きいときだけ。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} text 文字
 * @param {number} x 基準の x
 * @param {number} y 中心の y
 * @param {{ font: string, color: string }} style フォントと色
 * @param {CanvasTextAlign} align 横の揃え
 * @param {number} strokeWidth 縁の太さ（0 で縁なし）
 * @param {number} [maxWidth] 最大の幅（省略で制限なし）
 * @returns {void}
 */
function drawHeroText(ctx, text, x, y, style, align, strokeWidth, maxWidth) {
  ctx.save();
  ctx.font = style.font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (strokeWidth > 0) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = LINEUP_INTRO_LOOK.textStroke;
    if (maxWidth === undefined) ctx.strokeText(text, x, y);
    else ctx.strokeText(text, x, y, maxWidth);
  }
  ctx.fillStyle = style.color;
  if (maxWidth === undefined) ctx.fillText(text, x, y);
  else ctx.fillText(text, x, y, maxWidth);
  ctx.restore();
}

/**
 * 英雄の枠を描く（枠 → 絵 → ★ → 名前 → レベル → ボタン → 休みの文字）。濃さは呼び出し側が `globalAlpha` に入れてある。
 * ボタンは `model.changeable` のときだけ、休みの文字は `model.benched` があるときだけ描く。
 * 絵は解放済みとして描く（選んでいる英雄は解放済み。シルエットは使わない）。状態は変えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<import('./lineupIntroLayout.js').LineupIntroLayout>} layout 配置
 * @param {LineupHeroModel} model 描く内容
 * @returns {void}
 */
export function drawLineupHero(ctx, layout, model) {
  const lk = LINEUP_INTRO_LOOK;
  const panel = layout.heroPanel;
  ctx.save();
  roundRectPath(ctx, panel.x, panel.y, panel.w, panel.h, panel.radius);
  ctx.fillStyle = lk.heroPanel.fill;
  ctx.fill();
  ctx.lineWidth = lk.heroPanel.width;
  ctx.strokeStyle = lk.heroPanel.color;
  ctx.stroke();
  ctx.restore();

  drawHeroFigure(ctx, { id: model.id, unlocked: true }, layout.heroFigureBox, layout.heroFigurePicture, lk.heroFigure.radius, null);
  drawHeroText(ctx, heroStarText(model.star), layout.heroStar.x, layout.heroStar.y, lk.heroStar, 'left', lk.heroStar.strokeWidth);
  drawHeroText(ctx, model.name, layout.heroName.x, layout.heroName.y, lk.heroName, 'left', 0, layout.heroName.maxWidth);
  drawHeroText(ctx, heroLevelText(model.level, model.maxLevel), layout.heroLevel.x, layout.heroLevel.y, lk.heroLevel, 'left', 0);

  if (model.changeable) {
    const b = layout.heroButton;
    ctx.save();
    roundRectPath(ctx, b.x, b.y, b.w, b.h, b.radius);
    ctx.fillStyle = lk.heroButton.fill;
    ctx.fill();
    ctx.lineWidth = lk.heroButton.width;
    ctx.strokeStyle = lk.heroButton.color;
    ctx.stroke();
    ctx.restore();
    drawHeroText(
      ctx,
      LINEUP_INTRO_TEXT.changeHero,
      b.x + b.w / 2,
      b.y + b.h / 2,
      { font: lk.heroButton.font, color: lk.heroButton.textColor },
      'center',
      0,
      b.textMaxWidth,
    );
  }

  if (model.benched !== null) {
    const p = layout.heroBenched;
    drawHeroText(ctx, heroBenchedText(model.benched.name, model.benched.rest), p.x, p.y, lk.heroBenched, 'center', 0, p.maxWidth);
  }
}
