/**
 * 責務: 復讐の剣の「溜まった量」が攻防の間に増える記録を時間割の敵の HP の変化から作り、時計から量を求める。
 * 量は HP の変化の写しで、攻防の出来事の合計は数えない。描画も状態の変更もしない。
 */

/**
 * 溜まった量が増える1回の記録。
 * @typedef {Object} RevengeRise
 * @property {number} time 増える時刻（ms。敵の HP の表示値の変化の開始時刻）
 * @property {number} stock この時刻以降の溜まった量（0 以上の整数）
 */

/**
 * 復讐の剣を持つ敵の攻防の演出の記録（時間割の組み立てで作る）。
 * @typedef {Object} RevengeTrack
 * @property {number|null} initial 最初に減るまでの量。斬るのターンは攻防の前の溜まった量、復讐の剣のターンは null（予告の札を「このターン」のままにする）
 * @property {RevengeRise[]} rises 量が増える記録（時刻の昇順）
 */

/**
 * 溜まった量が増える記録を作る。敵の HP の表示値の変化（`enemyHpChanges`）のうち減る変化（`from > to`）を開始時刻の順に読み、
 * 減った分を足した量を `time = start` に記録する。斬るのターン（`turnsLeft` が 1 以上）は攻防の前の `stock` から、
 * 復讐の剣のターン（`turnsLeft` が 0。溜めていた分を放つ）は 0 から足す。増える変化（全回復）は読まない。
 * きっかけは HP が減るのと同じ時刻なので、演出の終わりの時刻は変えない。
 * @param {{stock: number, turnsLeft: number}|null} revenge 攻防の前の写しの `revenge`（予告の `revenge`。復讐の剣を持たない敵は null。省かれた古い写しは null）
 * @param {import('./hpTrack.js').HpChange[]} enemyChanges 敵の HP の表示値の変化
 * @returns {RevengeTrack|null} 記録（`revenge` が null なら null）
 */
export function buildRevengeTrack(revenge, enemyChanges) {
  if (revenge === null) return null;
  const releasing = revenge.turnsLeft === 0;
  let stock = releasing ? 0 : revenge.stock;
  const rises = [];
  const falls = enemyChanges.filter((change) => change.from > change.to).sort((a, b) => a.start - b.start);
  for (const change of falls) {
    stock += change.from - change.to;
    rises.push({ time: change.start, stock });
  }
  return { initial: releasing ? null : revenge.stock, rises };
}

/**
 * 時計の値での溜まった量を求める（時刻 `time` が時計以前の最後の記録の `stock`。まだ増えていなければ `initial`）。
 * @param {RevengeTrack} track 記録
 * @param {number} clock 時計の値（ms）
 * @returns {number|null} 溜まった量（復讐の剣のターンで最初に HP が減る前は null）
 */
export function revengeStockAt(track, clock) {
  let stock = track.initial;
  for (const rise of track.rises) {
    if (rise.time > clock) break;
    stock = rise.stock;
  }
  return stock;
}
