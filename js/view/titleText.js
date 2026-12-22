/**
 * 責務: タイトル画面に出す文字（ゲーム名・ボタン「再開」「はじめる」「英雄」「遊び方」「設定」の文字、「再開」の下の ACT・STAGE・TURN の文字、3択の段階の ACT N / STAGE M・見出し（強化を選ぶ・ACT バフを選ぶ）の文字、クリアの報酬の段階の文字）を作る。
 * 攻防・決着の文字は battleText.js に置き、ここには混ぜない。
 */

import { CLEAR_REWARD_TEXT } from './heroText.js';
import { UPGRADE_HEADING_TEXTS } from './upgradeText.js';

/**
 * タイトル画面の文字のまとめ。
 * @type {Readonly<{ gameName: string, resume: string, start: string, heroes: string, howTo: string, settings: string }>}
 */
export const TITLE_TEXT = Object.freeze({
  gameName: 'バトリティア',
  resume: '再開',
  start: 'はじめる',
  heroes: '英雄',
  howTo: '遊び方',
  settings: '設定',
});

/**
 * 「再開」ボタンの下に出す、再開する場所の文字（例: `ACT 3 / STAGE 1・TURN 2`）。
 * 3択の段階なら `ACT 1 / STAGE 3・強化を選ぶ`・`ACT 1 / STAGE 5・ACT バフを選ぶ`（ステージは倒したステージ。後ろは表の種類の見出し `UPGRADE_HEADING_TEXTS`）。
 * クリアの報酬の段階なら `CLEAR_REWARD_TEXT.title`（「クリアの報酬」）だけで、ACT・STAGE は付けない。
 * @param {number} act ACT の番号（1 から。`actPlaceOf` の値）
 * @param {number} actStage ACT の中のステージの番号（1 から。`actPlaceOf` の値）
 * @param {number} battleTurn 戦闘のターン
 * @param {string|null} [offerKind] 3択の段階なら3択の表の種類（`'normal'`・`'actBuff'`）、そうでなければ null（既定 null）
 * @param {boolean} [reward] クリアの報酬の段階なら真（既定 false。真ならほかの引数は使わない）
 * @returns {string} 表示する文字
 */
export function resumePlaceText(act, actStage, battleTurn, offerKind = null, reward = false) {
  if (reward) return CLEAR_REWARD_TEXT.title;
  if (offerKind !== null) return `ACT ${act} / STAGE ${actStage}・${UPGRADE_HEADING_TEXTS[offerKind]}`;
  return `ACT ${act} / STAGE ${actStage}・TURN ${battleTurn}`;
}
