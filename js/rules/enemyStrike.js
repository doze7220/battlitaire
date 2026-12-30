/**
 * 責務: 敵の攻撃が城より前に当たる自軍のゲージの並び（当たる順）と空振りの、行動からの引き方と、先頭で受け止める兵（勇者）・並びに沿った受け止め・城の手前の受け止め（罠・弓兵・結界）の順と量の計算（ルール層。import は `trapGuard.js` だけ）。
 * 当たる順・空振り・勇者の受け止め・城の手前の受け止めはここだけで引き・求め、攻防の計算（`battle.js`）・入力の組み立て（`enemyBattle.js`）はこの結果を使う。画面・演出は予告・出来事の項目を読むだけで決め直さない。罠で防げるかは `trapGuard.js` に聞く。
 */

import { trapsStop } from './trapGuard.js';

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

/**
 * 先頭で受け止める兵（勇者）の受け止めの結果。
 * @typedef {Object} BulwarkAbsorb
 * @property {number} taken 受けた量
 * @property {number} minions 受けた量のうち子の分
 * @property {number} rest 受けきれず、当たる順の受け止めへ進む量
 * @property {number} restMinions 進む量のうち子の分（渡された子の量から受けた子の分を引いた残り）
 * @property {number} left このターンにあと受けられる量
 */

/**
 * 攻撃の量 `total` を、当たる順（`absorbStrike`）・石の盾・城の手前（`absorbFront`）のどれよりも先に、勇者の残り `left` まで受ける。引数は書き換えない。
 * 受けても勇者は倒れず、剣の量も減らない。子がいる攻撃は子が先に当たる。
 * 同じターンに続けて呼ぶときは、返った `left` を次に渡す（1ターンに受ける合計は、初めの `left`＝勇者の強さの合計を超えない）。
 * 呼ぶのは `battle.js` の「敵の攻撃の側」と「兵器の一撃」の2か所だけ。穴掘りの直接攻撃では呼ばない（素通り）。
 * 例（残り 40、攻撃 25 → 兵器 20）: 25 を受けて残り 15、次に 15 を受けて 5 が先へ進む。
 * @param {number} left このターンにあと受けられる量（0以上の整数。勇者がいなければ 0）
 * @param {number} total 攻撃の量（0以上の整数。子を含む）
 * @param {number} [minions] `total` のうち子の量（0以上 `total` 以下の整数。省くと 0）
 * @returns {BulwarkAbsorb} 受け止めの結果
 */
export function absorbBulwark(left, total, minions = 0) {
  const taken = Math.min(left, total);
  const takenMinions = Math.min(minions, taken);
  return { taken, minions: takenMinions, rest: total - taken, restMinions: minions - takenMinions, left: left - taken };
}

/**
 * 城の手前の受け止めの順（自軍のゲージの受け止め・守りを越えて城へ向かう量を、城の被害の前に受けるもの）。当たり方ごとに、先に受ける順の並び。
 * `strike` は敵の攻撃の側（先制の後・首ごとの噛みつき・デスを含む）、`siege` は兵器の一撃、`raid` は穴掘りの直接攻撃。
 * 識別子は `traps`（罠。1つが量 1 を受けて消える）・`bowmen`（弓兵。1人が量 1 を受けて落ちる）・`barrier`（結界）。罠は3つの並びの全部に書き、罠で防げない攻撃では `frontOrderOf` が抜く。
 * 勇者の受け止め（`absorbBulwark`）はこの並びに入れない。`strike` と `siege` ではこの並びより先（当たる順の受け止めよりも先）に受け、`raid` は勇者を素通りする。
 * 受け止めを1つ足すときは、ここの並びに1語、`battle.js` の残りの組と出来事の種類の表に1項目を足す。
 * 外へは出さず、並びは `frontOrderOf` でだけ引く。
 */
const FRONT_ORDERS = Object.freeze({
  strike: Object.freeze(['traps', 'bowmen', 'barrier']),
  siege: Object.freeze(['traps', 'bowmen', 'barrier']),
  raid: Object.freeze(['traps', 'barrier']),
});

/**
 * 当たり方と行動の中の種類の、城の手前の受け止めの順を返す。罠で防げない攻撃（`trapGuard.js` の `trapsStop` が偽）は、罠を抜いた並び。
 * @param {'strike'|'siege'|'raid'} hit 当たり方
 * @param {string} [variant] 敵の行動の中の種類（`strike` のときだけ。省くとふだんの攻撃）
 * @returns {readonly string[]} 先に受ける順の並び
 * @throws {Error} 知らない当たり方・指定のない種類のとき
 */
export function frontOrderOf(hit, variant) {
  const stopped = trapsStop(hit, variant);
  const order = FRONT_ORDERS[hit];
  return stopped ? order : Object.freeze(order.filter((name) => name !== 'traps'));
}

/**
 * 城の手前の受け止めの結果。
 * @typedef {Object} FrontAbsorb
 * @property {Record<string, number>} taken 受け止めごとの受けた量（`pools` の全部の項目を持つ。受けていなければ 0）
 * @property {number} rest 受け止めきれず城へ向かう残り
 */

/**
 * 城の手前で、量 `total` を並び `order` の順に、残っている量 `pools` まで受け止める。引数は書き換えない。
 * `pools` にない識別子が並びにあれば Error を投げる。
 * 例（量 10、弓兵 3・結界 5、並び [弓兵, 結界]）: 弓兵 3・結界 5、残り 2。
 * @param {readonly string[]} order 受ける順（`frontOrderOf` の値）
 * @param {Readonly<Record<string, number>>} pools 受け止めごとの残っている量（0以上の整数）
 * @param {number} total 受ける量（0以上の整数）
 * @returns {FrontAbsorb} 受け止めの結果
 */
export function absorbFront(order, pools, total) {
  const taken = Object.fromEntries(Object.keys(pools).map((name) => [name, 0]));
  let rest = total;
  for (const name of order) {
    if (!Object.hasOwn(pools, name)) throw new Error(`未知の城の手前の受け止め: ${name}`);
    const amount = Math.min(pools[name] - taken[name], rest);
    if (amount <= 0) continue;
    taken[name] += amount;
    rest -= amount;
  }
  return { taken, rest };
}
