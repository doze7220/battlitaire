/**
 * 責務: メニューの窓の大きさと、窓の内側（タイトルバーの下）の原点からの部品の位置・大きさを定数で持つ。
 * 状態は持たず、何も import しない。座標はすべて論理座標（720x1280）。
 */

/** エンジンの窓のタイトルバーの既定の高さ（26章）に合わせた値。窓に titleBarHeight を渡さないので、これだけを変えてはならない。 @type {number} */
const TITLE_BAR_H = 88;
/** 窓の幅（内側の幅も同じ）。試遊で決め直す値。 @type {number} */
const INNER_W = 640;
/** 窓の内側（タイトルバーの下）の高さ。窓の全体（`TITLE_BAR_H` + この値）が画面の高さ（1280）の約 90% になる値。試遊で決め直す値。 @type {number} */
const INNER_H = 1064;
/** 左右の余白。試遊で決め直す値。 @type {number} */
const MARGIN = 24;
/** 部品の間。試遊で決め直す値。 @type {number} */
const GAP = 16;
/** 部品の幅（内側の幅から左右の余白を引いた値）。 @type {number} */
const ITEM_W = INNER_W - MARGIN * 2;
/** タブの列の高さ。試遊で決め直す値。 @type {number} */
const TAB_H = 88;
/** タブの列の y。試遊で決め直す値。 @type {number} */
const TAB_Y = 16;
/** タブの列と中身の間。試遊で決め直す値。 @type {number} */
const TAB_BODY_GAP = 24;
/** 内側の下の余白。試遊で決め直す値。 @type {number} */
const BOTTOM_MARGIN = 24;
/** 中身の始まりの y（タブの列の下端 + タブと中身の間）。 @type {number} */
const BODY_Y = TAB_Y + TAB_H + TAB_BODY_GAP;
/** スライダーの高さ。試遊で決め直す値。 @type {number} */
const SLIDER_H = 132;
/** 文字の表示（項目名・クレジットの行）の高さ。試遊で決め直す値。 @type {number} */
const LABEL_H = 72;
/** 選択肢の列の高さ。試遊で決め直す値。 @type {number} */
const CHOICES_H = 88;
/** クレジットの領域の高さ（内側の高さ - 中身の始まり - 下の余白）。 @type {number} */
const CREDIT_AREA_H = INNER_H - BODY_Y - BOTTOM_MARGIN;
/** クレジットの1行の幅（右端 12 を位置の表示に空ける）。試遊で決め直す値。 @type {number} */
const CREDIT_LINE_W = ITEM_W - 12;
/** クレジットの行の間隔（行 i の y = pitch x i）。試遊で決め直す値。 @type {number} */
const CREDIT_PITCH = 80;
/** 敵情報タブの絵の幅（領域の中の上の中央に置く）。試遊で決め直す値。 @type {number} */
const ENEMY_PORTRAIT_W = 280;
/** 敵情報タブの絵の高さ。試遊で決め直す値。 @type {number} */
const ENEMY_PORTRAIT_H = 240;
/** 敵情報タブの強さの行の上端（領域の中身の左上が原点。絵の場所を先に空けておく）。試遊で決め直す値。 @type {number} */
const ENEMY_STATUS_TOP = ENEMY_PORTRAIT_H + 16;
/** 敵情報タブの強さの行の高さ。試遊で決め直す値。 @type {number} */
const ENEMY_STATUS_H = 56;
/** 敵情報タブの強さの行の間隔（行 i の y = top + pitch x i）。試遊で決め直す値。 @type {number} */
const ENEMY_STATUS_PITCH = 64;
/** 敵情報タブの強さの行と説明の行の間の空き。試遊で決め直す値。 @type {number} */
const ENEMY_GUIDE_GAP = 24;
/** 敵情報タブの説明の行の高さ。試遊で決め直す値。 @type {number} */
const ENEMY_GUIDE_H = 52;
/** 敵情報タブの説明の行の間隔。試遊で決め直す値。 @type {number} */
const ENEMY_GUIDE_PITCH = 52;

/**
 * 部品の矩形（窓の内側の原点からの位置と大きさ）。`addSlider` などにそのまま広げて渡せる。
 * @typedef {{ x: number, y: number, width: number, height: number }} MenuRect
 */

/**
 * メニューの窓の配置の定数（凍結）。試遊で決め直す値。
 * @type {Readonly<{
 *   window: Readonly<{ width: number, height: number }>,
 *   tabs: MenuRect,
 *   bgmSlider: MenuRect,
 *   seSlider: MenuRect,
 *   speedLabel: MenuRect,
 *   speedChoices: MenuRect,
 *   creditArea: MenuRect,
 *   creditLine: Readonly<{ width: number, height: number, pitch: number }>,
 *   upgradeArea: MenuRect,
 *   upgradeLine: Readonly<{ width: number, height: number, pitch: number }>,
 *   enemyInfoArea: MenuRect,
 *   enemyPortrait: MenuRect,
 *   enemyPortraitHorde: Readonly<{ size: number, dx: ReadonlyArray<number>, dy: ReadonlyArray<number> }>,
 *   enemyStatusLine: Readonly<{ width: number, height: number, pitch: number, top: number }>,
 *   enemyGuideLine: Readonly<{ width: number, height: number, pitch: number, gap: number }>
 * }>}
 */
export const MENU_LAYOUT = Object.freeze({
  window: Object.freeze({ width: INNER_W, height: TITLE_BAR_H + INNER_H }),
  tabs: Object.freeze({ x: MARGIN, y: TAB_Y, width: ITEM_W, height: TAB_H }),
  bgmSlider: Object.freeze({ x: MARGIN, y: BODY_Y, width: ITEM_W, height: SLIDER_H }),
  seSlider: Object.freeze({ x: MARGIN, y: BODY_Y + SLIDER_H + GAP, width: ITEM_W, height: SLIDER_H }),
  speedLabel: Object.freeze({ x: MARGIN, y: BODY_Y + (SLIDER_H + GAP) * 2, width: ITEM_W, height: LABEL_H }),
  speedChoices: Object.freeze({
    x: MARGIN,
    y: BODY_Y + (SLIDER_H + GAP) * 2 + LABEL_H,
    width: ITEM_W,
    height: CHOICES_H,
  }),
  creditArea: Object.freeze({ x: MARGIN, y: BODY_Y, width: ITEM_W, height: CREDIT_AREA_H }),
  creditLine: Object.freeze({ width: CREDIT_LINE_W, height: LABEL_H, pitch: CREDIT_PITCH }),
  // 「強化」タブはクレジットと同じ領域・同じ行の幅・高さ・間隔
  upgradeArea: Object.freeze({ x: MARGIN, y: BODY_Y, width: ITEM_W, height: CREDIT_AREA_H }),
  upgradeLine: Object.freeze({ width: CREDIT_LINE_W, height: LABEL_H, pitch: CREDIT_PITCH }),
  // 「敵情報」タブも強化・クレジットと同じ領域。下の2つの y は領域の中身の左上が原点（スクロールの位置は含まない）
  enemyInfoArea: Object.freeze({ x: MARGIN, y: BODY_Y, width: ITEM_W, height: CREDIT_AREA_H }),
  // 絵の矩形（領域の中身の原点から。上の中央）と、群れの敵の兵の並び（enemyPortrait.js の HordeLayout の形）
  enemyPortrait: Object.freeze({ x: (CREDIT_LINE_W - ENEMY_PORTRAIT_W) / 2, y: 0, width: ENEMY_PORTRAIT_W, height: ENEMY_PORTRAIT_H }),
  enemyPortraitHorde: Object.freeze({ size: 88, dx: Object.freeze([-56, 56, 0]), dy: Object.freeze([-28, -28, 0]) }),
  enemyStatusLine: Object.freeze({ width: CREDIT_LINE_W, height: ENEMY_STATUS_H, pitch: ENEMY_STATUS_PITCH, top: ENEMY_STATUS_TOP }),
  enemyGuideLine: Object.freeze({ width: CREDIT_LINE_W, height: ENEMY_GUIDE_H, pitch: ENEMY_GUIDE_PITCH, gap: ENEMY_GUIDE_GAP }),
});
