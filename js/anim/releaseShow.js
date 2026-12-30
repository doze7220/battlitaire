/**
 * 放つ演出全体の管理（時計を進め、放つたびの玉の記録（4スートそろいの文字と玉を含む）と段取りの間の兵を持ち、待つ札が中央へ動き始めた時点を知らせ、連鎖のきっかけ・兵が燃え始めるきっかけ・札を止めているか・動いているか・ゲージの表示値（精鋭の上振れを含む）・待っている兵の数（自動兵士の印・行き先が変わった兵と付け替えで替わった兵の番号・精鋭を含む）・描画用の見た目の値を答え、段取りの間の兵の数をその場で合わせ、自動兵士と解ける石像を陣地に現し、残り火で燃える兵とその炎を持ち、消える兵の「−N」の印と、ターンの頭の商人の金貨の「+N」の印を出し、金貨が弓兵・罠に換わる記録を持って金貨・弓兵・罠の表示の数を答える）。
 * 消える数・解ける兵はルール層の結果（`vanished`）・状態（`stoneTroops()`）を読むだけで数え直さない。描画せず、ゲームの状態に触れない。
 */

import { ANIM_TIMING } from './animConfig.js';
import { createReleaseOrbs, sampleReleaseOrbs } from './orbTrack.js';
import { createAllSuitsTrack, sampleAllSuits } from './allSuitsTrack.js';
import { CampTroops } from './campTroops.js';
import { OWN_KINDS } from './troopRoster.js';
import { createGaugeCount, sampleGaugeCount, gaugeCountEnd } from './gaugeCount.js';
import { BATTLE_ANIM } from './battleAnimConfig.js';
import { burnSlotsOf, emberLookOf } from './emberShow.js';
import { EnlistShow } from './enlistShow.js';

/**
 * 描画用の見た目の値。
 * @typedef {Object} ReleaseLook
 * @property {import('./orbTrack.js').OrbCardLook[]} cards 列の位置に描く札（玉に変わる前の札と、中央へ動き始める前の玉にならない待つ札）
 * @property {import('./orbTrack.js').OrbLook[]} orbs 玉
 * @property {import('./orbTrack.js').FormulaLook[]} formulas 式
 * @property {import('./allSuitsTrack.js').AllSuitsLabelLook[]} labels 4スートそろいの文字
 * @property {import('./troopSwarm.js').TroopSwarmLook} troops 段取りの間の兵
 * @property {Object<string, number>} gaugeValues まだ数えていない分のあるゲージだけの表示値（人数 + 上振れ）
 * @property {Object<string, number>} extraValues まだ数えていない上振れのあるゲージだけの上振れの表示値
 * @property {{x: number, y: number, amount: number, alpha: number}[]} vanishes 消える兵の灰色の「−N」の印（`amount` は消えた人数。浮きながら薄くなる）
 * @property {{amount: number, alpha: number, rise: number}|null} coinIncome ターンの頭に常駐の英雄が足した金貨の「+N」の印（`amount` は足した量、`rise` は浮いた高さ（px）。浮きながら薄くなる。なければ null）
 * @property {import('./campTroops.js').CampCounts} stoneCounts この時計でまだ終わっていない石像の数（ゲージごと。人数の表示の「石N」）
 * @property {Object<string, {count: number, marks: {amount: number, alpha: number, rise: number}[]}>|null} goods 段取りの間に見せる、金貨が換わった物の数と「+N」の印（換わる先ごと。`view` に `enlist` を渡さなければ null）
 * @property {string[]} castleOrbPending 城へ飛ぶ効き目の玉（`gauge` が `null` で `toBundle` でない玉）のうち、まだ城に着いていない玉の英雄の識別子の並び（なければ空。城のそばの印（守り・返し）を出す時点を、印の `heroId` ごとに判断するのに使う）
 */

/**
 * 中央へ動き始めた待つ札1枚（`departuresInLastUpdate` の値。`WaitingCards.join` へそのまま渡せる）。
 * @typedef {Object} WaitingDeparture
 * @property {import('../rules/card.js').Card} card 札
 * @property {{x: number, y: number, w: number, h: number}} rect 放つ前の列での札の矩形
 * @property {import('../rules/heroes.js').JokerHero|null} hero 放った時の英雄の値
 */

/**
 * 放つ演出全体の管理。
 */
export class ReleaseShow {
  /**
   * @param {import('../view/layout.js').TroopLayout} troopLayout 兵の陣地の配置（`layout.battle.troops`）
   * @param {import('../rules/enemyStone.js').StoneView|null} [stoneView] 陣地の石像の値（`game.stoneTroops()`。省く・null は石像なし。作るときの1回だけ渡す）
   */
  constructor(troopLayout, stoneView = null) {
    /** @type {number} 放つ演出の時計（ms） */
    this.clock = 0;
    /** @type {number} 直前の `update` の前の時計（ms） */
    this.prevClock = 0;
    /** @type {import('./orbTrack.js').ReleaseOrbs[]} 動いている放つの記録 */
    this.releases = [];
    /** @type {(WaitingDeparture & {departAt: number})[]} 中央へ動き始めるのを待っている札（`releases` の記録が先に外れても失わないよう、別に持つ） */
    this.departing = [];
    /** @type {WaitingDeparture[]} 直前の `update` で動き始めた待つ札 */
    this.departed = [];
    /** @type {import('./allSuitsTrack.js').AllSuitsTrack[]} 動いている4スートそろいの記録 */
    this.allSuits = [];
    /** @type {import('./gaugeCount.js').GaugeCount[]} 区切りごとの数え上げ */
    this.counts = [];
    /** @type {import('./gaugeCount.js').GaugeCount[]} 区切りごとの上振れの数え上げ（`counts` と同じ時間） */
    this.extraCounts = [];
    /** @type {{time: number, ordinal: number}[]} 連鎖のきっかけ（時刻の昇順） */
    this.chainCues = [];
    /** @type {number[]} 残り火で兵が燃え始めるきっかけの時刻（ms。1回の放つ・ターンの始まりにつき1つまで。順は問わない） */
    this.burnCues = [];
    /** @type {CampTroops} 段取りの間の兵 */
    this.camp = new CampTroops(troopLayout, stoneView);
    /** @type {import('./emberShow.js').EmberBurn[]} 残り火で燃え終わっていない兵の炎 */
    this.burns = [];
    /** @type {{x: number, y: number, amount: number, at: number}[]} 消える兵の「−N」の印（出る位置・消えた人数・出る時刻） */
    this.vanishMarks = [];
    /** @type {{amount: number, at: number}|null} ターンの頭の金貨の「+N」の印（足した量・出る時刻。なければ null。`endTime` を延ばさない） */
    this.coinIncomeMark = null;
    /** @type {EnlistShow} 金貨が弓兵・罠に換わる記録 */
    this.enlistShow = new EnlistShow();
    /** @type {number} すべてが終わる時刻（ms） */
    this.endTime = 0;
    /** @type {{heroId: string, at: number}[]} 城へ飛ぶ効き目の玉の英雄の識別子と、城に着く時刻（ms） */
    this.castleOrbs = [];
  }

  /**
   * 同じ瞬間に放つ結果の並びを渡す。全件を同じ時計の値で記録に足すので、どの列の札も同じ瞬間に変わり始める。
   * 連鎖の音は札の一番多い列（`chainTimes` が一番長い記録。同じなら並びの先の列）の分だけを `chainCues` に入れる（同じ瞬間の音が1回分になる）。
   * 兵が燃え始めるきっかけは、全件を足した後に `addBurnCue` で1つだけ足す（複数の列を同じ瞬間に放っても1回分）。
   * 換わった数（`result.enlisted` の合計）があれば、全件を足した後に `recordExchange` へ渡す。玉を待つ分は、今足した金貨の玉の最後の1つが着く時刻に、換わる先ごとに合わせた数の「+N」を出す（表示の数が増えるのは `view` が作る）。
   * @param {Array<{result: Parameters<ReleaseShow['add']>[0], geometry: import('../view/releaseLayout.js').ReleaseGeometry}>} entries 放った結果と放つ演出の配置の組（左の列から順）
   * @param {{gauge: string, value: number, per: number}|null} [coin] 金貨のゲージの識別子・全件の操作の後の値・1つに換える量（換わった数のある結果を渡すときは必ず渡す）
   * @returns {void}
   */
  start(entries, coin = null) {
    /** @type {number[]} */
    let longest = [];
    const burnFrom = this.burns.length;
    const countFrom = this.counts.length;
    for (const { result, geometry } of entries) {
      const chainTimes = this.add(result, geometry);
      if (chainTimes.length > longest.length) longest = chainTimes;
    }
    longest.forEach((time, i) => this.chainCues.push({ time, ordinal: i + 1 }));
    this.chainCues.sort((a, b) => a.time - b.time);
    this.addBurnCue(burnFrom);
    /** @type {Object<string, number>} */
    const enlisted = {};
    for (const { result } of entries) {
      for (const [good, count] of Object.entries(result.enlisted ?? {})) enlisted[good] = (enlisted[good] ?? 0) + count;
    }
    if (Object.values(enlisted).some((count) => count > 0)) this.recordExchange(enlisted, coin, this.counts.slice(countFrom), this.clock);
    // 作り直した入れ物は visible が 0 なので、update が0回のフレームでも消えないよう今の時計で書き込む
    this.camp.sample(this.clock);
  }

  /**
   * 控えに置いた・別の英雄が控えを離れたことで、金貨が弓兵・罠に換わったのを見せる（放つ操作では呼ばない。放った分は `start` が扱う）。
   * @param {Object<string, number>} enlisted 換わった数（操作の結果の `enlisted`。合計 1 以上）
   * @param {{gauge: string, value: number, per: number}} coin 金貨のゲージの識別子・操作の後の値・1つに換える量
   * @param {number} delay 換わり始めるまでの待ち（ms。札が動き終わるまで）
   * @returns {void}
   */
  startExchange(enlisted, coin, delay) {
    this.recordExchange(enlisted, coin, this.counts.filter((c) => c.gauge === coin.gauge), this.clock + delay);
  }

  /**
   * 操作で換わった数を記録に足す（`start`・`startExchange` の内部の口）。
   * 飛んでいる金貨で換わる分は玉が着くのを待ち、残りは `from` から `enlistMs` で換わる（換わる間は `isBusy`）。「+N」は換わる先ごとに、すぐ換わる分を `from` に、玉を待つ分を最後の金貨が着く時刻に出す。
   * @param {Object<string, number>} enlisted 換わった数（換わる先ごと）
   * @param {{gauge: string, value: number, per: number}} coin 金貨のゲージの識別子・操作の後の値・1つに換える量
   * @param {import('./gaugeCount.js').GaugeCount[]} arrivals 「+N」が着くのを待つ金貨の数え上げ
   * @param {number} from 換わり始める時刻（ms）
   * @returns {void}
   */
  recordExchange(enlisted, { gauge, value, per }, arrivals, from) {
    const pending = this.counts.filter((c) => c.gauge === gauge).reduce((sum, c) => sum + c.to - sampleGaugeCount(c, this.clock), 0);
    const { now, awaited } = this.enlistShow.record(enlisted, value - pending, per);
    for (const good of Object.keys(enlisted)) {
      if (now[good] > 0) {
        this.endTime = Math.max(this.endTime, this.enlistShow.addExchange(good, now[good], from));
        this.enlistShow.addMark(good, now[good], from);
      }
      if (awaited[good] > 0) this.enlistShow.addMark(good, awaited[good], this.lastCoinArrival(arrivals, from));
    }
  }

  /**
   * 金貨の数え上げのうち、最後の玉が着く時刻（`from` より前にはしない）。
   * @param {import('./gaugeCount.js').GaugeCount[]} counts 数え上げの並び（自軍の兵のゲージは数えない）
   * @param {number} from 一番早い時刻
   * @returns {number} 時刻（ms）
   */
  lastCoinArrival(counts, from) {
    return counts.filter((c) => !OWN_KINDS.includes(c.gauge)).reduce((at, c) => Math.max(at, c.delay), from);
  }

  /**
   * `burns` の `from` 番目から後ろ（今足した分）の兵が燃え始めるきっかけを足す（`start`・`startTurn` の内部の口）。
   * 足すのは、最初の兵が燃え始める時刻（`endAt` の最小 − `emberBurnMs`）の1つだけ。今足した分がなければ何も足さない。
   * @param {number} from 足す前の `burns` の長さ
   * @returns {void}
   */
  addBurnCue(from) {
    const added = this.burns.slice(from);
    if (added.length === 0) return;
    this.burnCues.push(Math.min(...added.map((b) => b.endAt)) - BATTLE_ANIM.emberBurnMs);
  }

  /**
   * 放った結果1件を、玉の動きと兵として記録に足す（`start` の内部の口。連鎖のきっかけは足さず、時刻を返す）。
   * 待つ札（`result.waiting`）は、中央へ動き始める時刻を付けて `departing` に足す。
   * `add` が結果の `elites` を玉ごとに `addArrival(…, elites, points)` へ渡す（区切りの玉 `i` は `elites.segments[i]`、4スートそろいの玉 `j` は `elites.allSuits[j]`、ポイントはゲージごと）。
   * 石像で消えた兵は結果の `vanished`（`segments[i]`・`allSuits[j]` の `people`・`elites`）を読むだけで、数え直さない。
   * 玉に着かせる兵は放った量 `amount` から消えた人数 `people` を引き、精鋭は `elites` から消えた精鋭 `elites` を引く。玉・式・4スートそろいの文字は放った量のまま（行き先が変わって兵が増える区切りの式は `createReleaseOrbs` が作る）。
   * 区切りの分の放った量は、玉の式の量ではなく結果の区切り `segments[i].amount` を読む。区切り・4スートそろいの part に `split.pair` があれば、その番号の区切り（金貨を分けたもう片方の兵）も、2つ目の飛ぶ先 `pairTarget` に同じ時刻で着かせる（精鋭の数・消えた数・燃える炎はその番号で読む。分け方は数え直さない）。
   * 行き先が変わった玉（`converted` がある区切り・4スートそろいの part）は、先のゲージの陣地へ `converted.amount` 体のふつうの兵（印 `converted`）を着かせる（`arrive`）。
   * 印 `converted`（行き先が変わった兵・束の付け替えで元のゲージから替わった兵。精鋭の印と一緒に付くことがある）は、玉の `turned` が真のときも着く兵と燃える兵に付ける。
   * 消えた分が 1 以上なら、玉の着く位置に灰色の「−N」の印を出す（`vanishMarkMs`）。`vanished` が `null`・省略なら今と同じ。
   * 残り火で燃えた放つ（`result.embersLeft` がある）では、消えた分を炎の家へ跳んで消える兵として足し（`addBurn`）、「−N」は兵が着く時刻（着く時刻 + `landMs`）に出す。炎の番号は `burnSlotsOf`。
   * 玉は結果の `sequence`（放った札の順の区切り・英雄・効き目）の順で、`seg.part.type` で分ける。区切りは `seg.part.index` の番号で `elites`・`vanished` を読み、
   * 英雄は `result.heroes[seg.part.index]` を読んで、消えていれば `lost = { people: 1, elites: 1 }`、着く兵は精鋭1体・ポイントは英雄の強さ・英雄の印（`hero`＝放った時の姿の `formId`。燃える兵も同じ）を付ける。英雄の強さ・消えたかは結果の `heroes` を読むだけで、数え直さない。
   * 兵を出さない効き目の玉（`seg.part.type === 'effect'`）は兵を着かせない。ただし本人の金貨が兵になった玉・追加の兵の玉（`seg.mintSegment` が null でない）は、区切りの玉と同じ道（`arriveSegment`）でその区切りの量の兵を着かせる（精鋭の数・消えた数・燃える炎・行き先の変更は `mintSegment` の番号で読む。金貨としては足さない）。兵にならない金貨を持つ玉（`seg.mint` が null でない）は、着く時刻から `addArrival` で `seg.gauge` の表示値を `seg.mint` だけ数え上げる（量は結果を読むだけで数え直さない）。城へ飛ぶ玉（`seg.gauge === null` で `seg.toBundle` でない）の英雄の識別子と着く時刻は `castleOrbs` に持つ（`view` の `castleOrbPending` になる）。束に効く玉（`seg.toBundle`）は飛ばないので動かさない（先に放った城へ飛ぶ玉の時刻もそのまま）。
   * @param {{cards: Array<*>, sequence: Array<{type: 'segment'|'hero'|'effect', index: number, gauge: string|null}>, heroes?: Array<{heroId: string, formId: string, gauge: string, power: number, cardIndex: number, vanished: boolean}>, effects?: Array<{heroId: string, cardIndex: (number|null), gauge: string|null, toBundle?: boolean, boostedSegments?: number[], elitePercent?: number|null, mint?: number, mintSegment?: number, recruits?: number}>, segments: Array<{suit: string, gauge: string, cards: Array<*>, sum: number, bonus: number, amount: number, heroBonus?: number, reshaped?: {base: number, boost: number}, turned?: boolean, converted?: {gauge: string, points: number, amount: number}, split?: {total: number, pair: (number|null)}}>, allSuits: ({amount: number, parts: Array<{suit: string, gauge: string, amount?: number, split?: {total: number, pair: (number|null)}, turned?: boolean, converted?: {gauge: string, points: number, amount: number}}>}|null), elites?: *, vanished?: ({segments: Array<{people: number, elites: number}>, allSuits: Array<{people: number, elites: number}>}|null), embersLeft?: (Object<string, number>|null), waiting?: Array<{cardIndex: number, hero: import('../rules/heroes.js').JokerHero|null}>, enlisted?: import('../rules/coinExchange.js').GoodsCounts}} result 放った結果（`ReleaseResult`）
   * @param {import('../view/releaseLayout.js').ReleaseGeometry} geometry 放つ演出の配置
   * @returns {number[]} 札が玉に変わる時刻（昇順。`ReleaseOrbs.chainTimes`）
   */
  add(result, geometry) {
    const orbs = createReleaseOrbs(result, geometry, this.clock);
    this.releases.push(orbs);
    for (const { card, rect, hero, departAt } of orbs.cards) {
      if (departAt !== null) this.departing.push({ card, rect, hero, departAt });
    }
    let end = Math.max(this.endTime, orbs.endTime);
    const elites = result.elites ?? null;
    const vanished = result.vanished ?? null;
    const burnSlots = burnSlotsOf(result);
    /** 燃える玉1つ分の値（燃えた放つでなければ null）。精鋭のポイントは燃える持ち場（行き先が変わる前）の値。 */
    const burnOf = (orbBurn) => (orbBurn === null ? null : { ...orbBurn, points: elites === null ? 1 : elites.points[orbBurn.gauge] ?? 1, hero: null });
    /** 区切り `i` の分の兵を、玉 `orb`（`amount` はその区切りの量）の飛ぶ先へ着かせる。 */
    const landSegment = (orb, i) => {
      const lost = vanished === null ? null : vanished.segments[i] ?? null;
      const n = elites === null ? 0 : elites.segments[i] ?? 0;
      const points = elites === null ? 1 : elites.points[orb.gauge] ?? 1;
      end = Math.max(end, this.arrive(orb, n, points, lost, null, burnOf(burnSlots?.segments[i] ?? null)));
    };
    /** 玉 `orb` が2つに分かれるとき、もう片方の兵の区切り（`split.pair`）の兵を2つ目の飛ぶ先へ着かせる。 */
    const landPair = (orb, split) => {
      const i = split?.pair ?? null;
      if (i === null) return;
      const { gauge, amount, turned } = result.segments[i];
      landSegment({ gauge, amount, target: orb.pairTarget, arriveAt: orb.arriveAt, turned: turned === true }, i);
    };
    /** 区切り `i` と、分けたもう片方の兵を、玉 `orb` から着かせる（区切りの玉と、`mintSegment` のある効き目の玉で共用）。 */
    const arriveSegment = (orb, i) => {
      const { amount, split } = result.segments[i];
      landSegment({ ...orb, amount }, i);
      landPair(orb, split);
    };
    orbs.segments.forEach((seg) => {
      if (seg.part.type === 'effect') {
        if (seg.gauge === null && !seg.toBundle) this.castleOrbs.push({ heroId: seg.hero.id, at: seg.arriveAt });
        if (seg.mintSegment !== null) {
          const converted = result.segments[seg.mintSegment].converted ?? null;
          arriveSegment({ ...seg, gauge: converted?.gauge ?? seg.gauge, converted }, seg.mintSegment);
        } else if (seg.mint !== null) {
          end = Math.max(end, this.addArrival(seg.gauge, seg.mint, seg.target, seg.arriveAt));
        }
        return;
      }
      if (seg.part.type === 'hero') {
        const hero = (result.heroes ?? [])[seg.part.index];
        const heroLost = hero.vanished ? { people: 1, elites: 1 } : null;
        const heroBurn = burnSlots === null ? null : { ...burnSlots.heroes[seg.part.index], points: hero.power, hero: hero.formId };
        end = Math.max(end, this.arrive(seg, 1, hero.power, heroLost, hero.formId, heroBurn));
        return;
      }
      if (seg.amount <= 0) return;
      arriveSegment(seg, seg.part.index);
    });
    if (result.allSuits !== null && result.allSuits !== undefined && orbs.segments.length > 0) {
      const base = orbs.segments[orbs.segments.length - 1].flyStart;
      const track = createAllSuitsTrack(result.allSuits, geometry, base, result.segments);
      this.allSuits.push(track);
      end = Math.max(end, track.endTime);
      track.orbs.forEach((o, j) => {
        if (o.amount <= 0) return;
        const lost = vanished === null ? null : vanished.allSuits[j] ?? null;
        const n = elites === null ? 0 : elites.allSuits[j] ?? 0;
        const points = elites === null ? 1 : elites.points[o.gauge] ?? 1;
        end = Math.max(end, this.arrive(o, n, points, lost, null, burnOf(burnSlots?.allSuits[j] ?? null)));
        landPair(o, result.allSuits.parts[j].split);
      });
    }
    this.endTime = end;
    return orbs.chainTimes;
  }

  /**
   * 玉1つ分の着く兵を記録に足す（区切りの玉・4スートそろいの玉・本人の金貨が兵になった効き目の玉で共用）。消えた分 `lost`（結果の `vanished` の1項目）を読むだけで引く。
   * 着く人数は `amount − lost.people`、精鋭は `elites − lost.elites`。着く人数が 0 なら兵・数え上げは足さない。
   * 消えた人数が 1 以上なら「−N」の印を玉の着く位置・時刻に足す。残り火で燃える（`burn` がある）ときは、兵が着く時刻（着く時刻 + `landMs`）に出し、燃える兵を `addBurn` で足す。
   * 行き先が変わった玉（`converted` が null でない）は、着く人数 `converted.amount`（消えた分を引いた後の値なので、ここでは引かない）・精鋭 0・ポイント 1 にして、印 `converted` を付ける。「−N」の印は同じく出す。
   * 玉の `turned` が真なら、着く兵と燃える兵に印 `converted` を付ける（精鋭の数・ポイントはそのまま）。
   * @param {{gauge: string, amount: number, target: {x: number, y: number}, arriveAt: number, converted?: {amount: number}|null, turned?: boolean}} orb 玉（着く先と時刻・加算先・放った量・行き先が変わった値）
   * @param {number} elites 放った量 `amount` のうち、精鋭の数（消える前）
   * @param {number} points 精鋭1体のポイント
   * @param {{people: number, elites: number}|null} lost 消えた人数と、そのうちの精鋭（なければ null）
   * @param {string|null} [hero] 英雄の玉なら姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値）（省くと null。`addArrival` へ渡す）
   * @param {{gauge: string, slots: number[], points: number, hero: (string|null)}|null} [burn] 残り火で燃えた放つの値（燃える持ち場・炎の番号・精鋭1体のポイント・英雄の姿の識別子。省く・null は燃えない消え方）
   * @returns {number} 数え上げ・兵の到着・燃える兵・印が終わる時刻
   */
  arrive(orb, elites, points, lost, hero = null, burn = null) {
    const people = lost === null ? 0 : lost.people;
    const converted = orb.converted ?? null;
    const arriving = converted === null ? orb.amount - people : converted.amount;
    let end = orb.arriveAt;
    if (arriving > 0) {
      if (converted === null) {
        const n = lost === null ? elites : elites - lost.elites;
        end = this.addArrival(orb.gauge, arriving, orb.target, orb.arriveAt, n, points, hero, orb.turned === true);
      } else {
        end = this.addArrival(orb.gauge, arriving, orb.target, orb.arriveAt, 0, 1, null, true);
      }
    }
    if (people > 0) {
      let at = orb.arriveAt;
      if (burn !== null) {
        at += BATTLE_ANIM.landMs;
        end = Math.max(end, this.addBurn(burn, orb, lost.elites));
      }
      this.vanishMarks.push({ x: orb.target.x, y: orb.target.y, amount: people, at });
      end = Math.max(end, at + BATTLE_ANIM.vanishMarkMs);
    }
    return end;
  }

  /**
   * 放った兵の燃える分を、玉の位置から炎の家へ跳ぶ兵（`camp.burn`）と、兵と一緒に消える炎の記録（`burns`）として足す（`arrive` の内部の口）。
   * @param {{gauge: string, slots: number[], points: number, hero: (string|null)}} burn 燃える持ち場・炎の番号（1 つ以上）・精鋭1体のポイント・英雄の姿の識別子
   * @param {{target: {x: number, y: number}, arriveAt: number, turned?: boolean}} orb 玉（着く先と時刻。`turned` が真なら燃える兵に印 `converted` を付ける）
   * @param {number} elites 燃える兵のうち精鋭の数
   * @returns {number} 最後の兵が消える時刻
   */
  addBurn({ gauge, slots, points, hero }, orb, elites) {
    const ends = this.camp.burn(gauge, slots, orb.target.x, orb.target.y, orb.arriveAt, elites, points, hero, orb.turned === true);
    ends.forEach((endAt, i) => this.burns.push({ gauge, slot: slots[i], endAt }));
    return Math.max(...ends);
  }

  /**
   * 玉が着いたときの兵・金貨の加算を記録に足す（区切りの玉・4スートそろいの玉・英雄本人の金貨を持つ効き目の玉で共用。兵になった金貨は自軍の兵のゲージとして受ける）。
   * 自軍の兵のゲージなら陣地へ兵を `amount` 体着かせ（後ろの `elites` 体は精鋭）、それ以外（金貨）は `coinCountMs` で数え上げる。
   * 表示の数え上げは「人数 + 上振れ」まで、上振れの数え上げは上振れまでを、同じ時間で数える。
   * @param {string} gauge 加算先のゲージ
   * @param {number} amount 加算量（人数。1 以上）
   * @param {{x: number, y: number}} target 飛ぶ先（玉の中心）
   * @param {number} arriveAt 玉が着く時刻
   * @param {number} [elites] 着く amount 体のうち、精鋭の数（省くと 0。自軍の兵のゲージだけ）
   * @param {number} [points] 精鋭1体のポイント（省くと 1）
   * @param {string|null} [hero] 姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値）（省くと null。null でなければ `camp.land` へ渡し、足す最後の1体が英雄になる）
   * @param {boolean} [converted] 行き先が変わった兵・束の付け替えで元のゲージから替わった兵か（精鋭の印と一緒に付くことがある。省くと false。真なら `camp.land` へ渡し、足す全員に印が付く。自軍の兵のゲージだけ）
   * @returns {number} 数え上げ・兵の到着が終わる時刻
   */
  addArrival(gauge, amount, target, arriveAt, elites = 0, points = 1, hero = null, converted = false) {
    let duration;
    let extra = 0;
    if (OWN_KINDS.includes(gauge)) {
      const last = this.camp.land(gauge, amount, target.x, target.y, arriveAt, elites, points, hero, converted);
      duration = last - arriveAt;
      extra = elites * (points - 1);
    } else {
      duration = ANIM_TIMING.coinCountMs;
    }
    const count = createGaugeCount({ gauge, from: 0, to: amount + extra, delay: arriveAt, duration });
    this.counts.push(count);
    if (extra > 0) this.extraCounts.push(createGaugeCount({ gauge, from: 0, to: extra, delay: arriveAt, duration }));
    return gaugeCountEnd(count);
  }

  /**
   * 時計を進める。`departAt` に着いた待つ札は、1枚につき1回だけ `departuresInLastUpdate` の答えに入る。
   * @param {number} ms 進める時間（ms。エンジンの `dt`）
   * @returns {void}
   */
  update(ms) {
    this.chainCues = this.chainCues.filter((c) => c.time > this.clock);
    this.burnCues = this.burnCues.filter((time) => time > this.clock);
    this.prevClock = this.clock;
    this.clock += ms;
    this.departed = this.departing.filter((d) => d.departAt <= this.clock).map(({ card, rect, hero }) => ({ card, rect, hero }));
    this.departing = this.departing.filter((d) => d.departAt > this.clock);
    this.camp.sample(this.clock);
    this.castleOrbs = this.castleOrbs.filter((o) => o.at > this.clock);
    this.releases = this.releases.filter((r) => r.endTime > this.clock);
    this.allSuits = this.allSuits.filter((a) => a.endTime > this.clock);
    this.counts = this.counts.filter((c) => gaugeCountEnd(c) > this.clock);
    this.extraCounts = this.extraCounts.filter((c) => gaugeCountEnd(c) > this.clock);
    this.vanishMarks = this.vanishMarks.filter((m) => m.at + BATTLE_ANIM.vanishMarkMs > this.clock);
    this.burns = this.burns.filter((b) => b.endAt > this.clock);
    if (this.coinIncomeMark !== null && this.coinIncomeMark.at + BATTLE_ANIM.coinIncomeMarkMs <= this.clock) this.coinIncomeMark = null;
    this.enlistShow.prune(this.clock);
  }

  /**
   * 直前の `update` の間に玉に変わった札の、何枚目かを時刻の順に返す。
   * @returns {number[]} 何枚目か（1 始まり）の配列
   */
  chainCuesInLastUpdate() {
    return this.chainCues
      .filter((c) => c.time > this.prevClock && c.time <= this.clock)
      .map((c) => c.ordinal);
  }

  /**
   * 直前の `update` の間に、残り火で兵が燃え始めるきっかけの時刻をまたいだか。
   * @returns {boolean} またいでいれば true
   */
  burnStartedInLastUpdate() {
    return this.burnCues.some((time) => time > this.prevClock && time <= this.clock);
  }

  /**
   * 直前の `update` で中央へ動き始めた待つ札を返す。同じ `update` から、`view` の `cards` にその札は出ない。
   * シーンは `update` のたびに読んで `WaitingCards.join` へ渡す（次の `update` で入れ替わる）。
   * @returns {WaitingDeparture[]}
   */
  departuresInLastUpdate() {
    return this.departed;
  }

  /**
   * 玉に変わっていない札が残っているか（玉にならない待つ札は数えない）。
   * @returns {boolean}
   */
  isHoldingCards() {
    return this.releases.some((r) => this.clock < r.holdUntil);
  }

  /**
   * 玉・兵・数え上げのどれかが動いているか。
   * @returns {boolean}
   */
  isBusy() {
    return this.clock < this.endTime;
  }

  /**
   * 段取りの間に待っている兵の種類ごとの数。
   * @returns {import('./campTroops.js').CampCounts}
   */
  waitingCounts() {
    return this.camp.counts();
  }

  /**
   * 段取りの間に待っている精鋭の、種類ごとの番号と1体のポイント（攻防の時間割へ引き継ぐ）。
   * @returns {{attack: Array<{index: number, points: number, hero: (string|null)}>, defense: Array<{index: number, points: number, hero: (string|null)}>, heal: Array<{index: number, points: number, hero: (string|null)}>}}
   */
  waitingElites() {
    return this.camp.eliteUnits();
  }

  /**
   * 段取りの間の兵の数を、玉を飛ばさずその場で count 体にそろえる（その種類の精鋭はなくなる）。
   * 動いている間（`isBusy()`）は呼ばないこと（判断は呼ぶ側）。
   * @param {string} kind 兵の種類（'attack' | 'defense' | 'heal'）
   * @param {number} count そろえる数（0 以上の整数）
   * @returns {void}
   */
  setCampCount(kind, count) {
    this.camp.setCount(kind, count, this.clock);
  }

  /**
   * 段取りの間に待っている兵のうち、自動兵士の印のある兵の種類ごとの数。
   * @returns {import('./campTroops.js').CampCounts}
   */
  waitingAutoCounts() {
    return this.camp.autoCounts();
  }

  /**
   * 段取りの間に待っている兵のうち、行き先が変わった兵・束の付け替えで元のゲージから替わった兵の種類ごとの番号（攻防の時間割へ引き継ぐ。見た目だけの印）。
   * @returns {import('./campTroops.js').CampIndexes}
   */
  waitingConverted() {
    return this.camp.convertedIndexes();
  }

  /**
   * ターンの始まりに、自動兵士を陣地の家にその場で濃くなって現し、人数の表示を現れる時間で 0 から数え上げる。
   * 量が 0（または `gains` にない）種類は何も足さず、`endTime` も延ばさない。
   * @param {Object<string, number>} gains 種類ごとの足す数（`game.autoTroopStart().standing`。燃えた後に立つ自動兵士の数）
   * @returns {void}
   */
  landAuto(gains) {
    let end = this.endTime;
    for (const kind of OWN_KINDS) {
      const amount = gains[kind] ?? 0;
      if (amount <= 0) continue;
      const arriveAt = this.clock;
      const last = this.camp.appear(kind, amount, arriveAt);
      const count = createGaugeCount({ gauge: kind, from: 0, to: amount, delay: arriveAt, duration: last - arriveAt });
      this.counts.push(count);
      end = Math.max(end, gaugeCountEnd(count));
    }
    this.endTime = end;
  }

  /**
   * ターンの始まりに、解ける石像（あれば）と自動兵士を陣地に現す。
   * 石像の値の状態が `'thawed'` なら、先に `camp.thaw`（石像が消え、同じ家に生きた兵が現れる）を呼び、
   * 人数の表示を解ける時間で 0 から数え上げる（ポイントは `stoneView.troops[g].points`、上振れは `extra`。精鋭の並びから求め直さない）。
   * その後に `landAuto` で自動兵士を現す（家の番号は解けた兵の続き）。石像がない・`'stone'` のときは `landAuto` と同じ。
   * 残り火で燃えた自動兵士があれば（`autoBurn.burned`）、`burnAuto` で炎の家に現して消し、燃え始める（現れきる）きっかけを `addBurnCue` で1つだけ足す（何種類燃えても1つ）。
   * 金貨の量 `coinIncome`（常駐の英雄がターンの頭に足した金貨。`Game.turnStartIncome()` の金貨のゲージの量）が 1 以上なら、今の時計で金貨の「+N」の印の記録を持つ（`view` の `coinIncome`）。印は `isBusy`・`endTime` を延ばさない（操作を止めない）。
   * ターンの頭に換わった数 `enlisted` が 1 以上の換わる先は、今の時計から `enlistMs` で金貨が換わるのを見せ（換わる間は `isBusy`）、「+N」を出す。
   * @param {Object<string, number>} gains 自動兵士の種類ごとの足す数（`game.autoTroopStart().standing`。燃えた後に立つ数）
   * @param {import('../rules/enemyStone.js').StoneView|null} [stoneView] 石像の値（`game.stoneTroops()`）
   * @param {number} [coinIncome] ターンの頭に足した金貨の量（省くと 0。0 以下なら印を出さない）
   * @param {{burned: (Object<string, number>|null), counts: (Object<string, number>|null)}|null} [autoBurn] 燃えた自動兵士の数（`game.autoTroopStart().burned`）と、燃えた後の火の数（`game.emberCounts()`）。省く・null と `burned` が null は燃えない
   * @param {Object<string, number>} [enlisted] ターンの頭に換わってまだ見せていない数（換わる先ごと。省くと空）
   * @returns {void}
   */
  startTurn(gains, stoneView = null, coinIncome = 0, autoBurn = null, enlisted = {}) {
    if (stoneView !== null && stoneView.state === 'thawed') {
      const done = this.camp.thaw(stoneView, this.clock);
      for (const gauge of Object.keys(stoneView.troops)) {
        const troop = stoneView.troops[gauge];
        if (!OWN_KINDS.includes(gauge) || troop.points <= 0) continue;
        const count = createGaugeCount({ gauge, from: 0, to: troop.points, delay: this.clock, duration: done - this.clock });
        this.counts.push(count);
        if (troop.extra > 0) this.extraCounts.push(createGaugeCount({ gauge, from: 0, to: troop.extra, delay: this.clock, duration: done - this.clock }));
        this.endTime = Math.max(this.endTime, gaugeCountEnd(count));
      }
      this.endTime = Math.max(this.endTime, done);
    }
    const burnFrom = this.burns.length;
    if (autoBurn !== null && autoBurn.burned !== null) this.burnAuto(autoBurn.burned, autoBurn.counts);
    this.addBurnCue(burnFrom);
    this.landAuto(gains);
    if (coinIncome > 0) this.coinIncomeMark = { amount: coinIncome, at: this.clock };
    for (const [good, count] of Object.entries(enlisted)) {
      if (count <= 0) continue;
      this.endTime = Math.max(this.endTime, this.enlistShow.addExchange(good, count, this.clock));
      this.enlistShow.addMark(good, count, this.clock);
    }
  }

  /**
   * 燃えた自動兵士を、残っている火の後ろの番号の炎の家に現し、炎と一緒に消す（`startTurn` の内部の口）。兵が現れきる時刻に「−N」の印を出す。
   * @param {Object<string, number>} burned 種類ごとの燃えた数
   * @param {Object<string, number>} counts 燃えた後の火の数
   * @returns {void}
   */
  burnAuto(burned, counts) {
    for (const kind of OWN_KINDS) {
      const amount = burned[kind] ?? 0;
      if (amount <= 0) continue;
      const slots = Array.from({ length: amount }, (_, i) => counts[kind] + i);
      const { endAt, x, y } = this.camp.burnAppear(kind, slots, this.clock);
      for (const slot of slots) this.burns.push({ gauge: kind, slot, endAt });
      const at = this.clock + BATTLE_ANIM.autoTroopAppearMs;
      this.vanishMarks.push({ x, y, amount, at });
      this.endTime = Math.max(this.endTime, endAt, at + BATTLE_ANIM.vanishMarkMs);
    }
  }

  /**
   * 残り火の見た目を作る（`emberLookOf`。燃え終わっていない兵の分の炎も足す）。状態は変えない。
   * @param {Object<string, number>|null} counts 持ち場ごとの今の火の数（`game.emberCounts()`）
   * @param {Object<string, number>|null} [heldBurned] ターンの始まりの前の、燃える自動兵士の数（省くと null）
   * @returns {import('./emberShow.js').EmberLook|null} 火を持たない敵は null
   */
  emberLook(counts, heldBurned = null) {
    return emberLookOf(counts, this.burns, heldBurned, this.clock);
  }

  /**
   * 陣地の石像の絵をすべて消し、家の下駄を 0 に戻す（DEBUG の敵の切り替えで石像がなくなったとき）。
   * @returns {void}
   */
  dropStones() {
    this.camp.dropStones(this.clock);
  }

  /**
   * 描画用の見た目の値を作る。状態は変えない。
   * @param {Object<string, number>} gauges ルール層のゲージの値
   * @param {Object<string, number>|null} [held] まだ現れていない自動兵士の数（種類 → 量）。あれば、そのゲージの表示値から引く（省くと引かない）
   * @param {Object<string, {count: number, extra: number}>|null} [elites] ルール層の精鋭の状態（`game.eliteBoost()`）。あれば、まだ数えていない上振れのあるゲージの上振れの表示値（`extraValues`）を作る（省くと作らない）
   * @param {Object<string, number>|null} [heldExtras] まだ現れていない解ける石像の上振れ（ゲージ → 上振れ。`turnStartHeld` の `extras`）。あり、`elites` もあれば、そのゲージの上振れの表示値から引く（省くと引かない）
   * @param {{gauge: string, per: number, into: (string|null), goods: Object<string, number>, heldTurn: Object<string, number>}|null} [enlist] 金貨のゲージの識別子・1つに換える量・今効いている換わる先・換わる先ごとの今の数・まだ見せていないターンの頭の数。あれば、金貨の表示値をまだ換わって見せていない分だけ戻し、`goods` を作る（省くと作らない）
   * @returns {ReleaseLook}
   */
  view(gauges, held = null, elites = null, heldExtras = null, enlist = null) {
    const out = { cards: [], orbs: [], formulas: [], labels: [] };
    for (const r of this.releases) sampleReleaseOrbs(r, this.clock, out);
    for (const a of this.allSuits) sampleAllSuits(a, this.clock, out);
    /** @type {Object<string, number>} */
    const gaugeValues = {};
    for (const c of this.counts) {
      const pending = c.to - sampleGaugeCount(c, this.clock);
      if (pending > 0) gaugeValues[c.gauge] = (gaugeValues[c.gauge] ?? gauges[c.gauge]) - pending;
    }
    if (held !== null) {
      for (const kind of OWN_KINDS) {
        const amount = held[kind] ?? 0;
        if (amount > 0) gaugeValues[kind] = (gaugeValues[kind] ?? gauges[kind]) - amount;
      }
    }
    /** @type {ReleaseLook['goods']} */
    let goods = null;
    if (enlist !== null) {
      const coins = gaugeValues[enlist.gauge] ?? gauges[enlist.gauge] ?? 0;
      const shown = this.enlistShow.shown({ coins, per: enlist.per, into: enlist.into, goods: enlist.goods, heldTurn: enlist.heldTurn }, this.clock);
      if (shown.coins !== coins) gaugeValues[enlist.gauge] = shown.coins;
      goods = shown.goods;
    }
    /** @type {Object<string, number>} */
    const extraValues = {};
    if (elites !== null) {
      for (const c of this.extraCounts) {
        const pending = c.to - sampleGaugeCount(c, this.clock);
        if (pending > 0) extraValues[c.gauge] = (extraValues[c.gauge] ?? elites[c.gauge].extra) - pending;
      }
    }
    if (elites !== null && heldExtras !== null) {
      for (const kind of OWN_KINDS) {
        const amount = heldExtras[kind] ?? 0;
        if (amount > 0) extraValues[kind] = (extraValues[kind] ?? elites[kind].extra) - amount;
      }
    }
    const vanishes = [];
    for (const m of this.vanishMarks) {
      const u = (this.clock - m.at) / BATTLE_ANIM.vanishMarkMs;
      if (u < 0 || u >= 1) continue;
      vanishes.push({ x: m.x, y: m.y - BATTLE_ANIM.vanishMarkRise * u, amount: m.amount, alpha: 1 - u });
    }
    /** @type {{amount: number, alpha: number, rise: number}|null} */
    let coinIncome = null;
    if (this.coinIncomeMark !== null) {
      const u = (this.clock - this.coinIncomeMark.at) / BATTLE_ANIM.coinIncomeMarkMs;
      if (u >= 0 && u < 1) coinIncome = { amount: this.coinIncomeMark.amount, alpha: 1 - u, rise: BATTLE_ANIM.coinIncomeMarkRise * u };
    }
    return {
      cards: out.cards, orbs: out.orbs, formulas: out.formulas, labels: out.labels, troops: this.camp.look(), gaugeValues, extraValues,
      vanishes, coinIncome, goods, stoneCounts: this.camp.stoneCounts(this.clock), castleOrbPending: this.castleOrbs.filter((o) => this.clock < o.at).map((o) => o.heroId),
    };
  }
}
