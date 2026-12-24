/**
 * 責務: 持ち場の残り火の炎を、兵と同じ家に並べて描く（地面の下端の y で奥・手前に分ける）。
 * 状態は変えず、炎の数・場所の番号は渡された見た目の値を読むだけで数えない。ルール層は import しない。
 */

import { EMBER_LOOKS } from '../looks/emberLooks.js';
import { campSlot } from './campSlots.js';
import { SPRITE_IDS, drawSpriteCentered } from './spriteView.js';

/**
 * 残り火の炎の片方の層を、戦闘の段の中で切り抜いて、奥から（足元の y の小さい順に）描く。
 * 足元の y が `groundY` より上の炎は奥（'back'）、ほかは手前（'front'）で、境目は兵と同じ。大きさは `gameTime` の sin でゆらす（家の番号ごとにずらす）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {{ look: import('../anim/emberShow.js').EmberLook, gameTime: number }|null} embers 残り火の見た目と、ゆらぎに使うゲーム内の累積時間（ms）。null は何も描かない
 * @param {'back'|'front'} layer 描く層
 * @returns {void}
 */
export function drawEmbers(ctx, battleLayout, embers, layer) {
  if (embers === null) return;
  const { area, troops, groundY } = battleLayout;
  const L = EMBER_LOOKS;
  const flames = [];
  for (const flame of embers.look.flames) {
    const home = campSlot(troops.camps[flame.gauge], flame.slot);
    if ((home.y < groundY) === (layer === 'back')) flames.push({ flame, home });
  }
  flames.sort((a, b) => a.home.y - b.home.y);
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  ctx.clip();
  for (const { flame, home } of flames) {
    const phase = embers.gameTime / L.swayMs + flame.slot * L.swaySlotShift;
    const sway = 1 + L.swayRatio * Math.sin(phase * Math.PI * 2);
    const size = troops.size * L.sizeRatio * flame.scale * sway;
    ctx.globalAlpha = flame.alpha;
    // 炎の下端を足元にそろえる（絵は長い方の辺が縦なので、中心は足元から size の半分だけ上）
    drawSpriteCentered(ctx, SPRITE_IDS.fire, home.x, home.y - size / 2, size);
  }
  ctx.restore();
}
