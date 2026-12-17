/** カードのデータ構造（ID・スート・数字・ジョーカーの印・ジョーカーの英雄の枠）と、その生成・ジョーカーの見分けを担う。 */

/**
 * カード。特殊な効果は今は持たないが、後からフィールドを足せるよう、配列やタプルではなくオブジェクトにしている。
 * @typedef {Object} Card
 * @property {number} id カードを一意に識別する通し番号。
 * @property {string|null} suit スートの識別子（`RULES.suits` のいずれか）。ジョーカーは `null`。
 * @property {number|null} rank カードの数字。ジョーカーは `null`（列での数字はジョーカーの状態の札ごとの `rank`（`joker.js`））。
 * @property {true} [joker] ジョーカーだけが持つ印。ふつうの札はこのキーを持たない。
 * @property {number} [heroSlot] どの英雄の枠の札か（0 以上の整数）。ジョーカーだけが持つ。ふつうの札はこのキーを持たない。読むのは `heroSlotOf` だけ。
 */

/**
 * 選んでいる英雄の枠の番号（今の枠はこの1つだけ。後の作業で2人目の枠の番号を足す）。
 * @type {number}
 */
export const LEAD_HERO_SLOT = 0;

/**
 * カードを1枚作る。
 * @param {number} id カードの通し番号。
 * @param {string} suit スートの識別子。
 * @param {number} rank カードの数字。
 * @returns {Card} 作ったカード。
 */
export function createCard(id, suit, rank) {
  return { id, suit, rank };
}

/**
 * ジョーカーの札を1枚作る。スートも数字も持たない。
 * @param {number} id カードの通し番号。
 * @param {number} heroSlot どの英雄の枠の札か（0 以上の整数）。
 * @returns {Card} 作ったジョーカー。
 */
export function createJokerCard(id, heroSlot) {
  return { id, suit: null, rank: null, joker: true, heroSlot };
}

/**
 * ジョーカーの札の英雄の枠の番号。札の枠を読むのはこれだけ（`card.heroSlot` を直接読まない）。
 * @param {Card} card 調べる札。
 * @returns {number|null} ジョーカーなら枠の番号。ジョーカーでなければ `null`。
 */
export function heroSlotOf(card) {
  return isJoker(card) ? /** @type {number} */ (card.heroSlot) : null;
}

/**
 * ジョーカーの札か。ジョーカーの見分けはここだけで行う。
 * @param {Card} card 調べる札。
 * @returns {boolean} ジョーカーなら `true`。
 */
export function isJoker(card) {
  return card.joker === true;
}
