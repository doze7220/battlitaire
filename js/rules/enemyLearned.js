/**
 * 責務: 変身の時に受け継ぐ強さ `learned`（見て覚えた強さ）の純粋な計算（換算・画面に渡す値・予告の加算に足す分・設定と状態の確かめ）。
 * 弾の数から強くなる量への換算・どの行動の何に足すか・形の確かめはここだけ。乱数を使わない純粋な関数で、引数を書き換えない（ルール層）。
 */

/**
 * 受け継いだ強さの状態（`game.enemy.learned`。どれも 0 以上の整数。設定を持たない敵は状態そのものが null）。
 * @typedef {Object} EnemyLearnedState
 * @property {number} defense 防御に足す量
 * @property {number} claw 爪の攻撃に足す量
 * @property {number} breath 闇のブレスの攻撃に足す量
 */

/**
 * 画面に渡す、強くなった量の1行。
 * @typedef {Object} LearnedRow
 * @property {string} kind 弾の種類（`shield`・`sword`・`potion`）
 * @property {'defense'|'claw'|'breath'} power 強くなるもの
 * @property {number} amount 強くなった量（1 以上の整数）
 */

/**
 * 弾の種類と強くなるものの対応（この対応を持つのはこの表だけ）。並びは盾・剣・修理の順（文字を出す順にもなる）。
 * `side` は足す側（予告の加算の `attack`・`defense`）、`variants` は足す行動（行動の `variant`）。
 * @type {ReadonlyArray<Readonly<{kind: string, power: 'defense'|'claw'|'breath', side: 'attack'|'defense', variants: ReadonlyArray<string>}>>}
 */
const LEARNED_TABLE = Object.freeze([
  Object.freeze({ kind: 'shield', power: 'defense', side: 'defense', variants: Object.freeze(['claw', 'breath']) }),
  Object.freeze({ kind: 'sword', power: 'claw', side: 'attack', variants: Object.freeze(['claw']) }),
  Object.freeze({ kind: 'potion', power: 'breath', side: 'attack', variants: Object.freeze(['breath']) }),
]);

/**
 * 値が1つにつきの量として使えるか（0 以上の整数。起動の確かめと DEBUG の値の変更が使う）。
 * @param {unknown} value 調べる値
 * @returns {boolean} 0 以上の整数なら true
 */
export function isLearnedPer(value) {
  return Number.isInteger(value) && /** @type {number} */ (value) >= 0;
}

/**
 * 受け継ぐ強さの設定の誤りを調べる（組み立ての後に `buildEnemies.js` が呼ぶ）。
 * `shield`・`sword`・`potion` は 0 以上の整数で、`defense`・`behavior.claw`・`behavior.breath` を持つ。
 * @param {{ learned?: any, defense?: unknown, behavior?: { claw?: unknown, breath?: unknown } }} spec 敵の種類の設定
 * @returns {string|null} 最初に見つけた誤りの文。設定を持たないか、誤りがなければ null
 */
export function learnedSpecError(spec) {
  if (spec.learned === undefined) return null;
  for (const { kind } of LEARNED_TABLE) {
    if (!isLearnedPer(spec.learned[kind])) return `弾1つにつきの量 learned.${kind} は 0 以上の整数にしてください`;
  }
  if (spec.defense === undefined) return '受け継ぐ強さ learned を持つ敵には、防御の値 defense が要ります';
  if (spec.behavior?.claw === undefined) return '受け継ぐ強さ learned を持つ敵には、爪の行動の値 behavior.claw が要ります';
  if (spec.behavior?.breath === undefined) return '受け継ぐ強さ learned を持つ敵には、ブレスの行動の値 behavior.breath が要ります';
  return null;
}

/**
 * 弾の数を、受け継ぐ強さに換算する（換算はここだけ）。
 * @param {{ learned?: import('./config.js').EnemyLearnedSpec }} spec 受け継ぐ側の敵の種類の設定
 * @param {import('./enemyStudy.js').EnemyStudyState|null} study 弾の数（数えない敵から受け継ぐときは null）
 * @returns {EnemyLearnedState|null} 受け継ぐ強さ（`数 × 1つにつきの量`。`study` が null なら全部 0）。設定を持たない敵は null
 */
export function learnedPowersOf(spec, study) {
  if (spec.learned === undefined) return null;
  return /** @type {EnemyLearnedState} */ (Object.fromEntries(
    LEARNED_TABLE.map(({ kind, power }) => [power, study === null ? 0 : study[kind] * spec.learned[kind]]),
  ));
}

/**
 * 画面に渡す値を作る。
 * @param {EnemyLearnedState|null} learned 受け継いだ強さ
 * @returns {LearnedRow[]} 量が 1 以上のものだけを表の順に並べた行。`learned` が null か全部 0 なら空
 */
export function learnedRowsOf(learned) {
  if (learned === null) return [];
  return LEARNED_TABLE.filter(({ power }) => learned[power] >= 1)
    .map(({ kind, power }) => ({ kind, power, amount: learned[power] }));
}

/**
 * ステージの加算に、その行動に足す分の受け継いだ強さを加える。
 * @param {import('./stageBonus.js').StageBonus} bonus ステージの加算量
 * @param {EnemyLearnedState|null} learned 受け継いだ強さ
 * @param {{ variant?: string }} action 行動の決まりが決めた行動
 * @returns {import('./stageBonus.js').StageBonus} 足した新しい値。`learned` が null か、表にない行動なら、受けた `bonus` をそのまま
 */
export function bonusWithLearned(bonus, learned, action) {
  if (learned === null) return bonus;
  const rows = LEARNED_TABLE.filter(({ variants }) => variants.includes(action.variant));
  if (rows.length === 0) return bonus;
  const added = { ...bonus };
  for (const { power, side } of rows) added[side] += learned[power];
  return added;
}

/**
 * 中断データの状態の形を確かめる。1つにつきの量・弾の上限とは比べない（中断データは設定の数値と比べない）。
 * @param {{ learned?: import('./config.js').EnemyLearnedSpec }} spec 敵の種類の設定
 * @param {unknown} value 確かめる値
 * @returns {boolean} 設定を持たない敵は null だけ、持つ敵はキーがちょうど `defense`・`claw`・`breath` で値が 0 以上の整数なら true
 */
export function isLearnedShape(spec, value) {
  if (spec.learned === undefined) return value === null;
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  if (Object.keys(value).length !== LEARNED_TABLE.length) return false;
  return LEARNED_TABLE.every(({ power }) => Object.hasOwn(value, power) && Number.isInteger(value[power]) && value[power] >= 0);
}
