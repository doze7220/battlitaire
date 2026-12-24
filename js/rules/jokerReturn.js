/**
 * 攻防の後まで待つ札の行き先（どの順で・どこへ・すぐ戻るジョーカーの残りの回数）を決める。
 * 乱数は渡された関数だけを使う（ルール層。控え・捨て札の並びは書き換える）。行き先を決めるのはここだけ。
 */
import { heroSlotOf } from './card.js';
import { isEmptySlot } from './hand.js';
import { drawsBackToHand } from './heroAfter.js';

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
 * 待っている札の行き先。
 * @typedef {Object} WaitingMove
 * @property {import('./card.js').Card} card 札。
 * @property {number|null} slotIndex 入った控えの枠の番号（`null` は捨て札）。
 */

/**
 * 待っている札の行き先を決めて動かす。空いた枠は番号の小さい（左の）枠から使う。順は次のとおり。
 * 1. 放った順に全部の札を見て、控えに空き枠があるときだけ、自分の抽選（`heroAfter.js` の `drawsBackToHand`）をする。空きがなければ乱数を呼ばない。
 * 2. 残った札のうち放った順で最初の1枚だけ、`returnsLeft` が 1 以上で空き枠があれば控えへ入れる（すぐ戻るジョーカー）。
 * 3. 残りを放った順に捨て札の後ろへ入れる。
 * 札の英雄は、呼んだ時点の枠の英雄で引く（空の枠なら抽選しない）。
 * 回数の数えと待っている札を空にするのは呼ぶ側が行う。
 * @param {import('./card.js').Card[]} waiting 待っている札（放った順。書き換えない）。
 * @param {import('./hand.js').Hand} hand 控え（戻ったら書き換わる）。
 * @param {import('./card.js').Card[]} discard 捨て札（書き換わる）。
 * @param {ReadonlyArray<import('./heroes.js').HeroState|null>} heroes 枠ごとの英雄（添字＝英雄の枠の番号。空の枠は null）。
 * @param {import('./heroes.js').HeroConfig} config 設定。
 * @param {number} returnsLeft すぐ戻るジョーカーの残りの回数（`returnsLeftOf` の値）。
 * @param {() => number} random 乱数の関数。
 * @returns {{ moves: WaitingMove[], usedReturn: boolean }} 待っていた札全部の行き先（放った順）と、すぐ戻るジョーカーを使ったか。
 */
export function settleWaiting(waiting, hand, discard, heroes, config, returnsLeft, random) {
  const emptySlot = () => hand.findIndex((_, s) => isEmptySlot(hand, s));
  /** @type {WaitingMove[]} */
  const moves = waiting.map((card) => ({ card, slotIndex: null }));
  const enter = (move, slotIndex) => {
    hand[slotIndex] = move.card;
    move.slotIndex = slotIndex;
  };
  for (const move of moves) {
    const slotIndex = emptySlot();
    if (slotIndex < 0) break;
    const hero = heroes[heroSlotOf(move.card)] ?? null;
    if (hero !== null && drawsBackToHand(hero, config, random)) enter(move, slotIndex);
  }
  let usedReturn = false;
  const rest = moves.find((move) => move.slotIndex === null);
  const slotIndex = emptySlot();
  if (rest !== undefined && returnsLeft > 0 && slotIndex >= 0) {
    enter(rest, slotIndex);
    usedReturn = true;
  }
  discard.push(...moves.filter((move) => move.slotIndex === null).map((move) => move.card));
  return { moves, usedReturn };
}
