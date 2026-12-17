/**
 * 責務: 始まりの場面から開く英雄画面を組み立て、開いた枠の英雄を替える・空にする操作をルール層に呼び、中断データを保存して画面を閉じる。シーンの補助。
 * 行の選べるか・休み・空にしてよいかはルール層（Game.heroRows・Game.canClearHero）の答えを読むだけで、ここでは判断しない。タイトルの選び（記録の selected）には書かない。
 */
import { HeroListScene } from './HeroListScene.js';
import { recordedHeroRows } from './heroStore.js';
import { saveSuspend } from './suspendStore.js';
import { heroOtherSlotLabel, HERO_LIST_TEXT } from '../view/heroText.js';

/**
 * 始まりの場面から開く英雄画面（`HeroListScene`）を作る（開くたびに新しい窓。積むのは呼ぶ側）。
 * 行は `game.heroRows(recordedHeroRows(), slot)`、ボタンは「選択」、暗くする条件は `!row.pickable`（ほかの枠の英雄も暗くなる）。
 * 最初に説明に出す英雄は開いた枠の英雄（空の枠なら省略と同じ）。選ばれている印は、開いた枠の英雄なら「選択中」、ほかの枠の英雄なら `heroOtherSlotLabel(row.slot)`。
 * 押すと `game.changeHero(slot, id, recordedHeroRows())` を呼び、替わったときだけ中断データを保存して画面を閉じる（替わらなければ開いたまま）。
 * 「外す」ボタンは `game.canClearHero(slot)` が真のときだけ渡す（押すと `game.changeHero(slot, null, recordedHeroRows())`。替わったときだけ保存して閉じる）。
 * `selectRecordedHero` は呼ばない（タイトルの選びに書かない）。
 * @param {Object} target 組み立てに必要なもの
 * @param {string} target.layer 窓を描くレイヤー名
 * @param {import('../rules/Game.js').Game} target.game ルール層のゲーム
 * @param {number} target.slot 開いた英雄の枠の番号（始まりの場面が押された枠）
 * @returns {HeroListScene} 新しい英雄画面のシーン
 */
export function createStageHeroList({ layer, game, slot }) {
  /**
   * 枠を替える・空にする操作を呼び、替わったときだけ保存して閉じる。
   * @param {string | null} id 選ぶ英雄の識別子（null は空にする）
   * @returns {void}
   */
  const change = (id) => {
    if (!game.changeHero(slot, id, recordedHeroRows())) return;
    saveSuspend(game);
    scene.close();
  };
  /** @type {HeroListScene} */
  const scene = new HeroListScene({
    layer,
    rows: () => game.heroRows(recordedHeroRows(), slot),
    buttonLabel: '選択',
    onPick: (id) => change(id),
    dimmed: (row) => !row.pickable,
    initialId: game.heroOfSlot(slot)?.id ?? null,
    selectedLabel: (row) =>
      row.slot === slot
        ? { badge: HERO_LIST_TEXT.selected, button: HERO_LIST_TEXT.selected }
        : heroOtherSlotLabel(row.slot),
    clearButton: game.canClearHero(slot) ? { label: HERO_LIST_TEXT.clear, onPress: () => change(null) } : null,
  });
  return scene;
}
