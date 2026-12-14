/**
 * 敵の側の兵（群れの敵の兵・炎）を画面の外・サラマンダーの口・軍勢の並んでいた場所から陣地の家へ出すことと、飛ぶもののない打撃の時刻（式はここだけ）と、
 * 当たった自軍の兵（盾・修理・剣）・城のヒットマークの記録を作る。描画も状態の変更もしない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { campSlot } from '../view/campSlots.js';
import { isWoundedBody, splitPoints } from '../view/bodyPoints.js';
import { addHitMark } from './hitMarks.js';
import { enemyPace } from './enemyShows.js';
import { enterTroops, spendFront, staggerDelay, swapTroops } from './troopRoster.js';

/**
 * 出る場所の名前 → 出る位置（x と足元の y。y が null なら兵ごとの家の y）を求める関数の表。
 * @type {Readonly<Record<string, function(import('./troopRoster.js').TroopRoster, import('../view/layout.js').BattleLayout, string): {x: number, y: number|null}>>}
 */
const ENTRANCES = Object.freeze({
  offscreen: (roster) => ({ x: roster.layout.offscreenX, y: null }),
  // 守りの兵は、攻撃の兵の後ろから同じくらいの間隔（家の x の差）で走ってくるので、走る間も重ならない
  offscreenBack: (roster) => ({
    x: roster.layout.offscreenX + (roster.layout.camps.enemyGuard.x - roster.layout.camps.enemy.x),
    y: null,
  }),
  mouth: (roster, battleLayout, typeId) => {
    const figures = battleLayout.enemyFigures;
    const figure = Object.prototype.hasOwnProperty.call(figures, typeId) ? figures[typeId] : null;
    if (figure === null || figure.mouth === null) {
      throw new Error(`enemyAttacks: 炎の出る口のない敵 ${typeId}`);
    }
    return { x: figure.mouth.x, y: figure.mouth.y };
  },
});

/**
 * 入れ替えて出る場所の表（出る場所の名前 → 入れ替える元の兵の種類）。この場所から出すときは、
 * 出す体の数（`splitPoints(amount, unit)` の数）の元の兵を前から その時刻に消し、同じ位置から出す兵を遅れなしで家へ跳ばす（`troopRoster.js` の `swapTroops`）。
 * 元の兵が1体1ポイントで置かれる敵（軍勢の兵）を前提にする。
 * @type {Readonly<Record<string, string>>}
 */
export const SWAP_ENTRANCES = Object.freeze({ legion: 'goblin' });

/**
 * 敵の側の兵を amount ポイントぶん、画面の外・口から陣地の家へ跳ねながら（炎は真っすぐ）動かして足す。
 * 動く時間は `BATTLE_ANIM.enterMs` に、その敵の `enemyPace(typeId).moveScale` を掛けたもの。
 * 出る場所が `SWAP_ENTRANCES` にあれば、元の兵（軍勢の兵）と入れ替えて出し、動く時間は `BATTLE_ANIM.legionSortieMs` に同じ倍率を掛けたもの。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {import('../view/layout.js').BattleLayout} battleLayout 最上段の配置（口の位置を読む）
 * @param {string} typeId 敵の種類の識別子
 * @param {string} kind 兵の種類（enemy・enemyGuard・flame）
 * @param {string} from 出る場所（offscreen・offscreenBack・mouth・legion）
 * @param {number} amount 出す量（ポイント）。体の数は `splitPoints(amount, unit)`（端数の体は前で傷ついた姿）
 * @param {number} unit 1体のポイント（1 以上の整数。1 なら amount 体）
 * @param {number} t 出始める時刻（ms）
 * @returns {number} 全員が家に着く時刻（ms。amount が 0 以下なら t）
 * @throws {Error} 未知の出る場所のとき・口のない敵から口を使うとき・入れ替える元の兵が足りないとき
 */
export function enterEnemyTroops(roster, battleLayout, typeId, kind, from, amount, unit, t) {
  const bodies = splitPoints(amount, unit).map((points) => ({ points, wounded: isWoundedBody(points, unit) }));
  if (Object.prototype.hasOwnProperty.call(SWAP_ENTRANCES, from)) {
    return swapTroops(roster, SWAP_ENTRANCES[from], kind, bodies, t, BATTLE_ANIM.legionSortieMs * enemyPace(typeId).moveScale);
  }
  const entrance = Object.prototype.hasOwnProperty.call(ENTRANCES, from) ? ENTRANCES[from] : null;
  if (entrance === null) throw new Error(`enemyAttacks: 未知の出る場所 ${from}`);
  const pos = entrance(roster, battleLayout, typeId);
  return enterTroops(roster, kind, bodies, pos.x, pos.y, t, BATTLE_ANIM.enterMs * enemyPace(typeId).moveScale);
}

/**
 * 打撃が1つずつ当たる時刻（k 番目は t に前からの遅れを足す。打撃の時刻の式の1か所）。
 * @param {number} count 打撃の数
 * @param {number} t 段の始め（ms）
 * @returns {number[]} 時刻（ms）の昇順
 */
export function strikeTimes(count, t) {
  const { strikeStaggerMs, strikeStaggerMaxMs } = BATTLE_ANIM;
  const times = [];
  for (let k = 0; k < count; k++) {
    times.push(t + staggerDelay(k, count, strikeStaggerMs, strikeStaggerMaxMs));
  }
  return times;
}

/**
 * 前からの kind の兵のポイントを amount だけ打撃の時刻に使い（精鋭は1回の打撃でそのポイントの分だけ止め、一部なら傷ついて残る）、
 * 打たれた兵の体の中心にヒットマークを記録する。1体1ポイントなら前から amount 体が跳ねて落ちる。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {import('./hitMarks.js').HitMarkList} marks ヒットマークの記録（足す）
 * @param {string} kind 打たれる兵の種類
 * @param {number} amount 打たれるポイントの量
 * @param {number} t 段の始め（ms）
 * @returns {number[]} 打たれた時刻（ms）。打たれた兵ごとで、必ず昇順とは限らない
 *   （兵の時刻は max(打撃の時刻, 兵の freeAt)。打撃の段では打たれる兵が家で止まっているので実際は昇順になる）
 * @throws {Error} ポイントが足りないとき
 */
export function strikeTroops(roster, marks, kind, amount, t) {
  const spent = spendFront(roster, kind, amount, (n) => strikeTimes(n, t));
  const hit = [];
  for (const { unit, time } of spent) {
    addHitMark(marks, unit.x, unit.y - roster.layout.size / 2, time);
    hit.push(time);
  }
  return hit;
}

/**
 * 城の当たりの範囲の中へ、打撃の時刻ごとにヒットマークを1つずつ記録する。
 * @param {import('./hitMarks.js').HitMarkList} marks ヒットマークの記録（足す）
 * @param {import('../view/layout.js').Rect} area 城の当たりの範囲
 * @param {number} count 打撃の数
 * @param {number} t 段の始め（ms）
 * @returns {number[]} 打たれた時刻（ms）の昇順
 */
export function strikeCastle(marks, area, count, t) {
  const times = strikeTimes(count, t);
  for (let k = 0; k < times.length; k++) {
    const slot = campSlot(area, k);
    addHitMark(marks, slot.x, slot.y, times[k]);
  }
  return times;
}
