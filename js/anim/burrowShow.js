/**
 * 責務: 攻防の穴掘り（穴掘りの待機・城への直接攻撃）の体（穴掘りと穴）の記録と時計からの見た目、出来事の並びの頭から演出の段を作ることを持つ。
 * 描画も状態の変更（ゲームの状態）も行わず、ルールの判定や計算もしない（量は段の写し）。きっかけの時刻の例外: `addDiggerHit`・`addBurrowRaid` が当たり・直接攻撃の時刻を決める（もぐる動きの時刻は `sinkBurrow` が決めるが、きっかけの時刻は返さない）。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { chargePoints } from './troopRoster.js';
import { addTroopLeg, createTroopUnit, sampleTroop, setTroopEnd } from './troopMotion.js';
import { clamp01 } from './easing.js';

/** 穴へ沈み切る量を、体の大きさの何倍にするか（足元より下を切り抜くので、体が全部隠れる大きさ）。 */
const SINK_FULL_RATIO = 2;

/**
 * 穴1つの記録（濃さは時刻から決める）。
 * @typedef {Object} BurrowHole
 * @property {number} x 穴の中心の x
 * @property {number} y 穴の中心の y
 * @property {number} inAt 現れ始める時刻（ms）
 * @property {number} inMs 現れる時間（ms。0 なら `inAt` からすぐ濃さ 1）
 * @property {number|null} outAt 消え始める時刻（ms。消えないなら null）
 */

/**
 * 穴掘り1体の記録。
 * @typedef {Object} BurrowDigger
 * @property {import('./troopMotion.js').TroopUnit} unit 動きの記録（待つ穴掘りは家に置き、剣が当たれば飛ぶ。城を攻撃する穴掘りは出る位置から城へ進む）
 * @property {number} hole 足元の穴の番号（`BurrowBody.holes`）
 * @property {number|null} popAt 穴から出始める時刻（ms。城を攻撃する穴掘りだけ。待つ穴掘りは null）
 * @property {number|null} vanishAt 消え始める時刻（ms。城を攻撃した後。なければ null）
 * @property {number|null} sinkAt 穴へ沈み始める時刻（ms。生き残ってもぐるときだけ。なければ null）
 */

/**
 * 攻防の穴掘りの体の記録。`present` が偽なら空の記録（どの関数も何もしない。`addDiggerHit`・`addBurrowRaid` だけは Error）。
 * @typedef {Object} BurrowBody
 * @property {boolean} present 攻防の前に穴掘りの状態があり、その敵の穴掘りの配置があるか
 * @property {import('../view/burrowPlaces.js').BurrowPlace|null} place 穴掘りの配置（なければ null）
 * @property {number} waitingStart 攻防の前の待機の数
 * @property {number} raidStart 攻防の前の城を攻撃する予定の数
 * @property {BurrowDigger[]} diggers 穴掘りの並び（待つ穴掘りは家の番号の順）
 * @property {BurrowHole[]} holes 穴の並び
 * @property {number|null} raidEnd 直接攻撃の動きが終わる時刻（ms。まだ作っていなければ null）
 */

/**
 * 時計からの穴掘りの見た目（描画と予告が読む。入れ物は `createBurrowSample` が1回作り、毎回書き直す）。
 * @typedef {Object} BurrowSample
 * @property {import('../view/burrowView.js').BurrowStageLook} look 穴と穴掘りの見た目（`holes`・`diggers` の長さは毎回そろえ直す）
 * @property {{count: number, now: boolean}|null} intent 予告へ渡す値（なければ null）
 * @property {{count: number, now: boolean}} intentSlot `intent` の中身の入れ物
 * @property {import('./troopMotion.js').TroopSample} scratch 1体ぶんの見本の置き場
 */

/**
 * 穴掘りの見た目の入れ物を作る。
 * @returns {BurrowSample} 空の入れ物
 */
export function createBurrowSample() {
  return {
    look: { holes: [], diggers: [] },
    intent: null,
    intentSlot: { count: 0, now: false },
    scratch: { visible: false, x: 0, footY: 0, sortY: 0, tilt: 0, alpha: 1, idle: false, wounded: false },
  };
}

/**
 * 穴掘りの体の記録を作る。配置がない敵・写しが null なら空の記録（`present: false`）。待つ穴掘りは家に置く（城を攻撃する穴掘りは `addBurrowRaid` で作る）。
 * @param {import('../view/layout.js').BattleLayout} battleLayout 最上段の配置（`burrowPlaces` を読む）
 * @param {string} typeId 敵の種類の識別子
 * @param {{waiting: number, raid: number}|null} burrow 攻防の前の穴掘りの値（`game.enemy.burrow` の写し。なければ null）
 * @returns {BurrowBody} 穴掘りの体の記録
 */
export function createBurrowBody(battleLayout, typeId, burrow) {
  const empty = { present: false, place: null, waitingStart: 0, raidStart: 0, diggers: [], holes: [], raidEnd: null };
  if (burrow === null || burrow === undefined) return empty;
  if (!Object.prototype.hasOwnProperty.call(battleLayout.burrowPlaces, typeId)) return empty;
  const place = battleLayout.burrowPlaces[typeId];
  /** @type {BurrowDigger[]} */
  const diggers = [];
  /** @type {BurrowHole[]} */
  const holes = [];
  place.homes(burrow.waiting).forEach((home, i) => {
    holes.push({ x: home.x, y: home.y, inAt: 0, inMs: 0, outAt: null });
    diggers.push({ unit: createTroopUnit('goblin', i, home.x, home.y, 0, 0), hole: i, popAt: null, vanishAt: null, sinkAt: null });
  });
  return { present: true, place, waitingStart: burrow.waiting, raidStart: burrow.raid, diggers, holes, raidEnd: null };
}

/**
 * 剣が穴掘りに当たる段。自軍の剣の兵を前から量のポイントぶん `hitX` へ走らせ（`chargePoints`）、当たりごとに名簿の `strikes` に足し、
 * 当たりの時刻に、まだ倒れていない穴掘りを前（家の番号の小さい方）からそのポイントの数だけふつうの兵と同じ飛び方で飛ばし、その足元の穴を `burrowHoleFadeMs` で消す。
 * 量は段の量だけで、数え直さない。
 * 前提: 量は 1 以上（出来事 `diggerHit` は量 1 以上のときだけ入る。量 0 では当たりが無く TypeError になる）。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（`strikes` に足す）
 * @param {BurrowBody} body 穴掘りの体
 * @param {number} amount 段の量（当たる剣のポイント）
 * @param {number} t 段の始め（ms）
 * @returns {{duration: number, cueTimes: number[]}} 段の長さ（ms）と、当たりの時刻（きっかけ。昇順）
 * @throws {Error} 穴掘りの体がないとき、倒れていない穴掘りが量より少ないとき、攻撃の兵のポイントが足りないとき
 */
export function addDiggerHit(roster, body, amount, t) {
  if (!body.present || body.place === null) throw new Error('addDiggerHit: 穴掘りがありません');
  const standing = body.diggers.filter((d) => d.unit.end === null);
  if (standing.length < amount) throw new Error('addDiggerHit: 倒れていない穴掘りが量より少ないです');
  const hits = chargePoints(roster, 'attack', amount, body.place.hitX, t, BATTLE_ANIM.hitMoveMs, 'hit');
  let next = 0;
  /** @type {number[]} */
  const cueTimes = [];
  for (const hit of hits) {
    roster.strikes.push({ time: hit.time, points: hit.points, bodies: hit.bodies });
    cueTimes.push(hit.time);
    for (let k = 0; k < hit.points && next < standing.length; k++) {
      const digger = standing[next];
      next += 1;
      setTroopEnd(digger.unit, 'fall', hit.time, roster.layout.fallOutY);
      body.holes[digger.hole].outAt = hit.time;
    }
  }
  const first = hits[0].time;
  const last = hits[hits.length - 1].time;
  const duration = first + Math.max(BATTLE_ANIM.hpMs, last - first) - t;
  return { duration, cueTimes };
}

/**
 * 城への直接攻撃の段。`step.count` 体の穴掘りが、城の前の穴（`raidHomes`）が `burrowHoleFadeMs` で現れ → 穴掘りが `burrowPopMs` で下から出て
 * → `targetX` へ `hitMoveMs` で進む。着いた時刻が当たりの時刻（結界・城の HP の減り・当たりの印・音のきっかけは呼ぶ側がこの時刻に出す）。
 * その後に穴掘りが `burrowVanishMs` で消え、続けて穴が `burrowHoleFadeMs` で消える。量・守り・結界は段の写しで、ここでは使わない。
 * @param {BurrowBody} body 穴掘りの体
 * @param {{count?: number}} step 段（`count`＝直接攻撃する穴掘りの数）
 * @param {number} t 段の始め（ms）
 * @param {number} targetX 穴掘りが進む先の x（守りがあれば守りのドームの縁、なければ城の当たる位置）
 * @returns {{hitTime: number, end: number}} 当たりの時刻（ms）・動きがすべて終わる時刻（ms）
 * @throws {Error} 穴掘りの体がないとき
 */
export function addBurrowRaid(body, step, t, targetX) {
  if (!body.present || body.place === null) throw new Error('addBurrowRaid: 穴掘りがありません');
  const fade = BATTLE_ANIM.burrowHoleFadeMs;
  const popAt = t + fade;
  const moveAt = popAt + BATTLE_ANIM.burrowPopMs;
  const hitTime = moveAt + BATTLE_ANIM.hitMoveMs;
  const vanishAt = hitTime;
  const holeOutAt = vanishAt + BATTLE_ANIM.burrowVanishMs;
  const homes = body.place.raidHomes(step.count ?? 0);
  homes.forEach((home, i) => {
    const hole = body.holes.length;
    body.holes.push({ x: home.x, y: home.y, inAt: t, inMs: fade, outAt: holeOutAt });
    const unit = createTroopUnit('goblin', body.diggers.length, home.x, home.y, popAt, 0);
    addTroopLeg(unit, moveAt, targetX, home.y, BATTLE_ANIM.hitMoveMs);
    body.diggers.push({ unit, hole, popAt, vanishAt, sinkAt: null });
  });
  const end = holeOutAt + fade;
  body.raidEnd = end;
  return { hitTime, end };
}

/**
 * 攻防の最後のもぐる動き。倒れていない穴掘り（待つ穴掘りの生き残り）が `burrowSinkMs` で穴の中へ沈み（足元より下を切り抜いて下へずらす）、続けて足元の穴が `burrowHoleFadeMs` で消える。
 * 生き残りがなければ何もしない。
 * @param {BurrowBody} body 穴掘りの体
 * @param {number} t もぐり始める時刻（ms。段がすべて終わった後）
 * @returns {number} もぐる動きの終わりの時刻（ms。生き残りがなければ t）
 */
export function sinkBurrow(body, t) {
  if (!body.present) return t;
  let end = t;
  for (const digger of body.diggers) {
    if (digger.popAt !== null || digger.unit.end !== null || digger.sinkAt !== null) continue;
    digger.sinkAt = t;
    body.holes[digger.hole].outAt = t + BATTLE_ANIM.burrowSinkMs;
    end = t + BATTLE_ANIM.burrowSinkMs + BATTLE_ANIM.burrowHoleFadeMs;
  }
  return end;
}

/**
 * 穴掘りの体の動きがすべて終わる時刻を返す（演出の終わりの時刻に含める）。
 * @param {BurrowBody} body 穴掘りの体
 * @returns {number} 時刻（ms。穴掘りがない・動きがなければ 0）
 */
export function burrowBodyEnd(body) {
  if (!body.present) return 0;
  let end = 0;
  for (const hole of body.holes) {
    if (hole.outAt !== null) end = Math.max(end, hole.outAt + BATTLE_ANIM.burrowHoleFadeMs);
  }
  for (const digger of body.diggers) {
    if (digger.unit.end !== null) end = Math.max(end, digger.unit.end.doneAt);
    if (digger.sinkAt !== null) end = Math.max(end, digger.sinkAt + BATTLE_ANIM.burrowSinkMs);
  }
  if (body.raidEnd !== null) end = Math.max(end, body.raidEnd);
  return end;
}

/**
 * 穴1つの、時計での濃さ（現れる → 消える）。
 * @param {BurrowHole} hole 穴
 * @param {number} clock 演出の時計（ms）
 * @returns {number} 濃さ（0〜1）
 */
function holeAlphaAt(hole, clock) {
  let alpha = hole.inMs > 0 ? clamp01((clock - hole.inAt) / hole.inMs) : clock >= hole.inAt ? 1 : 0;
  if (hole.outAt !== null && clock >= hole.outAt) {
    alpha *= 1 - clamp01((clock - hole.outAt) / BATTLE_ANIM.burrowHoleFadeMs);
  }
  return alpha;
}

/**
 * 時計からの穴掘りの見た目と予告の値を `out` に書く（穴掘りの体がなければ、穴・穴掘りは空で予告は null）。
 * 穴掘りごとに `sampleTroop` の見本（`x`・`footY`・`alpha`・`tilt`）を写し、沈む量 `sink` は、出てくる間は下から 0 へ、もぐる間は 0 から下へ、時刻から求める。城を攻撃した穴掘りは `burrowVanishMs` で薄くなる。
 * 予告の値: 掘ったターンは、まだ倒れていない穴掘りの数（剣が当たって倒れるたびに減る）、掘った次のターンは直接攻撃の動きが終わるまで攻防の前の `raid` の数（`now: true`）。数が 0・終わった後は null。
 * @param {BurrowBody} body 穴掘りの体
 * @param {number} clock 演出の時計（ms）
 * @param {BurrowSample} out 書き込み先（`createBurrowSample` の入れ物）
 * @returns {void}
 */
export function sampleBurrow(body, clock, out) {
  out.intent = null;
  out.look.holes.length = 0;
  out.look.diggers.length = 0;
  if (!body.present || body.place === null) return;
  const sinkFull = body.place.size * SINK_FULL_RATIO;
  for (const hole of body.holes) {
    const alpha = holeAlphaAt(hole, clock);
    if (alpha > 0) out.look.holes.push({ x: hole.x, y: hole.y, alpha });
  }
  let standing = 0;
  for (const digger of body.diggers) {
    const unit = digger.unit;
    if (digger.popAt === null && (unit.end === null || clock < unit.end.time)) standing += 1;
    sampleTroop(unit, clock, out.scratch);
    const s = out.scratch;
    if (!s.visible) continue;
    let alpha = s.alpha;
    let sink = 0;
    if (digger.popAt !== null && clock < digger.popAt + BATTLE_ANIM.burrowPopMs) {
      sink = sinkFull * (1 - clamp01((clock - digger.popAt) / BATTLE_ANIM.burrowPopMs));
    }
    if (digger.vanishAt !== null && clock >= digger.vanishAt) {
      alpha *= 1 - clamp01((clock - digger.vanishAt) / BATTLE_ANIM.burrowVanishMs);
    }
    if (digger.sinkAt !== null && clock >= digger.sinkAt) {
      const u = clamp01((clock - digger.sinkAt) / BATTLE_ANIM.burrowSinkMs);
      sink = sinkFull * u;
      if (u >= 1) alpha = 0;
    }
    if (alpha <= 0) continue;
    out.look.diggers.push({ x: s.x, y: s.footY, alpha, sink, tilt: s.tilt });
  }
  if (body.waitingStart >= 1) {
    if (standing >= 1) {
      out.intentSlot.count = standing;
      out.intentSlot.now = false;
      out.intent = out.intentSlot;
    }
  } else if (body.raidStart >= 1 && (body.raidEnd === null || clock < body.raidEnd)) {
    out.intentSlot.count = body.raidStart;
    out.intentSlot.now = true;
    out.intent = out.intentSlot;
  }
}

/**
 * 並びの頭の穴掘りの出来事かを返す（`burrow: true` の `guarded`・`barrier` と `burrowRaid`）。
 * @param {{type: string, burrow?: boolean}|undefined} event 出来事
 * @returns {boolean} 穴掘りの直接攻撃の出来事なら true
 */
function isBurrowHead(event) {
  if (event === undefined) return false;
  if (event.type === 'burrowRaid') return true;
  return (event.type === 'guarded' || event.type === 'barrier') && event.burrow === true;
}

/**
 * 穴掘りの出来事の並びの頭から、城への直接攻撃の段（`burrowRaid`）と、続く倒れない段（`endure`）を作る。
 * 出来事は `computeBattle` が並びの一番先頭に置く順（守りがあるとき `guarded`（`burrow: true`）→ `burrowRaid`、ないとき `barrier`（`burrow: true`。あれば）→ `burrowRaid` → `endure`／`lose`）で読む。
 * 段 `burrowRaid` は `{ type: 'burrowRaid', amount, count, guarded?, barrier? }` で、すべて出来事の量の写しで数え直さない:
 * 守りで防いだとき（`guarded`）は `amount` に防いだ量（出来事 `guarded` の量。城の HP は減らない）と `guarded: true`、
 * 守りがないときは `amount` に城の被害（出来事 `burrowRaid` の量。結界で全部受け止めれば 0）で、結界が受け止めた分（出来事 `barrier` の量）があれば `barrier` に写す。
 * `count` は直接攻撃した穴掘りの数（出来事 `burrowRaid` の `count`）。直接攻撃の段は量が 0 でも作る（穴掘りが城へ進む動きがあるため）。
 * 直後の `endure`（城が倒れずに残った）は量 1 以上なら段 `endure`（残る HP の写し）にし、`lose` まで読んだら `lost` を真にする（`lose` は読み終えて `rest` には残さない）。
 * 穴掘りの出来事が頭になければ、何も読まず `{ steps: [], rest: events, lost: false }` を返す。
 * @param {Array<{type: string, amount: number, burrow?: boolean, count?: number}>} events 攻防の出来事の並び全体
 * @returns {{steps: Array<{type: string, amount: number, count?: number, guarded?: boolean, barrier?: number}>, rest: Array<{type: string, amount: number}>, lost: boolean}} 作った段の並び・読み残した出来事の並び・`lose` まで読んだか
 * @throws {Error} 穴掘りの守り・結界の出来事の後に `burrowRaid` がないとき
 */
export function burrowRaidStepsOf(events) {
  if (!isBurrowHead(events[0])) return { steps: [], rest: events, lost: false };
  let index = 0;
  /** @type {{type: string, amount: number}|null} */
  let guardedEvent = null;
  /** @type {{type: string, amount: number}|null} */
  let barrierEvent = null;
  while (index < events.length && isBurrowHead(events[index]) && events[index].type !== 'burrowRaid') {
    if (events[index].type === 'guarded') guardedEvent = events[index];
    else barrierEvent = events[index];
    index += 1;
  }
  const raid = events[index];
  if (raid === undefined || raid.type !== 'burrowRaid') {
    throw new Error('burrowRaidStepsOf: 穴掘りの守り・結界の出来事の後に burrowRaid がありません');
  }
  index += 1;
  /** @type {Array<{type: string, amount: number, count?: number, guarded?: boolean, barrier?: number}>} */
  const steps = [];
  if (guardedEvent !== null) {
    steps.push({ type: 'burrowRaid', amount: guardedEvent.amount, count: raid.count, guarded: true });
  } else if (barrierEvent !== null) {
    steps.push({ type: 'burrowRaid', amount: raid.amount, count: raid.count, barrier: barrierEvent.amount });
  } else {
    steps.push({ type: 'burrowRaid', amount: raid.amount, count: raid.count });
  }
  let lost = false;
  if (events[index]?.type === 'endure') {
    if (events[index].amount > 0) steps.push({ type: 'endure', amount: events[index].amount });
    index += 1;
  } else if (events[index]?.type === 'lose') {
    lost = true;
    index += 1;
  }
  return { steps, rest: events.slice(index), lost };
}
