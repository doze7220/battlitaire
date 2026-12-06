/**
 * 責務: 魅了（小）（攻防の頭に陣地の兵を奪い、敵の攻撃・防御に足すこと）の人数の抽選・奪う兵と足す量の求め方・攻防の入力・中断データの形の確かめ。
 * ルール層（渡された乱数だけを使い、ゲームの状態は書き換えない）。import は `amountRoll.js`・`enemyRaise.js`・`enemyCharm.js`・`heroes.js` だけ。
 */

import { rollAmount } from './amountRoll.js';
import { campElitePointsOf, troopPointsOf } from './enemyRaise.js';
import { heroPowersByGauge } from './heroes.js';
import { CHARM_USES, gaugeSuitOf } from './enemyCharm.js';

/**
 * 奪われた兵のゲージ1つ分。
 * @typedef {Object} BeguileTroop
 * @property {number} plain 奪われたふつうの兵の人数（ポイント 1 の精鋭を含む）
 * @property {number[]} elites 奪われた精鋭1体ずつのポイント（各 2 以上。昇順）
 * @property {number} points ポイントの合計（`plain` + Σ`elites`）
 * @property {string|null} suit そのゲージに加算するスート（`gaugeSuitOf`）
 * @property {'amount'|'defense'|null} use 敵に足す先（`CHARM_USES` の値。剣 `'amount'`・盾 `'defense'`。ほかは `null`＝敵の後ろで待って攻防の終わりに散る）
 */

/**
 * 魅了（小）で奪われた兵（攻防の入力 `beguile`・出来事 `beguile` の値）。
 * @typedef {Object} BeguileTaken
 * @property {Object<string, BeguileTroop>} troops 設定の `order` の各ゲージの奪われた兵（0 人のゲージも入る）
 * @property {{ amount: number, defense: number }} added 敵の攻撃・防御に足すポイント（`use` が `'amount'`・`'defense'` のゲージのポイントの合計）
 */

/**
 * 魅了（小）の奪う人数だけを引く（確率は引かない）。`rollAmount(setting.count, random)`（単位 1）を1回呼ぶ（乱数1回）。
 * 奪う人数を引くのはここだけ。呼ぶのは `rollBeguile` と `debugIntents.js` の `INTENT_TABLE.lure`（次の行動の指定）。
 * @param {import('./config.js').BeguileSpec} setting 魅了（小）の設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @returns {number} 奪う人数（`setting.count` の範囲の整数）
 */
export function rollBeguileCount(setting, random) {
  return rollAmount(setting.count, random);
}

/**
 * ふつうのターンの魅了（小）を抽選する。乱数の呼び方: 設定がない・`chance <= 0` は呼ばない。
 * そうでなければ `random() < chance` で1回、当たれば `rollBeguileCount` で人数を1回（続けて呼ぶ順は 確率 → 人数）。
 * 呼ぶのは `behaviors/lure.js` の `planNext` のふつうの枝だけ。
 * @param {import('./config.js').BeguileSpec|undefined} setting 魅了（小）の設定（`behavior.beguile`）
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @returns {number|null} 当たれば奪う人数、外れ・設定なしは `null`
 */
export function rollBeguile(setting, random) {
  if (!setting || setting.chance <= 0) return null;
  if (!(random() < setting.chance)) return null;
  return rollBeguileCount(setting, random);
}

/**
 * 攻防の頭の陣地の兵から、魅了（小）で奪う兵と敵に足す量を決める（純粋関数。乱数なし。`game` は書き換えない）。
 * 求めるのはここだけ（演出・画面は攻防の出来事 `beguile` を読むだけで数え直さない）。
 * - `setting.order` の順にゲージを回り、残りの人数が 0 になるまで奪う。金貨は `order` に入れない。自動兵士はゲージに入っているので区別しない。
 * - 各ゲージは `troopPointsOf`・`campElitePointsOf` の並び（陣地の英雄を含む）から、ふつうの兵の数 `plainPool = (people − elites) + （ポイント 1 の精鋭の数）` と
 *   精鋭のポイントの並び `elitePool = （ポイント 2 以上の精鋭。取り出した後に昇順に並べ直す）` を作る。この分け方は `enemyStone.js` の `campTroops` と同じ。変えるときは両方をそろえる。
 * - 同じゲージの中は、ふつうの兵を先に `min(left, plainPool)` 人、足りなければ精鋭を少ないポイントから奪う（英雄も精鋭1体として、ポイントの順に入る）。人数は精鋭1体も1人と数え、動く量はポイント。
 * - 奪う人数の合計が 0 なら `null`（空振り）。
 * 例: 盾 1・剣 5・ハンマー 2 の陣地で 3 人 → 盾 plain 1・剣 plain 2・ハンマー 0。`added = { amount: 2, defense: 1 }`。
 * @param {import('./config.js').BeguileSpec} setting 魅了（小）の設定
 * @param {number} count 奪う人数（予告の `beguile`）
 * @param {{ gauges: Object<string, number>, elites?: Object<string, { count: number, extra: number }>, heroTroops?: import('./heroes.js').HeroTroop[], config: Readonly<{ suits: readonly string[], suitGauge: Readonly<Object<string, string>> }> }} game ゲーム（攻防の頭の陣地。読むだけ）
 * @returns {BeguileTaken|null} 奪う兵と足す量。1人も奪えなければ `null`
 */
export function beguileTakenOf(setting, count, game) {
  let left = count;
  let total = 0;
  /** @type {Object<string, BeguileTroop>} */
  const troops = {};
  const added = { amount: 0, defense: 0 };
  const heroPowers = heroPowersByGauge(game.heroTroops ?? []);
  for (const gauge of setting.order) {
    const points = troopPointsOf(game.gauges[gauge] ?? 0, game.elites?.[gauge], heroPowers[gauge] ?? []);
    const all = campElitePointsOf(points);
    const elitePool = all.filter((point) => point >= 2).sort((a, b) => a - b);
    const plainPool = Math.max(0, points.people - points.elites) + all.filter((point) => point === 1).length;
    const plain = Math.min(left, plainPool);
    left -= plain;
    const elites = elitePool.slice(0, Math.min(left, elitePool.length));
    left -= elites.length;
    const sum = plain + elites.reduce((s, point) => s + point, 0);
    const use = CHARM_USES[gauge] ?? null;
    troops[gauge] = { plain, elites, points: sum, suit: gaugeSuitOf(gauge, game.config), use };
    total += plain + elites.length;
    if (use !== null) added[use] += sum;
  }
  if (total === 0) return null;
  return { troops, added };
}

/**
 * 攻防の入力 `beguile` を作る（`enemyBattle.js` の `BATTLE_INPUTS` の行。乱数は呼ばない）。
 * 予告が `beguile` を持たなければ `null`（魅了（小）を持たない敵・ターンは通るだけ）。
 * 持つのに設定がない・予告が攻撃でなければ Error。
 * @param {{ behavior: { beguile?: import('./config.js').BeguileSpec } }} spec 敵の種類の設定
 * @param {{ kind: string, beguile?: number }} intent 予告
 * @param {Parameters<typeof beguileTakenOf>[2]} game ゲーム（攻防の頭の陣地。読むだけ）
 * @returns {BeguileTaken|null} 奪う兵と足す量。魅了（小）なし・空振りは `null`
 */
export function beguileBattleInput(spec, intent, game) {
  if (intent.beguile === undefined) return null;
  if (!spec.behavior.beguile) throw new Error('beguileBattleInput: the intent has beguile but the enemy spec has no behavior.beguile');
  if (intent.kind !== 'attack') throw new Error(`beguileBattleInput: beguile requires an attack intent (got ${intent.kind})`);
  return beguileTakenOf(spec.behavior.beguile, intent.beguile, game);
}

/**
 * 中断データの敵の予告の `beguile` の形が正しいか（どんな値でも例外を投げない）。
 * `beguile` がなければ true。あれば、敵の設定に `behavior.beguile` があり、予告が `kind: 'attack'` で、`beguile` が 1 以上の整数のときだけ true。
 * `isIntentShape` は敵の種類を取らないので、`beguile` はここで確かめる（`FIELDS.enemy.check` が呼ぶ）。
 * @param {{ behavior?: { beguile?: unknown } }} spec 敵の種類の設定
 * @param {{ kind?: unknown, beguile?: unknown }|null|undefined} intent 同じ敵の予告
 * @returns {boolean} 形が合えば true
 */
export function isIntentBeguileShape(spec, intent) {
  if (!intent || intent.beguile === undefined) return true;
  if (!spec?.behavior?.beguile || intent.kind !== 'attack') return false;
  return Number.isInteger(intent.beguile) && /** @type {number} */ (intent.beguile) >= 1;
}
