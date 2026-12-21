/**
 * 責務: デス詠唱の数え（デス詠唱を持つか・中断の線・準備のターンの予告への中断の線の付け足し・攻防で本体に通ったダメージ・中断したかの判定・予告の形の確かめ）。
 * 乱数は使わない純粋な関数（ルール層。import は `js/rules/` の中の型の参照だけ）。
 */

/**
 * 設定がデス詠唱を持つか。デス詠唱を持つかは設定の `behavior.chant` だけで決め、敵の種類の識別子では分けない。
 * デス詠唱を持たない敵は偽（何もしない）。
 * @param {{ behavior?: { chant?: unknown } }} spec 敵の設定
 * @returns {boolean} `behavior.chant` がプレーンなオブジェクトなら真
 */
export function hasDeathChant(spec) {
  const chant = spec?.behavior?.chant;
  return chant !== undefined && chant !== null && typeof chant === 'object' && !Array.isArray(chant);
}

/**
 * 中断の線（準備のターンの攻防で本体に通すべきダメージ）を求める。求めるのはこの関数だけ（画面・演出は求めない）。
 * `ceil(最大 HP × breakPercent / 100)`。最大 HP はステージの加算の後の `game.enemy.maxHp`。
 * @param {{ behavior: { chant: { breakPercent: number } } }} spec デス詠唱を持つ敵の設定
 * @param {number} maxHp 敵の最大 HP（ステージの加算の後）
 * @returns {number} 中断の線（1 以上の整数）
 */
export function chantLineOf(spec, maxHp) {
  return Math.ceil((maxHp * spec.behavior.chant.breakPercent) / 100);
}

/**
 * 準備のターンの予告に中断の線 `breakLine` を付ける（乱数は呼ばない）。
 * デス詠唱を持たない敵・印 `chant: true` のない予告では何もせず、同じ予告（同じオブジェクト）を返す。
 * @param {{ behavior?: { chant?: unknown } }} spec 敵の設定
 * @param {import('./combatants.js').EnemyIntent} intent 組み立て中の予告（書き換えない）
 * @param {number} maxHp 敵の最大 HP（ステージの加算の後）
 * @returns {import('./combatants.js').EnemyIntent} `breakLine` を足した新しい予告、または同じ予告
 */
export function chantedIntent(spec, intent, maxHp) {
  if (intent.chant !== true || !hasDeathChant(spec)) return intent;
  return { ...intent, breakLine: chantLineOf(/** @type {any} */ (spec), maxHp) };
}

/**
 * 攻防で本体に通ったダメージ（出来事 `enemyDamage` の量の合計）を求める。
 * 敵の防御に止められた分は `enemyBlock` で入らない。デス詠唱を持たない敵でも同じ式（呼ぶのは中断の判定だけ）。
 * @param {ReadonlyArray<import('./battle.js').BattleEvent>} events 攻防の出来事の並び
 * @returns {number} 本体に通った量の合計（0 以上）
 */
export function chantDealtOf(events) {
  let total = 0;
  for (const event of events) {
    if (event.type === 'enemyDamage') total += event.amount;
  }
  return total;
}

/**
 * 準備のターンの攻防で中断したか（本体に通った量が中断の線に届いたか）を判定する。
 * 呼ぶのは行動の決まり `chant` の `afterBattle` の1か所だけで、攻防ごとに1回。画面・演出は判定しない。
 * 印 `chant: true` のない予告・`breakLine` のない予告では何もせず偽。
 * @param {{ chant?: true, breakLine?: number }} intent 攻防の前の予告
 * @param {{ events: ReadonlyArray<import('./battle.js').BattleEvent> }} calc 攻防の結果
 * @returns {boolean} 中断したら真
 */
export function isChantBroken(intent, calc) {
  if (intent.chant !== true || !Number.isInteger(intent.breakLine)) return false;
  return chantDealtOf(calc.events) >= /** @type {number} */ (intent.breakLine);
}

/**
 * 予告のデス詠唱の形を確かめる（中断データ用）。
 * 予告に `chant` がなければ `breakLine` もないこと。あれば、デス詠唱を持つ敵で `chant === true`・`breakLine` が 1 以上の整数・`upcoming` がプレーンなオブジェクトであること。
 * デス詠唱を持たない敵の予告は `chant`・`breakLine` がないことだけを確かめる。
 * @param {{ behavior?: { chant?: unknown } }} spec 敵の設定
 * @param {{ chant?: unknown, breakLine?: unknown, upcoming?: unknown }|null|undefined} intent 確かめる予告
 * @returns {boolean} 形が正しければ真
 */
export function isIntentChantShape(spec, intent) {
  if (!intent) return true;
  if (intent.chant === undefined) return intent.breakLine === undefined;
  if (!hasDeathChant(spec) || intent.chant !== true) return false;
  const line = intent.breakLine;
  if (!Number.isInteger(line) || /** @type {number} */ (line) < 1) return false;
  const upcoming = intent.upcoming;
  return upcoming !== undefined && upcoming !== null && typeof upcoming === 'object' && !Array.isArray(upcoming);
}
