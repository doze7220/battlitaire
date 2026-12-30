/**
 * 責務: 始まりの場面の英雄の枠（枠ごと。空の枠を含む。絵・★・名前・レベル・替える／選ぶボタン・誰が休みに入ったか）の内容の組み立てと描画。
 * 状態は変えず、ルール層は実行時に import しない（ゲームを読むだけ）。
 */
import { roundRectPath } from './cardView.js';
import { drawHeroFigure } from './heroFigure.js';
import { LINEUP_INTRO_LOOK } from './lineupIntroLayout.js';
import { LINEUP_INTRO_TEXT } from './lineupIntroText.js';
import { drawLineupText } from './lineupTextView.js';
import { heroBenchedText, heroLevelText, heroStarText } from './heroText.js';

/**
 * 英雄の枠1つの描く内容（ゲームの写し。計算しない）。
 * @typedef {Object} LineupHeroModel
 * @property {string|null} id 選んでいる英雄の識別子（空の枠は null）
 * @property {string|null} formId 今の姿の識別子（絵を引く。空の枠は null）
 * @property {string} name 今の姿の名前（空の枠は空文字）
 * @property {number} star ★の数（空の枠は 0）
 * @property {number} level レベル（空の枠は 0）
 * @property {number} maxLevel レベルの上限（空の枠は 0）
 * @property {boolean} changeable 替えてよいか（真のときだけボタンを描く）
 * @property {{ name: string, rest: number }|null} benched その枠で休みに入って替わった英雄（いなければ null）
 */

/**
 * ゲームの枠ごとの英雄・替えてよいか・休みで替わった英雄を写して、英雄の枠の内容の並びを作る（計算しない。添字＝枠の番号。使える枠の数だけ）。
 * 替えた後の英雄が出るように、描くたびに呼ぶ。
 * @param {{
 *   heroOfSlot: function(number): ({ id: string, level: number }|null),
 *   heroForm: function(number): ({ id: string, name: string }|null),
 *   heroSlotCount: function(): number,
 *   config: { heroes: Readonly<Record<string, { name: string, star: number, maxLevel: number }>> },
 *   canChangeHero: function(): boolean,
 *   benchedHero: function(number): ({ name: string, rest: number }|null),
 * }} game ゲーム（使う項目だけ）
 * @returns {LineupHeroModel[]} 枠ごとの描く内容
 */
export function lineupHeroModels(game) {
  const models = [];
  const count = game.heroSlotCount();
  for (let slot = 0; slot < count; slot += 1) {
    const hero = game.heroOfSlot(slot);
    const changeable = game.canChangeHero();
    const benched = game.benchedHero(slot);
    if (hero === null) {
      models.push({ id: null, formId: null, name: '', star: 0, level: 0, maxLevel: 0, changeable, benched });
      continue;
    }
    const spec = game.config.heroes[hero.id];
    const form = game.heroForm(slot);
    models.push({ id: hero.id, formId: form.id, name: form.name, star: spec.star, level: hero.level, maxLevel: spec.maxLevel, changeable, benched });
  }
  return models;
}

/**
 * 英雄の枠を全部描く（枠ごとに `drawLineupHero`）。濃さは呼び出し側が `globalAlpha` に入れてある。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<import('./lineupIntroLayout.js').LineupIntroLayout>} layout 配置
 * @param {LineupHeroModel[]} models 枠ごとの描く内容（`lineupHeroModels` の値）
 * @returns {void}
 */
export function drawLineupHeroes(ctx, layout, models) {
  for (let slot = 0; slot < models.length; slot += 1) {
    drawLineupHero(ctx, layout.heroSlots[slot], models[slot]);
  }
}

/**
 * 英雄の枠1つを描く（枠 → 絵 → ★ → 名前 → レベル → ボタン → 休みの文字）。濃さは呼び出し側が `globalAlpha` に入れてある。
 * 空の枠（`model.id` が null）は枠だけを描き、名前の位置に「英雄なし」を出す（絵・★・レベルは描かない）。
 * ボタンは `model.changeable` のときだけ（空の枠は「英雄を選ぶ」、英雄のいる枠は「英雄を替える」）、休みの文字は `model.benched` があるときだけ描く。
 * 絵は解放済みとして描く（選んでいる英雄は解放済み。シルエットは使わない）。状態は変えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<import('./lineupIntroLayout.js').HeroSlotLayout>} slotLayout 枠1つの配置
 * @param {LineupHeroModel} model 描く内容
 * @returns {void}
 */
export function drawLineupHero(ctx, slotLayout, model) {
  const lk = LINEUP_INTRO_LOOK;
  const panel = slotLayout.panel;
  ctx.save();
  roundRectPath(ctx, panel.x, panel.y, panel.w, panel.h, panel.radius);
  ctx.fillStyle = lk.heroPanel.fill;
  ctx.fill();
  ctx.lineWidth = lk.heroPanel.width;
  ctx.strokeStyle = lk.heroPanel.color;
  ctx.stroke();
  ctx.restore();

  if (model.id === null) {
    drawLineupText(ctx, LINEUP_INTRO_TEXT.emptyHero, slotLayout.name.x, slotLayout.name.y, lk.heroName, 'left', 0, slotLayout.name.maxWidth);
  } else {
    drawHeroFigure(ctx, { id: model.id, formId: model.formId, unlocked: true }, slotLayout.figureBox, slotLayout.figurePicture, lk.heroFigure.radius, null);
    drawLineupText(ctx, heroStarText(model.star), slotLayout.star.x, slotLayout.star.y, lk.heroStar, 'left', lk.heroStar.strokeWidth);
    drawLineupText(ctx, model.name, slotLayout.name.x, slotLayout.name.y, lk.heroName, 'left', 0, slotLayout.name.maxWidth);
    drawLineupText(ctx, heroLevelText(model.level, model.maxLevel), slotLayout.level.x, slotLayout.level.y, lk.heroLevel, 'left', 0);
  }

  if (model.changeable) {
    const b = slotLayout.button;
    ctx.save();
    roundRectPath(ctx, b.x, b.y, b.w, b.h, b.radius);
    ctx.fillStyle = lk.heroButton.fill;
    ctx.fill();
    ctx.lineWidth = lk.heroButton.width;
    ctx.strokeStyle = lk.heroButton.color;
    ctx.stroke();
    ctx.restore();
    drawLineupText(
      ctx,
      model.id === null ? LINEUP_INTRO_TEXT.pickHero : LINEUP_INTRO_TEXT.changeHero,
      b.x + b.w / 2,
      b.y + b.h / 2,
      { font: lk.heroButton.font, color: lk.heroButton.textColor },
      'center',
      0,
      b.textMaxWidth,
    );
  }

  if (model.benched !== null) {
    const p = slotLayout.benched;
    drawLineupText(ctx, heroBenchedText(model.benched.name, model.benched.rest), p.x, p.y, lk.heroBenched, 'center', 0, p.maxWidth);
  }
}
