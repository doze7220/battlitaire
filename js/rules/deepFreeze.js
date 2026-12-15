/**
 * 責務: 値（配列・プレーンなオブジェクト）を中まで深く凍結する純粋関数（ルール層）。何も import しない。
 */

/**
 * 値を深く凍結する（配列・プレーンなオブジェクトの中まで）。
 * @template T
 * @param {T} value 凍結する値
 * @returns {T} 同じ値（凍結済み）
 */
export function deepFreeze(value) {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) {
      deepFreeze(child);
    }
    Object.freeze(value);
  }
  return value;
}
