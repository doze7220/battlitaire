/**
 * 責務: 行動に付く「列の札を燃やす」効果の、`burn` の形、燃やす札の決め方と、列から捨て札への移し（純粋なルール。乱数は渡されたものだけ）。
 */

/**
 * 燃える札1枚の記録。
 * @typedef {Object} BurnedCard
 * @property {number} columnIndex 燃えた札のあった列の番号
 * @property {number} cardIndex 燃えた時点のその列の下から数えた位置（＝その時点の一番上）
 * @property {import('./card.js').Card} card 燃えた札
 */

/**
 * 値が行動に付く `burn` の形かを返す（`BurnSpec`）。形は、枚数の幅 `{ min, max }`（0 ≤ min ≤ max の整数）か、
 * 全部 `{ all: true }`（`min`・`max` なし）のどちらか片方。どちらにも、火を残すブレスの印 `fire` を足せる（無いか `true`。`fire` だけで枚数の指定がない形は通らない）。
 * 設定の確かめ（`behaviors/inhale.js` の `specError`）と
 * 中断データの確かめ（`suspendData.js`）は、この関数だけを使う。
 * @param {unknown} value 調べる値
 * @returns {boolean} どちらかの形で、`fire` が無いか `true` なら true
 */
export function isBurnShape(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const { all, min, max, fire } = /** @type {Record<string, any>} */ (value);
  if (fire !== undefined && fire !== true) return false;
  if (all !== undefined) return all === true && min === undefined && max === undefined;
  return Number.isInteger(min) && Number.isInteger(max) && min >= 0 && max >= min;
}

/**
 * 行動に付く `burn` から、燃やす札を順に決める。`columns` は書き換えない。
 * `action.burn` がなければ乱数を呼ばず空配列を返す。山札・控え・捨て札は燃えない。
 * 枚数の幅 `{ min, max }` は、枚数に1回、1枚ごとに列の選択に1回、乱数を使う。札のある列がなくなったら、そこで止める。
 * 全部 `{ all: true }` は、乱数を呼ばず（0 回）、列の番号の順に、各列の一番上から一番下までを並べる（空の列からは何も出ない）。
 * 各列の中が上から順なのは、`applyBurns` が記録の順に列の一番上から抜くから（逆にすると記録と抜ける札が食い違う）。
 * @param {{ burn?: import('./config.js').BurnSpec }} action 敵の行動の予告
 * @param {import('./card.js').Card[][]} columns 列（`[0]` が一番下）
 * @param {() => number} random `[0, 1)` の値を返す乱数の関数
 * @returns {BurnedCard[]} 燃える札の並び（燃える順）
 */
export function planActionBurns(action, columns, random) {
  if (!action.burn) return [];
  if ('all' in action.burn) {
    return columns.flatMap((column, columnIndex) => column.map((card, cardIndex) => ({ columnIndex, cardIndex, card })).reverse());
  }
  const { min, max } = action.burn;
  const count = min + Math.floor(random() * (max - min + 1));
  const lengths = columns.map((column) => column.length);
  /** @type {BurnedCard[]} */
  const burns = [];
  for (let i = 0; i < count; i++) {
    const candidates = [];
    for (let c = 0; c < lengths.length; c++) {
      if (lengths[c] >= 1) candidates.push(c);
    }
    if (candidates.length === 0) break;
    const columnIndex = candidates[Math.floor(random() * candidates.length)];
    const cardIndex = lengths[columnIndex] - 1;
    burns.push({ columnIndex, cardIndex, card: columns[columnIndex][cardIndex] });
    lengths[columnIndex] -= 1;
  }
  return burns;
}

/**
 * 燃えた札を、並びの順に列の一番上から取り除いて捨て札の末尾へ移す（渡された配列を書き換える）。山札の補充はしない（次のターンの頭に `Game.advancePhase` が行う）。
 * @param {import('./card.js').Card[][]} columns 列（書き換える）
 * @param {import('./card.js').Card[]} discard 捨て札（書き換える）
 * @param {BurnedCard[]} burns 燃える札の並び
 * @returns {void}
 */
export function applyBurns(columns, discard, burns) {
  for (const burn of burns) {
    discard.push(columns[burn.columnIndex].pop());
  }
}
