/** 英雄の種類の表（`RULES.heroes`）を引くこと・型（発動の時点）の表 `HERO_TYPES` と効き目の表 `HERO_EFFECTS`・その回の英雄の状態と強さ・放った札から出る英雄と効き目（守り・付け替え・先制）・守りの修理の量を求める。
 * 常駐の型の判定と常駐の量（ターンの頭に足す量・城の弓兵）・放った札の順の区切りと英雄・効き目の並び・陣地の英雄の精鋭への足し方とポイントの引き方・形の確かめも持つ（純粋関数。ルール層。乱数は呼ばない）。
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
 * 放った札の順の区切り・英雄・兵を出さない効き目の玉の並びの1つ。
 * @typedef {Object} ReleasePart
 * @property {'segment'|'hero'|'effect'} type 区切りか英雄か、兵を出さない効き目の玉か。
 * @property {number} index `segments`・`troops`・`effects` の番号。
 * @property {string|null} gauge 飛ぶ先のゲージの識別子（`null` は城。`'effect'` だけ）。
 */

/**
 * 城に掛かる守り（そのターンの敵の攻撃を全て防ぎ、防いだ量の一部で城を修理する）。
 * @typedef {Object} HeroGuard
 * @property {string} heroId 英雄の識別子。
 * @property {number} repairPercent 防いだ量のうち城の修理に回す百分率。
 */

/**
 * そのターンの攻防を先制にする印（自軍の剣が敵の攻撃より先に当たる）。
 * @typedef {Object} HeroFirstStrike
 * @property {string} heroId 英雄の識別子。
 */

/**
 * 束の兵の付け替え先と上乗せ。
 * @typedef {Object} HeroReshape
 * @property {string} heroId 英雄の識別子。
 * @property {string} gauge 付け替え先のゲージの識別子。
 * @property {number} percent 区切りごとの量に上乗せする百分率。
 */

/**
 * 効き目の口が返す結果（1枚のジョーカー分）。
 * @typedef {Object} HeroEffectResult
 * @property {HeroTroop|null} troop 出る兵（なければ `null`）。
 * @property {HeroGuard|null} guard 城の守り（なければ `null`）。
 * @property {HeroReshape|null} reshape 束の兵の付け替え（なければ `null`）。
 * @property {HeroFirstStrike|null} firstStrike そのターンの攻防を先制にする印（なければ `null`）。
 * @property {string|null} gauge 兵を出さない効き目の玉の飛ぶ先（`null` は城）。
 */

/**
 * 城の弓兵（列に常駐する英雄。攻防で剣として攻撃する）。
 * @typedef {Object} HeroArcher
 * @property {string} heroId 英雄の識別子。
 * @property {number} power 弓兵の剣の量。
 */

/**
 * 常駐の口 `reside` が返す結果（常駐の型の英雄1体分）。
 * @typedef {Object} HeroResidence
 * @property {{gauge: string, amount: number}|null} income ターンの頭にゲージへ足す量（なければ `null`）。
 * @property {HeroArcher|null} archer 城の弓兵（なければ `null`）。
 */

/**
 * 放った結果の兵を出さない効き目の玉。
 * @typedef {Object} HeroEffectRelease
 * @property {string} heroId 英雄の識別子。
 * @property {number} cardIndex 放った札の並びの中の、ジョーカーの札の位置。
 * @property {string|null} gauge 飛ぶ先のゲージの識別子（`null` は城）。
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
 * レベルごとの値の並びからそのレベルの値を引く（`values[min(レベル, 長さ) − 1]`。並びが短いときは最後の値、なければ 0）。
 * @param {readonly number[]|undefined} values レベルごとの値の並び（添字 0 がレベル 1）。
 * @param {number} level レベル（1 以上）。
 * @returns {number} そのレベルの値。
 */
export function levelValueOf(values, level) {
  if (!values) return 0;
  return values[Math.min(level, values.length) - 1] ?? 0;
}

/**
 * 守りの修理の量を求める。`min(room, floor(blocked × guard.repairPercent / 100))`。
 * 守りの修理の量を求めるのはここだけ（`battle.js` の `computeBattle` が防いだ量と残りの HP を渡す。画面・演出は出来事の量を読むだけ）。
 * @param {HeroGuard} guard 城に掛かる守り。
 * @param {number} blocked 防いだ量の合計。
 * @param {number} room 城の最大 HP までの残り。
 * @returns {number} 修理の量（0 以上）。
 */
export function guardRepairOf(guard, blocked, room) {
  return Math.max(0, Math.min(room, Math.floor((blocked * guard.repairPercent) / 100)));
}

/**
 * 型（発動の時点）の表（型の識別子 → `{ hook, resides }`）。`hook` はその型の英雄が効き目の表 `HERO_EFFECTS` で引く口の名前。
 * `resides` はその型の英雄が効く間ジョーカーがあるべき場所（`joker.js` の `jokerPlaceOf` が返す場所の名前 `'hand'`・`'column'`）で、`null` は放つ時点で効く型。
 * 型を足すときはここへ1行（`config.js` の先頭の「足すときに書き足す所（英雄の種類）」）と、使う効き目の行にその口。
 * 行き先 `after` は今は `'discard'` だけで、放ったジョーカーは `Game.releaseColumn` でほかの札と一緒に捨て札へ行く。
 * `release`: 放つと効く型。放った束のジョーカー1枚ごとに効き目の `release` の口を引く（束のほかの札の兵は変えない）。
 * `mix`: 束に混ぜて放つと効く型。同じく `mix` の口を引く（その束から出る兵を変える）。
 * `hand`: 控えに常駐する型。控えにジョーカーがある間、効き目の `reside` の口を引く（放つ計算では効かない）。
 * `column`: 列に常駐する型。列にジョーカーがある間、効き目の `reside` の口を引く（放つ計算では効かない）。
 * @type {Readonly<Object<string, Readonly<{ hook: string, resides: string|null }>>>}
 */
export const HERO_TYPES = Object.freeze({
  release: Object.freeze({ hook: 'release', resides: null }),
  mix: Object.freeze({ hook: 'mix', resides: null }),
  hand: Object.freeze({ hook: 'reside', resides: 'hand' }),
  column: Object.freeze({ hook: 'reside', resides: 'column' }),
});

/**
 * 効き目の表（効き目の識別子 → 口の名前 → `(spec, hero) => 結果`）。放つ型の口（`release`・`mix`）は `HeroEffectResult`、口 `reside` は `HeroResidence` を返す。
 * 効き目を足すときはここへ1行（兵・守り・付け替え・先制・金貨・弓兵のほかの結果を返すときは `Game.releaseColumn`・`Game` の常駐の問い合わせ・攻防・演出の見直しが要る）。
 * `troop`（口 `release`）: 兵が1体出る。`guard`（口 `release`）: そのターンの敵の攻撃を全て防ぐ（玉は城へ飛ぶ）。`berserk`（口 `mix`）: 束の兵を付け替えて上乗せする。
 * `vanguard`（口 `release`）: 兵が1体出て（強さはレベルで決まり、出るたびに伸びない）、そのターンの攻防が先制になる。
 * `income`（口 `reside`）: 控えにある間、ターンの頭にゲージへ量を足す。`archer`（口 `reside`）: 列にある間、城の弓兵が攻防で剣として攻撃する。
 * @type {Readonly<Object<string, Readonly<Object<string, (spec: Readonly<import('./config.js').HeroSpec>, hero: HeroState) => any>>>>}
 */
export const HERO_EFFECTS = Object.freeze({
  troop: Object.freeze({
    release: (spec, hero) => ({
      troop: { heroId: hero.id, gauge: spec.unit, power: heroPowerOf(spec, hero) },
      guard: null,
      reshape: null,
      firstStrike: null,
      gauge: spec.unit,
    }),
  }),
  guard: Object.freeze({
    release: (spec, hero) => ({
      troop: null,
      guard: { heroId: hero.id, repairPercent: levelValueOf(spec.repairPercents, hero.level) },
      reshape: null,
      firstStrike: null,
      gauge: null,
    }),
  }),
  berserk: Object.freeze({
    mix: (spec, hero) => ({
      troop: null,
      guard: null,
      reshape: { heroId: hero.id, gauge: spec.unit, percent: levelValueOf(spec.bonusPercents, hero.level) },
      firstStrike: null,
      gauge: spec.unit,
    }),
  }),
  vanguard: Object.freeze({
    release: (spec, hero) => ({
      troop: { heroId: hero.id, gauge: spec.unit, power: levelValueOf(spec.vanguardPowers, hero.level) },
      guard: null,
      reshape: null,
      firstStrike: { heroId: hero.id },
      gauge: spec.unit,
    }),
  }),
  income: Object.freeze({
    reside: (spec, hero) => ({
      income: { gauge: spec.gauge, amount: levelValueOf(spec.incomeAmounts, hero.level) },
      archer: null,
    }),
  }),
  archer: Object.freeze({
    reside: (spec, hero) => ({
      income: null,
      archer: { heroId: hero.id, power: levelValueOf(spec.archerPowers, hero.level) },
    }),
  }),
});

/**
 * 英雄の種類から型の行を引く（`spec.type` → `HERO_TYPES`）。
 * @param {Readonly<import('./config.js').HeroSpec>} spec 英雄の種類の設定。
 * @returns {Readonly<{ hook: string, resides: string|null }>} 型の行。
 * @throws {Error} 表にない型のとき。
 */
function typeOf(spec) {
  const type = Object.hasOwn(HERO_TYPES, spec.type) ? HERO_TYPES[spec.type] : undefined;
  if (!type) throw new Error(`heroes: 知らない英雄の型 ${spec.type}`);
  return type;
}

/**
 * 英雄の種類から効き目の口の関数を引く（`spec.type` → `HERO_TYPES` の `hook` → `HERO_EFFECTS[spec.effect][hook]`）。英雄の識別子では分岐しない。
 * @param {Readonly<import('./config.js').HeroSpec>} spec 英雄の種類の設定。
 * @returns {(spec: Readonly<import('./config.js').HeroSpec>, hero: HeroState) => any} 効き目の口の関数（放つ型は `HeroEffectResult`、常駐の型は `HeroResidence` を返す）。
 * @throws {Error} 表にない型・効き目のとき、効き目が型の口を持たないとき。
 */
function effectHookOf(spec) {
  const type = typeOf(spec);
  const effect = Object.hasOwn(HERO_EFFECTS, spec.effect) ? HERO_EFFECTS[spec.effect] : undefined;
  if (!effect) throw new Error(`heroes: 知らない英雄の効き目 ${spec.effect}`);
  const hook = Object.hasOwn(effect, type.hook) ? effect[type.hook] : undefined;
  if (!hook) throw new Error(`heroes: 型 ${spec.type} の口 ${type.hook} を効き目 ${spec.effect} が持たない`);
  return hook;
}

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
 * 常駐の型の英雄の常駐の結果を求める。型の行の `resides` が `null`（放つ型）か `place` と違えば `null`、同じなら口 `reside` の結果。
 * 常駐しているか（ジョーカーが型の場所にあるか）を決めるのはここだけ。英雄の識別子では分岐しない。
 * @param {HeroState} hero その回の英雄の状態。
 * @param {string|null} place ジョーカーの場所（`joker.js` の `jokerPlaceOf` の値）。
 * @param {HeroConfig} config 設定。
 * @returns {HeroResidence|null} 常駐の結果（常駐していなければ `null`）。
 */
function residenceOf(hero, place, config) {
  const spec = heroSpecOf(config, hero.id);
  const { resides } = typeOf(spec);
  if (resides === null || resides !== place) return null;
  return effectHookOf(spec)(spec, hero);
}

/**
 * ターンの頭にゲージへ足す常駐の量を求める。金貨の量を求めるのはここだけ（`Game.heroIncome` が呼ぶ。画面・演出は読むだけ）。
 * @param {HeroState} hero その回の英雄の状態。
 * @param {string|null} place ジョーカーの場所（`joker.js` の `jokerPlaceOf` の値。`'deck'|'discard'|'column'|'hand'|null`）。
 * @param {HeroConfig} config 設定。
 * @returns {Object<string, number>} ゲージ → 足す量。常駐の量があり 1 以上のときだけ `{ [gauge]: amount }`、なければ `{}`。
 */
export function heroTurnGainsOf(hero, place, config) {
  const income = residenceOf(hero, place, config)?.income;
  if (!income || income.amount < 1) return {};
  return { [income.gauge]: income.amount };
}

/**
 * 城の弓兵を求める。弓兵の剣の量を求めるのはここだけ（`Game.castleArcher` が呼ぶ。攻防・画面・演出は読むだけ）。
 * @param {HeroState} hero その回の英雄の状態。
 * @param {string|null} place ジョーカーの場所（`joker.js` の `jokerPlaceOf` の値。`'deck'|'discard'|'column'|'hand'|null`）。
 * @param {HeroConfig} config 設定。
 * @returns {HeroArcher|null} 弓兵（常駐していて剣が 1 以上のときだけ。なければ `null`）。
 */
export function heroArcherOf(hero, place, config) {
  const archer = residenceOf(hero, place, config)?.archer;
  if (!archer || archer.power < 1) return null;
  return archer;
}

/**
 * 放った札の中のジョーカー1枚ごとに、型の口で効き目を引いて出る英雄と効き目を求める。
 * 常駐の型（型の行の `resides` が `null` でない）の英雄は、放っても何も出ない（兵も効き目の玉も出さず、出た回数も数えない）。
 * 強さは出る前の回数で決まる（1回目は回数 0）。何かが残ったジョーカーの数だけ `appearances` を足す。乱数は呼ばない。
 * 魅了（`toEnemy` が真）では守り・付け替え・先制を捨てて兵だけを残す（守り・付け替えの効き目の英雄は何も起きない）。
 * @param {HeroState} hero その回の英雄の状態（書き換えない）。
 * @param {import('./card.js').Card[]} cards 放った札（列の下から順）。
 * @param {HeroConfig} config 設定。
 * @param {boolean} [toEnemy] 魅了で敵につくときは `true`。
 * @returns {{ troops: HeroRelease[], effects: HeroEffectRelease[], guard: HeroGuard|null, reshape: HeroReshape|null, firstStrike: HeroFirstStrike|null, hero: HeroState }}
 *   出た英雄の並び・兵を出さない効き目の玉の並び・その放つで最後に出た守り・付け替え・先制（なければ `null`）・新しい英雄の状態（何も出なければ同じオブジェクト）。
 */
export function releaseHeroes(hero, cards, config, toEnemy = false) {
  const spec = heroSpecOf(config, hero.id);
  if (typeOf(spec).resides !== null) return { troops: [], effects: [], guard: null, reshape: null, firstStrike: null, hero };
  const hook = effectHookOf(spec);
  /** @type {HeroRelease[]} */
  const troops = [];
  /** @type {HeroEffectRelease[]} */
  const effects = [];
  /** @type {HeroGuard|null} */
  let guard = null;
  /** @type {HeroReshape|null} */
  let reshape = null;
  /** @type {HeroFirstStrike|null} */
  let firstStrike = null;
  let current = hero;
  cards.forEach((card, cardIndex) => {
    if (!isJoker(card)) return;
    const result = hook(spec, current);
    const troop = result.troop;
    const kept = toEnemy ? null : result.guard;
    const reshaped = toEnemy ? null : result.reshape;
    const struck = toEnemy ? null : result.firstStrike ?? null;
    if (troop) {
      troops.push({ ...troop, cardIndex });
    } else if (kept || reshaped || struck) {
      effects.push({ heroId: hero.id, cardIndex, gauge: result.gauge });
    } else {
      return;
    }
    if (kept) guard = kept;
    if (reshaped) reshape = reshaped;
    if (struck) firstStrike = struck;
    current = { ...current, appearances: current.appearances + 1 };
  });
  return { troops, effects, guard, reshape, firstStrike, hero: current };
}

/**
 * 放った札の順に、区切りの最初の札・英雄の札・兵を出さない効き目の玉の札を並べる（演出が玉の並びに使う。演出は数え直さない）。
 * 区切りは `segments[s].count` 枚ずつ数えて進み、兵も効き目も残らなかったジョーカー（魅了で守り・付け替えが捨てられた英雄や、放っても何も出ない常駐の型の英雄など）は飛ばす。
 * @param {import('./card.js').Card[]} cards 放った札（列の下から順）。
 * @param {Array<{ gauge: string, count: number }>} segments 区切りの並び（`computeRelease` の結果）。
 * @param {HeroRelease[]} troops 出た英雄の並び。
 * @param {HeroEffectRelease[]} [effects] 兵を出さない効き目の玉の並び。
 * @returns {ReleasePart[]} 放った札の順の区切りと英雄と効き目の玉。
 */
export function releaseSequenceOf(cards, segments, troops, effects = []) {
  /** @type {ReleasePart[]} */
  const parts = [];
  let s = -1;
  let remaining = 0;
  cards.forEach((card, i) => {
    if (isJoker(card)) {
      const k = troops.findIndex((troop) => troop.cardIndex === i);
      if (k >= 0) {
        parts.push({ type: 'hero', index: k, gauge: troops[k].gauge });
        return;
      }
      const e = effects.findIndex((effect) => effect.cardIndex === i);
      if (e >= 0) parts.push({ type: 'effect', index: e, gauge: effects[e].gauge });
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
