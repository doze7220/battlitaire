/** 責務: できる手の並びを作ること（結果が同じになる手は1つにする）と、手を写し・本物のゲームに行うこと。 */

import { isJoker } from '../../js/rules/card.js';
import { isColumnOnFire } from '../../js/rules/columnFire.js';
import { marksFollow, marksRelease } from '../../js/rules/columnMarks.js';
import { copyView } from './playView.mjs';

/**
 * 手1つ。`op` は `Game` の操作の名前、`args` はその引数。
 * @typedef {Object} Move
 * @property {'place'|'discardTop'|'hold'|'placeFromHand'|'moveRun'|'release'|'releaseAll'} op 操作
 * @property {number[]} args 引数（`place`: 山札・列、`discardTop`: 山札、`hold`: 山札・枠、`placeFromHand`: 枠・列、`moveRun`: 元の列・先の列、`release`: 列、`releaseAll`: なし）
 */

/** 山札の一番上を使う操作（`args[0]` が山札の番号） */
const DECK_OPS = Object.freeze(['place', 'discardTop', 'hold']);

/**
 * 空の列を見分けるための、今の盤面の条件。
 * @typedef {Object} ColumnTraits
 * @property {number[]} fires 火のある列
 * @property {number} releaseColumn ひとりでに放つ印の列（なければ -1）
 * @property {boolean} orderMatters 列の並び順が効くか（列を選び直す印が出ている、または総攻撃を持つ）
 */

/**
 * 今の盤面から、空の列を見分けるための条件を読む。
 * @param {import('./playView.mjs').PlayView} view 写し
 * @returns {ColumnTraits} 今の条件
 */
function columnTraitsOf(view) {
  const mark = view.columnMark();
  return {
    fires: view.enemy.columnFires,
    releaseColumn: mark !== null && marksRelease(mark.kind) ? mark.column : -1,
    orderMatters: (mark !== null && marksFollow(mark.kind)) || view.hasReleaseAll(),
  };
}

/**
 * 列の並びから、結果が同じになる空の列を除く。空の列は、火があるか・ひとりでに放つ印の列か・
 * （並び順が効くときは）左にある空でない列の数、の3つが全部同じものの中で、一番左だけを残す。空でない列は全部残す。
 * @param {import('./playView.mjs').PlayView} view 写し
 * @param {ColumnTraits} traits 今の条件
 * @param {number[]} indices 列の番号（小さい順）
 * @returns {number[]} 残した列の番号
 */
function distinctColumns(view, traits, indices) {
  const seen = new Set();
  return indices.filter((c) => {
    if (view.columns[c].length > 0) return true;
    const filledLeft = traits.orderMatters ? view.columns.slice(0, c).filter((column) => column.length > 0).length : 0;
    const key = `${isColumnOnFire(traits.fires, c)}|${c === traits.releaseColumn}|${filledLeft}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * 束を空の列へ移すことが、列の番号が替わるだけではないか。
 * 次のどれかなら真: 元か先がひとりでに放つ印の列／先に火がある／並び順が効くときで、空でない列どうしの順が変わる／
 * 束が列の一部だけ／束がジョーカーだけで数字が決まっている（空の列では未定に戻る）。
 * @param {import('./playView.mjs').PlayView} view 写し
 * @param {ColumnTraits} traits 今の条件
 * @param {number} from 元の列
 * @param {number} to 先の空の列
 * @returns {boolean} 手として出すなら真
 */
function movingToEmptyMatters(view, traits, from, to) {
  if (from === traits.releaseColumn || to === traits.releaseColumn) return true;
  if (isColumnOnFire(traits.fires, to)) return true;
  const start = view.runStart(from);
  if (start > 0) return true;
  const run = view.columns[from];
  if (run.every(isJoker) && view.jokerRank(run[0]) !== null) return true;
  if (!traits.orderMatters) return false;
  return view.columns.slice(Math.min(from, to) + 1, Math.max(from, to)).some((column) => column.length > 0);
}

/**
 * 今できる手の並び（順は盤面だけで決まる）。できるかは `Game` の問い合わせが答える。
 * 結果が同じになる手は1つにする: 空の列（`distinctColumns`）・番号が替わるだけの空の列への移動（`movingToEmptyMatters`）・控えの空き枠（最初の1つ。枠の番号で変わる決まりはない）。
 * 中身の分かる札がない山札（`known[d]` が 0）の手は出さない。次のターンの始めに付く印の列の同点は、このターンの見込みに入らないので見分けない。
 * ほかの手が1つもないときだけ、番号が替わるだけとして省いた空の列への `moveRun` のうち、並びの最初の1つを出す。
 * 理由: 全部の札が放てない1つの列（♫ の印）にあると、できる手がそれだけになり、省くと遊び手が手を選べなくなる。
 * @param {import('./playView.mjs').PlayView} view 写し（書き換えない）
 * @returns {Move[]} 手の並び
 */
export function movesOf(view) {
  const moves = /** @type {Move[]} */ ([]);
  const traits = columnTraitsOf(view);
  const emptySlot = view.hand.indexOf(null);
  /** 番号が替わるだけとして省いた移動のうち、並びの最初の1つ */
  let skipped = /** @type {Move|null} */ (null);
  view.known.forEach((count, d) => {
    if (count <= 0) return;
    for (const c of distinctColumns(view, traits, view.placeableColumns(d))) moves.push({ op: 'place', args: [d, c] });
    if (view.canDiscard(d)) moves.push({ op: 'discardTop', args: [d] });
    if (emptySlot >= 0 && view.canHold(d, emptySlot)) moves.push({ op: 'hold', args: [d, emptySlot] });
  });
  view.hand.forEach((_, s) => {
    for (const c of distinctColumns(view, traits, view.handPlaceableColumns(s))) moves.push({ op: 'placeFromHand', args: [s, c] });
  });
  view.columns.forEach((_, from) => {
    for (const to of distinctColumns(view, traits, view.runTargetColumns(from))) {
      const move = /** @type {Move} */ ({ op: 'moveRun', args: [from, to] });
      if (view.columns[to].length > 0 || movingToEmptyMatters(view, traits, from, to)) moves.push(move);
      else skipped ??= move;
    }
  });
  view.columns.forEach((_, c) => {
    if (view.canRelease(c)) moves.push({ op: 'release', args: [c] });
  });
  if (view.canReleaseAll()) moves.push({ op: 'releaseAll', args: [] });
  if (moves.length === 0 && skipped !== null) moves.push(skipped);
  return moves;
}

/**
 * 本物のゲーム（または写し）に手を1つ行う。
 * @param {import('../../js/rules/Game.js').Game} game ゲーム（書き換える）
 * @param {Move} move 手
 * @returns {object} `Game` の操作の結果
 * @throws {Error} その手ができないとき
 */
export function playMove(game, move) {
  const result = game[move.op](...move.args);
  if (result === null) throw new Error(`playMove: できない手です: ${move.op}(${move.args.join(', ')})`);
  return result;
}

/**
 * 写しを写して手を行った後の写しを返す。
 * @param {import('./playView.mjs').PlayView} view 写し（書き換えない）
 * @param {Move} move 手
 * @returns {import('./playView.mjs').PlayView} 手の後の写し
 * @throws {Error} その手ができないとき
 */
export function viewAfter(view, move) {
  const next = copyView(view);
  playMove(next, move);
  if (DECK_OPS.includes(move.op)) next.known[move.args[0]] -= 1;
  return next;
}
