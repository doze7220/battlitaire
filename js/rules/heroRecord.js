/**
 * 責務: 英雄の記録（英雄ごとの解放・レベルと選んでいる英雄）の形（版番号）、保存の値の読み方（形・版が違えば初めの記録、知らない英雄は無視、レベルは 1〜上限に収め、未解放・知らない選択は初めの英雄、初めの英雄はいつも解放）、書き換え（選ぶ・解放の切り替え・レベル・全部解放・英雄の枠で上がる中身（解放かレベル上げか）とその書き換え、もらった英雄の書き込み）と一覧の行を求める純粋な計算。
 * 保存・読み込みはしない（Storage・Engine は import しない。何も import しない）。英雄の種類は渡された設定の表（heroes・startHero）を引き、英雄の識別子で分岐しない。
 */

/**
 * @typedef {Object} HeroRecordEntry 英雄1人分の記録
 * @property {boolean} unlocked 解放されているか
 * @property {number} level レベル（1〜その英雄の maxLevel）
 */

/**
 * @typedef {Object} HeroRecord 英雄の記録
 * @property {number} version 記録の版（`HERO_RECORD_VERSION`）
 * @property {string} selected 選んでいる英雄の識別子（解放されている英雄）
 * @property {Object<string, HeroRecordEntry>} heroes 英雄の識別子 → 記録（表の英雄すべて）
 */

/**
 * @typedef {Object} HeroRecordRow 一覧の行
 * @property {string} id 英雄の識別子
 * @property {string} name 英雄の名前（表から）
 * @property {number} star ★（表から。1〜3）
 * @property {number} level レベル
 * @property {number} maxLevel レベルの上限（表から）
 * @property {boolean} unlocked 解放されているか
 * @property {boolean} selected 選んでいる英雄か
 * @property {boolean} lockable 未解放にできるか（初めの英雄でないか）
 */

/**
 * 記録が使う設定（英雄の種類の表と初めの英雄）。
 * @typedef {Pick<import('./heroes.js').HeroConfig, 'heroes' | 'startHero'>} HeroRecordConfig
 */

/**
 * 記録の形の版。記録の形を変えたときだけ上げる。英雄を表に足すだけでは上げない（足した英雄は未解放・レベル 1 で読まれる）。
 * 記録の形を変えるときは、保存データの型の番号（`js/rules/saveVersion.js` の `SAVE_VERSION`）の `XX` を上げる。この値だけを上げない。
 * `SETTINGS_STORAGE.version` とは別。
 * @type {number}
 */
export const HERO_RECORD_VERSION = 1;

/**
 * 値がプレーンなオブジェクト（配列でなく、プロトタイプが Object.prototype か null）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなら true
 */
function isPlainObject(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * レベルを 1〜maxLevel の整数に収める（整数でない値は呼ぶ側で除いておく）。
 * @param {number} level レベル
 * @param {number} maxLevel 上限
 * @returns {number} 収めたレベル
 */
function clampLevel(level, maxLevel) {
  return Math.min(Math.max(level, 1), maxLevel);
}

/**
 * 英雄1人分の初めの記録。初めの英雄は解放済みで初めのレベル、ほかは未解放・レベル 1。
 * @param {string} id 英雄の識別子（表にあること）
 * @param {HeroRecordConfig} config 設定
 * @returns {HeroRecordEntry} 新しい記録の項目
 */
function initialEntryOf(id, config) {
  if (id === config.startHero.id) {
    return { unlocked: true, level: clampLevel(config.startHero.level, config.heroes[id].maxLevel) };
  }
  return { unlocked: false, level: 1 };
}

/**
 * 初めの記録。表の英雄ごとに未解放・レベル 1、初めの英雄だけ解放済みで初めのレベル、選んでいるのは初めの英雄。
 * @param {HeroRecordConfig} config 設定
 * @returns {HeroRecord} 新しい記録
 */
export function initialHeroRecord(config) {
  /** @type {Object<string, HeroRecordEntry>} */
  const heroes = {};
  for (const id of Object.keys(config.heroes)) heroes[id] = initialEntryOf(id, config);
  return { version: HERO_RECORD_VERSION, selected: config.startHero.id, heroes };
}

/**
 * 保存の値を確かめて記録にする。例外を投げず、毎回新しいオブジェクトを返す。
 * 形・版が違えば初めの記録。表にない英雄の項目は無視し、表にあって項目が壊れていれば初めの記録の項目にする。
 * レベルは 1〜maxLevel に収める。初めの英雄はいつも解放。選んでいる英雄が文字列でない・表にない・未解放のどれかなら初めの英雄にする。
 * 記録を収める決まりはここだけで、書き換えもここを通す。
 * @param {unknown} raw 保存から読んだ値
 * @param {HeroRecordConfig} config 設定
 * @returns {HeroRecord} 記録（新しいオブジェクト）
 */
export function readHeroRecord(raw, config) {
  if (!isPlainObject(raw)) return initialHeroRecord(config);
  const obj = /** @type {Record<string, any>} */ (raw);
  if (obj.version !== HERO_RECORD_VERSION || !isPlainObject(obj.heroes)) return initialHeroRecord(config);
  /** @type {Object<string, HeroRecordEntry>} */
  const heroes = {};
  for (const id of Object.keys(config.heroes)) {
    const item = Object.hasOwn(obj.heroes, id) ? obj.heroes[id] : undefined;
    if (isPlainObject(item) && typeof item.unlocked === 'boolean' && Number.isInteger(item.level)) {
      heroes[id] = { unlocked: item.unlocked, level: clampLevel(item.level, config.heroes[id].maxLevel) };
    } else {
      heroes[id] = initialEntryOf(id, config);
    }
    if (id === config.startHero.id) heroes[id].unlocked = true;
  }
  const sel = obj.selected;
  const selected = typeof sel === 'string' && Object.hasOwn(heroes, sel) && heroes[sel].unlocked
    ? sel
    : config.startHero.id;
  return { version: HERO_RECORD_VERSION, selected, heroes };
}

/**
 * 記録で選んでいる英雄とそのレベル（`Game` に渡す形）。
 * @param {HeroRecord} record `readHeroRecord` を通った記録だけを渡す
 * @returns {{ id: string, level: number }} 選んでいる英雄の識別子とレベル
 */
export function selectedHeroOf(record) {
  return { id: record.selected, level: record.heroes[record.selected].level };
}

/**
 * 記録を写して書き換えられる形にする（読み方を通すので毎回新しいオブジェクト）。
 * @param {HeroRecord} record 記録
 * @param {HeroRecordConfig} config 設定
 * @returns {HeroRecord} 新しい記録
 */
function copyOf(record, config) {
  return readHeroRecord(record, config);
}

/**
 * 英雄を選ぶ。解放された英雄だけ選べる。表にない・未解放の識別子なら選択はそのまま。引数は書き換えない。
 * @param {HeroRecord} record 記録
 * @param {string} id 選ぶ英雄の識別子
 * @param {HeroRecordConfig} config 設定
 * @returns {HeroRecord} 新しい記録
 */
export function selectHero(record, id, config) {
  const next = copyOf(record, config);
  if (Object.hasOwn(next.heroes, id) && next.heroes[id].unlocked) next.selected = id;
  return readHeroRecord(next, config);
}

/**
 * 英雄を解放／未解放にする。初めの英雄は未解放にならない（読み方で解放に戻る）。選んでいる英雄を未解放にすると選択は初めの英雄に戻る。
 * 表にない識別子は変わらない。引数は書き換えない。
 * @param {HeroRecord} record 記録
 * @param {string} id 英雄の識別子
 * @param {boolean} unlocked 解放するなら true
 * @param {HeroRecordConfig} config 設定
 * @returns {HeroRecord} 新しい記録
 */
export function setHeroUnlocked(record, id, unlocked, config) {
  const next = copyOf(record, config);
  if (Object.hasOwn(next.heroes, id)) next.heroes[id].unlocked = unlocked;
  return readHeroRecord(next, config);
}

/**
 * 英雄のレベルを指定する（読み方で 1〜maxLevel に収まる）。表にない識別子は変わらない。引数は書き換えない。
 * 整数でないレベルは読み方で項目ごと初めの値に戻るので、呼ぶ側は整数を渡す。
 * @param {HeroRecord} record 記録
 * @param {string} id 英雄の識別子
 * @param {number} level 指定するレベル
 * @param {HeroRecordConfig} config 設定
 * @returns {HeroRecord} 新しい記録
 */
export function setHeroLevel(record, id, level, config) {
  const next = copyOf(record, config);
  if (Object.hasOwn(next.heroes, id)) next.heroes[id].level = level;
  return readHeroRecord(next, config);
}

/**
 * 表の英雄をすべて解放する（レベル・選択は変えない）。引数は書き換えない。
 * @param {HeroRecord} record 記録
 * @param {HeroRecordConfig} config 設定
 * @returns {HeroRecord} 新しい記録
 */
export function unlockAllHeroes(record, config) {
  const next = copyOf(record, config);
  for (const id of Object.keys(next.heroes)) next.heroes[id].unlocked = true;
  return readHeroRecord(next, config);
}

/**
 * 英雄の枠（ACT バフの三択）で英雄を1段上げるときの中身。
 * @typedef {Object} HeroRaise
 * @property {'unlock'|'level'} raise 解放か（未解放の英雄）、レベル上げか（解放済みの英雄）
 * @property {number} level 今のレベル
 * @property {number} nextLevel 上げた後のレベル（解放は今のレベルのまま、レベル上げは +1）
 */

/**
 * 英雄の枠で上がるレベルの量（`HeroRaise.raise` → 量）。札の形の確かめにも使う。
 * @type {Readonly<{unlock: number, level: number}>}
 */
export const HERO_RAISE_STEPS = Object.freeze({ unlock: 0, level: 1 });

/**
 * 英雄を英雄の枠で上げられるか、上げるなら解放かレベル上げか・上げた後のレベルを答える。
 * 上げられるか・上げた後のレベルを決めるのはここだけ（3択の抽選・画面は数え直さない）。
 * 表にない識別子では呼ばない（`heroRaisesOf` は表の英雄だけを返す）。英雄の識別子で分岐しない。
 * @param {HeroRecord} record `readHeroRecord` を通った記録だけを渡す
 * @param {string} id 英雄の識別子（表にあること）
 * @param {HeroRecordConfig} config 設定
 * @returns {HeroRaise|null} 未解放なら解放、解放済みで上限未満ならレベル上げ、上限なら null
 */
export function heroRaiseOf(record, id, config) {
  const { unlocked, level } = record.heroes[id];
  if (!unlocked) return { raise: 'unlock', level, nextLevel: level + HERO_RAISE_STEPS.unlock };
  if (level >= config.heroes[id].maxLevel) return null;
  return { raise: 'level', level, nextLevel: level + HERO_RAISE_STEPS.level };
}

/**
 * 表の英雄すべての `heroRaiseOf`（3択に渡す写し）。
 * @param {HeroRecord} record `readHeroRecord` を通った記録だけを渡す
 * @param {HeroRecordConfig} config 設定
 * @returns {Object<string, HeroRaise|null>} 英雄の識別子 → 上げられるならその中身、上限なら null（新しいオブジェクト）
 */
export function heroRaisesOf(record, config) {
  /** @type {Object<string, HeroRaise|null>} */
  const raises = {};
  for (const id of Object.keys(config.heroes)) raises[id] = heroRaiseOf(record, id, config);
  return raises;
}

/**
 * 英雄の枠で英雄を1段上げる（未解放なら解放、解放済みならレベル +1）。上げる中身は `heroRaiseOf` で決める。
 * 表にない識別子・上限なら変わらない。引数は書き換えない。
 * @param {HeroRecord} record 記録
 * @param {string} id 英雄の識別子
 * @param {HeroRecordConfig} config 設定
 * @returns {HeroRecord} 新しい記録
 */
export function raiseHero(record, id, config) {
  const next = copyOf(record, config);
  if (!Object.hasOwn(next.heroes, id)) return next;
  const raise = heroRaiseOf(next, id, config);
  if (raise !== null) {
    next.heroes[id].unlocked = true;
    next.heroes[id].level = raise.nextLevel;
  }
  return readHeroRecord(next, config);
}

/**
 * もらった英雄を記録に書く（解放して、レベルが `gift.nextLevel` に届いていなければそのレベルにする。上限は読み方で収まる）。
 * 足し算をしないので、同じ `gift` で何度呼んでも結果は同じ（再開で呼び直しても2回もらわない）。表にない識別子は変わらない。引数は書き換えない。
 * @param {HeroRecord} record 記録
 * @param {Pick<import('./heroGift.js').HeroGift, 'id'|'nextLevel'>} gift もらう英雄
 * @param {HeroRecordConfig} config 設定
 * @returns {HeroRecord} 新しい記録
 */
export function grantHero(record, gift, config) {
  const next = copyOf(record, config);
  if (Object.hasOwn(next.heroes, gift.id)) {
    const entry = next.heroes[gift.id];
    entry.unlocked = true;
    entry.level = Math.max(entry.level, gift.nextLevel);
  }
  return readHeroRecord(next, config);
}

/**
 * 一覧・DEBUG の行を表の順に求める。解放・選択・上限はここだけで求め、呼ぶ側で数え直さない。
 * @param {HeroRecord} record `readHeroRecord` を通った記録だけを渡す
 * @param {HeroRecordConfig} config 設定
 * @returns {HeroRecordRow[]} 表の順の行（新しい配列）
 */
export function heroRecordRows(record, config) {
  return Object.keys(config.heroes).map((id) => ({
    id,
    name: config.heroes[id].name,
    star: config.heroes[id].star,
    level: record.heroes[id].level,
    maxLevel: config.heroes[id].maxLevel,
    unlocked: record.heroes[id].unlocked,
    selected: record.selected === id,
    lockable: id !== config.startHero.id,
  }));
}
