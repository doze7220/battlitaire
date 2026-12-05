/**
 * 責務: タイトル画面に出す文字（ゲーム名・ボタン「再開」「はじめる」「遊び方」「設定」の文字、「再開」の下の ACT・STAGE・TURN の文字、3択の段階の ACT N / STAGE M・強化を選ぶ の文字）を作る。
 * 攻防・決着の文字は battleText.js に置き、ここには混ぜない。
 */

/**
 * タイトル画面の文字のまとめ。
 * @type {Readonly<{ gameName: string, resume: string, start: string, howTo: string, settings: string }>}
 */
export const TITLE_TEXT = Object.freeze({
  gameName: 'バトリティア',
  resume: '再開',
  start: 'はじめる',
  howTo: '遊び方',
  settings: '設定',
});

/**
 * 「再開」ボタンの下に出す、再開する場所の文字（例: `ACT 3 / STAGE 1・TURN 2`）。
 * 3択の段階なら `ACT 1 / STAGE 5・強化を選ぶ`（ステージは倒したステージ）。
 * @param {number} act ACT の番号（1 から。`actPlaceOf` の値）
 * @param {number} actStage ACT の中のステージの番号（1 から。`actPlaceOf` の値）
 * @param {number} battleTurn 戦闘のターン
 * @param {boolean} [choosing] 3択の段階か（既定 false）
 * @returns {string} 表示する文字
 */
export function resumePlaceText(act, actStage, battleTurn, choosing = false) {
  if (choosing) return `ACT ${act} / STAGE ${actStage}・強化を選ぶ`;
  return `ACT ${act} / STAGE ${actStage}・TURN ${battleTurn}`;
}
