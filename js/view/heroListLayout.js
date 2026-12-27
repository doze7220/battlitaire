/**
 * 責務: 英雄の一覧の窓の大きさ、見ている英雄の説明・選ぶボタン・アイコンの枠と領域の矩形と、外すボタンがあるときのボタンの並び、説明の中・アイコンの中の位置（絵の矩形も1か所で）を定数で持ち、番号からアイコンの矩形を求める。
 * 状態は持たない。import は menuLayout.js の MENU_LAYOUT だけ（窓の大きさをメニューの窓とそろえる）。座標は論理座標。
 */
import { MENU_LAYOUT } from './menuLayout.js';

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
/** 選ぶボタンの幅。試遊で決め直す値。 @type {number} */
const PICK_W = 360;
/** 選ぶボタンの高さ。試遊で決め直す値。 @type {number} */
const PICK_H = 88;
/** 「外す」ボタンがあるときの、選ぶボタンの x。試遊で決め直す値。 @type {number} */
const PAIR_PICK_X = 40;
/** 「外す」ボタンがあるときの、選ぶボタンの幅。試遊で決め直す値。 @type {number} */
const PAIR_PICK_W = 340;
/** 「外す」ボタンの x。試遊で決め直す値。 @type {number} */
const PAIR_CLEAR_X = 400;
/** 「外す」ボタンの幅。試遊で決め直す値。 @type {number} */
const PAIR_CLEAR_W = 200;
/** アイコンの枠の上端 y（窓の内側から）。試遊で決め直す値。 @type {number} */
const ICON_FRAME_Y = 440;
/** アイコンの枠の下端と選ぶボタンの上端の間。試遊で決め直す値。 @type {number} */
const FRAME_PICK_GAP = 16;
/** 枠から領域までの左・上・下の余白。試遊で決め直す値。 @type {number} */
const ICON_FRAME_MARGIN = 16;
/** 枠から領域までの右の余白。試遊で決め直す値。 @type {number} */
const ICON_FRAME_MARGIN_RIGHT = 8;
/**
 * スクロールバーの帯の幅（領域の右端の内側）。エンジンの位置の表示の帯の幅と同じで固定（`oz/ENGINE_API_UI.md` 26章の決まり）。変えない。
 * @type {number}
 */
const SCROLL_LANE_W = 12;
/** アイコンの1辺。試遊で決め直す値。 @type {number} */
const ICON_SIZE = 100;
/** アイコンの間。試遊で決め直す値。 @type {number} */
const ICON_GAP = 12;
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
const ICON_LEVEL_X = 90;
/** アイコンのレベルの中心 y（アイコンの左上から）。試遊で決め直す値。 @type {number} */
const ICON_LEVEL_Y = 79;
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
/** 説明の休みの文字か経験値の文字の中心 y（説明の左上から。レベルと説明の文の間）。試遊で決め直す値。 @type {number} */
const DETAIL_REST_Y = 196;
/** アイコンの「あと N」の中心 x（アイコンの左上から。中央）。試遊で決め直す値。 @type {number} */
const ICON_REST_X = 50;
/** アイコンの「あと N」の中心 y（アイコンの左上から。中央）。試遊で決め直す値。 @type {number} */
const ICON_REST_Y = 50;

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

/** 選ぶボタンの y（窓の内側から）。ボタンの下端をクレジットの領域の下端にそろえて求める。 */
const PICK_Y = MENU_LAYOUT.creditArea.y + MENU_LAYOUT.creditArea.height - PICK_H;

/** アイコンの枠の矩形（窓の内側の原点から。下端は選ぶボタンの上端から `FRAME_PICK_GAP` 上）。領域はこの内側に置く。 */
const ICON_FRAME = Object.freeze({
  x: MENU_LAYOUT.tabs.x,
  y: ICON_FRAME_Y,
  width: MENU_LAYOUT.tabs.width,
  height: PICK_Y - FRAME_PICK_GAP - ICON_FRAME_Y,
});

/**
 * 英雄の一覧の窓の配置の定数（凍結）。試遊で決め直す値。
 * `window` は窓の大きさ（メニューの窓と同じ）。
 * `detail` は見ている英雄の説明の矩形、`pickButton` は選ぶボタンの矩形（どちらも窓の内側の原点から。ボタンの下端はクレジットの領域の下端）、
 * `pickButtonPair` は「外す」ボタンがあるときの選ぶボタン `pick` と外すボタン `clear` の矩形（y・高さは `pickButton` と同じ）、
 * `iconFrame` はアイコンの一覧の見た目の枠（窓の内側の原点から。下端は選ぶボタンの上端から間を引いた所）、
 * `iconArea` はスクロールする領域（枠の内側。左・上・下の余白は `ICON_FRAME_MARGIN`、右の余白は `ICON_FRAME_MARGIN_RIGHT`）、
 * `scrollLane` はスクロールバーの帯の幅（領域の右端の内側。エンジンの位置の表示の帯と同じで固定）。
 * `detailParts` は説明の中の位置（原点は説明の左上。`frame` は絵の枠、`picture` は枠の左上からの絵の矩形、
 * `nameY`・`starY`・`levelY`・`restY` は文字の中心 y（`restY` は休みの文字か経験値の文字（どちらか片方）。レベルと説明の文の間）、`textX`・`textWidth` は文字の左端 x と幅、`guide*` は説明の文）。
 * `iconParts` はアイコンの中の位置（原点はアイコンの左上。`picture` は焼き付ける側も描く側もこれを読み、ほかで `pad` を引き直さない。
 * `starX`・`starY` は★の左端 x と中心 y、`levelX`・`levelY` はレベルの右端 x と中心 y、`selectedX`・`selectedY` は「選択中」の左端 x と中心 y、`restX`・`restY` は休みの「あと N」の中心 x・y（アイコンの中央））。
 * @type {Readonly<{
 *   window: Readonly<{ width: number, height: number }>,
 *   detail: import('./menuLayout.js').MenuRect,
 *   pickButton: import('./menuLayout.js').MenuRect,
 *   pickButtonPair: Readonly<{ pick: import('./menuLayout.js').MenuRect, clear: import('./menuLayout.js').MenuRect }>,
 *   iconFrame: import('./menuLayout.js').MenuRect,
 *   iconArea: import('./menuLayout.js').MenuRect,
 *   scrollLane: number,
 *   detailParts: Readonly<{
 *     frame: import('./menuLayout.js').MenuRect, pad: number, picture: import('./menuLayout.js').MenuRect, radius: number,
 *     textX: number, textWidth: number, nameY: number, starY: number, levelY: number,
 *     guideY: number, guideLineH: number, guideWidth: number, guideHang: number, restY: number
 *   }>,
 *   iconParts: Readonly<{
 *     pad: number, picture: import('./menuLayout.js').MenuRect, radius: number,
 *     starX: number, starY: number, levelX: number, levelY: number, selectedX: number, selectedY: number,
 *     restX: number, restY: number
 *   }>
 * }>}
 */
export const HERO_LIST_LAYOUT = Object.freeze({
  window: Object.freeze({ width: MENU_LAYOUT.window.width, height: MENU_LAYOUT.window.height }),
  detail: Object.freeze({ x: DETAIL_X, y: DETAIL_Y, width: DETAIL_W, height: DETAIL_H }),
  pickButton: Object.freeze({ x: PICK_X, y: PICK_Y, width: PICK_W, height: PICK_H }),
  pickButtonPair: Object.freeze({
    pick: Object.freeze({ x: PAIR_PICK_X, y: PICK_Y, width: PAIR_PICK_W, height: PICK_H }),
    clear: Object.freeze({ x: PAIR_CLEAR_X, y: PICK_Y, width: PAIR_CLEAR_W, height: PICK_H }),
  }),
  iconFrame: ICON_FRAME,
  iconArea: Object.freeze({
    x: ICON_FRAME.x + ICON_FRAME_MARGIN,
    y: ICON_FRAME.y + ICON_FRAME_MARGIN,
    width: ICON_FRAME.width - ICON_FRAME_MARGIN - ICON_FRAME_MARGIN_RIGHT,
    height: ICON_FRAME.height - ICON_FRAME_MARGIN * 2,
  }),
  scrollLane: SCROLL_LANE_W,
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
    restY: DETAIL_REST_Y,
  }),
  iconParts: Object.freeze({
    pad: ICON_PAD,
    picture: pictureRect(ICON_SIZE, ICON_SIZE, ICON_PAD),
    radius: ICON_RADIUS,
    starX: ICON_STAR_X,
    starY: ICON_STAR_Y,
    levelX: ICON_LEVEL_X,
    levelY: ICON_LEVEL_Y,
    selectedX: ICON_SELECTED_X,
    selectedY: ICON_SELECTED_Y,
    restX: ICON_REST_X,
    restY: ICON_REST_Y,
  }),
});

/**
 * アイコン i の矩形を返す（アイコンの領域の中身の原点から。横5列。`x = (i % 横の数) × (1辺 + 間)`・`y = floor(i / 横の数) × (1辺 + 間)`）。毎回新しいオブジェクト。
 * @param {number} i アイコンの番号（0 始まり・行の順）
 * @returns {{ x: number, y: number, width: number, height: number }} アイコンの矩形
 */
export function heroIconRect(i) {
  const pitch = ICON_SIZE + ICON_GAP;
  return { x: (i % ICON_COLUMNS) * pitch, y: Math.floor(i / ICON_COLUMNS) * pitch, width: ICON_SIZE, height: ICON_SIZE };
}
