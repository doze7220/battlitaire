/**
 * 責務: 敵のせりふの吹き出しの配置（中心 x と、文から板の矩形を求める式）を持つ。大きさを求める式はここだけに書く。
 * 値は js/looks/ から読み、中心 x は引数で受け取る。状態は持たない。
 */

import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 敵のせりふの吹き出しの配置。
 * @typedef {Object} EnemyLineLayout
 * @property {number} centerX 吹き出しとしっぽの中心 x
 * @property {function(string): import('./layout.js').Rect} boxFor 言う文（改行は `\n`）から板の矩形（しっぽは含まない）を求める（毎回新しいオブジェクト）
 */

/**
 * 敵のせりふの吹き出しの配置を作る。板の幅は一番長い行の字数（半角も1字）× 文字の大きさ + 左右の余白を
 * 最小の幅と最大の幅の間に収めた値、高さは行の数 × 1行の高さ + 上下の余白。
 * @param {number} centerX 中心 x（敵の置き場所の x）
 * @returns {EnemyLineLayout} 吹き出しの配置（凍結）
 */
export function createEnemyLineLayout(centerX) {
  const { topY, minW, maxW, padX, padY, lineH, textSize } = BATTLE_STAGE_LOOKS.enemyLine;
  /**
   * 言う文から板の矩形を求める。当たり判定と描き方の両方がこれを読む。
   * @param {string} text 言う文
   * @returns {import('./layout.js').Rect} 板の矩形
   */
  const boxFor = (text) => {
    const lines = text.split('\n');
    const longest = Math.max(...lines.map((line) => [...line].length));
    const w = Math.min(maxW, Math.max(minW, longest * textSize + padX * 2));
    return { x: centerX - w / 2, y: topY, w, h: lines.length * lineH + padY * 2 };
  };
  return Object.freeze({ centerX, boxFor });
}
