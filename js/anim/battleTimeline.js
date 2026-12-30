/**
 * 段の並びから、段の時刻（同時に始める段を含む）・兵の名簿・敵の体・ヒットマーク・当たりの記録・メテオの岩の記録（meteorFallShow.js。段 `meteorFall` の脚と消える時刻。消えるまでを演出の終わりに含める）・HP の変化・城の結界の表示値の変化・城の減った最大 HP の表示値の変化・金貨が換わった城の弓兵の記録（bowmenShow.js。突撃の段で走り出し、弓兵が受ける段で落ちる。動きと「−N」が終わるまでを演出の終わりに含める）・金貨が換わった罠の記録（trapShow.js。罠が受ける段で消える。動きと「−N」が終わるまでを演出の終わりに含める）・燃える札・音のきっかけの時刻を組み立てて時間割にする。
 * きっかけの時刻の式はここだけにある（兵器に当たる段は `siegeShow.js` の `addSiegeHit`、軍勢に当たる段は `legionShow.js` の `addLegionHit`、全回復の段は `headShow.js` の `addRegrow`、穴掘りに当たる段・城への直接攻撃の段は `burrowShow.js` の `addDiggerHit`・`addBurrowRaid`、先頭で受け止める勇者が敵の側の兵・打撃を受ける段は `bulwarkShow.js` の `addBulwarkBlock`・`addStrikeBulwark`、行動の積み上げの弾が生まれる時刻と着く時刻は `studyOrbShow.js` の `buildStudyTrack`。もぐる動きの時刻は `sinkBurrow` が決めるが、きっかけの時刻は返さない。例外を足したら、この並びに足す）。描画も状態の変更も行わない。待っていた自軍の兵・城の弓兵の兵・石像・子の引き継ぎと、亡者に変わる兵（raiseShow.js）・攻城兵器の体（siegeShow.js）・軍勢の体と表示値（legionShow.js）・飛ぶ段と空振り（flightShow.js）・石像の段（stoneShow.js）・デスの段（deathShow.js。兵が倒れて亡者として起き上がる。きっかけは段の始め）・首の段（headShow.js。全回復の段と、落ちる・生える首の時間割。落ちる首は段の下端 `boardLayout.battle.area` と首の絵の上端を読む）の段ごとの呼び出しも行う。散る段（開始と長さ。時刻の式はここだけ）も置く。先頭で受け止める勇者の段（bulwarkShow.js。前に立つ・受ける。受けた量の呼びが消えるまでを演出の終わりに含める）の呼び出しも行う。魅了（小）の段（beguileShow.js）の呼び出しと、足した防御のシールドの並べ直し（enemyBody.js）の呼び出しも行う。返しが本体に当たる段では、盾の兵から敵の体へ飛ぶ光の記録（riposteShow.js）を足す。城への当たりの段に `stolen` があれば、金貨が飛ぶ記録（theftShow.js）を城の HP の表示が減り始める時刻から作る。守りで防いだ段の止まる位置と守りの修理の段も置く。穴掘りの体（burrowShow.js。穴掘りに当たる段 `diggerHit`・城への直接攻撃の段 `burrowRaid` と、段がすべて終わった後の生き残りのもぐる動き）も作る（量・守り・結界は段の写しだけを使う）。城が一度だけ倒れないで残る段（城の HP の表示が 0 で止まって戻る時刻と「不屈！」の出る時刻。式はここと `endureShow.js` の段の長さだけ）も置く。デス詠唱の「中断まで」の減りと「中断！」の記録（chantShow.js）は、敵の HP の変化がそろった後に作り、「中断！」が消える時刻を演出の終わりに含める。復讐の剣の溜まった量が増える記録（revengeShow.js）も、敵の HP の変化がそろった後に作る（増えるのは HP が減る時刻なので、演出の終わりは延びない）。メテオの量の減りと「不発！」の記録（meteorPowerShow.js）も、敵の HP の変化がそろった後に作り、「不発！」が消える時刻を演出の終わりに含める。敵の妨害を防いだときの「防いだ！」の出る時刻（段 `ailmentGuard` の始め、盗むは段の `theftGuarded` の城への当たりの時刻）も置く。列に残る火が付く時刻（段 `burn` の `fires` があるときの段の始め）も置く。持ち場の残り火が付く時刻（段 `emberLight` の始め）も置く。行動の積み上げの弾の記録（studyOrbShow.js）は、段がすべて組み上がった後に作り、最後の弾が着く時刻を演出の終わりに含める。敵のせりふが出る時刻（攻防の結果の `line` があるときだけ。式はここの `lineTrackOf` だけ。演出の終わりの時刻より後にはしない）も置く。城の減った最大 HP（ゲージの赤い部分）の表示値の変化は、段を1つ組み立てるたびに `maxHpShow.js` を呼んで作る（時刻の決め方はそちら。新しいきっかけは足さない）。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { createHpChange } from './hpTrack.js';
import { addMaxHpStep, createMaxHpTrack } from './maxHpShow.js';
import { burnCueOffsets, burnStepDuration, createBurnTracks } from './burnTrack.js';
import {
  chargePoints,
  chargeTo,
  clashPairs,
  createTroopRoster,
  enterCastle,
  finishTroops,
  marchSquad,
  markAutoTroops,
  markBulwarkTroops,
  markConvertedTroops,
  markEliteTroops,
  markPierceTroops,
  orderPierceTroops,
  OWN_KINDS,
  rosterEndTime,
  rosterEndTimes,
  rosterPointDrops,
  bowmenGoneAt,
  recallBowmen,
  spawnArcher,
  spawnTroops,
} from './troopRoster.js';
import { createTroopCounter } from './troopCounter.js';
import { crackStones, createStoneCounter, petrifyTroops, placeStoneTroops } from './stoneShow.js';
import { enterEnemyTroops, strikeCastle, strikeTroops } from './enemyAttacks.js';
import { dashBack, dashForward } from './figureDash.js';
import { addFlightLeg, swingAtNothing } from './flightShow.js';
import { enemyDash, enemyPace } from './enemyShows.js';
import {
  addBulwarkBlock,
  addStrikeBulwark,
  bulwarkPoint,
  bulwarkTrackEnd,
  createBulwarkTrack,
  noteBulwark,
  standBulwark,
} from './bulwarkShow.js';
import { buildBeguileTrack } from './beguileShow.js';
import { endureStepMs } from './endureShow.js';
import { buildChantTrack, chantTrackEnd } from './chantShow.js';
import { buildRevengeTrack } from './revengeShow.js';
import { buildMeteorPowerTrack } from './meteorPowerShow.js';
import { addMeteorFall, finishMeteorTrack, meteorTrackEnd } from './meteorFallShow.js';
import { buildTheftTrack, theftEnd } from './theftShow.js';
import { addRiposteLight, riposteEnd } from './riposteShow.js';
import { buildStudyTrack, studyArriveAt, studyTrackEnd } from './studyOrbShow.js';
import {
  addEnemyShields,
  createEnemyBody,
  defeatEnemyBody,
  dropBornMinions,
  dropEnemyGuards,
  enemyBodyEnd,
  hitEnemyBody,
  hitEnemyBodyByRiposte,
  hitEnemyShield,
  isEnemyFigureDown,
} from './enemyBody.js';
import { addHitMark, createHitMarkList, hitMarksEnd } from './hitMarks.js';
import { createImpactLog, recordStepImpacts, watchStep } from './impactLog.js';
import { battleFxEnd } from './battleFx.js';
import { checkWaitingMinions, hatchMinions, marchMinions, placeWaitingMinions } from './minionShow.js';
import { raiseFallen, watchRaise } from './raiseShow.js';
import { fallDeadTroops } from './deathShow.js';
import { addLegionHit, createLegionBody, routLegion, sortieLegion } from './legionShow.js';
import { addSiegeBulwark, addSiegeFire, addSiegeHit, breakSiegeAt, createSiegeBody, siegeBodyEnd } from './siegeShow.js';
import { addRegrow, buildHeadTrack, headTrackEnd } from './headShow.js';
import { addBurrowRaid, addDiggerHit, burrowBodyEnd, createBurrowBody, sinkBurrow } from './burrowShow.js';
import { bowmenTrackEnd, createBowmenTrack, dropBowmen, launchBowmen, returnBowmen } from './bowmenShow.js';
import { createTrapTrack, dropTraps, trapTrackEnd } from './trapShow.js';

/**
 * 時刻つきの段。BattleStep に start・end（ms）と、音のきっかけの時刻 cueTimes（絶対時刻 ms。なければ空）を足したもの。
 * @typedef {import('./battleSteps.js').BattleStep & {start: number, end: number, cueTimes: number[]}} TimedStep
 */

/**
 * 攻防の演出の時間割。
 * @typedef {Object} BattleTimeline
 * @property {TimedStep[]} steps 時刻つきの段
 * @property {import('./troopRoster.js').TroopRoster} roster 兵1体ずつの名簿
 * @property {import('./troopCounter.js').TroopCounter} troopCounter 攻撃・防御・修理の人数の表示値
 * @property {import('./stoneShow.js').StoneCounter} stoneCounter 石像の人数の表示値の元（`sampleStoneCounts` で時計から引く。石像がなければ全部 0）
 * @property {import('./hpTrack.js').HpChange[]} castleHpChanges 城の HP の表示値の変化
 * @property {import('./hpTrack.js').HpChange[]} enemyHpChanges 敵の HP の表示値の変化
 * @property {import('./hpTrack.js').HpChange[]} barrierChanges 城の結界の表示値の変化（結界の段の当たりで減る。結界がなければ空）
 * @property {import('./hpTrack.js').HpChange[]} castleLostMaxHpChanges 城の減った最大 HP（ゲージの赤い部分）の表示値の変化（作るのは `maxHpShow.js`。印のある段がなければ空）
 * @property {import('./burnTrack.js').BurnTrack[]} burns 燃える札の記録（なければ空）
 * @property {{start: number, columns: number[]}|null} columnFires 列に残る火が付く時刻と列の番号（段 `burn` に `fires` があるときだけ。`start` は段の始め＝札の明滅の始まり。なければ null）
 * @property {import('./emberShow.js').EmberBattleTrack|null} embers 持ち場の残り火の記録（攻防の前の数と、段 `emberLight` の始め・持ち場・数。火を持たない敵は null。火を持つ敵は段がなくても攻防の前の数を持つ）
 * @property {import('./enemyBody.js').EnemyBody} body 敵の体（群れ・シールド・倒れる絵）の記録
 * @property {import('./bulwarkShow.js').BulwarkTrack|null} bulwark 先頭で受け止める勇者が受けた量の呼びの記録（`bulwarkCallLook` で時計から引く。勇者がいなければ null）
 * @property {import('./siegeShow.js').SiegeBody} siege 攻城兵器の体の記録（兵器がなければ `present: false` の空の記録）
 * @property {import('./legionShow.js').LegionBody} legion 軍勢の記録（軍勢の数の表示値の変化。軍勢を持たない敵は `present: false` の空の記録）
 * @property {import('./burrowShow.js').BurrowBody} burrow 穴掘りの体の記録（穴掘りを持たない敵・攻防の前の写しがなければ `present: false` の空の記録）
 * @property {import('./hitMarks.js').HitMarkList} hitMarks ヒットマークの記録
 * @property {import('./impactLog.js').ImpactLog} impacts 当たりの記録（時刻・位置・種類・大きな一撃か・段の番号）
 * @property {import('./headShow.js').HeadTrack|null} heads 首の時間割（`sampleHeads` で時計と体のずれから引く。落ちる首は倒れる体と同じ作りの1体分の動きを持つ。首を持たない敵は null）
 * @property {import('./charmScatter.js').CharmScatterSpan|null} charmScatter 待つ魅了の弾が散る段の開始と長さ（散る弾の元 `idleOrbs` があるときだけ。最後の段・エフェクトなどすべてが終わった時刻から始まる。なければ null）
 * @property {import('./beguileShow.js').BeguileTrack|null} beguile 魅了（小）の演出の記録（段 `beguile` があるときだけ。なければ null）
 * @property {import('./theftShow.js').TheftTrack|null} theft 金貨が城から敵へ飛ぶ演出の記録（`stolen` を持つ段があるときだけ。出る時刻はその段の城の HP の表示が減り始める時刻 `cueTimes[0]`。なければ null）
 * @property {import('./riposteShow.js').RiposteTrack|null} riposte 返しの光の記録（段 `riposteHit` があるときだけ。光が着く時刻はその段の敵の HP の表示が減り始める時刻。なければ null）
 * @property {import('./endureShow.js').EndureTrack|null} endure 城が一度だけ倒れないで残る演出の記録（段 `endure` があるときだけ。「不屈！」の出る時刻を持つ。なければ null）
 * @property {import('./chantShow.js').ChantTrack|null} chant デス詠唱の「中断まで」の減りと「中断！」の記録（攻防の前の写しの `chant` があるときだけ。敵の HP の表示値の変化の写しで作る。なければ null）
 * @property {import('./chantShow.js').ChantTrack|null} meteorPower メテオの量の減りと「不発！」の記録（チャージのターンの攻防だけ。`buildMeteorPowerTrack` が敵の HP の表示値の変化の写しで作る。なければ null）
 * @property {import('./meteorFallShow.js').MeteorTrack|null} meteor メテオの岩の記録（段 `meteorFall` があるときだけ。`sampleMeteor` で時計から引く。なければ null）
 * @property {import('./revengeShow.js').RevengeTrack|null} revenge 復讐の剣の溜まった量が増える記録（攻防の前の写しの `revenge` があるときだけ。敵の HP の表示値の変化の写しで作る。なければ null）
 * @property {{start: number}|null} ailmentGuard 敵の妨害を防いだときの「防いだ！」が出る時刻（段 `ailmentGuard` か段の `theftGuarded` があるときだけ。なければ null）。文字の時間と見た目の値は「不屈！」と同じ（`endureShow.js`）
 * @property {Object<string, {count: number, suit: (string|null)}>|null} idleOrbs 散る段で散る弾の元（攻防の前に待つ魅了の弾 `before.charmIdle` か、魅了（小）の待つ弾 `beguile.idle`。人数が 1 以上のゲージがなければ null）
 * @property {import('./studyOrbShow.js').StudyTrack|null} study 行動の積み上げの飛ぶ弾の記録（数える敵の攻防だけ。増えない攻防は弾の並びが空。数えない敵は null）
 * @property {import('./bowmenShow.js').BowmenTrack|null} bowmen 金貨が換わった城の弓兵の体・人数の表示値・「−N」の記録（攻防の前の写しの `bowmen` がいる攻防だけ。なければ null）
 * @property {import('./trapShow.js').TrapTrack|null} traps 金貨が換わった罠の体・数の表示値・「−N」の記録（攻防の前の写しの `traps` がある攻防だけ。なければ null）
 * @property {number} castleHpStart 城の HP の表示値の初期値
 * @property {number} castleLostMaxHpStart 城の減った最大 HP の表示値の初期値（`before.castleLostMaxHp`）
 * @property {number} barrierStart 城の結界の表示値の初期値（`before.barrier?.amount ?? 0`）
 * @property {number} enemyHpStart 敵の HP の表示値の初期値
 * @property {number} endTime 演出の終わりの時刻（ms。エフェクトが消える時刻を含む）。段がなければ 0
 * @property {LineTrack|null} line この攻防の後に敵が言うせりふの文と出る時刻（`BattleResult.line` がなければ null。出ている時間は `endTime` に含めず、`battleDirector.js` が待つ）
 */

/**
 * 敵のせりふが出る時刻の記録。
 * @typedef {Object} LineTrack
 * @property {number} at 出る時刻（ms）
 * @property {string} text 言う文
 */

/**
 * 組み立て中の状態。
 * @typedef {Object} BuildState
 * @property {import('./troopRoster.js').TroopRoster} roster 兵の名簿
 * @property {import('./hpTrack.js').HpChange[]} castleChanges 城の HP の変化
 * @property {import('./hpTrack.js').HpChange[]} enemyChanges 敵の HP の変化
 * @property {number} castleShown 城の HP の今の表示値
 * @property {number} enemyShown 敵の HP の今の表示値
 * @property {import('./hpTrack.js').HpChange[]} barrierChanges 城の結界の表示値の変化
 * @property {number} barrierShown 城の結界の今の表示値
 * @property {import('./maxHpShow.js').MaxHpTrack} maxHp 城の減った最大 HP の表示値の記録
 * @property {import('./bowmenShow.js').BowmenTrack|null} bowmen 金貨が換わった城の弓兵の記録（いなければ null）
 * @property {import('./trapShow.js').TrapTrack|null} traps 金貨が換わった罠の記録（なければ null）
 * @property {number|null} bowmenRecallBy 戦場に残る弓兵の兵を城へ帰し終える時刻（`hitBowmen` が入れ、段がすべて終わった後に `recallBowmen` が読む。帰さなくてよければ null）
 * @property {import('./burnTrack.js').BurnTrack[]} burns 燃える札の記録
 * @property {{start: number, columns: number[]}|null} columnFires 列に残る火が付く時刻と列の番号（段 `burn` の builder が入れる。なければ null）
 * @property {{at: number, gauge: string, amount: number}|null} emberLight 持ち場の残り火が付く時刻・持ち場・数（段 `emberLight` の builder が入れる。なければ null）
 * @property {import('./enemyBody.js').EnemyBody|null} body 敵の体（名簿の用意の後に作る）
 * @property {import('./siegeShow.js').SiegeBody|null} siege 攻城兵器の体（名簿の用意の後に作る）
 * @property {import('./legionShow.js').LegionBody|null} legion 軍勢の記録（名簿の用意の後に作る）
 * @property {import('./burrowShow.js').BurrowBody|null} burrow 穴掘りの体（名簿の用意の後に作る）
 * @property {import('./hitMarks.js').HitMarkList} hitMarks ヒットマークの記録
 * @property {import('./impactLog.js').ImpactLog} impacts 当たりの記録
 * @property {string} typeId 敵の種類の識別子
 * @property {number} unit 敵の1体のポイント（`before.enemyUnit`。1 以上の整数）
 * @property {number[]} cueTimes いま組み立てている段の音のきっかけの時刻（絶対 ms。段ごとに空にして、builder が足す）
 * @property {import('../view/layout.js').Layout} boardLayout 盤面の配置（columnCardRects・discard と、敵の体・敵の側の兵の出る位置の battle を使う）
 * @property {number} riseEnd 亡者に変わった兵（デスで即死して寝返った兵も含む）が待つ場所に着く最後の時刻（ms。なければ 0。演出の終わりに含める）
 * @property {import('./beguileShow.js').BeguileTrack|null} beguile 魅了（小）の演出の記録（段 `beguile` の builder が入れる。なければ null）
 * @property {import('./theftShow.js').TheftTrack|null} theft 金貨が飛ぶ演出の記録（段に `stolen` があるとき、`buildBattleTimeline` の段のループが入れる。なければ null）
 * @property {import('./riposteShow.js').RiposteTrack|null} riposte 返しの光の記録（段 `riposteHit` の builder が足す。なければ null）
 * @property {import('./endureShow.js').EndureTrack|null} endure 城が残る演出の記録（段 `endure` の builder が入れる。なければ null）
 * @property {{start: number}|null} ailmentGuard 「防いだ！」が出る時刻（`markAilmentGuard` が入れる。なければ null）
 * @property {import('./meteorFallShow.js').MeteorTrack|null} meteor メテオの岩の記録（段 `meteorFall` の builder が入れる。なければ null）
 * @property {number|null} defeatedAt 敵全体の HP の表示が 0 になって倒れ始める時刻（ms。`settleDefeat` が最初の1回だけ入れる。倒れなければ null。立ったまま残る攻防でも入れる）
 * @property {import('./bulwarkShow.js').BulwarkTrack|null} bulwark 先頭で受け止める勇者の記録（写しに勇者がいなければ null）
 * @property {boolean} standing 敵の絵を倒さず立ったまま残すか（`buildBattleTimeline` の引数。読むのは `settleDefeat` だけ）
 */

/**
 * 魅了（小）の段。奪われる兵が弾になって飛び（`buildBeguileTrack`）、段の始めを音のきっかけにする。
 * 吸い込まれる弾が着く時刻（`landAt`）に、足した防御（`step.added.defense`）があれば敵のシールドを足した数で並べ直す。長さは `track.end − t`。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段（`troops`・`added`・`after`）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addBeguile(state, step, t) {
  const track = buildBeguileTrack(state.roster, step, t);
  state.beguile = track;
  state.cueTimes.push(t);
  if (track.landAt !== null && step.added.defense > 0) {
    addEnemyShields(state.body, state.roster, state.boardLayout.battle, step.added.defense, track.landAt);
  }
  return track.end - t;
}

/**
 * 散る段で散る弾の元を決める。攻防の前に待つ魅了の弾（`before.charmIdle`）と魅了（小）の待つ弾（`beguile.idle`）の、人数が 1 以上のゲージを持つ方。
 * 両方が人数を持つことはない（魅了（小）は魅了の予告のターンに起きない）。そろったら Error。どちらもなければ null。
 * @param {Object<string, {count: number, suit: (string|null)}>|null|undefined} charmIdle 攻防の前に待つ魅了の弾
 * @param {import('./beguileShow.js').BeguileTrack|null} beguile 魅了（小）の記録
 * @returns {Object<string, {count: number, suit: (string|null)}>|null} 散る弾の元（なければ null）
 * @throws {Error} 両方が人数を持つとき
 */
function idleOrbsOf(charmIdle, beguile) {
  const has = (idle) => Object.values(idle ?? {}).some((entry) => entry.count > 0);
  const charm = has(charmIdle);
  const small = has(beguile?.idle);
  if (charm && small) throw new Error('buildBattleTimeline: 魅了の待つ弾と魅了（小）の待つ弾が同時にあります');
  if (charm) return charmIdle;
  return small ? beguile.idle : null;
}

/**
 * 敵の守りが画面の外（攻撃の兵の後ろ）から守りの陣地へ跳ねて現れる段。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addForm(state, step, t) {
  return enterEnemyTroops(state.roster, state.boardLayout.battle, state.typeId, 'enemyGuard', 'offscreenBack', step.enemyGuards ?? 0, state.unit, t) - t;
}

/**
 * 敵の側の兵が、盾の兵（防御の兵）と組になって前へ進む（`enemyMarch` と `enemyAdvance` が使う）。
 * @param {BuildState} state 組み立て中の状態
 * @param {string} kind 敵の側の兵の種類
 * @param {number} pairs 盾の兵と相打ちで消し合うポイントの量
 * @param {number} t 進み始める時刻（ms）
 * @returns {number} 長さ（ms）
 */
function advanceEnemy(state, kind, pairs, t) {
  return marchSquad(state.roster, {
    kind,
    partnerKind: 'defense',
    pairs,
    dir: -1,
    advanceX: state.roster.layout.enemyAdvanceX,
    t,
    moveScale: enemyPace(state.typeId).moveScale,
    partnerScale: 1,
  });
}

/**
 * 敵の側の兵が画面の外・口・軍勢の並びから出て、防御の兵とぶつかる位置まで進む段。
 * `halt` の段は出て並ぶところで終える（先頭で受け止める勇者が受けた後の段 `enemyAdvance` で進む）。
 * 出る場所（段の `from`）が `'legion'` のときだけ、軍勢の数の表示値を段の量だけ段の始めに減らす（`sortieLegion`。敵の種類では分けない）。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addEnemyMarch(state, step, t) {
  const kind = step.kind ?? 'enemy';
  if (step.from === 'legion') sortieLegion(state.legion, step.amount, t);
  const arrived = enterEnemyTroops(state.roster, state.boardLayout.battle, state.typeId, kind, step.from ?? 'offscreen', step.amount, state.unit, t);
  if (step.halt === true) return arrived - t;
  return arrived - t + advanceEnemy(state, kind, step.pairs ?? 0, arrived);
}

/**
 * 先頭で受け止める勇者が敵の側の兵・炎・子を受ける段（`bulwarkShow.js` の `addBulwarkBlock`）。移動の時間はその敵の `moveScale` 倍。きっかけは最初の当たり。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addBulwarkBlockStep(state, step, t) {
  const moveMs = BATTLE_ANIM.hitMoveMs * enemyPace(state.typeId).moveScale;
  const { duration, cueTimes } = addBulwarkBlock(state.bulwark, state.roster, step, t, moveMs);
  state.cueTimes.push(...cueTimes);
  return duration;
}

/**
 * 先頭で受け止める勇者が絵の敵の打撃を受ける段（`bulwarkShow.js` の `addStrikeBulwark`）。きっかけは最初の打撃の時刻。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addStrikeBulwarkStep(state, step, t) {
  const { duration, cueTimes } = addStrikeBulwark(state.bulwark, state.roster, state.hitMarks, step, t);
  state.cueTimes.push(...cueTimes);
  return duration;
}

/**
 * 兵器の石を先頭で受け止める勇者が受ける段。石が勇者へ飛び、着いた時刻を受けた量の記録ときっかけにする。
 * 段の長さは石の着く時刻まで（続く `fromBulwark` の `siegeFire` の石は、着いた時刻から押し進む）。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段（`amount` は受ける量）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addSiegeBulwarkStep(state, step, t) {
  const arrival = addSiegeBulwark(state.siege, state.hitMarks, bulwarkPoint(state.roster), t);
  noteBulwark(state.bulwark, step.amount, arrival);
  state.cueTimes.push(arrival);
  return arrival - t;
}

/**
 * 相打ちの段の、ぶつかって落ち始める時刻。段の始め t と、名簿の組（進む側が kind で、両方ともまだ終わっていないもの）の2体の
 * 行進が終わる時刻（freeAt）の遅い方。行進の段の長さには「遅れの広がり」が含まれるのでふつうは t のままだが、
 * 組の片方の行進が終わる前に落ちて2体の時刻がずれることがないよう、ここで必ず行進の後にそろえる。
 * @param {BuildState} state 組み立て中の状態
 * @param {string} kind 落ちる側の種類
 * @param {number} t 段の始め（ms）
 * @returns {number} ぶつかる時刻（ms。t 以上）
 */
function clashStartOf(state, kind, t) {
  let start = t;
  for (const { unit, partner } of state.roster.contacts) {
    if (unit.kind !== kind || unit.end !== null || partner.end !== null) continue;
    start = Math.max(start, unit.freeAt, partner.freeAt);
  }
  return start;
}

/**
 * 相打ちの段。組になった2体が、双方の行進が終わった後に、跳ねて落ちる。きっかけは最初の組がぶつかる時刻。
 * @param {BuildState} state 組み立て中の状態
 * @param {string} kind 落ちる側の種類（'enemy'・'attack'）
 * @param {number} amount 消し合うポイントの量（1体1ポイントなら組の数）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addClash(state, kind, amount, t) {
  const start = clashStartOf(state, kind, t);
  const spread = clashPairs(state.roster, kind, amount, start);
  state.cueTimes.push(start);
  return start - t + spread + BATTLE_ANIM.clashMs;
}

/**
 * 城の結界の表示値が、当たりの時刻の並びで量だけ減る変化を足す。最初の時刻から最後の時刻まで（下限 hpMs）で減る。
 * 量が 0 以下なら何もしない。きっかけは足さない（音は段の当たりのきっかけのまま）。
 * @param {BuildState} state 組み立て中の状態
 * @param {number} amount 減る量
 * @param {number[]} times 当たった時刻（ms）の昇順（呼ぶ側は当たりの時刻を必ず渡す）
 * @returns {void}
 */
function dropBarrier(state, amount, times) {
  if (amount <= 0) return;
  const first = times.length > 0 ? times[0] : 0;
  const last = times.length > 0 ? times[times.length - 1] : first;
  const to = state.barrierShown - amount;
  state.barrierChanges.push(createHpChange({ from: state.barrierShown, to, start: first, duration: Math.max(BATTLE_ANIM.hpMs, last - first) }));
  state.barrierShown = to;
}

/**
 * 弓兵が受ける段（`step.bowmen` が 1 以上の、城に当たる段）の城の弓兵の動き。走り出していた体を戻し、当たりの時刻に落とす。
 * 戻り始めるのは、名簿の弓兵が全員見えなくなった時刻（段の始めより前にはしない）。当たりの時刻に体が立っているように、最初の当たりの `bowmenReturnMs` 前（段の始めより前なら段の始め）より遅くはしない
 * （敵に当たって落ちている兵がまだ見えていれば、その間だけ重なる）。当たらずに戦場に残る兵がいれば、その時刻までに城へ帰す（`state.bowmenRecallBy`）。
 * ほかの段では何もしない（結界の減りは `dropBarrier`）。
 * 弓兵が受ける段の種類を足すときは、組み立てでこの関数を呼ぶ。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 段の始め（ms）
 * @param {number[]} times 当たった時刻（ms）の昇順
 * @returns {void}
 */
function hitBowmen(state, step, t, times) {
  if ((step.bowmen ?? 0) <= 0) return;
  if (state.bowmen !== null && state.bowmen.out.length > 0) {
    const latest = Math.max(t, times[0] - BATTLE_ANIM.bowmenReturnMs);
    const gone = bowmenGoneAt(state.roster);
    if (gone.idle) state.bowmenRecallBy = latest;
    returnBowmen(state.bowmen, gone.idle ? latest : Math.min(latest, Math.max(t, gone.at)));
  }
  dropBowmen(state.bowmen, step.bowmen, times);
}

/**
 * 当たった時刻の並びから、HP の表示が減る変化を足す（城・敵で共通）。最初の時刻から最後の時刻まで（下限 hpMs）で減る。
 * きっかけは最初の時刻。
 * @param {BuildState} state 組み立て中の状態
 * @param {'castle'|'enemy'} target 減る HP
 * @param {number} amount 減る量
 * @param {number[]} arrivals 当たった時刻（ms）の昇順（空なら t から hitMoveMs 後）
 * @param {number} t 段の開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function dropHp(state, target, amount, arrivals, t) {
  const T = BATTLE_ANIM;
  const first = arrivals.length > 0 ? arrivals[0] : t + T.hitMoveMs;
  const last = arrivals.length > 0 ? arrivals[arrivals.length - 1] : first;
  const hpDuration = Math.max(T.hpMs, last - first);
  if (target === 'castle') {
    const to = state.castleShown - amount;
    state.castleChanges.push(createHpChange({ from: state.castleShown, to, start: first, duration: hpDuration }));
    state.castleShown = to;
  } else {
    const to = state.enemyShown - amount;
    state.enemyChanges.push(createHpChange({ from: state.enemyShown, to, start: first, duration: hpDuration }));
    state.enemyShown = to;
  }
  state.cueTimes.push(first);
  return first + hpDuration - t;
}

/**
 * 敵の HP の表示が、攻撃の兵が当たるたびに、その当たりのポイントだけ減る変化を足す（1体1ポイントなら 1 ずつ）。
 * 当たりのポイントの合計と量が同じときだけ当たりごとにし、違うときは dropHp に任せる。きっかけは当たりの時刻ごと。
 * @param {BuildState} state 組み立て中の状態
 * @param {number} amount 減る量
 * @param {import('./troopRoster.js').EnemyStrike[]} hits 当たり（着く時刻の昇順。剣の当たりは `TroopHit`、返しは `RiposteStrike`）
 * @param {number} t 段の開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function dropEnemyHpByHits(state, amount, hits, t) {
  const total = hits.reduce((sum, hit) => sum + hit.points, 0);
  if (amount <= 0 || total !== amount) {
    return dropHp(state, 'enemy', amount, hits.map((hit) => hit.time), t);
  }
  const first = hits[0].time;
  const last = hits[hits.length - 1].time;
  for (const hit of hits) {
    const to = state.enemyShown - hit.points;
    state.enemyChanges.push(createHpChange({ from: state.enemyShown, to, start: hit.time, duration: 0 }));
    state.enemyShown = to;
    state.cueTimes.push(hit.time);
  }
  return first + Math.max(BATTLE_ANIM.hpMs, last - first) - t;
}

/**
 * 城への当たりの位置と城の HP の減る量を決める。守りで防いだ段（`step.guarded` が真）は守りのドームの縁で止まり、城の HP の表示は減らない（量 0）。
 * そうでなければ城の置き場所の x（`castleHitX`）まで走り込み、段の量だけ減る。位置は名簿の配置（`state.roster.layout`）から読むだけ。
 * 結界の段も `guarded` が付くので守りのドームの縁で止まる（結界の印は同じ楕円）。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @returns {{hitX: number, hitArea: import('../view/layout.js').TroopLayout['castleHitArea'], hpDrop: number}} 当たる x・当たりの範囲・城の HP の表示が減る量
 */
function castleTargetOf(state, step) {
  const layout = state.roster.layout;
  if (step.guarded === true) return { hitX: layout.guardHitX, hitArea: layout.guardHitArea, hpDrop: 0 };
  return { hitX: layout.castleHitX, hitArea: layout.castleHitArea, hpDrop: step.amount };
}

/**
 * 敵の側の兵が城に当たる位置へ進んで落ち（炎は消え）、城の HP の表示が減る段。進む時間はその敵の `moveScale` 倍。
 * 守りで防いだ段はドームの縁で止まり、城の HP の表示は減らない。
 * 結界の段（`step.barrier` が 1 以上）・弓兵が受ける段（`step.bowmen` が 1 以上）・罠が受ける段（`step.traps` が 1 以上）は、敵の側の兵を全員ではなく `step.amount` のポイントだけ結界の縁へ進め（境目の兵は傷ついて残る）、
 * 当たりの時刻で結界の表示値をその量だけ減らす（`dropBarrier`）か、弓兵を落とす（`hitBowmen`）か、罠を消す（`dropTraps`）。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addCastleHit(state, step, t) {
  const { hitX, hpDrop } = castleTargetOf(state, step);
  const moveMs = BATTLE_ANIM.hitMoveMs * enemyPace(state.typeId).moveScale;
  const kind = step.kind ?? 'enemy';
  const arrivals =
    (step.barrier ?? 0) >= 1 || (step.bowmen ?? 0) >= 1 || (step.traps ?? 0) >= 1
      ? chargePoints(state.roster, kind, step.amount, hitX, t, moveMs).map((hit) => hit.time)
      : chargeTo(state.roster, kind, Infinity, hitX, t, moveMs);
  dropBarrier(state, step.barrier ?? 0, arrivals);
  hitBowmen(state, step, t, arrivals);
  dropTraps(state.traps, step.traps ?? 0, arrivals);
  return dropHp(state, 'castle', hpDrop, arrivals, t);
}

/**
 * 本体に当たる段の後の倒れる処理。敵の体が倒れる時点（`isEnemyFigureDown`）なら、時刻 time に敵の体の倒れる処理（`defeatEnemyBody`。残ったシールドと守りの兵も落ちる）を記録し、
 * 残っている攻城兵器も崩れ始め（撃たない）、残っている軍勢の兵も落ちる（`routLegion`）。本体に当たる段はすべてこの関数を呼ぶ。
 * 敵全体の HP の表示が 0 のときは、最初の1回だけ time を `state.defeatedAt` に入れる（せりふのきっかけ `defeated` の時刻）。
 * 立ったまま残る攻防（`state.standing`）では絵を倒さず、シールドと守りの兵だけを片づける（`dropEnemyGuards`）。兵器・軍勢の落ち方と `defeatedAt` は同じ。
 * @param {BuildState} state 組み立て中の状態
 * @param {number} time 当たりで HP の表示が減り終わる時刻（ms）
 * @returns {void}
 */
function settleDefeat(state, time) {
  if (!isEnemyFigureDown(state.body, state.enemyShown)) return;
  if (state.enemyShown <= 0 && state.defeatedAt === null) state.defeatedAt = time;
  const dropBody = state.standing ? dropEnemyGuards : defeatEnemyBody;
  dropBody(state.body, state.roster, time, state.enemyShown <= 0);
  breakSiegeAt(state.siege, time);
  routLegion(state.legion, state.roster, time);
}

/**
 * 攻撃の兵が敵に当たって（精鋭は自分のポイントを1回で使い）、敵の HP の表示が減る段。HP の表示は当たるたびにその当たりのポイントだけ減る。きっかけは当たりごと。
 * HP の表示が 0 になる時刻に倒れる処理（`settleDefeat`）を通す。
 * 当たる先（`step.part`）は敵の体へ渡し、親の絵が倒れる時刻は `isEnemyFigureDown` で決める。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addEnemyHit(state, step, t) {
  const hits = hitEnemyBody(state.body, state.roster, step.amount, t, step.part ?? null);
  const d = dropEnemyHpByHits(state, step.amount, hits, t);
  settleDefeat(state, t + d);
  return d;
}

/**
 * 英雄の返しが敵の本体に当たる段。兵は動かさず、段の始めに盾の兵の当たる位置から光が出て、光が着く時刻（段の始めの `riposteFlyMs` 後。返しが当たる時刻を決めるのはここだけ）に
 * 敵の体の量を減らし（`hitEnemyBodyByRiposte`）、同じ時刻から敵の HP の表示が減る。光の着く位置は返しの当たりの位置（`addRiposteLight`）。倒れる処理は剣の当たりと同じ `settleDefeat`。敵全体が倒れたときは、先に生まれていた子（先制の攻防）も同じ時刻に落とす。
 * きっかけは当たる時刻。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段（`amount`・親子の敵は `part`）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addRiposteHit(state, step, t) {
  const arriveAt = t + BATTLE_ANIM.riposteFlyMs;
  const hits = hitEnemyBodyByRiposte(state.body, state.roster, step.amount, arriveAt, step.part ?? null);
  const strike = /** @type {import('./enemyBody.js').RiposteStrike} */ (hits[0]);
  state.riposte = addRiposteLight(state.riposte, t, arriveAt, strike);
  const d = dropEnemyHpByHits(state, step.amount, hits, t);
  settleDefeat(state, t + d);
  if (state.enemyShown <= 0) dropBornMinions(state.roster, t + d);
  return d;
}

/**
 * 敵の守りを抜ける兵が、守りの列を通り抜けて本体に当たる段。抜ける兵を前からの並びの一番前にしてから（`orderPierceTroops`）、
 * 本体への当たり（`addEnemyHit`。いる所から当たる位置まで1本の脚）をそのまま使う。HP の表示・体の落ち方・へこみ・倒れる処理・当たり先（`step.part`）は同じ。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addPierceHit(state, step, t) {
  orderPierceTroops(state.roster, 'lead');
  return addEnemyHit(state, step, t);
}

/**
 * 攻撃の兵が出て、敵の守りとぶつかる位置まで進む段。敵の守りを抜ける兵は並びの一番後ろにして（`orderPierceTroops`）、
 * この後の守り・穴掘り・軍勢・兵器との当たり合いに使わない。弓兵の矢がある段（`step.bowmen` が 1 以上）は、行進の前に城の弓兵を名簿の兵として走り出させる（`launchBowmen`）。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addMarch(state, step, t) {
  launchBowmen(state.bowmen, state.roster, step.bowmen ?? 0, t);
  orderPierceTroops(state.roster, 'held');
  return marchSquad(state.roster, {
    kind: 'attack',
    partnerKind: 'enemyGuard',
    pairs: step.pairs ?? 0,
    dir: 1,
    advanceX: state.roster.layout.attackAdvanceX,
    t,
    moveScale: 1,
    partnerScale: enemyPace(state.typeId).moveScale,
  });
}

/**
 * 攻撃の兵が敵の当たる位置まで進み、量のポイントだけ使って（精鋭は1回で複数）同じ数のシールドが剥がれて落ちる段（絵を持つ敵の防御）。HP は変わらない。
 * きっかけは兵が当たる位置に着いた時刻ごと。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addShieldBlock(state, step, t) {
  const T = BATTLE_ANIM;
  const arrivals = hitEnemyShield(state.body, state.roster, step.amount, t);
  const first = arrivals.length > 0 ? arrivals[0] : t + T.hitMoveMs;
  const last = arrivals.length > 0 ? arrivals[arrivals.length - 1] : first;
  if (arrivals.length > 0) {
    for (const at of arrivals) state.cueTimes.push(at);
  } else {
    state.cueTimes.push(first);
  }
  return last - t + T.clashMs;
}

/**
 * 修理の兵が城へ入って消え、城の HP の表示が増える段。HP は1体目が着いた時刻から、入る兵の残りのポイントの累積が量に着いた時刻までかけて増える。
 * きっかけは最初の兵が城に入った時刻。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addHeal(state, step, t) {
  const T = BATTLE_ANIM;
  const arrivals = enterCastle(state.roster, 'heal', t, T.healMoveMs);
  const first = arrivals.length > 0 ? arrivals[0].time : t + T.healMoveMs;
  const last = arrivals.length > 0 ? arrivals[arrivals.length - 1].time : first;
  let amountAt = first;
  let sum = 0;
  for (const arrival of arrivals) {
    amountAt = arrival.time;
    sum += arrival.points;
    if (sum >= step.amount) break;
  }
  const hpDuration = Math.max(T.hpMs, amountAt - first);
  const to = state.castleShown + step.amount;
  state.castleChanges.push(createHpChange({ from: state.castleShown, to, start: first, duration: hpDuration }));
  state.castleShown = to;
  state.cueTimes.push(first);
  return Math.max(first + hpDuration, last) - t;
}

/**
 * 飛ぶもののない打撃で、前からの防御の兵のポイントが打撃の量だけ使われ（精鋭は一部だけなら傷ついて残る）、打たれた兵にヒットマークが出る段。きっかけは最初の打撃の時刻。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addStrikeBlock(state, step, t) {
  const times = strikeTroops(state.roster, state.hitMarks, 'defense', step.amount, t);
  state.cueTimes.push(times.length > 0 ? times[0] : t);
  return (times.length > 0 ? times[times.length - 1] : t) - t + BATTLE_ANIM.clashMs;
}

/**
 * 盾以外の自軍の兵（修理・剣）への打撃で、前からの `step.gauge` の兵のポイントが打撃の量だけ使われ（精鋭は一部だけなら傷ついて残る）、打たれた兵にヒットマークが出る段。きっかけは最初の打撃の時刻。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段（`gauge` は打たれる兵の種類）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addStrikeIntercept(state, step, t) {
  const times = strikeTroops(state.roster, state.hitMarks, step.gauge, step.amount, t);
  state.cueTimes.push(times.length > 0 ? times[0] : t);
  return (times.length > 0 ? times[times.length - 1] : t) - t + BATTLE_ANIM.clashMs;
}

/**
 * 飛ぶもののない打撃で、城の当たりの範囲にヒットマークが1つずつ出て、城の HP の表示が減る段。きっかけは最初の打撃の時刻。
 * 守りで防いだ段はドームの縁の範囲にヒットマークが出て、城の HP の表示は減らない。結界の段（`step.barrier` が 1 以上）は打撃の時刻で結界の表示値も減らし、弓兵が受ける段は打撃の時刻で弓兵を落とし（`hitBowmen`）、罠が受ける段は打撃の時刻で罠を消す（`dropTraps`）。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addStrikeCastle(state, step, t) {
  const { hitArea, hpDrop } = castleTargetOf(state, step);
  const times = strikeCastle(state.hitMarks, hitArea, step.amount, t);
  dropBarrier(state, step.barrier ?? 0, times);
  hitBowmen(state, step, t, times);
  dropTraps(state.traps, step.traps ?? 0, times);
  return dropHp(state, 'castle', hpDrop, times, t);
}

/**
 * 札が燃える段。1枚ごとの記録を作り、きっかけは飛び立ちの時刻（1枚ずつなら1枚ごと、全部同時の `together` なら1つ。式は `burnTrack.js` だけにある）。
 * 段に `fires`（残る火の列）があれば、段の始めを火が付く時刻にする。燃える札がなければ長さ 0 で、きっかけはない。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addBurn(state, step, t) {
  const burns = step.burns ?? [];
  const together = step.together === true;
  state.burns.push(...createBurnTracks(burns, t, state.boardLayout, together));
  if (step.fires !== undefined) state.columnFires = { start: t, columns: step.fires.slice() };
  for (const offset of burnCueOffsets(step.amount, together)) state.cueTimes.push(t + offset);
  return burnStepDuration(burns.length, together);
}

/**
 * ための段（巨人の振りかぶり・サラマンダーの吸い込み）。長さ `BATTLE_ANIM.chargeMs` を返すだけで、きっかけの時刻はない。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addCharge(state, step, t) {
  return BATTLE_ANIM.chargeMs;
}

/**
 * 絵が駆け寄る段。行き先（防御の兵・修理の兵・剣の兵の前、守りのドームの縁）に絵の前の縁が、城に絵の原点が着く（兵がいなければ城へ）。きっかけの時刻はない。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 * @throws {Error} 駆け寄れない体（群れ）のとき／駆け寄りの値のない敵、または見せ方のない敵の種類のとき（`enemyDash`）
 */
function addDash(state, step, t) {
  const body = state.body;
  if (body.dash === null) throw new Error(`buildBattleTimeline: 駆け寄れない敵の体です（${state.typeId}）`);
  return dashForward(body.dash, state.roster, body.hitX, body.contactX, step.to ?? 'castle', enemyDash(state.typeId), t);
}

/**
 * 絵が元の位置へ戻る段。きっかけの時刻はない。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 * @throws {Error} 駆け寄れない体（群れ）のとき／駆け寄りの値のない敵、または見せ方のない敵の種類のとき（`enemyDash`）
 */
function addDashBack(state, step, t) {
  const body = state.body;
  if (body.dash === null) throw new Error(`buildBattleTimeline: 駆け寄れない敵の体です（${state.typeId}）`);
  return dashBack(body.dash, enemyDash(state.typeId), t);
}

/**
 * 剣が攻城兵器に当たる段。当たりごとに兵器の HP の表示値が減る（式は `siegeShow.js`）。きっかけは当たりごとの時刻。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addSiegeHitStep(state, step, t) {
  const { duration, cueTimes } = addSiegeHit(state.siege, state.roster, step, t);
  state.cueTimes.push(...cueTimes);
  return duration;
}

/**
 * 剣が軍勢に当たる段。当たりごとに軍勢の数の表示値が減る（式は `legionShow.js`）。きっかけは当たりごとの時刻。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addLegionHitStep(state, step, t) {
  const { duration, cueTimes } = addLegionHit(state.legion, state.roster, step, t);
  state.cueTimes.push(...cueTimes);
  return duration;
}

/**
 * 全回復の段。敵の HP の表示が段の始めから最大まで上がる（式は `headShow.js` の `addRegrow`。ここは戻り値を組み立て中の状態に入れるだけ）。きっかけは段の始め。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段（`amount` は全回復の量）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addRegrowStep(state, step, t) {
  const { duration, cueTimes, change } = addRegrow(state.enemyShown, step, t);
  state.enemyChanges.push(change);
  state.enemyShown = change.to;
  state.cueTimes.push(...cueTimes);
  return duration;
}

/**
 * 剣が穴掘りに当たる段。当たりごとに剣が穴掘りの並びへ走り、倒れた穴掘りが飛んで足元の穴が消える（式は `burrowShow.js`）。きっかけは当たりごとの時刻。
 * 穴掘りの体がない（`state.burrow.present` が偽。写しが null、または見え方に `burrow` がない敵）ときは、何も出さず段の時間も取らない（Error にしない。剣の兵は余って帰るだけ）。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段（`amount` は当たる剣のポイント）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms。体がないときは 0）
 */
function addDiggerHitStep(state, step, t) {
  if (!state.burrow.present) return 0;
  const { duration, cueTimes } = addDiggerHit(state.roster, state.burrow, step.amount, t);
  state.cueTimes.push(...cueTimes);
  return duration;
}

/**
 * 穴掘りが城を直接攻撃する段。穴掘りの動き（穴が現れる → 出る → 進む → 消える）は `burrowShow.js` の `addBurrowRaid` が決め、戻り値の当たりの時刻 `hitTime` に、
 * 結界の表示値の減り（`dropBarrier`）・城の HP の表示の減り（`dropHp`）・城の当たりの範囲へのヒットマークを出す（きっかけは `hitTime`）。
 * 進む先と当たりの範囲は `castleTargetOf`（守りで防いだ段は守りのドームの縁で城の HP の表示は減らない。そうでなければ城の当たる位置で、段の量だけ減る）。
 * 量・守り・結界の量は段の写しだけを使い、数え直さない。段の長さは動きがすべて終わる時刻と HP の表示が減り終わる時刻の遅い方。
 * 穴掘りの体がない（`state.burrow.present` が偽）ときは動きを出さず（Error にしない）、当たりの時刻を `t + BATTLE_ANIM.hitMoveMs` として、体があるときと同じく結界・城の HP・ヒットマーク・きっかけをその時刻に出し、その時刻を段の終わり（HP の減り終わりとの遅い方）にする。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段（`amount`・`count`・`guarded`・`barrier`）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addBurrowRaidStep(state, step, t) {
  const { hitX, hitArea, hpDrop } = castleTargetOf(state, step);
  const { hitTime, end } = state.burrow.present
    ? addBurrowRaid(state.burrow, step, t, hitX)
    : { hitTime: t + BATTLE_ANIM.hitMoveMs, end: t + BATTLE_ANIM.hitMoveMs };
  addHitMark(state.hitMarks, hitArea.x + hitArea.w / 2, hitArea.y + hitArea.h / 2, hitTime);
  dropBarrier(state, step.barrier ?? 0, [hitTime]);
  const hpDuration = dropHp(state, 'castle', hpDrop, [hitTime], t);
  return Math.max(end - t, hpDuration);
}

/**
 * 攻城兵器が撃つ段。石（`fromBulwark` の段は勇者に当たった石の残り）が城へ飛んで着いた時刻から、城の HP の表示値が量だけ減る（`dropHp`。きっかけは着いた時刻）。
 * 守りで防いだ段は石がドームの縁の範囲へ飛んでそこで止まり、城の HP の表示は減らない。結界の段（`step.barrier` が 1 以上）は着いた時刻で結界の表示値も減らし、弓兵が受ける段（`step.bowmen` が 1 以上）は着いた時刻で弓兵を落とす（`hitBowmen`）。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addSiegeFireStep(state, step, t) {
  const { hitArea, hpDrop } = castleTargetOf(state, step);
  const arrival = addSiegeFire(state.siege, state.hitMarks, hitArea, t, step.fromBulwark === true);
  dropBarrier(state, step.barrier ?? 0, [arrival]);
  hitBowmen(state, step, t, [arrival]);
  return dropHp(state, 'castle', hpDrop, [arrival], t);
}

/**
 * 守りの修理の段。城の HP の表示が段の始めから `BATTLE_ANIM.hpMs` かけて量だけ増える（兵は城へ入らない）。きっかけは段の始め。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段（`amount` は修理の量）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms。`hpMs`）
 */
function addGuardRepair(state, step, t) {
  const to = state.castleShown + step.amount;
  state.castleChanges.push(createHpChange({ from: state.castleShown, to, start: t, duration: BATTLE_ANIM.hpMs }));
  state.castleShown = to;
  state.cueTimes.push(t);
  return BATTLE_ANIM.hpMs;
}

/**
 * 城が一度だけ倒れないで残る段。城の HP の表示は 0 のまま `endureDelayMs` 止まり、そこから `endureRiseMs` かけて残る HP（段の `amount`）まで戻る。
 * 「不屈！」の文字は戻り始める時刻から出る（時間割の `endure`。2つあれば Error）。きっかけは足さない（新しい効果音は作らない）。長さは `endureStepMs()`。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段（`amount` は残る HP）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 * @throws {Error} 残る段が2つあるとき
 */
function addEndure(state, step, t) {
  if (state.endure !== null) throw new Error('buildBattleTimeline: 城が残る段（endure）が2つあります');
  const start = t + BATTLE_ANIM.endureDelayMs;
  const to = state.castleShown + step.amount;
  state.castleChanges.push(createHpChange({ from: state.castleShown, to, start, duration: BATTLE_ANIM.endureRiseMs }));
  state.castleShown = to;
  state.endure = { start };
  return endureStepMs();
}

/**
 * 持ち場に残り火が付く段。段の始めを火が付く時刻・音のきっかけにする。長さは `BATTLE_ANIM.emberLightMs`。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addEmberLight(state, step, t) {
  state.emberLight = { at: t, gauge: step.gauge, amount: step.amount };
  state.cueTimes.push(t);
  return BATTLE_ANIM.emberLightMs;
}

/**
 * 「防いだ！」が出る時刻を記録する（文字は1回の攻防に1つ）。
 * @param {BuildState} state 組み立て中の状態
 * @param {number} start 文字が出る時刻（ms）
 * @returns {void}
 * @throws {Error} 2つ目を記録しようとしたとき
 */
function markAilmentGuard(state, start) {
  if (state.ailmentGuard !== null) throw new Error('buildBattleTimeline: 「防いだ！」が2つあります');
  state.ailmentGuard = { start };
}

/**
 * 敵の妨害を防いだ段。段の始めから「防いだ！」を出す。長さは文字が消えるまで（`BATTLE_ANIM.endureCallMs`）。きっかけは足さない（新しい効果音は作らない）。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 * @throws {Error} 「防いだ！」が2つになるとき
 */
function addAilmentGuard(state, step, t) {
  markAilmentGuard(state, t);
  return BATTLE_ANIM.endureCallMs;
}

/**
 * 視線の段。段の始めの時刻をきっかけにし（音は `soundCues.js` の表）、陣地の生きた兵が石像に変わる（`petrifyTroops`）。長さは `petrifyDelayMs + petrifyAfterMs`。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段（`amounts` は石になるポイント）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addPetrify(state, step, t) {
  petrifyTroops(state.roster, step.amounts, t);
  state.cueTimes.push(t);
  return BATTLE_ANIM.petrifyDelayMs + BATTLE_ANIM.petrifyAfterMs;
}

/**
 * デスの段。段の始めの時刻をきっかけにし（音は `soundCues.js` の表）、陣地の自軍の兵が盾 → 剣 → 修理の順に倒れて、同じ位置から亡者（`minionBorn`）として起き上がり、待つ場所へ歩く（`fallDeadTroops`）。
 * 亡者が全員待つ場所に着く時刻は `state.riseEnd` に（大きい方を）入れ、演出の終わりに含める。長さは `fallDeadTroops` の `duration`。人数・ポイントは段の写しで、ここで数えない。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段（`amounts`・`dead` は即死する兵のポイントと人数）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addDeath(state, step, t) {
  const { duration, riseEnd } = fallDeadTroops(state.roster, step, t);
  state.riseEnd = Math.max(state.riseEnd, riseEnd);
  state.cueTimes.push(t);
  return duration;
}

/**
 * メテオの岩が次の打撃の的へ向かう段。脚の記録は `meteorFallShow.js` の `addMeteorFall`。きっかけは足さない（音は次の打撃の段の始め）。
 * @param {BuildState} state 組み立て中の状態
 * @param {import('./battleSteps.js').BattleStep} step 段（`to` は的）
 * @param {number} t 開始時刻（ms）
 * @returns {number} 段の長さ（ms）
 */
function addMeteorFallStep(state, step, t) {
  const { track, duration } = addMeteorFall(state.meteor, state.roster, step, t);
  state.meteor = track;
  return duration;
}

/**
 * 段の種類ごとの組み立て。段の開始時刻を受け取り、段の長さを返す（きっかけの時刻は `state.cueTimes` に足す）。
 * @type {Object<string, (state: BuildState, step: import('./battleSteps.js').BattleStep, t: number) => number>}
 */
const STEP_BUILDERS = {
  form: addForm,
  enemyMarch: addEnemyMarch,
  enemyAdvance: (state, step, t) => advanceEnemy(state, step.kind ?? 'enemy', step.pairs ?? 0, t),
  bulwarkStand: (state, step, t) => standBulwark(state.bulwark, state.roster, t),
  bulwarkBlock: addBulwarkBlockStep,
  strikeBulwark: addStrikeBulwarkStep,
  siegeBulwark: addSiegeBulwarkStep,
  minionMarch: (state, step, t) => marchMinions(state.roster, step, t, enemyPace(state.typeId).moveScale),
  minionSpawn: (state, step, t) => hatchMinions(state.roster, state.boardLayout.battle, state.typeId, step.amount, t),
  block: (state, step, t) => addClash(state, step.kind ?? 'enemy', step.amount, t),
  castleHit: addCastleHit,
  strikeBlock: addStrikeBlock,
  strikeCastle: addStrikeCastle,
  strikeIntercept: addStrikeIntercept,
  swordMiss: (state, step, t) => swingAtNothing(state.body, state.roster, step.amount, t),
  march: addMarch,
  enemyBlock: (state, step, t) => addClash(state, 'attack', step.amount, t),
  shieldBlock: addShieldBlock,
  enemyHit: addEnemyHit,
  pierceHit: addPierceHit,
  riposteHit: addRiposteHit,
  legionHit: addLegionHitStep,
  siegeHit: addSiegeHitStep,
  siegeFire: addSiegeFireStep,
  diggerHit: addDiggerHitStep,
  burrowRaid: addBurrowRaidStep,
  regrow: addRegrowStep,
  petrify: addPetrify,
  death: addDeath,
  stoneCrack: (state, step, t) => crackStones(state.roster, step.gauge, step.amount, t),
  beguile: addBeguile,
  heal: addHeal,
  guardRepair: addGuardRepair,
  endure: addEndure,
  ailmentGuard: addAilmentGuard,
  burn: addBurn,
  emberLight: addEmberLight,
  charge: addCharge,
  dash: addDash,
  dashBack: addDashBack,
  meteorFall: addMeteorFallStep,
  soar: (state, step, t) => addFlightLeg(state.body, state.typeId, step.type, t),
  flyAway: (state, step, t) => addFlightLeg(state.body, state.typeId, step.type, t),
  flyBack: (state, step, t) => addFlightLeg(state.body, state.typeId, step.type, t),
};

/**
 * 敵のせりふが出る時刻を決める（きっかけごとの時刻の式はここだけ）。
 * `defeated` は敵が倒れ始める時刻、`count_up` はせりふの種類の積み上げの弾が着く時刻（`studyArriveAt`）。どちらも記録がなければ段の終わり。
 * @param {{trigger: 'defeated'|'count_up', text: string}|null} line 攻防の結果のせりふ（`BattleResult.line`）
 * @param {{defeatedAt: number|null, countUpAt: number|null, stepEnd: number}} times 組み立てで分かった時刻（ms）
 * @returns {LineTrack|null} 出る時刻と文。せりふがなければ null
 */
export function lineTrackOf(line, times) {
  if (line === null) return null;
  const at = line.trigger === 'defeated' ? times.defeatedAt : times.countUpAt;
  return { at: at ?? times.stepEnd, text: line.text };
}

/**
 * 段の並びから時間割を組み立てる。段取りの間に待っていた自軍の兵と、敵の体（群れ・シールド）を、時刻 0 から置く。
 * 段を組み立てた直後に、その段で足した HP の表示値の変化から城の減った最大 HP の表示値の変化を足す（`addMaxHpStep`。返る長さをその段の長さにする。印のない段の長さは変わらない）。
 * 段ごとに、その段で終わり方が決まった兵とヒットマークから当たりの記録（`impacts`）も作る（時刻は名簿・打撃の値を写す）。
 * 攻防の前に城の弓兵がいれば（`before.archer`）、待っていた兵を置いた後に名簿へ弓兵の兵を1体足す（`spawnArcher`。家は `troopLayout.archerHome`。英雄なので最後に使われる＝矢は剣の兵の後。人数の表示の元には数えない）。
 * 攻防の前に敵の守りを抜ける兵がいれば（`before.pierce`）、待っていた兵のうちその英雄に印を付ける（`markPierceTroops`。抜ける兵の当たりは段 `pierceHit`）。
 * 攻防の前に先頭で受け止める勇者がいれば（`before.bulwark`）、待っていた兵のうちその姿に印を付け（`markBulwarkTroops`）、受けた量の呼びの記録（`createBulwarkTrack`）を作って時間割の `bulwark` に入れ、呼びが消える時刻（`bulwarkTrackEnd`）を `endTime` に含める。
 * 攻防の前に金貨が換わった弓兵がいれば（`before.bowmen`）、城の弓兵の記録（`createBowmenTrack`）を作る。突撃の段で走り出した体は、名簿の弓兵が見えなくなってから城へ戻る（段がすべて終わった時刻より前にはしない。次に弓兵が受ける段があれば、その段で戻る。時刻の決め方は `hitBowmen`）。動きと「−N」が終わる時刻（`bowmenTrackEnd`）を `endTime` に含める。
 * 攻防の前に金貨が換わった罠があれば（`before.traps`）、罠の記録（`createTrapTrack`）を作る。罠が受ける段で消え、動きと「−N」が終わる時刻（`trapTrackEnd`）を `endTime` に含める。
 * 敵の体には親と子の HP（`before.enemyParts`）を渡す。攻防の前に石像があれば（`before.stone`）、状態が `'stone'` なら石像を家 0〜に置いて家の下駄を付けてから待っていた兵を出し、
 * `'thawed'` なら自動兵士の印を解けた兵の人数（`plain` + 精鋭の数）の後ろの番号から付ける。石像の人数は `before.stone` の値を読むだけで数え直さない。
 * `parallel` の段は直前の段と同じ時刻に始め、時計を進めない。使われなかった兵は最後の段（`parallel` の段を含む）の終わりから帰る（例外: 金貨が換わった弓兵の兵は、弓兵の受ける段が後に続くと `recallBowmen` で先に帰る）。
 * 段に `stolen`（城に通った攻撃で減る行動回数）があれば、金貨が飛ぶ記録を時間割の `theft` に入れ（出る時刻は段の `cueTimes[0]`。段の長さ・次の段の始まりは変えない）、`endTime` に最後の金貨が着く時刻を含める（なければ `theft` は null）。
 * 段に `theftGuarded`（盗むを防いだ）があれば、金貨が飛び始めるはずの時刻（段の `cueTimes[0]`。段の長さは変えない）を「防いだ！」の時刻にする。段 `ailmentGuard` の分と合わせて時間割の `ailmentGuard` に入れ、`endTime` に文字が消える時刻を含める（なければ null）。
 * 穴掘りの体（`createBurrowBody`。攻防の前の `before.burrow` が null か、その敵に穴掘りの配置がなければ空の記録）を作り、段がすべて終わった時刻から生き残りのもぐる動き（`sinkBurrow`）を足して、動きの終わり（`burrowBodyEnd`）を `endTime` に含め、時間割の `burrow` に入れる。
 * 散る弾の元 `idleOrbs` に人数があるときだけ、ほかのすべてが終わった時刻（それまでの `endTime`）から散る段（長さ `charmScatterMs`）を足して `endTime` を延ばし、時間割の `charmScatter` に開始と長さを入れる（ないときは今と同じ時間割）。
 * 散る弾の元は時間割の `idleOrbs`（`before.charmIdle` か、魅了（小）の段の待つ弾 `beguile.idle`。両方が人数を持てば Error）。魅了（小）の段（`beguile`）があれば、その記録を時間割の `beguile` に入れる。
 * 攻防の前に城の結界があれば（`before.barrier`）、結界の表示値の初期値 `barrierStart` とし、結界の段の当たりで減る変化を `barrierChanges` に入れる（なければ 0 と空）。
 * 待っていた子の確かめ（`checkWaitingMinions`）には、攻防の前の先制（`before.firstStrike`）も渡す。
 * せりふ（`line`）があれば、出る時刻（`lineTrackOf`）を時間割の `line` に入れ、`endTime` がその時刻より前にならないようにする（なければ `line` は null で、`endTime` もほかの時刻も変わらない）。
 * 段がすべて組み上がった後に行動の積み上げの弾の記録（`buildStudyTrack`。攻防の前の数は `before.study`）を作って時間割の `study` に入れ、`endTime` が最後の弾が着く時刻より前にならないようにする（弾がなければ `endTime` もほかの時刻も変わらない）。
 * @param {import('./battleSteps.js').BattleStep[]} steps 段の並び
 * @param {import('./battleSteps.js').BattleSnapshot} before 攻防の前の値
 * @param {import('../view/layout.js').TroopLayout} troopLayout 兵の配置
 * @param {import('../view/layout.js').Layout} boardLayout 盤面の配置（燃える札の位置と、敵の体・敵の側の兵の出る位置 battle に使う）
 * @param {{attack: number, defense: number, heal: number}} waiting 段取りの間に待っていた兵の数（家の番号は 0 から数−1。`before` の値 − 精鋭の上振れと同じでなければ Error）
 * @param {{attack: number, defense: number, heal: number}} [waitingAuto] 待っていた兵のうち自動兵士の数（番号 0 から数−1 に印を付ける。見た目だけの印。省くと印なし）
 * @param {{attack: Array<{index: number, points: number, hero?: string|null}>, defense: Array<{index: number, points: number, hero?: string|null}>, heal: Array<{index: number, points: number, hero?: string|null}>}} [waitingElites] 待っていた精鋭（番号と1体のポイント。
 *   任意の `hero`（姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値））がある兵は、`markEliteTroops` で英雄の印・強さの数字も付く。
 *   種類ごとに `before.elites` の数・上振れ（Σ(points − 1)）と合わなければ Error。省くと空の並び3つ）
 * @param {{attack: number[], defense: number[], heal: number[]}} [waitingConverted] 待っていた兵のうち行き先・元のゲージが替わった兵の番号（`markConvertedTroops` で印を付ける。見た目だけの印。省くと空の並び3つ）
 * @param {{trigger: 'defeated'|'count_up', target: string|null, text: string}|null} [line] この攻防の後に敵が言うせりふ（`BattleResult.line`。省くと null＝言わない）
 * @param {ReadonlyArray<string>} [countUps] この攻防で数が増える行動の積み上げの種類の並び（`BattleResult.countUps`。省くと空）
 * @param {boolean} [standing] 敵の HP が 0 になっても絵を倒さず立ったまま残すか（次の形態へ変身する攻防。`BattleResult.transform !== null`。省くと false＝倒れる）
 * @returns {BattleTimeline} 時間割
 */
export function buildBattleTimeline(steps, before, troopLayout, boardLayout, waiting, waitingAuto = { attack: 0, defense: 0, heal: 0 }, waitingElites = { attack: [], defense: [], heal: [] }, waitingConverted = { attack: [], defense: [], heal: [] }, line = null, countUps = [], standing = false) {
  /** @type {BuildState} */
  const state = {
    roster: createTroopRoster(troopLayout),
    castleChanges: [],
    enemyChanges: [],
    castleShown: before.castleHp,
    enemyShown: before.enemyHp,
    barrierChanges: [],
    barrierShown: before.barrier?.amount ?? 0,
    maxHp: createMaxHpTrack(before.castleLostMaxHp),
    bowmen: createBowmenTrack(before.bowmen ?? null, troopLayout),
    bowmenRecallBy: null,
    traps: createTrapTrack(before.traps ?? null, troopLayout),
    burns: [],
    columnFires: null,
    emberLight: null,
    body: null,
    siege: null,
    legion: null,
    burrow: null,
    hitMarks: createHitMarkList(),
    impacts: createImpactLog(),
    typeId: before.enemyTypeId,
    unit: before.enemyUnit,
    cueTimes: [],
    boardLayout,
    riseEnd: 0,
    beguile: null,
    theft: null,
    riposte: null,
    endure: null,
    ailmentGuard: null,
    meteor: null,
    defeatedAt: null,
    bulwark: createBulwarkTrack(before),
    standing,
  };
  const stone = before.stone ?? null;
  if (stone !== null && stone.state === 'stone') placeStoneTroops(state.roster, stone, 0);
  let waitingTotal = 0;
  for (const kind of OWN_KINDS) {
    const eliteState = before.elites[kind];
    if (waiting[kind] !== before[kind] - eliteState.extra) {
      throw new Error(`buildBattleTimeline: 待っていた兵の数 ${kind}=${waiting[kind]} が攻防の前の値 ${before[kind]} − 精鋭の上振れ ${eliteState.extra} と違います`);
    }
    const elites = waitingElites[kind] ?? [];
    if (elites.length !== eliteState.count) {
      throw new Error(`buildBattleTimeline: 待っていた精鋭の数 ${kind}=${elites.length} が攻防の前の精鋭の数 ${eliteState.count} と違います`);
    }
    if (elites.reduce((sum, e) => sum + e.points - 1, 0) !== eliteState.extra) {
      throw new Error(`buildBattleTimeline: 待っていた精鋭の上振れ ${kind} が攻防の前の上振れ ${eliteState.extra} と違います`);
    }
    spawnTroops(state.roster, kind, waiting[kind], 0, 0);
    const thawed = stone !== null && stone.state === 'thawed' && stone.troops[kind] !== undefined ? stone.troops[kind].plain + stone.troops[kind].count : 0;
    markAutoTroops(state.roster, kind, waitingAuto[kind] ?? 0, thawed);
    markEliteTroops(state.roster, kind, elites);
    markConvertedTroops(state.roster, kind, waitingConverted[kind] ?? []);
    waitingTotal += waiting[kind];
  }
  markPierceTroops(state.roster, before.pierce?.heroIds ?? []);
  markBulwarkTroops(state.roster, before.bulwark?.formIds ?? []);
  const archer = before.archer ?? null;
  if (archer !== null) spawnArcher(state.roster, troopLayout.archerHome, archer.heroId, archer.power, 0);
  state.body = createEnemyBody(state.roster, boardLayout.battle, before.enemyTypeId, before.enemyHp, before.enemyDefense, before.enemyMaxHp, before.enemyUnit, before.enemyParts, before.legion?.count ?? 0);
  state.siege = createSiegeBody(boardLayout.battle, before.enemyTypeId, before.siege ?? null);
  state.legion = createLegionBody(before.legion ?? null);
  state.burrow = createBurrowBody(boardLayout.battle, before.enemyTypeId, before.burrow ?? null);
  placeWaitingMinions(state.roster, before.enemyMinions);
  checkWaitingMinions(steps, before.enemyMinions, (before.firstStrike ?? null) !== null);
  /** @type {TimedStep[]} */
  const timed = [];
  let t = 0;
  let parallelEnd = 0;
  steps.forEach((step, index) => {
    const builder = STEP_BUILDERS[step.type];
    if (builder === undefined) throw new Error(`buildBattleTimeline: unknown step type ${step.type}`);
    if (index > 0 && steps[index - 1].parallel !== true) t += BATTLE_ANIM.stepGapMs;
    state.cueTimes = [];
    const watch = watchStep(state.roster, state.hitMarks);
    const raiseWatch = watchRaise(state.roster, step);
    const castleFrom = state.castleChanges.length;
    const enemyFrom = state.enemyChanges.length;
    const built = builder(state, step, t);
    const hpChanges = { castle: state.castleChanges.slice(castleFrom), enemy: state.enemyChanges.slice(enemyFrom) };
    const duration = addMaxHpStep(state.maxHp, step, hpChanges, t, built);
    if (step.stolen !== undefined) {
      if (state.theft !== null) throw new Error('buildBattleTimeline: 金貨が飛ぶ段（stolen）が2つあります');
      state.theft = buildTheftTrack(step.stolen, state.cueTimes[0]);
    }
    if (step.theftGuarded === true) markAilmentGuard(state, state.cueTimes[0]);
    recordStepImpacts(state.impacts, watch, step, index, state.body.style);
    if (raiseWatch !== null) state.riseEnd = Math.max(state.riseEnd, raiseFallen(state.roster, raiseWatch, step.raised));
    timed.push({ ...step, start: t, end: t + duration, cueTimes: state.cueTimes });
    if (step.parallel === true) {
      parallelEnd = Math.max(parallelEnd, t + duration);
    } else {
      t += duration;
    }
  });
  const stepEnd = timed.length > 0 ? Math.max(t, parallelEnd) : 0;
  sinkBurrow(state.burrow, stepEnd);
  if (state.bowmenRecallBy !== null) recallBowmen(state.roster, state.bowmenRecallBy);
  if (timed.length > 0 || waitingTotal > 0) finishTroops(state.roster, stepEnd);
  returnBowmen(state.bowmen, Math.max(stepEnd, bowmenGoneAt(state.roster).at));
  const troopCounter = createTroopCounter([
    ...OWN_KINDS.map((kind) => ({
      role: kind,
      initial: before[kind],
      heads: waiting[kind],
      drops: rosterPointDrops(state.roster, kind),
      ends: rosterEndTimes(state.roster, kind),
    })),
  ]);
  let endTime = Math.max(stepEnd, rosterEndTime(state.roster), state.riseEnd);
  for (const burn of state.burns) endTime = Math.max(endTime, burn.tween.delay + burn.tween.duration);
  endTime = Math.max(endTime, enemyBodyEnd(state.body), siegeBodyEnd(state.siege), burrowBodyEnd(state.burrow), hitMarksEnd(state.hitMarks));
  endTime = Math.max(endTime, battleFxEnd(state.impacts, timed));
  endTime = Math.max(endTime, theftEnd(state.theft));
  finishMeteorTrack(state.meteor, timed);
  endTime = Math.max(endTime, meteorTrackEnd(state.meteor));
  endTime = Math.max(endTime, riposteEnd(state.riposte));
  endTime = Math.max(endTime, bowmenTrackEnd(state.bowmen));
  endTime = Math.max(endTime, trapTrackEnd(state.traps));
  endTime = Math.max(endTime, bulwarkTrackEnd(state.bulwark));
  if (state.ailmentGuard !== null) endTime = Math.max(endTime, state.ailmentGuard.start + BATTLE_ANIM.endureCallMs);
  const heads = buildHeadTrack(before, timed, state.enemyChanges, boardLayout.battle, before.enemyTypeId);
  endTime = Math.max(endTime, headTrackEnd(heads));
  const chant = buildChantTrack(before.chant ?? null, state.enemyChanges);
  endTime = Math.max(endTime, chantTrackEnd(chant));
  const meteorPower = buildMeteorPowerTrack(before.meteor ?? null, state.enemyChanges);
  endTime = Math.max(endTime, chantTrackEnd(meteorPower));
  const study = buildStudyTrack(countUps, before.study ?? null, {
    steps: timed,
    impacts: state.impacts,
    castleHpChanges: state.castleChanges,
    castleArea: troopLayout.castleHitArea,
    stepEnd,
  });
  endTime = Math.max(endTime, studyTrackEnd(study));
  const countUpAt = line?.trigger === 'count_up' ? studyArriveAt(study, line.target) : null;
  const lineTrack = lineTrackOf(line, { defeatedAt: state.defeatedAt, countUpAt, stepEnd });
  if (lineTrack !== null) endTime = Math.max(endTime, lineTrack.at);
  const idleOrbs = idleOrbsOf(before.charmIdle, state.beguile);
  const charmScatter = idleOrbs !== null ? { start: endTime, duration: BATTLE_ANIM.charmScatterMs } : null;
  if (charmScatter !== null) endTime = charmScatter.start + charmScatter.duration;
  return {
    steps: timed,
    roster: state.roster,
    troopCounter,
    stoneCounter: createStoneCounter(state.roster),
    castleHpChanges: state.castleChanges,
    enemyHpChanges: state.enemyChanges,
    barrierChanges: state.barrierChanges,
    castleLostMaxHpChanges: state.maxHp.changes,
    bowmen: state.bowmen,
    traps: state.traps,
    burns: state.burns,
    columnFires: state.columnFires,
    embers: before.embers ? { before: before.embers, light: state.emberLight } : null,
    body: state.body,
    siege: state.siege,
    bulwark: state.bulwark,
    legion: state.legion,
    burrow: state.burrow,
    hitMarks: state.hitMarks,
    impacts: state.impacts,
    heads,
    charmScatter,
    beguile: state.beguile,
    theft: state.theft,
    riposte: state.riposte,
    endure: state.endure,
    ailmentGuard: state.ailmentGuard,
    chant,
    meteorPower,
    meteor: state.meteor,
    revenge: buildRevengeTrack(before.revenge ?? null, state.enemyChanges),
    study,
    idleOrbs,
    castleHpStart: before.castleHp,
    castleLostMaxHpStart: state.maxHp.start,
    barrierStart: before.barrier?.amount ?? 0,
    enemyHpStart: before.enemyHp,
    endTime,
    line: lineTrack,
  };
}
