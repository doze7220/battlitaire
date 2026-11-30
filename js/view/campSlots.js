/**
 * 陣地・ゴブリンの群れの矩形と「何番目か」から、兵・ゴブリンの家（矩形の中の足元の位置）を求める純粋関数を持つ。
 * 帯の並び（複数の矩形に番号を順に割り振る）の中の家も求める。乱数は使わず、同じ入力から必ず同じ位置を返す。
 * 何も import せず、時間で進まない。`layout.js`（群れの敵の並び）と、anim の `troopRoster.js`（兵の家の位置）・`enemyAttacks.js`（城のヒットマークの位置）が実行時に import して使う。
 */

/**
 * R2 列（低食い違い列）の x 方向の増分。
 * @type {number}
 */
const R2_A1 = 0.7548776662466927;

/**
 * R2 列（低食い違い列）の y 方向の増分。
 * @type {number}
 */
const R2_A2 = 0.5698402909980532;

/**
 * 数の小数部分（0 以上 1 未満）を返す。
 * @param {number} v 値
 * @returns {number} 小数部分
 */
function frac(v) {
  return v - Math.floor(v);
}

/**
 * 陣地・ゴブリンの群れの矩形の中の家の位置（兵・ゴブリンの足元の中心）を返す。何番目かだけで決まり、ほかの兵が消えても変わらない。
 * @param {{x: number, y: number, w: number, h: number}} camp 陣地・ゴブリンの群れの矩形（兵・ゴブリンの足元の中心が入る範囲）
 * @param {number} index 種類の中の何番目か（0 から）
 * @returns {{x: number, y: number}} 家の位置
 */
export function campSlot(camp, index) {
  return {
    x: camp.x + camp.w * frac(0.5 + index * R2_A1),
    y: camp.y + camp.h * frac(0.5 + index * R2_A2),
  };
}

/**
 * 帯の並びの中の家の位置（兵・子の足元の中心）を返す。番号 i は帯 `bands[i % bands.length]` の `Math.floor(i / bands.length)` 番目の家になる。
 * 番号だけで決まり数によらない（帯が1つなら `campSlot(帯, i)` と同じ）。
 * @param {Array<{x: number, y: number, w: number, h: number}>} bands 帯（足元の中心が入る矩形）の並び（1つ以上）
 * @param {number} index 種類の中の何番目か（0 から）
 * @returns {{x: number, y: number}} 家の位置
 */
export function bandSlot(bands, index) {
  return campSlot(bands[index % bands.length], Math.floor(index / bands.length));
}
