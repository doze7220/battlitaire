/**
 * 責務: 金貨が換わった罠の絵と、数の数字・増減の印を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。位置は配置の点を読むだけで、ここで求め直さない。数や体の数の移り変わりは決めず、受けた値を描く。
 */

import { drawGoodsCount } from './goodsCountView.js';
import { SPRITE_IDS, SIDES, drawUnit } from './spriteView.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 金貨が換わった罠の見た目の値（弓兵の `CastleBowmenLook` と同じ形）。
 * @typedef {Object} CastleTrapLook
 * @property {number} count 数字に出す罠の数（0 なら数字を出さない）
 * @property {ReadonlyArray<Readonly<import('./castleBowmenView.js').CastleBowmanBody>>|null} bodies 描く体の並び。null なら、罠の数（多くても配置の家の数。家の数は `BATTLE_STAGE_LOOKS.castle.traps.max` まで）だけ先頭の家に置く
 * @property {ReadonlyArray<Readonly<import('./goodsCountView.js').GoodsMark>>} marks 増減の印の並び
 */

/**
 * 罠の絵を、奥の体から手前の体の順に描く（数字は `drawCastleTrapCount`）。引数は書き換えない。
 * 体はユニットの絵（足元が原点）を決まりの倍率で描き、傾き・伸び縮みは足元を軸にかける。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<{ homes: ReadonlyArray<{ x: number, y: number }>, label: { x: number, y: number } }>} place 体の家と数字の中心の位置（`BattleLayout.castleTraps`）
 * @param {Readonly<CastleTrapLook>|null} look 見た目の値（null なら何も描かない）
 * @returns {void}
 */
export function drawCastleTraps(ctx, place, look) {
  if (look === null) return;
  const bodies = look.bodies ?? place.homes.slice(0, Math.min(look.count, place.homes.length)).map((home) => ({ x: home.x, footY: home.y, sortY: home.y, tilt: 0, alpha: 1, scaleX: 1, scaleY: 1 }));
  for (const body of [...bodies].sort((a, b) => a.sortY - b.sortY)) {
    ctx.save();
    ctx.globalAlpha *= body.alpha;
    ctx.translate(body.x, body.footY);
    ctx.rotate(body.tilt);
    ctx.scale(body.scaleX, body.scaleY);
    drawUnit(ctx, SPRITE_IDS.trap, 0, 0, SIDES.own);
    ctx.restore();
  }
}

/**
 * 罠の数の数字と増減の印を描く（兵に隠れないよう、呼ぶ側は手前の兵の後に呼ぶ）。引数は書き換えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {Readonly<{ homes: ReadonlyArray<{ x: number, y: number }>, label: { x: number, y: number } }>} place 体の家と数字の中心の位置（`BattleLayout.castleTraps`）
 * @param {Readonly<CastleTrapLook>|null} look 見た目の値（null なら何も描かない）
 * @returns {void}
 */
export function drawCastleTrapCount(ctx, place, look) {
  if (look === null) return;
  drawGoodsCount(ctx, place.label, 'center', BATTLE_STAGE_LOOKS.castle.traps, look.count, look.marks);
}
