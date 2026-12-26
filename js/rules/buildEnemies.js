/**
 * 責務: 敵の基本データの表・スキルデータの表（マスター）から、`RULES.enemies`（敵の種類の設定）を組み立てる純粋関数（ルール層）。
 * 値の名前と設定の置き場の対応はこのファイルの `SKILL_VALUES` だけ。表は `config.js` が引数で渡す（マスターを import しない）。
 */

/*
 * 足すときに書き足す所（敵の値の名前）
 * - 新しい値の名前: `SKILL_VALUES` に1行（並びの順が、組み立てる `behavior` などの中のキーの順）と、`config.js` の型の説明（`EnemySpec` など）。
 * - 行動の決まりが新しいとき・行動の決まりに要る値が変わるとき: `BEHAVIOR_NEEDS` の行（あってもよいまとまりは `optional`。例: `reign` の `behavior.burrow`、`lure` の `behavior.beguile`）。
 * - `EnemySpec` の最上位の項目が新しいとき: `SPEC_KEYS`（キーの順）。
 * - 敵のスキルデータの表（`js/master/enemySkills.js`）に行を足す。敵の基本データの表（`js/master/enemies.js`）に敵を足すときは、行の並びの意味も先頭のコメントを参照。
 *
 * - 振りかぶりの長さ（`cycle`）を表の割合の行より長くできるようにするとき: `SKILL_VALUES` に `windup_percent_<N>` の1行（置き場 `['behavior', 'windupPercents', '<N>']`・`optional: true`）、`js/view/debugText.js` の `RULE_ITEM_TEXT` に `windupPercent<N>`・`INTENT_CHOICE_TEXT` に `windup<N>`・`attack<N>`、`js/scenes/debugRuleSliders.js` の `RULE_SLIDERS.windupTurns` の `max`。
 *
 * 確かめない線: 値の範囲・意味（ゲージの名前など）は確かめない（`masterRows.js` の「確かめない線」と同じ）。例外は、行動の決まりが持つ設定の確かめ（`enemyBehaviors.js` の `behaviorSpecError`）と、行動の積み上げの上限の確かめ（`enemyStudy.js` の `studySpecError`）と、残り火の設定の確かめ（`enemyEmbers.js` の `embersSpecError`）と、受け継ぐ強さの設定の確かめ（`enemyLearned.js` の `learnedSpecError`）と、次の形態の確かめ（`enemyForm.js` の `nextFormProblem`）と、行動の中の種類に罠で防げるかの指定があるかの確かめ（`trapGuard.js` の `trapVariantProblem`）で、組み立てた後に通して外れれば Error。
 */

import { activeRows, rowById } from './masterRows.js';
import { behaviorSpecError, behaviorVariants } from './enemyBehaviors.js';
import { trapVariantProblem } from './trapGuard.js';
import { studySpecError } from './enemyStudy.js';
import { nextFormProblem } from './enemyForm.js';
import { embersSpecError } from './enemyEmbers.js';
import { learnedSpecError } from './enemyLearned.js';
import { deepFreeze } from './deepFreeze.js';

/**
 * 値の名前の1行。
 * @typedef {Object} SkillValue
 * @property {string} name 値の名前（スキルデータの表の `value_name`。幅は `<name>_min`・`<name>_max`、並びは番号なしの `name`）
 * @property {ReadonlyArray<string>} path `EnemySpec` の中の置き場（例 `['behavior', 'swoop', 'range']`）
 * @property {'number'|'range'|'text'|'texts'|'true'} kind 種類（number＝数1行・range＝幅（最小と最大の2行）・text＝文字1行・texts＝文字の並び（1要素1行）・true＝真の印（`true` だけ））
 * @property {boolean} optional 同じまとまりにほかの値があっても無くてよい値か
 */

/**
 * 値の名前と設定の置き場の対応（この対応を持つのはこの表だけ）。並びの順が、組み立てる `behavior` などの中のキーの順。
 * 値の意味は `config.js` の型の説明（`EnemySpec`・`EnemyBehaviorSpec` など）を参照する（ここには書き写さない）。
 * まとまりの名前は、`behavior` の中なら `behavior.<次のキー>`、ほかは `path` の1つ目（`groupOf`）。
 * @type {ReadonlyArray<Readonly<SkillValue>>}
 */
const SKILL_VALUES = Object.freeze([
  ['carry_defense', ['carryDefense'], 'true', false],
  ['raise', ['raise'], 'true', false],
  ['defense_chance', ['defense', 'chance'], 'number', false],
  ['defense', ['defense', 'range'], 'range', false],
  ['brood_child_percent', ['brood', 'childPercent'], 'number', false],
  ['brood_hit_order_guard', ['brood', 'hitOrder', 'guard'], 'texts', true],
  ['brood_hit_order_default', ['brood', 'hitOrder', 'default'], 'texts', false],
  ['split_percent', ['split', 'percent'], 'number', false],
  ['heads_aim', ['heads', 'aims'], 'texts', false],
  ['legion_arrive', ['legion', 'arriveRange'], 'range', false],
  ['legion_cap_percent', ['legion', 'capPercent'], 'number', false],
  ['legion_line_percent', ['legion', 'linePercent'], 'number', false],
  ['attack_chance', ['behavior', 'attackChance'], 'number', false],
  ['windup', ['behavior', 'windupTurns'], 'range', false],
  ['windup_percent_1', ['behavior', 'windupPercents', '1'], 'number', true],
  ['windup_percent_2', ['behavior', 'windupPercents', '2'], 'number', true],
  ['windup_percent_3', ['behavior', 'windupPercents', '3'], 'number', true],
  ['attack', ['behavior', 'attackRange'], 'range', false],
  ['claw', ['behavior', 'claw', 'range'], 'range', false],
  ['breath', ['behavior', 'breath', 'range'], 'range', false],
  // `inhale` では `breath_burn`（枚数の幅）と `breath_burn_all`（全部）のどちらか片方を書く（確かめは `behaviors/inhale.js` の `specError`）。`awaken` ではどちらも書かない（確かめは `behaviors/awaken.js` の `specError`）。
  // 順は `breath_burn` → `breath_burn_all` を守る（逆だと幅が `all` を上書きして、両方書いた誤りを見つけられない）。
  // `breath_burn_fire`（火を残す印）は枚数の指定に足す値で、`breath_burn` より後に置く（先だと幅が `fire` を上書きする）。
  ['breath_burn', ['behavior', 'breath', 'burn'], 'range', true],
  ['breath_burn_all', ['behavior', 'breath', 'burn', 'all'], 'true', true],
  ['breath_burn_fire', ['behavior', 'breath', 'burn', 'fire'], 'true', true],
  ['inhale_chance', ['behavior', 'inhaleChance'], 'number', false],
  ['heavy_chance', ['behavior', 'heavyChance'], 'number', false],
  ['heavy', ['behavior', 'heavyRange'], 'range', false],
  ['charge_chance', ['behavior', 'chargeChance'], 'number', false],
  ['charge_turns', ['behavior', 'chargeTurns'], 'number', false],
  ['protect_chance', ['behavior', 'protectChance'], 'number', false],
  ['protect', ['behavior', 'protectRange'], 'range', false],
  ['rush', ['behavior', 'rushRange'], 'range', false],
  ['rage_chance', ['behavior', 'rageChance'], 'number', false],
  ['big_rush', ['behavior', 'bigRushRange'], 'range', false],
  ['guard', ['behavior', 'guardRange'], 'range', false],
  ['hunker_chance', ['behavior', 'hunkerChance'], 'number', false],
  ['big_guard_chance', ['behavior', 'bigGuardChance'], 'number', false],
  ['big_guard', ['behavior', 'bigGuardRange'], 'range', false],
  ['first_confuse_turn', ['behavior', 'firstConfuseTurn'], 'range', false],
  ['confuse_interval', ['behavior', 'confuseInterval'], 'range', false],
  ['fortify', ['behavior', 'fortifyRange'], 'range', false],
  ['first_fortify_turn', ['behavior', 'firstFortifyTurn'], 'range', false],
  ['fortify_interval', ['behavior', 'fortifyInterval'], 'range', false],
  ['fortify_count', ['behavior', 'fortifyCount'], 'range', false],
  ['swoop', ['behavior', 'swoop', 'range'], 'range', false],
  ['swoop_strike_order', ['behavior', 'swoop', 'strikeOrder'], 'texts', false],
  ['first_takeoff_turn', ['behavior', 'firstTakeoffTurn'], 'range', false],
  ['takeoff_interval', ['behavior', 'takeoffInterval'], 'range', false],
  ['first_glint_turn', ['behavior', 'firstGlintTurn'], 'range', false],
  ['glint_interval', ['behavior', 'glintInterval'], 'range', false],
  ['bite', ['behavior', 'biteRange'], 'range', false],
  ['volley_percent', ['behavior', 'volleyPercent'], 'number', false],
  ['prep_guard', ['behavior', 'prepGuardRange'], 'range', false],
  ['first_brace_turn', ['behavior', 'firstBraceTurn'], 'range', false],
  ['brace_interval', ['behavior', 'braceInterval'], 'range', false],
  ['regen_turns', ['behavior', 'regenTurns'], 'number', false],
  ['first_sing_turn', ['behavior', 'firstSingTurn'], 'range', false],
  ['sing_interval', ['behavior', 'singInterval'], 'range', false],
  ['beguile_chance', ['behavior', 'beguile', 'chance'], 'number', false],
  ['beguile_count', ['behavior', 'beguile', 'count'], 'range', false],
  ['beguile_order', ['behavior', 'beguile', 'order'], 'texts', false],
  ['burrow_chance', ['behavior', 'burrow', 'chance'], 'number', false],
  ['burrow_count', ['behavior', 'burrow', 'count'], 'range', false],
  ['burrow_power', ['behavior', 'burrow', 'power'], 'number', false],
  ['chant_chance', ['behavior', 'chant', 'chance'], 'number', false],
  ['chant_rest_turns', ['behavior', 'chant', 'restTurns'], 'number', false],
  ['chant_break_percent', ['behavior', 'chant', 'breakPercent'], 'number', false],
  ['chant_death_percent', ['behavior', 'chant', 'deathPercent'], 'number', false],
  ['rally_chance', ['behavior', 'rallyChance'], 'number', false],
  ['rally_percent', ['behavior', 'rallyPercent'], 'range', false],
  ['revenge_chance', ['behavior', 'revenge', 'chance'], 'number', false],
  ['revenge_chance_rise', ['behavior', 'revenge', 'chanceRise'], 'number', false],
  ['revenge_wait_turns', ['behavior', 'revenge', 'waitTurns'], 'number', false],
  ['revenge_last_turn', ['behavior', 'revenge', 'lastTurn'], 'number', false],
  ['meteor_calm_turns', ['behavior', 'meteor', 'calmTurns'], 'range', false],
  ['meteor_gather_turns', ['behavior', 'meteor', 'gatherTurns'], 'range', false],
  ['meteor_per_turn', ['behavior', 'meteor', 'perTurn'], 'number', false],
  ['siege_hp', ['siege', 'hp'], 'number', false],
  ['siege_power', ['siege', 'power'], 'number', false],
  ['siege_first_turn', ['siege', 'firstTurn'], 'range', false],
  ['siege_interval', ['siege', 'interval'], 'range', false],
  ['siege_fuse', ['siege', 'fuse'], 'range', false],
  ['petrify_stone_turns', ['petrify', 'stoneTurns'], 'number', false],
  ['petrify_crack_gauge', ['petrify', 'crackGauge'], 'text', false],
  ['theft_damage_per', ['theft', 'damagePer'], 'number', false],
  ['theft_max', ['theft', 'max'], 'number', false],
  ['study_max', ['study', 'max'], 'number', false],
  ['learned_shield', ['learned', 'shield'], 'number', false],
  ['learned_sword', ['learned', 'sword'], 'number', false],
  ['learned_potion', ['learned', 'potion'], 'number', false],
  ['embers_count', ['embers', 'count'], 'number', false],
  ['embers_max', ['embers', 'max'], 'number', false],
  ['next_form', ['nextForm'], 'text', false],
].map(([name, path, kind, optional]) => Object.freeze({ name, path: Object.freeze(path), kind, optional })));

/**
 * `EnemySpec` の中のキーの順（持つキーだけをこの順に並べて返す）。`behavior` の中は `type` が先頭、続けて `SKILL_VALUES` の順。
 * @type {ReadonlyArray<string>}
 */
const SPEC_KEYS = Object.freeze([
  'name', 'star', 'boss', 'maxHp', 'unitPoints', 'motion', 'carryDefense', 'raise',
  'defense', 'brood', 'split', 'heads', 'legion', 'behavior', 'siege', 'petrify', 'theft',
  'study', 'learned', 'embers', 'nextForm',
]);

/**
 * 行動の決まりの種類 → 要るまとまり（`needs`）と、あってもよいまとまり（`optional`）。まとまりの名前は `groupOf` の書き方。
 * `chant` は、デスで寝返った兵が子の数に入るので、亡者（`raise`）を要る。
 * @type {Readonly<Record<string, Readonly<{needs: ReadonlyArray<string>, optional: ReadonlyArray<string>}>>>}
 */
const BEHAVIOR_NEEDS = Object.freeze(Object.fromEntries(Object.entries({
  steady: [['behavior.attackRange'], []],
  assault: [['behavior.attackRange'], []],
  cycle: [['behavior.windupTurns', 'behavior.windupPercents', 'behavior.attackRange'], []],
  inhale: [['behavior.claw', 'behavior.breath', 'behavior.inhaleChance'], []],
  awaken: [['behavior.claw', 'behavior.breath', 'behavior.inhaleChance'], []],
  buildup: [['behavior.attackRange', 'behavior.heavyRange', 'behavior.chargeChance', 'behavior.chargeTurns'], []],
  either: [['behavior.attackChance', 'behavior.attackRange', 'behavior.guardRange', 'behavior.bigGuardChance', 'behavior.bigGuardRange'], []],
  brood: [['brood', 'behavior.attackRange', 'behavior.protectChance', 'behavior.protectRange', 'behavior.rushRange', 'behavior.rageChance', 'behavior.bigRushRange'], []],
  reign: [['behavior.attackRange', 'behavior.guardRange', 'behavior.hunkerChance'], ['behavior.burrow']],
  confuse: [['behavior.attackRange', 'behavior.heavyChance', 'behavior.heavyRange', 'behavior.bigGuardRange', 'behavior.firstConfuseTurn', 'behavior.confuseInterval'], []],
  hoard: [['behavior.attackRange', 'behavior.fortifyRange', 'behavior.firstFortifyTurn', 'behavior.fortifyInterval', 'behavior.fortifyCount'], []],
  soar: [['behavior.attackRange', 'behavior.swoop', 'behavior.firstTakeoffTurn', 'behavior.takeoffInterval'], []],
  glare: [['behavior.attackRange', 'behavior.firstGlintTurn', 'behavior.glintInterval'], []],
  lure: [['behavior.attackRange', 'behavior.firstSingTurn', 'behavior.singInterval'], ['behavior.beguile']],
  multihead: [['heads', 'behavior.biteRange', 'behavior.volleyPercent', 'behavior.prepGuardRange', 'behavior.firstBraceTurn', 'behavior.braceInterval', 'behavior.regenTurns'], []],
  muster: [['legion', 'behavior.attackRange', 'behavior.rallyChance', 'behavior.rallyPercent'], []],
  // chant: デスで寝返った兵は子の数に入るので、亡者（raise）を要る。
  chant: [['behavior.attackRange', 'behavior.chant', 'raise'], []],
  avenge: [['behavior.attackRange', 'behavior.revenge'], []],
  starfall: [['behavior.attackRange', 'behavior.meteor', 'defense'], []],
}).map(([type, [needs, optional]]) => [type, Object.freeze({ needs: Object.freeze(needs), optional: Object.freeze(optional) })])));

/**
 * 値の置き場のまとまりの名前を返す（`behavior` の中なら `behavior.<次のキー>`、ほかは `path` の1つ目）。
 * @param {ReadonlyArray<string>} path 値の置き場
 * @returns {string} まとまりの名前
 */
function groupOf(path) {
  return path[0] === 'behavior' ? `behavior.${path[1]}` : path[0];
}

/**
 * スキルデータの表の `value_name` から、`SKILL_VALUES` の行と幅の最小・最大の別を引く対応。
 * @type {ReadonlyMap<string, Readonly<{entry: Readonly<SkillValue>, part: 'whole'|'min'|'max'}>>}
 */
const SKILL_LOOKUP = new Map(SKILL_VALUES.flatMap((entry) => (entry.kind === 'range'
  ? [[`${entry.name}_min`, { entry, part: 'min' }], [`${entry.name}_max`, { entry, part: 'max' }]]
  : [[entry.name, { entry, part: 'whole' }]])));

/**
 * 値が種類に合うかを返す（幅の最小・最大は数、`true` の種類は `true` だけを通す）。
 * @param {SkillValue['kind']} kind 種類
 * @param {unknown} value 値
 * @returns {boolean} 合えば true
 */
function fitsKind(kind, value) {
  switch (kind) {
    case 'number':
    case 'range':
      return typeof value === 'number';
    case 'text':
    case 'texts':
      return typeof value === 'string';
    case 'true':
      return value === true;
    default:
      return false;
  }
}

/**
 * 入れ子の置き場へ値を入れる（途中のオブジェクトは無ければ作る）。
 * @param {Record<string, any>} root 入れる先
 * @param {ReadonlyArray<string>} path 置き場
 * @param {unknown} value 入れる値
 * @returns {void}
 */
function setPath(root, path, value) {
  let target = root;
  for (let at = 0; at < path.length - 1; at++) {
    target[path[at]] ??= {};
    target = target[path[at]];
  }
  target[path[path.length - 1]] = value;
}

/**
 * 敵1種のスキルデータの行から、`SKILL_VALUES` の順に、置き場へ入れる値を取り出す（形・型・まとまりを確かめる）。
 * @param {string} enemyId 敵の識別子（Error の文に出す）
 * @param {string} behaviorType 行動の決まりの種類
 * @param {ReadonlyArray<Readonly<Record<string, any>>>} rows この敵のスキルデータの行（表の順）
 * @returns {ReadonlyArray<Readonly<{entry: Readonly<SkillValue>, value: unknown}>>} `SKILL_VALUES` の順の、持つ値
 * @throws {Error} 値の名前・型・重なり・まとまりの不足と余りが決まりに合わないとき
 */
function collectSkillValues(enemyId, behaviorType, rows) {
  /** @type {Map<string, Array<Readonly<Record<string, any>>>>} */
  const rowsByName = new Map();
  for (const row of rows) {
    const hit = SKILL_LOOKUP.get(row.value_name);
    if (hit === undefined) {
      throw new Error(`敵 ${enemyId}: スキルデータの行 ${row.id} の値の名前 ${row.value_name} は SKILL_VALUES にありません`);
    }
    if (!fitsKind(hit.entry.kind, row.value)) {
      throw new Error(`敵 ${enemyId}: スキルデータの行 ${row.id}（値の名前 ${row.value_name}）の値の型が種類 ${hit.entry.kind} と違います`);
    }
    const list = rowsByName.get(row.value_name) ?? [];
    list.push(row);
    rowsByName.set(row.value_name, list);
    if (hit.entry.kind !== 'texts' && list.length > 1) {
      throw new Error(`敵 ${enemyId}: 値の名前 ${row.value_name} の行が重なっています（${list.map((each) => each.id).join('・')}）`);
    }
  }

  /** @type {Array<{entry: Readonly<SkillValue>, value: unknown}>} */
  const found = [];
  for (const entry of SKILL_VALUES) {
    if (entry.kind === 'range') {
      const minRows = rowsByName.get(`${entry.name}_min`);
      const maxRows = rowsByName.get(`${entry.name}_max`);
      if (minRows === undefined && maxRows === undefined) {
        continue;
      }
      if (minRows === undefined || maxRows === undefined) {
        throw new Error(`敵 ${enemyId}: 幅の値 ${entry.name} は最小（${entry.name}_min）と最大（${entry.name}_max）の両方が要ります`);
      }
      found.push({ entry, value: { min: minRows[0].value, max: maxRows[0].value } });
    } else {
      const list = rowsByName.get(entry.name);
      if (list === undefined) {
        continue;
      }
      found.push({ entry, value: entry.kind === 'texts' ? list.map((row) => row.value) : list[0].value });
    }
  }

  const presentNames = new Set(found.map((each) => each.entry.name));
  const presentGroups = new Set(found.map((each) => groupOf(each.entry.path)));
  for (const entry of SKILL_VALUES) {
    if (!entry.optional && presentGroups.has(groupOf(entry.path)) && !presentNames.has(entry.name)) {
      throw new Error(`敵 ${enemyId}: まとまり ${groupOf(entry.path)} の値 ${entry.name} がありません`);
    }
  }

  const rule = BEHAVIOR_NEEDS[behaviorType];
  for (const group of rule.needs) {
    if (!presentGroups.has(group)) {
      throw new Error(`敵 ${enemyId}: 行動の決まり ${behaviorType} に要るまとまり ${group} がありません`);
    }
  }
  for (const group of presentGroups) {
    if (group.startsWith('behavior.') && !rule.needs.includes(group) && !rule.optional.includes(group)) {
      throw new Error(`敵 ${enemyId}: 行動の決まり ${behaviorType} に要らないまとまり ${group} があります`);
    }
  }
  return found;
}

/**
 * 敵の基本データの表・スキルデータの表から、`RULES.enemies` の形（敵の識別子 → `EnemySpec`）を組み立てる。
 * キーの順は基本データの表の行の順（`flag` が 0 の行は飛ばす）。敵の識別子・★で分岐しない。返す物は深く凍結する。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} enemyTable 敵の基本データの表（`js/master/enemies.js` の `ENEMIES`）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} skillTable 敵のスキルデータの表（`js/master/enemySkills.js` の `ENEMY_SKILLS`）
 * @returns {Readonly<Record<string, Readonly<Record<string, any>>>>} 凍結した `RULES.enemies` の形
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、敵の値が決まりに合わないとき（どの文にも敵の `id` を含める。スキルデータの値の誤りは、値の名前・まとまりの名前・行の `id` のどれかも含む）、行動の決まりの設定の確かめ（`behaviorSpecError`）・行動の積み上げの上限の確かめ（`studySpecError`）・残り火の設定の確かめ（`embersSpecError`）・受け継ぐ強さの設定の確かめ（`learnedSpecError`）・罠で防げるかの指定の確かめ（`trapVariantProblem`）に外れたとき、次の形態の確かめ（`nextFormProblem`。知らない敵・自分自身・輪）に外れたとき
 */
export function buildEnemies(enemyTable, skillTable) {
  const enemyRows = activeRows(enemyTable, 'enemies');
  const skillRows = activeRows(skillTable, 'enemySkills');

  /** @type {Map<string, Array<Readonly<Record<string, any>>>>} */
  const skillsByEnemy = new Map();
  for (const row of skillRows) {
    const list = skillsByEnemy.get(row.enemy_id) ?? [];
    list.push(row);
    skillsByEnemy.set(row.enemy_id, list);
  }
  for (const [enemyId, list] of skillsByEnemy) {
    try {
      rowById(enemyTable, 'enemies', enemyId);
    } catch (error) {
      throw new Error(`敵 ${enemyId}: スキルデータの行 ${list[0].id} の enemy_id が基本データの表で引けません（${error.message}）`, { cause: error });
    }
  }

  /** @type {Record<string, Record<string, any>>} */
  const enemies = {};
  for (const row of enemyRows) {
    const id = row.id;
    if (typeof row.name !== 'string') {
      throw new Error(`敵 ${id}: name が文字ではありません`);
    }
    if (typeof row.behavior !== 'string') {
      throw new Error(`敵 ${id}: behavior が文字ではありません`);
    }
    if (typeof row.boss !== 'boolean') {
      throw new Error(`敵 ${id}: boss が真偽ではありません`);
    }
    if (typeof row.max_hp !== 'number') {
      throw new Error(`敵 ${id}: max_hp が数ではありません`);
    }
    if (row.unit_points !== null && typeof row.unit_points !== 'number') {
      throw new Error(`敵 ${id}: unit_points が数か空ではありません`);
    }
    if (row.motion !== null && typeof row.motion !== 'string') {
      throw new Error(`敵 ${id}: motion が文字か空ではありません`);
    }
    if (row.boss && row.star !== null) {
      throw new Error(`敵 ${id}: ボスなのに star があります`);
    }
    if (!row.boss && typeof row.star !== 'number') {
      throw new Error(`敵 ${id}: ボスでないのに star が数ではありません`);
    }
    if (!Object.hasOwn(BEHAVIOR_NEEDS, row.behavior)) {
      throw new Error(`敵 ${id}: 行動の決まり ${row.behavior} は BEHAVIOR_NEEDS にありません`);
    }

    /** @type {Record<string, any>} */
    const parts = { name: row.name, maxHp: row.max_hp, behavior: { type: row.behavior } };
    if (row.star !== null) {
      parts.star = row.star;
    }
    if (row.boss) {
      parts.boss = true;
    }
    if (row.unit_points !== null) {
      parts.unitPoints = row.unit_points;
    }
    if (row.motion !== null) {
      parts.motion = row.motion;
    }
    for (const { entry, value } of collectSkillValues(id, row.behavior, skillsByEnemy.get(id) ?? [])) {
      setPath(parts, entry.path, value);
    }
    const specProblem = behaviorSpecError(parts.behavior) ?? studySpecError(parts.study) ?? embersSpecError(parts) ?? learnedSpecError(parts)
      ?? trapVariantProblem(behaviorVariants(parts.behavior));
    if (specProblem !== null) {
      throw new Error(`敵 ${id}: ${specProblem}`);
    }

    /** @type {Record<string, any>} */
    const spec = {};
    for (const key of SPEC_KEYS) {
      if (Object.hasOwn(parts, key)) {
        spec[key] = parts[key];
      }
    }
    enemies[id] = spec;
  }
  const formProblem = nextFormProblem(enemies);
  if (formProblem !== null) {
    throw new Error(formProblem);
  }
  return deepFreeze(enemies);
}
