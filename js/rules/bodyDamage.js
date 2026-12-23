/**
 * 責務: 攻防で敵の本体に通ったダメージの合計の式（出来事の並びから求める）。出来事の並びから合計を求めるのはここだけ。
 * 乱数は使わない純粋な関数（ルール層。import は `js/rules/` の中の型の参照だけ）。
 */

/**
 * 攻防で敵の本体に通ったダメージ（出来事 `enemyDamage` の量の合計）を求める。
 * 敵の防御に止められた分は `enemyBlock` になるので入らない。敵の守りを抜ける兵の当たり（`by: 'pierce'`）と
 * 英雄の返し（`by: 'riposte'`）は `enemyDamage` なので入る。
 * @param {ReadonlyArray<import('./battle.js').BattleEvent>} events 攻防の出来事の並び
 * @returns {number} 本体に通った量の合計（0 以上）
 */
export function bodyDamageOf(events) {
  let total = 0;
  for (const event of events) {
    if (event.type === 'enemyDamage') total += event.amount;
  }
  return total;
}
