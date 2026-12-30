/**
 * 責務: 結果の画面のシーン。ゲームを1回だけ読んで中身を作り、「もう一度」「タイトルへ」の2つのボタン（押して同じボタンの上で離したとき）で次の画面へ切り替えること。
 * クリアなら結果の曲を頼む（musicFlow.js）。中身は指で縦にずらせる（DragScroll）。描くのは resultView.js。板の外・中身を押してもボタンは働かない。
 * ルールの判定・計算はしない。
 */
import { Engine, Scene } from 'oz';
import { startGameMusic, playResultMusic } from './musicFlow.js';
import { takenUpgradeList } from '../rules/upgrades.js';
import { resultModel } from '../view/resultText.js';
import { createResultLayout, placeResultPieces, resultHitTest } from '../view/resultLayout.js';
import { DragScroll } from './dragScroll.js';
import { drawResultScreen } from '../view/resultView.js';

/**
 * @typedef {Object} ResultOptions ResultScene に渡すオプション
 * @property {{ width: number, height: number }} screen 解像度
 * @property {string} layer 描くレイヤー名
 * @property {import('../rules/Game.js').Game} game ルール層のゲーム（init で1回だけ読む）
 * @property {import('../view/layout.js').BattleLayout} battleLayout 盤面の攻防の配置（敵の絵に使う）
 * @property {{ today: { score: number, isNew: boolean }, best: { score: number, isNew: boolean } }|null} bests 記録したベスト（デバッグは null）
 * @property {() => Scene} retry 新しい盤面のシーンを作る関数（「もう一度」）
 * @property {() => Scene} title タイトルの画面のシーンを作る関数（「タイトルへ」）
 */

/** 決着（負け・クリア）の後の結果の画面（盤面・攻防の演出のシーンの上に積む）。中身と2つのボタンを描き、ボタンで新しい盤面かタイトルへ切り替える */
export class ResultScene extends Scene {
  /**
   * @param {ResultOptions} options オプション
   */
  constructor({ screen, layer, game, battleLayout, bests, retry, title }) {
    super();
    /** @type {{ width: number, height: number }} 解像度 */
    this.screen = screen;
    /** @type {string} 描くレイヤー名 */
    this.layer = layer;
    /** @type {import('../rules/Game.js').Game} ルール層のゲーム */
    this.game = game;
    /** @type {import('../view/layout.js').BattleLayout} 盤面の攻防の配置 */
    this.battleLayout = battleLayout;
    /** @type {{ today: { score: number, isNew: boolean }, best: { score: number, isNew: boolean } }|null} 記録したベスト */
    this.bests = bests;
    /** @type {() => Scene} 新しい盤面のシーンを作る関数 */
    this.retry = retry;
    /** @type {() => Scene} タイトルの画面のシーンを作る関数 */
    this.title = title;
    /** @type {import('../view/resultLayout.js').ResultLayout|null} 結果の画面の配置（init で作る） */
    this.layout = null;
    /** @type {{ pieces: import('../view/resultLayout.js').ResultPiece[], height: number }|null} 並べた中身（init で作る） */
    this.placed = null;
    /** @type {'retry'|'title'|null} このシーンで押したボタン */
    this.pressed = null;
    /** @type {DragScroll|null} 中身のスクロールの状態（init で作る） */
    this.scroll = null;
  }

  /**
   * ゲームを1回だけ読んで（決着 game.outcome・結果の記録・取った強化・最後の敵と game.actPlace() の場所・game.lastFormName() の最後の姿の名前）中身を組み立て、配置と並べ方を作る（毎フレーム読み直さない）。
   * 決着はルール層の値（'lose'|'clear'）をそのまま resultModel へ渡す（決着してから開く画面なので null にはならない）。場所は数え直さず actPlace() の値を渡す。
   * クリアなら結果の曲にする（鳴り終わっていないファンファーレは止まる。もう流れていれば何も起きない）。負けは曲を扱わない（負けのファンファーレを鳴らしたままにする）。
   * @returns {void}
   */
  init() {
    const game = this.game;
    if (game.outcome === 'clear') playResultMusic();
    const place = game.actPlace();
    const model = resultModel({
      outcome: game.outcome,
      stats: game.gameStats(),
      upgradeRows: game.takenUpgradeRows(),
      anyTaken: takenUpgradeList(game.config, game.upgrades).length > 0,
      lostEnemy: {
        typeId: game.enemy.typeId,
        name: game.enemy.name,
        stageNumber: game.stageNumber,
        act: place.act,
        actStage: place.actStage,
      },
      bests: this.bests,
      lastFormName: game.lastFormName(),
    });
    this.layout = createResultLayout(this.screen);
    this.placed = placeResultPieces(model, this.layout);
    this.pressed = null;
    this.scroll = new DragScroll(Math.max(0, this.placed.height - this.layout.viewport.h));
  }

  /**
   * 押したとき（'down'）はボタンなら記録し、見える範囲ならスクロールを始める。動かしたとき（'move'）はスクロール中だけ位置を動かす。離したとき（'up'）は、押したボタンと同じボタンの上のときだけ働く
   * （「もう一度」はスタートのファンファーレを鳴らして新しい盤面へ、「タイトルへ」はタイトルへ切り替える）。板の外を押しても何も起きない。中身を押して動かすとスクロールする（ボタンは働かない）。
   * 「タイトルへ」で戻るとタイトルの曲が頭から流れる。「もう一度」では新しい盤面が戦闘の曲を予約し、ファンファーレの鳴り終わりで始まる。
   * @param {{ type: string, x: number, y: number }} pointer ポインタ入力
   * @returns {void}
   */
  onPointer(pointer) {
    if (pointer.type === 'down') {
      const hit = resultHitTest(this.layout, pointer.x, pointer.y);
      this.pressed = hit === 'retry' || hit === 'title' ? hit : null;
      if (hit === 'content') this.scroll.begin(pointer.y);
    } else if (pointer.type === 'move') {
      this.scroll.move(pointer.y);
    } else if (pointer.type === 'up') {
      const hit = resultHitTest(this.layout, pointer.x, pointer.y);
      this.scroll.end();
      const button = hit !== null && hit === this.pressed ? hit : null;
      this.pressed = null;
      if (button === 'retry') {
        startGameMusic();
        Engine.changeScene(this.retry());
      } else if (button === 'title') {
        Engine.changeScene(this.title());
      }
    }
  }

  /**
   * 結果の画面を描く（状態は変えない。「DEBUG MODE」のレイヤーは背面の盤面が描く）。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @returns {void}
   */
  draw(ctx, layer) {
    if (layer !== this.layer) return;
    drawResultScreen(ctx, this.layout, this.battleLayout, this.placed, this.scroll.offset, this.pressed);
  }
}
