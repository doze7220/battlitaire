/**
 * 城の手前の受け止め（罠・弓兵・結界）の、出来事の種類と段の項目の名前の対応。
 * 段の組み立て（`battleSteps.js`・`minionShow.js`）が共用する。受け止めを足すときは、この表に受ける順で1行足す。
 */

/**
 * 出来事の種類 → 受け止めの段（`guarded: true`）に受けた量を付ける項目の名前。並びは受ける順（子の段はこの順に作る）。
 * 敵の攻撃の側（印 `siege` が真でない出来事）の段に使う。兵器の一撃の段は `siegeShow.js`、穴掘りの直接攻撃の段は `burrowShow.js` が作る。
 * @type {Readonly<Record<string, 'traps'|'bowmen'|'barrier'>>}
 */
export const FRONT_STOPS = Object.freeze({
  trapHit: 'traps',
  bowmenHit: 'bowmen',
  barrier: 'barrier',
});
