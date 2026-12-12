/**
 * 責務: 英雄の一覧の窓だけを持つシーン（タイトル画面の上に積む）。表の順に、行の絵と押すと選ぶ透明なボタンをスクロールする領域に並べ、選ぶ操作を英雄の記録の口（heroStore.js）へ渡し、ポインタ・ホイールを窓へ渡し、閉じるボタン・窓の外・Escape で外す。
 * 行の見た目は heroListView.js、配置は heroListLayout.js、文字は heroText.js。記録は描くたびに口から読み、シーンは持たない。上に積むシーンなので drawDebugModeLayer は呼ばない。
 */
import { Engine, Scene, Ui } from 'oz';
import { recordedHeroRows, selectRecordedHero } from './heroStore.js';
import { HERO_LIST_LAYOUT, heroRowRect } from '../view/heroListLayout.js';
import { HERO_LIST_LOOK, drawHeroRow } from '../view/heroListView.js';
import { MenuPicture } from '../view/menuLook.js';
import { HERO_LIST_TEXT } from '../view/heroText.js';

/**
 * @typedef {Object} HeroListOptions HeroListScene に渡すオプション
 * @property {string} layer 窓を描くレイヤー名
 */

/**
 * 英雄の識別子から、今の記録の一覧の行を引く（読むたびに記録の口から取り直す）。
 * @param {string} id 英雄の識別子
 * @returns {import('../rules/heroRecord.js').HeroRecordRow | undefined} その英雄の行（表にない識別子なら undefined）
 */
function rowOf(id) {
  return recordedHeroRows().find((r) => r.id === id);
}

/** 英雄の一覧の窓だけを持つシーン。積んでいる間は下のシーンの update が止まり、入力も届かない */
export class HeroListScene extends Scene {
  /**
   * @param {HeroListOptions} options 描くレイヤー名
   */
  constructor({ layer }) {
    super();
    /** @type {string} 窓を描くレイヤー名 */
    this.layer = layer;
    /** @type {object | null} 窓（init で作る） */
    this.window = null;
    /** @type {boolean} 閉じ済みか（閉じるボタンと Escape が同じフレームで重なっても2回外さないための印） */
    this.closed = false;
  }

  /**
   * 窓とスクロールする領域を作り、表の順の英雄ごとに行の絵と押す所を足す。
   * 行の値は描くたびに記録の口から読み、押す所は解放された英雄のときだけ押せる（押すと選ぶ）。
   * @returns {void}
   */
  init() {
    this.window = Ui.createWindow({
      title: HERO_LIST_TEXT.title,
      width: HERO_LIST_LAYOUT.window.width,
      height: HERO_LIST_LAYOUT.window.height,
      onClose: () => this.close(),
      look: HERO_LIST_LOOK,
    });
    const area = this.window.addScroll(HERO_LIST_LAYOUT.area);
    recordedHeroRows()
      .map((row) => row.id)
      .forEach((id, i) => {
        const rect = heroRowRect(i);
        area.addValue({
          ...rect,
          label: '',
          read: () => {
            const row = rowOf(id);
            return new MenuPicture((ctx, r) => drawHeroRow(ctx, r, row));
          },
          format: () => '',
        });
        area.addButton({
          ...rect,
          label: '',
          enabled: () => rowOf(id).unlocked,
          onPress: () => selectRecordedHero(id),
        });
      });
  }

  /**
   * このシーンを1回だけ外す。
   * @returns {void}
   */
  close() {
    if (this.closed) return;
    this.closed = true;
    Engine.popScene();
  }

  /**
   * ポインタを窓へ渡す。種類によらず（'down' に限らず）そのまま渡す。
   * @param {object} pointer エンジンから受けたポインタ
   * @returns {void}
   */
  onPointer(pointer) {
    this.window.onPointer(pointer);
  }

  /**
   * ホイールを窓へそのまま渡す（量の調整・どの領域が動くかは窓の側が行う）。
   * @param {object} wheel エンジンから受けたホイール
   * @returns {void}
   */
  onWheel(wheel) {
    this.window.onWheel(wheel);
  }

  /**
   * Escape で閉じる。ほかのキーは何もしない。
   * @param {string} code 押されたキーのコード
   * @returns {void}
   */
  onKeyDown(code) {
    if (code === 'Escape') this.close();
  }

  /**
   * 窓を描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @returns {void}
   */
  draw(ctx, layer) {
    if (layer !== this.layer) return;
    this.window.draw(ctx);
  }
}
