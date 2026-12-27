/**
 * 責務: 経験値の画面のシーン。init で入った経験値を英雄の記録に書いて曲を頼み、画面を出して、タップで外れて次の画面を積む口を呼ぶこと。
 * 経験値が入るか・いくつになるかは数えない（`game.heroExpGain` を見せるだけ）。ゲームの状態は変えない。
 */
import { Engine, Scene } from 'oz';
import { grantRecordedHeroExp } from './heroStore.js';
import { updateMusic, playHeroJoinMusic, playResultMusic } from './musicFlow.js';
import { HeroGiftShow } from '../anim/heroGiftShow.js';
import { createHeroExpLayout } from '../view/heroExpLayout.js';
import { drawHeroExpScreen, heroExpModel } from '../view/heroExpView.js';

/**
 * @typedef {Object} HeroExpOptions HeroExpScene に渡すオプション
 * @property {string} layer 描くレイヤー名
 * @property {import('../rules/Game.js').Game} game ルール層のゲーム（`heroExpGain` が null でないもの）
 * @property {import('../view/layout.js').Layout} layout 盤面の配置（画面の大きさ `screen` を使う）
 * @property {() => void} onDone このシーンを外した後に呼ぶ口（次の画面を積む）
 */

/** ボスを倒して入った経験値を見せるシーン（盤面のシーン、または攻防の演出のシーンの上に積む） */
export class HeroExpScene extends Scene {
  /**
   * @param {HeroExpOptions} options オプション
   */
  constructor({ layer, game, layout, onDone }) {
    super();
    /** @type {string} 描くレイヤー名 */
    this.layer = layer;
    /** @type {import('../rules/Game.js').Game} ルール層のゲーム */
    this.game = game;
    /** @type {import('../view/layout.js').Layout} 盤面の配置 */
    this.layout = layout;
    /** @type {() => void} このシーンを外した後に呼ぶ口 */
    this.onDone = onDone;
    /** @type {import('../view/heroExpLayout.js').HeroExpLayout|null} 経験値の画面の配置（init で作る） */
    this.expLayout = null;
    /** @type {HeroGiftShow|null} 画面の動き（init で作る） */
    this.show = null;
    /** @type {boolean} 外れる処理を済ませたか（1回に限るためだけに使う） */
    this.finished = false;
  }

  /**
   * 入った経験値を英雄の記録に書き（何度書いても結果は同じ）、レベルが上がるときは英雄をもらうファンファーレ、上がらないときは結果の曲を頼んで、画面を作る。
   * @returns {void}
   */
  init() {
    const gain = this.game.heroExpGain;
    grantRecordedHeroExp(gain);
    if (gain.nextLevel > gain.level) playHeroJoinMusic();
    else playResultMusic();
    this.expLayout = createHeroExpLayout(this.layout.screen);
    this.show = new HeroGiftShow();
  }

  /**
   * 頭で曲の時計を進め（`updateMusic`）、画面の時計を進める。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    updateMusic(dt);
    if (this.finished) return;
    this.show.update(dt);
  }

  /**
   * 押したとき（'down'）だけ反応する。受けるようになった後の最初のタップ（画面のどこでもよい）で、このシーンを外して `onDone` を呼ぶ（この順。同じ入力の中で続けて呼ぶ）。
   * @param {{ type: string, x: number, y: number }} pointer ポインタ入力
   * @returns {void}
   */
  onPointer(pointer) {
    if (pointer.type !== 'down' || this.finished || !this.show.isReady()) return;
    this.finished = true;
    Engine.popScene();
    this.onDone();
  }

  /**
   * 経験値の画面を描く（状態は変えない）。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @returns {void}
   */
  draw(ctx, layer) {
    if (layer !== this.layer || this.finished) return;
    drawHeroExpScreen(ctx, this.expLayout, heroExpModel(this.game), this.show.look());
  }
}
