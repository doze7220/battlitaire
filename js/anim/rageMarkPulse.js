/**
 * 責務: 怒りマークの脈打ち（ゆっくり大きさが増えて減る）の倍率を、渡された時計から求める。
 * 描画も状態の変更もしない。何も import しない。
 */

/**
 * 脈打ちの設定。periodMs は1回の脈打ちの周期（ms）、depth は大きさの幅（±の割合）。試遊で決め直す。
 * @type {Readonly<{ periodMs: number, depth: number }>}
 */
export const RAGE_MARK_PULSE = Object.freeze({ periodMs: 1200, depth: 0.12 });

/**
 * 時計から怒りマークの脈打ちの倍率を求める。`1 + depth × sin(2π × clock / periodMs)`（周期が 0 以下なら 1）。
 * @param {number} clock 時計（ms）
 * @returns {number} 倍率
 */
export function rageMarkScale(clock) {
  if (!(RAGE_MARK_PULSE.periodMs > 0)) return 1;
  return 1 + RAGE_MARK_PULSE.depth * Math.sin((2 * Math.PI * clock) / RAGE_MARK_PULSE.periodMs);
}
