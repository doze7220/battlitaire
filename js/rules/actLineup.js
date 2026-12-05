/**
 * 責務: 始まりの場面に並べる、今のステージの ACT の敵の並び（ステージ1からボスまでのステージごとの敵・ボスか・倒したか・今か）とボスまでの数を求める純粋関数（ルール層）。
 * ACT の区切りは `actPlace.js`、敵は `stageOrder.js` で引き、数え直さない。何も覚えない。
 */
import { actPlaceOf } from './actPlace.js';
import { enemyTypeIdOfStage } from './stageOrder.js';

/**
 * ACT の並びの1つ分（ACT の中のステージ1つ）。
 * @typedef {Object} ActLineupIcon
 * @property {number} stageNumber 通しのステージの番号。
 * @property {number} actStage ACT の中のステージの番号（1 から）。
 * @property {string} typeId 敵の種類の識別子（今のステージは呼び出し側が渡した `currentTypeId`）。
 * @property {boolean} boss ボスのステージか。
 * @property {boolean} defeated 過ぎたステージか（通しの番号が今より小さい）。
 * @property {boolean} current 今のステージか。
 */

/**
 * ACT の並び（始まりの場面に並べる敵の一覧）。
 * @typedef {Object} ActLineup
 * @property {number} act 画面の ACT N の N。
 * @property {number} actStage 今のステージの ACT の中の番号（1 から）。
 * @property {ActLineupIcon[]} icons ステージ1から順の並び（長さはその ACT のステージ数。最後がボス）。
 * @property {number} currentIndex `icons` の中の今のステージの添字（`actStage - 1`）。
 * @property {number|null} bossLeft ボスのステージまであと何ステージか。今がボスなら null。
 */

/**
 * 今のステージの ACT の敵の並びを求める（毎回新しいオブジェクト。乱数・日付は読まず、状態も持たない）。
 * ACT の区切りは `actPlaceOf`、ステージごとの敵は `enemyTypeIdOfStage` で1つずつ引く。
 * `icons` はステージ1から順で、最後がボス。今のステージの `typeId` は `currentTypeId`（DEBUG の敵の切り替えの後も画面の敵と合わせる）。
 * `bossLeft` は今がボスなら null。画面は `Game.actLineup()` を読み、ACT の区切り・並び・ボスまでの数を数え直さない。
 * @param {import('./stageOrder.js').StageOrderConfig} config ルールの設定（`acts` を含む）。
 * @param {number} seed 種（整数）。
 * @param {number} stageNumber 今の通しのステージの番号（1 以上の整数）。
 * @param {string} currentTypeId 今のステージの敵の種類の識別子（画面の敵）。
 * @returns {ActLineup} ACT の並び
 * @throws {Error} `actPlaceOf`・`enemyTypeIdOfStage` が投げる条件のとき（番号が ACT の表の外・表の形が正しくない・ボスや★の設定が正しくない など）。
 */
export function actLineupOf(config, seed, stageNumber, currentTypeId) {
  const place = actPlaceOf(config.acts, stageNumber);
  const icons = [];
  for (let n = place.firstStage; n <= place.bossStage; n += 1) {
    const at = actPlaceOf(config.acts, n);
    const current = n === stageNumber;
    icons.push({
      stageNumber: n,
      actStage: at.actStage,
      typeId: current ? currentTypeId : enemyTypeIdOfStage(config, seed, n),
      boss: at.boss,
      defeated: n < stageNumber,
      current,
    });
  }
  return {
    act: place.act,
    actStage: place.actStage,
    icons,
    currentIndex: place.actStage - 1,
    bossLeft: place.boss ? null : place.bossStage - stageNumber,
  };
}
