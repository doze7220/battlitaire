/**
 * プレイの中の英雄の選び（出撃と休みの数え・選べるか・休みの後の英雄・出た回数の持ち越し・枠ごとの英雄の並び・遊びの中の今の姿・替えてよいか・空にしてよいか）を求める純粋な計算。
 * 1つ目の枠はいつも英雄がいて、2つ目の枠は空になれる。乱数・保存・画面に触れない。英雄の識別子で分岐しない（★・設定・`startHero` だけを使う）。import は `./heroes.js`・`./heroForms.js`（今の姿）と `./card.js`（枠の番号）だけ。
 */

import { HERO_SLOT_COUNT, LEAD_HERO_SLOT } from './card.js';
import { createHeroState, hasExactKeys, heroSpecOf, isHeroState } from './heroes.js';
import { heroFormOf, lastFormNameOf } from './heroForms.js';

/**
 * プレイの中の英雄の選びの状態（`Game.heroRoster`）。休み・出た回数は識別子がキーの表で持つ。
 * @typedef {Object} HeroRoster
 * @property {Object<string, number>} appearances 今どの枠にも選ばれていない英雄の出た回数（識別子 → 1 以上の整数。0 は入れない。選んでいる英雄の分は `Game.heroes` の各英雄の `appearances` だけが持つ）。
 * @property {Object<string, number>} rests 残りの休みのステージ数（識別子 → 1 以上の整数。0 になったら消す）。
 * @property {boolean} open 英雄を替えてよいか（ステージに入ってから、地図で道を選ぶまで真）。
 * @property {(string|null)[]} benched 枠ごと（長さ `HERO_SLOT_COUNT`。添字＝枠の番号）の、休みに入って替わった（空になった）英雄の識別子（替え直す・戦闘に入ると `null`）。
 */

/**
 * 英雄の選びが使う設定。
 * @typedef {import('./heroes.js').HeroConfig & { heroRestStages: Readonly<Object<number, number>> }} HeroRosterConfig
 */

/**
 * 英雄の記録の行に、プレイの中の休み・選ばれている枠・選べるかを足した行。
 * `selected` はどれかの枠で選ばれているか、`slot` は選ばれている枠の番号（どの枠でもなければ `null`）、`pickable` は英雄画面を開いた枠に選べるか。
 * `formId`・`name` は今の姿（`withPlayForms`）。
 * @typedef {import('./heroRecord.js').HeroRecordRow & { formId: string, rest: number, slot: number|null, pickable: boolean }} PlayHeroRow
 */

/**
 * 次のステージ・替えた後の枠ごとの英雄（レベルつき）と休みの知らせ。長さはどちらも `HERO_SLOT_COUNT`。
 * @typedef {Object} HeroPicks
 * @property {({ id: string, level: number }|null)[]} picks 枠ごとの英雄（空の枠は `null`）。
 * @property {(string|null)[]} benched 枠ごとの、休みで替わった（空になった）英雄の識別子。
 */

/**
 * 空の英雄の選びの状態を作る（新しいゲーム用）。
 * @returns {HeroRoster} `{ appearances: {}, rests: {}, open: true, benched: [null, null] }`（`benched` は `HERO_SLOT_COUNT` 個の `null`）。
 */
export function createHeroRoster() {
  return { appearances: {}, rests: {}, open: true, benched: emptyBenched() };
}

/**
 * 休みの知らせが全部空の並びを作る。
 * @returns {(string|null)[]} `null` を `HERO_SLOT_COUNT` 個並べた配列。
 */
function emptyBenched() {
  return Array.from({ length: HERO_SLOT_COUNT }, () => null);
}

/**
 * 枠ごとの英雄の初めの並びを作る（新しいゲーム用）。
 * @param {import('./heroes.js').HeroConfig} config 設定。
 * @param {{ id: string, level: number }} pick 1つ目の枠の英雄の識別子とレベル。
 * @returns {(import('./heroes.js').HeroState|null)[]} 長さ `HERO_SLOT_COUNT`。1つ目の枠に `pick` の英雄、ほかは `null`。
 */
export function createHeroSlots(config, pick) {
  return Array.from({ length: HERO_SLOT_COUNT }, (_, slot) => (slot === LEAD_HERO_SLOT ? createHeroState(config, pick) : null));
}

/**
 * 英雄のいる枠の識別子の並びを求める（枠の順。空の枠は入れない）。`rosterAfterStage` に渡す「戦った英雄」に使う。
 * @param {readonly (import('./heroes.js').HeroState|null)[]} heroes 枠ごとの英雄。
 * @returns {string[]} 識別子の並び。
 */
export function heroIdsOf(heroes) {
  /** @type {string[]} */
  const ids = [];
  for (const hero of heroes) {
    if (hero) ids.push(hero.id);
  }
  return ids;
}

/**
 * ステージが替わったときの休みを数える。全員の `rests` を 1 減らして 0 を消し、その後、終えたステージを戦った英雄に★の休みの数を入れる（0 なら入れない）。
 * `open` は真、`benched` は全部 `null` にする。休みを数えるのはここだけ（`Game.advancePhase` の、ステージが替わる所から呼ぶ。ほかで数え直さない）。引数は書き換えない。
 * @param {HeroRoster} roster 今の状態。
 * @param {readonly string[]} foughtIds 終えたステージを戦った英雄の識別子の並び（英雄のいる枠すべて。`heroIdsOf`）。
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
  return { appearances: { ...roster.appearances }, rests, open: true, benched: emptyBenched() };
}

/**
 * 行が選べるか（休みでなく解放済み）。選べるかを決めるのはここだけ（`playHeroRows` の `pickable` と `nextStageHeroes` が使う。ほかで数え直さない）。
 * @param {{ unlocked: boolean, rest: number }} row 記録の行に休みを足したもの。
 * @returns {boolean} 解放済みで休みが 0 なら `true`。
 */
function isFree(row) {
  return row.unlocked && row.rest === 0;
}

/**
 * 行に、この遊びでの今の姿（`formId` と、その姿の `name`）を付ける。枠にいる英雄は枠の状態、いない英雄は預けた出た回数と行のレベルで `heroFormOf` を引く。
 * 引数は書き換えない（記録の行は変わらない）。
 * @template {import('./heroRecord.js').HeroRecordRow} Row
 * @param {readonly Row[]} rows 英雄の行。
 * @param {readonly (import('./heroes.js').HeroState|null)[]} heroes 枠ごとの英雄。
 * @param {HeroRoster} roster 今の状態。
 * @param {import('./heroes.js').HeroConfig} config 設定。
 * @returns {(Row & { formId: string })[]} 行の写し。
 */
export function withPlayForms(rows, heroes, roster, config) {
  return rows.map((row) => {
    const hero = heroes.find((h) => h && h.id === row.id) ?? { id: row.id, level: row.level, appearances: roster.appearances[row.id] ?? 0, changing: false };
    const form = heroFormOf(heroSpecOf(config, row.id), hero);
    return { ...row, formId: form.id, name: form.name };
  });
}

/**
 * この遊びで最後の姿に届いた英雄の、その姿の名前を答える（枠の英雄と、預けた出た回数を見る）。引数は書き換えない。
 * @param {readonly (import('./heroes.js').HeroState|null)[]} heroes 枠ごとの英雄。
 * @param {HeroRoster} roster 今の状態。
 * @param {import('./heroes.js').HeroConfig} config 設定。
 * @returns {string|null} 最後の姿の名前（届いた英雄がいなければ `null`）。
 */
export function playLastFormName(heroes, roster, config) {
  const counts = [...heroes.filter((hero) => hero !== null), ...Object.entries(roster.appearances).map(([id, appearances]) => ({ id, appearances }))];
  for (const { id, appearances } of counts) {
    const name = lastFormNameOf(heroSpecOf(config, id), appearances);
    if (name !== null) return name;
  }
  return null;
}

/**
 * 記録の行に選び・選ばれている枠・休み・選べるかを付ける。選べるか（`pickable`）を決めるのは `isFree` とここだけ。引数は書き換えない。
 * @param {readonly import('./heroRecord.js').HeroRecordRow[]} recordRows 英雄の記録の行（`selected` は上書きする）。
 * @param {readonly (import('./heroes.js').HeroState|null)[]} heroes 枠ごとの英雄。
 * @param {HeroRoster} roster 今の状態。
 * @param {boolean} restOn 休みを効かせるか（偽なら休みを 0 として答える。DEBUG）。
 * @param {number} slot 英雄画面を開いた枠の番号（その枠に選べるかで `pickable` を答える）。
 * @param {import('./heroes.js').HeroConfig} config 設定。
 * @returns {PlayHeroRow[]} 行の写し（今の姿の `formId`・`name` と、`selected`・`slot`・`rest`・`pickable` を付けたもの）。`pickable` は `isFree(行)` かつ、ほかの枠で選ばれていないとき真。
 */
export function playHeroRows(recordRows, heroes, roster, restOn, slot, config) {
  return withPlayForms(recordRows, heroes, roster, config).map((row) => {
    const rest = restOn ? roster.rests[row.id] ?? 0 : 0;
    const found = heroes.findIndex((h) => h !== null && h !== undefined && h.id === row.id);
    const rowSlot = found >= 0 ? found : null;
    const base = { ...row, selected: rowSlot !== null, slot: rowSlot, rest };
    return { ...base, pickable: isFree(base) && (rowSlot === null || rowSlot === slot) };
  });
}

/**
 * 次のステージの枠ごとの英雄を決める。枠ごとに手順は次のとおり。
 * 1. 英雄がいて行が `isFree`（選べる）ならそのまま（レベルは行の値）。
 * 2. 選べなければ、1つ目の枠は初めの英雄（`config.startHero`。レベルは行があれば行の値、なければ `startHero.level`）、2つ目の枠は空（`null`）にする。
 *    休み（`row.rest > 0`）で替わった・空になった枠だけ `benched[slot]` にその英雄の識別子を入れる（未解放で替わったときは `null`）。
 * 3. 見習い勇者は1つの枠だけ: 1つ目の枠が初めの英雄に替わり、2つ目の枠の英雄も初めの英雄なら、2つ目の枠を空にする
 *    （2つ目の枠にいた見習い勇者が1つ目の枠へ移る。出た回数は `switchHeroes` が同じ英雄として持ち越す。`benched[SECOND_HERO_SLOT]` は `null`）。
 * 引数は書き換えない。
 * @param {readonly PlayHeroRow[]} rows `playHeroRows` の行。
 * @param {readonly (import('./heroes.js').HeroState|null)[]} heroes 今の枠ごとの英雄。
 * @param {HeroRosterConfig} config 設定。
 * @returns {HeroPicks} 次の枠ごとの英雄とレベル、休みで替わった枠の識別子。
 */
export function nextStageHeroes(rows, heroes, config) {
  const picks = emptyPicks();
  const benched = emptyBenched();
  for (let slot = 0; slot < HERO_SLOT_COUNT; slot += 1) {
    const hero = heroes[slot] ?? null;
    if (hero === null) {
      if (slot === LEAD_HERO_SLOT) picks[slot] = startPick(rows, config);
      continue;
    }
    const row = rows.find((r) => r.id === hero.id);
    if (row && isFree(row)) {
      picks[slot] = { id: row.id, level: row.level };
      continue;
    }
    picks[slot] = slot === LEAD_HERO_SLOT ? startPick(rows, config) : null;
    benched[slot] = row && row.rest > 0 ? hero.id : null;
  }
  for (let slot = LEAD_HERO_SLOT + 1; slot < HERO_SLOT_COUNT; slot += 1) {
    const lead = picks[LEAD_HERO_SLOT];
    const other = picks[slot];
    if (lead && other && lead.id === config.startHero.id && other.id === config.startHero.id) {
      picks[slot] = null;
      benched[slot] = null;
    }
  }
  return { picks, benched };
}

/**
 * 初めの英雄（見習い勇者）の識別子とレベルを求める。
 * @param {readonly PlayHeroRow[]} rows `playHeroRows` の行。
 * @param {HeroRosterConfig} config 設定。
 * @returns {{ id: string, level: number }} 行があれば行のレベル、なければ `startHero.level`。
 */
function startPick(rows, config) {
  const start = rows.find((r) => r.id === config.startHero.id);
  return { id: config.startHero.id, level: start ? start.level : config.startHero.level };
}

/**
 * 英雄のいない枠だけの、枠ごとの英雄の並びを作る。
 * @returns {({ id: string, level: number }|null)[]} `null` を `HERO_SLOT_COUNT` 個並べた配列。
 */
function emptyPicks() {
  return Array.from({ length: HERO_SLOT_COUNT }, () => null);
}

/**
 * 枠の番号が `0 … slotCount − 1` の整数か。
 * @param {number} slot 枠の番号。
 * @param {number} slotCount 使える枠の数。
 * @returns {boolean} 範囲の整数なら `true`。
 */
function isUsableSlot(slot, slotCount) {
  return Number.isInteger(slot) && slot >= 0 && slot < slotCount;
}

/**
 * その枠を空にしてよいか。空にしてよいかを決めるのはここだけ（`pickForSlot` の空にするが使い、画面は `Game.canClearHero` で読む）。
 * @param {readonly (import('./heroes.js').HeroState|null)[]} heroes 枠ごとの英雄。
 * @param {number} slot 枠の番号。
 * @param {number} slotCount 使える枠の数（`heroSlotCountOf`）。
 * @returns {boolean} `slot` が `0 … slotCount − 1` の整数で、1つ目の枠でなく、その枠に英雄がいるときだけ `true`。
 */
export function canClearSlot(heroes, slot, slotCount) {
  return isUsableSlot(slot, slotCount) && slot !== LEAD_HERO_SLOT && (heroes[slot] ?? null) !== null;
}

/**
 * 地図の画面で1つの枠を替える／空にする決まり。替えてよい条件は次のとおり。
 * - `slot` が `0 … slotCount − 1` の整数であること（でなければ `null`）。
 * - `id === null`（空にする）: `canClearSlot` が真のときだけ（1つ目の枠は空にできない）。
 * - `id` が文字列: 行があり `pickable`（ほかの枠の英雄・休み・未解放は選べない）で、今その枠にいる英雄と違うときだけ（同じ英雄なら替えない）。
 * 引数は書き換えない。
 * @param {readonly PlayHeroRow[]} rows 同じ `slot` で作った `playHeroRows` の行。
 * @param {readonly (import('./heroes.js').HeroState|null)[]} heroes 今の枠ごとの英雄。
 * @param {HeroRoster} roster 今の状態。
 * @param {number} slot 替える枠の番号。
 * @param {string|null} id 新しい英雄の識別子（`null` は空にする）。
 * @param {number} slotCount 使える枠の数（呼ぶ側が `heroSlotCountOf` で渡す）。
 * @returns {HeroPicks|null} 替えてよければ枠ごとの英雄と休みの知らせ（`benched[slot]` は `null`）、だめなら `null`。
 */
export function pickForSlot(rows, heroes, roster, slot, id, slotCount) {
  if (!isUsableSlot(slot, slotCount)) return null;
  const picks = heroes.map((h) => (h ? { id: h.id, level: h.level } : null));
  while (picks.length < HERO_SLOT_COUNT) picks.push(null);
  if (id === null) {
    if (!canClearSlot(heroes, slot, slotCount)) return null;
    picks[slot] = null;
  } else {
    const row = rows.find((r) => r.id === id);
    if (!row || !row.pickable) return null;
    if ((heroes[slot] ?? null)?.id === id) return null;
    picks[slot] = { id: row.id, level: row.level };
  }
  const benched = [...roster.benched];
  benched[slot] = null;
  return { picks, benched };
}

/**
 * 枠ごとの英雄をまとめて替える。前に選ばれていて `picks` のどの枠にもいない英雄の出た回数（1 以上）を `appearances` に預ける。
 * `picks` の英雄は、前にどこかの枠にいたらその回数を持ち越し（枠を移っても同じ英雄の回数）、いなければ `appearances` から取り出す（`createHeroState` で作り、レベルは `pick.level`）。
 * `benched` は渡されたものを入れる。引数は書き換えない。
 * @param {HeroRoster} roster 今の状態。
 * @param {readonly (import('./heroes.js').HeroState|null)[]} heroes 今の枠ごとの英雄。
 * @param {readonly ({ id: string, level: number }|null)[]} picks 新しい枠ごとの英雄の識別子とレベル。
 * @param {readonly (string|null)[]} benched 枠ごとの、休みに入って替わった（空になった）英雄の識別子。
 * @param {HeroRosterConfig} config 設定。
 * @returns {{ roster: HeroRoster, heroes: (import('./heroes.js').HeroState|null)[] }} 新しい状態と枠ごとの英雄。
 */
export function switchHeroes(roster, heroes, picks, benched, config) {
  const appearances = { ...roster.appearances };
  const pickedIds = picks.filter((p) => p !== null && p !== undefined).map((p) => p.id);
  for (const hero of heroes) {
    if (hero && !pickedIds.includes(hero.id) && hero.appearances >= 1) appearances[hero.id] = hero.appearances;
  }
  const next = Array.from({ length: HERO_SLOT_COUNT }, (_, slot) => {
    const pick = picks[slot] ?? null;
    if (pick === null) return null;
    const before = heroes.find((h) => h && h.id === pick.id);
    const carried = before ? before.appearances : appearances[pick.id] ?? 0;
    delete appearances[pick.id];
    return { ...createHeroState(config, pick), appearances: carried };
  });
  return { roster: { ...roster, appearances, benched: [...benched] }, heroes: next };
}

/**
 * 1つ目の枠のほかを空にする（効き方 `heroSlot` の外す。`Game.clearExtraHeroes` から使う）。出た回数は `switchHeroes` で預け、空にした枠の `benched` は `null` にする。
 * @param {HeroRoster} roster 今の状態。
 * @param {readonly (import('./heroes.js').HeroState|null)[]} heroes 今の枠ごとの英雄。
 * @param {HeroRosterConfig} config 設定。
 * @returns {{ roster: HeroRoster, heroes: (import('./heroes.js').HeroState|null)[] }} 新しい状態と枠ごとの英雄。
 */
export function withoutExtraHeroes(roster, heroes, config) {
  const picks = Array.from({ length: HERO_SLOT_COUNT }, (_, slot) => {
    const hero = heroes[slot] ?? null;
    return slot === LEAD_HERO_SLOT && hero ? { id: hero.id, level: hero.level } : null;
  });
  const benched = Array.from({ length: HERO_SLOT_COUNT }, (_, slot) => (slot === LEAD_HERO_SLOT ? roster.benched[slot] ?? null : null));
  return switchHeroes(roster, heroes, picks, benched, config);
}

/**
 * 地図で道を選んで戦闘に入る。`open` を偽、`benched` を全部 `null` にする。もう偽なら同じオブジェクトを返す。
 * @param {HeroRoster} roster 今の状態。
 * @returns {HeroRoster} 閉じた状態。
 */
export function closeHeroPick(roster) {
  if (!roster.open) return roster;
  return { ...roster, open: false, benched: emptyBenched() };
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
 * 値が枠ごとの英雄の並びの形か確かめる（例外を投げない）。
 * @param {unknown} value 確かめる値（中断データの `heroes`）。
 * @param {import('./heroes.js').HeroConfig} config 設定。
 * @returns {boolean} 配列で長さが `HERO_SLOT_COUNT`、`[LEAD_HERO_SLOT]` が英雄の状態、ほかが `null` か英雄の状態なら `true`。
 */
export function isHeroSlots(value, config) {
  if (!Array.isArray(value) || value.length !== HERO_SLOT_COUNT) return false;
  return value.every((hero, slot) => (slot === LEAD_HERO_SLOT ? isHeroState(hero, config) : hero === null || isHeroState(hero, config)));
}

/**
 * 値が英雄の選びの状態の形か確かめる（例外を投げない。設定の数値とは比べない）。
 * @param {unknown} value 確かめる値。
 * @param {import('./heroes.js').HeroConfig} config 設定。
 * @returns {boolean} キーがちょうど4つで、表のキー・値が合い、`open` が真偽、`benched` が長さ `HERO_SLOT_COUNT` の配列で各要素が `null` か表の識別子なら `true`。
 */
export function isHeroRoster(value, config) {
  if (!hasExactKeys(value, ['appearances', 'rests', 'open', 'benched'])) return false;
  const { appearances, rests, open, benched } = /** @type {Object<string, unknown>} */ (value);
  return (
    isCountTable(appearances, config) &&
    isCountTable(rests, config) &&
    typeof open === 'boolean' &&
    Array.isArray(benched) &&
    benched.length === HERO_SLOT_COUNT &&
    benched.every((id) => id === null || (typeof id === 'string' && Object.hasOwn(config.heroes, id)))
  );
}

/**
 * 英雄の選びの状態が、ほかの項目と食い違っていないか確かめる（`isHeroRoster`・`isHeroSlots` を通った値を渡す。例外を投げない）。
 * 英雄のいる枠すべてで、選んでいる英雄が `rests` にも `appearances` にもない／`heroes[LEAD_HERO_SLOT]` が英雄／`slotCount` 以上の枠は `null`／同じ英雄が2つの枠にいない／
 * `open` は `beforeRoute` のときだけ真／`benched[slot]` は `null` か（`open` が真で `rests` にあり、その枠の今の英雄と違う識別子）。
 * @param {HeroRoster} roster 英雄の選びの状態。
 * @param {readonly (import('./heroes.js').HeroState|null)[]} heroes 枠ごとの英雄。
 * @param {number} slotCount 使える枠の数（`heroSlotCountOf`）。
 * @param {boolean} beforeRoute 今のステージの道を選ぶ前か（英雄を替えてよい間）。
 * @returns {boolean} 食い違いがなければ `true`。
 */
export function isHeroRosterConsistent(roster, heroes, slotCount, beforeRoute) {
  if (heroes[LEAD_HERO_SLOT] === null || heroes[LEAD_HERO_SLOT] === undefined) return false;
  /** @type {string[]} */
  const ids = [];
  for (let slot = 0; slot < heroes.length; slot += 1) {
    const hero = heroes[slot];
    if (hero === null || hero === undefined) continue;
    if (slot >= slotCount) return false;
    if (ids.includes(hero.id)) return false;
    ids.push(hero.id);
    if (Object.hasOwn(roster.rests, hero.id) || Object.hasOwn(roster.appearances, hero.id)) return false;
  }
  if (roster.open !== beforeRoute) return false;
  for (let slot = 0; slot < roster.benched.length; slot += 1) {
    const id = roster.benched[slot];
    if (id === null) continue;
    if (!(roster.open && Object.hasOwn(roster.rests, id))) return false;
    if ((heroes[slot] ?? null)?.id === id) return false;
  }
  return true;
}
