/**
 * 責務: 戦闘の段の敵の絵（どの絵の敵も。攻防中は倒れる動き・駆け寄りのずれ・姿勢で段の中に切り抜く）と、段取りの間の絵・群れ（待機の伸び縮み。帯で並ぶ群れの下の帯の体は絵の手前）・待っている子の群れ（下の帯の子は絵の手前）・シールドマーク（上限つき）・溜めの数字を描き、首を持つ敵には首と首ごとの数字（headView.js）も重ねる。
 * 段取りの間は入りのずれ（見えるか・横のずれ）と、軍勢を持つ敵では駆けつける兵の見た目（`arrival`。描く人数・ずらす兵の始まりの番号・横のずれ）を受けて描く。状態は変えず、ルール層・anim は実行時に import しない。
 */

import { drawTroop } from './troopView.js';
import { splitPoints, isWoundedBody } from './bodyPoints.js';
import { isHordeEnemy } from './hordeSkins.js';
import { drawUnit } from './spriteView.js';
import { bodyScale, scaleAxisOf, scaledShieldArea } from './figureScale.js';
import { hordeHpOf, figureHpOf } from './bodyHp.js';
import { drawShieldCount } from './shieldCountView.js';
import { drawFigureHeads, drawHeadLabels } from './headView.js';

/** 群れの兵の種類（troopView.js の種類）。 */
const HORDE_KIND = 'goblin';
/** 待っている子の兵の種類（troopView.js の種類）。 */
const MINION_KIND = 'minion';
/** シールドマークの兵の種類（troopView.js の種類）。 */
const SHIELD_KIND = 'shield';
/** 姿勢なし（傾きなし・伸び縮みなし）。体の縮みだけを重ねるときの基準。 */
const NO_POSE = Object.freeze({ tilt: 0, scaleX: 1, scaleY: 1 });

/**
 * 群れの敵の兵の群れ（HP を1体のポイントで割った数の体。切り上げ）のうち、`front` が同じ体だけを、足元の y の小さい（奥の）順（同じなら番号の小さい順）に描く。
 * 並びの番号の大きい体が前（次に当たる体）。HP が1体のポイントで割り切れないとき、前の1体は1体のポイントより少なく、傷ついた姿で描く。
 * 絵の手前か（`front`）は battleLayout.hordeSlots の要素の値（帯で並ぶ群れの下の帯の体だけ真。帯でない群れの敵は全員偽）。待機の伸び縮み・傷ついた姿の対応は並びの番号 i のまま。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {string} typeId 敵の種類の識別子（群れの兵の絵を選ぶ）
 * @param {number} hp 敵の HP（群れのポイントの量）
 * @param {number} unitPoints 敵の1体のポイント（1 以上の整数。1 なら体の数は HP で傷ついた体はない）
 * @param {{ count: number, scaleX: Float64Array, scaleY: Float64Array }|null} idle 待機の伸び縮み（並びの番号 i が idle.count 未満ならその値、そうでなければ 1・1。null なら伸び縮みなし）
 * @param {boolean} front 描く体の層（偽: 絵の奥の体、真: 絵の手前の体）
 * @param {import('../anim/legionArrival.js').LegionArrivalLook|null} [arrival] 駆けつける兵の見た目（並びの番号 i が visibleCount 以上の体は描かず、from 以上の体は右へ dx ずらす。null か省くと今のまま）
 * @returns {void}
 */
function drawHorde(ctx, battleLayout, typeId, hp, unitPoints, idle, front, arrival = null) {
  const bodies = splitPoints(hp, unitPoints);
  const slots = battleLayout.hordeSlots(typeId, bodies.length);
  const order = [];
  for (let i = 0; i < slots.length; i++) if (slots[i].front === front) order.push(i);
  order.sort((a, b) => slots[a].footY - slots[b].footY || a - b);
  for (const i of order) {
    if (arrival !== null && i >= arrival.visibleCount) continue;
    const slot = slots[i];
    const own = idle !== null && i < idle.count;
    const wounded = isWoundedBody(bodies[bodies.length - 1 - i], unitPoints);
    const shiftX = arrival !== null && i >= arrival.from ? arrival.dx : 0;
    drawTroop(ctx, HORDE_KIND, slot.x + shiftX, slot.footY, slot.size, 0, 1, own ? idle.scaleX[i] : 1, own ? idle.scaleY[i] : 1, typeId, wounded);
  }
}

/**
 * 段取りの間に待っている子（次のターンに持ち越す攻撃のユニット）の群れのうち、`front` が同じ子だけを、足元の y の小さい（奥の）順（同じなら番号の小さい順）に描く。
 * 位置・大きさ・絵の手前か（`front`）は battleLayout.minionSlots（番号だけで決まり、子の数によらない）。伸び縮みはしない（攻防の始めの名簿の形とそろえる）。
 * 子を持たない敵・0 匹・minions が数でないときは何も描かない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {string} typeId 敵の種類の識別子（子の絵・待つ場所を選ぶ）
 * @param {number|undefined} minions 待っている子の数（省く・0 以下は描かない）
 * @param {boolean} front 描く子の層（偽: 絵の奥の子（上の帯）、真: 絵の手前の子（下の帯））
 * @returns {void}
 */
function drawMinions(ctx, battleLayout, typeId, minions, front) {
  if (typeof minions !== 'number' || !(minions > 0)) return;
  const slots = battleLayout.minionSlots(typeId, minions);
  const order = [];
  for (let i = 0; i < slots.length; i++) if (slots[i].front === front) order.push(i);
  order.sort((a, b) => slots[a].footY - slots[b].footY || a - b);
  for (const i of order) {
    const slot = slots[i];
    drawTroop(ctx, MINION_KIND, slot.x, slot.footY, slot.size, 0, 1, 1, 1, typeId);
  }
}

/**
 * 体の倍率（縮む軸＝絵の原点 `fig.origin`。`figureScale.js` が決める軸）と、ための傾き・待機の伸び縮み（縮めた体の枠の下端の中央＝縮んだ足元が軸）の変換を ctx に重ねる。
 * 倍率を外側、姿勢を内側に重ねるので、姿勢の軸は縮める前の足元（体の枠の下端の中央）を倍率で動かした点になる（倍率 1 なら今までの足元）。傾き 0・伸び 1・1・倍率 1 なら何もしない。
 * 呼ぶ側が ctx.save()／restore() で囲む。変身の演出（`transformView.js`）も、絵と影に同じ姿勢をかけるために呼ぶ。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./enemyFigures.js').EnemyFigure} fig 絵の配置（体の枠 `rect` と原点 `origin`）
 * @param {{ tilt: number, scaleX: number, scaleY: number }} pose 姿勢（傾き・横と縦の伸び縮み）
 * @param {number} scale 体の大きさの倍率（横も縦もかける。1 なら体の大きさは変えない）
 * @returns {void}
 */
export function applyFootPose(ctx, fig, pose, scale) {
  if (pose.tilt === 0 && pose.scaleX === 1 && pose.scaleY === 1 && scale === 1) return;
  if (scale !== 1) {
    const axis = scaleAxisOf(fig);
    ctx.translate(axis.x, axis.y);
    ctx.scale(scale, scale);
    ctx.translate(-axis.x, -axis.y);
  }
  const footX = fig.rect.x + fig.rect.w / 2;
  const footY = fig.rect.y + fig.rect.h;
  ctx.translate(footX, footY);
  ctx.rotate(pose.tilt);
  ctx.scale(pose.scaleX, pose.scaleY);
  ctx.translate(-footX, -footY);
}

/**
 * シールドマーク（盾のスプライト）を drawTroop の 'shield' で1つ描く。
 * 矩形は正方形（shieldRects）。足元を矩形の下端の中央にそろえ、大きさ rect.w で描くので、今と同じ位置・大きさ。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').Rect} rect マークの矩形
 * @returns {void}
 */
function drawShieldMark(ctx, rect) {
  drawTroop(ctx, SHIELD_KIND, rect.x + rect.w / 2, rect.y + rect.h, rect.w, 0, 1, 1, 1);
}

/**
 * 敵の絵を描く。段取りの間（figure が null）は兵の群れ（群れの絵を持つ敵）と待っている子の群れ（enemy.minions が 1 以上の敵。上の帯の子は絵の奥・下の帯の子は絵の手前）と絵（絵を持ち、絵の体の HP が 0 より大きい敵。群れ・上の帯の子が奥・絵が手前）を、群れ（奥の体）→ 奥の子 → 絵 → 手前の子 → 群れ（手前の体。帯で並ぶ群れの下の帯の体。絵の体の HP が 0 でも描く）→ シールドマークの順に描き、絵を持つ敵にはそのターンの防御の量のシールドマーク（絵に `shieldMax` があればその数まで。`shieldCount` を持つ絵にはそのターンの防御の量の数字も）も描き、
 * 攻防の演出中は絵だけを倒れる動きのずれで段の中に切り抜いて描く（群れ・シールドは名簿の1体として別に描かれる）。
 * 段取りの間は entrance を受け、見えないなら何も描かず、横のずれがあれば絵・群れ・子の群れ・シールドマークをまとめてずらす。
 * 引数は読むだけで書き換えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {{ typeId: string, hp: number, maxHp: number, parts?: { parent: number, child: number }|null, legion?: { count: number }|null, minions?: number, intent: import('../rules/combatants.js').EnemyIntent|null }} enemy 描く敵（種類の識別子・HP・最大 HP・親と子の HP（親子の敵だけ。なければ null か省く）・待っている子の数（子を持つ敵だけ。省く・0 は描かない）・予告。群れの体の数は群れの体の HP（bodyHp.js の hordeHpOf）と1体のポイント、絵は絵の体の HP（figureHpOf）が 0 より大きいときだけ、シールドマークの数は予告の `defense`、絵の体の大きさ（縮み）は HP と最大 HP と表の `minScale`。群れだけの敵にはシールドマークを描かない）
 * @param {{ visible: boolean, dy: number, dx: number }|null} [figure] 敵の絵の見た目（EnemyFigureLook。倒れる動き・駆け寄りのずれ）。null か省くと段取りの絵
 * @param {{ tilt: number, scaleX: number, scaleY: number }|null} [pose] ための姿勢（ChargePoseLook。攻防の演出中の絵を足元を軸に傾け・伸ばす）。null か省くと姿勢なし
 * @param {{ count: number, scaleX: Float64Array, scaleY: Float64Array, figure: { tilt: number, scaleX: number, scaleY: number } }|null} [idle] 段取りの間の待機の伸び縮み（EnemyIdleLook。絵は足元を軸に、群れは1体ずつ。null か省くと伸び縮みなし。シールドマークは伸び縮みしない）
 * @param {import('../anim/enemyEntrance.js').EnemyEntranceLook|null} [entrance] 段取りの間の敵の入りの見た目（visible が偽なら描かない、dx は右へのずれ px。攻防の演出中は使わない。null か省くと常に見えてずれなし）
 * @param {number} [unitPoints=1] 敵の1体のポイント（群れの体の数・傷ついた体を決める。1 なら今と同じ）
 * @param {ReadonlyArray<import('./headView.js').HeadPose>|null} [heads] 首の姿勢（首の番号の順。首を持つ敵だけ。null か省くと首を描かない）。首は絵（`drawUnit`。体と同じ原点 `figure.origin` に決まりの倍率で描き、敵の側は左右反転）の直後に、絵と同じ変換（切り抜き・ずれ・姿勢）の中で描き、シールドマークは首の後。首ごとの数字は文字が伸び縮みしないよう姿勢の外（絵のずれ・入りのずれは同じ）で、段取りの間はシールドマークの後に描く
 * @param {import('../anim/legionArrival.js').LegionArrivalLook|null} [legionArrival] 軍勢を持つ敵の駆けつける兵の見た目（段取りの間の群れだけに効く。並びの番号が visibleCount 以上の体は描かず、from 以上の体は右へ dx ずらす。null か省くと今のまま）
 * @returns {void}
 */
export function drawEnemyFigure(ctx, battleLayout, enemy, figure = null, pose = null, idle = null, entrance = null, unitPoints = 1, heads = null, legionArrival = null) {
  const hasFigure = Object.prototype.hasOwnProperty.call(battleLayout.enemyFigures, enemy.typeId);
  const scale = hasFigure ? bodyScale(battleLayout.enemyFigures[enemy.typeId].minScale, enemy.hp, enemy.maxHp) : 1;
  ctx.save();
  if (figure !== null) {
    if (hasFigure && figure.visible) {
      const fig = battleLayout.enemyFigures[enemy.typeId];
      const { area } = battleLayout;
      ctx.beginPath();
      ctx.rect(area.x, area.y, area.w, area.h);
      ctx.clip();
      ctx.translate(figure.dx, figure.dy);
      const withHeads = heads !== null && fig.heads !== null;
      if (withHeads) ctx.save();
      applyFootPose(ctx, fig, pose === null ? NO_POSE : pose, scale);
      drawUnit(ctx, fig.sprite, fig.origin.x, fig.origin.y, fig.side);
      if (withHeads) {
        drawFigureHeads(ctx, fig, heads);
        ctx.restore();
        drawHeadLabels(ctx, fig, heads);
      }
    }
    ctx.restore();
    return;
  }
  if (entrance !== null && !entrance.visible) {
    ctx.restore();
    return;
  }
  if (entrance !== null && entrance.dx !== 0) ctx.translate(entrance.dx, 0);
  if (isHordeEnemy(enemy.typeId)) {
    drawHorde(ctx, battleLayout, enemy.typeId, hordeHpOf(enemy), unitPoints, idle, false, legionArrival);
  }
  drawMinions(ctx, battleLayout, enemy.typeId, enemy.minions, false);
  if (hasFigure && figureHpOf(enemy) > 0) {
    const fig = battleLayout.enemyFigures[enemy.typeId];
    ctx.save();
    applyFootPose(ctx, fig, idle === null ? NO_POSE : idle.figure, scale);
    drawUnit(ctx, fig.sprite, fig.origin.x, fig.origin.y, fig.side);
    if (heads !== null) drawFigureHeads(ctx, fig, heads);
    ctx.restore();
  }
  drawMinions(ctx, battleLayout, enemy.typeId, enemy.minions, true);
  if (isHordeEnemy(enemy.typeId)) {
    drawHorde(ctx, battleLayout, enemy.typeId, hordeHpOf(enemy), unitPoints, idle, true, legionArrival);
  }
  if (hasFigure && figureHpOf(enemy) > 0) {
    const fig = battleLayout.enemyFigures[enemy.typeId];
    if (fig.shieldArea !== null && enemy.intent !== null && enemy.intent.defense > 0) {
      const shieldArea = scale === 1 ? fig.shieldArea : scaledShieldArea(fig, scale);
      const defense = enemy.intent.defense;
      const marks = fig.shieldMax === null ? defense : Math.min(defense, fig.shieldMax);
      for (const rect of battleLayout.shieldRects(marks, shieldArea)) drawShieldMark(ctx, rect);
      if (fig.shieldCount !== null) drawShieldCount(ctx, fig.shieldCount, defense);
    }
    if (heads !== null) drawHeadLabels(ctx, fig, heads);
  }
  ctx.restore();
}
