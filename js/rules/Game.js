/**
 * 責務: ゲーム全体の状態（山札・捨て札・列・控えと控えに置いた順番・ゲージ・行動回数・城の弓兵と罠の数・フェーズと段階・城・敵・ステージ・結果と戦闘の記録・強化と3択・精鋭・ジョーカーの状態・枠ごとの英雄（2人まで）と英雄の選びの状態と陣地の英雄・英雄の守りと先制と返し・攻防の後まで待つジョーカーと控えに戻った回数・敵の妨害を防いだ回数・クリアの報酬・ボスを倒して入る経験値）の保持と、問い合わせ・操作（置く・捨てる・放つ・総攻撃・控えに入れる・控えから置く・束を移す・印の列をひとりでに放つ・ターンの始めに魅了の印の列を放って兵を敵につける・攻防・次のフェーズ・地図の道を選ぶ・地図の画面での英雄の替え・クリアの報酬・ボスを倒した経験値を決める）の提供。
 * ジョーカーの数字は `joker.js`、山札へ戻る抽選は `jokerDeck.js`、英雄（常駐の英雄の金貨・城の弓兵・城の結界・城を直す量・山札の見える枚数も。`Game` は問い合わせ `heroIncome`・`castleArcher`・`castleBarrier`・`castleMend` と、山札の番号を受け取る `peekCards` で、ジョーカーの場所を渡して聞くだけ。城の結界は英雄の結界と城のシールドを `upgradeBoosts.js` の `castleBarrierOf` で合わせる）は `heroes.js` に、放った札のうち待たせる札・控えに戻る抽選は `heroAfter.js`、待つ札の攻防の後の行き先は `jokerReturn.js`、束の金貨に控えの英雄が効く計算は `releaseMuster.js`、金貨を換える計算と換わる先の一覧は `coinExchange.js`、金貨の行き先を変える控えの英雄のどれが効くかは `coinHero.js`、総攻撃で放つ列は `releaseAll.js`、敵の妨害を防ぐ判定と残りの回数は `ailmentGuard.js`、敵のせりふの何回目か・どれを言うかは `enemyLines.js`、攻防の後に英雄の姿を決めるのは `heroChange.js`、今の姿は `heroForms.js`、列に残る火の決まりは `columnFire.js` に、城を直す式は `castleHp.js` に任せる。
 * 敵のターンの始まり（次の行動・予告・仕組みの数え）は `enemyTurn.js`、攻防の計算と攻防の後の敵の状態は `enemyBattle.js`、放つ結果の補正とターンの頭に陣地へ足す兵は `enemyCamp.js`、残り火の画面に渡す値は `enemyEmbers.js`、魅了の数え方と予告・見せる値は `enemyCharm.js`、控えの英雄による放った兵の行き先の変更は `releaseConvert.js` に任せ、返った値を状態に入れる。このターンに自分で放って兵が出た持ち場の並びと行動の積み上げの数えは `enemyStudy.js` に任せる。攻防では札の燃やし・記録・点を反映し、放つ計算とターンの始まりの行動に強化の足し分を渡す。操作は「何が起きたか」を返す。ACT の区切りとクリアの決着は `actPlace.js`、次の形態への変身は `enemyForm.js`、クリアの報酬の決まりは `clearReward.js`、経験値の計算は `heroExp.js` に任せる。`suspendData.js` は import しない。
 */

import { RULES } from './config.js';
import { createDecks, jokerCardsOf, takeTop, refillEmptyDecks } from './piles.js';
import { createColumns, placeableColumnIndices, runStartIndex } from './columns.js';
import { isColumnOnFire, columnFiresAfterLanding } from './columnFire.js';
import {
  createJokerState,
  rankedColumns,
  runBottomForMove,
  jokerAfterLanding,
  jokerAfterLeaving,
  jokerRankOf,
  jokerPlacesOf,
} from './joker.js';
import { returnJokers, hiddenCountOf, fitSlotJokers } from './jokerDeck.js';
import { releaseForecastOf } from './releaseForecast.js';
import { heroSpecOf, releaseSlotHeroes, releaseEffectsOf, campHeroesOf, releaseSequenceOf, heroTurnGainsOf, heroArcherOf, heroBarrierOf, heroMendOf, heroPeekCountOf, heroLinkSuitsOf, heroConvertsOf, mintGainsOf, jokerHeroOf, heroPierceOf, heroBulwarkOf, gaugesBesideBulwark } from './heroes.js';
import { heroFormOf } from './heroForms.js';
import { settleHeroForms } from './heroChange.js';
import { convertRelease } from './releaseConvert.js';
import { applyCoinHero } from './releaseMuster.js';
import { COIN_GOODS, exchangeCoins, goodsOf } from './coinExchange.js';
import { sendReleasedCards } from './heroAfter.js';
import { returnsLeftOf, settleWaiting } from './jokerReturn.js';
import { releaseAllTargetsOf } from './releaseAll.js';
import { ailmentGuardsLeftOf, ailmentGuardOf, guardsAilment } from './ailmentGuard.js';
import { createHand, isEmptySlot, hasCardInSlot, handOrderAfter, handInOrder } from './hand.js';
import { coinHeroOf, idleCoinCardIds } from './coinHero.js';
import { trapPassMarksOf } from './trapGuard.js';
import { computeRelease, reshapeRelease, detachLinks, columnCardTotals, looseCardTotal } from './release.js';
import { isJoker, heroSlotOf, LEAD_HERO_SLOT, SECOND_HERO_SLOT } from './card.js';
import { activeMark, settleMark, marksRelease, marksLock } from './columnMarks.js';
import { releaseBoostOf, actionChanceOf, turnUpgradeActions, eliteStatusOf, upgradeTotalsOf, castleBarrierOf, castleEndureOf, victoryHealOf, jokerCountsOf, heroSlotCountOf, holdActionsOf, jokerReturnLimitOf, releaseAllLimitOf, ailmentGuardLimitOf } from './upgradeBoosts.js';
import { createEliteState, drawElites, addElites } from './elites.js';
import { createCastle, createEnemy } from './combatants.js';
import { campGaugesOf } from './releaseVanish.js';
import { enemyLineRowsOf, saidLineOf } from './enemyLines.js';
import { repairCastle } from './castleHp.js';
import { behaviorCountdown } from './enemyBehaviors.js';
import { planEnemyTurn, enemyIntentOf } from './enemyTurn.js';
import { resolveEnemyBattle } from './enemyBattle.js';
import { theftForecastOf, actionsAfterTheft } from './enemyTheft.js';
import { applyBurns } from './cardBurn.js';
import { enemySpecOf, isBossSpec } from './enemyTypes.js';
import { actPlaceOf, battleOutcomeOf } from './actPlace.js';
import { nextFormOf, takeNextForm } from './enemyForm.js';
import { learnedPowersOf, learnedRowsOf } from './enemyLearned.js';
import { hasRewardPick, pickReward, rewardRows } from './clearReward.js';
import { actMapOf, mapChoicesOf } from './actMap.js';
import { enemyTypeIdOfStage } from './stageOrder.js';
import { siegeEngineView } from './enemySiege.js';
import { legionViewOf } from './enemyLegion.js';
import { stoneView } from './enemyStone.js';
import { headsView, biteTargetsOf } from './enemyHeads.js';
import { adjustRelease, turnStartTroops } from './enemyCamp.js';
import { emberCountsOf, autoTroopStartOf, embersLeftOf } from './enemyEmbers.js';
import { releasedGaugesAfter } from './enemyStudy.js';
import { charmMarkOf, charmedTroopsOf, splitCharm } from './enemyCharm.js';
import { rageStatusOf } from './enemyRage.js';
import { stageBonusOf } from './stageBonus.js';
import { bossExpGainOf } from './heroExp.js';
import { unitPointsOf } from './unitPoints.js';
import { computePhaseStart, phaseStartShift } from './phase.js';
import { createHeroRoster, createHeroSlots, heroIdsOf, rosterAfterStage, playHeroRows, nextStageHeroes, canClearSlot, pickForSlot, switchHeroes, withoutExtraHeroes, closeHeroPick, withPlayForms, playLastFormName } from './heroRoster.js';
import { createGameStats, tallyBattle, addRelease, addDefeat } from './gameStats.js';
import { createBattleRecord, recordRelease, recordBattle, countedSegmentsOf } from './battleRecord.js';
import { scoreDefeat } from './score.js';
import {
  createUpgradeState,
  takeUpgrade,
  turnGainsOf,
  castleRepairAmount,
  castleRepairPreview,
  upgradeTakenOf,
  upgradePreview,
  takenUpgradeRows,
} from './upgrades.js';
import { drawUpgradeOffer, offerHasRepair, defeatOfferKind, offerCardsOf } from './upgradeOffer.js';

/**
 * 「攻防」操作の結果。
 * @typedef {Object} BattleResult
 * @property {'battle'} type 操作の種類
 * @property {import('./combatants.js').EnemyIntent} enemyAction この攻防での敵の行動（予告の写し。`variant`・`burn` を含む）
 * @property {import('./battle.js').BattleEvent[]} events 出来事の並び（起きた順）
 * @property {number} castleHp 攻防の後の城の HP
 * @property {number} castleLostMaxHp 攻防の後の城の減った最大 HP
 * @property {number} enemyHp 攻防の後の敵の HP
 * @property {number} bowmen 攻防の後の弓兵（金貨を換えた分）の人数
 * @property {number} traps 攻防の後の罠（金貨を換えた分）の数
 * @property {'lose'|'clear'|null} outcome 決着（城が落ちたら 'lose'、最後の ACT のボスを倒したら 'clear'、そうでなければ null。敵を倒しただけなら null。次の形態へ変身する攻防でも null）
 * @property {{ enemyName: string, score: import('./score.js').DefeatScore }|null} defeat 敵を倒したときの倒した敵の名前とその点（項目ごとの点・合計・足した後のスコア。そうでなければ null。次の形態へ変身する攻防でも null）
 * @property {{ typeId: string, name: string, learned: import('./enemyLearned.js').LearnedRow[] }|null} transform この攻防で敵の HP が 0 になり、次のフェーズで次の形態へ変身するときの、次の形態の識別子・名前・受け継いで強くなる量（`learned` は量が 1 以上の行だけ。受け継ぐ設定がないか全部 0 なら空。しなければ `transform` は null。画面・演出はこれだけを読む）
 * @property {number} stolenActions 次のターンの始まりに行動回数から引く数（`resolveEnemyBattle` が返した値。演出が読む。盗まない敵・敵を倒した攻防・決着した攻防・盗むのを防いだ攻防は 0）
 * @property {string[]} ailmentGuarded この攻防で防いだ妨害の種類の並び（`resolveEnemyBattle` が返した値の写し。`ailmentGuard.js` の `AILMENTS` の値。防いでいなければ空）
 * @property {{ trigger: 'defeated'|'count_up', target: string|null, text: string }|null} line この攻防の後に敵が言うせりふ（`enemyLines.js` が決めた値の写し。演出が読む。なければ null）
 * @property {string[]} countUps この攻防で数が増えた行動の積み上げの種類の並び（`resolveEnemyBattle` が返した値の写し。`COUNT_KINDS` の順。演出が読む。増えなければ空）
 * @property {import('./enemyEmbers.js').EmberLight|null} embers この攻防の最後に残り火が付いた（または防いだ）結果（`resolveEnemyBattle` の `emberLight` の写し。演出はこれだけを読む。何も起きなければ null）
 * @property {import('./heroChange.js').HeroChange[]} heroChanges この攻防の後に姿が変わった英雄（`settleHeroForms` が返した値。演出はこれだけを読む。変わらなければ空）
 * @property {boolean} heroChangeShown 姿が変わる演出を見せるか（決着が 'lose' でなければ真。`heroChanges` が空でもこの値になる）
 */

/**
 * 「次のフェーズ」操作の結果。
 * @typedef {Object} NextPhaseResult
 * @property {'nextPhase'} type 操作の種類
 * @property {number} phase 新しいフェーズの番号（通しの番号）
 * @property {number} battleTurn 新しい戦闘のターン数（その敵との戦闘で何ターン目か。1 から）
 * @property {number} bonusActions 力こぶの換算で増えた行動回数
 * @property {number} muscleSpent 換算で使った力こぶの量
 * @property {number} muscleLeft 換算後に残った力こぶの量
 * @property {number} actionsMax このフェーズの行動回数
 * @property {number} actionsLeft 残りの行動回数（フェーズの頭では actionsMax と同じ）
 * @property {import('./combatants.js').EnemyIntent} enemyAction 敵の次の行動の予告
 * @property {boolean} enemyChanged このフェーズの頭で敵が入れ替わったか（次のステージの敵・次の形態への変身）
 * @property {Object<string, number>} autoTroops このフェーズの頭にゲージへ足した自動兵士の量（`{ ゲージ: 量 }`。強化がなければ `{}`）。残り火で燃える前の量。燃えた後に立つ数は `autoTroopStart()` の `standing`
 * @property {Object<string, number>} heroIncome このフェーズの頭にゲージへ足した常駐の英雄の量（`{ ゲージ: 量 }`。ターンの頭に商人の札が列になければ `{}`）
 * @property {import('./coinExchange.js').GoodsCounts} enlisted このフェーズの頭に金貨を換えて増えた数（換わる先ごと。換えなければ全部 0）
 * @property {number} battleActions このフェーズの行動回数に足した「この戦闘の間」の足し分（強化がなければ 0）
 * @property {number} chanceActions このフェーズの行動回数に足したアクションポイントの発動分（発動しなければ 0）
 * @property {number} steadyActions このフェーズの行動回数に足した常時の行動の足し分（強化がなければ 0。記録のため）
 * @property {number} stolenActions このフェーズの行動回数から実際に引いた数（盗まれなければ 0。引く前の行動回数が足りなければ引けた分だけ）
 * @property {import('./planningResults.js').CharmResult|null} charm このフェーズの頭に起きた魅了（前の予告の魅了する印の列を放った結果。`release` は列が空の空振りか、防いだ（`guarded`）ときに `null`）。魅了が起きなかった（印がない・敵が入れ替わった）ときは `null`
 * @property {import('./jokerReturn.js').WaitingMove[]} settledJokers このフェーズの頭に行き先を決めた、待っていた札（放った順。`slotIndex` が `null` は捨て札。待つ札がない・3択の始まりで決めた後は空）
 */

/**
 * 「3択を選ぶ」操作の結果。
 * @typedef {Object} UpgradeChoiceResult
 * @property {'upgrade'} type 操作の種類
 * @property {import('./upgradeOffer.js').UpgradeChoice|null} picked 選んだ強化（城を修理を選んだときは null）
 * @property {number} repaired 修理の量（HP を直した分と、減った最大 HP を戻した分の合計。強化を選んだときは 0）
 * @property {NextPhaseResult|null} nextPhase 次のステージへ進んだ結果（候補の行き先が 'stage' のときだけ。'planning' なら null）
 */

/**
 * ゲーム全体の状態と操作。列は `[0]` が一番下、山札は `cards[0]` が一番上。
 * 親と子の局面・子の数・溜め・亡者・兵器・石像の呼び合わせは書かず、返った値を状態に入れるだけにする（敵の仕組みの表は `enemyTurn.js` の `INTENT_ADDITIONS`・`TURN_ADVANCES`、`enemyBattle.js` の `BATTLE_INPUTS`・`AFTER_BATTLE`、`enemyCamp.js` の `RELEASE_ADJUSTS`・`TURN_START_TROOPS`。計算は `enemySplit.js`・`enemyStone.js`・`enemyCharm.js`・`enemyEmbers.js` など）。
 * 魅了だけは、列の札を捨て札へ動かし精鋭の抽選・山札の補充で乱数を呼ぶ「放つ操作」なので、`releaseMarked` と同じく `Game` の操作（`charmMarked`・`releaseColumn` の `toEnemy`）として書く。数え方・予告の付け足し・見せる値・形の確かめは `enemyCharm.js` に任せ、`Game` は呼んで返った値を状態に入れるだけにする。
 */
export class Game {
  /**
   * ルール層は `rng` と `seed` の2つだけを使い、`Math.random`・日付を直接読まない。
   * @param {Object} options 生成オプション
   * @param {import('./rng.js').Rng} options.rng 乱数（必須。`rng.next` は `[0, 1)` の値を返す。敵の並び以外の抽選（山札・敵の行動・防御・燃える札など）に使う。再開のときは、中断データの `rng` の状態から作り直したものを渡す）
   * @param {number} options.seed 敵の並びを決める種（整数・必須。始めた日付から作られる。`rng` とは別で、並びの決定には乱数を呼ばない）
   * @param {Readonly<import('./config.js').Rules>} [options.config] ルールの設定（既定は `RULES`）
   * @param {{id: string, level: number}} [options.hero] 最初のステージの1つ目の枠の英雄の識別子とレベル（既定は config.startHero。新しいゲームでは呼ぶ側が記録で選んでいる英雄を渡す。中断データから戻すときは渡さず、restoreGame が中断データの英雄で上書きする）
   * @throws {Error} `rng.next` が関数でないとき、`seed` が整数でないとき、英雄が表にない・レベルが範囲外のとき
   */
  constructor({ rng, seed, config = RULES, hero = config.startHero } = {}) {
    if (!rng || typeof rng.next !== 'function') {
      throw new Error('Game: rng は乱数（next が関数）で渡してください');
    }
    if (!Number.isInteger(seed)) {
      throw new Error('Game: seed は整数で渡してください');
    }
    /** @type {Readonly<import('./config.js').Rules>} ルールの設定 */
    this.config = config;
    /** @type {import('./rng.js').Rng} 乱数（状態を取り出し・戻せる） */
    this.rng = rng;
    /** @type {() => number} 乱数の関数（`rng.next`） */
    this.random = rng.next;
    /** @type {number} ACT の地図と敵の並びを決める種（整数。選んだ道と合わせて敵の種類が決まる） */
    this.seed = seed;
    /** @type {(import('./heroes.js').HeroState|null)[]} 枠ごとの英雄（添字＝枠の番号。長さは `card.js` の `HERO_SLOT_COUNT`。`[LEAD_HERO_SLOT]` はいつも英雄、ほかは英雄か `null`（空）。使える枠（`heroSlotCount()`）の外は `null`。識別子・レベル・その英雄の出た回数・変わる前か `changing`。渡された英雄とレベル・回数 0 から。地図の画面で道を選ぶ前に替えられる。枠から引くのは `heroOfSlot`）。山札より前に作る（ジョーカーの枚数を枠ごとに求めるため） */
    this.heroes = createHeroSlots(config, hero);
    /** @type {import('./piles.js').Deck[]} 山札（スートごと） */
    this.decks = createDecks(config, this.random, jokerCountsOf(config, createUpgradeState(), this.heroes));
    /** @type {import('./card.js').Card[]} 捨て札（1つの山。放った束のカードと、置けずに捨てたカードが入る） */
    this.discard = [];
    /** @type {import('./card.js').Card[][]} 列（長さは `upgradeBoosts.js` の `columnCountOf` と等しい。足す・減らすのは効き方 `columnSlot`） */
    this.columns = createColumns(config.columnCount);
    /** @type {import('./hand.js').Hand} 控え（枠ごとにカードか `null`）。フェーズをまたいで残る */
    this.hand = createHand(config.handSize);
    /** @type {number[]} 控えに入った札の id の並び（置いた順。古い → 新しい）。足すのは `hold` と `settleWaitingJokers`（`hand.js` の `handOrderAfter`）。控えから出た札の id は残るので、読むときは `handInOrder` を通す */
    this.handOrder = [];
    /** @type {import('./joker.js').JokerState} ジョーカーの状態（札ごとの `{ id, rank, refills }`。`rank` は列にあるときの決まった数字で未定・列にないときは `null`、`refills` は捨て札に行ってから山札を作り直した回数。長さは `upgradeBoosts.js` の `jokerCountOf(config, state, heroes)` と等しい） */
    this.jokerState = createJokerState(this.decks);
    /** @type {import('./heroRoster.js').HeroRoster} 英雄の選びの状態（休み・どの枠にも選ばれていない英雄の出た回数・替えてよいか・枠ごとの休みで替わった英雄。決めるのは `heroRoster.js`） */
    this.heroRoster = createHeroRoster();
    /** @type {Object<string, number>} そのターンの頭の計算（`computePhaseStart`）の前のゲージの写し（地図の画面で英雄を替えたときの金貨・行動回数の差を求める基準。初めは全部 0） */
    this.turnStartGauges = {};
    for (const gauge of config.gauges) this.turnStartGauges[gauge] = 0;
    /** @type {Object<string, number>|null} そのターンの頭に足した常駐の英雄の量（`{ ゲージ: 量 }`。入れるのは `advancePhase` と `takeHeroes`。はじめと再開の後は `null`。中断データに入れない。読むのは `turnStartIncome`） */
    this.turnIncome = null;
    /** @type {boolean} DEBUG: 英雄の休みを効かせるか（偽なら `heroRows` が休みを 0 として答える。中断データに入れない。盤面を作り直すと真に戻る） */
    this.heroRestOn = true;
    /** @type {import('./heroes.js').HeroTroop[]} 陣地の英雄（このターンに陣地に出た英雄。精鋭と一緒にターンの頭に空に戻る） */
    this.heroTroops = [];
    /** @type {import('./heroes.js').HeroGuard|null} このターンの攻防まで城に掛かる英雄の守り（放った束の効き目で入り、攻防の後とターンの頭に `null` に戻る。保存の時点ではいつも `null` なので中断データに入れない） */
    this.heroGuard = null;
    /** @type {import('./heroes.js').HeroFirstStrike|null} このターンの攻防を先制にする英雄の印（放った束の効き目で入り、攻防の後とターンの頭に `null` に戻る。保存の時点ではいつも `null` なので中断データに入れない） */
    this.heroFirstStrike = null;
    /** @type {import('./heroes.js').HeroRiposte|null} このターンの攻防の英雄の返し（放った束の効き目で入り（2回放っても重ならず上書き）、攻防の後とターンの頭に `null` に戻る。保存の時点ではいつも `null` なので中断データに入れない） */
    this.heroRiposte = null;
    /** @type {string[]} このターンに自分で放って兵が出た持ち場（ゲージの識別子の並び。足すのは `releaseColumn`（`release`・`releaseAll` の道だけ）で、決まりは `enemyStudy.js` の `releasedGaugesAfter`。攻防の計算の直後とターンの頭に空に戻る。保存の時点ではいつも空なので中断データに入れない） */
    this.releasedGauges = [];
    /** @type {Object<string, number>} ゲージ（`config.gauges` の順） */
    this.gauges = {};
    for (const gauge of config.gauges) this.gauges[gauge] = 0;
    /** @type {import('./elites.js').EliteState} ゲージごとの精鋭の数と上振れ（ターンの頭にゲージと一緒に 0 に戻る） */
    this.elites = createEliteState(config);
    /** @type {number} 基本の行動回数 */
    this.actionsMax = config.baseActions;
    /** @type {number} 残りの行動回数 */
    this.actionsLeft = config.baseActions;
    /** @type {number} このターンの基本の行動回数（`config.baseActions` + そのターンの頭の常時の行動の足し分。行動のゲージのブロックの数。計算して入れるのは `advancePhase` だけ（再開のときは中断データが保存した値に戻す）。DEBUG で途中に強化を取る・外すときは変えない） */
    this.turnBaseActions = config.baseActions;
    /** @type {boolean} 城が一度だけ倒れないを使ったか（新しいゲームで偽。`resolveBattle` が攻防の結果 `calc.endured` で真にするだけ。使った後の入力は `castleEndure()` が `null` にする。強化の `castleEndure` の `untake`（DEBUG の「すべて外す」）が偽に戻す） */
    this.endureUsed = false;
    /** @type {number} 今のフェーズの番号（1から。通しの番号。結果の画面の「総ターン数」（結果の記録の `phases`）と、フェーズの始まりを出したかの印（`boardFlow.js` の `introPhase`）はこちら） */
    this.phase = 1;
    /** @type {number} いまの敵との戦闘で何ターン目か（1 から。敵が替わると（変身を含む）1 に戻る。画面の TURN の番号（最上部・始まりの演出）はこちら。次のフェーズへ進むとき、敵が替われば 1、そうでなければ +1 し、予告を決める前に更新する。ステージに入ったターンの見分けは `enemyForm.js` の `isStageEntryTurn`） */
    this.battleTurn = 1;
    /** @type {'planning'|'result'|'choosing'|'over'|'rewarding'} 段階（段取り中・攻防の結果を見ている・3択を選んでいる・決着・クリアの報酬の英雄を選んでいる） */
    this.stage = 'planning';
    /** @type {'lose'|'clear'|null} 決着（決着前は null。城が落ちたら 'lose'、最後の ACT のボスを倒したら 'clear'。決めるのは `actPlace.js` の `battleOutcomeOf`） */
    this.outcome = null;
    /** @type {import('./combatants.js').Castle} 城 */
    this.castle = createCastle(config);
    /** @type {number} ステージの番号（1 から。ACT をまたいだ通しの番号。何 ACT の何ステージかは `actPlace()`。段階 `stage` とは別。いまの敵は、選んだ道の地点（`route`）で決まる。敵の名前に付くレベル（Lv）はこの番号。最後の ACT のボスの先はない。ゲームの最初は 1 で、ルール層を作るときに入る。敵を倒した後の次のフェーズで 1 進める） */
    this.stageNumber = 1;
    /** @type {number[]} 今の ACT の地図で選んだ道（段の順に、選んだ地点の添字。ACT のステージ1に入ると空。長さが ACT の中のステージの番号より1つ短い間は、今のステージの道を選ぶのを待っている（`isRoutePending`）） */
    this.route = [];
    /** @type {import('./combatants.js').Enemy} 敵 */
    this.enemy = undefined;
    /** @type {import('./battleRecord.js').BattleRecord} 今の敵との戦闘の記録（`spawnEnemy` で新しくなり（敵が替わる・デバッグの敵の切り替え。変身では続く）、`release`（`recordRelease`）と `resolveBattle`（`recordBattle`）で足す） */
    this.battleRecord = createBattleRecord();
    /** @type {import('./card.js').Card[]} 攻防の後まで待っている札（放った順。山札・捨て札・列・控えのどれにも入れない。入れるのは `releaseColumn`、行き先を決めるのは `settleWaitingJokers`。攻防の後の段階を抜けるとき（`advancePhase`・`beginUpgradeChoice`）に空に戻るので、ターンの始まりと3択の段階の保存の時点ではいつも空。クリアの報酬の段階の保存だけは待っていることがあり、中断データは捨て札の後ろに足して保存する（`suspendData.js`）。この項目は中断データに入れない） */
    this.waitingJokers = [];
    /** @type {number} この戦闘で、すぐ戻るジョーカーで控えに戻った回数（足すのは `settleWaitingJokers`。敵が替わると `spawnEnemy` で 0 に戻る。強化の `jokerReturn` の `untake`（DEBUG の「すべて外す」）も 0 に戻す） */
    this.jokerReturnsUsed = 0;
    /** @type {number} この戦闘で敵の妨害を防いだ回数（敵が替わると `spawnEnemy` で 0 に戻る。強化の `ailmentGuard` の `untake`（DEBUG の「すべて外す」）も 0 に戻す） */
    this.ailmentGuardsUsed = 0;
    /** @type {number} このターンに総攻撃した回数（足すのは `releaseAll`。`advancePhase` と、強化の `releaseAll` の `untake`（DEBUG の「すべて外す」）が 0 に戻す。中断データに入れない。ターンの始まりの保存ではいつも 0。3択の段階の保存では 1 のことがあるが、再開すると 0 から始まり、選んだ後の `advancePhase` でも 0 に戻るので食い違わない。クリアの報酬の段階の保存でも 1 のことがあるが、受け取った後は盤面で遊ばない） */
    this.releaseAllUsed = 0;
    /** @type {number} 城の弓兵の数（金貨を換えて増え、攻防で敵の攻撃を受けて減る。`spawnEnemy` で 0 に戻り、次の形態への変身では残る。画面・攻防は `castleBowmen` を読む） */
    this.bowmen = 0;
    /** @type {number} 城の罠の数（金貨を換えて増え、攻防で敵の攻撃を受けて減る。`spawnEnemy` で 0 に戻り、次の形態への変身では残る。画面・攻防は `castleTraps` を読む） */
    this.traps = 0;
    /** @type {import('./coinExchange.js').GoodsCounts} そのターンの頭に金貨を換えて増えた数（換わる先ごと。入れるのは `advancePhase` と `takeHeroes`。はじめと再開の後は全部 0。中断データに入れない。読むのは `turnStartGoods`） */
    this.turnGoods = goodsOf(null, 0);
    this.enterStage(1);
    /** @type {import('./gameStats.js').GameStats} 結果の記録（放つ・攻防・敵を倒すごとに足す。新しいゲームで 0 から） */
    this.stats = createGameStats(config);
    /** @type {import('./upgrades.js').UpgradeState} 取った強化の状態（新しいゲームで空）。強化で変わる値（最大 HP の足し分・自動兵士の量・札の +◯ など）は `config` を書き換えずゲームの状態（`upgrades`・`battleActionBonus`・`hand`・`elites`）で持つ。負けて新しく始めると強化は消える */
    this.upgrades = createUpgradeState();
    /** @type {import('./upgradeOffer.js').UpgradeOffer|null} 3択の候補（3択を選んでいる間だけ。通常の3択か ACT バフかは `kind`。強化を選ぶ前にもらう英雄は `heroGift`（もらわないときは null。記録を書くのはシーンで、ここは触れない）。選ぶと `null` に戻る。そうでなければ null） */
    this.upgradeOffer = null;
    /** @type {import('./clearReward.js').ClearReward|null} クリアの報酬（段階が 'rewarding' の間だけ。そうでなければ null） */
    this.clearReward = null;
    /** @type {import('./heroExp.js').HeroExpGain|null} 今の敵（ボス）を倒して入る経験値（入らなければ null。入れるのは `takeBossExp`、`null` に戻すのは `advancePhase` だけ。中断データに入れる） */
    this.heroExpGain = null;
    /** @type {number} この戦闘の間、毎ターン足す行動の数（新しいゲームで 0。敵を倒して3択が始まると 0 に戻る） */
    this.battleActionBonus = 0;
    this.planIntent();
  }

  /**
   * ステージの番号を入れ、そのステージの敵（種と番号から決まる種類）に入れ替える（乱数は呼ばない。予告は呼ぶ側が `planIntent` で決める）。呼ぶのはコンストラクタ・`advancePhase`・デバッグの `moveStage`・`moveAct`・`moveToBoss`（`debugControls.js` の `enterStageFor` から）。
   * ACT のステージ1に入ると、選んだ道を空にする。入れる敵は仮の敵で、`chooseRoute` が選んだ地点の敵に替える。
   * @param {number} stageNumber 新しいステージの番号（1 以上の整数）
   */
  enterStage(stageNumber) {
    this.stageNumber = stageNumber;
    if (this.actPlace().actStage === 1) this.route = [];
    this.spawnEnemy(enemyTypeIdOfStage(this.config, this.seed, stageNumber));
  }

  /**
   * 指定した種類の敵（今のステージの加算後の HP 満タン・決まりの状態は初期値・予告は null）に入れ替え、戦闘のターンを 1 に戻し、戦闘の記録を新しくし、ジョーカーが控えに戻った回数と敵の妨害を防いだ回数と城の減った最大 HP と城の弓兵と罠を 0 に戻す（減った最大 HP はその戦闘の間だけのもの。乱数は呼ばない。予告は呼ぶ側が `planIntent` で決める）。呼ぶのは `enterStage`・`chooseRoute` と、デバッグの敵の切り替え・ステージの移動（`debugControls.js`）。次の形態への変身では呼ばない（戦闘の記録などを続けるため。`enemyForm.js` の `takeNextForm` を使う）。
   * @param {string} typeId 敵の種類の識別子
   */
  spawnEnemy(typeId) {
    this.enemy = createEnemy(typeId, enemySpecOf(this.config, typeId), this.stageBonus(), enemyLineRowsOf(this.config, typeId), campGaugesOf(this.config));
    this.battleTurn = 1;
    this.battleRecord = createBattleRecord();
    this.jokerReturnsUsed = 0;
    this.ailmentGuardsUsed = 0;
    this.castle.lostMaxHp = 0;
    this.bowmen = 0;
    this.traps = 0;
  }

  /**
   * 結果の記録の写しを返す（入れ子を持つので深い写し。書き換えてもゲームの状態に影響しない）。
   * @returns {import('./gameStats.js').GameStats} 倒した数・総ターン数・スコア・項目ごとの合計と回数・倒した敵の並び・最大の一撃・一番長いコンボ
   */
  gameStats() {
    return structuredClone(this.stats);
  }

  /**
   * いまの敵の次の行動を、行動の決まりで決めて予告と決まりの状態に入れる（乱数は軍勢を持つ敵なら先に駆けつける数で1回（総攻撃のターンは駆けつけず乱数なし）、そのあと決まりの抽選、行動が防御の量を持たず、敵が防御の設定を持ち、隙でないときだけ防御の抽選（張るか・量の2回）。決まりの種類ごとの使い方は `enemyBehaviors.js`、防御は `enemyDefense.js` に従う）。
   * その後、攻城兵器を持つ敵だけ兵器の数えを進め、出る番なら兵器を出す（戦闘の 1 ターン目と兵器が出るターンだけ乱数 1 回）。
   * 決める組み立ては `enemyTurn.js` の `planEnemyTurn` を呼んで任せ、返った `intent`・`behaviorState`・`siege`・`legion`・`burrow`・`lines` を敵の状態に入れる。ターンの始まりに言うせりふもここで決まる（`turnLine`）。軍勢を持つ敵は、行動の決まりの抽選より先に軍勢が駆けつけ、その駆けつける数で乱数を1回使う（`enemyTurn.js` の `TURN_PREPARES`）。
   */
  planIntent() {
    Object.assign(this.enemy, planEnemyTurn(this));
  }

  /**
   * このターンの始まりに敵が言うせりふの文（状態は変えない。盤面はこれだけを読む）。再開した最初のターンは null（言うせりふは保存しない）。
   * @returns {string|null} 段取りの段階で、言うせりふがあればその文。なければ null
   */
  turnLine() {
    if (this.stage !== 'planning') return null;
    return saidLineOf(this.enemy.lines ?? null)?.text ?? null;
  }

  /**
   * いまの敵の攻城兵器の値（乱数は呼ばず、状態も変えない。画面・演出・写しはこれだけを読む）。
   * @returns {import('./enemySiege.js').SiegeView|null} 兵器の HP・最大 HP・威力・撃つまでのターン・出たターンか。兵器がなければ（持たない敵も）`null`。毎回新しいオブジェクト
   */
  siegeEngine() {
    return siegeEngineView(
      enemySpecOf(this.config, this.enemy.typeId),
      this.enemy.siege ?? null,
      this.battleTurn,
      this.config.rage,
    );
  }

  /**
   * いまの敵の軍勢の値（乱数は呼ばず、状態も変えない。上限・線・`ready`・`before`・`beforeReady` はここから読み、数え直さない。群れの体の数は `bodyHp.js` の `hordeHpOf` が `enemy.legion.count` を読む）。
   * @returns {import('./enemyLegion.js').LegionView|null} 軍勢の人数・線・`ready`・駆けつける前の人数など。軍勢を持たない敵は `null`。毎回新しいオブジェクト
   */
  legionView() {
    return legionViewOf(enemySpecOf(this.config, this.enemy.typeId), this.enemy.legion ?? null, this.enemy.maxHp);
  }

  /**
   * いまの敵の石像の値（乱数は呼ばず、状態も変えない。画面・演出・写しはこれだけを読む。数・上振れ・合計は求め済みで、数え直さない）。
   * @returns {import('./enemyStone.js').StoneView|null} 石のまま・解けたターンのゲージごとの兵と残りの消える数。石像がなければ（持たない敵も）`null`。毎回新しいオブジェクト
   */
  stoneTroops() {
    return stoneView(this.enemy.stone ?? null);
  }

  /**
   * いまの敵の首の見え方の値（乱数は呼ばず、状態も変えない）。画面・演出・写しはこれを読むだけで、首の数・落ちる境目を数え直さない。
   * @returns {import('./enemyHeads.js').HeadsView|null} 首の数・最大の数・狙い・落ちる境目の HP。首を持たない敵は `null`。毎回新しいオブジェクト
   */
  enemyHeads() {
    return headsView(enemySpecOf(this.config, this.enemy.typeId), this.enemy.hp, this.enemy.maxHp);
  }

  /**
   * 今の予告の首ごとの噛む先（今の陣地のゲージで決める。乱数は呼ばず、状態も変えない）。画面・演出・写しはこれを読むだけで、噛む先を決め直さない。攻防（`enemyBattle.js`）もこれを読む。先頭で受け止める勇者（`bulwarkTroops`）は、剣に数えない。
   * @returns {import('./enemyHeads.js').BiteTarget[]|null} 首ごとの噛む先。予告が `null`・首を持たない敵・予告に `bites` がないときは `null`
   */
  biteTargets() {
    return biteTargetsOf(enemySpecOf(this.config, this.enemy.typeId), this.enemy.intent, gaugesBesideBulwark(this.gauges, this.bulwarkTroops()));
  }

  /**
   * 今の予告の攻撃が全部城に通ったときの、次のターンの行動回数の減り（乱数は呼ばず、状態も変えない）。予告の札はこれを読むだけで、減る量を数え直さない。呼ぶたびに今の予告の量から求めるので、激昂・DEBUG で量が変われば変わる。
   * @returns {number} 減る量。予告が `null`・攻撃でない・盗まない敵は 0
   */
  theftForecast() {
    return theftForecastOf(enemySpecOf(this.config, this.enemy.typeId), this.enemy.intent);
  }

  /**
   * いまの敵の1体のポイントを返す（乱数は呼ばず、状態も変えない）。
   * @returns {number} 1体が受け持つポイント（1 以上の整数。設定に書かなければ 1）
   */
  enemyUnitPoints() {
    return unitPointsOf(enemySpecOf(this.config, this.enemy.typeId));
  }

  /**
   * 今のステージの加算量を返す。
   * @returns {import('./stageBonus.js').StageBonus} 加算量（HP の百分率・攻撃・防御）
   */
  stageBonus() {
    return stageBonusOf(this.config.stageSpecs, this.stageNumber);
  }

  /**
   * 行動から、今の敵の予告（ステージの加算・防御の量・激昂の倍率をかけたもの）を作る（行動が防御の量を持たず、敵が防御の設定を持ち、隙でないときだけ、防御の抽選で乱数を2回呼ぶ）。
   * 組み立て（溜め・子の数・列の印の付け足し）は `enemyTurn.js` の `enemyIntentOf` を呼んで任せる（付け足しは乱数を呼ばない。予告そのものの組み立ては `enemyIntent.js`）。
   * @param {import('./combatants.js').EnemyAction} action 行動の決まりが決めた行動
   * @returns {import('./combatants.js').EnemyIntent} 新しい予告
   */
  intentOf(action) {
    return enemyIntentOf(this, action);
  }

  /**
   * いまの敵の激昂の状態（戦闘のターンと設定から決まる。乱数は呼ばず状態も変えない）。画面（最上部の文字・怒りマーク）・BGM（激昂の曲）はこれを読むだけ。
   * @returns {import('./enemyRage.js').RageStatus} 激昂しているか・倍率（百分率の整数）。毎回新しいオブジェクト
   */
  enemyRage() {
    return rageStatusOf(this.config.rage, this.battleTurn);
  }

  /**
   * いまの敵の攻撃までの残りフェーズ数（0 は攻撃するフェーズ）。数え下ろしを持たない敵は null。
   * @returns {number|null} 残りフェーズ数。数え下ろしを持たなければ `null`
   */
  attackCountdown() {
    return behaviorCountdown(enemySpecOf(this.config, this.enemy.typeId).behavior, this.enemy.behaviorState);
  }

  /**
   * 山札の表向きに見えるカードを返す。
   * @param {number} d 山札の番号
   * @returns {import('./card.js').Card[]} 見えるカード（先頭が一番上）
   */
  visibleCards(d) {
    return this.decks[d].cards.slice(0, this.config.visibleCount);
  }

  /**
   * 山札の、見えているカードを除いた残りの枚数を返す（ジョーカーは数えない）。
   * @param {number} d 山札の番号
   * @returns {number} 残り枚数（0未満にならない）
   */
  hiddenCount(d) {
    return hiddenCountOf(this.decks[d], this.config.visibleCount);
  }

  /**
   * 控えに常駐する英雄（予言者）が見せる、山札の一番上の後ろの札（2枚目以降）を返す。見せる札を決めるのはここだけ（画面・シーンは読むだけで数え直さない）。
   * 段取りの間で行動が残り山札が空でないとき（`canSelectDeck`）だけ。枚数は `heroes.js` の `heroPeekCountOf`、山札の札が少なければあるだけ。状態は変えない（`hiddenCount` は変えない）。
   * @param {number} d 山札の番号
   * @returns {import('./card.js').Card[]} 見せる札（先頭が2枚目。見せないときは空）
   */
  peekCards(d) {
    if (!this.canSelectDeck(d)) return [];
    const count = heroPeekCountOf(this.heroes, this.jokerPlacesBySlot(), this.config);
    return this.decks[d].cards.slice(this.config.visibleCount, this.config.visibleCount + count);
  }

  /**
   * その札の決まった数字。ジョーカーでない札・未定・列にないときは `null`。画面が札ごとに読んで列の札の表に出す。数え直さない。
   * @param {import('./card.js').Card} card 札
   * @returns {number|null} 決まった数字
   */
  jokerRank(card) {
    return jokerRankOf(this.jokerState, card.id);
  }

  /**
   * ジョーカーの決まった数字を入れた列の並び（置ける列・束の範囲・移せる先の判定に使う内部の口。列は書き換えない）。
   * @returns {import('./card.js').Card[][]} 数字が入った列の並び
   */
  rankedColumns() {
    return rankedColumns(this.columns, this.jokerState);
  }

  /**
   * 札の並びを列の上に置く（内部の口）。置いた後のジョーカーの数字を決めてから `push` する。
   * 火の列に置いた札は列に入らない。火を消し、ジョーカーの数字を未定にして、全部を下から順に捨て札へ移す。
   * 列に札を置く操作（`place`・`placeFromHand`・`moveRun`）は必ずこの口を通る。札が控えの枠・元の列から離れるのと行動を引くのは呼ぶ側で、燃えたときは呼ぶ側がその後に `refillDecks` を呼ぶ。
   * @param {number} c 列の番号
   * @param {import('./card.js').Card[]} cards 置く札（下から順）
   * @returns {boolean} 札が燃えたら `true`
   */
  landOnColumn(c, cards) {
    if (isColumnOnFire(this.enemy.columnFires, c)) {
      this.enemy.columnFires = columnFiresAfterLanding(this.enemy.columnFires, c);
      this.jokerState = jokerAfterLeaving(this.jokerState, cards);
      this.discard.push(...cards);
      return true;
    }
    this.jokerState = jokerAfterLanding(this.jokerState, this.columns[c], cards, this.config);
    this.columns[c].push(...cards);
    return false;
  }

  /**
   * 空の山札を捨て札から作り直し、その後ジョーカーが山札へ戻るかを抽選する（内部の口。`place`・`discardTop`・`hold`・`releaseColumn` と、ターンの頭の `advancePhase`、札が燃えたときだけの `placeFromHand`・`moveRun` から呼ぶ）。空の山札がないとき・捨て札にそのスートの札がないときは、何もせず乱数も呼ばない。
   * @returns {import('./piles.js').Refill[]} 作り直しの記録
   */
  refillDecks() {
    const refills = refillEmptyDecks(this.decks, this.discard, this.random);
    this.jokerState = returnJokers(this.decks, this.discard, this.jokerState, refills, this.config, this.random);
    return refills;
  }

  /**
   * 行動を使い切ったか。
   * @returns {boolean} 残り行動回数が0なら `true`
   */
  isOutOfActions() {
    return this.actionsLeft <= 0;
  }

  /**
   * 山札を選べるか（行動が残っていて、山札が空でない）。
   * @param {number} d 山札の番号
   * @returns {boolean} 選べるなら `true`
   */
  canSelectDeck(d) {
    return this.stage === 'planning' && !this.isOutOfActions() && this.decks[d].cards.length > 0;
  }

  /**
   * 山札の一番上のカードを置ける列の番号を返す。
   * @param {number} d 山札の番号
   * @returns {number[]} 置ける列の番号。行動がない・山札が空なら空配列
   */
  placeableColumns(d) {
    if (!this.canSelectDeck(d)) return [];
    return placeableColumnIndices(this.rankedColumns(), this.decks[d].cards[0], this.config);
  }

  /**
   * 山札の一番上のカードを捨てられるか（行動が残り、山札が空でなく、どの列にも置けない）。
   * @param {number} d 山札の番号
   * @returns {boolean} 捨てられるなら `true`
   */
  canDiscard(d) {
    return this.canSelectDeck(d) && this.placeableColumns(d).length === 0;
  }

  /**
   * 山札の一番上のカードを控えの空き枠に入れられるか（山札を選べて、枠が空いている）。
   * @param {number} d 山札の番号
   * @param {number} s 控えの枠の番号
   * @returns {boolean} 入れられるなら `true`
   */
  canHold(d, s) {
    return this.canSelectDeck(d) && isEmptySlot(this.hand, s);
  }

  /**
   * 控えの枠のカードを選べるか（段取り中で、行動が残り、枠にカードがある）。
   * @param {number} s 控えの枠の番号
   * @returns {boolean} 選べるなら `true`
   */
  canSelectHandSlot(s) {
    return this.stage === 'planning' && !this.isOutOfActions() && hasCardInSlot(this.hand, s);
  }

  /**
   * 控えの枠のカードを置ける列の番号を返す。
   * @param {number} s 控えの枠の番号
   * @returns {number[]} 置ける列の番号。選べなければ空配列
   */
  handPlaceableColumns(s) {
    if (!this.canSelectHandSlot(s)) return [];
    return placeableColumnIndices(this.rankedColumns(), this.hand[s], this.config);
  }

  /**
   * 列の `i` 番目のカードが、一番上から続く束に含まれるか（段取り中で、行動が残っている）。
   * @param {number} c 列の番号
   * @param {number} i タップしたカードの位置（列の下から数えた番号）
   * @returns {boolean} 選べるなら `true`
   */
  canSelectRun(c, i) {
    if (this.stage !== 'planning' || this.isOutOfActions()) return false;
    const column = this.columns[c];
    if (!column || !Number.isInteger(i)) return false;
    return this.runStart(c) <= i && i < column.length;
  }

  /**
   * 列の一番上から続く束の一番下の位置を返す。
   * @param {number} c 列の番号
   * @returns {number} 束の一番下の位置（列の下から数えた番号）。列がない・空なら `-1`
   */
  runStart(c) {
    const column = this.columns[c];
    if (!column) return -1;
    return runStartIndex(this.rankedColumns()[c], this.config);
  }

  /**
   * 束全体（束の一番下から一番上まで）を移せる列の番号を返す（元の列は含めない。空いた列は含む）。
   * 移せるかは束の一番下のカードで判定する。
   * @param {number} c 束の元の列の番号
   * @returns {number[]} 移せる列の番号。束を選べなければ空配列
   */
  runTargetColumns(c) {
    const start = this.runStart(c);
    if (start < 0 || !this.canSelectRun(c, start)) return [];
    const bottom = runBottomForMove(this.columns[c], start, this.jokerState);
    return placeableColumnIndices(this.rankedColumns(), bottom, this.config).filter((to) => to !== c);
  }

  /**
   * 列を放てるか（行動が残っていて、列が空でなく、今の印が列を放てなくする印（♫）でその列が印の列でない）。
   * @param {number} c 列の番号
   * @returns {boolean} 放てるなら `true`
   */
  canRelease(c) {
    if (this.stage !== 'planning' || this.isOutOfActions() || this.columns[c].length === 0) return false;
    const mark = this.columnMark();
    return !(mark !== null && marksLock(mark.kind) && mark.column === c);
  }

  /**
   * 総攻撃を持っているか（1ターンに総攻撃できる回数が 1 以上。画面がボタンを出すか・配置を選ぶかに使う）。状態は変えない。
   * @returns {boolean} 持っていれば `true`
   */
  hasReleaseAll() {
    return releaseAllLimitOf(this.config, this.upgrades) > 0;
  }

  /**
   * 今、総攻撃で放つ列の番号（左から。決まりは `releaseAll.js` の `releaseAllTargetsOf`。列ごとに放てるかは `canRelease`）。状態は変えない。
   * @returns {number[]} 放つ列の番号の並び（押せなければ空）
   */
  releaseAllTargets() {
    return releaseAllTargetsOf(releaseAllLimitOf(this.config, this.upgrades), this.releaseAllUsed, this.columns.length, (c) => this.canRelease(c));
  }

  /**
   * 総攻撃できるか（`releaseAllTargets` が空でない）。
   * @returns {boolean} できるなら `true`
   */
  canReleaseAll() {
    return this.releaseAllTargets().length > 0;
  }

  /**
   * 攻防に入れるか（段取り中で、行動回数が0で、ひとりでに放つ印が残っていない）。
   * @returns {boolean} 入れるなら `true`
   */
  canResolveBattle() {
    return this.stage === 'planning' && this.isOutOfActions() && !this.canReleaseMarked();
  }

  /**
   * 今出ている列の印（まだ済んでいない印）。画面はこれだけを読む。♫ の列は保存した列でなく、今の列と束の補正（`releaseBoostOf`）で `activeMark` が選び直した列（乱数なし・状態は変えない）。
   * @returns {{ kind: string, column: number }|null} 印の種類と列（`settled` は含まない）。印なし・済みなら `null`
   */
  columnMark() {
    return activeMark(this.enemy.intent, this.columns, this.config, releaseBoostOf(this.config, this.upgrades));
  }

  /**
   * 印の列の束をひとりでに放てるか（段取り中で、行動を使い切り、ひとりでに放つ印がまだ済んでいない）。
   * @returns {boolean} 放てるなら `true`
   */
  canReleaseMarked() {
    const mark = this.columnMark();
    return this.stage === 'planning' && this.isOutOfActions() && mark !== null && marksRelease(mark.kind);
  }

  /**
   * 次のフェーズに進めるか（攻防の結果を見ている段階で、敵が生きているか、次の形態へ変身する。敵を倒したときは3択を選ぶまで進めない）。
   * @returns {boolean} 進めるなら `true`
   */
  canStartNextPhase() {
    return this.stage === 'result' && (this.enemy.hp > 0 || nextFormOf(this.config, this.enemy) !== null);
  }

  /**
   * 3択を選んでいる段階か。
   * @returns {boolean} 選んでいれば `true`
   */
  isChoosingUpgrade() {
    return this.stage === 'choosing';
  }

  /**
   * 3択を始められるか（攻防の結果を見ている段階で、敵を倒している。次の形態へ変身するときは始められない）。
   * @returns {boolean} 始められるなら `true`
   */
  canBeginUpgradeChoice() {
    return this.stage === 'result' && this.enemy.hp === 0 && nextFormOf(this.config, this.enemy) === null;
  }

  /**
   * ボスを倒した攻防で、経験値が入るかを決めて `heroExpGain` に入れる（入るかを決めるのはここだけ。乱数は呼ばない。記録は書かない）。
   * 条件は、敵を倒していて（3択を始められる、またはクリアで決着している。次の形態へ変身する攻防は当たらない）、今の敵がボス。
   * 呼ぶのは攻防1回につき1回で、`resolveBattle` の直後、クリアの決着の後始末より前。
   * @param {Object<string, import('./heroExp.js').HeroExpGain|null>} gains 英雄の識別子 → 記録から作った入る中身（`heroRecord.js` の `heroExpGainsOf` の値）
   * @returns {import('./heroExp.js').HeroExpGain|null} 入る中身（写し）。条件を満たさない（状態は変えない）・入る英雄がいないときは null
   */
  takeBossExp(gains) {
    const defeated = this.canBeginUpgradeChoice() || (this.stage === 'over' && this.outcome === 'clear');
    if (!defeated || !isBossSpec(enemySpecOf(this.config, this.enemy.typeId))) return null;
    this.heroExpGain = bossExpGainOf(this.heroes, gains);
    return this.heroExpGain === null ? null : { ...this.heroExpGain };
  }

  /**
   * クリアの報酬の英雄を選んでいる段階か。
   * @returns {boolean} 選んでいれば `true`
   */
  isChoosingReward() {
    return this.stage === 'rewarding';
  }

  /**
   * クリアの報酬を始められるか（クリアで決着していて、選べる英雄がいる）。`outcome` は `actPlace.js` の `battleOutcomeOf` が決めた値で、ここで最後のボスかを数え直さない。クリアの後に報酬を始めるかを決めるのはここだけ（DEBUG を除く）。
   * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} heroRaises `heroRecord.js` の `heroRaisesOf` の値
   * @returns {boolean} 始められるなら `true`
   */
  canBeginClearReward(heroRaises) {
    return this.stage === 'over' && this.outcome === 'clear' && hasRewardPick(heroRaises, this.config);
  }

  /**
   * クリアの決着の後の報酬を始める（`canBeginClearReward` が偽なら何もしない）。受け取った後の段階は 'over'。
   * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} heroRaises `heroRecord.js` の `heroRaisesOf` の値
   * @param {import('./clearReward.js').ClearReward['bests']} bests 記録したベスト（結果の画面へ渡す控え）
   * @returns {boolean} 始めたら `true`
   */
  beginClearReward(heroRaises, bests) {
    if (!this.canBeginClearReward(heroRaises)) return false;
    this.offerClearReward('over', bests);
    return true;
  }

  /**
   * 報酬を作って段階を `'rewarding'` にする（条件は呼ぶ側が確かめる。`beginClearReward` と DEBUG が使う）。
   * @param {'over'|'planning'} next 受け取った後の段階
   * @param {import('./clearReward.js').ClearReward['bests']} bests 記録したベスト（DEBUG は null）
   * @returns {void}
   */
  offerClearReward(next, bests) {
    this.clearReward = { next, bests, pick: null };
    this.stage = 'rewarding';
  }

  /**
   * 報酬の画面の行（作るのは `clearReward.js` の `rewardRows`。状態は変えない）。
   * @param {readonly import('./heroRecord.js').HeroRecordRow[]} recordRows 英雄の記録の行（`heroStore.js` の `recordedHeroRows()`）
   * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} heroRaises `heroRecord.js` の `heroRaisesOf` の値
   * @returns {(import('./clearReward.js').ClearRewardRow & { formId: string })[]} 行（`formId`・`name` はこの遊びの今の姿）。段階が `'rewarding'` でなければ空の配列
   */
  clearRewardRows(recordRows, heroRaises) {
    if (!this.isChoosingReward()) return [];
    return withPlayForms(rewardRows(recordRows, heroRaises, this.clearReward, this.config), this.heroes, this.heroRoster, this.config);
  }

  /**
   * 報酬の英雄を選ぶ（決めるのは `clearReward.js` の `pickReward`）。記録はここでは触れない（シーンが返った値を `heroStore.js` で書く）。
   * @param {string} id 英雄の識別子
   * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} heroRaises `heroRecord.js` の `heroRaisesOf` の値
   * @returns {import('./heroGift.js').HeroGift|null} 選んだ英雄（写し）。段階が違う・選び済み・選べない英雄なら null（状態は変えない）
   */
  pickRewardHero(id, heroRaises) {
    if (!this.isChoosingReward()) return null;
    const reward = pickReward(this.clearReward, id, heroRaises, this.config);
    if (reward === null) return null;
    this.clearReward = reward;
    return { ...reward.pick };
  }

  /**
   * 報酬を終える。段階を `next` にし、`clearReward` を null に戻す。選ばずに抜ける道（選べる英雄がいない）でも使う。
   * @returns {{ next: 'over'|'planning', bests: import('./clearReward.js').ClearReward['bests'] }|null} 行き先と控えたベスト。段階が `'rewarding'` でなければ null
   */
  finishClearReward() {
    if (!this.isChoosingReward()) return null;
    const { next, bests } = this.clearReward;
    this.stage = next;
    this.clearReward = null;
    return { next, bests };
  }

  /**
   * 城を修理する量（今の城の本来の最大 HP と HP から。乱数は呼ばず、状態も変えない）。
   * @returns {number} 修理の量（HP が本来の最大なら 0）
   */
  castleRepairAmount() {
    return castleRepairAmount(this.castle, this.config.castleRepairPercent);
  }

  /**
   * ターンの頭にゲージへ足す自動兵士の量（取った強化から。状態は変えない）。
   * @returns {Object<string, number>} `{ ゲージ: 量 }`（0 のゲージは入らない）
   */
  autoTroopGains() {
    return turnGainsOf(this.config, this.upgrades);
  }

  /**
   * 持ち場ごとの、今の残り火の数。状態は変えない（求めるのは `enemyEmbers.js` の `emberCountsOf`）。
   * @returns {Object<string, number>|null} 火の数の写し。火を持たない敵は `null`
   */
  emberCounts() {
    return emberCountsOf(this.enemy.embers ?? null);
  }

  /**
   * このターンの始まりの自動兵士の内訳（残り火で燃えた後に立つ数と、燃えた数）。状態は変えない（求めるのは `enemyEmbers.js` の `autoTroopStartOf`）。
   * @returns {{ standing: Object<string, number>, burned: Object<string, number>|null }} `standing` は立つ数（`autoTroopGains()` と同じ形）、`burned` は燃えた数（火を持たない敵は `null`）
   */
  autoTroopStart() {
    return autoTroopStartOf(this.autoTroopGains(), this.enemy.embers ?? null);
  }

  /**
   * 強化の取った回数と効いた量を返す（写し）。
   * @param {string} id 強化の識別子
   * @returns {{ count: number, amount: number }} 取っていなければ両方 0
   */
  upgradeTaken(id) {
    return upgradeTakenOf(this.upgrades, id);
  }

  /**
   * 強化を値 `value` で取る前と後の値（選択肢に出す値。状態は変えず、文字の側で足し算しない）。
   * @param {string} id 強化の識別子
   * @param {number} value 取るときの値
   * @returns {import('./upgradeEffects.js').UpgradePreview} 取る前と後の値
   */
  upgradePreview(id, value) {
    return upgradePreview(this, id, value);
  }

  /**
   * 「強化」タブに出す行（一覧の順。回数 1 以上で出すと決まった種類だけ）。
   * @returns {import('./upgrades.js').UpgradeRow[]} 行の並び
   */
  takenUpgradeRows() {
    return takenUpgradeRows(this);
  }

  /**
   * 行動のゲージの横に出す強化の表示の値（アクションポイントの発動率・この戦闘の間の足し分。状態は変えない）。
   * @returns {{ chance: { actions: number, percent: number, capped: boolean }|null, battleActions: number }} `chance` は率 0 なら `null`
   */
  actionUpgradeStatus() {
    const { percent, actions, capped } = actionChanceOf(this.config, this.upgrades);
    return {
      chance: percent > 0 ? { actions, percent, capped } : null,
      battleActions: this.battleActionBonus,
    };
  }

  /**
   * ゲージごとの精鋭の確率・能力・1体のポイント（取った強化から。状態は変えない）。山札の角・「強化」タブが読む。
   * @returns {Object<string, import('./upgradeBoosts.js').EliteStatus>} ゲージ → 精鋭の状態
   */
  eliteStatus() {
    return eliteStatusOf(this.config, this.upgrades);
  }

  /**
   * 道中と ACT バフを合わせた値（確率・発動率の頭打ち、札の +◯、シールド、勝利後の回復など。状態は変えない）。効き方の表の `preview` と DEBUG の「取る」が読む。
   * @returns {import('./upgradeBoosts.js').UpgradeTotals} 合わせた値
   */
  upgradeTotals() {
    return upgradeTotalsOf(this.config, this.upgrades);
  }

  /**
   * ゲージごとの精鋭の数と上振れ（写し。書き換えてもゲームの状態に影響しない）。演出が読む。
   * @returns {import('./elites.js').EliteState} ゲージ → `{ count, extra }`
   */
  eliteBoost() {
    return structuredClone(this.elites);
  }

  /**
   * 全部の列の数字の札ごとの合計と内訳（札の上に出す値）。放つ計算（`releaseColumn` の `computeRelease`）と同じ強化の足し分（`releaseBoostOf`）と枠ごとのつなぐスート（`linkSuits()`。求めるのは `heroes.js` の `heroLinkSuitsOf`）を渡すので、放つ計算と食い違わない（放つ束だけに効く英雄の足し分は入れない）。
   * 状態は変えず、乱数は呼ばない。画面は答えを読むだけで、足し算・割り振りを数え直さない。
   * @returns {Map<number, import('./release.js').CardTotal>} 数字の札の id → 合計と内訳（ジョーカーは入らない）
   */
  cardTotals() {
    const boost = releaseBoostOf(this.config, this.upgrades);
    const linkSuits = this.linkSuits();
    /** @type {Map<number, import('./release.js').CardTotal>} */
    const totals = new Map();
    for (const column of this.columns) {
      const row = columnCardTotals(column, this.config, boost, linkSuits);
      column.forEach((card, i) => {
        const total = row[i];
        if (total) totals.set(card.id, total);
      });
    }
    return totals;
  }

  /**
   * 札の並びを1つの列として今放ったときの、行き先のゲージごとの合計（放つボタンの上に出す値。求め方と入れない量は `releaseForecast.js` の `releaseForecastOf`）。状態は変えず、乱数は呼ばない。
   * @param {import('./card.js').Card[]} cards 列に見せている札（下から順）
   * @returns {Object<string, number>} ゲージの識別子 → 合計（放つ束にないゲージのキーは持たない）
   */
  releaseForecast(cards) {
    return releaseForecastOf(cards, this.heroes, this.config, releaseBoostOf(this.config, this.upgrades), this.linkSuits());
  }

  /**
   * 列にない札（山札・控え・捨て札・持ち上げた札・動いている札など）の合計と内訳（元の数字 + カード強化。コンボ数値は 0）。ジョーカーの見分けは `card.js` の `isJoker` だけで行う。状態は変えない。
   * @param {import('./card.js').Card} card 札
   * @returns {import('./release.js').CardTotal|null} 数字の札の合計と内訳（ジョーカーは `null`）
   */
  cardTotal(card) {
    return isJoker(card) ? null : looseCardTotal(card, releaseBoostOf(this.config, this.upgrades));
  }

  /**
   * ジョーカーの札に出す英雄の値（識別子・レベル・今放ったときに出る兵の強さ）。札の枠（`card.js` の `heroSlotOf`）の英雄の値を、強さは `heroes.js` の `jokerHeroOf` が求める。状態は変えず、乱数は呼ばない。
   * @param {import('./card.js').Card} card 札
   * @returns {import('./heroes.js').JokerHero|null} 英雄の値（ジョーカーでない札は `null`）
   */
  jokerHero(card) {
    const slot = heroSlotOf(card);
    if (slot === null) return null;
    const hero = this.heroOfSlot(slot);
    return hero === null ? null : jokerHeroOf(hero, this.config);
  }

  /**
   * 枠の英雄を引く。枠から英雄を引くのはここだけ（空の枠・使えない枠は `null`）。
   * 枠の番号と組にして英雄を使う所（`jokerHero(card)`・`heroForm(slot)`・画面の枠の内容）は、これで引き、`this.heroes` を直接読まない。
   * @param {number} slot 英雄の枠の番号（`card.js` の `heroSlotOf` の値）
   * @returns {import('./heroes.js').HeroState|null} その枠の英雄の状態（空の枠は `null`）
   */
  heroOfSlot(slot) {
    return this.heroes[slot] ?? null;
  }

  /**
   * 枠の英雄の今の姿（求めるのは `heroForms.js` の `heroFormOf`。攻防が終わるまでは前の姿）。状態は変えない。画面・効き方 `extraJoker` の `preview` が読む。
   * @param {number} slot 英雄の枠の番号
   * @returns {{ id: string, name: string }|null} 姿の識別子と名前（空の枠は `null`）
   */
  heroForm(slot) {
    const hero = this.heroOfSlot(slot);
    return hero === null ? null : heroFormOf(heroSpecOf(this.config, hero.id), hero);
  }

  /**
   * この遊びで最後の姿に届いた英雄の、その姿の名前（求めるのは `heroRoster.js` の `playLastFormName`）。状態は変えない。
   * @returns {string|null} 名前（届いた英雄がいなければ `null`）
   */
  lastFormName() {
    return playLastFormName(this.heroes, this.heroRoster, this.config);
  }

  /**
   * 使える英雄の枠の数（`upgradeBoosts.js` の `heroSlotCountOf`。取る前は 1、取ると 2）。状態は変えない。画面・効き方 `heroSlot` の `preview` が読む。
   * @returns {number} 使える枠の数
   */
  heroSlotCount() {
    return heroSlotCountOf(this.config, this.upgrades);
  }

  /**
   * 枠ごとのジョーカーの札ごとの場所（常駐の問い合わせに渡す。添字＝枠の番号。札が何枚あっても1回分かは `heroes.js` の `heroResidenceOf` が決める）。状態は変えない。
   * @returns {Array<Array<'deck'|'discard'|'column'|'hand'|'waiting'>>} 枠ごとの場所の並び（札がなければ空）
   */
  jokerPlacesBySlot() {
    return this.heroes.map((_, slot) => jokerPlacesOf(this, slot));
  }

  /**
   * 金貨の行き先を変える控えの英雄のうち、今効いている1人（`coinHero.js` の `coinHeroOf`。後から置いたほう）。状態は変えない。
   * 束の金貨を分ける値・金貨の換算と足す金貨・ゲージの表示は、この答えだけを読む。
   * @returns {import('./coinHero.js').CoinHero|null} 効く英雄（いなければ `null`）
   */
  coinHero() {
    return coinHeroOf(this.heroes, handInOrder(this.handOrder, this.hand), this.config);
  }

  /**
   * 控えにある札のうち、効いていない札の id（`coinHero.js` の `idleCoinCardIds`）。状態は変えない。札の暗さはこの答えだけを読む。
   * @returns {number[]} 効いていない札の id（置いた順。なければ空）
   */
  idleHandCardIds() {
    return idleCoinCardIds(this.heroes, handInOrder(this.handOrder, this.hand), this.config);
  }

  /**
   * 枠ごとのつなぐスート（`heroes.js` の `heroLinkSuitsOf`。`cardTotals` と `releaseColumn` の両方に同じ値を渡す内部の口）。状態は変えない。
   * @returns {(string|null)[]} 枠ごとのつなぐスート（添字＝枠の番号）
   */
  linkSuits() {
    return heroLinkSuitsOf(this.heroes, this.config);
  }

  /**
   * 捨て札に見せる札（捨て札に実際にある札のうち、`exceptIds` にない札。捨てた順で、最後が一番上。待っている札は入らない）。状態は変えない。画面はこれを読む。
   * @param {ReadonlyArray<number>} [exceptIds] 除く札の id の並び（画面が捨て札へ動かしている途中の札）
   * @returns {import('./card.js').Card[]} 札の並び（毎回新しい配列）
   */
  discardCards(exceptIds = []) {
    return this.discard.filter((card) => !exceptIds.includes(card.id));
  }

  /**
   * 城を修理した前と後の値（状態は変えない。選択肢に出す値の決まりは `upgradePreview` のコメントを参照）。
   * @returns {import('./upgrades.js').RepairPreview} 回復量と前後の HP
   */
  repairPreview() {
    return castleRepairPreview(this.castle, this.config.castleRepairPercent);
  }

  /**
   * 今のステージの ACT の区切り（何 ACT の何ステージか・ボスか・最後の ACT か。乱数は呼ばず、状態も変えない。毎回新しいオブジェクト）。
   * 画面・結果の画面はこれを読み、ACT の区切りを数え直さない。ルール層の並び・DEBUG・中断データ・中断データから再開の場所を出すタイトルは `actPlaceOf` を呼ぶ。
   * @returns {import('./actPlace.js').ActPlace} ACT の区切り
   */
  actPlace() {
    return actPlaceOf(this.config.acts, this.stageNumber);
  }

  /**
   * 今のステージの戦闘の段の背景の識別子（ACT の表の `backdrop_id`。乱数は呼ばず、状態も変えない）。
   * ACT の行の番号は `actPlace()` の答えを使い、数え直さない。画面はこの識別子で見え方の背景の表を引く。
   * @returns {string} 背景の識別子（`js/looks/battleStageLooks.js` の `backdrops` のキー）
   */
  backdropId() {
    return this.config.actBackdrops[this.actPlace().actIndex];
  }

  /**
   * 今の ACT の地図（種と ACT だけで決まる。乱数は呼ばず状態も変えない。毎回新しいオブジェクト）。
   * @returns {import('./actMap.js').ActMap} 地図
   */
  actMap() {
    return actMapOf(this.config, this.seed, this.actPlace().actIndex);
  }

  /**
   * 今のステージの道を選ぶのを待っているか（ステージに入ってから `chooseRoute` まで真）。状態は変えない。
   * @returns {boolean} 待っていれば `true`
   */
  isRoutePending() {
    return this.route.length < this.actPlace().actStage;
  }

  /**
   * 今選べる地点の添字（地図の今の段の `nodes` の添字）。状態は変えない。
   * @returns {number[]} 添字の並び。道を選ぶのを待っていなければ空
   */
  routeChoices() {
    return this.isRoutePending() ? mapChoicesOf(this.actMap(), this.route) : [];
  }

  /**
   * 進む地点を選んで戦闘に入る。選べない地点なら何もせず `false`。
   * 仮の敵を選んだ地点の敵に入れ替えて予告を決め直し、以後は英雄を替えられなくする（`heroRoster.js` の `closeHeroPick`）。ターンの頭に金貨を換えた弓兵・罠は残す。
   * @param {number} index 地図の今の段の地点の添字
   * @returns {boolean} 選べたら `true`
   */
  chooseRoute(index) {
    if (!this.routeChoices().includes(index)) return false;
    const goods = Object.fromEntries(COIN_GOODS.map((name) => [name, this[name]]));
    const { typeId } = this.actMap().rows[this.route.length].nodes[index];
    this.route = [...this.route, index];
    this.spawnEnemy(typeId);
    Object.assign(this, goods);
    this.planIntent();
    this.heroRoster = closeHeroPick(this.heroRoster);
    return true;
  }

  /**
   * 山札の一番上のカードを列に置く。条件を満たさなければ何もしない。
   * @param {number} d 山札の番号
   * @param {number} c 列の番号
   * @returns {import('./planningResults.js').PlaceResult|null} 結果。置けなければ `null`
   */
  place(d, c) {
    if (!this.placeableColumns(d).includes(c)) return null;
    const card = takeTop(this.decks[d]);
    const burned = this.landOnColumn(c, [card]);
    this.actionsLeft -= 1;
    const refills = this.refillDecks();
    const result = { type: 'place', deckIndex: d, columnIndex: c, card, actionsLeft: this.actionsLeft, refills };
    if (burned) result.burned = true;
    return result;
  }

  /**
   * 山札の一番上のカードを捨て札に捨てる。条件を満たさなければ何もしない。
   * @param {number} d 山札の番号
   * @returns {import('./planningResults.js').DiscardResult|null} 結果。捨てられなければ `null`
   */
  discardTop(d) {
    if (!this.canDiscard(d)) return null;
    const card = takeTop(this.decks[d]);
    this.discard.push(card);
    this.actionsLeft -= 1;
    const refills = this.refillDecks();
    return { type: 'discard', deckIndex: d, card, actionsLeft: this.actionsLeft, refills };
  }

  /**
   * 山札の一番上のカードを控えの空き枠に入れる。条件を満たさなければ何もしない。使う行動の数は `upgradeBoosts.js` の `holdActionsOf` で決まる。
   * @param {number} d 山札の番号
   * @param {number} s 控えの枠の番号
   * @returns {import('./planningResults.js').HoldResult|null} 結果。入れられなければ `null`
   */
  hold(d, s) {
    if (!this.canHold(d, s)) return null;
    const card = takeTop(this.decks[d]);
    this.hand[s] = card;
    this.handOrder = handOrderAfter(this.handOrder, [card.id]);
    this.actionsLeft -= holdActionsOf(this.config, this.upgrades);
    const refills = this.refillDecks();
    const enlisted = this.enlistCoins();
    return { type: 'hold', deckIndex: d, slotIndex: s, card, actionsLeft: this.actionsLeft, refills, enlisted };
  }

  /**
   * 控えの枠のカードを列に置く。条件を満たさなければ何もしない。
   * @param {number} s 控えの枠の番号
   * @param {number} c 列の番号
   * @returns {import('./planningResults.js').HandPlaceResult|null} 結果。置けなければ `null`
   */
  placeFromHand(s, c) {
    if (!this.handPlaceableColumns(s).includes(c)) return null;
    const card = this.hand[s];
    const burned = this.landOnColumn(c, [card]);
    this.hand[s] = null;
    this.actionsLeft -= 1;
    const result = { type: 'placeFromHand', slotIndex: s, columnIndex: c, card, actionsLeft: this.actionsLeft };
    if (burned) Object.assign(result, { burned: true, refills: this.refillDecks() });
    // 控えの枠を空にした後に換える（別の英雄が控えを離れて、換える英雄が効くようになることがある）
    result.enlisted = this.enlistCoins();
    return result;
  }

  /**
   * 列の束全体（束の一番下から一番上まで）を、並びを保ったまま別の列へ移す。条件を満たさなければ何もしない。
   * @param {number} c 元の列の番号
   * @param {number} to 移し先の列の番号
   * @returns {import('./planningResults.js').MoveResult|null} 結果（`fromIndex` は束の一番下だった位置）。移せなければ `null`
   */
  moveRun(c, to) {
    if (!this.runTargetColumns(c).includes(to)) return null;
    const start = this.runStart(c);
    const cards = this.columns[c].splice(start);
    const burned = this.landOnColumn(to, cards);
    this.actionsLeft -= 1;
    const result = { type: 'move', fromColumn: c, fromIndex: start, toColumn: to, cards, actionsLeft: this.actionsLeft };
    if (burned) Object.assign(result, { burned: true, refills: this.refillDecks() });
    return result;
  }

  /**
   * 列のカードをすべて放ち、ゲージに加算して捨て札に移す（ジョーカーは捨て札へ移さず `waitingJokers` に置き、攻防の後に行き先を決める。`heroAfter.js` の `sendReleasedCards`）。条件を満たさなければ何もしない。
   * 放つ量が決まった後・山札の補充の前に精鋭を抽選し（確率 0 のゲージは乱数を呼ばない）、ゲージには人数に精鋭の上振れを足し、`elites` の状態にも足す。
   * 精鋭の抽選の後は、補正（`enemyCamp.js` の `adjustRelease`。石像がある間の放った兵と、残り火のある持ち場の放った兵が消える。どちらもなければ何も変わらない）→ 控えの英雄による兵の行き先の変更（`releaseConvert.js` の `convertRelease`）→ ゲージ → `elites`（`addElites`）→ 捨て札（ジョーカーは待たせる）・行動 → 山札の補充の順。
 * 自分で放つ操作（`release`）は魅了の道（`toEnemy`）を通らない。
   * @param {number} c 列の番号
   * @returns {import('./planningResults.js').ReleaseResult|null} 結果。放てなければ `null`
   */
  release(c) {
    if (!this.canRelease(c)) return null;
    return this.releaseColumn(c, true, false, true);
  }

  /**
   * 総攻撃。放てる列を左から順に全部放つ（列ごとの計算は `releaseColumn`。行動は合わせて1だけ使う）。条件を満たさなければ何もしない。
   * 放つ列の並びは、放つ前に1回だけ求める（1列目で行動が 0 になると `canRelease` が偽になるので、列ごとに判定し直してはならない）。
   * 行動を使うのは1列目だけなので、どの列の結果の `actionsLeft` も操作後の値になる。
   * @returns {import('./planningResults.js').ReleaseAllResult|null} 結果。総攻撃できなければ `null`
   */
  releaseAll() {
    const targets = this.releaseAllTargets();
    if (targets.length === 0) return null;
    this.releaseAllUsed += 1;
    const releases = targets.map((c, k) => this.releaseColumn(c, k === 0, false, true));
    return { type: 'releaseAll', releases, actionsLeft: this.actionsLeft };
  }

  /**
   * 印の列の束を、行動を使わずにひとりでに放つ（行動を使い切った後・攻防の前。印は済みになり、1ターンに1回）。
   * 列が空なら何も放たない（空振り。印は済みになる）。放つ計算・精鋭の抽選・補充は自分で放つ `release` と同じ道。
   * 自分で印の列を放っても印は済みにならず、行動を使い切ったあとのこの操作が（束が空なら）空振りで印を済みにする。
   * 列が空でなく防げるとき（`ailmentGuard.js` の `guardsAilment`。大きさは列の枚数。ボスの技は防げる種類が限られる）は、放たずに `ailmentGuardsUsed` へ 1 を足し、`guarded` を真にして返す（束は列に残り、印は済みになる。放たないので乱数は呼ばない）。
   * @returns {import('./planningResults.js').MarkReleaseResult|null} 結果。ひとりでに放てなければ `null`
   */
  releaseMarked() {
    if (!this.canReleaseMarked()) return null;
    const { kind, column } = this.columnMark();
    this.enemy.intent = settleMark(this.enemy.intent);
    const size = this.columns[column].length;
    const guarded = guardsAilment(this.ailmentGuard(), 'confuse', size);
    if (guarded) this.ailmentGuardsUsed += 1;
    const release = !guarded && size > 0 ? this.releaseColumn(column, false) : null;
    return { type: 'markRelease', kind, columnIndex: column, release, guarded };
  }

  /**
   * ターンの始め（`advancePhase` の `turnStartTroops` の後・`planIntent` の前）に、前の予告の魅了する印（♫）の列の束を、行動を使わずに放ち、放った兵を敵につける（`enemy.charm` に入れる）。
   * 列は `charmMarkOf`（`activeMark` の決まりで今の列から選び直した列）で決める。列が空なら空振り（`enemy.charm` は `null`）。印がない・敵が入れ替わって前の予告がない・魅了しない印では何もせず `enemy.charm` を `null` にする。
   * 放つ計算・精鋭の抽選・捨て札・山札の補充は自分で放つのと同じ道（`releaseColumn(c, false, true)`）で、ゲージ・精鋭・記録には足さない。
   * `releaseMarked` と同じく、札を動かし乱数（精鋭の抽選・山札の補充）を呼ぶ放つ操作なので、敵の仕組みの表（`enemyTurn.js`・`enemyBattle.js`・`enemyCamp.js` は `game` を読むだけで返った値を入れる形）には書けず、`Game` の操作として書く。数え方・予告・見せる値は `enemyCharm.js`。
   * 列が空でなく防げるとき（`ailmentGuard.js` の `guardsAilment`。大きさは列の枚数。ボスの技は防げる種類が限られる）は、放たずに `ailmentGuardsUsed` へ 1 を足し、`enemy.charm` を `null` にして `guarded` を真で返す（束は列に残る。放たないので乱数は呼ばない。予告は空振りと同じになる）。`advancePhase` の中なので、回数は中断データの保存より前に入る。
   * @returns {import('./planningResults.js').CharmResult|null} 結果。魅了する印がなければ `null`
   */
  charmMarked() {
    const mark = charmMarkOf(this.enemy.intent, this.columns, this.config, releaseBoostOf(this.config, this.upgrades));
    if (mark === null) {
      this.enemy.charm = null;
      return null;
    }
    const size = this.columns[mark.column].length;
    const guarded = guardsAilment(this.ailmentGuard(), 'charm', size);
    if (guarded) this.ailmentGuardsUsed += 1;
    const release = !guarded && size > 0 ? this.releaseColumn(mark.column, false, true) : null;
    this.enemy.charm = release?.charmed ?? null;
    return { kind: mark.kind, columnIndex: mark.column, release, guarded };
  }

  /**
   * 魅了で敵についた兵を、画面・演出が読む値にして返す（乱数は呼ばず、状態も変えない。画面・演出・写しはこれだけを読み、数え直さない）。
   * @returns {import('./enemyCharm.js').CharmSplit|null} 吸い込まれる側（剣・盾）の人数と、待つ側のゲージごとの人数・スート。魅了で敵についた兵がなければ `null`
   */
  charmedTroops() {
    return splitCharm(this.enemy.charm ?? null, this.config);
  }

  /**
   * 城に掛かっている英雄の守りの写し。状態は変えない（画面・演出はこれを読むだけ）。
   * @returns {import('./heroes.js').HeroGuard|null} 守りの写し。掛かっていなければ `null`
   */
  castleGuard() {
    return this.heroGuard ? { ...this.heroGuard } : null;
  }

  /**
   * このターンの攻防に掛かっている英雄の返しの写し。状態は変えない（画面・演出はこれを読むだけ）。
   * @returns {import('./heroes.js').HeroRiposte|null} 返しの写し。掛かっていなければ `null`
   */
  castleRiposte() {
    return this.heroRiposte ? { ...this.heroRiposte } : null;
  }

  /**
   * 陣地の英雄のうち、敵の守りを抜ける兵。状態は変えない（判定は `heroes.js` の `heroPierceOf`）。
   * @returns {{ total: number, heroIds: string[] }|null} 抜ける兵の強さの合計と英雄の識別子。いなければ `null`
   */
  pierceTroops() {
    return heroPierceOf(this.heroTroops, this.config.heroes);
  }

  /**
   * 陣地の英雄のうち、敵の攻撃を先頭で受け止める兵（勇者）。状態は変えない（判定は `heroes.js` の `heroBulwarkOf`）。
   * @returns {{ total: number, formIds: string[] }|null} 受け止める兵の強さの合計と姿の識別子。いなければ `null`
   */
  bulwarkTroops() {
    return heroBulwarkOf(this.heroTroops, this.config.heroes);
  }

  /**
   * 常駐する英雄（その型の場所にジョーカーの札がある英雄）が、今の札の場所でターンの頭にゲージへ足す量。状態は変えない（量は `heroes.js` の `heroTurnGainsOf` が求める）。
   * ターンの頭に実際に足した量を見せるときは `turnStartIncome` を読む（足した後に、魅了で札が列から消えることがある）。
   * @returns {Object<string, number>} `{ ゲージ: 量 }`。常駐していなければ `{}`
   */
  heroIncome() {
    return heroTurnGainsOf(this.heroes, this.jokerPlacesBySlot(), this.config);
  }

  /**
   * そのターンの頭に足した常駐の英雄の量（画面の「+N」の印が読む）。状態は変えない。
   * 覚えている量（`turnIncome`）がなければ（最初のターン・再開の後）、今の `heroIncome` を返す。
   * @returns {Object<string, number>} `{ ゲージ: 量 }`。足していなければ `{}`
   */
  turnStartIncome() {
    return this.turnIncome ?? this.heroIncome();
  }

  /**
   * 城の弓兵（金貨を換えて増えた分）。状態は変えない。攻防・画面・演出はこれを読む。
   * @returns {{ count: number, power: number }|null} 人数と1人の攻撃の量。いなければ `null`
   */
  castleBowmen() {
    return this.bowmen > 0 ? { count: this.bowmen, power: this.config.bowmanPower } : null;
  }

  /**
   * 城の罠（金貨を換えて増えた分）。状態は変えない。画面はこれを読む。
   * @returns {{ count: number }|null} 罠の数。なければ `null`
   */
  castleTraps() {
    return this.traps > 0 ? { count: this.traps } : null;
  }

  /**
   * 予告の「罠が効かない」印の答え。状態は変えない。画面はこれを読む。
   * 罠が 1 つ以上あるか、金貨が罠に換わる英雄が効いているときだけ返す。
   * @returns {import('./trapGuard.js').TrapPassMarks|null} 印の答え（出さないときと予告がないときは `null`）
   */
  trapPassMarks() {
    const intent = this.enemy.intent;
    if (intent === null) return null;
    if (this.traps <= 0 && this.coinHero()?.enlist?.into !== 'traps') return null;
    return trapPassMarksOf(intent);
  }

  /**
   * そのターンの頭に金貨を換えて増えた数（画面の印が読む）。状態は変えない。
   * @returns {import('./coinExchange.js').GoodsCounts} 換わる先ごとの数の写し（はじめと再開の後は全部 0）
   */
  turnStartGoods() {
    return { ...this.turnGoods };
  }

  /**
   * 金貨を換える控えの英雄が効いていれば、金貨のゲージをその英雄の換わる先（`into`）に換える内部の口（計算は `coinExchange.js`。呼ぶ道は `coinExchange.js` の先頭）。行動の数は変えない。
   * @returns {import('./coinExchange.js').GoodsCounts} 増えた数（換わる先ごと。英雄が効いていなければ全部 0）
   */
  enlistCoins() {
    const into = this.coinHero()?.enlist?.into ?? null;
    if (into === null) return goodsOf(null, 0);
    const { gauge, per } = this.config.muscleConversion;
    const { count, left } = exchangeCoins(this.gauges[gauge], per);
    this.gauges[gauge] = left;
    const added = goodsOf(into, count);
    for (const name of COIN_GOODS) this[name] += added[name];
    return added;
  }

  /**
   * ターンの頭に効く値（常駐の英雄が足す量と、金貨を換える先）を今の札の場所で作る内部の口（`advancePhase` と `takeHeroes` が使う）。状態は変えない。
   * @returns {{ gains: Object<string, number>, into: (string|null) }} `phase.js` に渡す値
   */
  turnStartSource() {
    return { gains: this.heroIncome(), into: this.coinHero()?.enlist?.into ?? null };
  }

  /**
   * 英雄の記録の行に、プレイの中の選び・休み・選べるかを付けた行（選べるかを決めるのは `heroRoster.js` の `playHeroRows`。状態は変えない）。`heroRestOn` が偽なら休みを 0 として答える。
   * @param {readonly import('./heroRecord.js').HeroRecordRow[]} recordRows 英雄の記録の行（`heroStore.js` の `recordedHeroRows()`）
   * @param {number} [slot] 英雄画面を開いた枠の番号（その枠に選べるかで答える。既定は `LEAD_HERO_SLOT`）
   * @returns {import('./heroRoster.js').PlayHeroRow[]} 行（`selected` はどれかの枠で選ばれている英雄、`slot` はその枠の番号）
   */
  heroRows(recordRows, slot = LEAD_HERO_SLOT) {
    return playHeroRows(recordRows, this.heroes, this.heroRoster, this.heroRestOn, slot, this.config);
  }

  /**
   * 英雄を替えてよいか（ステージに入ってから、地図で道を選ぶまで真）。状態は変えない。
   * @returns {boolean} 替えてよければ `true`
   */
  canChangeHero() {
    return this.heroRoster.open;
  }

  /**
   * その枠を空にしてよいか（英雄画面の「外す」ボタンを出すかを決める。答えは `heroRoster.js` の `canClearSlot` で、呼び出しだけ。替えてよいか `canChangeHero` は別に見る。英雄画面は替えてよいときだけ開く）。状態は変えない。
   * @param {number} slot 英雄の枠の番号
   * @returns {boolean} 空にしてよければ `true`（1つ目の枠・空の枠・使えない枠は `false`）
   */
  canClearHero(slot) {
    return canClearSlot(this.heroes, slot, this.heroSlotCount());
  }

  /**
   * 休みに入って替わった英雄（画面の「〜は休み」用。枠ごと）。状態は変えない。
   * @param {number} slot 英雄の枠の番号
   * @returns {{ name: string, rest: number }|null} 名前と残りの休み。いない・DEBUG で休みを効かせていない・休みが残っていなければ `null`
   */
  benchedHero(slot) {
    const id = this.heroRoster.benched[slot] ?? null;
    if (id === null || !this.heroRestOn) return null;
    const rest = this.heroRoster.rests[id] ?? 0;
    if (rest < 1) return null;
    return { name: heroSpecOf(this.config, id).name, rest };
  }

  /**
   * 次のステージの枠ごとの英雄を決めて替える（今の英雄が選べなければ1つ目の枠は初めの英雄、2つ目の枠は空。休みで替わった枠だけ `benched` に入る）。`open` のときだけ。
   * 呼ぶのは1ステージに1回だけ、英雄の記録を書いた後・中断データの保存の前（2回呼ぶと `benched` が消える）。決め方は `heroRoster.js` の `nextStageHeroes`。
   * @param {readonly import('./heroRecord.js').HeroRecordRow[]} recordRows 英雄の記録の行（`heroStore.js` の `recordedHeroRows()`）
   * @returns {void}
   */
  settleHero(recordRows) {
    if (!this.heroRoster.open) return;
    const next = nextStageHeroes(this.heroRows(recordRows), this.heroes, this.config);
    this.takeHeroes(next.picks, next.benched);
  }

  /**
   * 地図の画面で1つの枠の英雄を替える・空にする。`open` で、`heroRoster.js` の `pickForSlot` が替えてよいとしたときだけ替えて `true`（その枠の `benched` は `null` になる）。ほかは何もせず `false`。乱数は呼ばない。
   * @param {number} slot 替える枠の番号
   * @param {string|null} id 替える英雄の識別子。`null` なら枠を空にする
   * @param {readonly import('./heroRecord.js').HeroRecordRow[]} recordRows 英雄の記録の行（`heroStore.js` の `recordedHeroRows()`）
   * @returns {boolean} 替えたら `true`
   */
  changeHero(slot, id, recordRows) {
    if (!this.heroRoster.open) return false;
    const picked = pickForSlot(this.heroRows(recordRows, slot), this.heroes, this.heroRoster, slot, id, this.heroSlotCount());
    if (picked === null) return false;
    this.takeHeroes(picked.picks, picked.benched);
    return true;
  }

  /**
   * 枠ごとの英雄を入れ替える内部の口（`settleHero`・`changeHero` だけが呼ぶ）。ターンの頭から札・行動が動いていない間だけ呼ぶ（`open` の間）。
   * 順は、替える前の `turnStartSource`（金貨の前）→ `switchHeroes`（替える）→ `fitExtraHeroJokers`（2人目の札の出し入れ）→ 替えた後の `turnStartSource`（金貨の後）で差を取る。
   * ターンの頭の金貨・行動回数は、その前後の差（`phase.js` の `phaseStartShift`、基準は `turnStartGauges`）だけ `gauges`・`actionsMax`・`actionsLeft` と換わる先ごとの数（`coinExchange.js` の `COIN_GOODS`）に足す（換わる先の数は下限 0。DEBUG で敵を替えて弓兵・罠が消えた後の替えに備える）。替えた後の弓兵・罠は全部ターンの頭に換えた分なので、`turnGoods` にも入れる。
   * どちらの枠を替えても行動のゲージのブロックの数（`turnBaseActions`）は変えない。差は「替える前の英雄たち」と「替えた後の英雄たち」の金貨の差なので、何度替えても「はじめからその英雄たちでターンが始まったとき」と同じになる（2つ目の枠の札が列から取り除かれて金貨がなくなるときも、札を出し入れした後の `heroIncome` で差を取る）。常時の行動の足し分は前後で同じなので差に入らない。乱数は呼ばない。
   * 替えた後の `heroIncome` は、このターンの頭に足した量（`turnIncome`）としても覚える。
   * @param {({ id: string, level: number }|null)[]} picks 枠ごとの新しい英雄の識別子とレベル（空の枠は `null`）
   * @param {(string|null)[]} benched 枠ごとの休みで替わった英雄の識別子（なければ `null`）
   * @returns {void}
   */
  takeHeroes(picks, benched) {
    const before = this.turnStartSource();
    const switched = switchHeroes(this.heroRoster, this.heroes, picks, benched, this.config);
    this.heroRoster = switched.roster;
    this.heroes = switched.heroes;
    this.fitExtraHeroJokers();
    const after = this.turnStartSource();
    this.turnIncome = after.gains;
    const shift = phaseStartShift(this.turnStartGauges, this.config, before, after);
    for (const gauge of Object.keys(shift.gauges)) {
      this.gauges[gauge] = (this.gauges[gauge] ?? 0) + shift.gauges[gauge];
    }
    this.actionsMax += shift.actions;
    this.actionsLeft += shift.actions;
    for (const name of COIN_GOODS) this[name] = Math.max(0, this[name] + shift.enlisted[name]);
    this.turnGoods = Object.fromEntries(COIN_GOODS.map((name) => [name, this[name]]));
  }

  /**
   * 2つ目の枠の札を、今の枠の英雄に合わせて場に出し入れする（札の枚数は `upgradeBoosts.js` の `jokerCountsOf`、札は `piles.js` の `jokerCardsOf`、出し入れと入れる位置は `jokerDeck.js` の `fitSlotJokers`。呼び出しだけ。乱数は呼ばない）。
   * 呼ぶのは `takeHeroes`・`clearExtraHeroes` だけ。
   * @returns {void}
   */
  fitExtraHeroJokers() {
    const counts = jokerCountsOf(this.config, this.upgrades, this.heroes);
    this.jokerState = fitSlotJokers(this, this.jokerState, SECOND_HERO_SLOT, jokerCardsOf(this.config, SECOND_HERO_SLOT, counts[SECOND_HERO_SLOT]), this.seed, this.stageNumber, this.config);
  }

  /**
   * 1つ目の枠のほかの英雄を空にし、2人目の札を取り除く（効き方 `heroSlot` の外す＝DEBUG の「すべて外す」だけが呼ぶ）。金貨・行動回数の差は足さない（段取り中で、ターンの頭の計算を戻さない）。
   * @returns {void}
   */
  clearExtraHeroes() {
    const cleared = withoutExtraHeroes(this.heroRoster, this.heroes, this.config);
    this.heroRoster = cleared.roster;
    this.heroes = cleared.heroes;
    this.fitExtraHeroJokers();
  }

  /**
   * 列に常駐する英雄の、城の弓兵。状態は変えない（画面・攻防はこれを読むだけ。剣の量は `heroes.js` の `heroArcherOf` が求める）。
   * @returns {import('./heroes.js').HeroArcher|null} 城の弓兵。いなければ `null`
   */
  castleArcher() {
    return heroArcherOf(this.heroes, this.jokerPlacesBySlot(), this.config);
  }

  /**
   * 城の結界（列に常駐する英雄の結界と城のシールドを合わせた1つ）。状態は変えない（画面・攻防・演出はこれを読むだけ。合わせた量は `upgradeBoosts.js` の `castleBarrierOf` が求める。英雄の結界の量は `heroes.js` の `heroBarrierOf`）。
   * @returns {import('./upgradeBoosts.js').CastleBarrier|null} 城の結界。なければ `null`
   */
  castleBarrier() {
    return castleBarrierOf(this.config, this.upgrades, heroBarrierOf(this.heroes, this.jokerPlacesBySlot(), this.config));
  }

  /**
   * 城が一度だけ倒れないの攻防の入力。状態は変えない（求めるのは `upgradeBoosts.js` の `castleEndureOf`。使った後・効き目なしは `null`）。
   * @returns {{ percent: number }|null} 残る HP の百分率。使った後・なければ `null`
   */
  castleEndure() {
    return castleEndureOf(this.config, this.upgrades, this.endureUsed);
  }

  /**
   * この戦闘で敵の妨害を防げる残りの回数。状態は変えない（求めるのは `ailmentGuard.js` の `ailmentGuardsLeftOf`）。ボス戦でも残りを返す（盤面の印が読む。妨害の判定は `ailmentGuard` の値を使う）。
   * @returns {number} 残りの回数（0 以上）
   */
  ailmentGuardsLeft() {
    return ailmentGuardsLeftOf(ailmentGuardLimitOf(this.config, this.upgrades), this.ailmentGuardsUsed);
  }

  /**
   * 今の敵の妨害を防ぐ判定の元の値。状態は変えない（作るのは `ailmentGuard.js` の `ailmentGuardOf`）。妨害を防ぐ判定はこの値を `guardsAilment` に渡す（ボスの技のどれを防ぐかは `guardsAilment` が決める）。
   * @returns {import('./ailmentGuard.js').AilmentGuard} この戦闘の残りの回数と、敵がボスかの組
   */
  ailmentGuard() {
    const boss = isBossSpec(enemySpecOf(this.config, this.enemy.typeId));
    return ailmentGuardOf(ailmentGuardLimitOf(this.config, this.upgrades), this.ailmentGuardsUsed, boss);
  }

  /**
   * 列に常駐する英雄が攻防で城を直す量。状態は変えない（量は `heroes.js` の `heroMendOf` が求める）。
   * @returns {import('./heroes.js').HeroMend|null} 城を直す量。なければ `null`
   */
  castleMend() {
    return heroMendOf(this.heroes, this.jokerPlacesBySlot(), this.config);
  }

  /**
   * 列のカードをすべて放つ本体（条件は呼ぶ側が確かめる）。`spendAction` が偽なら行動を使わない（ほかは自分で放つのと同じ）。
   * `toEnemy` が真（魅了）なら、`recordRelease`・`addRelease`（戦闘の記録・最長の束）を呼ばず、ゲージ・`elites` に足さない。放つ計算・精鋭の抽選（乱数）・補正・捨て札・山札の補充（乱数）は同じ道で、敵についた兵（`charmedTroopsOf`）を結果の `charmed` に入れる。偽なら結果に `charmed` のキーは付かない（今と同じ）。
   * 順は、英雄の数え（`releaseSlotHeroes`。枠ごとに放つたびに数え、同じ枠の札が何枚あっても1回分（`heroCardIndexOf`）で、ここで強さを数え直さない。効き目の付け替え（重なったときの上下の比べも）・守り・先制・返し・束だけを強くする2つ（`rally`・`enhance`。その束の計算だけに使い、状態に入れない）も。本人の金貨（`mints`・兵になる分の `turnedMints`）も、つないだ札の量（`linkGains`）も。魅了では兵だけ。先制は補正（石像）の前に決まるので、騎兵の兵が消えても起きる）→ 放つ計算（`computeRelease`。`enhance` の札ごとの足し分は `releaseBoostOf` に渡し、つないだ札の量 `linkGains` は札の入った区切りの合計に足す）→ 付け替え（`reshapeRelease`。付け替えがなければ放つ計算のまま。増えた後の量に上乗せがかかる。兵になる本人の金貨（`turnedMints`）はここで区切りとして足され、この後の精鋭の抽選・補正・行き先の変え方・結果の `gains` にほかの区切りと同じく入る）→ つないだ札の量を別の区切りに取り出す（`release.js` の `detachLinks`。付け替えと上乗せが済んだ区切りから分けるので、合計は変わらない）→ 残った金貨に控えの英雄を効かせる（`releaseMuster.js` の `applyCoinHero`。英雄は列から札を取り出す前に効いている控えの英雄（`coinHero()`）で、魅了では効かせない。`muster` は2つのゲージの兵に分けて追加の兵を足し（分けた兵はふつうの区切り・part になる）、`enlist` は金貨の入った束に金貨を足す（本人の金貨と同じく `mints` に入る））→ 精鋭の抽選（`rally` は `eliteStatusOf` に渡して、その束だけ確率を上げる。同じ値と区切りを `releaseEffectsOf` に渡して、効き目の玉に束に効いた所を付け、区切りのある玉はゲージと量をそろえる。`releaseSequenceOf` にはこの後の玉の並びを渡す）→ 補正（石像・残り火で英雄も消える）→ 兵の行き先の変え方（`releaseConvert.js` の `convertRelease`。変え方は列から札を取り出す前の控えの英雄で決まり（`heroConvertsOf`）、魅了では空。精鋭の抽選と補正は元のゲージの兵として済んでいる）→ 記録（石像・残り火で兵が全員消えた区切りを除く。`countedSegmentsOf`）→ ゲージ・`elites`・陣地の英雄（`heroTroops`。値は `campHeroesOf`）→ 金貨のままの本人の金貨（`applyCoinHero` が返した `mints` を `mintGainsOf` で足し合わせてゲージへ足すだけ。石像・残り火の補正・結果の `gains`・精鋭・陣地の英雄に入らず、魅了では出ない）→ 金貨を換える英雄が効いていれば金貨のゲージを換える（`enlistCoins`。魅了では換えない）→ 放った札の行き先（`heroAfter.js` の `sendReleasedCards`。魅了でなければジョーカーは全部 `waitingJokers` の後ろへ足し（補充の前なので、その放つでの補充には入らない。行き先は攻防の後に `settleWaitingJokers` で決める）、ほかは捨て札へ。乱数は呼ばない）・行動 → 山札の作り直しとジョーカーが山札へ戻る抽選（`refillDecks`）。放つ計算には枠ごとのつなぐスート（`linkSuits()`。`heroLinkSuitsOf`）を渡す（区切りを組み立てるのは `release.js` の `runsOf`。`computeRelease` などが使う）。
   * 精鋭の抽選の後に `adjustRelease` を呼び、石像がある間は放った兵が消え、残り火のある持ち場では火の数まで兵が燃える（消えた分はゲージ・`elites` に足さない）。結果の `gains`・`segments`・`allSuits`・`elites` は消える前の放った量のまま、消えた量は `vanished` に出し（消えなければ `null`）、兵が燃えたときは燃えた後の火の数を `embersLeft` に出す（ほかは `null`）。
   * 行き先が変わった分は、ゲージ・`elites` には `convertRelease` の値を足し、結果では `segments`・`allSuits` の `converted` にだけ出る（`gains`・`elites`・`vanished` は変える前のまま）。
   * @param {number} c 列の番号
   * @param {boolean} spendAction 行動を 1 使うか
   * @param {boolean} [toEnemy] 魅了か（放った兵が敵につく。既定は偽）
   * @param {boolean} [byPlayer] 自分で放ったか（真を渡すのは `release` と `releaseAll` だけ。総攻撃の2列目からは `spendAction` が偽なので、`spendAction` では見分けない。真のとき、陣地に出た兵の持ち場を `releasedGauges` に足す。既定は偽）
   * @returns {import('./planningResults.js').ReleaseResult} 結果（`actionsLeft` は操作後の値。`toEnemy` が真のときだけ `charmed` を持つ。`waiting` は待たせたジョーカー（なければ空））
   */
  releaseColumn(c, spendAction, toEnemy = false, byPlayer = false) {
    // 兵の行き先と金貨の分け方は放つ瞬間の控えで決まる（魅了では変わらない）
    const converts = toEnemy ? [] : heroConvertsOf(this.heroes, this.jokerPlacesBySlot(), this.config);
    const coinHero = toEnemy ? null : this.coinHero();
    const cards = this.columns[c].splice(0);
    this.jokerState = jokerAfterLeaving(this.jokerState, cards);
    // 待つ札に添える英雄の値は、英雄の数えで更新する前の、放った時の値
    const jokerHeroes = cards.map((card) => this.jokerHero(card));
    // 英雄は放つたびに数える（強さを数え直さない。乱数は呼ばない）。付け替え（混ぜて放つ型 `mix`）は放つ計算の後に掛ける。`rally`・`enhance` はこの束の計算にだけ渡す
    const appeared = releaseSlotHeroes(this.heroes, cards, this.config, toEnemy);
    this.heroes = appeared.heroes;
    if (appeared.guard) this.heroGuard = appeared.guard;
    if (appeared.firstStrike) this.heroFirstStrike = appeared.firstStrike;
    if (appeared.riposte) this.heroRiposte = appeared.riposte;
    const boost = releaseBoostOf(this.config, this.upgrades, appeared.enhance);
    const reshaped = reshapeRelease(
      computeRelease(cards, this.config, boost, this.linkSuits(), appeared.linkGains),
      appeared.reshape,
      this.config,
      appeared.turnedMints,
    );
    // 取り出しの後に残った金貨に、控えの英雄を効かせる（抽選の前なので、兵に分けた場合の兵もふつうの区切りになる）
    const { calc, mints, hired, bonus } = applyCoinHero(detachLinks(reshaped), coinHero, appeared.mints, this.config);
    const { gains } = calc;
    // 精鋭の抽選は、放つ量が決まった後・山札の補充の前（確率 0 のゲージは乱数を呼ばない）
    const eliteStatus = eliteStatusOf(this.config, this.upgrades, appeared.rally);
    const elites = drawElites(calc, eliteStatus, this.random);
    // 抽選の後に、敵の仕組みで補正する（石像・残り火で放った兵が消える。乱数は呼ばない）
    const kept = adjustRelease(this, calc, elites, appeared.troops);
    // 陣地へ足す英雄の値（求めるのは `heroes.js` の `campHeroesOf`。ここは入れるだけ）
    const camp = campHeroesOf(appeared.troops, kept.heroes, kept.vanished?.heroes ?? null);
    // 控えの英雄が兵の行き先を変える（`converts` が空なら受けた値のまま）
    const { segments, allSuits, gains: campGains, draw } = convertRelease(calc, kept, converts);
    let enlisted = goodsOf(null, 0);
    if (!toEnemy) {
      // 記録は補正の後（数える区切りを選ぶのは battleRecord.js。石像・残り火で兵が全員消えた区切りは数えない）
      const counted = countedSegmentsOf(segments, kept.vanished);
      this.battleRecord = recordRelease(this.battleRecord, counted);
      this.stats = addRelease(this.stats, counted);
      for (const gauge of Object.keys(campGains)) {
        this.gauges[gauge] = (this.gauges[gauge] ?? 0) + campGains[gauge] + (draw.extra[gauge] ?? 0);
      }
      for (const gauge of Object.keys(camp.gains)) {
        this.gauges[gauge] = (this.gauges[gauge] ?? 0) + camp.gains[gauge];
      }
      const mintGains = mintGainsOf(mints);
      for (const gauge of Object.keys(mintGains)) {
        this.gauges[gauge] = (this.gauges[gauge] ?? 0) + mintGains[gauge];
      }
      this.elites = addElites(addElites(this.elites, draw), camp.elites);
      this.heroTroops = this.heroTroops.concat(camp.troops);
      if (byPlayer) this.releasedGauges = releasedGaugesAfter(this.releasedGauges, campGains, camp.gains);
      enlisted = this.enlistCoins();
    }
    Object.assign(this.enemy, kept.enemy);
    const waitingIndexes = sendReleasedCards(cards, this.discard, toEnemy);
    this.waitingJokers.push(...waitingIndexes.map((i) => cards[i]));
    if (spendAction) this.actionsLeft -= 1;
    const refills = this.refillDecks();
    // 玉の並びは、区切りにそろえた後の効き目の玉で作る
    const effects = releaseEffectsOf(appeared.effects, appeared.rally, appeared.enhance, segments, eliteStatus, hired, bonus);
    const result = {
      type: 'release',
      columnIndex: c,
      cards,
      segments,
      gains,
      allSuits,
      elites,
      vanished: kept.vanished,
      embersLeft: embersLeftOf(this.enemy.embers ?? null, kept.vanished),
      heroes: camp.results,
      effects,
      sequence: releaseSequenceOf(cards, segments, appeared.troops, effects),
      waiting: waitingIndexes.map((i) => ({ cardIndex: i, hero: jokerHeroes[i] })),
      actionsLeft: this.actionsLeft,
      refills,
      enlisted,
    };
    if (toEnemy) result.charmed = charmedTroopsOf(kept, this.config);
    return result;
  }

  /**
   * 待っている札の行き先を決めて動かす内部の口（`jokerReturn.js` の `settleWaiting`）。`waitingJokers` を空にし、控えに戻った札を放った順に `handOrder` の後ろへ足し、すぐ戻るジョーカーを使ったときだけ `jokerReturnsUsed` に 1 を足す。
   * 呼ぶのは `advancePhase`（先頭。常駐の英雄の金貨を決める前）と `beginUpgradeChoice` だけ。どちらも中断データの保存の前。決着した攻防の後は呼ばれない。
   * @returns {import('./jokerReturn.js').WaitingMove[]} 待っていた札の行き先（放った順）
   */
  settleWaitingJokers() {
    const left = returnsLeftOf(jokerReturnLimitOf(this.config, this.upgrades), this.jokerReturnsUsed);
    const { moves, usedReturn } = settleWaiting(this.waitingJokers, this.hand, this.discard, this.heroes, this.config, left, this.random);
    this.waitingJokers = [];
    // 控えに戻った札は、放った順に置いた扱いにする
    this.handOrder = handOrderAfter(this.handOrder, moves.filter((move) => move.slotIndex !== null).map((move) => move.card.id));
    if (usedReturn) this.jokerReturnsUsed += 1;
    return moves;
  }

  /**
   * 攻防を計算し、城の HP と減った最大 HP・敵の HP と段階を更新する。条件を満たさなければ何もしない。
   * 決着（`battleOutcomeOf` で決める。城が落ちたら負け、最後の ACT のボスを倒したらクリア）しなければ段階は 'result'、決着したら 'over' になる（敵を倒しただけなら 'result'。クリアでは3択を始められない）。
   * 攻防を計算した直後に英雄の守り `heroGuard`・先制 `heroFirstStrike`・返し `heroRiposte` を `null` に戻し、自分で放った持ち場 `releasedGauges` を空に戻す（守り・先制・返し・放った持ち場はその回の攻防だけ）。
   * `calc.endured` が真なら `endureUsed` を真にする（残った攻防は、同じ攻防の後の被害でまた 0 にならなければ `calc.outcome` が null で、負けでは決着しない。決着は前の行のとおり `battleOutcomeOf` が決める）。
   * この攻防で防いだ敵の妨害の数（`resolveEnemyBattle` の `ailmentGuarded` の長さ）を `ailmentGuardsUsed` に足す。
   * 弓兵の人数 `bowmen` は攻防の後の値 `calc.bowmen`、罠の数 `traps` は `calc.traps` にする。
   * 敵は入れ替えない（入れ替わりは次のフェーズの頭）。行動の `burn` があれば列の札を燃やして捨て札へ移す（ここでは空の山札を補充しない。補充は次のターンの頭の `advancePhase`）。
   * 攻防の計算と攻防の後の敵の状態（亡者の兵・持ち越す防御の溜め・攻城兵器・石像・親子の HP・残り火が付くなど）は `enemyBattle.js` の `resolveEnemyBattle` に任せ、返った値を城・敵の状態に入れる。
   * 最大の一撃の記録（`tallyBattle`）に渡す剣の量は、敵に当たりに行けた剣の量 `calc.strikingAttack`（受け止めで倒れた剣・空振りの剣を除く。ふつうの敵では放った剣の量と同じ。城の弓兵（`castleArcher`）の矢と弓兵（`castleBowmen`）の矢を含める）。先制の攻防では、当たりが受け止めの前なので受け止めで倒れる剣も含む（空振りの剣は除く）。
   * 敵を倒したときは、戦闘の記録からその敵の点を求めて結果の記録に足し（3択の段階の保存より前。乱数は呼ばない）、結果の `defeat.score` に載せる。負けた敵の分は入らない（城が落ちた攻防では足さない）。
   * 敵の HP が 0 でも次の形態へ変身するとき（`enemyForm.js` の `nextFormOf`）は、倒した扱いにしない（点・倒した数・倒した敵の並び・`defeat`・決着はなく、段階は 'result'。総ターン数・最大の一撃・戦闘の記録はふつうに足し、結果の `transform` に次の形態を入れる）。
   * 最後に、強さが次の姿に届いた英雄の姿を決める（`heroChange.js` の `settleHeroForms`。どの決着でも決まり、結果の `heroChanges` に載せる。待っている札は動かさない）。
   * @returns {BattleResult|null} 結果。攻防に入れなければ `null`
   */
  resolveBattle() {
    if (!this.canResolveBattle()) return null;
    const enemyAction = this.enemy.intent;
    const spec = enemySpecOf(this.config, this.enemy.typeId);
    const { calc, enemy, ailmentGuarded, countUps, emberLight } = resolveEnemyBattle(this);
    this.ailmentGuardsUsed += ailmentGuarded.length;
    this.releasedGauges = []; // 自分で放った持ち場はその回の攻防だけ（計算が読んだ後に空にする）
    this.heroGuard = null; // 英雄の守りはその回の攻防だけ
    this.heroFirstStrike = null; // 先制はその回の攻防だけ
    this.heroRiposte = null; // 返しはその回の攻防だけ
    this.castle.hp = calc.castleHp;
    this.castle.lostMaxHp = calc.castleLostMaxHp;
    if (calc.endured) this.endureUsed = true;
    this.bowmen = calc.bowmen;
    this.traps = calc.traps;
    Object.assign(this.enemy, enemy);
    const nextForm = nextFormOf(this.config, this.enemy, calc.outcome);
    const defeated = calc.enemyDefeated && nextForm === null; // 変身する攻防は倒した扱いにしない
    this.stats = tallyBattle(this.stats, calc.events, calc.strikingAttack, nextForm === null);
    this.battleRecord = recordBattle(this.battleRecord, calc.events);
    let defeat = null;
    if (defeated) {
      const breakdown = scoreDefeat(this.config, {
        stageNumber: this.stageNumber,
        boss: isBossSpec(spec),
        star: spec.star ?? null,
        record: this.battleRecord,
      });
      this.stats = addDefeat(this.stats, breakdown, { typeId: this.enemy.typeId, stageNumber: this.stageNumber });
      defeat = {
        enemyName: this.enemy.name,
        score: { items: breakdown.items.map((item) => ({ ...item })), total: breakdown.total, after: this.stats.score },
      };
    }
    applyBurns(this.columns, this.discard, calc.burned);
    this.jokerState = jokerAfterLeaving(
      this.jokerState,
      calc.burned.map((burn) => burn.card),
    );
    const outcome = battleOutcomeOf(calc.outcome, defeated, this.actPlace());
    if (outcome === null) {
      this.stage = 'result';
    } else {
      this.stage = 'over';
      this.outcome = outcome;
    }
    const settled = settleHeroForms(this.heroes, this.waitingJokers, this.config);
    this.heroes = settled.heroes;
    return {
      type: 'battle',
      enemyAction: { ...enemyAction },
      events: calc.events,
      castleHp: calc.castleHp,
      castleLostMaxHp: calc.castleLostMaxHp,
      enemyHp: calc.enemyHp,
      bowmen: calc.bowmen,
      traps: calc.traps,
      outcome,
      defeat,
      transform: nextForm === null ? null : {
        typeId: nextForm,
        name: enemySpecOf(this.config, nextForm).name,
        learned: learnedRowsOf(learnedPowersOf(enemySpecOf(this.config, nextForm), this.enemy.study ?? null)),
      },
      stolenActions: enemy.stolenActions,
      ailmentGuarded: ailmentGuarded.slice(),
      line: saidLineOf(this.enemy.lines ?? null),
      countUps: countUps.slice(),
      embers: emberLight ? { ...emberLight } : null,
      heroChanges: settled.changes,
      heroChangeShown: outcome !== 'lose',
    };
  }

  /**
   * 3択を始める（敵を倒した直後の `'result'` から）。候補を引いて段階を `'choosing'` にする。条件を満たさなければ何もしない。
   * 引く表の種類は、倒したステージの行（ステージの表の `offer_kind`）が決める（種類を決めるのは `upgradeOffer.js` の `defeatOfferKind` で、ここでは数え直さない）。最後の ACT のボスは決着（段階 `'over'`）になり、ここへ来ない。待っているジョーカーの行き先を決める（`settleWaitingJokers`）。順は 行き先を決める → 勝利後の回復 → 3択の抽選（どれも3択の段階の保存の前）。勝利後の回復（`upgradeBoosts.js` の `victoryHealOf`）は3択を引く前・保存の前に城の HP へ足す（修理の札の前後の値は回復の後の HP から出る。再開しても重ならない）。
   * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} [heroRaises] 英雄ごとの、もらったら記録がどう変わるか（`heroRecord.js` の `heroRaisesOf` の値。シーンが3択を始める時点の記録から作って渡す。渡さなければ英雄はもらえない）
   * @returns {import('./upgradeOffer.js').UpgradeOffer|null} 候補の写し（行き先 `'stage'`）。始められなければ `null`
   */
  beginUpgradeChoice(heroRaises = {}) {
    if (!this.canBeginUpgradeChoice()) return null;
    this.battleActionBonus = 0;
    this.settleWaitingJokers();
    this.castle.hp += victoryHealOf(this.config, this.upgrades, this.castle);
    this.offerUpgrades(defeatOfferKind(this.config, this.stageNumber), 'stage', heroRaises);
    return {
      kind: this.upgradeOffer.kind,
      heroGift: this.upgradeOffer.heroGift ? { ...this.upgradeOffer.heroGift } : null,
      choices: this.upgradeOffer.choices.map((c) => ({ ...c })),
      next: this.upgradeOffer.next,
    };
  }

  /**
   * 3択の候補を引いて段階を `'choosing'` にする（条件は呼ぶ側が確かめる。抽選は `upgradeOffer.js` の `drawUpgradeOffer` に任せ、ここは呼ぶだけ）。
   * @param {string} kind 表の種類（設定 `upgradeOffers` のキー。`'normal'`＝通常の3択、`'actBuff'`＝ACT バフ）
   * @param {'stage'|'planning'} next 選んだ後の行き先（`'stage'` は次のステージ、`'planning'` は今の段取りへ戻る）
   * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} [heroRaises] 英雄ごとの、もらったら記録がどう変わるか（`heroRecord.js` の `heroRaisesOf` の値。シーンが3択を始める時点の記録から作って渡す。渡さなければ英雄はもらえない）
   * @returns {void}
   */
  offerUpgrades(kind, next, heroRaises = {}) {
    this.upgradeOffer = drawUpgradeOffer(this.config, kind, next, this.actPlace(), this.upgrades, heroRaises, this.random);
    this.stage = 'choosing';
  }

  /**
   * 3択の札の並び（上から。強化の番号・修理の札 `'repair'`）。値は `chooseUpgrade` にそのまま渡す。3択の段階でなければ空の配列（問い合わせ。状態は変えない。並びを決めるのは `upgradeOffer.js` の `offerCardsOf`）。
   * @returns {Array<number|'repair'>} 札の並び
   */
  offerCards() {
    if (!this.isChoosingUpgrade() || !this.upgradeOffer) return [];
    return offerCardsOf(this.config, this.upgradeOffer);
  }

  /**
   * 3択で城の修理の札が出ているか（3択の段階で候補があり、その表が修理の札を出す。状態は変えない。出すかを決めるのは `upgradeOffer.js` の `offerHasRepair`）。
   * @returns {boolean} 出ていれば true
   */
  offersRepair() {
    return this.isChoosingUpgrade() && this.upgradeOffer !== null && offerHasRepair(this.config, this.upgradeOffer);
  }

  /**
   * 3択を選ぶ。強化なら取り、`'repair'` なら城を修理する。行き先が `'stage'` なら次のステージへ進み、`'planning'` なら段取りへ戻る。
   * もらう英雄の記録はここでは触れない（シーンが `upgradeOffer.heroGift` を見て `heroStore.js` で書く）。次のステージへ進むときは `advancePhase` が休みを数えるが、英雄はここでは替えない（シーンが記録を書いた後に `settleHero` を呼ぶ）。
   * @param {number|'repair'} choice 候補の番号（0 から）・`'repair'`（値は `offerCards()` の並びのもの）
   * @returns {UpgradeChoiceResult|null} 結果。3択の段階でない・番号が範囲外・修理の札が出ていない表で `'repair'` なら `null`（状態は変えない）
   */
  chooseUpgrade(choice) {
    if (!this.isChoosingUpgrade() || !this.upgradeOffer) return null;
    const { choices, next } = this.upgradeOffer;
    let picked = null;
    let repaired = 0;
    if (choice === 'repair') {
      if (!this.offersRepair()) return null;
      repaired = this.castleRepairAmount();
    } else if (Number.isInteger(choice) && choice >= 0 && choice < choices.length) {
      picked = { ...choices[choice] };
    } else {
      return null;
    }
    if (picked) takeUpgrade(this, picked.id, picked.value);
    else {
      const fixed = repairCastle(this.castle, repaired);
      this.castle.hp = fixed.hp;
      this.castle.lostMaxHp = fixed.lostMaxHp;
    }
    this.upgradeOffer = null;
    let nextPhase = null;
    if (next === 'stage') {
      this.stage = 'result';
      nextPhase = this.advancePhase();
    } else {
      this.stage = 'planning';
    }
    return { type: 'upgrade', picked, repaired, nextPhase };
  }

  /**
   * 次のフェーズを始める（ゲージの戻し・ターンの頭の常駐の英雄の金貨・自動兵士・力こぶの換算・行動回数・倒した敵の入れ替わり・敵の予告）。条件を満たさなければ何もしない。
   * 倒した敵（HP 0）は次のステージの敵（HP 最大）に入れ替わる（次の形態を持つ敵は、同じステージのまま次の形態に替わる）。城の HP には触れない。山札・列・捨て札は、空の山札の補充・魅了の印の列を放つ・待っているジョーカーの行き先（どれも `advancePhase`）でだけ変わる。
   * @returns {NextPhaseResult|null} 結果。進めなければ `null`
   */
  startNextPhase() {
    if (!this.canStartNextPhase()) return null;
    return this.advancePhase();
  }

  /**
   * 次のフェーズを始める本体（条件は呼ぶ側が確かめる。`startNextPhase`・`chooseUpgrade` から呼ぶ）。倒したボスの経験値 `heroExpGain` を `null` に戻す（戻すのはここだけ）。ゲージの戻しの後に自動兵士の量を足し、予告を決めた後に強化の行動（この戦闘の間の足し分・発動の抽選。率 0 では乱数を呼ばない）を行動回数へ足す。
   * 行動の数は `start.actions` + 常時の行動の足し分（`steadyActions`。足すのはここの1か所） + 「この戦闘の間」の足し分 + アクションポイントの発動分（金貨の換算の分とは別に数える）から、盗まれた数 `enemy.stolenActions`（`actionsAfterTheft`。下限 0）を引いた数で、引いたら `enemy.stolenActions` を 0 に戻す（敵が入れ替わっても残らない）。発動の抽選は発動率が 0 より大きいときだけプレイ用の乱数を1回呼ぶ。発動は保存より前に決まるので、再開しても同じ行動の数になる。
   * 敵を倒した後のフェーズでは、3択で強化を選んだ後（`chooseUpgrade` の道だけ）に、次のステージへの入れ替えもここで（予告の前に）行い、英雄の休みを数える（`heroRoster.js` の `rosterAfterStage`。数えるのはここだけ。戦った英雄は今の枠ごとの英雄 `heroes`）。計算の前のゲージは `turnStartGauges` に写す。
   * 次の形態へ変身するとき（`enemyForm.js` の `nextFormOf`）は、ステージの入れ替えの代わりに `takeNextForm` で敵を替えて戦闘のターンを 1 に戻す（英雄の休みは数えない。`enemyChanged` は真。ほかの順はふつうの次のターンと同じ）。
   * 順は 待っているジョーカーの行き先を決める（`settleWaitingJokers`。控えに戻った札は、次の常駐の英雄の問い合わせで控えにあると数える） → 空の山札の補充（`refillDecks`。敵の種類は問わない。攻防で札が燃えると、空の山札のスートの札が捨て札に入ったまま残るので、ここで戻す。補充するものがなければ乱数を呼ばない） → 戻し → 常駐の英雄の金貨（`heroIncome`。ターンの頭に、型の場所（商人は列）にジョーカーがあるかで決め、`computePhaseStart` の `gains` として換算の前に足す。足した量は `turnIncome` に覚える） → 金貨の換算（金貨を換える英雄が効いていれば、行動回数の代わりに弓兵の人数か罠の数になる） → 自動兵士 → 敵の入れ替え → 換えた弓兵・罠を足す（入れ替えで前の戦闘の弓兵・罠だけが消える。数は `turnGoods` に覚える） → `turnStartTroops` → `charmMarked`（前の予告の魅了する印の列を放って兵を敵につける。敵が入れ替わったターンは前の予告が null なので何もしない）→ `planIntent`（予告の量は敵についた兵から決まる）→ 強化の行動。
   * 保存は呼ぶ側が `advancePhase` の後に行うので、空の山札の補充と魅了は保存の前に済み、再開でもう一度は起きない。
   * `turnBaseActions`（このターンの基本の行動回数）は `config.baseActions` + 常時の行動の足し分で、計算して入れるのはここだけ（再開のときは中断データが保存した値に戻す）。
   * ゲージの戻し・精鋭を空にする・自動兵士を足す・敵の入れ替えの後、予告を決める前に、`enemyCamp.js` の `turnStartTroops` を呼び、敵の仕組みが陣地へ戻す兵（解けた石像）をゲージと精鋭に足し、残り火で燃える自動兵士をゲージから引く（負の数で返る。敵が入れ替わったターンは新しい敵に火がないので燃えない。石像も残り火もなければ何も変わらない）。
   * @returns {NextPhaseResult} 結果
   */
  advancePhase() {
    const settledJokers = this.settleWaitingJokers(); // 常駐の英雄の金貨より先に、待つ札の行き先を決める
    this.refillDecks(); // 攻防で燃えた札を、空の山札へ戻す（なければ何もしない）
    const source = this.turnStartSource();
    const heroIncome = source.gains;
    this.turnIncome = heroIncome; // 後の魅了で札が列から消えても、足した量を見せられるように覚える
    this.turnStartGauges = { ...this.gauges };
    const start = computePhaseStart(this.gauges, this.config, heroIncome, source.into);
    this.phase += 1;
    this.gauges = start.gauges;
    this.elites = createEliteState(this.config);
    this.heroTroops = []; // 陣地の英雄も精鋭と一緒に空に戻る
    this.heroGuard = null; // 攻防を経ずに進んだときの守りの持ち越しを防ぐ
    this.heroFirstStrike = null; // 攻防を経ずに進んだときの先制の持ち越しを防ぐ
    this.heroRiposte = null; // 攻防を経ずに進んだときの返しの持ち越しを防ぐ
    this.releasedGauges = []; // 攻防を経ずに進んだときの放った持ち場の持ち越しを防ぐ
    this.releaseAllUsed = 0; // 総攻撃の回数は1ターンごと
    this.heroExpGain = null; // 経験値の画面は倒したステージの間だけ
    const autoTroops = this.autoTroopGains();
    for (const gauge of Object.keys(autoTroops)) {
      this.gauges[gauge] = (this.gauges[gauge] ?? 0) + autoTroops[gauge];
    }
    const enemyChanged = this.enemy.hp === 0;
    const nextForm = nextFormOf(this.config, this.enemy);
    if (nextForm !== null) {
      takeNextForm(this, nextForm);
    } else if (enemyChanged) {
      this.enterStage(this.stageNumber + 1);
      this.heroRoster = rosterAfterStage(this.heroRoster, heroIdsOf(this.heroes), this.config);
    } else {
      this.battleTurn += 1;
    }
    for (const name of COIN_GOODS) this[name] += start.enlisted[name]; // 敵の入れ替えの後に足す（次の戦闘の始まりに換えた弓兵・罠は残る）
    this.turnGoods = { ...start.enlisted };
    const back = turnStartTroops(this);
    for (const gauge of Object.keys(back.gains)) {
      this.gauges[gauge] = (this.gauges[gauge] ?? 0) + back.gains[gauge];
    }
    if (back.elites) this.elites = addElites(this.elites, back.elites);
    Object.assign(this.enemy, back.enemy);
    const charm = this.charmMarked();
    this.planIntent();
    const { battleActions, chanceActions, steadyActions } = turnUpgradeActions(
      this.config,
      this.upgrades,
      this.battleActionBonus,
      this.random,
    );
    const theft = actionsAfterTheft(
      start.actions + steadyActions + battleActions + chanceActions,
      this.enemy.stolenActions ?? 0,
    );
    this.enemy.stolenActions = 0;
    this.turnBaseActions = this.config.baseActions + steadyActions;
    this.actionsMax = theft.actions;
    this.actionsLeft = this.actionsMax;
    this.stage = 'planning';
    return {
      type: 'nextPhase',
      phase: this.phase,
      battleTurn: this.battleTurn,
      bonusActions: start.bonusActions,
      muscleSpent: start.muscleSpent,
      muscleLeft: this.gauges[this.config.muscleConversion.gauge],
      actionsMax: this.actionsMax,
      actionsLeft: this.actionsLeft,
      enemyAction: { ...this.enemy.intent },
      enemyChanged,
      autoTroops,
      heroIncome,
      enlisted: { ...start.enlisted },
      battleActions,
      chanceActions,
      steadyActions,
      stolenActions: theft.stolen,
      charm,
      settledJokers,
    };
  }
}
