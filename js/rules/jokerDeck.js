/**
 * ジョーカーと山札の決まり（始めに入れる位置・見えない残りの枚数・山札を作り直したときに山札へ戻る抽選・DEBUG の山札の上へ）。
 * 乱数は渡された関数だけを使う関数（ルール層。山札・捨て札の並びは書き換える）。ジョーカーを入れる位置・山札へ戻る確率を決めるのはここだけ。
 */

import { isJoker } from './card.js';

/**
 * ジョーカーを山札の一番上以外の位置に入れる。乱数はこの2回だけ（山札の選択・位置の選択）。
 * ジョーカーは `suit: null` なので、`refillEmptyDecks` には取られない。
 * @param {import('./piles.js').Deck[]} decks 山札（選んだ1つに入り、書き換わる）。
 * @param {import('./card.js').Card} joker 入れるジョーカーの札。
 * @param {() => number} random `[0, 1)` の値を返す乱数の関数。
 * @returns {void}
 */
export function insertJokerAtStart(decks, joker, random) {
  const deck = decks[Math.floor(random() * decks.length)];
  const position = 1 + Math.floor(random() * deck.cards.length);
  deck.cards.splice(position, 0, joker);
}

/**
 * 山札の見えていない残りの枚数。見えている枚数より後ろの札のうち、ジョーカーでない札を数える。
 * @param {import('./piles.js').Deck} deck 対象の山札。
 * @param {number} visibleCount 見えている枚数。
 * @returns {number} 見えない残りの枚数。
 */
export function hiddenCountOf(deck, visibleCount) {
  return deck.cards.slice(visibleCount).filter((card) => !isJoker(card)).length;
}

/**
 * 捨て札から山札を作り直したとき、捨て札のジョーカーが山札に戻るかを抽選する。
 * 捨て札にジョーカーがない・作り直しがなければ乱数を呼ばず `state` を返す。
 * あれば作り直しの記録の順に回数を1足して `config.joker.returnChances` の確率で抽選し、
 * 当たったら捨て札から外してその山札の一番上を含む位置に入れ、回数を 0 に戻して残りは抽選しない。
 * 確率はジョーカーを入れる位置・戻る確率を決めるここだけで求める。乱数は渡された `random` だけ。
 * @param {import('./piles.js').Deck[]} decks 山札（当たったら書き換わる）。
 * @param {import('./card.js').Card[]} discard 捨て札（当たったら書き換わる）。
 * @param {import('./joker.js').JokerState} state ジョーカーの状態（書き換えない）。
 * @param {import('./piles.js').Refill[]} refills 今回の作り直しの記録（山札の並びの順）。
 * @param {{joker: {returnChances: readonly number[]}}} config ルールの設定。
 * @param {() => number} random `[0, 1)` の値を返す乱数の関数。
 * @returns {import('./joker.js').JokerState} 新しいジョーカーの状態。
 */
export function returnJoker(decks, discard, state, refills, config, random) {
  const index = discard.findIndex(isJoker);
  if (index < 0 || refills.length === 0) return state;
  const chances = config.joker.returnChances;
  let count = state.refills;
  for (const refill of refills) {
    count += 1;
    const chance = chances[Math.min(count, chances.length) - 1] ?? 1;
    if (random() < chance) {
      const [joker] = discard.splice(index, 1);
      const cards = decks[refill.deckIndex].cards;
      cards.splice(Math.floor(random() * (cards.length + 1)), 0, joker);
      return { ...state, refills: 0 };
    }
  }
  return { ...state, refills: count };
}

/**
 * DEBUG: ジョーカーを選んだ山札の一番上へ移す。山札にあれば今の位置から外して、捨て札にあれば外して
 * 一番上へ置き回数を 0 に戻す。列・控えにある（どの山札・捨て札にもない）・もう選んだ山札の一番上なら
 * `null`（何もしない）。
 * @param {import('./piles.js').Deck[]} decks 山札（書き換わる）。
 * @param {import('./card.js').Card[]} discard 捨て札（書き換わる）。
 * @param {import('./joker.js').JokerState} state ジョーカーの状態（書き換えない）。
 * @param {number} d 移す先の山札の番号。
 * @returns {import('./joker.js').JokerState|null} 新しい状態。何もしないなら `null`。
 */
export function moveJokerToDeckTop(decks, discard, state, d) {
  for (let i = 0; i < decks.length; i++) {
    const at = decks[i].cards.findIndex(isJoker);
    if (at < 0) continue;
    if (i === d && at === 0) return null;
    const [joker] = decks[i].cards.splice(at, 1);
    decks[d].cards.unshift(joker);
    return state;
  }
  const at = discard.findIndex(isJoker);
  if (at < 0) return null;
  const [joker] = discard.splice(at, 1);
  decks[d].cards.unshift(joker);
  return { ...state, refills: 0 };
}
