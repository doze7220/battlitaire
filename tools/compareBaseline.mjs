/**
 * 責務: 今のルール層のコードの答えを書き出し、基準（`tools/baseline.json`）と突き合わせる開発用のスクリプト（遊びを変えないリファクタリングの確かめ）。
 * あわせて、基準を使わずに敵・背景・強化・英雄の識別子のつながり（マスターの敵の表と見え方・敵情報の表、ACT の表と背景の見え方の表、強化・3択・枠の表と強化の文の表、英雄の表と英雄の見え方・説明の表）も確かめる。
 */
/**
 * 実行: `node tools/compareBaseline.mjs`（突き合わせ。合えば終了コード 0）・`node tools/compareBaseline.mjs --write`（基準を書き出す。基準があれば書かずに Error で止まる）。ゲームの実行時には読まない（`tools/check.mjs` の検査の対象外）。
 * 突き合わせのときは、基準とは別の確かめ「敵の識別子のつながり」も走らせる（敵の基本データの表 `ENEMIES` の全行の `id` と、`ENEMY_LOOKS`・`ENEMY_GUIDES` のキーが同じ集まりか。基準のファイルには足さない）。もう1つ「背景の識別子のつながり」も走らせる（ACT の表 `ACTS` の全行の `backdrop_id` が `BATTLE_STAGE_LOOKS.backdrops` のキーにあるか。見え方の側の使っていない背景は違いにしない。基準のファイルには足さない）。そのため `js/master/`・`js/looks/`・`js/view/` も読む。基準の違いか識別子の違いのどれかがあれば終了コード 1。
 * さらに「強化の識別子のつながり」（強化の表 `UPGRADES` の `id` と `UPGRADE_TEXTS`、枠の重みの表 `UPGRADE_OFFER_SLOTS` の `slot`（重なりは1つに数える）と `UPGRADE_SLOT_TEXT`、3択の表 `UPGRADE_OFFERS` の `id` と `UPGRADE_HEADING_TEXTS`。どれも `flag` が 0 の行も含め、同じ集まりか）と「英雄の識別子のつながり」（英雄の表 `HEROES` の `id` と `HERO_LOOKS`・`HERO_GUIDE_TEXTS`）も走らせる（基準のファイルには足さない）。
 * 英雄の見え方の表 `js/view/heroStyle.js` は `assets/` のスプライトを import するので、`node:module` の `registerHooks` が使える Node（v22.15 以降。確かめた版は v24.15.0）が要る。読み込みの間だけ、`assets/` で始まる名前をプロジェクトの `assets/` の URL に読み替え（ほかの名前は読み替えない）、読み終えたら外す。
 * 基準は作り直さない。形によらない節（stages・upgradeChoices・heroes・scores・ruleItems の値）は `RULES` を直接たどらず、ルール層の引く関数（`enemySpecOf`・`heroSpecOf`・`totalStagesOf` など）を通して出す（`RULES` の形が変わったら、このスクリプトの出し方だけを直し、基準は作り直さない）。`RULES` の形を変えたトップのキーは `RULES_EXCLUDED` に理由とともに足す。
 * `RULES.heroes` だけは `RULES_INNER_ORDER_FREE` に挙げ、英雄1人の中の最上位のキーの順を問わずに比べる（英雄どうしの並び・人数・キーの有無・値は比べる。表からの組み立てでは全員同じ順になるため）。
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** プロジェクトのルート（スクリプトの1つ上）。 */
const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** 基準のファイルの場所（スクリプトの位置から求める）。 */
const BASELINE_PATH = join(dirname(fileURLToPath(import.meta.url)), 'baseline.json');

/** 違いを出す最大の件数。 */
const MAX_DIFFS = 30;
/** 違いの値を出すときの最大の文字数。 */
const MAX_TEXT = 200;

/**
 * `rules` の突き合わせから外すトップのキーの表。`RULES` の形を変えたキーは理由とともにここへ足し、そのキーは形によらない節で確かめる。外したキーはキーの順の比べからも除く。
 * @type {ReadonlyArray<Readonly<{key: string, reason: string}>>}
 */
const RULES_EXCLUDED = Object.freeze([
  Object.freeze({
    key: 'actPools',
    reason: '基準にない新しいキー（ACT ごとの敵の排出テーブルの `id`）。中身は節 `stages` の種ごと・ステージごとの★・敵・くじ袋の位置が基準と同じことで確かめる。',
  }),
  Object.freeze({
    key: 'actBackdrops',
    reason: '基準にない新しいキー（ACT ごとの戦闘の段の背景の識別子）。中身は背景の識別子の確かめで見る。',
  }),
  Object.freeze({
    key: 'stageSpecs',
    reason: '基準にない新しいキー（通しの番号ごとのステージの行）。中身は節 `stages` の `bonus`・`maxHp`・`offerKind` が基準と同じことで確かめる。',
  }),
  Object.freeze({
    key: 'stageGrowth',
    reason: '式をやめて消したキー（行ごとの値は `stageSpecs` に移った）。全ステージの加算量・加算後の最大 HP は節 `stages` の `bonus`・`maxHp` が基準と同じことで確かめる。',
  }),
  Object.freeze({
    key: 'enemyPools',
    reason: '基準にない新しいキー（敵の排出テーブルの中身）。中身は節 `stages` の種ごと・ステージごとの★・敵・くじ袋の位置が基準と同じことで確かめる。',
  }),
]);

/**
 * `rules` の突き合わせで、持ち主（そのキーのオブジェクトの値1つ。英雄1人）の中の最上位のキーの順だけを問わないキーの表。`RULES_EXCLUDED` と違い、外さずに比べる（持ち主どうしの並び・持ち主の数・キーの有無・値、中のオブジェクトのキーの順は今までどおり比べる）。
 * @type {ReadonlyArray<Readonly<{key: string, reason: string}>>}
 */
const RULES_INNER_ORDER_FREE = Object.freeze([
  Object.freeze({
    key: 'heroes',
    reason: '英雄1人の中のキーの順を読むコードはなく、表からの組み立てでは全員同じ順になる（基準は英雄ごとにキーの順が違う）。',
  }),
]);

/**
 * 種（`seedOfDate` と同じ作り方: 年×10000＋月×100＋日）。`js/scenes/dateSeed.js` は `oz` を import していて Node で読めないので、整数を並べる。
 * @type {ReadonlyArray<Readonly<{date: string, seed: number}>>}
 */
const STAGE_SEEDS = Object.freeze([
  Object.freeze({ date: '2026-11-25', seed: 20261125 }),
  Object.freeze({ date: '2026-12-15', seed: 20261215 }),
  Object.freeze({ date: '2027-01-01', seed: 20270101 }),
  Object.freeze({ date: '2027-06-15', seed: 20270615 }),
  Object.freeze({ date: '2027-12-31', seed: 20271231 }),
]);

/**
 * 3択の抽選に使う乱数の種の並び。
 * @type {readonly number[]}
 */
const UPGRADE_SEEDS = Object.freeze([1, 20261215, 123456789]);

/**
 * 3択の表の種類の並び。
 * @type {readonly string[]}
 */
const UPGRADE_KINDS = Object.freeze(['normal', 'actBuff']);

/**
 * 3択を続けて引く回数。
 * @type {number}
 */
const UPGRADE_DRAWS = 5;

/**
 * 英雄のレベルごとの並びの項目の名前（英雄の設定のキー）。
 * @type {readonly string[]}
 */
const HERO_LEVEL_ITEMS = Object.freeze([
  'repairPercents',
  'bonusPercents',
  'incomeAmounts',
  'archerPowers',
  'vanguardPowers',
  'barrierAmounts',
  'mendAmounts',
  'troopPowers',
  'peekCounts',
  'handReturnChances',
]);

/**
 * 英雄の強さを調べる出た回数の上限（0〜この値）。
 * @type {number}
 */
const HERO_MAX_APPEARANCES = 40;

/**
 * 点の組み合わせの値。
 * @type {Readonly<{stages: readonly number[], enemies: ReadonlyArray<Readonly<{boss: boolean, star: number|null}>>, turns: readonly number[], runs: readonly number[], damaged: readonly boolean[]}>}
 */
const SCORE_CASES = Object.freeze({
  stages: Object.freeze([1, 2, 10, 25, 45]),
  enemies: Object.freeze([
    Object.freeze({ boss: false, star: 1 }),
    Object.freeze({ boss: false, star: 2 }),
    Object.freeze({ boss: false, star: 3 }),
    Object.freeze({ boss: false, star: 4 }),
    Object.freeze({ boss: true, star: null }),
  ]),
  turns: Object.freeze([1, 5, 20, 25]),
  runs: Object.freeze([4, 5]),
  damaged: Object.freeze([true, false]),
});

/**
 * 節の答えを出すときの入力。書き出しは定数と今のコードから、突き合わせは基準のファイルから取る。
 * @typedef {{stages: Array<{seed: number, total: number}>, upgrades: Array<{seed: number, kind: string, drawCount: number}>, heroIds: string[], heroMaxAppearances: number, scoreContexts: object[]}} Inputs
 */

/**
 * ルール層のモジュールを相対パスで動的 import してまとめる（import の Error はそのまま投げる）。
 * @returns {Promise<Object<string, any>>} モジュールの名前 → 名前空間
 */
async function loadModules() {
  const names = [
    'config', 'debugRules', 'debugRuleItems', 'starDraw', 'stageOrder', 'actPlace', 'stageBonus',
    'unitPoints', 'enemyTypes', 'upgradeOffer', 'upgrades', 'heroes', 'score', 'rng',
  ];
  const mods = {};
  for (const name of names) {
    mods[name] = await import(`../js/rules/${name}.js`);
  }
  return mods;
}

/**
 * 値とそのオブジェクト・配列が全部凍結されているか。
 * @param {any} value 調べる値
 * @returns {boolean} 全部凍結されていれば true
 */
function isDeepFrozen(value) {
  if (value === null || typeof value !== 'object') return true;
  if (!Object.isFrozen(value)) return false;
  return Object.values(value).every(isDeepFrozen);
}

/**
 * 節 `rules`: `RULES` のトップのキーごとの `[キー, JSON]` の並び（`RULES_EXCLUDED` のキーは除く）。
 * @param {Object<string, any>} mods モジュール
 * @returns {Array<[string, string|undefined]>} 並び
 */
function answerRules(mods) {
  const { RULES } = mods.config;
  const excluded = new Set(RULES_EXCLUDED.map((e) => e.key));
  return Object.keys(RULES).filter((k) => !excluded.has(k)).map((k) => [k, JSON.stringify(RULES[k])]);
}

/**
 * 節 `rulesDeepFrozen`: `RULES` が全部凍結されているか。
 * @param {Object<string, any>} mods モジュール
 * @returns {boolean} 全部凍結されていれば true
 */
function answerRulesDeepFrozen(mods) {
  return isDeepFrozen(mods.config.RULES);
}

/**
 * 節 `debugCopy`: `createDebugRules()` の写しが `RULES` と JSON で同じか、写しが凍結されているか。
 * @param {Object<string, any>} mods モジュール
 * @returns {{equalsRules: boolean, frozen: boolean}} 写しの答え
 */
function answerDebugCopy(mods) {
  const copy = mods.debugRules.createDebugRules();
  return {
    equalsRules: JSON.stringify(copy) === JSON.stringify(mods.config.RULES),
    frozen: Object.isFrozen(copy),
  };
}

/**
 * 節 `ruleItems`: `RULE_ITEMS` の並びごとの項目の中身と、`RULES` から読んだ値。
 * @param {Object<string, any>} mods モジュール
 * @returns {object[]} 項目の並び
 */
function answerRuleItems(mods) {
  const { RULES } = mods.config;
  return mods.debugRuleItems.RULE_ITEMS.map((it) => ({
    id: it.id,
    group: it.group,
    kind: it.kind,
    name: it.name,
    timing: it.timing,
    pairId: it.pairId,
    side: it.side,
    unit: it.unit,
    act: it.act,
    value: it.get(RULES),
  }));
}

/**
 * 節 `ruleGroups`: `ruleGroups(createDebugRules())` の答え。
 * @param {Object<string, any>} mods モジュール
 * @returns {object[]} 組の並び
 */
function answerRuleGroups(mods) {
  return mods.debugRules.ruleGroups(mods.debugRules.createDebugRules());
}

/**
 * 書き出し（`--write`）のときの入力: このスクリプトの定数と今のコードの値から作る。
 * @param {Object<string, any>} mods モジュール
 * @returns {Inputs} 入力
 */
function inputsFromCode(mods) {
  const { RULES } = mods.config;
  const total = mods.actPlace.totalStagesOf(RULES.acts);
  const upgrades = [];
  for (const seed of UPGRADE_SEEDS) {
    for (const kind of UPGRADE_KINDS) upgrades.push({ seed, kind, drawCount: UPGRADE_DRAWS });
  }
  const scoreContexts = [];
  for (const stageNumber of SCORE_CASES.stages) {
    for (const { boss, star } of SCORE_CASES.enemies) {
      for (const turns of SCORE_CASES.turns) {
        for (const longestRun of SCORE_CASES.runs) {
          for (const castleDamaged of SCORE_CASES.damaged) {
            scoreContexts.push({ stageNumber, boss, star, record: { turns, longestRun, castleDamaged } });
          }
        }
      }
    }
  }
  return {
    stages: STAGE_SEEDS.map(({ seed }) => ({ seed, total })),
    upgrades,
    heroIds: Object.keys(RULES.heroes),
    heroMaxAppearances: HERO_MAX_APPEARANCES,
    scoreContexts,
  };
}

/**
 * 突き合わせのときの入力: 基準のファイルに書いてある入力（種・ステージの数・3択の種と回数・英雄の識別子・点の組み合わせ）を取り出す。
 * 基準の形が崩れていて取り出せない所は空にする（違いとして出る）。
 * @param {Object<string, any>} baseline 基準
 * @returns {Inputs} 入力
 */
function inputsFromBaseline(baseline) {
  const arr = (v) => (Array.isArray(v) ? v : []);
  const heroes = arr(baseline.heroes);
  const powers = heroes.map((h) => h && h.powers).find((p) => Array.isArray(p) && Array.isArray(p[0]));
  return {
    stages: arr(baseline.stages).map((e) => ({ seed: e.seed, total: e.total })),
    upgrades: arr(baseline.upgradeChoices).map((e) => ({ seed: e.seed, kind: e.kind, drawCount: arr(e.draws).length })),
    heroIds: heroes.map((h) => h.id),
    heroMaxAppearances: powers ? powers[0].length - 1 : HERO_MAX_APPEARANCES,
    scoreContexts: arr(baseline.scores).map((e) => e.context),
  };
}

/**
 * 節 `stages`: 種ごと・ステージごとの★・敵・袋・ACT の位置・加算・最大 HP・3択の種類。
 * @param {Object<string, any>} mods モジュール
 * @param {Inputs} inputs 入力（種とステージの数）
 * @returns {object[]} 種ごとの答え
 */
function answerStages(mods, inputs) {
  const { RULES } = mods.config;
  const { totalStagesOf, actPlaceOf } = mods.actPlace;
  const { starDrawAt } = mods.starDraw;
  const { enemyTypeIdOfStage, stageBagSlotOf } = mods.stageOrder;
  const { stageBonusOf, grownMaxHp } = mods.stageBonus;
  const { enemySpecOf } = mods.enemyTypes;
  const { unitPointsOf } = mods.unitPoints;
  const { defeatOfferKind } = mods.upgradeOffer;
  return inputs.stages.map(({ seed, total: stageCount }) => {
    const total = totalStagesOf(RULES.acts);
    const stages = [];
    for (let n = 1; n <= stageCount; n += 1) {
      const enemy = enemyTypeIdOfStage(RULES, seed, n);
      const place = actPlaceOf(RULES.acts, n);
      const bonus = stageBonusOf(RULES.stageSpecs, n);
      const spec = enemySpecOf(RULES, enemy);
      stages.push({
        stage: n,
        star: starDrawAt(RULES.acts, seed, n),
        enemy,
        bag: stageBagSlotOf(RULES, seed, n),
        place,
        bonus,
        maxHp: grownMaxHp(spec.maxHp, bonus, unitPointsOf(spec)),
        offerKind: defeatOfferKind(RULES, n),
      });
    }
    return { seed, total, stages };
  });
}

/**
 * 節 `upgradeChoices`: 乱数の種・表の種類ごとに、空の強化の状態から 3択を続けて引いた並び。
 * @param {Object<string, any>} mods モジュール
 * @param {Inputs} inputs 入力（乱数の種・表の種類・引く回数）
 * @returns {object[]} `{ seed, kind, draws }` の並び
 */
function answerUpgradeChoices(mods, inputs) {
  const { RULES } = mods.config;
  return inputs.upgrades.map(({ seed, kind, drawCount }) => {
    const random = mods.rng.createRng(mods.rng.rngStateOfSeed(seed)).next;
    const state = mods.upgrades.createUpgradeState();
    const draws = [];
    for (let i = 0; i < drawCount; i += 1) {
      draws.push(mods.upgradeOffer.drawUpgradeChoices(RULES, kind, state, random));
    }
    return { seed, kind, draws };
  });
}

/**
 * 節 `heroes`: 英雄ごとの、レベルごとの並びの項目の値と、強さ（`power` を持つ英雄だけ）。
 * @param {Object<string, any>} mods モジュール
 * @param {Inputs} inputs 入力（英雄の識別子の並び・出た回数の上限）
 * @returns {object[]} 英雄ごとの答え
 */
function answerHeroes(mods, inputs) {
  const { RULES } = mods.config;
  const { heroSpecOf, levelValueOf, heroPowerOf } = mods.heroes;
  return inputs.heroIds.map((id) => {
    const spec = heroSpecOf(RULES, id);
    const { maxLevel } = spec;
    const levels = [];
    for (let level = 1; level <= maxLevel; level += 1) {
      const row = { level };
      for (const item of HERO_LEVEL_ITEMS) row[item] = levelValueOf(spec[item], level);
      levels.push(row);
    }
    let powers = null;
    if (spec.power) {
      powers = [];
      for (let level = 1; level <= maxLevel; level += 1) {
        const byAppearances = [];
        for (let appearances = 0; appearances <= inputs.heroMaxAppearances; appearances += 1) {
          byAppearances.push(heroPowerOf(spec, { level, appearances }));
        }
        powers.push(byAppearances);
      }
    }
    return { id, maxLevel, levels, powers };
  });
}

/**
 * 節 `scores`: ステージ・敵・ターン数・区切り・城の被害の組み合わせごとの点の内訳。
 * @param {Object<string, any>} mods モジュール
 * @param {Inputs} inputs 入力（点の組み合わせ）
 * @returns {object[]} `{ context, result }` の並び
 */
function answerScores(mods, inputs) {
  const { RULES } = mods.config;
  return inputs.scoreContexts.map((context) => ({ context, result: mods.score.scoreDefeat(RULES, context) }));
}

/**
 * 今のコードから全部の節の答えを出す。
 * @param {Object<string, any>} mods モジュール
 * @param {Inputs} inputs 入力（書き出しは定数、突き合わせは基準のファイルから）
 * @returns {Object<string, any>} 節の名前 → 答え
 */
function computeAnswers(mods, inputs) {
  return {
    rules: answerRules(mods),
    rulesDeepFrozen: answerRulesDeepFrozen(mods),
    debugCopy: answerDebugCopy(mods),
    ruleItems: answerRuleItems(mods),
    ruleGroups: answerRuleGroups(mods),
    stages: answerStages(mods, inputs),
    upgradeChoices: answerUpgradeChoices(mods, inputs),
    heroes: answerHeroes(mods, inputs),
    scores: answerScores(mods, inputs),
  };
}

/**
 * 値を違いの表示用の文字にする（200 字で切る）。
 * @param {any} value 値
 * @returns {string} 文字
 */
function show(value) {
  const text = JSON.stringify(value) ?? 'undefined';
  return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text;
}

/**
 * 基準と今の答えを、並びの1つごと・キーごとにたどって違いを集める（長さの違いも違いとして出す。オブジェクトのたどりで1件も足されなかったとき＝キーの順だけの違いは、その所の `path` で1件足す）。
 * @param {string} path 今の位置の書き方（節・添字またはキー）
 * @param {any} expected 基準の値
 * @param {any} actual 今の値
 * @param {Array<{where: string, expected: string, actual: string}>} diffs 違いの入れ物（最大件数を超えたら足さない）
 * @returns {void}
 */
function collectDiffs(path, expected, actual, diffs) {
  if (diffs.length >= MAX_DIFFS) return;
  if (JSON.stringify(expected) === JSON.stringify(actual)) return;
  if (Array.isArray(expected) && Array.isArray(actual)) {
    if (expected.length !== actual.length) {
      diffs.push({ where: `${path}.length`, expected: show(expected.length), actual: show(actual.length) });
    }
    const n = Math.min(expected.length, actual.length);
    for (let i = 0; i < n; i += 1) collectDiffs(`${path}[${i}]`, expected[i], actual[i], diffs);
    return;
  }
  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  if (isObject(expected) && isObject(actual)) {
    const keys = [...new Set([...Object.keys(expected), ...Object.keys(actual)])];
    const before = diffs.length;
    for (const k of keys) collectDiffs(`${path}.${k}`, expected[k], actual[k], diffs);
    if (diffs.length === before) {
      diffs.push({ where: path, expected: show(expected), actual: show(actual) });
    }
    return;
  }
  diffs.push({ where: path, expected: show(expected), actual: show(actual) });
}

/**
 * `rules` の `[キー, JSON]` の並びのうち `RULES_INNER_ORDER_FREE` のキーだけ、JSON を読み戻し、持ち主（値のオブジェクトの各値）ごとの最上位のキーを並べ替えて JSON に戻す。読み戻せない・形が違うものはそのまま返す（違いとして出る）。
 * @param {any} pairs `[キー, JSON]` の並び（形が崩れていればそのまま返す）
 * @returns {any} 並べ替えた並び
 */
function normalizeInnerOrder(pairs) {
  if (!Array.isArray(pairs)) return pairs;
  const free = new Set(RULES_INNER_ORDER_FREE.map((e) => e.key));
  /**
   * 配列でない普通のオブジェクトか。
   * @param {unknown} v
   * @returns {boolean}
   */
  const isObject =(v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  return pairs.map((pair) => {
    if (!Array.isArray(pair) || !free.has(pair[0]) || typeof pair[1] !== 'string') return pair;
    let parsed;
    try {
      parsed = JSON.parse(pair[1]);
    } catch {
      return pair;
    }
    if (!isObject(parsed)) return pair;
    const sorted = {};
    for (const [ownerKey, owner] of Object.entries(parsed)) {
      if (!isObject(owner)) {
        sorted[ownerKey] = owner;
        continue;
      }
      const inner = {};
      for (const k of Object.keys(owner).sort()) inner[k] = owner[k];
      sorted[ownerKey] = inner;
    }
    return [pair[0], JSON.stringify(sorted)];
  });
}

/**
 * 基準と今の答えを節ごとに突き合わせる（`rules` は `[キー, JSON]` を `{key, json}` にして、キーの順も比べる）。
 * @param {Object<string, any>} baseline 基準
 * @param {Object<string, any>} current 今の答え
 * @returns {Array<{where: string, expected: string, actual: string}>} 違いの並び（最大 30 件）
 */
function compareAnswers(baseline, current) {
  /** @type {Array<{where: string, expected: string, actual: string}>} */
  const diffs = [];
  const asKeyed = (pairs) => (Array.isArray(pairs) ? pairs.map(([key, json]) => ({ key, json })) : pairs);
  const excluded = new Set(RULES_EXCLUDED.map((e) => e.key));
  const baseRules = Array.isArray(baseline.rules)
    ? baseline.rules.filter(([k]) => !excluded.has(k))
    : baseline.rules;
  collectDiffs('rules', asKeyed(normalizeInnerOrder(baseRules)), asKeyed(normalizeInnerOrder(current.rules)), diffs);
  for (const section of Object.keys(current)) {
    if (section === 'rules') continue;
    collectDiffs(section, baseline[section], current[section], diffs);
  }
  for (const section of Object.keys(baseline)) {
    if (!(section in current)) collectDiffs(section, baseline[section], undefined, diffs);
  }
  return diffs;
}

/**
 * 2つの識別子の集まりを比べて、違いの文を作る（並びの順は問わない）。
 * @param {string} name 比べる相手の表の名前（文に入れる）
 * @param {string} masterName 基準にする表の名前（文に入れる）
 * @param {Iterable<string>} masterIds 基準にする表の識別子
 * @param {Iterable<string>} otherIds 相手の表の識別子
 * @param {string} what 識別子の呼び名（例: 敵の識別子）
 * @returns {string[]} 違いの文の並び（同じなら空。足りない文・余分な文の順）
 */
function idSetProblems(name, masterName, masterIds, otherIds, what) {
  const master = new Set(masterIds);
  const ids = new Set(otherIds);
  const missing = [...master].filter((id) => !ids.has(id));
  const extra = [...ids].filter((id) => !master.has(id));
  const problems = [];
  if (missing.length > 0) problems.push(`${name} に足りない${what}（${masterName} にある）: ${missing.join(', ')}`);
  if (extra.length > 0) problems.push(`${name} に余分な${what}（${masterName} にない）: ${extra.join(', ')}`);
  return problems;
}

/**
 * 敵の識別子のつながりの確かめ: `ENEMIES` の全行の `id`（`flag` が 0 の行も含む。無効の敵も見え方は残すため）と、`ENEMY_LOOKS`・`ENEMY_GUIDES` のキーを、並びの順は問わず同じ集まりか比べる。
 * @returns {Promise<string[]>} 違いの文の並び（同じなら空）
 */
async function checkEnemyIds() {
  const { ENEMIES } = await import('../js/master/enemies.js');
  const { ENEMY_LOOKS } = await import('../js/looks/enemyLooks.js');
  const { ENEMY_GUIDES } = await import('../js/view/enemyInfoText.js');
  const masterIds = ENEMIES.map((row) => row.id);
  const problems = [];
  problems.push(...idSetProblems('ENEMY_LOOKS', 'ENEMIES', masterIds, Object.keys(ENEMY_LOOKS), '敵の識別子'));
  problems.push(...idSetProblems('ENEMY_GUIDES', 'ENEMIES', masterIds, Object.keys(ENEMY_GUIDES), '敵の識別子'));
  return problems;
}

/**
 * 背景の識別子のつながりの確かめ: `ACTS` の全行の `backdrop_id`（`flag` が 0 の行も含む）が、`BATTLE_STAGE_LOOKS.backdrops` のキーにあるか。見え方の側に使っていない行があるのは違いにしない。
 * @returns {Promise<string[]>} 違いの文の並び（全部あれば空）
 */
async function checkBackdropIds() {
  const { ACTS } = await import('../js/master/acts.js');
  const { BATTLE_STAGE_LOOKS } = await import('../js/looks/battleStageLooks.js');
  const problems = [];
  for (const row of ACTS) {
    if (typeof row.backdrop_id !== 'string' || !Object.hasOwn(BATTLE_STAGE_LOOKS.backdrops, row.backdrop_id)) {
      problems.push(`ACTS の行 ${row.id} の backdrop_id「${String(row.backdrop_id)}」が BATTLE_STAGE_LOOKS.backdrops にありません`);
    }
  }
  return problems;
}

/**
 * 強化の識別子のつながりの確かめ（`flag` が 0 の行も含め、並びの順は問わず同じ集まりか）: `UPGRADES` の `id` と `UPGRADE_TEXTS`、`UPGRADE_OFFER_SLOTS` の `slot`（重なりは1つに数える）と `UPGRADE_SLOT_TEXT`、`UPGRADE_OFFERS` の `id` と `UPGRADE_HEADING_TEXTS`。
 * @returns {Promise<string[]>} 違いの文の並び（同じなら空）
 */
async function checkUpgradeIds() {
  const { UPGRADES } = await import('../js/master/upgrades.js');
  const { UPGRADE_OFFER_SLOTS } = await import('../js/master/upgradeOfferSlots.js');
  const { UPGRADE_OFFERS } = await import('../js/master/upgradeOffers.js');
  const { UPGRADE_TEXTS, UPGRADE_SLOT_TEXT, UPGRADE_HEADING_TEXTS } = await import('../js/view/upgradeText.js');
  return [
    ...idSetProblems('UPGRADE_TEXTS', 'UPGRADES', UPGRADES.map((row) => row.id), Object.keys(UPGRADE_TEXTS), '強化の識別子'),
    ...idSetProblems('UPGRADE_SLOT_TEXT', 'UPGRADE_OFFER_SLOTS', UPGRADE_OFFER_SLOTS.map((row) => row.slot), Object.keys(UPGRADE_SLOT_TEXT), '枠の識別子'),
    ...idSetProblems('UPGRADE_HEADING_TEXTS', 'UPGRADE_OFFERS', UPGRADE_OFFERS.map((row) => row.id), Object.keys(UPGRADE_HEADING_TEXTS), '3択の識別子'),
  ];
}

/**
 * 英雄の識別子のつながりの確かめ（`flag` が 0 の行も含め、並びの順は問わず同じ集まりか）: `HEROES` の `id` と `HERO_LOOKS`・`HERO_GUIDE_TEXTS`。
 * `js/view/heroStyle.js` が import する `assets/` で始まる名前だけを、読み込みの間プロジェクトの `assets/` の URL に読み替える（`node:module` の `registerHooks`。読み終えたら外す）。
 * @returns {Promise<string[]>} 違いの文の並び（同じなら空）
 */
async function checkHeroIds() {
  const assetsUrl = pathToFileURL(join(PROJECT_ROOT, 'assets') + sep).href;
  const hook = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier.startsWith('assets/')) {
        return nextResolve(new URL(specifier.slice('assets/'.length), assetsUrl).href, context);
      }
      return nextResolve(specifier, context);
    },
  });
  let HERO_LOOKS;
  try {
    ({ HERO_LOOKS } = await import('../js/view/heroStyle.js'));
  } finally {
    hook.deregister();
  }
  const { HEROES } = await import('../js/master/heroes.js');
  const { HERO_GUIDE_TEXTS } = await import('../js/view/heroText.js');
  const masterIds = HEROES.map((row) => row.id);
  return [
    ...idSetProblems('HERO_LOOKS', 'HEROES', masterIds, Object.keys(HERO_LOOKS), '英雄の識別子'),
    ...idSetProblems('HERO_GUIDE_TEXTS', 'HEROES', masterIds, Object.keys(HERO_GUIDE_TEXTS), '英雄の識別子'),
  ];
}

/**
 * 入口。`--write` なら基準を書き出し（あれば Error）、なければ突き合わせて終了コードを決める。
 * @returns {Promise<void>}
 */
async function main() {
  const write = process.argv.includes('--write');
  if (write && existsSync(BASELINE_PATH)) {
    throw new Error('compareBaseline: 基準 tools/baseline.json が既にあります（作り直しません）');
  }
  let mods;
  try {
    mods = await loadModules();
  } catch (e) {
    console.error(`compareBaseline: ルール層を読めません: ${e.message}`);
    process.exit(1);
  }
  if (write) {
    const current = computeAnswers(mods, inputsFromCode(mods));
    writeFileSync(BASELINE_PATH, `${JSON.stringify(current, null, 2)}\n`);
    console.log(`compareBaseline: 基準を書き出しました（節 ${Object.keys(current).length} 件）`);
    return;
  }
  if (!existsSync(BASELINE_PATH)) {
    console.error('compareBaseline: 基準 tools/baseline.json がありません（--write で書き出す）');
    process.exit(1);
  }
  const baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'));
  const current = computeAnswers(mods, inputsFromBaseline(baseline));
  const diffs = compareAnswers(baseline, current);
  const idProblems = await checkEnemyIds();
  const backdropProblems = await checkBackdropIds();
  const upgradeProblems = await checkUpgradeIds();
  const heroProblems = await checkHeroIds();
  if (diffs.length === 0 && idProblems.length === 0 && backdropProblems.length === 0
    && upgradeProblems.length === 0 && heroProblems.length === 0) {
    console.log(`compareBaseline: OK（節 ${Object.keys(current).length} 件が基準と同じ。敵・背景・強化・英雄の識別子のつながりも同じ）`);
    return;
  }
  if (diffs.length > 0) {
    console.error(`compareBaseline: 基準と違います（最大 ${MAX_DIFFS} 件）`);
    for (const d of diffs) {
      console.error(`  ${d.where}\n    基準: ${d.expected}\n    今  : ${d.actual}`);
    }
  }
  if (idProblems.length > 0) {
    console.error('compareBaseline: 敵の識別子のつながりが違います');
    for (const p of idProblems) console.error(`  ${p}`);
  }
  if (backdropProblems.length > 0) {
    console.error('compareBaseline: 背景の識別子のつながりが違います');
    for (const p of backdropProblems) console.error(`  ${p}`);
  }
  if (upgradeProblems.length > 0) {
    console.error('compareBaseline: 強化の識別子のつながりが違います');
    for (const p of upgradeProblems) console.error(`  ${p}`);
  }
  if (heroProblems.length > 0) {
    console.error('compareBaseline: 英雄の識別子のつながりが違います');
    for (const p of heroProblems) console.error(`  ${p}`);
  }
  process.exit(1);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
