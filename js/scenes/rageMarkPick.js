/**
 * 責務: 怒りマークを出すか・種類（激昂は暗い赤の絵・猪の親子の怒りの局面は金色の絵）・付ける体を、ルール層の激昂の状態と親と子の局面から選ぶシーンの補助。
 * 状態を持たず、乱数を呼ばず、状態を変えない。import するのは enemyBehaviors.js の isPartsEnraged・enemyTypes.js の enemySpecOf・rageMarkView.js の rageMarkBodyOf だけ。
 */

import { isPartsEnraged } from '../rules/enemyBehaviors.js';
import { enemySpecOf } from '../rules/enemyTypes.js';
import { rageMarkBodyOf } from '../view/rageMarkView.js';

/**
 * 怒りマークを出すかと、その種類・付ける体を選ぶ。激昂の間は暗い赤の絵（'rage'。怒りの局面と重なっても激昂の1つだけ）、
 * そうでなく、その敵の行動の決まりが局面で怒る決まり（猪の親子）で怒りの局面（親だけが残った状態）なら金色の絵（'enraged'）。怒るかはルール層の `isPartsEnraged` が決める。どちらでもなければ null。
 * 付ける体が決まらない（倒れた敵など）ときも null。
 * @param {import('../view/layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @param {string} typeId 敵の種類の識別子
 * @param {{ enraged: boolean }} rage 激昂の状態（`game.enemyRage()`）
 * @param {{ hp: number, parts?: { parent: number, child: number }|null }} enemy 敵の状態（HP・親と子の HP）
 * @param {{enemies: Readonly<Object<string, object>>}} config ルールの設定（`game.config`。敵の行動の決まりを引く）
 * @returns {import('../view/rageMarkView.js').RageMarkPick|null} 出すマーク（出さないなら null）
 */
export function rageMarkPickOf(battleLayout, typeId, rage, enemy, config) {
  let kind = null;
  if (rage.enraged) kind = 'rage';
  else if (isPartsEnraged(enemySpecOf(config, typeId).behavior, enemy.parts)) kind = 'enraged';
  if (kind === null) return null;
  const body = rageMarkBodyOf(battleLayout, typeId, enemy);
  if (body === null) return null;
  return { kind, body };
}
