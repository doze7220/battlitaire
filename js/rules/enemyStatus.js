/**
 * 今の敵の、敵情報に見せる値（種類・名前・ボスか・★・HP・ステージの加算の攻撃と防御・激昂の倍率・変身で受け継いだ強さ）をゲームの答えから集めて返す。
 * 読むだけで、乱数も日付も状態の変更もしない。加算・倍率は数え直さない。
 */
import { enemySpecOf, isBossSpec } from './enemyTypes.js';
import { learnedRowsOf } from './enemyLearned.js';

/**
 * 敵情報に見せる、今の敵の値。
 * @typedef {Object} EnemyStatus
 * @property {string} typeId 敵の種類の識別子
 * @property {string} name 敵の名前
 * @property {boolean} boss ボスの行なら真
 * @property {number|null} star ★の数（ボスは null）
 * @property {number} hp 今の HP
 * @property {number} maxHp 最大 HP
 * @property {number} attackBonus ステージの加算の攻撃
 * @property {number} defenseBonus ステージの加算の防御
 * @property {number|null} ragePercent 激昂していれば攻撃にかかる倍率（百分率の整数）、していなければ null
 * @property {import('./enemyLearned.js').LearnedRow[]} learned 変身で受け継いだ強さのうち、量が 1 以上の行（受け継がない敵・全部 0 なら空）
 */

/**
 * 今の敵の見せる値を、ゲームの答え（`enemy`・`stageBonus()`・`enemyRage()`・設定・`learnedRowsOf`）から集めて1つの値にして返す。
 * 集めるだけで計算はしない。画面（敵情報タブ）はこれを読むだけで、加算・倍率・HP を数え直さない。
 * @param {import('./Game.js').Game} game ゲーム（読むだけ）
 * @returns {EnemyStatus} 今の敵の見せる値（毎回新しいオブジェクト）
 */
export function enemyStatusOf(game) {
  const enemy = game.enemy;
  const spec = enemySpecOf(game.config, enemy.typeId);
  const boss = isBossSpec(spec);
  const bonus = game.stageBonus();
  const rage = game.enemyRage();
  return {
    typeId: enemy.typeId,
    name: enemy.name,
    boss,
    star: boss ? null : spec.star,
    hp: enemy.hp,
    maxHp: enemy.maxHp,
    attackBonus: bonus.attack,
    defenseBonus: bonus.defense,
    ragePercent: rage.enraged ? rage.percent : null,
    learned: learnedRowsOf(enemy.learned ?? null),
  };
}
