/**
 * 責務: 復讐の剣の数えと量（復讐の剣を持つか・来るまでの残りターンの抽選・攻防の後の溜まった量・城の最大 HP も減らす印の判定・DEBUG の予告の量の差し替え・予告の形の確かめ）。
 * 渡された乱数だけを使う純粋な関数で、引数を書き換えない（ルール層。import は `bodyDamage.js` と `js/rules/` の中の型の参照だけ）。来るまでの残りのターンの抽選と、攻防の後の溜まった量を求めるのはここだけ。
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
 * 設定が復讐の剣を持つか。復讐の剣を持つかは設定の `behavior.revenge` だけで決め、敵の種類の識別子では分けない。
 * @param {{ behavior?: { revenge?: unknown } }} spec 敵の設定
 * @returns {boolean} `behavior.revenge` がプレーンなオブジェクトなら真
 */
export function hasRevenge(spec) {
  return isPlainObject(spec?.behavior?.revenge);
}

/**
 * 次の復讐の剣が来るまでの残りターンを決める。決め直すターンを 1 ターン目として、
 * n = `waitTurns + 1` 〜 `lastTurn - 1` を順に `random() < chance + chanceRise * (n - 1)` で引き、当たった n ターン目に来る。
 * どれも外れたら `lastTurn` ターン目に来る（最後のターンは乱数を呼ばない）。
 * 返すのは決め直すターンから数えた残り `n - 1`（0 ならそのターンが復讐の剣）。
 * 乱数の回数は、引いたターンの数（当たった所で止まる）。
 * @param {{ chance: number, chanceRise: number, waitTurns: number, lastTurn: number }} revenge 復讐の剣の設定 `behavior.revenge`
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @returns {number} 残りターン（0 以上の整数）
 */
export function rollRevengeTurnsLeft(revenge, random) {
  for (let turn = revenge.waitTurns + 1; turn < revenge.lastTurn; turn += 1) {
    if (random() < revenge.chance + revenge.chanceRise * (turn - 1)) return turn - 1;
  }
  return revenge.lastTurn - 1;
}

/**
 * 予告が、城に通った分だけ城の最大 HP も減らす攻撃か。印 `deepWound` だけで決め、敵の種類の識別子や `variant` では分けない。
 * @param {import('./combatants.js').EnemyIntent} intent 今の予告
 * @returns {boolean} `intent.deepWound === true` なら真
 */
export function isDeepWound(intent) {
  return intent.deepWound === true;
}

/**
 * 攻防の後の溜まった量を求める。復讐の剣のターン（`turnsLeft === 0`）は溜めていた分を放ったので、その攻防で本体に通った量だけ。
 * ほかのターンは、溜まっていた量に本体に通った量を足す。
 * @param {{ turnsLeft: number|null, stock: number }} state 攻防の前の決まりの状態
 * @param {ReadonlyArray<import('./battle.js').BattleEvent>} events 攻防の出来事の並び
 * @returns {number} 攻防の後の溜まった量（0 以上の整数）
 */
export function revengeStockAfter(state, events) {
  const dealt = bodyDamageOf(events);
  return state.turnsLeft === 0 ? dealt : state.stock + dealt;
}

/**
 * 予告の溜まった量を差し替えた写しを返す（DEBUG 用。乱数は呼ばない）。
 * 予告の `revenge.stock` を替え、復讐の剣のターン（`revenge.turnsLeft === 0`）の予告は `amount`・`baseAmount` も同じ量にする。
 * `revenge` のない予告は同じ予告（同じオブジェクト）を返す。
 * @param {import('./combatants.js').EnemyIntent} intent 今の予告（書き換えない）
 * @param {number} stock 新しい溜まった量（0 以上の整数）
 * @returns {import('./combatants.js').EnemyIntent} 量を差し替えた予告
 */
export function intentWithRevengeStock(intent, stock) {
  if (intent.revenge === undefined) return intent;
  const next = { ...intent, revenge: { ...intent.revenge, stock } };
  if (intent.revenge.turnsLeft === 0) {
    next.amount = stock;
    next.baseAmount = stock;
  }
  return next;
}

/**
 * 予告の復讐の剣の形を確かめる（中断データ用）。
 * 復讐の剣を持たない敵の予告には `revenge`・`deepWound` がないこと。`flatAmount` もないこと。ただし `meteor` を持つ予告の `flatAmount` は `enemyMeteor.js` の `isIntentMeteorShape` が確かめるので、ここでは見ない。
 * 持つ敵の予告は `revenge` があり、`stock`・`turnsLeft` が 0 以上の整数であること。
 * 復讐の剣のターン（`turnsLeft === 0`）だけ `flatAmount: true`・`deepWound: true`・`variant: 'revenge'` があり、`amount`・`baseAmount` が `stock` と同じこと。
 * 予告の `stock` と決まりの状態の `stock` は突き合わせない（攻防の後は、予告が攻防の前の量、状態が攻防の後の量になる）。
 * @param {{ behavior?: { revenge?: unknown } }} spec 敵の設定
 * @param {{ revenge?: any, meteor?: unknown, flatAmount?: unknown, deepWound?: unknown, variant?: unknown, amount?: unknown, baseAmount?: unknown }|null|undefined} intent 確かめる予告
 * @returns {boolean} 形が正しければ真
 */
export function isIntentRevengeShape(spec, intent) {
  if (!intent) return true;
  if (!hasRevenge(spec)) {
    return intent.revenge === undefined && (intent.flatAmount === undefined || intent.meteor !== undefined) && intent.deepWound === undefined;
  }
  const revenge = intent.revenge;
  if (!isPlainObject(revenge) || !isNonNegativeInteger(revenge.stock) || !isNonNegativeInteger(revenge.turnsLeft)) return false;
  if (revenge.turnsLeft !== 0) {
    return intent.flatAmount === undefined && intent.deepWound === undefined && intent.variant !== 'revenge';
  }
  return intent.flatAmount === true && intent.deepWound === true && intent.variant === 'revenge'
    && intent.amount === revenge.stock && intent.baseAmount === revenge.stock;
}
