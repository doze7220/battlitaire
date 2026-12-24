/**
 * 責務: 敵の行動に、ステージの加算（攻撃・防御）と防御の量と激昂の倍率を付けて予告を作り、戦闘のターンを変えたときや溜めを付けたときに威力を数え直す（純粋関数。ルール層）。
 * 予告にステージの加算を足し、倍率（体当たりは溜めを含む威力全体）をかけるのはこのファイルだけ。振りかぶりの長さの割合・デスの倍率（行動の `windupPercent`）をかけるのもこのファイルだけ。渡された乱数だけを使う。
 */

import { isOpeningAction } from './enemyBehaviors.js';
import { rollDefense } from './enemyDefense.js';
import { biteShareOf } from './enemyHeads.js';
import { rageStatusOf, ragedAmount } from './enemyRage.js';
import { carriesDefense, intentWithStock, stockSpentOf } from './enemyStock.js';
import { unitPointsOf, floorToUnit } from './unitPoints.js';

/**
 * 行動にステージの加算と防御の量と激昂の倍率を付けて予告を作る。
 * 攻撃は量に攻撃の加算を足し（baseAmount。振りかぶり・吸い込む・防御だけは 0 のまま）、激昂の倍率をかけた量を amount にする。
 * 行動が防御の量 `guard` を持つときは、乱数を呼ばず `guard` に防御の加算を足した量（予告には `guard` を残さない）。大防御も同じ道。
 * 持たないときは、隙の行動は乱数を呼ばず防御 0、敵の設定に `defense` がなければ乱数を呼ばず防御 0、
 * それ以外は `rollDefense`（必ず2回）で、張れば量に防御の加算を足し、張らなければ 0。これが defense（激昂の倍率はかけない）。
 * 攻撃・防御に足す加算は、敵の1体のポイント（`unitPoints`）の倍数に切り捨てる（1 では今と同じ値）。倍率は乱数を使わない。
 * 行動が首ごとの量 `bites`（加算前の配列）を持つときは、首ごとに「量＋攻撃の加算」（baseAmount。割合の前）と、
 * 激昂の倍率をかけて切り捨てた量に割合 `bitePercent`（行動が持つときだけ。一斉攻撃）をかけて首ごとに切り上げた量（amount。`biteShareOf`）を求め、
 * 予告の `bites` を `[{ baseAmount, amount }, …]` にし、予告の `baseAmount`・`amount` はその合計にする（首ごとに丸めてから合計し、合計に倍率はかけない）。
 * 順は「加算を足す → 激昂をかけて切り捨て → 割合をかけて切り上げ」。`bitePercent` は予告にそのまま写る（噛みつきは持たず、割合をかけない）。
 * 例（量 7 の首4本、加算 8、激昂 120%、割合 40）: `bites` は `{15, 8}` が4つ、amount 32、baseAmount 60（15 → 18 → 18 の 40% = 7.2 → 8）。攻防・予告の札が使う首ごとの量は `bites[i].amount` だけ。
 * 総攻撃の行動（`fromLegion === true`。量は攻めてくる軍勢の人数）と、量をそのまま出す行動（`flatAmount === true`。復讐の剣の溜まった量・メテオの残った量）は、防御を決めた後に、ステージの加算も激昂の倍率もかけず `amount`・`baseAmount` を行動の量にする（乱数は防御の道だけ）。
 * 持たない行動は今のまま（キーも増えない）。`bites` は子・亡者・石化・石の盾・防御の持ち越しと組み合わせない。
 * 行動が振りかぶりの長さの割合 `windupPercent`（デス詠唱のデスのターンでは割合はデスの倍率）を持つときは、攻撃の `baseAmount` を「量＋攻撃の加算」に割合をかけて切り上げた量（`windupScaled`）にし、激昂の倍率はその後にかける（予告に `windupPercent` は残さない）。
 * 順は「加算を足す → 長さの割合をかけて切り上げ → 激昂をかけて切り捨て」。例（量 20・加算 0・割合 75・激昂 120%）: baseAmount 15、amount 18。
 * 行動が来る攻撃の量 `upcoming`（振りかぶりの行動と、デス詠唱の準備のターンの行動（`chant`。割合はデスの倍率）。加算の前・割合の前）を持つときは、予告に `upcoming: { baseAmount, amount }`（`baseAmount` は加算を足し割合をかけて切り上げた量、`amount` は激昂の倍率をかけた量）を足す。
 * 総攻撃（`fromLegion`）・量をそのまま出す行動（`flatAmount`）・首ごとの量（`bites`）の道は `upcoming`・`windupPercent` と組み合わせない。
 * @param {{ unitPoints?: number, behavior: { type: string }, defense?: { chance: number, range: { min: number, max: number } } }} spec 敵の種類の設定
 * @param {import('./combatants.js').EnemyAction} action 行動の決まりが決めた行動（量は加算の前）
 * @param {import('./stageBonus.js').StageBonus} bonus 予告に足す加算量（ステージの加算。受け継ぐ強さを持つ敵は、`enemyTurn.js` の `enemyIntentOf` がその行動に足す分を加えた値を渡す）
 * @param {number} battleTurn 戦闘のターン数（1 から）
 * @param {{ fromTurn: number, stepPercent: number }} rage 激昂の設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @returns {import('./combatants.js').EnemyIntent} 新しい予告
 */
export function createIntent(spec, action, bonus, battleTurn, rage, random) {
  const { guard, upcoming, windupPercent, ...rest } = action;
  const unit = unitPointsOf(spec);
  const defenseBonus = floorToUnit(bonus.defense, unit);
  let defense = 0;
  if (guard !== undefined) {
    defense = guard + defenseBonus;
  } else if (!isOpeningAction(spec.behavior, action) && spec.defense !== undefined) {
    const rolled = rollDefense(spec.defense, random, unit);
    defense = rolled === null ? 0 : rolled + defenseBonus;
  }
  if (action.fromLegion === true || action.flatAmount === true) {
    return { ...rest, amount: action.amount, baseAmount: action.amount, defense };
  }
  const percent = rageStatusOf(rage, battleTurn).percent;
  if (action.bites !== undefined) {
    const attackBonus = floorToUnit(bonus.attack, unit);
    const bites = action.bites.map((value) => {
      const biteBase = value + attackBonus;
      return { baseAmount: biteBase, amount: biteShareOf(ragedAmount(biteBase, percent, unit), action.bitePercent) };
    });
    return { ...rest, bites, ...sumBites(bites), defense };
  }
  const attackBonus = floorToUnit(bonus.attack, unit);
  const baseAmount =
    action.kind === 'attack' ? windupScaled(action.amount + attackBonus, windupPercent, unit) : action.amount;
  const intent = {
    ...rest,
    amount: ragedAmount(baseAmount, percent, unit),
    baseAmount,
    defense,
  };
  if (upcoming !== undefined) {
    const upcomingBase = windupScaled(upcoming + attackBonus, windupPercent, unit);
    intent.upcoming = { baseAmount: upcomingBase, amount: ragedAmount(upcomingBase, percent, unit) };
  }
  return intent;
}

/**
 * 振りかぶりの長さの割合・デスの倍率（行動の `windupPercent`）を量にかけ、1体のポイントの倍数に切り上げる（割合をかけるのはこのファイルだけ）。
 * `percent` が `undefined`（割合を持たない行動）なら `value` をそのまま返す（割合を持たない行動は量を変えない）。
 * 式は `Math.ceil((value * percent) / (100 * unit)) * unit`。整数どうしの割り算で、割り切れるときは正確な整数、
 * 割り切れないときは整数から十分離れるので、浮動小数の誤差で切り上げがずれない。
 * @param {number} value 割合の前の量（攻撃の加算を足した後。0 以上の整数）
 * @param {number|undefined} percent 振りかぶりの長さの割合（デス詠唱（`chant`）ではデスの倍率）（1 以上の整数の百分率。なければ undefined）
 * @param {number} unit 1体のポイント（1 以上の整数）
 * @returns {number} 割合をかけた量
 */
function windupScaled(value, percent, unit) {
  if (percent === undefined) return value;
  return Math.ceil((value * percent) / (100 * unit)) * unit;
}

/**
 * 首ごとの量（`{ baseAmount, amount }` の配列）の合計を求める。
 * @param {ReadonlyArray<{ baseAmount: number, amount: number }>} bites 首ごとの量
 * @returns {{ baseAmount: number, amount: number }} それぞれの合計
 */
function sumBites(bites) {
  return {
    baseAmount: bites.reduce((sum, bite) => sum + bite.baseAmount, 0),
    amount: bites.reduce((sum, bite) => sum + bite.amount, 0),
  };
}

/**
 * 倍率の前の攻撃の量（baseAmount）から、いまのターン数の激昂の倍率で amount を数え直した新しい予告を返す（乱数は呼ばない。防御などはそのまま）。
 * 攻撃に移した溜め（`stockSpentOf`。体当たり）は baseAmount に足してから倍率をかける（威力全体に倍率。持たない敵は 0 で baseAmount だけ）。
 * baseAmount・stock.spent・ターン・rage だけから amount を決めるので、何度通しても同じ結果になる。
 * 例（攻撃 4・溜め 5・1体のポイント 1）: 15 ターン目まで 9、16 ターン目 10、17 ターン目 12。
 * 予告が首ごとの量 `bites` を持つときは、首ごとに `baseAmount` から激昂をかけ、予告の `bitePercent`（あれば。設定ではなく予告の値を読む）の割合で切り上げた `amount` を、`createIntent` と同じ式（`biteShareOf`）で求め直して合計する（溜めは足さない。合計に倍率をかけない）。持たない予告は上のとおり。
 * 魅了の予告（`charmed === true`。量は魅了で敵についた剣）は数え直さず、そのまま写す（激昂の倍率はかけない。DEBUG の戦闘のターン・激昂の値の変更でも量が動かない）。
 * 総攻撃の予告（`fromLegion === true`。量は攻めてくる軍勢の人数）と、量をそのまま出す予告（`flatAmount === true`。復讐の剣・メテオ）も同じく、数え直さずそのまま写す。
 * ふつうの道で予告が来る攻撃の量 `upcoming` を持つときは、`upcoming.amount` も `upcoming.baseAmount` からそのターンの倍率で数え直す（`upcoming.baseAmount` はそのまま。持たない予告はキーが増えない）。
 * 攻撃の予告の `baseAmount` は割合をかけた後の量なので、上の式のままで割合を含む。
 * @param {{ unitPoints?: number }} spec 敵の種類の設定
 * @param {import('./combatants.js').EnemyIntent} intent 今の予告
 * @param {number} battleTurn 戦闘のターン数（1 から）
 * @param {{ fromTurn: number, stepPercent: number }} rage 激昂の設定
 * @returns {import('./combatants.js').EnemyIntent} 新しい予告
 */
export function refreshIntent(spec, intent, battleTurn, rage) {
  if (intent.charmed === true || intent.fromLegion === true || intent.flatAmount === true) return { ...intent };
  if (intent.bites !== undefined) {
    const percent = rageStatusOf(rage, battleTurn).percent;
    const unit = unitPointsOf(spec);
    const bites = intent.bites.map((bite) => ({
      baseAmount: bite.baseAmount,
      amount: biteShareOf(ragedAmount(bite.baseAmount, percent, unit), intent.bitePercent),
    }));
    return { ...intent, bites, ...sumBites(bites) };
  }
  const percent = rageStatusOf(rage, battleTurn).percent;
  const unit = unitPointsOf(spec);
  const refreshed = {
    ...intent,
    amount: ragedAmount(intent.baseAmount + stockSpentOf(intent), percent, unit),
  };
  if (intent.upcoming !== undefined) {
    refreshed.upcoming = { baseAmount: intent.upcoming.baseAmount, amount: ragedAmount(intent.upcoming.baseAmount, percent, unit) };
  }
  return refreshed;
}

/**
 * 予告に持ち越した溜めを付け、威力（amount）を数え直した予告を返す（乱数は呼ばない）。
 * 持ち越さない敵は `intent` そのもの（同じオブジェクト。キーも増えない）。
 * 持ち越す敵は `intentWithStock` で defense・stock を付け直してから `refreshIntent` で amount を求める（何度通しても同じ結果）。
 * @param {{ unitPoints?: number, carryDefense?: boolean }} spec 敵の種類の設定
 * @param {import('./combatants.js').EnemyIntent} intent 予告
 * @param {number} stock 持ち越した溜め（0 以上の整数）
 * @param {number} battleTurn 戦闘のターン数（1 から）
 * @param {{ fromTurn: number, stepPercent: number }} rage 激昂の設定
 * @returns {import('./combatants.js').EnemyIntent} 溜めを付けて数え直した予告（持ち越さない敵は `intent` そのもの）
 */
export function stockedIntent(spec, intent, stock, battleTurn, rage) {
  if (!carriesDefense(spec)) return intent;
  return refreshIntent(spec, intentWithStock(spec, intent, stock), battleTurn, rage);
}
