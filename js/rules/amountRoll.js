/**
 * 責務: 量の幅（{ min, max }）から、1体のポイントの倍数を1つ抽選する。あわせて、その幅で引ける最大の量を求める。
 * 渡された乱数だけを使う純粋な関数（ルール層。何も import しない）。
 */

/**
 * 量の幅から、1体のポイント unit の倍数を1つ抽選する（幅の中の倍数から等確率）。`random()` は必ず1回呼ぶ。
 * min・max は整数で min ≤ max、かつ unit の倍数であること（設定の責任）。min と max が同じなら一定の値になる。
 * 幅の中に倍数がないときは `ceil(min / unit) × unit` を返す。unit 1 では min・max を含む整数の等確率で、1体のポイントがない敵と同じ値になる。
 * @param {{ min: number, max: number }} range 量の幅
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（1 以上の整数。既定 1）
 * @returns {number} 抽選した量
 */
export function rollAmount(range, random, unit = 1) {
  const lo = Math.ceil(range.min / unit);
  const hi = Math.floor(range.max / unit);
  const count = Math.max(1, hi - lo + 1);
  return (lo + Math.floor(random() * count)) * unit;
}

/**
 * `rollAmount` が同じ幅・同じ unit で返しうる最大の量を求める（乱数は呼ばない）。
 * 幅の中に unit の倍数がないときは、`rollAmount` と同じく `ceil(min / unit) × unit` を返す。
 * @param {{ min: number, max: number }} range 量の幅
 * @param {number} [unit] 1体のポイント（1 以上の整数。既定 1）
 * @returns {number} 引ける最大の量
 */
export function maxRollAmount(range, unit = 1) {
  return Math.max(Math.ceil(range.min / unit), Math.floor(range.max / unit)) * unit;
}
