/**
 * 敵の体（群れ・絵・シールドを名簿へ置く、攻撃の兵が当たる（精鋭は自分のポイントを1回で使う）・英雄の返しが当たる・シールドが剥がれる（印の上限つき）、倒れたとき絵が跳ねて落ち、残ったシールドと守りの兵も落ちる記録）と、
 * 時計からの絵の見た目とシールドの残りの数を求める。体の見せ方ごとの違いはこのファイルの表で分ける。描画も状態の変更もしない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { enemyBodyStyle, enemyDents } from './enemyShows.js';
import { createFigureDash, sampleFigureDash } from './figureDash.js';
import { createTroopUnit, sampleTroop, setTroopEnd } from './troopMotion.js';
import { chargePairs, chargePoints, placeTroops, popTroops, spendFront } from './troopRoster.js';
import { bodyScale, scaledShieldArea, scaledX, scaledY } from '../view/figureScale.js';
import { isWoundedBody, splitPoints } from '../view/bodyPoints.js';

/**
 * 敵の体の記録。
 * @typedef {Object} EnemyBody
 * @property {'horde'|'figure'|'brood'|'legion'|'retinue'} style 体の見せ方（`brood`＝群れと絵の両方、`legion`＝軍勢の群れと絵の両方、`retinue`＝群れと絵の両方で守りは盾の兵）
 * @property {number|null} hitX 絵・シールドに当たる剣が止まる位置の x（絵の置き場所の x `figure.origin.x`。縮む軸（絵の原点）と同じ点で、倍率で動かさない。体ごと突進する敵が絵の原点を合わせる x にも使う。群れは null）。`retinue` の体は絵の前の縁（`contactX`。王の絵は原点から離れた所に描くので、剣を原点まで走らせない）。`retinue` は駆け寄る見せ方（`ATTACK_SHOWS` で `dashes` が真の見せ方）と組み合わせない（`hitX` が絵の原点ではなく前の縁になるため）
 * @property {import('./figureDash.js').FigureDash|null} dash 絵の駆け寄りの記録（絵だけ。群れは null）
 * @property {number|null} contactX 絵の前の縁の x（`figure.frontX` を縮む軸（絵の原点）から攻防の前の HP の倍率で縮めた位置。駆け寄りの行き先から横のずれを求める。群れは null）
 * @property {number[]|null} dents 体に当たった兵（と英雄の返し）の着いた時刻（ms。昇順。当たるとへこむ敵だけ。へこまない敵・群れは null）
 * @property {{x: number, y: number}|null} riposteAt 英雄の返しが絵に当たる位置（攻防の前の HP の倍率で縮めた絵の枠の中央。駆け寄り・飛び方では動かさない。絵のない体は null）
 * @property {import('./troopMotion.js').TroopUnit|null} fall 倒れる動きだけに使う1体（群れは null。名簿には入れない）
 * @property {number} fallOutY 絵が消える足元の y（群れは 0）
 * @property {{parent: number, child: number}|null} partHp 親と子の残りの HP（親子の敵だけ。攻防の前の写しで、当たりのたびに減らす。ほかの敵は null）
 * @property {number|null} shieldMax 置くシールドの印の上限（絵の行の `shieldMax`。上限なしと群れは null）
 * @property {number} shieldStart 攻防の前のシールドの数（＝防御の量。シールドを張らない体は 0。上限を越える分も数える）
 * @property {number} shieldsLeft シールドの残りの数（時間割の組み立て中に、剣が当たるたびに減る）
 * @property {number[]} shieldDrops 剣のポイントがシールドに当たった時刻（ms。当たった順）
 * @property {number|null} shieldClearedAt 絵が倒れて（立ったまま残る攻防では倒れるはずの時点で）、残ったシールドを全部片づけた時刻（ms。まだなら null。この時刻から数は 0。`dropEnemyGuards` が入れる）
 * @property {import('../view/layout.js').Rect|null} shieldArea シールドの並べ先の矩形（`createEnemyBody` が入れる。群れ・シールドを張らない体は null。`addEnemyShields` が並べ直しに読む）
 * @property {Array<{time: number, count: number}>} shieldAdds 魅了（小）で足したシールドの記録（足した時刻と数。足していなければ空。`shieldCountAt` が数字の増えを答える）
 */

/**
 * 倒れる絵の見た目（描画が読む）。
 * @typedef {Object} EnemyFigureLook
 * @property {boolean} visible 描くか
 * @property {number} dy 足元の y のずれ（倒れる動きに、駆け寄りの跳ねの持ち上がりと飛び方の上下の高さ（`figureDash.js` の `lift`）を合わせたもの）
 * @property {number} dx 足元の x のずれ（駆け寄り・戻り）
 */

/**
 * 駆け寄りの見た目を求める作業用の入れ物（毎フレームオブジェクトを作らないため。書いてすぐ読むだけで、持ち越さない）。
 * @type {import('./figureDash.js').FigureDashLook}
 */
const DASH_SCRATCH = { dx: 0, lift: 0 };

/**
 * 体の見せ方ごとの準備。群れ・絵を名簿へ置き、体の記録の一部とシールドの並べ先を返す（群れはシールドを置かないので null）。
 * 群れは `splitPoints(hp, unit)` の数の体を、並びの番号の大きい方（前）から置き、前から順に体のポイントと傷ついた姿を入れる。
 * 親子の体（`brood`）は子の HP の数の群れを置き、親の HP が 0 より大きければ絵の記録も作る（親が 0 なら群れと同じ空）。最後から2番目の引数 `parts` は親子の体だけが読む。
 * 軍勢の体（`legion`）は軍勢の人数（最後の引数 `legionCount`。1 人 1 ポイント）の `goblin` の兵を群れと同じ並べ方で帯に置き、絵の体（HP は敵本人の HP）を作る。軍勢の人数は敵の HP と別で、`legion` の体だけが読む。
 * 取り巻きを連れた王の体（`retinue`）は `brood` の準備で作り、`hitX` を絵の前の縁（`contactX`）にする。
 * @type {Readonly<Record<string, function(import('./troopRoster.js').TroopRoster, import('../view/layout.js').BattleLayout, string, number, number, number, ({parent: number, child: number}|null)=, number=): {body: EnemyBody, shieldArea: import('../view/layout.js').Rect|null}>>}
 */
const BODY_SETUPS = Object.freeze({
  horde: (roster, battleLayout, typeId, hp, maxHp, unit) => {
    const parts = splitPoints(hp, unit);
    const slots = battleLayout.hordeSlots(typeId, parts.length);
    const points = [];
    for (let i = slots.length - 1, k = 0; i >= 0; i--, k++) {
      points.push({
        x: slots[i].x,
        y: slots[i].footY,
        size: slots[i].size,
        points: parts[k],
        wounded: isWoundedBody(parts[k], unit),
      });
    }
    placeTroops(roster, 'goblin', points, 0);
    return {
      body: {
        style: 'horde',
        hitX: null,
        dash: null,
        contactX: null,
        dents: null,
        riposteAt: null,
        fall: null,
        fallOutY: 0,
        partHp: null,
        shieldMax: null,
        shieldStart: 0,
        shieldsLeft: 0,
        shieldDrops: [],
        shieldClearedAt: null,
        shieldArea: null,
        shieldAdds: [],
      },
      shieldArea: null,
    };
  },
  figure: (roster, battleLayout, typeId, hp, maxHp, unit) => {
    const figures = battleLayout.enemyFigures;
    if (!Object.prototype.hasOwnProperty.call(figures, typeId)) {
      throw new Error(`enemyBody: 絵を持たない敵 ${typeId}`);
    }
    const figure = figures[typeId];
    const scale = bodyScale(figure.minScale, hp, maxHp);
    return {
      body: {
        style: 'figure',
        hitX: figure.origin.x,
        dash: createFigureDash(),
        contactX: scaledX(figure, figure.frontX, scale),
        dents: enemyDents(typeId) ? [] : null,
        riposteAt: {
          x: scaledX(figure, figure.rect.x + figure.rect.w / 2, scale),
          y: scaledY(figure, figure.rect.y + figure.rect.h / 2, scale),
        },
        fall: createTroopUnit('figure', 0, figure.rect.x + figure.rect.w / 2, figure.rect.y + figure.rect.h, 0, 0),
        fallOutY: battleLayout.area.y + battleLayout.area.h + figure.rect.h,
        partHp: null,
        shieldMax: figure.shieldMax,
        shieldStart: 0,
        shieldsLeft: 0,
        shieldDrops: [],
        shieldClearedAt: null,
        shieldArea: null,
        shieldAdds: [],
      },
      shieldArea: scaledShieldArea(figure, scale),
    };
  },
  brood: (roster, battleLayout, typeId, hp, maxHp, unit, parts) => {
    if (parts === null || parts === undefined) {
      throw new Error(`enemyBody: 親と子の HP のない親子の敵 ${typeId}`);
    }
    const young = BODY_SETUPS.horde(roster, battleLayout, typeId, parts.child, maxHp, unit);
    const partHp = { parent: parts.parent, child: parts.child };
    if (parts.parent <= 0) {
      return { body: { ...young.body, style: 'brood', partHp }, shieldArea: null };
    }
    const parent = BODY_SETUPS.figure(roster, battleLayout, typeId, hp, maxHp, unit, parts);
    return { body: { ...parent.body, style: 'brood', partHp }, shieldArea: parent.shieldArea };
  },
  legion: (roster, battleLayout, typeId, hp, maxHp, unit, parts, legionCount) => {
    // 軍勢の兵は 1 人 1 ポイント（敵の HP とは別に数える。人数は呼ぶ側が攻防の前の写しから渡す）
    BODY_SETUPS.horde(roster, battleLayout, typeId, legionCount, maxHp, 1);
    const figure = BODY_SETUPS.figure(roster, battleLayout, typeId, hp, maxHp, unit, parts);
    return { body: { ...figure.body, style: 'legion' }, shieldArea: figure.shieldArea };
  },
  // 取り巻きを連れた王の体。`brood` の準備で作り、剣が止まる所だけ絵の前の縁にする（親の HP が 0 なら `brood` と同じく null のまま）
  retinue: (roster, battleLayout, typeId, hp, maxHp, unit, parts, legionCount) => {
    const { body, shieldArea } = BODY_SETUPS.brood(roster, battleLayout, typeId, hp, maxHp, unit, parts, legionCount);
    return { body: { ...body, style: 'retinue', hitX: body.contactX }, shieldArea };
  },
});

/**
 * 体の見せ方ごとの、攻撃の兵が敵に当たる動き（当たりを着く時刻の昇順で返す）。
 * 敵に当たる間隔（`hitStaggerMs`・上限 `hitStaggerMaxMs`）で1体ずつずらす。
 * 絵は、兵が絵の置き場所の x（`body.hitX`）へ着く。
 * 親子の体（`brood`）は当たる先 `part` で分け、`child` は群れの当たり、`parent` は絵の当たり。
 * `retinue` は `brood` と同じ。ただし絵への当たりは `body.hitX`＝絵の前の縁へ着く。
 * @type {Readonly<Record<string, function(EnemyBody, import('./troopRoster.js').TroopRoster, number, number, ('parent'|'child'|null)=): import('./troopRoster.js').TroopHit[]>>}
 */
const BODY_HITS = Object.freeze({
  horde: (body, roster, count, t) => chargePairs(roster, 'attack', 'goblin', count, t, BATTLE_ANIM.hitMoveMs, 'hit'),
  figure: (body, roster, count, t) => chargePoints(
    roster,
    'attack',
    count,
    body.hitX,
    t,
    BATTLE_ANIM.hitMoveMs,
    'hit',
  ),
  brood: (body, roster, count, t, part) => {
    if (part === 'child') return BODY_HITS.horde(body, roster, count, t);
    if (part === 'parent') return BODY_HITS.figure(body, roster, count, t);
    throw new Error(`enemyBody: 親子の体の当たる先が不正です ${part}`);
  },
  // 取り巻きを連れた王の体の当たりは `brood` と同じ（絵への当たりは `body.hitX`＝絵の前の縁へ走り込む）
  retinue: (body, roster, count, t, part) => BODY_HITS.brood(body, roster, count, t, part),
  // 軍勢の体の当たりは絵（皇帝本人）への当たり。軍勢の兵に当たる剣は別の段（`legionShow.js`）が扱う
  legion: (body, roster, count, t) => BODY_HITS.figure(body, roster, count, t),
});

/**
 * 群れの体に英雄の返しを当てる。前からの群れの兵が、剣と相打ちにせず、時刻 time に量のポイントだけ使われる（使い切れば落ち、残れば傷ついて残る）。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {number} count 当たるポイントの量
 * @param {number} time 当たる時刻（ms）
 * @returns {Array<{unit: import('./troopMotion.js').TroopUnit, time: number}>} 当たった兵と時刻（前から）
 * @throws {Error} 群れのポイントが足りないとき
 */
function spendHorde(roster, count, time) {
  return spendFront(roster, 'goblin', count, (n) => new Array(n).fill(time)).map((s) => ({ unit: s.unit, time: s.time }));
}

/**
 * 体の見せ方ごとの、英雄の返しの当たり方。使われる群れの兵の並びを返す（絵への当たりは兵を使わないので空）。
 * 親子の体（`brood`・`retinue`）は当たる先 `part` で分ける（`child` は群れ、`parent` は絵）。軍勢の体（`legion`）は絵（皇帝本人）だけに当て、軍勢の兵には触れない。
 * @type {Readonly<Record<string, function(import('./troopRoster.js').TroopRoster, number, number, ('parent'|'child'|null)): Array<{unit: import('./troopMotion.js').TroopUnit, time: number}>>>}
 */
const RIPOSTE_HITS = Object.freeze({
  horde: (roster, count, time) => spendHorde(roster, count, time),
  figure: () => [],
  brood: (roster, count, time, part) => {
    if (part === 'child') return spendHorde(roster, count, time);
    if (part === 'parent') return [];
    throw new Error(`enemyBody: 親子の体の当たる先が不正です ${part}`);
  },
  retinue: (roster, count, time, part) => RIPOSTE_HITS.brood(roster, count, time, part),
  legion: () => [],
});

/**
 * 敵の体を作り、群れとシールドを時刻 0 から名簿へ置く（シールドは `shieldMax` があれば min(防御, 上限) 個。数は `shieldStart` に防御の量のまま持つ）。
 * 落とす順は、群れは番号の大きい方から、シールドは左の列から（同じ列は上から）。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {import('../view/layout.js').BattleLayout} battleLayout 最上段の配置
 * @param {string} typeId 敵の種類の識別子
 * @param {number} hp 攻防の前の敵の HP（群れのポイントの量）
 * @param {number} defense 攻防の前の敵の防御の量（絵を持つ敵のシールドの数。絵の行に上限 `shieldMax` があれば置く印は上限まで。群れはシールドを置かない）
 * @param {number} maxHp 敵の最大 HP（絵の体の倍率を求める。シールドの並べ先は攻防の前の HP の倍率）
 * @param {number} unit 1体のポイント（1 以上の整数。群れの体の数と傷ついた体を決める。1 なら HP の数の体）
 * @param {{parent: number, child: number}|null} [parts] 攻防の前の親と子の HP（親子の体だけが読む。親子でない敵は null）
 * @param {number} [legionCount] 攻防の前の軍勢の人数（軍勢の体だけが読む。ほかの体は 0 のまま。既定 0）
 * @returns {EnemyBody} 敵の体の記録
 * @throws {Error} 絵を持たない敵を絵の見せ方で作るとき、親子の体に親と子の HP がないとき
 */
export function createEnemyBody(roster, battleLayout, typeId, hp, defense, maxHp, unit, parts = null, legionCount = 0) {
  const style = enemyBodyStyle(typeId);
  const { body, shieldArea } = BODY_SETUPS[style](roster, battleLayout, typeId, hp, maxHp, unit, parts, legionCount);
  body.shieldArea = shieldArea;
  if (shieldArea !== null && defense > 0) {
    body.shieldStart = defense;
    body.shieldsLeft = defense;
    const placed = body.shieldMax === null ? defense : Math.min(defense, body.shieldMax);
    const points = battleLayout.shieldRects(placed, shieldArea).map((r) => ({
      x: r.x + r.w / 2,
      y: r.y + r.h,
      size: r.w,
    }));
    points.sort((a, b) => a.x - b.x || a.y - b.y);
    placeTroops(roster, 'shield', points, 0);
  }
  return body;
}

/**
 * 攻撃の兵を前から count ポイントぶん、シールドに当たる位置（絵の置き場所の x）へ進め、着いた時刻に兵が自分のポイントを使い（精鋭は1回で複数。使い切れば落ち、残れば傷ついて残る）、
 * 使ったポイントの数だけ前からのシールドを同じ時刻に跳ねて落とす（HP は変わらない）。
 * 印の数に上限 `shieldMax` がある体は、残りが上限以下になってからのポイントだけ印を落とし、上限を越えている間は印を落とさない
 * （当たった時刻は上限に関わらず `shieldDrops` に記録し、`shieldCountAt` が数字の減りを答える）。
 * 敵に当たる間隔（`hitStaggerMs`・上限 `hitStaggerMaxMs`）で1体ずつずらす。
 * @param {EnemyBody} body 敵の体
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {number} count 剥がす数
 * @param {number} t 段の始め（ms）
 * @returns {number[]} 当たりごとの着く時刻（ms）の昇順（1体1ポイントなら兵ごと）
 * @throws {Error} シールド・攻撃の兵のポイントが足りないとき
 */
export function hitEnemyShield(body, roster, count, t) {
  const hits = chargePoints(roster, 'attack', count, body.hitX, t, BATTLE_ANIM.hitMoveMs, 'hit');
  const popTimes = [];
  for (const hit of hits) {
    for (let i = 0; i < hit.points; i++) {
      body.shieldDrops.push(hit.time);
      if (body.shieldMax === null || body.shieldsLeft <= body.shieldMax) popTimes.push(hit.time);
      body.shieldsLeft -= 1;
    }
  }
  // 片づけた後（`dropEnemyGuards`）は、落とす印が残っていない
  if (body.shieldClearedAt === null) popTroops(roster, 'shield', popTimes);
  return hits.map((hit) => hit.time);
}

/**
 * 魅了（小）で敵の防御が増えたとき、時刻 t にシールドを足す（足した後の数で並べ直す。動きは付けない）。
 * まだ落ちていないシールドを時刻 t に「その場で消える」にし、`shieldsLeft + count` 個（`shieldMax` があれば上限まで）を `battleLayout.shieldRects` で
 * 今のシールドの並べ先 `body.shieldArea` に並べ直して時刻 t に置く（並べ方・並べ順は `createEnemyBody` と同じ）。
 * `shieldsLeft` に count を足し、`shieldAdds` に記録する。`shieldArea` が null（群れ・シールドを張らない体）・count が 0 以下なら何もしない。
 * 足す数は呼ぶ側（`battleTimeline.js`）が出来事の値から渡し、ここでは決め直さない。同じ体へ複数回呼んでも並べ直せる。
 * @param {EnemyBody} body 敵の体（`shieldsLeft`・`shieldAdds` を書き換える）
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（その場で書き換える）
 * @param {import('../view/layout.js').BattleLayout} battleLayout 最上段の配置
 * @param {number} count 足す数（敵の防御に足す量）
 * @param {number} t 足す時刻（ms）
 * @returns {void}
 */
export function addEnemyShields(body, roster, battleLayout, count, t) {
  if (body.shieldArea === null || count <= 0) return;
  for (const unit of roster.ranked.shield ?? []) {
    if (unit.end === null) setTroopEnd(unit, 'vanish', t, roster.layout.fallOutY);
  }
  body.shieldsLeft += count;
  body.shieldAdds.push({ time: t, count });
  const placed = body.shieldMax === null ? body.shieldsLeft : Math.min(body.shieldsLeft, body.shieldMax);
  const points = battleLayout.shieldRects(placed, body.shieldArea).map((r) => ({
    x: r.x + r.w / 2,
    y: r.y + r.h,
    size: r.w,
  }));
  points.sort((a, b) => a.x - b.x || a.y - b.y);
  placeTroops(roster, 'shield', points, t);
}

/**
 * シールドの残りの数を、時計の値で答える（攻防の前の数に、その時刻までに魅了（小）で足した数を足し、その時刻までに剣のポイントが当たった数を引く。シールドを張らない体と、絵が倒れて片づけた時刻（`shieldClearedAt`）からは 0）。
 * @param {EnemyBody} body 敵の体
 * @param {number} clock 時計の値（ms）
 * @returns {number} シールドの残りの数
 */
export function shieldCountAt(body, clock) {
  if (body.shieldClearedAt !== null && clock >= body.shieldClearedAt) return 0;
  let gone = 0;
  for (const time of body.shieldDrops) {
    if (time <= clock) gone += 1;
  }
  let added = 0;
  for (const add of body.shieldAdds) {
    if (add.time <= clock) added += add.count;
  }
  return body.shieldStart + added - gone;
}

/**
 * 攻撃の兵を、敵に当たる位置へ進める（群れは count ポイントぶん相手と消し合い、1体1ポイントなら1対1で2体とも落ち、相手が傷つくだけで残ることもある。
 * 絵は前から count ポイントぶんの兵が進み、着いた時刻に自分のポイントを使う。精鋭は1回の当たりで自分のポイントを使い、使い切れば落ちる）。
 * 敵に当たる間隔（`hitStaggerMs`・上限 `hitStaggerMaxMs`）で1体ずつずらす。へこむ敵は着いた時刻を `body.dents` に記録する（シールドに当たった兵は記録しない）。
 * 当たりごとに、敵の HP を減らす当たり（時刻・ポイント・減った体）を名簿の `strikes` に足す（`impactLog.js` が「-N」にする）。
 * @param {EnemyBody} body 敵の体
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（`strikes` に足す）
 * @param {number} count 当たるポイントの量
 * @param {number} t 段の始め（ms）
 * @param {'parent'|'child'|null} [part] 当たる先（親子の体だけが読み、当たった量だけ `body.partHp` の残りを減らす）
 * @returns {import('./troopRoster.js').TroopHit[]} 当たり（着く時刻の昇順）
 * @throws {Error} ポイントが足りないとき、親子の体の当たる先が不正なとき
 */
export function hitEnemyBody(body, roster, count, t, part = null) {
  const hits = BODY_HITS[body.style](body, roster, count, t, part);
  if (body.partHp !== null) body.partHp[part] -= count;
  for (const hit of hits) {
    roster.strikes.push({ time: hit.time, points: hit.points, bodies: hit.bodies });
    if (body.dents !== null) body.dents.push(hit.time);
  }
  return hits;
}

/**
 * 敵の HP を減らす英雄の返しの当たり（名簿の `strikes` に足す形。`impactLog.js` の段 `riposteHit` が読む）。
 * `bodies` は使われた群れの兵（絵への当たりは空）、`x`・`y` は返しが当たる位置（群れは最初の兵の体の中央、絵は `body.riposteAt`）。
 * @typedef {import('./troopRoster.js').EnemyStrike & {x: number, y: number}} RiposteStrike
 */

/**
 * 英雄の返しを敵の体に当てる（兵は進まない）。シールド・守りの兵・軍勢の兵は通らず、本体の残り（群れは兵、絵は数だけ）を量の分だけ減らす。
 * 剣の当たりと同じく、親子の体は `body.partHp` を減らし、へこむ敵は `body.dents` に時刻を足し、名簿の `strikes` に当たり（`RiposteStrike`）を足す。
 * ここでは倒さない。倒すか、立ったまま残してシールドと守りの兵だけを片づけるかは、`battleTimeline.js` の `settleDefeat` が決める。
 * @param {EnemyBody} body 敵の体
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {number} count 返す量
 * @param {number} time 当たる時刻（ms。呼ぶ側が決める）
 * @param {'parent'|'child'|null} [part] 当たる先（親子の体だけが読む）
 * @returns {RiposteStrike[]} 当たり（1つ）
 * @throws {Error} 群れのポイントが足りないとき、親子の体の当たる先が不正なとき
 */
export function hitEnemyBodyByRiposte(body, roster, count, time, part = null) {
  const bodies = RIPOSTE_HITS[body.style](roster, count, time, part);
  if (body.partHp !== null) body.partHp[part] -= count;
  let at = body.riposteAt;
  if (bodies.length > 0) {
    const { unit } = bodies[0];
    at = { x: unit.homeX, y: unit.homeY - (unit.size > 0 ? unit.size : roster.layout.size) / 2 };
  }
  /** @type {RiposteStrike} */
  const strike = { time, points: count, bodies, x: at.x, y: at.y };
  roster.strikes.push(strike);
  if (body.dents !== null) body.dents.push(time);
  return [strike];
}

/**
 * その攻防で生まれて待っている子（`minionBorn`）を全部、時刻 time に落とす。
 * 先制の攻防で子が生まれた後に、英雄の返しで敵全体が倒れたときに呼ぶ（剣が倒した攻防では子が生まれない）。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {number} time 落とす時刻（ms）
 * @returns {void}
 */
export function dropBornMinions(roster, time) {
  dropRest(roster, 'minionBorn', time);
}

/**
 * 絵が倒れる（跳ねて落ちる）時点かを返す。親子の体は親の残りの HP が 0 以下のとき、ほかは敵の HP の表示値が 0 以下のとき。
 * @param {EnemyBody} body 敵の体
 * @param {number} shownHp 敵の HP の今の表示値（合計）
 * @returns {boolean} 倒れる時点なら true
 */
export function isEnemyFigureDown(body, shownHp) {
  return body.partHp !== null ? body.partHp.parent <= 0 : shownHp <= 0;
}

/**
 * 敵の体が倒れる処理。絵が跳ねて落ちる終わり方を記録し（群れの体は当たりの段で全部落ちている）、シールドと守りの兵を片づける（`dropEnemyGuards`）。
 * 守りを抜けて本体に当たる兵は、シールドと守りの兵を残したまま倒すので、本体を倒す段はすべてこの関数を呼ぶ（絵を立ったまま残す攻防だけは `dropEnemyGuards`）。同じ体へ何度呼んでもよい。
 * @param {EnemyBody} body 敵の体
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {number} time 倒れる（HP が 0 になる）時刻（ms）
 * @param {boolean} enemyDead 敵全体の HP が 0 になったか（親子の敵の親だけが倒れたときは false。子の守りは残す）
 * @returns {void}
 */
export function defeatEnemyBody(body, roster, time, enemyDead) {
  if (body.fall !== null && body.fall.end === null) {
    setTroopEnd(body.fall, 'fall', time, body.fallOutY);
  }
  dropEnemyGuards(body, roster, time, enemyDead);
}

/**
 * 敵の守りだけを片づける処理（絵には触れない）。まだ終わっていないシールドを時刻 time に全部落として数を 0 にする（`shieldClearedAt`）。
 * 敵全体が倒れた（`enemyDead`）なら、残っている守りの兵（`enemyGuard`）も落とす。同じ体へ何度呼んでもよい。
 * @param {EnemyBody} body 敵の体
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {number} time 片づける時刻（ms）
 * @param {boolean} enemyDead 敵全体の HP が 0 になったか
 * @returns {void}
 */
export function dropEnemyGuards(body, roster, time, enemyDead) {
  if (body.shieldClearedAt === null) {
    body.shieldClearedAt = time;
    dropRest(roster, 'shield', time);
  }
  if (enemyDead) dropRest(roster, 'enemyGuard', time);
}

/**
 * まだ終わっていない種類の兵を全部、時刻 time に落とす。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {'shield'|'enemyGuard'|'minionBorn'} kind 種類
 * @param {number} time 落とす時刻（ms）
 * @returns {void}
 */
function dropRest(roster, kind, time) {
  const left = (roster.ranked[kind] ?? []).filter((unit) => unit.end === null).length;
  if (left > 0) popTroops(roster, kind, new Array(left).fill(time));
}

/**
 * 倒れる絵が見えなくなる時刻を返す。
 * @param {EnemyBody} body 敵の体
 * @returns {number} 時刻（ms。倒れる絵がなければ 0）
 */
export function enemyBodyEnd(body) {
  return body.fall !== null && body.fall.end !== null ? body.fall.end.doneAt : 0;
}

/**
 * 倒れる絵が、いまの時計までに倒れ始めているかを返す（群れ・倒れる記録がまだない絵は false）。
 * @param {EnemyBody} body 敵の体
 * @param {number} clock 時計の値（ms）
 * @returns {boolean} 倒れ始めていれば true
 */
export function enemyFigureFalling(body, clock) {
  return body.fall !== null && body.fall.end !== null && clock >= body.fall.end.time;
}

/**
 * 倒れ始めの時刻を返す（へこみを倒れ始めの手前で消すのに読む）。
 * @param {EnemyBody} body 敵の体
 * @returns {number|null} 時刻（ms。群れ・倒れる記録のない絵は null）
 */
export function enemyFigureFallAt(body) {
  return body.fall !== null && body.fall.end !== null ? body.fall.end.time : null;
}

/**
 * 時計からの絵の見た目を `out` に書き込む（オブジェクトを作らない）。倒れる動きの `dy` に、駆け寄りの跳ねの持ち上がりと飛び方の上下の高さ（`figureDash.js` の `lift`）と、横のずれ `dx` を合わせる。
 * @param {EnemyBody} body 敵の体
 * @param {number} clock 時計の値（ms）
 * @param {EnemyFigureLook} out 書き込み先
 * @param {import('./troopMotion.js').TroopSample} scratch 呼ぶ側が持つ作業用の入れ物
 * @returns {void}
 */
export function sampleEnemyFigure(body, clock, out, scratch) {
  if (body.fall === null) {
    out.visible = false;
    out.dy = 0;
    out.dx = 0;
    return;
  }
  sampleTroop(body.fall, clock, scratch);
  if (body.dash !== null) {
    sampleFigureDash(body.dash, clock, DASH_SCRATCH);
  } else {
    DASH_SCRATCH.dx = 0;
    DASH_SCRATCH.lift = 0;
  }
  out.visible = scratch.visible;
  out.dy = scratch.visible ? scratch.footY - body.fall.homeY - DASH_SCRATCH.lift : 0;
  out.dx = scratch.visible ? DASH_SCRATCH.dx : 0;
}
