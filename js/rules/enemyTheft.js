/**
 * 責務: 城に通った攻撃で減る次のターンの行動回数（減る量・予告の量・引いた後の行動回数）を求める純粋関数（ルール層）。
 * 何も import せず、乱数も呼ばない。減る量の計算（割り算・上限）はこのファイルの `stolenBy` だけ。
 */

/**
 * 城に通ったダメージから、次のターンの行動回数の減る量を求める（減る量を求める計算はこの関数だけ。ほかで割り算・上限を書かない）。
 * 予告の量（`theftForecastOf`）と攻防の後の量（`theftAfterBattle`）は、どちらもこの関数を通す。
 * @param {import('./config.js').EnemySpec} spec 敵の種類の設定（`theft` がなければ盗まない）
 * @param {number} damage 城に通ったダメージ（0 以上）
 * @returns {number} 減る量（`theft` がなければ 0。あれば `min(floor(damage / damagePer), max)`）
 */
function stolenBy(spec, damage) {
  if (!spec.theft) return 0;
  return Math.min(Math.floor(damage / spec.theft.damagePer), spec.theft.max);
}

/**
 * 予告の攻撃が全部城に通ったときの減り（予告の札に出す量。呼ぶたびに今の予告の量から求める）。
 * @param {import('./config.js').EnemySpec} spec 敵の種類の設定
 * @param {import('./combatants.js').EnemyIntent|null} intent 今の予告（激昂の倍率をかけた後の量を持つ）
 * @returns {number} 減る量。`intent` が `null`・`kind` が `'attack'` でなければ 0
 */
export function theftForecastOf(spec, intent) {
  if (intent === null || intent.kind !== 'attack') return 0;
  return stolenBy(spec, intent.amount);
}

/**
 * 攻防の後に決まる、次のターンの行動回数の減り。
 * `castleDamage` は攻城兵器の一撃（`siegeFire`）を含まない。子・亡者・首ごとの量・攻城兵器と組み合わせるときは見直す（今は組み合わせない）。
 * @param {import('./config.js').EnemySpec} spec 敵の種類の設定
 * @param {Readonly<{ enemyDefeated: boolean, outcome: 'lose'|null, events: ReadonlyArray<{ type: string, amount?: number }> }>} calc `computeBattle` の結果
 * @returns {number} 減る量。敵を倒した攻防・決着した攻防は 0。ほかは出来事 `castleDamage` の `amount`（なければ 0）から求める
 */
export function theftAfterBattle(spec, calc) {
  if (calc.enemyDefeated || calc.outcome !== null) return 0;
  const hit = calc.events.find((event) => event.type === 'castleDamage');
  return stolenBy(spec, hit?.amount ?? 0);
}

/**
 * 行動回数から、盗まれた数を引く。
 * @param {number} actions 引く前の行動回数
 * @param {number} stolen 減らしたい数（0 以上）
 * @returns {{ actions: number, stolen: number }} `actions` は引いた後の行動回数（下限 0）、`stolen` は実際に引けた数
 */
export function actionsAfterTheft(actions, stolen) {
  const left = Math.max(0, actions - stolen);
  return { actions: left, stolen: actions - left };
}
