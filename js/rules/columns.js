/** 列の生成・列を増やす／減らす操作と、置ける並び（数字の一周・数字が未定の札を含む）・置けるか・束の範囲の判定を担う。 */

/**
 * 置ける並びの判定に必要な設定のキー（構造型）。
 * @typedef {Object} StackConfig
 * @property {number} minRank 最小の数字。
 * @property {number} maxRank 最大の数字。
 * @property {boolean} rankWrap 最小の数字の上に最大の数字を置けるか（一周）。
 */

/**
 * 空の列を指定の数だけ作る。列は `Card[]` で、`[0]` が一番下、末尾が一番上。列の長さに上限はない。
 * @param {number} count 列の数。
 * @returns {import('./card.js').Card[][]} 空の列の配列。
 */
export function createColumns(count) {
  return Array.from({ length: count }, () => []);
}

/**
 * 右端に空の列を足した新しい列の並びを作る（元の並びは変えない。今ある列の配列はそのまま共有する）。
 * @param {import('./card.js').Card[][]} columns 列の並び。
 * @param {number} count 足す列の数。
 * @returns {import('./card.js').Card[][]} 元の列の右に `count` 本の空の列を足した新しい並び。
 */
export function growColumns(columns, count) {
  return [...columns, ...createColumns(count)];
}

/**
 * 列の並びを先頭（左）の `count` 本にした新しい並びを作り、外した列にあった札を返す（元の並びは変えない）。
 * @param {import('./card.js').Card[][]} columns 列の並び。
 * @param {number} count 残す列の数（先頭から）。
 * @returns {{ columns: import('./card.js').Card[][], removed: import('./card.js').Card[] }} 先頭 `count` 本の新しい並びと、外した列にあった札（列の順・各列の下から順）。
 */
export function shrinkColumns(columns, count) {
  return {
    columns: columns.slice(0, count),
    removed: columns.slice(count).flat(),
  };
}

/**
 * 列の一番上のカードを返す。
 * @param {import('./card.js').Card[]} column 対象の列。
 * @returns {import('./card.js').Card|null} 一番上のカード。空なら `null`。
 */
export function topCard(column) {
  return column.length > 0 ? column[column.length - 1] : null;
}

/**
 * 下のカードの上に別のカードを置けるか判定する（スートは問わない）。
 * 数字がちょうど1つ小さければ置ける。`rankWrap` が `true` なら、
 * 下が最小の数字のとき最大の数字も置ける。
 * 数字が決まっていない札（列で未定のジョーカー・山札と控えのジョーカー）は何の上にも置け、その上にも何でも置ける。
 * ジョーカーの数字は `joker.js` の `rankedColumns` で札の `rank` に入れてから渡す。
 * @param {import('./card.js').Card} lower 下のカード。
 * @param {import('./card.js').Card} upper 上に置くカード。
 * @param {StackConfig} config 判定に使う設定。
 * @returns {boolean} 置けるなら `true`。
 */
export function canStack(lower, upper, config) {
  if (lower.rank === null || upper.rank === null) return true;
  if (upper.rank === lower.rank - 1) return true;
  return config.rankWrap && lower.rank === config.minRank && upper.rank === config.maxRank;
}

/**
 * カードを列に置けるか判定する。空の列には何でも置け、
 * そうでなければ一番上のカードの上に `canStack` で置けるか調べる。
 * 列は `joker.js` の `rankedColumns` の見え方（ジョーカーに決まった数字が入った列）で渡す。
 * @param {import('./card.js').Card[]} column 置き先の列。
 * @param {import('./card.js').Card} card 置くカード。
 * @param {StackConfig} config 判定に使う設定。
 * @returns {boolean} 置けるなら `true`。
 */
export function canPlaceOn(column, card, config) {
  const top = topCard(column);
  return top === null || canStack(top, card, config);
}

/**
 * カードを置ける列の番号をすべて返す。
 * @param {import('./card.js').Card[][]} columns 列の配列。
 * @param {import('./card.js').Card} card 置くカード。
 * @param {StackConfig} config 判定に使う設定。
 * @returns {number[]} 置ける列の番号（昇順）。
 */
export function placeableColumnIndices(columns, card, config) {
  const result = [];
  columns.forEach((column, index) => {
    if (canPlaceOn(column, card, config)) result.push(index);
  });
  return result;
}

/**
 * 列の一番上から下へ、置ける並びが続いている束の一番下の番号を返す。
 * 隣り合う2枚が `canStack(下, 上)` で続く間たどる。
 * 列は `joker.js` の `rankedColumns` の見え方（ジョーカーに決まった数字が入った列）で渡す。
 * @param {import('./card.js').Card[]} column 対象の列。
 * @param {StackConfig} config 判定に使う設定。
 * @returns {number} 束の一番下の番号。空の列は `-1`、続きがなければ一番上の番号。
 */
export function runStartIndex(column, config) {
  if (column.length === 0) return -1;
  let start = column.length - 1;
  while (start > 0 && canStack(column[start - 1], column[start], config)) {
    start -= 1;
  }
  return start;
}
