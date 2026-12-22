/**
 * 放った札の行き先（英雄の行き先の表 `HERO_AFTERS`）と、武道家の控えに戻る抽選・戻った札を控えの空いた枠へ入れること・戻った札の控えでのロック（かける時点・選べない枠・外す時点の決まり）を決める。
 * 乱数は渡された関数だけを使う（ルール層。控え・捨て札の並びは書き換える）。戻る確率は `heroes.js` の `heroReturnChanceOf`、攻防の後に戻る待つ札は `jokerReturn.js` で引く。
 * 英雄の識別子で分岐しない（行き先の行を引く）。
 */
import { heroSpecOf, heroReturnChanceOf, heroCardIndexOf } from './heroes.js';
import { hasCardInSlot, isEmptySlot } from './hand.js';
import { waitingIndexOf } from './jokerReturn.js';

/**
 * 行き先の表（行き先の識別子＝`HeroSpec.after` → `{ backToHand }`）。
 * `discard`: ほかの札と一緒に捨て札へ行く（山札を作り直すときに `jokerDeck.js` の `returnJokers` の抽選で山札へ戻る）。
 * `hand`: 放った瞬間に、控えに空いた枠があれば `heroReturnChanceOf` の確率で控えの空いた枠へ戻り、ロックされる（外れ・空きなし・魅了は捨て札へ）。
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
 * 放った札を行き先へ送る（`Game.releaseColumn` が捨て札へ移す所で呼ぶ）。
 * 戻る札は `heroCardIndexOf` の1枚（その枠のジョーカーのうち束の下の札）。ほかのジョーカー（同じ枠の2枚目を含む）は捨て札へ行く。
 * 控えの空いた枠（空きが2つ以上なら番号の小さい＝左の枠）を先に決め、英雄の枠の順（1つ目の枠から）に、その枠の効き目を引く札があり、魅了でなく、控えに空いた枠があり、英雄の行き先の行が `backToHand` の枠だけ乱数を1回呼んで戻る抽選をする。
 * 1枚戻ったら残りの枠は抽選しない（乱数を呼ばない）。理由: 同じ英雄は2つの枠に入らず、今の英雄の表で控えに戻る行き先の英雄は武道家だけなので、1回の放つで控えに戻る札は1枚まで
 * （`returned`・`lock` は1つのまま。2人とも戻る英雄の表になったら、ここ・`ReleaseResult.returned`・`lock` を見直す）。英雄が1人だけのときは、乱数は戻る抽選の1回まで。
 * 当たればジョーカーを控えのその枠へ入れる。
 * `waits` が真なら、抽選の後に、戻った札を除いた中の待つ札を `jokerReturn.js` の `waitingIndexOf` で選んで返す（控えにも捨て札にも入れない。持つのは呼ぶ側。乱数は呼ばない）。
 * 戻った札と待つ札を除いた残りの札は捨て札へ入れる。
 * 武道家の札が戻る抽選・放った瞬間に控えへ入れる所はここだけ（控えに戻る確率は `heroes.js` の `heroReturnChanceOf`。山札へ戻る抽選は `jokerDeck.js`。攻防の後に控えへ戻る、すぐ戻るジョーカーは `jokerReturn.js`）。
 * ロックをかけるのは、ここが返す `lock` を `Game.handLocks`（札の id の並び）に足すときだけ。1回の放つで足すのは1枚までで、1ターンに複数の放つがあれば並びに足していく。
 * ロックを外すのは攻防の後の段階を抜けるとき（`Game.advancePhase`＝次のターンの始まり、`Game.beginUpgradeChoice`＝敵を倒した後の3択の始まり）だけで、
 * どちらも攻防の演出が終わる時点で、ターンの始まりと3択の段階の保存より前なので、その保存の時点の並びはいつも空。クリアの報酬の段階だけは攻防の計算の直後に保存するので残っていることがあるが、受け取った後は盤面で遊ばないので、どの段階でも中断データに入れない。
 * @param {import('./card.js').Card[]} cards 放った札（列の下から順。書き換えない）
 * @param {import('./hand.js').Hand} hand 控え（戻ったら書き換わる）
 * @param {import('./card.js').Card[]} discard 捨て札（書き換わる）
 * @param {ReadonlyArray<import('./heroes.js').HeroState|null>} heroes 枠ごとの英雄（添字＝英雄の枠の番号。空の枠は null）
 * @param {import('./heroes.js').HeroConfig} config 設定
 * @param {() => number} random 乱数の関数
 * @param {boolean} [toEnemy] 魅了で敵につくときは true（抽選しない）
 * @param {boolean} [waits] 放ったジョーカーを待たせてよいときは true（呼ぶ側が `jokerReturn.js` の `canWait` で求める）
 * @returns {{ returned: { cardIndex: number, slotIndex: number }|null, lock: number|null, waiting: import('./card.js').Card|null }} 戻った札の位置と枠（戻らなければ null）、ロックする札の id（戻らなければ null）、待つ札（なければ null）
 */
export function sendReleasedCards(cards, hand, discard, heroes, config, random, toEnemy = false, waits = false) {
  const slotIndex = hand.findIndex((_, s) => isEmptySlot(hand, s));
  let cardIndex = -1;
  for (let slot = 0; slot < heroes.length; slot += 1) {
    const hero = heroes[slot];
    if (hero === null) continue;
    const index = heroCardIndexOf(cards, slot);
    const back =
      index >= 0 &&
      !toEnemy &&
      slotIndex >= 0 &&
      afterOf(heroSpecOf(config, hero.id)).backToHand &&
      random() < heroReturnChanceOf(hero, config);
    if (back) {
      cardIndex = index;
      break;
    }
  }
  const waitIndex = waits ? waitingIndexOf(cards, cardIndex) : -1;
  const waiting = waitIndex >= 0 ? cards[waitIndex] : null;
  discard.push(...cards.filter((_, i) => i !== cardIndex && i !== waitIndex));
  if (cardIndex < 0) return { returned: null, lock: null, waiting };
  hand[slotIndex] = cards[cardIndex];
  return { returned: { cardIndex, slotIndex }, lock: cards[cardIndex].id, waiting };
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
