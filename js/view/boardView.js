/**
 * 責務: 盤面全体の描画の取りまとめ（背景・状態異常防御の盤面の印・戦闘の段（段取りの間の兵・怒りマーク・城の弓兵・金貨が換わった弓兵（castleBowmenView.js）・金貨が換わった罠（castleTrapView.js）・行動の積み上げの光の弾の値を渡す）・軍勢の数の数字（駆けつける動きの見た目を戦闘の段へ渡す）・敵のせりふの吹き出し・人数の表示（石像の人数を含む）・敵の予告（右上の枠）・一番上の帯（スコアと歯車）・最上部のゲージ（攻城兵器の値を戦闘の段とともに渡し、残り火の見た目を戦闘の段と人数の表示へ渡す）・行動のゲージの帯とラベル・金貨のゲージ（coinGaugeView.js。金貨の「+N」の印も渡す）・山札・捨て札・攻防の後まで待つ札・列（火の列は列の部品へ渡す）・控え・英雄の説明の窓・放つボタン・放つ束の合計・総攻撃のバーの部品を配置に従って順に呼び、玉に変わる前の札・動いているカード・玉と式を手前に描く）。
 * 札が燃える段（置いた札が燃える間を含む）は、渡された見た目の値で列・捨て札・明滅の赤と炎・飛ぶ札を差し替える。印の列の染め・印・「混乱！」・「防いだ！」も描く。状態は読むだけで変えず、ルールの判定は行わない。
 */

import { drawCardFace, drawCardTint } from './cardView.js';
import { drawWaitingCards } from './waitingCardView.js';
import { drawDeck, drawDiscard } from './deckView.js';
import { drawColumn, drawReleaseButton, drawReleaseAllButton } from './columnView.js';
import { drawHand } from './handView.js';
import { drawHeroTip } from './heroTipView.js';
import { drawBattleStage } from './battleStageView.js';
import { drawEnemyIntent } from './intentView.js';
import { restHeadPoses } from './headView.js';
import { drawTopGauges } from './topGaugeView.js';
import { drawStatusBand } from './statusBandView.js';
import { isSiegeBodyShown } from './siegeView.js';
import { drawActionGauge, drawActionGaugeLabel } from './actionGaugeView.js';
import { drawCoinGauge } from './coinGaugeView.js';
import { drawReleaseForecast } from './releaseForecastView.js';
import { drawTroopCounter, ROLE_ORDER } from './troopCountView.js';
import { SPRITE_IDS, drawSpriteCentered } from './spriteView.js';
import { drawReleaseCards, drawReleaseOrbs } from './orbView.js';
import { drawColumnMarkTint, drawColumnMarkIcon, drawMarkCall } from './columnMarkView.js';
import { drawCharmFlyingGlow } from './charmView.js';
import { drawAilmentGuardCall } from './endureView.js';
import { drawAilmentGuardMark } from './ailmentGuardMarkView.js';
import { drawLegionCount } from './legionCountView.js';
import { drawEnemyLine } from './enemyLineView.js';
import { waitingBurrowLook, burrowIntentOf } from './burrowView.js';

/** 盤面全体の背景の色。 */
const BACKGROUND_COLOR = '#1f3a2e';
/** 燃える札の明滅の色（赤）。 */
const BURN_FLASH_COLOR = '#ff3b1f';

/**
 * 盤面の描画に使う表示用の値。シーンが draw のたびにルール層の問い合わせから作る。
 * @typedef {Object} BoardUi
 * @property {number|null} selectedDeck 選択中の山札の番号（なければ null）
 * @property {boolean} discardMode 選択中の山札を「捨てる」状態で表示するか
 * @property {number[]} placeableColumns 目印を付ける列（置ける列・移せる列）の番号
 * @property {number[]} holdSlots 山札のカードを入れられる控えの枠の番号
 * @property {number|null} selectedHandSlot 選択中の控えの枠の番号（なければ null）
 * @property {{ column: number, from: number }|null} selectedRun 選択中の束（なければ null）
 * @property {boolean[]} releasable 列ごとの「放つ」が押せるか
 * @property {boolean} releaseAllReady 「総攻撃」が押せるか（バーのない配置では使わない）
 * @property {import('./heroTipView.js').HeroTip|null} heroTip 英雄の説明の窓の値（山札の一番上のジョーカーを選んでいる間だけ。なければ null で描かない）
 * @property {import('../rules/card.js').Card[][]} peekCards 山札ごとの持ち上げて見せる札（見せない山札は空の配列）
 */

/**
 * 段取りの間の人数の表示の値を作る（ルール層の値 − まだ着いていない分。放つ演出の表示値を優先する）。
 * @param {import('../rules/Game.js').Game} game ゲームの状態（読み取り専用）
 * @param {import('../anim/releaseShow.js').ReleaseLook} release 放つ演出の見た目の値
 * @returns {Object<string, number>} 役割（攻撃・防御・修理）ごとの人数
 */
function troopCounts(game, release) {
  const counts = {};
  for (const role of ROLE_ORDER) {
    counts[role] = release.gaugeValues[role] ?? game.gauges[role] ?? 0;
  }
  return counts;
}

/**
 * 段取りの間の人数の表示の上振れを作る（放つ演出の上振れの表示値を優先し、なければルール層の精鋭の上振れ）。
 * @param {import('../rules/Game.js').Game} game ゲームの状態（読み取り専用）
 * @param {import('../anim/releaseShow.js').ReleaseLook} release 放つ演出の見た目の値
 * @returns {Object<string, number>} 役割（攻撃・防御・修理）ごとの上振れ
 */
function troopExtras(game, release) {
  const boost = game.eliteBoost();
  const extras = {};
  for (const role of ROLE_ORDER) {
    extras[role] = release.extraValues[role] ?? boost[role]?.extra ?? 0;
  }
  return extras;
}

/**
 * 段取りの間の攻城兵器の描く値を作る（ルール層の問い合わせの値に、現れる動きの見た目をつける）。
 * @param {import('../rules/Game.js').Game} game ゲームの状態（読み取り専用）
 * @param {import('../anim/siegeArrival.js').SiegeArrivalLook|null} arrival 兵器の現れる動きの見た目（null は見えて・ずれなし）
 * @returns {import('./siegeView.js').SiegeDrawValues|null} 兵器の値。兵器がなければ null
 */
function siegeValues(game, arrival) {
  const engine = game.siegeEngine();
  if (engine === null) return null;
  return { hp: engine.hp, maxHp: engine.maxHp, power: engine.power, turnsLeft: engine.turnsLeft, body: arrival };
}

/**
 * 最上部のゲージに渡す値を作る。
 * 兵器が落ちて現れる（`siegeArrival.js`）まで、兵器のゲージは出さない。
 * @param {import('../rules/Game.js').Game} game ゲームの状態（読み取り専用）
 * @param {import('./siegeView.js').SiegeDrawValues|null} siege 攻城兵器の描く値（なければ null）
 * @returns {import('./topGaugeView.js').TopGaugeValues} 最上部のゲージの値
 */
function topGaugeValues(game, siege) {
  return {
    turn: game.battleTurn,
    castle: game.castle,
    enemy: game.enemy,
    level: game.stageNumber,
    rage: game.enemyRage(),
    siege: siege !== null && isSiegeBodyShown(siege) ? { hp: siege.hp, maxHp: siege.maxHp } : null,
  };
}

/**
 * 段取りの間の城のそばの印（守り・返し）を、その英雄の玉が城に着いていれば返し、まだなら null を返す。
 * @template {{ heroId: string }} T
 * @param {T|null} mark ルール層の印の値（`game.castleGuard()`・`game.castleRiposte()`）
 * @param {string[]} pending まだ城に着いていない玉の英雄の識別子の並び（`ReleaseLook.castleOrbPending`）
 * @returns {T|null} 描く印の値
 */
function arrivedMark(mark, pending) {
  return mark !== null && pending.includes(mark.heroId) ? null : mark;
}

/**
 * 盤面全体を描く（背景 → 状態異常防御の盤面の印（`guardMark` があるとき。列の領域の真ん中。これより後に描くものすべての後ろ） → 戦闘の段（奥の兵・城・敵・手前の兵の順） → 軍勢の数の数字 → 行動のゲージの帯 → 行動のゲージのラベル → 金貨のゲージ → 持ち上がっていない山札・捨て札 → 中央に着いた待つ札（`waiting.rest`） → 敵のせりふの吹き出し（`enemyLine` があるとき。これより後に描く人数の表示・予告・列・合図より奥） → 人数の表示（石像の人数 `release.stoneCounts` も渡す。3択とクリアの報酬の間は描かない） → 敵の予告（人数の表示の直後。右上の決まった場所に描く。魅了の待ち・動きの間（`charmLook.intentHidden`）は描かない。3択の間も描く） → 最上部のゲージ → 一番上の帯（スコアと歯車） → 持ち上がっている山札（`ui.peekCards` がある山札を丸ごと） → 列と放つボタン・放つ束の合計 → 総攻撃のバー（`layout.releaseAllButton` があるとき） → 燃える札の明滅（赤を全部 → 炎を全部） → 玉に変わる前の札 → 控え → 英雄の説明の窓（`ui.heroTip` があるとき） → 動いているカード（燃えて飛ぶ札を含む。続けて中央へ向かう途中と行き先へ去る途中の待つ札 `waiting.moving`） → 玉と式 → 「混乱！」 → 「防いだ！」の順。「混乱！」はその列が今の配置にあるときだけ描く）。印の列（game.columnMark()。済んでいない印だけ）は、列の染めを札の奥に、印を放つボタンの手前に描く。札には game.cardTotals()・game.cardTotal(card)・game.jokerHero(card)・game.jokerRank(card) の答えから作った「札の表に出す値」（列の札は列の合計、山札・控え・玉に変わる前の札は元の数字 + カード強化、ジョーカーの札は英雄の絵・レベル・強さ。足し算はしない）を、行動のゲージのラベルには game.actionUpgradeStatus() の値（右の強化の表示）を、山札には game.eliteStatus() の値（左下の精鋭の角の表示。スートのゲージごとの状態）を渡して描く。game は読むだけで、何も書き換えない。
 * 魅了の見た目（`charm`）は2か所に分けて描く。札・玉・式・4スートそろいの文字は今の放つ演出と同じ位置（札は玉に変わる前の札の直後、飛ぶ弾の光の縁と玉と式は玉と式の直後）で描き、戦闘の段へは待つ弾だけを渡す（札・玉・式は戦闘の段の中では描かない）。
 * 戦闘の段へ、今のステージの背景の識別子（`backdropId: game.backdropId()`。背景を選ぶ）と、ルール層の敵の1体のポイント（`unitPoints: game.enemyUnitPoints()`）と、首の姿勢（`heads: restHeadPoses(game.enemyHeads())`。首の数はルール層の値を読むだけ）も渡す。首ごとの噛む先（`game.biteTargets()`。放つと陣地が変わるので毎回求める）と「罠が効かない」印の答え（`game.trapPassMarks()`）は予告に渡す。城の守りの印（`castleGuard`）と返す印（`castleRiposte`）は、それぞれの英雄の玉が城に着くまで（`release.castleOrbPending` にその印の `heroId` がある間）は渡さず、着いてからルール層の答え `game.castleGuard()`・`game.castleRiposte()` をそのまま渡す。城の弓兵（`castleArcher: game.castleArcher()`）はルール層の答えをそのまま渡す（攻防の演出の描画は別で、渡さない）。城の結界（`castleBarrier: game.castleBarrier()`）はルール層の答えをそのまま渡す。金貨が換わった弓兵・罠は放つ演出の表示の数と「+N」の印（`release.goods`）を `castleBowmen`・`castleTraps` に渡し、体は数から立てる。控えの効いていない札（`game.idleHandCardIds()`）は控えの描画へ渡す。
 * 山札には持ち上げて見せる札（`ui.peekCards`）と持ち上がりの割合（`peekLift`）を渡す。
 * 持ち上がっている山札は、持ち上げた札が重なりの場所より上（行動のゲージの帯・戦闘の段）にかかるので、戦闘の段・最上部のゲージ・行動のゲージの帯・中央の札・吹き出し・予告より後に描く。持ち上がっていない山札は、中央の札・吹き出し・人数・予告より前に描く。
 * 待つ札の `waiting.pendingIds`（去る途中でまだ着いていない札）は、控えで隠し、捨て札に出さず、山札の一番上に戻っていれば着くまでその山札を裏で描く（持ち上げた札も出さない）。同じ札を2か所に見せないため。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').Layout} layout 画面の配置
 * @param {import('../rules/Game.js').Game} game ゲームの状態（読み取り専用）
 * @param {BoardUi} ui 表示用の値
 * @param {import('../anim/boardAnimator.js').BoardAnimView} anim 動きの見た目の値（列の詰め直し中の各カードの上端 y `columnYs` を含む。読むだけ）
 * @param {import('../anim/releaseShow.js').ReleaseLook} release 放つ演出の見た目の値（段取りの間の兵・ゲージの表示値・玉に変わる前の札・玉と式。読むだけ）
 * @param {import('../anim/burnTrack.js').BurnBoardLook|null} [burn] 札が燃える段（置いた札が燃える間を含む）の盤面の見た目（なければ null でルール層の盤面をそのまま描く。`columns` にない番号の列はルール層の列を描く）
 * @param {import('../anim/enemyIdle.js').EnemyIdleLook|null} [idle] 段取りの間の敵の待機の伸び縮みの見た目（戦闘の段へ渡す。なければ null）
 * @param {import('../anim/enemyEntrance.js').EnemyEntranceLook|null} [entrance] 段取りの間の敵の入りの見た目（見えるか・横のずれ。戦闘の段へ渡す。予告へは見えるかだけを渡し、横のずれは使わない。なければ null）
 * @param {import('../anim/markCallShow.js').MarkCallLook|null} [markCall] 「混乱！」の見た目の値（なければ null で描かない）
 * @param {import('../anim/siegeArrival.js').SiegeArrivalLook|null} [siegeArrival] 段取りの間の攻城兵器の現れる動きの見た目（戦闘の段へ渡す。なければ null で見えて・ずれなし。兵器がなければ使わない）
 * @param {import('./rageMarkView.js').RageMarkPick|null} [rageMark] 敵の左上に出す怒りマーク（種類と付ける体。脈打ちの倍率は idle.markScale を合わせて戦闘の段へ渡す。なければ null で描かない）
 * @param {{ look: import('../anim/charmShow.js').CharmLook|null, idle: Object<string, {count: number, suit: (string|null)}>|null }|null} [charm] 魅了の見た目（`look`: `CharmShow.look()`。演出がなければ null。`idle`: 待つ弾 = `game.charmedTroops()?.idle`。なければ null。省く・null は魅了なしで今と同じ描画）
 * @param {Map<number, number>|null} [peekLift] 山札の番号 → 持ち上がりの割合（`DeckPeek.look()`。省く・null は持ち上げなし）
 * @param {Map<number, number>|null} [totalGlow] 札の id → 右上の合計の光りの強さ（0〜1。`TotalFlash.look()`。省く・null は光らせない。列の札にだけ使う）
 * @param {import('../anim/legionArrival.js').LegionArrivalLook|null} [legionArrival] 段取りの間の軍勢の駆けつける動きの見た目（戦闘の段へ渡す。軍勢の数の数字は `visibleCount` を出す。省く・null は今の人数・ずれなし。軍勢を持たない敵では使わない）
 * @param {{ dx: number, holeAlpha: number, visible: boolean }|null} [burrowArrival] 段取りの間の穴掘りの湧いて出る動きの見た目（横のずれ・足元の穴の濃さ・見えるか。`waitingBurrowLook` へ渡す。省く・null は見えて・ずれなし。穴掘りの待機（`game.enemy.burrow.waiting`）が 1 以上のときだけ家に並べて描く。待機・城を攻撃する予定の数は `burrowIntentOf` で予告の札へ渡す）
 * @param {{ scale: number, alpha: number }|null} [guardCall] 攻防の外で妨害を防いだ「防いだ！」の見た目（`AilmentGuardShow.look()`。省く・null は描かない）
 * @param {*} [guardMark] 盤面の印の焼き付け（`createAilmentGuardMarkBake`。出すかは呼ぶ側が決める。省く・null は描かない）
 * @param {{ columns: number[], gameTime: number }|null} [columnFire] 火の列の番号の並びと、炎のゆらぎに使うゲーム内の累積時間（ms）。列ごとに `drawColumn` へ渡すだけ（省く・null は火なし）
 * @param {import('../anim/enemyLineShow.js').EnemyLineLook|null} [enemyLine] 敵のせりふの吹き出しの見た目（`EnemyLineShow.look()`。省く・null は描かない）
 * @param {import('./studyOrbView.js').StudyDraw|null} [study] 行動の積み上げの光の弾の値（戦闘の段へ渡す。省く・null は描かない）
 * @param {{ rest: import('./waitingCardView.js').WaitingCardLook[], moving: import('./waitingCardView.js').WaitingCardLook[], pendingIds: number[] }|null} [waiting] 攻防の後まで待つ札の見た目（`WaitingCards.look()`。省く・null は待つ札なし）
 * @param {{ look: import('../anim/emberShow.js').EmberLook, gameTime: number }|null} [embers] 残り火の見た目と、炎のゆらぎに使うゲーム内の累積時間（ms）。戦闘の段へはそのまま、人数の表示へは `look` を渡す（省く・null は火なし）
 * @param {((card: import('../rules/card.js').Card) => import('../rules/heroes.js').JokerHero|null)|null} [heldHeroOf] 札 → まだ出しておく変わる前の英雄の値（姿が変わる見せ方で替わる前の間。`BattleShowScene.heldHero`）。null を返す札と、省く・null はルール層の今の値（`game.jokerHero`）を描く
 * @returns {void}
 */
export function drawBoard(ctx, layout, game, ui, anim, release, burn = null, idle = null, entrance = null, markCall = null, siegeArrival = null, rageMark = null, charm = null, peekLift = null, totalGlow = null, legionArrival = null, burrowArrival = null, guardCall = null, guardMark = null, columnFire = null, enemyLine = null, study = null, waiting = null, embers = null, heldHeroOf = null) {
  ctx.save();
  ctx.fillStyle = BACKGROUND_COLOR;
  ctx.fillRect(0, 0, layout.screen.width, layout.screen.height);
  ctx.restore();
  if (guardMark !== null) drawAilmentGuardMark(ctx, layout.columns, guardMark);

  const siege = siegeValues(game, siegeArrival);
  const charmLook = charm === null ? null : charm.look;
  drawBattleStage(ctx, layout.battle, { enemy: game.enemy, backdropId: game.backdropId(), idle, entrance, troops: release.troops, unitPoints: game.enemyUnitPoints(), siege, heads: restHeadPoses(game.enemyHeads()),
    rageMark: rageMark === null ? null : { kind: rageMark.kind, body: rageMark.body, scale: idle === null ? 1 : idle.markScale },
    charm: charm === null ? null : { idle: charm.idle, idleReady: charmLook === null ? null : charmLook.idleReady },
    castleGuard: arrivedMark(game.castleGuard(), release.castleOrbPending), castleRiposte: arrivedMark(game.castleRiposte(), release.castleOrbPending), castleArcher: game.castleArcher(), castleBarrier: game.castleBarrier(), castleBowmen: release.goods === null ? null : { count: release.goods.bowmen.count, bodies: null, marks: release.goods.bowmen.marks }, castleTraps: release.goods === null ? null : { count: release.goods.traps.count, bodies: null, marks: release.goods.traps.marks }, legionArrival,
    burrow: waitingBurrowLook(layout.battle, game.enemy.typeId, game.enemy.burrow?.waiting ?? 0, burrowArrival), study, embers });
  const legion = game.legionView();
  // 軍勢の数の数字は、敵の入り・倒した後（HP 0）は描かず、入りの間は絵と同じだけ横にずらす（シールドの数の数字と同じ扱い）
  if (legion !== null && (entrance === null || entrance.visible)) {
    const typeId = game.enemy.typeId;
    ctx.save();
    if (entrance !== null && entrance.dx !== 0) ctx.translate(entrance.dx, 0);
    drawLegionCount(ctx, layout.battle.enemyFigures[typeId].legionCount, legionArrival === null ? legion.count : legionArrival.visibleCount, legionArrival === null ? legion.ready : legionArrival.ready);
    ctx.restore();
  }
  drawActionGauge(ctx, layout.actionGauge, game.actionsLeft, game.turnBaseActions);
  drawActionGaugeLabel(ctx, layout.actionGauge, game.actionUpgradeStatus());
  const conv = game.config.muscleConversion;
  // 金貨は放つ演出の表示値（玉が着くまで増えない）
  drawCoinGauge(ctx, layout.coinGauge, { coins: release.gaugeValues[conv.gauge] ?? game.gauges[conv.gauge] ?? 0, per: conv.per, income: release.coinIncome, into: game.coinHero()?.enlist?.into ?? null });

  // 札の表に出す値はルール層の答えを入れるだけで、足し算も割り振りもしない。演出の途中の数字を別に持たない。
  const totals = game.cardTotals();
  /** 札に出す英雄の値（姿が変わる見せ方で替わる前の札は、変わる前の値）。 */
  const heroOf = (card) => heldHeroOf?.(card) ?? game.jokerHero(card);
  /** 列の札（コンボ数値つきの合計。列にない札は元の数字 + カード強化。光りは totalGlow）。 */
  const columnFaceOf = (card) => ({ total: totals.get(card.id) ?? game.cardTotal(card), jokerRank: game.jokerRank(card), hero: heroOf(card), glow: totalGlow?.get(card.id) ?? 0 });
  /** 動いている札（決まった数字を渡す）。 */
  const flyingFaceOf = (card) => ({ total: game.cardTotal(card), jokerRank: game.jokerRank(card), hero: heroOf(card), glow: 0 });
  /** 山札・控え・玉に変わる前の札（決まった数字は渡さない）。 */
  const looseFaceOf = (card) => ({ total: game.cardTotal(card), jokerRank: null, hero: heroOf(card), glow: 0 });

  const pendingIds = waiting === null ? [] : waiting.pendingIds;
  const eliteStatus = game.eliteStatus();
  /** 持ち上げて見せる札がある山札か。 */
  const isLifted = (d) => ui.peekCards[d].length > 0;
  /** 山札1つ。一番上が去る途中の待つ札なら、裏にして持ち上げた札も出さない。 */
  const drawDeckAt = (d) => {
    const visible = game.visibleCards(d);
    const covered = visible.length > 0 && pendingIds.includes(visible[0].id);
    drawDeck(ctx, layout.decks[d], visible, game.hiddenCount(d), layout.deckStack, {
      selected: ui.selectedDeck === d,
      discardMode: ui.discardMode && ui.selectedDeck === d,
      flip: covered ? { scaleX: 1, faceUp: false } : anim.deckFlips.get(d) ?? null,
      faceOf: looseFaceOf,
      elite: eliteStatus[game.config.suitGauge[game.decks[d].suit]] ?? null,
      peek: isLifted(d) && !covered ? { cards: ui.peekCards[d], lift: peekLift?.get(d) ?? 0 } : null,
    });
  };
  for (let d = 0; d < layout.decks.length; d++) {
    if (!isLifted(d)) drawDeckAt(d);
  }
  /** まだ捨て札に着いていない札（去る途中の待つ札・飛んでいる札・燃える札・玉に変わる前の札（魅了の札も））。 */
  const notDiscardedIds = [...pendingIds, ...anim.discardPendingIds, ...(burn === null ? [] : burn.discardPendingIds), ...release.cards.map((c) => c.card.id),
    ...(charmLook === null ? [] : charmLook.cards.map((c) => c.card.id))];
  drawDiscard(ctx, layout.discard, game.discardCards(notDiscardedIds), layout.discardStack, looseFaceOf);
  if (waiting !== null) drawWaitingCards(ctx, waiting.rest, looseFaceOf);

  drawEnemyLine(ctx, layout.battle.enemyLine, enemyLine);
  if (!game.isChoosingUpgrade() && !game.isChoosingReward()) drawTroopCounter(ctx, layout.battle.troopCounter, troopCounts(game, release), troopExtras(game, release), release.stoneCounts, embers?.look ?? null);
  if (charmLook === null || !charmLook.intentHidden) drawEnemyIntent(ctx, layout.battle.intentPanel, game.enemy, game.attackCountdown(), entrance, siege, game.stoneTroops()?.vanish ?? null, game.biteTargets(), game.theftForecast(), burrowIntentOf(game.enemy.burrow ?? null), null, null, null, game.trapPassMarks());
  drawTopGauges(ctx, layout.battle.topGauges, topGaugeValues(game, siege));
  drawStatusBand(ctx, layout.battle.statusBand, game.gameStats().score);
  for (let d = 0; d < layout.decks.length; d++) {
    if (isLifted(d)) drawDeckAt(d);
  }

  const mark = game.columnMark();
  for (let c = 0; c < layout.columns.length; c++) {
    const marked = mark !== null && mark.column === c;
    if (marked) drawColumnMarkTint(ctx, layout.columns[c], mark.kind);
    const runFrom = ui.selectedRun !== null && ui.selectedRun.column === c ? ui.selectedRun.from : null;
    const cards = burn?.columns[c] ?? game.columns[c];
    const fire = columnFire !== null && columnFire.columns.includes(c) ? { column: c, gameTime: columnFire.gameTime } : null;
    drawColumn(ctx, layout.columns[c], cards, ui.placeableColumns.includes(c), runFrom, anim.hiddenCardIds,
      anim.columnYs.get(c) ?? null, columnFaceOf, fire);
    drawReleaseButton(ctx, layout.releaseButtons[c], ui.releasable[c]);
    drawReleaseForecast(ctx, layout.releaseForecasts[c], game.releaseForecast(cards), game.config.suitGauge);
    if (marked) drawColumnMarkIcon(ctx, layout.releaseButtons[c], mark.kind);
  }
  if (layout.releaseAllButton !== null) drawReleaseAllButton(ctx, layout.releaseAllButton, ui.releaseAllReady);
  if (burn !== null) {
    for (const t of burn.tints) drawCardTint(ctx, t.rect.x, t.rect.y, t.rect.w, t.rect.h, BURN_FLASH_COLOR, t.alpha);
    for (const f of burn.fires) drawSpriteCentered(ctx, SPRITE_IDS.fire, f.x, f.y, f.size);
  }
  drawReleaseCards(ctx, release.cards, looseFaceOf);
  if (charmLook !== null) drawReleaseCards(ctx, charmLook.cards, looseFaceOf);
  drawHand(ctx, layout.hand, game.hand, { selectedSlot: ui.selectedHandSlot, holdSlots: ui.holdSlots,
    hiddenIds: new Set([...anim.hiddenCardIds, ...pendingIds]), idleIds: new Set(game.idleHandCardIds()), faceOf: looseFaceOf });
  if (ui.heroTip !== null) drawHeroTip(ctx, layout.heroTip, ui.heroTip);

  for (const f of anim.flying) {
    drawCardFace(ctx, f.x, f.y, f.w, f.h, f.card, flyingFaceOf(f.card));
  }
  if (burn !== null) {
    for (const f of burn.flying) {
      drawCardFace(ctx, f.x, f.y, f.w, f.h, f.card, flyingFaceOf(f.card));
    }
  }
  if (waiting !== null) drawWaitingCards(ctx, waiting.moving, looseFaceOf);
  drawReleaseOrbs(ctx, release);
  if (charmLook !== null) {
    drawCharmFlyingGlow(ctx, charmLook.orbs);
    drawReleaseOrbs(ctx, charmLook);
  }
  if (markCall !== null && markCall.column < layout.columns.length) drawMarkCall(ctx, layout.columns[markCall.column], markCall);
  drawAilmentGuardCall(ctx, layout.battle, guardCall);
}
