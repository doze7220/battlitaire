/**
 * 責務: クリアの報酬の保存と記録の順を持ち、報酬の英雄画面を組み立てる。シーンの補助（Scene を継承しない）。
 * 選べる英雄・上げる中身・受け取り済みかはルール層（Game・clearReward.js）の答えを読むだけで、Storage には触れず各保存の持ち主の口を呼ぶ。
 */
import { HeroListScene } from './HeroListScene.js';
import { recordedHeroRaises, recordedHeroRows, grantRecordedHero, grantRecordedHeroExp } from './heroStore.js';
import { saveSuspend, clearSuspend } from './suspendStore.js';
import { recordBestScores } from './bestStore.js';
import { hasRewardPick } from '../rules/clearReward.js';
import { CLEAR_REWARD_TEXT } from '../view/heroText.js';

/**
 * 決着の直後（攻防の解決の後、演出を始める前）に1回だけ呼ぶ。報酬を始められなければ何もしない。
 * 始められるなら、この順で行う: ベストの記録（`recordBestScores`）→ 報酬を始める（`game.beginClearReward`）→ 中断データの保存（`saveSuspend`）→ 入った経験値の記録（`grantRecordedHeroExp`。`game.heroExpGain` が null なら書かない）。
 * 経験値をここで書くのは、演出の途中で閉じたまま中断データが読めなくなっても失わないため（先に `game.takeBossExp` を呼んでおく）。
 * この後の演出の終わりでは、ベストの記録も中断データの消去もしない（`BattleShowScene` が `game.isChoosingReward()` を見て飛ばす）。
 * @param {import('../rules/Game.js').Game} game 攻防を解決したゲーム
 * @returns {void}
 */
export function settleClear(game) {
  const raises = recordedHeroRaises();
  if (!game.canBeginClearReward(raises)) return;
  const bests = recordBestScores(game.seed, game.gameStats().score);
  game.beginClearReward(raises, bests);
  saveSuspend(game);
  grantRecordedHeroExp(game.heroExpGain);
}

/**
 * 選ぶ前の報酬で、選べる英雄が1人もいなければ、画面を出さずに終える（閉じられない画面で動けなくならないようにする。再開のときだけ起こりうる）。
 * この順で行う: 報酬を終える（`game.finishClearReward`）→ 中断データの消去（`clearSuspend`）。
 * @param {import('../rules/Game.js').Game} game ルール層のゲーム
 * @returns {{ next: 'over'|'planning', bests: import('../rules/clearReward.js').ClearReward['bests'] }|null} 終えたら行き先と控えたベスト。画面を出すとき（選び済み・選べる英雄がいる）と、報酬の段階でないときは null
 */
export function skipRewardIfNone(game) {
  if (!game.isChoosingReward() || game.clearReward.pick !== null) return null;
  if (hasRewardPick(recordedHeroRaises(), game.config)) return null;
  const done = game.finishClearReward();
  clearSuspend();
  return done;
}

/**
 * 選んだ英雄を書く。順は、中断データの保存（`pick` 入り）→ 英雄の記録（`grantRecordedHero`）→ 中断データの消去。この順を変えない。
 * どこで閉じても報酬を失わず、書き直してもレベルは1つしか上がらない（`grantHero` は何度呼んでも同じ）。
 * @param {import('../rules/Game.js').Game} game 英雄を選び済みの報酬の段階のゲーム
 * @returns {void}
 */
function writePick(game) {
  const { pick } = game.clearReward;
  saveSuspend(game);
  grantRecordedHero(pick);
  clearSuspend();
}

/**
 * 報酬の英雄画面（`HeroListScene`）を作る（積むのは呼ぶ側。報酬の段階のゲームで呼ぶ）。閉じるボタン・窓の外・Escape では閉じない。
 * 選び済み（再開した中断データ）なら、作る前に `writePick` で書き直す。
 * ボタンは、選ぶ前は「レベルアップ」（`game.pickRewardHero` → `writePick`）、選んだ後は「結果へ」（`game.finishClearReward` → 画面を閉じる → `onDone`）。
 * @param {Object} target 組み立てに必要なもの
 * @param {string} target.layer 窓を描くレイヤー名
 * @param {import('../rules/Game.js').Game} target.game ルール層のゲーム
 * @param {function({ next: 'over'|'planning', bests: import('../rules/clearReward.js').ClearReward['bests'] }): void} target.onDone 画面を閉じた後に呼ぶ口（行き先と控えたベスト）
 * @returns {HeroListScene} 新しい英雄画面のシーン
 */
export function createClearRewardList({ layer, game, onDone }) {
  /**
   * 今の行（状態は変えない）。
   * @returns {import('../rules/clearReward.js').ClearRewardRow[]} 行の並び
   */
  const rows = () => game.clearRewardRows(recordedHeroRows(), recordedHeroRaises());
  /**
   * 英雄を選び済みか（状態は変えない）。
   * @returns {boolean} 選び済みなら true
   */
  const isPicked = () => (game.clearReward?.pick ?? null) !== null;

  if (isPicked()) writePick(game);

  /** @type {HeroListScene} */
  const scene = new HeroListScene({
    layer,
    rows,
    title: CLEAR_REWARD_TEXT.title,
    buttonLabel: () => (isPicked() ? CLEAR_REWARD_TEXT.done : CLEAR_REWARD_TEXT.pick),
    canPress: (row) => isPicked() || row.pickable,
    onPick: (id) => {
      if (isPicked()) {
        const done = game.finishClearReward();
        scene.close();
        onDone(done);
        return;
      }
      if (game.pickRewardHero(id, recordedHeroRaises()) === null) return;
      writePick(game);
    },
    dimmed: (row) => !row.pickable && row.raised === null,
    initialId: game.clearReward?.pick?.id ?? rows().find((row) => row.pickable)?.id ?? null,
    closable: false,
  });
  return scene;
}
