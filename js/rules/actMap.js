/**
 * 責務: ACT の地図（段ごとの地点・敵・道）を種と ACT の行の番号から決め、選んだ道から次に行ける地点を求める純粋関数（ルール層）。
 * ★と段ごとに必ず入る敵は `stageOrder.js`・`starDraw.js` の並びをそのまま使う。乱数は呼ばず、何も覚えない。
 */
/**
 * 地図の決まり:
 * - 段（行）は ACT の中のステージ。1つの段の地点は全部同じ★で、同じ敵は並ばない。最後の段はボスの1か所。
 * - 段には、その段の「並びの敵」（`enemyTypeIdOfStage`）を必ず1つ入れ、残りを同じ★のほかの敵で埋める。★の波と敵の並びの決まりはここで決め直さない。
 * - 地点の数は、`actMap.widthMax`・その★の敵の種類の数・前の段から届く数（前の段の地点の数 × `actMap.exitsMax`）を超えない。2か所以上にできるときは必ず2か所以上にする。
 * - 道は1つの地点から1本以上 `actMap.exitsMax` 本以下で、交わらず、どの地点にも前の段から届く。
 * - 道 `route` は、段の順に選んだ地点の添字の並び。
 */
import { actPlaceOf, stageNumberAt } from './actPlace.js';
import { enemyTypeIdsOfStar, motionKeyOf } from './enemyTypes.js';
import { seededIndex, STREAM } from './seededIndex.js';
import { starDrawAt } from './starDraw.js';
import { enemyTypeIdOfStage } from './stageOrder.js';

/**
 * 地図の1つの地点（戦い1つ）。
 * @typedef {Object} MapNode
 * @property {string} typeId 敵の種類の識別子
 * @property {number[]} next 次の段の行ける地点の添字（小さい順。最後の段は空）
 */

/**
 * 地図の1つの段（ACT の中のステージ1つ）。
 * @typedef {Object} MapRow
 * @property {number} stageNumber 通しのステージの番号
 * @property {number|null} star ★（ボスの段は null）
 * @property {MapNode[]} nodes 地点（左から右の順）
 */

/**
 * ACT の地図。
 * @typedef {Object} ActMap
 * @property {number} act 画面の ACT N の N
 * @property {number[]} start 出発点の砦から行ける、最初の段の地点の添字
 * @property {MapRow[]} rows 段の並び（最初の戦いから順。最後がボス）
 */

/**
 * ルールの設定の形（このファイルで使う部分）。
 * @typedef {import('./stageOrder.js').StageOrderConfig & {actMap: Readonly<{widthMax: number, exitsMax: number}>}} ActMapConfig
 */

/**
 * 敵の並べ方の、避けたい事ごとの罰点（大きいほど強く避ける。選び方の決まりであり、強さの数値ではない）。
 * `sameAsBefore`＝道でつながった前の地点と同じ敵、`sameAsNextMain`＝次の段の並びの敵と同じ敵、`used`＝同じ地図にもう出ている敵（1回につき）、`sameMotion`＝同じ段に同じ動きの敵。
 * @type {Readonly<{sameAsBefore: number, sameAsNextMain: number, used: number, sameMotion: number}>}
 */
const PENALTY = Object.freeze({ sameAsBefore: 100, sameAsNextMain: 30, used: 5, sameMotion: 3 });

/**
 * 段の真ん中から数えた、地点の並びの位置（2か所の段なら −0.5・0.5、3か所の段なら −1・0・1）。
 * @param {number} index 地点の添字
 * @param {number} width 段の地点の数
 * @returns {number} 位置
 */
function placeInRow(index, width) {
  return index - (width - 1) / 2;
}

/**
 * 次の段の地点が隣か（段の真ん中から数えた位置の差が1まで）。地図を横切る長い道を作らないための決まり。
 * @param {number} index 前の段の地点の添字
 * @param {number} from 前の段の地点の数
 * @param {number} next 次の段の地点の添字
 * @param {number} to 次の段の地点の数
 * @returns {boolean} 隣なら true
 */
export function isNeighbor(index, from, next, to) {
  return Math.abs(placeInRow(index, from) - placeInRow(next, to)) <= 1;
}

/**
 * 前の段から次の段への、交わらない道の形を全部並べる。1つの形は、前の段の地点ごとの行き先の添字の並び。
 * 行き先は隣の地点（`isNeighbor`）だけ。左の地点から順に行き先の範囲を決め、次の地点の範囲は、前の範囲の右端か、その1つ右から始める（交わらず、飛ばす地点もない）。
 * @param {number} from 前の段の地点の数
 * @param {number} to 次の段の地点の数
 * @param {number} exitsMax 1つの地点から出る道の数の上限
 * @returns {number[][][]} 道の形の並び
 */
function pathShapes(from, to, exitsMax) {
  const shapes = [];
  const grow = (shape, start) => {
    for (let count = 1; count <= exitsMax && start + count <= to; count += 1) {
      const exits = Array.from({ length: count }, (_, i) => start + i);
      if (!exits.every((next) => isNeighbor(shape.length, from, next, to))) continue;
      const next = [...shape, exits];
      const end = start + count - 1;
      if (next.length === from) {
        if (end === to - 1) shapes.push(next);
        continue;
      }
      grow(next, end);
      if (end + 1 < to) grow(next, end + 1);
    }
  };
  grow([], 0);
  return shapes;
}

/**
 * 前の段から次の段への道を1つ決める。選べる場面が多くなるように、分かれ道のある地点が一番多い形の中から選ぶ。
 * @param {ActMapConfig} config ルールの設定
 * @param {number} seed 種（整数）
 * @param {number} stageNumber 次の段の通しのステージの番号
 * @param {number} from 前の段の地点の数
 * @param {number} to 次の段の地点の数
 * @returns {number[][]} 前の段の地点ごとの行き先の添字の並び
 */
function pathsOf(config, seed, stageNumber, from, to) {
  const shapes = pathShapes(from, to, config.actMap.exitsMax);
  const forksOf = (shape) => shape.filter((exits) => exits.length > 1).length;
  const most = Math.max(...shapes.map(forksOf));
  const pool = shapes.filter((shape) => forksOf(shape) === most);
  return pool[seededIndex(seed, STREAM.mapPath, stageNumber, pool.length)];
}

/**
 * 段の地点の数を決める。
 * @param {ActMapConfig} config ルールの設定
 * @param {number} seed 種（整数）
 * @param {number} stageNumber 通しのステージの番号
 * @param {number} from 前の段の地点の数
 * @param {number} kinds その★の敵の種類の数
 * @returns {number} 地点の数
 */
function widthOf(config, seed, stageNumber, from, kinds) {
  const most = Math.min(config.actMap.widthMax, kinds, from * config.actMap.exitsMax);
  if (most <= 2) return most;
  return 2 + seededIndex(seed, STREAM.mapWidth, stageNumber, most - 1);
}

/**
 * 敵の種類から width 個を選んで並べる並べ方を全部求める（`main` を必ず含む。同じ敵は重ならない）。
 * @param {readonly string[]} members 敵の種類の識別子
 * @param {string} main 必ず入れる敵
 * @param {number} width 並べる数
 * @returns {string[][]} 並べ方の並び
 */
function lineupsOf(members, main, width) {
  let lineups = [[]];
  for (let i = 0; i < width; i += 1) {
    lineups = lineups.flatMap((line) => members.filter((id) => !line.includes(id)).map((id) => [...line, id]));
  }
  return lineups.filter((line) => line.includes(main));
}

/**
 * 段の敵の並べ方を1つ決める（罰点 `PENALTY` の合計が一番小さい並べ方。同点は種で選ぶ）。
 * @param {ActMapConfig} config ルールの設定
 * @param {number} seed 種（整数）
 * @param {Object} row 段の決め方に要る値
 * @param {number} row.stageNumber 通しのステージの番号
 * @param {readonly string[]} row.members その★の敵の種類
 * @param {string} row.main その段の並びの敵
 * @param {string} row.nextMain 次の段の並びの敵（ボスを含む）
 * @param {number} row.width 地点の数
 * @param {MapNode[]} row.before 前の段の地点（道 `next` は決まっている。最初の段は空）
 * @param {Map<string, number>} row.used 地図に出ている敵の種類 → 回数
 * @returns {string[]} 左から右の敵の種類
 */
function enemiesOf(config, seed, row) {
  const penaltyOf = (line) => {
    let sum = 0;
    line.forEach((typeId, at) => {
      sum += PENALTY.sameAsBefore * row.before.filter((node) => node.typeId === typeId && node.next.includes(at)).length;
      if (typeId === row.main) return;
      if (typeId === row.nextMain) sum += PENALTY.sameAsNextMain;
      sum += PENALTY.used * (row.used.get(typeId) ?? 0);
    });
    const motions = new Set(line.map((typeId) => motionKeyOf(config.enemies[typeId])));
    return sum + PENALTY.sameMotion * (line.length - motions.size);
  };
  const scored = lineupsOf(row.members, row.main, row.width).map((line) => ({ line, penalty: penaltyOf(line) }));
  const least = Math.min(...scored.map((entry) => entry.penalty));
  const best = scored.filter((entry) => entry.penalty === least);
  return best[seededIndex(seed, STREAM.mapEnemy, row.stageNumber, best.length)].line;
}

/**
 * ACT の地図を決める（毎回新しいオブジェクト。種・ACT の行の番号・設定だけで決まる）。
 * @param {ActMapConfig} config ルールの設定
 * @param {number} seed 種（整数）
 * @param {number} actIndex ACT の表の行の番号（0 から）
 * @returns {ActMap} 地図
 * @throws {Error} ACT の行の番号が表の外のとき、`enemyTypeIdOfStage` が投げる条件のとき
 */
export function actMapOf(config, seed, actIndex) {
  const { firstStage, bossStage, act } = actPlaceOf(config.acts, stageNumberAt(config.acts, actIndex, 1));
  const mains = [];
  for (let n = firstStage; n <= bossStage; n += 1) mains.push(enemyTypeIdOfStage(config, seed, n));
  const used = new Map();
  for (const typeId of mains) used.set(typeId, (used.get(typeId) ?? 0) + 1);
  /** @type {MapRow[]} */
  const rows = [];
  let start = [];
  mains.forEach((main, at) => {
    const stageNumber = firstStage + at;
    const boss = stageNumber === bossStage;
    const star = boss ? null : starDrawAt(config.acts, seed, stageNumber);
    const members = boss ? [main] : enemyTypeIdsOfStar(config, actIndex, star);
    const before = at === 0 ? [] : rows[at - 1].nodes;
    const from = at === 0 ? 1 : before.length;
    const width = widthOf(config, seed, stageNumber, from, members.length);
    const paths = pathsOf(config, seed, stageNumber, from, width);
    if (at === 0) start = paths[0];
    before.forEach((node, i) => { node.next = paths[i]; });
    const line = enemiesOf(config, seed, { stageNumber, members, main, nextMain: mains[at + 1] ?? main, width, before, used });
    for (const typeId of line) if (typeId !== main) used.set(typeId, (used.get(typeId) ?? 0) + 1);
    rows.push({ stageNumber, star, nodes: line.map((typeId) => ({ typeId, next: [] })) });
  });
  return { act, start, rows };
}

/**
 * 選んだ道の先で、次に行ける地点の添字を求める。
 * @param {ActMap} map 地図
 * @param {readonly number[]} route 選んだ道（地図の上でつながっている並び）
 * @returns {number[]} 次の段の地点の添字（ボスまで選び終えていれば空）
 */
export function mapChoicesOf(map, route) {
  if (route.length === 0) return map.start;
  return map.rows[route.length - 1].nodes[route[route.length - 1]].next;
}

/**
 * 道が地図の上でつながっているか（どの1歩も、その前から行ける地点か）。
 * @param {ActMap} map 地図
 * @param {readonly number[]} route 調べる道
 * @returns {boolean} つながっていれば true
 */
export function isRouteOnMap(map, route) {
  return route.length <= map.rows.length && route.every((index, at) => mapChoicesOf(map, route.slice(0, at)).includes(index));
}

/**
 * 道を地図と length 段の長さに合わせる（先頭から、地図の上でつながっている所まで・length 段までを残し、足りない分は一番左の行ける地点で足す）。DEBUG のステージの移動・ルールの値の変更に使う。
 * @param {ActMap} map 地図
 * @param {readonly number[]} route 元の道
 * @param {number} length 合わせる長さ（地図の段の数以下）
 * @returns {number[]} 合わせた道
 */
export function routeFittedTo(map, route, length) {
  const fitted = [];
  for (const index of route.slice(0, length)) {
    if (!mapChoicesOf(map, fitted).includes(index)) break;
    fitted.push(index);
  }
  while (fitted.length < length) fitted.push(mapChoicesOf(map, fitted)[0]);
  return fitted;
}

/**
 * 段ごと・地点ごとに、選んだ道の上にあるか、まだ行けるかを求める（どちらでもない地点は、もう行けない）。
 * @param {ActMap} map 地図
 * @param {readonly number[]} route 選んだ道
 * @returns {boolean[][]} 段ごとの、地点ごとの答え
 */
export function mapReachOf(map, route) {
  let open = mapChoicesOf(map, route);
  return map.rows.map((row, at) => {
    if (at < route.length) return row.nodes.map((_, i) => i === route[at]);
    const here = open;
    open = here.flatMap((i) => row.nodes[i].next);
    return row.nodes.map((_, i) => here.includes(i));
  });
}
