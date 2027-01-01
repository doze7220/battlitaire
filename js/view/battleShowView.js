/**
 * 責務: 攻防の演出中の最上段の描画の取りまとめ（揺らして段の中で切り抜く戦闘の段（倒れる絵・兵・変身の演出を渡す）・ヒットマーク・エフェクト、段の暗さと光、
 * 攻城兵器の石・メテオの岩・城から敵へ飛ぶ金貨・返しで敵へ飛ぶ光・飛んでいる行動の積み上げの弾の手前の分・溜めを持つ敵のシールドの残りの数の数字・軍勢の数の数字・人数の表示（石像の人数つき）・敵の予告（右上の枠。人数の表示の直後に、揺らさず段の暗さの上に描く）・最上部の HP・敵の名前・「激昂」・TURN・金貨のゲージ・城が倒れずに残ったときの「不屈！」・敵の妨害を防いだときの「防いだ！」・勇者の受け止めた量の「受け止め N」・デス詠唱が止まったときの「中断！」・メテオが不発になったときの「不発！」・変身で受け継いで強くなった量の文字・敵のせりふの吹き出し・敵を倒したときの案内（「倒した！」・内訳・合計・出そろった後のタップの案内）・行動のゲージのラベル・攻防の後まで待つ札の中央に並ぶ分・英雄の姿が変わる光と文字）。
 * 敵の左上の怒りマークは渡された種類・体と演出の脈打ちの倍率を戦闘の段へ渡す。魅了の待つ弾と散る弾は演出の見た目の値（`look.charm`）、魅了（小）の弾と「魅了！」（`look.beguile`）をそのまま戦闘の段へ渡す。予告に出す予告（`look.intent`）は人数の表示の直後の予告へ渡し、デス詠唱の「中断まで」の残り（`look.chant.left`）も予告へ、「中断！」（`look.chant.call`）は「不屈！」の直後に描く。メテオの岩（`look.meteor`）は攻城兵器の石の直後に描き、メテオの量（`look.meteorPower`）は予告へ、「不発！」（`look.misfireCall`）は「中断！」の直後に描く。状態は変えず、ルール層・anim は実行時に import しない。
 */

import { drawBattleStage } from './battleStageView.js';
import { drawSiegeShot } from './siegeView.js';
import { drawMeteor } from './meteorView.js';
import { drawHitMarks } from './hitMarkView.js';
import { drawImpactFx, drawStageOverlay } from './battleFxView.js';
import { drawTheftCoins } from './theftView.js';
import { drawRiposteLights } from './riposteView.js';
import { drawStudyFlights, studyBodyShift } from './studyOrbView.js';
import { drawAilmentGuardCall, drawEndureCall } from './endureView.js';
import { drawChantCall, drawMisfireCall } from './chantView.js';
import { drawBulwarkCall } from './bulwarkView.js';
import { drawLearnedCall } from './learnedCallView.js';
import { drawEnemyLine } from './enemyLineView.js';
import { drawTroopCounter } from './troopCountView.js';
import { drawEnemyIntent } from './intentView.js';
import { drawTopGauges } from './topGaugeView.js';
import { drawStatusBand } from './statusBandView.js';
import { drawShieldCount } from './shieldCountView.js';
import { drawActionGaugeLabel } from './actionGaugeView.js';
import { drawWaitingCards } from './waitingCardView.js';
import { drawHeroChange } from './heroChangeView.js';
import { heroFormText } from './heroText.js';
import { drawLegionCount } from './legionCountView.js';
import { defeatText, defeatHintText } from './battleText.js';
import { defeatScoreLines, defeatTotalText } from './scoreText.js';

/** 敵を倒したときの案内の暗幕の色。 */
const CURTAIN_FILL = 'rgba(0, 0, 0, 0.55)';
/** 敵を倒したときの「〜を倒した！」の文字の色（黄）。 */
const DEFEAT_TITLE_COLOR = '#ffe680';
/** 敵を倒したときの案内のフォント。 */
const OUTCOME_HINT_FONT = 'bold 28px sans-serif';
/** 敵を倒したときの内訳の1行のフォント。 */
const DEFEAT_ITEM_FONT = 'bold 32px sans-serif';
/** 敵を倒したときの合計（その敵の点と今のスコア）のフォント。 */
const DEFEAT_TOTAL_FONT = 'bold 40px sans-serif';
/** 敵を倒したときの合計の文字の色（「倒した！」と同じ黄）。 */
const DEFEAT_TOTAL_COLOR = DEFEAT_TITLE_COLOR;
/** 敵を倒したときの案内の文字の色。 */
const OUTCOME_HINT_COLOR = '#f0f0f0';
/** 敵を倒したときの「〜を倒した！」のフォント。 */
const DEFEAT_TITLE_FONT = 'bold 52px sans-serif';

/**
 * 敵を倒したときの案内（暗幕・「〜を倒した！」・取れた項目の内訳・合計・出そろった後の「タップで次へ」）を描く。
 * 内訳と合計は `tally`（濃さ）に従って順に濃くなる。`tally` が null なら内訳・合計・案内は描かない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {{ enemyName: string, score: import('../rules/score.js').DefeatScore }} defeat 倒した敵の名前と点（BattleResult.defeat）
 * @param {{ items: number[], total: number, hint: boolean }|null} tally 内訳の見た目の値（項目ごと・合計の濃さと、案内を出すか）
 * @returns {void}
 */
function drawDefeat(ctx, battleLayout, defeat, tally) {
  const { area, defeat: pos } = battleLayout;
  ctx.save();
  ctx.fillStyle = CURTAIN_FILL;
  ctx.fillRect(area.x, area.y, area.w, area.h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = DEFEAT_TITLE_FONT;
  ctx.fillStyle = DEFEAT_TITLE_COLOR;
  ctx.fillText(defeatText(defeat.enemyName), pos.x, pos.titleY, pos.maxW);
  if (tally !== null) {
    const lines = defeatScoreLines(defeat.score);
    ctx.font = DEFEAT_ITEM_FONT;
    ctx.fillStyle = OUTCOME_HINT_COLOR;
    for (let i = 0; i < lines.length; i++) {
      const spot = pos.itemSpot(i, lines.length);
      ctx.globalAlpha = tally.items[i] ?? 0;
      ctx.fillText(lines[i], spot.x, spot.y, pos.itemMaxW);
    }
    ctx.globalAlpha = tally.total;
    ctx.font = DEFEAT_TOTAL_FONT;
    ctx.fillStyle = DEFEAT_TOTAL_COLOR;
    ctx.fillText(defeatTotalText(defeat.score.total, defeat.score.after), pos.x, pos.totalY, pos.maxW);
    ctx.globalAlpha = 1;
    if (tally.hint) {
      ctx.font = OUTCOME_HINT_FONT;
      ctx.fillStyle = OUTCOME_HINT_COLOR;
      ctx.fillText(defeatHintText(), pos.x, pos.hintY, pos.maxW);
    }
  }
  ctx.restore();
}

/**
 * 演出中の最上段を描く。引数は読むだけで書き換えない。
 * 戦闘の段へは、敵の HP に演出の HP の表示値（`look.enemyHp`）と最大 HP を、予告に出す `look.intent`（魅了（小）がなければ `result.enemyAction` そのもの。吸い込む弾が着いた後は足した後の量）は、戦闘の段の敵に持たせたまま渡し、予告は人数の表示の直後（揺れ・段の暗さの外）に描く。ヒットマークは戦闘の段の中の兵の上に描く。
 * 人数の表示の石像の人数（`look.stoneCounts`）、首の姿勢（`look.heads`）、魅了の待つ弾・散る弾（`look.charm`。なければ null）は、演出の見た目の値をそのまま渡す（数え直さない）。予告の石像の消える数「−N」（`look.vanish`）と噛む先（`look.bites`）、次のターンの行動回数から引かれる数（`look.theftForecast`）も予告へそのまま渡す。
 * 城から敵へ飛ぶ金貨は、演出の見た目の値（`look.theftCoins`）を、揺らして切り抜く範囲の中のエフェクトの後に描く。
 * メテオの岩は、演出の見た目の値（`look.meteor`。出ていないときは null）を、揺らして切り抜く範囲の中の攻城兵器の石の直後（ヒットマークの前）に描く。
 * 返しで盾の兵から敵の体へ飛ぶ光は、演出の見た目の値（`look.riposteLights`）を金貨の直後に同じように描く。
 * 行動の積み上げの光の弾の値（`study`）は戦闘の段へ渡し（回っている弾と、体の後ろへ沈む分）、飛んでいる弾の手前の分は返しの光の直後に描く。どちらも敵の絵の見た目（`look.figure`）と一緒に動かす・隠す。
 * 軍勢の数の数字は、演出の見た目の値（`look.legion`。軍勢を持たない敵は null で描かない）をシールドの数の数字と同じ所で描く。
 * 城の守りの印は、演出の見た目の値（`look.castleGuard`。演出が終わるまで攻防の前の守り）をそのまま戦闘の段へ渡す。
 * 返す印は、演出の見た目の値（`look.castleRiposte`。演出が終わるまで攻防の前の返し）をそのまま戦闘の段へ渡す。
 * 金貨が換わった弓兵は、演出の見た目の値（`look.bowmen`。城に立つ体・人数・「−N」。弓兵のいない攻防は null）をそのまま戦闘の段へ渡す（数え直さない）。
 * 金貨が換わった罠は、演出の見た目の値（`look.traps`。置いてある体・数・「−N」。罠のない攻防は null）をそのまま戦闘の段へ渡す（数え直さない）。
 * 城の結界の印は、演出の見た目の値（`look.castleBarrier`。結界が受け止めるたびに量が減る）をそのまま戦闘の段へ渡す。
 * 城が倒れずに残ったときの「不屈！」の文字は、演出の見た目の値（`look.endure`。出ていないときは null）を、揺れの外・段の暗さの上（`drawStageOverlay` の後・人数の表示の前）に描く。
 * 敵の妨害を防いだときの「防いだ！」の文字は、演出の見た目の値（`look.ailmentGuardCall`。出ていないときは null）を「不屈！」の直後に同じように描く。
 * 先頭で受け止めた量の「受け止め N」は、演出の見た目の値（`look.bulwark`。出ていないときは null）を「防いだ！」の直後に同じように描く（量は数えない）。
 * 変身で受け継いで強くなった量の文字は、変身の演出の間（`transform` あり）だけ、量の行（`result.transform.learned`）と演出の見た目の値（`transform.look.call`。出ていないときは null）を「不発！」の直後に `drawLearnedCall` へ渡す（量は計算しない）。
 * 敵のせりふの吹き出し（`look.line`。出ていないときは null）は、強くなった量の文字の直後（出ていなければ「不発！」の直後。揺れ・段の暗さの外で、人数の表示・予告・最上部のゲージ・敵を倒したときの暗幕より奥）に描く。
 * 穴と穴掘りの見た目（`look.burrow.stage`。攻防の間に剣が当たって倒れる・城を直接攻撃する・もぐる穴掘りと穴。体がなければ null）は戦闘の段へ、予告の札に出す穴掘りの値（`look.burrow.intent`。掘ったターンはまだ倒れていない数、掘った次のターンは直接攻撃が終わるまでの数。なければ null）は予告へ、そのまま渡す（数え直さない）。
 * デス詠唱の「中断まで」の残りと「中断！」の文字は、演出の見た目の値（`look.chant`。デス詠唱のない攻防は null）をそのまま予告と `drawChantCall` へ渡す（予告の残りは null なら予告の中断の線のまま。判定し直さない）。
 * 復讐の剣の溜まった量（`look.revengeStock`）は、そのまま予告へ渡す（null なら予告の値のまま。数え直さない）。
 * 予告の「罠が効かない」印の答え（`look.trapPass`。攻防の前の値のまま）は、そのまま予告へ渡す。
 * チャージのメテオの量（`look.meteorPower`）は、そのまま予告へ渡し（null なら予告の値のまま。数え直さない）、「不発！」の文字（`look.misfireCall`。出ていないときは null）は `drawMisfireCall` へ渡す。
 * 最上部のゲージは戦闘の段の中のほかの表示より手前に、敵を倒したときの案内の暗幕の下に描き、人数の表示とともに揺れ（`look.stage.shakeX`・`shakeY`）では揺らさない。
 * 最上部の HP ゲージと数字は演出の HP の表示値（`look.enemyHp`・`look.castleHp`）で縮み・減る（城の HP は修理で増える）。城の HP ゲージの赤い部分（減った最大 HP）も演出の表示値（`look.castleLostMaxHp`）で出し、`game.castle.lostMaxHp`（攻防の後の値）は読まない。
 * 行動のゲージのラベル（`gaugeLabel`）と待つ札（`waitingCards`）は、段の暗さと光（`drawStageOverlay`）の直後に、ラベル → 札の順で描く（揺らさず、切り抜かず、暗くしない。呼びの文字・敵の吹き出し・人数の表示・予告・最上部のゲージより奥）。敵を倒したときの暗幕が出る間だけは、ラベルを暗幕の後（いちばん手前）に描く。
 * 英雄の姿が変わる光と文字（`heroChange`）は、待つ札の直後に、変わる札（`cards` と `guest`）の見た目だけを渡して描く。`heroChange` がある間は敵を倒したときの暗幕を出さない（せりふをタップで消した直後のフレームに、暗幕が先に出ないように）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {import('../rules/Game.js').Game} game ルール層のゲーム（背景の識別子（`backdropId()`。背景を選ぶ）・フェーズ・城と敵の最大 HP・攻防をした敵の種類・金貨の値と力こぶの換算の設定・待つ札の表に出す値（`cardTotal`・`jokerHero`）を読む）
 * @param {import('../rules/Game.js').BattleResult} result 攻防の結果（敵の行動・敵を倒したときの案内を読む）
 * @param {import('../anim/battleDirector.js').BattleLook} look 演出の見た目の値
 * @param {{ items: number[], total: number, hint: boolean }|null} tally 敵を倒したときの内訳の見た目の値（`DefeatTally.look()`。敵を倒していないときは null）
 * @param {import('./rageMarkView.js').RageMarkPick|null} [rageMark] 敵の左上に出す怒りマーク（攻防の前の状態で選んだ種類と付ける体。脈打ちの倍率は look.markScale を合わせて戦闘の段へ渡す。なければ null で描かない）
 * @param {import('./studyOrbView.js').StudyDraw|null} [study] 行動の積み上げの光の弾の値（数・飛んでいる弾・濃さは演出の見た目の値。数えない敵は null で描かない）
 * @param {import('./waitingCardView.js').WaitingCardLook[]} [waitingCards] 中央に並ぶ待つ札（放った順。`WaitingCards.look()` の `rest`。省略は空）
 * @param {{ layout: import('./layout.js').ActionGaugeLayout, status: { chance: { actions: number, percent: number, capped: boolean }|null, battleActions: number }|null }|null} [gaugeLabel] 行動のゲージのラベルの配置と強化の表示の値（null は描かない）
 * @param {{ bakes: import('./transformView.js').TransformBakes, look: import('../anim/transformShow.js').TransformLook }|null} [transform] 変身の演出の影の焼き付けと見た目の値（そのまま戦闘の段へ渡す。`drawLearnedCall` へは `bakes` の元と次の形態の識別子と `look.call` を渡す。変身の演出の外は null）
 * @param {{ look: import('../anim/emberShow.js').EmberLook, gameTime: number }|null} [embers] 残り火の見た目と、炎のゆらぎに使うゲーム内の累積時間（ms）。戦闘の段へはそのまま、人数の表示へは `look` を渡す（省く・null は火なし）
 * @param {{ look: import('../anim/heroChangeShow.js').HeroChangeLook|null, changes: import('../rules/heroChange.js').HeroChange[] }|null} [heroChange] 姿が変わる見せ方の値（済むまでの間だけ。始まる前は `look` が null。省く・null は見せ方なし）
 * @returns {void}
 */
export function drawBattleShow(ctx, battleLayout, game, result, look, tally, rageMark = null, study = null, waitingCards = [], gaugeLabel = null, transform = null, embers = null, heroChange = null) {
  const { area } = battleLayout;
  // 兵器の体が見える間だけ、兵器の絵・予告の札・最上部のゲージを出す（壊れて・撃って消えた後は出さない）
  const siege = look.siege !== null && look.siege.body.visible ? look.siege : null;
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  ctx.clip();
  ctx.translate(look.stage.shakeX, look.stage.shakeY);
  drawBattleStage(ctx, battleLayout, {
    enemy: {
      typeId: game.enemy.typeId,
      hp: look.enemyHp,
      maxHp: game.enemy.maxHp,
      intent: look.intent,
    },
    backdropId: game.backdropId(),
    figure: look.figure,
    pose: look.pose,
    troops: look.troops,
    siege,
    rageMark: rageMark === null ? null : { kind: rageMark.kind, body: rageMark.body, scale: look.markScale },
    heads: look.heads,
    charm: look.charm === null ? null : { idle: look.charm.idle, idleReady: null, scatter: look.charm.scatter },
    beguile: look.beguile,
    castleGuard: look.castleGuard,
    castleBarrier: look.castleBarrier,
    castleRiposte: look.castleRiposte,
    castleBowmen: look.bowmen,
    castleTraps: look.traps,
    burrow: look.burrow?.stage ?? null,
    study,
    transform,
    embers,
  });
  const figures = battleLayout.enemyFigures;
  if (Object.prototype.hasOwnProperty.call(figures, game.enemy.typeId)) {
    const spot = figures[game.enemy.typeId].shieldCount;
    if (spot !== null) drawShieldCount(ctx, spot, look.shieldCount);
    // 軍勢を持つ敵は軍勢の数の数字「軍勢 N」（演出の時計で減る人数。色は攻防の前の線以上かのまま）。敵の絵を描かないとき（倒れた後）は描かない（絵の判定 look.figure.visible と同じ）
    if (look.legion !== null && look.figure.visible) drawLegionCount(ctx, figures[game.enemy.typeId].legionCount, look.legion.count, look.legion.ready);
  }
  drawSiegeShot(ctx, look.siege);
  drawMeteor(ctx, look.meteor);
  drawHitMarks(ctx, look.hitMarks);
  drawImpactFx(ctx, look.fx);
  drawTheftCoins(ctx, battleLayout, game.enemy.typeId, look.theftCoins);
  drawRiposteLights(ctx, battleLayout, look.riposteLights);
  if (study !== null) drawStudyFlights(ctx, battleLayout, game.enemy.typeId, study, studyBodyShift(look.figure, null, look.enemyHp));
  ctx.restore();
  drawStageOverlay(ctx, area, look.stage);
  const curtain = look.finished && result.defeat !== null && heroChange === null;
  if (gaugeLabel !== null && !curtain) drawActionGaugeLabel(ctx, gaugeLabel.layout, gaugeLabel.status);
  // 盤面の山札・控えと同じ値（決まった数字は渡さない）
  drawWaitingCards(ctx, waitingCards, (card) => ({ total: game.cardTotal(card), jokerRank: null, hero: game.jokerHero(card), glow: 0 }));
  if (heroChange !== null) {
    for (const { cards, guest, to } of heroChange.changes) {
      const ids = (guest === null ? cards : [...cards, guest]).map((card) => card.id);
      drawHeroChange(ctx, waitingCards.filter((shown) => ids.includes(shown.card.id)), heroChange.look, heroFormText(to.name));
    }
  }
  drawEndureCall(ctx, battleLayout, look.endure);
  drawAilmentGuardCall(ctx, battleLayout, look.ailmentGuardCall);
  drawBulwarkCall(ctx, battleLayout, look.bulwark);
  drawChantCall(ctx, battleLayout, game.enemy.typeId, look.chant?.call ?? null);
  drawMisfireCall(ctx, battleLayout, game.enemy.typeId, look.misfireCall);
  if (transform !== null) {
    drawLearnedCall(ctx, battleLayout, transform.bakes.fromTypeId, transform.bakes.toTypeId, result.transform.learned, transform.look.call);
  }
  drawEnemyLine(ctx, battleLayout.enemyLine, look.line);
  drawTroopCounter(ctx, battleLayout.troopCounter, look.troopCounts, look.troopExtras, look.stoneCounts, embers?.look ?? null);
  drawEnemyIntent(ctx, battleLayout.intentPanel, { typeId: game.enemy.typeId, hp: look.enemyHp, intent: look.intent }, game.attackCountdown(), null, siege, look.vanish, look.bites, look.theftForecast, look.burrow?.intent ?? null, look.chant?.left ?? null, look.revengeStock, look.meteorPower, look.trapPass);
  const conv = game.config.muscleConversion;
  drawTopGauges(ctx, battleLayout.topGauges, {
    turn: game.battleTurn,
    castle: { hp: look.castleHp, maxHp: game.castle.maxHp, lostMaxHp: look.castleLostMaxHp },
    enemy: { name: game.enemy.name, hp: look.enemyHp, maxHp: game.enemy.maxHp },
    level: game.stageNumber,
    rage: game.enemyRage(),
    siege: siege !== null ? { hp: siege.hp, maxHp: siege.maxHp } : null,
    coins: game.gauges[conv.gauge] ?? 0,
    coinConversion: conv,
    coinInto: game.coinHero()?.enlist?.into ?? null,
  });
  // 倒した敵の点は攻防の計算の直後にもう足してあるので、案内が出るまでは足す前のスコアを見せる（途中で結果が分からないように）
  const score = game.gameStats().score;
  drawStatusBand(ctx, battleLayout.statusBand, result.defeat === null || curtain ? score : score - result.defeat.score.total);
  if (curtain) {
    drawDefeat(ctx, battleLayout, result.defeat, tally);
    if (gaugeLabel !== null) drawActionGaugeLabel(ctx, gaugeLabel.layout, gaugeLabel.status);
  }
}
