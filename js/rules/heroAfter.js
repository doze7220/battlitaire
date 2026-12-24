/**
 * 放った後の行き先の表（`HERO_AFTERS`）・放った札のうちどれを待たせるか・控えに戻る抽選と、控えのロックの判定を持つ。
 * 乱数は渡された関数だけを使う（ルール層。捨て札の並びは書き換える）。戻る確率は `heroes.js` の `heroReturnChanceOf`、待つ札の行き先は `jokerReturn.js` が決める。
 * 英雄の識別子で分岐しない（行き先の行を引く）。
 */
import { heroSpecOf, heroReturnChanceOf } from './heroes.js';
import { hasCardInSlot } from './hand.js';
import { isJoker } from './card.js';

/**
 * 行き先の表（行き先の識別子＝`HeroSpec.after` → `{ backToHand }`）。放った札はどの行き先でも攻防の後まで待つ（魅了で敵についた束は待たずに捨て札へ入る）。
 * `discard`: 捨て札へ行く（山札を作り直すときに `jokerDeck.js` の `returnJokers` の抽選で山札へ戻る）。
 * `hand`: 攻防の後に、控えに空いた枠があれば `heroReturnChanceOf` の確率で控えに戻る（外れ・空きなしは捨て札へ）。
 * 行き先を足すときはここへ1行（`config.js` の先頭の「足すときに書き足す所（英雄の種類）」）。
 * @type {Readonly<Object<string, Readonly<{ backToHand: boolean }>>>}
 */
export const HERO_AFTERS = Object.freeze({
  discard: Object.freeze({ backToHand: false }),
  hand: Object.freeze({ backToHand: true }),
});

/**
 * 英雄の種類の行から、行き先の表の行を引く。
 * @param {{ after: string }} spec 英雄の種類の行（`HeroSpec`）。
 * @returns {Readonly<{ backToHand: boolean }>} 行き先の行。
 * @throws {Error} 表にない行き先のとき。
 */
function afterOf(spec) {
  if (!Object.hasOwn(HERO_AFTERS, spec.after)) {
    throw new Error(`heroAfter: 知らない行き先 ${spec.after}`);
  }
  return HERO_AFTERS[spec.after];
}

/**
 * 控えに戻る抽選。英雄の行き先の行が `backToHand` のときだけ乱数を1回呼ぶ（空き枠があるかは呼ぶ側が確かめる）。
 * @param {import('./heroes.js').HeroState} hero 札の英雄の状態
 * @param {import('./heroes.js').HeroConfig} config 設定
 * @param {() => number} random 乱数の関数
 * @returns {boolean} 控えに戻るなら true
 */
export function drawsBackToHand(hero, config, random) {
  return afterOf(heroSpecOf(config, hero.id)).backToHand && random() < heroReturnChanceOf(hero, config);
}

/**
 * 放った札を行き先へ送る（`Game.releaseColumn` が呼ぶ）。
 * ジョーカー（`isJoker`）は枚数を問わず全部待たせ（控えにも捨て札にも入れない。持つのは呼ぶ側）、ほかの札を束の下から順に捨て札へ入れる。
 * 魅了なら全部を捨て札へ入れる。控えには触れず、乱数は呼ばない。
 * @param {import('./card.js').Card[]} cards 放った札（列の下から順。書き換えない）
 * @param {import('./card.js').Card[]} discard 捨て札（書き換わる）
 * @param {boolean} toEnemy 魅了で敵につくときは true
 * @returns {number[]} 待つ札の位置（束の下から順。魅了では空）
 */
export function sendReleasedCards(cards, discard, toEnemy) {
  const waiting = [];
  cards.forEach((card, i) => {
    if (!toEnemy && isJoker(card)) waiting.push(i);
    else discard.push(card);
  });
  return waiting;
}

/**
 * 控えの枠の札がロックされた札か（ロックの判定はここだけ。`Game.canSelectHandSlot` が呼ぶ）。ロックは札の id で持つので、枠の数が変わってもずれない。
 * @param {import('./hand.js').Hand} hand 控え
 * @param {ReadonlyArray<number>} locks ロックされた札の id の並び（`Game.handLocks`。なければ空）
 * @param {number} s 枠の番号
 * @returns {boolean} その枠の札がロックされた札なら true
 */
export function isLockedSlot(hand, locks, s) {
  return hasCardInSlot(hand, s) && locks.includes(hand[s].id);
}

/**
 * ロックされた枠の番号の並び（画面が暗く描く。`Game.lockedHandSlots` が呼ぶ）。
 * @param {import('./hand.js').Hand} hand 控え
 * @param {ReadonlyArray<number>} locks ロックされた札の id の並び（`Game.handLocks`。なければ空）
 * @returns {number[]} ロックされた枠の番号（小さい順）
 */
export function lockedSlotsOf(hand, locks) {
  return hand.map((_, s) => s).filter((s) => isLockedSlot(hand, locks, s));
}
