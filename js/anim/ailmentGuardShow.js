/**
 * 責務: 攻防の外で敵の妨害（混乱・歌の魅了）を防いだときの「防いだ！」の文字の時計（待つ・始める・進める・止める）と、時計から見た目の値を答えること。
 * 時間と見た目の値は「不屈！」と同じもの（endureShow.js・BATTLE_ANIM）を使い、描画せず、ゲームの状態は読まない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { endureCallLook } from './endureShow.js';

/**
 * 「防いだ！」の文字の時計。
 * 混乱を防いだときは `start` だけを呼ぶ。歌の魅了を防いだときは `hold` で待ち、TURN の表示の後に `start` する。
 */
export class AilmentGuardShow {
  /** 待っても動いてもいない状態で作る。 */
  constructor() {
    /** @type {boolean} 文字を出す時を待っているか（時計はまだ進めない） */
    this.pending = false;
    /** @type {boolean} 時計が動いているか */
    this.running = false;
    /** @type {number} 出してからの時計（ms） */
    this.clock = 0;
  }

  /**
   * 文字を出さずに待つ（前の文字が残っていれば捨てる）。
   * @returns {void}
   */
  hold() {
    this.clock = 0;
    this.pending = true;
    this.running = false;
  }

  /**
   * 文字を出し始める（時計を 0 にする。待っていなくても呼んでよい）。
   * @returns {void}
   */
  start() {
    this.clock = 0;
    this.pending = false;
    this.running = true;
  }

  /**
   * 時計を進める（動いていなければ何もしない）。文字が消える時刻に着いたら止まる。
   * @param {number} ms 進める時間（ms。エンジンの `dt`）
   * @returns {void}
   */
  update(ms) {
    if (!this.running) return;
    this.clock += ms;
    if (this.clock >= BATTLE_ANIM.endureCallMs) this.running = false;
  }

  /**
   * 待ちも文字も捨てる（DEBUG で敵・ステージが入れ替わったとき）。何も残っていなくても呼んでよい。
   * @returns {void}
   */
  stop() {
    this.clock = 0;
    this.pending = false;
    this.running = false;
  }

  /**
   * 文字を出す時を待っているか。
   * @returns {boolean} `hold` の後、`start`・`stop` の前なら `true`
   */
  isPending() {
    return this.pending;
  }

  /**
   * 文字が出ている途中か（待っている間は含まない。含めると TURN の表示が出せず、始められなくなる）。
   * @returns {boolean} 出ている途中なら `true`
   */
  isBusy() {
    return this.running;
  }

  /**
   * 文字の見た目の値を求める（状態は変えない）。
   * @returns {import('./endureShow.js').EndureCallLook|null} 倍率と濃さ。出ていなければ null
   */
  look() {
    if (!this.running) return null;
    return endureCallLook({ start: 0 }, this.clock);
  }
}
