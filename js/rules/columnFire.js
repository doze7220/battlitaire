/**
 * 責務: 列に残る火の決まり（どの列に残るか・置いたら消えるか・いつ消えるか・形の確かめ）だけを持つ（純粋なルール。乱数は使わず、引数を書き換えない）。状態は敵の `columnFires`。決めるのはここだけ（ほかで数え直さない）。
 */

/**
 * 攻防で火が残る列を返す。火を残すブレス（`burn.fire`）なら、札が1枚もない列の番号を小さい順に並べる。
 * どの列に火が残るかはここだけで決める（燃える札の並びから求めず、ほかで数え直さない）。
 * @param {{ burn?: import('./config.js').BurnSpec }} action 敵の行動の予告
 * @param {import('./card.js').Card[][]} columns 攻防の頭の列（札が燃える時点の列。`[0]` が一番下）
 * @returns {number[]} 火が残る列の番号（小さい順）。火を残さない行動は `[]`
 */
export function planColumnFires(action, columns) {
  if (action.burn?.fire !== true) return [];
  return columns.flatMap((column, columnIndex) => (column.length === 0 ? [columnIndex] : []));
}

/**
 * 列に火があるかを返す。
 * @param {number[]} fires 火のある列の番号の並び
 * @param {number} c 列の番号
 * @returns {boolean} 火があれば true
 */
export function isColumnOnFire(fires, c) {
  return fires.includes(c);
}

/**
 * 列に札を置いた後の火を返す（置いた列の火は消える）。
 * @param {number[]} fires 火のある列の番号の並び
 * @param {number} c 札を置いた列の番号
 * @returns {number[]} `c` を除いた新しい並び
 */
export function columnFiresAfterLanding(fires, c) {
  return fires.filter((column) => column !== c);
}

/**
 * 攻防の後の火を返す。敵を倒した・決着がついた攻防では火はなく、ほかはこの攻防で残った火だけになる。
 * 攻防の後は、前の火に足さずにこの戻り値で入れ直す（前の火はここで消える。残りのターンは数えない）。
 * @param {{ enemyDefeated: boolean, outcome: 'lose'|null, columnFires: number[] }} calc 攻防の計算結果
 * @returns {number[]} 攻防の後の火の新しい並び
 */
export function columnFiresAfterBattle(calc) {
  if (calc.enemyDefeated || calc.outcome !== null) return [];
  return [...calc.columnFires];
}

/**
 * 列の数を減らした後の火を返す（なくなった列の火は消える）。
 * @param {number[]} fires 火のある列の番号の並び
 * @param {number} count 減らした後の列の数
 * @returns {number[]} `count` 以上の番号を除いた新しい並び
 */
export function columnFiresWithin(fires, count) {
  return fires.filter((column) => column < count);
}

/**
 * 値が火のある列の番号の並びの形（0 以上の整数が小さい順に重なりなく並ぶ配列）かを返す。
 * @param {unknown} value 調べる値
 * @returns {boolean} 形が合えば true
 */
export function isColumnFiresShape(value) {
  return Array.isArray(value)
    && value.every((column, at) => Number.isInteger(column) && column >= 0 && (at === 0 || column > value[at - 1]));
}

/**
 * 火の並びが列と食い違わないかを返す（どの番号も列の範囲の中で、その列に札がない）。形は `isColumnFiresShape` で先に確かめる。
 * @param {number[]} fires 火のある列の番号の並び
 * @param {import('./card.js').Card[][]} columns 列
 * @returns {boolean} 食い違わなければ true
 */
export function isColumnFiresConsistent(fires, columns) {
  return fires.every((column) => columns[column]?.length === 0);
}
