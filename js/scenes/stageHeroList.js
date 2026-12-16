/**
 * 責務: 始まりの場面から開く英雄画面を組み立て、選ばれたらルール層の替える操作を呼び、中断データを保存して画面を閉じる。シーンの補助。
 * 行の選べるか・休みはルール層（Game.heroRows）の答えを読むだけで、ここでは判断しない。タイトルの選び（記録の selected）には書かない。
 */
import { HeroListScene } from './HeroListScene.js';
import { recordedHeroRows } from './heroStore.js';
import { saveSuspend } from './suspendStore.js';

/**
 * 始まりの場面から開く英雄画面（`HeroListScene`）を作る（開くたびに新しい窓。積むのは呼ぶ側）。
 * 行は `game.heroRows(recordedHeroRows())`、ボタンは「選択」、暗くする条件は `!row.pickable`。
 * 押すと `game.changeHero(id, recordedHeroRows())` を呼び、替わったときだけ中断データを保存して画面を閉じる（替わらなければ開いたまま）。
 * `selectRecordedHero` は呼ばない（タイトルの選びに書かない）。
 * @param {Object} target 組み立てに必要なもの
 * @param {string} target.layer 窓を描くレイヤー名
 * @param {import('../rules/Game.js').Game} target.game ルール層のゲーム
 * @returns {HeroListScene} 新しい英雄画面のシーン
 */
export function createStageHeroList({ layer, game }) {
  /** @type {HeroListScene} */
  const scene = new HeroListScene({
    layer,
    rows: () => game.heroRows(recordedHeroRows()),
    buttonLabel: '選択',
    onPick: (id) => {
      if (!game.changeHero(id, recordedHeroRows())) return;
      saveSuspend(game);
      scene.close();
    },
    dimmed: (row) => !row.pickable,
  });
  return scene;
}
