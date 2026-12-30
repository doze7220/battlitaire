/**
 * 段取りの間に陣地で待つ自軍の兵（名簿と、全員の見た目の入れ物）を持ち、弾けた玉から兵を足し、時計から見た目を書き込み、種類ごとの数を答える。
 * 種類の兵の数をその場でそろえ（精鋭は消える）、自動兵士（印つき）を家に現し、残り火で燃える兵（数に入れない）を足し、自動兵士の数・行き先が変わった兵と付け替えで替わった兵の番号・待っている精鋭を答える。陣地の石像を置き・解かし・絵を消し、石像の数を答える（石像の値は読むだけ）。
 * 描画も状態の変更（ルール層）もしない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { burnAppearTroops, burnLandingTroops, clearEliteTroops, createTroopRoster, landTroops, markEliteTroops, OWN_KINDS, removeTroops, spawnTroops } from './troopRoster.js';
import { placeStoneTroops, STONE_KINDS } from './stoneShow.js';
import { setTroopEnd } from './troopMotion.js';
import { TroopSwarm } from './troopSwarm.js';

/**
 * 段取りの間に待っている自軍の兵の、種類ごとの数。
 * @typedef {Object} CampCounts
 * @property {number} attack 攻撃の兵の数
 * @property {number} defense 防御の兵の数
 * @property {number} heal 修理の兵の数
 */

/**
 * 段取りの間に待っている自軍の兵の、種類ごとの番号の並び（昇順）。
 * @typedef {Object} CampIndexes
 * @property {number[]} attack 攻撃の兵の番号
 * @property {number[]} defense 防御の兵の番号
 * @property {number[]} heal 修理の兵の番号
 */

/**
 * 段取りの間の自軍の兵。名簿を1つと、見た目の入れ物を持つ。
 */
export class CampTroops {
  /**
   * 石像の値があれば、陣地の家 0〜に石像を置き（`placeStoneTroops`。状態が `'stone'`・`'thawed'` のどちらでも置く）、
   * 生きた兵の家の下駄を石像の人数にする。石像の人数・精鋭・ポイントは `stoneView`（`game.stoneTroops()`）の値を読むだけで、数え直さない。
   * 石像を置くのはこのコンストラクタの1回だけ（`placeStoneTroops` は同じ名簿に2回呼ぶと石像が重なる。置き直すときは新しい `CampTroops` を作る）。
   * @param {import('../view/layout.js').TroopLayout} troopLayout 兵の陣地の配置（`layout.battle.troops`）
   * @param {import('../rules/enemyStone.js').StoneView|null} [stoneView] 石像の値（省く・null は石像なし）
   */
  constructor(troopLayout, stoneView = null) {
    /** @type {import('./troopRoster.js').TroopRoster} 兵の名簿 */
    this.roster = createTroopRoster(troopLayout);
    /** @type {TroopSwarm} 全員の見た目の入れ物 */
    this.swarm = new TroopSwarm([]);
    /** @type {number} 全員が家に着く時刻（ms） */
    this.settledAt = 0;
    /** @type {boolean} 見た目を書き直す必要があるか */
    this.dirty = false;
    if (stoneView !== null) {
      placeStoneTroops(this.roster, stoneView, 0);
      this.swarm = new TroopSwarm(this.roster.units);
      this.dirty = true;
      this.sample(0);
    }
  }

  /**
   * 弾けた玉の位置から、兵を count 体、家へ跳ばせて足す。
   * 入れ物を作り直すので、作り直した直後は `visible` がすべて 0 である。
   * 呼び出し側は続けて今の時計で `sample` を呼ぶこと。
   * @param {string} kind 兵の種類（'attack' | 'defense' | 'heal'）
   * @param {number} count 足す数（0 以下なら何もしない）
   * @param {number} x 飛び出す位置の x
   * @param {number} y 飛び出す位置の y
   * @param {number} t 兵が飛び出し始める時刻（ms）
   * @param {number} [elites] 足す count 体のうち、後ろの何体を精鋭にするか（省くと 0）
   * @param {number} [points] 精鋭1体のポイント（省くと 1）
   * @param {string|null} [hero] 姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値）（省くと null。null でなければ、足す最後の1体が英雄の印・強さの数字（`points`）を持つ）
   * @param {boolean} [converted] 行き先が変わった兵・束の付け替えで元のゲージから替わった兵か（精鋭の印と一緒に付くことがある。省くと false。真なら足す全員に印 `converted` が付く）
   * @returns {number} 全員が家に着く時刻（ms。count が 0 以下なら t）
   */
  land(kind, count, x, y, t, elites = 0, points = 1, hero = null, converted = false) {
    if (count <= 0) return t;
    const end = landTroops(this.roster, kind, count, x, y, t, BATTLE_ANIM.landMs, elites, points, hero, converted);
    this.swarm = new TroopSwarm(this.roster.units);
    this.settledAt = Math.max(this.settledAt, end);
    this.dirty = true;
    return end;
  }

  /**
   * 自動兵士を count 体、陣地の家にその場で濃くなって現す（印を付ける。家の番号はその種類のすでにいる兵の続き）。
   * 入れ物を作り直し、今の時計で見た目を書き込む。
   * 濃くなる時間は `autoTroopAppearMs`。
   * @param {string} kind 兵の種類（'attack' | 'defense' | 'heal'）
   * @param {number} count 足す数（0 以下なら何もしない）
   * @param {number} clock 現れ始める時刻（ms。今の時計の値）
   * @returns {number} 全員が現れきる時刻（ms。count が 0 以下なら clock）
   */
  appear(kind, count, clock) {
    if (count <= 0) return clock;
    const ms = BATTLE_ANIM.autoTroopAppearMs;
    spawnTroops(this.roster, kind, count, clock, ms, true);
    this.swarm = new TroopSwarm(this.roster.units);
    this.dirty = true;
    this.settledAt = Math.max(this.settledAt, clock + ms);
    this.sample(clock);
    return clock + ms;
  }

  /**
   * 放った兵のうち残り火で燃える兵を、弾けた玉の位置から炎の家へ跳ばせて足す（`burnLandingTroops`。`counts`・`eliteUnits`・`autoCounts` には数えない）。
   * `land` と同じく、呼び出し側は続けて今の時計で `sample` を呼ぶこと。
   * @param {string} kind 兵の種類（'attack' | 'defense' | 'heal'）
   * @param {readonly number[]} slots 炎の番号（燃える人数分。前から）
   * @param {number} x 飛び出す位置の x
   * @param {number} y 飛び出す位置の y
   * @param {number} t 兵が飛び出し始める時刻（ms）
   * @param {number} [elites] 後ろの何体を精鋭にするか（省くと 0）
   * @param {number} [points] 精鋭1体のポイント（省くと 1）
   * @param {string|null} [hero] 姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値）（省くと null）
   * @param {boolean} [converted] 行き先が変わった兵・束の付け替えで元のゲージから替わった兵か（省くと false。真なら全員に印 `converted` が付く）
   * @returns {number[]} 兵ごとの消える時刻（ms。slots と同じ順）
   */
  burn(kind, slots, x, y, t, elites = 0, points = 1, hero = null, converted = false) {
    const ends = burnLandingTroops(this.roster, kind, slots, x, y, t, BATTLE_ANIM.landMs, BATTLE_ANIM.emberBurnMs, elites, points, hero, converted);
    this.swarm = new TroopSwarm(this.roster.units);
    this.settledAt = Math.max(this.settledAt, ...ends);
    this.dirty = true;
    return ends;
  }

  /**
   * 残り火で燃える自動兵士を、炎の家にその場で現して足し（`burnAppearTroops`。数には入れない）、今の時計で見た目を書き込む。
   * @param {string} kind 兵の種類（'attack' | 'defense' | 'heal'）
   * @param {readonly number[]} slots 炎の番号（燃える人数分。1 つ以上）
   * @param {number} clock 現れ始める時刻（ms。今の時計の値）
   * @returns {{endAt: number, x: number, y: number}} 消える時刻と、「−N」の印を出す位置
   */
  burnAppear(kind, slots, clock) {
    const out = burnAppearTroops(this.roster, kind, slots, clock, BATTLE_ANIM.autoTroopAppearMs, BATTLE_ANIM.emberBurnMs);
    this.swarm = new TroopSwarm(this.roster.units);
    this.dirty = true;
    this.settledAt = Math.max(this.settledAt, out.endAt);
    this.sample(clock);
    return out;
  }

  /**
   * 種類の兵の数を、玉を飛ばさずその場で count 体にそろえる（足りなければ家にすぐ現し、多ければ番号の大きい方から消す）。
   * まずその種類の精鋭の印と英雄の印を消し（すべてふつうの兵になる）、それから数をそろえる。
   * 変えたとき（精鋭を消したときを含む）は入れ物を作り直し、今の時計で見た目を書き込む。
   * DEBUG タブ用。
   * @param {string} kind 兵の種類（'attack' | 'defense' | 'heal'）
   * @param {number} count そろえる数（0 以上の整数）
   * @param {number} clock 時計の値（ms）
   * @returns {void}
   */
  setCount(kind, count, clock) {
    const cleared = clearEliteTroops(this.roster, kind);
    const now = (this.roster.ranked[kind] ?? []).length;
    if (count === now && !cleared) return;
    if (count > now) spawnTroops(this.roster, kind, count - now, clock, 0);
    else if (count < now) removeTroops(this.roster, kind, now - count);
    this.swarm = new TroopSwarm(this.roster.units);
    this.dirty = true;
    this.settledAt = Math.max(this.settledAt, clock);
    this.sample(clock);
  }

  /**
   * 石像が解ける見せ方。石像の兵を `stoneThawMs` かけて消える終わり方（`vanish`）にし、同じ家（番号 0〜）に生きた兵を同じ時間で濃くなって現す。
   * 生きた兵は石像の並びのとおり（ふつうの兵 `plain` 体 → 精鋭 `elites` の並び）に、精鋭の印とポイントを付ける。家の下駄は 0 に戻す。
   * 人数・精鋭・ポイントは `stoneView`（`game.stoneTroops()`）の値を読むだけで、数え直さない。
   * 入れ物を作り直し、今の時計で見た目を書き込む。人数の表示の数え上げは呼び出し側（`ReleaseShow`）が `stoneView` の `points`・`extra` で行う。
   * @param {import('../rules/enemyStone.js').StoneView} stoneView 解ける石像の値（`game.stoneTroops()`。状態は見ない）
   * @param {number} clock 解け始める時刻（ms。今の時計の値）
   * @returns {number} 解け終わる時刻（ms。石像がなければ clock）
   */
  thaw(stoneView, clock) {
    const ms = BATTLE_ANIM.stoneThawMs;
    let changed = false;
    for (const gauge of Object.keys(STONE_KINDS)) {
      const troop = stoneView.troops[gauge];
      if (troop === undefined) continue;
      for (const unit of this.roster.ranked[STONE_KINDS[gauge]] ?? []) {
        if (unit.end === null) {
          setTroopEnd(unit, 'vanish', clock + ms, 0);
          changed = true;
        }
      }
      this.roster.homeBase[gauge] = 0;
      const count = troop.plain + troop.count;
      if (count <= 0) continue;
      const first = (this.roster.ranked[gauge] ?? []).length;
      spawnTroops(this.roster, gauge, count, clock, ms);
      markEliteTroops(this.roster, gauge, troop.elites.map((points, j) => ({ index: first + troop.plain + j, points })));
      changed = true;
    }
    if (!changed) return clock;
    this.swarm = new TroopSwarm(this.roster.units);
    this.dirty = true;
    this.settledAt = Math.max(this.settledAt, clock + ms);
    this.sample(clock);
    return clock + ms;
  }

  /**
   * 陣地の石像の絵をすべて消し、家の下駄を 0 に戻す（石像の兵だけ。生きた兵は動かさない）。石像がなければ何もしない。
   * 入れ物を作り直し、今の時計で見た目を書き込む。
   * @param {number} clock 時計の値（ms）
   * @returns {void}
   */
  dropStones(clock) {
    const kinds = Object.values(STONE_KINDS);
    const hasHomeBase = Object.keys(STONE_KINDS).some((gauge) => this.roster.homeBase[gauge] !== undefined);
    const hasStone = this.roster.units.some((unit) => kinds.includes(unit.kind));
    if (!hasHomeBase && !hasStone) return;
    this.roster.units = this.roster.units.filter((unit) => !kinds.includes(unit.kind));
    for (const kind of kinds) delete this.roster.ranked[kind];
    for (const gauge of Object.keys(STONE_KINDS)) delete this.roster.homeBase[gauge];
    this.swarm = new TroopSwarm(this.roster.units);
    this.dirty = true;
    this.settledAt = Math.max(this.settledAt, clock);
    this.sample(clock);
  }

  /**
   * 時計の値でまだ終わっていない石像の数を、ゲージごとに答える（解ける見せ方の途中で減る）。人数の表示の「石N」に使う。
   * @param {number} clock 時計の値（ms）
   * @returns {CampCounts}
   */
  stoneCounts(clock) {
    const out = { attack: 0, defense: 0, heal: 0 };
    for (const gauge of Object.keys(STONE_KINDS)) {
      for (const unit of this.roster.ranked[STONE_KINDS[gauge]] ?? []) {
        if (unit.end === null || clock < unit.end.time) out[gauge]++;
      }
    }
    return out;
  }

  /**
   * 時計の値で見た目を書き込む。全員が家に着いた後は呼吸の伸び縮みだけを書く。
   * @param {number} clock 時計の値（ms）
   * @returns {void}
   */
  sample(clock) {
    if (!this.dirty) {
      this.swarm.breathe(clock);
      return;
    }
    this.swarm.sample(clock);
    if (clock >= this.settledAt) this.dirty = false;
  }

  /**
   * 描画に渡す全員の見た目（毎回同じ入れ物。読むだけ）。
   * @returns {import('./troopSwarm.js').TroopSwarmLook}
   */
  look() {
    return this.swarm;
  }

  /**
   * 待っている兵の種類ごとの数。家の番号は 0 から数−1。
   * @returns {CampCounts}
   */
  counts() {
    const out = { attack: 0, defense: 0, heal: 0 };
    for (const kind of OWN_KINDS) out[kind] = (this.roster.ranked[kind] ?? []).length;
    return out;
  }

  /**
   * 待っている兵のうち、自動兵士の印のある兵の種類ごとの数。
   * @returns {CampCounts}
   */
  autoCounts() {
    const out = { attack: 0, defense: 0, heal: 0 };
    for (const kind of OWN_KINDS) {
      for (const unit of this.roster.ranked[kind] ?? []) {
        if (unit.auto) out[kind]++;
      }
    }
    return out;
  }

  /**
   * 待っている兵のうち、行き先が変わった兵・束の付け替えで元のゲージから替わった兵（印 `converted`。精鋭の印と一緒に付くことがある）の番号（種類ごと。番号の昇順）。
   * 変わった兵は放つたびにほかの兵の間に入り、続きの番号とは限らないので、数ではなく番号の並びで攻防の時間割へ引き継ぐ。
   * @returns {CampIndexes}
   */
  convertedIndexes() {
    const out = { attack: [], defense: [], heal: [] };
    for (const kind of OWN_KINDS) {
      for (const unit of this.roster.ranked[kind] ?? []) {
        if (unit.converted) out[kind].push(unit.index);
      }
      out[kind].sort((a, b) => a - b);
    }
    return out;
  }

  /**
   * 待っている兵のうち、精鋭の番号と1体のポイント（種類ごと。番号の昇順）。
   * 攻防の時間割へ引き継ぐ（`waitingElites`）。英雄は `hero`（姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値）。英雄でなければ null）を持つ。
   * @returns {{attack: Array<{index: number, points: number, hero: string|null}>, defense: Array<{index: number, points: number, hero: string|null}>, heal: Array<{index: number, points: number, hero: string|null}>}}
   */
  eliteUnits() {
    const out = { attack: [], defense: [], heal: [] };
    for (const kind of OWN_KINDS) {
      for (const unit of this.roster.ranked[kind] ?? []) {
        if (unit.elite) out[kind].push({ index: unit.index, points: unit.points, hero: unit.hero });
      }
      out[kind].sort((a, b) => a.index - b.index);
    }
    return out;
  }
}
