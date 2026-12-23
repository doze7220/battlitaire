/**
 * 責務: メテオの数えと量（メテオを持つか・チャージの始めの量・最大の量・攻防の後の量・DEBUG の予告の量の差し替え・予告の形の確かめ・設定の確かめ）。
 * 乱数を使わない純粋な関数で、引数を書き換えない（ルール層。import は `bodyDamage.js` と `js/rules/` の中の型の参照だけ）。メテオの量を求める式と、数えた値の形を決めるのはここだけ。
 */
/**
 * ファイルをまたぐ決まり: 数えと量を求めるのはここだけ（残りのターンを進めるのは行動の決まり `behaviors/starfall.js`。
 * 画面は予告の `meteor` を読むだけで、演出は敵の HP の変化の写しを読み、量を計算し直さない）。
 * 予告の `meteor.power` は、ふだんのターンが `null`、チャージ・メテオのターンが量。
 */
import { bodyDamageOf } from './bodyDamage.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 値が 0 以上の整数か。
 * @param {unknown} value 調べる値
 * @returns {boolean} 0 以上の整数なら true
 */
function isNonNegativeInteger(value) {
  return Number.isInteger(value) && /** @type {number} */ (value) >= 0;
}

/**
 * 値が 1 以上の整数か。
 * @param {unknown} value 調べる値
 * @returns {boolean} 1 以上の整数なら true
 */
function isPositiveInteger(value) {
  return Number.isInteger(value) && /** @type {number} */ (value) >= 1;
}

/**
 * 長さの幅 `{ min, max }` が 1 以上の整数で最小 ≤ 最大か。
 * @param {unknown} range 調べる値
 * @returns {boolean} 合えば true
 */
function isTurnRange(range) {
  return isPlainObject(range) && isPositiveInteger(range.min) && isPositiveInteger(range.max) && range.min <= range.max;
}

/**
 * 設定がメテオを持つか。メテオを持つかは設定の `behavior.meteor` だけで決め、敵の種類の識別子では分けない。
 * @param {{ behavior?: { meteor?: unknown } }} spec 敵の設定
 * @returns {boolean} `behavior.meteor` がプレーンなオブジェクトなら真
 */
export function hasMeteor(spec) {
  return isPlainObject(spec?.behavior?.meteor);
}

/**
 * チャージの始めの量（チャージの長さ × 1ターンあたりの量）。
 * @param {{ perTurn: number }} meteor メテオの設定 `behavior.meteor`
 * @param {number} turns チャージの長さ（1 以上の整数）
 * @returns {number} 量（1 以上の整数）
 */
export function gatherPowerOf(meteor, turns) {
  return turns * meteor.perTurn;
}

/**
 * 設定で起こりうる最大の量（DEBUG 用。長さの最大 × 1ターンあたりの量）。
 * @param {{ gatherTurns: { max: number }, perTurn: number }} meteor メテオの設定 `behavior.meteor`
 * @returns {number} 量（1 以上の整数）
 */
export function maxGatherPowerOf(meteor) {
  return gatherPowerOf(meteor, meteor.gatherTurns.max);
}

/**
 * チャージのターンの攻防の後の量。本体に通ったダメージの分だけ減り、0 より下にはならない。
 * @param {number} power 攻防の前の量（0 以上の整数）
 * @param {ReadonlyArray<import('./battle.js').BattleEvent>} events 攻防の出来事の並び
 * @returns {number} 攻防の後の量（0 以上の整数）
 */
export function meteorPowerAfter(power, events) {
  return Math.max(0, power - bodyDamageOf(events));
}

/**
 * チャージのターンの予告の量を差し替えた写しを返す（DEBUG 用。乱数は呼ばない）。
 * `variant: 'gather'` でない予告・`meteor` のない予告は同じ予告（同じオブジェクト）を返す。チャージの予告は攻撃の量を持たないので、`amount` は替えない。
 * @param {import('./combatants.js').EnemyIntent} intent 今の予告（書き換えない）
 * @param {number} power 新しい量（0 以上の整数）
 * @returns {import('./combatants.js').EnemyIntent} 量を差し替えた予告
 */
export function intentWithMeteorPower(intent, power) {
  if (intent.variant !== 'gather' || intent.meteor === undefined) return intent;
  return { ...intent, meteor: { ...intent.meteor, power } };
}

/**
 * 予告のメテオの形を確かめる（中断データ用）。
 * メテオを持たない敵の予告には `meteor` がないこと（`flatAmount` は `isIntentRevengeShape` が確かめる）。
 * 持つ敵の予告は `variant` ごとに次の形:
 * - なし（ふだん）: `meteor.power` が `null`・`meteor.turnsLeft` が 1 以上の整数。
 * - `'gather'`（チャージ）: `power` が 0 以上の整数・`turnsLeft` が 1 以上の整数。
 * - `'meteor'`（メテオ）: `flatAmount: true`・`turnsLeft` が 0・`power` が 1 以上の整数で、`amount`・`baseAmount` が `power` と同じ。
 * - `'stun'`（スタン）: `meteor` がないこと。
 * `'meteor'` 以外では `flatAmount` がないこと。ほかの `variant` は偽。
 * 予告の量と決まりの状態の量は突き合わせない（攻防の後は、予告が攻防の前の量、状態が攻防の後の量になる）。
 * @param {{ behavior?: { meteor?: unknown } }} spec 敵の設定
 * @param {{ meteor?: any, variant?: unknown, flatAmount?: unknown, amount?: unknown, baseAmount?: unknown }|null|undefined} intent 確かめる予告
 * @returns {boolean} 形が正しければ真
 */
export function isIntentMeteorShape(spec, intent) {
  if (!intent) return true;
  if (!hasMeteor(spec)) return intent.meteor === undefined;
  const { variant, meteor } = intent;
  if (variant === 'stun') return meteor === undefined && intent.flatAmount === undefined;
  if (!isPlainObject(meteor)) return false;
  if (variant === 'meteor') {
    return intent.flatAmount === true && meteor.turnsLeft === 0 && isPositiveInteger(meteor.power)
      && intent.amount === meteor.power && intent.baseAmount === meteor.power;
  }
  if (intent.flatAmount !== undefined || !isPositiveInteger(meteor.turnsLeft)) return false;
  if (variant === undefined) return meteor.power === null;
  return variant === 'gather' && isNonNegativeInteger(meteor.power);
}

/**
 * メテオの設定が、求める関係に合うかを答える（起動の確かめと DEBUG の値の変更が、行動の決まりの `specError` から通す）。
 * 2つの長さは 1 以上の整数で最小 ≤ 最大、`perTurn` は 1 以上の整数。
 * @param {unknown} meteor 調べる値 `behavior.meteor`
 * @returns {string|null} 合えば null、外れれば理由の文
 */
export function meteorSpecError(meteor) {
  if (!isPlainObject(meteor)) return 'メテオ behavior.meteor は { calmTurns, gatherTurns, perTurn } の組にしてください';
  if (!isTurnRange(meteor.calmTurns)) return 'ふだんの長さ behavior.meteor.calmTurns は 1 以上の整数で最小 ≤ 最大にしてください';
  if (!isTurnRange(meteor.gatherTurns)) return 'チャージの長さ behavior.meteor.gatherTurns は 1 以上の整数で最小 ≤ 最大にしてください';
  if (!isPositiveInteger(meteor.perTurn)) return 'チャージ1ターンあたりの量 behavior.meteor.perTurn は 1 以上の整数にしてください';
  return null;
}
