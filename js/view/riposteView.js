/**
 * 責務: 英雄の返しで、盾の兵の当たる位置から敵の体へ弧を描いて飛ぶ光を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。位置は演出の進み具合と配置から求める。
 */

import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 光が出る位置（盾の兵の当たる位置）を求める。防御の兵の陣地の前の端から、相打ちで前へ踏み出す距離だけ前で、兵が当たる高さの中央（体の中央）。
 * @param {import('./layout.js').TroopLayout} troops 兵の配置（`layout.battle.troops`）
 * @returns {{x: number, y: number}} 出る位置
 */
function shieldContactOf(troops) {
  const camp = troops.camps.defense;
  return { x: camp.x + camp.w + troops.blockStepX, y: (troops.contactTop + troops.contactBottom) / 2 - troops.size / 2 };
}

/**
 * 進み具合 p の光の位置を求める（直線に、頂点の持ち上がり `arcH` の弧を足す）。
 * @param {{x: number, y: number}} from 出る位置
 * @param {import('../anim/riposteShow.js').RiposteLightLook} light 光（着く位置）
 * @param {number} p 進み具合（0 から 1）
 * @returns {{x: number, y: number}} 位置
 */
function pointAt(from, light, p) {
  return {
    x: from.x + (light.toX - from.x) * p,
    y: from.y + (light.toY - from.y) * p - Math.sin(Math.PI * p) * BATTLE_STAGE_LOOKS.riposte.arcH,
  };
}

/**
 * 丸を1つ塗る。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{x: number, y: number}} at 中心
 * @param {number} radius 半径（px）
 * @param {string} color 色
 * @returns {void}
 */
function fillDot(ctx, at, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(at.x, at.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * 返しの光を描く。光ごとに、後ろから尾（進み具合を `tailStep` ずつ戻した、小さく薄い丸）、外の光、芯の順に重ねる。
 * 大きさ・弧・尾・色は `BATTLE_STAGE_LOOKS.riposte`。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {import('../anim/riposteShow.js').RiposteLightLook[]|null} lights 見える光（`BattleLook.riposteLights`。null か空なら描かない）
 * @returns {void}
 */
export function drawRiposteLights(ctx, battleLayout, lights) {
  if (lights === null || lights.length === 0) return;
  const look = BATTLE_STAGE_LOOKS.riposte;
  const from = shieldContactOf(battleLayout.troops);
  ctx.save();
  for (const light of lights) {
    for (let k = look.tailCount; k >= 1; k--) {
      const p = light.progress - k * look.tailStep;
      if (p < 0) continue;
      const fade = 1 - k / (look.tailCount + 1);
      ctx.globalAlpha = fade;
      fillDot(ctx, pointAt(from, light, p), look.radius * fade, look.glowColor);
    }
    const head = pointAt(from, light, light.progress);
    ctx.globalAlpha = look.glowAlpha;
    fillDot(ctx, head, look.glowRadius, look.glowColor);
    ctx.globalAlpha = 1;
    fillDot(ctx, head, look.radius, look.color);
  }
  ctx.restore();
}
