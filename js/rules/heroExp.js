/**
 * 責務: 英雄の経験値の計算（経験値で育つ英雄かの見分け・記録の経験値の読み方・経験値とレベルの関係・ボス1体で入る経験値の中身とその形の確かめ）の純粋な関数。
 * 経験値の計算と、経験値で育つ英雄かの見分けはここだけで行う（ほかで数え直さない・英雄の識別子で分岐しない）。記録・保存・状態は書き換えない。何も import しない。
 */

/**
 * ボス1体で入る経験値（必要な経験値の表は、倒したボスの数の累計で書く）。
 * @type {number}
 */
const BOSS_EXP = 1;

/**
 * 経験値の計算が使う設定（英雄の種類の表）。
 * @typedef {Pick<import('./heroes.js').HeroConfig, 'heroes'>} HeroExpConfig
 */

/**
 * 英雄1人に入る経験値（入る前と後の値を持つ。作るのは `heroExpGainOf` だけ）。
 * @typedef {Object} HeroExpGain
 * @property {string} id 英雄の識別子
 * @property {number} amount 入る量
 * @property {number} level 入る前のレベル
 * @property {number} exp 入る前の経験値（累計）
 * @property {number} nextLevel 入った後のレベル
 * @property {number} nextExp 入った後の経験値（累計）
 * @property {number|null} need 入った後のレベルから見た、次のレベルに必要な累計（上限になったら null）
 */

/**
 * 英雄のレベルごとの必要な経験値の並び。経験値で育つ英雄かは、この答えが null でないことで決める。
 * @param {HeroExpConfig} config 設定
 * @param {string} id 英雄の識別子
 * @returns {readonly number[]|null} 必要な経験値（累計）の並び（添字 0 がレベル 1）。経験値で育たない英雄・表にない識別子は null
 */
export function expNeedsOf(config, id) {
  if (!Object.hasOwn(config.heroes, id)) return null;
  return config.heroes[id].expNeeds ?? null;
}

/**
 * 次のレベルに必要な経験値（累計）。
 * @param {readonly number[]} needs 必要な経験値の並び（`expNeedsOf` の値）
 * @param {number} level 今のレベル（1〜並びの長さ）
 * @returns {number|null} 次のレベルに必要な累計。上限のレベルなら null
 */
export function nextNeedOf(needs, level) {
  return level < needs.length ? needs[level] : null;
}

/**
 * 記録の経験値を、レベルを正として読む。
 * 整数で、そのレベルに必要な数以上・次のレベルに必要な数未満（上限のレベルではちょうど必要な数）ならそのまま。ほかは、そのレベルに必要な数。
 * @param {readonly number[]} needs 必要な経験値の並び（`expNeedsOf` の値）
 * @param {number} level レベル（1〜並びの長さ）
 * @param {unknown} raw 記録の経験値
 * @returns {number} 読んだ経験値
 */
export function readHeroExp(needs, level, raw) {
  const min = needs[level - 1];
  if (!Number.isInteger(raw)) return min;
  const exp = /** @type {number} */ (raw);
  const next = nextNeedOf(needs, level);
  const inLevel = next === null ? exp === min : exp >= min && exp < next;
  return inLevel ? exp : min;
}

/**
 * 経験値から決まるレベル（必要な数が経験値以下の、いちばん高いレベル）。
 * @param {readonly number[]} needs 必要な経験値の並び（`expNeedsOf` の値）
 * @param {number} exp 経験値（累計。0 以上）
 * @returns {number} レベル（1〜並びの長さ）
 */
export function levelOfExp(needs, exp) {
  let level = 1;
  while (level < needs.length && needs[level] <= exp) level += 1;
  return level;
}

/**
 * 英雄1人にボス1体分の経験値が入るときの中身。
 * @param {HeroExpConfig} config 設定
 * @param {string} id 英雄の識別子
 * @param {number} level 入る前のレベル
 * @param {number} exp 入る前の経験値（`readHeroExp` を通った値）
 * @returns {HeroExpGain|null} 入る中身。経験値で育たない英雄・上限のレベルなら null
 */
export function heroExpGainOf(config, id, level, exp) {
  const needs = expNeedsOf(config, id);
  if (needs === null || level >= needs.length) return null;
  const nextExp = exp + BOSS_EXP;
  const nextLevel = levelOfExp(needs, nextExp);
  return { id, amount: BOSS_EXP, level, exp, nextLevel, nextExp, need: nextNeedOf(needs, nextLevel) };
}

/**
 * ボスを倒したときに経験値が入る英雄を決める。枠の順に見て、入る中身がある最初の英雄の1人分だけ。
 * @param {ReadonlyArray<{ id: string }|null>} heroes 枠ごとの英雄（添字＝枠の番号。空の枠は null）
 * @param {Object<string, HeroExpGain|null>} gains 英雄の識別子 → 入る中身（`heroRecord.js` の `heroExpGainsOf` の値）
 * @returns {HeroExpGain|null} 入る中身（写し）。いなければ null
 */
export function bossExpGainOf(heroes, gains) {
  for (const hero of heroes) {
    if (hero && Object.hasOwn(gains, hero.id) && gains[hero.id]) return { ...gains[hero.id] };
  }
  return null;
}

/**
 * 値が `HeroExpGain` の形か（中断データの確かめ用）。`id`・`level`・`exp` から `heroExpGainOf` で作り直した物と、全部の項目が同じなら真。例外を投げない。
 * @param {unknown} value 調べる値
 * @param {HeroExpConfig} config 設定
 * @returns {boolean} 正しい形なら true
 */
export function isHeroExpGain(value, config) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const gain = /** @type {Record<string, unknown>} */ (value);
  const { id, level, exp } = gain;
  if (typeof id !== 'string') return false;
  const needs = expNeedsOf(config, id);
  if (needs === null || !Number.isInteger(level)) return false;
  const at = /** @type {number} */ (level);
  if (at < 1 || at >= needs.length || readHeroExp(needs, at, exp) !== exp) return false;
  const made = heroExpGainOf(config, id, at, /** @type {number} */ (exp));
  const keys = Object.keys(made);
  return Object.keys(gain).length === keys.length && keys.every((key) => Object.hasOwn(gain, key) && gain[key] === made[key]);
}
