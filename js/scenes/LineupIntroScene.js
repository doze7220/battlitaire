/**
 * 責務: 始まりの場面（ACT の題を含む）のシーン（盤面のシーンの上に積む）。時計を進め、タップで動きを飛ばし・閉じ、閉じたら呼ぶ側の口（onClose）を呼んで外れる。
 * ゲームの状態は変えない。ボスのシルエットの焼き付け（描き方の資源）を init で作り destroy で手放す。
 */
import { Engine, Scene } from 'oz';
import { LineupIntroShow } from '../anim/lineupIntroShow.js';
import { createLineupIntroLayout } from '../view/lineupIntroLayout.js';
import { drawLineupIntro, lineupIntroModel } from '../view/lineupIntroView.js';
import { lineupHeroModel } from '../view/lineupHeroView.js';
import { closeLineupSilhouette, openLineupSilhouette } from '../view/lineupSilhouette.js';

/**
 * @typedef {Object} LineupIntroOptions LineupIntroScene に渡すオプション
 * @property {string} layer 描くレイヤー名
 * @property {import('../rules/Game.js').Game} game ルール層のゲーム（読むだけ。始まりの場面の間は変わらない）
 * @property {import('../view/layout.js').Layout} layout 盤面の配置（画面の大きさ `screen` と敵の絵の配置 `battle` を使う）
 * @property {() => void} onClose 場面が消えきったとき1回だけ呼ぶ口（盤面の段階の管理の `closeLineup`）
 */

/**
 * ステージの始まりの場面（ACT N / STAGE M・敵のアイコンの列・敵の名前・タップで開始。ACT の中のステージ1では先に ACT の題）を見せるシーン。
 * 盤面のシーンの上に積む（`Engine.changeScene` で切り替わるシーンではないので `drawDebugModeLayer` は呼ばない）。
 * 場面が出ている間は盤面のシーンに入力が届かず `update` も止まる。時計は演出の速さの設定に合わせない（一定の長さ）。
 */
export class LineupIntroScene extends Scene {
  /**
   * @param {LineupIntroOptions} options オプション
   */
  constructor({ layer, game, layout, onClose }) {
    super();
    /** @type {string} 描くレイヤー名 */
    this.layer = layer;
    /** @type {import('../rules/Game.js').Game} ルール層のゲーム */
    this.game = game;
    /** @type {import('../view/layout.js').Layout} 盤面の配置 */
    this.layout = layout;
    /** @type {() => void} 閉じたとき1回だけ呼ぶ口 */
    this.onClose = onClose;
    /** @type {import('../view/lineupIntroView.js').LineupIntroModel|null} 描く内容（init で1回だけ読む） */
    this.model = null;
    /** @type {import('../view/lineupIntroLayout.js').LineupIntroLayout|null} 始まりの場面の配置（init で作る） */
    this.introLayout = null;
    /** @type {LineupIntroShow|null} 場面の時計（init で作る） */
    this.show = null;
    /** @type {import('../view/lineupSilhouette.js').LineupSilhouette|null} ボスのアイコンのシルエットの焼き付け（init で作り destroy で手放す。描き方の資源でゲームの状態ではない） */
    this.silhouette = null;
    /** @type {boolean} 閉じる処理（onClose と外れること）を済ませたか（1回に限るためだけに使う） */
    this.finished = false;
  }

  /**
   * 描く内容・配置・時計・ボスのシルエットの焼き付けを作る（場面の間はゲームが変わらないので、内容は1回だけ読む。焼き付けも1回だけ作る）。
   * @returns {void}
   */
  init() {
    this.model = lineupIntroModel(this.game);
    this.introLayout = createLineupIntroLayout(this.layout.screen);
    this.show = new LineupIntroShow(this.model.currentIndex);
    this.silhouette = openLineupSilhouette(this.introLayout, this.layout.battle, this.model.icons);
  }

  /**
   * スタックから外されたとき（`popScene`・`changeScene` のどちらでも）にシルエットの焼き付けを手放す。`Engine` のシーンの操作は呼ばない。
   * @returns {void}
   */
  destroy() {
    closeLineupSilhouette(this.silhouette);
    this.silhouette = null;
  }

  /**
   * 時計を進め、消えきったら1回だけ `onClose` を呼んでこのシーンを外す。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    if (this.finished) return;
    this.show.update(dt);
    if (this.show.isDone()) {
      this.finished = true;
      this.onClose();
      Engine.popScene();
    }
  }

  /**
   * 押したとき（'down'）だけ、動きを飛ばす・閉じる（どこを押してもよい。当たり判定は持たない）。
   * @param {{ type: string, x: number, y: number }} pointer ポインタ入力
   * @returns {void}
   */
  onPointer(pointer) {
    if (pointer.type !== 'down' || this.finished) return;
    this.show.tap();
  }

  /**
   * 始まりの場面を描く（状態は変えない）。英雄の枠の内容は、描くたびにゲームから読む（替えた後の英雄が出る）。敵の並びなどは `init` で読んだ内容を使う。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @returns {void}
   */
  draw(ctx, layer) {
    if (layer !== this.layer) return;
    if (this.finished) return;
    drawLineupIntro(ctx, this.introLayout, this.layout.battle, this.model, this.show.look(), this.silhouette, lineupHeroModel(this.game));
  }
}
