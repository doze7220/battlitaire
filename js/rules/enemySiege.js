/**
 * 責務: 攻城兵器（敵の HP とは別の HP を持ち、発動までに壊さないと盾で防げない大ダメージを城に与えるもの）を持つ敵だけの純粋な計算（持つか・状態・ターンの始まりの数えと出す・威力・攻防の入力と結果の扱い・中断データの形の確かめ）。
 * 持つかは設定の `siege` の有無で決め、敵の識別子では分岐しない。渡された乱数だけを使う（ルール層）。撃つまでの数え・威力・剣が兵器に当たる量を求めるのはここだけ。
 */

import { rollAmount } from './amountRoll.js';
import { rageStatusOf, ragedAmount } from './enemyRage.js';
import { grownMaxHp } from './stageBonus.js';
import { unitPointsOf, floorToUnit } from './unitPoints.js';

/**
 * 攻城兵器（1台）。
 * @typedef {Object} SiegeEngine
 * @property {number} hp 今の HP（1 以上）
 * @property {number} maxHp 最大 HP
 * @property {number} basePower 威力の元（設定の `power` + 攻撃の加算。激昂の前）
 * @property {number} turnsLeft 撃つまでのターン（0 はこのターンの攻防で撃つ）
 * @property {boolean} arrived このターンの始まりに出たか（現れる動きの目印。次のターンの始まりに偽になる）
 */

/**
 * 攻城兵器を持つ敵の状態（`Enemy.siege`）。持たない敵は `null`。
 * 行動の決まりの状態には入れない（兵器の HP は攻防の結果で減るので、予告の時点で進む決まりの状態とは別に持つ。溜め `defenseStock`・子 `minions` と同じ置き方）。
 * @typedef {Object} SiegeState
 * @property {SiegeEngine|null} engine 今の兵器（なければ null）
 * @property {number|null} untilNext 兵器がないとき、次の兵器が出るまでのターン（null はまだ引いていない＝戦闘の始まり。兵器があるとき・倒した後も null）
 */

/**
 * 画面・演出に渡す兵器の値。
 * @typedef {Object} SiegeView
 * @property {number} hp 今の HP
 * @property {number} maxHp 最大 HP
 * @property {number} power 撃つときの威力（撃つターンの激昂の倍率をかけた後）
 * @property {number} turnsLeft 撃つまでのターン（0 はこのターンに撃つ）
 * @property {boolean} arrived このターンの始まりに出たか
 */

/**
 * 攻防の入力に渡す兵器の値（`BattleInput.siege`）。
 * @typedef {Object} SiegeBattleInput
 * @property {number} hp 攻防の前の兵器の HP
 * @property {number} power 撃つときの威力
 * @property {boolean} fires このターンの攻防で撃つか
 */

/**
 * 攻防の結果の兵器の値（`BattleCalc.siege`）。
 * @typedef {Object} SiegeBattleResult
 * @property {number} hp 攻防の後の兵器の HP（0 は壊れた）
 * @property {boolean} fired 撃ったか
 */

/**
 * 設定が攻城兵器を持つか。
 * @param {{ siege?: unknown }} spec 敵の種類の設定
 * @returns {boolean} `spec.siege` がプレーンなオブジェクトなら true
 */
export function hasSiege(spec) {
  const siege = spec.siege;
  if (typeof siege !== 'object' || siege === null || Array.isArray(siege)) return false;
  const proto = Object.getPrototypeOf(siege);
  return proto === Object.prototype || proto === null;
}

/**
 * 敵の兵器の状態の初期値を作る（乱数は呼ばない）。
 * @param {import('./config.js').EnemySpec} spec 敵の種類の設定
 * @returns {SiegeState|null} 兵器を持つ敵は `{ engine: null, untilNext: null }`、持たない敵は null
 */
export function createSiegeState(spec) {
  return hasSiege(spec) ? { engine: null, untilNext: null } : null;
}

/**
 * 兵器を1台出す。出てから撃つまでのターンを抽選する（乱数1回）。
 * HP は敵の最大 HP と同じ丸め（`grownMaxHp`）、威力の元は敵の攻撃と同じ丸め（攻撃の加算を 1 体のポイントの倍数に切り捨てて足す）。
 * @param {import('./config.js').EnemySpec} spec 兵器を持つ敵の種類の設定
 * @param {import('./stageBonus.js').StageBonus} bonus ステージの加算量
 * @param {() => number} random 乱数の関数
 * @returns {SiegeEngine} 出たばかり（`arrived` が真・HP 満タン）の兵器。`turnsLeft` は抽選した値 − 1
 */
export function spawnSiegeEngine(spec, bonus, random) {
  const siege = /** @type {import('./config.js').EnemySiegeSpec} */ (spec.siege);
  const unit = unitPointsOf(spec);
  const fuse = rollAmount(siege.fuse, random);
  const maxHp = grownMaxHp(siege.hp, bonus, unit);
  return {
    hp: maxHp,
    maxHp,
    basePower: siege.power + floorToUnit(bonus.attack, unit),
    turnsLeft: fuse - 1,
    arrived: true,
  };
}

/**
 * ターンの始まりに兵器の数えを進め、出る番なら兵器を出す（`enemyTurn.js` の `planEnemyTurn`（`Game.planIntent` から）が予告と決まりの状態を作った後に呼ぶ）。引数は書き換えない。
 * - 兵器を持たない敵: そのまま返す（乱数なし）。
 * - 兵器がある（前の攻防で壊れず撃たなかった）: 撃つまでのターンを 1 減らし（0 で頭打ち）、`arrived` を偽にする（乱数なし）。
 * - 兵器がない: 次まで `untilNext`（null なら戦闘の始まりで、最初のターンの抽選 1 回 − 今の戦闘のターン）から 1 減らし、0 以下なら出す（抽選 1 回）、1 以上なら待つ。
 * 例（最初 2・出てから撃つまで 2・次まで 3）: 1 ターン目 `untilNext` 1 → 2 ターン目に出る（あと 1）→ 3 ターン目に撃つ → 攻防の後 `untilNext` 3 → 4 ターン目 2・5 ターン目 1（兵器なし）→ 6 ターン目に次が出る。
 * 乱数: 戦闘の 1 ターン目に最初のターンの抽選 1 回、兵器が出るターンに撃つまでのターンの抽選 1 回。ほかは 0 回。
 * @param {import('./config.js').EnemySpec} spec 敵の種類の設定
 * @param {SiegeState|null} siege 今の兵器の状態
 * @param {number} battleTurn 戦闘のターン数（1 から）
 * @param {import('./stageBonus.js').StageBonus} bonus ステージの加算量
 * @param {() => number} random 乱数の関数
 * @returns {SiegeState|null} 新しい兵器の状態（持たない敵は引数のまま）
 */
export function advanceSiege(spec, siege, battleTurn, bonus, random) {
  if (siege === null || !hasSiege(spec)) return siege;
  if (siege.engine !== null) {
    const engine = siege.engine;
    return { engine: { ...engine, turnsLeft: Math.max(0, engine.turnsLeft - 1), arrived: false }, untilNext: null };
  }
  const config = /** @type {import('./config.js').EnemySiegeSpec} */ (spec.siege);
  const wait = siege.untilNext === null ? rollAmount(config.firstTurn, random) - battleTurn : siege.untilNext - 1;
  if (wait > 0) return { engine: null, untilNext: wait };
  return { engine: spawnSiegeEngine(spec, bonus, random), untilNext: null };
}

/**
 * 兵器の威力を求める（式はここだけ）。撃つターン（今のターン + 撃つまでのターン）の激昂の倍率を威力の元にかける。
 * 出たときから撃つまで「今のターン + 撃つまでのターン」は同じなので、数字は変わらない。DEBUG でターンの番号・激昂の値を変えるとその場で数え直る。
 * 予告（`EnemyIntent`）には入れない: 予告に兵器の写しを持たせると、兵器の状態と予告の2か所に威力・撃つまでのターンを持ち、DEBUG の操作・ターンの番号の変更のたびに両方を直すことになるので、状態は `enemy.siege` の1か所だけにする。
 * @param {import('./config.js').EnemySpec} spec 敵の種類の設定
 * @param {SiegeEngine} engine 兵器
 * @param {number} battleTurn 戦闘のターン数（1 から）
 * @param {{ fromTurn: number, stepPercent: number }} rage 激昂の設定
 * @returns {number} 威力（0 以上の整数）
 */
export function siegePowerOf(spec, engine, battleTurn, rage) {
  const percent = rageStatusOf(rage, battleTurn + engine.turnsLeft).percent;
  return ragedAmount(engine.basePower, percent, unitPointsOf(spec));
}

/**
 * 画面・演出に渡す兵器の値を作る（乱数は呼ばず、状態も変えない）。
 * @param {import('./config.js').EnemySpec} spec 敵の種類の設定
 * @param {SiegeState|null} siege 兵器の状態
 * @param {number} battleTurn 戦闘のターン数
 * @param {{ fromTurn: number, stepPercent: number }} rage 激昂の設定
 * @returns {SiegeView|null} 毎回新しいオブジェクト。兵器がなければ null
 */
export function siegeEngineView(spec, siege, battleTurn, rage) {
  const engine = siege?.engine ?? null;
  if (engine === null) return null;
  return {
    hp: engine.hp,
    maxHp: engine.maxHp,
    power: siegePowerOf(spec, engine, battleTurn, rage),
    turnsLeft: engine.turnsLeft,
    arrived: engine.arrived,
  };
}

/**
 * 攻防の入力に渡す兵器の値を作る（乱数は呼ばず、状態も変えない）。
 * @param {import('./config.js').EnemySpec} spec 敵の種類の設定
 * @param {SiegeState|null} siege 兵器の状態
 * @param {number} battleTurn 戦闘のターン数
 * @param {{ fromTurn: number, stepPercent: number }} rage 激昂の設定
 * @returns {SiegeBattleInput|null} 兵器がなければ null
 */
export function siegeBattleInput(spec, siege, battleTurn, rage) {
  const engine = siege?.engine ?? null;
  if (engine === null) return null;
  return { hp: engine.hp, power: siegePowerOf(spec, engine, battleTurn, rage), fires: engine.turnsLeft === 0 };
}

/**
 * 敵の防御で相殺された後の剣のうち、兵器に当たる量を返す。
 * @param {{ hp: number }|null} siege 攻防の前の兵器（なければ null）
 * @param {number} swords 防御で相殺された後の剣の量
 * @returns {number} `min(swords, 兵器の HP)`（兵器がなければ 0）
 */
export function siegeHitOf(siege, swords) {
  if (siege === null) return 0;
  return Math.min(swords, siege.hp);
}

/**
 * 兵器の攻撃で城に与える被害の量を返す。
 * @param {{ power: number, fires: boolean }|null} siege 攻防の前の兵器（なければ null）
 * @param {number} siegeHp 剣が当たった後の兵器の HP
 * @param {boolean} enemyDefeated 本体を倒した攻防か
 * @param {number} castleHp 兵器が撃つ前の城の HP
 * @returns {number|null} 撃つなら `min(威力, 城の HP)`。撃たない（兵器なし・撃つターンでない・壊れた・本体を倒した）なら null
 */
export function siegeFireOf(siege, siegeHp, enemyDefeated, castleHp) {
  if (siege === null || !siege.fires || siegeHp === 0 || enemyDefeated) return null;
  return Math.min(siege.power, castleHp);
}

/**
 * 攻防の後の兵器の状態を求める。引数は書き換えない。
 * - 持たない敵・兵器がない: そのまま（乱数なし）。
 * - 城が落ちた攻防: そのまま（決着。乱数なし）。
 * - 本体を倒した攻防: 兵器は次の敵に残らない `{ engine: null, untilNext: null }`（乱数なし）。
 * - 兵器が壊れた・撃った: 兵器が消え、次の兵器までのターンを抽選する（乱数 1 回）。
 * - それ以外: 傷（HP）だけ残す（乱数なし）。
 * @param {import('./config.js').EnemySpec} spec 敵の種類の設定
 * @param {SiegeState|null} siege 攻防の前の兵器の状態
 * @param {{ outcome: 'lose'|null, enemyDefeated: boolean, siege?: SiegeBattleResult|null }} calc 攻防の計算結果
 * @param {() => number} random 乱数の関数
 * @returns {SiegeState|null} 攻防の後の兵器の状態
 */
export function siegeAfterBattle(spec, siege, calc, random) {
  if (siege === null || siege.engine === null || !hasSiege(spec)) return siege;
  if (calc.outcome === 'lose') return siege;
  if (calc.enemyDefeated) return { engine: null, untilNext: null };
  const result = calc.siege ?? null;
  if (result === null) return siege;
  if (result.hp === 0 || result.fired) {
    const config = /** @type {import('./config.js').EnemySiegeSpec} */ (spec.siege);
    return { engine: null, untilNext: rollAmount(config.interval, random) };
  }
  return { engine: { ...siege.engine, hp: result.hp }, untilNext: null };
}

/**
 * 中断データの敵の兵器の状態 `siege` の形が正しいか（どんな値でも例外を投げない。設定の数値とは比べない）。
 * - 兵器を持たない敵: `siege === null`。
 * - 持つ敵: プレーンなオブジェクトで、`engine` は null か `{ hp（1 以上・maxHp 以下の整数）, maxHp（整数）, basePower（0 以上の整数）, turnsLeft（0 以上の整数）, arrived（真偽値） }` ちょうどこの 5 つのキー、`untilNext` は null か 0 以上の整数（兵器があるときは null）。余分なキーがあれば false。
 * @param {{ siege?: unknown }} spec 敵の種類の設定
 * @param {unknown} siege 中断データの兵器の状態
 * @returns {boolean} 形が合えば true
 */
export function isSiegeShape(spec, siege) {
  try {
    if (!hasSiege(spec)) return siege === null;
    if (!isPlainObject(siege) || Object.keys(siege).length !== 2) return false;
    const { engine, untilNext } = /** @type {{ engine?: unknown, untilNext?: unknown }} */ (siege);
    if (!Object.prototype.hasOwnProperty.call(siege, 'engine') || !Object.prototype.hasOwnProperty.call(siege, 'untilNext')) return false;
    if (untilNext !== null && !(Number.isInteger(untilNext) && /** @type {number} */ (untilNext) >= 0)) return false;
    if (engine === null) return true;
    if (untilNext !== null || !isPlainObject(engine)) return false;
    const keys = Object.keys(engine);
    if (keys.length !== 5 || !['hp', 'maxHp', 'basePower', 'turnsLeft', 'arrived'].every((key) => keys.includes(key))) return false;
    const e = /** @type {Record<string, unknown>} */ (engine);
    const intFrom = (/** @type {unknown} */ v, /** @type {number} */ min) => Number.isInteger(v) && /** @type {number} */ (v) >= min;
    return (
      intFrom(e.hp, 1) &&
      intFrom(e.maxHp, 0) &&
      /** @type {number} */ (e.hp) <= /** @type {number} */ (e.maxHp) &&
      intFrom(e.basePower, 0) &&
      intFrom(e.turnsLeft, 0) &&
      typeof e.arrived === 'boolean'
    );
  } catch {
    return false;
  }
}

/**
 * 値がプレーンなオブジェクト（`null`・配列・クラスのインスタンスでない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
