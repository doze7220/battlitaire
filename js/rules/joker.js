/**
 * ジョーカーの置き方と決まった数字（状態の生成・列の数字の見え方・束を移すときの一番下・置いた／移した／離れた後の数字・場所・形の確かめ）。
 * 純粋な関数だけ（ルール層。乱数は呼ばない）。置けるか・決まった数字・束のつながりを決めるのはここだけ。
 * 画面は `Game.jokerRank()` を読むだけ（数え直さない）。
 */

import { isJoker } from './card.js';

/**
 * ジョーカーの状態。
 * @typedef {Object} JokerState
 * @property {number|null} rank 列にあるときの決まった数字。`null` は未定、または列にない。
 * @property {number} refills 捨て札に行ってから山札を作り直した回数（捨て札にないときは 0）。
 */

/**
 * 数字の上り下りに必要な設定のキー（構造型）。
 * @typedef {Object} JokerRankConfig
 * @property {number} minRank 最小の数字。
 * @property {number} maxRank 最大の数字。
 * @property {boolean} rankWrap 一周するか。
 */

/**
 * ジョーカーの状態の初めの値を作る。
 * @returns {JokerState} `{ rank: null, refills: 0 }`。
 */
export function createJokerState() {
  return { rank: null, refills: 0 };
}

/**
 * 1つ下の数字。最小の数字なら、一周する設定では最大の数字、しない設定では `null`（未定）。
 * @param {number} rank 元の数字。
 * @param {JokerRankConfig} config 設定。
 * @returns {number|null} 1つ下の数字。
 */
function rankBelow(rank, config) {
  if (rank === config.minRank) return config.rankWrap ? config.maxRank : null;
  return rank - 1;
}

/**
 * 1つ上の数字。最大の数字なら、一周する設定では最小の数字、しない設定では `null`（未定）。
 * @param {number} rank 元の数字。
 * @param {JokerRankConfig} config 設定。
 * @returns {number|null} 1つ上の数字。
 */
function rankAbove(rank, config) {
  if (rank === config.maxRank) return config.rankWrap ? config.minRank : null;
  return rank + 1;
}

/**
 * 列の中のジョーカーを、決まった数字を持つ写しに替えた列の並びを返す。
 * ジョーカーのない列は元の配列のまま。置ける列・束の範囲・移せる先はこの並びで判定する。
 * @param {import('./card.js').Card[][]} columns 列の配列（書き換えない）。
 * @param {number|null} jokerRank ジョーカーの決まった数字（`null` は未定）。
 * @returns {import('./card.js').Card[][]} 数字が入った列の並び。
 */
export function rankedColumns(columns, jokerRank) {
  return columns.map((column) =>
    column.some(isJoker)
      ? column.map((card) => (isJoker(card) ? { ...card, rank: jokerRank } : card))
      : column
  );
}

/**
 * 束を移すときの一番下の札を返す。
 * 一番下がジョーカーで束がそれ1枚だけなら `rank: null` の写し（移した先で決め直すのでどこへでも移せる）。
 * 上に札が乗っているジョーカーは決まった数字の札として扱う。
 * @param {import('./card.js').Card[]} column 列（書き換えない）。
 * @param {number} start 束の一番下の番号。
 * @param {number|null} jokerRank ジョーカーの決まった数字。
 * @returns {import('./card.js').Card} 束の一番下の札（ジョーカーなら数字を入れた写し）。
 */
export function runBottomForMove(column, start, jokerRank) {
  const bottom = column[start];
  if (!isJoker(bottom)) return bottom;
  return { ...bottom, rank: start === column.length - 1 ? null : jokerRank };
}

/**
 * 札を置いた／束を移した後のジョーカーの状態を返す。
 * 置いたのがジョーカー1枚だけなら、空の列は未定・そうでなければ一番上の札の1つ下。
 * 列の一番上が未定のジョーカーなら、置いた束の一番下の札の1つ上。どちらでもなければ `state` のまま。
 * @param {JokerState} state 置く前の状態（書き換えない）。
 * @param {import('./card.js').Card[]} column 置く前の列（書き換えない）。
 * @param {import('./card.js').Card[]} cards 置く札（下から順）。
 * @param {JokerRankConfig} config 設定。
 * @returns {JokerState} 置いた後の状態（変わらなければ同じ `state`）。
 */
export function jokerAfterLanding(state, column, cards, config) {
  if (cards.length === 1 && isJoker(cards[0])) {
    if (column.length === 0) return { ...state, rank: null };
    return { ...state, rank: rankBelow(column[column.length - 1].rank, config) };
  }
  if (
    column.length > 0 &&
    isJoker(column[column.length - 1]) &&
    state.rank === null &&
    cards.length > 0
  ) {
    return { ...state, rank: rankAbove(cards[0].rank, config) };
  }
  return state;
}

/**
 * 列を離れた（放つ・燃やされる）札にジョーカーがあれば、数字を未定に戻した状態を返す。
 * @param {JokerState} state 今の状態（書き換えない）。
 * @param {import('./card.js').Card[]} cards 列を離れた札。
 * @returns {JokerState} 離れた後の状態（ジョーカーがなければ同じ `state`）。
 */
export function jokerAfterLeaving(state, cards) {
  return cards.some(isJoker) ? { ...state, rank: null } : state;
}

/**
 * ジョーカーのある場所を返す（中断データの確かめと、常駐の英雄の問い合わせ（`Game` の `heroIncome`・`castleArcher`）が使う）。
 * @param {{ decks: { cards: import('./card.js').Card[] }[], discard: import('./card.js').Card[], columns: import('./card.js').Card[][], hand: (import('./card.js').Card|null)[] }} piles 各置き場。
 * @returns {'deck'|'discard'|'column'|'hand'|null} 場所。どこにもなければ `null`。
 */
export function jokerPlaceOf(piles) {
  if (piles.decks.some((deck) => deck.cards.some(isJoker))) return 'deck';
  if (piles.discard.some(isJoker)) return 'discard';
  if (piles.columns.some((column) => column.some(isJoker))) return 'column';
  if (piles.hand.some((card) => card !== null && isJoker(card))) return 'hand';
  return null;
}

/**
 * 値がジョーカーの状態の形か確かめる（設定の数値とは比べない。例外を投げない）。
 * @param {unknown} value 確かめる値。
 * @returns {boolean} 形が合えば `true`。
 */
export function isJokerState(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return false;
  const keys = Object.keys(value);
  if (keys.length !== 2 || !keys.includes('rank') || !keys.includes('refills')) return false;
  const { rank, refills } = /** @type {{ rank: unknown, refills: unknown }} */ (value);
  return (
    (rank === null || Number.isInteger(rank)) &&
    typeof refills === 'number' &&
    Number.isInteger(refills) &&
    refills >= 0
  );
}

/**
 * 状態とジョーカーの場所が合っているか確かめる。
 * `rank !== null` なら列に、`refills > 0` なら捨て札にあるときだけ合う。
 * @param {JokerState} state ジョーカーの状態。
 * @param {Parameters<typeof jokerPlaceOf>[0]} piles 各置き場。
 * @returns {boolean} 合っていれば `true`。
 */
export function isJokerStateConsistent(state, piles) {
  const place = jokerPlaceOf(piles);
  if (state.rank !== null && place !== 'column') return false;
  if (state.refills > 0 && place !== 'discard') return false;
  return true;
}
