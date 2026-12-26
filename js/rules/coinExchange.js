/**
 * 責務: 金貨を「換わる先」の物（弓兵・罠）に換える計算（何個増えて、金貨がいくつ余るか）と、換わる先の一覧。金貨を換える計算はここだけ。
 * ルール層の純粋な計算で、何も import せず、乱数は呼ばず、引数は書き換えない。
 */

/*
 * 呼ぶ道（金貨を換える控えの英雄が効いている間。どれも `exchangeCoins` を通る）
 * - 控えに置いた: `Game.hold` の最後 → `Game.enlistCoins`
 * - 別の英雄が控えを離れて効くようになった: `Game.placeFromHand` の最後 → `Game.enlistCoins`
 * - 放った（総攻撃の1列ごと・ひとりでの放ちを含む。魅了は呼ばない）: `Game.releaseColumn` でゲージに足した後 → `Game.enlistCoins`
 * - ターンの頭・控えに戻った: `Game.advancePhase` → `phase.js` の `computePhaseStart`
 * - 始まりの場面で英雄が替わった: `Game.takeHeroes` → `phase.js` の `phaseStartShift`
 * - DEBUG の「すべて外す」で効くようになった: `debugControls.js` の `clearAllUpgrades` → `Game.enlistCoins`
 *
 * 換わる先を足すときに書き足す所（どの英雄がどれに換えるかは、英雄のスキルデータの表の `enlist_into`）
 * - このファイルの `COIN_GOODS` に名前を1つ
 * - `Game.js`: 同じ名前の数の項目と、`spawnEnemy` で 0 に戻す行
 * - `suspendData.js`: 中断データの項目
 * - `js/scenes/BoardScene.js`: `goodsNow()`（今の換わる先ごとの数）に同じ名前の項目
 * - `js/view/topGaugeView.js`: 換わる先の見え方の表
 * - 盤面と攻防の描画（数字・絵）
 */

/**
 * 換わる先の名前の一覧。名前は `Game` の数の項目の名前と同じ。
 * @type {ReadonlyArray<string>}
 */
export const COIN_GOODS = Object.freeze(['bowmen', 'traps']);

/**
 * 換わる先ごとの数（`COIN_GOODS` の名前をすべて持ち、なければ 0）。
 * @typedef {Object} GoodsCounts
 * @property {number} bowmen 弓兵の人数
 * @property {number} traps 罠の数
 */

/**
 * 金貨を換える。上限はない。
 * @param {number} coins 金貨の量（0 以上）
 * @param {number} per 1つに換える金貨の量（1 以上）
 * @returns {{ count: number, left: number }} 増える数と、余る金貨
 */
export function exchangeCoins(coins, per) {
  const count = Math.floor(coins / per);
  return { count, left: coins - count * per };
}

/**
 * 換わる先 `into` が `count`、ほかは 0 の数を作る。
 * @param {string|null} into 換わる先（`COIN_GOODS` の名前。換えないなら `null` で、全部 0）
 * @param {number} count 増える数
 * @returns {GoodsCounts} 換わる先ごとの数（呼ぶたびに新しい）
 * @throws {Error} `into` が `null` でも `COIN_GOODS` の名前でもないとき
 */
export function goodsOf(into, count) {
  if (into !== null && !COIN_GOODS.includes(into)) throw new Error(`goodsOf: unknown coin goods "${into}"`);
  return /** @type {GoodsCounts} */ (Object.fromEntries(COIN_GOODS.map((name) => [name, name === into ? count : 0])));
}
