/**
 * 始まりの場面（暗幕・ACT の題・ACT N / STAGE M・敵のアイコンの列とつなぎ・✗・ボスの印とボスまでの数・敵の名前・英雄の枠・案内）を描く。ゲームを読んで描く内容の組み立て（model）も持つ。
 * 状態は変えず、ルール層・anim は実行時に import しない（型の参照だけ）。
 */

import { LOGO_IDS, drawLogo, drawDigits } from './spriteView.js';
import { drawEnemyPortrait } from './enemyPortrait.js';
import { drawLineupSilhouette } from './lineupSilhouette.js';
import { roundRectPath } from './cardView.js';
import { LINEUP_INTRO_LOOK, lineupSpots } from './lineupIntroLayout.js';
import { LINEUP_INTRO_TEXT, actTitleText, bossLeftText } from './lineupIntroText.js';
import { drawLineupHero } from './lineupHeroView.js';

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
 * 縁取りの文字を中心 (x, y) に描く（縁 → 中身の順。`ctx` の状態は戻す）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} text 文字
 * @param {number} x 中心の x
 * @param {number} y 中心の y
 * @param {string} font フォント
 * @param {number} strokeWidth 縁の太さ
 * @param {number} [maxWidth] 最大の幅（省略で制限なし）
 * @returns {void}
 */
function drawOutlinedText(ctx, text, x, y, font, strokeWidth, maxWidth) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = LINEUP_INTRO_LOOK.textStroke;
  ctx.fillStyle = LINEUP_INTRO_LOOK.textFill;
  if (maxWidth === undefined) {
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  } else {
    ctx.strokeText(text, x, y, maxWidth);
    ctx.fillText(text, x, y, maxWidth);
  }
  ctx.restore();
}

/**
 * 縁なしの文字を描く（`ctx` の状態は戻す）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} text 文字
 * @param {number} x 基準の x
 * @param {number} y 中心の y
 * @param {{ font: string, color: string }} style フォントと色
 * @param {CanvasTextAlign} align 横の揃え
 * @returns {void}
 */
function drawPlainText(ctx, text, x, y, style, align) {
  ctx.save();
  ctx.font = style.font;
  ctx.fillStyle = style.color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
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
 * 場面の中身（見出し・アイコンの列・つなぎ・ボスの印・ボスまでの数・敵の名前・英雄の枠・案内）を描く。濃さは呼び出し側が `globalAlpha` に入れてある。
 * シルエットのアイコンは `silhouette` の焼き付けで描く（どのアイコンかは `lineupSilhouette.js` の `silhouetteIndexOf` が決め、ここでは判断しない）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<import('./lineupIntroLayout.js').LineupIntroLayout>} layout 配置
 * @param {import('./layout.js').BattleLayout} battleLayout 盤面の攻防の配置（敵の絵の配置を読む）
 * @param {LineupIntroModel} model 描く内容
 * @param {import('../anim/lineupIntroShow.js').LineupIntroLook} look 見た目
 * @param {import('./lineupSilhouette.js').LineupSilhouette|null} silhouette ボスのアイコンのシルエットの焼き付け（無ければ null）
 * @param {import('./lineupHeroView.js').LineupHeroModel} heroModel 英雄の枠の内容
 * @returns {void}
 */
function drawContent(ctx, layout, battleLayout, model, look, silhouette, heroModel) {
  const lk = LINEUP_INTRO_LOOK;
  drawOutlinedText(ctx, actTitleText(model.act), layout.headingAct.x, layout.headingAct.y, lk.headingActFont, lk.headingActStrokeWidth);
  drawLogo(ctx, LOGO_IDS.stage, layout.headingStage.x, layout.headingStage.y, layout.headingStage.scale);
  drawDigits(ctx, model.actStage, layout.headingDigits.x, layout.headingDigits.y, layout.headingDigits.scale);

  const spots = lineupSpots(layout, model.icons.length, look.centerIndex);
  for (const x of spots.arrows) {
    drawPlainText(ctx, LINEUP_INTRO_TEXT.arrow, x, layout.rowY, lk.link, 'center');
  }
  if (spots.ellipsisX !== null) {
    drawPlainText(ctx, LINEUP_INTRO_TEXT.ellipsis, spots.ellipsisX, layout.rowY, lk.link, 'center');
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
      drawPlainText(ctx, LINEUP_INTRO_TEXT.boss, spot.x, layout.rowY - half - lk.bossMark.gap, lk.bossMark, 'center');
    }
  }

  if (model.bossLeft !== null) {
    const last = spots.icons[model.icons.length - 1];
    if (last !== undefined) {
      drawPlainText(ctx, bossLeftText(model.bossLeft), last.x + half, layout.rowY + half + lk.bossLeft.gap, lk.bossLeft, 'right');
    }
  } else {
    const now = spots.icons[model.currentIndex];
    if (now !== undefined) {
      drawPlainText(ctx, LINEUP_INTRO_TEXT.boss, now.x, layout.rowY + half + lk.bossNow.gap, lk.bossNow, 'center');
    }
  }

  drawOutlinedText(ctx, model.enemyName, layout.enemyName.x, layout.enemyName.y, lk.enemyNameFont, lk.enemyNameStrokeWidth, layout.enemyNameMaxWidth);
  drawLineupHero(ctx, layout, heroModel);
  if (look.hint) {
    drawPlainText(ctx, LINEUP_INTRO_TEXT.hint, layout.hint.x, layout.hint.y, lk.hint, 'center');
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
 * @param {import('./lineupHeroView.js').LineupHeroModel} heroModel 英雄の枠の内容（`lineupHeroModel` の値。描くたびに読み直す）
 * @returns {void}
 */
export function drawLineupIntro(ctx, layout, battleLayout, model, look, silhouette, heroModel) {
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
    drawOutlinedText(ctx, actTitleText(model.act), 0, 0, lk.titleFont, lk.titleStrokeWidth);
    ctx.restore();
  }

  if (look.contentAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = look.contentAlpha;
    drawContent(ctx, layout, battleLayout, model, look, silhouette, heroModel);
    ctx.restore();
  }
}
