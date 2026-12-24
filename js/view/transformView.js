/**
 * 責務: 敵が次の形態へ変身する演出の描画（光 → 元の形態の絵 → 弾を吸い込んだ体の光 → 次の形態の絵 → 2体の影）と影の焼き付けを作る・手放すこと、吸い込みの中心（見えている体の中央）を求めること。
 * 時間は持たず、渡された見た目の値と姿勢で描くだけ。状態は変えず、ルール層・anim は実行時に import しない（型の参照だけ）。
 */

import { drawUnit, unitBoundsOf, unitScaleOf, sidePointX } from './spriteView.js';
import { applyFootPose } from './enemyView.js';
import { createSilhouetteBake } from './silhouetteBake.js';

/** 影の塗りの色と、焼き付ける範囲の余白。 @type {Readonly<import('./silhouetteBake.js').SilhouetteLook>} */
const SHADOW_LOOK = Object.freeze({ color: '#16062a', margin: 4 });
/** 光の円の半径（元の形態の体の枠の高さに対する割合）。 */
const LIGHT_RADIUS_RATE = 0.9;
/** 光の円の色（中心からの位置と色）。 @type {ReadonlyArray<readonly [number, string]>} */
const LIGHT_STOPS = Object.freeze([
  Object.freeze([0, 'rgba(236, 214, 255, 0.95)']),
  Object.freeze([0.45, 'rgba(160, 96, 240, 0.55)']),
  Object.freeze([1, 'rgba(110, 40, 200, 0)']),
]);
/** 姿勢なし。 */
const NO_POSE = Object.freeze({ tilt: 0, scaleX: 1, scaleY: 1 });

/**
 * 影1体分の焼き付け。
 * @typedef {Object} ShadowBake
 * @property {{ draw: function(CanvasRenderingContext2D): void, dispose: function(): void }} bake 焼き付け（原点は絵の範囲の左上）
 * @property {number} left 絵の原点から絵の範囲の左端までの x（画面の px）
 * @property {number} top 絵の原点から絵の範囲の上端までの y（画面の px）
 */

/**
 * 変身の演出の影の焼き付けの組。
 * @typedef {Object} TransformBakes
 * @property {string} fromTypeId 元の形態の敵の種類の識別子
 * @property {string} toTypeId 次の形態の敵の種類の識別子
 * @property {ShadowBake} from 元の形態の影
 * @property {ShadowBake} to 次の形態の影
 * @property {function(): void} dispose 2体の焼き付けを手放す
 */

/**
 * 敵の絵1体の影を焼き付ける。向きは盤面で描く向き（敵の側）と同じ。
 * @param {import('./enemyFigures.js').EnemyFigure} fig 絵の配置
 * @returns {ShadowBake} 影の焼き付け
 */
function openShadowBake(fig) {
  const b = unitBoundsOf(fig.sprite);
  const k = unitScaleOf(fig.sprite);
  const x1 = sidePointX(0, fig.side, b.minX * k);
  const x2 = sidePointX(0, fig.side, b.maxX * k);
  const left = Math.min(x1, x2);
  const top = b.minY * k;
  const draw = (ctx) => drawUnit(ctx, fig.sprite, -left, -top, fig.side);
  const bake = createSilhouetteBake(draw, Math.abs(x2 - x1), (b.maxY - b.minY) * k, SHADOW_LOOK);
  return { bake, left, top };
}

/**
 * 変身の前後の2体の影を焼き付ける。シーンの `init` から呼び、`draw` の中で呼ばない。使い終えたら返り値の `dispose()` で手放す。
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {string} fromTypeId 元の形態の敵の種類の識別子（絵の敵）
 * @param {string} toTypeId 次の形態の敵の種類の識別子（絵の敵）
 * @returns {TransformBakes} 焼き付けの組
 */
export function openTransformBakes(battleLayout, fromTypeId, toTypeId) {
  const from = openShadowBake(battleLayout.enemyFigures[fromTypeId]);
  const to = openShadowBake(battleLayout.enemyFigures[toTypeId]);
  return {
    fromTypeId,
    toTypeId,
    from,
    to,
    dispose() {
      from.bake.dispose();
      to.bake.dispose();
    },
  };
}

/**
 * 画面に見えている体（敵の絵の範囲）の中央を返す（純粋な関数）。弾が吸い込まれる先と、弾が着いた時の体の光の中心は、ここだけで求める。
 * 絵が体の枠の一部にしか描かれない敵があるので、体の枠 `rect` の中央とは違う。震えと姿勢はかけない。
 * @param {import('./enemyFigures.js').EnemyFigure} fig 絵の配置
 * @returns {{ x: number, y: number }} 画面の位置
 */
export function visibleBodyCenter(fig) {
  const b = unitBoundsOf(fig.sprite);
  const k = unitScaleOf(fig.sprite);
  return {
    x: sidePointX(fig.origin.x, fig.side, ((b.minX + b.maxX) / 2) * k),
    y: fig.origin.y + ((b.minY + b.maxY) / 2) * k,
  };
}

/**
 * 円のグラデーションの光を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number }} center 光の中心（変身の光は元の形態の体の枠の中央、吸い込みの後の光は `visibleBodyCenter`）
 * @param {import('./enemyFigures.js').EnemyFigure} fig 元の形態の絵の配置（半径を体の枠の高さから求める）
 * @param {number} strength 光の強さ（0〜1。0 以下なら描かない）
 * @returns {void}
 */
function drawLight(ctx, center, fig, strength) {
  if (!(strength > 0)) return;
  const { x, y } = center;
  const radius = fig.rect.h * LIGHT_RADIUS_RATE;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, color] of LIGHT_STOPS) gradient.addColorStop(at, color);
  ctx.save();
  ctx.globalAlpha *= strength;
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

/**
 * 1体の絵を、震えのずれと姿勢をかけて描く（半透明にはしない）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./enemyFigures.js').EnemyFigure} fig 絵の配置
 * @param {number} dx 震えの横のずれ
 * @param {{ tilt: number, scaleX: number, scaleY: number }} pose 姿勢
 * @returns {void}
 */
function drawForm(ctx, fig, dx, pose) {
  ctx.save();
  ctx.translate(dx, 0);
  applyFootPose(ctx, fig, pose, 1);
  drawUnit(ctx, fig.sprite, fig.origin.x, fig.origin.y, fig.side);
  ctx.restore();
}

/**
 * 1体の影を、絵と同じ震えのずれと姿勢をかけて描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./enemyFigures.js').EnemyFigure} fig 絵の配置
 * @param {ShadowBake} shadow 影の焼き付け
 * @param {number} alpha 影の濃さ（0〜1。0 以下なら描かない）
 * @param {number} dx 震えの横のずれ
 * @param {{ tilt: number, scaleX: number, scaleY: number }} pose 姿勢
 * @returns {void}
 */
function drawShadow(ctx, fig, shadow, alpha, dx, pose) {
  if (!(alpha > 0)) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(dx, 0);
  applyFootPose(ctx, fig, pose, 1);
  ctx.translate(fig.origin.x + shadow.left, fig.origin.y + shadow.top);
  shadow.bake.draw(ctx);
  ctx.restore();
}

/**
 * 変身の演出を描く（戦闘の段の敵の絵の代わり。段の中で切り抜く）。体の大きさは HP で変えない。引数は読むだけで書き換えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {TransformBakes} bakes 影の焼き付けの組（描く2体の識別子も持つ）
 * @param {import('../anim/transformShow.js').TransformLook} look 変身の見た目の値
 * @param {{ tilt: number, scaleX: number, scaleY: number }|null} [pose] 絵と影にかける姿勢（待機の伸び縮み）。null か省くと姿勢なし
 * @returns {void}
 */
export function drawTransform(ctx, battleLayout, bakes, look, pose = null) {
  const from = battleLayout.enemyFigures[bakes.fromTypeId];
  const to = battleLayout.enemyFigures[bakes.toTypeId];
  const own = pose === null ? NO_POSE : pose;
  const { area } = battleLayout;
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  ctx.clip();
  drawLight(ctx, { x: from.rect.x + from.rect.w / 2, y: from.rect.y + from.rect.h / 2 }, from, look.light);
  if (look.fromFigure) drawForm(ctx, from, look.dx, own);
  drawLight(ctx, visibleBodyCenter(from), from, look.flash);
  if (look.toFigure) drawForm(ctx, to, look.dx, own);
  drawShadow(ctx, from, bakes.from, look.fromShadow, look.dx, own);
  drawShadow(ctx, to, bakes.to, look.toShadow, look.dx, own);
  ctx.restore();
}
