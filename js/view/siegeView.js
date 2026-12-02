/**
 * 責務: 攻城兵器の絵を戦闘の段に描く（足元を軸にした傾き・下へのずれ・濃さの見た目つき。敵の入りの横のずれも合わせる）と、城へ飛ぶ石を描く。兵器の体が見えるかを判定する。
 * 状態は変えず、ルール層・anim は実行時に import しない。
 */

import { drawSpriteFit } from './spriteView.js';

/** 飛ぶ石の半径（px）。試遊で決め直す。 */
const STONE_RADIUS = 10;
/** 飛ぶ石の塗りの色（灰色）。 */
const STONE_FILL = '#9e9e9e';
/** 飛ぶ石の縁の色（黒）。 */
const STONE_STROKE = '#000000';
/** 飛ぶ石の縁の太さ（px）。 */
const STONE_LINE_WIDTH = 3;

/**
 * 描く兵器の値。
 * @typedef {Object} SiegeDrawValues
 * @property {number} hp 今の HP
 * @property {number} maxHp 最大 HP
 * @property {number} power 撃つときの威力
 * @property {number} turnsLeft 撃つまでのターン
 * @property {{ visible: boolean, dy: number, tilt: number, alpha: number }|null} body 体の見た目（null は見えて・ずれなし）。落ちて現れる・崩れて消える見た目を含む
 */

/**
 * 兵器の体が見えるか。`body` が null（見えて・ずれなし）か、`body.visible` が真なら真。
 * 段取りの間（boardView.js の経路）は、兵器の絵・最上部のゲージ・予告の兵器の札がこの関数で出すかを決め、ほかで数え直さない。
 * 攻防の演出中は、battleShowView.js が見えない兵器を null にして戦闘の段と最上部のゲージへ渡すので、そちらの見え方はこの関数では決まらない。
 * @param {SiegeDrawValues} siege 描く兵器の値
 * @returns {boolean} 体が見えるなら true
 */
export function isSiegeBodyShown(siege) {
  return siege.body === null || siege.body.visible;
}

/**
 * 兵器の絵を描く。`siege` が null なら何もしない。`entrance` が null でなく見えないなら描かず、横のずれ（dx）があれば一緒にずらす。
 * 兵器が落ちて現れる（`siegeArrival.js`）まで、兵器の絵は描かない。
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
  if (!isSiegeBodyShown(siege)) return;
  const body = siege.body;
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

/**
 * 城へ飛ぶ石（灰色の丸＋黒い縁）を描く。`siege` が null か、石が見えないときは何もしない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ shot: { visible: boolean, x: number, y: number } }|null} siege 攻防の演出中の兵器の見た目（`BattleLook.siege`。なければ null）
 * @returns {void}
 */
export function drawSiegeShot(ctx, siege) {
  if (siege === null || !siege.shot.visible) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(siege.shot.x, siege.shot.y, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = STONE_FILL;
  ctx.fill();
  ctx.lineWidth = STONE_LINE_WIDTH;
  ctx.strokeStyle = STONE_STROKE;
  ctx.stroke();
  ctx.restore();
}
