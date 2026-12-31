/**
 * 責務: 地図の画面の英雄の枠（枠ごと。空の枠を含む。絵・★・名前・レベル・「替える」・誰が休みに入ったか）の内容の組み立てと描画。
 * 状態は変えず、ルール層は実行時に import しない（ゲームを読むだけ）。
 */
import { roundRectPath } from './cardView.js';
import { drawHeroFigure } from './heroFigure.js';
import { heroBenchedText, heroLevelText, heroStarText } from './heroText.js';
import { MAP_LOOK } from './mapLayout.js';
import { MAP_TEXT } from './mapText.js';
import { drawMapText } from './mapTextView.js';

/**
 * 英雄の枠1つの描く内容（ゲームの写し）。
 * @typedef {Object} MapHeroModel
 * @property {{ id: string, formId: string, name: string, star: number, level: number, maxLevel: number }|null} hero 選んでいる英雄（空の枠は null）
 * @property {boolean} changeable 替えてよいか
 * @property {{ name: string, rest: number }|null} benched その枠で休みに入って替わった英雄（いなければ null）
 */

/**
 * ゲームの枠ごとの英雄を写す。替えた後の英雄が出るように、描くたびに呼ぶ。
 * @param {import('../rules/Game.js').Game} game ゲーム（読むだけ）
 * @returns {MapHeroModel[]} 枠ごとの描く内容（使える枠の数だけ）
 */
export function mapHeroModels(game) {
  const models = [];
  for (let slot = 0; slot < game.heroSlotCount(); slot += 1) {
    const hero = game.heroOfSlot(slot);
    let shown = null;
    if (hero !== null) {
      const spec = game.config.heroes[hero.id];
      const form = game.heroForm(slot);
      shown = { id: hero.id, formId: form.id, name: form.name, star: spec.star, level: hero.level, maxLevel: spec.maxLevel };
    }
    models.push({ hero: shown, changeable: game.canChangeHero(), benched: game.benchedHero(slot) });
  }
  return models;
}

/**
 * 角の丸い四角を塗って縁取る。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number, radius: number }} rect 矩形
 * @param {string} fill 塗りの色
 * @param {{ color: string, width: number }} line 縁の色と太さ
 * @returns {void}
 */
function drawBox(ctx, rect, fill, line) {
  ctx.save();
  roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, rect.radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = line.width;
  ctx.strokeStyle = line.color;
  ctx.stroke();
  ctx.restore();
}

/**
 * 英雄の枠を全部描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./mapLayout.js').MapLayout} layout 配置
 * @param {MapHeroModel[]} models 枠ごとの描く内容
 * @param {number|null} pressedSlot 押している枠の番号（なければ null）
 * @returns {void}
 */
export function drawMapHeroes(ctx, layout, models, pressedSlot) {
  models.forEach(({ hero, changeable, benched }, slot) => {
    const place = layout.heroSlots[slot];
    drawBox(ctx, place.panel, slot === pressedSlot ? MAP_LOOK.heroPanel.pressedFill : MAP_LOOK.heroPanel.fill, MAP_LOOK.heroPanel);
    if (hero === null) {
      drawMapText(ctx, MAP_TEXT.emptyHero, place.panel.x + place.panel.w / 2, place.name.y, MAP_LOOK.heroName);
    } else {
      drawHeroFigure(ctx, { id: hero.id, formId: hero.formId, unlocked: true }, place.figureBox, place.figurePicture, MAP_LOOK.heroFigureRadius, null);
      drawMapText(ctx, heroStarText(hero.star), place.star.x, place.star.y, MAP_LOOK.heroStar, 'left');
      drawMapText(ctx, hero.name, place.name.x, place.name.y, MAP_LOOK.heroName, 'left', place.name.maxWidth);
      drawMapText(ctx, heroLevelText(hero.level, hero.maxLevel), place.level.x, place.level.y, MAP_LOOK.heroLevel, 'left', place.button.x - place.level.x);
    }
    if (changeable) {
      const b = place.button;
      const look = MAP_LOOK.heroButton;
      drawBox(ctx, b, look.fill, look);
      drawMapText(ctx, hero === null ? MAP_TEXT.pickHero : MAP_TEXT.changeHero, b.x + b.w / 2, b.y + b.h / 2, { font: look.font, color: look.textColor }, 'center', b.w);
    }
    if (benched !== null) {
      drawMapText(ctx, heroBenchedText(benched.name, benched.rest), place.benched.x, place.benched.y, MAP_LOOK.heroBenched, 'center', place.benched.maxWidth);
    }
  });
}
