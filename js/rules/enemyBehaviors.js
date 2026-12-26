/**
 * 責務: 敵の行動の決まりの種類の一覧（種類 → 実装。実装は `behaviors/` の種類ごとのファイル）と、一覧から引いて呼び分ける口
 * （状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か・攻防の後の状態・設定の確かめ・親と子の局面で怒っているか・出しうる中の種類）。渡された乱数だけを使う純粋な関数（ルール層）。
 */
/**
 * 足すときに書き足す所（行動の決まりの種類）:
 * - 行動の決まりが新しいときは `js/rules/behaviors/` にその種類のファイルを1つ（実装の形は `BehaviorImpl`）。
 * - 行動の決まりが新しいときは `js/rules/enemyBehaviors.js` の `BEHAVIORS` に1行。
 * - 実装の `variants` に、その決まりが出しうる行動の中の種類（`variant`）を全部書く（決まりに `variant` を足したときも書き足す。敵のせりふの表の起動の確かめ `buildEnemyLines.js` が `behaviorVariants` で読む）。足した種類は `js/rules/trapGuard.js` の `TRAP_STOPS.strike` にも1行（書き忘れは起動で Error）。
 * - 設定の値どうしの関係（最小 ≤ 最大、どの長さにも割合がある など）の確かめが要る決まりは、その実装に `specError` を書く（起動の確かめ `buildEnemies.js` と DEBUG の値の変更 `debugRules.js` が同じ口 `behaviorSpecError` で通す）。
 * - 親と子の局面を読んで行動を変え、怒りの局面を持つ決まりは、その実装に `readsSituation: true` を付ける（怒っているかは `isPartsEnraged` が答える。画面側で種類の名前を見て決めない）。
 * - 攻防の結果を次の行動に使う決まりは、その実装に `afterBattle` を書く（`enemyBattle.js` の `AFTER_BATTLE` の行 `behaviorState` が呼ぶ。持たない決まりの状態は変わらない）。
 * - 行動の形が新しいときは、`js/rules/enemyActions.js` の先頭を参照。
 * - 行動の決まりが新しいときは、`js/rules/debugIntents.js` の `INTENT_TABLE` の1行（ほかの DEBUG の表も）を `js/rules/config.js` の先頭の「足すときに書き足す所（敵の種類）」のルール層を参照（新しい行動の中の種類・`kind` のときの予告の札の絵と文字（画面側）も同じ所）。
 */

import { steadyBehavior } from './behaviors/steady.js';
import { assaultBehavior } from './behaviors/assault.js';
import { cycleBehavior } from './behaviors/cycle.js';
import { inhaleBehavior } from './behaviors/inhale.js';
import { buildupBehavior } from './behaviors/buildup.js';
import { eitherBehavior } from './behaviors/either.js';
import { broodBehavior } from './behaviors/brood.js';
import { confuseBehavior } from './behaviors/confuse.js';
import { hoardBehavior } from './behaviors/hoard.js';
import { soarBehavior } from './behaviors/soar.js';
import { glareBehavior } from './behaviors/glare.js';
import { lureBehavior } from './behaviors/lure.js';
import { multiheadBehavior } from './behaviors/multihead.js';
import { musterBehavior } from './behaviors/muster.js';
import { reignBehavior } from './behaviors/reign.js';
import { chantBehavior } from './behaviors/chant.js';
import { avengeBehavior } from './behaviors/avenge.js';
import { starfallBehavior } from './behaviors/starfall.js';
import { awakenBehavior } from './behaviors/awaken.js';
import { enemySituationOf } from './enemyParts.js';

/**
 * 行動の決まり1種類の実装の形。
 * 状態の初期値・状態の形の確かめ（isState）・次の行動の決め方・数え下ろしの問い合わせ・隙かの問い合わせ（isOpening）・攻防の後の状態（afterBattle。任意。持たない決まりは状態を変えない）・設定の確かめ（specError。任意。持たない決まりは確かめなし）・出しうる中の種類（variants）。
 * 次の行動の決め方の引数 `situation`（親子の敵の局面。親子でない敵は `null`）は `brood` だけが読み、その次の引数 `heads`（今の首の数。首を持たない敵は `null`）は `multihead` だけが読み、最後の引数 `legion`（駆けつけた後の軍勢の画面向けの値。軍勢を持たない敵は `null`）は `muster` だけが読む。
 * @typedef {object} BehaviorImpl
 * @property {(behavior: any) => object} initialState 状態の初期値
 * @property {(state: unknown) => boolean} isState 状態の形の確かめ
 * @property {(behavior: any, state: object, random: () => number, unit: number, situation?: string|null, heads?: number|null, legion?: import('./enemyLegion.js').LegionView|null) => { action: import('./combatants.js').EnemyAction, state: object }} planNext 次の行動の決め方
 * @property {(behavior: any, state: object) => number|null} countdown 数え下ろしの問い合わせ
 * @property {(action: import('./combatants.js').EnemyAction) => boolean} isOpening 隙かの問い合わせ
 * @property {(behavior: any) => ReadonlyArray<string>} variants 出しうる行動の中の種類（`variant`）の並び（`variant` を持たない行動だけの決まりは空。乱数は呼ばない）
 * @property {(behavior: any, state: object, intent: any, calc: { events: ReadonlyArray<any> }) => object} [afterBattle] 攻防の後の状態（任意。攻防の結果を次の行動に使う決まりだけ。乱数は呼ばない）
 * @property {(behavior: any) => string|null} [specError] 設定の確かめ（任意。合えば null、外れれば理由の文。乱数は呼ばない）
 * @property {true} [readsSituation] 親と子の局面を読んで行動を変え、怒りの局面を持つ決まりの印（任意。今は `brood` だけ）
 */

/**
 * 行動の決まりの種類 → 実装の一覧。
 * @type {Readonly<Object<string, BehaviorImpl>>}
 */
const BEHAVIORS = Object.freeze({
  steady: steadyBehavior,
  assault: assaultBehavior,
  cycle: cycleBehavior,
  inhale: inhaleBehavior,
  buildup: buildupBehavior,
  either: eitherBehavior,
  brood: broodBehavior,
  confuse: confuseBehavior,
  hoard: hoardBehavior,
  soar: soarBehavior,
  glare: glareBehavior,
  lure: lureBehavior,
  multihead: multiheadBehavior,
  muster: musterBehavior,
  reign: reignBehavior,
  chant: chantBehavior,
  avenge: avengeBehavior,
  starfall: starfallBehavior,
  awaken: awakenBehavior,
});

/**
 * 種類に対応する決まりの実装を引く。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @returns {{ initialState: Function, isState: Function, planNext: Function, countdown: Function, isOpening: Function, variants: Function, afterBattle?: Function, specError?: Function, readsSituation?: true }} 決まりの実装
 * @throws {Error} 未知の種類のとき
 */
function lookupBehavior(behavior) {
  const impl = BEHAVIORS[behavior.type];
  if (!impl) throw new Error(`unknown enemy behavior type: ${behavior.type}`);
  return impl;
}

/**
 * 行動の決まりの状態の初期値を作る。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @returns {object} 決まりの状態の初期値
 * @throws {Error} 未知の種類のとき
 */
export function createBehaviorState(behavior) {
  return lookupBehavior(behavior).initialState(behavior);
}

/**
 * 値が、その決まりの状態の形か（保存したデータの確かめ用。乱数は呼ばない）。
 * 決まりごとの形は `behaviors/` の各種類のファイルの JSDoc にある。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @param {unknown} state 調べる値
 * @returns {boolean} 形が合えば true
 * @throws {Error} 未知の種類のとき
 */
export function isBehaviorState(behavior, state) {
  return lookupBehavior(behavior).isState(state);
}

/**
 * 次の行動を決める。引数の状態は書き換えず、新しい状態を返す。
 * 乱数の使い方は決まりごとで、`behaviors/` の各種類のファイルの JSDoc にある。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @param {object} state いまの決まりの状態
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量の抽選の刻み。既定 1。乱数を呼ぶ順・回数は変わらない）
 * @param {'together'|'enraged'|'young'|null} [situation] 親子の敵の局面（`brood` だけが読む。ほかの決まりは無視する。既定 null）
 * @param {number|null} [heads] 今の首の数（`multihead` だけが読む。ほかの決まりは無視する。首を持たない敵は null。既定 null）
 * @param {import('./enemyLegion.js').LegionView|null} [legion] 駆けつけた後の軍勢の画面向けの値（`muster` だけが読む。ほかの決まりは無視する。軍勢を持たない敵は null。既定 null）
 * @returns {{ action: import('./combatants.js').EnemyAction, state: object }} 次の行動と、次の決まりの状態
 * @throws {Error} 未知の種類のとき、`brood` で局面が表にない（null など）とき、`multihead` の一斉攻撃で首の数が 1 以上の整数でないとき
 */
export function planBehaviorAction(behavior, state, random, unit = 1, situation = null, heads = null, legion = null) {
  return lookupBehavior(behavior).planNext(behavior, state, random, unit, situation, heads, legion);
}

/**
 * いまのフェーズの攻撃までの残りフェーズ数を答える（0 は攻撃するフェーズ）。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @param {object} state いまの決まりの状態
 * @returns {number|null} 残りフェーズ数。数え下ろしを持たない決まりは null（`buildup` も、溜めていないターン・大攻撃のターン・溜めが1ターンの敵では null）
 * @throws {Error} 未知の種類のとき
 */
export function behaviorCountdown(behavior, state) {
  return lookupBehavior(behavior).countdown(behavior, state);
}

/**
 * その行動が隙（敵が防御を張らないターン）かを答える（乱数は呼ばない）。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @param {import('./combatants.js').EnemyAction} action 敵の行動
 * @returns {boolean} 隙なら true
 * @throws {Error} 未知の種類のとき
 */
export function isOpeningAction(behavior, action) {
  return lookupBehavior(behavior).isOpening(action);
}

/**
 * その決まりが出しうる行動の中の種類（`variant`）の並びを答える（乱数は呼ばない）。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @returns {ReadonlyArray<string>} 中の種類の並び（ないときは空）
 * @throws {Error} 未知の種類のとき
 */
export function behaviorVariants(behavior) {
  return lookupBehavior(behavior).variants(behavior);
}

/**
 * 攻防の後の決まりの状態を答える（乱数は呼ばない）。引数の状態は書き換えない。
 * 実装に `afterBattle` がない決まりは、状態そのもの（同じオブジェクト）を返す。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @param {object} state 攻防の前の決まりの状態
 * @param {import('./combatants.js').EnemyIntent} intent 攻防の前の予告
 * @param {{ events: ReadonlyArray<import('./battle.js').BattleEvent> }} calc 攻防の結果
 * @returns {object} 攻防の後の決まりの状態
 * @throws {Error} 未知の種類のとき
 */
export function behaviorStateAfterBattle(behavior, state, intent, calc) {
  const impl = lookupBehavior(behavior);
  return impl.afterBattle ? impl.afterBattle(behavior, state, intent, calc) : state;
}

/**
 * 行動の決まりの設定が、その決まりの求める関係に合うかを答える（乱数は呼ばない）。
 * 起動の確かめ（`buildEnemies.js`）と DEBUG の値の変更（`debugRules.js`）が、同じこの口で通す。
 * 確かめを持たない決まり（実装に `specError` がない）は常に null。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @returns {string|null} 合えば null、外れれば理由の文
 * @throws {Error} 未知の種類のとき
 */
export function behaviorSpecError(behavior) {
  const impl = lookupBehavior(behavior);
  return impl.specError ? impl.specError(behavior) : null;
}

/**
 * 親と子の局面で、その決まりの敵が怒っているかを答える（乱数は呼ばない）。
 * 実装に `readsSituation: true` の印がある決まりだけが、局面 `enraged`（親だけ残った）で true になる。
 * 印のない決まり（親子でも局面を読まない `reign` など）は、局面が何でも false。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @param {import('./enemyParts.js').EnemyParts|null|undefined} parts 親と子の HP（親子でない敵は null か undefined）
 * @returns {boolean} 怒っていれば true
 * @throws {Error} 未知の種類のとき
 */
export function isPartsEnraged(behavior, parts) {
  return lookupBehavior(behavior).readsSituation === true && enemySituationOf(parts) === 'enraged';
}
