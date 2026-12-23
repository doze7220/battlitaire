/**
 * 責務: 敵が陣地の兵を石像にする仕組みの純粋な計算（石になるゲージ・攻防の入力と攻防の後の石像・放った兵が消える計算・ターンの頭に解ける計算・画面に渡す値・形の確かめ）。
 * 呼ぶのは `enemyBattle.js`・`enemyCamp.js` の表の行・`suspendData.js`・`Game.stoneTroops()` だけ。import は `js/rules/` の中だけ（ルール層。乱数は呼ばない）。石像の兵の数え（石になる・砕けた後・消える・解ける）はここだけ（砕ける量は `battle.js`）。
 */

import { splitCampTroops } from './enemyRaise.js';
import { heroPowersByGauge } from './heroes.js';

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
 * 放った兵が消えた量。
 * @typedef {Object} VanishedTroops
 * @property {Array<{ people: number, elites: number }>} segments `calc.segments` と同じ並び（`people` は消えた人数で精鋭を含み、`elites` はそのうちの精鋭）。
 * @property {Array<{ people: number, elites: number }>} allSuits 4スートそろいの `parts` と同じ並び（そろわなければ空）。
 * @property {Object<string, number>} gauges ゲージごとの消えた人数（精鋭・英雄を含む）。
 * @property {boolean[]} heroes 放った英雄（`kept.heroes`）と同じ並びの、消えたかの真偽。
 */

/**
 * 石になるゲージを返す（ターンの頭に戻るゲージ＝陣地の兵。今は剣・盾・修理。金貨は入らない）。
 * @param {{ gauges: readonly string[], keptGauges: readonly string[] }} config ルールの設定
 * @returns {string[]} `config.gauges` のうち `config.keptGauges` にないもの（`config.gauges` の順）
 */
export function stoneGaugesOf(config) {
  return config.gauges.filter((gauge) => !config.keptGauges.includes(gauge));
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
 * 消える量: ゲージ g ごとに、放った人数 R（区切り `seg.amount` の合計と、4スートそろいの `allSuits.amount`）、
 * 精鋭 E（`kept.draw.counts[g]`）、消える数 L = min(vanish[g], R)。消えるふつうの兵は min(L, R − E)、消える精鋭は残り。
 * 割り振り: 区切りの並び（列の下から）→ 4スートそろいの `parts` の並びの順に、ふつうの兵を先に全部、足りなければ精鋭を同じ順に。
 * 放った英雄（`kept.heroes`）は1人として数え（放った人数 R に足す。`gains` には入っていない）、消える順は「ふつうの兵 → 精鋭 → 英雄」。
 * 英雄は `kept.heroes` の前から消え、消えた英雄は戻り値の `heroes` から外し、`vanished.heroes` に真偽で出す。`vanished.gauges` の人数は英雄を含む。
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
  const keptHeroes = kept.heroes ?? [];
  const same = { gains: kept.gains, draw: kept.draw, heroes: keptHeroes, stone, vanished: null };
  if (!stone || stone.thawIn < 1) return same;
  const segOut = calc.segments.map(() => ({ people: 0, elites: 0 }));
  const partOut = (calc.allSuits ? calc.allSuits.parts : []).map(() => ({ people: 0, elites: 0 }));
  const gains = { ...kept.gains };
  const counts = { ...kept.draw.counts };
  const extra = { ...kept.draw.extra };
  const vanish = { ...stone.vanish };
  const gaugesOut = {};
  const heroGone = keptHeroes.map(() => false);
  let total = 0;
  for (const gauge of stoneGaugesOf(config)) {
    /** @type {Array<{ amount: number, elites: number, out: { people: number, elites: number } }>} */
    const items = [];
    calc.segments.forEach((seg, i) => {
      if (seg.gauge === gauge) items.push({ amount: seg.amount, elites: kept.draw.segments[i] ?? 0, out: segOut[i] });
    });
    if (calc.allSuits) {
      calc.allSuits.parts.forEach((part, j) => {
        if (part.gauge === gauge) items.push({ amount: calc.allSuits.amount, elites: kept.draw.allSuits[j] ?? 0, out: partOut[j] });
      });
    }
    const heroIdx = [];
    keptHeroes.forEach((hero, k) => {
      if (hero.gauge === gauge) heroIdx.push(k);
    });
    const released = items.reduce((sum, item) => sum + item.amount, 0) + heroIdx.length;
    const elites = items.reduce((sum, item) => sum + item.elites, 0);
    const lost = Math.min(stone.vanish[gauge] ?? 0, released);
    gaugesOut[gauge] = lost;
    if (lost <= 0) continue;
    total += lost;
    const normalLost = Math.min(lost, released - elites - heroIdx.length);
    const eliteLost = Math.min(lost - normalLost, elites);
    const heroLost = lost - normalLost - eliteLost;
    let normalLeft = normalLost;
    let eliteLeft = eliteLost;
    for (let h = 0; h < heroLost; h++) heroGone[heroIdx[h]] = true;
    for (const item of items) {
      const n = Math.min(normalLeft, item.amount - item.elites);
      normalLeft -= n;
      item.out.people += n;
    }
    for (const item of items) {
      const n = Math.min(eliteLeft, item.elites);
      eliteLeft -= n;
      item.out.people += n;
      item.out.elites += n;
    }
    gains[gauge] = (gains[gauge] ?? 0) - normalLost - eliteLost;
    counts[gauge] = (counts[gauge] ?? 0) - eliteLost;
    extra[gauge] = (extra[gauge] ?? 0) - eliteLost * ((kept.draw.points[gauge] ?? 1) - 1);
    vanish[gauge] = (stone.vanish[gauge] ?? 0) - lost;
  }
  if (total === 0) return same;
  return {
    gains,
    draw: { ...kept.draw, counts, extra },
    heroes: keptHeroes.filter((hero, k) => !heroGone[k]),
    stone: { troops: cloneStone(stone).troops, vanish, thawIn: stone.thawIn },
    vanished: { segments: segOut, allSuits: partOut, gauges: gaugesOut, heroes: heroGone },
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
