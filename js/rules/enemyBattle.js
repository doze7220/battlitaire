/**
 * 責務: 1回の攻防の計算の組み立て（攻防の前の札の燃やしの抽選、計算の入力（ゲージ・城・敵と、仕組みごとの入力の表）、`computeBattle` の呼び出し、攻防の後の敵の状態（仕組みごとの表））。
 * 敵の妨害を防ぐ回数を計算へ渡し、盗む分と残り火が付くのは攻防の後に防ぐ（判定は `ailmentGuard.js`）。ゲームの状態は読むだけで書き換えず、計算の結果と敵の状態に入れる値を返す。渡された乱数（`game.random`）だけを使う（ルール層）。
 */

import { enemySpecOf } from './enemyTypes.js';
import { planActionBurns } from './cardBurn.js';
import { computeBattle } from './battle.js';
import { battlePartsOf } from './enemyParts.js';
import { raiseTroopsOf } from './enemyRaise.js';
import { stockAfterBattle } from './enemyStock.js';
import { siegeBattleInput, siegeAfterBattle } from './enemySiege.js';
import { strikeOrderOf, isEvading, frontOrderOf } from './enemyStrike.js';
import { isPetrifying, petrifyCountOf, stoneBattleInput, stoneAfterBattle } from './enemyStone.js';
import { isDeathStrike, deathBattleInput } from './enemyDeath.js';
import { isRegenerating } from './enemyHeads.js';
import { isDeepWound } from './enemyRevenge.js';
import { beguileBattleInput, beguiledPierceOf, beguiledBulwarkOf } from './enemyBeguile.js';
import { legionBattleInput, legionAfterBattle } from './enemyLegion.js';
import { theftAfterBattle } from './enemyTheft.js';
import { burrowBattleInput, burrowAfterBattle } from './enemyBurrow.js';
import { behaviorStateAfterBattle } from './enemyBehaviors.js';
import { heroPowersByGauge } from './heroes.js';
import { guardsAilment } from './ailmentGuard.js';
import { embersAfterBattle, lightEmbers } from './enemyEmbers.js';
import { planColumnFires, columnFiresAfterBattle } from './columnFire.js';
import { enemyLineRowsOf, linesAfterBattle } from './enemyLines.js';
import { studyUpsOf, studyAfterBattle } from './enemyStudy.js';

/**
 * 1回の攻防の計算の結果と、攻防の後に `game.enemy` へ入れる値。
 * @typedef {Object} EnemyBattleOutcome
 * @property {import('./battle.js').BattleCalc} calc `computeBattle` の結果
 * @property {string[]} ailmentGuarded この攻防で防いだ妨害の種類の並び（`calc.ailmentGuarded` に、盗むを防いだときは `theft`、残り火が付くのを防いだときは `burn` を足したもの。`ailmentGuard.js` の `AILMENTS` の値。長さが使った回数）
 * @property {{ hp: number, parts: *, minions: number, columnFires: number[], defenseStock: number, siege: import('./enemySiege.js').SiegeState|null, stone: import('./enemyStone.js').StoneState|null, legion: import('./enemyLegion.js').LegionState|null, stolenActions: number, burrow: import('./enemyBurrow.js').BurrowState|null, behaviorState: object, study: import('./enemyStudy.js').EnemyStudyState|null, lines: import('./enemyLines.js').EnemyLineState|null, embers: import('./enemyEmbers.js').EmbersState|null }} enemy 攻防の後の敵の状態（`game.enemy` に入れる値）
 * @property {string[]} countUps この攻防で数が増える行動の積み上げの種類の並び（`enemyStudy.js` の `studyUpsOf` の値。`COUNT_KINDS` の順。増えなければ空）
 * @property {import('./enemyEmbers.js').EmberLight|null} emberLight この攻防の最後に残り火が付いた（または防いだ）結果（`lightEmbers` の値。何も起きなければ null）
 */

/**
 * 攻防の計算の入力のうち、仕組みごとの分の表（敵の状態・設定・予告の項目・陣地のゲージから作る入力）。各行 `{ key, input }` の `key` は `BattleInput` の項目名、`input` は `(game, spec, intent) => 値`。
 * 予告の量・当たる順のように攻防の計算がそのまま使う行動の属性（`kind`・`amount`・`defense`・`strikeOrder`・`evade`・`petrify`・`death`・`deepWound`）はこの表の行にせず、`resolveEnemyBattle` の `enemyAction` に入れる。
 * 予告の項目から作る仕組みの入力（行 `minions` の子の数、行 `beguile` の魅了（小）で奪う兵）は表の行にする（行 `beguile` は予告の項目 `beguile` と陣地のゲージから作る）。
 * どの行も乱数を呼ばない。
 * 行: 1. `enemyParts`（親子の HP と当たる順。`battlePartsOf`）／2. `minions`（予告の子の数）／3. `split`（設定の `split`）／4. `raise`（亡者になりうる盾の兵。`raiseTroopsOf`。陣地の英雄のポイント `heroPowersByGauge(game.heroTroops)` も渡す）／5. `siege`（攻城兵器。`siegeBattleInput`）／6. `stone`（石の盾のポイント。`stoneBattleInput`。`game.enemy.stone ?? null` で受ける）／7. `beguile`（魅了（小）で奪う兵と足す量。`beguileBattleInput`。予告が `beguile` を持たなければ `null`）／8. `legion`（軍勢の入力。`legionBattleInput`。`game.enemy.legion ?? null` で受け、軍勢を持たない敵は `null`）／9. `burrow`（穴掘りの入力 `{ waiting, raid, power }`。`burrowBattleInput`。`game.enemy.burrow ?? null` で受け、穴掘りを持たない敵は `null`）／10. `death`（デスで即死する兵の人数 `DeathTroops`。`deathBattleInput`。予告がデスの行動でなければ `null`。英雄の守りの有無は見ない＝守りで起きないかは `computeBattle` が決める）／11. `petrifyCount`（石化で石になる兵の人数。`petrifyCountOf`。石化の行動でなければ 0）／12. `columnFires`（この攻防で火が残る列の番号。`planColumnFires`。攻防の間に列は変わらないので、攻防の頭の列＝札が燃える時点の列で決める。燃える札の並びからは求めない）。
 * @type {ReadonlyArray<Readonly<{ key: string, input: (game: import('./Game.js').Game, spec: object, intent: import('./combatants.js').EnemyIntent) => unknown }>>}
 */
const BATTLE_INPUTS = Object.freeze([
  Object.freeze({ key: 'enemyParts', input: (game, spec, intent) => battlePartsOf(spec, game.enemy.parts, intent.kind) }),
  Object.freeze({ key: 'minions', input: (game, spec, intent) => intent.minions ?? 0 }),
  Object.freeze({ key: 'split', input: (game, spec) => spec.split ?? null }),
  Object.freeze({ key: 'raise', input: (game, spec) => raiseTroopsOf(spec, game.gauges, game.elites, heroPowersByGauge(game.heroTroops)) }),
  Object.freeze({
    key: 'siege',
    input: (game, spec) => siegeBattleInput(spec, game.enemy.siege ?? null, game.battleTurn, game.config.rage),
  }),
  Object.freeze({ key: 'stone', input: (game, spec) => stoneBattleInput(spec, game.enemy.stone ?? null) }),
  Object.freeze({ key: 'beguile', input: (game, spec, intent) => beguileBattleInput(spec, intent, game) }),
  Object.freeze({ key: 'legion', input: (game, spec, intent) => legionBattleInput(spec, game.enemy.legion ?? null, intent) }),
  Object.freeze({ key: 'burrow', input: (game, spec) => burrowBattleInput(spec, game.enemy.burrow ?? null) }),
  Object.freeze({ key: 'death', input: (game, spec, intent) => deathBattleInput(intent, game) }),
  Object.freeze({ key: 'petrifyCount', input: (game, spec, intent) => petrifyCountOf(game, intent) }),
  Object.freeze({ key: 'columnFires', input: (game, spec, intent) => planColumnFires(intent, game.columns) }),
]);

/**
 * 攻防の後の敵の状態のうち、仕組みごとの分の表。各行 `{ key, after }` の `key` は `game.enemy` の項目名、`after` は `(game, spec, intent, calc, countUps) => 値`（`countUps` はこの攻防で数が増える行動の積み上げの種類の並びで、`resolveEnemyBattle` が `studyUpsOf` で1回だけ求める）。
 * 書いた順に通し、どの行も攻防の前の `game.enemy` を読む（`game` は書き換えない）。攻防の後の HP（`hp`）は表の行ではなく必ず入れる。
 * 行: 1. `parts`（親子の HP）／2. `minions`（敵の攻撃で死んだ盾の兵が次の子の数）／3. `defenseStock`（残った防御の溜め。`stockAfterBattle`）／4. `siege`（攻城兵器の状態。`siegeAfterBattle`。乱数を呼びうるのはこの行だけ）／5. `stone`（石像。`stoneAfterBattle`。`game.enemy.stone ?? null` で受ける）／6. `charm`（魅了で敵についた兵。攻防の後は必ず `null` に戻す。予告の `charmed: true` は攻防の後も残るので、攻防の後の段階は「`charmed === true` で `charm === null`」になる）／7. `legion`（攻防の後の軍勢。`legionAfterBattle`。`game.enemy.legion ?? null` で受け、軍勢を持たない敵は `null`。構えの予告の `rally` から軍勢に当たった量を引いて次の総攻撃の人数にする）／8. `stolenActions`（次のターンの始まりに行動回数から引く数。`theftAfterBattle`。前の値には足さず、攻防ごとに入れ直す。盗まない敵・敵を倒した攻防・決着した攻防は 0）／9. `burrow`（攻防の後の穴掘り。`burrowAfterBattle`。`game.enemy.burrow ?? null` で受け、穴掘りを持たない敵は `null`。敵を倒した攻防は `{ waiting: 0, raid: 0 }`、ほかは `raid` が待機の数から剣が当たった数 `calc.burrow.hit` を引いた生き残り）／10. `behaviorState`（行動の決まりの状態。`behaviorStateAfterBattle`。攻防の結果を次の行動に使う決まりだけ状態を変え、ほかは攻防の前の状態そのもの。乱数なし）／11. `columnFires`（列に残る火。`columnFiresAfterBattle`。前の値には足さず、攻防ごとに入れ直すので、前のターンの火はここで消える。敵を倒した攻防・決着した攻防は `[]`）／12. `study`（行動の積み上げの数。`studyAfterBattle`。`game.enemy.study ?? null` で受け、数えない敵は `null`。`countUps` の種類を 1 ずつ足す。乱数なし）／13. `lines`（攻防の後のせりふのきっかけを数える。`linesAfterBattle`。`game.enemy.lines ?? null` で受け、せりふの行がない敵は `null`。積み上げが増えたきっかけには `countUps` をそのまま渡す。乱数なし）／14. `embers`（攻防の後の残り火。`embersAfterBattle`。`game.enemy.embers ?? null` で受け、火を持たない敵は `null`。燃えた自動兵士の記録を 0 に戻し、敵を倒した攻防は火も 0。乱数なし。火が付くのは表を通した後の `lightEmbers`）。
 * @type {ReadonlyArray<Readonly<{ key: string, after: (game: import('./Game.js').Game, spec: object, intent: import('./combatants.js').EnemyIntent, calc: import('./battle.js').BattleCalc, countUps: string[]) => unknown }>>}
 */
const AFTER_BATTLE = Object.freeze([
  Object.freeze({ key: 'parts', after: (game, spec, intent, calc) => calc.enemyParts }),
  Object.freeze({ key: 'minions', after: (game, spec, intent, calc) => calc.minions }),
  Object.freeze({
    key: 'defenseStock',
    after: (game, spec, intent, calc) => stockAfterBattle(spec, intent, calc.events, calc.enemyDefeated),
  }),
  Object.freeze({
    key: 'siege',
    after: (game, spec, intent, calc) => siegeAfterBattle(spec, game.enemy.siege ?? null, calc, game.random),
  }),
  Object.freeze({
    key: 'stone',
    after: (game, spec, intent, calc) => stoneAfterBattle(spec, game.enemy.stone ?? null, game, intent, calc),
  }),
  Object.freeze({ key: 'charm', after: () => null }),
  Object.freeze({
    key: 'legion',
    after: (game, spec, intent, calc) => legionAfterBattle(spec, game.enemy.legion ?? null, intent, calc),
  }),
  Object.freeze({ key: 'stolenActions', after: (game, spec, intent, calc) => theftAfterBattle(spec, calc) }),
  Object.freeze({
    key: 'burrow',
    after: (game, spec, intent, calc) => burrowAfterBattle(spec, game.enemy.burrow ?? null, calc),
  }),
  Object.freeze({
    key: 'behaviorState',
    after: (game, spec, intent, calc) => behaviorStateAfterBattle(spec.behavior, game.enemy.behaviorState, intent, calc),
  }),
  Object.freeze({ key: 'columnFires', after: (game, spec, intent, calc) => columnFiresAfterBattle(calc) }),
  Object.freeze({
    key: 'study',
    after: (game, spec, intent, calc, countUps) => studyAfterBattle(game.enemy.study ?? null, countUps),
  }),
  Object.freeze({
    key: 'lines',
    after: (game, spec, intent, calc, countUps) =>
      linesAfterBattle(enemyLineRowsOf(game.config, game.enemy.typeId), game.enemy.lines ?? null, {
        defeated: calc.enemyDefeated,
        countUps,
      }),
  }),
  Object.freeze({ key: 'embers', after: (game, spec, intent, calc) => embersAfterBattle(game.enemy.embers ?? null, calc) }),
]);

/**
 * 1回の攻防を計算する（条件 `canResolveBattle` は呼ぶ側が確かめる）。`game` は書き換えない。
 * 乱数は 燃やす枚数 → 燃やす列 → （計算の後）兵器の次の抽選 → 残り火が付く持ち場 の順に呼ぶ（当たる順・空振りは予告から引くだけで乱数を呼ばない。持ち場の抽選を呼ぶのは、火を持つ敵の、火が付きうる攻防だけ）。
 * 入力の `enemyAction` は予告の行動の属性（`kind`・`amount`・`defense`、当たる順 `strikeOrder`＝行動が持たなければ設定の既定、空振り `evade`、石化 `petrify`、デス `death`、首ごとの噛む先 `bites`、全回復 `regen`、城の最大 HP も減る印 `deepWound`＝`isDeepWound`、城の手前の受け止めの順 `frontOrder`＝`frontOrderOf`）。敵の状態・設定・予告の項目・陣地のゲージから作る入力は `BATTLE_INPUTS` の表。
 * 魅了（小）の奪う兵は攻防の頭（敵が攻撃する前）の陣地のゲージで決める（表の行 `beguile`）。
 * 城の減った最大 HP `game.castle.lostMaxHp` は、城の HP・本来の最大と同じ並びで入力 `castleLostMaxHp` に渡す。
 * 英雄の守り `game.heroGuard`（`null` は守りなし）は、ゲージ・城と同じ並びで入力 `heroGuard` に渡す（自軍の側の状態なので `BATTLE_INPUTS` の表には入れない）。
 * 英雄の先制 `game.heroFirstStrike`（`null` は先制でない）も、ゲージ・城と同じ並びで入力 `firstStrike` に渡す（自軍の側の状態なので `BATTLE_INPUTS` の表には入れない）。
 * 英雄の返し `game.castleRiposte()`（`null` は返さない）は入力 `riposte` に渡す（自軍の側の状態なので `BATTLE_INPUTS` の表には入れない）。
 * 敵の守りを抜ける兵 `game.pierceTroops()`（`null` はなし）は入力 `pierce` に渡す（自軍の側の状態なので `BATTLE_INPUTS` の表には入れない）。そのうち魅了（小）で奪われる分 `beguiled` は、表の行 `beguile` の値から `beguiledPierceOf` で求めるので、表を通した後に入れる。
 * 先頭で受け止める勇者 `game.bulwarkTroops()`（`null` はなし）は入力 `bulwark` に渡す（自軍の側の状態なので `BATTLE_INPUTS` の表には入れない）。そのうち魅了（小）で奪われる分 `beguiled` は、`pierce` と同じく表を通した後に `beguiledBulwarkOf` で求めて入れる。
 * 城の結界 `game.castleBarrier()`（英雄の結界と城のシールドを合わせた量。合わせるのは `upgradeBoosts.js` の `castleBarrierOf`）・城を直す量 `game.castleMend()`（`null` はなし）も、城の弓兵と同じく入力 `barrier`・`mend` に渡す（自軍の側の状態なので `BATTLE_INPUTS` の表には入れない。攻防の頭の列で決まる）。
 * 城が一度だけ倒れない `game.castleEndure()`（使った後・効き目なしは `null`）も、城の結界と同じ並びで入力 `endure` に渡す（自軍の側の状態なので `BATTLE_INPUTS` の表には入れない。使ったかを `game` に入れるのは呼ぶ側 `Game.resolveBattle`）。
 * 城の弓兵 `game.castleArcher()`（`null` は弓兵なし）も、ゲージ・城と同じ並びで入力 `archer` に渡す（自軍の側の状態なので `BATTLE_INPUTS` の表には入れない）。攻防の頭（敵が攻撃する前）の列で決める（この攻防の敵の行動でエルフが燃えても、その攻防の矢は飛ぶ）。
 * 弓兵（金貨を換えた分）`game.castleBowmen()`（`null` はなし）は入力 `bowmen` に渡す（自軍の側の状態なので `BATTLE_INPUTS` の表には入れない。攻防の後の人数 `calc.bowmen` を `game` に入れるのは呼ぶ側 `Game.resolveBattle`）。
 * 罠（金貨を換えた分）`game.castleTraps()`（`null` はなし）は、弓兵と同じく入力 `traps` に渡す（自軍の側の状態なので `BATTLE_INPUTS` の表には入れない。攻防の後の数 `calc.traps` を `game` に入れるのは呼ぶ側 `Game.resolveBattle`）。
 * 首ごとの噛む先は、攻防の頭（敵が噛む前）の陣地のゲージで全部の首を同時に決める（予告の札と同じ `game.biteTargets()` を読む。剣に勇者は数えない）。首を持たない敵は `bites: null`・`regen: false` で、結果は今と同じ。入力 `enemyMaxHp` は全回復の量に使う。
 * 敵の妨害を防ぐ判定の元の値 `game.ailmentGuard()`（残りの回数とボスかの組）は入力 `ailmentGuard` に渡す（石化・魅了（小）・札が燃えるは `computeBattle` が防ぐ）。盗むは仕組みごとの表を通した後に、計算で使った分を引いた残りで防ぎ、`stolenActions` を 0 にする（敵を倒した攻防・決着した攻防は盗みが 0 なので回数を使わない）。使った回数を `game` に入れるのは呼ぶ側 `Game.resolveBattle`。
 * 残り火は、盗むの処理の後に `lightEmbers` で付け、`enemy.embers` を付いた後の状態に入れ替える。防ぐ回数は先に使った分を引いた残りで判定し、防いだら `ailmentGuarded` に `burn` を足す。
 * @param {import('./Game.js').Game} game ゲーム（読むだけ。書き換えない）
 * @returns {EnemyBattleOutcome} 計算の結果と、攻防の後に `game.enemy` へ入れる値（城の HP と札の燃やしの反映は呼ぶ側）
 */
export function resolveEnemyBattle(game) {
  const intent = game.enemy.intent;
  const spec = enemySpecOf(game.config, game.enemy.typeId);
  const burns = planActionBurns(intent, game.columns, game.random);
  const input = {
    attack: game.gauges.attack ?? 0,
    defense: game.gauges.defense ?? 0,
    heal: game.gauges.heal ?? 0,
    enemyAction: {
      kind: intent.kind,
      amount: intent.amount,
      defense: intent.defense,
      strikeOrder: strikeOrderOf(intent, game.config),
      evade: isEvading(intent),
      petrify: isPetrifying(intent),
      death: isDeathStrike(intent),
      bites: game.biteTargets(),
      regen: isRegenerating(intent),
      deepWound: isDeepWound(intent),
      frontOrder: frontOrderOf('strike', intent.variant),
    },
    enemyMaxHp: game.enemy.maxHp,
    castleHp: game.castle.hp,
    castleMaxHp: game.castle.maxHp,
    castleLostMaxHp: game.castle.lostMaxHp,
    enemyHp: game.enemy.hp,
    burns,
    heroGuard: game.heroGuard ?? null,
    firstStrike: game.heroFirstStrike ?? null,
    riposte: game.castleRiposte(),
    archer: game.castleArcher(),
    bowmen: game.castleBowmen(),
    traps: game.castleTraps(),
    barrier: game.castleBarrier(),
    endure: game.castleEndure(),
    mend: game.castleMend(),
    ailmentGuard: game.ailmentGuard(),
  };
  for (const row of BATTLE_INPUTS) input[row.key] = row.input(game, spec, intent);
  const piercing = game.pierceTroops();
  input.pierce = piercing === null ? null : { total: piercing.total, beguiled: beguiledPierceOf(input.beguile, piercing.heroIds, game) };
  const bulwarks = game.bulwarkTroops();
  input.bulwark = bulwarks === null
    ? null
    : { total: bulwarks.total, beguiled: beguiledBulwarkOf(input.beguile, bulwarks.formIds, piercing?.heroIds ?? [], game) };
  const calc = computeBattle(input);
  // 行動の積み上げで数が増える種類は、ここで1回だけ決める（数の行とせりふの行が同じ並びを読む）
  const countUps = studyUpsOf(game.config, spec, game.enemy.study ?? null, game.releasedGauges, intent, calc, game.castle.maxHp);
  const enemy = { hp: calc.enemyHp };
  for (const row of AFTER_BATTLE) enemy[row.key] = row.after(game, spec, intent, calc, countUps);
  const ailmentGuarded = calc.ailmentGuarded.slice();
  if (guardsAilment(input.ailmentGuard, 'theft', enemy.stolenActions, ailmentGuarded.length)) {
    enemy.stolenActions = 0;
    ailmentGuarded.push('theft');
  }
  const ember = lightEmbers(spec, enemy.embers, intent, calc, input.ailmentGuard, ailmentGuarded.length, game.random);
  enemy.embers = ember.state;
  if (ember.light?.guarded) ailmentGuarded.push('burn');
  return { calc, enemy, ailmentGuarded, countUps, emberLight: ember.light };
}
