/**
 * 責務: 敵のターンの始まりの組み立て（行動の決まりの抽選の前にターンの始まりの仕組みの準備（軍勢が駆けつける。`TURN_PREPARES`）を通し、行動の決まりで次の行動を決め、予告を作って仕組みごとの付け足し（溜め・子の数・列の印・魅了・中断の線）を順に通し、ターンの始まりの仕組みの数え（攻城兵器・穴掘り・せりふ）を進める）。
 * ゲームの状態は読むだけで書き換えず、敵の状態に入れる値を返す。渡された乱数（`game.random`）だけを使う（ルール層）。
 */

import { enemySpecOf } from './enemyTypes.js';
import { planBehaviorAction } from './enemyBehaviors.js';
import { enemySituationOf } from './enemyParts.js';
import { createIntent, stockedIntent } from './enemyIntent.js';
import { intentWithMinions } from './enemySplit.js';
import { withMarkColumn } from './columnMarks.js';
import { charmedIntent } from './enemyCharm.js';
import { releaseBoostOf } from './upgradeBoosts.js';
import { advanceSiege } from './enemySiege.js';
import { arriveLegion, legionViewOf } from './enemyLegion.js';
import { advanceBurrow } from './enemyBurrow.js';
import { chantedIntent } from './enemyChant.js';
import { enemyLineRowsOf, linesAtTurnStart } from './enemyLines.js';
import { isStageEntryTurn } from './enemyForm.js';
import { bonusWithLearned } from './enemyLearned.js';

/**
 * ターンの始まりに決めた、`game.enemy` に入れる値。
 * @typedef {Object} EnemyTurnStart
 * @property {import('./combatants.js').EnemyIntent} intent 敵の次の行動の予告
 * @property {object} behaviorState 行動の決まりの状態（次のターンへ持ち越す）
 * @property {import('./enemySiege.js').SiegeState|null} siege 攻城兵器の状態（兵器を持たない敵は null）
 * @property {import('./enemyLegion.js').LegionState|null} legion 駆けつけた後の軍勢の状態（軍勢を持たない敵は null）
 * @property {import('./enemyBurrow.js').BurrowState|null} burrow 穴掘りの状態（穴掘りを持たない敵は null。穴を掘るターンは待機の数が入る）
 * @property {import('./enemyLines.js').EnemyLineState|null} lines ターンの始まりのきっかけを数えた後のせりふの状態（せりふの行がない敵は null）
 */

/**
 * ターンの始まりの準備の表。各行 `{ key, prepare }` の `key` は `game.enemy` の項目名、`prepare` は `(game, spec) => 値`。
 * 行動の決まりの抽選より前に通す（行動の決まりが準備の結果を読むため）。持たない敵は乱数を呼ばない。
 * 行: 1. `legion`（軍勢が駆けつける。`arriveLegion`。軍勢を持たない敵は null を返し乱数なし。持つ敵は総攻撃のターン以外で乱数 1 回）。
 * @type {ReadonlyArray<Readonly<{ key: string, prepare: (game: import('./Game.js').Game, spec: object) => unknown }>>}
 */
const TURN_PREPARES = Object.freeze([
  Object.freeze({
    key: 'legion',
    prepare: (game, spec) => arriveLegion(spec, game.enemy.legion ?? null, game.enemy.maxHp, game.battleTurn, game.config.rage, game.random),
  }),
]);

/**
 * 予告への仕組みごとの付け足しの表。1行が1つの仕組みで、書いた順に通す（溜め・子の数を付けた後に列の印を選ぶ）。
 * 付け足しは乱数を呼ばない。
 * 各行の `add` は `(intent, game, spec) => intent`（その仕組みを持たない敵・行動には同じ予告を返す）。
 * 行: 1. 持ち越した防御の溜め（`stockedIntent`。持ち越す敵だけ）／2. 子の数（`intentWithMinions`。子を持つ敵だけ）／3. 印の列（`withMarkColumn`。印の求めがある行動だけ）／4. 魅了（`charmedIntent`。`game.enemy.charm`＝ターンの始めに魅了で敵についた兵から量を決める。魅了の行動だけ。乱数なし）／5. 中断の線（`chantedIntent`。デス詠唱を持つ敵の準備のターンの予告だけ。乱数なし）。
 * @type {ReadonlyArray<Readonly<{ add: (intent: import('./combatants.js').EnemyIntent, game: import('./Game.js').Game, spec: object) => import('./combatants.js').EnemyIntent }>>}
 */
const INTENT_ADDITIONS = Object.freeze([
  Object.freeze({
    add: (intent, game, spec) => stockedIntent(spec, intent, game.enemy.defenseStock ?? 0, game.battleTurn, game.config.rage),
  }),
  Object.freeze({
    add: (intent, game, spec) => intentWithMinions(spec, intent, game.enemy.minions ?? 0),
  }),
  Object.freeze({
    add: (intent, game) => withMarkColumn(intent, game.columns, game.config, releaseBoostOf(game.config, game.upgrades)),
  }),
  Object.freeze({
    add: (intent, game) => charmedIntent(intent, game.enemy.charm ?? null),
  }),
  Object.freeze({
    add: (intent, game, spec) => chantedIntent(spec, intent, game.enemy.maxHp),
  }),
]);

/**
 * ターンの始まりの仕組みの数えの表。各行 `{ key, advance }` の `key` は `game.enemy` の項目名、`advance` は `(game, spec, start) => 値`。
 * 予告と決まりの状態を作った後に、書いた順に通す。
 * 各行の `advance` の第3引数 `start` は組み立て中の値（`start.intent` が新しい予告。行 `burrow` が読む。`start` に入れた前の行の結果も読めるが、書き換えない）。
 * 行: 1. `siege`（攻城兵器の数えを進め、出る番なら出す。`advanceSiege`。戦闘の 1 ターン目と兵器が出るターンだけ乱数 1 回）／2. `burrow`（穴掘りの数えを進め、穴を掘るターンなら待機の数を引く。`advanceBurrow`。穴掘りを持たない敵は null を返し乱数なし。持つ敵は予告が穴を掘る行動のときだけ乱数 1 回）／3. `lines`（ターンの始まりのせりふのきっかけを数える。`linesAtTurnStart`。前の予告の `variant` は、新しい予告を入れる前の `game.enemy.intent` から読む。せりふの行がない敵は null。乱数なし）。
 * @type {ReadonlyArray<Readonly<{ key: string, advance: (game: import('./Game.js').Game, spec: object, start: object) => unknown }>>}
 */
const TURN_ADVANCES = Object.freeze([
  Object.freeze({
    key: 'siege',
    advance: (game, spec) => advanceSiege(spec, game.enemy.siege ?? null, game.battleTurn, game.stageBonus(), game.random),
  }),
  Object.freeze({
    key: 'burrow',
    advance: (game, spec, start) => advanceBurrow(spec, game.enemy.burrow ?? null, start.intent, game.battleTurn, game.config.rage, game.random),
  }),
  Object.freeze({
    key: 'lines',
    advance: (game, spec, start) =>
      linesAtTurnStart(enemyLineRowsOf(game.config, game.enemy.typeId), game.enemy.lines ?? null, {
        battleStart: isStageEntryTurn(game),
        variant: start.intent.variant,
        lastVariant: game.enemy.intent?.variant,
      }),
  }),
]);

/**
 * 行動から、今の敵の予告（ステージの加算・防御の量・激昂の倍率をかけたもの）を作り、仕組みごとの付け足し（表 `INTENT_ADDITIONS`）を順に通す。
 * 受け継いだ強さ `game.enemy.learned` は、その行動に足す分をステージの加算に加えて `createIntent` に渡す（`bonusWithLearned`。足すのはここだけ。抽選の後の量に足すので乱数の順と回数は変わらない）。
 * 乱数を呼ぶのは `createIntent` の防御の抽選だけ（行動が防御の量を持たず、敵が防御の設定を持ち、隙でないときだけ2回）。付け足しは乱数を呼ばない。
 * 防御を持ち越す敵は溜めを足した威力全体に激昂の倍率がかかる（`stockedIntent`）。印の求めを持つ行動は、その時点の列から印の列を選ぶ。
 * @param {import('./Game.js').Game} game ゲーム（読むだけ。書き換えない）
 * @param {import('./combatants.js').EnemyAction} action 行動の決まりが決めた行動
 * @returns {import('./combatants.js').EnemyIntent} 新しい予告
 */
export function enemyIntentOf(game, action) {
  const spec = enemySpecOf(game.config, game.enemy.typeId);
  const bonus = bonusWithLearned(game.stageBonus(), game.enemy.learned ?? null, action);
  const intent = createIntent(spec, action, bonus, game.battleTurn, game.config.rage, game.random);
  return INTENT_ADDITIONS.reduce((current, row) => row.add(current, game, spec), intent);
}

/**
 * 敵のターンの始まりを決める（乱数は駆けつける数（軍勢を持つ敵だけ） → 行動の決まりの抽選 → 防御の抽選（張るか・量） → 兵器の数え → 穴掘りの数（穴を掘るターンだけ） の順）。
 * 最初に表 `TURN_PREPARES` を通し（軍勢が駆けつける）、駆けつけた後の軍勢の画面向けの値を行動の決まりへ渡す。
 * いまの敵の次の行動を行動の決まりで決め（決まりの種類ごとの使い方は `enemyBehaviors.js`、防御は `enemyDefense.js`）、予告を作り、
 * 表 `TURN_ADVANCES` の仕組みの数えを進める。`game` は書き換えず、`game.enemy` に入れる値を返す。
 * 予告を決めるときの局面で行動が決まり、攻防で局面が変わると次のターンの予告から新しい局面の行動になる。
 * 行動の決まりへは今の首の数（`game.enemyHeads()?.count`。首を持たない敵は null。`multihead` だけが読む）も渡す。
 * @param {import('./Game.js').Game} game ゲーム（読むだけ。書き換えない）
 * @returns {EnemyTurnStart} `game.enemy` に入れる `intent`・`behaviorState`・`siege`・`legion`・`burrow`・`lines`
 */
export function planEnemyTurn(game) {
  const spec = enemySpecOf(game.config, game.enemy.typeId);
  const prepared = {};
  for (const row of TURN_PREPARES) prepared[row.key] = row.prepare(game, spec);
  const { action, state } = planBehaviorAction(
    spec.behavior,
    game.enemy.behaviorState,
    game.random,
    game.enemyUnitPoints(),
    enemySituationOf(game.enemy.parts),
    game.enemyHeads()?.count ?? null,
    legionViewOf(spec, prepared.legion, game.enemy.maxHp),
  );
  const start = { intent: enemyIntentOf(game, action), behaviorState: state, ...prepared };
  for (const row of TURN_ADVANCES) start[row.key] = row.advance(game, spec, start);
  return start;
}
