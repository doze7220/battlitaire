/**
 * 責務: 金貨が換わった弓兵の体・人数の数字・増減の印を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。位置は配置の点を読むだけで、ここで求め直さない。人数や体の数の移り変わりは決めず、受けた値を描く。
 */

import { drawTroop } from './troopView.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 弓兵の体1つの姿勢（兵の今の見た目 `TroopSample` の、描くのに使う項目と同じ形）。
 * @typedef {Object} CastleBowmanBody
 * @property {number} x 足元の中心の x
 * @property {number} footY 足元の y
 * @property {number} sortY 描く順に使う地面の上の y（小さいほど奥）
 * @property {number} tilt 傾き（rad。足元を軸）
 * @property {number} alpha 濃さ（0〜1）
 * @property {number} scaleX 横の伸び縮み（1 で元の大きさ）
 * @property {number} scaleY 縦の伸び縮み（1 で元の大きさ）
 */

/**
 * 弓兵の増減の印（人数の数字の上に出す「+N」「−N」）。
 * @typedef {Object} CastleBowmenMark
 * @property {number} amount 増減の人数（正は「+N」、負は「−N」。0 は渡さない）
 * @property {number} rise 出た位置からの持ち上がり（px。上が正）
 * @property {number} alpha 濃さ（0〜1）
 */

/**
 * 金貨が換わった弓兵の見た目の値。
 * @typedef {Object} CastleBowmenLook
 * @property {number} count 数字に出す人数（0 なら数字を出さない）
 * @property {ReadonlyArray<Readonly<CastleBowmanBody>>|null} bodies 描く体の並び。null なら、人数（多くても配置の家の数。家の数は `BATTLE_STAGE_LOOKS.castle.bowmen.max` まで）だけ先頭の家から立てる
 * @property {ReadonlyArray<Readonly<CastleBowmenMark>>} marks 増減の印の並び
 */

/**
 * 数字の文字を、縁取りつきで右端をそろえて描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} text 文字
 * @param {number} rightX 右端の x
 * @param {number} centerY 中心の y
 * @param {number} size 文字の大きさ（px）
 * @param {string} color 文字の色
 * @returns {void}
 */
function drawNumber(ctx, text, rightX, centerY, size, color) {
  const look = BATTLE_STAGE_LOOKS.castle.bowmen;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = look.strokeWidth;
  ctx.strokeStyle = look.stroke;
  ctx.fillStyle = color;
  ctx.strokeText(text, rightX, centerY);
  ctx.fillText(text, rightX, centerY);
}

/**
 * 金貨が換わった弓兵を、奥の体から手前の体、人数の数字、増減の印の順に描く。引数は書き換えない。
 * 体は `drawTroop` の弓兵の見た目（自軍の向き）。印の文字は人数の数字の上に右端をそろえ、`rise` だけ持ち上げる。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<{ homes: ReadonlyArray<{ x: number, y: number }>, label: { x: number, y: number } }>} place 体の家と数字の右端の位置（`BattleLayout.castleBowmen`）
 * @param {number} size 体の大きさ（兵の大きさ `BattleLayout.troops.size`）
 * @param {Readonly<CastleBowmenLook>|null} look 見た目の値（null なら何も描かない）
 * @returns {void}
 */
export function drawCastleBowmen(ctx, place, size, look) {
  if (look === null) return;
  const style = BATTLE_STAGE_LOOKS.castle.bowmen;
  const bodies = look.bodies ?? place.homes.slice(0, Math.min(look.count, place.homes.length)).map((home) => ({ x: home.x, footY: home.y, sortY: home.y, tilt: 0, alpha: 1, scaleX: 1, scaleY: 1 }));
  ctx.save();
  for (const body of [...bodies].sort((a, b) => a.sortY - b.sortY)) {
    drawTroop(ctx, 'attack', body.x, body.footY, size, body.tilt, body.alpha, body.scaleX, body.scaleY, null, false, false, false, null, false, true);
  }
  const { x, y } = place.label;
  if (look.count > 0) drawNumber(ctx, String(look.count), x, y, style.labelSize, style.labelColor);
  for (const mark of look.marks) {
    ctx.save();
    ctx.globalAlpha = mark.alpha;
    const text = mark.amount > 0 ? `+${mark.amount}` : `−${-mark.amount}`;
    drawNumber(ctx, text, x, y - (style.labelSize + style.markSize) / 2 - style.markGap - mark.rise, style.markSize, mark.amount > 0 ? style.gainColor : style.lossColor);
    ctx.restore();
  }
  ctx.restore();
}
