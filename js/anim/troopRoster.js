/**
 * 兵1体ずつの名簿を作り（自動兵士・行き先が変わった兵・付け替えで替わった兵・精鋭・英雄・敵の守りを抜ける兵・先頭で受け止める勇者の印を付けることと抜ける兵の並び替え、城の弓兵の兵（エルフと金貨が換わった弓兵）と、残り火で燃える兵を足すことを含む）、段ごとに兵へ脚と終わり方を割り当てる
 * （出す・置く・行進・当たる（敵の HP を減らす当たりの記録・空振りして当たって残る剣を含む）・相打ち・前からポイントを使って落とす・城へ入る・右へ帰す・家へ跳ばす（後ろの精鋭を含む）・入れ替えて家へ跳ばす（総攻撃で軍勢の兵が剣の兵になる）・段取りの間の名簿から消す・精鋭の印を消す・石像の分の家の下駄を持つ・自軍の家の位置を引く）。
 * 前から遅らせる式と、兵ごとのずれ（troopJitter.js）の足し方はここだけに置く。乱数は使わない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { bandSlot, campSlot } from '../view/campSlots.js';
import { durationScale, startJitter } from './troopJitter.js';
import { addTroopLeg, createTroopUnit, setTroopEnd, spendTroopPoints, touchTroopPoints, troopHitEnd } from './troopMotion.js';
import { matchPoints, spendFromFront } from './pointMatch.js';

/**
 * 行進で決めた、まだ相打ちになっていない組。
 * @typedef {Object} TroopContact
 * @property {import('./troopMotion.js').TroopUnit} unit 進む側の兵
 * @property {import('./troopMotion.js').TroopUnit} partner 相手の兵
 * @property {number} points この組で消し合うポイント
 */

/**
 * 兵の名簿。攻防の始めに1回作り、段ごとに脚と終わり方を足していく。
 * @typedef {Object} TroopRoster
 * @property {import('../view/layout.js').TroopLayout} layout 兵の配置（陣地・当たる位置・落ちて消える y）
 * @property {import('./troopMotion.js').TroopUnit[]} units 全員（作った順）
 * @property {Object<string, import('./troopMotion.js').TroopUnit[]>} ranked 種類ごとの前からの並び（自軍はふつうの兵が前・精鋭・英雄・敵の守りを抜ける兵の順に後ろで（抜ける兵の位置は `orderPierceTroops` が段ごとに変える）、それぞれ家の x の大きい順、敵の側は小さい順、同じなら番号順）
 * @property {TroopContact[]} contacts 行進で決めた、まだ相打ちになっていない組（作った順）
 * @property {EnemyStrike[]} strikes 敵の HP を減らす当たり（`enemyBody.js` が足し、`impactLog.js` が読む。作った順）
 * @property {Object<string, number>} homeBase 種類 → 家の番号の下駄（陣地に石像があるとき、生きた兵の家を石像の数だけ後ろにずらす。`spawnTroops`・`landTroops` が読む。ない種類は 0）。
 *   下駄は家の位置だけを変える。兵の番号（`index`）は今のまま 0 から数え、精鋭・自動兵士の番号の受け渡しも変わらない。
 */

/**
 * 進む側の1体の当たり（`chargePairs`・`chargePoints` の返り値の要素）。
 * @typedef {Object} TroopHit
 * @property {number} time 当たった時刻（ms。進む側の兵が着いた時刻）
 * @property {number} points この当たりで使った、進む側の兵のポイント
 * @property {import('./troopMotion.js').TroopUnit} unit 進む側の兵
 * @property {Array<{unit: import('./troopMotion.js').TroopUnit, time: number}>} bodies この当たりで減った体と、減った時刻（`chargePoints` は進む側の兵自身）
 */

/**
 * 敵の HP を減らす当たり（「-N」と光を1回出す元）。
 * @typedef {Object} EnemyStrike
 * @property {number} time 当たった時刻（ms）
 * @property {number} points 当てたポイント（HP が減る量）
 * @property {Array<{unit: import('./troopMotion.js').TroopUnit, time: number}>} bodies その当たりで減った体と減った時刻
 */

/**
 * 種類 → 陣地（`layout.camps` か `layout.campBands` の項目名）の表。敵の側の種類もそれぞれ別の陣地を持つ。
 * 子は待っている・襲う子（minion）と、その攻防で生まれた子（minionBorn。番号を 0 から数えるために分ける）が同じ陣地 minion を使う（陣地 minion は `layout.campBands` にあり、子を持つ敵の配置だけにある）。
 * @type {Readonly<Record<string, string>>}
 */
const CAMP_OF = Object.freeze({
  attack: 'attack',
  defense: 'defense',
  heal: 'heal',
  enemy: 'enemy',
  enemyGuard: 'enemyGuard',
  flame: 'flame',
  minion: 'minion',
  minionBorn: 'minion',
});

/**
 * 最後に右の画面の外へ帰って消える、敵の側の種類（HP の群れ・シールドは含まない）。
 * @type {readonly string[]}
 */
const ENEMY_RUNNERS = Object.freeze(['enemy', 'enemyGuard', 'flame']);

/**
 * 自軍の兵の種類（前＝x の大きい方）。段取りの間の兵の種類にも使う。
 * @type {readonly string[]}
 */
export const OWN_KINDS = Object.freeze(['attack', 'defense', 'heal']);

/**
 * 前から k 番目（0 から、n 体のうち）の遅れ（ms）。全体の広がりには上限がある。
 * 遅れの式の1か所。打撃の時刻（`enemyAttacks.js`）からも使う。
 * @param {number} k 前から何番目か（0 から）
 * @param {number} n 全体の数
 * @param {number} staggerMs 1体ごとの遅れ（ms）
 * @param {number} maxMs 広がり全体の上限（ms）
 * @returns {number} 遅れ（ms）
 */
export function staggerDelay(k, n, staggerMs, maxMs) {
  if (n <= 1) return 0;
  return (k / (n - 1)) * Math.min(staggerMs * (n - 1), maxMs);
}

/**
 * 前から並んだ兵それぞれの動き出しの遅れ（前からの遅れ＋兵ごとのずれ）を求める。
 * 一番小さい遅れが 0 になるよう全員から引くので、一番早い兵は段の始めに出る。
 * @param {Array<{kind: string, index: number}>} units 前から並んだ兵（種類と番号を持つもの）
 * @param {number} staggerMs 1体ごとの遅れ（ms）
 * @param {number} maxMs 前からの遅れの広がり全体の上限（ms）
 * @param {number} jitterMs 兵ごとの動き出しのずれの最大（ms。0 ならずれなし）
 * @returns {number[]} 兵ごとの遅れ（ms。units と同じ順。最小は 0）
 */
function launchDelays(units, staggerMs, maxMs, jitterMs) {
  const n = units.length;
  const raw = units.map((u, k) => staggerDelay(k, n, staggerMs, maxMs) + jitterMs * startJitter(u.kind, u.index));
  if (n === 0) return raw;
  const min = Math.min(...raw);
  return raw.map((d) => d - min);
}

/**
 * 兵1体の動きの長さ（基準の長さにずれの倍率を掛ける）。
 * @param {string} kind 兵の種類
 * @param {number} index 種類の中の番号
 * @param {number} baseMs 基準の長さ（ms）
 * @param {number} spread 長さのばらつきの幅（割合）
 * @returns {number} 動きの長さ（ms）
 */
function legMs(kind, index, baseMs, spread) {
  return baseMs * durationScale(kind, index, spread);
}

/**
 * 当たりに行く動きの遅れの決め方の表（pace → `BATTLE_ANIM` の「1体ごとの遅れ」「広がりの上限」の設定名）。
 * @type {Readonly<Record<string, readonly [string, string]>>}
 */
const CHARGE_PACES = Object.freeze({
  move: Object.freeze(['moveStaggerMs', 'moveStaggerMaxMs']),
  hit: Object.freeze(['hitStaggerMs', 'hitStaggerMaxMs']),
});

/**
 * 当たりに行く動きの遅れ（前から k 番目、n 体のうち）。
 * @param {string} pace 遅れの決め方（`'move'` | `'hit'`）
 * @param {number} k 前から何番目か
 * @param {number} n 動く数
 * @returns {number} 遅れ（ms）
 * @throws {Error} pace が未知のとき
 */
function chargeDelay(pace, k, n) {
  if (!Object.prototype.hasOwnProperty.call(CHARGE_PACES, pace)) {
    throw new Error(`chargeDelay: 未知の pace です（${pace}）`);
  }
  const [staggerKey, maxKey] = CHARGE_PACES[pace];
  return staggerDelay(k, n, BATTLE_ANIM[staggerKey], BATTLE_ANIM[maxKey]);
}

/**
 * 当たる・城に入る脚の行き先の y を、陣地の範囲（`fieldTop`〜`fieldBottom`）での高さの割合のまま、
 * 当たる・城に入るときの足元の範囲（`contactTop`〜`contactBottom`）へ縮めて求める。
 * @param {TroopRoster} roster 名簿
 * @param {number} y 兵の今の y
 * @returns {number} `contactTop`〜`contactBottom` へ縮めた y
 */
function contactY(roster, y) {
  const { fieldTop, fieldBottom, contactTop, contactBottom } = roster.layout;
  const span = fieldBottom - fieldTop;
  const u = span > 0 ? Math.min(1, Math.max(0, (y - fieldTop) / span)) : 1;
  return contactTop + (contactBottom - contactTop) * u;
}

/**
 * 相打ちで落ちる遅れ（前から k 番目、n 組のうち）。
 * @param {number} k 前から何番目か
 * @param {number} n 組の数
 * @returns {number} 遅れ（ms）
 */
function fallDelay(k, n) {
  return staggerDelay(k, n, BATTLE_ANIM.fallStaggerMs, BATTLE_ANIM.fallStaggerMaxMs);
}

/**
 * 遅れの広がり全体（最後の1体の遅れ）。
 * @param {number} n 数
 * @param {number} staggerMs 1体ごとの遅れ（ms）
 * @param {number} maxMs 広がり全体の上限（ms）
 * @returns {number} 広がり（ms）
 */
function spreadOf(n, staggerMs, maxMs) {
  return n <= 1 ? 0 : Math.min(staggerMs * (n - 1), maxMs);
}

/**
 * 敵の守りを抜ける兵の、前からの並びの中の順位（小さいほど前。抜けない兵の順位は ふつう 0・精鋭 1・英雄 2・城の弓兵の兵 4）。
 * `camp` はいつもの並び（英雄の後ろ・弓兵の前。敵に受け止められるときに剣の中で一番後ろ）、
 * `held` は弓兵より後ろ（自軍の突撃で、守り・穴掘り・軍勢・兵器との当たり合いに使わない）、
 * `lead` は一番前（抜ける兵の段で先に使う）。
 * @type {Readonly<{camp: number, held: number, lead: number}>}
 */
const PIERCE_RANKS = Object.freeze({ camp: 3, held: 5, lead: -1 });

/**
 * 種類の前からの並びを並べ替える（自軍は「ふつうの兵 → 精鋭 → 英雄 → 敵の守りを抜ける兵 → 城の弓兵の兵」の順で、それぞれ家の x の大きい順、敵の側は小さい順、同じなら番号順）。
 * 使われるのは前からなので、精鋭はふつうの兵が全員使われた後になり、英雄は最後に使われる（倒れる。ルール層の `campElitePointsOf`・`keepRelease` と同じ順）。
 * 城の弓兵の兵（`archer`）は英雄よりさらに後ろで、矢は剣の兵（英雄を含む）の後に当たる。
 * 抜ける兵（`pierce`）の順位は `pierceRank`（`PIERCE_RANKS` の値）で、攻防の段ごとの付け替えは `orderPierceTroops` だけが行う。
 * @param {import('./troopMotion.js').TroopUnit[]} list 並べ替える並び（その場で並べ替える）
 * @param {string} kind 種類
 * @param {number} [pierceRank] 抜ける兵の順位（省くといつもの並び）
 * @returns {void}
 */
function sortRanked(list, kind, pierceRank = PIERCE_RANKS.camp) {
  const own = OWN_KINDS.includes(kind);
  const sign = own ? -1 : 1;
  const rankOf = (u) => (u.archer ? 4 : u.pierce ? pierceRank : u.hero !== null ? 2 : u.elite ? 1 : 0);
  list.sort((a, b) => (own ? rankOf(a) - rankOf(b) : 0) || sign * (a.homeX - b.homeX) || a.index - b.index);
}

/**
 * 自軍の兵のうち、英雄の識別子が `heroIds` にある兵に、敵の守りを抜ける印（`pierce`）を付け、前からの並びを並べ直す。
 * 城の弓兵の兵（`archer`）には付けない。`heroIds` が空なら何もしない。英雄の印を付けた後（`markEliteTroops`）に呼ぶ。
 * 注意: 兵の `hero` は姿の識別子で、ここは英雄の識別子の並び `heroIds` と比べる。姿の表を持たない英雄は同じ値なので合うが、守りを抜ける英雄に姿を足すときは、この比べ方を見直す。
 * @param {TroopRoster} roster 名簿（その場で書き換える）
 * @param {readonly string[]} heroIds 抜ける英雄の識別子（攻防の前の写しの `pierce.heroIds`）
 * @returns {void}
 */
export function markPierceTroops(roster, heroIds) {
  if (heroIds.length === 0) return;
  for (const kind of OWN_KINDS) {
    const list = roster.ranked[kind];
    if (!list) continue;
    for (const unit of list) {
      if (!unit.archer && unit.hero !== null && heroIds.includes(unit.hero)) unit.pierce = true;
    }
    sortRanked(list, kind);
  }
}

/**
 * 自軍の兵のうち、姿の識別子（兵の `hero`）が `formIds` にある兵に、先頭で受け止める印（`bulwark`）を付ける。
 * 城の弓兵の兵（`archer`）には付けない。前からの並びは変えない。`formIds` が空なら何もしない。英雄の印を付けた後（`markEliteTroops`）に呼ぶ。
 * @param {TroopRoster} roster 名簿（その場で書き換える）
 * @param {readonly string[]} formIds 受け止める勇者の姿の識別子（攻防の前の写しの `bulwark.formIds`）
 * @returns {void}
 */
export function markBulwarkTroops(roster, formIds) {
  if (formIds.length === 0) return;
  for (const kind of OWN_KINDS) {
    for (const unit of roster.ranked[kind] ?? []) {
      if (!unit.archer && unit.hero !== null && formIds.includes(unit.hero)) unit.bulwark = true;
    }
  }
}

/**
 * 敵の守りを抜ける兵の、前からの並びの中の位置を付け替える（抜ける兵がいない種類は何もしない）。
 * 自軍の突撃の段の始めに `'held'`（一番後ろ。弓兵より後ろ）、抜ける兵の段の始めに `'lead'`（一番前）で呼ぶ。
 * その後に兵を足す操作（並べ直す）はいつもの並びに戻すので、段ごとに呼び直す。
 * @param {TroopRoster} roster 名簿（その場で並べ替える）
 * @param {'held'|'lead'} place 抜ける兵の位置
 * @returns {void}
 * @throws {Error} 未知の位置のとき
 */
export function orderPierceTroops(roster, place) {
  if (!Object.hasOwn(PIERCE_RANKS, place)) throw new Error(`orderPierceTroops: 未知の位置です（${place}）`);
  for (const kind of OWN_KINDS) {
    const list = roster.ranked[kind];
    if (list && list.some((unit) => unit.pierce)) sortRanked(list, kind, PIERCE_RANKS[place]);
  }
}

/**
 * 種類の前からの並び（まだ終わりが決まっていない兵だけ）を返す。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類
 * @returns {import('./troopMotion.js').TroopUnit[]} 終わり方の未決定の兵（前から）
 */
function activeOf(roster, kind) {
  const list = roster.ranked[kind];
  if (!list) return [];
  return list.filter((u) => u.end === null);
}

/**
 * 兵が落ちて消える y。描く大きさ（兵の `size`。0 なら配置の兵の大きさ）が配置の兵の大きさより大きければ、その差だけ下へ延ばす
 * （大きな体が段の下端で見えたまま消えないように）。自軍の兵・標準の敵は配置の `fallOutY` のまま。
 * @param {TroopRoster} roster 名簿
 * @param {import('./troopMotion.js').TroopUnit} unit 落ちる兵
 * @returns {number} 落ちて消える y
 */
function fallOutOf(roster, unit) {
  const drawn = unit.size > 0 ? unit.size : roster.layout.size;
  return roster.layout.fallOutY + Math.max(0, drawn - roster.layout.size);
}

/**
 * 陣地の名前と番号から家の位置を求める。`layout.campBands` に陣地があれば帯の家（`bandSlot`）、なければ `layout.camps` の矩形の家（`campSlot`）。
 * @param {string} name 呼び出し元の名前（Error の文の頭）
 * @param {import('../view/layout.js').TroopLayout} layout 兵の配置
 * @param {string} campName 陣地の名前（`layout.camps` か `layout.campBands` の項目名）
 * @param {number} index 種類の中の何番目か（0 から）
 * @returns {{x: number, y: number}} 家の位置
 * @throws {Error} 陣地が `campBands` にも `camps` にもないとき
 */
function homeOf(name, layout, campName, index) {
  if (Object.prototype.hasOwnProperty.call(layout.campBands, campName)) {
    return bandSlot(layout.campBands[campName], index);
  }
  if (Object.prototype.hasOwnProperty.call(layout.camps, campName)) {
    return campSlot(layout.camps[campName], index);
  }
  throw new Error(`${name}: 陣地 ${campName} が配置にありません`);
}

/**
 * 名簿を作る（兵はまだいない）。
 * @param {import('../view/layout.js').TroopLayout} troopLayout 兵の配置
 * @returns {TroopRoster} 空の名簿
 */
export function createTroopRoster(troopLayout) {
  return { layout: troopLayout, units: [], ranked: {}, contacts: [], strikes: [], homeBase: {} };
}

/**
 * 自軍の種類の、家の番号 index の家の位置（陣地は `CAMP_OF` の表。下駄 `homeBase` は足さない。石像を置く側が 0 から数える）。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類（`OWN_KINDS` の1つ）
 * @param {number} index 家の番号（0 から）
 * @returns {{x: number, y: number}} 家の位置
 * @throws {Error} 自軍の種類でないとき、陣地が配置にないとき
 */
export function troopHome(roster, kind, index) {
  if (!OWN_KINDS.includes(kind)) throw new Error(`troopHome: 自軍の種類ではありません（${kind}）`);
  return homeOf('troopHome', roster.layout, CAMP_OF[kind], index);
}

/**
 * 種類の兵を count 体、陣地の家に置く（現れる時刻と濃くなる時間を記録する）。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類（attack・defense・heal・enemy・enemyGuard・flame・minion・minionBorn。陣地は CAMP_OF の表）
 * @param {number} count 人数（0 以上の整数）
 * @param {number} t 現れ始める時刻（ms）
 * @param {number} appearMs 濃くなる時間（ms。0 ならすぐ）
 * @param {boolean} [auto] 自動兵士の印を付けるか（省くと false）
 * @returns {void}
 * @throws {Error} 未知の種類のとき
 */
export function spawnTroops(roster, kind, count, t, appearMs, auto = false) {
  const campName = CAMP_OF[kind];
  if (campName === undefined) throw new Error(`spawnTroops: 未知の種類 ${kind}`);
  const list = roster.ranked[kind] || (roster.ranked[kind] = []);
  const first = list.length;
  for (let i = 0; i < count; i++) {
    const index = first + i;
    const home = homeOf('spawnTroops', roster.layout, campName, index + (roster.homeBase[kind] ?? 0));
    const unit = createTroopUnit(kind, index, home.x, home.y, t, appearMs);
    unit.size = roster.layout.kindSizes[kind] ?? 0;
    unit.auto = auto;
    roster.units.push(unit);
    list.push(unit);
  }
  sortRanked(list, kind);
}

/**
 * 種類 kind の兵のうち、指定の番号の兵に精鋭の印と精鋭のポイントを入れ、前からの並びを並べ直す（ふつうの兵 → 精鋭 → 英雄）。
 * 要素に姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値） `hero` があれば、その兵は英雄の印（`hero`・`heroPower`＝ポイント）も持つ（大きさは兵と同じ）。
 * 動き・時刻は変えない（作った直後の、まだ脚と終わり方のない名簿に使う）。
 * @param {TroopRoster} roster 名簿（その場で書き換える）
 * @param {string} kind 種類
 * @param {Array<{index: number, points: number, hero?: string|null}>} elites 精鋭の番号と1体のポイント・姿の識別子（英雄だけ。姿の表を持たない英雄は英雄の識別子と同じ値。番号がいない兵は無視する）
 * @returns {void}
 */
export function markEliteTroops(roster, kind, elites) {
  const list = roster.ranked[kind];
  if (!list || elites.length === 0) return;
  const byIndex = new Map(elites.map((e) => [e.index, e]));
  for (const unit of list) {
    const e = byIndex.get(unit.index);
    if (e !== undefined) {
      unit.elite = true;
      unit.points = e.points;
      if (e.hero !== undefined && e.hero !== null) {
        unit.hero = e.hero;
        unit.heroPower = e.points;
      }
    }
  }
  sortRanked(list, kind);
}

/**
 * 城の弓兵の兵を、種類 `attack` の名簿に1体足す（精鋭・英雄の印を持ち、大きさは兵と同じで、ポイントは弓兵の剣。`archer` の印を持つ）。
 * 家は `home`（`layout.archerHome`。陣地の家ではなく、下駄 `homeBase` も足さない）。番号は `attack` の今いる兵の続き。
 * 英雄の印を持つので、前からの並びでは英雄と同じく後ろに回り、さらに `archer` の印で英雄より後ろ（最後に使われる）になる。矢は剣の兵（英雄を含む）の後に当たる。
 * 人数の表示の元（`rosterPointDrops`・`rosterEndTimes`）には数えない。石化・魅了（小）の兵の選びからも除く（`petrifyTroops`・`buildBeguileTrack`）。
 * @param {TroopRoster} roster 名簿（その場で書き換える）
 * @param {{x: number, y: number}} home 弓兵の家の足元の位置（`layout.archerHome`）
 * @param {string} heroId 英雄の識別子（兵の `hero` に入れ、絵と強さの数字に使う。弓兵の英雄は姿の表を持たないので、姿の識別子と同じ値）
 * @param {number} power 弓兵の剣（ポイント。強さの数字）
 * @param {number} t 現れる時刻（ms。すぐ現れる）
 * @returns {void}
 */
export function spawnArcher(roster, home, heroId, power, t) {
  const list = roster.ranked.attack || (roster.ranked.attack = []);
  const unit = createTroopUnit('attack', list.length, home.x, home.y, t, 0);
  unit.elite = true;
  unit.points = power;
  unit.hero = heroId;
  unit.heroPower = power;
  unit.archer = true;
  roster.units.push(unit);
  list.push(unit);
  sortRanked(list, 'attack');
}

/**
 * 金貨が換わった弓兵の兵を、種類 `attack` の名簿に家の数だけ足す（印 `archer`・`bowman`。英雄・精鋭の印は持たない。大きさは兵と同じ）。
 * 家は城の体の位置（陣地の家ではなく、下駄 `homeBase` も足さない）。番号は `attack` の今いる兵の続き。
 * `archer` の印を持つので、前からの並びはエルフの弓兵と同じく一番後ろで、人数の表示の元にも石化・魅了（小）・デスの兵の選びにも入らない。
 * @param {TroopRoster} roster 名簿（その場で書き換える）
 * @param {ReadonlyArray<{x: number, y: number}>} homes 体ごとの家の足元の位置
 * @param {readonly number[]} points 体ごとのポイント（矢の量。homes と同じ順で、1 以上）
 * @param {number} t 現れる時刻（ms。すぐ現れる）
 * @returns {void}
 */
export function spawnBowmen(roster, homes, points, t) {
  const list = roster.ranked.attack || (roster.ranked.attack = []);
  homes.forEach((home, i) => {
    const unit = createTroopUnit('attack', list.length, home.x, home.y, t, 0);
    unit.size = roster.layout.kindSizes.attack ?? 0;
    unit.points = points[i];
    unit.archer = true;
    unit.bowman = true;
    roster.units.push(unit);
    list.push(unit);
  });
  sortRanked(list, 'attack');
}

/**
 * 金貨が換わった弓兵の兵が全員見えなくなる時刻（終わり方の決まった兵の `doneAt` の最大）と、終わり方のまだない兵（当たらずに戦場に残る兵）がいるかを求める。
 * 城の体を戻す時刻を決めるのに使う（城と名簿に同じ弓兵が見えないように）。
 * @param {TroopRoster} roster 名簿
 * @returns {{at: number, idle: boolean}} `at` は時刻（ms。いなければ 0）、`idle` は終わり方のない兵がいれば真
 */
export function bowmenGoneAt(roster) {
  let at = 0;
  let idle = false;
  for (const unit of roster.units) {
    if (!unit.bowman) continue;
    if (unit.end === null) idle = true;
    else at = Math.max(at, unit.end.doneAt);
  }
  return { at, idle };
}

/**
 * 当たらずに戦場に残っている、金貨が換わった弓兵の兵を、時刻 `by` までに城へ帰して消す（手が空いた時刻から `returnMs` 以内で走る。`by` に間に合わなければ `by` に消える）。
 * 段がすべて組み上がった後、`finishTroops` より前に呼ぶ（段の中で呼ぶと、その段の当たりの記録に混ざる）。
 * @param {TroopRoster} roster 名簿（その場で書き換える）
 * @param {number} by 消し終える時刻（ms）
 * @returns {void}
 */
export function recallBowmen(roster, by) {
  const { castleEntryX, fallOutY } = roster.layout;
  for (const unit of roster.units) {
    if (!unit.bowman || unit.end !== null) continue;
    const start = unit.freeAt;
    if (by > start) addTroopLeg(unit, start, castleEntryX, contactY(roster, unit.y), Math.min(BATTLE_ANIM.returnMs, by - start));
    setTroopEnd(unit, 'vanish', Math.min(by, unit.freeAt), fallOutY);
  }
}

/**
 * 種類 kind の兵のうち、番号（index）が first 以上 first + count 未満の兵に自動兵士の印を付ける（見た目だけの印。動き・時刻・結果は変えない）。
 * first は、解けた石像の兵が番号の前にいるターン（自動兵士がその後ろの番号になるとき）に使う。
 * @param {TroopRoster} roster 名簿（その場で書き換える）
 * @param {string} kind 種類
 * @param {number} count 印を付ける数（番号 first から first + count − 1。0 以下なら何もしない）
 * @param {number} [first] 印を付け始める番号（省くと 0）
 * @returns {void}
 */
export function markAutoTroops(roster, kind, count, first = 0) {
  const list = roster.ranked[kind];
  if (!list || count <= 0) return;
  for (const unit of list) {
    if (unit.index >= first && unit.index < first + count) unit.auto = true;
  }
}

/**
 * 種類 kind の兵のうち、指定の番号の兵に印 `converted`（行き先が変わった兵・束の付け替えで元のゲージから替わった兵。精鋭の印と一緒に付くことがある）を付ける（見た目だけの印。動き・時刻・当たる順・結果は変えない）。
 * @param {TroopRoster} roster 名簿（その場で書き換える）
 * @param {string} kind 種類
 * @param {readonly number[]} indexes 印を付ける兵の番号（番号がいない兵は無視する）
 * @returns {void}
 */
export function markConvertedTroops(roster, kind, indexes) {
  const list = roster.ranked[kind];
  if (!list || indexes.length === 0) return;
  const marked = new Set(indexes);
  for (const unit of list) {
    if (marked.has(unit.index)) unit.converted = true;
  }
}

/**
 * 種類 kind の兵のうち、番号（index）の大きい方から count 体（いる数まで）を名簿から取り除く。
 * 番号が 0 から続く段取りの間の名簿で使う前提。家の位置は番号だけで決まる（campSlot）ので、残った兵は動かない。
 * @param {TroopRoster} roster 名簿（その場で書き換える）
 * @param {string} kind 種類
 * @param {number} count 取り除く数（0 以下なら何もしない）
 * @returns {void}
 */
export function removeTroops(roster, kind, count) {
  const list = roster.ranked[kind];
  if (!list || count <= 0) return;
  const removed = new Set([...list].sort((a, b) => b.index - a.index).slice(0, count));
  roster.units = roster.units.filter((u) => !removed.has(u));
  roster.ranked[kind] = list.filter((u) => !removed.has(u));
}

/**
 * 段取りの間に、種類の兵を count 体、陣地の中心（fromX, fromY）から家へ跳ばせて足す。
 * 兵は t（に1体ごとの遅れとずれ）から、ずれた長さで家へ 1本の脚で動く。家の番号は、その種類のすでにいる兵の続き。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類（attack・defense・heal・enemy・enemyGuard・flame・minion・minionBorn。陣地は CAMP_OF の表）
 * @param {number} count 人数（0 以下なら何もしない）
 * @param {number} fromX 飛び出す位置の x
 * @param {number} fromY 飛び出す位置の足元の y
 * @param {number} t 跳び始める時刻（ms）
 * @param {number} moveMs 家へ跳ぶ時間（ms）
 * @param {number} [elites] 足す count 体のうち、後ろの（番号の大きい方の）何体を精鋭にするか（省くと 0。count を超えない）
 * @param {number} [elitePoints] 精鋭1体のポイント（省くと 1。精鋭がいるときは 2 以上）
 * @param {string|null} [hero] 姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値）（省くと null。null でなければ、足す最後の1体（精鋭）が英雄の印・強さの数字（`elitePoints`）を持つ）
 * @param {boolean} [converted] 行き先が変わった兵・束の付け替えで元のゲージから替わった兵か（精鋭の印と一緒に付くことがある。省くと false。真なら足す全員に印 `converted` を付ける）
 * @returns {number} 全員が家に着く時刻（ms。count が 0 以下なら t）
 * @throws {Error} 未知の種類のとき
 */
export function landTroops(roster, kind, count, fromX, fromY, t, moveMs, elites = 0, elitePoints = 1, hero = null, converted = false) {
  const { landStaggerMs, landStaggerMaxMs, landJitterMs, speedSpread } = BATTLE_ANIM;
  return jumpTroops(
    'landTroops', roster, kind, count, null, fromX, fromY, t, moveMs,
    landStaggerMs, landStaggerMaxMs, landJitterMs, speedSpread, elites, elitePoints, hero, converted,
  );
}

/**
 * 種類 kind の兵の精鋭の印と英雄の印をすべて消し（ふつうの兵に戻し、ポイントを 1・大きさを種類の大きさにする）、前からの並びを並べ直す。
 * 動き・時刻は変えない（段取りの間の名簿に使う）。
 * @param {TroopRoster} roster 名簿（その場で書き換える）
 * @param {string} kind 種類
 * @returns {boolean} 消した精鋭がいれば true
 */
export function clearEliteTroops(roster, kind) {
  const list = roster.ranked[kind];
  if (!list) return false;
  let cleared = false;
  for (const unit of list) {
    if (!unit.elite) continue;
    unit.elite = false;
    unit.hero = null;
    unit.heroPower = 0;
    unit.pierce = false;
    unit.bulwark = false;
    unit.size = roster.layout.kindSizes[kind] ?? 0;
    unit.points = 1;
    cleared = true;
  }
  if (cleared) sortRanked(list, kind);
  return cleared;
}

/**
 * 種類の兵を count 体、(fromX, fromY) から家へ1本の脚で動かして足す（landTroops・enterTroops の共通部分）。
 * @param {string} name 呼び出し元の名前（Error の文の頭）
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類
 * @param {number} count 人数（0 以下なら何もしない）
 * @param {Array<{points: number, wounded: boolean}>|null} bodies 体ごとのポイントと始めから傷ついているか（前から。count 体分。null なら全員 1 ポイントで傷なし）
 * @param {number} fromX 飛び出す位置の x
 * @param {number|null} fromY 飛び出す位置の足元の y（null なら兵ごとの家の y）
 * @param {number} t 動き始める時刻（ms）
 * @param {number} moveMs 家へ動く時間（ms）
 * @param {number} staggerMs 1体ごとの遅れ（ms）
 * @param {number} maxMs 遅れの広がり全体の上限（ms）
 * @param {number} jitterMs 兵ごとの動き出しのずれの最大（ms。0 ならずれなし）
 * @param {number} spread 動きの長さのばらつきの幅（割合。0 ならずれなし）
 * @param {number} [elites] 足す count 体のうち後ろの何体を精鋭にするか（省くと 0。`bodies` を渡すときは使わない）
 * @param {number} [elitePoints] 精鋭1体のポイント（省くと 1）
 * @param {string|null} [hero] 姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値）（省くと null。null でなければ、足す最後の1体（精鋭）に英雄の印・強さの数字（`elitePoints`）を入れる）
 * @param {boolean} [converted] 印 `converted`（行き先が変わった兵・束の付け替えで元のゲージから替わった兵）を全員に付けるか（省くと false）
 * @returns {number} 全員が家に着く時刻（ms。全員の「t＋遅れ＋長さ」の最大。count が 0 以下なら t）
 * @throws {Error} 未知の種類のとき
 */
function jumpTroops(name, roster, kind, count, bodies, fromX, fromY, t, moveMs, staggerMs, maxMs, jitterMs, spread, elites = 0, elitePoints = 1, hero = null, converted = false) {
  const campName = CAMP_OF[kind];
  if (campName === undefined) throw new Error(`${name}: 未知の種類 ${kind}`);
  const list = roster.ranked[kind] || (roster.ranked[kind] = []);
  const first = list.length;
  const n = Math.max(0, count);
  const ids = [];
  for (let i = 0; i < n; i++) ids.push({ kind, index: first + i });
  const delays = launchDelays(ids, staggerMs, maxMs, jitterMs);
  let end = t;
  for (let i = 0; i < n; i++) {
    const index = first + i;
    const home = homeOf(name, roster.layout, campName, index + (roster.homeBase[kind] ?? 0));
    const start = t + delays[i];
    const ms = legMs(kind, index, moveMs, spread);
    const unit = createTroopUnit(kind, index, home.x, home.y, start, 0);
    unit.size = roster.layout.kindSizes[kind] ?? 0;
    unit.converted = converted;
    unit.x = fromX;
    unit.y = fromY === null ? home.y : fromY;
    if (bodies !== null) {
      unit.points = bodies[i].points;
      if (bodies[i].wounded) unit.woundAt = start;
    }
    if (i >= n - elites) {
      unit.elite = true;
      unit.points = elitePoints;
      if (hero !== null && i === n - 1) {
        unit.hero = hero;
        unit.heroPower = elitePoints;
      }
    }
    addTroopLeg(unit, start, home.x, home.y, ms);
    roster.units.push(unit);
    list.push(unit);
    end = Math.max(end, start + ms);
  }
  sortRanked(list, kind);
  return end;
}

/**
 * 放った兵のうち残り火で燃える兵を、玉の位置 (fromX, fromY) から炎の家（番号 `slots`。`troopHome`）へ跳ばせ、着いて burnMs 後にその場で消える兵として足す。
 * 前からの並び（`ranked`）には入れない（段取りの間の数・攻防へ渡す数に混ぜない）。遅れとずれは `landTroops` と同じ。
 * @param {TroopRoster} roster 名簿（`units` にだけ足す）
 * @param {string} kind 種類（`OWN_KINDS` の1つ）
 * @param {readonly number[]} slots 炎の番号（燃える人数分。前から）
 * @param {number} fromX 飛び出す位置の x
 * @param {number} fromY 飛び出す位置の足元の y
 * @param {number} t 跳び始める時刻（ms）
 * @param {number} moveMs 家へ跳ぶ時間（ms）
 * @param {number} burnMs 着いてから消えるまでの時間（ms）
 * @param {number} [elites] slots のうち後ろの何体を精鋭にするか（省くと 0）
 * @param {number} [elitePoints] 精鋭1体のポイント（省くと 1）
 * @param {string|null} [hero] 姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値）（省くと null。null でなければ、最後の1体（精鋭）が英雄の印・強さの数字を持つ）
 * @param {boolean} [converted] 印 `converted`（行き先が変わった兵・束の付け替えで元のゲージから替わった兵。精鋭の印と一緒に付くことがある）を全員に付けるか（省くと false）
 * @returns {number[]} 兵ごとの消える時刻（ms。slots と同じ順）
 */
export function burnLandingTroops(roster, kind, slots, fromX, fromY, t, moveMs, burnMs, elites = 0, elitePoints = 1, hero = null, converted = false) {
  const { landStaggerMs, landStaggerMaxMs, landJitterMs, speedSpread } = BATTLE_ANIM;
  const n = slots.length;
  const delays = launchDelays(slots.map((index) => ({ kind, index })), landStaggerMs, landStaggerMaxMs, landJitterMs);
  return slots.map((slot, i) => {
    const home = troopHome(roster, kind, slot);
    const start = t + delays[i];
    const unit = createTroopUnit(kind, slot, home.x, home.y, start, 0);
    unit.size = roster.layout.kindSizes[kind] ?? 0;
    unit.converted = converted;
    unit.x = fromX;
    unit.y = fromY;
    if (i >= n - elites) {
      unit.elite = true;
      unit.points = elitePoints;
      if (hero !== null && i === n - 1) {
        unit.hero = hero;
        unit.heroPower = elitePoints;
      }
    }
    addTroopLeg(unit, start, home.x, home.y, legMs(kind, slot, moveMs, speedSpread));
    setTroopEnd(unit, 'vanish', unit.freeAt + burnMs, roster.layout.fallOutY);
    roster.units.push(unit);
    return unit.end.time;
  });
}

/**
 * 残り火で燃える自動兵士を、炎の家（番号 `slots`）にその場で濃くなって現し、現れきって burnMs 後にその場で消える兵として足す。
 * 前からの並び（`ranked`）には入れない。
 * @param {TroopRoster} roster 名簿（`units` にだけ足す）
 * @param {string} kind 種類（`OWN_KINDS` の1つ）
 * @param {readonly number[]} slots 炎の番号（燃える人数分。1 つ以上）
 * @param {number} t 現れ始める時刻（ms）
 * @param {number} appearMs 濃くなる時間（ms）
 * @param {number} burnMs 現れきってから消えるまでの時間（ms）
 * @returns {{endAt: number, x: number, y: number}} 消える時刻と、燃える兵の体の中ほどの平均の位置（「−N」の印を出す所）
 */
export function burnAppearTroops(roster, kind, slots, t, appearMs, burnMs) {
  const endAt = t + appearMs + burnMs;
  let x = 0;
  let y = 0;
  for (const slot of slots) {
    const home = troopHome(roster, kind, slot);
    const unit = createTroopUnit(kind, slot, home.x, home.y, t, appearMs);
    unit.size = roster.layout.kindSizes[kind] ?? 0;
    unit.auto = true;
    setTroopEnd(unit, 'vanish', endAt, roster.layout.fallOutY);
    roster.units.push(unit);
    x += home.x;
    y += home.y - (unit.size > 0 ? unit.size : roster.layout.size) / 2;
  }
  return { endAt, x: x / slots.length, y: y / slots.length };
}

/**
 * 敵の側の兵を体の並び bodies の数だけ、画面の外・口（fromX, fromY）から陣地の家へ跳ねながら動かして足す。
 * 体ごとのポイントを持たせ、始めから傷ついた体は現れる時刻に傷ついた姿にする。動きの長さのばらつきは入れない。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類（enemy・enemyGuard・flame・minionBorn。陣地は CAMP_OF の表）
 * @param {Array<{points: number, wounded: boolean}>} bodies 体ごとのポイントと始めから傷ついているか（前から。空なら何もしない）
 * @param {number} fromX 出る位置の x
 * @param {number|null} fromY 出る位置の足元の y（null なら兵ごとの家の y）
 * @param {number} t 出始める時刻（ms）
 * @param {number} moveMs 家へ動く時間（ms）
 * @returns {number} 全員が家に着く時刻（ms。bodies が空なら t）
 * @throws {Error} 未知の種類のとき
 */
export function enterTroops(roster, kind, bodies, fromX, fromY, t, moveMs) {
  const { moveStaggerMs, moveStaggerMaxMs } = BATTLE_ANIM;
  return jumpTroops(
    'enterTroops', roster, kind, bodies.length, bodies, fromX, fromY, t, moveMs,
    moveStaggerMs, moveStaggerMaxMs, 0, 0,
  );
}

/**
 * まだ終わっていない fromKind の兵を前から bodies.length 体選んで時刻 t に「その場で消える」にし、
 * それぞれのいた位置から kind の兵を1体ずつ、遅れなし（同じ時刻）で陣地の家へ跳ねながら動かして足す（総攻撃で軍勢の兵が剣の兵になる）。
 * 体ごとのポイントと傷ついた姿は bodies の順（前から）で渡す。動きの長さのばらつきは入れない。
 * @param {TroopRoster} roster 名簿
 * @param {string} fromKind 入れ替わる元の兵の種類（まだ終わっていない兵が前から選ばれる）
 * @param {string} kind 出す兵の種類（陣地は CAMP_OF の表）
 * @param {Array<{points: number, wounded: boolean}>} bodies 体ごとのポイントと始めから傷ついているか（前から。空なら何もしない）
 * @param {number} t 入れ替わる時刻（ms）
 * @param {number} moveMs 家へ動く時間（ms）
 * @returns {number} 全員が家に着く時刻（ms。bodies が空なら t）
 * @throws {Error} fromKind の兵が足りないとき、未知の種類のとき
 */
export function swapTroops(roster, fromKind, kind, bodies, t, moveMs) {
  const active = activeOf(roster, fromKind);
  if (bodies.length > active.length) {
    throw new Error(`swapTroops: ${fromKind} が足りません（必要 ${bodies.length}、いる ${active.length}）`);
  }
  let end = t;
  for (let k = 0; k < bodies.length; k++) {
    const from = active[k];
    setTroopEnd(from, 'vanish', t, roster.layout.fallOutY);
    end = Math.max(end, jumpTroops(
      'swapTroops', roster, kind, 1, [bodies[k]], from.x, from.y, t, moveMs,
      0, 0, 0, 0,
    ));
  }
  return end;
}

/**
 * 種類の兵を、決まった足元の位置に時刻 t から置く。渡した順を前からの並びにする（並べ替えない。陣地は使わない）。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類
 * @param {Array<{x: number, y: number, size?: number, points?: number, wounded?: boolean, elite?: boolean}>} points 足元の位置・描く大きさ・体のポイント（既定 1）・始めから傷ついているか（真なら現れる時刻 t に傷つく）・精鋭の印（真なら精鋭。既定は付けない）（前から）
 * @param {number} t 現れる時刻（ms）
 * @returns {void}
 */
export function placeTroops(roster, kind, points, t) {
  const list = roster.ranked[kind] || (roster.ranked[kind] = []);
  const first = list.length;
  for (let k = 0; k < points.length; k++) {
    const p = points[k];
    const unit = createTroopUnit(kind, first + k, p.x, p.y, t, 0);
    unit.size = p.size ?? 0;
    unit.points = p.points ?? 1;
    if (p.wounded === true) unit.woundAt = t;
    if (p.elite === true) unit.elite = true;
    roster.units.push(unit);
    list.push(unit);
  }
}

/**
 * まだ終わっていない kind の兵を前から times.length 体選び、k 番目を times[k]（と動きの終わりの遅い方）に落とす。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類
 * @param {number[]} times 落とす時刻（ms。前から順）
 * @returns {import('./troopMotion.js').TroopUnit[]} 選んだ兵（前から）
 * @throws {Error} 兵が足りないとき
 */
export function popTroops(roster, kind, times) {
  const active = activeOf(roster, kind);
  if (times.length > active.length) {
    throw new Error(`popTroops: ${kind} が足りません（必要 ${times.length}、いる ${active.length}）`);
  }
  const chosen = active.slice(0, times.length);
  for (let k = 0; k < chosen.length; k++) {
    const unit = chosen[k];
    setTroopEnd(unit, troopHitEnd(kind), Math.max(times[k], unit.freeAt), fallOutOf(roster, unit));
  }
  return chosen;
}

/**
 * まだ終わっていない kind の兵を前から、amount ポイントぶん使う（`spendFromFront`）。
 * 選んだ兵の数 n の時刻 `timesOf(n)` の k 番目（と兵の `freeAt` の遅い方）に、その兵の使う分だけポイントを減らす
 * （0 になれば跳ねて落ち、残れば傷ついた姿で残る）。動かさない。1体1ポイントなら `popTroops` と同じ。
 * 先頭で受け止める勇者の兵（`bulwark`）は飛ばす（敵の打撃で剣を前から使うときに、勇者は打たれない）。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類
 * @param {number} amount 使うポイントの量
 * @param {function(number): number[]} timesOf 選んだ兵の数 n → 使う時刻（ms）の並び（n 個。前から順）
 * @returns {Array<{unit: import('./troopMotion.js').TroopUnit, time: number, points: number}>} 使った兵・その時刻・使ったポイント（前から）
 * @throws {Error} ポイントが足りないとき
 */
export function spendFront(roster, kind, amount, timesOf) {
  const active = activeOf(roster, kind).filter((u) => !u.bulwark);
  const picks = spendFromFront(active.map((u) => u.points), Math.max(0, amount));
  const times = timesOf(picks.length);
  return picks.map((pick, k) => {
    const unit = active[pick.index];
    const time = Math.max(times[k], unit.freeAt);
    spendTroopPoints(unit, pick.points, time, fallOutOf(roster, unit));
    return { unit, time, points: pick.points };
  });
}

/**
 * kind の前から並んだ兵が、partnerKind の前から並んだ兵と count ポイントぶんだけ消し合う（`matchPoints` の組を当たる順に）。
 * 進む側の兵ごとに1回の当たりになり、その兵は最初の組の相手の手前へ1本の脚で進む（遅れの番号は進む側の兵ごと）。
 * 着いた時刻に、各相手をその組のポイントだけ減らし（0 になれば落ち、残れば傷つく）、自分は組の合計だけ減らす（0 になれば落ち、残れば傷つく）。
 * 1体1ポイントなら count 組の1対1で、2体とも着いた時刻に終わる。行き先の y は相手の y。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 進む側の種類
 * @param {string} partnerKind 相手の種類
 * @param {number} count 当てるポイントの量
 * @param {number} t 段の始め（ms）
 * @param {number} moveMs 進む時間（ms）
 * @param {string} [pace] 遅れの決め方（`'move'`＝移動の遅れ、`'hit'`＝敵に当たる間隔。省くと `'move'`）
 * @returns {TroopHit[]} 当たり（着く時刻の昇順。同じ時刻は当たった順）
 * @throws {Error} どちらかのポイントが足りないとき、pace が未知のとき
 */
export function chargePairs(roster, kind, partnerKind, count, t, moveMs, pace = 'move') {
  const squad = activeOf(roster, kind);
  const partners = activeOf(roster, partnerKind);
  const pairs = matchPoints(
    squad.map((u) => u.points),
    partners.map((u) => u.points),
    Math.max(0, count),
  );
  /** @type {Array<{a: number, pairs: import('./pointMatch.js').PointPair[]}>} */
  const groups = [];
  for (const pair of pairs) {
    const last = groups.length > 0 ? groups[groups.length - 1] : null;
    if (last !== null && last.a === pair.a) {
      last.pairs.push(pair);
    } else {
      groups.push({ a: pair.a, pairs: [pair] });
    }
  }
  const m = groups.length;
  /** @type {TroopHit[]} */
  const hits = [];
  groups.forEach((group, k) => {
    const unit = squad[group.a];
    const first = partners[group.pairs[0].b];
    const side = first.x >= unit.x ? 1 : -1;
    const start = Math.max(t + chargeDelay(pace, k, m), unit.freeAt);
    addTroopLeg(unit, start, first.x - side * roster.layout.contactGap, first.y, moveMs);
    const total = group.pairs.reduce((sum, pair) => sum + pair.points, 0);
    spendTroopPoints(unit, total, unit.freeAt, fallOutOf(roster, unit));
    const time = unit.freeAt;
    const bodies = group.pairs.map((pair) => {
      const partner = partners[pair.b];
      const bodyTime = Math.max(time, partner.freeAt);
      spendTroopPoints(partner, pair.points, bodyTime, fallOutOf(roster, partner));
      return { unit: partner, time: bodyTime };
    });
    hits.push({ time, points: total, unit, bodies });
  });
  return hits.sort((a, b) => a.time - b.time);
}

/**
 * 行進の段。kind と partnerKind の前から並んだ兵が、pairs ポイントぶん（`matchPoints`）消し合う組になる。
 * 進む側の k 体目に組があれば、最初の組の相手が（まだ踏み出していなければ）前へ踏み出し、自分はその手前まで進む。
 * 2つ目以降の組の相手は、最初の相手の踏み出した位置へ同じ開始と長さで進む（すでに踏み出した相手は動かさない）。
 * 組は名簿の `contacts` に足す（相打ちの段が読む）。組でない兵は家から advanceX だけ進む。1体1ポイントなら pairs 組の1対1。
 * ただし組でない先頭で受け止める勇者の兵（`bulwark`）は、今いる所より後ろへは下がらない（行き先の x は、家から advanceX 進んだ所と今いる所の、進む向きで先の方）。
 * 動きの長さのばらつきを入れる。
 * @param {TroopRoster} roster 名簿
 * @param {{ kind: string, partnerKind: string, pairs: number, dir: number, advanceX: number, t: number, moveScale?: number, partnerScale?: number }} spec
 *   kind＝進む側、partnerKind＝相手、pairs＝消し合うポイントの量（1体1ポイントなら組の数）、dir＝進む向き（右 1・左 -1）、advanceX＝組でない兵が進む距離、t＝段の始め、
 *   moveScale＝進む側の脚の長さの倍率（省くと 1）、partnerScale＝相手の踏み出しの脚の長さの倍率（省くと 1。1 のとき、どの時刻・長さも倍率のなかった今と同じ）
 * @returns {number} 段の長さ（全員の「遅れ＋長さ」の最大。兵がいなければ marchMs。ms）
 * @throws {Error} 量に対してポイントが足りないとき
 */
export function marchSquad(roster, spec) {
  const { kind, partnerKind, pairs, dir, advanceX, t } = spec;
  const moveScale = spec.moveScale ?? 1;
  const partnerScale = spec.partnerScale ?? 1;
  const { marchMs, moveStaggerMs, moveStaggerMaxMs, moveJitterMs, speedSpread } = BATTLE_ANIM;
  const squad = activeOf(roster, kind);
  const partners = activeOf(roster, partnerKind);
  const matched = matchPoints(
    squad.map((u) => u.points),
    partners.map((u) => u.points),
    Math.max(0, pairs),
  );
  const n = squad.length;
  const delays = launchDelays(squad, moveStaggerMs, moveStaggerMaxMs, moveJitterMs);
  /** 踏み出した相手 → 踏み出した位置の x */
  const stepped = new Map();
  let span = marchMs;
  for (let k = 0; k < n; k++) {
    const unit = squad[k];
    const delay = delays[k];
    const baseMs = legMs(unit.kind, unit.index, marchMs, speedSpread);
    const ms = baseMs * moveScale;
    const partnerMs = baseMs * partnerScale;
    const mine = matched.filter((p) => p.a === k);
    let end = delay + ms;
    if (mine.length > 0) {
      let firstX = 0;
      let firstY = 0;
      mine.forEach((pair, j) => {
        const partner = partners[pair.b];
        let partnerX;
        if (stepped.has(partner)) {
          partnerX = stepped.get(partner);
        } else {
          partnerX = j === 0 ? partner.x - dir * roster.layout.blockStepX : firstX;
          const partnerStart = Math.max(t + delay, partner.freeAt);
          addTroopLeg(partner, partnerStart, partnerX, partner.y, partnerMs);
          stepped.set(partner, partnerX);
          end = Math.max(end, delay + partnerMs);
        }
        if (j === 0) {
          firstX = partnerX;
          firstY = partner.y;
        }
        roster.contacts.push({ unit, partner, points: pair.points });
      });
      const start = Math.max(t + delay, unit.freeAt);
      addTroopLeg(unit, start, firstX - dir * roster.layout.contactGap, firstY, ms);
    } else {
      const start = Math.max(t + delay, unit.freeAt);
      const ahead = unit.homeX + dir * advanceX;
      const toX = unit.bulwark && dir * (unit.x - ahead) > 0 ? unit.x : ahead;
      addTroopLeg(unit, start, toX, unit.y, ms);
    }
    span = k === 0 ? end : Math.max(span, end);
  }
  return span;
}

/**
 * 相打ちの段。名簿の `contacts` のうち進む側の種類が kind の組（両方とも終わっていないもの）を前から、ポイントの合計が amount になるまで選び、
 * 前から遅らせて両方のポイントを組のぶん減らす（0 になれば跳ねて落ち、残れば傷ついた姿で残る）。選んだ組は `contacts` から除く。
 * 最後の組は「amount − それまでの合計」だけ消し合う（消し合う合計は amount を超えない）。
 * 進む側が自軍の兵のとき、同じ兵の組は同じ時刻に消し合い（遅れの番号は兵ごと。精鋭が複数の体と1回でぶつかる）、その兵は組の合計を1回で減らす（組ごとに減らすと最初の組で終わり方が決まり、2つ目で Error になる）。
 * 進む側が敵の側のときは組ごとの時刻。1体1ポイントなら組ごとの時刻・量で、今と同じ。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 進む側の種類
 * @param {number} amount 相打ちで消し合うポイントの量（1体1ポイントなら組の数）
 * @param {number} t 段の始め（ms）
 * @returns {number} 遅れの広がり（ms）
 */
export function clashPairs(roster, kind, amount, t) {
  const { fallStaggerMs, fallStaggerMaxMs } = BATTLE_ANIM;
  /** @type {Array<{contact: TroopContact, points: number}>} */
  const chosen = [];
  let sum = 0;
  for (const contact of roster.contacts) {
    if (sum >= amount) break;
    if (contact.unit.kind !== kind || contact.unit.end !== null || contact.partner.end !== null) continue;
    const points = Math.min(contact.points, amount - sum);
    chosen.push({ contact, points });
    sum += points;
  }
  const byUnit = OWN_KINDS.includes(kind);
  /** @type {Map<import('./troopMotion.js').TroopUnit, number>} 進む側の兵 → 組の番号（自軍のとき遅れの番号と合計に使う） */
  const slotOf = new Map();
  if (byUnit) {
    for (const { contact } of chosen) {
      if (!slotOf.has(contact.unit)) slotOf.set(contact.unit, slotOf.size);
    }
  }
  const m = byUnit ? slotOf.size : chosen.length;
  /** @type {Map<import('./troopMotion.js').TroopUnit, number>} 自軍の兵 → 消し合う合計 */
  const unitTotals = new Map();
  chosen.forEach(({ contact, points }, k) => {
    const { unit, partner } = contact;
    const time = t + fallDelay(byUnit ? slotOf.get(unit) : k, m);
    if (byUnit) {
      unitTotals.set(unit, (unitTotals.get(unit) ?? 0) + points);
    } else {
      spendTroopPoints(unit, points, Math.max(time, unit.freeAt), fallOutOf(roster, unit));
    }
    spendTroopPoints(partner, points, Math.max(time, partner.freeAt), fallOutOf(roster, partner));
  });
  for (const [unit, total] of unitTotals) {
    const time = t + fallDelay(slotOf.get(unit), m);
    spendTroopPoints(unit, total, Math.max(time, unit.freeAt), fallOutOf(roster, unit));
  }
  const done = new Set(chosen.map((c) => c.contact));
  roster.contacts = roster.contacts.filter((c) => !done.has(c));
  return spreadOf(m, fallStaggerMs, fallStaggerMaxMs);
}

/**
 * まだ終わっていない kind の兵を前から count 体、targetX へ前から遅らせて移動させ、着いた時刻に跳ねて落ちさせる。
 * 行き先の y は、兵の今の y を陣地での高さの割合のまま、当たる・城に入るときの範囲（`contactTop`〜`contactBottom`）へ縮めたもの。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類
 * @param {number} count 動かす数（Infinity で全員）
 * @param {number|function(number): number} targetX 行き先の x（関数なら k 体目（0 から）の行き先を返す）
 * @param {number} t 段の始め（ms）
 * @param {number} moveMs 移動の時間（ms）
 * @param {string} [pace] 遅れの決め方（`'move'`＝移動の遅れ、`'hit'`＝敵に当たる間隔。省くと `'move'`）
 * @returns {number[]} 着く時刻の昇順の配列（1体も動かさなければ空）
 * @throws {Error} pace が未知のとき
 */
export function chargeTo(roster, kind, count, targetX, t, moveMs, pace = 'move') {
  const chosen = activeOf(roster, kind).slice(0, Math.max(0, count));
  const m = chosen.length;
  const arrivals = [];
  for (let k = 0; k < m; k++) {
    const unit = chosen[k];
    const start = Math.max(t + chargeDelay(pace, k, m), unit.freeAt);
    addTroopLeg(unit, start, typeof targetX === 'function' ? targetX(k) : targetX, contactY(roster, unit.y), moveMs);
    setTroopEnd(unit, troopHitEnd(kind), unit.freeAt, fallOutOf(roster, unit));
    arrivals.push(unit.freeAt);
  }
  return arrivals.sort((a, b) => a - b);
}

/**
 * まだ終わっていない kind の兵を前から amount ポイントぶん選び（`spendFromFront`）、`chargeTo` と同じ遅れ・脚で行き先へ進め、
 * 着いた時刻にその兵の使う分だけポイントを減らす（0 になれば跳ねて落ち、残れば傷ついた姿で残る）。1体1ポイントなら `chargeTo` と同じ。
 * 精鋭は1回の当たりで自分のポイントを、シールド・敵の守り → 敵の順に使う（境目の精鋭は守り・シールドの段で一部を使い、残りで次の段に敵へ当たる）。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類
 * @param {number} amount 使うポイントの量
 * @param {number} targetX 行き先の x
 * @param {number} t 段の始め（ms）
 * @param {number} moveMs 移動の時間（ms）
 * @param {string} [pace] 遅れの決め方（`'move'`＝移動の遅れ、`'hit'`＝敵に当たる間隔。省くと `'move'`）
 * @param {boolean} [keep] 真なら、着いた時刻に落ちたり傷ついたりせず、ポイントだけ減らして残る（`touchTroopPoints`。グリフォンが飛び去った後の空振りの剣（`flightShow.js` の `swingAtNothing`）が使い、残った兵は最後に使われなかった兵と一緒に城へ帰る。例外: 金貨が換わった弓兵の兵は、弓兵の受ける段が後に続くと `recallBowmen` で先に帰る）。省くと false（敵の体への当たりはいつも false）
 * @returns {TroopHit[]} 当たり（着く時刻の昇順。同じ時刻は前から。`bodies` は進んだ兵自身）
 * @throws {Error} ポイントが足りないとき、pace が未知のとき
 */
export function chargePoints(roster, kind, amount, targetX, t, moveMs, pace = 'move', keep = false) {
  const active = activeOf(roster, kind);
  const picks = spendFromFront(active.map((u) => u.points), Math.max(0, amount));
  const m = picks.length;
  /** @type {TroopHit[]} */
  const hits = [];
  for (let k = 0; k < m; k++) {
    const unit = active[picks[k].index];
    const start = Math.max(t + chargeDelay(pace, k, m), unit.freeAt);
    addTroopLeg(unit, start, targetX, contactY(roster, unit.y), moveMs);
    if (keep) {
      touchTroopPoints(unit, picks[k].points, unit.freeAt);
    } else {
      spendTroopPoints(unit, picks[k].points, unit.freeAt, fallOutOf(roster, unit));
    }
    hits.push({ time: unit.freeAt, points: picks[k].points, unit, bodies: [{ unit, time: unit.freeAt }] });
  }
  return hits.sort((a, b) => a.time - b.time);
}

/**
 * まだ終わっていない kind の兵を全員、城に入る位置へ前から遅らせて移動させ、着いた時刻に消す。
 * 行き先の y は、兵の今の y を陣地での高さの割合のまま、当たる・城に入るときの範囲（`contactTop`〜`contactBottom`）へ縮めたもの。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類
 * @param {number} t 段の始め（ms）
 * @param {number} moveMs 移動の基準の時間（ms。兵ごとにずれる）
 * @returns {Array<{time: number, points: number}>} 着く時刻（ms）とその兵の残りのポイント（時刻の昇順。1体も動かさなければ空）
 */
export function enterCastle(roster, kind, t, moveMs) {
  const { moveStaggerMs, moveStaggerMaxMs, moveJitterMs, speedSpread } = BATTLE_ANIM;
  const chosen = activeOf(roster, kind);
  const m = chosen.length;
  const delays = launchDelays(chosen, moveStaggerMs, moveStaggerMaxMs, moveJitterMs);
  const arrivals = [];
  for (let k = 0; k < m; k++) {
    const unit = chosen[k];
    const start = Math.max(t + delays[k], unit.freeAt);
    addTroopLeg(unit, start, roster.layout.castleEntryX, contactY(roster, unit.y), legMs(unit.kind, unit.index, moveMs, speedSpread));
    setTroopEnd(unit, 'vanish', unit.freeAt, roster.layout.fallOutY);
    arrivals.push({ time: unit.freeAt, points: unit.points });
  }
  return arrivals.sort((a, b) => a.time - b.time);
}

/**
 * まだ終わっていない kind の兵を全員、前から遅らせて右の画面の外（toX）へ走らせ、着いた時刻に消す。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類
 * @param {number} toX 行き先の x（画面の外）
 * @param {number} t 走り始める時刻（ms）
 * @param {number} moveMs 移動の基準の時間（ms。兵ごとにずれる）
 * @returns {void}
 */
export function exitTroops(roster, kind, toX, t, moveMs) {
  const { moveStaggerMs, moveStaggerMaxMs, moveJitterMs, speedSpread } = BATTLE_ANIM;
  const chosen = activeOf(roster, kind);
  const m = chosen.length;
  const delays = launchDelays(chosen, moveStaggerMs, moveStaggerMaxMs, moveJitterMs);
  for (let k = 0; k < m; k++) {
    const unit = chosen[k];
    const start = Math.max(t + delays[k], unit.freeAt);
    addTroopLeg(unit, start, toX, unit.y, legMs(unit.kind, unit.index, moveMs, speedSpread));
    setTroopEnd(unit, 'vanish', unit.freeAt, roster.layout.fallOutY);
  }
}

/**
 * 最後に、使われなかった兵の終わり方を決める。自軍は城へ帰って消え、敵の側（群れ・シールドを除く）は右の画面の外へ走って消える。
 * @param {TroopRoster} roster 名簿
 * @param {number} t 最後の段が終わった時刻（ms）
 * @returns {void}
 */
export function finishTroops(roster, t) {
  for (const kind of OWN_KINDS) {
    enterCastle(roster, kind, t, BATTLE_ANIM.returnMs);
  }
  for (const kind of ENEMY_RUNNERS) {
    exitTroops(roster, kind, roster.layout.offscreenX, t, BATTLE_ANIM.returnMs);
  }
}

/**
 * 全員が見えなくなる時刻（終わり方のある兵の `doneAt` の最大。いなければ 0）。
 * @param {TroopRoster} roster 名簿
 * @returns {number} 時刻（ms）
 */
export function rosterEndTime(roster) {
  let max = 0;
  for (const unit of roster.units) {
    if (unit.end !== null && unit.end.doneAt > max) max = unit.end.doneAt;
  }
  return max;
}

/**
 * ある種類の兵の終わり方の始まる時刻（人数が1減る時刻）の昇順の並び。
 * 当たって残りのポイントを使い切り、後で城へ帰った兵（`end.points` が 0 以下。ほかの終わり方の兵は 1 以上）は、
 * 終わり方の時刻の代わりに、ポイントを使い切った当たり（最後の `woundHits`）の時刻を返す（人数がその当たりの時刻に減る）。
 * 上振れ「ポイント − 人数」が当たりの間に下がらないため。
 * 城の弓兵の兵（`archer`）は数えない（人数の表示は剣のゲージの兵のまま）。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類
 * @returns {number[]} 時刻（ms）の昇順
 */
export function rosterEndTimes(roster, kind) {
  const list = roster.ranked[kind] || [];
  const times = [];
  for (const unit of list) {
    if (unit.archer || unit.end === null) continue;
    const hits = unit.woundHits;
    times.push(unit.end.points <= 0 && hits.length > 0 ? hits[hits.length - 1].time : unit.end.time);
  }
  return times.sort((a, b) => a - b);
}

/**
 * ある種類の兵のポイントが減る時刻と量の並び（傷ついた当たりの `woundHits` の `points` と、終わり方の `end.points`）。人数の表示値の元。
 * 城の弓兵の兵（`archer`）は数えない（人数の表示は剣のゲージの兵のまま）。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類
 * @returns {Array<{time: number, points: number}>} 時刻（ms）の昇順
 */
export function rosterPointDrops(roster, kind) {
  const list = roster.ranked[kind] || [];
  const drops = [];
  for (const unit of list) {
    if (unit.archer) continue;
    for (const hit of unit.woundHits) drops.push({ time: hit.time, points: hit.points });
    if (unit.end !== null) drops.push({ time: unit.end.time, points: unit.end.points });
  }
  return drops.sort((a, b) => a.time - b.time);
}

/**
 * まだ終わっていない kind の兵のうち、家の x が一番前の兵（自軍は家の x の最大、敵の側は最小。同じなら番号の小さい方）の、いまいる x を返す。
 * 精鋭は前からの並びで後ろへ回るので、並びの先頭ではなく家の位置で決める。
 * 城の弓兵の兵（`archer`）は数えない（陣地の兵ではないため）。先頭で受け止める勇者の兵（`bulwark`）も数えない（敵の駆け寄りの的にしない）。
 * @param {TroopRoster} roster 名簿
 * @param {string} kind 種類
 * @returns {number|null} 一番前の兵の x（終わっていない兵がいなければ null）
 */
export function frontTroopX(roster, kind) {
  const sign = OWN_KINDS.includes(kind) ? -1 : 1;
  let front = null;
  for (const unit of activeOf(roster, kind)) {
    if (unit.archer || unit.bulwark) continue;
    if (front === null || sign * (unit.homeX - front.homeX) < 0 || (unit.homeX === front.homeX && unit.index < front.index)) {
      front = unit;
    }
  }
  return front === null ? null : front.x;
}
