/**
 * 責務: 魅了（小）（攻防の頭に陣地の兵を奪い、敵の攻撃・防御に足すこと）の人数の抽選・奪う兵と足す量（奪われる抜ける兵と受け止める勇者の強さも）の求め方・攻防の入力・中断データの形の確かめ。
 * ルール層（渡された乱数だけを使い、ゲームの状態は書き換えない）。import は `amountRoll.js`・`enemyRaise.js`・`enemyCharm.js`・`heroes.js` だけ。
 */

import { rollAmount } from './amountRoll.js';
import { splitCampTroops } from './enemyRaise.js';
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
 * - 各ゲージは `enemyRaise.js` の `splitCampTroops`（陣地の英雄を含む。`enemyStone.js` の `campTroops` と同じ関数）で、
 *   ふつうの兵の数 `plainPool`（ポイント 1 の精鋭を含む）と精鋭のポイントの並び `elitePool`（ポイント 2 以上。昇順）に分ける。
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
    const { plain: plainPool, elites: elitePool } = splitCampTroops(game.gauges[gauge] ?? 0, game.elites?.[gauge], heroPowers[gauge] ?? []);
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
 * 魅了（小）で奪う兵のうち、敵の守りを抜ける兵の強さの合計を求める（純粋関数。乱数なし。引数は書き換えない）。
 * 同じゲージに同じポイントの兵が並ぶときは、抜ける兵を最後に奪われる扱いにする（`taken` の人数・ポイント・形は変えない）。
 * 例: 剣の精鋭が 5（抜ける兵）と 5（ほか）で、5 を1体奪うなら 0、2体奪うなら 5。
 * @param {BeguileTaken|null} taken 魅了（小）で奪う兵（`beguileTakenOf` の値。null は魅了（小）なし）
 * @param {readonly string[]} heroIds 抜ける兵の英雄の識別子（`heroes.js` の `heroPierceOf` の `heroIds`）
 * @param {Parameters<typeof beguileTakenOf>[2]} game ゲーム（`taken` を求めたときと同じ陣地。読むだけ）
 * @returns {number} 奪われる抜ける兵の強さの合計（0 以上）
 */
export function beguiledPierceOf(taken, heroIds, game) {
  return beguiledHeroPointsOf(taken, game, (troop) => heroIds.includes(troop.heroId), () => false);
}

/**
 * 魅了（小）で奪う兵のうち、先頭で受け止める勇者の強さの合計を求める（純粋関数。乱数なし。引数は書き換えない）。
 * 同じゲージに同じポイントの兵が並ぶときの奪われる順は「ほかの兵 → 勇者 → 敵の守りを抜ける兵」（`beguiledPierceOf` の順とそろう。`taken` の人数・ポイント・形は変えない）。
 * 演出の兵の選び方（`beguileShow.js`）も同じ順にする。
 * 例: 剣の精鋭が 5（勇者）と 5（抜ける兵）と 5（ほか）で、5 を1体奪うなら 0、2体奪うなら 5。
 * @param {BeguileTaken|null} taken 魅了（小）で奪う兵（`beguileTakenOf` の値。null は魅了（小）なし）
 * @param {readonly string[]} formIds 受け止める勇者の姿の識別子（`heroes.js` の `heroBulwarkOf` の `formIds`）
 * @param {readonly string[]} pierceHeroIds 抜ける兵の英雄の識別子（`heroPierceOf` の `heroIds`。いなければ空の配列）
 * @param {Parameters<typeof beguileTakenOf>[2]} game ゲーム（`taken` を求めたときと同じ陣地。読むだけ）
 * @returns {number} 奪われる勇者の強さの合計（0 以上）
 */
export function beguiledBulwarkOf(taken, formIds, pierceHeroIds, game) {
  const isBulwark = (/** @type {import('./heroes.js').HeroTroop} */ troop) => formIds.includes(troop.formId);
  return beguiledHeroPointsOf(taken, game, isBulwark, (troop) => !isBulwark(troop) && pierceHeroIds.includes(troop.heroId));
}

/**
 * 奪う兵のうち、`isTarget` の英雄の強さの合計を求める（`beguiledPierceOf`・`beguiledBulwarkOf` の共通の数え方）。
 * ゲージとポイントごとに、奪う順は「ほかの兵 → 対象の英雄 → `isLater` の英雄」。対象の分は、0〜対象の数に収めた（奪う数 −（陣地の数 − 対象の数 − `isLater` の数））。
 * @param {BeguileTaken|null} taken 魅了（小）で奪う兵
 * @param {Parameters<typeof beguileTakenOf>[2]} game ゲーム（`taken` を求めたときと同じ陣地。読むだけ）
 * @param {(troop: import('./heroes.js').HeroTroop) => boolean} isTarget 数える英雄か
 * @param {(troop: import('./heroes.js').HeroTroop) => boolean} isLater 対象より後に奪われる英雄か（対象と重ならない）
 * @returns {number} 奪われる対象の英雄の強さの合計（0 以上）
 */
function beguiledHeroPointsOf(taken, game, isTarget, isLater) {
  if (taken === null) return 0;
  const heroTroops = game.heroTroops ?? [];
  const heroPowers = heroPowersByGauge(heroTroops);
  const targets = heroPowersByGauge(heroTroops.filter(isTarget));
  const laters = heroPowersByGauge(heroTroops.filter(isLater));
  let total = 0;
  for (const [gauge, powers] of Object.entries(targets)) {
    const troop = taken.troops[gauge];
    if (!troop) continue;
    const camp = splitCampTroops(game.gauges[gauge] ?? 0, game.elites?.[gauge], heroPowers[gauge]);
    for (const point of new Set(powers)) {
      const same = (/** @type {number} */ value) => value === point;
      const inCamp = point === 1 ? camp.plain : camp.elites.filter(same).length;
      const takenCount = point === 1 ? troop.plain : troop.elites.filter(same).length;
      const count = powers.filter(same).length;
      const behind = (laters[gauge] ?? []).filter(same).length;
      total += point * Math.min(count, Math.max(0, takenCount - (inCamp - count - behind)));
    }
  }
  return total;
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
