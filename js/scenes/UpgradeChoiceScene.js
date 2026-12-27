/**
 * 責務: 3択の画面のシーン。英雄をもらうときは先にもらう画面を出し（init で英雄の記録に書く。heroStore.js）、タップで札を選ぶ画面に替える。画面に合わせて曲を頼み、曲の時計を進める（musicFlow.js）。札を1つ選ばせ、ルール層の選ぶ操作を呼んで外れる。
 * 次のステージへ進んだときは次の英雄をルール層に決めさせ（settleHero）、中断データを保存する（デバッグでは保存されない）。ゲームの状態はルール層の操作でしか変えない。
 */
import { Engine, Scene } from 'oz';
import { saveSuspend } from './suspendStore.js';
import { grantRecordedHero, recordedHeroRows } from './heroStore.js';
import { updateMusic, playHeroJoinMusic, playResultMusic, playBattleMusic } from './musicFlow.js';
import { HeroGiftShow } from '../anim/heroGiftShow.js';
import { UpgradeChoiceShow } from '../anim/upgradeChoiceShow.js';
import { createUpgradeChoiceLayout, upgradeChoiceHitTest } from '../view/upgradeChoiceLayout.js';
import { drawUpgradeChoice, upgradeChoiceModel } from '../view/upgradeChoiceView.js';
import { createHeroGiftLayout } from '../view/heroGiftLayout.js';
import { drawHeroGiftScreen, heroGiftModel } from '../view/heroGiftView.js';

/**
 * @typedef {Object} UpgradeChoiceOptions UpgradeChoiceScene に渡すオプション
 * @property {string} layer 描くレイヤー名
 * @property {import('../rules/Game.js').Game} game ルール層のゲーム（3択の段階。候補を読み、選ぶ操作を呼ぶ）
 * @property {import('../view/layout.js').Layout} layout 盤面の配置（画面の大きさ `screen` を使う）
 * @property {boolean} [backdropShown] 暗幕がもう出ているか（経験値の画面から替わるとき true。省略は false）
 */

/** 敵を倒した後の3択（強化と、出すときは城を修理。ボスの後は英雄をもらってから ACT バフ）を見せ、1つ選ばせて次のステージへ進めるシーン（盤面のシーンの上に積む） */
export class UpgradeChoiceScene extends Scene {
  /**
   * @param {UpgradeChoiceOptions} options オプション
   */
  constructor({ layer, game, layout, backdropShown = false }) {
    super();
    /** @type {string} 描くレイヤー名 */
    this.layer = layer;
    /** @type {import('../rules/Game.js').Game} ルール層のゲーム */
    this.game = game;
    /** @type {import('../view/layout.js').Layout} 盤面の配置 */
    this.layout = layout;
    /** @type {boolean} このシーンを積んだ時点で暗幕がもう出ているか */
    this.backdropShown = backdropShown;
    /** @type {import('../view/upgradeChoiceLayout.js').UpgradeChoiceLayout|null} 3択の画面の配置（札を選ぶ画面に入るときに作る） */
    this.choiceLayout = null;
    /** @type {UpgradeChoiceShow|null} 3択の画面の動き（札を選ぶ画面に入るときに作る） */
    this.show = null;
    /** @type {import('../view/heroGiftLayout.js').HeroGiftLayout|null} もらう画面の配置（もらう英雄があるときに init で作る） */
    this.giftLayout = null;
    /** @type {HeroGiftShow|null} もらう画面の動き（もらう画面を出している間だけ。null なら札を選ぶ画面） */
    this.giftShow = null;
    /** @type {boolean} 選ぶ操作を呼んで外れる処理を済ませたか（1回に限るためだけに使う） */
    this.finished = false;
  }

  /**
   * もらう英雄（`game.upgradeOffer.heroGift`）があれば、英雄の記録に書いて（何度書いても結果は同じ）もらうファンファーレを頼み、もらう画面を出す。なければ結果の曲にして札を選ぶ画面に入る。
   * @returns {void}
   */
  init() {
    const gift = this.game.upgradeOffer.heroGift;
    if (gift === null) {
      playResultMusic();
      this.openChoice(this.backdropShown);
      return;
    }
    grantRecordedHero(gift);
    playHeroJoinMusic();
    this.giftLayout = createHeroGiftLayout(this.layout.screen);
    this.giftShow = new HeroGiftShow(this.backdropShown);
  }

  /**
   * 札を選ぶ画面の配置と動きを作る（札の数は game.offerCards() の修理以外の数で、画面のモデルが並べる数と同じ。修理の札の有無は game.offersRepair()。画面の大きさは盤面の配置の screen から）。
   * @param {boolean} backdropShown 暗幕がもう出ているか（もらう画面・経験値の画面から替わるとき true）
   * @returns {void}
   */
  openChoice(backdropShown) {
    const cards = this.game.offerCards();
    const count = cards.filter((card) => card !== 'repair').length;
    const repair = this.game.offersRepair();
    this.choiceLayout = createUpgradeChoiceLayout(this.layout.screen, count, repair);
    this.show = new UpgradeChoiceShow(count + (repair ? 1 : 0), backdropShown);
  }

  /**
   * 頭で曲の時計を進める（`updateMusic`）。時計を進め（演出の速さの設定には合わせない）、札の反応が終わったら1回だけ終える。もらう画面の間はその時計だけを進める。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    updateMusic(dt);
    if (this.finished) return;
    if (this.giftShow !== null) {
      this.giftShow.update(dt);
      return;
    }
    this.show.update(dt);
    if (this.show.isDone()) this.finish();
  }

  /**
   * 選んだ札でルール層の選ぶ操作を呼び、次のステージへ進んだら中断データを保存して、このシーンを外す（1回だけ）。
   * 段取りへ戻るとき（DEBUG。`result.nextPhase` が null）は戦闘の曲を頼む。次のステージへ進むときは曲を替えない（始まりの場面が閉じるまで結果の曲が続く）。
   * 札の番号と選ぶ値の対応は `game.offerCards()` の並び（ここで数え直さない）。
   * 次のステージへ進んだときは、記録の行（`recordedHeroRows()`。もらう英雄は `init` で書き済み）を `game.settleHero` に渡して次のステージの英雄を決めさせ、その後に `saveSuspend` する（1ステージに1回だけ。この順を変えない）。
   * @returns {void}
   */
  finish() {
    this.finished = true;
    const index = this.show.chosenIndex();
    const choice = this.game.offerCards()[index];
    const result = this.game.chooseUpgrade(choice);
    if (result !== null && result.nextPhase !== null) {
      this.game.settleHero(recordedHeroRows());
      saveSuspend(this.game);
    } else if (result !== null) {
      playBattleMusic(this.game.enemy.typeId, this.game.enemyRage().enraged);
    }
    Engine.popScene();
  }

  /**
   * 押したとき（'down'）だけ反応する。もらう画面では、受けるようになった後のタップで札を選ぶ画面に替える（画面のどこでもよい。もらうファンファーレが鳴り終わっていなければ止めて、結果の曲にする）。
   * 札を選ぶ画面では、入りきった後に当たった札を選ぶ（入りきるまで・選んだ後は何もしない）。
   * @param {{ type: string, x: number, y: number }} pointer ポインタ入力
   * @returns {void}
   */
  onPointer(pointer) {
    if (pointer.type !== 'down' || this.finished) return;
    if (this.giftShow !== null) {
      if (!this.giftShow.isReady()) return;
      this.giftShow = null;
      playResultMusic();
      this.openChoice(true);
      return;
    }
    if (!this.show.isSettled()) return;
    const hit = upgradeChoiceHitTest(this.choiceLayout, pointer.x, pointer.y);
    if (hit !== null) this.show.choose(hit);
  }

  /**
   * もらう画面か札を選ぶ画面を描く（状態は変えない）。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @returns {void}
   */
  draw(ctx, layer) {
    if (layer !== this.layer) return;
    if (this.finished) return;
    if (this.giftShow !== null) {
      drawHeroGiftScreen(ctx, this.giftLayout, heroGiftModel(this.game), this.giftShow.look());
      return;
    }
    drawUpgradeChoice(ctx, this.choiceLayout, upgradeChoiceModel(this.game), this.show.look());
  }
}
