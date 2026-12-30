/**
 * 責務: 英雄と姿ごとの見た目（体の絵・玉の色）の表と、英雄の強さの数字の文字の色・縁取りを持ち、識別子から見た目を引く。
 * ルール層は import せず、識別子の文字列をキーにする。数字の配置と文字の大きさは `js/looks/battleStageLooks.js` の `heroPowerLabel`。import は `./spriteView.js` の `SPRITE_IDS` だけ。
 */

import { SPRITE_IDS } from './spriteView.js';

/**
 * 英雄1人の見た目。
 * @typedef {Object} HeroLook
 * @property {string} body 体の絵の識別子（`SPRITE_IDS` の値）
 * @property {string} orbColor 放つ演出の英雄の玉の色
 */

/**
 * 英雄の識別子か姿の識別子 → 見た目の凍結した表。値はどれも試遊で決め直す初期値。
 * キーは `RULES.heroes` のキーと、その姿（`HeroSpec.forms`）の識別子を合わせた集まりと一致させる（`js/rules/config.js` の先頭の「足すときに書き足す所（英雄の種類）」）。
 * @type {Readonly<Record<string, Readonly<HeroLook>>>}
 */
export const HERO_LOOKS = Object.freeze({
  newbie: Object.freeze({ body: SPRITE_IDS.newbie, orbColor: '#ffd84a' }),
  saint: Object.freeze({ body: SPRITE_IDS.saint, orbColor: '#bff4ff' }),
  berserker: Object.freeze({ body: SPRITE_IDS.berserker, orbColor: '#ff5a4a' }),
  merchant: Object.freeze({ body: SPRITE_IDS.merchant, orbColor: '#c9a03c' }),
  elf: Object.freeze({ body: SPRITE_IDS.elf, orbColor: '#5ccf6a' }),
  cavalry: Object.freeze({ body: SPRITE_IDS.cavalry, orbColor: '#ff9f43' }),
  paladin: Object.freeze({ body: SPRITE_IDS.paladin, orbColor: '#7fa8ff' }),
  warder: Object.freeze({ body: SPRITE_IDS.warder, orbColor: '#b48cff' }),
  foreman: Object.freeze({ body: SPRITE_IDS.foreman, orbColor: '#d9a066' }),
  prophet: Object.freeze({ body: SPRITE_IDS.prophet, orbColor: '#4fd1c5' }),
  martialArtist: Object.freeze({ body: SPRITE_IDS.martialArtist, orbColor: '#ff8fb1' }),
  general: Object.freeze({ body: SPRITE_IDS.general, orbColor: '#d6337c' }),
  enchanter: Object.freeze({ body: SPRITE_IDS.enchanter, orbColor: '#b6f03c' }),
  assassin: Object.freeze({ body: SPRITE_IDS.assassin, orbColor: '#5b6f9e' }),
  avenger: Object.freeze({ body: SPRITE_IDS.avenger, orbColor: '#a83232' }),
  alchemist: Object.freeze({ body: SPRITE_IDS.alchemist, orbColor: '#2b5cff' }),
  beastTamer: Object.freeze({ body: SPRITE_IDS.beastTamer, orbColor: '#9c5a2a' }),
  dwarf: Object.freeze({ body: SPRITE_IDS.dwarf, orbColor: '#a9b4bf' }),
  mercenary: Object.freeze({ body: SPRITE_IDS.mercenary, orbColor: '#7f9440' }),
  hunter: Object.freeze({ body: SPRITE_IDS.hunter, orbColor: '#2e8b57' }),
  trapper: Object.freeze({ body: SPRITE_IDS.trapper, orbColor: '#6b4fa0' }),
  brave: Object.freeze({ body: SPRITE_IDS.brave, orbColor: '#35d0ff' }),
  true_brave: Object.freeze({ body: SPRITE_IDS.brave, orbColor: '#fff6b0' }),
});

/**
 * 表にない識別子のときの見た目（初期値。試遊で決め直す）。
 * @type {Readonly<HeroLook>}
 */
export const DEFAULT_HERO_LOOK = Object.freeze({ body: SPRITE_IDS.soldier, orbColor: '#ffd84a' });

/**
 * 英雄の強さの数字の文字の色と縁取り（初期値。試遊で決め直す）。配置と大きさは持たない（`BATTLE_STAGE_LOOKS.heroPowerLabel`）。
 * @type {Readonly<{color: string, stroke: string, strokeWidth: number}>}
 */
export const HERO_POWER_LABEL = Object.freeze({ color: '#ffe680', stroke: '#222222', strokeWidth: 3 });

/**
 * 英雄の識別子か姿の識別子から見た目を引く。表になければ `DEFAULT_HERO_LOOK`。
 * @param {string} id 英雄の識別子か姿の識別子
 * @returns {Readonly<HeroLook>} 見た目
 */
export function heroLook(id) {
  return Object.prototype.hasOwnProperty.call(HERO_LOOKS, id) ? HERO_LOOKS[id] : DEFAULT_HERO_LOOK;
}
