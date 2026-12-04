/**
 * 責務: スートごとの絵（スプライトの識別子）・色・カードの表の枠と、ゲージの絵・噛む先の絵の対応表を持ち、識別子から見た目を引く。
 * ルール層は import せず、識別子の文字列をキーにする。
 */

import { SPRITE_IDS } from './spriteView.js';

/**
 * スートの見た目。
 * @typedef {Object} SuitLook
 * @property {string|null} sprite スートを表すスプライトの識別子（`SPRITE_IDS` の値。未知のスートは null）
 * @property {string} color スートの色（CSS 色文字列）
 * @property {string} frame カードの表の枠のスプライトの識別子（`SPRITE_IDS` の値）
 */

/**
 * スートの識別子 → 見た目の対応表。
 * @type {Readonly<Object<string, SuitLook>>}
 */
export const SUIT_LOOKS = Object.freeze({
  sword: Object.freeze({ sprite: SPRITE_IDS.sword, color: '#d9534f', frame: SPRITE_IDS.cardFrontSword }),
  shield: Object.freeze({ sprite: SPRITE_IDS.shield, color: '#4a90d9', frame: SPRITE_IDS.cardFrontShield }),
  potion: Object.freeze({ sprite: SPRITE_IDS.hammer, color: '#4cae4c', frame: SPRITE_IDS.cardFrontHammer }),
  muscle: Object.freeze({ sprite: SPRITE_IDS.gold, color: '#e0a030', frame: SPRITE_IDS.cardFrontGold }),
});

/**
 * 未知のスートに使う既定の見た目（未知のスートは剣の枠で描く）。
 * @type {Readonly<SuitLook>}
 */
export const DEFAULT_SUIT_LOOK = Object.freeze({ sprite: null, color: '#888888', frame: SPRITE_IDS.cardFrontSword });

/**
 * ゲージの識別子 → スートの絵（スプライトの識別子）の対応表（攻撃・防御・修理のみ）。
 * @type {Readonly<Object<string, string>>}
 */
export const GAUGE_SPRITES = Object.freeze({
  attack: SPRITE_IDS.sword,
  defense: SPRITE_IDS.shield,
  heal: SPRITE_IDS.hammer,
});

/**
 * ゲージの識別子からスートの絵（スプライトの識別子）を返す。未知の識別子は null。
 * @param {string} gauge ゲージの識別子
 * @returns {string|null} スプライトの識別子
 */
export function gaugeSprite(gauge) {
  return Object.prototype.hasOwnProperty.call(GAUGE_SPRITES, gauge) ? GAUGE_SPRITES[gauge] : null;
}

/**
 * 噛む先の識別子 → 絵（スプライトの識別子）の対応表（ゲージ3種はスートの絵、`castle` は城の絵）。噛む先の識別子はルール層の `enemyHeads.js` の値で、ここでは文字列をキーにする。
 * @type {Readonly<Object<string, string>>}
 */
export const BITE_TARGET_SPRITES = Object.freeze({
  attack: SPRITE_IDS.sword,
  defense: SPRITE_IDS.shield,
  heal: SPRITE_IDS.hammer,
  castle: SPRITE_IDS.castle,
});

/**
 * 噛む先の識別子から絵（スプライトの識別子）を返す。表にない値は null。
 * @param {string} target 噛む先の識別子（ゲージの識別子か `'castle'`）
 * @returns {string|null} スプライトの識別子
 */
export function biteTargetSprite(target) {
  return Object.prototype.hasOwnProperty.call(BITE_TARGET_SPRITES, target) ? BITE_TARGET_SPRITES[target] : null;
}

/**
 * スートの識別子から見た目を返す。未知の識別子は既定の見た目を返す。
 * @param {string} suit スートの識別子
 * @returns {SuitLook} 見た目
 */
export function suitLook(suit) {
  return SUIT_LOOKS[suit] ?? DEFAULT_SUIT_LOOK;
}
