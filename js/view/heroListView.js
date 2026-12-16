/**
 * 責務: 英雄の一覧の窓に渡す look（HERO_LIST_LOOK）を持つ。文字が空のボタンはアイコンに重ねる透明な押す所（押している間だけ薄く塗る）、文字があるボタンは文字のあるボタン（押せないときは暗い）として描く。
 * 状態は変えず、エンジンが渡す info だけから描く。value は MENU_LOOK.value をそのまま使う。
 */
import { MENU_LOOK } from './menuLook.js';
import { roundRectPath } from './cardView.js';
import { HERO_LIST_LAYOUT } from './heroListLayout.js';

/** 押している間に重ねる色（透明な押す所）。試遊で決め直す値。 @type {string} */
const PRESSED_FILL = 'rgba(255, 255, 255, 0.18)';
/** 文字のあるボタンの角の半径。試遊で決め直す値。 @type {number} */
const BUTTON_RADIUS = 16;
/** 文字のあるボタンの地の色（押せる）。試遊で決め直す値。 @type {string} */
const BUTTON_FILL = '#3d6fd0';
/** 文字のあるボタンの地の色（押している）。試遊で決め直す値。 @type {string} */
const BUTTON_PRESSED_FILL = '#2c55a3';
/** 文字のあるボタンの地の色（押せない。暗い）。試遊で決め直す値。 @type {string} */
const BUTTON_DISABLED_FILL = '#2a2f3d';
/** 文字のあるボタンの文字の色（押せる）。試遊で決め直す値。 @type {string} */
const BUTTON_TEXT_COLOR = '#ffffff';
/** 文字のあるボタンの文字の色（押せない。暗い）。試遊で決め直す値。 @type {string} */
const BUTTON_DISABLED_TEXT_COLOR = '#6b7388';
/** 文字のあるボタンの文字のフォント。試遊で決め直す値。 @type {string} */
const BUTTON_FONT = 'bold 40px sans-serif';
/** 文字のあるボタンの文字の左右の余白（これを引いた幅に横へ縮めて収める）。試遊で決め直す値。 @type {number} */
const BUTTON_TEXT_PAD = 16;

/**
 * 窓のボタンの見た目。窓の全部のボタンに効くので、`info.label` が空の文字ならアイコンに重ねる透明な押す所
 * （押している間、かつ押せるときだけ矩形を薄く塗り、それ以外は何も描かない）、空でなければ文字のあるボタン
 * （押せないときは暗い地と暗い文字。押している間は地が濃くなる）として描く。状態は変えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, width: number, height: number, label: string, pressed: boolean, enabled: boolean }} info エンジンが渡すボタンの情報
 * @returns {void}
 */
function drawListButton(ctx, info) {
  ctx.save();
  if (info.label === '') {
    if (info.pressed && info.enabled) {
      ctx.fillStyle = PRESSED_FILL;
      roundRectPath(ctx, info.x, info.y, info.width, info.height, HERO_LIST_LAYOUT.iconParts.radius);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = !info.enabled ? BUTTON_DISABLED_FILL : info.pressed ? BUTTON_PRESSED_FILL : BUTTON_FILL;
    roundRectPath(ctx, info.x, info.y, info.width, info.height, BUTTON_RADIUS);
    ctx.fill();
    ctx.fillStyle = info.enabled ? BUTTON_TEXT_COLOR : BUTTON_DISABLED_TEXT_COLOR;
    ctx.font = BUTTON_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(info.label, info.x + info.width / 2, info.y + info.height / 2, Math.max(0, info.width - BUTTON_TEXT_PAD * 2));
  }
  ctx.restore();
}

/**
 * 英雄の一覧の窓の見た目（Ui.createWindow の look に渡す）。
 * `value` は MENU_LOOK.value をそのまま渡し（MenuPicture を描く処理は書き写さない）、`button` は `drawListButton`。
 */
export const HERO_LIST_LOOK = Object.freeze({ value: MENU_LOOK.value, button: drawListButton });
