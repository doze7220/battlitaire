/** 山札のデータ構造と、ジョーカーを入れた山札の生成・ジョーカーの札の id と枠・一番上の取り出し・捨て札からの空の山札の補充を担う。 */

import { createCard, createJokerCard, HERO_SLOT_COUNT } from './card.js';
import { insertJokerAtStart } from './jokerDeck.js';
import { shuffle } from './shuffle.js';

/**
 * 山札。スートごとに1つ。`cards[0]` が一番上。見える枚数は設定の `visibleCount`。
 * @typedef {Object} Deck
 * @property {string} suit この山札のスートの識別子。
 * @property {import('./card.js').Card[]} cards カードの並び（`[0]` が一番上）。
 */

/**
 * 補充の記録。空の山札に捨て札からカードが戻ったことを表す。
 * @typedef {Object} Refill
 * @property {number} deckIndex 補充された山札の番号。
 * @property {string} suit 補充された山札のスート。
 * @property {number} count 戻ったカードの枚数。
 */

/**
 * ふつうの札（ジョーカーを除く）の枚数。`createDecks` のふつうの札の作り方と食い違わないようにここで求める。
 * @param {{suits: readonly string[], minRank: number, maxRank: number}} config ルールの設定。
 * @returns {number} ふつうの札の枚数（スートの数 × 数字の数）。
 */
function normalCardCount(config) {
  return config.suits.length * (config.maxRank - config.minRank + 1);
}

/**
 * `index` 番目（0 から）のジョーカーの札を作る。
 * ジョーカーの札の id と枠を決めるのはここだけ（始めの札も後から足す札も、中断データの札の組の確かめも、これで作る）。
 * id は「ふつうの札の枚数 + `index` × `HERO_SLOT_COUNT` + `slot`」、枠は `slot`（枠ごとに id がかち合わない）。
 * 1つ目の枠の1枚目の id はふつうの札の枚数。1つ目の枠の2枚目（ジョーカーを1枚追加）は +2、2つ目の枠の1枚目は +1。
 * @param {{suits: readonly string[], minRank: number, maxRank: number}} config ルールの設定。
 * @param {number} slot 英雄の枠の番号。
 * @param {number} index その枠のジョーカーの通し番号（0 から）。
 * @returns {import('./card.js').Card} 作ったジョーカーの札。
 */
export function jokerCardOf(config, slot, index) {
  return createJokerCard(normalCardCount(config) + index * HERO_SLOT_COUNT + slot, slot);
}

/**
 * 枠 `slot` のジョーカーの札の並び（`index` = 0 … `count − 1`。札は `jokerCardOf`）。
 * @param {{suits: readonly string[], minRank: number, maxRank: number}} config ルールの設定。
 * @param {number} slot 英雄の枠の番号。
 * @param {number} count その枠のジョーカーの枚数。
 * @returns {import('./card.js').Card[]} ジョーカーの札の並び。
 */
export function jokerCardsOf(config, slot, count) {
  /** @type {import('./card.js').Card[]} */
  const cards = [];
  for (let index = 0; index < count; index++) cards.push(jokerCardOf(config, slot, index));
  return cards;
}

/**
 * 設定に従って山札を作る。`config.suits` の順に、各スートの最小〜最大の数字のカードを
 * 通し番号の ID で作り、混ぜる。その後、ジョーカーを枠の順・番号の順に入れる（札は `jokerCardOf`。乱数はふつうの札を混ぜた後に1枚ごとに2回）。
 * 新しいゲーム（`[1, 0]`）は、1つ目の枠のジョーカー1枚だけを入れる並びになる。
 * @param {{suits: readonly string[], minRank: number, maxRank: number}} config ルールの設定。
 * @param {() => number} random `[0, 1)` の値を返す乱数の関数。
 * @param {readonly number[]} jokerCounts 枠ごとのジョーカーの枚数（呼ぶ側が `upgradeBoosts.js` の `jokerCountsOf` で求めて渡す）。
 * @returns {Deck[]} 混ぜ済みの山札（`config.suits` と同じ並び。ジョーカーが枠ごとに `jokerCounts` の枚数入る）。
 */
export function createDecks(config, random, jokerCounts) {
  let nextId = 0;
  const decks = config.suits.map((suit) => {
    const cards = [];
    for (let rank = config.minRank; rank <= config.maxRank; rank++) {
      cards.push(createCard(nextId++, suit, rank));
    }
    return { suit, cards: shuffle(cards, random) };
  });
  jokerCounts.forEach((count, slot) => {
    for (const joker of jokerCardsOf(config, slot, count)) insertJokerAtStart(decks, joker, random);
  });
  return decks;
}

/**
 * 山札の一番上の1枚を取り除いて返す。
 * @param {Deck} deck 対象の山札（書き換わる）。
 * @returns {import('./card.js').Card|null} 取り除いたカード。空なら `null`。
 */
export function takeTop(deck) {
  return deck.cards.length > 0 ? deck.cards.shift() : null;
}

/**
 * 空の山札ごとに、捨て札からその山札のスートのカードをすべて取り出して混ぜ、山札に入れる。
 * 捨て札に該当スートのカードがなければ補充は起きない。
 * スートの同じ札だけを取るので、ジョーカー（`suit: null`）は捨て札に残る（山札に戻る抽選は `jokerDeck.js` の `returnJokers`）。
 * @param {Deck[]} decks 山札（空のものに補充され、書き換わる）。
 * @param {import('./card.js').Card[]} discard 捨て札（`Game.js` が作る1つの山。取り出した分が取り除かれる）。
 * @param {() => number} random `[0, 1)` の値を返す乱数の関数。
 * @returns {Refill[]} 補充が起きた山札ごとの記録。
 */
export function refillEmptyDecks(decks, discard, random) {
  /** @type {Refill[]} */
  const refills = [];
  decks.forEach((deck, deckIndex) => {
    if (deck.cards.length > 0) return;
    const taken = [];
    for (let i = discard.length - 1; i >= 0; i--) {
      if (discard[i].suit === deck.suit) taken.push(...discard.splice(i, 1));
    }
    if (taken.length === 0) return;
    deck.cards = shuffle(taken, random);
    refills.push({ deckIndex, suit: deck.suit, count: taken.length });
  });
  return refills;
}
