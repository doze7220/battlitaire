/**
 * 責務: メニューの窓の見た目（UI 部品の look のうち数値・文字の表示 value）を描く関数と、表示の値に置いて矩形に絵を描かせる印（MenuPicture）を持つ。
 * 状態は変えず、何も import しない。
 */

/** 文字の色（試遊で決め直す値） */
const TEXT_COLOR = '#ffffff';
/** 左右の余白（px。試遊で決め直す値） */
const PADDING_X = 8;
/** 項目名と値の文字の間（px。試遊で決め直す値） */
const LABEL_GAP = 12;

/**
 * 窓の中に絵を描かせる印。数値・文字の表示の read がこれを返すと、MENU_LOOK.value が表示の矩形に絵を描く。
 * 描く関数は渡された矩形と、印を作るときに結びつけた値・定数だけで描く（外の状態は read で読んで印に結びつける。oz/ENGINE_API.md 26章）。
 */
export class MenuPicture {
  /**
   * @param {(ctx: CanvasRenderingContext2D, rect: { x: number, y: number, w: number, h: number }) => void} draw 矩形に絵を描く関数
   */
  constructor(draw) {
    /** @type {(ctx: CanvasRenderingContext2D, rect: { x: number, y: number, w: number, h: number }) => void} 矩形に絵を描く関数 */
    this.draw = draw;
  }
}

/**
 * 数値・文字の表示の描き方。info.value が MenuPicture なら絵を描き、そうでなければ左に項目名・右に値の文字を描く。
 * 幅に収まらない文字は fillText の最大の幅で横に縮める。状態は変えず、info の外の状態は読まない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, width: number, height: number, label: string, value: *, text: string, textSize: number }} info エンジンが渡す表示の情報
 * @returns {void}
 */
function drawValue(ctx, info) {
  if (info.value instanceof MenuPicture) {
    info.value.draw(ctx, { x: info.x, y: info.y, w: info.width, h: info.height });
    return;
  }
  ctx.save();
  ctx.font = `${info.textSize}px sans-serif`;
  ctx.fillStyle = TEXT_COLOR;
  ctx.textBaseline = 'middle';
  const innerW = Math.max(0, info.width - PADDING_X * 2);
  const cy = info.y + info.height / 2;
  const text = info.text ?? '';
  const label = info.label ?? '';
  if (text === '') {
    ctx.textAlign = 'left';
    ctx.fillText(label, info.x + PADDING_X, cy, innerW);
  } else {
    ctx.textAlign = 'right';
    const textW = Math.min(ctx.measureText(text).width, innerW);
    ctx.fillText(text, info.x + info.width - PADDING_X, cy, innerW);
    ctx.textAlign = 'left';
    ctx.fillText(label, info.x + PADDING_X, cy, Math.max(0, innerW - textW - LABEL_GAP));
  }
  ctx.restore();
}

/**
 * メニューの窓の見た目（Ui.createWindow の look に渡す）。
 * look に value を渡すと、その窓の全部の数値・文字の表示がこの関数で描かれる（標準の見た目は呼べない。oz/ENGINE_API.md 26章）。
 * プレイ中のメニューの窓だけに渡す（タイトルのメニューは標準の見た目）。
 */
export const MENU_LOOK = Object.freeze({ value: drawValue });
