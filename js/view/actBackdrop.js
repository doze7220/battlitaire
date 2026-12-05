/**
 * 責務: 戦闘の段の背景の行（BATTLE_STAGE_LOOKS.backdrops）を ACT の表の行の番号で引き（表より先の ACT は最後の行）、全部の背景に共通の、区画に収める倍率を求める。
 * 状態は変えず、ルール層は import しない（ACT の行の番号は呼ぶ側が game.actPlace() から渡す）。
 */

import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';
import { spriteFitScale } from './spriteView.js';

/**
 * ACT の表の行の番号から、戦闘の段の背景の行を引く。
 * ACT の区切りはルール層（`actPlace.js`）の答え `actIndex` を受け取るだけで数え直さない。ACT の番号で分岐しない。
 * 表より先の ACT は最後の行（ACT を足して表を書き足し忘れたときも描画は止めない。書き足す所は `js/rules/config.js` の先頭の「足すときに書き足す所（ACT）」）。
 * @param {number} actIndex ACT の表の行の番号（0 から。`game.actPlace().actIndex`）
 * @returns {Readonly<import('../looks/battleStageLooks.js').BackdropLook>} 背景の行
 * @throws {Error} actIndex が 0 以上の整数でないとき、表が空のとき
 */
export function backdropOf(actIndex) {
  if (!Number.isInteger(actIndex) || actIndex < 0) {
    throw new Error(`backdropOf: actIndex は 0 以上の整数でなければならない: ${actIndex}`);
  }
  const rows = BATTLE_STAGE_LOOKS.backdrops;
  if (rows.length === 0) {
    throw new Error('backdropOf: backdrops が空');
  }
  return rows[Math.min(actIndex, rows.length - 1)];
}

/**
 * 全部の背景に共通の、区画 rect に収める倍率を求める。
 * 城の位置は背景と同じ倍率で決める（`layout.js` の `createBattleLayout`）。背景は ACT で替わるが城は動かさないので、全部の背景が同じ範囲であることに頼る。ここで確かめる。
 * @param {{ x: number, y: number, w: number, h: number }} rect 背景を収める矩形
 * @returns {number} 倍率
 * @throws {Error} 表が空のとき、背景によって倍率が違う（絵の範囲が違う）とき
 */
export function backdropFitScale(rect) {
  const rows = BATTLE_STAGE_LOOKS.backdrops;
  if (rows.length === 0) {
    throw new Error('backdropFitScale: backdrops が空');
  }
  const first = spriteFitScale(rows[0].sprite, rect);
  for (const row of rows) {
    if (spriteFitScale(row.sprite, rect) !== first) {
      throw new Error(`backdropFitScale: 背景の絵の範囲が違う: ${row.sprite}`);
    }
  }
  return first;
}
