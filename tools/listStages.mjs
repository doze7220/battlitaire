/**
 * 責務: ステージの一覧（★の確率・出うる敵・敵の強さの伸び・行動ごとの攻撃と防御の幅）と、種ごとの敵の並び・ACT の地図を Markdown の表で出し、多くの日付で敵の並びと地図の決まりが守られているかを確かめる開発用のスクリプト。
 * ルール層（`js/rules/`）・文字（`js/view/debugText.js`）・日付から種を作る関数（`js/scenes/dateSeed.js` の `seedOfDate`）を読むだけで、ファイルは書かない。ゲームの値は書き写さない。
 */
/**
 * 実行:
 * - `node tools/listStages.mjs`: 一覧（Markdown の表。ステージの表と、ACT ごとの敵の表）。
 * - `node tools/listStages.mjs --seed 20261215`: その日付の種の敵の並びと ACT の地図（Markdown の表）。種は 8 桁の数。
 * - `node tools/listStages.mjs --check [日数]`: 多くの日付で並びの決まりを確かめる。合格なら OK の文と終了コード 0、違反があれば日付・ステージ・破れた決まりを出して終了コード 1。日数の既定は 3,650、始まりの日は固定（2026-01-01）。
 * 知らない引数・8 桁の数でない種・1 以上の整数でない日数は、使い方の文を出して終了コード 1。ゲームの実行時には読まない（`tools/check.mjs` の検査の対象外）。
 * `--check` の確かめ（選び方の関数を呼び直さず、出た並びだけを見る）: 出た敵がその ACT の顔ぶれのその★の敵・ACT の最後がボス・ACT の最初の★が外れたときの★、
 * 動きの組の★は続けて同じ敵・同じ動きが出ない／ゲームの最初の N 回（N は、その★が顔ぶれに初めて出る ACT の動きの組の数）に同じ動きが2回出ず、出た動きがその組の中にある、くじ袋の★は袋の中で同じ敵が2回出ない／直前と同じ敵が出ない／袋の位置が ACT の中の数えと合う、
 * 地図（`mapProblems`）は、段の数・段の★と並びの★が同じ・どの地点もその★のその ACT の敵・同じ段に同じ敵がない・並びの敵が段にいる・候補が1種類の段は1か所・地点と道の数の上限・道が交わらない・道は隣の地点だけへ出る・行き止まりと行けない地点がない・もう一度求めても同じ。
 * 最初の1体（`first`）、同じ種を後ろから・間に別の種を挟んで求めても並びが同じ。
 * 並びの決まりの名前（`motion`・`bag`）に対応する確かめをこのスクリプトが持つ。名前を足したときは、確かめも足す（知らない名前は違反として出す）。
 * `js/scenes/dateSeed.js` は `oz` を import するので、`node:module` の `registerHooks` が使える Node（v22.15 以降。確かめた版は v24.15.0）が要る。
 * `--check` で `seedOfDate` を読み込む間だけ、`oz` を空の `Engine` を持つ `data:` の URL に読み替える（使うのは `seedOfDate` だけで、エンジンの機能は呼ばない。`oz/` の中は読まない）。読み終えたら外す。
 */
import { registerHooks } from 'node:module';

import { RULES } from '../js/rules/config.js';
import { actPlaceOf, stageNumberAt, totalStagesOf } from '../js/rules/actPlace.js';
import { drawChanceOf, starDrawAt } from '../js/rules/starDraw.js';
import { enemyTypeIdOfStage, stageBagSlotOf } from '../js/rules/stageOrder.js';
import { actMapOf, isNeighbor } from '../js/rules/actMap.js';
import { enemyTypeIdsOfStar, motionKeyOf, poolTypeIdsOf } from '../js/rules/enemyTypes.js';
import { stageBonusOf } from '../js/rules/stageBonus.js';
import { createEnemy } from '../js/rules/combatants.js';
import { campGaugesOf } from '../js/rules/releaseVanish.js';
import { createIntent } from '../js/rules/enemyIntent.js';
import { intentChoiceIds, planChosenIntent } from '../js/rules/debugIntents.js';
import { createBehaviorState } from '../js/rules/enemyBehaviors.js';
import { headCountOf } from '../js/rules/enemyHeads.js';
import { ENEMY_SITUATIONS } from '../js/rules/enemyParts.js';
import { legionCapOf, legionLineOf, legionViewOf } from '../js/rules/enemyLegion.js';
import { unitPointsOf } from '../js/rules/unitPoints.js';
import { intentChoiceText } from '../js/view/debugText.js';

/** `--check` の日数の既定。 */
const DEFAULT_DAYS = 3650;

/** `--check` の始まりの日（年・月・日。固定）。 */
const CHECK_START = Object.freeze({ year: 2026, month: 1, day: 1 });

/** 違反を画面に出す最大の数（超えた分は数だけ出す）。 */
const MAX_PRINTED = 60;

/** 乱数の代わりに渡す「1 のすぐ下の値」。 */
const JUST_BELOW_ONE = 1 - Number.EPSILON / 2;

/** 使い方の文。 */
const USAGE = [
  '使い方:',
  '  node tools/listStages.mjs                    ステージの一覧（Markdown の表）',
  '  node tools/listStages.mjs --seed 20261215    その日付の種（8桁の数）の敵の並びと ACT の地図（Markdown の表）',
  '  node tools/listStages.mjs --check [日数]     多くの日付で並びの決まりを確かめる（日数は1以上の整数。既定 3650。始まりは 2026-01-01）',
].join('\n');

/**
 * 引数の解釈の結果。
 * @typedef {{mode: 'list'}|{mode: 'seed', seed: number}|{mode: 'check', days: number}} ParsedArgs
 */

/**
 * コマンドの引数を解釈する。
 * @param {readonly string[]} argv 引数（`node` とスクリプトの名前を除いた並び）
 * @returns {ParsedArgs|null} 解釈の結果。知らない引数・不正な値なら null
 */
function parseArgs(argv) {
  if (argv.length === 0) return { mode: 'list' };
  if (argv[0] === '--seed' && argv.length === 2 && /^\d{8}$/.test(argv[1])) {
    return { mode: 'seed', seed: Number(argv[1]) };
  }
  if (argv[0] === '--check' && argv.length === 1) return { mode: 'check', days: DEFAULT_DAYS };
  if (argv[0] === '--check' && argv.length === 2 && /^\d+$/.test(argv[1]) && Number(argv[1]) >= 1) {
    return { mode: 'check', days: Number(argv[1]) };
  }
  return null;
}

/**
 * Markdown の表の文字を作る。
 * @param {readonly string[]} headers 見出しの並び
 * @param {readonly (readonly string[])[]} rows 行の並び（各行は見出しと同じ数のセル）
 * @returns {string} 表（行の終わりは改行で、最後の改行は付けない）
 */
function tableText(headers, rows) {
  const lines = [`| ${headers.join(' | ')} |`, `| ${headers.map(() => '---').join(' | ')} |`];
  for (const row of rows) lines.push(`| ${row.join(' | ')} |`);
  return lines.join('\n');
}

/**
 * 最小と最大から幅の文字を作る。
 * @param {number} min 最小
 * @param {number} max 最大
 * @returns {string} 同じなら「5」、違えば「5〜8」
 */
function rangeText(min, max) {
  return min === max ? `${min}` : `${min}〜${max}`;
}

/**
 * ステージごとの文字の並びを1つにまとめる。出るステージの値が全部同じなら1つ、違えばステージの順に「/」で並べる（出ないステージ（null）は「—」）。
 * @param {readonly (string|null)[]} values ACT のステージ1から順の値（出ないステージは null）
 * @returns {string} まとめた文字。1つも出なければ「—」
 */
function joinIfSame(values) {
  const present = values.filter((v) => v !== null);
  if (present.length === 0) return '—';
  if (present.every((v) => v === present[0])) return present[0];
  return values.map((v) => v ?? '—').join('/');
}

/**
 * そのステージで出うる★を求める（確率が 0% を超える抽選の★と、外れたときの★。抽選は出ると 0% に戻るので、100% の抽選より後ろの★・外れたときの★も出うる。確率が 0% の抽選の★は入れない。1ステージで確率が 100% に届く抽選（`rise_percent` が 100 以上）があると、ACT の2ステージ目はその★（か、より前の抽選の★）に決まるが、ここでは後ろの抽選の★・外れたときの★も入る）。
 * 確率の式は `starDraw.js` の `drawChanceOf` を呼ぶ。
 * @param {number} actIndex ACT の表の行の番号
 * @param {number} actStage ACT の中のステージの番号（1 から）
 * @returns {number[]} 出うる★（小さい順）
 */
function possibleStars(actIndex, actStage) {
  const { base, draws } = RULES.acts[actIndex].stars;
  const stars = [];
  for (const draw of draws) {
    const chance = drawChanceOf(draw, actStage - 1);
    if (chance > 0) stars.push(draw.star);
  }
  stars.push(base);
  return stars.sort((a, b) => a - b);
}

/**
 * ★の確率の文字（抽選の順に「★3 10% → ★2 30% → 外れ★1」）を作る。
 * @param {number} actIndex ACT の表の行の番号
 * @param {number} actStage ACT の中のステージの番号（1 から）
 * @returns {string} 確率の文字
 */
function chanceText(actIndex, actStage) {
  const { base, draws } = RULES.acts[actIndex].stars;
  const parts = draws.map((draw) => `★${draw.star} ${drawChanceOf(draw, actStage - 1)}%`);
  parts.push(`外れ★${base}`);
  return parts.join(' → ');
}

/**
 * 敵の名前を引く。
 * @param {string} typeId 敵の種類の識別子
 * @returns {string} 名前
 */
function nameOf(typeId) {
  return RULES.enemies[typeId].name;
}

/**
 * ステージの表（通しの番号・ACT とステージ・ボスか・★ごとの出うる敵・★の確率・伸び）を作る。
 * @returns {string} 前置きの文と表
 */
function stageTableText() {
  const rows = [];
  for (let n = 1; n <= totalStagesOf(RULES.acts); n += 1) {
    const place = actPlaceOf(RULES.acts, n);
    const bonus = stageBonusOf(RULES.stageSpecs, n);
    let enemies;
    let chance;
    if (place.boss) {
      enemies = nameOf(RULES.acts[place.actIndex].boss);
      chance = '—';
    } else {
      enemies = possibleStars(place.actIndex, place.actStage)
        .map((star) => `★${star}: ${enemyTypeIdsOfStar(RULES, place.actIndex, star).map(nameOf).join('・')}`)
        .join(' / ');
      chance = chanceText(place.actIndex, place.actStage);
    }
    rows.push([`${n}`, `ACT${place.act}-${place.actStage}`, place.boss ? 'ボス' : '', enemies, chance, `${bonus.hpPercent}`, `${bonus.attack}`, `${bonus.defense}`]);
  }
  return [
    '## ステージの表',
    '',
    '★の確率は、その ACT で★2・★3 が一度も出ていないときの値。抽選は左から順で、出ると 0% に戻る。出うる敵は、確率が 0% を超える抽選の★と外れたときの★（確率が 100% でも、出れば戻るので後ろの★・外れたときの★も出うる）。',
    '',
    tableText(['通し', 'ACT-ステージ', 'ボス', '出うる敵', '★の確率', 'HP %', '攻撃 +', '防御 +'], rows),
  ].join('\n');
}

/**
 * 乱数の代わりに「0」と「1 のすぐ下の値」の全部の組み合わせを渡して、結果を全部集める（使う回数を数えながら増やす）。
 * @template T
 * @param {(random: () => number) => T} run 乱数の関数を受け取って結果を返す関数（呼ぶたびに同じ手順で作り直す）
 * @returns {T[]} 組み合わせごとの結果
 */
function enumerateResults(run) {
  const results = [];
  const stack = [[]];
  while (stack.length > 0) {
    const sequence = stack.pop();
    let used = 0;
    const random = () => {
      const value = used < sequence.length ? sequence[used] : 0;
      used += 1;
      return value;
    };
    const result = run(random);
    if (used > sequence.length) {
      stack.push([...sequence, 0], [...sequence, JUST_BELOW_ONE]);
    } else {
      results.push(result);
    }
  }
  return results;
}

/**
 * ある敵のあるステージの、行動ごとの攻撃の幅と防御の幅を求める（激昂の前＝戦闘の1ターン目の予告）。
 * 行動は `intentChoiceIds`（局面なしと `ENEMY_SITUATIONS` の全部で集めて重なりを除く）、予告は `planChosenIntent`・`createIntent` で作り、加算の式はここに書かない。
 * 首の数は満タンの HP の数、軍勢は上限まで溜まった値で渡す。
 * @param {string} typeId 敵の種類の識別子
 * @param {number} stageNumber 通しのステージの番号
 * @returns {{id: string, attack: string, defense: string}[]} 行動ごとの文字（攻撃は「—」・「軍勢の人数」・幅。防御は張ったときの幅（0 は除く）か「—」）
 */
function actionRangesOf(typeId, stageNumber) {
  const spec = RULES.enemies[typeId];
  const bonus = stageBonusOf(RULES.stageSpecs, stageNumber);
  const maxHp = createEnemy(typeId, spec, bonus, null, campGaugesOf(RULES)).maxHp;
  const unit = unitPointsOf(spec);
  const heads = headCountOf(spec, maxHp, maxHp);
  const legion = spec.legion
    ? legionViewOf(spec, { count: legionCapOf(spec, maxHp), rally: null, arrived: 0 }, maxHp)
    : null;
  const ids = [];
  for (const situation of [null, ...ENEMY_SITUATIONS]) {
    for (const id of intentChoiceIds(spec.behavior, situation)) {
      if (!ids.includes(id)) ids.push(id);
    }
  }
  return ids.map((id) => {
    const intents = enumerateResults((random) => {
      const { action } = planChosenIntent(spec.behavior, id, random, unit, createBehaviorState(spec.behavior), heads, legion);
      return createIntent(spec, action, bonus, 1, RULES.rage, random);
    });
    const attacks = intents.filter((i) => i.kind === 'attack').map((i) => i.amount);
    const defenses = intents.filter((i) => i.defense > 0).map((i) => i.defense);
    let attack = '—';
    if (intents.some((i) => i.fromLegion === true)) attack = '軍勢の人数';
    else if (attacks.length > 0) attack = rangeText(Math.min(...attacks), Math.max(...attacks));
    const defense = defenses.length > 0 ? rangeText(Math.min(...defenses), Math.max(...defenses)) : '—';
    return { id, attack, defense };
  });
}

/**
 * 軍勢を持つ敵の、軍勢の説明（上限・線・駆けつける人数の幅）の文字を作る。
 * @param {string} typeId 敵の種類の識別子
 * @param {readonly (number|null)[]} stageNumbers ACT のステージ1から順の通しの番号（この敵が出ないステージは null）
 * @returns {string} 説明。軍勢を持たない敵は空の文字
 */
function legionNoteOf(typeId, stageNumbers) {
  const spec = RULES.enemies[typeId];
  if (!spec.legion) return '';
  const maxHps = stageNumbers.map((n) => (n === null ? null : createEnemy(typeId, spec, stageBonusOf(RULES.stageSpecs, n), null, campGaugesOf(RULES)).maxHp));
  const caps = joinIfSame(maxHps.map((hp) => (hp === null ? null : `${legionCapOf(spec, hp)}`)));
  const lines = joinIfSame(maxHps.map((hp) => (hp === null ? null : `${legionLineOf(spec, hp)}`)));
  const { min, max } = spec.legion.arriveRange;
  return `軍勢 上限${caps}・線${lines}・駆けつけ${rangeText(min, max)}`;
}

/**
 * ある ACT の敵の表（1行＝敵1体。顔ぶれの順で最後がボス）を作る。
 * @param {number} actIndex ACT の表の行の番号
 * @returns {string} 見出しと表
 */
function actEnemyTableText(actIndex) {
  const first = actPlaceOf(RULES.acts, stageNumberAt(RULES.acts, actIndex, 1));
  const { act, actStages, firstStage, bossStage } = first;
  const bossId = RULES.acts[actIndex].boss;
  const typeIds = [...poolTypeIdsOf(RULES, actIndex).filter((t) => !RULES.enemies[t].boss), bossId];
  const rows = typeIds.map((typeId) => {
    const spec = RULES.enemies[typeId];
    const stageNumbers = [];
    for (let s = 1; s <= actStages; s += 1) {
      const n = firstStage + s - 1;
      const appears = n === bossStage ? typeId === bossId : possibleStars(actIndex, s).includes(spec.star) && typeId !== bossId;
      stageNumbers.push(appears ? n : null);
    }
    const hps = stageNumbers.map((n) => (n === null ? '—' : `${createEnemy(typeId, spec, stageBonusOf(RULES.stageSpecs, n), null, campGaugesOf(RULES)).maxHp}`));
    const perStage = stageNumbers.map((n) => (n === null ? null : actionRangesOf(typeId, n)));
    const ids = [];
    for (const list of perStage) {
      for (const a of list ?? []) if (!ids.includes(a.id)) ids.push(a.id);
    }
    const attackLines = [];
    const defenseLines = [];
    for (const id of ids) {
      const pick = (key) => perStage.map((list) => (list === null ? null : (list.find((a) => a.id === id)?.[key] ?? null)));
      attackLines.push(`${intentChoiceText(id)} ${joinIfSame(pick('attack'))}`);
      defenseLines.push(`${intentChoiceText(id)} ${joinIfSame(pick('defense'))}`);
    }
    return [
      spec.boss ? 'ボス' : `★${spec.star}`,
      spec.name,
      hps.join('/'),
      attackLines.join('<br>'),
      defenseLines.join('<br>'),
      legionNoteOf(typeId, stageNumbers),
    ];
  });
  return [`### ACT${act}`, '', tableText(['★', '名前', `HP（ステージ1〜${actStages} の順）`, '攻撃の幅', '防御の幅', '軍勢'], rows)].join('\n');
}

/**
 * 一覧（ステージの表と ACT ごとの敵の表）の全文を作る。
 * @returns {string} Markdown の文
 */
function listText() {
  const parts = [
    stageTableText(),
    '',
    '## ACT ごとの敵の表',
    '',
    '激昂の前。石化・魅了・溜め・兵器・子・亡者の分は含まない。攻撃・防御の幅が ACT の中で違うときは、ステージの順に「/」で並べる（出ないステージは「—」）。防御は張ったときの幅（張らない行動は「—」）。',
    '',
  ];
  for (let i = 0; i < RULES.acts.length; i += 1) {
    parts.push(actEnemyTableText(i), '');
  }
  return parts.join('\n');
}

/**
 * ある種で実際に出る敵の並び（通しの番号・ACT とステージ・★・敵・袋の位置）の Markdown の表を作る。
 * @param {number} seed 種（8 桁の整数）
 * @returns {string} 見出しと表
 */
function seedText(seed) {
  const rows = [];
  for (let n = 1; n <= totalStagesOf(RULES.acts); n += 1) {
    const place = actPlaceOf(RULES.acts, n);
    const star = starDrawAt(RULES.acts, seed, n);
    const slot = stageBagSlotOf(RULES, seed, n);
    rows.push([
      `${n}`,
      `ACT${place.act}-${place.actStage}`,
      star === null ? 'BOSS' : `★${star}`,
      nameOf(enemyTypeIdOfStage(RULES, seed, n)),
      slot === null ? '' : `袋${slot.bag + 1}の${slot.slot + 1}番目`,
    ]);
  }
  return [`## 敵の並び（種 ${seed}）`, '', tableText(['通し', 'ACT-ステージ', '★', '敵', '袋'], rows), '', mapText(seed)].join('\n');
}

/**
 * ある種の ACT ごとの地図の表（1行＝1つの段。地点は左から「番号 敵の名前→次の段の行ける番号」）を作る。
 * @param {number} seed 種（8 桁の整数）
 * @returns {string} 見出しと表
 */
function mapText(seed) {
  const parts = [`## ACT の地図（種 ${seed}）`];
  RULES.acts.forEach((_, actIndex) => {
    const map = actMapOf(RULES, seed, actIndex);
    const rows = map.rows.map((row) => [
      `${row.stageNumber}`,
      row.star === null ? 'BOSS' : `★${row.star}`,
      row.nodes.map((node, i) => `${i + 1} ${nameOf(node.typeId)}${node.next.length > 0 ? `→${node.next.map((to) => to + 1).join('・')}` : ''}`).join(' ／ '),
    ]);
    parts.push('', `### ACT${map.act}（出発点→${map.start.map((to) => to + 1).join('・')}）`, '', tableText(['通し', '★', '地点'], rows));
  });
  return parts.join('\n');
}

/**
 * 1つの種で出る並び（通しの番号の順）を求める。
 * @param {number} seed 種
 * @returns {{n: number, place: import('../js/rules/actPlace.js').ActPlace, star: number|null, typeId: string, slot: {bag: number, slot: number}|null}[]} ステージごとの並び
 */
function sequenceOf(seed) {
  const sequence = [];
  for (let n = 1; n <= totalStagesOf(RULES.acts); n += 1) {
    sequence.push({
      n,
      place: actPlaceOf(RULES.acts, n),
      star: starDrawAt(RULES.acts, seed, n),
      typeId: enemyTypeIdOfStage(RULES, seed, n),
      slot: stageBagSlotOf(RULES, seed, n),
    });
  }
  return sequence;
}

/**
 * ★ごとの、その★が顔ぶれに初めて出る ACT の動きの組の鍵（重なりなし）を求める（ゲームの最初の N 回の N はこの数。最初の回に見せる動きはこの中だけ）。
 * ACT の表の順に引いて、初めて空でなかった顔ぶれの鍵にする（どの ACT にもなければ空）。
 * @param {number} star ★
 * @returns {Set<string>} 動きの組の鍵
 */
function openingKeysOf(star) {
  for (let i = 0; i < RULES.acts.length; i += 1) {
    const typeIds = enemyTypeIdsOfStar(RULES, i, star);
    if (typeIds.length > 0) return new Set(typeIds.map((typeId) => motionKeyOf(RULES.enemies[typeId])));
  }
  return new Set();
}

/**
 * 1つの種の並びで、決まり（出た並びだけを見て確かめる分）が破れている所を集める。
 * @param {ReturnType<typeof sequenceOf>} sequence ステージごとの並び
 * @returns {{n: number, place: import('../js/rules/actPlace.js').ActPlace, text: string}[]} 違反（なければ空）
 */
function rosterProblems(sequence) {
  const problems = [];
  /** @type {Map<number, {typeId: string}>} ★ごとの直前の敵。 */
  const lastOf = new Map();
  /** @type {Map<number, string[]>} ★ごとの、ゲームの中で出た動きの組の鍵の並び。 */
  const keysOf = new Map();
  /** @type {Map<string, string[]>} 「ACT の番号:★」ごとの、その ACT で出た同じ★の敵の並び。 */
  const actListOf = new Map();
  /** @type {Set<number>} ゲームの中で一度でも出た★。 */
  const seenStars = new Set();
  for (const { n, place, star, typeId, slot } of sequence) {
    const problem = (text) => problems.push({ n, place, text });
    if (place.boss) {
      if (typeId !== RULES.acts[place.actIndex].boss) problem(`ACT の最後がその ACT のボスでない: ${typeId}`);
      if (slot !== null) problem('ボスのステージに袋の位置がある');
      continue;
    }
    const members = enemyTypeIdsOfStar(RULES, place.actIndex, star);
    if (!members.includes(typeId)) problem(`出た敵 ${typeId} がその ACT の顔ぶれの★${star} にいない`);
    if (place.actStage === 1 && star !== RULES.acts[place.actIndex].stars.base) problem(`ACT の最初のステージの★が外れたときの★でない: ★${star}`);
    const row = RULES.starOrders[star];
    const key = motionKeyOf(RULES.enemies[typeId]);
    const prev = lastOf.get(star) ?? null;
    const actKey = `${place.actIndex}:${star}`;
    const actList = actListOf.get(actKey) ?? [];
    if (row === undefined) {
      problem(`★${star} の並びの決まりが starOrders にない`);
    } else if (row.order === 'motion') {
      const memberKeys = new Set(members.map((t) => motionKeyOf(RULES.enemies[t])));
      if (prev !== null && prev.typeId === typeId && members.length >= 2) problem(`★${star}: 続けて同じ敵が出た（${typeId}）`);
      if (prev !== null && motionKeyOf(RULES.enemies[prev.typeId]) === key && memberKeys.size >= 2) problem(`★${star}: 続けて同じ動きが出た（${key}）`);
      const opening = openingKeysOf(star);
      const seen = keysOf.get(star) ?? [];
      if (seen.length < opening.size && seen.includes(key)) problem(`★${star}: ゲームの最初の ${opening.size} 回に同じ動きが2回出た（${key}）`);
      if (seen.length < opening.size && !opening.has(key)) problem(`★${star}: ゲームの最初の ${opening.size} 回に、最初の回に見せる動きでない動きが出た（${key}）`);
      if (slot !== null) problem(`★${star}: 動きの組の★に袋の位置がある`);
    } else if (row.order === 'bag') {
      const size = members.length;
      const position = actList.length;
      const inBag = actList.slice(position - (position % size));
      if (inBag.includes(typeId)) problem(`★${star}: 同じ袋の中で同じ敵が2回出た（${typeId}）`);
      if (prev !== null && prev.typeId === typeId && size >= 2) problem(`★${star}: 直前の同じ★の敵と同じ敵が出た（${typeId}）`);
      const expected = { bag: Math.floor(position / size), slot: position % size };
      if (slot === null || slot.bag !== expected.bag || slot.slot !== expected.slot) {
        problem(`★${star}: 袋の位置が ACT の中の数えと合わない（出た ${slot === null ? 'null' : `${slot.bag}/${slot.slot}`}・あるべき ${expected.bag}/${expected.slot}）`);
      }
    } else {
      problem(`★${star}: 知らない並びの決まり ${row.order} はこのスクリプトが確かめられない`);
    }
    if (row !== undefined && !seenStars.has(star) && row.first !== undefined && members.includes(row.first) && typeId !== row.first) {
      problem(`★${star}: ゲームで最初のその★のステージが first（${row.first}）でない（${typeId}）`);
    }
    seenStars.add(star);
    lastOf.set(star, { typeId });
    keysOf.set(star, [...(keysOf.get(star) ?? []), key]);
    actListOf.set(actKey, [...actList, typeId]);
  }
  return problems;
}

/**
 * 同じ種を、後ろから・間に別の種を挟んで求め直して、並びが同じかを確かめる。
 * @param {number} seed 種
 * @param {ReturnType<typeof sequenceOf>} sequence 順に求めた並び
 * @returns {{n: number, place: import('../js/rules/actPlace.js').ActPlace, text: string}[]} 違反（なければ空）
 */
function orderIndependenceProblems(seed, sequence) {
  const problems = [];
  const other = seed + 1;
  for (let i = sequence.length - 1; i >= 0; i -= 1) {
    const expected = sequence[i];
    if (expected.n % 8 === 0) enemyTypeIdOfStage(RULES, other, expected.n);
    const got = {
      star: starDrawAt(RULES.acts, seed, expected.n),
      typeId: enemyTypeIdOfStage(RULES, seed, expected.n),
      slot: stageBagSlotOf(RULES, seed, expected.n),
    };
    const same = got.star === expected.star && got.typeId === expected.typeId
      && JSON.stringify(got.slot) === JSON.stringify(expected.slot);
    if (!same) problems.push({ n: expected.n, place: expected.place, text: '後ろから・間に別の種を挟んで求めると、順に求めた並びと違う' });
  }
  return problems;
}

/**
 * 1つの種の全 ACT の地図で、決まり（出た地図だけを見て確かめる分）が破れている所を集める。
 * @param {number} seed 種
 * @param {ReturnType<typeof sequenceOf>} sequence ステージごとの並び
 * @returns {{n: number, place: import('../js/rules/actPlace.js').ActPlace, text: string}[]} 違反（なければ空）
 */
function mapProblems(seed, sequence) {
  const problems = [];
  const { widthMax, exitsMax } = RULES.actMap;
  RULES.acts.forEach((act, actIndex) => {
    const map = actMapOf(RULES, seed, actIndex);
    const inAct = sequence.filter((entry) => entry.place.actIndex === actIndex);
    const problem = (at, text) => problems.push({ n: inAct[at].n, place: inAct[at].place, text: `地図: ${text}` });
    if (map.rows.length !== act.stages) problem(0, `段の数 ${map.rows.length} が ACT のステージ数 ${act.stages} と違う`);
    if (JSON.stringify(actMapOf(RULES, seed, actIndex)) !== JSON.stringify(map)) problem(0, 'もう一度求めると違う地図になる');
    let exitsOfBefore = [map.start];
    map.rows.forEach((row, at) => {
      const { n, star, typeId, place } = inAct[at];
      const typeIds = row.nodes.map((node) => node.typeId);
      if (row.stageNumber !== n) problem(at, `段の通しの番号 ${row.stageNumber} が違う`);
      if (row.star !== star) problem(at, `段の★ ${row.star} が並びの★ ${star} と違う`);
      const members = place.boss ? [act.boss] : enemyTypeIdsOfStar(RULES, actIndex, star);
      if (!typeIds.every((id) => members.includes(id))) problem(at, `その ACT の★${star} でない敵がいる（${typeIds.join('・')}）`);
      if (new Set(typeIds).size !== typeIds.length) problem(at, `同じ段に同じ敵がいる（${typeIds.join('・')}）`);
      if (!typeIds.includes(typeId)) problem(at, `並びの敵 ${typeId} が段にいない`);
      if (typeIds.length < 1 || typeIds.length > Math.min(widthMax, members.length)) problem(at, `地点の数 ${typeIds.length} が決まりの外`);
      if (typeIds.length === 1 && Math.min(widthMax, members.length) > 1) problem(at, '敵が2種類以上いるのに地点が1か所');
      const reached = new Set();
      let right = 0;
      for (const [from, exits] of exitsOfBefore.entries()) {
        if (exits.length < 1 || exits.length > exitsMax) problem(at, `前の段から出る道の数 ${exits.length} が決まりの外`);
        exits.forEach((to, i) => {
          if (to < right) problem(at, '道が交わる');
          if (!isNeighbor(from, exitsOfBefore.length, to, typeIds.length)) problem(at, '隣でない遠い地点へ道が出ている');
          if (i > 0 && to !== exits[i - 1] + 1) problem(at, '隣でない地点へ分かれる');
          right = to;
          reached.add(to);
        });
      }
      for (let i = 0; i < typeIds.length; i += 1) if (!reached.has(i)) problem(at, `行けない地点がある（${i + 1} 番目）`);
      for (const to of reached) if (to < 0 || to >= typeIds.length) problem(at, `ない地点への道がある（${to + 1} 番目）`);
      exitsOfBefore = row.nodes.map((node) => node.next);
    });
    if (exitsOfBefore.length !== 1 || exitsOfBefore[0].length !== 0) problem(act.stages - 1, '最後の段が、先のないボスの1か所でない');
  });
  return problems;
}

/**
 * `oz` を空の `Engine` を持つ `data:` の URL に読み替えて、`js/scenes/dateSeed.js` の `seedOfDate` を読み込む（読み込みの間だけ。読み終えたら外す）。
 * @returns {Promise<(date: {year: number, month: number, day: number}) => number>} `seedOfDate`
 */
async function loadSeedOfDate() {
  const stub = 'data:text/javascript,export const Engine = {};';
  const hook = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === 'oz') return { url: stub, shortCircuit: true };
      return nextResolve(specifier, context);
    },
  });
  try {
    return (await import('../js/scenes/dateSeed.js')).seedOfDate;
  } finally {
    hook.deregister();
  }
}

/**
 * 始まりの日から i 日目の日付を求める（UTC の暦で足す）。
 * @param {number} i 始まりの日からの日数（0 以上）
 * @returns {{year: number, month: number, day: number}} 日付（month は 1〜12）
 */
function dateAt(i) {
  const d = new Date(Date.UTC(CHECK_START.year, CHECK_START.month - 1, CHECK_START.day + i));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/**
 * 日付の文字（例: 2026-01-01）を作る。
 * @param {{year: number, month: number, day: number}} date 日付
 * @returns {string} 日付の文字
 */
function dateText(date) {
  return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}

/**
 * `--check`: 多くの日付で並びの決まりを確かめて結果を出す。違反があれば終了コード 1。
 * @param {number} days 確かめる日数
 * @returns {Promise<void>}
 */
async function runCheck(days) {
  const seedOfDate = await loadSeedOfDate();
  const lines = [];
  let count = 0;
  for (let i = 0; i < days; i += 1) {
    const date = dateAt(i);
    const seed = seedOfDate(date);
    const sequence = sequenceOf(seed);
    const found = [...rosterProblems(sequence), ...orderIndependenceProblems(seed, sequence), ...mapProblems(seed, sequence)];
    for (const p of found) {
      count += 1;
      if (lines.length < MAX_PRINTED) lines.push(`  ${dateText(date)}（種 ${seed}）ステージ ${p.n}（ACT${p.place.act}-${p.place.actStage}）: ${p.text}`);
    }
  }
  if (count === 0) {
    console.log(`listStages --check: OK（${dateText(dateAt(0))} から ${days} 日分の並びと地図で、決まりの違反なし）`);
    return;
  }
  console.error(`listStages --check: 違反 ${count} 件`);
  for (const line of lines) console.error(line);
  if (count > lines.length) console.error(`  ほか ${count - lines.length} 件`);
  process.exit(1);
}

/**
 * 入口。引数を解釈して、一覧・種ごとの並び・確かめのどれかを出す。
 * @returns {Promise<void>}
 */
async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args === null) {
    console.error(USAGE);
    process.exit(1);
  }
  if (args.mode === 'list') console.log(listText());
  else if (args.mode === 'seed') console.log(seedText(args.seed));
  else await runCheck(args.days);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
