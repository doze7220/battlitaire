/**
 * 責務: 敵のせりふ1つの時計（待つ・始める・進める・消す）と、時計から見た目の値を答えること。盤面と攻防で共用する。
 * 時間の値は enemyLineConfig.js を使い、描画せず、ゲームの状態は読まない（どれを言うかは受け取った文のとおり）。
 */

import { ENEMY_LINE_ANIM } from './enemyLineConfig.js';

/**
 * 吹き出しの見た目の値。
 * @typedef {Object} EnemyLineLook
 * @property {string} text 言う文（改行は `\n`）
 * @property {number} alpha 濃さ（0〜1）
 * @property {number} scale 倍率
 */

/**
 * 敵のせりふの時計。入れ物は1つなので、同時に2つは出ない。
 * `hold` で待ち、出してよい時に `start` する。待っている間は時計を進めない。
 */
export class EnemyLineShow {
  /** 待っても出てもいない状態で作る。 */
  constructor() {
    /** @type {string|null} 待っているか出ている文 */
    this.line = null;
    /** @type {boolean} 時計が動いているか（偽で `line` があれば待っている） */
    this.running = false;
    /** @type {number} 出してからの時計（ms） */
    this.clock = 0;
  }

  /**
   * 文を出さずに待つ（前の文は、待っていても出ていても捨てる）。
   * @param {string} text 言う文
   * @returns {void}
   */
  hold(text) {
    this.line = text;
    this.running = false;
    this.clock = 0;
  }

  /**
   * 持っている文を出し始める（時計を 0 にする）。文がなければ何もしない。
   * @returns {void}
   */
  start() {
    if (this.line === null) return;
    this.clock = 0;
    this.running = true;
  }

  /**
   * 時計を進める（出ていなければ何もしない）。全体の時間に着いたら消える。
   * @param {number} ms 進める時間（ms）
   * @returns {void}
   */
  update(ms) {
    if (!this.running) return;
    this.clock += ms;
    if (this.clock >= ENEMY_LINE_ANIM.totalMs) this.close();
  }

  /**
   * 待ちも出ている文もすぐ消す。何もなくても呼んでよい。
   * @returns {void}
   */
  close() {
    this.line = null;
    this.running = false;
    this.clock = 0;
  }

  /**
   * 文を出す時を待っているか。
   * @returns {boolean} `hold` の後、`start`・`close` の前なら `true`
   */
  isPending() {
    return this.line !== null && !this.running;
  }

  /**
   * 文が出ている途中か（待っている間は含まない）。
   * @returns {boolean} 出ている途中なら `true`
   */
  isBusy() {
    return this.running;
  }

  /**
   * 待っているか出ている文を返す。
   * @returns {string|null} 文。どちらでもなければ null
   */
  text() {
    return this.line;
  }

  /**
   * 吹き出しの見た目の値を求める（状態は変えない）。
   * @returns {EnemyLineLook|null} 文・濃さ・倍率。出ていなければ null（待っている間も null）
   */
  look() {
    if (!this.running) return null;
    const { totalMs, popInMs, popFromScale, fadeOutMs } = ENEMY_LINE_ANIM;
    const popIn = Math.min(1, this.clock / popInMs);
    const fadeOut = Math.min(1, (totalMs - this.clock) / fadeOutMs);
    return {
      text: this.line,
      alpha: Math.min(popIn, fadeOut),
      scale: popFromScale + (1 - popFromScale) * popIn,
    };
  }
}
