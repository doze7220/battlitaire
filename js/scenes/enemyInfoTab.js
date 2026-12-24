/**
 * 責務: メニューの「敵情報」タブ（MenuTab）を作り、今の敵の絵・強さの行・行動の説明の行をスクロールする領域に並べる（盤面だけ。読むだけで状態は変えない）。
 * 絵と行の文字は描くたびにゲームの状態から読む（DEBUG タブで敵を変えても開いたままの窓に出る）。
 */
import { MENU_LAYOUT } from '../view/menuLayout.js';
import { MenuPicture } from '../view/menuLook.js';
import { drawEnemyPortrait } from '../view/enemyPortrait.js';
import { MENU_TEXT } from '../view/menuText.js';
import { ENEMY_STATUS_ROWS, enemyStatusLines, enemyGuideLines, enemyGuideLineCapacity } from '../view/enemyInfoText.js';
import { enemyStatusOf } from '../rules/enemyStatus.js';

/**
 * 「敵情報」タブに、スクロールする領域と絵・強さの行・説明の行を足す。
 * 強さの行の数は ENEMY_STATUS_ROWS、説明の行の数は enemyGuideLineCapacity()（部品は消せないので最大の数だけ足す）。
 * 行の文字は描くたびに読み、加算・倍率・HP を数え直さない。
 * 絵は最初の部品。今の敵の種類を読むのは read だけで、印の描く関数は結びつけた typeId・battleLayout・定数と渡された矩形だけを使い、game を読まない。
 * @param {import('../rules/Game.js').Game} game 盤面のゲーム（読むだけ）
 * @param {import('../view/layout.js').BattleLayout} battleLayout 盤面の攻防の配置（敵の絵の配置）
 * @param {object} tab addTabs が返したタブのオブジェクト
 * @returns {void}
 */
function buildEnemyInfoTab(game, battleLayout, tab) {
  const area = tab.addScroll(MENU_LAYOUT.enemyInfoArea);
  /**
   * 敵の種類に結びつけた絵の印を作る（作った印は取っておかない）。
   * @param {string} typeId 敵の種類の識別子
   * @returns {MenuPicture} 矩形に敵の絵を描く印
   */
  const portraitFor = (typeId) =>
    new MenuPicture((ctx, rect) => {
      ctx.save();
      drawEnemyPortrait(ctx, battleLayout, typeId, rect, MENU_LAYOUT.enemyPortraitHorde);
      ctx.restore();
    });
  area.addValue({ ...MENU_LAYOUT.enemyPortrait, label: '', read: () => portraitFor(game.enemy.typeId), format: () => '' });
  const status = MENU_LAYOUT.enemyStatusLine;
  const guide = MENU_LAYOUT.enemyGuideLine;
  for (let i = 0; i < ENEMY_STATUS_ROWS; i++) {
    area.addValue({
      x: 0,
      y: status.top + status.pitch * i,
      width: status.width,
      height: status.height,
      label: () => enemyStatusLines(enemyStatusOf(game))[i] ?? '',
      read: () => '',
    });
  }
  const guideTop = status.top + status.pitch * ENEMY_STATUS_ROWS + guide.gap;
  const guideCount = enemyGuideLineCapacity();
  for (let i = 0; i < guideCount; i++) {
    area.addValue({
      x: 0,
      y: guideTop + guide.pitch * i,
      width: guide.width,
      height: guide.height,
      label: () => enemyGuideLines(game.enemy.typeId, enemyStatusOf(game).learned)[i] ?? '',
      read: () => '',
    });
  }
}

/**
 * 「敵情報」タブを作る。
 * @param {import('../rules/Game.js').Game} game 盤面のゲーム（行の文字を描くたびに読む）
 * @param {import('../view/layout.js').BattleLayout} battleLayout 盤面の攻防の配置（敵の絵を描くのに使う）
 * @returns {import('./MenuScene.js').MenuTab} 「敵情報」タブ（名前と build）
 */
export function createEnemyInfoTab(game, battleLayout) {
  return { label: MENU_TEXT.tabs.enemyInfo, build: (tab) => buildEnemyInfoTab(game, battleLayout, tab) };
}
