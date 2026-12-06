/** 英雄の種類の表（`RULES.heroes`）を引くこと・型ごとの効き方の表 `HERO_TYPES`・その回の英雄の状態と強さ・放った札から出る英雄を求める。
 * 放った札の順の区切りと英雄の並び（演出の玉の順）・陣地の英雄の精鋭への足し方とポイントの引き方・形の確かめも持つ（純粋関数。ルール層。乱数は呼ばない）。
 * 英雄の識別子で分岐しない（種類は表を引く）。import は `./card.js` の `isJoker` だけ。
 */

import { isJoker } from './card.js';

/**
 * その回の英雄の状態。
 * @typedef {Object} HeroState
 * @property {string} id 英雄の識別子（`RULES.heroes` のキー）。
 * @property {number} level レベル（1 以上）。
 * @property {number} appearances その回に出た回数（0 以上）。
 */

/**
 * 陣地に出た英雄1体。
 * @typedef {Object} HeroTroop
 * @property {string} heroId 英雄の識別子。
 * @property {string} gauge 出るユニットのゲージの識別子（兵が加わるゲージ）。
 * @property {number} power 強さ（兵のポイント。1 以上）。
 */

/**
 * 放った結果の英雄1体。
 * @typedef {HeroTroop & { cardIndex: number }} HeroRelease
 * `cardIndex` は放った札の並びの中の、ジョーカーの札の位置。
 */

/**
 * 放った札の順の区切りと英雄の並びの1つ。
 * @typedef {Object} ReleasePart
 * @property {'segment'|'hero'} type 区切りか英雄か。
 * @property {number} index `segments` か `heroes` の番号。
 * @property {string} gauge 飛ぶ先のゲージの識別子。
 */

/**
 * 英雄の種類の表を引くための設定の構造型。
 * @typedef {Object} HeroConfig
 * @property {Readonly<Object<string, Readonly<import('./config.js').HeroSpec>>>} heroes 英雄の種類の表。
 * @property {Readonly<{id: string, level: number}>} startHero 英雄の記録の初め（`js/rules/heroRecord.js`）。`Game` に英雄を渡さないときの初めの英雄。
 */

/**
 * 英雄の強さを求める。強さ = `power.start + min(power.step × hero.appearances, 伸びの上限)`。
 * 伸びの上限は `power.caps[min(レベル, 長さ) − 1]`（なければ 0）。
 * @param {Readonly<import('./config.js').HeroSpec>} spec 英雄の種類の設定。
 * @param {HeroState} hero その回の英雄の状態（出る前の回数を持つ）。
 * @returns {number} 強さ。
 */
export function heroPowerOf(spec, hero) {
  const { power } = spec;
  const cap = power.caps[Math.min(hero.level, power.caps.length) - 1] ?? 0;
  return power.start + Math.min(power.step * hero.appearances, cap);
}

/**
 * 型ごとの効き方の表（型の識別子 → 効き方）。
 * 英雄の型を足すときはここへ1行（`config.js` の先頭の「足すときに書き足す所（英雄の種類）」）。今は使わない型の中身は作らない。
 * 行き先 `after` は今は `'discard'` だけで、放ったジョーカーは `Game.releaseColumn` でほかの札と一緒に捨て札へ行く。
 * `release`: 放つと効く型。`releaseTroop(spec, hero)` が出る兵（`HeroTroop`）を返す。
 * @type {Readonly<Object<string, Readonly<{ releaseTroop: (spec: Readonly<import('./config.js').HeroSpec>, hero: HeroState) => (HeroTroop|null) }>>>}
 */
export const HERO_TYPES = Object.freeze({
  release: Object.freeze({
    releaseTroop: (spec, hero) => ({
      heroId: hero.id,
      gauge: spec.unit,
      power: heroPowerOf(spec, hero),
    }),
  }),
});

/**
 * 英雄の識別子から種類の設定を引く。
 * @param {HeroConfig} config 設定。
 * @param {string} id 英雄の識別子。
 * @returns {Readonly<import('./config.js').HeroSpec>} 英雄の種類の設定。
 * @throws {Error} 表にない識別子のとき。
 */
export function heroSpecOf(config, id) {
  const spec = Object.hasOwn(config.heroes, id) ? config.heroes[id] : undefined;
  if (!spec) throw new Error(`heroes: 知らない英雄の識別子 ${id}`);
  return spec;
}

/**
 * その回の英雄の初めの状態を作る（`config.startHero` は読まない。何を渡すかは呼ぶ側が決める）。
 * @param {HeroConfig} config 設定。
 * @param {{id: string, level: number}} pick その回の英雄の識別子とレベル（記録の読み方が 1〜maxLevel に収めたもの）。
 * @returns {HeroState} `{ id, level, appearances: 0 }`。
 * @throws {Error} 表にない識別子のとき、レベルが 1〜maxLevel の整数でないとき。
 */
export function createHeroState(config, pick) {
  const spec = heroSpecOf(config, pick.id);
  if (!Number.isInteger(pick.level) || pick.level < 1 || pick.level > spec.maxLevel) {
    throw new Error(`heroes: 英雄のレベルは 1〜maxLevel（${spec.maxLevel}）の整数で渡してください: ${pick.level}`);
  }
  return { id: pick.id, level: pick.level, appearances: 0 };
}

/**
 * 放った札の中のジョーカー1枚ごとに、型の効き方を引いて出る英雄を求める。
 * 強さは出る前の回数で決まる（1回目は回数 0）。出た数だけ `appearances` を足す。乱数は呼ばない。
 * @param {HeroState} hero その回の英雄の状態（書き換えない）。
 * @param {import('./card.js').Card[]} cards 放った札（列の下から順）。
 * @param {HeroConfig} config 設定。
 * @returns {{ troops: HeroRelease[], hero: HeroState }} 出た英雄の並びと新しい英雄の状態（出なければ同じオブジェクト）。
 */
export function releaseHeroes(hero, cards, config) {
  const spec = heroSpecOf(config, hero.id);
  const type = Object.hasOwn(HERO_TYPES, spec.type) ? HERO_TYPES[spec.type] : undefined;
  if (!type) throw new Error(`heroes: 知らない英雄の型 ${spec.type}`);
  /** @type {HeroRelease[]} */
  const troops = [];
  let current = hero;
  cards.forEach((card, cardIndex) => {
    if (!isJoker(card)) return;
    const troop = type.releaseTroop(spec, current);
    if (!troop) return;
    troops.push({ ...troop, cardIndex });
    current = { ...current, appearances: current.appearances + 1 };
  });
  return { troops, hero: current };
}

/**
 * 放った札の順に、区切りの最初の札と英雄の札を並べる（演出が玉の並びに使う。演出は数え直さない）。
 * 区切りは `segments[s].count` 枚ずつ数えて進み、英雄の出ないジョーカーは飛ばす。
 * @param {import('./card.js').Card[]} cards 放った札（列の下から順）。
 * @param {Array<{ gauge: string, count: number }>} segments 区切りの並び（`computeRelease` の結果）。
 * @param {HeroRelease[]} troops 出た英雄の並び。
 * @returns {ReleasePart[]} 放った札の順の区切りと英雄。
 */
export function releaseSequenceOf(cards, segments, troops) {
  /** @type {ReleasePart[]} */
  const parts = [];
  let s = -1;
  let remaining = 0;
  cards.forEach((card, i) => {
    if (isJoker(card)) {
      const k = troops.findIndex((troop) => troop.cardIndex === i);
      if (k >= 0) parts.push({ type: 'hero', index: k, gauge: troops[k].gauge });
      return;
    }
    if (remaining === 0) {
      s += 1;
      if (!segments[s]) return;
      parts.push({ type: 'segment', index: s, gauge: segments[s].gauge });
      remaining = segments[s].count;
    }
    remaining -= 1;
  });
  return parts;
}

/**
 * 英雄の並びを精鋭の状態に足す形にする（`addElites` に渡す形）。
 * @param {readonly HeroTroop[]} troops 英雄の並び。
 * @returns {{ counts: Object<string, number>, extra: Object<string, number> }} ゲージごとの英雄の数と Σ(強さ − 1)。
 */
export function heroElitesOf(troops) {
  /** @type {Object<string, number>} */
  const counts = {};
  /** @type {Object<string, number>} */
  const extra = {};
  for (const troop of troops) {
    counts[troop.gauge] = (counts[troop.gauge] ?? 0) + 1;
    extra[troop.gauge] = (extra[troop.gauge] ?? 0) + (troop.power - 1);
  }
  return { counts, extra };
}

/**
 * ゲージごとの英雄1体ずつの強さ（並びの順）を返す。
 * @param {readonly HeroTroop[]} troops 英雄の並び。
 * @returns {Object<string, number[]>} ゲージ → 強さの並び。
 */
export function heroPowersByGauge(troops) {
  /** @type {Object<string, number[]>} */
  const powers = {};
  for (const troop of troops) (powers[troop.gauge] ??= []).push(troop.power);
  return powers;
}

/**
 * そのゲージの英雄を除いた新しい並びを返す。
 * @param {readonly HeroTroop[]} troops 英雄の並び（書き換えない）。
 * @param {string} gauge 除くゲージの識別子。
 * @returns {HeroTroop[]} そのゲージを除いた並び。
 */
export function withoutHeroTroopsOf(troops, gauge) {
  return troops.filter((troop) => troop.gauge !== gauge);
}

/**
 * 放った英雄を陣地へ足す値を求める。放った英雄を陣地へ足す値を求めるのはここだけ（`Game.releaseColumn` は返った値を入れるだけ）。
 * 引数は書き換えない。
 * @param {readonly HeroRelease[]} released 放った英雄（`releaseHeroes` の `troops`）。
 * @param {readonly HeroRelease[]} keptHeroes 補正の後に残った英雄。
 * @param {readonly boolean[]|null} vanishedHeroes `released` と同じ並びの消えたかの真偽（`null` は何も消えていない）。
 * @returns {{ gains: Object<string, number>, elites: { counts: Object<string, number>, extra: Object<string, number> }, troops: HeroTroop[], results: Array<HeroRelease & { vanished: boolean }> }}
 *   `gains` はゲージごとの強さの合計、`elites` は精鋭に足す形、`troops` は陣地の英雄に足す並び、`results` は結果の英雄。
 */
export function campHeroesOf(released, keptHeroes, vanishedHeroes) {
  /** @type {Object<string, number>} */
  const gains = {};
  for (const troop of keptHeroes) gains[troop.gauge] = (gains[troop.gauge] ?? 0) + troop.power;
  return {
    gains,
    elites: heroElitesOf(keptHeroes),
    troops: keptHeroes.map((troop) => ({
      heroId: troop.heroId,
      gauge: troop.gauge,
      power: troop.power,
    })),
    results: released.map((troop, k) => ({ ...troop, vanished: vanishedHeroes?.[k] ?? false })),
  };
}

/**
 * 値がプレーンなオブジェクトで、キーがちょうど `keys` か。
 * @param {unknown} value 確かめる値。
 * @param {string[]} keys 期待するキー。
 * @returns {boolean} 合えば `true`。
 */
function hasExactKeys(value, keys) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return false;
  const actual = Object.keys(value);
  return actual.length === keys.length && keys.every((key) => actual.includes(key));
}

/**
 * 値がその回の英雄の状態の形か確かめる（例外を投げない）。
 * @param {unknown} value 確かめる値。
 * @param {Pick<HeroConfig, 'heroes'>} config 設定。
 * @returns {boolean} キーがちょうど3つで、`id` が表のキー、`level` が 1 以上の整数、`appearances` が 0 以上の整数なら `true`。
 */
export function isHeroState(value, config) {
  if (!hasExactKeys(value, ['id', 'level', 'appearances'])) return false;
  const { id, level, appearances } = /** @type {{ id: unknown, level: unknown, appearances: unknown }} */ (value);
  return (
    typeof id === 'string' &&
    Object.hasOwn(config.heroes, id) &&
    Number.isInteger(level) &&
    /** @type {number} */ (level) >= 1 &&
    Number.isInteger(appearances) &&
    /** @type {number} */ (appearances) >= 0
  );
}

/**
 * 値が陣地の英雄の並びの形か確かめる（例外を投げない）。
 * @param {unknown} value 確かめる値。
 * @param {Pick<HeroConfig, 'heroes'> & { gauges: readonly string[] }} config 設定。
 * @returns {boolean} 配列で、各要素がキーちょうど `heroId`・`gauge`・`power`（表のキー・ゲージのどれか・1 以上の整数）なら `true`。
 */
export function isHeroTroops(value, config) {
  if (!Array.isArray(value)) return false;
  return value.every((item) => {
    if (!hasExactKeys(item, ['heroId', 'gauge', 'power'])) return false;
    const { heroId, gauge, power } = item;
    return (
      typeof heroId === 'string' &&
      Object.hasOwn(config.heroes, heroId) &&
      typeof gauge === 'string' &&
      config.gauges.includes(gauge) &&
      Number.isInteger(power) &&
      power >= 1
    );
  });
}

/**
 * 陣地の英雄が精鋭の状態に収まるか確かめる（ゲージごとに英雄の数 ≤ 精鋭の数、Σ(強さ − 1) ≤ 上振れ）。例外を投げない。
 * @param {readonly HeroTroop[]} troops 陣地の英雄。
 * @param {Object<string, { count: number, extra: number }>} elites ゲージごとの精鋭の状態。
 * @returns {boolean} 収まれば `true`。
 */
export function heroTroopsFitElites(troops, elites) {
  const { counts, extra } = heroElitesOf(troops);
  for (const gauge of Object.keys(counts)) {
    const elite = elites?.[gauge];
    if (!elite) return false;
    if (counts[gauge] > elite.count || extra[gauge] > elite.extra) return false;
  }
  return true;
}
