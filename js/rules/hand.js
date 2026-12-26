/** 控え（コードの名前は `hand`）の枠の生成・枠を増やす／減らす操作、枠が空いているか・カードが入っているかの判定、札を置いた順番の並びの計算を担う。 */

/**
 * 控え。長さ = 枠の数。`null` は空いた枠。枠の数は設定値 `handSize`（初め）に、強化の「控えの枠」で取った分を足したもの（ゲームの状態 `game.hand` の長さ）。山札の一番上を入れ（使う行動の数は `upgradeBoosts.js` の `holdActionsOf`）、行動1つで置ける列に置く。放つ束・束の移し替えには入らない。
 * @typedef {(import('./card.js').Card|null)[]} Hand
 */

/**
 * すべての枠が空の控えを作る。
 * @param {number} size 枠の数。
 * @returns {Hand} 長さ `size` ですべて `null` の控え。
 */
export function createHand(size) {
  return Array.from({ length: size }, () => null);
}

/**
 * 後ろに空き枠を足した新しい控えを作る（元の控えは変えない）。
 * @param {Hand} hand 控え。
 * @param {number} count 足す枠の数。
 * @returns {Hand} 元の枠の後ろに `count` 個の空き枠（`null`）を足した新しい控え。
 */
export function growHand(hand, count) {
  return [...hand, ...createHand(count)];
}

/**
 * 控えを先頭の `size` 枠にした新しい控えを作り、外した枠にあった札を返す（元の控えは変えない）。
 * @param {Hand} hand 控え。
 * @param {number} size 残す枠の数（先頭から）。
 * @returns {{ hand: Hand, removed: import('./card.js').Card[] }} 先頭 `size` 枠の新しい控えと、外した枠にあった札（`null` は除く。枠の並びの順）。
 */
export function shrinkHand(hand, size) {
  return {
    hand: hand.slice(0, size),
    removed: hand.slice(size).filter((card) => card !== null),
  };
}

/**
 * 控えに札が入った後の、置いた順番の並びを作る（元の並びは変えない）。入った札の id を並びから除いてから、最後に足す。
 * 控えから札が減るときは並びを直さない（読むのは `handInOrder` だけで、控えにある札しか見ない）。
 * @param {ReadonlyArray<number>} order 札の id の並び（古い → 新しい）。
 * @param {ReadonlyArray<number>} enteredIds 控えに入った札の id（入った順）。
 * @returns {number[]} 新しい並び（古い → 新しい）。
 */
export function handOrderAfter(order, enteredIds) {
  return [...order.filter((id) => !enteredIds.includes(id)), ...enteredIds];
}

/**
 * 今の控えにある札を、置いた順に返す（控えも並びも変えない）。控えにない id は飛ばす。並びにない札は、枠の順で一番古い側に置く。
 * @param {ReadonlyArray<number>} order 札の id の並び（古い → 新しい）。
 * @param {Hand} hand 控え。
 * @returns {import('./card.js').Card[]} 控えにある札（古い → 新しい）。
 */
export function handInOrder(order, hand) {
  const cards = hand.filter((card) => card !== null);
  const unlisted = cards.filter((card) => !order.includes(card.id));
  const listed = order.map((id) => cards.find((card) => card.id === id)).filter((card) => card !== undefined);
  return [...unlisted, ...listed];
}

/**
 * 枠が範囲内で空いているか判定する。
 * @param {Hand} hand 控え。
 * @param {number} s 枠の番号。
 * @returns {boolean} 整数で範囲内かつ空いていれば `true`。
 */
export function isEmptySlot(hand, s) {
  return Number.isInteger(s) && s >= 0 && s < hand.length && hand[s] === null;
}

/**
 * 枠が範囲内でカードが入っているか判定する。
 * @param {Hand} hand 控え。
 * @param {number} s 枠の番号。
 * @returns {boolean} 整数で範囲内かつカードが入っていれば `true`。
 */
export function hasCardInSlot(hand, s) {
  return Number.isInteger(s) && s >= 0 && s < hand.length && hand[s] !== null;
}
