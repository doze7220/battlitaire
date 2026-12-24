/**
 * 責務: 今の敵との戦闘の記録（使ったターン数・城が被害を受けたか・放った一番長い区切りの枚数）の生成・足し・形の確かめ、記録に数える区切りの選び方、攻防で城が被害を受けたかの判定（純粋）。
 * 点の項目の判定そのものは持たない（`score.js` の計算の表が読む戦闘の事実だけを持つ）。
 */

/**
 * 城の被害になる出来事の種類（敵の攻撃の被害と、兵器の攻撃と、穴掘りの直接攻撃）。
 * @type {ReadonlySet<string>}
 */
const CASTLE_DAMAGE_EVENTS = new Set(['castleDamage', 'siegeFire', 'burrowRaid']);

/**
 * 今の敵との戦闘の記録。
 * @typedef {Object} BattleRecord
 * @property {number} turns 使ったターン数（攻防を解決した回数）。
 * @property {boolean} castleDamaged 城が1度でも被害を受けたか（一度 true になったら戻らない）。
 * @property {number} longestRun その戦闘で放った一番長い区切りの枚数（記録に数える区切り（`countedSegmentsOf` で選んだ並び）だけで求める）。
 */

/**
 * 新しい戦闘の記録を作る。
 * @returns {BattleRecord} 空の記録
 */
export function createBattleRecord() {
  return { turns: 0, castleDamaged: false, longestRun: 0 };
}

/**
 * 区切りの並びの枚数（`count`）の最大を返す。
 * @param {ReadonlyArray<{count: number}>} segments 区切りの並び
 * @returns {number} 最大の枚数（空なら 0）
 */
export function longestSegmentOf(segments) {
  let longest = 0;
  for (const segment of segments) longest = Math.max(longest, segment.count);
  return longest;
}

/**
 * 記録に数える区切りを選ぶ（記録に数える区切りを決めるのはここだけ。引数は書き換えない）。
 * 石像・残り火のせいで兵が全員消えた区切り（消えた人数（精鋭を含む）が放った人数 `amount` 以上）を除く。1人でも残れば数える。
 * `vanished` が `null`（石像も残り火もない・消える数が 0）なら `segments` をそのまま返す。4スートそろいは区切りに入らない。
 * @param {ReadonlyArray<{count: number, amount: number}>} segments 放った区切りの並び
 * @param {import('./enemyStone.js').VanishedTroops|null} vanished 石像・残り火で消えた兵（なければ `null`）
 * @returns {ReadonlyArray<{count: number, amount: number}>} 記録に数える区切りの並び
 */
export function countedSegmentsOf(segments, vanished) {
  if (vanished === null) return segments;
  return segments.filter((segment, i) => (vanished.segments[i]?.people ?? 0) < segment.amount);
}

/**
 * 放ったときの区切りを記録に足す（引数は書き換えない。計算は渡された並びの最大だけ）。
 * @param {BattleRecord} record 今の記録
 * @param {ReadonlyArray<{count: number}>} segments 記録に数える区切りの並び（`countedSegmentsOf` で選んだ並び）
 * @returns {BattleRecord} `longestRun` を更新した新しい記録
 */
export function recordRelease(record, segments) {
  return { ...record, longestRun: Math.max(record.longestRun, longestSegmentOf(segments)) };
}

/**
 * 攻防の出来事の並びで、城が被害を受けたか（城の被害になる出来事の量が 1 以上）。判定はここだけ（戦闘の記録と行動の積み上げが使う）。
 * @param {ReadonlyArray<{type: string, amount: number}>} events 攻防の出来事の並び
 * @returns {boolean} 被害を受けたら true
 */
export function isCastleDamaged(events) {
  return events.some((event) => CASTLE_DAMAGE_EVENTS.has(event.type) && event.amount >= 1);
}

/**
 * 1回の攻防を記録に足す（引数は書き換えない）。
 * 倒れずに残った攻防（出来事 `endure`）も `castleDamage`・`siegeFire`・`burrowRaid`（量 1 以上）があるので被害を受けた攻防になり、その戦闘の無傷の点は付かない。穴掘りの直接攻撃は `burrowRaid` の量（城の被害）が 1 以上のときだけ被害になる（守り・結界で受け止めて 0 なら無傷のまま）。
 * @param {BattleRecord} record 今の記録
 * @param {ReadonlyArray<{type: string, amount: number}>} events 攻防の出来事の並び
 * @returns {BattleRecord} `turns` を 1 足し、出来事に城の被害（`castleDamage`・`siegeFire`・`burrowRaid` の量が 1 以上）があれば `castleDamaged` を真にした新しい記録
 */
export function recordBattle(record, events) {
  return { ...record, turns: record.turns + 1, castleDamaged: record.castleDamaged || isCastleDamaged(events) };
}

/**
 * 値がプレーンなオブジェクト（配列でなく、プロトタイプが `Object.prototype` か `null`）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * 値が戦闘の記録の形か確かめる（例外を投げない）。
 * @param {unknown} value 確かめる値
 * @returns {boolean} プレーンなオブジェクトで、キーがちょうど3つ（`turns`・`castleDamaged`・`longestRun`）で、形が正しければ true
 */
export function isBattleRecord(value) {
  try {
    if (!isPlainObject(value)) return false;
    const keys = Object.keys(value);
    if (keys.length !== 3) return false;
    const record = /** @type {Record<string, unknown>} */ (value);
    return (
      Number.isInteger(record.turns) && /** @type {number} */ (record.turns) >= 0 &&
      typeof record.castleDamaged === 'boolean' &&
      Number.isInteger(record.longestRun) && /** @type {number} */ (record.longestRun) >= 0
    );
  } catch {
    return false;
  }
}
