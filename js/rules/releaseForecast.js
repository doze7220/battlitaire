/**
 * 責務: 1つの列を今放ったときの、行き先のゲージごとの合計（放つボタンの上に出す値）を求める純関数。札の合計・英雄の数え・付け替えは `release.js`・`heroes.js` の答えを使い、ここでは足し合わせるだけ。
 * 乱数は呼ばず、状態は変えない。
 */

import { columnCardTotals } from './release.js';
import { releaseSlotHeroes } from './heroes.js';

/**
 * 放つ束の、ゲージごとの合計を求める。
 * 足すのは、札の右上に出ている数字（数字の札の合計と、兵として出る英雄の強さ）だけ。兵を出さない英雄は入らない。
 * 行き先の付け替え（`HeroReshape`）はゲージだけに効かせる。付け替えの上乗せ・英雄が束に足す量・本人の金貨・精鋭の上振れ・敵の仕組みで消える兵・控えの英雄による分け方は、札に出ていないので入れない。
 * @param {import('./card.js').Card[]} cards 列の札（下から順。書き換えない）
 * @param {ReadonlyArray<import('./heroes.js').HeroState|null>} heroes 枠ごとの英雄の状態（書き換えない）
 * @param {Object} config ルールの設定
 * @param {import('./release.js').ReleaseBoost} boost 強化の足し分（`releaseBoostOf` の値）
 * @param {ReadonlyArray<string|null>} linkSuits 枠ごとのつなぐスート（`heroLinkSuitsOf` の値）
 * @returns {Object<string, number>} ゲージの識別子 → 合計（放つ束にないゲージのキーは持たない。札がなければ空）
 */
export function releaseForecastOf(cards, heroes, config, boost, linkSuits) {
  /** @type {Object<string, number>} */
  const sums = {};
  if (cards.length === 0) return sums;
  const { troops, reshape } = releaseSlotHeroes(heroes, cards, config);
  columnCardTotals(cards, config, boost, linkSuits).forEach((total, i) => {
    if (total === null) return;
    const own = config.suitGauge[cards[i].suit];
    const gauge = reshape !== null && (reshape.from === null || reshape.from === own) ? reshape.gauge : own;
    sums[gauge] = (sums[gauge] ?? 0) + total.total;
  });
  for (const troop of troops) sums[troop.gauge] = (sums[troop.gauge] ?? 0) + troop.power;
  return sums;
}
