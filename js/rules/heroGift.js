/**
 * 責務: もらえる英雄の決まりの持ち主（ACT の段と記録の写しからの候補の決め方・抽選、もらう英雄の形の確かめ、その ACT の段に合うかの確かめ）。
 * 渡された設定と乱数だけを使う純粋関数（ルール層）。`upgradeOffer.js` は import しない（循環させない）。候補と抽選を決めるのはここだけ。
 */

import { HERO_RAISE_STEPS } from './heroRecord.js';

/**
 * もらう英雄（`HeroRaise` に英雄の識別子を足した形）。
 * @typedef {Object} HeroGift
 * @property {string} id 英雄の識別子（設定 `heroes` のキー）。
 * @property {'unlock'|'level'} raise 仲間になるのか、レベルが上がるのか。
 * @property {number} level 今のレベル。
 * @property {number} nextLevel もらった後のレベル。
 */

/**
 * 英雄が段の条件のどれかに合うか（★と、`onlyNew` なら解放になること）。
 * @param {ReadonlyArray<{star: number, onlyNew: boolean}>} step 段の条件の並び
 * @param {number} star 英雄の★
 * @param {'unlock'|'level'} raise もらうと解放か、レベル上げか
 * @returns {boolean} 合えば true
 */
function matchesStep(step, star, raise) {
  return step.some((entry) => entry.star === star && (!entry.onlyNew || raise === 'unlock'));
}

/**
 * もらう英雄を引く。ACT の段（`config.heroGifts`）を順に見て、候補がいる最初の段で同じ確率の1人を引く。
 * 候補は、レベルが上限でなく（`heroRaises` が null でない）、段の条件に合う英雄。上がる中身は `heroRaises` の値をそのまま使い、数え直さない。
 * 乱数は引くときに1回だけ呼び、どの段にも候補がいなければ呼ばない。
 * @param {{ heroes: Object<string, {star: number}>, heroGifts: ReadonlyArray<ReadonlyArray<ReadonlyArray<{star: number, onlyNew: boolean}>>> }} config ルールの設定
 * @param {import('./actPlace.js').ActPlace} place 今のステージの ACT の中の位置
 * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} heroRaises 英雄ごとの、もらったら記録がどう変わるか
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @returns {HeroGift|null} もらう英雄（出ないときは null）
 */
export function drawHeroGift(config, place, heroRaises, random) {
  for (const step of config.heroGifts[place.actIndex] ?? []) {
    const pool = Object.keys(config.heroes).filter((id) => {
      const raise = heroRaises[id] ?? null;
      return raise !== null && matchesStep(step, config.heroes[id].star, raise.raise);
    });
    if (pool.length === 0) continue;
    const id = pool[Math.floor(random() * pool.length)];
    return { id, ...heroRaises[id] };
  }
  return null;
}

/**
 * 値がもらう英雄の形か確かめる（例外を投げない）。
 * @param {unknown} value 確かめる値
 * @param {{ heroes: Object<string, {maxLevel: number}> }} config ルールの設定
 * @returns {boolean} 形が合えば true
 */
export function isHeroGift(value, config) {
  if (typeof value !== 'object' || value === null) return false;
  if (typeof value.id !== 'string' || !Object.hasOwn(config.heroes, value.id)) return false;
  if (typeof value.raise !== 'string' || !Object.hasOwn(HERO_RAISE_STEPS, value.raise)) return false;
  const max = config.heroes[value.id].maxLevel;
  if (!Number.isInteger(value.level) || value.level < 1 || value.level > max) return false;
  return value.nextLevel === value.level + HERO_RAISE_STEPS[value.raise] && value.nextLevel <= max;
}

/**
 * もらう英雄が、その ACT のどれかの段の条件に合うか（中断データの確かめ用）。
 * @param {{ heroes: Object<string, {star: number}>, heroGifts: ReadonlyArray<ReadonlyArray<ReadonlyArray<{star: number, onlyNew: boolean}>>> }} config ルールの設定
 * @param {import('./actPlace.js').ActPlace} place そのステージの ACT の中の位置
 * @param {HeroGift} gift `isHeroGift` を通った値
 * @returns {boolean} 合えば true
 */
export function heroGiftFitsAct(config, place, gift) {
  const { star } = config.heroes[gift.id];
  return (config.heroGifts[place.actIndex] ?? []).some((step) => matchesStep(step, star, gift.raise));
}
