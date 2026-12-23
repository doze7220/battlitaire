/**
 * 責務: 火の列に置いた札が燃える動き（着いた札が明滅して捨て札へ飛ぶ）の組み立てと、時計からの盤面の見た目・火を見せ続ける列を求める。
 * 燃える段の時刻の式は持たず burnTrack.js を呼ぶ。時間は持たず進めず、描画も状態の変更も行わない。
 */

import { burnCueOffsets, burnStepDuration, createBurnTracks, sampleBurnBoard } from './burnTrack.js';

/**
 * 置いた札が燃える動き。
 * @typedef {Object} PlacedBurn
 * @property {number} columnIndex 火の列の番号
 * @property {Array<*>} cards 置いた札（下から順）
 * @property {import('./burnTrack.js').BurnTrack[]} tracks 燃える札の記録（全部の札が同時に燃える）
 * @property {number} flyAt 札が飛び立つ時刻（ms。動きの時計の値）
 * @property {number} endAt 札が捨て札に着く時刻（ms。動きの時計の値）
 */

/**
 * 置いた札が燃える動きを作る。ブレスと同じく全部の札が同時に燃える。
 * @param {Array<*>} cards 置いた札（下から順。1枚以上。書き換えない）
 * @param {number} columnIndex 火の列の番号
 * @param {number} start 札が列に着いて燃え始める時刻（ms。動きの時計の値）
 * @param {{ discard: import('./burnTrack.js').Rect, columnCardRects: function(number, number): import('./burnTrack.js').Rect[] }} layout 盤面の配置
 * @returns {PlacedBurn} 動き
 */
export function createPlacedBurn(cards, columnIndex, start, layout) {
  const burns = cards.map((card, cardIndex) => ({ columnIndex, cardIndex, card })).reverse();
  return {
    columnIndex,
    cards: [...cards],
    tracks: createBurnTracks(burns, start, layout, true),
    flyAt: start + burnCueOffsets(cards.length, true)[0],
    endAt: start + burnStepDuration(cards.length, true),
  };
}

/**
 * 時計の値から、置いた札が燃える盤面の見た目を求める。
 * @param {PlacedBurn} burn 置いた札が燃える動き
 * @param {number} clock 動きの時計の値（ms）
 * @returns {import('./burnTrack.js').BurnBoardLook} 盤面の見た目（`columns` は火の列の番号の所だけがあり、ほかの番号は無い）
 */
export function samplePlacedBurn(burn, clock) {
  const columns = [];
  columns[burn.columnIndex] = burn.cards;
  return sampleBurnBoard(burn.tracks, columns, clock);
}

/**
 * 火を見せ続ける列を答える。ルール層の火は操作の直後に消えているので、札が飛び立つまでは動きの側で火を見せる。
 * @param {PlacedBurn} burn 置いた札が燃える動き
 * @param {number} clock 動きの時計の値（ms）
 * @returns {number[]} 飛び立つ前は火の列の番号1つ、後は空
 */
export function heldFireColumns(burn, clock) {
  return clock < burn.flyAt ? [burn.columnIndex] : [];
}
