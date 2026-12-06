/**
 * 責務: 魅了の弾の光の縁（飛ぶ弾）と、敵の後ろで待つ弾（光の縁つきの玉）と、攻防の終わりに散る弾（欠片）を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。
 */

import { drawReleaseOrbs } from './orbView.js';
import { charmIdleSpots } from './charmLayout.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';
import { suitLook } from './suitStyle.js';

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
 * @param {{suit: string|null, hero?: string|null, x: number, y: number, size: number, alpha: number}[]} orbs 飛ぶ弾（`OrbLook` の配列）。色は玉本体（スートの色、英雄の玉は英雄の色）が担い、縁は共通の色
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

/**
 * 攻防の終わりに散る魅了の弾を描く。弾ごとに、待っていた位置（`charmIdleSpots` の `gauge` の `index` 番目）を中心に、
 * `max(1, min(scatterPieces, floor(scatterPieceBudget / 弾の総数)))` 個（弾の総数は描く弾 `orbs` の数。欠片の総数を `scatterPieceBudget` 前後に抑える）の欠片を `scatterDistance × progress` だけ外へ広げ、弾の透明度（`alpha`）で薄くして描く。
 * 色は各弾の `suit` で `suitLook(suit).color` を引く（スートが null なら `suitLook` の既定の色。ゲージから色は引かない）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {string} typeId 魅了した敵の種類の識別子
 * @param {Object<string, {count: number, suit: (string|null)}>} idle 散る前に待っていた弾の写し（位置を求める元。`CharmScatterOrb` の `gauge`・`index` が指す）
 * @param {{gauge: string, index: number, suit: (string|null), progress: number, alpha: number}[]} orbs 散る弾（`CharmScatterOrb` の並び）
 * @returns {void}
 */
export function drawCharmScatter(ctx, battleLayout, typeId, idle, orbs) {
  const look = BATTLE_STAGE_LOOKS.charm;
  const spots = charmIdleSpots(battleLayout, typeId, idle);
  const pieceSize = look.orbSize / 2;
  const pieces = Math.max(1, Math.min(look.scatterPieces, Math.floor(look.scatterPieceBudget / orbs.length)));
  for (const orb of orbs) {
    const spot = spots[orb.gauge]?.[orb.index];
    if (spot === undefined) continue;
    ctx.save();
    ctx.globalAlpha = orb.alpha;
    ctx.fillStyle = suitLook(/** @type {string} */ (orb.suit)).color;
    const reach = look.scatterDistance * orb.progress;
    for (let k = 0; k < pieces; k++) {
      const angle = (Math.PI * 2 * k) / pieces;
      ctx.beginPath();
      ctx.arc(spot.x + Math.cos(angle) * reach, spot.y + Math.sin(angle) * reach, pieceSize / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
