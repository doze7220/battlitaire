/**
 * 責務: 英雄の一覧の窓の大きさ・スクロールする領域・行の矩形と、行の中の部品の位置、新しい形の説明・選ぶボタン・アイコンの領域と、説明の中・アイコンの中の位置（絵の矩形も1か所で）を定数で持ち、番号から矩形を求める。
 * 状態は持たない。import は menuLayout.js の MENU_LAYOUT だけ（窓の大きさをメニューの窓とそろえる）。座標は論理座標。
 */
import { MENU_LAYOUT } from './menuLayout.js';

/** 領域の右端に空ける、スクロールの位置の表示の帯。試遊で決め直す値。 @type {number} */
const POSITION_BAND = 12;
/** 行の高さ。試遊で決め直す値。 @type {number} */
const ROW_H = 280;
/** 行の間。試遊で決め直す値。 @type {number} */
const ROW_GAP = 16;
/** 行の中の余白。試遊で決め直す値。 @type {number} */
const ROW_PAD = 16;
/** 体の絵の幅。試遊で決め直す値。 @type {number} */
const BODY_W = 140;
/** 体の絵の高さ。試遊で決め直す値。 @type {number} */
const BODY_H = 160;
/** 名前・レベル・印の文字の左端 x（体の絵の右）。試遊で決め直す値。 @type {number} */
const TEXT_X = ROW_PAD + BODY_W + ROW_PAD;
/** 名前の文字の中心 y（行の左上から）。試遊で決め直す値。 @type {number} */
const NAME_Y = 48;
/** レベルの文字の中心 y。試遊で決め直す値。 @type {number} */
const LEVEL_Y = 104;
/** 印（選択中・未解放）の文字の中心 y。試遊で決め直す値。 @type {number} */
const BADGE_Y = 152;
/** 説明の最初の行の中心 y（体の絵の下）。試遊で決め直す値。 @type {number} */
const GUIDE_Y = ROW_PAD + BODY_H + 40;
/** 説明の行の間隔。試遊で決め直す値。 @type {number} */
const GUIDE_PITCH = 40;

/** 説明の左上 x（窓の内側から）。試遊で決め直す値。 @type {number} */
const DETAIL_X = 24;
/** 説明の左上 y。試遊で決め直す値。 @type {number} */
const DETAIL_Y = 16;
/** 説明の幅。試遊で決め直す値。 @type {number} */
const DETAIL_W = 592;
/** 説明の高さ。試遊で決め直す値。 @type {number} */
const DETAIL_H = 412;
/** 選ぶボタンの x。試遊で決め直す値。 @type {number} */
const PICK_X = 140;
/** 選ぶボタンの y。試遊で決め直す値。 @type {number} */
const PICK_Y = 440;
/** 選ぶボタンの幅。試遊で決め直す値。 @type {number} */
const PICK_W = 360;
/** 選ぶボタンの高さ。試遊で決め直す値。 @type {number} */
const PICK_H = 88;
/** アイコンの領域の上端 y（窓の内側から）。試遊で決め直す値。 @type {number} */
const ICON_AREA_Y = 544;
/** アイコンの1辺。試遊で決め直す値。 @type {number} */
const ICON_SIZE = 104;
/** アイコンの間。試遊で決め直す値。 @type {number} */
const ICON_GAP = 15;
/** アイコンの横の数。試遊で決め直す値。 @type {number} */
const ICON_COLUMNS = 5;
/** アイコンの絵の余白（枠から両側とも）。試遊で決め直す値。 @type {number} */
const ICON_PAD = 8;
/** アイコンの地の角の半径。試遊で決め直す値。 @type {number} */
const ICON_RADIUS = 12;
/** 説明の絵の枠の幅。試遊で決め直す値。 @type {number} */
const DETAIL_FRAME_W = 200;
/** 説明の絵の枠の高さ。試遊で決め直す値。 @type {number} */
const DETAIL_FRAME_H = 220;
/** 説明の絵の余白（枠から両側とも）。試遊で決め直す値。 @type {number} */
const DETAIL_PAD = 10;
/** 説明の絵の枠の地の角の半径。試遊で決め直す値。 @type {number} */
const DETAIL_RADIUS = 16;
/** 説明の文字の左端 x（説明の左上から）。試遊で決め直す値。 @type {number} */
const DETAIL_TEXT_X = 220;
/** 説明の文字の幅。試遊で決め直す値。 @type {number} */
const DETAIL_TEXT_W = 372;
/** 説明の文の上端 y（説明の左上から）。試遊で決め直す値。 @type {number} */
const DETAIL_GUIDE_Y = 232;
/** 説明の文の1行の高さ。試遊で決め直す値。 @type {number} */
const DETAIL_GUIDE_LINE_H = 36;
/** 説明の文の折り返しの幅（説明の全幅）。試遊で決め直す値。 @type {number} */
const DETAIL_GUIDE_W = 592;
/** 説明の文の行末にぶら下げてよい幅。試遊で決め直す値。 @type {number} */
const DETAIL_GUIDE_HANG = 28;
/** アイコンの★の左端 x（アイコンの左上から）。試遊で決め直す値。 @type {number} */
const ICON_STAR_X = 10;
/** アイコンの★の中心 y（アイコンの左上から）。試遊で決め直す値。 @type {number} */
const ICON_STAR_Y = 21;
/** アイコンのレベルの右端 x（アイコンの左上から）。試遊で決め直す値。 @type {number} */
const ICON_LEVEL_X = 94;
/** アイコンのレベルの中心 y（アイコンの左上から）。試遊で決め直す値。 @type {number} */
const ICON_LEVEL_Y = 83;
/** アイコンの「選択中」の左端 x（アイコンの左上から）。試遊で決め直す値。 @type {number} */
const ICON_SELECTED_X = 10;
/** アイコンの「選択中」の中心 y（アイコンの左上から。レベルの一段上で重ならない）。試遊で決め直す値。 @type {number} */
const ICON_SELECTED_Y = ICON_LEVEL_Y - 24;
/** 説明の名前の中心 y（説明の左上から）。試遊で決め直す値。 @type {number} */
const DETAIL_NAME_Y = 40;
/** 説明の★の中心 y（説明の左上から）。試遊で決め直す値。 @type {number} */
const DETAIL_STAR_Y = 100;
/** 説明のレベルの中心 y（説明の左上から）。試遊で決め直す値。 @type {number} */
const DETAIL_LEVEL_Y = 152;

/**
 * 枠の左上から、余白 `pad` を両側（左右・上下）とも引いた絵の矩形を求める。
 * 焼き付ける側も描く側も、ここで求めた `picture` を読み、ほかで `pad` を引き直さない（1か所の計算）。
 * @param {number} width 枠の幅
 * @param {number} height 枠の高さ
 * @param {number} pad 余白
 * @returns {Readonly<{ x: number, y: number, width: number, height: number }>} 絵の矩形（枠の左上から）
 */
function pictureRect(width, height, pad) {
  return Object.freeze({ x: pad, y: pad, width: width - pad * 2, height: height - pad * 2 });
}

/**
 * 行の中の部品の位置（行の左上が原点）。
 * `body` は体の絵の矩形、`nameY`・`levelY`・`badgeY` は文字の中心 y、`textX` はそれらの左端 x、
 * `guideX` は説明の行の左端 x、`guideY`・`guidePitch` は説明の最初の行の中心 y と行の間隔。
 * @typedef {Readonly<{
 *   pad: number,
 *   body: Readonly<{ x: number, y: number, width: number, height: number }>,
 *   textX: number, nameY: number, levelY: number, badgeY: number,
 *   guideX: number, guideY: number, guidePitch: number
 * }>} HeroRowLayout
 */

/**
 * 英雄の一覧の窓の配置の定数（凍結）。試遊で決め直す値。
 * `window` は窓の大きさ（メニューの窓と同じ）、`area` はスクロールする領域（窓の内側の原点から。
 * タブの列の上端からクレジットの領域の下端まで）、`row` は行の中の部品の位置。
 * `detail` は見ている英雄の説明の矩形、`pickButton` は選ぶボタンの矩形（どちらも窓の内側の原点から）、
 * `iconArea` はアイコンの領域（窓の内側の原点から。下端はクレジットの領域の下端）。
 * `detailParts` は説明の中の位置（原点は説明の左上。`frame` は絵の枠、`picture` は枠の左上からの絵の矩形、
 * `nameY`・`starY`・`levelY` は文字の中心 y、`textX`・`textWidth` は文字の左端 x と幅、`guide*` は説明の文）。
 * `iconParts` はアイコンの中の位置（原点はアイコンの左上。`picture` は焼き付ける側も描く側もこれを読み、ほかで `pad` を引き直さない。
 * `starX`・`starY` は★の左端 x と中心 y、`levelX`・`levelY` はレベルの右端 x と中心 y、`selectedX`・`selectedY` は「選択中」の左端 x と中心 y）。
 * @type {Readonly<{
 *   window: Readonly<{ width: number, height: number }>,
 *   area: Readonly<{ x: number, y: number, width: number, height: number }>,
 *   row: HeroRowLayout,
 *   detail: import('./menuLayout.js').MenuRect,
 *   pickButton: import('./menuLayout.js').MenuRect,
 *   iconArea: import('./menuLayout.js').MenuRect,
 *   detailParts: Readonly<{
 *     frame: import('./menuLayout.js').MenuRect, pad: number, picture: import('./menuLayout.js').MenuRect, radius: number,
 *     textX: number, textWidth: number, nameY: number, starY: number, levelY: number,
 *     guideY: number, guideLineH: number, guideWidth: number, guideHang: number
 *   }>,
 *   iconParts: Readonly<{
 *     size: number, pad: number, picture: import('./menuLayout.js').MenuRect, radius: number,
 *     starX: number, starY: number, levelX: number, levelY: number, selectedX: number, selectedY: number
 *   }>
 * }>}
 */
export const HERO_LIST_LAYOUT = Object.freeze({
  window: Object.freeze({ width: MENU_LAYOUT.window.width, height: MENU_LAYOUT.window.height }),
  area: Object.freeze({
    x: MENU_LAYOUT.tabs.x,
    y: MENU_LAYOUT.tabs.y,
    width: MENU_LAYOUT.tabs.width,
    height: MENU_LAYOUT.creditArea.y + MENU_LAYOUT.creditArea.height - MENU_LAYOUT.tabs.y,
  }),
  row: Object.freeze({
    pad: ROW_PAD,
    body: Object.freeze({ x: ROW_PAD, y: ROW_PAD, width: BODY_W, height: BODY_H }),
    textX: TEXT_X,
    nameY: NAME_Y,
    levelY: LEVEL_Y,
    badgeY: BADGE_Y,
    guideX: ROW_PAD,
    guideY: GUIDE_Y,
    guidePitch: GUIDE_PITCH,
  }),
  detail: Object.freeze({ x: DETAIL_X, y: DETAIL_Y, width: DETAIL_W, height: DETAIL_H }),
  pickButton: Object.freeze({ x: PICK_X, y: PICK_Y, width: PICK_W, height: PICK_H }),
  iconArea: Object.freeze({
    x: MENU_LAYOUT.tabs.x,
    y: ICON_AREA_Y,
    width: MENU_LAYOUT.tabs.width,
    height: MENU_LAYOUT.creditArea.y + MENU_LAYOUT.creditArea.height - ICON_AREA_Y,
  }),
  detailParts: Object.freeze({
    frame: Object.freeze({ x: 0, y: 0, width: DETAIL_FRAME_W, height: DETAIL_FRAME_H }),
    pad: DETAIL_PAD,
    picture: pictureRect(DETAIL_FRAME_W, DETAIL_FRAME_H, DETAIL_PAD),
    radius: DETAIL_RADIUS,
    textX: DETAIL_TEXT_X,
    textWidth: DETAIL_TEXT_W,
    nameY: DETAIL_NAME_Y,
    starY: DETAIL_STAR_Y,
    levelY: DETAIL_LEVEL_Y,
    guideY: DETAIL_GUIDE_Y,
    guideLineH: DETAIL_GUIDE_LINE_H,
    guideWidth: DETAIL_GUIDE_W,
    guideHang: DETAIL_GUIDE_HANG,
  }),
  iconParts: Object.freeze({
    size: ICON_SIZE,
    pad: ICON_PAD,
    picture: pictureRect(ICON_SIZE, ICON_SIZE, ICON_PAD),
    radius: ICON_RADIUS,
    starX: ICON_STAR_X,
    starY: ICON_STAR_Y,
    levelX: ICON_LEVEL_X,
    levelY: ICON_LEVEL_Y,
    selectedX: ICON_SELECTED_X,
    selectedY: ICON_SELECTED_Y,
  }),
});

/**
 * 行 i の矩形を返す（領域の中身の原点から。右端 12 は位置の表示に空ける）。毎回新しいオブジェクト。
 * @param {number} i 行の番号（0 始まり・表の順）
 * @returns {{ x: number, y: number, width: number, height: number }} 行の矩形
 */
export function heroRowRect(i) {
  return { x: 0, y: i * (ROW_H + ROW_GAP), width: HERO_LIST_LAYOUT.area.width - POSITION_BAND, height: ROW_H };
}

/**
 * アイコン i の矩形を返す（アイコンの領域の中身の原点から。横5列。`x = (i % 5) × 119`・`y = floor(i / 5) × 119`）。毎回新しいオブジェクト。
 * @param {number} i アイコンの番号（0 始まり・行の順）
 * @returns {{ x: number, y: number, width: number, height: number }} アイコンの矩形
 */
export function heroIconRect(i) {
  const pitch = ICON_SIZE + ICON_GAP;
  return { x: (i % ICON_COLUMNS) * pitch, y: Math.floor(i / ICON_COLUMNS) * pitch, width: ICON_SIZE, height: ICON_SIZE };
}
