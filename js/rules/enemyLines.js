/**
 * 責務: 敵のせりふのきっかけの名前・積み上げの種類、設定の行を引く口、敵のせりふの状態（数え・言うせりふ）と中断データとの変換（ルール層）。
 * 何回目のきっかけか・どのせりふを言うかを決めるのはここだけ。何も import しない。
 */

/**
 * きっかけの名前 → 相手（表の列 `target`）の種類。
 * `'none'`＝相手がない、`'variant'`＝行動の中の種類、`'count'`＝積み上げの種類（`COUNT_KINDS`）。
 * @type {Readonly<Record<string, 'none'|'variant'|'count'>>}
 */
export const LINE_TRIGGERS = Object.freeze({
  battle_start: 'none',
  action_start: 'variant',
  defeated: 'none',
  count_up: 'count',
});

/**
 * 積み上げの種類（きっかけ `count_up` の相手）。並びは言う順。
 * @type {ReadonlyArray<string>}
 */
export const COUNT_KINDS = Object.freeze(['shield', 'sword', 'potion']);

/**
 * 敵のせりふの行1つ（`RULES.enemyLines` の並びの要素）。
 * @typedef {Object} EnemyLineRow
 * @property {string} id せりふの表の行の `id`
 * @property {string} trigger きっかけの名前（`LINE_TRIGGERS` のキー）
 * @property {string|null} target きっかけの相手（相手のないきっかけは null）
 * @property {number} nth その戦闘で何回目に言うか（1 以上の整数）
 * @property {string} text 言う文（改行は `\n`）
 */

/**
 * その敵のせりふの行の並びを引く。
 * @param {{ enemyLines: Readonly<Record<string, ReadonlyArray<Readonly<EnemyLineRow>>>> }} config 設定（`RULES`）
 * @param {string} typeId 敵の種類の識別子
 * @returns {ReadonlyArray<Readonly<EnemyLineRow>>|null} 行の並び。せりふの行がない敵は null
 */
export function enemyLineRowsOf(config, typeId) {
  return Object.hasOwn(config.enemyLines, typeId) ? config.enemyLines[typeId] : null;
}

/**
 * 直前のきっかけで言うせりふ。
 * @typedef {Object} SaidLine
 * @property {string} trigger きっかけの名前（`LINE_TRIGGERS` のキー）
 * @property {string|null} target きっかけの相手（相手のないきっかけは null）
 * @property {string} text 言う文
 */

/**
 * 敵のせりふの状態（`game.enemy.lines`。せりふの行がない敵は状態そのものが null）。
 * @typedef {Object} EnemyLineState
 * @property {Readonly<Record<string, number>>} counts きっかけの鍵（`lineKeyOf`）→ 起きた回数（1 以上の整数。まだ起きていない鍵は持たない）
 * @property {Readonly<SaidLine>|null} said 直前のきっかけ（ターンの始まりか攻防の後）で言うせりふ。言わなければ null。保存しない
 */

/**
 * 起きたきっかけ1つ。
 * @typedef {Object} LineEvent
 * @property {string} trigger きっかけの名前
 * @property {string|null} target きっかけの相手（相手のないきっかけは null）
 */

/**
 * きっかけの鍵を作る（鍵の形を決めるのはここだけ）。
 * @param {string} trigger きっかけの名前
 * @param {string|null} target きっかけの相手
 * @returns {string} 相手がなければ `battle_start`、あれば `action_start:gather` の形
 */
function lineKeyOf(trigger, target) {
  return target === null ? trigger : `${trigger}:${target}`;
}

/**
 * 起きたきっかけを優先の順に数え、言うせりふを1つまで決める（何回目か・どれを言うかを決めるのはここだけ）。
 * 次の回（今の回数 + 1）の行があり、まだ言う行がなければ言って回数を進める。行があって言う行が決まっていれば回数を進めない（次に起きた時に言う）。
 * 行がなければ回数だけ進める。引数は書き換えない。
 * @param {ReadonlyArray<Readonly<EnemyLineRow>>} rows その敵の行の並び
 * @param {Readonly<EnemyLineState>} state 今の状態
 * @param {ReadonlyArray<LineEvent>} events 起きたきっかけ（優先の順。同じ鍵は1つまで）
 * @returns {EnemyLineState} 新しい状態
 */
function decideLines(rows, state, events) {
  const counts = { ...state.counts };
  let said = null;
  for (const { trigger, target } of events) {
    const key = lineKeyOf(trigger, target);
    const count = counts[key] ?? 0;
    const row = rows.find((r) => r.trigger === trigger && r.target === target && r.nth === count + 1);
    if (row !== undefined) {
      if (said !== null) continue;
      said = { trigger, target, text: row.text };
    }
    counts[key] = count + 1;
  }
  return { counts, said };
}

/**
 * せりふの状態の初期値を作る。
 * @param {ReadonlyArray<Readonly<EnemyLineRow>>|null} rows その敵の行の並び
 * @returns {EnemyLineState|null} 何も数えていない状態。`rows` が null なら null
 */
export function createLineState(rows) {
  return rows === null ? null : { counts: {}, said: null };
}

/**
 * ターンの始まりに起きたきっかけ（`battle_start` → `action_start`）を数え、言うせりふを決める。引数は書き換えない。
 * `action_start` は、新しい予告の `variant` が文字で、前の予告の `variant` と違うときに起きる（同じ `variant` が続くターンは数えない）。
 * @param {ReadonlyArray<Readonly<EnemyLineRow>>|null} rows その敵の行の並び
 * @param {Readonly<EnemyLineState>|null} state 今の状態
 * @param {{ battleStart: boolean, variant: string|undefined, lastVariant: string|undefined }} turn ステージに入ったターンか（`enemyForm.js` の `isStageEntryTurn`。変身した後の TURN 1 は偽）・新しい予告の `variant`・前の予告の `variant`
 * @returns {EnemyLineState|null} 新しい状態。行か状態がなければ null
 */
export function linesAtTurnStart(rows, state, { battleStart, variant, lastVariant }) {
  if (rows === null || state === null) return null;
  const events = [];
  if (battleStart) events.push({ trigger: 'battle_start', target: null });
  if (typeof variant === 'string' && variant !== lastVariant) events.push({ trigger: 'action_start', target: variant });
  return decideLines(rows, state, events);
}

/**
 * 攻防の後に起きたきっかけ（`defeated` → `count_up`（`COUNT_KINDS` の順））を数え、言うせりふを決める。引数は書き換えない。
 * @param {ReadonlyArray<Readonly<EnemyLineRow>>|null} rows その敵の行の並び
 * @param {Readonly<EnemyLineState>|null} state 今の状態
 * @param {{ defeated: boolean, countUps: ReadonlyArray<string> }} battle 敵を倒したか・この攻防で増えた積み上げの種類（同じ種類が2つあっても1回）
 * @returns {EnemyLineState|null} 新しい状態。行か状態がなければ null
 */
export function linesAfterBattle(rows, state, { defeated, countUps }) {
  if (rows === null || state === null) return null;
  const events = [];
  if (defeated) events.push({ trigger: 'defeated', target: null });
  for (const kind of COUNT_KINDS) {
    if (countUps.includes(kind)) events.push({ trigger: 'count_up', target: kind });
  }
  return decideLines(rows, state, events);
}

/**
 * 直前のきっかけで言うせりふの写しを返す。
 * @param {Readonly<EnemyLineState>|null} state せりふの状態
 * @returns {SaidLine|null} 言うせりふ。なければ（状態が null を含む）null
 */
export function saidLineOf(state) {
  if (state === null || state.said === null) return null;
  return { ...state.said };
}

/**
 * 中断データに保存する値（回数だけ。言うせりふは保存しない）を取り出す。
 * @param {Readonly<EnemyLineState>|null} state せりふの状態
 * @returns {Record<string, number>|null} 回数の写し。状態が null なら null
 */
export function savedLineCounts(state) {
  return state === null ? null : { ...state.counts };
}

/**
 * 中断データの値からせりふの状態を作る（言うせりふは null）。
 * @param {Readonly<Record<string, number>>|null} counts `savedLineCounts` の値
 * @returns {EnemyLineState|null} せりふの状態。`counts` が null なら null
 */
export function restoredLineState(counts) {
  return counts === null ? null : { counts: { ...counts }, said: null };
}

/**
 * きっかけの鍵の形が正しいか（どの行があるかとは比べない）。
 * @param {string} key 調べる鍵
 * @returns {boolean} きっかけの名前と相手の種類に合えば true
 */
function isLineKey(key) {
  const colon = key.indexOf(':');
  const trigger = colon < 0 ? key : key.slice(0, colon);
  if (!Object.hasOwn(LINE_TRIGGERS, trigger)) return false;
  if (LINE_TRIGGERS[trigger] === 'none') return colon < 0;
  if (colon < 0) return false;
  const target = key.slice(colon + 1);
  return LINE_TRIGGERS[trigger] === 'count' ? COUNT_KINDS.includes(target) : target !== '';
}

/**
 * 中断データの回数の形を確かめる。行のない敵は null だけ。行のある敵はプレーンなオブジェクトで、鍵が正しい形・値が 1 以上の整数。
 * どの行があるかとは比べない（行を足し引きしても前のデータが読める）。
 * @param {ReadonlyArray<Readonly<EnemyLineRow>>|null} rows その敵の行の並び
 * @param {unknown} counts 確かめる値
 * @returns {boolean} 形が正しければ true
 */
export function isLineCountsShape(rows, counts) {
  if (rows === null) return counts === null;
  if (typeof counts !== 'object' || counts === null || Array.isArray(counts)) return false;
  return Object.entries(counts).every(([key, count]) => isLineKey(key) && Number.isInteger(count) && count >= 1);
}
