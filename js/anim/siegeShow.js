/**
 * 責務: 攻防の攻城兵器の体（置く・剣が当たる・HP の表示値の変化・崩れて消える・城へ飛ぶ石（受け止める勇者へ飛び、残りが城へ押し進む石を含む））の記録と、時計からの見た目、出来事から兵器の段を作ることを持つ。
 * 描画も状態の変更（ゲームの状態）も行わない。時間と動きは BATTLE_ANIM、大きな一撃かは enemyShows.js の表を読む。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { chargePoints } from './troopRoster.js';
import { addHitMark } from './hitMarks.js';
import { createHpChange, sampleHp } from './hpTrack.js';
import { clamp01, lerp } from './easing.js';
import { isHeavySiegeFire } from './enemyShows.js';

/**
 * 飛ぶ石の記録。
 * @typedef {Object} SiegeShot
 * @property {number} start 石が出る時刻（ms）
 * @property {number} end 石が着く時刻（ms）
 * @property {{x: number, y: number}} from 石が出る位置
 * @property {{x: number, y: number}} to 石が着く位置（当たりの範囲の中心、または受け止める勇者）
 * @property {number} arcH 弧の高さ（px。0 なら真っすぐ）
 */

/**
 * 攻防の兵器の体の記録。`present` が偽なら空の記録（どの関数も何もしない）。
 * @typedef {Object} SiegeBody
 * @property {boolean} present 攻防の前に兵器があったか
 * @property {{x: number, y: number, w: number, h: number}|null} rect 体の枠（`js/view/siegePlaces.js` の `rect`。なければ null）
 * @property {number} hitX 剣が当たって止まる足元の x（なければ 0）
 * @property {{x: number, y: number}|null} shotFrom 石が出る位置（なければ null）
 * @property {number} hpStart 攻防の前の兵器の HP（なければ 0）
 * @property {number} hpShown 時間割の組み立て中の、兵器の HP の今の表示値
 * @property {number} maxHp 兵器の最大 HP（なければ 0）
 * @property {number} power 兵器の威力（なければ 0）
 * @property {number} turnsLeft 攻防の前の撃つまでのターン（なければ 0）
 * @property {import('./hpTrack.js').HpChange[]} hpChanges 兵器の HP の表示値の変化（時刻の順）
 * @property {number|null} goneAt 崩れて消え始める時刻（ms。壊れない・撃たない間は null）
 * @property {SiegeShot[]} shots 飛ぶ石の記録（時刻の順。撃たなければ空。勇者が受ける一撃は、勇者まで飛ぶ石と、残りが城へ押し進む石の2つ）
 */

/**
 * 時計からの兵器の見た目（描画が読む。入れ物は呼ぶ側が1回作って毎回書き直す）。
 * @typedef {Object} SiegeBodyLook
 * @property {number} hp 兵器の HP の表示値
 * @property {number} maxHp 兵器の最大 HP
 * @property {number} power 兵器の威力
 * @property {number} turnsLeft 攻防の前の撃つまでのターン
 * @property {{visible: boolean, dy: number, tilt: number, alpha: number}} body 体の見た目（崩れて消える。見えるか・下へのずれ・足元を軸にした傾き・濃さ）
 * @property {{visible: boolean, x: number, y: number}} shot 飛ぶ石の見た目（見えるか・位置）
 */

/**
 * 出来事から兵器の段を作る。`siegeHit` は量 0 でなければ `{ type: 'siegeHit', amount }`（出来事の並びに `siegeBreak` があれば `breaks: true` も）、
 * `siegeFire` は量 0 でなければ `{ type: 'siegeFire', amount, heavy }`。守りで防いだ兵器の出来事（`guarded` で `siege` が真）も量 1 以上なら `{ type: 'siegeFire', amount, heavy, guarded: true }`（石は守りのドームの縁へ飛び、城の HP は減らない）。`siegeBreak`（段を作らない）・量 0 は空の並び。
 * 結界が兵器の一撃を受け止めた攻防（出来事 `barrier` で `siege` が真。その量を `B` とする）は `siegeFire` の段に写す: 城の被害が 0 で `B` が 1 以上なら `{ type: 'siegeFire', amount: B, heavy, guarded: true, barrier: B }`（石は結界の縁で止まる）、城の被害が 1 以上なら今の段に `barrier: B` を足す（`B` が 0 なら足さない）。`barrier` 自身は `siege` を問わず空の並びを返す（`siege` が真でない結界の段は、呼び出し元の `battleSteps.js` が作る前提）。
 * 弓兵が兵器の一撃を受けた攻防（出来事 `bowmenHit` で `siege` が真。その量を `W` とする）も、石が1つなので同じ1つの段にする: 城の被害が 0 で `W + B` が 1 以上なら `{ type: 'siegeFire', amount: W + B, heavy, guarded: true }`、城の被害が 1 以上なら今の段のまま。どちらも `W` が 1 以上なら `bowmen: W`、`B` が 1 以上なら `barrier: B` を付ける。`bowmenHit` 自身も `siege` を問わず空の並びを返す（`barrier` と同じ）。
 * 先頭で受け止める勇者が兵器の一撃を受けた攻防（出来事 `bulwarkBlock` で `siege` が真）の `siegeFire` は、段 `bulwarkStand`（前に立つ）→ 段 `siegeBulwark`（`amount` は勇者が受けた量。`passes` はこの後に `siegeFire` の段が続くか）→ 上の作り方の `siegeFire` の段に `fromBulwark: true` を付けたもの（残りが当たるときだけ）にする。`bulwarkBlock` 自身は空の並びを返す（`siege` が真でないものの段は、呼び出し元の `battleSteps.js` が作る前提）。
 * @param {{type: string, amount: number, siege?: boolean}} event 出来事
 * @param {Array<{type: string, amount: number, siege?: boolean}>} events 攻防の出来事の並び全体（`siegeBreak` の有無を読む）
 * @returns {Array<import('./battleSteps.js').BattleStep>|null} 兵器の出来事なら段の並び（作らないなら空）、そうでなければ null
 */
export function siegeStepsOf(event, events) {
  if (event.type === 'siegeHit') {
    if (event.amount <= 0) return [];
    const breaks = events.some((e) => e.type === 'siegeBreak');
    return [breaks ? { type: 'siegeHit', amount: event.amount, breaks: true } : { type: 'siegeHit', amount: event.amount }];
  }
  if (event.type === 'siegeFire') {
    const shielded = events.find((e) => e.type === 'barrier' && e.siege === true)?.amount ?? 0;
    const bowmen = events.find((e) => e.type === 'bowmenHit' && e.siege === true)?.amount ?? 0;
    const stopped = bowmen + shielded;
    const marks = { ...(shielded > 0 ? { barrier: shielded } : {}), ...(bowmen > 0 ? { bowmen } : {}) };
    const fires = [];
    if (event.amount > 0) fires.push({ type: 'siegeFire', amount: event.amount, heavy: isHeavySiegeFire(), ...marks });
    else if (stopped > 0) fires.push({ type: 'siegeFire', amount: stopped, heavy: isHeavySiegeFire(), guarded: true, ...marks });
    const bulwark = events.find((e) => e.type === 'bulwarkBlock' && e.siege === true);
    if (bulwark === undefined) return fires;
    return [
      { type: 'bulwarkStand', amount: 0 },
      { type: 'siegeBulwark', amount: bulwark.amount, passes: fires.length > 0 },
      ...fires.map((step) => ({ ...step, fromBulwark: true })),
    ];
  }
  if (event.type === 'barrier' || event.type === 'bowmenHit' || event.type === 'bulwarkBlock') return [];
  if (event.type === 'guarded' && event.siege === true) {
    if (event.amount <= 0) return [];
    return [{ type: 'siegeFire', amount: event.amount, heavy: isHeavySiegeFire(), guarded: true }];
  }
  if (event.type === 'siegeBreak') return [];
  return null;
}

/**
 * 兵器の体の記録を作る。写しの兵器が null なら空の記録（`present: false`）。
 * @param {import('../view/layout.js').BattleLayout} battleLayout 最上段の配置（`siegePlaces` を読む）
 * @param {string} typeId 敵の種類の識別子
 * @param {{hp: number, maxHp: number, power: number, turnsLeft: number}|null} siege 攻防の前の兵器の値（`Game.siegeEngine()` の写し。なければ null）
 * @returns {SiegeBody} 兵器の体の記録
 * @throws {Error} 兵器があるのに、その敵の兵器の絵の配置がないとき
 */
export function createSiegeBody(battleLayout, typeId, siege) {
  if (siege === null || siege === undefined) {
    return {
      present: false,
      rect: null,
      hitX: 0,
      shotFrom: null,
      hpStart: 0,
      hpShown: 0,
      maxHp: 0,
      power: 0,
      turnsLeft: 0,
      hpChanges: [],
      goneAt: null,
      shots: [],
    };
  }
  const places = battleLayout.siegePlaces;
  if (!Object.prototype.hasOwnProperty.call(places, typeId)) {
    throw new Error(`createSiegeBody: 兵器の絵の配置のない敵の種類 ${typeId}`);
  }
  const place = places[typeId];
  return {
    present: true,
    rect: place.rect,
    hitX: place.hitX,
    shotFrom: place.shotFrom,
    hpStart: siege.hp,
    hpShown: siege.hp,
    maxHp: siege.maxHp,
    power: siege.power,
    turnsLeft: siege.turnsLeft,
    hpChanges: [],
    goneAt: null,
    shots: [],
  };
}

/**
 * 崩れて消え始める時刻を記録する（兵器がなければ、すでに崩れ始めている・撃っていれば何もしない）。
 * @param {SiegeBody} body 兵器の体
 * @param {number} time 崩れ始める時刻（ms）
 * @returns {void}
 */
export function breakSiegeAt(body, time) {
  if (!body.present || body.goneAt !== null) return;
  body.goneAt = time;
}

/**
 * 剣が兵器に当たる段。攻撃の兵を前から量のポイントぶん `hitX` へ進め（精鋭は1回で複数のポイントを使い、一部だけなら傷ついて残る）、
 * 当たりごとに名簿の `strikes` に足し（当たりの「-N」と光は impactLog.js）、兵器の HP の表示値を当たりごとにそのポイントだけ減らす。
 * 当たりのポイントの合計が量と違うときは、最初の当たりから `hpMs` 以上かけた1つの変化にする。`breaks` なら段の終わりに崩れ始める。
 * 量は段の量だけで、数え直さない。
 * 同じ形の式が `battleTimeline.js` の `dropEnemyHpByHits` にもある。
 * @param {SiegeBody} body 兵器の体
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（`strikes` に足す）
 * @param {import('./battleSteps.js').BattleStep} step 段（`amount`・`breaks`）
 * @param {number} t 段の始め（ms）
 * @returns {{duration: number, cueTimes: number[]}} 段の長さ（ms）と、当たりの時刻（きっかけ。昇順）
 * @throws {Error} 兵器がないとき、攻撃の兵のポイントが足りないとき
 */
export function addSiegeHit(body, roster, step, t) {
  if (!body.present) throw new Error('addSiegeHit: 兵器がありません');
  const hits = chargePoints(roster, 'attack', step.amount, body.hitX, t, BATTLE_ANIM.hitMoveMs, 'hit');
  for (const hit of hits) roster.strikes.push({ time: hit.time, points: hit.points, bodies: hit.bodies });
  const first = hits[0].time;
  const last = hits[hits.length - 1].time;
  const total = hits.reduce((sum, hit) => sum + hit.points, 0);
  /** @type {number[]} */
  const cueTimes = [];
  if (total === step.amount) {
    for (const hit of hits) {
      const to = body.hpShown - hit.points;
      body.hpChanges.push(createHpChange({ from: body.hpShown, to, start: hit.time, duration: 0 }));
      body.hpShown = to;
      cueTimes.push(hit.time);
    }
  } else {
    const to = body.hpShown - step.amount;
    body.hpChanges.push(createHpChange({ from: body.hpShown, to, start: first, duration: Math.max(BATTLE_ANIM.hpMs, last - first) }));
    body.hpShown = to;
    cueTimes.push(first);
  }
  const duration = first + Math.max(BATTLE_ANIM.hpMs, last - first) - t;
  if (step.breaks === true) breakSiegeAt(body, t + duration);
  return { duration, cueTimes };
}

/**
 * 当たりの範囲の中心を返す。
 * @param {{x: number, y: number, w: number, h: number}} area 当たりの範囲
 * @returns {{x: number, y: number}} 中心の位置
 */
function centerOf(area) {
  return { x: area.x + area.w / 2, y: area.y + area.h / 2 };
}

/**
 * 兵器が撃つ段。段の始めに石が `shotFrom` から城の当たりの範囲の中心へ `siegeShotMs` かけて飛び、
 * 着いた時刻に城へヒットマークを1つ出し、撃った兵器はその時刻から崩れて消える。盾の兵は動かさない。
 * `fromBulwark`（勇者が受けきれなかった残り。`addSiegeBulwark` の後）なら、前の石が着いた時刻に、着いた所から `siegePushMs` かけて真っすぐ押し進む
 * （間で石が消えない。兵器が崩れ始める時刻は前の石が着いた時刻のまま）。
 * `fromBulwark` のとき、着く時刻は `t` でなく前の石が着いた時刻から数える（前の段が石の着く時刻で終わり、`siegePushMs` が `stepGapMs` より長いことが前提。そうでないと着く時刻が段の始め `t` より前になる）。
 * @param {SiegeBody} body 兵器の体
 * @param {import('./hitMarks.js').HitMarkList} hitMarks ヒットマークの記録（足す）
 * @param {{x: number, y: number, w: number, h: number}} castleHitArea 城の当たりの範囲
 * @param {number} t 段の始め（ms）
 * @param {boolean} [fromBulwark] 勇者が受けた石の残りが進むなら true
 * @returns {number} 石が城に着く時刻（ms）
 * @throws {Error} 兵器がないとき、`fromBulwark` なのに前の石がないとき
 */
export function addSiegeFire(body, hitMarks, castleHitArea, t, fromBulwark = false) {
  if (!body.present) throw new Error('addSiegeFire: 兵器がありません');
  const to = centerOf(castleHitArea);
  if (fromBulwark) {
    const previous = body.shots[body.shots.length - 1];
    if (previous === undefined) throw new Error('addSiegeFire: 勇者へ飛んだ石がありません');
    const end = previous.end + BATTLE_ANIM.siegePushMs;
    body.shots.push({ start: previous.end, end, from: previous.to, to, arcH: 0 });
    addHitMark(hitMarks, to.x, to.y, end);
    return end;
  }
  const end = t + BATTLE_ANIM.siegeShotMs;
  body.shots.push({ start: t, end, from: body.shotFrom, to, arcH: BATTLE_ANIM.siegeShotArcH });
  addHitMark(hitMarks, to.x, to.y, end);
  body.goneAt = end;
  return end;
}

/**
 * 兵器の石を受け止める勇者が受ける段。段の始めに石が `shotFrom` から勇者（`point`）へ `siegeShotMs` かけて弧を描いて飛び、
 * 着いた時刻にヒットマークを1つ出し、撃った兵器はその時刻から崩れて消える。残りが城へ進むときは、この後に `addSiegeFire` を `fromBulwark` で呼ぶ。
 * @param {SiegeBody} body 兵器の体
 * @param {import('./hitMarks.js').HitMarkList} hitMarks ヒットマークの記録（足す）
 * @param {{x: number, y: number}} point 石が着く位置（`bulwarkShow.js` の `bulwarkPoint`）
 * @param {number} t 段の始め（ms）
 * @returns {number} 石が勇者に着く時刻（ms）
 * @throws {Error} 兵器がないとき
 */
export function addSiegeBulwark(body, hitMarks, point, t) {
  if (!body.present) throw new Error('addSiegeBulwark: 兵器がありません');
  const end = t + BATTLE_ANIM.siegeShotMs;
  body.shots.push({ start: t, end, from: body.shotFrom, to: point, arcH: BATTLE_ANIM.siegeShotArcH });
  addHitMark(hitMarks, point.x, point.y, end);
  body.goneAt = end;
  return end;
}

/**
 * 兵器の体が見えなくなり、石が着き終わる時刻を返す（演出の終わりの時刻に含める）。
 * @param {SiegeBody} body 兵器の体
 * @returns {number} 時刻（ms。兵器がない・崩れも石もなければ 0）
 */
export function siegeBodyEnd(body) {
  let end = 0;
  if (body.present && body.goneAt !== null) end = body.goneAt + BATTLE_ANIM.siegeBreakMs;
  for (const shot of body.shots) end = Math.max(end, shot.end);
  return end;
}

/**
 * 時計からの兵器の見た目を `out` に書く（兵器がない体では何も書かない）。
 * 体は `goneAt` から `siegeBreakMs` かけて、足元を軸に傾き・沈み・薄くなり、その後は見えない。HP の表示値は変化の記録から求める。
 * 石は `shots` のどれかの `start`〜`end` の間だけ見え、石ごとの弧の高さ `arcH` で飛ぶ。
 * @param {SiegeBody} body 兵器の体
 * @param {number} clock 演出の時計（ms）
 * @param {SiegeBodyLook} out 書き込み先（呼ぶ側が1回作った入れ物。`body`・`shot` の中身も書き換える）
 * @returns {void}
 */
export function sampleSiege(body, clock, out) {
  if (!body.present) return;
  out.hp = sampleHp(body.hpStart, body.hpChanges, clock);
  out.maxHp = body.maxHp;
  out.power = body.power;
  out.turnsLeft = body.turnsLeft;
  const look = out.body;
  if (body.goneAt === null || clock < body.goneAt) {
    look.visible = true;
    look.dy = 0;
    look.tilt = 0;
    look.alpha = 1;
  } else if (clock >= body.goneAt + BATTLE_ANIM.siegeBreakMs) {
    look.visible = false;
    look.dy = 0;
    look.tilt = 0;
    look.alpha = 0;
  } else {
    const u = clamp01((clock - body.goneAt) / BATTLE_ANIM.siegeBreakMs);
    look.visible = true;
    look.dy = BATTLE_ANIM.siegeBreakSink * u;
    look.tilt = BATTLE_ANIM.siegeBreakTilt * u;
    look.alpha = 1 - u;
  }
  const stone = out.shot;
  let shot = null;
  for (const s of body.shots) {
    if (clock >= s.start && clock < s.end) shot = s;
  }
  if (shot !== null) {
    const u = clamp01((clock - shot.start) / (shot.end - shot.start));
    stone.visible = true;
    stone.x = lerp(shot.from.x, shot.to.x, u);
    stone.y = lerp(shot.from.y, shot.to.y, u) - shot.arcH * 4 * u * (1 - u);
  } else {
    stone.visible = false;
  }
}
