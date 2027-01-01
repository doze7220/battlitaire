/**
 * 英雄をもらう画面の配置（暗幕・見出し・板・板の中の絵と文字の位置・タップの案内の中心）を求める。
 * 論理座標（720×1280）の定数で決め、何も import せず、状態は変えない。当たり判定は持たない（画面のどこを押しても進むため）。
 */

/** 見出しの中心（3択の画面の見出しと同じ位置）。試遊で決め直す。 */
const HEADING = Object.freeze({ x: 360, y: 380 });
/** 板の矩形。試遊で決め直す。 */
const PANEL = Object.freeze({ x: 60, y: 452, w: 600, h: 380 });
/** 絵の枠（板の左上から）。試遊で決め直す。 */
const FRAME = Object.freeze({ x: 24, y: 24, width: 180, height: 180 });
/** 絵の枠の内側の余白。試遊で決め直す。 */
const FRAME_PAD = 12;
/** 絵の枠の角の半径。試遊で決め直す。 */
const FRAME_RADIUS = 16;
/** 絵の右の文字（名前・★・結果）の左端と幅（板の左上から）、各行の中心の y。試遊で決め直す。 */
const TEXT = Object.freeze({ textX: 228, textW: 348, nameY: 56, starY: 108, resultY: 168 });
/** 説明の左端・上端（板の左上から）・幅・行末にぶら下げてよい幅・行の高さ。試遊で決め直す。 */
const GUIDE = Object.freeze({ guideX: 24, guideY: 228, guideW: 552, guideHang: 24, guideLineH: 40 });
/** 説明の下端と板の下端の間に最低でも空ける幅。試遊で決め直す。 */
const GUIDE_BOTTOM_PAD = 24;
/** タップの案内の中心。試遊で決め直す。 */
const HINT = Object.freeze({ x: 360, y: 888 });

/**
 * 板の中の位置（原点は板の左上。`picture` は余白を引いた絵の矩形）。
 * @typedef {Object} HeroGiftParts
 * @property {{ x: number, y: number, width: number, height: number }} frame 絵の枠
 * @property {{ x: number, y: number, width: number, height: number }} picture 絵の矩形
 * @property {number} radius 絵の枠の角の半径
 * @property {number} textX 名前・★・結果の左端
 * @property {number} textW 名前・★・結果の幅
 * @property {number} nameY 名前の中心の y
 * @property {number} starY ★の中心の y
 * @property {number} resultY 結果の中心の y
 * @property {number} guideX 説明の左端
 * @property {number} guideY 説明の上端
 * @property {number} guideW 説明の幅
 * @property {number} guideHang 説明の行末にぶら下げてよい幅
 * @property {number} guideLineH 説明の行の高さ
 */

/**
 * 英雄をもらう画面の配置。
 * @typedef {Object} HeroGiftLayout
 * @property {{ x: number, y: number, w: number, h: number }} curtain 暗幕（画面全体）
 * @property {{ x: number, y: number }} heading 見出しの中心
 * @property {{ x: number, y: number, w: number, h: number }} panel 板の矩形
 * @property {HeroGiftParts} parts 板の中の位置
 * @property {{ x: number, y: number }} hint タップの案内の中心
 */

/**
 * 英雄をもらう画面の配置を作る。
 * @param {{ width: number, height: number }} screen 画面の大きさ
 * @returns {Readonly<HeroGiftLayout>} 配置
 */
export function createHeroGiftLayout(screen) {
  return {
    curtain: { x: 0, y: 0, w: screen.width, h: screen.height },
    heading: { ...HEADING },
    panel: { ...PANEL },
    parts: {
      frame: { ...FRAME },
      picture: {
        x: FRAME.x + FRAME_PAD,
        y: FRAME.y + FRAME_PAD,
        width: FRAME.width - FRAME_PAD * 2,
        height: FRAME.height - FRAME_PAD * 2,
      },
      radius: FRAME_RADIUS,
      ...TEXT,
      ...GUIDE,
    },
    hint: { ...HINT },
  };
}

/**
 * 説明の行の数に合わせて板を下へ伸ばした配置を返す（元の配置は書き換えない）。元の高さに収まる行の数なら元のまま。
 * 伸ばした分だけ、タップの案内も下へずらす。
 * @param {Readonly<HeroGiftLayout>} layout 配置
 * @param {number} lineCount 折り返した後の説明の行の数
 * @returns {Readonly<HeroGiftLayout>} 説明が全部収まる配置
 */
export function fitHeroGiftLayout(layout, lineCount) {
  const { panel, parts, hint } = layout;
  const need = parts.guideY + parts.guideLineH * lineCount + GUIDE_BOTTOM_PAD;
  const grow = Math.max(0, need - panel.h);
  return { ...layout, panel: { ...panel, h: panel.h + grow }, hint: { ...hint, y: hint.y + grow } };
}
