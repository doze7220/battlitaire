/**
 * 始まりの場面に出す文字（ACT N・つなぎ・BOSS・ボスまで あと N・英雄を替える・英雄を選ぶ・英雄なし・タップで開始）を作る。
 * 何も import しない。
 */

/**
 * 始まりの場面の固定の文字。
 * @type {Readonly<{ arrow: string, ellipsis: string, boss: string, hint: string, changeHero: string, pickHero: string, emptyHero: string }>}
 */
export const LINEUP_INTRO_TEXT = Object.freeze({
  arrow: '→',
  ellipsis: '…',
  boss: 'BOSS',
  hint: 'タップで開始',
  changeHero: '英雄を替える',
  pickHero: '英雄を選ぶ',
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
