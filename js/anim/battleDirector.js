/**
 * 攻防の演出全体の管理。時計を進め（ヒットストップ）、終わったか・次へ進んでよいか・HP が 0 になったか・直前の進みの間に起きたきっかけを答え、
 * 見た目の値（兵・ヒットマーク・倒れる絵・人数・石像の人数・消える数・首の姿勢・噛む先・盤面・エフェクト・姿勢・攻城兵器・怒りマークの脈打ちの倍率・軍勢の数・魅了の待つ弾と散る弾・魅了（小）の弾と文字・城が倒れずに残るときの「不屈！」の文字・敵の妨害を防いだときの「防いだ！」の文字・先頭で受け止めた量の呼び・デス詠唱の「中断まで」の残りと「中断！」の文字・予告の札に出すメテオの量と「不発！」の文字・メテオの岩・予告の札に出す復讐の剣の溜まった量・城から敵へ飛ぶ金貨・返しで盾の兵から敵へ飛ぶ光・行動の積み上げの回る数と飛ぶ弾・予告の札に出す予告・城の守り・城の結界・城の減った最大 HP・穴と穴掘りの見た目と予告の札に出す穴掘りの値・敵のせりふの吹き出し・金貨が換わった城の弓兵・金貨が換わった罠）を作る。敵のせりふ（時間割の `line`）は出る時刻に始め、待つか出ている間は演出を終わりにしない。盤面に見せる火の列も答える。描画せず、ゲームの状態に触れない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { createHitStops, showTimeAt } from './hitStop.js';
import { enemyPace, hasHordeChargeShow } from './enemyShows.js';
import { sampleHp } from './hpTrack.js';
import { TroopSwarm } from './troopSwarm.js';
import { sampleTroopCounts, sampleTroopExtras } from './troopCounter.js';
import { buildBattleCues, knockoutTime } from './battleCues.js';
import { sampleBurnBoard } from './burnTrack.js';
import { HitMarkSwarm } from './hitMarks.js';
import { enemyBodyEnd, enemyFigureFallAt, enemyFigureFalling, sampleEnemyFigure, shieldCountAt } from './enemyBody.js';
import { applyDent } from './figureDent.js';
import { BattleFx } from './battleFx.js';
import { chargeLevel } from './chargeShow.js';
import { sampleFigurePose } from './enemyIdle.js';
import { sampleSiege } from './siegeShow.js';
import { sampleLegion } from './legionShow.js';
import { rageMarkScale } from './rageMarkPulse.js';
import { sampleStoneCounts } from './stoneShow.js';
import { sampleHeads } from './headShow.js';
import { createCharmScatterSeeds, sampleCharmScatter } from './charmScatter.js';
import { sampleBeguile } from './beguileShow.js';
import { sampleTheft } from './theftShow.js';
import { sampleRiposte } from './riposteShow.js';
import { studyLook } from './studyOrbShow.js';
import { endureCallLook } from './endureShow.js';
import { chantCallLook, chantLeftAt } from './chantShow.js';
import { sampleMeteor } from './meteorFallShow.js';
import { emberBattleLook } from './emberShow.js';
import { bulwarkCallLook } from './bulwarkShow.js';
import { revengeStockAt } from './revengeShow.js';
import { createBurrowSample, sampleBurrow } from './burrowShow.js';
import { sampleBowmen } from './bowmenShow.js';
import { sampleTraps } from './trapShow.js';
import { EnemyLineShow } from './enemyLineShow.js';

/**
 * 敵の群れの体を名簿へ置くときの兵の種類（`enemyBody.js` の置き方と同じ。ための姿勢を重ねる相手）。
 * @type {string}
 */
const HORDE_BODY_KIND = 'goblin';

/**
 * 描画用の見た目の値。
 * @typedef {Object} BattleLook
 * @property {import('./troopSwarm.js').TroopSwarmLook} troops 兵全員の見た目（読むだけ。毎回同じ入れ物）
 * @property {import('./hitMarks.js').HitMarkLook} hitMarks ヒットマークの見た目（読むだけ。毎回同じ入れ物）
 * @property {import('./enemyBody.js').EnemyFigureLook} figure 倒れる絵の見た目（読むだけ。毎回同じ入れ物）
 * @property {import('./impactFx.js').ImpactFxLook} fx 当たりの光・数字・粒の見た目（読むだけ。毎回同じ入れ物）
 * @property {import('./stageFx.js').StageFxLook} stage 戦闘の段の揺れ・暗さ・撃つ瞬間の光（読むだけ。毎回同じ入れ物）
 * @property {import('./chargeShow.js').ChargePoseLook} pose 絵の姿勢（ための姿勢に待機の伸び縮みと、へこむ敵（スライム）のへこみを重ねたもの。読むだけ。毎回同じ入れ物）
 * @property {{attack: number, defense: number, heal: number}} troopCounts 攻撃・防御・修理の人数の表示値（人数 + 上振れ）
 * @property {{attack: number, defense: number, heal: number}} troopExtras 攻撃・防御・修理の上振れ（人数の表示値のうち精鋭の上振れの分。表示は人数の右下の「+◯」）
 * @property {{attack: number, defense: number, heal: number}} stoneCounts 攻撃・防御・修理の石像の人数の表示値（時間割の `stoneCounter` を演出の時計で引いた値。石像がなければ全部 0。表示は人数の右上の灰色の「石N」）
 * @property {Readonly<Record<string, number>>|null} vanish 攻防の前の石像の、ゲージごとの残りの消える数（予告の札の「−N」。攻防の前の写し `before.stone` の値をそのまま渡す。石像がなければ null）
 * @property {import('../view/headView.js').HeadPose[]|null} heads 首の姿勢（時間割の `heads` を演出の時計と体のずれ `figure.dy` で引いた、首の番号の順の値。落ちる・生える・首ごとの数字つき。落ちる首の下がりは体のずれを引いた値。首を持たない敵は null）
 * @property {Array<{head: number, aim: string, target: string, amount: number}>|null} bites 攻防の前の首ごとの噛む先（予告の札の絵に使う。攻防の前の写し `before.bites` の値をそのまま渡す。噛む先を持たない敵・攻撃は null）
 * @property {number} theftForecast 攻防の前の、攻撃が全部城に通ったときに次のターンの行動回数から引かれる数（予告の札の「（AP −N）」に使う。攻防の前の写し `before.theftForecast` の値をそのまま渡す。省かれた古い写しは 0）
 * @property {import('./theftShow.js').TheftCoinLook[]|null} theftCoins 城から敵へ飛ぶ金貨の見た目（時間割の `theft` を演出の時計で引いた、見える金貨の並び。記録がなければ null。位置は view が求める）
 * @property {number} shieldCount シールドの残りの数（剣が当たった時刻ごとに 1 ずつ減る。シールドを張らない体は 0。数字を出す絵だけが読む）
 * @property {import('./siegeShow.js').SiegeBodyLook|null} siege 攻城兵器の見た目（兵器の HP の表示値・体の見た目・飛ぶ石。兵器がある攻防だけ。ない攻防は null。読むだけ。毎回同じ入れ物）
 * @property {number} castleHp 表示する城の HP
 * @property {number} enemyHp 表示する敵の HP
 * @property {number} castleLostMaxHp 表示する城の減った最大 HP（時間割の `castleLostMaxHpChanges` を演出の時計で引いた値。演出が終わったら攻防の結果の値）
 * @property {{idle: Object<string, {count: number, suit: (string|null)}>|null, scatter: {idle: Object<string, {count: number, suit: (string|null)}>, orbs: import('./charmScatter.js').CharmScatterOrb[]}|null}|null} charm 魅了の待つ弾の見た目（散る段がなければ null。`idle` は散る段の開始の前だけ非 null（攻防の前の待つ弾の写し。なければ null。位置は view が求める）。`scatter` は散る段の開始から非 null（`idle` は位置を求める元の写し、`orbs` は弾ごとの進み具合と透明度））
 * @property {import('../rules/combatants.js').EnemyAction} intent 予告の札に出す予告（魅了（小）で吸い込む弾が着いた後は、足した後の量 `after` に置き換えた予告。それ以外は `result.enemyAction` そのまま）
 * @property {import('./beguileShow.js').BeguileLook|null} beguile 魅了（小）の弾と「魅了！」の見た目（魅了（小）の段がなければ null。位置は view が求める）
 * @property {import('./endureShow.js').EndureCallLook|null} endure 「不屈！」の文字の倍率と濃さ（城が倒れずに残る段の時間割 `endure` を演出の時計で引いた値。出ていないとき・演出が終わったら・段がなければ null。位置は view が求める）
 * @property {import('./endureShow.js').EndureCallLook|null} ailmentGuardCall 「防いだ！」の文字の倍率と濃さ（時間割の `ailmentGuard` を演出の時計で引いた値。時間と値は「不屈！」と同じ。出ていないとき・演出が終わったら・防いでいなければ null。位置は view が求める）
 * @property {import('./bulwarkShow.js').BulwarkCallLook|null} bulwark 先頭で受け止めた量の呼びの見た目（時間割の `bulwark` を演出の時計で引いた、そこまでに受けた量の合計・倍率・濃さ・足元の y。出ていないとき・演出が終わったら・受け止める勇者がいなければ null。x は view が求める）
 * @property {{left: number, call: (import('./chantShow.js').ChantCallLook|null)}|null} chant デス詠唱の「中断まで」の残り `left`（時間割の `chant` を演出の時計で引いた値）と「中断！」の文字の倍率と濃さ `call`（演出が終わったら・出ていないときは null）。記録がなければ（準備のターンでなければ）null。位置は view が求める
 * @property {number|null} meteorPower 予告の札に出すチャージのメテオの量（時間割の `meteorPower` を演出の時計で引いた値。記録がなければ（チャージのターンでなければ）null で、予告の値のまま出す）
 * @property {import('./chantShow.js').ChantCallLook|null} misfireCall 「不発！」の文字の倍率と濃さ（演出が終わったら・出ていないとき・記録がなければ null。位置は view が求める）
 * @property {import('./meteorFallShow.js').MeteorLook|null} meteor メテオの岩の見た目（時間割の `meteor` を演出の時計で引いた値。出ていないとき・記録がなければ null）
 * @property {import('./emberShow.js').EmberLook|null} embers 持ち場の残り火の見た目（時間割の `embers` を演出の時計で引いた値。演出が終わった後は付いた後の見た目。火を持たない敵は null）
 * @property {number|null} revengeStock 予告の札に出す復讐の剣の溜まった量（時間割の `revenge` を演出の時計で引いた値。予告の値のまま出すとき（復讐の剣のターンで最初に HP が減る前・復讐の剣を持たない敵）は null）
 * @property {number} markScale 怒りマークの脈打ちの倍率（演出の時計から求める。ヒットストップの間は時計と一緒に止まる。1 で等倍）
 * @property {{count: number, ready: boolean}|null} legion 軍勢の数の見た目（`count` は時間割の `legion` を演出の時計で引いた表示値、`ready` は攻防の前の写し `before.legion.ready` のまま。軍勢を持たない敵は null。読むだけ）
 * @property {{heroId: string, repairPercent: number}|null} castleGuard 城の守り（攻防の前の写し `before.castleGuard` をそのまま渡す。演出が終わったら null。守りがなければ・古い写しなら null。守りの印は読むだけ）
 * @property {import('../rules/heroes.js').HeroRiposte|null} castleRiposte 返し（攻防の前の写し `before.riposte` をそのまま渡す。演出が終わったら null。返しがなければ・古い写しなら null。返す印は読むだけ）
 * @property {{heroId: string|null, amount: number}|null} castleBarrier 城の結界（攻防の前の写し `before.barrier` があれば、英雄の識別子と時間割の `barrierChanges` を演出の時計で引いた量。演出が終わったら・結界がなければ・古い写しなら null）
 * @property {{stage: import('../view/burrowView.js').BurrowStageLook, intent: ({count: number, now: boolean}|null)}|null} burrow 穴と穴掘りの見た目と予告の札に出す穴掘りの値（時間割の `burrow` を `sampleBurrow` で演出の時計から引いたもの。`stage` は戦闘の段へ、`intent` は予告の札へそのまま渡す。穴掘りの体がない攻防は null。読むだけ。毎回同じ入れ物）
 * @property {import('./riposteShow.js').RiposteLightLook[]|null} riposteLights 返しで盾の兵から敵の体へ飛ぶ光の見た目（時間割の `riposte` を演出の時計で引いた、見える光の並び。記録がなければ null。出る位置は view が求める）
 * @property {import('./studyOrbShow.js').StudyLook|null} study 行動の積み上げの弾の見た目（時間割の `study` を演出の時計で引いた、回っている数・飛んでいる弾・濃さ。濃さは敵の体が倒れ始めてから倒れ終わるまでに薄れる。数えない敵は null。位置は view が求める）
 * @property {import('./enemyLineShow.js').EnemyLineLook|null} line 敵のせりふの吹き出しの見た目（出ていないとき・せりふがないときは null。位置は view が求める）
 * @property {import('../view/castleBowmenView.js').CastleBowmenLook|null} bowmen 城の弓兵（金貨を換えた分）の見た目（時間割の `bowmen` を演出の時計で引いた人数・体・「−N」。演出が終わったら攻防の結果の人数を前の家から立てる値（`bodies` が null）。弓兵のいない攻防は null）
 * @property {import('../view/castleTrapView.js').CastleTrapLook|null} traps 罠（金貨を換えた分）の見た目（時間割の `traps` を演出の時計で引いた数・体・「−N」。演出が終わったら攻防の結果の数を前の家から置く値（`bodies` が null）。罠のない攻防は null）
 * @property {import('../rules/trapGuard.js').TrapPassMarks|null} trapPass 予告の「罠が効かない」印の答え（攻防の前の写しの値を最後まで同じに渡す。印を出さないときは null）
 * @property {boolean} finished 演出が終わったか
 */

/**
 * 攻防の演出全体の管理。見た目・HP・音のきっかけは演出の時計で答える（時間割の時刻は変えない）。
 */
export class BattleDirector {
  /**
   * @param {Object} options
   * @param {import('./battleTimeline.js').BattleTimeline} options.timeline 時間割
   * @param {import('../rules/Game.js').BattleResult} options.result 攻防の結果（終わったときの HP に使う。読むだけ）
   * @param {import('./battleSteps.js').BattleSnapshot} options.before 攻防の前の写し（列と敵の種類。読むだけ。敵の種類は止めの長さの倍率に使う）
   */
  constructor({ timeline, result, before }) {
    /** @type {import('./battleTimeline.js').BattleTimeline} 時間割 */
    this.timeline = timeline;
    /** @type {import('../rules/Game.js').BattleResult} 攻防の結果 */
    this.result = result;
    /** @type {import('./battleSteps.js').BattleSnapshot} 攻防の前の写し */
    this.before = before;
    /** @type {number} 壁の時計（ms）。`dt` を足して進め、ヒットストップの間も進む */
    this.wall = 0;
    /** @type {import('./hitStop.js').HitStops} ヒットストップの並び */
    this.stops = createHitStops(timeline.impacts, enemyPace(before.enemyTypeId).stopScale);
    /** @type {number} 演出の時計（ms。時間割の時刻。壁の時計からヒットストップの並びで求める） */
    this.clock = 0;
    /** @type {number} 直前の update の前の時計（ms）。きっかけの区間を答えるためだけに使う */
    this.prevClock = 0;
    /** @type {import('./battleCues.js').BattleCue[]} 音を合わせるきっかけ（時刻の昇順） */
    this.cues = buildBattleCues(timeline.steps);
    /** @type {boolean} まだ一度も update していないか（最初の update だけ時刻 0 のきっかけを含めるため） */
    this.firstUpdate = true;
    /** @type {number|null} 城または敵の HP が 0 になる時刻（演出の時計の ms。時間割の HP の変化の記録から一度だけ求める。なければ null） */
    this.knockoutAt = knockoutTime(timeline.castleHpChanges, timeline.enemyHpChanges);
    /** @type {TroopSwarm} 兵全員の見た目の入れ物（名簿は読むだけ） */
    this.swarm = new TroopSwarm(timeline.roster.units);
    /** @type {HitMarkSwarm} ヒットマークの見た目の入れ物 */
    this.marks = new HitMarkSwarm(timeline.hitMarks);
    /** @type {import('./enemyBody.js').EnemyFigureLook} 倒れる絵の見た目の入れ物 */
    this.figure = { visible: false, dy: 0, dx: 0 };
    /** @type {import('./troopMotion.js').TroopSample} 倒れる絵を求める作業用の入れ物 */
    this.figureScratch = { visible: false, x: 0, footY: 0, sortY: 0, tilt: 0, alpha: 1, idle: false, wounded: false };
    /** @type {BattleFx} 攻防のエフェクトの見た目の入れ物 */
    this.fx = new BattleFx(timeline);
    /** @type {import('./chargeShow.js').ChargePoseLook} 絵の姿勢の入れ物（ための姿勢に待機の伸び縮みと、へこむ敵のへこみを重ねる） */
    this.pose = { tilt: 0, scaleX: 1, scaleY: 1 };
    /** @type {boolean} 群れの体がための段の間にための姿勢を見せる敵か（敵の種類の見せ方の表から1回だけ引く） */
    this.hordeCharge = hasHordeChargeShow(before.enemyTypeId);
    /** @type {import('./siegeShow.js').SiegeBodyLook|null} 攻城兵器の見た目の入れ物（兵器がない攻防は null） */
    this.siege = timeline.siege.present
      ? {
          hp: timeline.siege.hpStart,
          maxHp: timeline.siege.maxHp,
          power: timeline.siege.power,
          turnsLeft: timeline.siege.turnsLeft,
          body: { visible: true, dy: 0, tilt: 0, alpha: 1 },
          shot: { visible: false, x: 0, y: 0 },
        }
      : null;
    /** @type {import('./charmScatter.js').CharmScatterSeed[]} 散る弾の並び（時間割の散る弾の元 `idleOrbs` から1回だけ作る。なければ空） */
    this.charmSeeds = createCharmScatterSeeds(timeline.idleOrbs);
    /** @type {import('../rules/combatants.js').EnemyAction} 魅了（小）で吸い込む弾が着いた後に予告の札へ出す予告（足した後の量。1回だけ作る。段がなければ `result.enemyAction`） */
    this.beguiledIntent =
      timeline.beguile !== null && timeline.beguile.landAt !== null
        ? { ...result.enemyAction, amount: timeline.beguile.after.amount, defense: timeline.beguile.after.defense }
        : result.enemyAction;
    /** @type {import('./burrowShow.js').BurrowSample|null} 穴掘りの見本の入れ物（穴掘りの体がない攻防は null） */
    this.burrowSample = timeline.burrow.present ? createBurrowSample() : null;
    /** @type {BattleLook['burrow']} 描画へ渡す穴掘りの見た目の入れ物（`stage` は見本の `look` と同じ入れ物。`intent` は毎回書き直す。体がなければ null） */
    this.burrowLook = this.burrowSample === null ? null : { stage: this.burrowSample.look, intent: null };
    /** @type {EnemyLineShow} 敵のせりふの時計（演出の時計とは別に、実の時間で進める） */
    this.lineShow = new EnemyLineShow();
    if (timeline.line !== null) this.lineShow.hold(timeline.line.text);
    /** @type {number|null} せりふが時間で消えた時の演出の時計（ms。次のフェーズへ進むまでの間の起点。消えていない・タップで消した・せりふがないときは null） */
    this.lineEndedAt = null;
    this.sampleLooks();
  }

  /**
   * 兵・ヒットマーク・倒れる絵の見た目を、いまの時計で入れ物に書く。
   * @returns {void}
   */
  sampleLooks() {
    this.swarm.sample(this.clock);
    this.marks.sample(this.clock);
    this.fx.sample(this.clock, this.wall);
    const chargeK = chargeLevel(this.fx.charges, this.clock);
    if (this.hordeCharge) this.swarm.applyChargePose(HORDE_BODY_KIND, this.fx.pose, chargeK);
    sampleEnemyFigure(this.timeline.body, this.clock, this.figure, this.figureScratch);
    sampleFigurePose(
      this.fx.pose,
      chargeK,
      enemyFigureFalling(this.timeline.body, this.clock),
      this.clock,
      this.pose,
    );
    applyDent(this.timeline.body.dents, this.clock, enemyFigureFallAt(this.timeline.body), this.pose);
    if (this.siege !== null) sampleSiege(this.timeline.siege, this.clock, this.siege);
    if (this.burrowSample !== null && this.burrowLook !== null) {
      sampleBurrow(this.timeline.burrow, this.clock, this.burrowSample);
      this.burrowLook.intent = this.burrowSample.intent;
    }
  }

  /**
   * 時計を進める（終わった後も進める）。
   * @param {number} ms 進める時間（ms。演出の速さの倍率を掛けた値）
   * @param {number} [realMs] 倍率を掛けない時間（ms。敵のせりふの時計だけが使う。省くと ms）
   * @returns {void}
   */
  update(ms, realMs = ms) {
    // 最初の update だけ時刻 0 のきっかけを含める（prevClock < 時刻 で拾えるように -Infinity にする）
    this.prevClock = this.firstUpdate ? -Infinity : this.clock;
    this.firstUpdate = false;
    this.wall += ms;
    this.clock = showTimeAt(this.stops, this.wall);
    this.updateLine(realMs);
    this.sampleLooks();
  }

  /**
   * 敵のせりふを進める。出ていれば時計を進め（時間で消えたら、その時の演出の時計を `lineEndedAt` に入れる）、
   * 待っていれば演出の時計が出る時刻に達したときに出し始める。
   * @param {number} realMs 倍率を掛けない時間（ms）
   * @returns {void}
   */
  updateLine(realMs) {
    if (this.lineShow.isBusy()) {
      this.lineShow.update(realMs);
      if (!this.lineShow.isBusy()) this.lineEndedAt = this.clock;
    } else if (this.lineShow.isPending() && this.clock >= this.timeline.line.at) {
      this.lineShow.start();
    }
  }

  /**
   * 出ている敵のせりふを消す（待っているだけなら何もしない）。消した後は次のフェーズへの間を足さない（`lineEndedAt` は入れない）。
   * @returns {boolean} 出ているせりふを消したら true
   */
  closeLine() {
    if (!this.lineShow.isBusy()) return false;
    this.lineShow.close();
    return true;
  }

  /**
   * 直前の `update` の間（prevClock < 時刻 <= clock）に起きたきっかけの段の種類を、時刻の順に返す（状態は変えない）。
   * @returns {string[]} 段の種類の並び
   */
  cuesInLastUpdate() {
    return this.cues.filter((cue) => this.prevClock < cue.time && cue.time <= this.clock).map((cue) => cue.type);
  }

  /**
   * 城または敵の HP が 0 になったか（演出の時計が `knockoutAt` に達したか。状態は変えない）。
   * @returns {boolean} HP が 0 になる攻防で、その時刻に達していれば true（なければ常に false）
   */
  isKnockedOut() {
    return this.knockoutAt !== null && this.clock >= this.knockoutAt;
  }

  /**
   * 演出が終わったか（演出の時計が時間割の終わりに達し、敵のせりふが待っても出てもいない）。
   * 燃える札・火・残り火の見た目の終わり、次へ進むまでの間（`isReadyToLeave`）、`view()` の `finished` はこの答えを読む。
   * 内訳・決着の音・次のフェーズなど、攻防が落ち着いた後に始めるものは `BattleShowScene.isSettled()` を読む（暗幕は `finished` に加えて、姿が変わる見せ方が済んだことも見る）。
   * @returns {boolean}
   */
  isFinished() {
    return this.clock >= this.timeline.endTime && !this.lineShow.isPending() && !this.lineShow.isBusy();
  }

  /**
   * 次のフェーズへ進んでよいか（終わってから間を置く）。間は演出の時計で測り、起点は時間割の終わりと、
   * 敵のせりふが時間で消えた時の遅い方。
   * @returns {boolean}
   */
  isReadyToLeave() {
    const from = Math.max(this.timeline.endTime, this.lineEndedAt ?? this.timeline.endTime);
    return this.isFinished() && this.clock >= from + BATTLE_ANIM.endDelayMs;
  }

  /**
   * 「防いだ！」がこの攻防でまだ出ていないか（状態は変えない）。盤面の印を、文字が出るまで残すために読む。
   * @returns {boolean} 時間割に `ailmentGuard` があり、演出の時計がその `start` より前なら true
   */
  guardMarkHeld() {
    return this.timeline.ailmentGuard !== null && this.clock < this.timeline.ailmentGuard.start;
  }

  /**
   * 燃える段の盤面の見た目を作る（状態は変えない）。燃える札がない・演出が終わったときは null
   * （ルール層の盤面をそのまま描く）。
   * @returns {import('./burnTrack.js').BurnBoardLook|null}
   */
  boardView() {
    if (this.timeline.burns.length === 0 || this.isFinished()) return null;
    return sampleBurnBoard(this.timeline.burns, this.before.columns, this.clock);
  }

  /**
   * 演出の間に盤面へ見せる火の列を答える（状態は変えない）。攻防の前の火に、時計が火の付く時刻（時間割の `columnFires.start`）以上なら新しい火を合わせる。
   * 演出が終わったら null（ルール層の火をそのまま描く。前のターンの火・倒した敵の火はそこで消える）。
   * @returns {number[]|null} 火のある列の番号の並び（小さい順・重なりなし）
   */
  columnFires() {
    if (this.isFinished()) return null;
    const lit = this.timeline.columnFires;
    const added = lit !== null && this.clock >= lit.start ? lit.columns : [];
    return [...new Set([...this.before.columnFires, ...added])].sort((a, b) => a - b);
  }

  /**
   * 演出の間に盤面へ見せる残り火の見た目を答える（状態は変えない）。
   * @returns {import('./emberShow.js').EmberLook|null} 演出が終わったら・火を持たない敵は null
   */
  embers() {
    return this.isFinished() ? null : emberBattleLook(this.timeline.embers, this.clock);
  }

  /**
   * 魅了の待つ弾の見た目を作る（状態は変えない）。散る段がなければ null。散る段の開始の前は攻防の前に待つ弾の写し（魅了（小）の待つ弾は `beguile` の弾が描くので、なければ null）、
   * 開始からは散る弾の並び（元は時間割の `idleOrbs`）。
   * @returns {BattleLook['charm']}
   */
  charmLook() {
    const idle = this.timeline.idleOrbs;
    const span = this.timeline.charmScatter;
    if (idle === null || span === null) return null;
    if (this.clock < span.start) return { idle: this.before.charmIdle ?? null, scatter: null };
    return { idle: null, scatter: { idle, orbs: sampleCharmScatter(this.charmSeeds, span, this.clock) } };
  }

  /**
   * 魅了（小）の弾と「魅了！」の見た目を作る（状態は変えない）。魅了（小）の段がなければ null。
   * @returns {BattleLook['beguile']}
   */
  beguileLook() {
    const track = this.timeline.beguile;
    if (track === null) return null;
    return sampleBeguile(track, this.clock, this.timeline.charmScatter?.start ?? Infinity);
  }

  /**
   * 予告の札に出す予告を返す（状態は変えない）。魅了（小）で吸い込む弾が着いた時計以降は足した後の量、それ以外は攻防の結果の予告そのまま。
   * @returns {BattleLook['intent']}
   */
  intentLook() {
    const track = this.timeline.beguile;
    if (track !== null && track.landAt !== null && this.clock >= track.landAt) return this.beguiledIntent;
    return this.result.enemyAction;
  }

  /**
   * 軍勢の数の見た目を作る（状態は変えない）。軍勢を持たない敵は null。
   * 人数は時間割の `legion` を演出の時計で引いた表示値、`ready`（線以上か）は攻防の前の写しのまま（演出の間は変えない）。
   * @returns {BattleLook['legion']}
   */
  legionLook() {
    const count = sampleLegion(this.timeline.legion, this.clock);
    if (count === null) return null;
    return { count, ready: this.before.legion?.ready ?? false };
  }

  /**
   * 描画用の見た目の値を作る（状態は変えない）。
   * @returns {BattleLook}
   */
  view() {
    const finished = this.isFinished();
    const tl = this.timeline;
    return {
      troops: this.swarm,
      hitMarks: this.marks,
      figure: this.figure,
      fx: this.fx.impacts,
      stage: this.fx.stage,
      pose: this.pose,
      siege: this.siege,
      troopCounts: sampleTroopCounts(tl.troopCounter, this.clock),
      troopExtras: sampleTroopExtras(tl.troopCounter, this.clock),
      stoneCounts: sampleStoneCounts(tl.stoneCounter, this.clock),
      vanish: this.before.stone?.vanish ?? null,
      heads: tl.heads === null ? null : sampleHeads(tl.heads, this.clock, this.figure.dy),
      bites: this.before.bites ?? null,
      theftForecast: this.before.theftForecast ?? 0,
      theftCoins: tl.theft === null ? null : sampleTheft(tl.theft, this.clock),
      riposteLights: tl.riposte === null ? null : sampleRiposte(tl.riposte, this.clock),
      shieldCount: shieldCountAt(tl.body, this.clock),
      castleHp: finished ? this.result.castleHp : sampleHp(tl.castleHpStart, tl.castleHpChanges, this.clock),
      enemyHp: finished ? this.result.enemyHp : sampleHp(tl.enemyHpStart, tl.enemyHpChanges, this.clock),
      castleLostMaxHp: finished ? this.result.castleLostMaxHp : sampleHp(tl.castleLostMaxHpStart, tl.castleLostMaxHpChanges, this.clock),
      charm: this.charmLook(),
      intent: this.intentLook(),
      beguile: this.beguileLook(),
      endure: finished ? null : endureCallLook(tl.endure, this.clock),
      ailmentGuardCall: finished ? null : endureCallLook(tl.ailmentGuard, this.clock),
      bulwark: finished ? null : bulwarkCallLook(tl.bulwark, this.clock),
      chant: tl.chant === null ? null : { left: chantLeftAt(tl.chant, this.clock), call: finished ? null : chantCallLook(tl.chant, this.clock) },
      meteorPower: tl.meteorPower === null ? null : chantLeftAt(tl.meteorPower, this.clock),
      misfireCall: finished ? null : chantCallLook(tl.meteorPower, this.clock),
      meteor: sampleMeteor(tl.meteor, this.clock),
      embers: emberBattleLook(tl.embers, this.clock),
      revengeStock: tl.revenge === null ? null : revengeStockAt(tl.revenge, this.clock),
      markScale: rageMarkScale(this.clock),
      legion: this.legionLook(),
      castleGuard: finished ? null : this.before.castleGuard ?? null,
      castleRiposte: finished ? null : this.before.riposte ?? null,
      castleBarrier: finished || !this.before.barrier ? null : { heroId: this.before.barrier.heroId, amount: sampleHp(tl.barrierStart, tl.barrierChanges, this.clock) },
      burrow: this.burrowLook,
      study: tl.study === null ? null : studyLook(tl.study, this.clock, enemyFigureFallAt(tl.body), enemyBodyEnd(tl.body)),
      line: this.lineShow.look(),
      bowmen: tl.bowmen === null ? null : finished ? { count: this.result.bowmen, bodies: null, marks: [] } : sampleBowmen(tl.bowmen, this.clock),
      traps: tl.traps === null ? null : finished ? { count: this.result.traps, bodies: null, marks: [] } : sampleTraps(tl.traps, this.clock),
      trapPass: this.before.trapPass ?? null,
      finished,
    };
  }
}
