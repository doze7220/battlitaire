/**
 * 責務: 怒りマーク（敵の左上に出す漫符。激昂は赤・怒りの局面はオレンジ）の付ける体の選び方（絵の体か群れの体か）・見えるかとずれの決まり・形と色の描画を持つ。
 * 状態は変えず、時刻も読まない（脈打ちの倍率は渡される）。ルール層・anim は実行時に import しない。
 */

import { figureHpOf, hordeHpOf } from './bodyHp.js';
import { bodyScale } from './figureScale.js';

/**
 * 怒りマークの種類（`'rage'` は激昂・赤、`'enraged'` は猪の親子の怒りの局面・オレンジ）。
 * @typedef {'rage'|'enraged'} RageMarkKind
 */

/**
 * 怒りマークを付ける体（`'figure'` は絵の体、`'horde'` は群れの体）。
 * @typedef {'figure'|'horde'} RageMarkBody
 */

/**
 * 出すと決めた怒りマーク（種類と付ける体。脈打ちの倍率は含まない）。
 * @typedef {Object} RageMarkPick
 * @property {RageMarkKind} kind 種類
 * @property {RageMarkBody} body 付ける体
 */

/**
 * 描く怒りマーク（`RageMarkPick` に脈打ちの倍率を足したもの）。
 * @typedef {Object} RageMarkLook
 * @property {RageMarkKind} kind 種類
 * @property {RageMarkBody} body 付ける体
 * @property {number} scale 脈打ちの倍率（中心を軸に大きさ・線の太さにかける。1 で等倍）
 */

/**
 * 種類ごとの芯の色。オレンジは `js/looks/intentLooks.js` の `text.labelColor` と同じ値を初期値にする（import はしない）。
 * @type {Readonly<Record<RageMarkKind, string>>}
 */
export const RAGE_MARK_COLORS = Object.freeze({ rage: '#e53935', enraged: '#ffb347' });
/** 縁取りの色（暗い色）。試遊で決め直す。 */
export const RAGE_MARK_OUTLINE_COLOR = '#2b0a0a';
/** 縁取りの片側の幅（px）。試遊で決め直す。 */
export const RAGE_MARK_OUTLINE_WIDTH = 3;
/** 芯の線の太さ（マークの大きさに対する割合）。試遊で決め直す。 */
export const RAGE_MARK_LINE_WIDTH = 0.14;
/**
 * 「く」の字の折れ線の形（マークの大きさに対する割合）。点は `(sx·flare, sy·reach)` → `(sx·gap, sy·gap)` → `(sx·reach, sy·flare)`。
 * 頂点が中心に近く（gap）、腕が外へ開く（flare・reach）。試遊で決め直す。
 */
export const RAGE_MARK_SHAPE = Object.freeze({ gap: 0.08, flare: 0.2, reach: 0.46 });

/** 4つの象限の向き `(sx, sy)`。 */
const QUADRANTS = Object.freeze([
  Object.freeze({ sx: 1, sy: 1 }),
  Object.freeze({ sx: -1, sy: 1 }),
  Object.freeze({ sx: -1, sy: -1 }),
  Object.freeze({ sx: 1, sy: -1 }),
]);

/**
 * 怒りマークを付ける体を選ぶ。配置の表の有無と体の HP で決める（敵の種類の識別子では分岐しない）。
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {string} typeId 敵の種類の識別子
 * @param {{ hp: number, parts?: { parent: number, child: number }|null }} enemy 敵の状態（HP・親と子の HP）
 * @returns {RageMarkBody|null} 付ける体（絵の行があり絵の体の HP が 0 より大きければ 'figure'、そうでなく群れの行があり群れの体の HP が 0 より大きければ 'horde'、どちらでもなければ null）
 */
export function rageMarkBodyOf(battleLayout, typeId, enemy) {
  if (Object.prototype.hasOwnProperty.call(battleLayout.enemyFigures, typeId) && figureHpOf(enemy) > 0) return 'figure';
  if (Object.prototype.hasOwnProperty.call(battleLayout.hordePlaces, typeId) && hordeHpOf(enemy) > 0) return 'horde';
  return null;
}

/**
 * 怒りマークの形（中心が原点の4つの「く」の字の折れ線）を、縁取り → 芯の順に描く。中心を軸に `pulse` 倍する（線の太さも変わる）。
 * ctx の状態は save／restore で守る。状態は持たず、時刻を読まない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} cx 中心の x
 * @param {number} cy 中心の y
 * @param {number} size マークの大きさ（四方 px）
 * @param {string} color 芯の色
 * @param {number} pulse 脈打ちの倍率（1 で等倍）
 * @returns {void}
 */
export function drawRageMarkShape(ctx, cx, cy, size, color, pulse) {
  const { gap, flare, reach } = RAGE_MARK_SHAPE;
  const coreW = size * RAGE_MARK_LINE_WIDTH;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'round';
  const passes = [
    { style: RAGE_MARK_OUTLINE_COLOR, width: coreW + RAGE_MARK_OUTLINE_WIDTH * 2 },
    { style: color, width: coreW },
  ];
  for (const pass of passes) {
    ctx.strokeStyle = pass.style;
    ctx.lineWidth = pass.width;
    for (const { sx, sy } of QUADRANTS) {
      ctx.beginPath();
      ctx.moveTo(sx * flare * size, sy * reach * size);
      ctx.lineTo(sx * gap * size, sy * gap * size);
      ctx.lineTo(sx * reach * size, sy * flare * size);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * 怒りマークを描く。段取りの間（figure が null）は入りの見た目（見えなければ描かず、dx だけ右へずらす）、
 * 攻防の演出の間（figure が null でない）は、絵の体なら絵の見た目（見えなければ描かず、dx・dy だけずらす）、群れの体なら演出の HP が 0 以下のとき描かない（ずらさない）。
 * 絵の体の位置は縮んだ体の左上（体の倍率は絵と同じ `bodyScale`）。ための傾き・待機の伸び縮みにはつけない。rageMark が null なら何もしない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（大きさと中心を求める）
 * @param {{ typeId: string, hp: number, maxHp: number }} enemy 描く敵（種類の識別子・表示する HP・最大 HP）
 * @param {RageMarkLook|null} rageMark 描く怒りマーク（null なら描かない）
 * @param {{ visible: boolean, dy: number, dx: number }|null} [figure] 敵の絵の見た目（攻防の演出の間。null か省くと段取りの間）
 * @param {{ visible: boolean, dx: number }|null} [entrance] 段取りの間の敵の入りの見た目（null か省くと常に見えてずれなし）
 * @returns {void}
 */
export function drawRageMark(ctx, battleLayout, enemy, rageMark, figure = null, entrance = null) {
  if (rageMark === null) return;
  let dx = 0;
  let dy = 0;
  if (figure === null) {
    if (entrance !== null) {
      if (!entrance.visible) return;
      dx = entrance.dx;
    }
  } else if (rageMark.body === 'figure') {
    if (!figure.visible) return;
    dx = figure.dx;
    dy = figure.dy;
  } else if (!(enemy.hp > 0)) {
    return;
  }
  const scale = rageMark.body === 'figure'
    ? bodyScale(battleLayout.enemyFigures[enemy.typeId].minScale, enemy.hp, enemy.maxHp)
    : 1;
  const center = battleLayout.rageMarkCenter(enemy.typeId, rageMark.body, scale);
  if (center === null) return;
  drawRageMarkShape(ctx, center.x + dx, center.y + dy, battleLayout.rageMarkSize, RAGE_MARK_COLORS[rageMark.kind], rageMark.scale);
}
