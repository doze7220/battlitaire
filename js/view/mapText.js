/** 責務: 地図の画面に出す文字（ACT N・ボスまで あと N・城・英雄の枠）を持つ・作る。何も import しない。 */

/**
 * 地図の画面の固定の文字。
 * @type {Readonly<{ boss: string, bossNow: string, guide: string, changeHero: string, pickHero: string, emptyHero: string }>}
 */
export const MAP_TEXT = Object.freeze({
  boss: 'BOSS',
  bossNow: '次はボス！',
  guide: '進む先をえらぼう',
  changeHero: '替える',
  pickHero: '選ぶ',
  emptyHero: '英雄なし',
});

/**
 * ACT の題・見出しの文字。
 * @param {number} act ACT の番号（1 から）
 * @returns {string} 「ACT N」
 */
export function actTitleText(act) {
  return `ACT ${act}`;
}

/**
 * ボスまでのステージ数の文字。
 * @param {number} n ボスまでの数（1 以上）
 * @returns {string} 「ボスまで あと N」
 */
export function bossLeftText(n) {
  return `ボスまで あと ${n}`;
}

/**
 * 城の HP の文字。
 * @param {number} hp 今の HP
 * @param {number} maxHp 最大 HP
 * @returns {string} 「城 N / N」
 */
export function mapCastleText(hp, maxHp) {
  return `城 ${hp} / ${maxHp}`;
}
