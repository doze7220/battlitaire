/**
 * 責務: 総攻撃で放つ列（押せるかを含む）の決まり（ルール層の純粋関数。import なし・乱数は呼ばない）。
 * 放つ列・押せるかを決めるのはここだけ（押せるかは「放つ列の並びが空でないか」で、ほかで数え直さない）。
 */

/**
 * 総攻撃で放つ列の番号の並び（左から）。このターンの回数が残っていなければ空、残っていれば放てる列を番号の小さい順に並べる。
 * @param {number} limit 1ターンに総攻撃できる回数（`upgradeBoosts.js` の `releaseAllLimitOf`）
 * @param {number} used このターンに総攻撃した回数
 * @param {number} columnCount 列の数
 * @param {(c: number) => boolean} canRelease 列 `c` を放てるか（`Game.canRelease`）
 * @returns {number[]} 放つ列の番号の並び（押せなければ空）
 */
export function releaseAllTargetsOf(limit, used, columnCount, canRelease) {
  if (limit - used <= 0) return [];
  const targets = [];
  for (let c = 0; c < columnCount; c += 1) {
    if (canRelease(c)) targets.push(c);
  }
  return targets;
}
