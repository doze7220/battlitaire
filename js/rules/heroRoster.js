/**
 * プレイの中の英雄の選び（出撃と休みの数え・選べるか・休みの後の英雄・出た回数の持ち越し・替えてよいか）を求める純粋な計算。
 * 乱数・保存・画面に触れない。英雄の識別子で分岐しない（★・設定・`startHero` だけを使う）。import は `./heroes.js` だけ。
 */

import { createHeroState, hasExactKeys, heroSpecOf } from './heroes.js';

/**
 * プレイの中の英雄の選びの状態（`Game.heroRoster`）。休み・出た回数は識別子がキーの表で持つ（後で2人に増やせる形）。
 * @typedef {Object} HeroRoster
 * @property {Object<string, number>} appearances 今選ばれていない英雄の出た回数（識別子 → 1 以上の整数。0 は入れない。選んでいる英雄の分は `Game.hero.appearances` だけが持つ）。
 * @property {Object<string, number>} rests 残りの休みのステージ数（識別子 → 1 以上の整数。0 になったら消す）。
 * @property {boolean} open 英雄を替えてよいか（ステージに入ってから、始まりの場面を閉じるまで真）。
 * @property {string|null} benched 休みに入って替わった英雄の識別子（替え直す・戦闘に入ると `null`）。
 */

/**
 * 英雄の選びが使う設定。
 * @typedef {import('./heroes.js').HeroConfig & { heroRestStages: Readonly<Object<number, number>> }} HeroRosterConfig
 */

/**
 * 英雄の記録の行に、プレイの中の休みと選べるかを足した行。
 * @typedef {import('./heroRecord.js').HeroRecordRow & { rest: number, pickable: boolean }} PlayHeroRow
 */

/**
 * 空の英雄の選びの状態を作る（新しいゲーム用）。
 * @returns {HeroRoster} `{ appearances: {}, rests: {}, open: true, benched: null }`。
 */
export function createHeroRoster() {
  return { appearances: {}, rests: {}, open: true, benched: null };
}

/**
 * ステージが替わったときの休みを数える。全員の `rests` を 1 減らして 0 を消し、その後、終えたステージを戦った英雄に★の休みの数を入れる（0 なら入れない）。
 * `open` は真、`benched` は `null` にする。休みを数えるのはここだけ（`Game.advancePhase` の、ステージが替わる所から呼ぶ。ほかで数え直さない）。引数は書き換えない。
 * @param {HeroRoster} roster 今の状態。
 * @param {readonly string[]} foughtIds 終えたステージを戦った英雄の識別子の並び。
 * @param {HeroRosterConfig} config 設定。
 * @returns {HeroRoster} 新しい状態。
 */
export function rosterAfterStage(roster, foughtIds, config) {
  /** @type {Object<string, number>} */
  const rests = {};
  for (const id of Object.keys(roster.rests)) {
    if (roster.rests[id] - 1 >= 1) rests[id] = roster.rests[id] - 1;
  }
  for (const id of foughtIds) {
    const stages = config.heroRestStages[heroSpecOf(config, id).star] ?? 0;
    if (stages >= 1) rests[id] = stages;
  }
  return { appearances: { ...roster.appearances }, rests, open: true, benched: null };
}

/**
 * 記録の行に選びと休みと選べるかを付ける。選べるか（`pickable`）を決めるのはここだけ。引数は書き換えない。
 * @param {readonly import('./heroRecord.js').HeroRecordRow[]} recordRows 英雄の記録の行（`selected` は上書きする）。
 * @param {readonly string[]} selectedIds 選んでいる英雄の識別子の並び。
 * @param {HeroRoster} roster 今の状態。
 * @param {boolean} restOn 休みを効かせるか（偽なら休みを 0 として答える。DEBUG）。
 * @returns {PlayHeroRow[]} 行の写し（`selected`・`rest`・`pickable` を付けたもの）。
 */
export function playHeroRows(recordRows, selectedIds, roster, restOn) {
  return recordRows.map((row) => {
    const rest = restOn ? roster.rests[row.id] ?? 0 : 0;
    return { ...row, selected: selectedIds.includes(row.id), rest, pickable: row.unlocked && rest === 0 };
  });
}

/**
 * 次のステージの英雄を決める。選んでいる英雄の行が選べるならそのまま、選べなければ初めの英雄に替える。
 * @param {readonly PlayHeroRow[]} rows `playHeroRows` の行。
 * @param {string} heroId 今選んでいる英雄の識別子。
 * @param {HeroRosterConfig} config 設定。
 * @returns {{ id: string, level: number, benched: string|null }} 次の英雄とレベル、休みで替わったときだけその英雄の識別子（ほかは `null`）。
 */
export function nextStageHero(rows, heroId, config) {
  const row = rows.find((r) => r.id === heroId);
  if (row && row.pickable) return { id: row.id, level: row.level, benched: null };
  const start = rows.find((r) => r.id === config.startHero.id);
  return {
    id: config.startHero.id,
    level: start ? start.level : config.startHero.level,
    benched: row && row.rest > 0 ? heroId : null,
  };
}

/**
 * 英雄を替える。前の英雄の出た回数が 1 以上なら `appearances` に預け、新しい英雄の回数を取り出して英雄の状態に入れる。
 * 同じ英雄ならレベルだけ替えて回数はそのまま。`benched` は渡されたものを入れる。引数は書き換えない。
 * @param {HeroRoster} roster 今の状態。
 * @param {import('./heroes.js').HeroState} hero 今の英雄の状態。
 * @param {{ id: string, level: number }} pick 新しい英雄の識別子とレベル。
 * @param {string|null} benched 休みに入って替わった英雄の識別子（なければ `null`）。
 * @param {HeroRosterConfig} config 設定。
 * @returns {{ roster: HeroRoster, hero: import('./heroes.js').HeroState }} 新しい状態と英雄。
 */
export function switchHero(roster, hero, pick, benched, config) {
  if (pick.id === hero.id) {
    return {
      roster: { ...roster, appearances: { ...roster.appearances }, benched },
      hero: { ...createHeroState(config, pick), appearances: hero.appearances },
    };
  }
  const appearances = { ...roster.appearances };
  if (hero.appearances >= 1) appearances[hero.id] = hero.appearances;
  const taken = appearances[pick.id] ?? 0;
  delete appearances[pick.id];
  return {
    roster: { ...roster, appearances, benched },
    hero: { ...createHeroState(config, pick), appearances: taken },
  };
}

/**
 * 始まりの場面を閉じる（戦闘に入る）。`open` を偽、`benched` を `null` にする。もう偽なら同じオブジェクトを返す。
 * @param {HeroRoster} roster 今の状態。
 * @returns {HeroRoster} 閉じた状態。
 */
export function closeHeroPick(roster) {
  if (!roster.open) return roster;
  return { ...roster, open: false, benched: null };
}

/**
 * 値が1以上の整数を値に持つ表か確かめる（キーは `config.heroes` にあるもの）。例外を投げない。
 * @param {unknown} table 確かめる値。
 * @param {import('./heroes.js').HeroConfig} config 設定。
 * @returns {boolean} 合えば `true`。
 */
function isCountTable(table, config) {
  if (typeof table !== 'object' || table === null || Array.isArray(table)) return false;
  const proto = Object.getPrototypeOf(table);
  if (proto !== Object.prototype && proto !== null) return false;
  return Object.keys(table).every((id) => {
    const n = /** @type {Object<string, unknown>} */ (table)[id];
    return Object.hasOwn(config.heroes, id) && Number.isInteger(n) && /** @type {number} */ (n) >= 1;
  });
}

/**
 * 値が英雄の選びの状態の形か確かめる（例外を投げない。設定の数値とは比べない）。
 * @param {unknown} value 確かめる値。
 * @param {import('./heroes.js').HeroConfig} config 設定。
 * @returns {boolean} キーがちょうど4つで、表のキー・値が合い、`open` が真偽、`benched` が `null` か表の識別子なら `true`。
 */
export function isHeroRoster(value, config) {
  if (!hasExactKeys(value, ['appearances', 'rests', 'open', 'benched'])) return false;
  const { appearances, rests, open, benched } = /** @type {Object<string, unknown>} */ (value);
  return (
    isCountTable(appearances, config) &&
    isCountTable(rests, config) &&
    typeof open === 'boolean' &&
    (benched === null || (typeof benched === 'string' && Object.hasOwn(config.heroes, benched)))
  );
}

/**
 * 英雄の選びの状態が、ほかの項目と食い違っていないか確かめる（`isHeroRoster` を通った値を渡す。例外を投げない）。
 * 選んでいる英雄が `rests` にも `appearances` にもない／`open` は `firstTurn` のときだけ真／`benched` は `open` が真で `rests` にあるときだけ。
 * @param {HeroRoster} roster 英雄の選びの状態。
 * @param {import('./heroes.js').HeroState} hero 選んでいる英雄。
 * @param {boolean} firstTurn 段取りの段階で戦闘のターンが 1 か。
 * @returns {boolean} 食い違いがなければ `true`。
 */
export function isHeroRosterConsistent(roster, hero, firstTurn) {
  if (Object.hasOwn(roster.rests, hero.id) || Object.hasOwn(roster.appearances, hero.id)) return false;
  if (roster.open !== firstTurn) return false;
  if (roster.benched !== null && !(roster.open && Object.hasOwn(roster.rests, roster.benched))) return false;
  return true;
}
