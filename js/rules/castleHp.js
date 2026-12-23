/**
 * 責務: 城の減った最大 HP と、城を直す式の持ち主（ルール層。純粋な関数だけで、引数は書き換えない）。城を直す式と、減った分を収める式はここだけ（例外は下の「言葉」の段）。
 */

/*
 * 言葉: 本来の最大＝`castle.maxHp`（強化を含む。戦闘で変わらない）、減った分＝`castle.lostMaxHp`（0 以上の整数）、今の最大＝本来の最大 − 減った分。
 * いつも守る決まり: `0 <= lostMaxHp` かつ `hp + lostMaxHp <= maxHp`（今の HP ≤ 今の最大 ≤ 本来の最大）。
 * 城を直すときは必ず `repairCastle` を通す。ほかで式を書かない。
 * 例外は敵を倒した後だけの勝利後の回復（`Game.js` の `beginUpgradeChoice` と `upgradeBoosts.js` の `victoryHealOf`）で、減った分が 0 なので通らない。
 */

/** @typedef {import('./combatants.js').Castle} Castle */

/**
 * 城の今の最大 HP（本来の最大 − 減った分）。
 * @param {Castle} castle 城
 * @returns {number} 今の最大 HP
 */
export function currentMaxHpOf(castle) {
  return castle.maxHp - castle.lostMaxHp;
}

/**
 * 城を直す。まず今の最大まで HP を直し、余った量で減った最大 HP を戻す（戻した分の HP は、この呼び出しでは増やさない）。
 * 城を直すときは必ずここを通し、ほかで式を書かない。
 * @param {Castle} castle 城（書き換えない。いつも守る決まりを満たすもの）
 * @param {number} amount 直す量（0 以上の整数）
 * @returns {{ hp: number, lostMaxHp: number, healed: number, restored: number }} 直した後の HP と減った分、HP に効いた量 `healed`、最大に戻した量 `restored`
 */
export function repairCastle(castle, amount) {
  const healed = Math.min(amount, currentMaxHpOf(castle) - castle.hp);
  const restored = Math.min(amount - healed, castle.lostMaxHp);
  return { hp: castle.hp + healed, lostMaxHp: castle.lostMaxHp - restored, healed, restored };
}

/**
 * 今の HP が残る所まで、減った分を小さくした値（「城が一度だけ倒れない」で残った HP が今の最大を超えないようにする）。
 * @param {number} maxHp 本来の最大 HP
 * @param {number} hp 今の HP（本来の最大以下）
 * @param {number} lostMaxHp 減った分
 * @returns {number} 小さくした減った分（`hp + 戻り値 <= maxHp`。元の値より大きくはしない）
 */
export function lostWithin(maxHp, hp, lostMaxHp) {
  return Math.min(lostMaxHp, maxHp - hp);
}

/**
 * 本来の最大が下がった後に、減った分と今の HP を収める（今の最大は 1 以上に保つ）。
 * @param {Castle} castle 本来の最大を下げた後の城（書き換えない。本来の最大は 1 以上）
 * @returns {{ hp: number, lostMaxHp: number }} 収めた後の HP と減った分
 */
export function fitCastle(castle) {
  const lostMaxHp = Math.min(castle.lostMaxHp, castle.maxHp - 1);
  return { hp: Math.min(castle.hp, castle.maxHp - lostMaxHp), lostMaxHp };
}
