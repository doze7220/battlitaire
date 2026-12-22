/**
 * ジョーカーの札ごとの置き方と決まった数字（状態の生成・列の数字の見え方・束を移すときの一番下・置いた／移した／離れた後の数字・場所・形の確かめ・数字の求め直し・行を足す／除く）。
 * 純粋な関数だけ（ルール層。乱数は呼ばない）。置けるか・決まった数字・束のつながりを決めるのはここだけ。
 * 画面は `Game.jokerRank(card)` を読むだけ（数え直さない）。
 */

import { isJoker, heroSlotOf } from './card.js';

/**
 * 数字の上り下りに必要な設定のキー（構造型）。
 * @typedef {Object} JokerRankConfig
 * @property {number} minRank 最小の数字。
 * @property {number} maxRank 最大の数字。
 * @property {boolean} rankWrap 一周するか。
 */

/**
 * ジョーカーの札ごとの状態。
 * @typedef {Object} JokerCardState
 * @property {number} id ジョーカーの札の id。
 * @property {number|null} rank 列にあるときの決まった数字。`null` は未定、または列にない。
 * @property {number} refills 捨て札に行ってから山札を作り直した回数（捨て札にないときは 0）。
 */

/**
 * ジョーカーの状態（ゲームのジョーカーの札ごとに1件。`id` の小さい順。長さは `upgradeBoosts.js` の `jokerCountOf(config, state, heroes)` に等しい）。
 * @typedef {JokerCardState[]} JokerState
 */

/**
 * ジョーカーの状態の初めの値を作る（山札の中のジョーカーの札ごとに未定・回数 0 の行を `id` の順に並べる）。
 * @param {{ cards: import('./card.js').Card[] }[]} decks 新しいゲームの山札（書き換えない）。
 * @returns {JokerState} 札ごとの `{ id, rank: null, refills: 0 }` の並び。
 */
export function createJokerState(decks) {
  return decks
    .flatMap((deck) => deck.cards.filter(isJoker))
    .map((card) => ({ id: card.id, rank: null, refills: 0 }))
    .sort((a, b) => a.id - b.id);
}

/**
 * その札の決まった数字を返す。
 * @param {JokerState} state ジョーカーの状態。
 * @param {number} id 札の id。
 * @returns {number|null} 決まった数字。状態にない札（ジョーカーでない札）・未定・列にないときは `null`。
 */
export function jokerRankOf(state, id) {
  return state.find((row) => row.id === id)?.rank ?? null;
}

/**
 * その札の数字だけを替えた新しい状態を返す。
 * @param {JokerState} state 今の状態（書き換えない）。
 * @param {number} id 札の id。
 * @param {number|null} rank 新しい数字。
 * @returns {JokerState} 新しい状態。
 */
function withRank(state, id, rank) {
  return state.map((row) => (row.id === id ? { ...row, rank } : row));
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
 * 1列ぶんの写し。ジョーカーを、その札の決まった数字を入れた写しに替える（ジョーカーのない列は元の配列のまま）。
 * @param {import('./card.js').Card[]} column 列（書き換えない）。
 * @param {JokerState} state ジョーカーの状態。
 * @returns {import('./card.js').Card[]} 数字が入った列。
 */
function rankedColumn(column, state) {
  return column.some(isJoker)
    ? column.map((card) => (isJoker(card) ? { ...card, rank: jokerRankOf(state, card.id) } : card))
    : column;
}

/**
 * 列の中のジョーカーを、その札の決まった数字を持つ写しに替えた列の並びを返す。
 * ジョーカーのない列は元の配列のまま。置ける列・束の範囲・移せる先はこの並びで判定する。
 * @param {import('./card.js').Card[][]} columns 列の配列（書き換えない）。
 * @param {JokerState} state ジョーカーの状態（札ごとの決まった数字）。
 * @returns {import('./card.js').Card[][]} 数字が入った列の並び。
 */
export function rankedColumns(columns, state) {
  return columns.map((column) => rankedColumn(column, state));
}

/**
 * 束を移すときの一番下の札を返す。
 * 束（`start` から一番上まで）がジョーカーだけなら、一番下の札の `rank: null` の写し（移した先で決め直すのでどこへでも移せる）。
 * そうでなければ一番下の札（ジョーカーならその札の決まった数字を入れた写し）。
 * @param {import('./card.js').Card[]} column 列（書き換えない）。
 * @param {number} start 束の一番下の番号。
 * @param {JokerState} state ジョーカーの状態。
 * @returns {import('./card.js').Card} 束の一番下の札（ジョーカーなら数字を入れた写し）。
 */
export function runBottomForMove(column, start, state) {
  const bottom = column[start];
  if (!isJoker(bottom)) return bottom;
  if (column.slice(start).every(isJoker)) return { ...bottom, rank: null };
  return { ...bottom, rank: jokerRankOf(state, bottom.id) };
}

/**
 * 札を置いた／束を移した後のジョーカーの状態を返す。
 * 置く札がすべてジョーカーなら、下から順に数字を決め直す（最初は空の列・未定のジョーカーの上なら未定、
 * そうでなければ一番上の札の1つ下。次のジョーカーはその1つ下で、未定の次は未定）。
 * そうでなければ、置く札の一番下の数字 `r` が決まっているとき、置く前の列を上から下へ、未定のジョーカーが続く間、
 * 1枚ずつ前の数字（最初は `r`）の1つ上を入れる（途中で未定になったらそこで止める）。束の中のジョーカーの数字は決め直さない。
 * 例: 空の列に J・J を置いて 3 を置くと、上から 3・4・5。7 なら 7・1・2（一周）。5 の上に J を置くと 4、その上に J を置くと 3。
 * 一周しない設定（`rankWrap` が偽）は、最小の下・最大の上を未定とし、未定が続く下のジョーカーも未定のまま。
 * @param {JokerState} state 置く前の状態（書き換えない）。
 * @param {import('./card.js').Card[]} column 置く前の列（書き換えない）。
 * @param {import('./card.js').Card[]} cards 置く札（下から順。書き換えない）。
 * @param {JokerRankConfig} config 設定。
 * @returns {JokerState} 置いた後の状態（変わらなければ同じ `state`）。
 */
export function jokerAfterLanding(state, column, cards, config) {
  if (cards.length === 0) return state;
  const ranked = rankedColumn(column, state);
  if (cards.every(isJoker)) {
    const top = ranked.length === 0 ? null : ranked[ranked.length - 1];
    let rank = top === null || top.rank === null ? null : rankBelow(top.rank, config);
    let next = state;
    for (const card of cards) {
      if (jokerRankOf(next, card.id) !== rank) next = withRank(next, card.id, rank);
      rank = rank === null ? null : rankBelow(rank, config);
    }
    return next;
  }
  let prev = isJoker(cards[0]) ? jokerRankOf(state, cards[0].id) : cards[0].rank;
  if (prev === null) return state;
  let next = state;
  for (let i = column.length - 1; i >= 0; i--) {
    const card = column[i];
    if (!isJoker(card) || jokerRankOf(state, card.id) !== null) break;
    prev = rankAbove(prev, config);
    if (prev === null) break;
    next = withRank(next, card.id, prev);
  }
  return next;
}

/**
 * 列を離れた（放つ・燃やされる・DEBUG で外した列の）札の中のジョーカーだけ、数字を未定に戻した状態を返す。
 * ほかのジョーカーの数字は変えない。
 * @param {JokerState} state 今の状態（書き換えない）。
 * @param {import('./card.js').Card[]} cards 列を離れた札。
 * @returns {JokerState} 離れた後の状態（数字が変わる札がなければ同じ `state`）。
 */
export function jokerAfterLeaving(state, cards) {
  const ids = new Set(cards.filter(isJoker).map((card) => card.id));
  if (!state.some((row) => ids.has(row.id) && row.rank !== null)) return state;
  return state.map((row) => (ids.has(row.id) ? { ...row, rank: null } : row));
}

/**
 * 1列のジョーカーの数字を、今の決まりで求め直した状態を返す（DEBUG で列から札を抜いたとき）。
 * その列のジョーカーの数字をいったん全部未定にし、列の下から1枚ずつ `jokerAfterLanding` で置き直す。
 * 束ごと移した経緯とは数字が違うことがある（一周しない設定で数字の札が乗ったまま移した束など）。何も書き換えない。
 * @param {JokerState} state 今の状態（書き換えない）。
 * @param {import('./card.js').Card[]} column 札を抜いた後の列（下から順。書き換えない）。
 * @param {JokerRankConfig} config 設定。
 * @returns {JokerState} 求め直した状態（ジョーカーが列になければ同じ `state`）。
 */
export function rerankColumn(state, column, config) {
  let next = jokerAfterLeaving(state, column);
  for (let i = 0; i < column.length; i++) {
    next = jokerAfterLanding(next, column.slice(0, i), [column[i]], config);
  }
  return next;
}

/**
 * ジョーカーの札の行（未定・回数 0）を足した新しい状態を返す（`id` の小さい順に並べる）。
 * @param {JokerState} state 今の状態（書き換えない）。
 * @param {import('./card.js').Card[]} cards 足すジョーカーの札。
 * @returns {JokerState} 新しい状態。
 */
export function withJokerCards(state, cards) {
  return [...state, ...cards.map((card) => ({ id: card.id, rank: null, refills: 0 }))].sort((a, b) => a.id - b.id);
}

/**
 * 指定した `id` の札の行を除いた新しい状態を返す。
 * @param {JokerState} state 今の状態（書き換えない）。
 * @param {number[]} ids 除く札の id。
 * @returns {JokerState} 新しい状態。
 */
export function withoutJokerCards(state, ids) {
  return state.filter((row) => !ids.includes(row.id));
}

/**
 * 英雄の枠のジョーカーの札ごとの場所の並びを返す（常駐の英雄の問い合わせ（`Game.jokerPlacesBySlot`）が使う）。
 * 札が何枚あっても1枚ごとに1件（山札 → 捨て札 → 列 → 控え → 待っている札の順）。どこにもなければ空。
 * @param {Parameters<typeof jokerLocationsOf>[0]} piles 各置き場。
 * @param {number} slot 英雄の枠の番号（`card.js` の `heroSlotOf` の値）。
 * @returns {Array<'deck'|'discard'|'column'|'hand'|'waiting'>} その枠のジョーカーの札ごとの場所。
 */
export function jokerPlacesOf(piles, slot) {
  return jokerLocationsOf(piles)
    .filter(({ card }) => heroSlotOf(card) === slot)
    .map(({ place }) => place);
}

/**
 * 置き場のジョーカーの札と、その場所の並びを返す（山札 → 捨て札 → 列 → 控え → 待っている札の順）。
 * @param {{ decks: { cards: import('./card.js').Card[] }[], discard: import('./card.js').Card[], columns: import('./card.js').Card[][], hand: (import('./card.js').Card|null)[], waitingJoker?: import('./card.js').Card|null }} piles 各置き場（`waitingJoker` は攻防の後に控えへ戻るのを待っている札。省略可）。
 * @returns {{ card: import('./card.js').Card, place: 'deck'|'discard'|'column'|'hand'|'waiting' }[]} 札と場所の並び。
 */
function jokerLocationsOf(piles) {
  return [
    ...piles.decks.flatMap((deck) => deck.cards.filter(isJoker).map((card) => ({ card, place: /** @type {const} */ ('deck') }))),
    ...piles.discard.filter(isJoker).map((card) => ({ card, place: /** @type {const} */ ('discard') })),
    ...piles.columns.flatMap((column) => column.filter(isJoker).map((card) => ({ card, place: /** @type {const} */ ('column') }))),
    ...piles.hand.filter((card) => card !== null && isJoker(card)).map((card) => ({ card: /** @type {import('./card.js').Card} */ (card), place: /** @type {const} */ ('hand') })),
    ...(piles.waitingJoker && isJoker(piles.waitingJoker) ? [{ card: piles.waitingJoker, place: /** @type {const} */ ('waiting') }] : []),
  ];
}

/**
 * 値がジョーカーの状態（札ごとの行の並び）の形か確かめる（設定の数値とは比べない。例外を投げない）。
 * 配列で、各要素がキーちょうど `id`・`rank`・`refills`、`id` が小さい順に重なりなく並ぶ。
 * @param {unknown} value 確かめる値。
 * @returns {boolean} 形が合えば `true`。
 */
export function isJokerState(value) {
  if (!Array.isArray(value)) return false;
  let last = -1;
  for (const row of value) {
    if (typeof row !== 'object' || row === null || Array.isArray(row)) return false;
    const proto = Object.getPrototypeOf(row);
    if (proto !== Object.prototype && proto !== null) return false;
    const keys = Object.keys(row);
    if (keys.length !== 3 || !keys.includes('id') || !keys.includes('rank') || !keys.includes('refills')) return false;
    const { id, rank, refills } = /** @type {{ id: unknown, rank: unknown, refills: unknown }} */ (row);
    if (typeof id !== 'number' || !Number.isInteger(id) || id < 0 || id <= last) return false;
    if (!(rank === null || Number.isInteger(rank))) return false;
    if (typeof refills !== 'number' || !Number.isInteger(refills) || refills < 0) return false;
    last = id;
  }
  return true;
}

/**
 * 状態とジョーカーの場所が合っているか確かめる。
 * 状態の長さとジョーカーの札の数が `count` に等しく、状態のどの行の札も置き場にあり、
 * `rank !== null` の札は列に、`refills > 0` の札は捨て札にあるときだけ合う。
 * 枚数は呼ぶ側が `upgradeBoosts.js` の `jokerCountOf` で求めて渡す（ここで数え直さない）。
 * @param {JokerState} state ジョーカーの状態。
 * @param {Parameters<typeof jokerLocationsOf>[0]} piles 各置き場。
 * @param {number} count ジョーカーの枚数（`jokerCountOf` の値）。
 * @returns {boolean} 合っていれば `true`。
 */
export function isJokerStateConsistent(state, piles, count) {
  if (state.length !== count) return false;
  const locations = jokerLocationsOf(piles);
  if (locations.length !== count) return false;
  const placeById = new Map(locations.map(({ card, place }) => [card.id, place]));
  if (placeById.size !== count) return false;
  for (const row of state) {
    const place = placeById.get(row.id);
    if (place === undefined) return false;
    if (row.rank !== null && place !== 'column') return false;
    if (row.refills > 0 && place !== 'discard') return false;
  }
  return true;
}
