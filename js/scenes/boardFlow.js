/**
 * 責務: 盤面のシーンの区切りの段階（地図の画面（積むのは BoardScene）→ 敵の入り → フェーズの始まり → 魅了・「防いだ！」 → 敵のせりふ → 段取り → ひとりでに放つ → 準備終了 → BATTLE!）を管理する。
 * ルール層の問い合わせを読み、戦闘の曲（敵ごと・ふだんと激昂。デバッグで入れ替わった敵の曲を含む）を musicFlow.js へ頼み、準備終了・BATTLE!・激昂に替わったときの音を鳴らし、BannerShow を進める。中断データから戻した盤面（途中のターン・3択の段階・クリアの報酬の段階）の始まり方も決める。3択とクリアの報酬の間は盤面を触らせず、メニューを開かせない。ルールの操作は呼ばない（Scene を継承しない）。
 */
import { BannerShow } from '../anim/bannerShow.js';
import { BGM_TIMING } from '../audio/soundConfig.js';
import { isStageEntryTurn } from '../rules/enemyForm.js';
import { playBattleMusic, playMapMusic, matchBattleMusic } from './musicFlow.js';
import { playReadySe, playBattleStartSe, playEnrageSe } from './soundCues.js';

/**
 * 盤面の段階の管理。`BoardScene` が毎ティック `update` を呼び、入力の頭で `tap` を呼び、`draw` で `entranceLook`・`bannerLook` を読む。
 */
export class BoardFlow {
  /**
   * @param {number} enterDistance 敵の入りの始めの右へのずれ（px。`bannerLayout.enemyEntryDX`）
   */
  constructor(enterDistance) {
    /**
     * いま出ている合図の管理。
     * @type {BannerShow}
     */
    this.banner = new BannerShow(enterDistance);
    /**
     * 再開した盤面で、敵の入り・フェーズの始まりまでの、スタートの待ちの残り時間（ミリ秒）。0 になるまで待つ（地図の画面は待たずに出す）。
     * @type {number}
     */
    this.stageWaitMs = BGM_TIMING.startToStageMs;
    /**
     * 敵の入りまで進んだ（地図の画面を出した）ステージの番号。まだなら null。
     * @type {number|null}
     */
    this.introStageNumber = null;
    /**
     * 地図の画面を積んでから閉じるまで真（盤面を触らせず、メニューを開かせず、敵を描かない）。
     * @type {boolean}
     */
    this.mapOpen = false;
    /**
     * フェーズの始まりを出したフェーズの番号。まだ出していなければ null。
     * @type {number|null}
     */
    this.introPhase = null;
    /**
     * 前に見た激昂の状態（激昂に替わった時を知るためだけに使う。合わせ方は `matchRage`）。
     * @type {boolean}
     */
    this.enraged = false;
  }

  /**
   * 中断データから戻した盤面の始まり方を決める（`init` で作った直後に1回呼ぶ）。
   * 3択の段階かクリアの報酬の段階なら、倒した敵の入りとフェーズの始まりを出さず（`introStageNumber`・`introPhase` を今のステージ・フェーズにし、スタートの待ちを 0 にする）、選んだ後の地図の画面をすぐ出せるようにする。
   * ステージに入ったターン（`enemyForm.js` の `isStageEntryTurn`）なら何もしない（道を選ぶ前なら地図の画面、選んだ後なら敵の入りから始まる。`update` が決める）。
   * それ以外の途中のターン（変身した直後の TURN 1 を含む）なら敵の入りを出さない（`introStageNumber` を今のステージの番号にする。敵は初めから立つ）。曲はここでは扱わない（`enterBoard` が頼む）。
   * @param {{stageNumber: number, phase: number, battleTurn: number, battleRecord: {turns: number}, isChoosingUpgrade: function(): boolean, isChoosingReward: function(): boolean}} game ルール層の状態（読むだけ）
   * @returns {void}
   */
  resumeFrom(game) {
    if (game.isChoosingUpgrade() || game.isChoosingReward()) {
      this.introStageNumber = game.stageNumber;
      this.introPhase = game.phase;
      this.stageWaitMs = 0;
      return;
    }
    if (isStageEntryTurn(game)) return;
    this.introStageNumber = game.stageNumber;
  }

  /**
   * 盤面のシーンの始まりに、今の敵と激昂の状態に合う戦闘の曲を頼む（`BoardScene.init` が、再開なら `resumeFrom` の後で1回呼ぶ）。
   * 初めに、激昂の音を鳴らさずに `enraged` を今の状態に合わせる（再開した激昂のターンで鳴らないため）。
   * 3択の段階かクリアの報酬の段階なら曲は頼まない（倒した敵の曲は流さない）。道を選ぶ前なら、戦闘の曲でなく地図の曲を頼む。スタートのファンファーレが鳴っている間は予約になる。
   * @param {{enemy: {typeId: string}, enemyRage: function(): {enraged: boolean}, isRoutePending: function(): boolean, isChoosingUpgrade: function(): boolean, isChoosingReward: function(): boolean}} game ルール層の状態（読むだけ）
   * @returns {void}
   */
  enterBoard(game) {
    this.enraged = game.enemyRage().enraged;
    if (game.isChoosingUpgrade() || game.isChoosingReward()) return;
    if (game.isRoutePending()) {
      playMapMusic();
      return;
    }
    playBattleMusic(game.enemy.typeId, game.enemyRage().enraged);
  }

  /**
   * 毎ティックの段階の進行。次の順に上から1つだけ判断する。
   * 1. BATTLE! が終わった → BATTLE! を消して 'battle' を返す（呼ぶ側が攻防に入る）。
   * 2. 合図が出ている → 何もしない。
   * 3. 敵の入りまで進んでいないステージの番号 → 道を選ぶ前なら地図の曲を頼み、印（`mapOpen`）を立てて 'map' を返す（呼ぶ側が地図の画面のシーンを積む。閉じたら `closeMap`）。道を選んだ後（再開）なら、スタートの待ちが 0 になってから敵の入りを始める。
   * 4. フェーズの始まりをまだ出していない → スタートの待ちが残っていれば待ち（再開の盤面だけここで待つ）、続けて札などが動いている間（`boardIdle` が偽）も待ち（待っていた英雄の札が捨て札・控えに着いてから、TURN の表示・自動兵士・商人の「+N」を出し、その後に魅了の演出を始めるため）、どちらの待ちもなければ敵と激昂の状態に合う曲へ合わせ（激昂に替わっていれば激昂の音も鳴らす。`matchRage`）てフェーズの始まりを出し、'turn' を返す（呼ぶ側が自動兵士を陣地に現す）。
   * 5. 魅了の演出が札を止めて待っている（`charmPending`。フェーズの始まりの合図が消えた後）→ 'charm' を返す（呼ぶ側が魅了の演出を始める。'mark'・準備終了より前）。
   *    歌の魅了を防いだ「防いだ！」が待っている（`guardPending`）ときも同じ所で 'guard' を返す（呼ぶ側が文字を出し始める。文字が出ている間は `boardIdle` が偽なので、'mark'・準備終了へ進まない）。
   * 6. 敵のせりふが出る時を待っている（`linePending`）→ 'line' を返す（呼ぶ側がせりふを出し始める。'mark'・準備終了より前。せりふは `boardIdle` に入れないので、次の update からはせりふを待たずに先へ進む）。
   * 7. 段取りが止まっていて、ひとりでに放つ印が残っている → 'mark' を返す（呼ぶ側が印の列の束を放つ。準備終了の前。ルールの操作は呼ばない）。
   * 8. 段取りが止まっていて攻防を計算できる → 準備終了を出し、音を鳴らす。
   * @param {number} dt 経過時間（ミリ秒）。スタートの後の待ち時間と合図の時計は、この dt で数える
   * @param {{stageNumber: number, phase: number, enemy: {typeId: string}, enemyRage: function(): {enraged: boolean}, isRoutePending: function(): boolean, canResolveBattle: function(): boolean, canReleaseMarked: function(): boolean}} game ルール層の状態（読むだけ）
   * @param {boolean} boardIdle 札・玉・兵・魅了の演出の動きと「混乱！」「防いだ！」の文字が全部止まっているか
   * @param {boolean} charmPending 魅了の演出が札を止めて待っているか（`CharmShow.isPending()`。始めると偽に戻る）
   * @param {boolean} guardPending 「防いだ！」が出る時を待っているか（`AilmentGuardShow.isPending()`。始めると偽に戻る）
   * @param {boolean} linePending 敵のせりふが出る時を待っていて、出してよいか（`EnemyLineShow.isPending()` で、魅了の演出と「防いだ！」が動いていないとき。始めると偽に戻る）
   * @returns {'battle'|'turn'|'charm'|'guard'|'line'|'mark'|'map'|null} BATTLE! が終わって攻防に入る時なら 'battle'、地図の画面を積む時なら 'map'、フェーズの始まり（TURN）を出した update なら 'turn'、魅了の演出を始める時なら 'charm'、「防いだ！」を出し始める時なら 'guard'、敵のせりふを出し始める時なら 'line'、ひとりでに放つ時なら 'mark'、ほかは null
   */
  update(dt, game, boardIdle, charmPending, guardPending, linePending) {
    this.banner.update(dt);
    this.stageWaitMs = Math.max(0, this.stageWaitMs - dt);

    if (this.banner.isBattleCallOver()) {
      this.banner.clear();
      return 'battle';
    }
    if (!this.banner.isIdle()) return null;

    if (this.introStageNumber !== game.stageNumber) {
      if (game.isRoutePending()) {
        this.stageWaitMs = 0;
        this.introStageNumber = game.stageNumber;
        this.mapOpen = true;
        playMapMusic();
        return 'map';
      }
      if (this.stageWaitMs > 0) return null;
      this.introStageNumber = game.stageNumber;
      this.closeMap(game);
      return null;
    }
    if (this.introPhase !== game.phase) {
      if (this.stageWaitMs > 0) return null;
      if (!boardIdle) return null;
      this.matchRage(game);
      this.introPhase = game.phase;
      this.banner.showPhase();
      return 'turn';
    }
    if (charmPending) return 'charm';
    if (guardPending) return 'guard';
    if (linePending) return 'line';
    if (boardIdle && game.canReleaseMarked()) return 'mark';
    if (boardIdle && game.canResolveBattle()) {
      this.banner.showReady();
      playReadySe();
    }
    return null;
  }

  /**
   * 地図の画面が閉じたとき（道を選んだ後）と、道を選んだ後のステージの始まりから再開したとき。印を戻し、敵が右から入ってくる見えない合図（'entrance'）を始め、今の敵と激昂の状態に合う戦闘の曲を頼む（スタートのファンファーレが鳴っている間は予約になる）。
   * 激昂の音は鳴らさず、`enraged` を今の状態に合わせる。
   * @param {{enemy: {typeId: string}, enemyRage: function(): {enraged: boolean}}} game ルール層の状態（読むだけ）
   * @returns {void}
   */
  closeMap(game) {
    this.mapOpen = false;
    this.banner.showEntrance();
    this.enraged = game.enemyRage().enraged;
    playBattleMusic(game.enemy.typeId, game.enemyRage().enraged);
  }

  /**
   * フェーズの始まり（TURN の表示）をまだ出していないか（読むだけ。状態は変えない）。
   * 真の間は、自動兵士がまだ陣地に現れていないので、人数の表示から引く量（`ReleaseShow.view` の `held`）を渡す目印になる。
   * @param {{phase: number}} game ルール層の状態（読むだけ）
   * @returns {boolean} まだ出していなければ true
   */
  isTurnStartPending(game) {
    return this.introPhase !== game.phase;
  }

  /**
   * デバッグで入れ替わった敵（敵の切り替え・ステージを移ったときの両方）を、敵の入りまで済んだことにして、その敵とそのときの激昂の状態に合う戦闘の曲を頼む（敵が替わると戦闘のターンは 1 で激昂していない）。
   * 地図の画面も敵の入りも出さない（`entranceLook` は見える・ずれなしになる。`mapOpen` は触らない）。
   * フェーズの始まりの印（`introPhase`）は触らない。同じ曲なら何も起きず、流れたままになる。
   * 激昂の音は鳴らさず、`enraged` を今の状態に合わせる。
   * @param {{stageNumber: number, enemy: {typeId: string}, enemyRage: function(): {enraged: boolean}}} game ルール層の状態（読むだけ）
   */
  enterSwitchedEnemy(game) {
    this.introStageNumber = game.stageNumber;
    this.enraged = game.enemyRage().enraged;
    playBattleMusic(game.enemy.typeId, game.enemyRage().enraged);
  }

  /**
   * DEBUG の「地図を出す」から、道の選びを取り消した後に呼ぶ（`introStageNumber` を null にするだけ）。
   * 次の `update` で地図の画面が出て、閉じた後に敵が入り直す。`introPhase` は触らないので TURN の合図は出し直さない。
   * @returns {void}
   */
  reopenMap() {
    this.introStageNumber = null;
  }

  /**
   * 今の敵と激昂の状態に合う曲へ合わせ（同じ曲なら何も起きない。別の曲ならクロスフェード）、激昂に替わっていれば激昂の音を1回鳴らす。
   * `update` のフェーズの始まり（TURN の表示）と、DEBUG で戦闘のターンの番号・ルールの値を変えたときに呼ぶ。
   * 激昂の音を鳴らすかを決めるのはここだけ（前に見た状態 `enraged` が偽で、今が真のときだけ鳴らす。何ターン目からかは数え直さず、`game.enemyRage()` を読むだけ）。
   * 鳴らさずに `enraged` を合わせるのは `enterBoard`・`closeMap`・`enterSwitchedEnemy` の3か所。
   * @param {{enemy: {typeId: string}, enemyRage: function(): {enraged: boolean}}} game ルール層の状態（読むだけ）
   * @returns {void}
   */
  matchRage(game) {
    const { enraged } = game.enemyRage();
    matchBattleMusic(game.enemy.typeId, enraged);
    if (enraged && !this.enraged) playEnrageSe();
    this.enraged = enraged;
  }

  /**
   * 盤面のタップ（`'down'`）の頭で呼ぶ。
   * 準備終了が出きっていれば BATTLE! を始めて音を鳴らす（盤面の操作はしない）。
   * 合図が出ている間、または地図の画面・敵の入り・フェーズの始まりの待ちの間は盤面を触らせない。
   * 3択とクリアの報酬の間は盤面を触らせない。
   * @param {{stageNumber: number, phase: number, isChoosingUpgrade: function(): boolean, isChoosingReward: function(): boolean}} game ルール層の状態（読むだけ）
   * @returns {boolean} 盤面の処理へ進んでよければ true。false なら呼ぶ側は選択を外して戻る
   */
  tap(game) {
    if (game.isChoosingUpgrade() || game.isChoosingReward()) return false;
    if (this.banner.isWaitingTap()) {
      this.banner.showBattle();
      playBattleStartSe();
      return false;
    }
    if (!this.banner.isIdle()) return false;
    if (this.isPending(game)) return false;
    return true;
  }

  /**
   * 敵の入りまたはフェーズの始まりを、まだ出していない（待っている。再開の盤面のスタートの待ちを含む）か、地図の画面が開いている間か。
   * `BattleShowScene` が外れた直後のフレームでは `BoardScene.update` より先に入力が届くことがあるため、
   * 合図が空でもこの待ちの間は盤面を触らせないために `tap` が見る。
   * @param {{stageNumber: number, phase: number}} game ルール層の状態（読むだけ）
   * @returns {boolean} 待っていれば true
   */
  isPending(game) {
    return this.mapOpen || this.introStageNumber !== game.stageNumber || this.introPhase !== game.phase;
  }

  /**
   * 盤面の最上部の TURN の区画か一番上の帯の歯車を押してメニューの窓を開いてよいか（読むだけ。状態は変えない）。
   * 真になる間: 敵の入り・フェーズの始まりを出し終えて合図が空のとき（札・玉・兵が動いている途中、行動を使い切ってから準備終了が出るまでの間を含む）。
   * 偽になる間: スタートの待ち・地図の画面・敵の入り・フェーズの始まりの待ちと合図の間（敵の入りの間を含む）、準備終了が出ている間・BATTLE! の間、3択の間、クリアの報酬の間。
   * @param {{stageNumber: number, phase: number, isChoosingUpgrade: function(): boolean, isChoosingReward: function(): boolean}} game ルール層の状態（読むだけ）
   * @returns {boolean} 開いてよければ true
   */
  canOpenMenu(game) {
    return this.banner.isIdle() && !this.isPending(game) && !game.isChoosingUpgrade() && !game.isChoosingReward();
  }

  /**
   * 段取りの間の敵の絵の入りの見た目。状態は変えず、毎回新しいオブジェクトを返す。
   * 地図の画面を出す前・開いている間の敵は描かない（入れ替わった直後の `draw` が `update` より先に来ても元の位置に見せない・場面を閉じた後に右へ飛んで入り直すように見せないため）。
   * 倒した敵（HP 0）も描かない（3択の画面の後ろに倒した敵を残さないため）。
   * @param {{stageNumber: number, enemy: {hp: number}}} game ルール層の状態（読むだけ）
   * @returns {import('../anim/enemyEntrance.js').EnemyEntranceLook} 見えるか・右へのずれ
   */
  entranceLook(game) {
    return { visible: !this.mapOpen && this.introStageNumber === game.stageNumber && game.enemy.hp > 0, dx: this.banner.enemyOffset() };
  }

  /**
   * いま出ている合図の見た目（読むだけ）。
   * @returns {import('../anim/bannerShow.js').BannerLook} 種類・倍率・濃さ・暗幕
   */
  bannerLook() {
    return this.banner.look();
  }
}
