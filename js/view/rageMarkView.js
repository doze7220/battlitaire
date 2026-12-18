/**
 * 責務: 怒りマーク（敵の左上に出す漫符。激昂は暗い赤の絵・怒りの局面は金色の絵）の付ける体の選び方（絵の体か群れの体か）・見えるかとずれの決まり・絵の描画を持つ。
 * 状態は変えず、時刻も読まない（脈打ちの倍率は渡される）。ルール層・anim は実行時に import しない。
 */

import { figureHpOf, hordeHpOf } from './bodyHp.js';
import { bodyScale } from './figureScale.js';
import { SPRITE_IDS, drawSpriteCentered } from './spriteView.js';

/**
 * 怒りマークの種類（`'rage'` は激昂・暗い赤の絵、`'enraged'` は猪の親子の怒りの局面・金色の絵）。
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
 * @property {number} scale 脈打ちの倍率（中心を軸に絵の大きさにかける。1 で等倍）
 */

/**
 * 種類ごとの絵の識別子（激昂は暗い赤の絵、猪の親子の怒りの局面は金色の絵）。絵は範囲 60 四方で、原点が絵の中心。
 * @type {Readonly<Record<RageMarkKind, string>>}
 */
const RAGE_MARK_SPRITES = Object.freeze({ rage: SPRITE_IDS.rage, enraged: SPRITE_IDS.anger });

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
 * 怒りマークを描く。段取りの間（figure が null）は入りの見た目（見えなければ描かず、dx だけ右へずらす）、
 * 攻防の演出の間（figure が null でない）は、絵の体なら絵の見た目（見えなければ描かず、dx・dy だけずらす）、群れの体なら演出の HP が 0 以下のとき描かない（ずらさない）。
 * 絵（`spriteView.js` の `drawSpriteCentered`。左右反転しない）の一辺は `rageMarkSize` × 脈打ちの倍率。絵の体の位置は縮んだ体の左上（体の倍率は絵と同じ `bodyScale`）。ための傾き・待機の伸び縮みにはつけない。rageMark が null なら何もしない。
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
  drawSpriteCentered(ctx, RAGE_MARK_SPRITES[rageMark.kind], center.x + dx, center.y + dy, battleLayout.rageMarkSize * rageMark.scale);
}
