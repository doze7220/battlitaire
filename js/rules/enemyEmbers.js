/**
 * 責務: 持ち場に残る火（残り火）の純粋な計算（設定と状態の確かめ・付く・燃える・消える・画面に渡す値・DEBUG の操作）。持ち場の火の数え（付く・燃える・消える）と形の確かめ・画面に渡す値はここだけ。
 * `game` は書き換えない。import は `js/rules/` の中だけ（ルール層。乱数は `lightEmbers` に渡されたものだけ）。
 */

import { campGaugesOf, vanishFromRelease } from './releaseVanish.js';
import { guardsAilment } from './ailmentGuard.js';

/** 火が付く敵の行動の中の種類（闇のブレス）。 */
const LIGHTING_VARIANT = 'breath';

/**
 * 残り火の状態。`counts`・`autoBurned` のキーは、陣地の兵が立つ持ち場（`releaseVanish.js` の `campGaugesOf`）のすべて。
 * @typedef {Object} EmbersState
 * @property {Object<string, number>} counts 持ち場ごとの、今の火の数（0 以上の整数）
 * @property {Object<string, number>} autoBurned 持ち場ごとの、今のターンの始まりに燃えた自動兵士の数（0 以上の整数。ターンの始まりの見せ方と再開のために持ち、攻防の後に 0 へ戻す）
 */

/**
 * 火が付いた（または防いだ）結果。
 * @typedef {Object} EmberLight
 * @property {string} gauge 選ばれた持ち場
 * @property {number} added 付く数（1 以上。防いだときは、防がなければ付いた数）
 * @property {boolean} guarded 妨害を防いで付かなかったか
 */

/**
 * すべての持ち場が 0 の数を作る。
 * @param {readonly string[]} gauges 持ち場の並び
 * @returns {Object<string, number>} 持ち場 → 0
 */
function zerosOf(gauges) {
  return Object.fromEntries(gauges.map((gauge) => [gauge, 0]));
}

/**
 * 値がふつうのオブジェクトか。
 * @param {unknown} value 調べる値
 * @returns {boolean} 配列でも null でもないオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 敵が残り火の設定を持つか。
 * @param {{ embers?: unknown }} spec 敵の種類の設定
 * @returns {boolean} 持つなら true
 */
export function hasEmbers(spec) {
  return spec.embers !== undefined;
}

/**
 * 残り火の設定の誤りを調べる（組み立ての後に `buildEnemies.js` が呼ぶ）。
 * `count`・`max` は 1 以上の整数で `count` は `max` 以下、`behavior.breath` を持ち、`petrify` と一緒に持たない。
 * @param {{ embers?: any, behavior?: { breath?: unknown }, petrify?: unknown }} spec 敵の種類の設定
 * @returns {string|null} 最初に見つけた誤りの文。設定を持たないか、誤りがなければ null
 */
export function embersSpecError(spec) {
  if (!hasEmbers(spec)) return null;
  const { count, max } = spec.embers;
  if (!Number.isInteger(count) || count < 1) return '残り火の1回に付く数 embers.count は 1 以上の整数にしてください';
  if (!Number.isInteger(max) || max < 1) return '残り火の1か所の上限 embers.max は 1 以上の整数にしてください';
  if (count > max) return '残り火の embers.count は embers.max 以下にしてください';
  if (spec.behavior?.breath === undefined) return '残り火 embers を持つ敵には、ブレスの行動の値 behavior.breath が要ります';
  if (spec.petrify !== undefined) return '残り火 embers と石化 petrify は一緒に持てません';
  return null;
}

/**
 * 戦闘の初めの状態を作る。
 * @param {{ embers?: unknown }} spec 敵の種類の設定
 * @param {readonly string[]} gauges 陣地の兵が立つ持ち場の並び（`campGaugesOf` の値）
 * @returns {EmbersState|null} 持ち場が全部 0 の状態。設定を持たない敵は null
 * @throws {Error} 設定を持つ敵で、持ち場の並びが空のとき
 */
export function createEmbersState(spec, gauges) {
  if (!hasEmbers(spec)) return null;
  if (gauges.length === 0) throw new Error('残り火を持つ敵を作るには、持ち場の並びが要ります');
  return { counts: zerosOf(gauges), autoBurned: zerosOf(gauges) };
}

/**
 * 放った兵が、持ち場の火の数まで燃える計算（燃えた兵の数だけ火が減る）。消える順と割り振りは `vanishFromRelease`。
 * 精鋭の抽選の後に呼ぶ。引数は書き換えない。
 * @param {EmbersState|null} state 残り火の状態
 * @param {{ segments: Array<{ gauge: string, amount: number }>, allSuits: null|{ amount: number, parts: Array<{ gauge: string }> } }} calc `computeRelease` の結果
 * @param {{ gains: Object<string, number>, draw: import('./elites.js').EliteDraw, heroes?: import('./heroes.js').HeroRelease[], vanished: import('./releaseVanish.js').VanishedTroops|null }} kept 表の前の行までの結果
 * @param {{ gauges: readonly string[], keptGauges: readonly string[] }} config ルールの設定
 * @returns {{ kept: { gains: Object<string, number>, draw: import('./elites.js').EliteDraw, heroes?: import('./heroes.js').HeroRelease[], vanished: import('./releaseVanish.js').VanishedTroops|null }, state: EmbersState|null }}
 *   燃えた兵がなければ、受けた `kept` と `state` をそのまま（同じ参照で）返す。あれば、燃えた分を引いた `kept` と、火を減らした状態の写し
 */
export function burnRelease(state, calc, kept, config) {
  const same = { kept, state };
  if (!state || Object.values(state.counts).every((count) => count === 0)) return same;
  const out = vanishFromRelease(calc, kept, state.counts, campGaugesOf(config));
  if (!out.vanished) return same;
  return {
    kept: { gains: out.gains, draw: out.draw, heroes: out.heroes, vanished: out.vanished },
    state: { counts: out.left, autoBurned: { ...state.autoBurned } },
  };
}

/**
 * ターンの頭に足す自動兵士が燃える計算。持ち場ごとに、火と自動兵士の少ない方だけ燃え、同じ数の火が消える。
 * @param {EmbersState|null} state 残り火の状態
 * @param {Object<string, number>} autoGains 自動兵士の量（`Game.autoTroopGains` の値）
 * @returns {{ state: EmbersState|null, gains: Object<string, number>|null }} `state` は火を減らし `autoBurned` を今回の分に入れ替えた写し（持たない敵は null）、
 *   `gains` は燃えた分を負の数にした値（燃えた持ち場だけ。燃えなければ null）
 */
export function burnAutoTroops(state, autoGains) {
  if (!state) return { state: null, gains: null };
  const counts = { ...state.counts };
  const autoBurned = {};
  const gains = {};
  for (const gauge of Object.keys(counts)) {
    const burned = Math.min(counts[gauge], autoGains[gauge] ?? 0);
    autoBurned[gauge] = burned;
    counts[gauge] -= burned;
    if (burned > 0) gains[gauge] = -burned;
  }
  return { state: { counts, autoBurned }, gains: Object.keys(gains).length > 0 ? gains : null };
}

/**
 * 攻防の後の状態。`autoBurned` は 0 に戻し、敵が倒れた攻防は火も 0 にする。
 * @param {EmbersState|null} state 残り火の状態
 * @param {{ enemyDefeated: boolean }} calc `computeBattle` の結果
 * @returns {EmbersState|null} 攻防の後の状態の写し（持たない敵は null）
 */
export function embersAfterBattle(state, calc) {
  if (!state) return null;
  const gauges = Object.keys(state.counts);
  return { counts: calc.enemyDefeated ? zerosOf(gauges) : { ...state.counts }, autoBurned: zerosOf(gauges) };
}

/**
 * 闇のブレスの攻防の最後に火が付く計算。
 * ブレスでない・敵を倒した・決着した攻防では、乱数を呼ばない。ほかは乱数を1回だけ呼び、持ち場（`state.counts` のキーの順）から等確率で選ぶ。
 * 上限で付く数が 0 なら何も起きない（防御も使わない）。
 * @param {{ embers?: { count: number, max: number } }} spec 敵の種類の設定
 * @param {EmbersState|null} state 攻防の後の状態（`embersAfterBattle` の値）
 * @param {{ variant?: string }} intent この攻防の予告
 * @param {{ enemyDefeated: boolean, outcome: 'lose'|null }} calc `computeBattle` の結果
 * @param {import('./ailmentGuard.js').AilmentGuard} guard 妨害を防ぐ判定の元の値
 * @param {number} spent この攻防で先に使った防ぐ回数
 * @param {() => number} random `[0, 1)` の値を返す乱数の関数
 * @returns {{ state: EmbersState|null, light: EmberLight|null }} 付いた後の状態（付かなければ受けた `state`）と、結果（何も起きなければ null）
 */
export function lightEmbers(spec, state, intent, calc, guard, spent, random) {
  const none = { state, light: null };
  if (!hasEmbers(spec) || !state || intent.variant !== LIGHTING_VARIANT || calc.enemyDefeated || calc.outcome !== null) return none;
  const gauges = Object.keys(state.counts);
  const gauge = gauges[Math.floor(random() * gauges.length)];
  const added = Math.max(0, Math.min(spec.embers.count, spec.embers.max - state.counts[gauge]));
  if (added === 0) return none;
  if (guardsAilment(guard, 'burn', added, spent)) return { state, light: { gauge, added, guarded: true } };
  return {
    state: { counts: { ...state.counts, [gauge]: state.counts[gauge] + added }, autoBurned: { ...state.autoBurned } },
    light: { gauge, added, guarded: false },
  };
}

/**
 * 放った結果に載せる、燃えた後の火の数。
 * @param {EmbersState|null} state 燃えた後の状態
 * @param {import('./releaseVanish.js').VanishedTroops|null} vanished 放った結果の消えた量
 * @returns {Object<string, number>|null} 持ち場ごとの火の数の写し。火を持たない敵・兵が消えていなければ null
 */
export function embersLeftOf(state, vanished) {
  if (!state || !vanished) return null;
  return { ...state.counts };
}

/**
 * 画面に渡す、持ち場ごとの火の数。
 * @param {EmbersState|null} state 残り火の状態
 * @returns {Object<string, number>|null} 火の数の写し（持たない敵は null）
 */
export function emberCountsOf(state) {
  return state ? { ...state.counts } : null;
}

/**
 * 画面に渡す、ターンの始まりの自動兵士の内訳。
 * @param {Object<string, number>} autoGains 自動兵士の量（燃える前。0 の持ち場は入らない）
 * @param {EmbersState|null} state 残り火の状態
 * @returns {{ standing: Object<string, number>, burned: Object<string, number>|null }} `standing` は燃えた後に立つ数（`autoGains` と同じ形。0 の持ち場は入らない）、
 *   `burned` は持ち場ごとの燃えた数の写し（火を持たない敵は null）
 */
export function autoTroopStartOf(autoGains, state) {
  const standing = {};
  for (const [gauge, amount] of Object.entries(autoGains)) {
    const left = amount - (state?.autoBurned[gauge] ?? 0);
    if (left > 0) standing[gauge] = left;
  }
  return { standing, burned: state ? { ...state.autoBurned } : null };
}

/**
 * DEBUG: 持ち場に1回分の火を足す（上限まで）。
 * @param {{ embers?: { count: number, max: number } }} spec 敵の種類の設定
 * @param {EmbersState|null} state 残り火の状態
 * @param {string} gauge 足す持ち場
 * @returns {EmbersState|null} 足した状態の写し。持たない敵・知らない持ち場・上限のときは受けた `state`
 */
export function embersWithMore(spec, state, gauge) {
  if (!hasEmbers(spec) || !state || !Object.hasOwn(state.counts, gauge)) return state;
  const added = Math.min(spec.embers.count, spec.embers.max - state.counts[gauge]);
  if (added <= 0) return state;
  return { counts: { ...state.counts, [gauge]: state.counts[gauge] + added }, autoBurned: { ...state.autoBurned } };
}

/**
 * DEBUG: 火を全部消す（燃えた自動兵士の記録は残す）。
 * @param {EmbersState|null} state 残り火の状態
 * @returns {EmbersState|null} 火が全部 0 の状態の写し（持たない敵は null）
 */
export function clearedEmbers(state) {
  if (!state) return null;
  return { counts: zerosOf(Object.keys(state.counts)), autoBurned: { ...state.autoBurned } };
}

/**
 * 中断データの残り火の状態の形を確かめる。設定の上限 `max` とは比べない。
 * 持たない敵は `null` だけ、持つ敵は `counts`・`autoBurned` ちょうどの2つのキーで、どちらも持ち場とちょうど同じキーの 0 以上の整数。
 * @param {{ embers?: unknown }} spec 敵の種類の設定
 * @param {unknown} value 確かめる値
 * @param {{ gauges: readonly string[], keptGauges: readonly string[] }} config ルールの設定
 * @returns {boolean} 形が合えば true
 */
export function isEmbersShape(spec, value, config) {
  if (!hasEmbers(spec)) return value === null;
  if (!isPlainObject(value)) return false;
  const v = /** @type {Record<string, any>} */ (value);
  if (Object.keys(v).length !== 2) return false;
  const gauges = campGaugesOf(config);
  return ['counts', 'autoBurned'].every((field) => {
    const amounts = v[field];
    return isPlainObject(amounts) && Object.keys(amounts).length === gauges.length
      && gauges.every((gauge) => Object.hasOwn(amounts, gauge) && Number.isInteger(amounts[gauge]) && amounts[gauge] >= 0);
  });
}

/**
 * 中断データの、燃えた自動兵士の数が自動兵士の数以下かを確かめる（立つ数が負になるデータを捨てるため）。形は `isEmbersShape` で確かめた後。
 * @param {EmbersState|null} value 残り火の状態
 * @param {Object<string, number>} autoGains 自動兵士の量
 * @returns {boolean} 合えば true（`value` が null なら true）
 */
export function isEmbersAutoConsistent(value, autoGains) {
  if (!value) return true;
  return Object.entries(value.autoBurned).every(([gauge, burned]) => burned <= (autoGains[gauge] ?? 0));
}
