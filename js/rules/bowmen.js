/**
 * 責務: 金貨を弓兵に換える計算（何人増えて、金貨がいくつ余るか）。金貨を弓兵に換える計算はここだけ。
 * ルール層の純粋な計算で、何も import せず、乱数は呼ばず、引数は書き換えない。
 */

/*
 * 呼ぶ道（金貨を弓兵に換える控えの英雄が効いている間。どれも `enlistBowmen` を通る）
 * - 控えに置いた: `Game.hold` の最後 → `Game.enlistCoins`
 * - 別の英雄が控えを離れて効くようになった: `Game.placeFromHand` の最後 → `Game.enlistCoins`
 * - 放った（総攻撃の1列ごと・ひとりでの放ちを含む。魅了は呼ばない）: `Game.releaseColumn` でゲージに足した後 → `Game.enlistCoins`
 * - ターンの頭・控えに戻った: `Game.advancePhase` → `phase.js` の `computePhaseStart`
 * - 始まりの場面で英雄が替わった: `Game.takeHeroes` → `phase.js` の `phaseStartShift`
 * - DEBUG の「すべて外す」で効くようになった: `debugControls.js` の `clearAllUpgrades` → `Game.enlistCoins`
 */

/**
 * 金貨を弓兵に換える。上限はない。
 * @param {number} coins 金貨の量（0 以上）
 * @param {number} per 弓兵1人に換える金貨の量（1 以上）
 * @returns {{ count: number, left: number }} 増える弓兵の人数と、余る金貨
 */
export function enlistBowmen(coins, per) {
  const count = Math.floor(coins / per);
  return { count, left: coins - count * per };
}
