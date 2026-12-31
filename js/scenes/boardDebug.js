/**
 * 責務: 盤面のデバッグの口。ルール層のデバッグ用の操作（ルールの値・攻城兵器を含む）を呼び、段取りの間の兵の数・戦闘の曲と激昂の音・
 * ステージの始まりの印（地図の画面の出し直しを含む）・陣地の石像の絵を合わせ、魅了と「防いだ！」の演出を止め、DEBUG タブが読む値を答える（Scene を継承しない）。
 */
import {
  setTroopGauge,
  enemyChoices,
  switchEnemy,
  moveStage,
  undoRoute,
  moveAct,
  moveToBoss,
  intentChoiceIdsOf,
  intentChoiceSlotCount,
  currentIntentChoice,
  chooseEnemyIntent,
  setCastleHp,
  setEnemyHp,
  zeroEnemyChild,
  zeroEnemyParent,
  addEnemyMinions,
  clearEnemyMinions,
  addEnemyStock,
  clearEnemyStock,
  spawnEnemySiege,
  fireEnemySiegeNow,
  setEnemySiegeHpToOne,
  addEnemyLegion,
  clearEnemyLegion,
  addEnemyRevenge,
  clearEnemyRevenge,
  reduceEnemyMeteor,
  clearEnemyMeteor,
  addEnemyStudy,
  clearEnemyStudy,
  addEnemyEmbers,
  clearEnemyEmbers,
  setBattleTurn,
  upgradeChoices,
  addUpgrade,
  clearAllUpgrades,
  openUpgradeChoice,
  openActBuff,
  openClearReward,
  putJokerOnDeck,
  setHeroRest,
  heroPowerChoices,
  canSetHeroPower,
  setHeroPower,
} from '../rules/debugControls.js';
import {
  ruleGroups,
  ruleItemInfo,
  ruleValue,
  ruleTiming,
  setRuleValue,
  resetRuleValues,
} from '../rules/debugRules.js';
import { stageLineupRow } from '../rules/debugLineup.js';
import { upgradeSpecOf } from '../rules/upgrades.js';
import { COUNT_KINDS } from '../rules/enemyLines.js';

/**
 * メニューのタブが使う盤面の部品（DEBUG タブの口と敵情報タブ）。メニューを開いている間は盤面の `update` が止まって攻防に入らないので、
 * 開いたときの参照（攻防のたびに作り直される `releaseShow` を含む）のまま使える。
 * @typedef {Object} BoardMenuTarget
 * @property {import('../rules/Game.js').Game} game ルール層の状態
 * @property {import('../anim/releaseShow.js').ReleaseShow} releaseShow 放つ演出の管理
 * @property {import('../anim/charmShow.js').CharmShow} charmShow 魅了の放つ演出の管理（敵・ステージの入れ替えで止める）
 * @property {import('../anim/ailmentGuardShow.js').AilmentGuardShow} guardShow 「防いだ！」の文字の時計（敵・ステージの入れ替えで止める）
 * @property {import('./boardFlow.js').BoardFlow} flow 盤面の段階の管理
 * @property {import('../view/layout.js').BattleLayout} battleLayout 盤面の攻防の配置（敵情報タブの絵が読む。DEBUG の口は使わない）
 */

/**
 * 盤面のデバッグの口。持つのは盤面の部品の参照だけで、ほかの状態は持たない。
 * 読む口は状態を変えない。操作の口はルール層の操作でだけ状態を変え、見た目は anim・段階の管理の口で合わせる。
 * Sound は呼ばない（激昂の音は段階の管理の口 `matchRage` が鳴らす）。
 */
export class BoardDebug {
  /**
   * @param {BoardMenuTarget} target 盤面の部品
   */
  constructor({ game, releaseShow, charmShow, guardShow, flow }) {
    /**
     * ルール層の状態。
     * @type {import('../rules/Game.js').Game}
     */
    this.game = game;
    /**
     * 放つ演出の管理。
     * @type {import('../anim/releaseShow.js').ReleaseShow}
     */
    this.releaseShow = releaseShow;
    /**
     * 魅了の放つ演出の管理。
     * @type {import('../anim/charmShow.js').CharmShow}
     */
    this.charmShow = charmShow;
    /**
     * 「防いだ！」の文字の時計。
     * @type {import('../anim/ailmentGuardShow.js').AilmentGuardShow}
     */
    this.guardShow = guardShow;
    /**
     * 盤面の段階の管理。
     * @type {import('./boardFlow.js').BoardFlow}
     */
    this.flow = flow;
  }

  /**
   * ルールの値の組の並び（城・★の抽選・激昂・敵の種類ごと）。
   * 敵の組の `group` は、その敵の種類の識別子（`enemyTypeId()`・`enemyChoices()` の `typeId` と同じ値）。
   * @returns {{ group: string, enemyName: string|null, itemIds: string[] }[]} 組の識別子・敵の名前（敵でない組（城・★の抽選・激昂）は null）・項目の識別子
   */
  ruleGroups() {
    return ruleGroups(this.game.config);
  }

  /**
   * ルールの値の項目の種類と名前。
   * @param {string} id 項目の識別子
   * @returns {{ kind: string, name: string, unit: number|null, act: number|null }|null} 値の種類・項目の名前の識別子・1体のポイントの刻み（量の項目以外は null）・ACT の番号（ACT ごとの項目だけ。ほかは null）。知らない識別子は null
   */
  ruleItemInfo(id) {
    return ruleItemInfo(id);
  }

  /**
   * ルールの値（ゲームが使っている設定の値）。
   * @param {string} id 項目の識別子
   * @returns {number|null} 値。知らない識別子は null
   */
  ruleValue(id) {
    return ruleValue(this.game, id);
  }

  /**
   * ルールの値が効く時期の識別子。
   * @param {string} id 項目の識別子
   * @returns {string|null} 時期の識別子。知らない識別子は null
   */
  ruleTiming(id) {
    return ruleTiming(this.game, id);
  }

  /**
   * ルールの値を指定した値にする。見た目は描くときにルール層を読んで合うので anim は呼ばず、曲と激昂の音だけ段階の管理の口（`matchRage`）で合わせる（変わったときだけ）。
   * @param {string} id 項目の識別子
   * @param {number} value 新しい値
   */
  setRuleValue(id, value) {
    if (setRuleValue(this.game, id, value)) this.flow.matchRage(this.game);
  }

  /**
   * ルールの値をすべて `RULES` の値に戻す。戻したときは、曲と激昂の音を段階の管理の口（`matchRage`）で今の激昂の状態に合わせる。
   */
  resetRuleValues() {
    if (resetRuleValues(this.game)) this.flow.matchRage(this.game);
  }

  /**
   * 種類の兵の数（ゲージの値）。
   * @param {string} kind ゲージの識別子
   * @returns {number} 兵の数
   */
  troopCount(kind) {
    return this.game.gauges[kind] ?? 0;
  }

  /**
   * 兵が動いている間か（動いている間は兵の数を変えられない）。
   * @returns {boolean} 動いていれば true
   */
  troopsLocked() {
    return this.releaseShow.isBusy();
  }

  /**
   * 切り替えられる敵の一覧。
   * @returns {{ typeId: string, name: string }[]} 敵の種類の識別子と名前
   */
  enemyChoices() {
    return enemyChoices(this.game.config);
  }

  /**
   * 今の敵の種類の識別子。
   * @returns {string} 敵の種類の識別子
   */
  enemyTypeId() {
    return this.game.enemy.typeId;
  }

  /**
   * 今のステージの場所（ルール層の `game.actPlace()` を読み、通しの番号を添えるだけ。数え直さず、状態は変えない）。
   * @returns {{ act: number, actStage: number, stageNumber: number }} ACT の番号（1 から）・ACT の中のステージの番号（1 から）・通しの番号
   */
  stagePlace() {
    const { act, actStage } = this.game.actPlace();
    return { act, actStage, stageNumber: this.game.stageNumber };
  }

  /**
   * 先の並びの一覧の1行（ルール層を呼ぶだけ。状態は変えない）。
   * @param {number} offset 今のステージからの先の数（0 が今のステージ）
   * @returns {import('../rules/debugLineup.js').LineupRow|null} 1行の中身。通しの最後より先（ACT の表の外）の行は null
   */
  stageLineupRow(offset) {
    return stageLineupRow(this.game, offset);
  }

  /**
   * 次の行動の選択肢の枠の数。
   * @returns {number} 枠の数
   */
  intentSlotCount() {
    return intentChoiceSlotCount(this.game.config);
  }

  /**
   * 枠に当たる、今の敵の次の行動の識別子。
   * @param {number} slot 枠の番号
   * @returns {string|null} 識別子。その枠まで選択肢がなければ null
   */
  intentChoiceAt(slot) {
    return intentChoiceIdsOf(this.game)[slot] ?? null;
  }

  /**
   * 今の予告に当たる枠の番号。
   * @returns {number} 枠の番号。当たるものがなければ -1
   */
  selectedIntentSlot() {
    const chosen = currentIntentChoice(this.game);
    if (chosen === null) return -1;
    return intentChoiceIdsOf(this.game).indexOf(chosen);
  }

  /**
   * 今の戦闘のターンの番号。
   * @returns {number} 戦闘のターンの番号（1 から）
   */
  battleTurn() {
    return this.game.battleTurn;
  }

  /**
   * 城の状態（読むだけ）。
   * @returns {import('../rules/combatants.js').Castle} 城
   */
  castle() {
    return this.game.castle;
  }

  /**
   * 今の敵の状態（読むだけ）。
   * @returns {import('../rules/combatants.js').Enemy} 敵
   */
  enemy() {
    return this.game.enemy;
  }

  /**
   * 種類の兵の数を指定した数にする。兵が動いている間は何もしない。
   * ゲージ（ルール層）と陣地の兵の数（anim）を同じ数にそろえる。その種類の精鋭はなくなり、すべてふつうの兵になる。
   * @param {string} kind ゲージの識別子
   * @param {number} count 新しい数
   */
  setTroops(kind, count) {
    if (this.releaseShow.isBusy()) return;
    if (!setTroopGauge(this.game, kind, count)) return;
    this.releaseShow.setCampCount(kind, this.game.gauges[kind]);
  }

  /**
   * 敵を入れ替える。入れ替わったら、魅了の演出を止め（`charmShow.stop`。待ち・動きが残ると段階の管理が先へ進まない）、「防いだ！」の待ち・文字を捨て（`guardShow.stop`）、ステージの始まりを出さずに戦闘の曲を流し、石像がなくなっていれば（`game.stoneTroops()` が null）陣地の石像の絵を消す（`releaseShow.dropStones`）。
   * すでに下駄つきの家にいる生きた兵は、次の攻防まで後ろの家のまま（DEBUG だけの見た目の差）。
   * @param {string} typeId 敵の種類の識別子
   */
  switchEnemy(typeId) {
    if (!switchEnemy(this.game, typeId)) return;
    this.charmShow.stop();
    this.guardShow.stop();
    this.flow.enterSwitchedEnemy(this.game);
    if (this.game.stoneTroops() === null) this.releaseShow.dropStones();
  }

  /**
   * ステージ・ACT を移った後の処理の共通の下請け。魅了の演出を止め（`charmShow.stop`）、「防いだ！」の待ち・文字を捨て（`guardShow.stop`）、ステージの始まりを出さずに戦闘の曲を流し、石像がなくなっていれば（`game.stoneTroops()` が null）陣地の石像の絵を消す（敵の入れ替えと同じ）。
   * @returns {void}
   */
  afterMoved() {
    this.charmShow.stop();
    this.guardShow.stop();
    this.flow.enterSwitchedEnemy(this.game);
    if (this.game.stoneTroops() === null) this.releaseShow.dropStones();
  }

  /**
   * ステージを今の ACT の中で移す。移ったら `afterMoved` で見た目を合わせる。
   * @param {number} delta 移る数（負なら戻る。今の ACT のステージ1より前・ボスより先へは動かない）
   */
  moveStage(delta) {
    if (moveStage(this.game, delta)) this.afterMoved();
  }

  /**
   * ACT を移す（行き先の ACT のステージ1へ。端の ACT で動かないときは何もしない）。移ったら `afterMoved` で見た目を合わせる。
   * @param {number} delta 移る ACT の数（負なら戻る）
   */
  moveAct(delta) {
    if (moveAct(this.game, delta)) this.afterMoved();
  }

  /**
   * 今の ACT のボスのステージへ移る（もうボスのステージなら何もしない）。移ったら `afterMoved` で見た目を合わせる。
   */
  moveToBoss() {
    if (moveToBoss(this.game)) this.afterMoved();
  }

  /**
   * 今のステージの道の選びを取り消して、地図の画面を出し直す（次の更新で出る）。選び直すと敵が作り直されるので、魅了・「防いだ！」の演出を止め、陣地の石像の絵を消す。
   */
  reopenMap() {
    if (!undoRoute(this.game)) return;
    this.charmShow.stop();
    this.guardShow.stop();
    this.releaseShow.dropStones();
    this.flow.reopenMap();
  }

  /**
   * 枠に当たる次の行動を指定する。識別子のない枠では何もしない。
   * @param {number} slot 枠の番号
   */
  chooseIntentSlot(slot) {
    const id = this.intentChoiceAt(slot);
    if (id === null) return;
    chooseEnemyIntent(this.game, id);
  }

  /**
   * 今の戦闘のターンの番号を指定した値にする。見た目は描くときにルール層を読んで合うので anim は呼ばず、曲と激昂の音だけ段階の管理の口（`matchRage`）で合わせる（変わったときだけ）。
   * @param {number} turn 新しい番号（1 以上の整数）
   */
  setBattleTurn(turn) {
    if (setBattleTurn(this.game, turn)) this.flow.matchRage(this.game);
  }

  /**
   * 城の HP を指定した値にする。
   * @param {number} hp 新しい HP
   */
  setCastleHp(hp) {
    setCastleHp(this.game, hp);
  }

  /**
   * 敵の HP を指定した値にする。
   * @param {number} hp 新しい HP
   */
  setEnemyHp(hp) {
    setEnemyHp(this.game, hp);
  }

  /**
   * 敵の子の HP を 0 にする（親が 0 なら 1 を残す）。親子の敵でないとき・子が 0 のときは何もしない。
   */
  zeroEnemyChild() {
    zeroEnemyChild(this.game);
  }

  /**
   * 敵の親の HP を 0 にする（子が 0 なら 1 を残す）。親子の敵でないとき・親が 0 のときは何もしない。
   * 予告が今の局面でできない行動になったときの決め直しはルール層が行う。
   */
  zeroEnemyParent() {
    zeroEnemyParent(this.game);
  }

  /**
   * 敵の待っている子を count 匹足す（予告の子の数も合う）。子を持たない敵・段取り中でないときは何もしない。見た目は描くときにルール層を読んで合う。
   * @param {number} count 足す数（1 以上の整数）
   */
  addEnemyMinions(count) {
    addEnemyMinions(this.game, count);
  }

  /**
   * 敵の待っている子を 0 匹にする（予告の子の数も合う）。子を持たない敵・子がいないときは何もしない。
   */
  clearEnemyMinions() {
    clearEnemyMinions(this.game);
  }

  /**
   * 敵の持ち越した溜めを count 足す（予告も付け直る）。溜めを持ち越さない敵・段取り中でないときは何もしない。見た目は描くときにルール層を読んで合う。
   * @param {number} count 足す量（1 以上の整数）
   */
  addEnemyStock(count) {
    addEnemyStock(this.game, count);
  }

  /**
   * 敵の持ち越した溜めを 0 にする（予告も付け直る）。溜めを持ち越さない敵・溜めがないときは何もしない。
   */
  clearEnemyStock() {
    clearEnemyStock(this.game);
  }

  /**
   * 敵に攻城兵器を出す（今のターンに。兵器を持たない敵・兵器がすでにあるときは何もしない）。見た目は描くときにルール層を読んで合う。
   */
  spawnEnemySiege() {
    spawnEnemySiege(this.game);
  }

  /**
   * 今の兵器をこのターンに発動する（兵器がない・もう発動するターンなら何もしない）。
   */
  fireEnemySiegeNow() {
    fireEnemySiegeNow(this.game);
  }

  /**
   * 今の兵器の HP を 1 にする（兵器がない・もう 1 なら何もしない）。
   */
  setEnemySiegeHpToOne() {
    setEnemySiegeHpToOne(this.game);
  }

  /**
   * 敵の軍勢を count 足す（上限で止まる。予告が総攻撃・構えなら人数も合う）。軍勢を持たない敵・段取り中でないときは何もしない。見た目は描くときにルール層を読んで合う。
   * @param {number} count 足す人数（1 以上の整数）
   */
  addEnemyLegion(count) {
    addEnemyLegion(this.game, count);
  }

  /**
   * 敵の軍勢を 0 にする（予告が総攻撃・構えなら人数も合う）。軍勢を持たない敵・軍勢がいないときは何もしない。
   */
  clearEnemyLegion() {
    clearEnemyLegion(this.game);
  }

  /**
   * 敵の復讐の剣の溜まった量を count 足す（予告の量も合う）。復讐の剣を持たない敵・段取り中でないときは何もしない。見た目は描くときにルール層を読んで合う。
   * @param {number} count 足す量（1 以上の整数）
   */
  addEnemyRevenge(count) {
    addEnemyRevenge(this.game, count);
  }

  /**
   * 敵の復讐の剣の溜まった量を 0 にする（予告の量も合う）。復讐の剣を持たない敵・溜まりがないときは何もしない。
   */
  clearEnemyRevenge() {
    clearEnemyRevenge(this.game);
  }

  /**
   * チャージ中の敵のメテオの量を count 減らす（予告の量も合う）。メテオを持たない敵・チャージ以外のターン・段取り中でないときは何もしない。見た目は描くときにルール層を読んで合う。
   * @param {number} count 減らす量（1 以上の整数）
   */
  reduceEnemyMeteor(count) {
    reduceEnemyMeteor(this.game, count);
  }

  /**
   * チャージ中の敵のメテオの量を 0 にする（予告の量も合う）。メテオを持たない敵・チャージ以外のターン・もう 0 のときは何もしない。
   */
  clearEnemyMeteor() {
    clearEnemyMeteor(this.game);
  }

  /**
   * 行動の積み上げの種類の並び（行動の数のボタンの並び）。
   * @returns {ReadonlyArray<string>} 種類の識別子の並び（`COUNT_KINDS`）
   */
  studyKinds() {
    return COUNT_KINDS;
  }

  /**
   * 敵が数えた行動の数を、1つの種類だけ 1 足す（上限で止まる）。行動を数えない敵・段取り中でないときは何もしない。せりふは出ない。見た目は描くときにルール層を読んで合う。
   * @param {string} kind 種類の識別子
   */
  addEnemyStudy(kind) {
    addEnemyStudy(this.game, kind);
  }

  /**
   * 敵が数えた行動の数を全部 0 にする。行動を数えない敵・もう全部 0 のときは何もしない。
   */
  clearEnemyStudy() {
    clearEnemyStudy(this.game);
  }

  /**
   * 持ち場に残る火を1回分足す（上限で止まる。立っている兵は燃えない）。火を持たない敵・段取り中でないときは何もしない。見た目は描くときにルール層を読んで合う。
   * @param {string} gauge 持ち場（ゲージの識別子）
   */
  addEnemyEmbers(gauge) {
    addEnemyEmbers(this.game, gauge);
  }

  /**
   * 持ち場に残る火を全部消す。火を持たない敵・もう全部 0 のときは何もしない。
   */
  clearEnemyEmbers() {
    clearEnemyEmbers(this.game);
  }

  /**
   * 強化の種類の識別子の並び（設定に書いた順）。
   * @returns {string[]} 識別子の並び
   */
  upgradeIds() {
    return upgradeChoices(this.game.config);
  }

  /**
   * 強化を取った回数。
   * @param {string} id 強化の種類の識別子
   * @returns {number} 回数（取っていなければ 0）
   */
  upgradeCount(id) {
    return this.game.upgradeTaken(id).count;
  }

  /**
   * 強化の★（ACT バフのランク）。
   * @param {string} id 強化の種類の識別子
   * @returns {number|null} ★（道中の強化は null）
   */
  upgradeStar(id) {
    return upgradeSpecOf(this.game.config, id).star;
  }

  /**
   * 強化を1つ取る（上限に着いていれば何もしない。★の付いた強化〔ACT バフ〕は1回だけ）。見た目は描くときにルール層を読んで合う（列の配置も `BoardScene.boardLayout()` が今の列の数に合わせる）ので、anim・段階の管理の口は呼ばない。
   * @param {string} id 強化の種類の識別子
   */
  addUpgrade(id) {
    addUpgrade(this.game, id);
  }

  /**
   * 取った強化をすべて外す（控えの枠は1枠に戻り、外した枠の札は捨て札へ。列も設定の数に戻り、外した列の札も捨て札へ移る）。
   */
  clearUpgrades() {
    clearAllUpgrades(this.game);
  }

  /**
   * 3択を出す。
   * @returns {boolean} 3択の段階にしたら true（窓を閉じる合図）
   */
  openUpgradeChoice() {
    return openUpgradeChoice(this.game);
  }

  /**
   * ACT バフを出す。
   * @param {Object<string, import('../rules/heroRecord.js').HeroRaise|null>} heroRaises 英雄ごとの、もらったら記録がどう変わるかの写し（そのまま渡す）
   * @returns {boolean} 3択の段階（ACT バフ）にしたら true（窓を閉じる合図）
   */
  openActBuff(heroRaises) {
    return openActBuff(this.game, heroRaises);
  }

  /**
   * クリアの報酬を出す（画面は、窓を閉じた後の盤面の `update` が積む）。
   * @param {Object<string, import('../rules/heroRecord.js').HeroRaise|null>} heroRaises 英雄ごとの、もらったら記録がどう変わるかの写し（そのまま渡す）
   * @returns {boolean} 報酬の段階にしたら true（窓を閉じる合図）
   */
  openClearReward(heroRaises) {
    return openClearReward(this.game, heroRaises);
  }

  /**
   * 山札のスートの識別子の並び（山札の並びの順。ジョーカーのボタンの並び）。
   * @returns {string[]} スートの識別子の並び
   */
  deckSuits() {
    return this.game.decks.map((deck) => deck.suit);
  }

  /**
   * ジョーカーを選んだ山札の一番上へ移す（条件はルール層が決める。見た目は描くときにルール層を読んで合うので anim は呼ばない）。
   * @param {number} d 山札の番号
   */
  putJokerOnDeck(d) {
    putJokerOnDeck(this.game, d);
  }

  /**
   * 英雄の休みを効かせているか（`game.heroRestOn`。読むだけ）。
   * @returns {boolean} 効かせていれば true
   */
  heroRest() {
    return this.game.heroRestOn;
  }

  /**
   * 英雄の休みの有無を替える（条件はルール層が決める。見た目は描くときにルール層を読んで合うので anim は呼ばない）。
   * @param {boolean} on 休みを効かせるなら true
   */
  setHeroRest(on) {
    setHeroRest(this.game, on);
  }

  /**
   * 強さのボタンに出す強さの並び（姿の表を持つ最初の英雄のもの。状態は変えない）。
   * @returns {number[]} 強さの並び（添字が `setHeroPower` の番号）
   */
  heroPowerChoices() {
    return heroPowerChoices(this.game.config).map((choice) => choice.power);
  }

  /**
   * 今の遊びの英雄の強さを選べるか（条件はルール層が決める）。
   * @returns {boolean} 選べるなら true
   */
  canSetHeroPower() {
    return canSetHeroPower(this.game);
  }

  /**
   * 今の遊びの英雄の強さを選択肢の値にする（条件と値はルール層が決める。見た目は描くときにルール層を読んで合うので anim は呼ばない）。
   * @param {number} index `heroPowerChoices` の番号
   */
  setHeroPower(index) {
    setHeroPower(this.game, index);
  }
}
