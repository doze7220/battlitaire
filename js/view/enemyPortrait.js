/**
 * 責務: 敵1種の絵（群れの敵は体の絵を並べ、絵の敵はその絵、両方を持つ敵は親の絵と子の体）を矩形に描く。画面ごとの兵の大きさと並びは呼び出し側が渡す。
 * 状態は変えず、ルール層・anim は import しない。
 */

import { SIDES, drawUnitFit, unitFitPlacement } from './spriteView.js';
import { hordeSkinOf } from './hordeSkins.js';
import { drawPortraitHeads } from './headView.js';

/**
 * 群れの敵の兵の並び。
 * @typedef {Object} HordeLayout
 * @property {number} size 兵の大きさ（体の直径）
 * @property {number[]} dx 兵ごとの足元の x のずれ（矩形の下端の中央から）
 * @property {number[]} dy 兵ごとの足元の y のずれ（矩形の下端から）
 */

/**
 * 絵（`figure`）と群れ（`horde`）の両方を持つ敵（猪の親子のような親子の敵と、皇帝のような軍勢を持つ敵）の絵の並び。「親」は `figure` の絵、「子」は群れ（軍勢）の兵の体を指す。値はすべて矩形に対する割合。
 * @typedef {Object} BroodPortrait
 * @property {number} parentScale 親の絵を収める矩形の幅・高さの、矩形に対する倍率（左下にそろえる）
 * @property {number} youngSize 子（群れの体）の大きさの、矩形の高さに対する倍率
 * @property {{ x: number, y: number }[]} young 子の足元の位置（矩形の左上から、矩形の幅・高さに対する割合。この順に描き、後の子が前の子の手前に重なる）
 */

/**
 * 絵と群れの両方を持つ敵（親子の敵・軍勢を持つ敵）の絵の並び（親は左下、子は手前の右下に3体）。親は左を向くので、顔を隠さないよう子を後ろ側（右）に置く。
 * @type {Readonly<BroodPortrait>}
 */
const BROOD_PORTRAIT = Object.freeze({
  parentScale: 0.8,
  youngSize: 0.3,
  young: Object.freeze([
    Object.freeze({ x: 0.85, y: 1 }),
    Object.freeze({ x: 0.67, y: 1 }),
    Object.freeze({ x: 0.76, y: 0.9 }),
  ]),
});

/**
 * 群れの兵・子の体の絵を、足元 (footX, footY)・大きさ size の正方形（下端の中央が足元）に、絵の実際の範囲で収めて敵の側で描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} body 体の絵の識別子
 * @param {number} footX 足元の x
 * @param {number} footY 足元の y
 * @param {number} size 正方形の一辺（体の大きさ）
 * @returns {void}
 */
function drawYoung(ctx, body, footX, footY, size) {
  drawUnitFit(ctx, body, { x: footX - size / 2, y: footY - size, w: size, h: size }, SIDES.enemy);
}

/**
 * 敵の絵を描く（群れの絵と絵の両方を持つ敵は親の絵の手前に子を3体、群れの敵は体の絵を horde の数だけ、絵の敵は絵の実際の範囲で矩形に収めて1枚（首を持つ敵は全部の首も重ねる）。敵の側なので左右反転して描く。どれでもなければ描かない）。
 * 表にない種類（組み込みの名前を含む）は描かない。
 * 始まりの場面のアイコン・結果の画面・メニューの敵情報タブが共有する。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 盤面の攻防の配置（enemyFigures を読む）
 * @param {string} typeId 敵の種類の識別子
 * @param {{ x: number, y: number, w: number, h: number }} rect 絵の矩形
 * @param {HordeLayout} horde 群れだけの敵の兵の並び（絵（`figure`）と群れを両方持つ敵は `BROOD_PORTRAIT` の並びで描くので使わない。絵だけの敵も使わない）
 * @returns {void}
 */
export function drawEnemyPortrait(ctx, battleLayout, typeId, rect, horde) {
  const skin = hordeSkinOf(typeId);
  const figure = Object.prototype.hasOwnProperty.call(battleLayout.enemyFigures, typeId)
    ? battleLayout.enemyFigures[typeId]
    : null;
  if (skin !== null && figure !== null) {
    const pw = rect.w * BROOD_PORTRAIT.parentScale;
    const ph = rect.h * BROOD_PORTRAIT.parentScale;
    drawUnitFit(ctx, figure.sprite, { x: rect.x, y: rect.y + rect.h - ph, w: pw, h: ph }, figure.side);
    const size = rect.h * BROOD_PORTRAIT.youngSize;
    for (const p of BROOD_PORTRAIT.young) {
      drawYoung(ctx, skin.body, rect.x + rect.w * p.x, rect.y + rect.h * p.y, size);
    }
    return;
  }
  if (skin !== null) {
    const cx = rect.x + rect.w / 2;
    const foot = rect.y + rect.h;
    for (let i = 0; i < horde.dx.length; i++) {
      drawYoung(ctx, skin.body, cx + horde.dx[i], foot + horde.dy[i], horde.size);
    }
    return;
  }
  if (figure !== null) {
    drawUnitFit(ctx, figure.sprite, rect, figure.side);
    drawPortraitHeads(ctx, figure, unitFitPlacement(figure.sprite, rect, figure.side));
  }
}
