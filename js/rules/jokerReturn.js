/**
 * すぐ戻るジョーカーの決まり（残りの回数・放ったジョーカーを待たせてよいか・どの札が待つか・攻防の後にどこへ戻るか）を決める。
 * 乱数は呼ばない（ルール層。控え・捨て札の並びは書き換える）。待つ札と戻り先を決めるのはここだけ。
 */
import { isJoker } from './card.js';
import { isEmptySlot } from './hand.js';

/**
 * この戦闘で残っている、控えに戻る回数。
 * @param {number} limit 1戦闘に戻れる回数。
 * @param {number} used この戦闘で使った回数。
 * @returns {number} 残りの回数（0 より小さくしない）。
 */
export function returnsLeftOf(limit, used) {
  return Math.max(0, limit - used);
}

/**
 * 放った束のジョーカーを待たせてよいか。残りがあり、ほかに待っている札がなく、魅了でないときだけ待たせる。
 * @param {number} left 残りの回数（`returnsLeftOf` の値）。
 * @param {import('./card.js').Card|null} waiting 今待っている札。
 * @param {boolean} toEnemy 魅了で敵につくときは true。
 * @returns {boolean} 待たせてよければ `true`。
 */
export function canWait(left, waiting, toEnemy) {
  return left > 0 && waiting === null && !toEnemy;
}

/**
 * 放った札のうち、待つ札の位置。控えに戻った札を除いた、一番下に近いジョーカー（英雄の枠・識別子では分けない）。
 * どれが待つかを決めるのはここだけ（`heroAfter.js` の `sendReleasedCards` が呼ぶ）。
 * @param {import('./card.js').Card[]} cards 放った札（列の下から順。書き換えない）。
 * @param {number} returnedIndex 放った瞬間に控えに戻った札の位置（なければ -1）。
 * @returns {number} 待つ札の位置。ジョーカーがなければ -1。
 */
export function waitingIndexOf(cards, returnedIndex) {
  return cards.findIndex((card, i) => i !== returnedIndex && isJoker(card));
}

/**
 * 待っている札の行き先を決めて動かす。控えに空いた枠があれば番号の小さい（左の）枠へ入れ、なければ捨て札の後ろへ入れる。
 * 戻り先を決めるのはここだけ。回数の数えと待っている札を `null` にするのは呼ぶ側が行う。
 * @param {import('./card.js').Card|null} waiting 待っている札（なければ何もしない）。
 * @param {import('./hand.js').Hand} hand 控え（戻ったら書き換わる）。
 * @param {import('./card.js').Card[]} discard 捨て札（空きがなければ書き換わる）。
 * @returns {{ card: import('./card.js').Card, slotIndex: number }|null} 控えに戻った札と枠の番号。戻らなければ `null`。
 */
export function settleWaiting(waiting, hand, discard) {
  if (waiting === null) return null;
  const slotIndex = hand.findIndex((_, s) => isEmptySlot(hand, s));
  if (slotIndex < 0) {
    discard.push(waiting);
    return null;
  }
  hand[slotIndex] = waiting;
  return { card: waiting, slotIndex };
}

/**
 * 待っている札を控えに戻さず捨て札の後ろへ移す（DEBUG の「すべて外す」）。`null` にするのは呼ぶ側が行う。
 * @param {import('./card.js').Card|null} waiting 待っている札（なければ何もしない）。
 * @param {import('./card.js').Card[]} discard 捨て札（書き換わる）。
 * @returns {void}
 */
export function dropWaiting(waiting, discard) {
  if (waiting !== null) discard.push(waiting);
}
