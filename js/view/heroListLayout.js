/**
 * 責務: 英雄の一覧の窓の大きさ・スクロールする領域・行の矩形と、行の中の部品（体の絵・名前・レベル・印・説明の行）の位置を定数で持ち、行の番号から行の矩形を求める。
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
 * @type {Readonly<{
 *   window: Readonly<{ width: number, height: number }>,
 *   area: Readonly<{ x: number, y: number, width: number, height: number }>,
 *   row: HeroRowLayout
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
});

/**
 * 行 i の矩形を返す（領域の中身の原点から。右端 12 は位置の表示に空ける）。毎回新しいオブジェクト。
 * @param {number} i 行の番号（0 始まり・表の順）
 * @returns {{ x: number, y: number, width: number, height: number }} 行の矩形
 */
export function heroRowRect(i) {
  return { x: 0, y: i * (ROW_H + ROW_GAP), width: HERO_LIST_LAYOUT.area.width - POSITION_BAND, height: ROW_H };
}
