/**
 * ステージの番号と種から、そのステージの敵の種類（ボスのステージは ACT の表のボス）と、くじ袋の決まりの★では袋の何番目かを決める純粋関数（★と同じ★の中の何番目かは `starDraw.js` の抽選の並びから。
 * ★ごとの並びの決まり（動きの組・くじ袋）は設定 `starOrders` の名前で表を引く。最初の1体は設定の `first`。★の候補は、そのステージの ACT の排出テーブルから引く）。乱数は呼ばない。
 */
import { enemyMotionsOf, enemySpecOf, enemyTypeIdsOfStar, isBossSpec } from './enemyTypes.js';
import { actPlaceOf } from './actPlace.js';
import { motionIndexAt } from './motionOrder.js';
import { bagMemberAt, bagSlotOf } from './bagOrder.js';
import { seededIndex, STREAM } from './seededIndex.js';
import { starDrawAt } from './starDraw.js';

/**
 * そのステージの選び方に要る値（starDrawAt の答えと、その★の行の決まり）。
 * @typedef {Object} StagePick
 * @property {number} star ステージの★。
 * @property {number} position 同じ★の中の何番目か（0 から）。
 * @property {number} stageNumber ステージの番号。
 * @property {string[]} members その★の敵の種類の識別子（その ACT の排出テーブルの中身の順。空でない）。
 * @property {string|undefined} first その★の最初の1体（行の first。なければ undefined）。
 * @property {number} lane 袋の列の番号（`starOrders` の★の小さい順の中のその★の位置。ACT によらず同じ★は同じ列）。
 * @property {number} lanes 袋の列の数（`starOrders` の★の数）。
 */

/**
 * ルールの設定の形（このファイルで使う部分）。
 * @typedef {{enemies: Readonly<Object<string, {star?: number, boss?: boolean, behavior: {type: string}}>>, acts: readonly Readonly<import('./config.js').ActSpec>[], actPools: readonly string[], enemyPools: Readonly<Object<string, readonly string[]>>, starOrders: Readonly<Object<number, Readonly<import('./config.js').StarOrderSpec>>>}} StageOrderConfig
 */

/**
 * ★の行（`starOrders` のその★の行）の並びの決まりを求める。★の数字では分岐しない。
 * 袋の列 `lane` は★で決める（`starOrders` のキーの★の小さい順の中の位置）ので、ACT ごとの抽選の行の並びによらず、同じ★は同じ袋の列が続く。
 * @param {Readonly<Object<number, Readonly<import('./config.js').StarOrderSpec>>>} starOrders ★ごとの並びの決まり。
 * @param {number} star ステージの★。
 * @returns {{order: string, first: (string|undefined), lane: number, lanes: number}} 並びの決まりの名前・最初の1体・袋の列の番号・袋の列の数。
 * @throws {Error} ★が `starOrders` にないとき。
 */
function starRuleOf(starOrders, star) {
  const stars = Object.keys(starOrders).map(Number).sort((a, b) => a - b);
  const lane = stars.indexOf(star);
  if (lane < 0) {
    throw new Error(`stageOrder: ★${star} が starOrders にありません`);
  }
  const row = starOrders[star];
  return { order: row.order, first: row.first, lane, lanes: stars.length };
}

/**
 * 動きの組で敵を選ぶ（今までの選び方そのまま）。
 * 同じ★の中の何番目かが 0 のステージは、その★の `starOrders` の行の `first`（`first` を書いた行だけ）。
 * 動きの番号は `motionIndexAt`（`position` から）で決め、同じ動きの中の敵は `seededIndex(seed, STREAM.member, stageNumber, 数)` で選ぶ。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {number} seed 種（整数）。
 * @param {StagePick} pick 選び方に要る値。
 * @returns {string} 敵の種類の識別子。
 */
function motionTypeIdAt(config, seed, pick) {
  if (pick.position === 0 && pick.first !== undefined) {
    return pick.first;
  }
  const motions = enemyMotionsOf(config, pick.members);
  const members = motions[motionIndexAt(seed, pick.position, motions.length)];
  return members[seededIndex(seed, STREAM.member, pick.stageNumber, members.length)];
}

/**
 * くじ袋で敵を選ぶ（その★の候補の全種を1体ずつ袋に入れ、空になったら入れ直す）。
 * 袋の大きさは候補 `members` の数で、`members` の並び（ACT の排出テーブルの中身の順）は中身の数え方だけに使う。最初の袋の先頭は、`first` があればそれ。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {number} seed 種（整数）。
 * @param {StagePick} pick 選び方に要る値。
 * @returns {string} 敵の種類の識別子。
 */
function bagTypeIdAt(config, seed, pick) {
  const firstIndex = pick.first === undefined ? -1 : pick.members.indexOf(pick.first);
  return pick.members[
    bagMemberAt({ seed, lane: pick.lane, lanes: pick.lanes }, pick.position, pick.members.length, firstIndex)
  ];
}

/**
 * 並びの決まりの名前 → 選び方（敵の選び方 typeIdAt と袋の位置の求め方 slotAt）の表。
 * 敵の識別子で分岐する if は書かない。
 * @type {Readonly<Object<string, {typeIdAt: function(StageOrderConfig, number, StagePick): string, slotAt: function(StagePick): ({bag: number, slot: number}|null)}>>}
 */
const STAGE_ORDERS = Object.freeze({
  motion: Object.freeze({ typeIdAt: motionTypeIdAt, slotAt: () => null }),
  bag: Object.freeze({ typeIdAt: bagTypeIdAt, slotAt: (pick) => bagSlotOf(pick.position, pick.members.length) }),
});

/**
 * そのステージの選び方に要る値と、並びの決まりの表の1行を求める。
 * 候補 `members` はそのステージの ACT の排出テーブルから引く（候補を引くのはここだけ）。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {number} seed 種（整数）。
 * @param {number} stageNumber ステージの番号（1 以上の整数）。
 * @param {string} caller 呼び元の関数名（Error の文言用）。
 * @returns {{pick: StagePick, order: {typeIdAt: Function, slotAt: Function}}} 選び方に要る値と表の1行。
 * @throws {Error} stageNumber が 1 以上の整数でないとき、ACT の表の外のとき、ボスのステージのとき、★が `starOrders` にないとき、ACT の排出テーブルが引けないとき、その★の敵がないとき、`first` がその★の候補に入っていないとき、知らない並びの決まりの名前のとき。
 */
function pickOf(config, seed, stageNumber, caller) {
  if (!Number.isInteger(stageNumber) || stageNumber < 1) {
    throw new Error(`${caller}: ステージの番号は 1 以上の整数です: ${stageNumber}`);
  }
  const { actIndex } = actPlaceOf(config.acts, stageNumber);
  const drawn = starDrawAt(config.acts, seed, stageNumber);
  if (drawn === null) {
    throw new Error(`${caller}: ボスのステージは★の並びで選びません: ${stageNumber}`);
  }
  const { star, position } = drawn;
  const rule = starRuleOf(config.starOrders, star);
  const members = enemyTypeIdsOfStar(config, actIndex, star);
  if (members.length === 0) {
    throw new Error(`${caller}: ★${star} の敵がいません`);
  }
  if (rule.first !== undefined && !members.includes(rule.first)) {
    throw new Error(`${caller}: first の敵 ${rule.first} は ACT ${actIndex} の★${star} の候補にいません`);
  }
  const order = STAGE_ORDERS[rule.order];
  if (order === undefined) {
    throw new Error(`stageOrder: 知らない並びの決まりです: ${rule.order}`);
  }
  return {
    pick: { star, position, stageNumber, members, first: rule.first, lane: rule.lane, lanes: rule.lanes },
    order,
  };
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
 * 種とステージの番号から、そのステージの敵の種類の識別子を決める。
 * ボスのステージ（ACT の最後）は ACT の表の `boss`。ほかは★と同じ★の中の何番目か（position）を `starDrawAt` の抽選の並びから求め、その★の並びの決まり（動きの組・くじ袋）の表で敵を選ぶ。
 * どの通しの番号も、種・`acts`・`actPools`・`enemyPools`・`starOrders`・`enemies` だけで決まる（先のステージの敵も求められる）。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {number} seed 種（整数）。
 * @param {number} stageNumber 通しのステージの番号（1 以上の整数）。
 * @returns {string} 敵の種類の識別子。
 * @throws {Error} stageNumber が 1 以上の整数でないとき、ACT の表の外のとき、ボスが設定にない・ボスの行でないとき、★が `starOrders` にないとき、ACT の排出テーブルが引けないとき、その★の敵がないとき、`first` がその★の候補に入っていないとき、知らない並びの決まりのとき。
 */
export function enemyTypeIdOfStage(config, seed, stageNumber) {
  const place = actPlaceOf(config.acts, stageNumber);
  if (place.boss) {
    return bossTypeIdOf(config, place.actIndex);
  }
  const { pick, order } = pickOf(config, seed, stageNumber, 'enemyTypeIdOfStage');
  return order.typeIdAt(config, seed, pick);
}

/**
 * そのステージの袋の番号と袋の何番目か（どちらも 0 から）を求める。くじ袋の決まりでない★のステージとボスのステージは null。
 * @param {StageOrderConfig} config ルールの設定。
 * @param {number} seed 種（整数）。
 * @param {number} stageNumber 通しのステージの番号（1 以上の整数）。
 * @returns {{bag: number, slot: number}|null} 袋の位置。袋の決まりでなければ・ボスのステージなら null。
 * @throws {Error} enemyTypeIdOfStage と同じ条件のとき。
 */
export function stageBagSlotOf(config, seed, stageNumber) {
  if (actPlaceOf(config.acts, stageNumber).boss) {
    return null;
  }
  const { pick, order } = pickOf(config, seed, stageNumber, 'stageBagSlotOf');
  return order.slotAt(pick);
}
