/**
 * 責務: 戦闘の段の上の枠つきの表示（左上の人数の表示・右上の敵の予告）が共有する見た目の値（枠の塗り・角の丸み・数字のフォントと色）を凍結して持つ。
 * 何も import しない値の表だけで、組み立てる・描く関数は持たない。枠の高さ・絵の大きさ・余白などの配置の値は js/view/layout.js が持つ。この値をほかのファイルに書き写さない。
 */

/**
 * 枠つきの表示の共通の見た目。試遊で決め直す。
 * @type {Readonly<{
 *   fill: string,
 *   radius: number,
 *   font: string,
 *   color: string,
 * }>}
 * - fill: 枠の塗りの色
 * - radius: 枠の角の半径
 * - font: 数字の文字のフォント
 * - color: 数字の文字の色
 */
export const HUD_BOX_LOOKS = Object.freeze({
  fill: 'rgba(20, 24, 36, 0.6)',
  radius: 8,
  font: 'bold 20px sans-serif',
  color: '#ffffff',
});
