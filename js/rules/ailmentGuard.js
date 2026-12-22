/**
 * 敵の妨害を防ぐ決まり（防げる妨害の種類・この戦闘の残りの回数・この敵に使える回数・防ぐかの判定）を決める。
 * 何も import せず、乱数は呼ばず、状態も変えない（ルール層。敵の識別子は知らない）。防ぐかを決めるのはここだけ。
 */

/**
 * 防げる妨害の種類（凍結）。`petrify`＝石化、`charm`＝歌の魅了、`beguile`＝魅了（小）、`confuse`＝混乱、`burn`＝札が燃える、`theft`＝盗む。
 * 技ごとの所は、`guardsAilment` が真なら使った回数（`Game.ailmentGuardsUsed`）を 1 足し、その妨害を起こさない。
 * @type {ReadonlyArray<string>}
 */
export const AILMENTS = Object.freeze(['petrify', 'charm', 'beguile', 'confuse', 'burn', 'theft']);

/**
 * この戦闘の残りの回数。ボスかどうかは見ない（盤面の印と「強化」タブが読む）。
 * @param {number} limit 1戦闘に防げる回数。
 * @param {number} used この戦闘で使った回数。
 * @returns {number} 残りの回数（0 より小さくしない）。
 */
export function ailmentGuardsLeftOf(limit, used) {
  return Math.max(0, limit - used);
}

/**
 * この敵に使える回数。ボスの妨害は防げない。
 * @param {number} limit 1戦闘に防げる回数。
 * @param {number} used この戦闘で使った回数。
 * @param {boolean} boss 敵がボスなら true。
 * @returns {number} 使える回数（ボスは 0、ほかは残りの回数）。
 */
export function usableAilmentGuardsOf(limit, used, boss) {
  return boss ? 0 : ailmentGuardsLeftOf(limit, used);
}

/**
 * 妨害を防ぐか。実際に何も取られない妨害（`size` が 0）には使わない。
 * @param {number} usable 使える回数（`usableAilmentGuardsOf` の値から、同じ処理で使った分を引いた数）。
 * @param {number} size その妨害で実際に取られる数（人数・枚数・行動の数）。
 * @returns {boolean} 防ぐなら `true`。
 */
export function guardsAilment(usable, size) {
  return usable > 0 && size >= 1;
}
