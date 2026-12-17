/**
 * 責務: 戦闘の段の背景の行（BATTLE_STAGE_LOOKS.backdrops）を背景の識別子で引き、全部の背景に共通の、区画に収める倍率を求める。
 * 状態は変えず、ルール層は import しない（背景の識別子は呼ぶ側が game.backdropId() から渡す）。
 */

import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';
import { spriteFitScale } from './spriteView.js';

/**
 * 背景の識別子から、戦闘の段の背景の行を引く。
 * 識別子はルール層（`game.backdropId()`）の答えを受け取るだけで、ACT の番号や行の番号では分岐しない。
 * 表になければ Error にする（黙って別の背景で描かない。ACT の表の `backdrop_id` との食い違いは確かめのスクリプトが起動前に見つける）。
 * @param {string} backdropId 背景の識別子（`game.backdropId()`）
 * @returns {Readonly<import('../looks/battleStageLooks.js').BackdropLook>} 背景の行
 * @throws {Error} 識別子が表（`BATTLE_STAGE_LOOKS.backdrops`）のキーにないとき
 */
export function backdropOf(backdropId) {
  const rows = BATTLE_STAGE_LOOKS.backdrops;
  if (typeof backdropId !== 'string' || !Object.hasOwn(rows, backdropId)) {
    throw new Error(`backdropOf: 背景の識別子が表にありません: ${backdropId}`);
  }
  return rows[backdropId];
}

/**
 * 全部の背景に共通の、区画 rect に収める倍率を求める。
 * 城の位置は背景と同じ倍率で決める（`layout.js` の `createBattleLayout`）。背景は ACT で替わるが城は動かさないので、全部の背景が同じ範囲であることに頼る。ここで確かめる。比べるのは `spriteView.js` の `SPRITE_TABLE` に書いた範囲（`minX` など）で、絵そのものは見ない。
 * @param {{ x: number, y: number, w: number, h: number }} rect 背景を収める矩形
 * @returns {number} 倍率
 * @throws {Error} 表が空のとき、背景によって倍率が違う（`SPRITE_TABLE` に書いた範囲が違う）とき
 */
export function backdropFitScale(rect) {
  const rows = Object.values(BATTLE_STAGE_LOOKS.backdrops);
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
