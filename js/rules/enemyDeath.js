/**
 * 責務: デスの数え（デスの行動か・デスで即死する自軍の兵の人数・攻防の入力・予告の形の確かめ）。数えるのはここだけ。
 * 乱数は使わない純粋な関数（ルール層。import は `js/rules/` の中だけ）。
 */

import { troopPointsOf } from './enemyRaise.js';
import { heroPowersByGauge } from './heroes.js';
import { STRIKE_GAUGES } from './enemyStrike.js';
import { hasDeathChant } from './enemyChant.js';

/**
 * デスで即死する兵の人数（攻防の入力 `BattleInput.death` の形）。
 * @typedef {Object} DeathTroops
 * @property {{ attack: number, defense: number, heal: number }} dead ゲージごとの即死する人数（ゲージ − 上振れ。ふつうの兵・精鋭・陣地の英雄を1体ずつ）
 * @property {number} count 3つのゲージの合計（そのまま寝返る人数）
 */

/**
 * 予告（行動）がデスの行動か。デスかは印 `death` だけで決め、敵の種類の識別子や `variant` の文字では分けない。
 * @param {{ death?: boolean }|null|undefined} intent 予告
 * @returns {boolean} 行動の `death` が `true` なら true
 */
export function isDeathStrike(intent) {
  return intent?.death === true;
}

/**
 * デスで即死する兵の人数を、攻防の入力が持つ自軍の兵のゲージ（`STRIKE_GAUGES` = 剣・盾・修理。金貨は入らない）ごとに数える。
 * 人数は `troopPointsOf(...).people`（ゲージ − 上振れ。ふつうの兵・精鋭・陣地の英雄を1体ずつ。自動兵士・自動で兵を置く英雄の兵はゲージに入っているので数に入る）。
 * 即死する人数を数えるのはここだけ（`battle.js`・演出は数え直さない）。
 * 例: 剣 7（精鋭 2 体・上振れ 2）・盾 3・修理 0 → `dead` は 剣 5・盾 3・修理 0、`count` 8。
 * 例: 盾 8 のうち英雄（強さ 3）1体（精鋭の状態は 1 体・上振れ 2）→ 盾 6（ふつう 5・英雄 1）。
 * @param {Object<string, number>} gauges 攻防の頭のゲージ（`game.gauges`。読むだけ）
 * @param {Object<string, { count: number, extra: number }>} elites 精鋭の状態（`game.elites`。読むだけ）
 * @param {readonly import('./heroes.js').HeroTroop[]} heroTroops 陣地の英雄（`game.heroTroops`。読むだけ）
 * @returns {DeathTroops} ゲージごとの人数と合計
 */
export function deathTroopsOf(gauges, elites, heroTroops) {
  const powers = heroPowersByGauge(heroTroops);
  const dead = { attack: 0, defense: 0, heal: 0 };
  let count = 0;
  for (const gauge of STRIKE_GAUGES) {
    const people = troopPointsOf(gauges[gauge] ?? 0, elites?.[gauge], powers[gauge] ?? []).people;
    dead[gauge] = people;
    count += people;
  }
  return { dead, count };
}

/**
 * 攻防の入力 `BattleInput.death` を作る。英雄の守りの有無は見ない（守りで起きないかは `battle.js` が決める）。
 * 攻防の頭の陣地の兵で決める。
 * @param {{ death?: boolean }|null|undefined} intent 予告
 * @param {{ gauges: Object<string, number>, elites: Object<string, { count: number, extra: number }>, heroTroops?: readonly import('./heroes.js').HeroTroop[] }} game ゲーム（読むだけ）
 * @returns {DeathTroops|null} デスの行動でなければ null、デスの行動なら即死する兵の人数
 */
export function deathBattleInput(intent, game) {
  if (!isDeathStrike(intent)) return null;
  return deathTroopsOf(game.gauges, game.elites, game.heroTroops ?? []);
}

/**
 * 予告のデスの形を確かめる（中断データ用。どんな値でも例外を投げない）。
 * 予告がないか `death` を持たなければ真。持てば `death === true` で、デス詠唱を持つ敵（`hasDeathChant`）のときだけ真。
 * @param {{ behavior?: { chant?: unknown } }} spec 敵の設定
 * @param {{ death?: unknown }|null|undefined} intent 確かめる予告
 * @returns {boolean} 形が正しければ真
 */
export function isIntentDeathShape(spec, intent) {
  if (!intent || typeof intent !== 'object') return true;
  if (!Object.hasOwn(intent, 'death') || intent.death === undefined) return true;
  return intent.death === true && hasDeathChant(spec);
}
