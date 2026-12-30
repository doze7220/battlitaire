/** 責務: 3択の札から選ぶ1枚を決めること（強化を取る順はこのファイルの `EFFECT_ORDER` だけが持つ）。 */

import { currentMaxHpOf } from '../../js/rules/castleHp.js';
import { upgradeSpecOf } from '../../js/rules/upgrades.js';

/**
 * 強化を取る順（効き方の識別子。先ほど優先）。順はここだけに書く。効き方（`upgradeEffects.js` の `UPGRADE_EFFECTS`）が増えたら、
 * ここに足す（足すまでは一番後ろとして扱い、`unknownEffectsOf` が名前を返す）。
 * @type {readonly string[]}
 */
export const EFFECT_ORDER = Object.freeze([
  'steadyActions',
  'cardAll',
  'comboBoost',
  'autoTroop',
  'castleShield',
  'cardSuit',
  'actionChance',
  'castleMaxHp',
  'victoryHeal',
  'eliteChance',
  'elitePower',
  'cardRank',
  'allSuitsBoost',
  'battleActions',
  'handSlot',
  'heroSlot',
  'extraJoker',
  'castleEndure',
  'freeHold',
  'columnSlot',
  'jokerReturn',
  'releaseAll',
  'ailmentGuard',
]);

/** 城の HP が今の最大のこの割合に満たなければ、修理を選ぶ */
const REPAIR_BELOW = 0.5;

/**
 * 効き方の順の番号（一覧にない効き方は一番後ろ）。
 * @param {string} effect 効き方の識別子
 * @returns {number} 番号（小さいほど優先）
 */
function orderOf(effect) {
  const index = EFFECT_ORDER.indexOf(effect);
  return index >= 0 ? index : EFFECT_ORDER.length;
}

/**
 * 今の3択の強化の札のうち、`EFFECT_ORDER` にない効き方の名前。3択の段階でなければ空。
 * @param {import('../../js/rules/Game.js').Game} game ゲーム（書き換えない）
 * @returns {string[]} 効き方の名前（重なりなし）
 */
export function unknownEffectsOf(game) {
  const effects = (game.upgradeOffer?.choices ?? []).map((choice) => upgradeSpecOf(game.config, choice.id).effect);
  return [...new Set(effects.filter((effect) => !EFFECT_ORDER.includes(effect)))];
}

/**
 * 3択の札を1枚選ぶ。修理の札があり城の HP が今の最大の半分に満たなければ修理。ほかは強化の札を
 * 「★の高い順（★のない道中の強化は同じ扱い）→ `EFFECT_ORDER` の順 → 札の上から」で選ぶ。強化の札がなければ修理。
 * @param {import('../../js/rules/Game.js').Game} game 3択の段階のゲーム（書き換えない）
 * @returns {number|'repair'} `Game.chooseUpgrade` に渡す値
 * @throws {Error} 札がないとき（3択の段階でない）
 */
export function pickUpgrade(game) {
  const cards = game.offerCards();
  if (cards.length === 0) throw new Error('pickUpgrade: 3択の札がありません');
  if (cards.includes('repair') && game.castle.hp < currentMaxHpOf(game.castle) * REPAIR_BELOW) return 'repair';
  const ranked = cards
    .filter((card) => card !== 'repair')
    .map((card) => {
      const { star, effect } = upgradeSpecOf(game.config, game.upgradeOffer.choices[card].id);
      return { card, star: star ?? 0, order: orderOf(effect) };
    });
  // 並べ替えは安定なので、★も順も同じなら札の上から
  ranked.sort((a, b) => b.star - a.star || a.order - b.order);
  return ranked.length > 0 ? ranked[0].card : 'repair';
}
