/**
 * 責務: 攻防の後に、強さが次の姿に届いた英雄の姿を決め、変わったこと（`HeroChange`）を作る純粋な計算。
 * 乱数・保存・画面に触れない。姿と強さは `heroes.js`・`heroForms.js` の答えを使い、数え直さない。英雄の識別子で分岐しない。
 */

import { heroSlotOf } from './card.js';
import { jokerHeroOf } from './heroes.js';
import { settledHero } from './heroForms.js';
import { jokerCardOf } from './piles.js';

/**
 * 姿が変わったこと1件（`BattleResult.heroChanges` の1つ）。
 * @typedef {Object} HeroChange
 * @property {number} slot 変わった英雄の枠の番号。
 * @property {import('./heroes.js').JokerHero} from 変わる前の値。
 * @property {import('./heroes.js').JokerHero} to 変わった後の値。
 * @property {import('./card.js').Card[]} cards 攻防の後まで待っているその枠の札（放った順。なければ空）。
 * @property {import('./card.js').Card|null} guest `cards` が空のとき（魅了で伸びた）だけの、中央に出す見本の札。ほかは `null`。見せるだけで、待つ札にも捨て札にも入れない。
 */

/**
 * 変わる前の印（`changing`）を持つ英雄の姿を決める。呼ぶのは `Game.resolveBattle` の最後の1回だけで、待っている札の行き先を決める前に呼ぶ。引数は書き換えない。
 * @param {ReadonlyArray<import('./heroes.js').HeroState|null>} heroes 枠ごとの英雄。
 * @param {readonly import('./card.js').Card[]} waiting 攻防の後まで待っている札（放った順。`Game.waitingJokers`）。
 * @param {import('./heroes.js').HeroConfig & { suits: readonly string[], minRank: number, maxRank: number }} config 設定。
 * @returns {{ heroes: (import('./heroes.js').HeroState|null)[], changes: HeroChange[] }} 印を戻した枠ごとの英雄と、変わったことの並び（枠の順）。変わる英雄がいなければ `heroes` は渡された並びそのもので、`changes` は空。
 */
export function settleHeroForms(heroes, waiting, config) {
  /** @type {HeroChange[]} */
  const changes = [];
  const settled = heroes.map((hero, slot) => {
    if (hero === null || !hero.changing) return hero;
    const next = settledHero(hero);
    const cards = waiting.filter((card) => heroSlotOf(card) === slot);
    changes.push({
      slot,
      from: jokerHeroOf(hero, config),
      to: jokerHeroOf(next, config),
      cards,
      guest: cards.length === 0 ? jokerCardOf(config, slot, 0) : null,
    });
    return next;
  });
  return { heroes: changes.length === 0 ? /** @type {(import('./heroes.js').HeroState|null)[]} */ (heroes) : settled, changes };
}
