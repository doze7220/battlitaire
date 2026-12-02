/**
 * 責務: 敵の攻撃が城より前に当たる自軍のゲージの並び（当たる順）と空振りの、行動からの引き方と、並びに沿った受け止めの量の計算（ルール層。何も import しない）。
 * 当たる順・空振りはここだけで引き・求め、攻防の計算（`battle.js`）・入力の組み立て（`enemyBattle.js`）はこの結果を使う。画面・演出は予告・出来事の項目を読むだけで決め直さない。
 */

/**
 * 敵の攻撃を受け止められる自軍のゲージの識別子（攻防の計算の入力 `BattleInput` が持つゲージ）。
 * `RULES.gauges`（`config.js`。ゲージの識別子と並び順で `muscle` を含む）とは別の一覧で、意味も別（攻防の入力が持つ、攻撃を受け止められるゲージ）。
 * @type {readonly string[]}
 */
export const STRIKE_GAUGES = Object.freeze(['attack', 'defense', 'heal']);

/**
 * 行動（予告）の当たる順を返す。行動が `strikeOrder` を持てばそれ、持たなければ設定の既定。
 * @param {{ strikeOrder?: readonly string[] }} action 敵の行動か予告
 * @param {{ strikeOrder: readonly string[] }} config ルールの設定（`RULES`。既定の `strikeOrder` を持つ）
 * @returns {readonly string[]} 城より前に攻撃を受け止めるゲージの並び（先に当たる順）
 */
export function strikeOrderOf(action, config) {
  return action.strikeOrder ?? config.strikeOrder;
}

/**
 * 行動（予告）が空振りの行動か（このターンの攻防で自軍の剣が敵に当たらない）。
 * @param {{ evade?: boolean }} action 敵の行動か予告
 * @returns {boolean} `evade` が `true` なら真
 */
export function isEvading(action) {
  return action.evade === true;
}

/**
 * 当たる順の形として正しいか（空でない配列で、全部が `STRIKE_GAUGES` の文字で、重なりがない）。例外は投げない。
 * @param {unknown} value 確かめる値
 * @returns {boolean} 正しければ真
 */
export function isStrikeOrderShape(value) {
  if (!Array.isArray(value) || value.length === 0) return false;
  if (!value.every((gauge) => typeof gauge === 'string' && STRIKE_GAUGES.includes(gauge))) return false;
  return new Set(value).size === value.length;
}

/**
 * 受け止めの結果。
 * @typedef {Object} StrikeAbsorb
 * @property {{ attack: number, defense: number, heal: number }} taken ゲージごとに受け止めた量
 * @property {Array<{ gauge: string, amount: number }>} steps 受け止めの並び（量が 1 以上のものだけ。並びの順）
 * @property {number} rest 受け止めきれず城へ向かう残り
 */

/**
 * 攻撃の量 `total` を、並び `order` の順に、ゲージの値 `pools` で受け止める。
 * 各ゲージは `min(そのゲージの値, 残り)` を受け止め、残りを次へ渡す。並びにないゲージ・値 0 のゲージは何もしない（飛ばす）。
 * 並びの中で同じゲージが重なっても、受け止めた分を引いた残りの値までしか受け止めない。引数は書き換えない。
 * `STRIKE_GAUGES` にない識別子が並びにあれば Error を投げる。
 * 例（攻撃 17、修理 5・剣 8・盾 6、並び [修理, 剣]）: 修理 5・剣 8・盾 0、steps は 修理 5 → 剣 8、残り 4。
 * @param {readonly string[]} order 当たる順（`strikeOrderOf` の戻り値）
 * @param {{ attack: number, defense: number, heal: number }} pools ゲージの値（0以上の整数）
 * @param {number} total 攻撃の量（0以上の整数。ふつうの攻撃に襲う子を足した量）
 * @returns {StrikeAbsorb} 受け止めの結果
 */
export function absorbStrike(order, pools, total) {
  const taken = { attack: 0, defense: 0, heal: 0 };
  /** @type {Array<{ gauge: string, amount: number }>} */
  const steps = [];
  let rest = total;
  for (const gauge of order) {
    if (!STRIKE_GAUGES.includes(gauge)) throw new Error(`未知の受け止めるゲージ: ${gauge}`);
    const amount = Math.min(pools[gauge] - taken[gauge], rest);
    if (amount <= 0) continue;
    taken[gauge] += amount;
    rest -= amount;
    steps.push({ gauge, amount });
  }
  return { taken, steps, rest };
}
