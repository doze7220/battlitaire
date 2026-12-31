/**
 * 責務: 中断データ（ターンの始まり、3択の段階（候補が決まった後）、またはクリアの報酬の段階のゲームの状態）の形（型の番号・項目の表）、ゲームからデータへの変換、データの確かめ、データからゲームへの復元。
 * 純粋な計算だけ（保存先・画面・エンジンには触れない。ルール層）。
 * ブラウザを閉じても「再開」から続けるためのデータ。
 */
/**
 * 足すときに書き足す所（中断データの項目）:
 * - 状態が増えたときは、`js/rules/suspendData.js` の `FIELDS` に1行（`check` は形だけを見て、設定の数値と比べない。例外は `stageNumber` で、ACT の表（`hasStage`）と比べる）。
 * - 形が変わるので、型の番号（`js/rules/saveVersion.js` の `SAVE_VERSION`）の `ZZ` を上げる。
 * - 既にある項目の中身が増えたときは、`FIELDS.enemy.check` に形の確かめを1つ足す（例 `isStoneShape`・`isEmbersShape`・`isIntentHeadsShape`・`isCharmShape`・`isIntentBeguileShape`。確かめはその仕組みのモジュールに書いて import する）。
 */

import { RULES } from './config.js';
import { handInOrder } from './hand.js';
import { SAVE_VERSION } from './saveVersion.js';
import { Game } from './Game.js';
import { hasStage, actPlaceOf, battleOutcomeOf } from './actPlace.js';
import { createRng, isRngState } from './rng.js';
import { createDecks } from './piles.js';
import { isJoker, heroSlotOf } from './card.js';
import { isJokerState, isJokerStateConsistent } from './joker.js';
import { isHeroTroops, heroTroopsFitElites } from './heroes.js';
import { isHeroSlots, isHeroRoster, isHeroRosterConsistent } from './heroRoster.js';
import { enemyTypeIds, enemySpecOf, isBossSpec } from './enemyTypes.js';
import { isStageEntryTurn } from './enemyForm.js';
import { actMapOf, isRouteOnMap } from './actMap.js';
import { isBehaviorState } from './enemyBehaviors.js';
import { isStrikeOrderShape } from './enemyStrike.js';
import { isBurnShape } from './cardBurn.js';
import { isColumnFiresShape, isColumnFiresConsistent } from './columnFire.js';
import { isColumnMarkShape } from './columnMarks.js';
import { isEnemyPartsShape } from './enemyParts.js';
import { isEnemyMinionsShape } from './enemySplit.js';
import { isEnemyStockShape } from './enemyStock.js';
import { isSiegeShape } from './enemySiege.js';
import { isStoneShape } from './enemyStone.js';
import { isIntentHeadsShape } from './enemyHeads.js';
import { isCharmShape } from './enemyCharm.js';
import { isIntentBeguileShape } from './enemyBeguile.js';
import { isIntentChantShape } from './enemyChant.js';
import { isIntentDeathShape } from './enemyDeath.js';
import { isIntentRevengeShape } from './enemyRevenge.js';
import { isIntentMeteorShape } from './enemyMeteor.js';
import { isLegionShape } from './enemyLegion.js';
import { isBurrowShape } from './enemyBurrow.js';
import { enemyLineRowsOf, savedLineCounts, restoredLineState, isLineCountsShape } from './enemyLines.js';
import { isStudyShape } from './enemyStudy.js';
import { isLearnedShape } from './enemyLearned.js';
import { isEmbersShape, isEmbersAutoConsistent } from './enemyEmbers.js';
import { isGameStats } from './gameStats.js';
import { isBattleRecord } from './battleRecord.js';
import { isUpgradeState, turnGainsOf } from './upgrades.js';
import { isEliteState } from './elites.js';
import { isUpgradeOffer, defeatOfferKind, offerChoicesFresh } from './upgradeOffer.js';
import { heroGiftFitsAct } from './heroGift.js';
import { isClearReward } from './clearReward.js';
import { isHeroExpGain } from './heroExp.js';
import { handSizeOf, columnCountOf, jokerCountOf, jokerCountsOf, heroSlotCountOf } from './upgradeBoosts.js';

/**
 * 中断データ（ターンの始まり、3択の段階、またはクリアの報酬の段階の状態。`null`・真偽値・文字列・数・配列・プレーンなオブジェクトだけでできている）。
 * 保存しないもの: `config`・画面の状態・`enemy.stolenActions`（保存の時点ではいつも 0。減った回数は `actionsMax`・`actionsLeft` に入っている）・`heroRestOn`（DEBUG の英雄の休みの有無。再開すると「あり」に戻る）・敵のせりふの状態の言うせりふ `enemy.lines.said`（保存するのは回数 `enemy.lineCounts` だけ。再開した最初のターンは何も言わない）・`turnGoods`（このターンの頭に換えて増えた弓兵・罠の数。再開するとどれも 0）・`releasedGauges`（このターンに自分で放って兵が出た持ち場。保存の時点（ターンの始まり・3択の段階・クリアの報酬の段階・新しいゲームとステージの始め）ではいつも空）・`waitingJokers`（ターンの始まりと3択の段階の保存の時点ではいつも空。ターンの始まりより前の `advancePhase`、3択の段階より前の `beginUpgradeChoice` で控えか捨て札へ移っている。クリアの報酬の段階だけは待っていることがあり、その札は放った順に `discard` の後ろに足して保存する）。
 * 再開した3択は入りから始める。激昂の倍率は持たない（予告の `amount`・`baseAmount` は保存した値のまま）。
 * 並びそのものは持たず、`seed`・ステージの番号・今の敵から続く。
 * @typedef {Object} SuspendData
 * @property {string} version 保存したときの型の番号（`SAVE_VERSION`）
 * @property {number[]} rng 乱数の状態（4つの整数）
 * @property {number} seed 敵の並びの種
 * @property {number} stageNumber ACT をまたいだ通しの番号（ACT の表の中）。ACT は保存せず `actPlace()` で求める
 * @property {number[]} route 今の ACT の地図で選んだ道（段ごとの地点の添字。地図は保存せず、種と ACT から作り直す）
 * @property {'planning'|'choosing'|'rewarding'} stage 段階（'planning' はターンの始まり、'choosing' は3択を選んでいる、'rewarding' はクリアの報酬の英雄を選んでいる）
 * @property {'clear'|null} outcome 決着（クリアの報酬の段階だけ 'clear'。ほかは null。負けは保存しない）
 * @property {import('./clearReward.js').ClearReward|null} clearReward クリアの報酬（クリアの報酬の段階のときだけ。それ以外は null）
 * @property {import('./heroExp.js').HeroExpGain|null} heroExpGain 今の敵（ボス）を倒して入る経験値（3択の段階・クリアの報酬の段階で、入るときだけ。それ以外は null）
 * @property {number} phase 通しのフェーズ（ターン）
 * @property {number} battleTurn 戦闘のターン
 * @property {number} actionsMax そのターンの行動の回数
 * @property {number} actionsLeft 残りの行動の回数
 * @property {number} turnBaseActions そのターンの基本の行動回数（行動のゲージのブロックの数。再開した盤面のゲージの形を保つため）
 * @property {boolean} endureUsed 城が一度だけ倒れないを使ったか
 * @property {number} jokerReturnsUsed この戦闘ですぐ戻るジョーカーで控えに戻った回数（0 以上の整数）
 * @property {number} ailmentGuardsUsed この戦闘で敵の妨害を防いだ回数（0 以上の整数）
 * @property {{ suit: string, cards: import('./card.js').Card[] }[]} decks 山札（並びの順）
 * @property {import('./card.js').Card[]} discard 捨て札（クリアの報酬の段階で待っている札があれば、後ろに含む）
 * @property {import('./card.js').Card[][]} columns 列
 * @property {(import('./card.js').Card|null)[]} hand 控え（`null` は空き枠。長さは設定の初めの枠の数 + 取った控えの枠）
 * @property {number[]} handOrder 控えにある札の id（置いた順。古い → 新しい。控えの札とちょうど同じ集まり）
 * @property {number} battleActionBonus この戦闘の間、毎ターン足す行動の数（3択の段階では 0。クリアの報酬の段階は攻防のターンの値）
 * @property {Object<string, number>} gauges ゲージの識別子 → 値
 * @property {number} bowmen 城の弓兵の人数（0 以上の整数）
 * @property {number} traps 城の罠の数（0 以上の整数）
 * @property {{ hp: number, maxHp: number, lostMaxHp: number }} castle 城（`maxHp` は本来の最大、`lostMaxHp` はその戦闘の間だけ減っている最大 HP。3択の段階・クリアの報酬の段階では敵を倒した後なので 0）
 * @property {{ typeId: string, hp: number, maxHp: number, parts: import('./enemyParts.js').EnemyParts|null, minions: number, defenseStock: number, charm: import('./enemyCharm.js').CharmTroops|null, siege: import('./enemySiege.js').SiegeState|null, stone: import('./enemyStone.js').StoneState|null, legion: import('./enemyLegion.js').LegionState|null, burrow: import('./enemyBurrow.js').BurrowState|null, embers: import('./enemyEmbers.js').EmbersState|null, columnFires: number[], intent: import('./combatants.js').EnemyIntent, behaviorState: object, lineCounts: Record<string, number>|null, study: import('./enemyStudy.js').EnemyStudyState|null, learned: import('./enemyLearned.js').EnemyLearnedState|null }} enemy 敵（予告 `intent` の `beguile` は魅了（小）が起きるターンの奪う人数（1 以上の整数）で、起きないターンはキーなし。名前は設定から引くので持たない。`parts` は親子の敵だけ値を持ち、合計が `hp`。`minions` は待っている子（スライムの子スライム・亡者）の数で、子を持たない敵は 0。`defenseStock` は持ち越した防御（溜め）で、持ち越さない敵は 0。`charm` は魅了のターンに敵についた兵の人数（ゲージごと。魅了のターンの段取りの段階だけ値を持ち、攻防の後・魅了のない敵・ターンは null。スートは保存せず `splitCharm` が設定から添える）。`siege` は攻城兵器の状態（兵器の HP・最大 HP・威力の元・撃つまでのターン・このターンに出たか、次の兵器までのターン）で、兵器を持たない敵は null。`stone` は石像（種類ごとの兵・消える数・解けるまでのターン）で、石化しない敵と石像がない間は null。`legion` は軍勢（今の人数・次の総攻撃の人数 `rally`・このターンに駆けつけた人数 `arrived`）で、軍勢を持たない敵は null。`burrow` は穴掘りの状態（待機の数 `waiting`・次のターンに城を直接攻撃する数 `raid`。同時に 1 以上にならない）で、穴掘りを持たない敵は null。`embers` は持ち場の残り火（持ち場ごとの火の数 `counts` と、今のターンの始まりに燃えた自動兵士の数 `autoBurned`。決まりは `enemyEmbers.js`）で、残り火を持たない敵は null。`columnFires` は火のある列の番号の並び（小さい順・重なりなし。火がなければ `[]`。決まりは `columnFire.js`）。予告の `rally` は構えの攻めてくる人数、`fromLegion` は総攻撃の印、`dig` は穴を掘る行動の印、`death` はデスの行動の印（`variant: 'death'` と組）、`chant` はデス詠唱の準備のターンの印、`breakLine` はそのターンの中断の線。`revenge` は復讐の剣を持つ敵の予告の `{ stock, turnsLeft }`（持たない敵はキーなし）で、`flatAmount` は量に加算も激昂もかけない印（復讐の剣とメテオのターンだけ）、`deepWound` は城に通った分だけ城の最大 HP も減る印（復讐の剣のターンだけ）。`meteor` はメテオを持つ敵のふだん・チャージ・メテオの予告の `{ power, turnsLeft }`（ふだんの `power` は null。持たない敵とスタンはキーなし）。`behaviorState` にはデス詠唱の状態 `{ step, rest, amount, percent, broken }`、復讐の剣の状態 `{ turnsLeft, stock }`、メテオの状態 `{ step, turnsLeft, power }` も入る。`lineCounts` はせりふのきっかけが起きた回数（`enemyLines.js` の `savedLineCounts` の値）で、せりふの行がない敵は null。`study` は行動の積み上げの種類ごとの数（`enemyStudy.js`）で、数えない敵は null。`learned` は変身の時に受け継いだ強さ（`enemyLearned.js`）で、受け継ぐ設定を持たない敵は null）
 * @property {import('./gameStats.js').GameStats} stats 結果の記録（倒した数・総ターン数・スコア・項目ごとの合計と回数・倒した敵の並び・最大の一撃・一番長いコンボ）
 * @property {import('./battleRecord.js').BattleRecord} battleRecord 今の敵との戦闘の記録（使ったターン数・城が被害を受けたか・一番長い区切りの枚数。3択の段階・クリアの報酬の段階では倒した敵の記録）
 * @property {import('./upgrades.js').UpgradeState} upgrades 取った強化
 * @property {import('./elites.js').EliteState} elites ゲージごとの精鋭の数と上振れ（ターンの始まりはいつも 0、3択の段階・クリアの報酬の段階は攻防のターンの値）
 * @property {import('./upgradeOffer.js').UpgradeOffer|null} upgradeOffer 3択の候補（種類 `kind`・もらう英雄 `heroGift`（なければ null）を含む。3択の段階のときだけ。それ以外は null）
 * @property {import('./joker.js').JokerState} joker ジョーカーの状態（札ごとの `{ id, rank, refills }`。列にあるときの決まった数字・捨て札に行ってから山札を作り直した回数）
 * @property {(import('./heroes.js').HeroState|null)[]} heroes 枠ごとの英雄（添字＝枠の番号。長さは英雄の枠の数の上限。1つ目の枠はいつも英雄、2つ目の枠は空 `null` になれる。識別子・レベル・出た回数・変わる前か `changing`）
 * @property {Object<string, number>} turnStartGauges ターンの頭の計算の前のゲージ（英雄を替えたときの金貨・行動回数の差の基準）
 * @property {import('./heroRoster.js').HeroRoster} heroRoster 英雄の選びの状態（休み・どの枠にも選んでいない英雄の出た回数・替えてよいか・枠ごとの休みで替わった英雄）
 * @property {import('./heroes.js').HeroTroop[]} heroTroops 陣地の英雄（ターンの始まりはいつも空、3択の段階・クリアの報酬の段階は攻防のターンの値）
 */

/**
 * 項目の1行。
 * @typedef {Object} SuspendField
 * @property {(game: Game) => unknown} save ゲームからこの項目の値を取り出す（共有しない写し）
 * @property {(value: unknown, config: Readonly<import('./config.js').Rules>) => boolean} check 値の形が正しいか（例外を投げない）
 * @property {(game: Game, value: unknown) => void} load 値（写して使う）をゲームに上書きする
 */

/**
 * 値がプレーンなオブジェクトか。
 * @param {unknown} value 調べる値
 * @returns {boolean} `null`・配列でないオブジェクトなら true
 */
function isPlain(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 値が `min` 以上の整数か。
 * @param {unknown} value 調べる値
 * @param {number} min 下限
 * @returns {boolean} 整数で `min` 以上なら true
 */
function isIntFrom(value, min) {
  return Number.isInteger(value) && /** @type {number} */ (value) >= min;
}

/**
 * 値がカード（`id`・`suit`・`rank`）の形か。ふつうの札（`suit` が文字列・`rank` が整数・`joker`・`heroSlot` のキーなし）か、ジョーカー（`joker: true`・`suit`・`rank` が null・`heroSlot` が 0 以上の整数）。
 * @param {unknown} value 調べる値
 * @returns {boolean} 形が合えば true
 */
function isCardShape(value) {
  if (!isPlain(value) || !Number.isInteger(value.id)) return false;
  if (isJoker(/** @type {any} */ (value))) return value.suit === null && value.rank === null && isIntFrom(value.heroSlot, 0);
  return !('joker' in value) && !('heroSlot' in value) && typeof value.suit === 'string' && Number.isInteger(value.rank);
}

/**
 * 値がカードの配列か。
 * @param {unknown} value 調べる値
 * @returns {boolean} 全部がカードの形の配列なら true
 */
function isCardList(value) {
  return Array.isArray(value) && value.every(isCardShape);
}

/**
 * 値がゲージの表（設定のゲージごとに 0 以上の整数が1つずつ。キーはちょうどゲージの数）か。`gauges`・`turnStartGauges` が共有する。
 * @param {unknown} value 調べる値
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定（ゲージの並びを使う）
 * @returns {boolean} 形が合えば true
 */
function isGaugeTable(value, config) {
  return (
    isPlain(value) &&
    Object.keys(value).length === config.gauges.length &&
    config.gauges.every((gauge) => Object.prototype.hasOwnProperty.call(value, gauge) && isIntFrom(value[gauge], 0))
  );
}

/**
 * 知っている予告の種類（凍結の並び）。
 * @type {ReadonlyArray<string>}
 */
const INTENT_KINDS = Object.freeze(['attack', 'windup', 'guard']);

/**
 * 予告の形が正しいか。
 * `mark` は列の数が取った強化で変わるので、ここでは確かめない（項目をまたぐ `isColumnsConsistent` が確かめる）。
 * @param {unknown} value 調べる値
 * @returns {boolean} `kind` が 'attack'・'windup'・'guard'、`amount`・`baseAmount`・`defense` が 0 以上の整数、`variant` は無いか文字列、`burn` は無いか燃やす札の指定の形（`isBurnShape`。0 ≤ min ≤ max の整数の幅か `{ all: true }`。どちらも任意の `fire: true` を持てる）、`minions` は無いか 0 以上の整数、`spendStock` は無いか `true`、`strikeOrder` は無いか当たる順の形（`isStrikeOrderShape`。空でない・知っているゲージの文字・重なりなし）、`evade` は無いか `true`、`petrify` は無いか `true`、`charmed` は無いか `true`、`rally` は無いか 0 以上の整数、`fromLegion` は無いか `true`、`dig` は無いか `true`、`death`（デスの行動の印）は無いか `true`、`upcoming`（振りかぶりの間に出す来る攻撃の量と、デス詠唱の準備のターンに出すデスの量）は無いか、プレーンなオブジェクトで `baseAmount`・`amount` が 0 以上の整数なら true（予告の `bites`・`regenIn` は敵の種類が要るので、`FIELDS.enemy.check` が `isIntentHeadsShape` で確かめる。`beguile` も敵の種類が要るので `isIntentBeguileShape` で確かめる。`revenge`・`flatAmount`・`deepWound` も敵の種類が要るので `isIntentRevengeShape` で確かめる。`meteor` と、`meteor` を持つ予告の `flatAmount` は `isIntentMeteorShape` で確かめる）
 */
function isIntentShape(value) {
  if (!isPlain(value)) return false;
  if (!INTENT_KINDS.includes(value.kind)) return false;
  if (!isIntFrom(value.amount, 0) || !isIntFrom(value.baseAmount, 0) || !isIntFrom(value.defense, 0)) return false;
  if (value.variant !== undefined && typeof value.variant !== 'string') return false;
  if (value.minions !== undefined && !isIntFrom(value.minions, 0)) return false;
  if (value.spendStock !== undefined && value.spendStock !== true) return false;
  if (value.strikeOrder !== undefined && !isStrikeOrderShape(value.strikeOrder)) return false;
  if (value.evade !== undefined && value.evade !== true) return false;
  if (value.petrify !== undefined && value.petrify !== true) return false;
  if (value.charmed !== undefined && value.charmed !== true) return false;
  if (value.rally !== undefined && !isIntFrom(value.rally, 0)) return false;
  if (value.fromLegion !== undefined && value.fromLegion !== true) return false;
  if (value.dig !== undefined && value.dig !== true) return false;
  if (value.death !== undefined && value.death !== true) return false;
  if (value.upcoming !== undefined) {
    const upcoming = value.upcoming;
    if (!isPlain(upcoming) || !isIntFrom(upcoming.baseAmount, 0) || !isIntFrom(upcoming.amount, 0)) return false;
  }
  if (value.burn !== undefined && !isBurnShape(value.burn)) return false;
  return true;
}

/**
 * 項目の表（保存・確かめ・戻しを1行にまとめる。状態が増えたらここへ1行足し、型の番号（`js/rules/saveVersion.js` の `SAVE_VERSION`）の `ZZ` を上げる）。
 * @type {Readonly<Object<string, Readonly<SuspendField>>>}
 */
const FIELDS = Object.freeze({
  rng: Object.freeze({
    save: (game) => game.rng.state(),
    check: (value) => isRngState(value),
    load: (game, value) => game.rng.setState(/** @type {number[]} */ (value)),
  }),
  seed: Object.freeze({
    save: (game) => game.seed,
    check: (value) => Number.isInteger(value),
    load: (game, value) => {
      game.seed = /** @type {number} */ (value);
    },
  }),
  stageNumber: Object.freeze({
    save: (game) => game.stageNumber,
    check: (value, config) => isIntFrom(value, 1) && hasStage(config.acts, /** @type {number} */ (value)),
    load: (game, value) => {
      game.stageNumber = /** @type {number} */ (value);
    },
  }),
  route: Object.freeze({
    save: (game) => [...game.route],
    check: (value) => Array.isArray(value) && value.every((index) => isIntFrom(index, 0)),
    load: (game, value) => {
      game.route = [.../** @type {number[]} */ (value)];
    },
  }),
  stage: Object.freeze({
    save: (game) => game.stage,
    check: (value) => value === 'planning' || value === 'choosing' || value === 'rewarding',
    load: (game, value) => {
      game.stage = /** @type {'planning'|'choosing'|'rewarding'} */ (value);
    },
  }),
  outcome: Object.freeze({
    save: (game) => game.outcome,
    check: (value) => value === null || value === 'clear',
    load: (game, value) => {
      game.outcome = /** @type {'clear'|null} */ (value);
    },
  }),
  clearReward: Object.freeze({
    save: (game) => structuredClone(game.clearReward),
    check: (value, config) => value === null || isClearReward(value, config),
    load: (game, value) => {
      game.clearReward = structuredClone(/** @type {any} */ (value));
    },
  }),
  heroExpGain: Object.freeze({
    save: (game) => structuredClone(game.heroExpGain),
    check: (value, config) => value === null || isHeroExpGain(value, config),
    load: (game, value) => {
      game.heroExpGain = structuredClone(/** @type {any} */ (value));
    },
  }),
  phase: Object.freeze({
    save: (game) => game.phase,
    check: (value) => isIntFrom(value, 1),
    load: (game, value) => {
      game.phase = /** @type {number} */ (value);
    },
  }),
  battleTurn: Object.freeze({
    save: (game) => game.battleTurn,
    check: (value) => isIntFrom(value, 1),
    load: (game, value) => {
      game.battleTurn = /** @type {number} */ (value);
    },
  }),
  actionsMax: Object.freeze({
    save: (game) => game.actionsMax,
    check: (value) => isIntFrom(value, 0),
    load: (game, value) => {
      game.actionsMax = /** @type {number} */ (value);
    },
  }),
  actionsLeft: Object.freeze({
    save: (game) => game.actionsLeft,
    check: (value) => isIntFrom(value, 0),
    load: (game, value) => {
      game.actionsLeft = /** @type {number} */ (value);
    },
  }),
  turnBaseActions: Object.freeze({
    save: (game) => game.turnBaseActions,
    check: (value) => isIntFrom(value, 0),
    load: (game, value) => {
      game.turnBaseActions = /** @type {number} */ (value);
    },
  }),
  endureUsed: Object.freeze({
    save: (game) => game.endureUsed,
    check: (value) => typeof value === 'boolean',
    load: (game, value) => {
      game.endureUsed = /** @type {boolean} */ (value);
    },
  }),
  jokerReturnsUsed: Object.freeze({
    save: (game) => game.jokerReturnsUsed,
    check: (value) => isIntFrom(value, 0),
    load: (game, value) => {
      game.jokerReturnsUsed = /** @type {number} */ (value);
    },
  }),
  ailmentGuardsUsed: Object.freeze({
    save: (game) => game.ailmentGuardsUsed,
    check: (value) => isIntFrom(value, 0),
    load: (game, value) => {
      game.ailmentGuardsUsed = /** @type {number} */ (value);
    },
  }),
  decks: Object.freeze({
    save: (game) => structuredClone(game.decks.map((deck) => ({ suit: deck.suit, cards: deck.cards }))),
    check: (value, config) =>
      Array.isArray(value) &&
      value.length === config.suits.length &&
      value.every(
        (deck, i) =>
          isPlain(deck) && deck.suit === config.suits[i] && isCardList(deck.cards) && deck.cards.every((card) => isJoker(card) || card.suit === deck.suit),
      ),
    load: (game, value) => {
      game.decks = structuredClone(/** @type {any} */ (value));
    },
  }),
  /** 待っている札（`Game.waitingJokers`。クリアの報酬の段階の保存でだけありうる）は、放った順に捨て札の後ろに足した写しを保存する（どの置き場にもないと全部の札の確かめ `hasAllCards` で読み捨てるため）。ゲームの状態は変えない。 */
  discard: Object.freeze({
    save: (game) => structuredClone([...game.discard, ...game.waitingJokers]),
    check: (value) => isCardList(value),
    load: (game, value) => {
      game.discard = structuredClone(/** @type {any} */ (value));
    },
  }),
  columns: Object.freeze({
    save: (game) => structuredClone(game.columns),
    check: (value) => Array.isArray(value) && value.every(isCardList),
    load: (game, value) => {
      game.columns = structuredClone(/** @type {any} */ (value));
    },
  }),
  hand: Object.freeze({
    save: (game) => structuredClone(game.hand),
    check: (value) => Array.isArray(value) && value.every((slot) => slot === null || isCardShape(slot)),
    load: (game, value) => {
      game.hand = structuredClone(/** @type {any} */ (value));
    },
  }),
  /** 控えに札を置いた順番。今の控えにある札の id だけを保存する（控えから出た札の id を落とすのは `hand.js` の `handInOrder`）。 */
  handOrder: Object.freeze({
    save: (game) => handInOrder(game.handOrder, game.hand).map((card) => card.id),
    check: (value) => Array.isArray(value) && value.every((id) => Number.isInteger(id)),
    load: (game, value) => {
      game.handOrder = [.../** @type {number[]} */ (value)];
    },
  }),
  battleActionBonus: Object.freeze({
    save: (game) => game.battleActionBonus,
    check: (value) => isIntFrom(value, 0),
    load: (game, value) => {
      game.battleActionBonus = /** @type {number} */ (value);
    },
  }),
  gauges: Object.freeze({
    save: (game) => ({ ...game.gauges }),
    check: (value, config) => isGaugeTable(value, config),
    load: (game, value) => {
      game.gauges = { ...(/** @type {any} */ (value)) };
    },
  }),
  turnStartGauges: Object.freeze({
    save: (game) => ({ ...game.turnStartGauges }),
    check: (value, config) => isGaugeTable(value, config),
    load: (game, value) => {
      game.turnStartGauges = { ...(/** @type {any} */ (value)) };
    },
  }),
  bowmen: Object.freeze({
    save: (game) => game.bowmen,
    check: (value) => isIntFrom(value, 0),
    load: (game, value) => {
      game.bowmen = /** @type {number} */ (value);
    },
  }),
  traps: Object.freeze({
    save: (game) => game.traps,
    check: (value) => isIntFrom(value, 0),
    load: (game, value) => {
      game.traps = /** @type {number} */ (value);
    },
  }),
  castle: Object.freeze({
    save: (game) => ({ hp: game.castle.hp, maxHp: game.castle.maxHp, lostMaxHp: game.castle.lostMaxHp }),
    check: (value) =>
      isPlain(value) &&
      isIntFrom(value.hp, 1) &&
      Number.isInteger(value.maxHp) &&
      isIntFrom(value.lostMaxHp, 0) &&
      value.lostMaxHp < value.maxHp &&
      value.hp <= value.maxHp - value.lostMaxHp,
    load: (game, value) => {
      game.castle = { ...(/** @type {any} */ (value)) };
    },
  }),
  /** 決まりの状態の形の確かめは `enemyBehaviors.js` の `isBehaviorState` に任せる（各種類の確かめは `behaviors/` の種類ごとのファイルの `isState`）。種類で分岐する if をここに書かない。 */
  enemy: Object.freeze({
    save: (game) =>
      structuredClone({
        typeId: game.enemy.typeId,
        hp: game.enemy.hp,
        maxHp: game.enemy.maxHp,
        parts: game.enemy.parts,
        minions: game.enemy.minions,
        defenseStock: game.enemy.defenseStock ?? 0,
        charm: game.enemy.charm ?? null,
        siege: game.enemy.siege ?? null,
        stone: game.enemy.stone ?? null,
        legion: game.enemy.legion ?? null,
        burrow: game.enemy.burrow ?? null,
        embers: game.enemy.embers ?? null,
        columnFires: game.enemy.columnFires,
        intent: game.enemy.intent,
        behaviorState: game.enemy.behaviorState,
        lineCounts: savedLineCounts(game.enemy.lines ?? null),
        study: game.enemy.study ?? null,
        learned: game.enemy.learned ?? null,
      }),
    check: (value, config) =>
      isPlain(value) &&
      typeof value.typeId === 'string' &&
      enemyTypeIds(config).includes(value.typeId) &&
      isIntFrom(value.hp, 0) &&
      Number.isInteger(value.maxHp) &&
      value.hp <= value.maxHp &&
      isEnemyPartsShape(enemySpecOf(config, value.typeId), value.parts, value.hp) &&
      isLegionShape(enemySpecOf(config, value.typeId), value.legion) &&
      isBurrowShape(enemySpecOf(config, value.typeId), value.burrow) &&
      isEmbersShape(enemySpecOf(config, value.typeId), value.embers, config) &&
      isLineCountsShape(enemyLineRowsOf(config, value.typeId), value.lineCounts) &&
      isStudyShape(enemySpecOf(config, value.typeId), value.study) &&
      isLearnedShape(enemySpecOf(config, value.typeId), value.learned) &&
      isColumnFiresShape(value.columnFires) &&
      isIntentShape(value.intent) &&
      isEnemyMinionsShape(enemySpecOf(config, value.typeId), value.minions, value.intent) &&
      isEnemyStockShape(enemySpecOf(config, value.typeId), value.defenseStock, value.intent) &&
      isCharmShape(value.charm, value.intent, config) &&
      isSiegeShape(enemySpecOf(config, value.typeId), value.siege) &&
      isStoneShape(enemySpecOf(config, value.typeId), value.stone, config) &&
      isIntentHeadsShape(enemySpecOf(config, value.typeId), value.intent) &&
      isIntentBeguileShape(enemySpecOf(config, value.typeId), value.intent) &&
      isIntentChantShape(enemySpecOf(config, value.typeId), value.intent) &&
      isIntentDeathShape(enemySpecOf(config, value.typeId), value.intent) &&
      isIntentRevengeShape(enemySpecOf(config, value.typeId), value.intent) &&
      isIntentMeteorShape(enemySpecOf(config, value.typeId), value.intent) &&
      isBehaviorState(enemySpecOf(config, value.typeId).behavior, value.behaviorState),
    load: (game, value) => {
      const v = structuredClone(/** @type {any} */ (value));
      game.enemy = {
        typeId: v.typeId,
        name: enemySpecOf(game.config, v.typeId).name,
        hp: v.hp,
        maxHp: v.maxHp,
        parts: v.parts,
        minions: v.minions,
        defenseStock: v.defenseStock,
        charm: v.charm,
        siege: v.siege,
        stone: v.stone,
        legion: v.legion,
        burrow: v.burrow,
        embers: v.embers,
        columnFires: v.columnFires,
        intent: v.intent,
        behaviorState: v.behaviorState,
        lines: restoredLineState(v.lineCounts),
        study: v.study,
        learned: v.learned,
      };
    },
  }),
  stats: Object.freeze({
    save: (game) => structuredClone(game.stats),
    check: (value, config) => isGameStats(value, config),
    load: (game, value) => {
      game.stats = structuredClone(/** @type {any} */ (value));
    },
  }),
  battleRecord: Object.freeze({
    save: (game) => ({ ...game.battleRecord }),
    check: (value) => isBattleRecord(value),
    load: (game, value) => {
      game.battleRecord = { ...(/** @type {any} */ (value)) };
    },
  }),
  upgrades: Object.freeze({
    save: (game) => structuredClone(game.upgrades),
    check: (value, config) => isUpgradeState(value, config),
    load: (game, value) => {
      game.upgrades = structuredClone(/** @type {any} */ (value));
    },
  }),
  elites: Object.freeze({
    save: (game) => structuredClone(game.elites),
    check: (value, config) => isEliteState(value, config),
    load: (game, value) => {
      game.elites = structuredClone(/** @type {any} */ (value));
    },
  }),
  upgradeOffer: Object.freeze({
    save: (game) => structuredClone(game.upgradeOffer),
    check: (value, config) => value === null || isUpgradeOffer(value, config),
    load: (game, value) => {
      game.upgradeOffer = structuredClone(/** @type {any} */ (value));
    },
  }),
  joker: Object.freeze({
    save: (game) => game.jokerState.map((row) => ({ ...row })),
    check: (value) => isJokerState(value),
    load: (game, value) => {
      game.jokerState = /** @type {any[]} */ (value).map((row) => ({ ...row }));
    },
  }),
  heroes: Object.freeze({
    save: (game) => game.heroes.map((hero) => (hero === null ? null : { ...hero })),
    check: (value, config) => isHeroSlots(value, config),
    load: (game, value) => {
      game.heroes = /** @type {any[]} */ (value).map((hero) => (hero === null ? null : { ...hero }));
    },
  }),
  heroRoster: Object.freeze({
    save: (game) => structuredClone(game.heroRoster),
    check: (value, config) => isHeroRoster(value, config),
    load: (game, value) => {
      game.heroRoster = structuredClone(/** @type {any} */ (value));
    },
  }),
  heroTroops: Object.freeze({
    save: (game) => structuredClone(game.heroTroops),
    check: (value, config) => isHeroTroops(value, config),
    load: (game, value) => {
      game.heroTroops = structuredClone(/** @type {any} */ (value));
    },
  }),
});

/**
 * 項目をまたぐ段階の整合を確かめる（'planning' は敵が生きていて候補なし、'choosing' は敵が倒れていて候補があり行き先が 'stage'。この2つは決着も報酬もなし）。
 * 'rewarding' は敵が倒れていて候補がなく、決着が 'clear'、報酬の行き先が 'over'（DEBUG の 'planning' は捨てる）で、倒したステージがクリアで決着する所（決めるのは `battleOutcomeOf`。ここで数え直さない）。
 * 3択の段階でない敵の HP 0 のデータ・DEBUG の候補（行き先 'planning'）はここで捨てる。
 * 'choosing' の候補の種類は、倒したステージの行（ステージの表の `offer_kind`）が決めた種類（決めるのは `defeatOfferKind`。ここで数え直さない）。
 * もらう英雄が、倒したステージの ACT の段の条件に合わないデータは捨てる（決めるのは `heroGiftFitsAct`。ここで数え直さない）。
 * 候補に使い切った ACT バフ（取り済みの★付きの強化）があるデータも捨てる（決めるのは `offerChoicesFresh`）。
 * @param {SuspendData} data 項目ごとの形の確かめを通ったデータ
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定（ACT の表を引く）
 * @returns {boolean} 整合していれば true
 */
function isStageConsistent(data, config) {
  if (data.stage === 'rewarding') {
    return (
      data.enemy.hp === 0 &&
      data.upgradeOffer === null &&
      data.outcome === 'clear' &&
      data.clearReward !== null &&
      data.clearReward.next === 'over' &&
      battleOutcomeOf(null, true, actPlaceOf(config.acts, data.stageNumber)) === 'clear'
    );
  }
  if (data.outcome !== null || data.clearReward !== null) return false;
  if (data.stage === 'planning') return data.enemy.hp >= 1 && data.upgradeOffer === null;
  return (
    data.enemy.hp === 0 &&
    data.upgradeOffer !== null &&
    data.upgradeOffer.next === 'stage' &&
    data.upgradeOffer.kind === defeatOfferKind(config, data.stageNumber) &&
    offerChoicesFresh(config, data.upgradeOffer, data.upgrades) &&
    (data.upgradeOffer.heroGift === null ||
      heroGiftFitsAct(config, actPlaceOf(config.acts, data.stageNumber), data.upgradeOffer.heroGift))
  );
}

/**
 * 倒したボスの経験値が、段階・敵・枠の英雄と食い違わないか（値がないのはどの段階でもよい。値があるのは段取りの段階でなく、今の敵がボスで、その英雄がどれかの枠にいるときだけ）。
 * @param {SuspendData} data 項目ごとの形の確かめを通ったデータ
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @returns {boolean} 合えば true
 */
function isHeroExpConsistent(data, config) {
  const gain = data.heroExpGain;
  if (gain === null) return true;
  if (data.stage === 'planning') return false;
  return isBossSpec(enemySpecOf(config, data.enemy.typeId)) && data.heroes.some((hero) => hero !== null && hero.id === gain.id);
}

/**
 * 控えの長さが、取った強化から決まる枠の数（設定の初めの枠の数 + 取った控えの枠）と一致するか。設定の `handSize` とは直接比べない。
 * @param {SuspendData} data 項目ごとの形の確かめを通ったデータ
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @returns {boolean} 一致すれば true
 */
function isHandConsistent(data, config) {
  return data.hand.length === handSizeOf(config, data.upgrades);
}

/**
 * 置いた順番の並びが、控えにある札の id とちょうど同じ集まり（欠け・重なり・控えにない id なし）か。
 * @param {SuspendData} data 項目ごとの形の確かめを通ったデータ
 * @returns {boolean} 合えば true
 */
function isHandOrderConsistent(data) {
  const ids = data.hand.filter((card) => card !== null).map((card) => card.id);
  const listed = new Set(data.handOrder);
  return data.handOrder.length === ids.length && listed.size === ids.length && ids.every((id) => listed.has(id));
}

/**
 * 列の長さ・予告の印の列・敵の火の列が、取った強化から決まる列の数（設定の初めの列の数 + 取った列の分。決めるのは `columnCountOf`）と合うか。設定の `columnCount` とは直接比べない。
 * 予告の `mark` は、無いか、列の範囲の中を指す印の形（`isColumnMarkShape`）。敵の `columnFires` は、どの番号も列の範囲の中で、その列に札がない（決めるのは `isColumnFiresConsistent`）。
 * @param {SuspendData} data 項目ごとの形の確かめを通ったデータ
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @returns {boolean} 合えば true
 */
function isColumnsConsistent(data, config) {
  const count = columnCountOf(config, data.upgrades);
  if (data.columns.length !== count) return false;
  const mark = /** @type {any} */ (data.enemy.intent)?.mark;
  if (mark !== undefined && !isColumnMarkShape(mark, count)) return false;
  return isColumnFiresConsistent(data.enemy.columnFires, data.columns);
}

/**
 * ジョーカーの状態が、ジョーカーの枚数（取った強化と、2つ目の枠に英雄がいるかから決まる。2人目の札も数える。決めるのは `jokerCountOf`）・場所と合うか（決まった数字は列に、作り直しの回数は捨て札にあるときだけ。決めるのは `isJokerStateConsistent`）。設定の `jokerCount` とは直接比べない。
 * @param {SuspendData} data 項目ごとの形の確かめを通ったデータ
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @returns {boolean} 合えば true
 */
function isJokerConsistent(data, config) {
  return isJokerStateConsistent(data.joker, data, jokerCountOf(config, data.upgrades, data.heroes));
}

/**
 * 陣地の英雄が精鋭の状態に収まり、ターンの始め（'planning'）では空か。
 * @param {SuspendData} data 項目ごとの形の確かめを通ったデータ
 * @returns {boolean} 合えば true
 */
function isHeroConsistent(data) {
  if (data.stage === 'planning' && data.heroTroops.length !== 0) return false;
  return heroTroopsFitElites(data.heroTroops, data.elites);
}

/**
 * 英雄の選びの状態が、枠ごとの英雄・段階と食い違わないか（決めるのは `isHeroRosterConsistent`。ここで数え直さない）。
 * 今のステージの道を選ぶ前（`isRoutePendingData`）だけ替えてよい状態（`open`）になる。使える枠の数は取った強化から `heroSlotCountOf` で求めて渡す（使えない枠に英雄がいるデータ・同じ英雄が2つの枠にいるデータを捨てる）。
 * @param {SuspendData} data 項目ごとの形の確かめを通ったデータ
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @returns {boolean} 合えば true
 */
function isRosterConsistent(data, config) {
  return isHeroRosterConsistent(data.heroRoster, data.heroes, heroSlotCountOf(config, data.upgrades), isRoutePendingData(data, config));
}

/**
 * 今のステージの道を選ぶ前のデータか（選んだ道が、ACT の中のステージの番号より短い）。
 * @param {SuspendData} data 項目ごとの形の確かめを通ったデータ
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @returns {boolean} 選ぶ前なら true
 */
function isRoutePendingData(data, config) {
  return data.route.length < actPlaceOf(config.acts, data.stageNumber).actStage;
}

/**
 * 選んだ道が、地図の上でつながっていて、ステージの番号・段階と食い違わないか。
 * 長さは ACT の中のステージの番号と同じ（選んだ後）か、1つ短い（選ぶ前。ステージに入ったターンの段取りの段階だけ）。
 * @param {SuspendData} data 項目ごとの形の確かめを通ったデータ
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @returns {boolean} 合えば true
 */
function isRouteConsistent(data, config) {
  const { actIndex, actStage } = actPlaceOf(config.acts, data.stageNumber);
  if (!isRouteOnMap(actMapOf(config, data.seed, actIndex), data.route)) return false;
  if (!isRoutePendingData(data, config)) return data.route.length === actStage;
  return data.route.length === actStage - 1 && data.stage === 'planning' && isStageEntryTurn(data);
}

/**
 * 全部の札（山札・捨て札・列・控え）が、今の設定で作る札とちょうど一致するか（欠け・重なり・知らない札を見つける）。
 * 札の id の決め方は書き写さず、`createDecks` で作った札（ジョーカーを含む。枚数は枠ごとに取った強化と枠の英雄から `jokerCountsOf` で求める。2つ目の枠が空なのに2人目の札がある・英雄がいるのに札がない・枠の番号が違うデータを捨てる）と比べる。
 * @param {SuspendData} data 項目ごとの形の確かめを通ったデータ
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @returns {boolean} 枚数・id・スート・数字・ジョーカーかどうか・ジョーカーの英雄の枠がちょうど一致すれば true
 */
function hasAllCards(data, config) {
  const reference = createDecks(config, () => 0, jokerCountsOf(config, data.upgrades, data.heroes)).flatMap((deck) => deck.cards);
  const byId = new Map(reference.map((card) => [card.id, card]));
  const all = [
    ...data.decks.flatMap((deck) => deck.cards),
    ...data.discard,
    ...data.columns.flat(),
    ...data.hand.filter((card) => card !== null),
  ];
  if (all.length !== reference.length) return false;
  const seen = new Set();
  for (const card of all) {
    const expected = byId.get(card.id);
    if (expected === undefined || seen.has(card.id)) return false;
    if (expected.suit !== card.suit || expected.rank !== card.rank || Boolean(expected.joker) !== Boolean(card.joker)) return false;
    if (heroSlotOf(expected) !== heroSlotOf(card)) return false;
    seen.add(card.id);
  }
  return true;
}

/**
 * ゲームから中断データを作る（ターンの始まり、3択の段階（候補が決まった後）、またはクリアの報酬の段階で呼ぶ。ターンの始まりと3択の段階は操作の前に呼ぶ。`game` は変えない。結果は `game` と参照を共有しない）。
 * ターンの始まりは予告などの抽選が決まった後。3択の段階は敵を倒した後。クリアの報酬の段階は、クリアの攻防の計算の直後と、英雄を選んだ後。
 * @param {Game} game ターンの始まり、3択の段階（候補が決まった後）、またはクリアの報酬の段階のゲーム
 * @returns {SuspendData} 中断データ
 */
export function toSuspendData(game) {
  /** @type {Record<string, unknown>} */
  const data = { version: SAVE_VERSION };
  for (const [name, field] of Object.entries(FIELDS)) data[name] = field.save(game);
  return /** @type {SuspendData} */ (data);
}

/**
 * 保存されていた値を確かめ、今の設定と合えば中断データとして返す（どんな値でも例外を投げない）。
 * 型の番号（今の `SAVE_VERSION` と違えば読み捨てる。番号の更新の前から開いたままのタブが、後から古い中断データを保存したときの備え）・各項目の形・`actionsLeft <= actionsMax`・ステージの番号が ACT の表の中か・段階の整合・選んだ道が地図の上でつながっていて長さが合うか（`isRouteConsistent`）・控えの長さ（強化から決まる枠の数）・置いた順番の並びが控えにある札とちょうど合うか・列の長さと予告の印の列（強化から決まる列の数）・敵の火の列が範囲の中で札がないか・残り火で燃えた自動兵士の数が、取った強化の自動兵士の数（`turnGainsOf`）以下か（`isEmbersAutoConsistent`）・全部の札の組が今の設定と合うか・ジョーカーの状態がジョーカーの場所と合うか・陣地の英雄が精鋭の状態に収まり、ターンの始めでは空か・倒したボスの経験値が段階・敵・枠の英雄と合うか（`isHeroExpConsistent`）を見る。枠ごとの英雄の形（`isHeroSlots`）・英雄の選びの状態の形（`isHeroRoster`）と、枠ごとの英雄・段階との整合（選んでいる英雄が休み・出た回数の表にない、同じ英雄が2つの枠にいない、使えない枠（取った強化から `heroSlotCountOf`）に英雄がいない、`open` は今のステージの道を選ぶ前だけ真、枠ごとの `benched` は `open` が真で休みにあるときだけ）も見る。敵の数値などは設定と比べない（残り火の上限も比べない）。
 * @param {unknown} raw 保存されていた値（`null`・配列・数・文字列・入れ子の欠けを含む）
 * @param {Readonly<import('./config.js').Rules>} [config] ルールの設定（既定は `RULES`）
 * @returns {SuspendData|null} 合えば `raw` の写し（参照を共有しない）。合わなければ `null`
 */
export function readSuspendData(raw, config = RULES) {
  try {
    if (!isPlain(raw) || /** @type {any} */ (raw).version !== SAVE_VERSION) return null;
    const source = /** @type {Record<string, unknown>} */ (raw);
    for (const [name, field] of Object.entries(FIELDS)) {
      if (!field.check(source[name], config)) return null;
    }
    const data = /** @type {SuspendData} */ (structuredClone(source));
    if (data.actionsLeft > data.actionsMax) return null;
    if (!isStageConsistent(data, config)) return null;
    if (!isHeroExpConsistent(data, config)) return null;
    if (!isHandConsistent(data, config)) return null;
    if (!isHandOrderConsistent(data)) return null;
    if (!isColumnsConsistent(data, config)) return null;
    if (!isEmbersAutoConsistent(data.enemy.embers, turnGainsOf(config, data.upgrades))) return null;
    if (!hasAllCards(data, config)) return null;
    if (!isJokerConsistent(data, config)) return null;
    if (!isHeroConsistent(data)) return null;
    if (!isRouteConsistent(data, config)) return null;
    if (!isRosterConsistent(data, config)) return null;
    /** @type {Record<string, unknown>} */
    const result = { version: SAVE_VERSION };
    for (const name of Object.keys(FIELDS)) result[name] = /** @type {any} */ (data)[name];
    return /** @type {SuspendData} */ (result);
  } catch {
    return null;
  }
}

/**
 * 中断データからゲームを作る（`readSuspendData` を通ったデータだけを渡す）。
 * 新しいゲームを作った時の抽選の結果は捨て、全項目を上書きする（乱数の状態も保存したものに戻る）。
 * @param {SuspendData} data `readSuspendData` が返したデータ（書き換えない。参照を共有しない）
 * @param {Readonly<import('./config.js').Rules>} [config] ルールの設定（既定は `RULES`）
 * @returns {Game} ターンの始まり、3択の段階、またはクリアの報酬の段階のゲーム
 */
export function restoreGame(data, config = RULES) {
  const game = new Game({ rng: createRng(data.rng), seed: data.seed, config });
  for (const [name, field] of Object.entries(FIELDS)) field.load(game, /** @type {any} */ (data)[name]);
  return game;
}
