/**
 * 責務: 段取りの間の、ターンの始まりに攻城兵器が上から落ちて現れる動きの時計を持ち、時計から兵器の体の見た目（見えるか・下へのずれ・傾き・濃さ）を返す。
 * 描画はせず、ルール層は実行時に import しない（兵器の値は引数で受け取る）。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { clamp01, easeOutCubic } from './easing.js';

/**
 * 兵器の体の見た目。
 * @typedef {Object} SiegeArrivalLook
 * @property {boolean} visible 見えるか
 * @property {number} dy 足元から下へのずれ（px。落ちてくる間は負）
 * @property {number} tilt 足元を軸にした傾き（rad。現れる動きでは 0）
 * @property {number} alpha 濃さ（0〜1）
 */

/** 段取りの間の兵器の現れる動きの時計（ターンの始まりに兵器が出たときだけ動く）。`BoardScene` が持つ。 */
export class SiegeArrival {
  /** 現れる動きが動いていない状態で作る。 */
  constructor() {
    /** @type {number|null} 現れる動きの時計（ms。null は動いていない） */
    this.clock = null;
  }

  /**
   * ターンの始まりに呼ぶ。兵器があり、このターンに出たもの（`arrived` が真）なら時計を 0 から始める。それ以外は止める。
   * @param {{ arrived: boolean }|null} engine ルール層の兵器の値（`Game.siegeEngine()`。なければ null）
   * @returns {void}
   */
  start(engine) {
    this.clock = engine !== null && engine.arrived ? 0 : null;
  }

  /**
   * 時計に dt を足して進める（動いていないときは何もしない）。
   * @param {number} dt 1ティックの長さ（ms）
   * @returns {void}
   */
  update(dt) {
    if (this.clock !== null) this.clock += dt;
  }

  /**
   * 兵器の体の見た目を返す（状態は変えない）。
   * 兵器がなければ null。出たターン（`arrived`）でフェーズの始まりをまだ出していない間は見えない。
   * 時計が動いていて現れる時間より前なら、上から落ちて濃くなる。それ以外は見えて・ずれなし。
   * @param {{ arrived: boolean }|null} engine ルール層の兵器の値（なければ null）
   * @param {boolean} pending フェーズの始まりをまだ出していないか
   * @returns {SiegeArrivalLook|null} 兵器の体の見た目
   */
  look(engine, pending) {
    if (engine === null) return null;
    if (engine.arrived && pending) return { visible: false, dy: 0, tilt: 0, alpha: 1 };
    if (this.clock !== null && this.clock < BATTLE_ANIM.siegeArriveMs) {
      const e = easeOutCubic(clamp01(this.clock / BATTLE_ANIM.siegeArriveMs));
      return { visible: true, dy: -BATTLE_ANIM.siegeDropH * (1 - e), tilt: 0, alpha: e };
    }
    return { visible: true, dy: 0, tilt: 0, alpha: 1 };
  }
}
