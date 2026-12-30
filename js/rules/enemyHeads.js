/**
 * 責務: 首を持つ敵の、首の数・噛む先・噛みつきの首ごとへの割り振りと城の分・一斉攻撃の首1本の量（ふつうの攻撃の割合）・全回復の量の計算と、中断データの予告の首の項目の形の確かめ（ルール層。`js/rules/` の中だけ import する）。
 * 首を持たない敵（`spec.heads` がない）では `null`・0 を返す（形の確かめは、`bites`・`bitePercent`・`regenIn` がないときだけ通す）だけで何もしない。画面・演出は値を読むだけで、ここで決めた式を書き写さない。首の数・噛む先・割り振り・全回復の量を求めるのはここだけ。
 */

import { STRIKE_GAUGES, absorbStrike } from './enemyStrike.js';

/**
 * 噛む先が城であることを表す識別子（`EnemyHeadsSpec.aims` の値、`biteTargetsOf` の `target`）。
 * @type {string}
 */
export const BITE_CASTLE = 'castle';

/**
 * 今の HP での首の数を返す。
 * 式: `hp <= 0 ? 0 : ceil(n × hp ÷ maxHp)`（`n` は `spec.heads.aims.length`）。首を持たない敵は `null`。
 * 例（HP 84・4本）: HP 64〜84 で4本、43〜63 で3本、22〜42 で2本、1〜21 で1本、0 で0本。
 * @param {{ heads?: { aims: readonly string[] } }} spec 敵の種類の設定
 * @param {number} hp 今の HP
 * @param {number} maxHp 今の最大 HP
 * @returns {number|null} 首の数。首を持たない敵は `null`
 */
export function headCountOf(spec, hp, maxHp) {
  if (!spec.heads) return null;
  if (hp <= 0) return 0;
  return Math.ceil((spec.heads.aims.length * hp) / maxHp);
}

/**
 * 首の見え方の値。
 * @typedef {Object} HeadsView
 * @property {number} count 今の首の数（`headCountOf` と同じ）
 * @property {number} total 首の最大の数（`aims` の長さ）
 * @property {readonly string[]} aims 首ごとの狙い（並びの順が首の番号）
 * @property {number[]} fallAt 首ごとの落ちる境目の HP。首 i は `hp > fallAt[i]` のときにいる
 */

/**
 * 首の見え方の値を返す。`fallAt[i] = floor(i × maxHp ÷ n)`。首 i は `hp > fallAt[i]` のときにいる。
 * 画面・演出は `fallAt` と表示の HP を比べるだけで、式を書き写さない。首を持たない敵は `null`。
 * 例（84・4本）: `fallAt` は `[0, 21, 42, 63]`。
 * @param {{ heads?: { aims: readonly string[] } }} spec 敵の種類の設定
 * @param {number} hp 今の HP
 * @param {number} maxHp 今の最大 HP
 * @returns {HeadsView|null} 首の見え方の値。首を持たない敵は `null`
 */
export function headsView(spec, hp, maxHp) {
  if (!spec.heads) return null;
  const aims = spec.heads.aims;
  const n = aims.length;
  const fallAt = aims.map((_, i) => Math.floor((i * maxHp) / n));
  return { count: headCountOf(spec, hp, maxHp), total: n, aims, fallAt };
}

/**
 * 首ごとの噛む先。
 * @typedef {Object} BiteTarget
 * @property {number} head 首の番号（0 から）
 * @property {string} aim 首の狙い（`aims[head]`）
 * @property {string} target 噛む先（`STRIKE_GAUGES` のゲージか `BITE_CASTLE`）
 * @property {number} amount 首の量（予告の `bites[head].amount`）
 */

/**
 * 予告の首ごとに噛む先を決める。呼ぶのは `Game.biteTargets()` だけで、攻防（`enemyBattle.js`）と予告の札はその値を読む。噛む先をほかで決め直さない。
 * 首 k の噛む先: `aims[k]` から後ろの並びのうち `BITE_CASTLE` より前にあるゲージを順に見て、`gauges[ゲージ] >= 1` の最初のもの。なければ城。
 * 狙いが城ならいつも城。噛みつき（首1本）は首 0 の狙いから見る。
 * 例: 首3本（盾・剣・修理）・陣地は盾だけ → 盾・城・城。首4本・盾 0・剣あり → 盾の首は剣。
 * 首を持たない敵・予告が `null`・予告に `bites` がないときは `null`。予告の `bites` が設定の `aims` より長ければ Error を投げる。引数は書き換えない。
 * @param {{ heads?: { aims: readonly string[] } }} spec 敵の種類の設定
 * @param {{ bites?: ReadonlyArray<{ amount: number }> }|null} intent 敵の予告
 * @param {{ attack: number, defense: number, heal: number }} gauges 今の陣地のゲージの値
 * @returns {BiteTarget[]|null} 首ごとの噛む先。上の場合は `null`
 */
export function biteTargetsOf(spec, intent, gauges) {
  if (!spec.heads || !intent || !Array.isArray(intent.bites)) return null;
  const aims = spec.heads.aims;
  return intent.bites.map((bite, head) => {
    const aim = aims[head];
    if (aim === undefined) throw new Error(`首の狙いがない: 首 ${head}`);
    let target = BITE_CASTLE;
    for (const candidate of aims.slice(head)) {
      if (candidate === BITE_CASTLE) break;
      if (gauges[candidate] >= 1) {
        target = candidate;
        break;
      }
    }
    return { head, aim, target, amount: bite.amount };
  });
}

/**
 * 噛みつきの受け止めの結果（`absorbStrike` の戻り値の形に `heads` を足したもの）。
 * @typedef {Object} BiteAbsorb
 * @property {{ attack: number, defense: number, heal: number }} taken ゲージごとに受け止めた量
 * @property {Array<{ gauge: string, amount: number }>} steps 受け止めの並び（量が 1 以上のゲージだけ。首の番号の順で最初に出たゲージの順）
 * @property {number} rest 受け止めきれず城へ向かう量の合計
 * @property {Array<{ head: number, aim: string, target: string, amount: number, bulwark?: number, taken: number, castle: number }>} heads 首ごとの結果（`bulwark + taken + castle = amount`。`bulwark` は先頭で受け止める兵が受けた量で、1 以上の首だけが持つ）
 */

/**
 * 噛みつきを陣地で受け止める。ゲージごとの受け止めの量は `absorbStrike` で求め、ここでは首ごとへの割り振りと城の分だけを決める。
 * 噛む先がゲージの首をゲージごとにまとめ、`absorbStrike([ゲージ], pools, 首の量の合計)` の `taken[ゲージ]` を、首の番号の順に首の量まで割り振る。
 * 並びがそのゲージ1つなので、受けきれない分はほかのゲージへ回らず城へ向かう（`rest`）。城を噛む首の量は全部が城。
 * 例（首3本（盾・剣・修理）・量 6・5・7・陣地は盾 4 だけ）: 盾が 4 受け止め、`rest` は 2 + 5 + 7 = 14。
 * `shielded`（先頭で受け止める兵が受けた量。`absorbBulwark` の `taken`）は、陣地より先に、首の番号の順に首の量まで割り振って引き、残りを上の計算に通す（城を噛む首も引く）。
 * 引いた量が 1 以上の首だけ、結果の行が `bulwark` を持つ（`amount` は元の量のまま）。
 * 例（同じ首で `shielded` 8）: 盾の首は 6 を引いて残り 0、剣の首は 2 を引いて残り 3。盾は何も受けず、`rest` は 3 + 7 = 10。
 * 引数は書き換えない。
 * @param {BiteTarget[]} bites `biteTargetsOf` の戻り値
 * @param {{ attack: number, defense: number, heal: number }} pools ゲージの値（0以上の整数）
 * @param {number} [shielded] 陣地より先に受けた量（0以上の整数。省くと 0）
 * @returns {BiteAbsorb} 受け止めの結果
 */
export function absorbBites(bites, pools, shielded = 0) {
  const taken = { attack: 0, defense: 0, heal: 0 };
  /** @type {Array<{ gauge: string, amount: number }>} */
  const steps = [];
  /** @type {Record<string, number>} */
  const left = {};
  let shieldLeft = shielded;
  const bulwarks = bites.map((bite) => {
    const amount = Math.min(shieldLeft, bite.amount);
    shieldLeft -= amount;
    return amount;
  });
  for (const gauge of STRIKE_GAUGES) {
    const sum = bites.reduce((total, bite, i) => (bite.target === gauge ? total + bite.amount - bulwarks[i] : total), 0);
    left[gauge] = absorbStrike([gauge], pools, sum).taken[gauge];
  }
  let rest = 0;
  const heads = bites.map((bite, i) => {
    const incoming = bite.amount - bulwarks[i];
    let takenByHead = 0;
    if (STRIKE_GAUGES.includes(bite.target)) {
      takenByHead = Math.min(incoming, left[bite.target]);
      left[bite.target] -= takenByHead;
      taken[bite.target] += takenByHead;
      if (takenByHead >= 1 && !steps.some((step) => step.gauge === bite.target)) {
        steps.push({ gauge: bite.target, amount: 0 });
      }
    }
    const castle = incoming - takenByHead;
    rest += castle;
    const shield = bulwarks[i] >= 1 ? { bulwark: bulwarks[i] } : {};
    return { head: bite.head, aim: bite.aim, target: bite.target, amount: bite.amount, ...shield, taken: takenByHead, castle };
  });
  for (const step of steps) step.amount = taken[step.gauge];
  return { taken, steps, rest, heads };
}

/**
 * 首1本の量を、ふつうの攻撃の量（加算・激昂をかけた後）の割合から求める。割合を持たない予告（噛みつき）は量をそのまま返す。
 * 式: `floor((量 × 割合 + 99) ÷ 100)`（首ごとに切り上げ。整数だけで計算する）。`createIntent`・`refreshIntent` の両方がこれを呼び、式をほかに書かない。
 * 例（量 18・割合 40）: 18 × 40 ÷ 100 = 7.2 → 8。
 * @param {number} amount ふつうの攻撃の量（加算の後・激昂をかけて切り捨てた後の 0 以上の整数）
 * @param {number|undefined} bitePercent 割合（0〜100 の整数。予告の `bitePercent`。無ければ割合をかけない）
 * @returns {number} 首1本の量（0 以上の整数）
 */
export function biteShareOf(amount, bitePercent) {
  if (bitePercent === undefined) return amount;
  return Math.floor((amount * bitePercent + 99) / 100);
}

/**
 * 全回復で増える HP を返す。`regen` が真で `hp > 0` なら `maxHp - hp`、ほかは 0。
 * @param {boolean} regen 全回復する攻防か（`isRegenerating` の値）
 * @param {number} hp 攻防の後の HP
 * @param {number} maxHp 最大 HP
 * @returns {number} 増える HP（0 以上）
 */
export function regenAmountOf(regen, hp, maxHp) {
  return regen && hp > 0 ? maxHp - hp : 0;
}

/**
 * 予告が、この攻防の終わりに全回復する準備か（`regenIn === 1`）。攻防（`enemyBattle.js`）が呼ぶ。
 * @param {{ regenIn?: number }|null} intent 敵の予告
 * @returns {boolean} 全回復する攻防なら真
 */
export function isRegenerating(intent) {
  return intent?.regenIn === 1;
}

/**
 * 中断データの予告の `bites`・`bitePercent`・`regenIn` の形が正しいか（どんな値でも例外を投げない。設定の数値とは比べない）。`suspendData.js` が呼ぶ。
 * - 首を持たない敵（`spec.heads` がない）: `bites`・`bitePercent`・`regenIn` がどれも `undefined` のときだけ通す。
 * - 首を持つ敵: `bites` は `undefined` か、長さ 1〜`aims.length` の配列。要素は `baseAmount`・`amount` ちょうどこの 2 つのキーで、どちらも 0 以上の整数のオブジェクト（null・配列でない）。
 *   `bitePercent`（一斉攻撃の割合）は `undefined` か、`bites` があるときの 0 以上の整数。`regenIn` は `undefined` か 1 以上の整数。
 * @param {{ heads?: { aims: readonly string[] } }} spec 敵の種類の設定
 * @param {unknown} intent 中断データの敵の予告（形は `suspendData.js` が先に確かめる）
 * @returns {boolean} 形が合えば true
 */
export function isIntentHeadsShape(spec, intent) {
  if (typeof intent !== 'object' || intent === null || Array.isArray(intent)) return false;
  const { bites, bitePercent, regenIn } = /** @type {{ bites?: unknown, bitePercent?: unknown, regenIn?: unknown }} */ (intent);
  if (!spec.heads) return bites === undefined && bitePercent === undefined && regenIn === undefined;
  if (regenIn !== undefined && !(Number.isInteger(regenIn) && /** @type {number} */ (regenIn) >= 1)) return false;
  if (bitePercent !== undefined) {
    if (bites === undefined || !(Number.isInteger(bitePercent) && /** @type {number} */ (bitePercent) >= 0)) return false;
  }
  if (bites === undefined) return true;
  if (!Array.isArray(bites) || bites.length < 1 || bites.length > spec.heads.aims.length) return false;
  return bites.every((bite) => {
    if (typeof bite !== 'object' || bite === null || Array.isArray(bite)) return false;
    const keys = Object.keys(bite);
    if (keys.length !== 2 || !Object.hasOwn(bite, 'baseAmount') || !Object.hasOwn(bite, 'amount')) return false;
    return Number.isInteger(bite.baseAmount) && bite.baseAmount >= 0 && Number.isInteger(bite.amount) && bite.amount >= 0;
  });
}
