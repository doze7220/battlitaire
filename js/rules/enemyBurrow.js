/**
 * 責務: 穴掘りの数え（待機の数の抽選・剣が当たった数・生き残り・城への直接攻撃の量）と形の確かめ。
 * 乱数は渡されたものだけを使う純粋な関数（ルール層。import は `js/rules/` の中だけ）。穴掘りの数えと、直接攻撃の量（結界・城で減る前）を求めるのはここだけ（ほかで数え直さない）。
 */

import { rollAmount } from './amountRoll.js';
import { rageStatusOf, ragedAmount } from './enemyRage.js';

/**
 * 穴掘りの状態（`enemy.burrow`。穴掘りを持たない敵はいつも null）。`waiting` と `raid` は同時に 1 以上にならない。
 * @typedef {Object} BurrowState
 * @property {number} waiting 穴を掘ったターンに出て待機している穴掘りの数（0 以上の整数。穴を掘ったターンだけ 1 以上）
 * @property {number} raid 次のターンに城を直接攻撃する生き残りの数（0 以上の整数。掘った次のターンだけ 1 以上）
 */

/**
 * 攻防の入力としての穴掘り。
 * @typedef {Object} BurrowBattleInput
 * @property {number} waiting 攻防の前の待機の数（剣が当たる数の元）
 * @property {number} raid 攻防の頭に城を直接攻撃する数
 * @property {number} power 穴掘り1体の城へのダメージ（1 以上の整数）
 */

/**
 * 攻防の結果としての穴掘り。
 * @typedef {Object} BurrowBattleResult
 * @property {number} hit 剣が穴掘りに当たった量（人数）
 */

/**
 * 設定が穴掘りを持つか。穴掘りを持つかは設定の `behavior.burrow` だけで決め、敵の種類の識別子では分けない。
 * @param {{ behavior?: { burrow?: unknown } }} spec 敵の設定
 * @returns {boolean} `behavior.burrow` がプレーンなオブジェクトなら真
 */
export function hasBurrow(spec) {
  const burrow = spec.behavior?.burrow;
  return burrow !== undefined && burrow !== null && typeof burrow === 'object' && !Array.isArray(burrow);
}

/**
 * 穴掘りの状態の初期値を作る。穴掘りを持たない敵は null。
 * @param {{ behavior?: { burrow?: unknown } }} spec 敵の設定
 * @returns {BurrowState|null} 穴掘りの状態
 */
export function createBurrowState(spec) {
  return hasBurrow(spec) ? { waiting: 0, raid: 0 } : null;
}

/**
 * ターンの始まりに穴掘りが出た後の状態を返す。
 * 穴掘りを持たない敵（null）は乱数を呼ばず null。予告が `dig === true`（穴を掘る）なら、乱数を1回だけ呼んで数を引き
 * （`rollAmount(count)`）、激昂の倍率をかけ（ステージの加算は付けない）、`{ waiting: 数, raid: 0 }` を返す（前の組を置き換える）。
 * そうでなければ乱数を呼ばず `{ waiting: 0, raid: 前の raid }`。
 * @param {{ behavior?: { burrow?: { count: { min: number, max: number } } } }} spec 敵の設定
 * @param {BurrowState|null} burrow 前の穴掘りの状態
 * @param {{ dig?: true }} intent 組み立て中の新しい予告
 * @param {number} battleTurn 戦闘のターン数（1 から）
 * @param {{ fromTurn: number, stepPercent: number }} rage 激昂の設定
 * @param {() => number} random 乱数の関数
 * @returns {BurrowState|null} 新しい穴掘りの状態
 */
export function advanceBurrow(spec, burrow, intent, battleTurn, rage, random) {
  if (burrow === null) return null;
  if (intent.dig !== true) return { waiting: 0, raid: burrow.raid };
  const base = rollAmount(spec.behavior.burrow.count, random);
  const waiting = ragedAmount(base, rageStatusOf(rage, battleTurn).percent, 1);
  return { waiting, raid: 0 };
}

/**
 * 攻防の入力としての穴掘りを作る。穴掘りを持たない敵（null）は null。
 * @param {{ behavior?: { burrow?: { power: number } } }} spec 敵の設定
 * @param {BurrowState|null} burrow 穴掘りの状態
 * @returns {BurrowBattleInput|null} 攻防の入力
 */
export function burrowBattleInput(spec, burrow) {
  if (burrow === null) return null;
  return { waiting: burrow.waiting, raid: burrow.raid, power: spec.behavior.burrow.power };
}

/**
 * 剣が穴掘りに当たる量（1ポイントで1体）。穴掘りの数えはここだけで行い、`battle.js` は呼ぶだけにする。
 * @param {BurrowBattleInput|null} input 攻防の入力（穴掘りを持たない・省かれた敵は null）
 * @param {number} sword 前の段（敵の防御での相殺）を通った後の剣の量
 * @returns {number} 穴掘りに当たる量（`min(sword, waiting)`。入力が null なら 0）
 */
export function diggerHitOf(input, sword) {
  if (input === null) return 0;
  return Math.max(0, Math.min(sword, input.waiting));
}

/**
 * 穴掘りが城を直接攻撃する量（激昂はかけない。数にかけてある）。
 * @param {BurrowBattleInput|null} input 攻防の入力
 * @returns {number} 直接攻撃の量（`raid × power`。入力が null なら 0）
 */
export function burrowRaidAmountOf(input) {
  if (input === null) return 0;
  return input.raid * input.power;
}

/**
 * 攻防の後の穴掘りの状態を返す。穴掘りを持たない敵（null）は null。
 * 敵を倒した攻防は `{ waiting: 0, raid: 0 }`（穴掘りは消える）。それ以外は `{ waiting: 0, raid: waiting − 剣が当たった数 }`
 * （掘ったターンは生き残りが次の raid になる。掘った次のターンは waiting が 0 なので raid は 0 に戻る＝直接攻撃は1回で終わる）。
 * 生き残りの引き算はここだけに置き、演出は数え直さない。
 * 前提: `burrow` が null でないときは `calc.burrow` も null でない（`computeBattle` が作る）。
 * @param {{ behavior?: { burrow?: unknown } }} spec 敵の設定
 * @param {BurrowState|null} burrow 攻防の前の穴掘りの状態
 * @param {{ enemyDefeated: boolean, burrow: BurrowBattleResult|null }} calc 攻防の結果
 * @returns {BurrowState|null} 攻防の後の穴掘りの状態
 */
export function burrowAfterBattle(spec, burrow, calc) {
  if (burrow === null) return null;
  if (calc.enemyDefeated) return { waiting: 0, raid: 0 };
  return { waiting: 0, raid: Math.max(0, burrow.waiting - calc.burrow.hit) };
}

/**
 * 穴掘りの状態の形を確かめる（中断データ用）。持つ敵はプレーンなオブジェクトで、`waiting`・`raid` が 0 以上の整数で同時に 1 以上でないこと。
 * 持たない敵は null であること。設定の数値とは比べない。
 * @param {{ behavior?: { burrow?: unknown } }} spec 敵の設定
 * @param {unknown} value 確かめる値
 * @returns {boolean} 形が正しければ真
 */
export function isBurrowShape(spec, value) {
  if (!hasBurrow(spec)) return value === null;
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const isCount = (v) => Number.isInteger(v) && v >= 0;
  return isCount(value.waiting) && isCount(value.raid) && !(value.waiting >= 1 && value.raid >= 1);
}
