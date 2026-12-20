/**
 * 責務: 合図（準備終了の暗幕とロゴ・BATTLE!・フェーズの始まりのロゴ・数字・予告の文字）の描画。
 * 状態は変えず、ルール層・anim は実行時に import しない。
 */

import { LOGO_IDS, drawLogo, drawDigits } from './spriteView.js';
import { enemyActionText, countdownText, stolenActionsText } from './battleText.js';

/** 準備終了の暗幕の色。 */
const READY_DIM_COLOR = '#000000';
/** 準備終了の暗幕の最大の濃さ（`look.dim` が 1 のとき）。試遊で決め直す。 */
const READY_DIM_ALPHA = 0.35;
/** 文字の中身の色（白）。 */
const TEXT_FILL = '#ffffff';
/** 文字の縁の色（暗い色）。 */
const TEXT_STROKE = '#111827';
/** 文字の縁の太さ（px）。 */
const TEXT_STROKE_WIDTH = 8;
/** 予告の文字のフォント。 */
const INTENT_FONT = 'bold 40px sans-serif';
/** 引かれた行動回数「AP −N」の中身の色（予告の文字の白と分ける）。 */
const STOLEN_FILL = '#ff9a6b';
/** 引かれた行動回数「AP −N」のフォント。 */
const STOLEN_FONT = 'bold 40px sans-serif';
/** 数え下ろしの文字のフォント。 */
const COUNTDOWN_FONT = 'bold 30px sans-serif';

/**
 * 描くときにシーンが渡すゲームの値（ルール層の問い合わせから作る）。
 * @typedef {Object} BannerValues
 * @property {number} turn いまの敵との戦闘で何ターン目か（1 から。始まりの演出の TURN N）
 * @property {string} enemyTypeId 敵の種類の識別子（予告の文字の子の名前を選ぶ）
 * @property {import('../rules/combatants.js').EnemyIntent|null} intent 敵の予告（なければ null）
 * @property {number|null} countdown 攻撃までの残りフェーズ数（数え下ろしがなければ null）
 * @property {{ power: number, turnsLeft: number }|null} [siege] 攻城兵器の値（予告の文字の最後に「兵器 20 あと1」を足す。なければ null か省く）
 * @property {Readonly<Record<string, number>>|null} [vanish] 石像がある間の、ゲージごとの残りの消える数（予告の文字の最後に「石像: 剣 −5」を足す。なければ null か省く）
 * @property {number} [theftForecast] 攻撃が全部城に通ったときに次のターンの行動回数から引かれる数（`game.theftForecast()`。1 以上なら予告の攻撃の文字の最後に「（AP −2）」を足す。0 か省くと足さない）
 * @property {{ count: number, now: boolean }|null} [burrow] 穴掘りの値（`burrowIntentOf` の値。予告の文字の最後に「穴掘り 10 次のターン城を直接攻撃」を足す。なければ null か省く）
 * @property {number} [stolenActions] 今のターンの始まりに行動回数から引かれた数（`BoardScene.stolenActions`。1 以上なら TURN の番号の右に「AP −2」を描く。0 か省くと描かない）
 */

/**
 * 縁取りの文字を中央ぞろえで描く（縁 → 中身の順）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} text 文字
 * @param {string} font フォント
 * @param {number} x 中心の x
 * @param {number} y 中心の y
 * @param {number} maxW 文字の最大の幅
 * @param {number} [scale] 倍率（既定 1。文字の中心を軸にする。0 以下なら描かない）
 * @param {number} [strokeWidth] 縁の太さ（px。既定は TEXT_STROKE_WIDTH）
 * @param {string} [fill] 中身の色（既定は TEXT_FILL の白）
 * @returns {void}
 */
function drawOutlinedText(ctx, text, font, x, y, maxW, scale = 1, strokeWidth = TEXT_STROKE_WIDTH, fill = TEXT_FILL) {
  if (scale <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = TEXT_STROKE;
  ctx.fillStyle = fill;
  ctx.strokeText(text, 0, 0, maxW);
  ctx.fillText(text, 0, 0, maxW);
  ctx.restore();
}

/**
 * 準備終了（暗幕とロゴ）を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./bannerLayout.js').BannerLayout} bannerLayout 合図の配置
 * @param {import('../anim/bannerShow.js').BannerLook} look 見た目
 * @returns {void}
 */
function drawReady(ctx, bannerLayout, look) {
  const { screen, ready } = bannerLayout;
  ctx.save();
  ctx.globalAlpha = look.alpha * READY_DIM_ALPHA * look.dim;
  ctx.fillStyle = READY_DIM_COLOR;
  ctx.fillRect(screen.x, screen.y, screen.w, screen.h);
  ctx.restore();
  drawLogo(ctx, LOGO_IDS.ready, ready.x, ready.y, look.scale);
}

/**
 * BATTLE! のロゴを描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./bannerLayout.js').BannerLayout} bannerLayout 合図の配置
 * @param {import('../anim/bannerShow.js').BannerLook} look 見た目
 * @returns {void}
 */
function drawBattle(ctx, bannerLayout, look) {
  const { battle } = bannerLayout;
  drawLogo(ctx, LOGO_IDS.battle, battle.x, battle.y, look.scale);
}

/**
 * フェーズの始まり（PHASE・番号・番号の右の「AP −N」（引かれた行動回数。1 以上のときだけ）・予告の文字・数え下ろし）を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./bannerLayout.js').BannerLayout} bannerLayout 合図の配置
 * @param {import('../anim/bannerShow.js').BannerLook} look 見た目
 * @param {BannerValues} values ゲームの値
 * @returns {void}
 */
function drawPhaseIntro(ctx, bannerLayout, look, values) {
  const { intro } = bannerLayout;
  drawLogo(ctx, LOGO_IDS.phase, intro.x, intro.logoY, look.scale);
  drawDigits(ctx, values.turn, intro.x, intro.numberY, look.scale);
  if ((values.stolenActions ?? 0) >= 1) {
    drawOutlinedText(ctx, stolenActionsText(values.stolenActions), STOLEN_FONT, intro.stolenX, intro.numberY, intro.maxW, look.scale, TEXT_STROKE_WIDTH, STOLEN_FILL);
  }
  if (values.intent !== null) {
    drawOutlinedText(ctx, enemyActionText(values.intent, values.enemyTypeId, values.siege ?? null, values.vanish ?? null, values.theftForecast ?? 0, values.burrow ?? null), INTENT_FONT, intro.x, intro.textY, intro.maxW);
  }
  if (values.countdown !== null) {
    drawOutlinedText(ctx, countdownText(values.countdown), COUNTDOWN_FONT, intro.x, intro.subTextY, intro.maxW);
  }
}

/**
 * いま出ている合図を描く。`look.kind` が null なら何もしない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./bannerLayout.js').BannerLayout} bannerLayout 合図の配置
 * @param {import('../anim/bannerShow.js').BannerLook} look 合図の見た目（種類・倍率・濃さ・暗幕）
 * @param {BannerValues} values ゲームの値
 * @returns {void}
 */
export function drawBanner(ctx, bannerLayout, look, values) {
  if (look.kind === null) return;
  ctx.save();
  ctx.globalAlpha = look.alpha;
  if (look.kind === 'ready') drawReady(ctx, bannerLayout, look);
  else if (look.kind === 'battle') drawBattle(ctx, bannerLayout, look);
  else if (look.kind === 'phase') drawPhaseIntro(ctx, bannerLayout, look, values);
  ctx.restore();
}
