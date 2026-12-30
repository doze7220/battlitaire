/**
 * 責務: 攻防の演出のシーン。結果を anim に渡して時間を進め、敵のせりふを消すタップ・英雄の姿が変わる見せ方と変身の演出を飛ばすタップ・敵を倒した後のタップだけを受けること（演出の途中のタップは、せりふが出ていれば消し、なければ姿が変わる見せ方を終わりまで飛ばし、それもなければ変身の演出を終わりまで飛ばして鳴っている音を止め、ほかは何もしない）。英雄の姿が変わる攻防は、兵の動きとせりふの後に中央の札で変わる見せ方を進め、終わるまで先へ進まないこと（`isSettled`）。敵が次の形態へ変身する攻防は、兵の動きとせりふの後に変身の時計を進めて（回っている光の弾があれば吸い込みから）吸い込みの音と変身の音を鳴らし（soundCues.js）、次のフェーズへ進むときに次の形態の曲を始めること（musicFlow.js）。
 * 終わったら（敵が生きていれば）次のフェーズへ進めて（ターンの始まりを中断データに保存して）戻る／敵を倒したときは内訳が出そろった後のタップで3択を始めて（3択の段階を保存して）3択の画面を開く口を呼ぶか、クリアの報酬の段階なら報酬の画面を開く口を呼ぶか、決着（クリア）していれば結果の画面を積む（経験値が入っていれば先に経験値の画面を開く口を呼ぶ）／決着（負け・クリア）が出たとき中断データを消してベストを記録し（bestStore.js。報酬の段階では決着の時点で記録と保存が済んでいるのでしない。ベストに続けて、入った経験値も記録する。heroStore.js）、負けはすぐ結果の画面を積み、見た目の値を view に渡して描き、背面の盤面のシーンへ札が燃える段の盤面の見た目・火の列・「防いだ！」がまだ出ていないか・中央の札を描いているかを答えること。
 * 敵の左上の怒りマークは攻防の前の状態から init で1回だけ選んで渡し（rageMarkPick.js）、攻防のきっかけで効果音を鳴らし（soundCues.js。当たりの音の間引きを攻防ごとに1つ持って時計を進める。hitSeGate.js。燃える音の間引きは盤面のシーンから受け取り、時計を進める。burnSeGate.js）、HP が 0 になった瞬間に BGM を止め、決着と敵の撃破の表示でファンファーレを頼み、曲の時計を進めること（musicFlow.js）。設定の演出の速さで時間を進めること。攻防の後まで待つ札の中央に並ぶ分（渡された WaitingCards）を次のフェーズ・3択へ進むまで描かせ、敵を倒した・決着のときは消すこと。
 */
import { Engine, Scene } from 'oz';
import { saveSuspend, clearSuspend } from './suspendStore.js';
import { recordBestScores } from './bestStore.js';
import { recordedHeroRaises, grantRecordedHeroExp } from './heroStore.js';
import { playBattleCueSe, playAbsorbSe, playTransformSe, stopTransformSe, playHeroChangeSe } from './soundCues.js';
import { HitSeGate } from './hitSeGate.js';
import { updateMusic, stopMusicOnKnockout, playBattleMusic, playOutcomeMusic } from './musicFlow.js';
import { battleSpeedRate } from './settingsStore.js';
import { buildBattleSteps } from '../anim/battleSteps.js';
import { buildBattleTimeline } from '../anim/battleTimeline.js';
import { BattleDirector } from '../anim/battleDirector.js';
import { DefeatTally } from '../anim/defeatTally.js';
import { TransformShow } from '../anim/transformShow.js';
import { HeroChangeShow } from '../anim/heroChangeShow.js';
import { emberLookOf } from '../anim/emberShow.js';
import { rageMarkPickOf } from './rageMarkPick.js';
import { enemySpecOf, isBossSpec } from '../rules/enemyTypes.js';
import { heroSlotOf } from '../rules/card.js';
import { studyViewOf } from '../rules/enemyStudy.js';
import { drawBattleShow } from '../view/battleShowView.js';
import { openTransformBakes } from '../view/transformView.js';
import { defeatScoreLines } from '../view/scoreText.js';

/**
 * @typedef {Object} BattleShowOptions BattleShowScene に渡すオプション
 * @property {string} layer 描くレイヤー名
 * @property {import('../rules/Game.js').Game} game ルール層のゲーム（次のフェーズの操作・3択の段階への移行・集計とゲームの種の読み取りなどに使う）
 * @property {import('../view/layout.js').Layout} layout 画面の配置（`BoardScene.js` の `boardLayout()` が返す、列の部分が今の列の数の配置。`BoardScene` の `this.layout` とは列の部分が違いうる）
 * @property {import('../anim/battleSteps.js').BattleSnapshot} before 攻防の前の値の写し
 * @property {import('../rules/Game.js').BattleResult} result game.resolveBattle() の戻り値
 * @property {(bests: {today: {score: number, isNew: boolean}, best: {score: number, isNew: boolean}}|null) => Scene} createResult 結果の画面のシーンを作る関数（決着（負け・クリア）が出たとき、記録したベスト（デバッグは null）を渡して積む）
 * @property {() => void} openUpgradeChoice 3択の画面を開く口（盤面の `openUpgradeChoice`。経験値が入っていれば経験値の画面が先に出る。敵を倒した後のタップで呼ぶ）
 * @property {(onDone: () => void) => void} openHeroExp 経験値の画面を開く口（盤面の `openHeroExp`。報酬のないクリアで経験値が入っているときに呼ぶ）
 * @property {() => void} openReward クリアの報酬の画面を開く口（盤面の `openClearReward`。報酬の段階で敵を倒した後のタップで呼ぶ）
 * @property {{attack: number, defense: number, heal: number}} waiting 段取りの間に陣地で待っていた兵の数（時間割へ引き継ぐ）
 * @property {{attack: number, defense: number, heal: number}} [waitingAuto] 待っていた兵のうち自動兵士の印のある数（時間割へ引き継ぐ。見た目だけ。省略は 0・0・0）
 * @property {{attack: Array<{index: number, points: number, hero?: string|null}>, defense: Array<{index: number, points: number, hero?: string|null}>, heal: Array<{index: number, points: number, hero?: string|null}>}} [waitingElites] 待っていた精鋭（番号と1体のポイント。時間割へ引き継ぐ。英雄は `hero`（姿の識別子）を持つ（`campTroops.js` の `eliteUnits()` の値をそのまま時間割へ引き継ぐ）。省略は空の並び3つ）
 * @property {{attack: number[], defense: number[], heal: number[]}} [waitingConverted] 待っていた兵のうち行き先が変わった兵の番号（時間割へ引き継ぐ。見た目だけ。省略は空の並び3つ）
 * @property {((next: import('../rules/Game.js').NextPhaseResult) => void)|null} [onNextPhase] 次のフェーズへ進めて保存した後・この演出のシーンを外す前に呼ぶ関数（盤面のシーンが、待っていた札を行き先へ動かし（`next.settledJokers`）、`next.charm` の魅了の演出を準備するために使う。省略は null＝呼ばない）
 * @property {import('../anim/waitingCards.js').WaitingCards} waitingCards 攻防の後まで待つ札の動き（盤面のシーンが持つもの。この演出の間は、中央に並ぶ札をこのシーンが描く）
 * @property {import('../view/waitingCardLayout.js').WaitingCardLayout} waitingCardLayout 中央の札の配置（姿が変わる見せ方で、見本の札を足す・消すときに使う）
 * @property {import('./burnSeGate.js').BurnSeGate} burnSeGate 燃える音の間引き（盤面のシーンが持つもの。この演出の間は、このシーンが時計を進める）
 */

/** 攻防の出来事を最上段の兵の動きで見せ、終わったら次のフェーズへ進む／3択・結果の画面（決着の負け・クリア）を積むシーン（盤面のシーンの上に積む） */
export class BattleShowScene extends Scene {
  /**
   * @param {BattleShowOptions} options オプション
   */
  constructor({ layer, game, layout, before, result, createResult, openUpgradeChoice, openHeroExp, openReward, waiting, waitingAuto = { attack: 0, defense: 0, heal: 0 }, waitingElites = { attack: [], defense: [], heal: [] }, waitingConverted = { attack: [], defense: [], heal: [] }, onNextPhase = null, waitingCards, waitingCardLayout, burnSeGate }) {
    super();
    /** @type {string} 描くレイヤー名 */
    this.layer = layer;
    /** @type {import('../rules/Game.js').Game} ルール層のゲーム */
    this.game = game;
    /** @type {import('../view/layout.js').Layout} 画面の配置 */
    this.layout = layout;
    /** @type {import('../anim/battleSteps.js').BattleSnapshot} 攻防の前の値の写し */
    this.before = before;
    /** @type {import('../rules/Game.js').BattleResult} 攻防の結果 */
    this.result = result;
    /** @type {(bests: {today: {score: number, isNew: boolean}, best: {score: number, isNew: boolean}}|null) => Scene} 結果の画面のシーンを作る関数 */
    this.createResult = createResult;
    /** @type {() => void} 3択の画面を開く口 */
    this.openUpgradeChoice = openUpgradeChoice;
    /** @type {(onDone: () => void) => void} 経験値の画面を開く口 */
    this.openHeroExp = openHeroExp;
    /** @type {() => void} クリアの報酬の画面を開く口 */
    this.openReward = openReward;
    /** @type {{attack: number, defense: number, heal: number}} 段取りの間に待っていた兵の数 */
    this.waiting = waiting;
    /** @type {{attack: number, defense: number, heal: number}} 待っていた兵のうち自動兵士の印のある数（見た目だけ） */
    this.waitingAuto = waitingAuto;
    /** @type {{attack: Array<{index: number, points: number}>, defense: Array<{index: number, points: number}>, heal: Array<{index: number, points: number}>}} 待っていた精鋭（番号と1体のポイント） */
    this.waitingElites = waitingElites;
    /** @type {{attack: number[], defense: number[], heal: number[]}} 待っていた兵のうち行き先が変わった兵の番号（見た目だけ） */
    this.waitingConverted = waitingConverted;
    /** @type {((next: import('../rules/Game.js').NextPhaseResult) => void)|null} 次のフェーズへ進めて保存した後に呼ぶ関数（呼ばないなら null） */
    this.onNextPhase = onNextPhase;
    /** @type {import('../anim/waitingCards.js').WaitingCards} 攻防の後まで待つ札の動き（盤面のシーンが持つもの） */
    this.waitingCards = waitingCards;
    /** @type {import('../view/waitingCardLayout.js').WaitingCardLayout} 中央の札の配置 */
    this.waitingCardLayout = waitingCardLayout;
    /** @type {import('./burnSeGate.js').BurnSeGate} 燃える音の間引き（盤面のシーンが持つもの） */
    this.burnSeGate = burnSeGate;
    /** @type {boolean} 中央に並ぶ札をこのシーンが描いているか（次のフェーズ・3択へ進むために外す前に偽にする） */
    this.waitingCardsShown = true;
    /** @type {BattleDirector|null} 演出全体の管理（init で作る） */
    this.director = null;
    /** @type {HitSeGate|null} 当たりの音の間引き（init で作る。攻防ごとに新しくなる） */
    this.hitSeGate = null;
    /** @type {DefeatTally|null} 敵を倒したときの内訳が順に出る動き（敵を倒したときだけ init で作る） */
    this.tally = null;
    /** @type {TransformShow|null} 変身の演出の時計（敵が次の形態へ変身する攻防だけ init で作る） */
    this.transformShow = null;
    /** @type {HeroChangeShow|null} 姿が変わる見せ方の時計（見せる変化がある攻防だけ init で作る） */
    this.heroChangeShow = null;
    /** @type {boolean} 変わる英雄の札の値を新しい姿に替えたか（`heldHero` が読む。見せない攻防は最後まで偽） */
    this.heroSwapped = false;
    /** @type {boolean} 姿が変わる見せ方を最後まで済ませたか（時計が終わり、値を替えて見本の札を消した後に真） */
    this.heroChangeDone = false;
    /** @type {import('../view/transformView.js').TransformBakes|null} 変身の演出の影の焼き付け（変身する攻防だけ init で作り、destroy で手放す） */
    this.transformBakes = null;
    /** @type {import('../view/rageMarkView.js').RageMarkPick|null} 敵の左上に出す怒りマーク（攻防の前の状態で init が1回だけ選ぶ。出さないなら null） */
    this.rageMark = null;
    /** @type {boolean} 決着（負け・クリア）・敵を倒したときのファンファーレを頼み済みか（音を鳴らす・中断データを消すのを1回に限るためだけに使い、演出の進み方には使わない） */
    this.outcomeSePlayed = false;
    /** @type {boolean} 結果の画面を積み済みか（積むのを1回に限るためだけに使う） */
    this.resultPushed = false;
    /** @type {boolean} この攻防で HP が 0 になって BGM を止め済みか（止めるのを1回に限るためだけに使う） */
    this.bgmStopped = false;
    /** @type {number} 演出の時計に足す時間の倍率（設定の演出の速さ。init で攻防ごとに1回読む） */
    this.speedRate = 1;
    /** @type {{ today: { score: number, isNew: boolean }, best: { score: number, isNew: boolean } }|null} 決着（負け・クリア）で記録したベスト（決着するまで・デバッグは null） */
    this.bests = null;
  }

  /**
   * 演出の管理を作る（シーンの操作はしない）。敵の左上の怒りマークを攻防の前の写し（種類・HP・親子の HP）から1回だけ選ぶ（攻防の途中で最後のうり坊が倒れても金色の怒りマークは出ない）。待っていた兵の数（自動兵士の印のある数・行き先が変わった兵の番号・待っていた精鋭を含む）を時間割へ渡し、設定の演出の速さの倍率を1回読む（次の攻防から効く。演出の途中ではメニューを開けない）。当たりの音の間引き（HitSeGate）を作る（燃える音の間引きは作らず、渡されたものを使う）。敵を倒したときだけ内訳の動き（DefeatTally）を作る。姿が変わる見せ方をする攻防（`result.heroChangeShown` が真で `result.heroChanges` がある）だけ、その時計を作る。変身する攻防（`result.transform` がある）だけ、敵を立ったまま残す時間割にして、変身の時計と影の焼き付けを作る。群れの敵の配置は troopsFor で引く。
   * @returns {void}
   */
  init() {
    this.speedRate = battleSpeedRate();
    this.hitSeGate = new HitSeGate();
    const troopLayout = this.layout.battle.troopsFor(this.before.enemyTypeId);
    const steps = buildBattleSteps(this.result, this.before);
    this.director = new BattleDirector({
      timeline: buildBattleTimeline(steps, this.before, troopLayout, this.layout, this.waiting, this.waitingAuto, this.waitingElites, this.waitingConverted, this.result.line, this.result.countUps, this.result.transform !== null),
      result: this.result,
      before: this.before,
    });
    this.tally = this.result.defeat !== null ? new DefeatTally(defeatScoreLines(this.result.defeat.score).length) : null;
    if (this.result.heroChangeShown && this.result.heroChanges.length > 0) this.heroChangeShow = new HeroChangeShow();
    if (this.result.transform !== null) {
      this.transformShow = new TransformShow();
      this.transformBakes = openTransformBakes(this.layout.battle, this.before.enemyTypeId, this.result.transform.typeId);
    }
    this.rageMark = rageMarkPickOf(this.layout.battle, this.before.enemyTypeId, this.game.enemyRage(), { hp: this.before.enemyHp, parts: this.before.enemyParts }, this.game.config);
  }

  /**
   * 変身の影の焼き付けを手放す（変身しない攻防は何もしない）。
   * @returns {void}
   */
  destroy() {
    if (this.transformBakes !== null) this.transformBakes.dispose();
    this.transformBakes = null;
  }

  /**
   * 背面の盤面のシーンが読む、札が燃える段の盤面の見た目を答える（状態は変えない）。
   * @returns {import('../anim/burnTrack.js').BurnBoardLook|null} 見た目（燃える段でなければ null）
   */
  boardLook() {
    return this.director === null ? null : this.director.boardView();
  }

  /**
   * 背面の盤面のシーンが読む、演出の間に見せる火の列を答える（状態は変えない）。演出の管理を作る前は攻防の前の写しの火
   * （攻防の計算の直後に、新しい火が先に見えないようにする）。
   * @returns {number[]|null} 火のある列の番号の並び（演出が終わったら null＝ルール層の火を描く）
   */
  columnFires() {
    return this.director === null ? this.before.columnFires : this.director.columnFires();
  }

  /**
   * 背面の盤面のシーンが読む、演出の間に見せる残り火の見た目を答える（状態は変えない）。演出の管理を作る前は攻防の前の写しの火
   * （攻防の計算の直後に、新しい火が先に見えないようにする）。
   * @returns {import('../anim/emberShow.js').EmberLook|null} 火を持たない敵・演出が終わった後は null（盤面の炎を描く）
   */
  embers() {
    return this.director === null ? emberLookOf(this.before.embers, [], null, 0) : this.director.embers();
  }

  /**
   * 背面の盤面のシーンが読む、「防いだ！」がこの攻防でまだ出ていないかを答える（状態は変えない）。
   * @returns {boolean} まだ出ていなければ true（防いでいない攻防は false）
   */
  guardMarkHeld() {
    return this.director !== null && this.director.guardMarkHeld();
  }

  /**
   * 背面の盤面のシーンが読む、中央に並ぶ待つ札（`WaitingCards.look()` の `rest`）をこのシーンが描いているかを答える（状態は変えない）。
   * 真の間は盤面は `rest` を描かない（二重に描くと光が濃くなる）。このシーンを外すフレームも `draw` は来るので、盤面はシーンの有無ではなくこの答えで決める。
   * @returns {boolean} このシーンが描いていれば true
   */
  drawsWaitingCards() {
    return this.waitingCardsShown;
  }

  /**
   * 背面の盤面のシーンが読む、その札にまだ出しておく変わる前の英雄の値を答える（状態は変えない）。新しい姿に替える前で、札の枠が変わる枠なら `from`。
   * 負けた攻防は替えないので、最後まで `from`。
   * @param {import('../rules/card.js').Card} card 札
   * @returns {import('../rules/heroes.js').JokerHero|null} 変わる前の値（ルール層の今の値を描いてよい札は null）
   */
  heldHero(card) {
    if (this.heroSwapped) return null;
    const slot = heroSlotOf(card);
    if (slot === null) return null;
    return this.result.heroChanges.find((change) => change.slot === slot)?.from ?? null;
  }

  /**
   * 攻防が落ち着いたか（状態は変えない）。兵の動きが終わってせりふが消え（`director.isFinished()`）、見せる姿の変化がないか、変わる見せ方を済ませている。
   * 内訳・ファンファーレと札を消す所・変身の始まり・次のフェーズ・タップの続きは、`director.isFinished()` でなくこの答えを読む。
   * @returns {boolean}
   */
  isSettled() {
    return this.director.isFinished() && (this.heroChangeShow === null || this.heroChangeDone);
  }

  /**
   * 姿が変わる見せ方を進める（見せない攻防は何もしない）。`director.isFinished()` になった最初の回に始め、見本の札（`guest`。魅了で伸びたとき）があれば中央に足して音を鳴らす。
   * 以後は待つ札の時計（盤面の `update` は演出の間は回らないので、ここで dt のまま進める。済んだ後も、見本の札を消して寄る動きのために進める）と、
   * 見せ方の時計（倍率 speedRate を掛ける）を進め、入れ替わる時刻に着いたら1回だけ変わる札の英雄の値を新しい姿に替え、終わったら1回だけ見本の札を消す（飛ばした後も同じ道を通る）。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  updateHeroChange(dt) {
    const show = this.heroChangeShow;
    if (show === null) return;
    const ids = this.game.waitingJokers.map((card) => card.id);
    const { placesFor } = this.waitingCardLayout;
    if (!show.isStarted()) {
      if (!this.director.isFinished()) return;
      show.start();
      for (const { guest, from } of this.result.heroChanges) {
        if (guest !== null) this.waitingCards.addGuest(guest, from, ids, placesFor);
      }
      playHeroChangeSe();
      return;
    }
    this.waitingCards.update(dt);
    if (this.heroChangeDone) return;
    show.update(dt * this.speedRate);
    if (!this.heroSwapped && show.isSwapped()) {
      for (const { cards, guest, to } of this.result.heroChanges) {
        const changed = guest === null ? cards : [...cards, guest];
        this.waitingCards.changeHeroes(changed.map((card) => card.id), to);
      }
      this.heroSwapped = true;
    }
    if (show.isOver()) {
      this.waitingCards.dropGuests(ids, placesFor);
      this.heroChangeDone = true;
    }
  }

  /**
   * HP が 0 になっていて、まだ止めていなければ BGM を止める（攻防ごとに1回。状態はこの印だけ変える）。
   * @returns {void}
   */
  stopBgmOnKnockout() {
    if (this.bgmStopped || !this.director.isKnockedOut()) return;
    this.bgmStopped = true;
    stopMusicOnKnockout();
  }

  /**
   * 敵が生きているときの自動の道（変身する攻防は変身の演出の後）。次のフェーズへ進め、新しいターンの始まりを中断データとして保存してから、`onNextPhase`（あれば、進めた結果を渡す。盤面が、待っていた札を中央から行き先へ動かし、魅了の演出を準備する）を呼び、中央の札を描くのをやめてから（`drawsWaitingCards` が偽）この演出のシーンを外して盤面へ戻る（デバッグでは保存されない）。変身する攻防だけ、外す前に次の形態の曲を始める（変身の音の終わりに曲の頭をつなぐ。待つ札が動く間を挟んでも曲が遅れない）。
   * @returns {void}
   */
  goToNextPhase() {
    const next = this.game.startNextPhase();
    saveSuspend(this.game);
    if (this.onNextPhase !== null && next !== null) this.onNextPhase(next);
    if (this.transformShow !== null) playBattleMusic(this.game.enemy.typeId, this.game.enemyRage().enraged);
    this.waitingCardsShown = false;
    Engine.popScene();
  }

  /**
   * 敵を倒した後のタップの道。3択を始め（候補を決める）、3択の段階を中断データとして保存してから、中央の札を描くのをやめて（`drawsWaitingCards` が偽）この演出のシーンを外し、3択の画面を開く（`openUpgradeChoice`。経験値が入っていれば経験値の画面が先に出る。同じ入力の中で続けて呼ぶ。曲はここでは扱わない。鳴り終わっていないファンファーレは、積んだ画面の init が止めて、英雄をもらうファンファーレか結果の曲にする）。
   * ボスの後は通常の3択の代わりに ACT バフになる（どちらかはルール層の `beginUpgradeChoice` が決め、ここでは数え直さない）。
   * もらう英雄は3択を始める時点の英雄の記録で決まる（写し `recordedHeroRaises()` を渡すだけで、ここでは数え直さない）。
   * 3択を始められなければ何もしない。
   * @returns {void}
   */
  goToUpgradeChoice() {
    if (this.game.beginUpgradeChoice(recordedHeroRaises()) === null) return;
    saveSuspend(this.game);
    this.waitingCardsShown = false;
    Engine.popScene();
    this.openUpgradeChoice();
  }

  /**
   * 結果の画面を積む（1回だけ。積み済みなら何もしない。記録したベストを渡す）。
   * @returns {void}
   */
  pushResult() {
    if (this.resultPushed) return;
    this.resultPushed = true;
    Engine.pushScene(this.createResult(this.bests));
  }

  /**
   * 報酬のないクリアのタップの道。経験値が入っていれば（`game.heroExpGain`）経験値の画面を開き、閉じたら結果の画面を積む。なければすぐ結果の画面を積む。
   * @returns {void}
   */
  finishClear() {
    if (this.game.heroExpGain === null) {
      this.pushResult();
      return;
    }
    if (this.resultPushed) return;
    this.openHeroExp(() => this.pushResult());
  }

  /**
   * 頭で曲の時計を倍率を掛けない dt で進める（`updateMusic`）。
   * 演出の時計に dt に倍率（speedRate）を掛けた時間を足し（ヒットストップ・音のきっかけ・BGM を止める時刻を含む演出の全体が同じ割合で速くなる。攻防の結果は変わらない。敵のせりふの出ている時間だけは倍率を掛けない dt で進める）、攻防が落ち着いた後（`isSettled`）だけ敵を倒したときの内訳の動きを同じ時間で進め、その間に起きた攻防のきっかけの効果音を鳴らし（当たりの音と燃える音は、先にそれぞれの間引きの時計を倍率を掛けない dt で進めてから鳴らす）、HP が 0 になったら BGM を止め、音のきっかけと BGM の直後に姿が変わる見せ方を進め（`updateHeroChange`）、攻防が落ち着いたとき（決着・敵を倒したとき、1回だけ）に決着・敵の撃破のファンファーレを頼み（`playOutcomeMusic`。倒した敵がボスかは `isBossSpec` で読む。勝ちは鳴り終わりで結果の曲になる）、敵を倒したか決着していれば待つ札を消し（`WaitingCards.clear`。暗幕・案内が出るのと同じフレームで、結果・報酬・3択の画面を積む前）、決着（負け・クリア）が出ていて報酬の段階でなければ中断データを消してベストを記録し（bestStore.js。デバッグでは記録しない）、続けて入った経験値を記録し（`grantRecordedHeroExp`。`game.heroExpGain` が null なら書かない。この3つは同じ回に続けて呼ぶ。報酬の段階では `settleClear` が決着の時点で記録と保存を済ませている）、敵を倒していない決着（負け）はすぐ結果の画面を積む（敵を倒した決着は onPointer が内訳の後に進める）。決着も敵の撃破も変身もしていなければ、攻防が落ち着いていて間も過ぎていれば（`director.isReadyToLeave()`）次のフェーズへ進めて戻る。変身する攻防は `updateTransform` に任せる。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    updateMusic(dt);
    this.director.update(dt * this.speedRate, dt);
    this.hitSeGate.update(dt);
    this.burnSeGate.update(dt);
    for (const type of this.director.cuesInLastUpdate()) {
      playBattleCueSe(type, this.before.enemyTypeId, this.result.enemyAction.variant, this.hitSeGate, this.burnSeGate);
    }
    this.stopBgmOnKnockout();
    this.updateHeroChange(dt);
    if (this.tally !== null && this.isSettled()) this.tally.update(dt * this.speedRate);
    if (this.isSettled() && !this.outcomeSePlayed) {
      this.outcomeSePlayed = true;
      playOutcomeMusic(this.result.outcome, this.result.defeat, isBossSpec(enemySpecOf(this.game.config, this.before.enemyTypeId)));
      if (this.result.outcome !== null || this.result.defeat !== null) this.waitingCards.clear();
      if (this.result.outcome !== null && !this.game.isChoosingReward()) {
        clearSuspend();
        this.bests = recordBestScores(this.game.seed, this.game.gameStats().score);
        grantRecordedHeroExp(this.game.heroExpGain);
        if (this.result.defeat === null) this.pushResult();
      }
    }
    if (this.transformShow !== null) {
      this.updateTransform(dt);
      return;
    }
    if (this.result.outcome === null && this.result.defeat === null && this.result.transform === null && this.isSettled() && this.director.isReadyToLeave() && this.game.canStartNextPhase()) {
      this.goToNextPhase();
    }
  }

  /**
   * 変身する攻防の進み方。攻防が落ち着いた（`isSettled`。兵の動き・せりふ・姿が変わる見せ方が終わった）最初の回に、変身の時計を始める（自動の道の間 `endDelayMs` は待たない）。
   * そのとき回っている光の弾（`director.view().study` の `counts`）が1つでもあれば、吸い込みから始めて吸い込みの音を鳴らし、なければ変身から始めて変身の音を鳴らす。
   * 以後は倍率を掛けない dt で時計を進め（演出の速さによらず、音の長さに合わせる）、吸い込みが終わった回（`transformShow.update` が true）に変身の音を鳴らし、終わったら（飛ばした後も同じ）次のフェーズへ進めて戻る。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  updateTransform(dt) {
    if (!this.transformShow.isStarted()) {
      if (!this.isSettled()) return;
      const study = this.director.view().study;
      const absorbs = study !== null && Object.values(study.counts).some((count) => count > 0);
      this.transformShow.start(absorbs);
      if (absorbs) playAbsorbSe();
      else playTransformSe();
      return;
    }
    if (this.transformShow.update(dt)) playTransformSe();
    if (this.transformShow.isOver() && this.game.canStartNextPhase()) this.goToNextPhase();
  }

  /**
   * 押したとき（'down'）だけ反応する。敵のせりふが出ていれば、消すだけで戻る（そのタップで先へは進まない）。せりふがなく姿が変わる見せ方の途中なら、終わりまで飛ばして戻る（次の `update` で名前・絵・強さが替わる。音は短いので止めない）。変身の演出の途中なら（光の弾の吸い込みの間も）、終わりまで飛ばして鳴っている音（吸い込み・変身）を止めて戻る（次の `update` で次のフェーズへ進む。吸い込みの間に飛ばしたときは、変身の音は後から鳴らない）。どれでもなければ、攻防が落ち着いていて（`isSettled`）敵を倒したときは内訳が出そろった後だけ、3択を始められれば3択の画面へ（goToUpgradeChoice）、クリアの報酬の段階なら報酬の画面へ（openReward）、どちらでもなく決着していれば結果の画面へ（finishClear。経験値が入っていれば経験値の画面が先）、落ち着いていなければ・内訳が出そろう前は何もしない（早送り・スキップはない）。決着のタップでタイトルへ行く道はない。
   * @param {{ type: string, x: number, y: number }} pointer ポインタ入力
   * @returns {void}
   */
  onPointer(pointer) {
    if (pointer.type !== 'down') return;
    if (this.director.closeLine()) return;
    if (this.heroChangeShow !== null && this.heroChangeShow.isStarted() && !this.heroChangeShow.isOver()) {
      this.heroChangeShow.skip();
      return;
    }
    if (this.transformShow !== null && this.transformShow.isStarted() && !this.transformShow.isOver()) {
      this.transformShow.skip();
      stopTransformSe();
      return;
    }
    if (!this.isSettled()) return;
    if (this.result.defeat === null || !this.tally.isComplete()) return;
    if (this.game.canBeginUpgradeChoice()) {
      this.goToUpgradeChoice();
    } else if (this.game.isChoosingReward()) {
      this.openReward();
    } else if (this.result.outcome !== null) {
      this.finishClear();
    }
  }

  /**
   * 演出中の最上段を描く（状態は変えない。結果の画面は別のシーンとして上に積まれる）。init で選んだ怒りマーク（this.rageMark）を drawBattleShow の引数へ渡す。
   * 行動のゲージのラベル（右の強化の表示の値 `game.actionUpgradeStatus()` も渡す）も drawBattleShow へ渡す。戦闘の段がラベルの範囲を描き直すため、演出の間はこちらが見える。
   * 中央に並ぶ待つ札は、描いている間（`drawsWaitingCards`）だけ `waitingCards.look(time.gameTime).rest` を渡す（`moving` は盤面が描く）。
   * 行動の積み上げの光の弾は、`studyViewOf` の値の数を演出の見た目の値（`look.study`）で置き換え、飛んでいる弾・濃さ・`time.gameTime` を足して渡す（数えない敵は null）。
   * 残り火は `look.embers` を `time.gameTime` と一緒に drawBattleShow の末尾へ渡す（火を持たない敵は null）。
   * 姿が変わる見せ方は、済むまでの間だけ `{ look, changes }`（始まる前は `look` が null）を末尾へ渡す（その間は敵を倒したときの暗幕が出ない）。
   * 変身が始まったら、影の焼き付けと `transformShow.look()` を渡し、怒りマークを渡さない。光の弾は吸い込みの間（`look.absorb` がある）だけ `absorb` を付けて渡し（回転を動き出した時刻で止めるため、`gameTime` から `absorb.elapsed` を引く）、ほかは渡さない（null。吸い込まれた弾は描かない）。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @param {{ gameTime: number }} time エンジンが渡す時間（gameTime は光の弾の回る角度と待つ札の揺れに使う）
   * @returns {void}
   */
  draw(ctx, layer, time) {
    if (layer !== this.layer) return;
    const look = this.director.view();
    const studyView = studyViewOf(enemySpecOf(this.game.config, this.game.enemy.typeId), this.game.enemy.study ?? null);
    let study = studyView === null || look.study === null ? null : { ...studyView, ...look.study, gameTime: time.gameTime };
    const transform = this.transformShow === null || !this.transformShow.isStarted() ? null : { bakes: this.transformBakes, look: this.transformShow.look() };
    if (transform !== null && study !== null) {
      const { absorb } = transform.look;
      study = absorb === null ? null : { ...study, gameTime: time.gameTime - absorb.elapsed, absorb };
    }
    const waitingCards = this.drawsWaitingCards() ? this.waitingCards.look(time.gameTime).rest : [];
    const gaugeLabel = { layout: this.layout.actionGauge, status: this.game.actionUpgradeStatus() };
    const embers = look.embers === null ? null : { look: look.embers, gameTime: time.gameTime };
    const heroChange = this.heroChangeShow === null || this.heroChangeDone ? null
      : { look: this.heroChangeShow.isStarted() ? this.heroChangeShow.look() : null, changes: this.result.heroChanges };
    drawBattleShow(ctx, this.layout.battle, this.game, this.result, look, this.tally === null ? null : this.tally.look(), transform === null ? this.rageMark : null, study, waitingCards, gaugeLabel, transform, embers, heroChange);
  }
}
