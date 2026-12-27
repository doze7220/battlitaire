/**
 * 経験値の画面の配置を求める。英雄をもらう画面の配置（heroGiftLayout.js）の値をそのまま使い、板の下の部分の位置だけを足す。
 * 状態は変えない。当たり判定は持たない（画面のどこを押しても進むため）。
 */

import { createHeroGiftLayout } from './heroGiftLayout.js';

/** 入った量の文の行の左端・中心の y・幅（板の左上から）。試遊で決め直す。 */
const LINE = Object.freeze({ x: 24, y: 256, w: 552 });
/** 経験値の棒の矩形（板の左上から）。試遊で決め直す。 */
const BAR = Object.freeze({ x: 24, y: 300, w: 312, h: 36 });
/** 棒の右の文字の左端・中心の y・幅（板の左上から）。試遊で決め直す。 */
const COUNT = Object.freeze({ x: 352, y: 318, w: 224 });

/**
 * 板の下の部分の位置（原点は板の左上）。
 * @typedef {Object} HeroExpBody
 * @property {{ x: number, y: number, w: number }} line 入った量の文の行（y は中心）
 * @property {{ x: number, y: number, w: number, h: number }} bar 経験値の棒
 * @property {{ x: number, y: number, w: number }} count 棒の右の文字（y は中心）
 */

/**
 * 経験値の画面の配置。
 * @typedef {import('./heroGiftLayout.js').HeroGiftLayout & { body: HeroExpBody }} HeroExpLayout
 */

/**
 * 経験値の画面の配置を作る。
 * @param {{ width: number, height: number }} screen 画面の大きさ
 * @returns {Readonly<HeroExpLayout>} 配置
 */
export function createHeroExpLayout(screen) {
  return {
    ...createHeroGiftLayout(screen),
    body: { line: { ...LINE }, bar: { ...BAR }, count: { ...COUNT } },
  };
}
