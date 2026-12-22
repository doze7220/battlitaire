/**
 * 責務: 盤面の印（状態異常防御がまだ使える間の星と丸）の焼き付けを作り、列の領域の真ん中に薄く描く。
 * 出すかどうかは決めない（呼ぶ側が焼き付けを渡すかで決める）。状態は読むだけで変えない。
 */

import { SPRITE_IDS, drawSpriteCentered } from './spriteView.js';
import { createPictureBake } from './troopBakes.js';
import { AILMENT_GUARD_MARK_LOOKS } from '../looks/ailmentGuardLooks.js';

/** 焼き付ける範囲の四方に足す余白（px。線の縁のにじみを収める）。 */
const BAKE_PAD = 1;

/**
 * 印の絵を原点を中心にして1枚に焼き付ける（不透明のまま。薄くするのは描くとき）。
 * シーンの `init` から呼び、`draw` の中では呼ばない。使い終えたら呼ぶ側が `dispose()` で手放す。
 * @returns {*} 焼き付け（`draw(ctx)`・`dispose()` を持つ）
 */
export function createAilmentGuardMarkBake() {
  const size = AILMENT_GUARD_MARK_LOOKS.size;
  const edge = size / 2 + BAKE_PAD;
  return createPictureBake(
    (ctx) => drawSpriteCentered(ctx, SPRITE_IDS.ailmentGuard, 0, 0, size),
    { minX: -edge, minY: -edge, maxX: edge, maxY: edge },
  );
}

/**
 * 印を、x は一番左の列の左端と一番右の列の右端の真ん中、y は列の領域の高さの真ん中に描く。
 * 焼き付けた1枚の絵に濃さをかけるので、線が交わる所だけ濃くならない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').ColumnLayout[]} columns 今の配置の列の領域（左から順）
 * @param {*} bake `createAilmentGuardMarkBake` の焼き付け
 * @returns {void}
 */
export function drawAilmentGuardMark(ctx, columns, bake) {
  const first = columns[0];
  const last = columns[columns.length - 1];
  ctx.save();
  ctx.translate((first.x + last.x + last.w) / 2, first.y + first.h / 2);
  ctx.globalAlpha *= AILMENT_GUARD_MARK_LOOKS.alpha;
  bake.draw(ctx);
  ctx.restore();
}
