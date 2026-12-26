/**
 * 責務: 控えの英雄のうち、金貨の行き先を変えるどれが効くか（後から置いたほう）と、効いていない札を決める。
 * どれが効くかを決めるのはここだけ（傭兵団長の兵の分け方・弓兵への換算・画面は答えを読むだけ）。ルール層の純粋な計算で、乱数は呼ばず、引数は書き換えない。
 */

import { isJoker, heroSlotOf } from './card.js';
import { heroResidenceOf } from './heroes.js';

/**
 * 金貨の行き先を変える控えの英雄を見分ける、常駐の結果（`HeroResidence`）の値の名前。どれかの値があれば当てはまる（英雄の識別子では分けない）。
 * 次の英雄を足すときは、効き目の行（`heroes.js` の `HERO_EFFECTS`）と、この並びに1語を足す。
 * @type {ReadonlyArray<string>}
 */
export const COIN_ROLES = Object.freeze(['muster', 'enlist']);

/**
 * 効いている控えの英雄。
 * @typedef {Object} CoinHero
 * @property {number} slot 英雄の枠の番号。
 * @property {string} heroId 英雄の識別子。
 * @property {import('./heroes.js').HeroMuster|null} muster 束の金貨を兵に分ける値（持たなければ `null`）。
 * @property {import('./heroes.js').HeroEnlist|null} enlist 金貨を弓兵に換える値（持たなければ `null`）。
 */

/**
 * 控えの札1枚が、金貨の行き先を変える英雄の札なら、その英雄の値を求める。
 * @param {ReadonlyArray<import('./heroes.js').HeroState|null>} heroes 枠ごとの英雄の状態（空の枠は `null`）。
 * @param {import('./card.js').Card} card 控えにある札。
 * @param {import('./heroes.js').HeroConfig} config 設定。
 * @returns {CoinHero|null} その札の英雄の値（当てはまらなければ `null`）。
 */
function coinHeroOfCard(heroes, card, config) {
  if (!isJoker(card)) return null;
  const slot = /** @type {number} */ (heroSlotOf(card));
  const hero = heroes[slot] ?? null;
  if (hero === null) return null;
  const residence = heroResidenceOf(hero, ['hand'], config);
  if (residence === null || !COIN_ROLES.some((role) => (residence[role] ?? null) !== null)) return null;
  return { slot, heroId: hero.id, muster: residence.muster ?? null, enlist: residence.enlist ?? null };
}

/**
 * 効く控えの英雄を決める。最後に置いた、当てはまる札の英雄。
 * @param {ReadonlyArray<import('./heroes.js').HeroState|null>} heroes 枠ごとの英雄の状態（空の枠は `null`）。
 * @param {ReadonlyArray<import('./card.js').Card>} heldCards 控えにある札（置いた順。古い → 新しい。`hand.js` の `handInOrder`）。
 * @param {import('./heroes.js').HeroConfig} config 設定。
 * @returns {CoinHero|null} 効く英雄（いなければ `null`）。
 */
export function coinHeroOf(heroes, heldCards, config) {
  for (let i = heldCards.length - 1; i >= 0; i -= 1) {
    const found = coinHeroOfCard(heroes, heldCards[i], config);
    if (found !== null) return found;
  }
  return null;
}

/**
 * 効いていない札（当てはまる英雄の札のうち、枠が効く英雄の枠と違うもの）の id を求める。同じ英雄の札が2枚あれば、どちらも効いている札。
 * @param {ReadonlyArray<import('./heroes.js').HeroState|null>} heroes 枠ごとの英雄の状態（空の枠は `null`）。
 * @param {ReadonlyArray<import('./card.js').Card>} heldCards 控えにある札（置いた順。古い → 新しい）。
 * @param {import('./heroes.js').HeroConfig} config 設定。
 * @returns {number[]} 効いていない札の id（置いた順）。
 */
export function idleCoinCardIds(heroes, heldCards, config) {
  const active = coinHeroOf(heroes, heldCards, config);
  return heldCards
    .filter((card) => {
      const found = coinHeroOfCard(heroes, card, config);
      return found !== null && found.slot !== active?.slot;
    })
    .map((card) => card.id);
}
