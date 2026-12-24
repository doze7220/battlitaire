/**
 * 責務: 敵のせりふのきっかけの名前・積み上げの種類と、設定から敵のせりふの行を引く口（ルール層）。
 * 何回目のきっかけか・どのせりふを言うかを決めるのはここだけ。何も import しない。
 */

/**
 * きっかけの名前 → 相手（表の列 `target`）の種類。
 * `'none'`＝相手がない、`'variant'`＝行動の中の種類、`'count'`＝積み上げの種類（`COUNT_KINDS`）。
 * @type {Readonly<Record<string, 'none'|'variant'|'count'>>}
 */
export const LINE_TRIGGERS = Object.freeze({
  battle_start: 'none',
  action_start: 'variant',
  defeated: 'none',
  count_up: 'count',
});

/**
 * 積み上げの種類（きっかけ `count_up` の相手）。並びは言う順。
 * @type {ReadonlyArray<string>}
 */
export const COUNT_KINDS = Object.freeze(['shield', 'sword', 'potion']);

/**
 * 敵のせりふの行1つ（`RULES.enemyLines` の並びの要素）。
 * @typedef {Object} EnemyLineRow
 * @property {string} id せりふの表の行の `id`
 * @property {string} trigger きっかけの名前（`LINE_TRIGGERS` のキー）
 * @property {string|null} target きっかけの相手（相手のないきっかけは null）
 * @property {number} nth その戦闘で何回目に言うか（1 以上の整数）
 * @property {string} text 言う文（改行は `\n`）
 */

/**
 * その敵のせりふの行の並びを引く。
 * @param {{ enemyLines: Readonly<Record<string, ReadonlyArray<Readonly<EnemyLineRow>>>> }} config 設定（`RULES`）
 * @param {string} typeId 敵の種類の識別子
 * @returns {ReadonlyArray<Readonly<EnemyLineRow>>|null} 行の並び。せりふの行がない敵は null
 */
export function enemyLineRowsOf(config, typeId) {
  return Object.hasOwn(config.enemyLines, typeId) ? config.enemyLines[typeId] : null;
}
