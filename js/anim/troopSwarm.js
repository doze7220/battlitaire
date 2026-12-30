/**
 * 兵全員の見た目（位置・大きさ・傾き・伸び縮み・濃さ・見えるか・描く順）を、時計から型付き配列の入れ物へ書き込んで持つ。
 * 群れの体へのための姿勢の重ねも書く。名簿は読むだけで、書き換えない。描画はこの入れ物を読むだけ。
 */

import { sampleTroop } from './troopMotion.js';
import { breathScale } from './troopBreath.js';

/**
 * 描画に渡す全員の見た目（読むだけ）。
 * @typedef {Object} TroopSwarmLook
 * @property {number} count 兵の数
 * @property {string[]} kinds 兵ごとの種類（名簿の順）
 * @property {Int32Array} order 描く順の添字（奥から）
 * @property {Uint8Array} visible 見えるか（1／0）
 * @property {Float64Array} sortY 描く順に使う地面の上の y（持ち上がり・跳ね・落ちを含まない）
 * @property {Float64Array} homeY 家の足元の y（作るときに名簿から1回だけ書く。下の帯の子を絵の手前に描くかの判定に使う）
 * @property {Float64Array} x 足元の x
 * @property {Float64Array} footY 足元の y（跳ね・落ちを含む）
 * @property {Float64Array} tilt 傾き（rad）
 * @property {Float64Array} alpha 濃さ（0〜1）
 * @property {Float64Array} size 兵ごとの描く大きさ（0 なら配置の大きさ）
 * @property {Float64Array} scaleX 横の伸び縮み（1 で元の大きさ）
 * @property {Float64Array} scaleY 縦の伸び縮み（1 で元の大きさ）
 * @property {Uint8Array} idle 家で待っているか（1／0）
 * @property {Uint8Array} wounded 傷ついた姿か（1／0）
 * @property {Uint8Array} auto 自動兵士か（1／0。作るときに名簿から書く。見た目の色だけに使う）
 * @property {Uint8Array} elite 精鋭か（1／0。作るときに名簿から書く。見た目の色だけに使う）
 * @property {Uint8Array} converted 放った後に行き先・元のゲージが替わった兵か（1／0。作るときに名簿から書く。見た目の絵だけに使う）
 * @property {Uint8Array} bowman 金貨が換わった弓兵の兵か（1／0。作るときに名簿から書く。見た目の絵だけに使う）
 * @property {(string|null)[]} hero 兵ごとの英雄の姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値。英雄でなければ null。作るときに名簿から書く。絵と強さの数字だけに使う）
 * @property {Int32Array} heroPower 兵ごとの強さの数字に出す値（英雄でなければ 0。作るときに名簿から書く）
 */

/**
 * 兵全員の見た目の入れ物。入れ物は作るときに1回だけ用意し、`sample` で書き換える。
 */
export class TroopSwarm {
  /**
   * @param {import('./troopMotion.js').TroopUnit[]} units 名簿の兵（作った順）
   */
  constructor(units) {
    const n = units.length;
    /** @type {import('./troopMotion.js').TroopUnit[]} */
    this.units = units;
    /** @type {number} 兵の数 */
    this.count = n;
    /** @type {string[]} 兵ごとの種類 */
    this.kinds = units.map((u) => u.kind);
    /** @type {Float64Array} 足元の x */
    this.x = new Float64Array(n);
    /** @type {Float64Array} 足元の y */
    this.footY = new Float64Array(n);
    /** @type {Float64Array} 傾き */
    this.tilt = new Float64Array(n);
    /** @type {Float64Array} 濃さ */
    this.alpha = new Float64Array(n);
    /** @type {Float64Array} 兵ごとの描く大きさ（0 なら配置の大きさ。作るときだけ書く） */
    this.size = new Float64Array(n);
    /** @type {Float64Array} 家の足元の y（作るときだけ書く） */
    this.homeY = new Float64Array(n);
    /** @type {Float64Array} 描く順に使う地面の上の y */
    this.sortY = new Float64Array(n);
    /** @type {Uint8Array} 見えるか */
    this.visible = new Uint8Array(n);
    /** @type {Int32Array} 描く順の添字 */
    this.order = new Int32Array(n);
    /** @type {Float64Array} 横の伸び縮み */
    this.scaleX = new Float64Array(n).fill(1);
    /** @type {Float64Array} 縦の伸び縮み */
    this.scaleY = new Float64Array(n).fill(1);
    /** @type {Uint8Array} 家で待っているか */
    this.idle = new Uint8Array(n);
    /** @type {Uint8Array} 傷ついた姿か */
    this.wounded = new Uint8Array(n);
    /** @type {Uint8Array} 自動兵士か（作るときだけ書く） */
    this.auto = new Uint8Array(n);
    /** @type {Uint8Array} 精鋭か（作るときだけ書く） */
    this.elite = new Uint8Array(n);
    /** @type {Uint8Array} 行き先・元のゲージが替わった兵か（作るときだけ書く） */
    this.converted = new Uint8Array(n);
    /** @type {Uint8Array} 金貨が換わった弓兵の兵か（作るときだけ書く） */
    this.bowman = new Uint8Array(n);
    /** @type {(string|null)[]} 兵ごとの英雄の姿の識別子（作るときだけ書く） */
    this.hero = units.map((u) => u.hero);
    /** @type {Int32Array} 兵ごとの強さの数字に出す値（作るときだけ書く） */
    this.heroPower = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      this.heroPower[i] = units[i].heroPower;
      this.order[i] = i;
      this.homeY[i] = units[i].homeY;
      this.sortY[i] = units[i].homeY;
      this.size[i] = units[i].size;
      this.auto[i] = units[i].auto ? 1 : 0;
      this.elite[i] = units[i].elite ? 1 : 0;
      this.converted[i] = units[i].converted ? 1 : 0;
      this.bowman[i] = units[i].bowman ? 1 : 0;
    }
    /** @type {import('./troopMotion.js').TroopSample} sampleTroop 用の入れ物 */
    this._out = { visible: false, x: 0, footY: 0, sortY: 0, tilt: 0, alpha: 1, idle: false, wounded: false };
    /** @type {{scaleX: number, scaleY: number}} 伸び縮みの作業用の入れ物 */
    this._scale = { scaleX: 1, scaleY: 1 };
  }

  /**
   * 時計の値で全員の見た目を書き込み、`order` を `sortY` の昇順（奥から）に並べ直す。
   * 同じ `sortY` は名簿の順。
   * @param {number} clock 時計の値（ms）
   * @returns {void}
   */
  sample(clock) {
    const out = this._out;
    const units = this.units;
    const n = this.count;
    for (let i = 0; i < n; i++) {
      out.sortY = this.sortY[i];
      sampleTroop(units[i], clock, out);
      this.visible[i] = out.visible ? 1 : 0;
      this.x[i] = out.x;
      this.footY[i] = out.footY;
      this.sortY[i] = out.sortY;
      this.tilt[i] = out.tilt;
      this.alpha[i] = out.alpha;
      this.idle[i] = out.idle ? 1 : 0;
      this.wounded[i] = out.wounded ? 1 : 0;
      if (out.idle) {
        breathScale(this.kinds[i], units[i].index, clock, this._scale);
        this.scaleX[i] = this._scale.scaleX;
        this.scaleY[i] = this._scale.scaleY;
      } else {
        this.scaleX[i] = 1;
        this.scaleY[i] = 1;
      }
    }
    const order = this.order;
    const sortY = this.sortY;
    for (let i = 1; i < n; i++) {
      const cur = order[i];
      const y = sortY[cur];
      let j = i - 1;
      while (j >= 0 && (sortY[order[j]] > y || (sortY[order[j]] === y && order[j] > cur))) {
        order[j + 1] = order[j];
        j--;
      }
      order[j + 1] = cur;
    }
  }

  /**
   * 種類が `kind` で、見えていて家で待っている兵に、ための姿勢（足元を軸に後ろへ傾く・膨らむ）を重ねる。
   * `sample` が書いた待機の伸び縮みを、ための強さ（`chargeK`）で弱めてからための膨らみをかける。
   * `chargeK` が 0 より大きくないときは何も書かない。名簿は読まない（入れ物だけを書く）。`sample` の後に呼ぶ。
   * @param {string} kind 重ねる兵の種類
   * @param {import('./chargeShow.js').ChargePoseLook} charge ための姿勢（`tilt`・`scaleX`・`scaleY`）
   * @param {number} chargeK ための強さ（0〜1）
   * @returns {void}
   */
  applyChargePose(kind, charge, chargeK) {
    if (!(chargeK > 0)) return;
    const keep = 1 - chargeK;
    const n = this.count;
    for (let i = 0; i < n; i++) {
      if (this.kinds[i] !== kind || this.visible[i] !== 1 || this.idle[i] !== 1) continue;
      this.tilt[i] += charge.tilt;
      this.scaleX[i] = charge.scaleX * (1 + (this.scaleX[i] - 1) * keep);
      this.scaleY[i] = charge.scaleY * (1 + (this.scaleY[i] - 1) * keep);
    }
  }

  /**
   * 待っている兵（`idle`）の伸び縮みだけを書き直す。位置・描く順は書かない。
   * @param {number} clock 時計の値（ms）
   * @returns {void}
   */
  breathe(clock) {
    const n = this.count;
    for (let i = 0; i < n; i++) {
      if (this.idle[i] !== 1) continue;
      breathScale(this.kinds[i], this.units[i].index, clock, this._scale);
      this.scaleX[i] = this._scale.scaleX;
      this.scaleY[i] = this._scale.scaleY;
    }
  }
}
