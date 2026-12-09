/**
 * 責務: 城の弓兵（エルフなど列に常駐する英雄）の姿（城の上に立つ英雄の体と頭の上の強さの数字）を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。位置は配置の矩形（足元と数字の位置にだけ使う）を読み、ここで求め直さない。
 * 絵の大きさは spriteView.js の決まりの倍率で決まる。
 */

import { heroLook } from './heroStyle.js';
import { drawUnit, SIDES } from './spriteView.js';
import { drawHeroPower } from './troopView.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 城の弓兵の姿を描く。体は英雄の見た目の絵を決まりの倍率で、矩形の下端の中央（足元）に自軍の向きで描き、頭の上に強さの数字（`drawHeroPower`）を描く。引数は書き換えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} rect 弓兵の絵の矩形（`BattleLayout.castleArcher`。下端が足元）
 * @param {{ heroId: string, power: number }|null} archer 城の弓兵（`game.castleArcher()`。null なら何も描かない）
 * @returns {void}
 */
export function drawCastleArcher(ctx, rect, archer) {
  if (archer === null) return;
  ctx.save();
  drawUnit(ctx, heroLook(archer.heroId).body, rect.x + rect.w / 2, rect.y + rect.h, SIDES.own);
  drawHeroPower(ctx, archer.power, rect.x + rect.w / 2, rect.y - BATTLE_STAGE_LOOKS.heroPowerLabel.gap, 1);
  ctx.restore();
}
