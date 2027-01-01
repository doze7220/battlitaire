/**
 * 責務: 盤面のシーン。入力を受けてルール層の操作を呼び、選択の状態を持ち（扱いは boardSelection.js）、山札の2枚目以降が持ち上がる動き（DeckPeek）を進め、札の合計が変わった合図（TotalFlash）を進めて光りを盤面へ渡し、view を呼んで盤面と合図を描くこと。
 * 操作の結果を anim に渡して時間を進め、行動を使い切った後に印の列の束をひとりでに放たせ、段階の管理（boardFlow.js）を進めて、TURN の表示で（石像が解けるターンは解ける見せ方に続けて）自動兵士を陣地に現し・商人など常駐の英雄が足した金貨の「+N」の印を出し（攻城兵器が出たターンは兵器の現れる動きも、軍勢が駆けつけたターンは駆けつける動きも、穴掘りが待機するターンは湧いて出る動きも始め。中断からの再開でも TURN の表示で始めるので見せ直す）、BATTLE! が終わったら攻防に入り待っていた兵の数（自動兵士の印の数・行き先・元のゲージが替わった兵の番号・待っている精鋭を含む）を演出のシーンへ渡し、新しいゲームの始まりを中断データに保存し、中断データがあればそのターンの始まり（報酬を選んでいる途中ならその段階）へ戻して始めること。init で戦闘の曲を頼み、update で曲の時計を進め、報酬の画面を積む前に結果の曲を、報酬から段取りへ戻る時に戦闘の曲を頼むこと（musicFlow.js）。攻防の解決の直後にボスで入る経験値を決めてクリアの報酬を始め、経験値が入っていれば3択・報酬の画面の前に経験値の画面を積み、報酬の段階なら報酬の英雄画面を積み、受け取った後の行き先（結果の画面か盤面）へ進むこと（保存と記録の順は clearRewardFlow.js）。
 * 魅了の演出（CharmShow）を持ち、攻防の演出のシーンの onNextPhase で札を止め、TURN の表示の後に始め、その間は盤面の操作を受けず、見た目と待つ弾の値を盤面へ渡すこと。混乱・歌の魅了を防いだ「防いだ！」の時計（AilmentGuardShow）も持ち、歌の分は TURN の表示の後に始め、待ち・文字の間は盤面の操作を受けないこと。敵のせりふの時計（EnemyLineShow）を持ち、TURN の表示の後に出し、盤面の操作は止めず、吹き出しのタップと攻防に入る時に消すこと。敵の左上の怒りマークを出すかと種類を選んで盤面へ渡し（rageMarkPick.js）、3択の段階なら3択の画面を、道を選ぶ前なら地図の画面を積み、操作・連鎖のきっかけで効果音を鳴らし（soundCues.js）、積んだ演出のシーンから札が燃える段の盤面を読んで描き、火の列に置いた札が燃える見た目（盤面の動き）を盤面へ渡してその音を鳴らし、残り火で兵が燃え始める時（放つ演出の時計の答え）にも燃える音を鳴らし、燃える音の間引き（burnSeGate.js）を1つ持って時計を進め、攻防の演出のシーンへも渡し、火の列を（攻防の演出のシーンの答えか、ルール層の値から）読んで描き、TURN の区画でメニューの窓を積み、兵と盤面の印の焼き付けを init で作り destroy で手放し、状態異常防御がまだ使えると見せる間は印の焼き付けを盤面へ渡すこと。攻防の後まで待つ札の動き（WaitingCards）を進め、次のフェーズで行き先へ去らせ、見た目を盤面へ渡し、攻防の演出のシーンへ渡す（そのシーンが中央の札を描く間は盤面へ渡さない）こと。「DEBUG MODE」のレイヤーも描く（debugModeLayer.js）。
 */
import { Engine, Scene } from 'oz';
import { drawDebugModeLayer } from './debugModeLayer.js';
import { Game } from '../rules/Game.js';
import { COIN_GOODS, goodsOf } from '../rules/coinExchange.js';
import { restoreGame } from '../rules/suspendData.js';
import { enemySpecOf } from '../rules/enemyTypes.js';
import { studyViewOf } from '../rules/enemyStudy.js';
import { BattleShowScene } from './BattleShowScene.js';
import { ANIM_TIMING } from '../anim/animConfig.js';
import { UpgradeChoiceScene } from './UpgradeChoiceScene.js';
import { MapScene } from './MapScene.js';
import { HeroExpScene } from './HeroExpScene.js';
import { recordedHeroExpGains } from './heroStore.js';
import { saveSuspend } from './suspendStore.js';
import { settleClear, skipRewardIfNone, createClearRewardList } from './clearRewardFlow.js';
import { snapshotBattle } from '../anim/battleSteps.js';
import { turnStartHeld } from '../anim/stoneShow.js';
import { createLayout } from '../view/layout.js';
import { drawBoard } from '../view/boardView.js';
import { drawMapBack } from '../view/mapView.js';
import { createAilmentGuardMarkBake } from '../view/ailmentGuardMarkView.js';
import { BoardAnimator } from '../anim/boardAnimator.js';
import { ReleaseShow } from '../anim/releaseShow.js';
import { CharmShow } from '../anim/charmShow.js';
import { AilmentGuardShow } from '../anim/ailmentGuardShow.js';
import { EnemyLineShow } from '../anim/enemyLineShow.js';
import { EnemyIdle } from '../anim/enemyIdle.js';
import { MarkCallShow } from '../anim/markCallShow.js';
import { SiegeArrival } from '../anim/siegeArrival.js';
import { LegionArrival } from '../anim/legionArrival.js';
import { BurrowArrival } from '../anim/burrowArrival.js';
import { burrowIntentOf } from '../view/burrowView.js';
import { releaseGeometry } from '../view/releaseLayout.js';
import { createWaitingCardLayout } from '../view/waitingCardLayout.js';
import { WaitingCards } from '../anim/waitingCards.js';
import { charmGeometry } from '../view/charmLayout.js';
import { snapshotBoard, buildPlanningMotion } from '../anim/planningMotion.js';
import { applyTap, boardUiFor, peekDecksFor } from './boardSelection.js';
import { DeckPeek } from '../anim/deckPeek.js';
import { TotalFlash, snapshotTotals, changedTotalIds } from '../anim/totalFlash.js';
import { playPlanningSe, playChainSe, playMarkReleaseSe, playBurnSe } from './soundCues.js';
import { BoardFlow } from './boardFlow.js';
import { BurnSeGate } from './burnSeGate.js';
import { updateMusic, playResultMusic, playBattleMusic } from './musicFlow.js';
import { createBannerLayout } from '../view/bannerLayout.js';
import { drawBanner } from '../view/bannerView.js';
import { createTroopBakes } from '../view/troopView.js';
import { bodyCount } from '../view/bodyPoints.js';
import { hordeHpOf } from '../view/bodyHp.js';
import { rageMarkPickOf } from './rageMarkPick.js';

/**
 * @typedef {Object} BoardOptions BoardScene に渡すオプション
 * @property {{ width: number, height: number }} screen 解像度
 * @property {string} layer 描くレイヤー名
 * @property {import('../rules/rng.js').Rng} [rng] 乱数（状態を取り出し・戻せる。ルール層へ渡す。新しいゲームのときだけ渡される。中断データから戻すときは undefined）
 * @property {number} [seed] 敵の並びを決める種（整数。始めた日付から作られる。ゲームへ渡す。新しいゲームのときだけ渡される。中断データから戻すときは undefined）
 * @property {{id: string, level: number}} [hero] 最初のステージの英雄の識別子とレベル（ゲームへ渡す。新しいゲームのときだけ渡される。中断データから戻すときは undefined で、中断データの英雄のまま）
 * @property {import('../rules/suspendData.js').SuspendData|null} [suspend] 中断データ（省略は null＝新しいゲーム。あれば rng・seed はその中のものを使い、渡した値は使わない）
 * @property {(target: { game: import('../rules/Game.js').Game, battleLayout: import('../view/layout.js').BattleLayout, bests: {today: {score: number, isNew: boolean}, best: {score: number, isNew: boolean}}|null }) => Scene} createResult 結果の画面のシーンを作る関数（攻防の演出のシーンへ、ベストだけを受け取る形にして渡す。クリアの報酬の後は、盤面の `leaveClearReward` が直接呼んで積む）
 * @property {(target: import('./boardDebug.js').BoardMenuTarget) => Scene} createMenu メニューの窓のシーンを作る関数（TURN の区画か歯車を押したとき、盤面の部品 { game, releaseShow, charmShow, guardShow, flow, battleLayout } を渡して積む。使うかは関数の側が決める）
 * @property {import('../rules/config.js').Rules} [rules] ゲームに渡すルールの値（省略は config.js の RULES。デバッグ（`Engine.debug` が真）のゲームでは RULES と同じ形の写しが渡される）
 */

/** 盤面を表示し、置く・捨てる・控えに入れる・控えから置く・束の移し替え・放つをタップ／クリックで行い、段階の管理（boardFlow.js）を進めて、BATTLE! が終わったら攻防に入り、合図を描くシーン */
export class BoardScene extends Scene {
  /**
   * @param {BoardOptions} options オプション
   */
  constructor({ screen, layer, rng, seed, hero, suspend = null, createResult, createMenu, rules }) {
    super();
    /** @type {{id: string, level: number}|undefined} 最初のステージの英雄の識別子とレベル（ゲームへ渡す。新しいゲームのときだけ渡される） */
    this.hero = hero;
    /** @type {import('../rules/suspendData.js').SuspendData|null} 戻す中断データ（なければ null＝新しいゲーム） */
    this.suspend = suspend;
    /** @type {number|undefined} 敵の並びを決める種（整数。ゲームへ渡す。新しいゲームのときだけ渡される） */
    this.seed = seed;
    /** @type {import('../rules/config.js').Rules|undefined} ゲームに渡すルールの値（undefined なら Game の既定の RULES） */
    this.rules = rules;
    /** @type {(target: import('./boardDebug.js').BoardMenuTarget) => Scene} メニューの窓のシーンを作る関数（TURN の区画か歯車で、盤面の部品を渡して積む） */
    this.createMenu = createMenu;
    /** @type {(target: { game: Game, battleLayout: import('../view/layout.js').BattleLayout, bests: {today: {score: number, isNew: boolean}, best: {score: number, isNew: boolean}}|null }) => Scene} 結果の画面のシーンを作る関数 */
    this.createResult = createResult;
    /** @type {{ width: number, height: number }} 解像度 */
    this.screen = screen;
    /** @type {string} 描くレイヤー名 */
    this.layer = layer;
    /** @type {import('../rules/rng.js').Rng|undefined} 乱数（新しいゲームのときだけ渡される） */
    this.rng = rng;
    /** @type {Game|null} ルール層のゲーム（init で作る） */
    this.game = null;
    /** @type {import('../view/layout.js').Layout|null} 画面の配置（init で作る） */
    this.layout = null;
    /** @type {import('./boardSelection.js').BoardSelection} 選択の状態（選択なしは null） */
    this.selection = null;
    /** @type {import('../rules/planningResults.js').PlanningResult|import('../rules/Game.js').BattleResult|null} 直近の操作の結果（段取りの操作の結果、または戦闘の結果。戦闘の演出の入力にも渡す。新しい局の開始で null に戻る） */
    this.lastResult = null;
    /** @type {BoardAnimator|null} 盤面の動きの集まり（init で作る） */
    this.animator = null;
    /** @type {BurnSeGate|null} 燃える音の間引き（攻防をまたいで持ち続け、攻防の演出のシーンへも渡す。init で作る） */
    this.burnSeGate = null;
    /** @type {BattleShowScene|null} 積んだ攻防の演出のシーン（なければ null。update の頭で外す） */
    this.battleShow = null;
    /** @type {ReleaseShow|null} 放つ演出（玉・段取りの間の兵。init で作る） */
    this.releaseShow = null;
    /** @type {WaitingCards|null} 攻防の後まで待つ札の動き（攻防をまたいで持ち続ける。init で作る） */
    this.waitingCards = null;
    /** @type {import('../view/waitingCardLayout.js').WaitingCardLayout|null} 中央の札の配置（init で作る） */
    this.waitingCardLayout = null;
    /** @type {CharmShow|null} 魅了の放つ演出（ターンの始めに魅了で放たれた札・玉。init で作る） */
    this.charmShow = null;
    /** @type {AilmentGuardShow|null} 攻防の外で妨害を防いだ「防いだ！」の文字の時計（init で作る） */
    this.guardShow = null;
    /** @type {EnemyLineShow|null} 盤面の敵のせりふの時計（init で作る） */
    this.lineShow = null;
    /** @type {EnemyIdle|null} 段取りの間の敵の待機の動き（群れの敵・絵の敵の伸び縮み。init で作る） */
    this.enemyIdle = null;
    /** @type {MarkCallShow|null} 「混乱！」の文字の時計（init で作る） */
    this.markCall = null;
    /** @type {SiegeArrival|null} 段取りの間の攻城兵器の現れる動きの時計（init で作る） */
    this.siegeArrival = null;
    /** @type {LegionArrival|null} 段取りの間の軍勢の駆けつける動きの時計（init で作る） */
    this.legionArrival = null;
    /** @type {BurrowArrival|null} 段取りの間の穴掘りの湧いて出る動きの時計（init で作る） */
    this.burrowArrival = null;
    /** @type {import('../view/bannerLayout.js').BannerLayout|null} 合図の配置（init で作る） */
    this.bannerLayout = null;
    /** @type {BoardFlow|null} 盤面の段階の管理（スタートの待ち・ステージとフェーズの始まり・準備終了・BATTLE!。init で作る） */
    this.flow = null;
    /** @type {import('../view/troopBakes.js').TroopBakeSet|null} 兵の焼き付けの入れ物（init で作り destroy で手放す） */
    this.troopBakes = null;
    /** @type {*} 盤面の印の焼き付け（init で作り destroy で手放す） */
    this.guardMarkBake = null;
    /** @type {DeckPeek|null} 山札の2枚目以降が持ち上がる動き（init で作る） */
    this.deckPeek = null;
    /** @type {TotalFlash|null} 合計が変わった札の右上の数字を光らせる時計（init で作る） */
    this.totalFlash = null;
    /** @type {number} このターンの始まりに行動回数から引かれた数（`onNextPhase` が `next.stolenActions` を入れ、`startBattle` で 0 に戻す。始まりの演出の「AP −N」が読む。再開した画面では 0 のまま） */
    this.stolenActions = 0;
  }

  /**
   * ゲームと画面の配置を作る。中断データ（this.suspend）があれば restoreGame で戻し（保存はしない）、段階の管理を作った後に resumeFrom を呼ぶ。新しいゲーム・再開のどちらも、続けて段階の管理の enterBoard で戦闘の曲を頼む。
   * 戻すときは中断データの消去もしない。
   * なければ新しいゲームを作り（this.rules を設定として渡す。undefined なら Game の既定の RULES）、最初のステージの英雄（this.hero。undefined なら Game の既定）も渡し、直後に最初のターンの始まりを中断データとして保存する（saveSuspend。デバッグでは何もしない）。
   * 配置は控えの枠の数を渡さずに作り（枠の数は描く・当たり・動きのたびにゲームの控えの長さから引く）、列の部分も描く・当たり・動きのたびに `boardLayout()` で今の列の数に合わせる（`this.layout` の列の部分は init の時点の列の数）、最後に兵の焼き付けと盤面の印の焼き付けを作る（destroy で手放す）。
   * 燃える音の間引き（BurnSeGate）はここで1つだけ作る（攻防の演出のシーンへも同じものを渡す）。
   * 放つ演出（ReleaseShow）には、いまの陣地の石像の値（`game.stoneTroops()`。再開した石像の間・解けるターンを含む）を渡す。
   * 配置には、金貨のゲージのブロックの数として力こぶの換算の per（config.muscleConversion.per）を渡す（行動のゲージのブロックの数は渡さない。描くたびに game.turnBaseActions から決まる）。
   * @returns {void}
   */
  init() {
    if (this.suspend !== null) {
      this.game = restoreGame(this.suspend);
    } else {
      this.game = new Game({ rng: this.rng, seed: this.seed, config: this.rules, hero: this.hero });
      saveSuspend(this.game);
    }
    this.layout = createLayout({
      screen: this.screen,
      deckCount: this.game.decks.length,
      columnCount: this.game.columns.length,
      coinBlockCount: this.game.config.muscleConversion.per,
    });
    this.selection = null;
    this.lastResult = null;
    this.animator = new BoardAnimator();
    this.battleShow = null;
    this.burnSeGate = new BurnSeGate();
    this.releaseShow = new ReleaseShow(this.layout.battle.troops, this.game.stoneTroops());
    this.waitingCards = new WaitingCards();
    this.waitingCardLayout = createWaitingCardLayout(this.layout);
    this.charmShow = new CharmShow();
    this.guardShow = new AilmentGuardShow();
    this.lineShow = new EnemyLineShow();
    this.deckPeek = new DeckPeek();
    this.totalFlash = new TotalFlash();
    this.enemyIdle = new EnemyIdle();
    this.markCall = new MarkCallShow();
    this.siegeArrival = new SiegeArrival();
    this.legionArrival = new LegionArrival();
    this.burrowArrival = new BurrowArrival();
    this.bannerLayout = createBannerLayout(this.layout);
    this.flow = new BoardFlow(this.bannerLayout.enemyEntryDX);
    if (this.suspend !== null) this.flow.resumeFrom(this.game);
    this.flow.enterBoard(this.game);
    this.troopBakes = createTroopBakes(this.layout.battle);
    this.guardMarkBake = createAilmentGuardMarkBake();
  }

  /**
   * 兵の焼き付けと盤面の印の焼き付けを手放す（あれば dispose して null に戻す。ほかの処理はしない）。
   * @returns {void}
   */
  destroy() {
    if (this.troopBakes !== null) {
      this.troopBakes.dispose();
      this.troopBakes = null;
    }
    if (this.guardMarkBake !== null) {
      this.guardMarkBake.dispose();
      this.guardMarkBake = null;
    }
  }

  /**
   * 頭で（早い戻りより前に）曲の時計を進める（`updateMusic`）。
   * 動きの時計に dt（ミリ秒）を足して進める（dt はエンジンが渡した値をそのまま足し、倍率は掛けない。ルール層の状態は変えない）。
   * 盤面の動きの時計を進めた直後に、置いた札が燃えて飛び立ったら（`animator.burnFlewInLastUpdate()`）燃える音を鳴らす。燃える音の間引きの時計は、その前に dt で進める。
   * 放つ演出の時計を進めた直後に、残り火で兵が燃え始めたら（`releaseShow.burnStartedInLastUpdate()`）燃える音を鳴らす。
   * 放つ演出の時計・魅了の演出の時計（連鎖の効果音も同じく鳴らす）・「混乱！」の時計も進め（「混乱！」が消えるまで準備終了を待つ）、進めた直後に、その間に玉に変わった札の序数ごとに連鎖の効果音を鳴らす。「防いだ！」の時計（AilmentGuardShow）も進める（文字が消えるまで準備終了を待つ）。
   * 攻城兵器の現れる動きの時計（SiegeArrival）と、軍勢の駆けつける動きの時計（LegionArrival。'turn' で `game.legionView()` から始める）、穴掘りの湧いて出る動きの時計（BurrowArrival。'turn' で `game.enemy.burrow?.waiting ?? 0` から始める。再開でも見せ直す）も進める。
   * 敵のせりふの時計（EnemyLineShow）も進め（段階の管理へ渡す「止まっているか」には含めない）、持っている文が `game.turnLine()` と違えば消す（DEBUG で敵が替わったとき）。'turn' で `game.turnLine()` があれば待たせ、'line'（せりふが待っている）と返されたら出し始める。待っていても、魅了の演出と「防いだ！」が動いている間は段階の管理へ待ちを渡さない。
   * 山札の持ち上がる動き（DeckPeek）を、持ち上げて見せる山札（`peekDecksFor`）で進める。
   * 札の合計が変わった合図の時計（TotalFlash）も進める。
   * 攻防の後まで待つ札（WaitingCards）は、頭（3択・報酬の画面を積んで戻る前）で `sync`、放つ演出の時計の直後に `departuresInLastUpdate()` を `join`、続けて `update` の順に呼ぶ（`sync`・`join` には `game.waitingJokers` の id の並びを渡す）。
   * 最後に、札の移動・山札のめくれ・玉に変わる前の札・玉・兵・待つ札が全部止まっているかを段階の管理（BoardFlow.update）に渡して進め、'battle'（BATTLE! が終わった）と返されたら攻防に入り（startBattle）、'turn'（TURN の表示を出した）と返されたら解ける石像と自動兵士を陣地に現し（ReleaseShow.startTurn。量はルール層の autoTroopStart の standing・stoneTroops・turnStartIncome の金貨のゲージの量。残り火で燃えた自動兵士は autoTroopStart の burned と emberCounts を渡し、ターンの頭に換わった弓兵・罠は turnStartGoods の数を換わる先ごとに今の数までで渡す）、'mark'（ひとりでに放つ）と返されたら releaseMarked を呼び、'charm'（魅了の札が止まって待っている）と返されたら魅了の演出を始めて放つ音を鳴らし、'guard'（歌の魅了を防いだ「防いだ！」が待っている）と返されたら文字を出し始め、'map'（道を選ぶ前）と返されたら地図の画面のシーンを積む。魅了の演出が動いている間は札・玉・兵の動きが止まっていないものとして段階の管理へ渡す。
   * 敵の待機の動き（EnemyIdle）には、群れの体の数を bodyCount(hordeHpOf(敵), game.enemyUnitPoints())（bodyHp.js・bodyPoints.js）で求めて渡す。
   * 頭で `this.battleShow` を外し（update は最前面のときだけ呼ばれるので、攻防の演出のシーンが外れた後になる）、ゲームが3択の段階（再開・DEBUG の「3択を出す」）なら `openUpgradeChoice`（経験値が入っていれば経験値の画面が先）を呼んで戻る。
   * ゲームがクリアの報酬の段階（再開・DEBUG）なら `openClearReward` を呼んで戻る。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    updateMusic(dt);
    this.battleShow = null; // update は最前面のときだけ呼ばれる＝演出のシーンが外れた後
    const waitingIds = this.game.waitingJokers.map((card) => card.id);
    this.waitingCards.sync(waitingIds, this.waitingCardLayout.placesFor);
    if (this.game.isChoosingUpgrade()) {
      this.openUpgradeChoice();
      return;
    }
    if (this.game.isChoosingReward()) {
      this.openClearReward();
      return;
    }
    this.burnSeGate.update(dt);
    this.animator.update(dt);
    if (this.animator.burnFlewInLastUpdate()) playBurnSe(this.burnSeGate);
    this.deckPeek.update(dt, peekDecksFor(this.game, this.selection));
    this.totalFlash.update(dt);
    this.releaseShow.update(dt);
    if (this.releaseShow.burnStartedInLastUpdate()) playBurnSe(this.burnSeGate);
    // 動き始めた待つ札は次の releaseShow.update で入れ替わるので、直後に毎回読む
    this.waitingCards.join(this.releaseShow.departuresInLastUpdate(), waitingIds, this.waitingCardLayout.placesFor);
    this.waitingCards.update(dt);
    this.charmShow.update(dt);
    this.markCall.update(dt);
    this.guardShow.update(dt);
    this.lineShow.update(dt);
    if (this.lineShow.text() !== null && this.lineShow.text() !== this.game.turnLine()) this.lineShow.close();
    this.siegeArrival.update(dt);
    this.legionArrival.update(dt);
    this.burrowArrival.update(dt);
    this.enemyIdle.update(dt, this.game.enemy.typeId, bodyCount(hordeHpOf(this.game.enemy), this.game.enemyUnitPoints()));
    for (const ordinal of this.releaseShow.chainCuesInLastUpdate()) playChainSe(ordinal);
    for (const ordinal of this.charmShow.chainCuesInLastUpdate()) playChainSe(ordinal);
    const boardIdle = !this.animator.isBusy() && !this.releaseShow.isBusy() && !this.waitingCards.isBusy() && !this.markCall.isBusy() && !this.charmShow.isRunning() && !this.guardShow.isBusy();
    const linePending = this.lineShow.isPending() && !this.charmShow.isRunning() && !this.guardShow.isBusy();
    const flowEvent = this.flow.update(dt, this.game, boardIdle, this.charmShow.isPending(), this.guardShow.isPending(), linePending);
    if (flowEvent === 'battle') this.startBattle();
    else if (flowEvent === 'map') Engine.pushScene(this.createMap());
    else if (flowEvent === 'turn') {
      const { standing, burned } = this.game.autoTroopStart();
      // DEBUG の敵の切り替えは弓兵・罠を消すので、ターンの頭の数は換わる先ごとに今の数までにする
      const turnGoods = this.game.turnStartGoods();
      const goods = this.goodsNow();
      const enlisted = Object.fromEntries(COIN_GOODS.map((name) => [name, Math.min(turnGoods[name], goods[name])]));
      this.releaseShow.startTurn(standing, this.game.stoneTroops(), this.game.turnStartIncome()[this.game.config.muscleConversion.gauge] ?? 0, { burned, counts: this.game.emberCounts() }, enlisted);
      this.siegeArrival.start(this.game.siegeEngine());
      this.legionArrival.start(this.game.legionView());
      this.burrowArrival.start(this.game.enemy.burrow?.waiting ?? 0);
      const line = this.game.turnLine();
      if (line !== null) this.lineShow.hold(line);
    } else if (flowEvent === 'charm') {
      this.charmShow.start();
      playMarkReleaseSe();
    } else if (flowEvent === 'guard') this.guardShow.start();
    else if (flowEvent === 'line') this.lineShow.start();
    else if (flowEvent === 'mark') this.releaseMarked();
  }

  /**
   * 次のフェーズへ進めた後（攻防の演出のシーンが呼ぶ。`BattleShowScene` の `onNextPhase`）、まず（魅了のない早い戻りより前に）`next.stolenActions`（次のターンの始まりに引かれた行動回数）を `stolenActions` に入れる。次に（これも早い戻りより前に）待っていた札（`next.settledJokers`）を中央から行き先（`slotIndex` が `null` は捨て札、ほかは控えの枠）の矩形へ動かす（`WaitingCards.leave`）。
   * この時点でルール層の `waitingJokers` は空なので、`leave` は盤面の次の `update` の `sync([])` より先でなければならない（後だと札が動かずに消える）。呼ぶ側は、次のフェーズへ進めてから演出のシーンを外すまでの同じ呼び出しの中でここを呼ぶ。
   * 続けて、魅了で放った束があれば、その札を元の場所に止めて待つ（`CharmShow.hold`。TURN の表示が終わってから `'charm'` で動き出す）。歌の魅了を防いだ（`next.charm.guarded`）ときは札を止めず、「防いだ！」を待たせる（`AilmentGuardShow.hold`。TURN の表示が終わってから `'guard'` で出る）。
   * 飛ぶ先は `charmGeometry`（`game.charmedTroops()` は `charmMarked` が入れた値で、魅了が起きたときは null でない）。魅了がない・空振り（`release` が null）なら何もしない。
   * @param {import('../rules/Game.js').NextPhaseResult} next 次のフェーズへ進めた結果
   * @returns {void}
   */
  onNextPhase(next) {
    this.stolenActions = next.stolenActions;
    const handSlots = this.layout.hand.slotsFor(this.game.hand.length);
    this.waitingCards.leave(next.settledJokers.map(({ card, slotIndex }) => ({
      card,
      rect: slotIndex === null ? this.layout.discard : handSlots[slotIndex],
    })));
    if (next.charm?.guarded) {
      this.guardShow.hold();
      return;
    }
    const release = next.charm?.release ?? null;
    if (release === null) return;
    const game = this.game;
    this.charmShow.hold(release, charmGeometry(this.boardLayout(), release, game.enemy.typeId, game.charmedTroops(), game.config.muscleConversion.gauge));
  }

  /**
   * ひとりでに放つ（段階の管理が 'mark' を返したとき）。ルール層の releaseMarked を呼び、放った束を自分で放つのと同じ音・動き・放つ演出で見せ、その列の上に「混乱！」の時計を始める。防いだ（`guarded`）ときは放たず、音も「混乱！」もなく「防いだ！」だけを出し始める。空振り（放つ束がない）なら何も見せない。
   * @returns {void}
   */
  releaseMarked() {
    const before = snapshotBoard(this.game);
    const result = this.game.releaseMarked();
    if (result === null) return;
    if (result.guarded) {
      this.guardShow.start();
      return;
    }
    if (result.release === null) return;
    this.lastResult = result.release;
    playMarkReleaseSe();
    this.markCall.start(result.kind, result.columnIndex);
    this.showPlanningResult(result.release, before);
  }

  /**
   * 段取りの操作の結果を、盤面の動き（札の移動・めくれ・詰め直し）と、放つ結果なら放つ演出へ渡す（タップと、ひとりでに放つの共通）。
   * 放つ結果（'release' は1件、総攻撃の 'releaseAll' は `releases` の列ごと）があれば、全件を1回で放つ演出（ReleaseShow.start）へ渡す。2件以上のときは放つ演出の配置を列の幅に収める（sideBySide）。
   * 放つ演出の配置（releaseGeometry）へは、玉ごとのゲージ（`result.sequence` の `gauge`。区切りと英雄）・金貨のゲージの識別子（config.muscleConversion.gauge）と4スートそろいの玉のゲージの識別子（allSuits の各 part の飛ぶ先。`converted.gauge`、なければ `gauge`）を渡す。
   * 放つ結果でなく、金貨が弓兵・罠に換わった（`result.enlisted` の合計が 1 以上）なら、札が動き終わる時間の後に換わるのを見せる（ReleaseShow.startExchange）。
   * 操作の前の合計の写し（beforeTotals）があり、結果に放つ結果がないときだけ、合計が変わったすでに列にあった札の光りを始める（`changedTotalIds`。放つときと、ひとりでに放つ道（写しを渡さない）は光らせない）。
   * @param {import('../rules/planningResults.js').PlanningResult} result 操作の結果
   * @param {import('../anim/planningMotion.js').BoardSnapshot} before 操作の前の盤面の写し
   * @param {Map<number, import('../anim/totalFlash.js').TotalEntry>|null} [beforeTotals] 操作の前の札の合計の写し（省く・null は光らせない）
   * @returns {void}
   */
  showPlanningResult(result, before, beforeTotals = null) {
    const game = this.game;
    const layout = this.boardLayout();
    this.animator.start(buildPlanningMotion(result, before, snapshotBoard(game), layout));
    const releases = result.type === 'releaseAll' ? result.releases : result.type === 'release' ? [result] : [];
    if (releases.length === 0) {
      const enlisted = result.enlisted ?? null;
      if (enlisted !== null && COIN_GOODS.some((name) => enlisted[name] > 0)) this.releaseShow.startExchange(enlisted, this.coinNow(), ANIM_TIMING.cardMoveMs);
      if (beforeTotals !== null) this.totalFlash.start(changedTotalIds(beforeTotals, snapshotTotals(game)));
      return;
    }
    const sideBySide = releases.length >= 2;
    this.releaseShow.start(releases.map((release) => ({
      result: release,
      geometry: releaseGeometry(
        layout,
        release.columnIndex,
        release.cards.length,
        release.sequence.map((p) => p.gauge),
        game.config.muscleConversion.gauge,
        release.allSuits === null ? [] : release.allSuits.parts.map((p) => p.converted?.gauge ?? p.gauge),
        sideBySide,
      ),
    })), this.coinNow());
  }

  /**
   * 放つ演出が金貨の換わる見せ方に使う、今の金貨の値（状態は変えない）。
   * @returns {{gauge: string, value: number, per: number}} 金貨のゲージの識別子・今の値・1つに換える量
   */
  coinNow() {
    const { gauge, per } = this.game.config.muscleConversion;
    return { gauge, value: this.game.gauges[gauge], per };
  }

  /**
   * 今の弓兵・罠の数（状態は変えない）。
   * @returns {import('../rules/coinExchange.js').GoodsCounts} 換わる先ごとの数
   */
  goodsNow() {
    return { bowmen: this.game.castleBowmen()?.count ?? 0, traps: this.game.castleTraps()?.count ?? 0 };
  }

  /**
   * 地図の画面のシーンを作る（段階の管理が 'map' を返したとき update が積む。作るだけで積まない）。
   * 道を選んで地図が閉じたら、段階の管理の `closeMap` を呼ぶ（敵の入りと戦闘の曲）。
   * @returns {MapScene} 地図の画面のシーン
   */
  createMap() {
    return new MapScene({ layer: this.layer, game: this.game, layout: this.layout, onClose: () => this.flow.closeMap(this.game) });
  }

  /**
   * 経験値の画面を積む（`game.heroExpGain` があるときだけ呼ぶ）。
   * @param {() => void} onDone 画面を外した後に呼ぶ口（次の画面を積む）
   * @returns {void}
   */
  openHeroExp(onDone) {
    Engine.pushScene(new HeroExpScene({ layer: this.layer, game: this.game, layout: this.layout, onDone }));
  }

  /**
   * 3択の画面を積む（攻防の演出のシーンの敵を倒した後のタップと、update の頭の3択の段階の道が使う）。
   * 経験値が入っていれば（`game.heroExpGain`）先に経験値の画面を積み、閉じたら暗幕が出たままの3択の画面を積む。
   * @returns {void}
   */
  openUpgradeChoice() {
    if (this.game.heroExpGain === null) {
      Engine.pushScene(this.createUpgradeChoice());
      return;
    }
    this.openHeroExp(() => Engine.pushScene(this.createUpgradeChoice(true)));
  }

  /**
   * 3択の画面のシーンを作る（作るだけで積まない）。
   * @param {boolean} [backdropShown] 暗幕がもう出ているか（経験値の画面から替わるとき true）
   * @returns {UpgradeChoiceScene} 3択の画面のシーン
   */
  createUpgradeChoice(backdropShown = false) {
    return new UpgradeChoiceScene({ layer: this.layer, game: this.game, layout: this.layout, backdropShown });
  }

  /**
   * クリアの報酬の画面を開く（攻防の演出のシーンの敵を倒した後のタップと、update の頭の報酬の段階の道が使う）。
   * 経験値が入っていて報酬を選ぶ前なら、先に経験値の画面を積み、閉じたら `openRewardList`。ほかはすぐ `openRewardList`。
   * @returns {void}
   */
  openClearReward() {
    if (this.game.heroExpGain !== null && this.game.clearReward.pick === null) {
      this.openHeroExp(() => this.openRewardList());
      return;
    }
    this.openRewardList();
  }

  /**
   * クリアの報酬の英雄画面を積む。
   * 選べる英雄がいなければ（`skipRewardIfNone`）、画面を出さずに行き先へ進む。画面を積むときは、先に結果の曲を頼む（鳴り終わっていないファンファーレは止まる）。
   * @returns {void}
   */
  openRewardList() {
    const skipped = skipRewardIfNone(this.game);
    if (skipped !== null) {
      this.leaveClearReward(skipped);
      return;
    }
    playResultMusic();
    Engine.pushScene(createClearRewardList({ layer: this.layer, game: this.game, onDone: (done) => this.leaveClearReward(done) }));
  }

  /**
   * 報酬を終えた後の行き先へ進む。'over' なら結果の画面を積み、'planning'（DEBUG）なら戦闘の曲を頼んで盤面に戻る。
   * @param {{ next: 'over'|'planning', bests: import('../rules/clearReward.js').ClearReward['bests'] }} done `game.finishClearReward()` の戻り値
   * @returns {void}
   */
  leaveClearReward({ next, bests }) {
    if (next !== 'over') {
      playBattleMusic(this.game.enemy.typeId, this.game.enemyRage().enraged);
      return;
    }
    Engine.pushScene(this.createResult({ game: this.game, battleLayout: this.layout.battle, bests }));
  }

  /**
   * 攻防に入る（BATTLE! が消えたとき update が呼ぶ。`stolenActions` を 0 に戻す → 攻防の前の値の写し → 待っている兵の数（自動兵士の印のある数・行き先・元のゲージが替わった兵の番号・待っている精鋭も） → 攻防の解決 → ボスで入る経験値を決める（`game.takeBossExp`。呼ぶのはここだけで、攻防1回につき1回） → クリアの報酬を始められれば始めて保存し経験値を記録する（`settleClear`。演出の途中で閉じても報酬と経験値が残る） → 盤面の敵のせりふを消す → 放つ演出の作り直し（攻防の解決の後の `game.stoneTroops()` を渡す。視線の攻防の後は石のまま、解けたターンの攻防の後は null。作り直すので、解けた後の石像の絵は次のフェーズへ持ち越さない） → 攻防の演出のシーンを積む。待つ札の動き（`waitingCards`）と中央の札の配置（`waitingCardLayout`）も渡す）。
   * 攻防を解決できなければ、`stolenActions` を 0 に戻すほかは何もしない。
   * @returns {void}
   */
  startBattle() {
    this.stolenActions = 0; // 3択を通って次のステージへ進む道は onNextPhase を通らないので、前のターンの値をここで戻す
    const game = this.game;
    const battleBefore = snapshotBattle(game);
    const waiting = this.releaseShow.waitingCounts();
    const waitingAuto = this.releaseShow.waitingAutoCounts();
    const waitingElites = this.releaseShow.waitingElites();
    const waitingConverted = this.releaseShow.waitingConverted();
    this.lastResult = game.resolveBattle();
    if (this.lastResult === null) return;
    game.takeBossExp(recordedHeroExpGains());
    settleClear(game);
    this.lineShow.close();
    this.releaseShow = new ReleaseShow(this.layout.battle.troops, game.stoneTroops()); // 次のフェーズは生きた兵のいない状態から（石像は残っていれば置く）
    this.battleShow = new BattleShowScene({
      layer: this.layer,
      game,
      layout: this.boardLayout(),
      before: battleBefore,
      result: this.lastResult,
      createResult: (bests) => this.createResult({ game, battleLayout: this.layout.battle, bests }),
      openUpgradeChoice: () => this.openUpgradeChoice(),
      openHeroExp: (onDone) => this.openHeroExp(onDone),
      openReward: () => this.openClearReward(),
      waiting,
      waitingAuto,
      waitingElites,
      waitingConverted,
      onNextPhase: (next) => this.onNextPhase(next),
      waitingCards: this.waitingCards,
      waitingCardLayout: this.waitingCardLayout,
      burnSeGate: this.burnSeGate,
    });
    Engine.pushScene(this.battleShow);
  }

  /**
   * 押したとき（'down'）だけ処理する。最初に、TURN の区画か一番上の帯の歯車（段階の管理の canOpenMenu が真で layout.menuHitTest に当たる）なら盤面の部品（game・releaseShow・charmShow・guardShow・flow）を渡してメニューの窓を積んで戻る（選択・盤面の操作・ルール層の操作には触れない。札が動いている間でも開ける）。
   * メニューを開く所の次に（札が動いている途中でも）、canOpenMenu が真で、せりふが出ていて、その吹き出し（layout.enemyLineHitTest）に当たれば、せりふを消して戻る（選択は変えない。準備終了が出ている間は canOpenMenu が偽なので、タップは BATTLE! になる）。
   * 操作の前に札の合計の写し（snapshotTotals）を取り、操作の結果と一緒に showPlanningResult へ渡す。
   * 次に、札の動き・山札のめくれ・玉に変わる前の札が残っている間は無視する。
   * 魅了の演出か「防いだ！」が待っている・動いている間は何もしない（段取りの操作を受けない）。
   * 行動が残っていれば、玉と兵の動きの間は無視しない。
   * 続けて段階の管理（BoardFlow.tap）に渡し、準備終了ならそのタップで BATTLE! を始める。合図が出ている間・始まりの待ちの間（false が返る）は選択を外して戻る。
   * 行動を使い切っていれば選択を外して戻る。
   * それ以外は、当たった場所に応じてルール層の操作を呼ぶ（選択の扱いは boardSelection.js）。操作が成り立ったときに効果音を鳴らす（soundCues.js）。
   * @param {{ type: string, x: number, y: number }} pointer ポインタ入力
   * @returns {void}
   */
  onPointer(pointer) {
    if (pointer.type !== 'down') return;
    if (this.flow.canOpenMenu(this.game) && this.layout.menuHitTest(pointer.x, pointer.y)) {
      Engine.pushScene(this.createMenu({ game: this.game, releaseShow: this.releaseShow, charmShow: this.charmShow, guardShow: this.guardShow, flow: this.flow, battleLayout: this.layout.battle }));
      return;
    }
    if (this.flow.canOpenMenu(this.game) && this.lineShow.isBusy() && this.layout.enemyLineHitTest(this.lineShow.text(), pointer.x, pointer.y)) {
      this.lineShow.close();
      return;
    }
    if (this.animator.isBusy() || this.releaseShow.isHoldingCards() || this.charmShow.isPending() || this.charmShow.isRunning() || this.guardShow.isPending() || this.guardShow.isBusy()) return;
    const game = this.game;
    if (!this.flow.tap(game)) { this.selection = null; return; }
    if (game.isOutOfActions()) {
      this.selection = null;
      return;
    }
    const hit = this.boardLayout().hitTest(pointer.x, pointer.y, game.columns.map((col) => col.length), game.hand.length);
    const before = snapshotBoard(game);
    const beforeTotals = snapshotTotals(game);
    const prevSelection = this.selection;
    const step = applyTap(game, this.selection, hit);
    this.selection = step.selection;
    // タップで成り立った操作（めくる＝山札を選ぶ・置く・捨てる・放つ）を表す効果音を鳴らす（タップの時点で1つ）
    playPlanningSe(prevSelection, step);
    if (step.result !== null) {
      this.lastResult = step.result;
      this.showPlanningResult(step.result, before, beforeTotals);
    }
  }

  /**
   * 今の列の数（`game.columns.length`）と総攻撃のバーの有無（`game.hasReleaseAll()`）に合わせた盤面の配置を返す（状態は変えない）。
   * 列に関わる配置（描く・当たり・動き・放つ演出・魅了の演出・攻防の演出に渡す配置）は、いつもここで今の列の数とバーの有無に合わせた配置を引く。
   * `this.layout` の列の部分は init の時点の列の数でバーのない配置なので、列に関わる所で直に使わない。
   * @returns {import('../view/layout.js').Layout} 列の部分が今の列の数とバーの有無の配置
   */
  boardLayout() {
    return this.layout.forColumns(this.game.columns.length, this.game.hasReleaseAll());
  }

  /**
   * ルール層の問い合わせと anim の見た目の値から盤面を描く（状態は変えない）。
   * 燃える盤面の見た目は、攻防の演出のシーンを積んでいればその `boardLook()`（燃える段の盤面の見た目）、なければ（答えが null のときも）盤面の動きの `burn`（置いた札が燃える見た目）を `drawBoard` に渡す。
   * 人数の表示には、フェーズの始まりを出すまで（自動兵士・解ける石像がまだ現れていない間）だけ、引く量（`turnStartHeld(autoTroopStart().standing, stoneTroops)` の `counts`・`extras`）を放つ演出の見た目へ渡す（石像がなければ燃えた後に立つ自動兵士の数そのもの・上振れは引かない）。
   * 残り火の見た目は、攻防の演出のシーンを積んでいればその `embers()` の答え、なければ（答えが null のときも）`releaseShow.emberLook(game.emberCounts(), …)`（フェーズの始まりが未表示の間だけ、燃える自動兵士の分の炎を足す）を `time.gameTime` と一緒に drawBoard の末尾へ渡す（火を持たない敵は null）。
   * 盤面の最後に、段階の管理の敵の入りの見た目と「混乱！」の見た目を渡し、その上に合図（準備終了・BATTLE!・フェーズの始まり）を描く。
   * 攻城兵器の現れる見た目（`siegeArrival.look`）も drawBoard へ渡す。軍勢の駆けつける見た目（`legionArrival.look(game.legionView(), フェーズの始まりが未表示か)`）は drawBoard の引数へ渡す。穴掘りの湧いて出る見た目（`burrowArrival.look(待機の数, フェーズの始まりが未表示か)`）は drawBoard の引数へ渡し、合図の値には穴掘りの予告の値（`burrowIntentOf(game.enemy.burrow ?? null)`）も渡す。
   * 魅了の見た目（`charmShow.look()`）と待つ弾の値（`game.charmedTroops()` の `idle`。なければ null）も drawBoard の末尾へ渡す（魅了のない敵・ターンでは look も idle も null で今と同じ描画）。
   * 敵の左上の怒りマーク（激昂は暗い赤・猪の親子の怒りの局面は金色）は毎回 rageMarkPickOf で選んで drawBoard の末尾へ渡す（DEBUG でターン・激昂の値・HP を変えると次の描画からすぐ出る・消える）。
   * 山札の持ち上がりの割合（`deckPeek.look()`）と、札の合計の光りの強さ（`totalFlash.look()`）も drawBoard の末尾へ渡す。
   * 「防いだ！」の見た目（`guardShow.look()`）も drawBoard の末尾へ渡す。
   * 敵のせりふの見た目（`lineShow.look()`）は drawBoard の引数へ渡す。
   * 攻防の後まで待つ札の見た目（`waitingCards.look(time.gameTime)`）は drawBoard の最後の引数へ渡す。攻防の演出のシーンが中央の札を描いている間（`drawsWaitingCards()`）は、`rest` を空にして渡す（`moving` はいつも渡す）。
   * drawBoard の末尾には、札にまだ出しておく変わる前の英雄の値を引く関数（攻防の演出のシーンの `heldHero(card)`。シーンがなければ null を返す）も渡す。
   * 盤面の印の焼き付けは、残りの回数がある（`game.ailmentGuardsLeft()`）・攻防の演出で「防いだ！」がまだ出ていない（攻防の演出のシーンの `guardMarkHeld()`）・歌の魅了を防いだ文字を待っている（`guardShow.isPending()`）のどれかのときだけ drawBoard の末尾へ渡し、ほかは null を渡す（使ったかの状態は画面に持たない）。
   * 火の列は、攻防の演出のシーンを積んでいればその `columnFires()` の答え、なければ（答えが null のときも）ルール層の `game.enemy.columnFires` に盤面の動きの `heldFires`（置いた札が飛び立つまで火を見せ続ける列）を足したものを、炎のゆらぎに使う `time.gameTime` と一緒に drawBoard の引数へ渡す。
   * 行動の積み上げの光の弾の値（`studyViewOf` の値と `time.gameTime`。数えない敵は null）は drawBoard の引数へ渡す。
   * 放つ演出の見た目には、金貨が弓兵・罠に換わる表示の値（今効いている換わる先・換わる先ごとの数と、フェーズの始まりが未表示の間だけターンの頭の数）も渡す。
   * 頭で「DEBUG MODE」のレイヤーも描く（debugModeLayer.js）。
   * 道を選ぶ前は、まだ決まっていない敵を見せないように、盤面を描かず地図の後ろの色だけを塗る。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @param {{ gameTime: number }} time エンジンが渡す時間（gameTime は炎のゆらぎと光の弾の回る角度に使う）
   * @returns {void}
   */
  draw(ctx, layer, time) {
    drawDebugModeLayer(ctx, layer);
    if (layer !== this.layer) return;
    const game = this.game;
    if (game.isRoutePending()) {
      drawMapBack(ctx, this.screen);
      return;
    }
    const animView = this.animator.view();
    const burn = this.battleShow?.boardLook() ?? animView.burn;
    // 演出の間の [] はルール層の値で置き換えない（?? で null のときだけ受ける）
    const columnFire = { columns: this.battleShow?.columnFires() ?? [...game.enemy.columnFires, ...animView.heldFires], gameTime: time.gameTime };
    const held = this.flow.isTurnStartPending(game) ? turnStartHeld(game.autoTroopStart().standing, game.stoneTroops()) : null;
    const emberLook = this.battleShow?.embers() ?? this.releaseShow.emberLook(game.emberCounts(), this.flow.isTurnStartPending(game) ? game.autoTroopStart().burned : null);
    const embers = emberLook === null ? null : { look: emberLook, gameTime: time.gameTime };
    const guardMarked = game.ailmentGuardsLeft() > 0
      || (this.battleShow !== null && this.battleShow.guardMarkHeld())
      || this.guardShow.isPending();
    const studyView = studyViewOf(enemySpecOf(game.config, game.enemy.typeId), game.enemy.study ?? null);
    const study = studyView === null ? null : { ...studyView, gameTime: time.gameTime };
    const waitingLook = this.waitingCards.look(time.gameTime);
    // 演出のシーンは外れたフレームも this.battleShow に残るので、有無ではなく描いているかで決める
    const waiting = this.battleShow?.drawsWaitingCards() ? { ...waitingLook, rest: [] } : waitingLook;
    const conv = game.config.muscleConversion;
    const enlist = { gauge: conv.gauge, per: conv.per, into: game.coinHero()?.enlist?.into ?? null, goods: this.goodsNow(), heldTurn: held === null ? goodsOf(null, 0) : game.turnStartGoods() };
    drawBoard(ctx, this.boardLayout(), game, boardUiFor(game, this.selection), animView, this.releaseShow.view(game.gauges, held === null ? null : held.counts, game.eliteBoost(), held === null ? null : held.extras, enlist), burn, this.enemyIdle.look(), this.flow.entranceLook(game), this.markCall.look(), this.siegeArrival.look(game.siegeEngine(), this.flow.isTurnStartPending(game)), rageMarkPickOf(this.layout.battle, game.enemy.typeId, game.enemyRage(), game.enemy, game.config), { look: this.charmShow.look(), idle: game.charmedTroops()?.idle ?? null }, this.deckPeek.look(), this.totalFlash.look(), this.legionArrival.look(game.legionView(), this.flow.isTurnStartPending(game)), this.burrowArrival.look(game.enemy.burrow?.waiting ?? 0, this.flow.isTurnStartPending(game)), this.guardShow.look(), guardMarked ? this.guardMarkBake : null, columnFire, this.lineShow.look(), study, waiting, embers, (card) => this.battleShow?.heldHero(card) ?? null);
    drawBanner(ctx, this.bannerLayout, this.flow.bannerLook(), {
      turn: game.battleTurn,
      enemyTypeId: game.enemy.typeId,
      intent: game.enemy.intent,
      countdown: game.attackCountdown(),
      siege: game.siegeEngine(),
      burrow: burrowIntentOf(game.enemy.burrow ?? null),
      vanish: game.stoneTroops()?.vanish ?? null,
      theftForecast: game.theftForecast(),
      stolenActions: this.stolenActions,
    });
  }
}
