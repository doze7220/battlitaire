/**
 * 責務: 段取りの間の、ターンの始まりに駆けつけた軍勢の兵が右から歩いて並ぶ動きの時計を持ち、時計から軍勢の兵の見た目（描く人数・動く兵の始まりの番号・横のずれ）を返す。
 * 描画はせず、ルール層は実行時に import しない（軍勢の値は引数で受け取る）。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { clamp01, easeOutCubic } from './easing.js';

/**
 * 軍勢の兵の見た目。
 * @typedef {Object} LegionArrivalLook
 * @property {number} visibleCount 描く兵の数（並びの番号がこの数以上の兵は描かない）
 * @property {number} from 横にずらす兵の始まりの並びの番号（この番号以上の兵を dx ずらす）
 * @property {number} dx 右へのずれ（px。歩いて入る間は正、ほかは 0）
 * @property {boolean} ready 軍勢の数の数字の色の元（`pending` の間はルール層の `beforeReady`、ほかは `ready`。線との比べ直しはしない）
 */

/** 段取りの間の軍勢の駆けつける動きの時計（ターンの始まりに軍勢が駆けつけたときだけ動く）。`BoardScene` が持つ。 */
export class LegionArrival {
  /** 駆けつける動きが動いていない状態で作る。 */
  constructor() {
    /** @type {number|null} 駆けつける動きの時計（ms。null は動いていない） */
    this.clock = null;
  }

  /**
   * ターンの始まりに呼ぶ。軍勢があり、このターンに駆けつけた人数（`arrived`）が 1 以上なら時計を 0 から始める。それ以外は止める。
   * @param {import('../rules/enemyLegion.js').LegionView|null} legion ルール層の軍勢の値（`Game.legionView()`。なければ null）
   * @returns {void}
   */
  start(legion) {
    this.clock = legion !== null && legion.arrived > 0 ? 0 : null;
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
   * 軍勢の兵の見た目を返す（状態は変えない）。
   * 人数は引数の `count`・`before`（駆けつける前の人数。ルール層の `legionViewOf` が求めた値）を読むだけで、人数の引き算・足し算はしない。
   * 軍勢がなければ null。フェーズの始まりをまだ出していない間（`pending`）は駆けつける前の人数だけ描く。
   * 時計が動いていて駆けつける時間より前なら、駆けつけた兵（`before` 番以降）を右から歩いて入るずれで描く。それ以外は全員・ずれなし。
   * @param {import('../rules/enemyLegion.js').LegionView|null} legion ルール層の軍勢の値（なければ null）
   * @param {boolean} pending フェーズの始まりをまだ出していないか
   * @returns {LegionArrivalLook|null} 軍勢の兵の見た目
   */
  look(legion, pending) {
    if (legion === null) return null;
    if (pending) return { visibleCount: legion.before, from: legion.count, dx: 0, ready: legion.beforeReady };
    if (this.clock !== null && this.clock < BATTLE_ANIM.legionArriveMs) {
      const e = easeOutCubic(clamp01(this.clock / BATTLE_ANIM.legionArriveMs));
      return { visibleCount: legion.count, from: legion.before, dx: BATTLE_ANIM.legionArriveDx * (1 - e), ready: legion.ready };
    }
    return { visibleCount: legion.count, from: legion.count, dx: 0, ready: legion.ready };
  }
}
