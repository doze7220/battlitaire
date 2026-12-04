/**
 * 責務: 魅了の弾の光の縁（飛ぶ弾）と、敵の後ろで待つ弾（光の縁つきの玉）を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。
 */

import { drawReleaseOrbs } from './orbView.js';
import { charmIdleSpots } from './charmLayout.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 玉の光の縁（玉の外周の輪）を描く。玉の濃さ（`alpha`）に合わせて薄くする。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{x: number, y: number, size: number, alpha: number}[]} orbs 玉（`OrbLook` の配列）
 * @returns {void}
 */
function drawGlowRings(ctx, orbs) {
  const look = BATTLE_STAGE_LOOKS.charm;
  for (const o of orbs) {
    ctx.save();
    ctx.globalAlpha = o.alpha;
    ctx.strokeStyle = look.glowColor;
    ctx.lineWidth = look.glowWidth;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.size / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * 魅了で飛ぶ弾（`CharmShow.look().orbs`）の光の縁を描く。玉本体は `orbView.js` の `drawReleaseOrbs` が、縁の後に描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{suit: string, x: number, y: number, size: number, alpha: number}[]} orbs 飛ぶ弾（`OrbLook` の配列）。色は玉本体のスートの色が担い、縁は共通の色
 * @returns {void}
 */
export function drawCharmFlyingGlow(ctx, orbs) {
  drawGlowRings(ctx, orbs);
}

/**
 * 敵の後ろで待つ弾を描く。待つ側のゲージごとに `idle[gauge].count` 個を `charmIdleSpots` の位置に、
 * そのゲージのスート（`idle[gauge].suit`）の色の玉（`drawReleaseOrbs`。スートが null なら `suitLook` の既定の色）と光の縁で描く。
 * `idleReady` が渡されたときは、真のゲージだけを描く（魅了の演出の間、玉が弾け終わったゲージだけ待つ弾が現れる）。省くと全ゲージを描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {string} typeId 魅了した敵の種類の識別子
 * @param {Object<string, {count: number, suit: (string|null)}>|null} idle 待つ側のゲージごとの人数とスート（`game.charmedTroops()?.idle`）。null なら何も描かない
 * @param {Object<string, boolean>|null} [idleReady] ゲージごとの描いてよいか（`CharmShow.look().idleReady`。省く・null は全部描く）
 * @returns {void}
 */
export function drawCharmIdle(ctx, battleLayout, typeId, idle, idleReady = null) {
  if (idle === null) return;
  const spots = charmIdleSpots(battleLayout, typeId, idle);
  const size = BATTLE_STAGE_LOOKS.charm.orbSize;
  /** @type {{suit: string, x: number, y: number, size: number, alpha: number}[]} */
  const orbs = [];
  for (const gauge of Object.keys(spots)) {
    if (idleReady !== null && idleReady[gauge] !== true) continue;
    const suit = /** @type {string} */ (idle[gauge].suit);
    for (const p of spots[gauge]) orbs.push({ suit, x: p.x, y: p.y, size, alpha: 1 });
  }
  drawGlowRings(ctx, orbs);
  drawReleaseOrbs(ctx, { orbs, formulas: [], labels: [] });
}
