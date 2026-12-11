/**
 * 魅了の放つ演出の管理（札を止めて待ち、時計を進め、玉の記録から見た目・連鎖のきっかけ・待つ弾を出してよいかを答える）。
 * 時刻の式は `orbTrack.js`・`allSuitsTrack.js` の記録をそのまま使い、ここでは足さない。描画せず、ゲームの状態に触れない。
 */

import { createReleaseOrbs, sampleReleaseOrbs } from './orbTrack.js';
import { createAllSuitsTrack, sampleAllSuits } from './allSuitsTrack.js';

/**
 * 魅了の演出の描画用の見た目の値。
 * @typedef {Object} CharmLook
 * @property {import('./orbTrack.js').OrbCardLook[]} cards 玉に変わる前の札（`ReleaseLook` と同じ形）
 * @property {import('./orbTrack.js').OrbLook[]} orbs 飛ぶ弾（玉）
 * @property {import('./orbTrack.js').FormulaLook[]} formulas 式
 * @property {import('./allSuitsTrack.js').AllSuitsLabelLook[]} labels 4スートそろいの文字
 * @property {boolean} intentHidden 予告の札を隠すか（待ち・動きの間は真）
 * @property {Object<string, boolean>} idleReady 待つ側のゲージごとに、そのゲージへ飛ぶ玉が弾け終わって待つ弾を描いてよいか（そのゲージへの玉がなければ真）
 */

/**
 * 魅了の放つ演出の管理。`hold` で札を止めて待ち、`start` で時計を進め始め、`update` で時計を進める。
 */
export class CharmShow {
  /** 時計を 0 にし、記録を持たず、止まった状態で作る。 */
  constructor() {
    /** @type {number} 演出の時計（ms） */
    this.clock = 0;
    /** @type {number} 直前の `update` の前の時計（ms） */
    this.prevClock = 0;
    /** @type {import('./orbTrack.js').ReleaseOrbs|null} 区切りの玉の記録 */
    this.orbs = null;
    /** @type {import('./allSuitsTrack.js').AllSuitsTrack|null} 4スートそろいの記録 */
    this.allSuits = null;
    /** @type {{time: number, ordinal: number}[]} 連鎖のきっかけ（時刻の昇順） */
    this.chainCues = [];
    /** @type {string[]} 待つ側のゲージの並び（`geometry.idleGauges`） */
    this.idleGauges = [];
    /** @type {number} 演出が終わる時刻（ms） */
    this.endTime = 0;
    /** @type {boolean} 札を止めて待っているか（時計はまだ進めない） */
    this.pending = false;
    /** @type {boolean} 時計が動いているか */
    this.running = false;
  }

  /**
   * 魅了で放った結果の札を止めて待つ。玉の記録（区切りと英雄の玉。`release.sequence` の順）は時計 0 で作り、`start` まで時計を進めない（札は元の矩形のまま描かれる）。
   * 前の演出が残っていれば捨てて作り直す。
   * 4スートそろいの基準の時刻は `ReleaseShow.start` と同じく最後の玉（区切りか英雄）の記録の `flyStart`（`release.allSuits` が null なら作らない）。
   * @param {import('../rules/planningResults.js').ReleaseResult} release 魅了で放った結果（`NextPhaseResult.charm.release`）
   * @param {import('../view/charmLayout.js').CharmGeometry} geometry 魅了の放つ演出の配置（シーンが `charmGeometry` で求めて渡す）
   * @returns {void}
   */
  hold(release, geometry) {
    this.clock = 0;
    this.prevClock = 0;
    const orbs = createReleaseOrbs(release, geometry, 0);
    this.orbs = orbs;
    this.chainCues = orbs.chainTimes.map((time, i) => ({ time, ordinal: i + 1 }));
    let end = orbs.endTime;
    this.allSuits = null;
    if (release.allSuits !== null && release.allSuits !== undefined && orbs.segments.length > 0) {
      const base = orbs.segments[orbs.segments.length - 1].flyStart;
      this.allSuits = createAllSuitsTrack(release.allSuits, geometry, base);
      end = Math.max(end, this.allSuits.endTime);
    }
    this.endTime = end;
    this.idleGauges = [...geometry.idleGauges];
    this.pending = true;
    this.running = false;
  }

  /**
   * 時計を進め始める（待ちから動きへ）。待っていなければ何もしない。
   * @returns {void}
   */
  start() {
    if (!this.pending) return;
    this.pending = false;
    this.running = true;
  }

  /**
   * 時計を進める。動いていなければ何もしない。終わる時刻に着いたら演出を片づける（以後 `look` は null）。
   * @param {number} ms 進める時間（ms。エンジンの `dt`）
   * @returns {void}
   */
  update(ms) {
    if (!this.running) return;
    this.chainCues = this.chainCues.filter((c) => c.time > this.clock);
    this.prevClock = this.clock;
    this.clock += ms;
    if (this.clock >= this.endTime) {
      this.running = false;
      this.orbs = null;
      this.allSuits = null;
    }
  }

  /**
   * 演出を止める（記録を捨て、待ち・動きを止める）。DEBUG で敵・ステージが入れ替わったとき、魅了の演出の途中で段階の管理が止まらないよう呼ぶ。
   * 以後 `look` は null、`isPending`・`isRunning` は偽になる。演出が残っていなくても呼んでよい（何も起きない）。
   * @returns {void}
   */
  stop() {
    this.orbs = null;
    this.allSuits = null;
    this.chainCues = [];
    this.idleGauges = [];
    this.endTime = 0;
    this.clock = 0;
    this.prevClock = 0;
    this.pending = false;
    this.running = false;
  }

  /**
   * 札を止めて待っているか。
   * @returns {boolean}
   */
  isPending() {
    return this.pending;
  }

  /**
   * 時計が動いているか。
   * @returns {boolean}
   */
  isRunning() {
    return this.running;
  }

  /**
   * 直前の `update` の間に玉に変わった札の、何枚目かを時刻の順に返す（`ReleaseShow` と同じ）。
   * @returns {number[]} 何枚目か（1 始まり）の配列
   */
  chainCuesInLastUpdate() {
    return this.chainCues
      .filter((c) => c.time > this.prevClock && c.time <= this.clock)
      .map((c) => c.ordinal);
  }

  /**
   * 描画用の見た目の値を作る。状態は変えない。待っていない・動いていない（`hold` されていない・終わった）ときは null（待つ弾は呼ぶ側が常に描く）。
   * `idleReady` は待つ側のゲージごとに、そのゲージへ飛ぶ玉（区切りの玉・4スートそろいの玉。記録の `gauge` で見分ける）の弾け終わる時刻 `burstEnd` がすべて過ぎていれば真（記録の値を比べるだけ）。
   * 待つ側の玉の判定は、英雄の玉も含めて玉の記録の `gauge` で見分ける（英雄の玉は英雄のゲージ＝剣へ飛ぶ）。
   * @returns {CharmLook|null}
   */
  look() {
    if (this.orbs === null || (!this.pending && !this.running)) return null;
    const out = { cards: [], orbs: [], formulas: [], labels: [] };
    sampleReleaseOrbs(this.orbs, this.clock, out);
    if (this.allSuits !== null) sampleAllSuits(this.allSuits, this.clock, out);
    /** @type {Object<string, boolean>} */
    const idleReady = {};
    for (const gauge of this.idleGauges) {
      const ends = this.orbs.segments.filter((s) => s.gauge === gauge).map((s) => s.burstEnd);
      if (this.allSuits !== null) {
        for (const o of this.allSuits.orbs) if (o.gauge === gauge) ends.push(o.burstEnd);
      }
      idleReady[gauge] = ends.every((t) => this.clock >= t);
    }
    return {
      cards: out.cards,
      orbs: out.orbs,
      formulas: out.formulas,
      labels: out.labels,
      intentHidden: true,
      idleReady,
    };
  }
}
