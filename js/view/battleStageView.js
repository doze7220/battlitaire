/**
 * 責務: 最上段（戦闘）の描画（今のステージの背景（識別子で actBackdrop.js から引く）→ 金貨が換わった罠の絵（castleTrapView.js）→ 奥の兵 → 奥の残り火の炎（emberView.js） → 城 → 城の弓兵（castleArcherView.js）→ 城の守りの印（castleGuardView.js）→ 城の結界の印（castleBarrierView.js）→ 金貨が換わった弓兵（castleBowmenView.js）→ 返す印（castleRiposteView.js）→ 奥の行動の積み上げの弾（studyOrbView.js）→ 敵の絵（enemyView.js。変身の間は代わりに transformView.js が描く）→ 手前の行動の積み上げの弾 → 攻城兵器の絵（siegeView.js）→ 敵の後ろで待つ魅了の弾と攻防の終わりに散る弾（charmView.js）→ 穴と穴掘り（burrowView.js）→ 絵の手前の子・帯で並ぶ群れの手前の兵 → 手前の兵（troopView.js。段の中で切り抜く）→ 手前の残り火の炎 → 罠の数の数字と印（castleTrapView.js）→ 魅了（小）の弾（beguileView.js）→ 怒りマーク（rageMarkView.js）→ 「魅了！」の文字（beguileView.js））。
 * 状態は変えず、ルール層は実行時に import しない。
 */

import { backdropOf } from './actBackdrop.js';
import { drawEnemyFigure } from './enemyView.js';
import { drawTransform } from './transformView.js';
import { drawCastleGuard } from './castleGuardView.js';
import { drawCastleArcher } from './castleArcherView.js';
import { drawCastleBarrier } from './castleBarrierView.js';
import { drawCastleRiposte } from './castleRiposteView.js';
import { drawCastleBowmen } from './castleBowmenView.js';
import { drawCastleTraps, drawCastleTrapCount } from './castleTrapView.js';
import { drawCharmIdle, drawCharmScatter } from './charmView.js';
import { drawBeguileOrbs, drawBeguileCall } from './beguileView.js';
import { drawRageMark } from './rageMarkView.js';
import { drawSiegeEngine } from './siegeView.js';
import { SPRITE_IDS, SIDES, drawSpriteFit, drawUnit } from './spriteView.js';
import { drawTroopSwarm } from './troopView.js';
import { drawBurrow } from './burrowView.js';
import { drawStudyOrbs, studyBodyShift } from './studyOrbView.js';
import { drawEmbers } from './emberView.js';

/**
 * 今のステージの背景（クオータービューの空と地面のスプライト）を戦闘の段の区画いっぱいに描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {string} backdropId 今のステージの背景の識別子（`game.backdropId()`。背景を選ぶ。表になければ `backdropOf` が Error）
 * @returns {void}
 */
function drawBackground(ctx, battleLayout, backdropId) {
  drawSpriteFit(ctx, backdropOf(backdropId).sprite, battleLayout.area);
}

/**
 * 兵の片方の層を、戦闘の段の中で切り抜いて描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（段の区画・兵の大きさ・境目 groundY）
 * @param {import('../anim/troopSwarm.js').TroopSwarmLook} troops 兵の見た目
 * @param {'back'|'minionFront'|'front'} layer 描く層（back: 奥の兵、minionFront: 絵の手前の子・帯で並ぶ群れの手前の兵、front: 手前の兵）
 * @param {string} enemyTypeId 敵の種類の識別子（群れの敵の兵の絵を選ぶ）
 * @param {{ x: number, y: number }|null} minionFront 絵の手前に描く子の範囲（子を持つ敵の `minionPlaces[typeId].front`。子を持たない敵は null）
 * @param {{ x: number, y: number }|null} hordeFront 帯で並ぶ群れの絵の手前に描く範囲（`hordePlaces[typeId].front`。帯で並ぶ群れでない敵は null）
 * @returns {void}
 */
function drawTroopLayer(ctx, battleLayout, troops, layer, enemyTypeId, minionFront, hordeFront) {
  const { area } = battleLayout;
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  ctx.clip();
  drawTroopSwarm(ctx, troops, battleLayout.troops.size, layer, battleLayout.groundY, enemyTypeId, minionFront, hordeFront);
  ctx.restore();
}

/**
 * 最上段（戦闘）を描く（背景 → 金貨が換わった罠の絵（castleTraps があるときだけ）→ 奥の兵 → 奥の残り火の炎（embers があるときだけ）→ 城 → 城の弓兵（castleArcher があるときだけ）→ 城の守りの印（castleGuard があるときだけ）→ 城の結界の印（castleBarrier があるときだけ）→ 金貨が換わった弓兵（castleBowmen があるときだけ）→ 返す印（castleRiposte があるときだけ）→ 奥の行動の積み上げの弾（study があるときだけ）→ 敵（transform があるときは敵の絵の代わりに変身の演出。transformView.js）→ 手前の行動の積み上げの弾 → 攻城兵器 → 待つ魅了の弾・散る弾（charm があるときだけ）→ 穴と穴掘り（burrow があるときだけ。穴を先・穴掘りを後に奥から） → 絵の手前の子・帯で並ぶ群れの手前の兵（子の配置か帯で並ぶ群れの配置を持つ敵だけ）→ 手前の兵 → 手前の残り火の炎（embers があるときだけ）→ 罠の数の数字と印（castleTraps があるときだけ）→ 魅了（小）の弾（beguile があるときだけ）→ 怒りマーク（rageMark があるときだけ）→ 「魅了！」の文字（beguile があるときだけ））。敵の予告は描かない（右上の決まった場所に intentView.js の drawEnemyIntent が描く）。引数は読むだけで書き換えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {{ enemy: { typeId: string, hp: number, maxHp: number, intent: import('../rules/combatants.js').EnemyIntent|null }, backdropId: string, figure?: { visible: boolean, dy: number, dx: number }|null, pose?: { tilt: number, scaleX: number, scaleY: number }|null, siege?: import('./siegeView.js').SiegeDrawValues|null, idle?: { count: number, scaleX: Float64Array, scaleY: Float64Array, figure: { tilt: number, scaleX: number, scaleY: number } }|null, entrance?: import('../anim/enemyEntrance.js').EnemyEntranceLook|null, troops?: import('../anim/troopSwarm.js').TroopSwarmLook|null, unitPoints?: number, rageMark?: import('./rageMarkView.js').RageMarkLook|null, heads?: ReadonlyArray<import('./headView.js').HeadPose>|null, charm?: { idle: Object<string, {count: number, suit: (string|null)}>|null, idleReady: Object<string, boolean>|null, scatter?: { idle: Object<string, {count: number, suit: (string|null)}>, orbs: ReadonlyArray<{gauge: string, index: number, suit: (string|null), progress: number, alpha: number}> }|null }|null, beguile?: import('../anim/beguileShow.js').BeguileLook|null, castleGuard?: import('../rules/heroes.js').HeroGuard|null, castleArcher?: import('../rules/heroes.js').HeroArcher|null, castleBarrier?: { heroId: string|null, amount: number }|null, legionArrival?: import('../anim/legionArrival.js').LegionArrivalLook|null, burrow?: import('./burrowView.js').BurrowStageLook|null, castleRiposte?: import('../rules/heroes.js').HeroRiposte|null, study?: import('./studyOrbView.js').StudyDraw|null, transform?: { bakes: import('./transformView.js').TransformBakes, look: import('../anim/transformShow.js').TransformLook }|null, embers?: { look: import('../anim/emberShow.js').EmberLook, gameTime: number }|null, castleBowmen?: import('./castleBowmenView.js').CastleBowmenLook|null, castleTraps?: import('./castleTrapView.js').CastleTrapLook|null }} state 表示する状態（castleTraps: 金貨が換わった罠の体・数・増減の印。絵は背景の直後（兵と城より前）に、数字と印は手前の兵と炎の後に、配置の点 `battleLayout.castleTraps` へ描く。null か省くと描かない。castleBowmen: 金貨が換わった弓兵の体・人数・増減の印。結界の印の直後・返す印の前に配置の点 `battleLayout.castleBowmen` へ描く。null か省くと描かない。embers: 持ち場の残り火の見た目と、ゆらぎに使うゲーム内の累積時間（ms）。奥の兵の直後に奥の炎、手前の兵の直後に手前の炎を `drawEmbers` で描く。null か省くと描かない。transform: 変身の演出の影の焼き付けと見た目の値。あるときは敵の絵（`drawEnemyFigure`）の代わりに `drawTransform` が `pose` をかけて描く。null か省くと敵の絵。study: 行動の積み上げの光の弾の値。敵の絵の直前に奥の弾、直後に手前の弾を描き、`figure`・`entrance`・`enemy.hp` に合わせて体と一緒に動かす・隠す（`studyBodyShift`）。null か省くと描かない。burrow: 穴と穴掘りの見た目（段取りの間は `waitingBurrowLook`、攻防の間は演出の見た目の値）。null か省くと描かない。legionArrival: 軍勢を持つ敵の駆けつける兵の見た目（描く人数・ずらす兵の始まりの番号・横のずれ。段取りの間だけ渡し、`drawEnemyFigure` の群れへそのまま渡す）。null か省くと今のまま。castleBarrier: 城の結界の印（英雄の識別子と量。城のシールドだけのときは `heroId` が null。城の守りの印の直後に守りのドームと同じ楕円へ描く。段取りの間は `game.castleBarrier()`、攻防の間は演出の見た目の値）。null か省くと描かない。castleRiposte: 返す印（返しの英雄の識別子。結界の印の直後に配置の点 `battleLayout.castleRiposte` へ描く。段取りの間は `game.castleRiposte()`（玉が城に着くまでは渡さない）、攻防の間は演出の見た目の値）。null か省くと描かない。castleArcher: 城の弓兵（列に常駐する英雄。城の絵の直後・守りの印の前に配置の矩形 `battleLayout.castleArcher` へ描く）。段取りの間だけ渡し、攻防の間は渡さない（名簿の弓兵の兵が描かれる）。null か省くと描かない。castleGuard: 城の守りの印（守りの効き目の英雄の識別子。城の絵の直後に配置のドーム `battleLayout.castleGuard` を描く）。null か省くと描かない。backdropId: 今のステージの背景の識別子（`game.backdropId()`。背景を選ぶ。必須で既定値なし）。beguile: 魅了（小）の弾と「魅了！」の見た目（`BattleLook.beguile`）。弾は手前の兵の後に、文字は怒りマークの後に描く。null か省くと描かない。charm: 魅了の見た目（待つ弾の `idle`（`game.charmedTroops()?.idle`）・ゲージごとに描いてよいか `idleReady`（null は全部）・攻防の終わりに散る弾 `scatter`（位置を求める元の `idle` と `CharmScatterOrb` の並び。null か省くと散る弾は描かない））。null か省くと待つ弾も描かない。rageMark: 敵の左上に出す怒りマーク（種類・付ける体・脈打ちの倍率）。null か省くと描かない。unitPoints: 敵の1体のポイント（既定 1。群れの体の数・傷ついた体を決める）。troops: 兵の見た目。null か省くと兵を描かない。entrance: 段取りの間の敵の入りの見た目（見えるか・横のずれ）。攻防中は渡さない。null か省くと常に見えてずれなし。idle: 段取りの間の敵の待機の伸び縮み（EnemyIdleLook）。攻防中は渡さない。null か省くと伸び縮みなし。figure: 攻防の演出中の敵の絵の見た目（倒れる動き・駆け寄りのずれ）。null か省くと段取りの絵。pose: ための姿勢（ChargePoseLook）。null か省くと姿勢なし。siege: 攻城兵器の値（兵器の絵を敵の絵の後に描く）。null か省くと兵器なし。heads: 首の姿勢（`HeadPose` の並び。敵の絵に重ねて首と首ごとの数字を描く。null か省くと首を描かない）
 * @returns {void}
 */
export function drawBattleStage(ctx, battleLayout, { enemy, backdropId, figure = null, pose = null, idle = null, entrance = null, troops = null, unitPoints = 1, siege = null, rageMark = null, heads = null, charm = null, beguile = null, castleGuard = null, castleArcher = null, castleBarrier = null, legionArrival = null, burrow = null, castleRiposte = null, study = null, transform = null, embers = null, castleBowmen = null, castleTraps = null }) {
  const hasMinionPlace = Object.prototype.hasOwnProperty.call(battleLayout.minionPlaces, enemy.typeId);
  const minionFront = hasMinionPlace ? battleLayout.minionPlaces[enemy.typeId].front : null;
  const hasHordePlace = Object.prototype.hasOwnProperty.call(battleLayout.hordePlaces, enemy.typeId);
  const hordeFront = hasHordePlace ? battleLayout.hordePlaces[enemy.typeId].front : null;
  drawBackground(ctx, battleLayout, backdropId);
  // 罠の絵は地面の物なので、兵（自軍の兵は奥の層で、城より先に描く）より前に描く。城の絵とは重ならない位置に置く（`BATTLE_STAGE_LOOKS.castle.traps`）。
  drawCastleTraps(ctx, battleLayout.castleTraps, castleTraps);
  if (troops !== null) drawTroopLayer(ctx, battleLayout, troops, 'back', enemy.typeId, minionFront, hordeFront);
  drawEmbers(ctx, battleLayout, embers, 'back');
  drawUnit(ctx, SPRITE_IDS.castle, battleLayout.castlePlace.x, battleLayout.castlePlace.y, SIDES.own);
  drawCastleArcher(ctx, battleLayout.castleArcher, castleArcher);
  drawCastleGuard(ctx, battleLayout.castleGuard, castleGuard);
  drawCastleBarrier(ctx, battleLayout.castleGuard, battleLayout.castleBarrierCount, castleBarrier);
  drawCastleBowmen(ctx, battleLayout.castleBowmen, battleLayout.troops.size, castleBowmen);
  drawCastleRiposte(ctx, battleLayout.castleRiposte, castleRiposte);
  const studyShift = study === null ? null : studyBodyShift(figure, entrance, enemy.hp);
  drawStudyOrbs(ctx, battleLayout, enemy.typeId, study, studyShift, false);
  if (transform === null) drawEnemyFigure(ctx, battleLayout, enemy, figure, pose, idle, entrance, unitPoints, heads, legionArrival);
  else drawTransform(ctx, battleLayout, transform.bakes, transform.look, pose);
  drawStudyOrbs(ctx, battleLayout, enemy.typeId, study, studyShift, true);
  drawSiegeEngine(ctx, battleLayout, enemy.typeId, siege, entrance);
  if (charm !== null) drawCharmIdle(ctx, battleLayout, enemy.typeId, charm.idle, charm.idleReady);
  if (charm !== null && charm.scatter != null) drawCharmScatter(ctx, battleLayout, enemy.typeId, charm.scatter.idle, charm.scatter.orbs);
  if (burrow !== null) drawBurrow(ctx, battleLayout, enemy.typeId, burrow);
  if (troops !== null && (hasMinionPlace || hordeFront !== null)) drawTroopLayer(ctx, battleLayout, troops, 'minionFront', enemy.typeId, minionFront, hordeFront);
  if (troops !== null) drawTroopLayer(ctx, battleLayout, troops, 'front', enemy.typeId, minionFront, hordeFront);
  drawEmbers(ctx, battleLayout, embers, 'front');
  drawCastleTrapCount(ctx, battleLayout.castleTraps, castleTraps);
  if (beguile !== null) drawBeguileOrbs(ctx, battleLayout, enemy.typeId, beguile);
  drawRageMark(ctx, battleLayout, enemy, rageMark, figure, entrance);
  if (beguile !== null) drawBeguileCall(ctx, battleLayout, enemy.typeId, beguile.call);
}
