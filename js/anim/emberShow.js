/**
 * 責務: 持ち場の残り火の炎の見た目の値の形（`EmberLook`）を持つ。
 * 火の数は受け取った値を読むだけで、数え直さない。ルール層は import しない。
 */

/**
 * 炎1つの見た目。
 * @typedef {Object} EmberFlame
 * @property {string} gauge 持ち場（attack・defense・heal）
 * @property {number} slot 家の番号（0 から。兵と同じ家 `campSlot`）
 * @property {number} scale 大きさの倍率（ふだんは 1）
 * @property {number} alpha 濃さ（0〜1）
 */

/**
 * 残り火の見た目。描く側（`js/view/emberView.js`・`js/view/troopCountView.js`）が受けるのはいつもこの形で、火を持たない敵は `null` を渡す。
 * @typedef {Object} EmberLook
 * @property {Readonly<Record<string, number>>} counts 持ち場ごとの見えている炎の数（人数の表示の「火N」）
 * @property {ReadonlyArray<EmberFlame>} flames 描く炎の並び
 */

export {};
