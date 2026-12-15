/**
 * 責務: 通しのステージの番号から、そのステージの行（`RULES.stageSpecs` の1要素）を引く（純粋関数。ルール層）。
 * 添字の引き方（通しの番号 − 1）を書くのはこのファイルだけ。ACT の区切りは扱わない（`actPlace.js` の仕事）。
 */

/**
 * 通しのステージの番号からステージの行を引く。
 * @param {readonly Readonly<import('./config.js').StageSpec>[]} stageSpecs 通しの番号の順のステージの行（`RULES.stageSpecs`。添字 ＝ 通しの番号 − 1）
 * @param {number} stageNumber 通しのステージの番号（1 以上、`stageSpecs` の長さ以下の整数）
 * @returns {Readonly<import('./config.js').StageSpec>} そのステージの行（設定の値そのもの。読むだけで書き換えない）
 * @throws {Error} 番号が 1 以上・並びの長さ以下の整数でないとき
 */
export function stageSpecOf(stageSpecs, stageNumber) {
  if (!Number.isInteger(stageNumber) || stageNumber < 1 || stageNumber > stageSpecs.length) {
    throw new Error(`stageSpecOf: ステージの番号 ${stageNumber} は 1〜${stageSpecs.length} の整数ではありません`);
  }
  return stageSpecs[stageNumber - 1];
}
