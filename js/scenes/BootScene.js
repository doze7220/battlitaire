/**
 * 責務: 最初の入力を受ける画面（黒い背景と「TAP SCREEN」・その2行下の「＊＊ 音量注意 ＊＊」の表示）と、入力で次の画面へ進むこと。
 * 「DEBUG MODE」のレイヤーを描くこと（debugModeLayer.js）。
 * 最初の入力を受けて、音を鳴らせるようにする。BOOT では音を鳴らさない。
 */
import { Engine, Scene } from 'oz';
import { drawDebugModeLayer } from './debugModeLayer.js';

/**
 * @typedef {Object} BootOptions BootScene に渡すオプション
 * @property {{ width: number, height: number }} screen 解像度（背景を塗る範囲と文字の中央の位置に使う）
 * @property {string} layer 背景と文字を描くレイヤー名
 * @property {() => Scene} next 次の画面のシーンを作る関数（進むときに呼ぶ。新規プロジェクトでは自分の最初のシーンを作る関数に書き換える）
 */

/** 背景の色 */
const BACKGROUND_COLOR = '#000000';
/** 表示する文字 */
const BOOT_TEXT = 'TAP SCREEN';
/** 文字の色 */
const BOOT_TEXT_COLOR = '#ffffff';
/** 文字のフォント */
const BOOT_FONT = '48px sans-serif';
/** 音量の注意として出す文字（全角の「＊」2つ、「音量注意」、前後に半角スペース） */
const VOLUME_NOTICE_TEXT = '＊＊ 音量注意 ＊＊';
/** 音量の注意のフォント（「TAP SCREEN」より小さくする） */
const VOLUME_NOTICE_FONT = '28px sans-serif';
/** 「TAP SCREEN」の中心から音量の注意の中心までの縦の距離（論理座標。「TAP SCREEN」の2行分） */
const VOLUME_NOTICE_OFFSET_Y = 96;

/** 最初の入力を受け、押す（離す）かキーを押すと次の画面へ進む画面 */
export class BootScene extends Scene {
  /**
   * @param {BootOptions} options オプション
   */
  constructor({ screen, layer, next }) {
    super();
    /** @type {{ width: number, height: number }} 解像度 */
    this.screen = screen;
    /** @type {string} 描くレイヤー名 */
    this.layer = layer;
    /** @type {() => Scene} 次の画面のシーンを作る関数 */
    this.next = next;
    /** @type {boolean} このシーンで押したか（前の画面で押した 'up' では進まないため） */
    this.pressed = false;
  }

  /**
   * 黒い背景と「TAP SCREEN」を画面の中央に、その2行下に小さい字の「＊＊ 音量注意 ＊＊」を出したまま描く。「DEBUG MODE」のレイヤーも描く（debugModeLayer.js）。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @returns {void}
   */
  draw(ctx, layer) {
    drawDebugModeLayer(ctx, layer);
    if (layer !== this.layer) return;
    ctx.save();
    ctx.fillStyle = BACKGROUND_COLOR;
    ctx.fillRect(0, 0, this.screen.width, this.screen.height);
    ctx.fillStyle = BOOT_TEXT_COLOR;
    ctx.font = BOOT_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(BOOT_TEXT, this.screen.width / 2, this.screen.height / 2);
    ctx.font = VOLUME_NOTICE_FONT;
    ctx.fillText(VOLUME_NOTICE_TEXT, this.screen.width / 2, this.screen.height / 2 + VOLUME_NOTICE_OFFSET_Y);
    ctx.restore();
  }

  /**
   * 押したことを記録し、このシーンで押していれば離したときに次の画面へ進む。
   * @param {{ type: string, x: number, y: number }} pointer ポインタ入力
   * @returns {void}
   */
  onPointer(pointer) {
    if (pointer.type === 'down') {
      this.pressed = true;
    } else if (pointer.type === 'up' && this.pressed) {
      Engine.changeScene(this.next());
    }
  }

  /**
   * Escape 以外のキーで次の画面へ進む（Escape は最初の入力に数えられないため何もしない）。
   * @param {string} code KeyboardEvent.code
   * @returns {void}
   */
  onKeyDown(code) {
    if (code === 'Escape') return;
    Engine.changeScene(this.next());
  }
}
