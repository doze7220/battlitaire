/**
 * 責務: 盤面の動きの集まりを持ち、時計を進め、動いているか（終わったか）と直前の `update` で起きたきっかけ（燃えた札の飛び立ち）を答え、描画用の見た目の値を作る。
 * 描画はせず、ゲームの状態にもルール層にも触れない。
 */

import { cardTweenEnd, sampleCardTween } from './cardTween.js';
import { deckFlipEnd, sampleDeckFlip } from './deckFlip.js';
import { columnSettleEnd, sampleColumnSettle } from './columnSettle.js';
import { heldFireColumns, samplePlacedBurn } from './placedBurn.js';

/**
 * 飛んでいるカード1枚の描画用の値。
 * @typedef {Object} FlyingCard
 * @property {*} card 描くカード
 * @property {number} x 左上の x
 * @property {number} y 左上の y
 * @property {number} w 幅
 * @property {number} h 高さ
 */

/**
 * 山札のめくれの見え方。
 * @typedef {Object} FlipLook
 * @property {number} scaleX 横幅の比率（0〜1）
 * @property {boolean} faceUp 表を向いているか
 */

/**
 * 盤面の描画に渡す、動きの見た目の値。
 * @typedef {Object} BoardAnimView
 * @property {FlyingCard[]} flying 着いていない移動中のカード（手前に描く。並び順に重ねる）
 * @property {Set<number>} hiddenCardIds 列・控えの描画で隠すカードの ID（先が列・控えで着いていないもの）
 * @property {number[]} discardPendingIds 捨て札へ向かっていてまだ着いていない札の id
 * @property {Map<number, FlipLook>} deckFlips めくれ中の山札の番号 -> 見え方
 * @property {Map<number, number[]>} columnYs 詰め直し中の列の番号 -> 各カードの上端 y（下から順。動きがなければ空）
 * @property {import('./burnTrack.js').BurnBoardLook|null} burn 火の列に置いた札が燃える盤面の見た目（`columns` は火の列だけを持つ。燃える動きがなければ null）
 * @property {number[]} heldFires 札が飛び立つまで火を見せ続ける列の番号（なければ空）
 */

/**
 * 動きの集まりの管理。
 */
export class BoardAnimator {
  /**
   * 時計と動きを空の状態で作る。
   */
  constructor() {
    /**
     * 動きの時計（ms）。`update(dt)` の `dt` を足して進める。
     * @type {number}
     */
    this.clock = 0;
    /**
     * すべての動きが終わる時刻（ms）。
     * @type {number}
     */
    this.endTime = 0;
    /**
     * 進行中の動き。なければ null。
     * @type {import('./planningMotion.js').Motion|null}
     */
    this.motion = null;
    /**
     * 直前の `update` で、燃えた札の飛び立ちの時刻をまたいだか。
     * @type {boolean}
     */
    this.burnFlew = false;
  }

  /**
   * 動きを始める。進行中の動きは置き換える。終わりの時刻には、移動・めくれ・列の詰め直し・置いた札が燃える動きの最大を使う。
   * @param {import('./planningMotion.js').Motion} motion 始める動き
   * @returns {void}
   */
  start(motion) {
    this.clock = 0;
    this.motion = motion;
    this.burnFlew = false;
    let end = 0;
    for (const t of motion.tweens) end = Math.max(end, cardTweenEnd(t));
    for (const f of motion.flips) end = Math.max(end, deckFlipEnd(f));
    for (const c of motion.settles) end = Math.max(end, columnSettleEnd(c));
    if (motion.burn !== null) end = Math.max(end, motion.burn.endAt);
    this.endTime = end;
  }

  /**
   * 時計を進める。終わったら動きを捨てる。
   * @param {number} ms 進める時間（ms。`update(dt)` の `dt`）
   * @returns {void}
   */
  update(ms) {
    const prev = this.clock;
    this.clock += ms;
    const burn = this.motion?.burn ?? null;
    this.burnFlew = burn !== null && prev < burn.flyAt && this.clock >= burn.flyAt;
    if (this.clock >= this.endTime) this.motion = null;
  }

  /**
   * 動いている最中か。
   * @returns {boolean} 動きがあり、時計が終わりの時刻より前なら true
   */
  isBusy() {
    return this.motion !== null && this.clock < this.endTime;
  }

  /**
   * 直前の `update` で、置いた札が燃えて飛び立ったか（音のきっかけ。1回の動きにつき1回だけ真になる）。
   * @returns {boolean} 飛び立ちの時刻をまたいだら true
   */
  burnFlewInLastUpdate() {
    return this.burnFlew;
  }

  /**
   * 描画用の見た目の値を作る（状態は変えない）。列の詰め直しは、終わっていないものだけ `columnYs` に入れる。
   * @returns {BoardAnimView} 動きの見た目の値
   */
  view() {
    /** @type {BoardAnimView} */
    const v = {
      flying: [],
      hiddenCardIds: new Set(),
      discardPendingIds: [],
      deckFlips: new Map(),
      columnYs: new Map(),
      burn: null,
      heldFires: [],
    };
    const m = this.motion;
    if (m === null) return v;
    for (const t of m.tweens) {
      const s = sampleCardTween(t, this.clock);
      if (s.arrived) continue;
      v.flying.push({ card: t.card, x: s.x, y: s.y, w: s.w, h: s.h });
      if (t.dest === 'discard') v.discardPendingIds.push(t.card.id);
      else v.hiddenCardIds.add(t.card.id);
    }
    for (const f of m.flips) {
      const s = sampleDeckFlip(f, this.clock);
      if (s !== null) v.deckFlips.set(f.deckIndex, { scaleX: s.scaleX, faceUp: s.faceUp });
    }
    for (const c of m.settles) {
      const ys = sampleColumnSettle(c, this.clock);
      if (ys !== null) v.columnYs.set(c.columnIndex, ys);
    }
    if (m.burn !== null) {
      v.burn = samplePlacedBurn(m.burn, this.clock);
      v.heldFires = heldFireColumns(m.burn, this.clock);
    }
    return v;
  }
}
