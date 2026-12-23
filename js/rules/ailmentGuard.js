/**
 * 敵の妨害を防ぐ決まり（防げる妨害の種類・ボスの技のうち防げる種類・この戦闘の残りの回数・防ぐかの判定）を決める。
 * 何も import せず、乱数は呼ばず、状態も変えない（ルール層。敵の識別子は知らない）。防ぐかを決めるのはここだけ。
 */

/**
 * 防げる妨害の種類（凍結）。`petrify`＝石化、`charm`＝歌の魅了、`beguile`＝魅了（小）、`confuse`＝混乱、`burn`＝札が燃える（火が残るを含む）、`theft`＝盗む。
 * ボスの技のうち防げる種類は `BOSS_GUARDED_AILMENTS` で別に決める。
 * 技ごとの所は、`guardsAilment` が真なら使った回数（`Game.ailmentGuardsUsed`）を 1 足し、その妨害を起こさない。
 * @type {ReadonlyArray<string>}
 */
export const AILMENTS = Object.freeze(['petrify', 'charm', 'beguile', 'confuse', 'burn', 'theft']);

/**
 * ボスの妨害のうち防げる種類（凍結）。ここにない種類は、ボスの技なら回数が残っていても防がない。
 * @type {ReadonlyArray<string>}
 */
export const BOSS_GUARDED_AILMENTS = Object.freeze(['burn']);

/**
 * 今の敵に対する、妨害を防ぐ判定の元になる値。作るのは `ailmentGuardOf`。
 * @typedef {Object} AilmentGuard
 * @property {number} left この戦闘の残りの回数（0 以上）
 * @property {boolean} boss 敵がボスなら true
 */

/**
 * この戦闘の残りの回数。ボスかどうかは見ない（盤面の印と「強化」タブが読む）。残りの回数（上限 − 使った回数）を求めるのはここだけ。
 * @param {number} limit 1戦闘に防げる回数。
 * @param {number} used この戦闘で使った回数。
 * @returns {number} 残りの回数（0 より小さくしない）。
 */
export function ailmentGuardsLeftOf(limit, used) {
  return Math.max(0, limit - used);
}

/**
 * 今の敵に対する判定の元の値を作る。
 * @param {number} limit 1戦闘に防げる回数。
 * @param {number} used この戦闘で使った回数。
 * @param {boolean} boss 敵がボスなら true。
 * @returns {AilmentGuard} 残りの回数（`ailmentGuardsLeftOf`）とボスかの組。
 */
export function ailmentGuardOf(limit, used, boss) {
  return { left: ailmentGuardsLeftOf(limit, used), boss };
}

/**
 * 妨害を防ぐか。実際に何も取られない妨害（`size` が 0）には使わない。ボスの技は `BOSS_GUARDED_AILMENTS` の種類だけを防ぐ。
 * `AILMENTS` にない種類は Error を投げる（書き間違いで黙って防がなくなるのを防ぐ）。
 * @param {AilmentGuard} guard 今の敵に対する値（`ailmentGuardOf`）。
 * @param {string} ailment 妨害の種類（`AILMENTS` の値）。
 * @param {number} size その妨害で実際に取られる数（人数・枚数・行動の数）。
 * @param {number} [spent] 同じ処理の中で先に使った回数（省くと 0）。
 * @returns {boolean} 防ぐなら `true`。
 */
export function guardsAilment(guard, ailment, size, spent = 0) {
  if (!AILMENTS.includes(ailment)) throw new Error(`未知の妨害の種類: ${ailment}`);
  if (guard.boss && !BOSS_GUARDED_AILMENTS.includes(ailment)) return false;
  return guard.left - spent > 0 && size >= 1;
}
