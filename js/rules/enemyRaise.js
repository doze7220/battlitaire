/**
 * 責務: 敵の攻撃で死んだ盾の兵を亡者（次のターンに持ち越す攻撃のユニット）にする敵の純粋な計算（前から使ったポイントで死んだ兵の人数・攻防に渡す盾の兵のポイントの形）と、精鋭1体ずつのポイントの割り振り（陣地の英雄を最後に含む。亡者・石像・魅了（小）が使う）と、陣地の兵の分け方（石像・魅了（小）が使う）。
 * 何も import しない（ルール層）。
 * 襲い方・予告・状態・中断データは `enemySplit.js` の子と同じ仕組みで、違いは数の決まり方だけ。
 */

/**
 * 攻防に渡す、ひとつのゲージの兵のポイントの形。
 * @typedef {Object} TroopPoints
 * @property {number} people 人数（ゲージ − 上振れ。自動兵士を含む）
 * @property {number} elites 精鋭の数
 * @property {number} extra 上振れ（精鋭のポイントのうち 1 を超える分の合計）
 * @property {number[]} heroes 陣地の英雄1体ずつのポイント（`elites`・`extra` に含まれる。英雄は精鋭1体として数える）
 */

/**
 * 攻防に渡す亡者の入力の形（`battle.js` の `BattleInput.raise`）。
 * 亡者になるのは敵の攻撃で死んだ盾の兵だけなので、盾だけを持つ。形はここだけで決める。
 * @typedef {Object} RaiseTroops
 * @property {TroopPoints} shield 盾の兵のポイントの形
 */

/**
 * ゲージの値と精鋭の状態から、兵のポイントの形を作る。
 * @param {number} gauge ゲージの値（0 以上の整数）
 * @param {{ count: number, extra: number }|undefined} elite `game.elites` のそのゲージの精鋭の状態（`undefined` は精鋭なし）
 * @param {readonly number[]} [heroes] そのゲージの陣地の英雄1体ずつのポイント（`heroPowersByGauge` の値。省くと英雄なし）
 * @returns {TroopPoints} `people = gauge − extra`（0 未満にならない）。`heroes` は渡された並びの写し
 */
export function troopPointsOf(gauge, elite, heroes = []) {
  const extra = elite?.extra ?? 0;
  return { people: Math.max(0, gauge - extra), elites: elite?.count ?? 0, extra, heroes: heroes.slice() };
}

/**
 * 陣地の精鋭1体ずつのポイントの並びを返す（亡者・石像・魅了（小）が使う。英雄を含む割り振りはここだけ）。
 * 英雄を除いた精鋭を `elitePointsOf` で割り振り（昇順）、英雄1体ずつのポイントを最後に足す
 * （演出の名簿の並び「ふつうの兵 → 精鋭 → 英雄」と同じ。英雄は最後に使われる）。英雄がいなければ `elitePointsOf` と同じ。
 * 例: 精鋭 3 体（上振れ 6）のうち英雄が [5] なら、ふつうの精鋭 2 体は上振れ 2 で `[2, 2]`、全体は `[2, 2, 5]`。
 * @param {TroopPoints} troops 兵のポイントの形
 * @returns {number[]} 長さ `troops.elites` の並び（ふつうの精鋭が昇順・英雄が最後）
 */
export function campElitePointsOf(troops) {
  const heroes = troops.heroes ?? [];
  const heroExtra = heroes.reduce((sum, power) => sum + (power - 1), 0);
  return [
    ...elitePointsOf(troops.elites - heroes.length, Math.max(0, troops.extra - heroExtra)),
    ...heroes,
  ];
}

/**
 * 陣地の兵を「ふつうの兵」と「2 ポイント以上の精鋭」に分ける（石像・魅了（小）が使う。この分け方はここだけ）。
 * `troopPointsOf` と `campElitePointsOf` の並び（陣地の英雄を含む）から、ポイント 1 の精鋭はふつうの兵に数え、
 * 2 ポイント以上の精鋭のポイントは取り出した後に昇順に並べ直す。
 * 例: ゲージ 6・精鋭 2 体（上振れ 0）なら `{ plain: 6, elites: [] }`、ゲージ 6・精鋭 2 体（上振れ 4）なら `{ plain: 0, elites: [3, 3] }`。
 * @param {number} gauge ゲージの値（0 以上の整数）
 * @param {{ count: number, extra: number }|undefined} elite `game.elites` のそのゲージの精鋭の状態（`undefined` は精鋭なし）
 * @param {readonly number[]} [heroes] そのゲージの陣地の英雄1体ずつのポイント（`heroPowersByGauge` の値。省くと英雄なし）
 * @returns {{ plain: number, elites: number[] }} `plain` はふつうの兵の人数（ポイント 1 の精鋭を含む）、`elites` は 2 ポイント以上の精鋭のポイントの昇順の並び
 */
export function splitCampTroops(gauge, elite, heroes = []) {
  const points = troopPointsOf(gauge, elite, heroes);
  const all = campElitePointsOf(points);
  const elites = all.filter((point) => point >= 2).sort((a, b) => a - b);
  const plain = Math.max(0, points.people - points.elites) + all.filter((point) => point === 1).length;
  return { plain, elites };
}

/**
 * 精鋭1体ずつのポイントの並びを、精鋭の数と上振れから割り振って返す（`campElitePointsOf` が使う。割り振りの式はここだけ）。
 * 1体のポイントは `1 + floor(extra / count)`。割り切れないとき（DEBUG でターンの途中に能力を変えたときだけ）は、
 * 余り `extra % count` 体が +1（後ろの精鋭）。
 * 例: `elitePointsOf(2, 4)` は `[3, 3]`、`elitePointsOf(3, 4)` は `[2, 2, 3]`、`elitePointsOf(0, 0)` は `[]`。
 * @param {number} count 精鋭の数（0 以下なら空の並び）
 * @param {number} extra 上振れ（精鋭のポイントのうち 1 を超える分の合計）
 * @returns {number[]} 長さ `count` の昇順の並び（合計は `count + extra`）
 */
export function elitePointsOf(count, extra) {
  const n = Math.max(0, count);
  if (n === 0) return [];
  const base = 1 + Math.floor(extra / n);
  const bonus = extra % n;
  const points = [];
  for (let i = 0; i < n; i++) points.push(i < n - bonus ? base : base + 1);
  return points;
}

/**
 * 前から `spent` ポイントを使ったとき、ポイントを使い切られた兵の人数を数える。
 * 並びは「ふつうの兵（`people − elites` 人。1人1ポイント）が先・精鋭が後」（演出の名簿の並びと同じ）。
 * 精鋭のポイントは `campElitePointsOf` の並び（少ないポイントの精鋭が先・英雄が最後）。一部だけ使われた精鋭は数えない。
 * 例: 盾 6 人（ふつう 4・精鋭 2（3ポイント）。ゲージ 10）に 7 → 5 人、8 → 5 人、10 → 6 人。
 * @param {TroopPoints} troops 兵のポイントの形
 * @param {number} spent 前から使ったポイント
 * @returns {number} 使い切られた兵の人数（0 以上の整数。`spent` が 0 以下なら 0）
 */
export function troopDeaths(troops, spent) {
  if (spent <= 0) return 0;
  const elites = Math.max(0, troops.elites);
  const normal = Math.max(0, troops.people - elites);
  let left = spent;
  let deaths = Math.min(normal, left);
  left -= deaths;
  if (left <= 0 || elites === 0) return deaths;
  for (const points of campElitePointsOf(troops)) {
    if (left < points) break;
    left -= points;
    deaths += 1;
  }
  return deaths;
}

/**
 * 攻防に渡す、盾の兵のポイントの形を作る。
 * @param {{ raise?: boolean }} spec 敵の種類の設定
 * @param {Object<string, number>} gauges ゲージ（`defense`）の値
 * @param {Object<string, { count: number, extra: number }>} elites `game.elites`（ゲージ → 精鋭の状態）
 * @param {Object<string, number[]>} [heroPowers] ゲージ → 陣地の英雄1体ずつのポイント（`heroes.js` の `heroPowersByGauge`。読むのは `defense` だけ。省くと英雄なし）
 * @returns {RaiseTroops|null} `spec.raise` が真の敵だけ。そうでなければ `null`
 */
export function raiseTroopsOf(spec, gauges, elites, heroPowers = {}) {
  if (spec.raise !== true) return null;
  return {
    shield: troopPointsOf(gauges.defense ?? 0, elites.defense, heroPowers.defense ?? []),
  };
}
