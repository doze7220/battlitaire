/**
 * ジョーカーと山札の決まり（始めと後から足すときに入れる位置・見えない残りの枚数・山札へ戻る抽選・DEBUG の山札の上へ・札を取り除く（DEBUG の外す・2つ目の枠の札の出し入れ））。
 * 乱数は渡された関数だけ（2つ目の枠の札は種とステージの番号から位置を決め、乱数を呼ばない）。ルール層。山札・捨て札・列・控えの並び（取り除くときは待っている札も）は書き換える。ジョーカーを入れる位置・山札へ戻る確率を決めるのはここだけ。
 */

import { isJoker, heroSlotOf } from './card.js';
import { withJokerCards, withoutJokerCards, rerankColumn } from './joker.js';
import { seededIndex, STREAM } from './seededIndex.js';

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
 * 捨て札から山札を作り直したとき、捨て札のジョーカーが山札に戻るかを札ごとに抽選する。
 * 作り直しがなければ乱数を呼ばず `state` を返す。あれば状態の行の順（id の順）に、捨て札にある札ごとに、
 * その札の回数から作り直しの記録の順に回数を1足して `config.joker.returnChances` の確率で抽選し、
 * 当たったらその札を捨て札から外してその山札の一番上を含む位置に入れ、その札の回数を 0 に戻して（その札の残りの抽選はしない）次の札へ進む。
 * 外れ続けたらその札の回数を足した数にする。札ごとに別々に抽選し、入るスートも回数の数えも札ごと。捨て札に1枚だけなら今と同じ乱数の回数・同じ結果。
 * 確率はジョーカーを入れる位置・戻る確率を決めるここだけで求める。乱数は渡された `random` だけ。
 * @param {import('./piles.js').Deck[]} decks 山札（当たったら書き換わる）。
 * @param {import('./card.js').Card[]} discard 捨て札（当たったら書き換わる）。
 * @param {import('./joker.js').JokerState} state ジョーカーの状態（書き換えない）。
 * @param {import('./piles.js').Refill[]} refills 今回の作り直しの記録（山札の並びの順）。
 * @param {{joker: {returnChances: readonly number[]}}} config ルールの設定。
 * @param {() => number} random `[0, 1)` の値を返す乱数の関数。
 * @returns {import('./joker.js').JokerState} 新しいジョーカーの状態。
 */
export function returnJokers(decks, discard, state, refills, config, random) {
  if (refills.length === 0) return state;
  const chances = config.joker.returnChances;
  return state.map((row) => {
    const index = discard.findIndex((card) => card.id === row.id);
    if (index < 0) return row;
    let count = row.refills;
    for (const refill of refills) {
      count += 1;
      const chance = chances[Math.min(count, chances.length) - 1] ?? 1;
      if (random() < chance) {
        const [joker] = discard.splice(index, 1);
        const cards = decks[refill.deckIndex].cards;
        cards.splice(Math.floor(random() * (cards.length + 1)), 0, joker);
        return { ...row, refills: 0 };
      }
    }
    return { ...row, refills: count };
  });
}

/**
 * ジョーカーの札を後から足す（効き方 `extraJoker` の取る）。`cards` の順に1枚ずつ `insertJokerAtStart` で山札のどれかの一番上以外へ入れ、
 * 状態に未定・回数 0 の行を足した新しい状態を返す。乱数は1枚ごとに2回。
 * @param {import('./piles.js').Deck[]} decks 山札（書き換わる）。
 * @param {import('./joker.js').JokerState} state 今のジョーカーの状態（書き換えない）。
 * @param {import('./card.js').Card[]} cards 足すジョーカーの札。
 * @param {() => number} random `[0, 1)` の値を返す乱数の関数。
 * @returns {import('./joker.js').JokerState} 行を足した新しい状態。
 */
export function addJokerCards(decks, state, cards, random) {
  for (const card of cards) insertJokerAtStart(decks, card, random);
  return withJokerCards(state, cards);
}

/**
 * ジョーカーの札を今ある場所から取り除く（DEBUG の「すべて外す」。効き方 `extraJoker` の外す。`fitSlotJokers`（2つ目の枠の札の出し入れ））。
 * 山札・捨て札は札を外し、列は外してその列の残りのジョーカーの数字を `rerankColumn` で求め直し、控えは枠を `null` にする。
 * 待っている札（`waitingJokers`）は、取り除く並びにある札を除く。
 * 控えのロック（`handLocks`）に取り除いた札の id があっても、`isLockedSlot` は枠の札の id で比べるので何も起きない（ロックは次の段階で外れる）。
 * @param {{ decks: import('./piles.js').Deck[], discard: import('./card.js').Card[], columns: import('./card.js').Card[][], hand: (import('./card.js').Card|null)[], waitingJokers?: import('./card.js').Card[] }} piles 各置き場（書き換わる）。
 * @param {import('./joker.js').JokerState} state 今のジョーカーの状態（書き換えない）。
 * @param {number[]} ids 取り除くジョーカーの札の id。
 * @param {import('./joker.js').JokerRankConfig} config 数字の上り下りの設定。
 * @returns {import('./joker.js').JokerState} 行を除いた新しい状態（列の残りの数字は求め直し済み）。
 */
export function removeJokerCards(piles, state, ids, config) {
  const gone = (card) => card !== null && ids.includes(card.id);
  for (const deck of piles.decks) deck.cards.splice(0, deck.cards.length, ...deck.cards.filter((card) => !gone(card)));
  piles.discard.splice(0, piles.discard.length, ...piles.discard.filter((card) => !gone(card)));
  for (let i = 0; i < piles.hand.length; i++) {
    if (gone(piles.hand[i])) piles.hand[i] = null;
  }
  if (piles.waitingJokers) piles.waitingJokers.splice(0, piles.waitingJokers.length, ...piles.waitingJokers.filter((card) => !gone(card)));
  let next = withoutJokerCards(state, ids);
  for (let c = 0; c < piles.columns.length; c++) {
    if (!piles.columns[c].some(gone)) continue;
    piles.columns[c] = piles.columns[c].filter((card) => !gone(card));
    next = rerankColumn(next, piles.columns[c], config);
  }
  return next;
}

/**
 * ジョーカーの札を、種とステージの番号から決まる位置（山札のどれかの一番上以外）へ入れる（2人目の英雄の札。`insertJokerAtStart` の範囲と同じ）。
 * 乱数を呼ばない。同じ種・同じステージ・同じ山札なら同じ位置（替え直しても・中断して再開しても同じ）。
 * 山札の番号は `seededIndex(seed, STREAM.heroJokerDeck, stageNumber, 山札の数)`、位置は
 * `1 + seededIndex(seed, STREAM.heroJokerSpot, stageNumber, その山札の枚数)`。
 * @param {import('./piles.js').Deck[]} decks 山札（選んだ1つに入り、書き換わる）。
 * @param {import('./card.js').Card} joker 入れるジョーカーの札。
 * @param {number} seed ゲームの種（整数）。
 * @param {number} stageNumber ステージの番号。
 * @returns {void}
 */
export function insertJokerAtSpot(decks, joker, seed, stageNumber) {
  const deck = decks[seededIndex(seed, STREAM.heroJokerDeck, stageNumber, decks.length)];
  const position = 1 + seededIndex(seed, STREAM.heroJokerSpot, stageNumber, deck.cards.length);
  deck.cards.splice(position, 0, joker);
}

/**
 * 英雄の枠 `slot` の札を、場（山札・捨て札・列・控え・待っている札）でちょうど `cards` にそろえる（2つ目の枠の札の出し入れ。乱数を呼ばない）。
 * 場にあってその枠で `cards` にない札は `removeJokerCards` で取り除く（列から抜いたら残りの数字を求め直し、控えなら枠を空にする）。
 * `cards` にあって場にない札は id の順に `insertJokerAtSpot` で入れ、`withJokerCards` で未定・回数 0 の行を足す。
 * ほかの枠の札は触らない。そろっていれば同じ `state` を返す。
 * @param {{ decks: import('./piles.js').Deck[], discard: import('./card.js').Card[], columns: import('./card.js').Card[][], hand: (import('./card.js').Card|null)[], waitingJokers?: import('./card.js').Card[] }} piles 各置き場（書き換わる）。
 * @param {import('./joker.js').JokerState} state 今のジョーカーの状態（書き換えない）。
 * @param {number} slot 英雄の枠の番号。
 * @param {import('./card.js').Card[]} cards その枠にあるべきジョーカーの札（呼ぶ側が `piles.js` の `jokerCardsOf` で作る）。
 * @param {number} seed ゲームの種（整数）。
 * @param {number} stageNumber ステージの番号。
 * @param {import('./joker.js').JokerRankConfig} config 数字の上り下りの設定。
 * @returns {import('./joker.js').JokerState} 新しいジョーカーの状態。
 */
export function fitSlotJokers(piles, state, slot, cards, seed, stageNumber, config) {
  const onField = [
    ...piles.decks.flatMap((deck) => deck.cards),
    ...piles.discard,
    ...piles.columns.flat(),
    ...piles.hand,
    ...(piles.waitingJokers ?? []),
  ].filter((card) => card !== null && isJoker(card) && heroSlotOf(card) === slot);
  const wantIds = cards.map((card) => card.id);
  const extraIds = onField.filter((card) => !wantIds.includes(card.id)).map((card) => card.id);
  const fieldIds = onField.map((card) => card.id);
  const missing = cards.filter((card) => !fieldIds.includes(card.id)).sort((a, b) => a.id - b.id);
  let next = state;
  if (extraIds.length > 0) next = removeJokerCards(piles, next, extraIds, config);
  if (missing.length === 0) return next;
  for (const card of missing) insertJokerAtSpot(piles.decks, card, seed, stageNumber);
  return withJokerCards(next, missing);
}

/**
 * DEBUG: ジョーカーを選んだ山札の一番上へ移す。状態の行の順（id の順）に、山札か捨て札にあって
 * 「選んだ山札の一番上」でない最初のジョーカーを選ぶ。山札にあれば今の位置から外して、捨て札にあれば外して
 * 一番上へ置きその札の回数を 0 に戻す。どれもなければ（列・控えにある・全部もう選んだ山札の一番上）`null`（何もしない）。
 * 2枚とも山札にあれば、押すたびに一番上の札が入れ替わる。待っている札（山札にも捨て札にもない）は、列・控えにある札と同じく飛ばす。
 * @param {import('./piles.js').Deck[]} decks 山札（書き換わる）。
 * @param {import('./card.js').Card[]} discard 捨て札（書き換わる）。
 * @param {import('./joker.js').JokerState} state ジョーカーの状態（書き換えない）。
 * @param {number} d 移す先の山札の番号。
 * @returns {import('./joker.js').JokerState|null} 新しい状態。何もしないなら `null`。
 */
export function moveJokerToDeckTop(decks, discard, state, d) {
  for (const row of state) {
    let found = false;
    for (let i = 0; i < decks.length && !found; i++) {
      const at = decks[i].cards.findIndex((card) => card.id === row.id);
      if (at < 0) continue;
      found = true;
      if (i === d && at === 0) break;
      const [joker] = decks[i].cards.splice(at, 1);
      decks[d].cards.unshift(joker);
      return state;
    }
    if (found) continue;
    const at = discard.findIndex((card) => card.id === row.id);
    if (at < 0) continue;
    const [joker] = discard.splice(at, 1);
    decks[d].cards.unshift(joker);
    return state.map((r) => (r.id === row.id ? { ...r, refills: 0 } : r));
  }
  return null;
}
