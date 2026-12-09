/**
 * 責務: 敵の見え方（`js/looks/enemyLooks.js`）の `figure` から、絵で描く敵ごとの体の枠（足元を下端の中央に置いた矩形）・シールドの並べ先・当たる位置・口・首の置き場所（首を持つ敵だけ）を組み立てる。
 * 値の表は持たず、画面全体の配置も持たず、必要な基準の値は引数で受け取る。ルール層・anim は import せず、状態は変えない。
 */

import { SIDES, facingSign, sidePointX } from './spriteView.js';
import { ENEMY_LOOKS } from '../looks/enemyLooks.js';

/**
 * 矩形。
 * @typedef {{ x: number, y: number, w: number, h: number }} Rect
 */

/**
 * 敵の絵1体の配置。
 * @typedef {Object} EnemyFigure
 * @property {string} sprite スプライトの識別子（SPRITE_IDS の値）
 * @property {Rect} rect 体の枠（足元を下端の中央に置いた矩形。足元は地面から `lift` だけ上、`lift` 0 の敵は地面。絵の大きさには使わない）
 * @property {{ x: number, y: number }} foot 絵の足元（基準点）。x は `rect` の中央、y は `rect` の下端
 * @property {string} side 描くときの陣営（`SIDES.enemy`。絵の上の点は右向きの絵の座標で持ち、この陣営の向きで画面の位置にした）
 * @property {Rect|null} shieldArea シールドマークを並べる矩形（シールドを張らない敵は null）
 * @property {number} hitX 攻撃の兵が当たって止まる足元の x（足元から、体の枠の幅 × (`hit` − 0.5) だけ前へ。`sidePointX` で求める）
 * @property {{ x: number, y: number }|null} mouth 炎が出る口の位置（口のない敵は null）
 * @property {number|null} shieldMax 体の前に並べるシールドの印の上限（null なら防御の量の数だけ並べる）
 * @property {{ x: number, y: number, align: string }|null} shieldCount シールドの残りの数の数字の位置（x は揃えの側の端、y は中心。`align` は `'left'`（自軍の向き）か `'right'`（敵の側）。数字を出さない敵は null）
 * @property {number} minScale HP が 0 に近いときの体の倍率（1 なら縮まない）
 * @property {{ sprite: string, height: number, reach: number, spots: ReadonlyArray<{ x: number, y: number }> }|null} heads 首の絵・高さ・噛むとき前（右向きの絵で右）へ伸びる量・首ごとの付け根の位置（体の枠に対する割合から求めた画面の座標。首の番号の順）。`figure.heads` を書かない敵（首を持たない敵）は null
 */

/**
 * 敵の絵の配置の表を組み立てる。`ENEMY_LOOKS` のうち `figure` が null でない敵ごとに、体の枠（足元が x ＝ centerX・y ＝ groundY − `lift`、高さ h は `height` と maxHeight の小さい方、幅は `width × h / height`）と、
 * シールドの並べ先・当たる位置・口・首の付け根の位置（首を持つ敵だけ）を求める（どれも持ち上げた体の枠から求める。点は右向きの絵の座標なので、`sidePointX` で敵の側の向きの画面の位置にする）。
 * `createBattleLayout`（`layout.js`）が呼ぶ。
 * @param {Object} params 引数
 * @param {number} params.groundY 地面の下端の y（`lift` 0 の敵の足元）
 * @param {number} params.centerX 絵の足元の x（体の枠の中心）
 * @param {number} params.maxHeight 体の枠の高さの上限
 * @returns {Object<string, EnemyFigure>} 敵の種類の識別子 → 絵の配置（凍結）
 */
export function createEnemyFigures({ groundY, centerX, maxHeight }) {
  /** @type {Object<string, EnemyFigure>} */
  const figures = {};
  for (const [typeId, look] of Object.entries(ENEMY_LOOKS)) {
    const def = look.figure;
    if (def === null) continue;
    const h = Math.min(def.height, maxHeight);
    const w = def.width * h / def.height;
    const foot = { x: centerX, y: groundY - def.lift };
    const rect = { x: foot.x - w / 2, y: foot.y - h, w, h };
    const side = SIDES.enemy;
    /** 右向きの絵の座標の割合 fx から、画面の x にする。 */
    const px = (fx) => sidePointX(foot.x, side, (fx - 0.5) * w);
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
      foot,
      side,
      shieldArea,
      hitX: px(def.hit),
      mouth: def.mouth === null ? null : { x: px(def.mouth.x), y: rect.y + h * def.mouth.y },
      shieldMax: def.shieldMax,
      shieldCount: def.shieldCount === null
        ? null
        : { x: px(def.shieldCount.x), y: rect.y + h * def.shieldCount.y, align: facingSign(side) > 0 ? 'left' : 'right' },
      minScale: def.minScale,
      heads: def.heads === undefined
        ? null
        : Object.freeze({
          sprite: def.heads.sprite,
          height: def.heads.height,
          reach: def.heads.reach,
          spots: Object.freeze(def.heads.spots.map((s) => Object.freeze({ x: px(s.x), y: rect.y + h * s.y }))),
        }),
    });
  }
  return Object.freeze(figures);
}
