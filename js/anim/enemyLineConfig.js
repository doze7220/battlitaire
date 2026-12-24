/**
 * 責務: 敵のせりふの吹き出しを出す時間の値（全体・現れる・消える）を凍結して持つ。
 * 何も import しない値の表だけで、時計は enemyLineShow.js が持つ。
 */

/**
 * 敵のせりふの時間の値。すべて試遊で決め直す値。
 * @typedef {Object} EnemyLineAnim
 * @property {number} totalMs 出始めから消え終わるまでの時間（ms）
 * @property {number} popInMs 現れる時間（ms。濃さ 0 → 1、倍率 `popFromScale` → 1）
 * @property {number} popFromScale 現れ始めの倍率
 * @property {number} fadeOutMs 消える時間（ms。全体の終わり。濃さ 1 → 0）
 */

/**
 * 敵のせりふの時間の値（凍結）。
 * @type {Readonly<EnemyLineAnim>}
 */
export const ENEMY_LINE_ANIM = Object.freeze({
  totalMs: 2600,
  popInMs: 120,
  popFromScale: 0.85,
  fadeOutMs: 200,
});
