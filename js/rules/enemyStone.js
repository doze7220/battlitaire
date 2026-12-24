/**
 * 責務: 敵が陣地の兵を石像にする仕組みの純粋な計算（石になるゲージ・攻防の入力と後の石像・放った兵が消える呼び出し・解ける計算・画面に渡す値・形の確かめ）。石になる・砕けた後・解ける数えと石像の `vanish` の持ち方はここだけ（砕ける量は `battle.js`）。
 * 放った兵が消える順と割り振り・持ち場の並びの式は `releaseVanish.js` に任せる。呼ぶのは `enemyBattle.js`・`enemyCamp.js` の表の行・`suspendData.js`・`Game.stoneTroops()` だけ。import は `js/rules/` の中だけ（ルール層。乱数は呼ばない）。
 */

import { splitCampTroops } from './enemyRaise.js';
import { heroPowersByGauge } from './heroes.js';
import { campGaugesOf, vanishFromRelease } from './releaseVanish.js';

/**
 * 石像の形。ゲージは石になるゲージ（`stoneGaugesOf`）のキーをすべて持つ。
 * 精鋭を1体ずつのポイントの配列 `elites` で持つ理由: 石の盾が砕けると精鋭が一部だけ削れる。
 * 精鋭の数と上振れからは割り振り直した並びしか作れず、削れた精鋭のポイントを表せない
 * （例: 精鋭 [4, 4] に 2 砕けると [2, 4]。「2体・上振れ 4」から割り振り直すと [3, 3] になる）。解けるときにだけ数と上振れに畳む。
 * `plain` と `people` の書き分け: この形の `plain` は精鋭を含まないふつうの兵の人数。
 * `people`（`vanished` の `people`・`TroopPoints.people`）は精鋭を含む人数の意味でだけ使う。
 * @typedef {Object} StoneState
 * @property {Object<string, { plain: number, elites: number[] }>} troops ゲージごとの、ふつうの兵の人数（精鋭を含まない）と、精鋭1体ずつのポイント（各 2 以上。昇順）。
 * @property {Object<string, number>} vanish ゲージごとの、残りの消える数（人数。精鋭を含む）。
 * @property {number} thawIn あと何回のターンの頭で解けるか（1 以上は石のまま。0 はこのターンの頭に解けた記録）。
 */

/**
 * 画面に渡す石像の値（読むだけの写し）。`count`・`extra`・`points` はここで求め、演出・画面は読むだけで数え直さない。
 * @typedef {Object} StoneView
 * @property {'stone'|'thawed'} state `thawIn` が 1 以上で `'stone'`、0 で `'thawed'`。
 * @property {Object<string, { plain: number, elites: number[], count: number, extra: number, points: number }>} troops
 *   ゲージごとの値。`count` は精鋭の数、`extra` は上振れ Σ(ポイント − 1)、`points` はポイントの合計（`plain` + Σ精鋭）。
 * @property {Object<string, number>} vanish ゲージごとの残りの消える数。
 */

/**
 * 放った兵が消えた量（`releaseVanish.js` の型の別名）。
 * @typedef {import('./releaseVanish.js').VanishedTroops} VanishedTroops
 */

/**
 * 石になるゲージを返す（陣地の兵が立つ持ち場。並びの式は `releaseVanish.js` の `campGaugesOf`）。
 * @param {{ gauges: readonly string[], keptGauges: readonly string[] }} config ルールの設定
 * @returns {string[]} `config.gauges` のうち `config.keptGauges` にないもの（`config.gauges` の順）
 */
export function stoneGaugesOf(config) {
  return campGaugesOf(config);
}

/**
 * 予告が石化の行動か。
 * @param {{ petrify?: boolean }|null|undefined} intent 予告
 * @returns {boolean} 行動の `petrify` が `true` なら true
 */
export function isPetrifying(intent) {
  return intent?.petrify === true;
}

/**
 * ゲージ1つの石像のポイントの合計。
 * @param {{ plain: number, elites: number[] }} troop 石像のゲージ1つ分
 * @returns {number} `plain` + Σ精鋭
 */
function pointsOfTroop(troop) {
  return troop.plain + troop.elites.reduce((sum, point) => sum + point, 0);
}

/**
 * 石像の写しを作る（元は書き換えない）。
 * @param {StoneState} stone 石像
 * @returns {StoneState} 深い写し
 */
function cloneStone(stone) {
  const troops = {};
  for (const gauge of Object.keys(stone.troops)) {
    troops[gauge] = { plain: stone.troops[gauge].plain, elites: stone.troops[gauge].elites.slice() };
  }
  return { troops, vanish: { ...stone.vanish }, thawIn: stone.thawIn };
}

/**
 * 攻防に渡す、石の盾のポイント。石のまま（`thawIn ≥ 1`）で、砕けるゲージのポイントが 1 以上のときだけ値になる。
 * @param {{ petrify?: { crackGauge: string } }} spec 敵の種類の設定
 * @param {StoneState|null} stone 石像（`game.enemy.stone ?? null`）
 * @returns {{ gauge: string, points: number }|null} 石の盾があれば `{ gauge: crackGauge, points }`、なければ `null`
 */
export function stoneBattleInput(spec, stone) {
  if (!spec.petrify || !stone || stone.thawIn < 1) return null;
  const gauge = spec.petrify.crackGauge;
  const troop = stone.troops[gauge];
  if (!troop) return null;
  const points = pointsOfTroop(troop);
  return points >= 1 ? { gauge, points } : null;
}

/**
 * 石像のゲージ1つから、前から `amount` ポイント砕く（元は書き換えない）。
 * 減らす順: ふつうの兵（`plain`）を先に1人1ポイント、次に精鋭を昇順。途中の精鋭は残りのポイントになる。
 * 精鋭のポイントが 1 になれば `plain` へ移し、0 になれば消える。
 * @param {{ plain: number, elites: number[] }} troop 石像のゲージ1つ分
 * @param {number} amount 砕けるポイント
 * @returns {{ plain: number, elites: number[] }} 砕けた後
 */
function crackTroop(troop, amount) {
  let left = amount;
  let plain = troop.plain;
  const cracked = Math.min(plain, left);
  plain -= cracked;
  left -= cracked;
  const elites = [];
  for (const point of troop.elites) {
    if (left >= point) {
      left -= point;
      continue;
    }
    const rest = point - left;
    left = 0;
    if (rest <= 1) plain += rest;
    else elites.push(rest);
  }
  elites.sort((a, b) => a - b);
  return { plain, elites };
}

/**
 * 陣地の兵（ゲージ・精鋭・陣地の英雄）から、ゲージごとの石像の兵を作る。
 * 英雄は精鋭1体として数え、ポイント（強さ）はそのまま持つ。分け方は `enemyRaise.js` の `splitCampTroops`（`enemyBeguile.js` の `beguileTakenOf` と同じ関数）。
 * @param {{ gauges: Object<string, number>, elites: Object<string, { count: number, extra: number }>, heroTroops?: import('./heroes.js').HeroTroop[], config: { gauges: readonly string[], keptGauges: readonly string[] } }} game ゲーム（読むだけ）
 * @returns {Object<string, { plain: number, elites: number[] }>} 石になるゲージごとの兵（ポイント 1 の精鋭は `plain` に数える）
 */
function campTroops(game) {
  const troops = {};
  const heroPowers = heroPowersByGauge(game.heroTroops ?? []);
  for (const gauge of stoneGaugesOf(game.config)) {
    troops[gauge] = splitCampTroops(game.gauges[gauge] ?? 0, game.elites?.[gauge], heroPowers[gauge] ?? []);
  }
  return troops;
}

/**
 * 今の予告の石化で石になる兵の人数（敵の妨害を防ぐ判定の大きさ。`resolveEnemyBattle` が攻防の入力 `petrifyCount` にする）。
 * 数える兵は `stoneAfterBattle` が石像に足す兵と同じ（攻防の前の陣地の兵。精鋭・陣地の英雄も1人）。
 * @param {Parameters<typeof campTroops>[0]} game ゲーム（読むだけ）
 * @param {{ petrify?: boolean }|null|undefined} intent 予告
 * @returns {number} 人数（石化の行動でなければ 0）
 */
export function petrifyCountOf(game, intent) {
  if (!isPetrifying(intent)) return 0;
  return Object.values(campTroops(game)).reduce((sum, troop) => sum + troop.plain + troop.elites.length, 0);
}

/**
 * 攻防の後の石像を求める。
 * 1. `spec.petrify` がない・敵を倒した（`calc.enemyDefeated`）ときは `null`。
 * 2. 元は、今の石像が石のまま（`thawIn ≥ 1`）ならその写し、そうでなければなし（`thawIn` 0 の記録はここで捨てる）。
 * 3. 出来事 `stoneCrack` があれば、元の砕けるゲージから量のポイントを減らす（ふつうの兵が先、精鋭は昇順）。
 * 4. 予告が石化で、そのときの陣地の兵が 1 人以上なら、元に足す（`plain` を足し、`elites` は合わせて昇順、
 *    `vanish` に新しく石になった人数（精鋭を含む）を足し、`thawIn` を `spec.petrify.stoneTurns` にする）。
 *    石像があるうちに次の視線が来たときも同じ（足して、解けるまでを最初から数え直す）。
 *    この攻防で石化を防いだ（`calc.ailmentGuarded` に `petrify`）ときは足さない（前からの石像の扱いは同じ）。
 * 5. 元がなく何も足さなければ `null`。
 * 例: 剣 5 人（ふつう 5）の陣地で視線 → `troops.attack = { plain: 5, elites: [] }`・`vanish.attack = 5`・`thawIn = stoneTurns`。
 * @param {{ petrify?: { stoneTurns: number, crackGauge: string } }} spec 敵の種類の設定
 * @param {StoneState|null} stone 今の石像（`game.enemy.stone ?? null`）
 * @param {{ gauges: Object<string, number>, elites: Object<string, { count: number, extra: number }>, config: { gauges: readonly string[], keptGauges: readonly string[] } }} game ゲーム（攻防の前の陣地の兵。読むだけ）
 * @param {{ petrify?: boolean }|null} intent 予告
 * @param {{ events: Array<{ type: string, gauge?: string, amount?: number }>, enemyDefeated: boolean, ailmentGuarded?: readonly string[] }} calc `computeBattle` の結果
 * @returns {StoneState|null} 攻防の後の石像（写し。引数は書き換えない）
 */
export function stoneAfterBattle(spec, stone, game, intent, calc) {
  if (!spec.petrify || calc.enemyDefeated) return null;
  let next = stone && stone.thawIn >= 1 ? cloneStone(stone) : null;
  if (next) {
    for (const event of calc.events) {
      if (event.type !== 'stoneCrack') continue;
      const troop = next.troops[event.gauge];
      if (troop) next.troops[event.gauge] = crackTroop(troop, event.amount ?? 0);
    }
  }
  if (isPetrifying(intent) && !calc.ailmentGuarded?.includes('petrify')) {
    const camp = campTroops(game);
    let added = false;
    for (const gauge of Object.keys(camp)) {
      if (camp[gauge].plain + camp[gauge].elites.length > 0) added = true;
    }
    if (added) {
      if (!next) {
        next = { troops: {}, vanish: {}, thawIn: 0 };
        for (const gauge of Object.keys(camp)) {
          next.troops[gauge] = { plain: 0, elites: [] };
          next.vanish[gauge] = 0;
        }
      }
      for (const gauge of Object.keys(camp)) {
        const base = next.troops[gauge] ?? { plain: 0, elites: [] };
        next.troops[gauge] = {
          plain: base.plain + camp[gauge].plain,
          elites: base.elites.concat(camp[gauge].elites).sort((a, b) => a - b),
        };
        next.vanish[gauge] = (next.vanish[gauge] ?? 0) + camp[gauge].plain + camp[gauge].elites.length;
      }
      next.thawIn = spec.petrify.stoneTurns;
    }
  }
  return next;
}

/**
 * 放った兵が石像の数だけ消える計算。精鋭の抽選の後に呼ぶ（抽選の乱数は変えない）。
 * 消える順と割り振りは `releaseVanish.js` の `vanishFromRelease`（消せる数は `stone.vanish`）。ここは石像の有無の確かめと `vanish` の書き戻しだけ。
 * なにもしないとき（石像がない・石のままでない・消える数が全部 0 ・放った兵がない）は、受けた値をそのまま返し `vanished` は `null`。
 * 例: 残りの消える数 5・放った剣 3 人（精鋭 1）→ 3 人とも消え（ふつう 2・精鋭 1）、残りの消える数は 2。
 * @param {StoneState|null} stone 石像（`game.enemy.stone ?? null`）
 * @param {{ segments: Array<{ gauge: string, amount: number }>, allSuits: null|{ amount: number, parts: Array<{ gauge: string }> } }} calc `computeRelease` の結果
 * @param {{ gains: Object<string, number>, draw: import('./elites.js').EliteDraw, heroes?: import('./heroes.js').HeroRelease[] }} kept 表の前の行までの結果（`heroes` は放った英雄。なければ空）
 * @param {{ gauges: readonly string[], keptGauges: readonly string[] }} config ルールの設定
 * @returns {{ gains: Object<string, number>, draw: import('./elites.js').EliteDraw, heroes: import('./heroes.js').HeroRelease[], stone: StoneState|null, vanished: VanishedTroops|null }}
 *   `gains` は消えた人数（英雄を除く）を引いた値、`draw` は消えた精鋭の分を引いた写し（`addElites` に渡す）、`heroes` は消えなかった英雄、`stone` は `vanish` を減らした写し
 */
export function keepRelease(stone, calc, kept, config) {
  const same = { gains: kept.gains, draw: kept.draw, heroes: kept.heroes ?? [], stone, vanished: null };
  if (!stone || stone.thawIn < 1) return same;
  const out = vanishFromRelease(calc, kept, stone.vanish, stoneGaugesOf(config));
  if (!out.vanished) return same;
  return {
    gains: out.gains,
    draw: out.draw,
    heroes: out.heroes,
    stone: { troops: cloneStone(stone).troops, vanish: out.left, thawIn: stone.thawIn },
    vanished: out.vanished,
  };
}

/**
 * ターンの頭に石像が解ける計算。
 * 石像が `null`・`thawIn` 0 なら `{ stone: null, gains: null, elites: null }`。`thawIn − 1` が 1 以上なら石のまま（`thawIn` を減らした写し）。
 * 0 になったら、`gains`（ゲージ → `plain` + Σ精鋭）と `elites`（`addElites` に渡す `{ counts, extra }`）を返す。
 * 石像は `thawIn: 0`・`vanish` が全部 0 の記録にする（このターンの始まりの見せ方・中断データのため。攻防の後に捨てる）。
 * 例: `thawIn` 2 → 1（石のまま）→ 0（解ける）。精鋭の並びを数と上振れに畳むので、解けた後に割り振り直すと並びが変わりうる。
 * @param {StoneState|null} stone 石像（`game.enemy.stone ?? null`）
 * @returns {{ stone: StoneState|null, gains: Object<string, number>|null, elites: { counts: Object<string, number>, extra: Object<string, number> }|null }}
 */
export function thawStone(stone) {
  if (!stone || stone.thawIn <= 0) return { stone: null, gains: null, elites: null };
  const next = cloneStone(stone);
  next.thawIn = stone.thawIn - 1;
  if (next.thawIn >= 1) return { stone: next, gains: null, elites: null };
  const gains = {};
  const counts = {};
  const extra = {};
  for (const gauge of Object.keys(next.troops)) {
    const troop = next.troops[gauge];
    gains[gauge] = pointsOfTroop(troop);
    counts[gauge] = troop.elites.length;
    extra[gauge] = troop.elites.reduce((sum, point) => sum + point - 1, 0);
    next.vanish[gauge] = 0;
  }
  return { stone: next, gains, elites: { counts, extra } };
}

/**
 * 画面に渡す石像の値を作る。`count`・`extra`・`points` はここで求め、演出・画面は読むだけ（数え直さない）。
 * @param {StoneState|null} stone 石像（`game.enemy.stone ?? null`）
 * @returns {StoneView|null} 石像がなければ `null`。値は写し
 */
export function stoneView(stone) {
  if (!stone) return null;
  const troops = {};
  for (const gauge of Object.keys(stone.troops)) {
    const troop = stone.troops[gauge];
    troops[gauge] = {
      plain: troop.plain,
      elites: troop.elites.slice(),
      count: troop.elites.length,
      extra: troop.elites.reduce((sum, point) => sum + point - 1, 0),
      points: pointsOfTroop(troop),
    };
  }
  return { state: stone.thawIn >= 1 ? 'stone' : 'thawed', troops, vanish: { ...stone.vanish } };
}

/**
 * 値がプレーンなオブジェクト（配列でなく、プロトタイプが `Object.prototype` か `null`）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * 中断データの敵の石像 `stone` の形が正しいか（どんな値でも例外を投げない。設定の数値とは比べない）。
 * - 石化しない敵（`spec.petrify` がない）: `stone === null`。
 * - 石化する敵: `null`、または石像の形。石像は `troops`・`vanish`・`thawIn` ちょうどこの 3 つのキー。
 *   `troops`・`vanish` のキーは石になるゲージとちょうど同じ。`troops[g]` は `plain`・`elites` ちょうどこの 2 つのキーで、
 *   `plain` と `vanish[g]` は 0 以上の整数、`elites` は 2 以上の整数の昇順、`thawIn` は 0 以上の整数（`stoneTurns` とは比べない）。余分なキーがあれば false。
 * @param {{ petrify?: unknown }} spec 敵の種類の設定
 * @param {unknown} value 確かめる値
 * @param {{ gauges: readonly string[], keptGauges: readonly string[] }} config ルールの設定
 * @returns {boolean} 形が合えば true
 */
export function isStoneShape(spec, value, config) {
  if (value === null) return true;
  if (!spec.petrify) return false;
  if (!isPlainObject(value)) return false;
  const gauges = stoneGaugesOf(config);
  const v = /** @type {Record<string, any>} */ (value);
  if (Object.keys(v).length !== 3 || !Object.hasOwn(v, 'troops') || !Object.hasOwn(v, 'vanish') || !Object.hasOwn(v, 'thawIn')) return false;
  if (!Number.isInteger(v.thawIn) || v.thawIn < 0) return false;
  for (const field of ['troops', 'vanish']) {
    if (!isPlainObject(v[field])) return false;
    if (Object.keys(v[field]).length !== gauges.length) return false;
    for (const gauge of gauges) if (!Object.hasOwn(v[field], gauge)) return false;
  }
  for (const gauge of gauges) {
    const troop = v.troops[gauge];
    if (!isPlainObject(troop)) return false;
    if (Object.keys(troop).length !== 2 || !Object.hasOwn(troop, 'plain') || !Object.hasOwn(troop, 'elites')) return false;
    if (!Number.isInteger(troop.plain) || troop.plain < 0) return false;
    if (!Array.isArray(troop.elites)) return false;
    for (let i = 0; i < troop.elites.length; i++) {
      const point = troop.elites[i];
      if (!Number.isInteger(point) || point < 2) return false;
      if (i > 0 && point < troop.elites[i - 1]) return false;
    }
    if (!Number.isInteger(v.vanish[gauge]) || v.vanish[gauge] < 0) return false;
  }
  return true;
}
