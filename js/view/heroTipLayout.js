/**
 * 責務: 盤面の英雄の説明の窓の配置（山札の裏の札の重なりの場所の上に置く窓の矩形と、中の文字の位置）を定数で持ち、説明の行の数から位置を求める。
 * 状態は持たず、何も import しない（`Rect` は JSDoc の型の参照だけ）。当たり判定には入れない。
 */

/** 窓の幅の、画面の幅に対する割合。試遊で決め直す。 */
const WIDTH_RATIO = 0.96;
/** 窓の下端と、山札の裏の札の重なりの場所の上端の間（px）。試遊で決め直す。 */
const GAP_Y = 4;
/** 窓の左右の内側の余白（px）。試遊で決め直す。 */
const PAD_X = 16;
/** 窓の上下の内側の余白（px）。試遊で決め直す。 */
const PAD_Y = 12;
/** 名前とレベルの行の高さ（px）。試遊で決め直す。 */
const TITLE_H = 30;
/** 名前の行と説明の行の間（px）。試遊で決め直す。 */
const TITLE_GAP = 4;
/** 説明の1行の高さ（px）。試遊で決め直す。 */
const LINE_PITCH = 26;

/**
 * 説明の行の数に応じた窓の位置。
 * @typedef {Object} HeroTipPlace
 * @property {import('./layout.js').Rect} box 窓の板の矩形
 * @property {number} textX 文字の左端 x（左寄せ）
 * @property {number} textW 文字の最大の幅
 * @property {number} titleY 名前とレベルの行の文字の中心 y
 * @property {number[]} lineYs 説明の各行の文字の中心 y（上から順）
 */

/**
 * 英雄の説明の窓の配置。
 * @typedef {Object} HeroTipLayout
 * @property {function(number): HeroTipPlace} placeFor 説明の行の数から窓の位置を求める（下端は固定で、行の数で高さが変わる。毎回新しいオブジェクト）
 */

/**
 * 英雄の説明の窓の配置を作る。`bottom` は山札の裏の札の重なりの場所の上端で、窓の下端はそれより `GAP_Y` 上になり、
 * 重なりの場所には重ならない（山札の札（裏の札の重なり）に重ならないため。予告の札（予言者）とは同時に出ない。予言者が控えにいる間は山札にジョーカーがない）。戦闘の段・行動のゲージの帯には重なってよい。
 * 横幅は画面の幅の `WIDTH_RATIO` 倍で、画面の中央にそろえる。
 * @param {number} screenWidth 画面の幅
 * @param {number} bottom 山札の裏の札の重なりの場所の上端 y
 * @returns {HeroTipLayout} 窓の配置
 */
export function createHeroTipLayout(screenWidth, bottom) {
  const w = Math.round(screenWidth * WIDTH_RATIO);
  const x = Math.round((screenWidth - w) / 2);
  const bottomY = bottom - GAP_Y;
  /**
   * 説明の行の数から窓の位置を求める。
   * @param {number} lineCount 説明の行の数（0 未満は 0 として扱う）
   * @returns {HeroTipPlace} 窓の位置
   */
  const placeFor = (lineCount) => {
    const n = Math.max(0, lineCount);
    const h = PAD_Y * 2 + TITLE_H + TITLE_GAP + LINE_PITCH * n;
    const y = bottomY - h;
    const lineYs = [];
    for (let i = 0; i < n; i++) {
      lineYs.push(y + PAD_Y + TITLE_H + TITLE_GAP + LINE_PITCH * i + LINE_PITCH / 2);
    }
    return {
      box: { x, y, w, h },
      textX: x + PAD_X,
      textW: w - PAD_X * 2,
      titleY: y + PAD_Y + TITLE_H / 2,
      lineYs,
    };
  };
  return { placeFor };
}
