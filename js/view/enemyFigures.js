/**
 * 責務: 敵の見え方（`js/looks/enemyLooks.js`）の `figure` から、絵で描く敵ごとの体の枠（基準の線から `bottomDy` 下に下端を置いた矩形）・シールドの並べ先・絵の前の縁の位置・口・首の絵の上端の位置（首を持つ敵だけ）・軍勢の数の数字の位置（`legionCount`。軍勢を持つ敵だけ）を組み立てる。
 * 値の表は持たず、画面全体の配置も持たず、必要な基準の値は引数で受け取る。ルール層・anim は import せず、状態は変えない。
 */

import { SIDES, facingSign, sidePointX, unitBoundsOf, unitScaleOf } from './spriteView.js';
import { ENEMY_LOOKS } from '../looks/enemyLooks.js';

/**
 * 矩形。
 * @typedef {{ x: number, y: number, w: number, h: number }} Rect
 */

/**
 * 敵の絵1体の配置。
 * @typedef {Object} EnemyFigure
 * @property {string} sprite スプライトの識別子（SPRITE_IDS の値）
 * @property {Rect} rect 体の枠（中央の x は `origin.x` から見え方の `centerDx` だけ前へずれた所で、原点の x ではない。下端の y は基準の線から `bottomDy` 下（`createEnemyFigures` の説明）。絵の大きさには使わない）
 * @property {{ x: number, y: number }} origin 絵の原点の画面の位置（絵を描く点。置き場所の x と基準の線の y。`rect` の中央・下端ではない）
 * @property {string} side 描くときの陣営（`SIDES.enemy`。絵の上の点は右向きの絵の座標で持ち、この陣営の向きで画面の位置にした）
 * @property {Rect|null} shieldArea シールドマークを並べる矩形（シールドを張らない敵は null）
 * @property {number} frontX 絵の前の縁の x（体の枠の中央から、体の枠の幅 × (`hit` − 0.5) だけ前へ。`sidePointX` で求める。体ごと突進する敵が、途中の兵・守りのドームの手前で止まる所。剣・城へ走り込む行き先ではない（体の見せ方 `retinue` の敵は、剣もここで止まる。`enemyBody.js`））
 * @property {{ x: number, y: number }|null} mouth 炎が出る口の位置（口のない敵は null）
 * @property {number|null} shieldMax 体の前に並べるシールドの印の上限（null なら防御の量の数だけ並べる）
 * @property {{ x: number, y: number, align: string }|null} shieldCount シールドの残りの数の数字の位置（x は揃えの側の端、y は中心。`align` は `'left'`（自軍の向き）か `'right'`（敵の側）。数字を出さない敵は null）
 * @property {{ x: number, y: number }|null} legionCount 軍勢の数の数字の位置（x は数字の中央、y は中心。`figure.legionCount` を書かない敵は null）
 * @property {number} minScale HP が 0 に近いときの体の倍率（1 なら縮まない）
 * @property {ReadonlyArray<{ sprite: string, top: { x: number, y: number } }>|null} heads 首の絵の識別子と、首の絵の範囲の上端（左右の真ん中）の画面の位置 `top`（首の番号の順。首の絵は体と同じ原点 `origin` に描くので、`top` は絵の範囲から求めた数字・落ちる動きの基準の点）。`figure.heads` を書かない敵（首を持たない敵）は null
 */

/**
 * 敵の絵の配置の表を組み立てる。`ENEMY_LOOKS` のうち `figure` が null でない敵ごとに、絵の原点（x ＝ placeX・y ＝ `lineY`）と、体の枠（中央の x は原点から `centerDx` だけ前後にずれた所（前が正。敵の側なので負は画面の右）・下端が y ＝ `lineY + bottomDy`、高さ h は `height` と maxHeight の小さい方、幅は `width × h / height`）と、
 * シールドの並べ先・絵の前の縁の位置・口（どれも体の枠から求める。点は右向きの絵の座標なので、`sidePointX` で敵の側の向きの画面の位置にする）と、首の絵の範囲の上端の位置（首を持つ敵だけ。首の絵の範囲 `unitBoundsOf` と倍率 `unitScaleOf` から、この関数だけで求める）を求める。
 * 体の枠の下端の y は、基準の線 `lineY`（`createBattleLayout` が持つ）に見え方の `bottomDy` を足した値。絵の範囲（`bounds`）から高さを測って求めることはしない。
 * `createBattleLayout`（`layout.js`）が呼ぶ。
 * @param {Object} params 引数
 * @param {number} params.lineY 戦闘の段の基準の線の y（`BattleLayout` を作る `createBattleLayout` が持つ `lineY`）
 * @param {number} params.placeX 絵の置き場所の x（絵の原点の x。体の枠の中央の x ではなく、そこから見え方の `centerDx` だけ前後にずれた所が体の枠の中央）
 * @param {number} params.maxHeight 体の枠の高さの上限
 * @returns {Object<string, EnemyFigure>} 敵の種類の識別子 → 絵の配置（凍結）
 */
export function createEnemyFigures({ lineY, placeX, maxHeight }) {
  /** @type {Object<string, EnemyFigure>} */
  const figures = {};
  for (const [typeId, look] of Object.entries(ENEMY_LOOKS)) {
    const def = look.figure;
    if (def === null) continue;
    const h = Math.min(def.height, maxHeight);
    const w = def.width * h / def.height;
    const origin = { x: placeX, y: lineY };
    const side = SIDES.enemy;
    /** 体の枠の中央の x（置き場所から `centerDx` だけ前後にずれた所。右向きの絵の座標で前が正、敵の側なので負は画面の右）。体の枠の中央の x はここだけで求め、ほかは `rect` から `rect.x + rect.w / 2` で読む。`w` が縮められても `centerDx` は縮めない（絵の位置のずれなので） */
    const bodyX = sidePointX(origin.x, side, def.centerDx);
    const rect = { x: bodyX - w / 2, y: lineY + def.bottomDy - h, w, h };
    /** 右向きの絵の座標の割合 fx から、画面の x にする（体の枠の中央から）。 */
    const px = (fx) => sidePointX(bodyX, side, (fx - 0.5) * w);
    let shieldArea = null;
    if (def.shield !== null) {
      const sw = w * def.shield.w;
      const sh = h * def.shield.h;
      shieldArea = {
        x: px(def.shield.cx) - sw / 2,
        y: rect.y + h * def.shield.cy - sh / 2,
        w: sw,
        h: sh,
      };
    }
    figures[typeId] = Object.freeze({
      sprite: def.sprite,
      rect,
      origin,
      side,
      shieldArea,
      frontX: px(def.hit),
      mouth: def.mouth === null ? null : { x: px(def.mouth.x), y: rect.y + h * def.mouth.y },
      shieldMax: def.shieldMax,
      shieldCount: def.shieldCount === null
        ? null
        : { x: px(def.shieldCount.x), y: rect.y + h * def.shieldCount.y, align: facingSign(side) > 0 ? 'left' : 'right' },
      legionCount: def.legionCount === undefined
        ? null
        : { x: px(def.legionCount.x), y: rect.y + h * def.legionCount.y },
      minScale: def.minScale,
      heads: def.heads === undefined
        ? null
        : Object.freeze(def.heads.map((sprite) => {
          const b = unitBoundsOf(sprite);
          const k = unitScaleOf(sprite);
          return Object.freeze({
            sprite,
            top: Object.freeze({ x: sidePointX(origin.x, side, (b.minX + b.maxX) / 2 * k), y: origin.y + b.minY * k }),
          });
        })),
    });
  }
  return Object.freeze(figures);
}
