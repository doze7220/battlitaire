/** カードのデータ構造（ID・スート・数字・ジョーカーの印）と、その生成・ジョーカーの見分けを担う。 */

/**
 * カード。特殊な効果は今は持たないが、後からフィールドを足せるよう、配列やタプルではなくオブジェクトにしている。
 * @typedef {Object} Card
 * @property {number} id カードを一意に識別する通し番号。
 * @property {string|null} suit スートの識別子（`RULES.suits` のいずれか）。ジョーカーは `null`。
 * @property {number|null} rank カードの数字。ジョーカーは `null`（列での数字はゲームの状態 `jokerState.rank`）。
 * @property {true} [joker] ジョーカーだけが持つ印。ふつうの札はこのキーを持たない。
 */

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
 * @returns {Card} 作ったジョーカー。
 */
export function createJokerCard(id) {
  return { id, suit: null, rank: null, joker: true };
}

/**
 * ジョーカーの札か。ジョーカーの見分けはここだけで行う。
 * @param {Card} card 調べる札。
 * @returns {boolean} ジョーカーなら `true`。
 */
export function isJoker(card) {
  return card.joker === true;
}
