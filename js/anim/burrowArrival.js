/**
 * 責務: 段取りの間の、ターンの始まりに穴を掘った敵の穴掘りが右から湧いて出て待つ場所へ入り、その後に足元の穴が現れる動きの時計を持ち、時計から見た目（横のずれ・穴の濃さ・見えるか）を返す。
 * 描画はせず、ルール層は実行時に import しない（待機の数は引数で受け取る）。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { clamp01, easeOutCubic } from './easing.js';

/**
 * 穴掘りの湧いて出る動きの見た目（`waitingBurrowLook` の `arrival` の形）。
 * @typedef {Object} BurrowArrivalLook
 * @property {number} dx 穴掘りの右へのずれ（px。入る間は正、ほかは 0。穴は動かさない）
 * @property {number} holeAlpha 足元の穴の濃さ（0〜1。着くまでは 0、着いた後に 0 → 1）
 * @property {boolean} visible 穴掘りと穴を描くか（フェーズの始まりをまだ出していない間は false）
 */

/** 段取りの間の穴掘りの湧いて出る動きの時計（ターンの始まりに穴掘りが待機するときだけ動く）。`BoardScene` が持つ。 */
export class BurrowArrival {
  /** 湧いて出る動きが動いていない状態で作る。 */
  constructor() {
    /** @type {number|null} 湧いて出る動きの時計（ms。null は動いていない） */
    this.clock = null;
  }

  /**
   * ターンの始まりに呼ぶ。穴掘りの待機の数（`game.enemy.burrow.waiting`）が 1 以上なら時計を 0 から始める。それ以外は止める。
   * 中断からの再開でも TURN の表示で呼ばれるので、再開でもう一度流れる。
   * @param {number} count 待機の数（穴掘りを持たない敵・待機がないときは 0）
   * @returns {void}
   */
  start(count) {
    this.clock = count >= 1 ? 0 : null;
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
   * 穴掘りの湧いて出る見た目を返す（状態は変えない）。数の引き算・足し算はしない。
   * 数が 0 のときは何も描かないので null。フェーズの始まりをまだ出していない間（`pending`）は見えない。
   * 時計が動いていて入る時間より前なら、右から入るずれで描き穴はまだない。着いた後は穴が `burrowHoleFadeMs` で現れる。
   * 現れ終わった後・動いていないときは null（家に止まって穴あり）。
   * @param {number} count 待機の数（`game.enemy.burrow?.waiting ?? 0`）
   * @param {boolean} pending フェーズの始まりをまだ出していないか
   * @returns {BurrowArrivalLook|null} 見た目（null は、数が 0 のとき何も描かない場合と、見えて・ずれなし・穴は濃さ 1 の場合）
   */
  look(count, pending) {
    if (count < 1) return null;
    if (pending) return { dx: 0, holeAlpha: 0, visible: false };
    if (this.clock === null) return null;
    const arrive = BATTLE_ANIM.burrowArriveMs;
    if (this.clock < arrive) {
      const e = easeOutCubic(clamp01(this.clock / arrive));
      return { dx: BATTLE_ANIM.burrowArriveDx * (1 - e), holeAlpha: 0, visible: true };
    }
    const fade = BATTLE_ANIM.burrowHoleFadeMs;
    if (this.clock < arrive + fade) {
      return { dx: 0, holeAlpha: clamp01((this.clock - arrive) / fade), visible: true };
    }
    return null;
  }
}
