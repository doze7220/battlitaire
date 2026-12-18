/**
 * 責務: 魅了の配置（放った札の矩形・玉の飛ぶ先を吸い込む体の中心か敵の後ろの待つ場所に置き換えた放つ演出の配置と、待つ弾の置き場所）を、`layout.js` の配置と `releaseLayout.js` から求める。
 * 状態は変えず、ルール層は import しない。ゲージの識別子は直書きせず、吸い込むか待つかは渡された `split` のキーだけで決める。
 */

import { releaseGeometry } from './releaseLayout.js';
import { sidePointX } from './spriteView.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/**
 * 魅了の放つ演出の配置（`ReleaseGeometry` に待つ側のゲージの並びを足した形）。
 * @typedef {import('./releaseLayout.js').ReleaseGeometry & { idleGauges: string[] }} CharmGeometry
 * `idleGauges` は待つ側のゲージの並び（`split.idle` のキー。`CharmShow` の `idleReady` が読む）
 */

/**
 * 待つ場所の1つ（弾の中心）。
 * @typedef {{x: number, y: number}} IdleSpot
 */

/**
 * 待つ側のゲージの、弾の並び（`k` 番目）の待つ場所を求める。
 * 先頭（`k` = 0）は右向きの絵の体の枠（中央の x は `rect` から読む。絵の原点 `origin` は読まない）に対する比（`BATTLE_STAGE_LOOKS.charm.spotX`・`spotY`。後ろ＝左）の位置で、ゲージの番号 `row` ごとに上へ `rowGap`、同じゲージの弾は前（右向きの絵で右。敵の側で描くと画面の左）へずれる。x は `sidePointX` で陣営の向きにする。
 * 弾の間隔は、`count` が 1 以下なら 0、それ以外は `min(orbGap, rowWidth / (count - 1))`（何個でも先頭から `rowWidth` の内側に収まり、多いときは重なって並ぶ）。
 * @param {import('./enemyFigures.js').EnemyFigure} fig 魅了した敵の絵の配置（体の枠 `rect`・陣営 `side`。絵の原点 `origin` は読まない）
 * @param {number} row 待つ側のゲージの並びの番号（0 始まり）
 * @param {number} k そのゲージの弾の番号（0 始まり）
 * @param {number} count そのゲージの弾の数
 * @returns {IdleSpot} 待つ場所
 */
function idleSpot(fig, row, k, count) {
  const rect = fig.rect;
  const look = BATTLE_STAGE_LOOKS.charm;
  const gap = count <= 1 ? 0 : Math.min(look.orbGap, look.rowWidth / (count - 1));
  return {
    x: sidePointX(rect.x + rect.w / 2, fig.side, (look.spotX - 0.5) * rect.w + k * gap),
    y: rect.y + rect.h * look.spotY - row * look.rowGap,
  };
}

/**
 * 魅了した敵の絵の配置を返す。
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {string} typeId 魅了した敵の種類の識別子
 * @returns {import('./enemyFigures.js').EnemyFigure} 絵の配置
 * @throws {Error} 敵の絵の行がないとき
 */
function figureOf(battleLayout, typeId) {
  if (!Object.prototype.hasOwnProperty.call(battleLayout.enemyFigures, typeId)) {
    throw new Error(`charmLayout: 敵の絵の行がありません: ${typeId}`);
  }
  return battleLayout.enemyFigures[typeId];
}

/**
 * 吸い込む先（魅了した敵の体の枠の中心）を求める（魅了の放つ演出の飛ぶ先と、魅了（小）の吸い込む弾の飛ぶ先で共用）。
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {string} typeId 魅了した敵の種類の識別子
 * @returns {IdleSpot} 吸い込む先（玉の中心）
 * @throws {Error} 敵の絵の行がないとき
 */
export function charmAbsorbSpot(battleLayout, typeId) {
  const rect = figureOf(battleLayout, typeId).rect;
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

/**
 * 待つ弾の待つ場所を、待つ側のゲージごとに求める（飛ぶ先・待つ弾・散る弾の描画で共用）。
 * 各ゲージの `count` の数だけ位置を返す（`count` が 0 なら空の配列）。ゲージの並び（上へずらす順）は `idle` のキーの順。
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {string} typeId 魅了した敵の種類の識別子
 * @param {Object<string, {count: number, suit: (string|null)}>} idle 待つ側のゲージごとの人数とスート（`splitCharm` の `idle`）
 * @returns {Object<string, IdleSpot[]>} ゲージ → 待つ場所の並び
 * @throws {Error} 敵の絵の行がないとき
 */
export function charmIdleSpots(battleLayout, typeId, idle) {
  const fig = figureOf(battleLayout, typeId);
  /** @type {Object<string, IdleSpot[]>} */
  const out = {};
  Object.keys(idle).forEach((gauge, row) => {
    const spots = [];
    const count = idle[gauge].count;
    for (let k = 0; k < count; k++) spots.push(idleSpot(fig, row, k, count));
    out[gauge] = spots;
  });
  return out;
}

/**
 * 魅了の放つ演出の配置を求める。
 * `releaseGeometry` の札の矩形・合体する位置・4スートそろいの文字と玉の現れる位置をそのまま使い、飛ぶ先（玉の `targets` は `release.sequence` の順（放った札の順の区切りと英雄）の各 `gauge`、4スートそろいの `allSuits.targets` はその玉の `gauge`）だけを置き換える。
 * そのゲージが `split.absorbed` のキーなら敵の体の枠の中心（吸い込む）、`split.idle` のキーなら敵の後ろのそのゲージの先頭の待つ場所（待つ）。
 * @param {import('./layout.js').Layout} layout 画面の配置
 * @param {import('../rules/planningResults.js').ReleaseResult} release 魅了で放った結果（`NextPhaseResult.charm.release`）
 * @param {string} typeId 魅了した敵の種類の識別子（`game.enemy.typeId`）
 * @param {{absorbed: Object<string, number>, idle: Object<string, {count: number, suit: (string|null)}>}} split 敵についた兵の分け方（`game.charmedTroops()`。null でない）
 * @param {string} coinGauge 金貨のゲージの識別子（`game.config.muscleConversion.gauge`。`releaseGeometry` に渡す）
 * @returns {CharmGeometry} 魅了の放つ演出の配置
 * @throws {Error} 飛ぶ先のゲージが `split` の `absorbed` にも `idle` にもないとき・敵の絵の行がないとき
 */
export function charmGeometry(layout, release, typeId, split, coinGauge) {
  const fig = figureOf(layout.battle, typeId);
  const idleGauges = Object.keys(split.idle);
  /**
   * ゲージごとの飛ぶ先を返す。
   * @param {string} gauge ゲージの識別子
   * @returns {{x: number, y: number}} 飛ぶ先（玉の中心）
   */
  const targetOf = (gauge) => {
    if (Object.prototype.hasOwnProperty.call(split.absorbed, gauge)) {
      return charmAbsorbSpot(layout.battle, typeId);
    }
    const row = idleGauges.indexOf(gauge);
    if (row < 0) throw new Error(`charmGeometry: 吸い込むでも待つでもないゲージ ${gauge}`);
    return idleSpot(fig, row, 0, 1);
  };
  const bonusGauges = release.allSuits === null ? [] : release.allSuits.parts.map((p) => p.gauge);
  const base = releaseGeometry(
    layout,
    release.columnIndex,
    release.cards.length,
    release.sequence.map((p) => p.gauge),
    coinGauge,
    bonusGauges,
  );
  return {
    ...base,
    targets: release.sequence.map((p) => targetOf(p.gauge)),
    allSuits: base.allSuits === null ? null : { ...base.allSuits, targets: bonusGauges.map(targetOf) },
    idleGauges,
  };
}
