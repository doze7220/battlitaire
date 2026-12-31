/**
 * 責務: 地図の画面のシーン（盤面のシーンの上に積む）。進む地点・英雄の枠・名前を見る地点のタップを受け、道を選んだら中断データを保存して兵の移動と工事を見せ（音も鳴らす）、消え終わったら呼ぶ側の口（onClose）を呼んで外れる。
 * ルール層への操作は `game.chooseRoute` だけ（英雄は stageHeroList.js の英雄画面が替える）。動かない絵の焼き付けを init で作り destroy で手放す。
 */
import { Engine, Scene } from 'oz';
import { MapShow } from '../anim/mapShow.js';
import { mapReachOf } from '../rules/actMap.js';
import { createMapLayout, mapHeroSlotAt, mapNodeAt } from '../view/mapLayout.js';
import { mapHeroModels } from '../view/mapHeroView.js';
import { createMapBake, drawMap, mapModel, marchPathOf } from '../view/mapView.js';
import { updateMusic } from './musicFlow.js';
import { playMapCue } from './soundCues.js';
import { createStageHeroList } from './stageHeroList.js';
import { saveSuspend } from './suspendStore.js';

/**
 * @typedef {Object} MapSceneOptions MapScene に渡すオプション
 * @property {string} layer 描くレイヤー名
 * @property {import('../rules/Game.js').Game} game ルール層のゲーム（道を選ぶのを待っている）
 * @property {import('../view/layout.js').Layout} layout 盤面の配置（画面の大きさ `screen` と敵の絵の配置 `battle` を使う）
 * @property {() => void} onClose 地図が消え終わったとき1回だけ呼ぶ口
 */

/**
 * 地図の画面。進む地点は、押して同じ地点の上で離すと決まる（外へ滑らせて離せば取り消し）。
 */
export class MapScene extends Scene {
  /**
   * @param {MapSceneOptions} options オプション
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
    /** @type {import('../view/mapView.js').MapModel|null} 描く内容（init で1回だけ読む） */
    this.model = null;
    /** @type {import('../view/mapLayout.js').MapLayout|null} 地図の画面の配置（init で作る） */
    this.mapLayout = null;
    /** @type {MapShow|null} 画面の時計（init で作る） */
    this.show = null;
    /** @type {import('../view/mapView.js').MapBake|null} 動かない絵と兵の焼き付け */
    this.bake = null;
    /** @type {{ pressed: import('../view/mapView.js').MapNodeRef|null, pressedSlot: number|null, named: import('../view/mapView.js').MapNodeRef|null, picked: number|null }} 押している地点・英雄の枠と、名前を見せる地点と、選んだ地点の添字 */
    this.touch = { pressed: null, pressedSlot: null, named: null, picked: null };
    /** @type {boolean} 閉じる処理を済ませたか */
    this.finished = false;
  }

  /**
   * 描く内容・配置・時計・動かない絵の焼き付けを作る。
   * @returns {void}
   */
  init() {
    const { game } = this;
    const map = game.actMap();
    this.model = mapModel(game, mapReachOf(map, game.route));
    this.mapLayout = createMapLayout(this.layout.screen, map.rows.map((row) => row.nodes.length), game.heroSlotCount());
    this.show = new MapShow({ titled: game.route.length === 0, crossed: game.route.length > 0 });
    this.bake = createMapBake(this.mapLayout, this.layout.battle, map);
  }

  /**
   * 焼き付けを手放す。
   * @returns {void}
   */
  destroy() {
    this.bake?.dispose();
    this.bake = null;
  }

  /**
   * 曲と画面の時計を進め、消え終わったら1回だけ `onClose` を呼んでこのシーンを外す。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    updateMusic(dt);
    if (this.finished) return;
    this.show.update(dt);
    this.show.takeCues().forEach(playMapCue);
    if (this.show.isDone()) {
      this.finished = true;
      this.onClose();
      Engine.popScene();
    }
  }

  /**
   * 'down' で押した物を覚え（題・現れ・兵の移動と工事は飛ばす）、'up' で同じ物の上なら働かせる。
   * 進めない地点は、押すと敵の名前を見せる（次に押すまで）。
   * @param {{ type: string, x: number, y: number }} pointer ポインタ入力
   * @returns {void}
   */
  onPointer({ type, x, y }) {
    if (this.finished) return;
    if (!this.show.isChoosing()) {
      if (type === 'down') this.show.skip();
      return;
    }
    const node = mapNodeAt(this.mapLayout, x, y);
    const slot = this.game.canChangeHero() ? mapHeroSlotAt(this.mapLayout, x, y) : null;
    const selectable = node !== null && node.row === this.model.route.length && this.model.choices.includes(node.index);
    if (type === 'down') {
      this.touch = { pressed: selectable ? node : null, pressedSlot: slot, named: selectable ? null : node, picked: null };
      return;
    }
    if (type !== 'up') return;
    const { pressed, pressedSlot } = this.touch;
    this.touch = { ...this.touch, pressed: null, pressedSlot: null };
    if (pressed !== null && selectable && node.index === pressed.index) this.choose(node.index);
    else if (pressedSlot !== null && slot === pressedSlot) Engine.pushScene(createStageHeroList({ layer: this.layer, game: this.game, slot }));
  }

  /**
   * 進む地点を決める。戦いはここで決まるので、すぐ中断データを保存する。
   * @param {number} index 今の段の地点の添字
   * @returns {void}
   */
  choose(index) {
    if (!this.game.chooseRoute(index)) return;
    saveSuspend(this.game);
    this.touch = { pressed: null, pressedSlot: null, named: null, picked: index };
    this.show.leave(marchPathOf(this.mapLayout, this.model.route, index));
  }

  /**
   * 地図の画面を描く。英雄の枠の内容は、描くたびにゲームから読む。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @returns {void}
   */
  draw(ctx, layer) {
    if (layer !== this.layer || this.finished) return;
    drawMap(ctx, this.mapLayout, this.bake, this.model, this.show.look(), mapHeroModels(this.game), this.touch);
  }
}
