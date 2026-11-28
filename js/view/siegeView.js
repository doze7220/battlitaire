/**
 * 責務: 攻城兵器の絵を戦闘の段に描く（足元を軸にした傾き・下へのずれ・濃さの見た目つき。敵の入りの横のずれも合わせる）。
 * 状態は変えず、ルール層・anim は実行時に import しない。
 */

import { drawSpriteFit } from './spriteView.js';

/**
 * 描く兵器の値。
 * @typedef {Object} SiegeDrawValues
 * @property {number} hp 今の HP
 * @property {number} maxHp 最大 HP
 * @property {number} power 撃つときの威力
 * @property {number} turnsLeft 撃つまでのターン
 * @property {{ visible: boolean, dy: number, tilt: number, alpha: number }|null} body 体の見た目（null は見えて・ずれなし）
 */

/**
 * 兵器の絵を描く。`siege` が null なら何もしない。`entrance` が null でなく見えないなら描かず、横のずれ（dx）があれば一緒にずらす。
 * `body` が null は「見えて・ずれなし」。描くのは敵の種類の配置（`battleLayout.siegePlaces`）の絵で、足元を軸に tilt だけ傾け、dy だけ下げ、濃さ alpha で描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（siegePlaces を読む）
 * @param {string} typeId 敵の種類の識別子（配置の表の行を選ぶ。行がなければ Error）
 * @param {SiegeDrawValues|null} siege 描く兵器の値（なければ null）
 * @param {{ visible: boolean, dx: number }|null} entrance 段取りの間の敵の入りの見た目（攻防の演出中は null）
 * @returns {void}
 */
export function drawSiegeEngine(ctx, battleLayout, typeId, siege, entrance) {
  if (siege === null) return;
  if (entrance !== null && !entrance.visible) return;
  if (!Object.prototype.hasOwnProperty.call(battleLayout.siegePlaces, typeId)) {
    throw new Error(`siegeView: 兵器の配置の表に「${typeId}」の行がありません`);
  }
  const body = siege.body;
  if (body !== null && !body.visible) return;
  const rect = battleLayout.siegePlaces[typeId].rect;
  const dx = entrance !== null ? entrance.dx : 0;
  const dy = body !== null ? body.dy : 0;
  const tilt = body !== null ? body.tilt : 0;
  const alpha = body !== null ? body.alpha : 1;
  ctx.save();
  ctx.translate(rect.x + rect.w / 2 + dx, rect.y + rect.h + dy);
  if (tilt !== 0) ctx.rotate(tilt);
  ctx.globalAlpha *= alpha;
  drawSpriteFit(ctx, battleLayout.siegePlaces[typeId].sprite, { x: -rect.w / 2, y: -rect.h, w: rect.w, h: rect.h });
  ctx.restore();
}
