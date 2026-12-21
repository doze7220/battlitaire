/**
 * 責務: 穴掘り（穴と穴掘り）の描き方（穴を先・穴掘りを後に足元の y の奥から描き、沈む・傾く見た目を付ける）と、段取りの間の並びの見た目・予告の札へ渡す値の選び方を持つ。
 * 状態は変えず、ルール層・anim は実行時に import しない（型の参照だけ）。
 */

import { SIDES, drawUnit } from './spriteView.js';

/**
 * 穴掘りと穴の描く見た目。
 * @typedef {Object} BurrowStageLook
 * @property {Array<{ x: number, y: number, alpha: number }>} holes 穴（足元＝穴の中心の位置と濃さ）
 * @property {Array<{ x: number, y: number, alpha: number, sink: number, tilt: number }>} diggers 穴掘り（足元の位置・濃さ・足元より下へ沈む量 px・足元を軸にした傾き rad。`sampleBurrow` が `TroopSample.tilt` を写した値（`moveStyle` が 'sway' のとき、城へ進む間（移動の脚の途中）だけ 0 でない。倒れて飛ぶ間・待つ間は 0）。`waitingBurrowLook` が作る家に止まる見た目は 0）
 */

/**
 * 段取りの間の予告の札・始まりの文字へ渡す値を、穴掘りの状態から選ぶ。数えない（状態の値をそのまま写す）。
 * @param {{ waiting: number, raid: number }|null} burrow `game.enemy.burrow`（穴掘りを持たない敵は null）
 * @returns {{ count: number, now: boolean }|null} 待機があれば `{ count: waiting, now: false }`、城を攻撃する予定があれば `{ count: raid, now: true }`、ほかは null
 */
export function burrowIntentOf(burrow) {
  if (burrow === null || burrow === undefined) return null;
  if (burrow.waiting >= 1) return { count: burrow.waiting, now: false };
  if (burrow.raid >= 1) return { count: burrow.raid, now: true };
  return null;
}

/**
 * 段取りの間の、家に並んだ穴掘りの見た目を作る（現れる動きの見た目をつける）。
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`burrowPlaces`）
 * @param {string} typeId 敵の種類の識別子
 * @param {number} count 待機の数（`game.enemy.burrow.waiting`）
 * @param {{ dx: number, holeAlpha: number, visible: boolean }|null} arrival 現れる動きの見た目（null は見えて・ずれなし・穴は濃さ 1）
 * @returns {BurrowStageLook|null} 見た目。配置がない敵・数 0・見えないときは null
 */
export function waitingBurrowLook(battleLayout, typeId, count, arrival) {
  if (!Object.prototype.hasOwnProperty.call(battleLayout.burrowPlaces, typeId)) return null;
  if (count < 1) return null;
  if (arrival !== null && !arrival.visible) return null;
  const dx = arrival === null ? 0 : arrival.dx;
  const holeAlpha = arrival === null ? 1 : arrival.holeAlpha;
  const homes = battleLayout.burrowPlaces[typeId].homes(count);
  return {
    holes: holes(homes, holeAlpha),
    diggers: homes.map((h) => ({ x: h.x + dx, y: h.y, alpha: 1, sink: 0, tilt: 0 })),
  };
}

/**
 * 足元の並びから穴の並びを作る。
 * @param {Array<{ x: number, y: number }>} homes 足元の並び
 * @param {number} alpha 穴の濃さ
 * @returns {Array<{ x: number, y: number, alpha: number }>} 穴の並び
 */
function holes(homes, alpha) {
  return homes.map((h) => ({ x: h.x, y: h.y, alpha }));
}

/**
 * 穴と穴掘りを描く（穴を先・穴掘りを後。それぞれ足元の y の小さい順＝奥から）。穴掘りは `drawUnit(..., SIDES.enemy)`。
 * `tilt` が 0 でなければ足元を軸に回す（`troopView.js` の `drawTroop` と同じ「足元へ移す → 回す」）。`sink` が 0 より大きければ足元の y より上だけを切り抜いて下へずらす（穴の中へ沈む）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`burrowPlaces`）
 * @param {string} typeId 敵の種類の識別子
 * @param {BurrowStageLook|null} look 見た目（null か配置のない敵は何も描かない）
 * @returns {void}
 */
export function drawBurrow(ctx, battleLayout, typeId, look) {
  if (look === null) return;
  if (!Object.prototype.hasOwnProperty.call(battleLayout.burrowPlaces, typeId)) return;
  const place = battleLayout.burrowPlaces[typeId];
  const holeList = [...look.holes].sort((a, b) => a.y - b.y);
  const diggerList = [...look.diggers].sort((a, b) => a.y - b.y);
  for (const h of holeList) {
    if (h.alpha <= 0) continue;
    ctx.save();
    ctx.globalAlpha = h.alpha;
    drawUnit(ctx, place.holeSprite, h.x, h.y, SIDES.enemy);
    ctx.restore();
  }
  for (const d of diggerList) {
    if (d.alpha <= 0) continue;
    ctx.save();
    ctx.globalAlpha = d.alpha;
    if (d.sink > 0) {
      // 足元（穴の面）より上だけを残す。切り抜きは沈む前の位置に固定し、そのあと絵を下へずらす。
      const reach = place.size * 3;
      ctx.beginPath();
      ctx.rect(d.x - place.size * 2, d.y - reach, place.size * 4, reach);
      ctx.clip();
      ctx.translate(0, d.sink);
    }
    ctx.translate(d.x, d.y);
    if (d.tilt !== 0) ctx.rotate(d.tilt);
    drawUnit(ctx, place.sprite, 0, 0, SIDES.enemy);
    ctx.restore();
  }
}
