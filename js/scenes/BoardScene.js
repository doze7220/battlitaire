/**
 * 責務: 盤面のシーン。入力を受けてルール層の操作を呼び、選択の状態とマウスを乗せている山札（入力の状態）を持ち（扱いは boardSelection.js）、山札の2枚目以降が持ち上がる動き（DeckPeek）を進め、札の合計が変わった合図（TotalFlash）を進めて光りを盤面へ渡し、view を呼んで盤面と合図を描くこと。
 * 操作の結果を anim に渡して時間を進め、行動を使い切った後に印の列の束をひとりでに放たせ、段階の管理（boardFlow.js）を進めて、TURN の表示で（石像が解けるターンは解ける見せ方に続けて）自動兵士を陣地に現し・商人など常駐の英雄が足した金貨の「+N」の印を出し（攻城兵器が出たターンは兵器の現れる動きも始め）、BATTLE! が終わったら攻防に入り待っていた兵の数（自動兵士の印の数・待っている精鋭を含む）を演出のシーンへ渡し、新しいゲームの始まりを中断データに保存し、中断データがあればそのターンの始まりへ戻して始めること。
 * 魅了の演出（CharmShow）を持ち、攻防の演出のシーンの onNextPhase で札を止め、TURN の表示の後に始め、その間は盤面の操作を受けず、見た目と待つ弾の値を盤面へ渡すこと。敵の左上の怒りマークを出すかと色を選んで盤面へ渡し（rageMarkPick.js）、3択の段階なら3択の画面を、ステージの始まりなら始まりの場面を積み、操作・連鎖のきっかけで効果音を鳴らし（soundCues.js）、積んだ演出のシーンから札が燃える段の盤面を読んで描き、TURN の区画でメニューの窓を積み、兵の焼き付けを init で作り destroy で手放すこと。「DEBUG MODE」のレイヤーも描く（debugModeLayer.js）。
 */
import { Engine, Scene } from 'oz';
import { drawDebugModeLayer } from './debugModeLayer.js';
import { Game } from '../rules/Game.js';
import { restoreGame } from '../rules/suspendData.js';
import { BattleShowScene } from './BattleShowScene.js';
import { UpgradeChoiceScene } from './UpgradeChoiceScene.js';
import { LineupIntroScene } from './LineupIntroScene.js';
import { saveSuspend } from './suspendStore.js';
import { snapshotBattle } from '../anim/battleSteps.js';
import { turnStartHeld } from '../anim/stoneShow.js';
import { createLayout } from '../view/layout.js';
import { drawBoard } from '../view/boardView.js';
import { BoardAnimator } from '../anim/boardAnimator.js';
import { ReleaseShow } from '../anim/releaseShow.js';
import { CharmShow } from '../anim/charmShow.js';
import { EnemyIdle } from '../anim/enemyIdle.js';
import { MarkCallShow } from '../anim/markCallShow.js';
import { SiegeArrival } from '../anim/siegeArrival.js';
import { releaseGeometry } from '../view/releaseLayout.js';
import { charmGeometry } from '../view/charmLayout.js';
import { snapshotBoard, buildPlanningMotion } from '../anim/planningMotion.js';
import { applyTap, boardUiFor, peekDecksFor } from './boardSelection.js';
import { DeckPeek } from '../anim/deckPeek.js';
import { TotalFlash, snapshotTotals, changedTotalIds } from '../anim/totalFlash.js';
import { playPlanningSe, playChainSe, playMarkReleaseSe } from './soundCues.js';
import { BoardFlow } from './boardFlow.js';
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
 * @property {{id: string, level: number}} [hero] その回の英雄の識別子とレベル（ゲームへ渡す。新しいゲームのときだけ渡される。中断データから戻すときは undefined で、中断データの英雄のまま）
 * @property {import('../rules/suspendData.js').SuspendData|null} [suspend] 中断データ（省略は null＝新しいゲーム。あれば rng・seed はその中のものを使い、渡した値は使わない）
 * @property {(target: { game: import('../rules/Game.js').Game, battleLayout: import('../view/layout.js').BattleLayout, bests: {today: {score: number, isNew: boolean}, best: {score: number, isNew: boolean}}|null }) => Scene} createResult 結果の画面のシーンを作る関数（攻防の演出のシーンへ、ベストだけを受け取る形にして渡す）
 * @property {(target: import('./boardDebug.js').BoardMenuTarget) => Scene} createMenu メニューの窓のシーンを作る関数（TURN の区画を押したとき、盤面の部品 { game, releaseShow, charmShow, flow, battleLayout } を渡して積む。使うかは関数の側が決める）
 * @property {import('../rules/config.js').Rules} [rules] ゲームに渡すルールの値（省略は config.js の RULES。デバッグ（`Engine.debug` が真）のゲームでは RULES と同じ形の写しが渡される）
 */

/** 盤面を表示し、置く・捨てる・控えに入れる・控えから置く・束の移し替え・放つをタップ／クリックで行い、段階の管理（boardFlow.js）を進めて、BATTLE! が終わったら攻防に入り、合図を描くシーン */
export class BoardScene extends Scene {
  /**
   * @param {BoardOptions} options オプション
   */
  constructor({ screen, layer, rng, seed, hero, suspend = null, createResult, createMenu, rules }) {
    super();
    /** @type {{id: string, level: number}|undefined} その回の英雄の識別子とレベル（ゲームへ渡す。新しいゲームのときだけ渡される） */
    this.hero = hero;
    /** @type {import('../rules/suspendData.js').SuspendData|null} 戻す中断データ（なければ null＝新しいゲーム） */
    this.suspend = suspend;
    /** @type {number|undefined} 敵の並びを決める種（整数。ゲームへ渡す。新しいゲームのときだけ渡される） */
    this.seed = seed;
    /** @type {import('../rules/config.js').Rules|undefined} ゲームに渡すルールの値（undefined なら Game の既定の RULES） */
    this.rules = rules;
    /** @type {(target: import('./boardDebug.js').BoardMenuTarget) => Scene} メニューの窓のシーンを作る関数（TURN の区画で、盤面の部品を渡して積む） */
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
    /** @type {BattleShowScene|null} 積んだ攻防の演出のシーン（なければ null。update の頭で外す） */
    this.battleShow = null;
    /** @type {ReleaseShow|null} 放つ演出（玉・段取りの間の兵。init で作る） */
    this.releaseShow = null;
    /** @type {CharmShow|null} 魅了の放つ演出（ターンの始めに魅了で放たれた札・玉。init で作る） */
    this.charmShow = null;
    /** @type {EnemyIdle|null} 段取りの間の敵の待機の動き（群れの敵・絵の敵の伸び縮み。init で作る） */
    this.enemyIdle = null;
    /** @type {MarkCallShow|null} 「混乱！」の文字の時計（init で作る） */
    this.markCall = null;
    /** @type {SiegeArrival|null} 段取りの間の攻城兵器の現れる動きの時計（init で作る） */
    this.siegeArrival = null;
    /** @type {import('../view/bannerLayout.js').BannerLayout|null} 合図の配置（init で作る） */
    this.bannerLayout = null;
    /** @type {BoardFlow|null} 盤面の段階の管理（スタートの待ち・ステージとフェーズの始まり・準備終了・BATTLE!。init で作る） */
    this.flow = null;
    /** @type {import('../view/troopBakes.js').TroopBakeSet|null} 兵の焼き付けの入れ物（init で作り destroy で手放す） */
    this.troopBakes = null;
    /** @type {number|null} マウスを乗せている山札の番号（押さずにマウスを動かした 'move' で決まり、'down'・'up' で消す。入力の状態なのでシーンが持ち、ルール層・描画には持たせない。なければ null） */
    this.hoverDeck = null;
    /** @type {boolean} ポインタを押しているか（押したまま動かす 'move' を、マウスを乗せている山札に数えないため） */
    this.pointerPressed = false;
    /** @type {DeckPeek|null} 山札の2枚目以降が持ち上がる動き（init で作る） */
    this.deckPeek = null;
    /** @type {TotalFlash|null} 合計が変わった札の右上の数字を光らせる時計（init で作る） */
    this.totalFlash = null;
  }

  /**
   * ゲームと画面の配置を作る。中断データ（this.suspend）があれば restoreGame で戻し（保存はしない）、段階の管理を作った後に resumeFrom を呼ぶ。
   * 戻すときは中断データの消去もしない。
   * なければ新しいゲームを作り（this.rules を設定として渡す。undefined なら Game の既定の RULES）、その回の英雄（this.hero。undefined なら Game の既定）も渡し、直後に最初のターンの始まりを中断データとして保存する（saveSuspend。デバッグでは何もしない）。
   * 配置は控えの枠の数を渡さずに作り（枠の数は描く・当たり・動きのたびにゲームの控えの長さから引く）、最後に兵の焼き付けを作る（destroy で手放す）。
   * 放つ演出（ReleaseShow）には、いまの陣地の石像の値（`game.stoneTroops()`。再開した石像の間・解けるターンを含む）を渡す。
   * 配置には、ルール層の基本の行動回数（config.baseActions）と、金貨のゲージのブロックの数として力こぶの換算の per（config.muscleConversion.per）を渡す。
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
      actionBlockCount: this.game.config.baseActions,
      coinBlockCount: this.game.config.muscleConversion.per,
    });
    this.selection = null;
    this.lastResult = null;
    this.animator = new BoardAnimator();
    this.battleShow = null;
    this.releaseShow = new ReleaseShow(this.layout.battle.troops, this.game.stoneTroops());
    this.charmShow = new CharmShow();
    this.deckPeek = new DeckPeek();
    this.totalFlash = new TotalFlash();
    this.hoverDeck = null;
    this.pointerPressed = false;
    this.enemyIdle = new EnemyIdle();
    this.markCall = new MarkCallShow();
    this.siegeArrival = new SiegeArrival();
    this.bannerLayout = createBannerLayout(this.layout);
    this.flow = new BoardFlow(this.bannerLayout.enemyEntryDX);
    if (this.suspend !== null) this.flow.resumeFrom(this.game);
    this.troopBakes = createTroopBakes(this.layout.battle);
  }

  /**
   * 兵の焼き付けを手放す（あれば dispose して null に戻す。ほかの処理はしない）。
   * @returns {void}
   */
  destroy() {
    if (this.troopBakes !== null) {
      this.troopBakes.dispose();
      this.troopBakes = null;
    }
  }

  /**
   * 動きの時計に dt（ミリ秒）を足して進める（dt はエンジンが渡した値をそのまま足し、倍率は掛けない。ルール層の状態は変えない）。
   * 放つ演出の時計・魅了の演出の時計（連鎖の効果音も同じく鳴らす）・「混乱！」の時計も進め（「混乱！」が消えるまで準備終了を待つ）、進めた直後に、その間に玉に変わった札の序数ごとに連鎖の効果音を鳴らす。
   * 攻城兵器の現れる動きの時計（SiegeArrival）も進める。
   * 山札の持ち上がる動き（DeckPeek）を、持ち上げて見せる山札（`peekDecksFor`）で進める。
   * 札の合計が変わった合図の時計（TotalFlash）も進める。
   * 最後に、札の移動・山札のめくれ・玉に変わる前の札・玉・兵が全部止まっているかを段階の管理（BoardFlow.update）に渡して進め、'battle'（BATTLE! が終わった）と返されたら攻防に入り（startBattle）、'turn'（TURN の表示を出した）と返されたら解ける石像と自動兵士を陣地に現し（ReleaseShow.startTurn。量はルール層の autoTroopGains・stoneTroops・heroIncome の金貨のゲージの量）、'mark'（ひとりでに放つ）と返されたら releaseMarked を呼び、'charm'（魅了の札が止まって待っている）と返されたら魅了の演出を始めて放つ音を鳴らし、'lineup'（ステージの始まり）と返されたら始まりの場面のシーンを積む。魅了の演出が動いている間は札・玉・兵の動きが止まっていないものとして段階の管理へ渡す。
   * 敵の待機の動き（EnemyIdle）には、群れの体の数を bodyCount(hordeHpOf(敵), game.enemyUnitPoints())（bodyHp.js・bodyPoints.js）で求めて渡す。
   * 頭で `this.battleShow` を外し（update は最前面のときだけ呼ばれるので、攻防の演出のシーンが外れた後になる）、ゲームが3択の段階（再開・DEBUG の「3択を出す」）なら3択の画面を積んで戻る。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    this.battleShow = null; // update は最前面のときだけ呼ばれる＝演出のシーンが外れた後
    if (this.game.isChoosingUpgrade()) {
      Engine.pushScene(this.createUpgradeChoice());
      return;
    }
    this.animator.update(dt);
    this.deckPeek.update(dt, peekDecksFor(this.game, this.selection, this.hoverDeck));
    this.totalFlash.update(dt);
    this.releaseShow.update(dt);
    this.charmShow.update(dt);
    this.markCall.update(dt);
    this.siegeArrival.update(dt);
    this.enemyIdle.update(dt, this.game.enemy.typeId, bodyCount(hordeHpOf(this.game.enemy), this.game.enemyUnitPoints()));
    for (const ordinal of this.releaseShow.chainCuesInLastUpdate()) playChainSe(ordinal);
    for (const ordinal of this.charmShow.chainCuesInLastUpdate()) playChainSe(ordinal);
    const boardIdle = !this.animator.isBusy() && !this.releaseShow.isBusy() && !this.markCall.isBusy() && !this.charmShow.isRunning();
    const flowEvent = this.flow.update(dt, this.game, boardIdle, this.charmShow.isPending());
    if (flowEvent === 'battle') this.startBattle();
    else if (flowEvent === 'lineup') Engine.pushScene(this.createLineupIntro());
    else if (flowEvent === 'turn') {
      this.releaseShow.startTurn(this.game.autoTroopGains(), this.game.stoneTroops(), this.game.heroIncome()[this.game.config.muscleConversion.gauge] ?? 0);
      this.siegeArrival.start(this.game.siegeEngine());
    } else if (flowEvent === 'charm') {
      this.charmShow.start();
      playMarkReleaseSe();
    } else if (flowEvent === 'mark') this.releaseMarked();
  }

  /**
   * 次のフェーズへ進めた後（攻防の演出のシーンが呼ぶ。`BattleShowScene` の `onNextPhase`）、魅了で放った束があれば、その札を元の場所に止めて待つ（`CharmShow.hold`。TURN の表示が終わってから `'charm'` で動き出す）。
   * 飛ぶ先は `charmGeometry`（`game.charmedTroops()` は `charmMarked` が入れた値で、魅了が起きたときは null でない）。魅了がない・空振り（`release` が null）なら何もしない。
   * @param {import('../rules/Game.js').NextPhaseResult} next 次のフェーズへ進めた結果
   * @returns {void}
   */
  onNextPhase(next) {
    const release = next.charm?.release ?? null;
    if (release === null) return;
    const game = this.game;
    this.charmShow.hold(release, charmGeometry(this.layout, release, game.enemy.typeId, game.charmedTroops(), game.config.muscleConversion.gauge));
  }

  /**
   * ひとりでに放つ（段階の管理が 'mark' を返したとき）。ルール層の releaseMarked を呼び、放った束を自分で放つのと同じ音・動き・放つ演出で見せ、その列の上に「混乱！」の時計を始める。空振り（放つ束がない）なら何も見せない。
   * @returns {void}
   */
  releaseMarked() {
    const before = snapshotBoard(this.game);
    const result = this.game.releaseMarked();
    if (result === null || result.release === null) return;
    this.lastResult = result.release;
    playMarkReleaseSe();
    this.markCall.start(result.kind, result.columnIndex);
    this.showPlanningResult(result.release, before);
  }

  /**
   * 段取りの操作の結果を、盤面の動き（札の移動・めくれ・詰め直し）と、放つ結果なら放つ演出へ渡す（タップと、ひとりでに放つの共通）。
   * 放つ結果なら、放つ演出の配置（releaseGeometry）へ、玉ごとのゲージ（`result.sequence` の `gauge`。区切りと英雄）・金貨のゲージの識別子（config.muscleConversion.gauge）と4スートそろいの玉のゲージの識別子（allSuits の各 gauge）を渡す。
   * 操作の前の合計の写し（beforeTotals）があり、結果が放つ（'release'）でないときだけ、合計が変わったすでに列にあった札の光りを始める（`changedTotalIds`。放つときと、ひとりでに放つ道（写しを渡さない）は光らせない）。
   * @param {import('../rules/planningResults.js').PlanningResult} result 操作の結果
   * @param {import('../anim/planningMotion.js').BoardSnapshot} before 操作の前の盤面の写し
   * @param {Map<number, import('../anim/totalFlash.js').TotalEntry>|null} [beforeTotals] 操作の前の札の合計の写し（省く・null は光らせない）
   * @returns {void}
   */
  showPlanningResult(result, before, beforeTotals = null) {
    const game = this.game;
    this.animator.start(buildPlanningMotion(result, before, snapshotBoard(game), this.layout));
    if (beforeTotals !== null && result.type !== 'release') {
      this.totalFlash.start(changedTotalIds(beforeTotals, snapshotTotals(game)));
    }
    if (result.type === 'release') {
      this.releaseShow.start(
        result,
        releaseGeometry(
          this.layout,
          result.columnIndex,
          result.cards.length,
          result.sequence.map((p) => p.gauge),
          game.config.muscleConversion.gauge,
          result.allSuits === null ? [] : result.allSuits.parts.map((p) => p.gauge),
        ),
      );
    }
  }

  /**
   * 始まりの場面のシーンを作る（段階の管理が 'lineup' を返したとき update が積む。作るだけで積まない）。閉じたとき段階の管理の `closeLineup` を呼ぶ。
   * @returns {LineupIntroScene} 始まりの場面のシーン
   */
  createLineupIntro() {
    return new LineupIntroScene({ layer: this.layer, game: this.game, layout: this.layout, onClose: () => this.flow.closeLineup() });
  }

  /**
   * 3択の画面のシーンを作る（攻防の演出のシーンの敵を倒した後のタップと、update の頭の3択の段階の道が使う。作るだけで積まない）。
   * @returns {UpgradeChoiceScene} 3択の画面のシーン
   */
  createUpgradeChoice() {
    return new UpgradeChoiceScene({ layer: this.layer, game: this.game, layout: this.layout });
  }

  /**
   * 攻防に入る（BATTLE! が消えたとき update が呼ぶ。攻防の前の値の写し → 待っている兵の数（自動兵士の印のある数・待っている精鋭も） → 攻防の解決 → 放つ演出の作り直し（攻防の解決の後の `game.stoneTroops()` を渡す。視線の攻防の後は石のまま、解けたターンの攻防の後は null。作り直すので、解けた後の石像の絵は次のフェーズへ持ち越さない） → 攻防の演出のシーンを積む）。
   * 攻防を解決できなければ何もしない。
   * @returns {void}
   */
  startBattle() {
    const game = this.game;
    const battleBefore = snapshotBattle(game);
    const waiting = this.releaseShow.waitingCounts();
    const waitingAuto = this.releaseShow.waitingAutoCounts();
    const waitingElites = this.releaseShow.waitingElites();
    this.lastResult = game.resolveBattle();
    if (this.lastResult === null) return;
    this.releaseShow = new ReleaseShow(this.layout.battle.troops, game.stoneTroops()); // 次のフェーズは生きた兵のいない状態から（石像は残っていれば置く）
    this.battleShow = new BattleShowScene({
      layer: this.layer,
      game,
      layout: this.layout,
      before: battleBefore,
      result: this.lastResult,
      createResult: (bests) => this.createResult({ game, battleLayout: this.layout.battle, bests }),
      createUpgradeChoice: () => this.createUpgradeChoice(),
      waiting,
      waitingAuto,
      waitingElites,
      onNextPhase: (next) => this.onNextPhase(next),
    });
    Engine.pushScene(this.battleShow);
  }

  /**
   * マウスを乗せている山札を入力から決める（状態はこのシーンの `hoverDeck`・`pointerPressed` だけ変える。ルール層の操作は呼ばない）。
   * 押さずに動かした 'move'（マウス）で決まり、'down'・'up' で消す。最前面のシーンが替わった直後は 'down' のない 'move'・'up' が届くことがある（`oz/ENGINE_API.md`）ので、タッチでも 'move' で入ることがあるが、指を離した 'up' で消す。
   * ただし 'up' が届かない道（余白から指を滑らせて入ったとき。`oz/ENGINE_API.md` 入力の章）では、次のタップの 'down' まで残ることがある（エンジンはマウスとタッチの区別を渡さない。マウスは次に動かせばまた入る）。
   * 'down' で別のシーン（メニューの窓）を積むときは、その押下の 'up' が積んだシーンに届いて盤面のシーンには届かないので、積む前に `onPointer` が `pointerPressed` と `hoverDeck` を戻す（戻さないと盤面へ戻った後も押していることになり、'move' が無視され続ける）。
   * @param {{ type: string, x: number, y: number }} pointer ポインタ入力
   * @returns {void}
   */
  trackHover(pointer) {
    if (pointer.type === 'down') {
      this.pointerPressed = true;
      this.hoverDeck = null;
    } else if (pointer.type === 'up') {
      this.pointerPressed = false;
      this.hoverDeck = null;
    } else if (pointer.type === 'move' && !this.pointerPressed) {
      const hit = this.layout.hitTest(pointer.x, pointer.y, this.game.columns.map((col) => col.length), this.game.hand.length);
      this.hoverDeck = hit !== null && hit.kind === 'deck' ? hit.index : null;
    }
  }

  /**
   * 最初に、マウスを乗せている山札を決める（trackHover。どの入力でも）。そのあと押したとき（'down'）だけ処理する。最初に、TURN の区画（段階の管理の canOpenMenu が真で layout.turnHitTest に当たる）なら盤面の部品（game・releaseShow・charmShow・flow）を渡してメニューの窓を積んで戻る（積む前に pointerPressed を偽・hoverDeck を null に戻す。その押下を離す 'up' はメニューのシーンが受け取り、盤面のシーンには届かないため。選択・盤面の操作・ルール層の操作には触れない。札が動いている間でも開ける）。
   * 操作の前に札の合計の写し（snapshotTotals）を取り、操作の結果と一緒に showPlanningResult へ渡す。
   * 次に、札の動き・山札のめくれ・玉に変わる前の札が残っている間は無視する。
   * 魅了の演出が待っている・動いている間は何もしない（段取りの操作を受けない）。
   * 行動が残っていれば、玉と兵の動きの間は無視しない。
   * 続けて段階の管理（BoardFlow.tap）に渡し、準備終了ならそのタップで BATTLE! を始める。合図が出ている間・始まりの待ちの間（false が返る）は選択を外して戻る。
   * 行動を使い切っていれば選択を外して戻る。
   * それ以外は、当たった場所に応じてルール層の操作を呼ぶ（選択の扱いは boardSelection.js）。操作が成り立ったときに効果音を鳴らす（soundCues.js）。
   * @param {{ type: string, x: number, y: number }} pointer ポインタ入力
   * @returns {void}
   */
  onPointer(pointer) {
    this.trackHover(pointer);
    if (pointer.type !== 'down') return;
    if (this.flow.canOpenMenu(this.game) && this.layout.turnHitTest(pointer.x, pointer.y)) {
      // メニューを閉じる 'up' はメニューのシーンが受け取り、ここへは届かないので、押している状態を先に戻す
      this.pointerPressed = false;
      this.hoverDeck = null;
      Engine.pushScene(this.createMenu({ game: this.game, releaseShow: this.releaseShow, charmShow: this.charmShow, flow: this.flow, battleLayout: this.layout.battle }));
      return;
    }
    if (this.animator.isBusy() || this.releaseShow.isHoldingCards() || this.charmShow.isPending() || this.charmShow.isRunning()) return;
    const game = this.game;
    if (!this.flow.tap(game)) { this.selection = null; return; }
    if (game.isOutOfActions()) {
      this.selection = null;
      return;
    }
    const hit = this.layout.hitTest(pointer.x, pointer.y, game.columns.map((col) => col.length), game.hand.length);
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
   * ルール層の問い合わせと anim の見た目の値から盤面を描く（状態は変えない）。
   * 攻防の演出のシーンを積んでいれば、その `boardLook()`（燃える段の盤面の見た目。なければ null）を読んで `drawBoard` に渡す。
   * 人数の表示には、フェーズの始まりを出すまで（自動兵士・解ける石像がまだ現れていない間）だけ、引く量（`turnStartHeld(autoTroopGains, stoneTroops)` の `counts`・`extras`）を放つ演出の見た目へ渡す（石像がなければ自動兵士の量そのもの・上振れは引かない）。
   * 盤面の最後に、段階の管理の敵の入りの見た目と「混乱！」の見た目を渡し、その上に合図（準備終了・BATTLE!・フェーズの始まり）を描く。
   * 攻城兵器の現れる見た目（`siegeArrival.look`）も drawBoard へ渡す。
   * 魅了の見た目（`charmShow.look()`）と待つ弾の値（`game.charmedTroops()` の `idle`。なければ null）も drawBoard の末尾へ渡す（魅了のない敵・ターンでは look も idle も null で今と同じ描画）。
   * 敵の左上の怒りマーク（激昂は赤・猪の親子の怒りの局面はオレンジ）は毎回 rageMarkPickOf で選んで drawBoard の末尾へ渡す（DEBUG でターン・激昂の値・HP を変えると次の描画からすぐ出る・消える）。
   * 山札の持ち上がりの割合（`deckPeek.look()`）と、札の合計の光りの強さ（`totalFlash.look()`）も drawBoard の末尾へ渡す。
   * 頭で「DEBUG MODE」のレイヤーも描く（debugModeLayer.js）。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @returns {void}
   */
  draw(ctx, layer) {
    drawDebugModeLayer(ctx, layer);
    if (layer !== this.layer) return;
    const game = this.game;
    const burn = this.battleShow === null ? null : this.battleShow.boardLook();
    const held = this.flow.isTurnStartPending(game) ? turnStartHeld(game.autoTroopGains(), game.stoneTroops()) : null;
    drawBoard(ctx, this.layout, game, boardUiFor(game, this.selection, this.hoverDeck), this.animator.view(), this.releaseShow.view(game.gauges, held === null ? null : held.counts, game.eliteBoost(), held === null ? null : held.extras), burn, this.enemyIdle.look(), this.flow.entranceLook(game), this.markCall.look(), this.siegeArrival.look(game.siegeEngine(), this.flow.isTurnStartPending(game)), rageMarkPickOf(this.layout.battle, game.enemy.typeId, game.enemyRage(), game.enemy), { look: this.charmShow.look(), idle: game.charmedTroops()?.idle ?? null }, this.deckPeek.look(), this.totalFlash.look());
    drawBanner(ctx, this.bannerLayout, this.flow.bannerLook(), {
      turn: game.battleTurn,
      enemyTypeId: game.enemy.typeId,
      intent: game.enemy.intent,
      countdown: game.attackCountdown(),
      siege: game.siegeEngine(),
      vanish: game.stoneTroops()?.vanish ?? null,
    });
  }
}
