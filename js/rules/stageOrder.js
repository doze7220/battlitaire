/**
 * ステージの番号と種から、そのステージの敵の種類（ボスのステージは ACT の表のボス）と、くじ袋の決まりの★では袋の何番目かを決める。
 * ステージ 1 から順に敵まで決めて並びを1つだけ覚える（計算結果の写し）。★は `starDraw.js`、★ごとの選び方（動きの組・くじ袋）は設定 `starOrders` の名前で表を引く。乱数は呼ばない。
 */
import { enemyMotionsOf, enemySpecOf, enemyTypeIdsOfStar, isBossSpec, motionKeyOf, poolTypeIdsOf } from './enemyTypes.js';
import { actPlaceOf, totalStagesOf } from './actPlace.js';
import { motionTypeIdOf } from './motionOrder.js';
import { bagSlotOf, bagTypeIdOf } from './bagOrder.js';
import { starDrawAt, starDrawKey } from './starDraw.js';

/**
 * ルールの設定の形（このファイルで使う部分）。
 * @typedef {{enemies: Readonly<Object<string, {star?: number, boss?: boolean, motion?: string, behavior: {type: string}}>>, acts: readonly Readonly<import('./config.js').ActSpec>[], actPools: readonly string[], enemyPools: Readonly<Object<string, readonly string[]>>, starOrders: Readonly<Object<number, Readonly<import('./config.js').StarOrderSpec>>>}} StageOrderConfig
 */

/**
 * そのステージの選び方に要る値。
 * @typedef {Object} StagePick
 * @property {number} seed 種（整数）。
 * @property {number} stageNumber 通しのステージの番号。
 * @property {number} actIndex そのステージの ACT の表の行の番号。
 * @property {number} star ステージの★。
 * @property {string[]} members その ACT のその★の敵の種類の識別子（排出テーブルの中身の順。空でない）。
 * @property {{actIndex: number, typeId: string, key: string}[]} past 前のステージのうち同じ★のもの（出た順。ACT をまたいで全部。`key` は動きの組の鍵）。
 * @property {number} left このステージから ACT の終わりまでの、同じ★のステージの数（このステージを含む）。
 */

/**
 * 覚えた並び（計算結果の写し）。ゲームの状態ではなく、答えは引数（種・表の値・番号）だけで決まる。モジュールの外へ渡さない。
 * @typedef {Object} RosterMemo
 * @property {string} key 鍵（`rosterKey` の文字）。
 * @property {number} seed 求めた種。
 * @property {(number|null)[]} stars 添字 n − 1 にステージ n の★（全ステージ分。ボスのステージは null）。
 * @property {(string|null)[]} typeIds 添字 n − 1 にステージ n の敵（ここまでに求めた分。ボスのステージは null）。
 * @property {({bag: number, slot: number}|null)[]} slots 添字 n − 1 にステージ n の袋の位置（くじ袋の決まりでない★・ボスは null）。
 */

/**
 * 覚えておく並び（1つだけ）。更新しても答えは変わらないので、ゲームの状態ではない。
 * @type {RosterMemo | null}
 */
let memo = null;

/**
 * 並びの決まりの名前 → 選び方（敵の選び方 `typeIdOf` と袋の位置の求め方 `slotOf`）の表。敵の識別子で分岐する if は書かない。
 * 選び方を足すときは、ここに1行と、選ぶ関数のファイルを足す。
 * @type {Readonly<Object<string, {typeIdOf: function(StageOrderConfig, StagePick): string, slotOf: function(number, number): ({bag: number, slot: number}|null)}>>}
 */
const STAGE_ORDERS = Object.freeze({
  motion: Object.freeze({ typeIdOf: motionTypeIdAt, slotOf: () => null }),
  bag: Object.freeze({
    typeIdOf: (config, pick) => bagTypeIdOf({
      seed: pick.seed, stageNumber: pick.stageNumber, actIndex: pick.actIndex, members: pick.members, past: pick.past,
    }),
    slotOf: bagSlotOf,
  }),
});

/**
 * ある ACT のその★の敵の、動きの組の鍵を、重ならずに現れる順に返す。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {number} actIndex ACT の表の行の番号。
 * @param {number} star ★。
 * @returns {string[]} 動きの組の鍵。
 */
function motionKeysOfStar(config, actIndex, star) {
  const keys = enemyTypeIdsOfStar(config, actIndex, star).map((t) => motionKeyOf(config.enemies[t]));
  return [...new Set(keys)];
}

/**
 * 動きの組の決まりで1体を選ぶ。動きの組・最初の回に見せる動きの組・次の ACT の顔ぶれの鍵を集めて `motionTypeIdOf` に渡す（選び方そのものは `motionOrder.js`）。
 * 最初の回に見せる動きの組（`openingKeys`）は、ACT の表の順にその★の動きの組を引いて、初めて空でなかった並び
 * （その★が顔ぶれに初めて出る ACT の動きの組。後の ACT だけにある動きの組は最初の回に見せない）。なければ空。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {StagePick} pick 選び方に要る値。
 * @returns {string} 敵の種類の識別子。
 */
function motionTypeIdAt(config, pick) {
  let openingKeys = [];
  for (let i = 0; i < config.acts.length && openingKeys.length === 0; i += 1) {
    openingKeys = motionKeysOfStar(config, i, pick.star);
  }
  const nextKeys = pick.actIndex + 1 < config.acts.length ? motionKeysOfStar(config, pick.actIndex + 1, pick.star) : [];
  return motionTypeIdOf({
    seed: pick.seed,
    stageNumber: pick.stageNumber,
    actIndex: pick.actIndex,
    groups: enemyMotionsOf(config, pick.members),
    past: pick.past,
    openingKeys,
    nextKeys,
    left: pick.left,
  });
}

/**
 * 覚えた並びの鍵を作る。呼ぶたびに今の値から作る。
 * 入れる物: `starDrawKey`（種と★の抽選に効く表の値。★の並びが変わると敵の並びも変わるため）、ACT の順の顔ぶれ（排出テーブルの敵ごとに `識別子:★:動きの組の鍵`。
 * 顔ぶれ・★・動きが変わると並びが変わるため）、`starOrders`（★・`order`・`first`）。ボスは答えに関わらないので入れない（ボスのステージは `bossTypeIdOf` で毎回引く）。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {number} seed 種（整数）。
 * @returns {string} 鍵。
 * @throws {Error} ACT の排出テーブルが引けないとき、テーブルの敵が設定にないとき。
 */
function rosterKey(config, seed) {
  const pools = config.acts.map((_, i) => poolTypeIdsOf(config, i).map((typeId) => {
    const spec = enemySpecOf(config, typeId);
    return `${typeId}:${spec.star}:${motionKeyOf(spec)}`;
  }).join(','));
  const orders = Object.keys(config.starOrders).map(Number).sort((a, b) => a - b)
    .map((star) => `${star}:${config.starOrders[star].order}:${config.starOrders[star].first ?? ''}`);
  return `${starDrawKey(config.acts, seed)}#${pools.join('/')}#${orders.join('|')}`;
}

/**
 * ステージ n の敵と袋の位置を決め、覚えた並びの末尾に足す（決まってから足すので、Error でも並びは半端にならない）。
 * 手順: ボスのステージは null を足す。★の行（`starOrders`）・候補（`enemyTypeIdsOfStar`）を引き、`past`・`left` を集める。
 * `past` が空（ゲームで最初のその★）で `first` が候補にいればその敵（いなければ候補から選ぶ。Error にしない。後の ACT で改めて優先されることはない）。
 * `first` が敵の設定のどこにもないときだけ書き間違いなので Error。そうでなければ `STAGE_ORDERS` の選び方で選ぶ。
 * 袋の位置は同じ ACT の `past` の数と候補の数から求める。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {RosterMemo} m 伸ばす並び。
 * @returns {void}
 * @throws {Error} ★が `starOrders` にないとき、その★の敵がないとき、知らない並びの決まりのとき、`first` が敵の設定にないとき、ACT の排出テーブルが引けないとき。
 */
function extendOne(config, m) {
  const n = m.typeIds.length + 1;
  const place = actPlaceOf(config.acts, n);
  if (place.boss) {
    m.typeIds.push(null);
    m.slots.push(null);
    return;
  }
  const star = m.stars[n - 1];
  if (!Object.prototype.hasOwnProperty.call(config.starOrders, star)) {
    throw new Error(`stageOrder: ★${star} が starOrders にありません`);
  }
  const row = config.starOrders[star];
  const members = enemyTypeIdsOfStar(config, place.actIndex, star);
  if (members.length === 0) {
    throw new Error(`stageOrder: ★${star} の敵がいません`);
  }
  if (!Object.prototype.hasOwnProperty.call(STAGE_ORDERS, row.order)) {
    throw new Error(`stageOrder: 知らない並びの決まりです: ${row.order}`);
  }
  const order = STAGE_ORDERS[row.order];
  const past = [];
  for (let j = 0; j < n - 1; j += 1) {
    if (m.typeIds[j] !== null && m.stars[j] === star) {
      past.push({
        actIndex: actPlaceOf(config.acts, j + 1).actIndex,
        typeId: m.typeIds[j],
        key: motionKeyOf(config.enemies[m.typeIds[j]]),
      });
    }
  }
  let left = 0;
  for (let j = n; j < place.bossStage; j += 1) {
    if (m.stars[j - 1] === star) left += 1;
  }
  let typeId;
  if (past.length === 0 && row.first !== undefined && members.includes(row.first)) {
    typeId = row.first;
  } else {
    if (past.length === 0 && row.first !== undefined) enemySpecOf(config, row.first);
    typeId = order.typeIdOf(config, { seed: m.seed, stageNumber: n, actIndex: place.actIndex, star, members, past, left });
  }
  const slot = order.slotOf(past.filter((p) => p.actIndex === place.actIndex).length, members.length);
  m.typeIds.push(typeId);
  m.slots.push(slot);
}

/**
 * 覚えた並びを、ステージ upTo まで伸ばす（足りなければ続きから）。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {RosterMemo} m 伸ばす並び（この関数が写しを更新する）。
 * @param {number} upTo 求めるステージの番号。
 * @returns {void}
 * @throws {Error} `extendOne` と同じ条件のとき。
 */
function extend(config, m, upTo) {
  while (m.typeIds.length < upTo) {
    extendOne(config, m);
  }
}

/**
 * ステージの番号を確かめ、覚えた並びをそのステージまで求めて返す。鍵（`rosterKey`）が覚えた並びと違えばステージ 1 から作り直す
 * （別の種・DEBUG で★の上がる量などを変えたときなど）。★の並びは作るときに全ステージ分を `starDrawAt` で並べる。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {number} seed 種（整数）。
 * @param {number} stageNumber 通しのステージの番号（ボスでない）。
 * @returns {RosterMemo} 覚えた並び（stageNumber まで求め済み）。
 * @throws {Error} `extendOne` と同じ条件のとき。
 */
function rosterOf(config, seed, stageNumber) {
  const key = rosterKey(config, seed);
  if (memo === null || memo.key !== key) {
    const stars = [];
    for (let n = 1; n <= totalStagesOf(config.acts); n += 1) {
      stars.push(starDrawAt(config.acts, seed, n));
    }
    memo = { key, seed, stars, typeIds: [], slots: [] };
  }
  extend(config, memo, stageNumber);
  return memo;
}

/**
 * ACT の表のボスの識別子を引く（ボスのステージの敵）。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {number} actIndex ACT の表の行の番号。
 * @returns {string} ボスの敵の種類の識別子。
 * @throws {Error} 設定にない識別子・ボスの行（`boss: true`）でない識別子のとき。
 */
function bossTypeIdOf(config, actIndex) {
  const typeId = config.acts[actIndex].boss;
  if (!isBossSpec(enemySpecOf(config, typeId))) {
    throw new Error(`enemyTypeIdOfStage: ACT の表のボス ${typeId} はボスの行（boss: true）ではありません`);
  }
  return typeId;
}

/**
 * ステージの番号を確かめ、ボスのステージでなければ覚えた並びを求める。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {number} seed 種（整数）。
 * @param {number} stageNumber 通しのステージの番号。
 * @param {string} caller 呼び元の関数名（Error の文言用）。
 * @returns {{boss: boolean, actIndex: number, roster: RosterMemo|null}} ボスのステージなら roster は null。
 * @throws {Error} stageNumber が 1 以上の整数でないとき、ACT の表の外のとき、`rosterOf` と同じ条件のとき。
 */
function lookup(config, seed, stageNumber, caller) {
  if (!Number.isInteger(stageNumber) || stageNumber < 1) {
    throw new Error(`${caller}: ステージの番号は 1 以上の整数です: ${stageNumber}`);
  }
  const place = actPlaceOf(config.acts, stageNumber);
  return {
    boss: place.boss,
    actIndex: place.actIndex,
    roster: place.boss ? null : rosterOf(config, seed, stageNumber),
  };
}

/**
 * 種とステージの番号から、そのステージの敵の種類の識別子を決める。
 * ボスのステージ（ACT の最後）は ACT の表の `boss`。ほかはステージ 1 から順に決めた並び（覚えた写し）から答え、★ごとの選び方（動きの組・くじ袋）の表で敵を選ぶ。
 * どの通しの番号も、種・`acts`・`actPools`・`enemyPools`・`starOrders`・`enemies` だけで決まる（呼ぶ順・回数で変わらない。先のステージの敵も求められる）。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {number} seed 種（整数）。
 * @param {number} stageNumber 通しのステージの番号（1 以上の整数）。
 * @returns {string} 敵の種類の識別子。
 * @throws {Error} stageNumber が 1 以上の整数でないとき、ACT の表の外のとき、ボスが設定にない・ボスの行でないとき、★が `starOrders` にないとき、ACT の排出テーブルが引けないとき、その★の敵がないとき、`first` が敵の設定にないとき、知らない並びの決まりのとき。
 */
export function enemyTypeIdOfStage(config, seed, stageNumber) {
  const found = lookup(config, seed, stageNumber, 'enemyTypeIdOfStage');
  return found.boss ? bossTypeIdOf(config, found.actIndex) : found.roster.typeIds[stageNumber - 1];
}

/**
 * そのステージの袋の番号と袋の何番目か（どちらも 0 から。ACT の中で数える）を求める。くじ袋の決まりでない★のステージとボスのステージは null。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {number} seed 種（整数）。
 * @param {number} stageNumber 通しのステージの番号（1 以上の整数）。
 * @returns {{bag: number, slot: number}|null} 袋の位置。袋の決まりでなければ・ボスのステージなら null。
 * @throws {Error} enemyTypeIdOfStage と同じ条件のとき（ボスの設定の確かめは除く）。
 */
export function stageBagSlotOf(config, seed, stageNumber) {
  const found = lookup(config, seed, stageNumber, 'stageBagSlotOf');
  return found.boss ? null : found.roster.slots[stageNumber - 1];
}
