/**
 * 責務: DEBUG タブの先の並びの一覧の1行（ステージの番号・ACT と ACT の中の番号・★（ボスの行は null）・敵の名前・今か・くじ袋の位置）を、ゲームの状態とステージの並びから求める。
 * 状態は読むだけで変えない。import は stageOrder.js と enemyTypes.js と actPlace.js だけ。
 */
import { enemyTypeIdOfStage, stageBagSlotOf } from './stageOrder.js';
import { enemySpecOf } from './enemyTypes.js';
import { actPlaceOf, hasStage } from './actPlace.js';

/**
 * 先の並びの一覧の1行。
 * @typedef {Object} LineupRow
 * @property {number} stageNumber 通しのステージの番号
 * @property {number} act 画面の ACT N の N（1 から）
 * @property {number} actStage ACT の中のステージの番号（1 から）
 * @property {number|null} star そのステージの敵の★（ボスの行は null）
 * @property {string} name そのステージの敵の名前
 * @property {boolean} current 今のステージの行か（offset が 0）
 * @property {{ number: number, slot: number } | null} bag そのステージの袋の番号と袋の何番目か（どちらも 1 から。袋は ACT の始まりで新しくなるので、袋の番号は ACT の中で数える。並びの上での位置。袋の決まりでない★のステージは null）
 */

/**
 * 今のステージから offset 先のステージの1行を求める。今のステージ（offset 0）は今の敵（DEBUG の敵の切り替えの後も画面の敵と合わせる）、
 * ほかは `enemyTypeIdOfStage` の敵。状態は変えない。
 * 袋の位置は、今のステージの行も並びの上の位置を出す（DEBUG で敵を切り替えても変わらない）。
 * @param {{ config: object, seed: number, stageNumber: number, enemy: { typeId: string } }} game ルール層の状態
 * @param {number} offset 今のステージからの先の数（0 以上の整数）
 * @returns {LineupRow|null} 1行の中身。通しの最後より先（ACT の表の外）の行は null（ACT の境目をまたいで最後まで出る）
 * @throws {Error} offset が 0 以上の整数でないとき。
 */
export function stageLineupRow(game, offset) {
  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error(`stageLineupRow: offset は 0 以上の整数にしてください: ${offset}`);
  }
  const stageNumber = game.stageNumber + offset;
  if (!hasStage(game.config.acts, stageNumber)) {
    return null;
  }
  const place = actPlaceOf(game.config.acts, stageNumber);
  const typeId = offset === 0
    ? game.enemy.typeId
    : enemyTypeIdOfStage(game.config, game.seed, stageNumber);
  const spec = enemySpecOf(game.config, typeId);
  const slot = stageBagSlotOf(game.config, game.seed, stageNumber);
  const bag = slot === null ? null : { number: slot.bag + 1, slot: slot.slot + 1 };
  return { stageNumber, act: place.act, actStage: place.actStage, star: spec.star ?? null, name: spec.name, current: offset === 0, bag };
}
