/**
 * 始まりの場面（暗幕・ACT の題・ACT N / STAGE M・敵のアイコンの列とつなぎ・✗・ボスの印とボスまでの数・敵の名前・英雄の枠・案内）を描く。ゲームを読んで描く内容の組み立て（model）も持つ。
 * 状態は変えず、ルール層・anim は実行時に import しない（型の参照だけ）。
 */

import { LOGO_IDS, drawLogo, drawDigits, logoWidth, digitsWidth } from './spriteView.js';
import { drawEnemyPortrait } from './enemyPortrait.js';
import { drawLineupSilhouette } from './lineupSilhouette.js';
import { roundRectPath } from './cardView.js';
import { LINEUP_INTRO_LOOK, lineupSpots, headingStageSpots } from './lineupIntroLayout.js';
import { LINEUP_INTRO_TEXT, actTitleText, bossLeftText } from './lineupIntroText.js';
import { drawLineupHeroes } from './lineupHeroView.js';
import { drawLineupText } from './lineupTextView.js';

/**
 * 始まりの場面の描く内容（ゲームの写し。計算しない）。
 * @typedef {Object} LineupIntroModel
 * @property {number} act ACT の番号
 * @property {number} actStage ACT の中のステージの番号
 * @property {ReadonlyArray<import('../rules/actLineup.js').ActLineupIcon>} icons ステージ1から順の敵のアイコン（最後がボス）
 * @property {number} currentIndex `icons` の中の今のステージの添字
 * @property {number|null} bossLeft ボスまでの数（今がボスなら null）
 * @property {string} enemyName 今の敵の名前
 */

/**
 * ゲームの `actLineup()` と今の敵の名前を写して、始まりの場面の内容を作る（計算しない）。
 * @param {{ actLineup: function(): import('../rules/actLineup.js').ActLineup, enemy: { name: string } }} game ゲーム（使う項目だけ）
 * @returns {LineupIntroModel} 描く内容
 */
export function lineupIntroModel(game) {
  const lineup = game.actLineup();
  return {
    act: lineup.act,
    actStage: lineup.actStage,
    icons: lineup.icons,
    currentIndex: lineup.currentIndex,
    bossLeft: lineup.bossLeft,
    enemyName: game.enemy.name,
  };
}

/**
 * アイコンの枠（塗りと縁）を描く。色と太さは今のステージ・ボスで選ぶ（今のステージの太さを優先し、ボスなら色はボスの色）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<import('./lineupIntroLayout.js').LineupIntroLayout>} layout 配置
 * @param {number} cx 枠の中心の x
 * @param {boolean} current 今のステージか
 * @param {boolean} boss ボスのステージか
 * @returns {void}
 */
function drawIconFrame(ctx, layout, cx, current, boss) {
  const frame = LINEUP_INTRO_LOOK.frame;
  const color = boss ? frame.boss.color : current ? frame.current.color : frame.normal.color;
  const width = current ? frame.current.width : boss ? frame.boss.width : frame.normal.width;
  const half = layout.iconSize / 2;
  ctx.save();
  roundRectPath(ctx, cx - half, layout.rowY - half, layout.iconSize, layout.iconSize, layout.iconRadius);
  ctx.fillStyle = frame.fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.restore();
}

/**
 * 枠の中心に ✗ を描く。倍率と濃さは呼び出し側が決めた値をそのまま使う（補間しない）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<import('./lineupIntroLayout.js').LineupIntroLayout>} layout 配置
 * @param {number} cx 枠の中心の x
 * @param {number} scale 倍率
 * @param {number} alpha 濃さ（0〜1。今の濃さに掛ける）
 * @returns {void}
 */
function drawCross(ctx, layout, cx, scale, alpha) {
  const cross = LINEUP_INTRO_LOOK.cross;
  const r = (layout.iconSize * cross.ratio * scale) / 2;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineWidth = cross.width;
  ctx.lineCap = 'round';
  ctx.strokeStyle = cross.color;
  ctx.beginPath();
  ctx.moveTo(cx - r, layout.rowY - r);
  ctx.lineTo(cx + r, layout.rowY + r);
  ctx.moveTo(cx + r, layout.rowY - r);
  ctx.lineTo(cx - r, layout.rowY + r);
  ctx.stroke();
  ctx.restore();
}

/**
 * 場面の中身（見出し・アイコンの列・つなぎ・ボスの印・ボスまでの数・敵の名前（`look.enemyName` が真のときだけ）・英雄の枠・案内）を描く。「STAGE」のロゴと番号の x は `headingStageSpots` が求めた値を使う。濃さは呼び出し側が `globalAlpha` に入れてある。
 * シルエットのアイコンは `silhouette` の焼き付けで描く（どのアイコンかは `lineupSilhouette.js` の `silhouetteIndexOf` が決め、ここでは判断しない）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<import('./lineupIntroLayout.js').LineupIntroLayout>} layout 配置
 * @param {import('./layout.js').BattleLayout} battleLayout 盤面の攻防の配置（敵の絵の配置を読む）
 * @param {LineupIntroModel} model 描く内容
 * @param {import('../anim/lineupIntroShow.js').LineupIntroLook} look 見た目
 * @param {import('./lineupSilhouette.js').LineupSilhouette|null} silhouette ボスのアイコンのシルエットの焼き付け（無ければ null）
 * @param {import('./lineupHeroView.js').LineupHeroModel[]} heroModels 英雄の枠ごとの内容
 * @returns {void}
 */
function drawContent(ctx, layout, battleLayout, model, look, silhouette, heroModels) {
  const lk = LINEUP_INTRO_LOOK;
  drawLineupText(ctx, actTitleText(model.act), layout.headingAct.x, layout.headingAct.y, { font: lk.headingActFont, color: lk.textFill }, 'center', lk.headingActStrokeWidth);
  const stage = layout.headingStage;
  const stageSpots = headingStageSpots(layout, logoWidth(LOGO_IDS.stage, stage.logoScale), digitsWidth(model.actStage, stage.digitsScale));
  drawLogo(ctx, LOGO_IDS.stage, stageSpots.logoX, stage.y, stage.logoScale);
  drawDigits(ctx, model.actStage, stageSpots.digitsX, stage.y, stage.digitsScale);

  const spots = lineupSpots(layout, model.icons.length, look.centerIndex);
  for (const x of spots.arrows) {
    drawLineupText(ctx, LINEUP_INTRO_TEXT.arrow, x, layout.rowY, lk.link, 'center', 0);
  }
  if (spots.ellipsisX !== null) {
    drawLineupText(ctx, LINEUP_INTRO_TEXT.ellipsis, spots.ellipsisX, layout.rowY, lk.link, 'center', 0);
  }

  const half = layout.iconSize / 2;
  const pad = layout.iconPad;
  for (let i = 0; i < model.icons.length; i += 1) {
    const spot = spots.icons[i];
    if (!spot.shown) continue;
    const icon = model.icons[i];
    drawIconFrame(ctx, layout, spot.x, icon.current, icon.boss);
    const inner = { x: spot.x - half + pad, y: layout.rowY - half + pad, w: layout.inner, h: layout.inner };
    if (silhouette !== null && silhouette.index === i) {
      drawLineupSilhouette(ctx, silhouette, inner.x, inner.y);
    } else {
      drawEnemyPortrait(ctx, battleLayout, icon.typeId, inner, layout.iconHorde);
    }
    if (icon.defeated) {
      const crossing = i === look.crossIndex;
      drawCross(ctx, layout, spot.x, crossing ? look.crossScale : 1, crossing ? look.crossAlpha : 1);
    }
    if (icon.boss) {
      drawLineupText(ctx, LINEUP_INTRO_TEXT.boss, spot.x, layout.rowY - half - lk.bossMark.gap, lk.bossMark, 'center', 0);
    }
  }

  if (model.bossLeft !== null) {
    const last = spots.icons[model.icons.length - 1];
    if (last !== undefined) {
      drawLineupText(ctx, bossLeftText(model.bossLeft), last.x + half, layout.rowY + half + lk.bossLeft.gap, lk.bossLeft, 'right', 0);
    }
  } else {
    const now = spots.icons[model.currentIndex];
    if (now !== undefined) {
      drawLineupText(ctx, LINEUP_INTRO_TEXT.boss, now.x, layout.rowY + half + lk.bossNow.gap, lk.bossNow, 'center', 0);
    }
  }

  if (look.enemyName) {
    drawLineupText(ctx, model.enemyName, layout.enemyName.x, layout.enemyName.y, { font: lk.enemyNameFont, color: lk.textFill }, 'center', lk.enemyNameStrokeWidth, layout.enemyNameMaxWidth);
  }
  drawLineupHeroes(ctx, layout, heroModels);
  if (look.hint) {
    drawLineupText(ctx, LINEUP_INTRO_TEXT.hint, layout.hint.x, layout.hint.y, lk.hint, 'center', 0);
  }
}

/**
 * 始まりの場面を描く（暗幕 → ACT の題 → 中身の順。中身は見出し・アイコンの列・ボスの印・敵の名前・英雄の枠・案内の順）。状態は変えない。
 * 題・✗ の倍率と濃さは `look` の値をそのまま使い、時間に沿った補間はしない。英雄の枠の濃さは中身と同じ。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<import('./lineupIntroLayout.js').LineupIntroLayout>} layout 始まりの場面の配置
 * @param {import('./layout.js').BattleLayout} battleLayout 盤面の攻防の配置（敵の絵の配置を読む）
 * @param {LineupIntroModel} model 描く内容
 * @param {import('../anim/lineupIntroShow.js').LineupIntroLook} look 見た目（`LineupIntroShow.look()` の値）
 * @param {import('./lineupSilhouette.js').LineupSilhouette|null} silhouette ボスのアイコンのシルエットの焼き付け（無ければ null）
 * @param {import('./lineupHeroView.js').LineupHeroModel[]} heroModels 英雄の枠ごとの内容（`lineupHeroModels` の値。描くたびに読み直す）
 * @returns {void}
 */
export function drawLineupIntro(ctx, layout, battleLayout, model, look, silhouette, heroModels) {
  const lk = LINEUP_INTRO_LOOK;
  ctx.save();
  ctx.globalAlpha = look.dim * lk.dimAlpha;
  ctx.fillStyle = lk.dimColor;
  ctx.fillRect(layout.curtain.x, layout.curtain.y, layout.curtain.w, layout.curtain.h);
  ctx.restore();

  if (look.titleAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = look.titleAlpha;
    ctx.translate(layout.title.x, layout.title.y);
    ctx.scale(look.titleScale, look.titleScale);
    drawLineupText(ctx, actTitleText(model.act), 0, 0, { font: lk.titleFont, color: lk.textFill }, 'center', lk.titleStrokeWidth);
    ctx.restore();
  }

  if (look.contentAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = look.contentAlpha;
    drawContent(ctx, layout, battleLayout, model, look, silhouette, heroModels);
    ctx.restore();
  }
}
