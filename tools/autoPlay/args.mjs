/** 責務: 自動プレイの道具の引数の解釈と確かめ、使い方の文、回の条件の型を持つこと。 */
/* 引数を足すときは、`NAMES`・`USAGE`・`parseArgs` と、`tools/autoPlay.mjs` の先頭のコメントを合わせて直す。 */

import { availableParallelism } from 'node:os';

import { RULES } from '../../js/rules/config.js';

/** `--runs` を指定しないときの、1人あたりの回数 */
const DEFAULT_RUNS = 20;

/** `--seed` を指定しないときの、始めの種 */
const DEFAULT_SEED = 20260101;

/** `--depth` を指定しないときの、読みの深さ */
const DEFAULT_DEPTH = 1;

/** `--bias` を指定しないときに比べる3人の、攻守の傾向（攻め手・通常・守り手） */
const COMPARE_BIASES = Object.freeze([0, 50, 100]);

/** 攻守の傾向の上限 */
const MAX_BIAS = 100;

/** 知っている引数の名前（どれも値を1つ取る） */
const NAMES = Object.freeze(['--runs', '--seed', '--heroes', '--prefer', '--bias', '--depth', '--jobs', '--csv']);

/** 使い方の文。 */
export const USAGE = [
  '使い方:',
  '  node tools/autoPlay.mjs [引数]    引数なしは、攻め手（攻守 0）・通常（50）・守り手（100）の3人の比べ',
  '引数:',
  `  --runs <回数>             1人あたりの回数（1以上の整数。既定 ${DEFAULT_RUNS}）`,
  `  --seed <8桁の数>          始めの種。2回目からは1ずつ足す（既定 ${DEFAULT_SEED}）`,
  '  --heroes <id:レベル,…>    最初から持っている英雄とレベル（既定は初めの英雄だけ）',
  '  --prefer <id,…>           優先して使う英雄（先に書いたほど優先）',
  `  --bias <0〜${MAX_BIAS}>            攻守の傾向。指定すると、その1人だけを回す`,
  `  --depth <0か1>            読みの深さ（既定 ${DEFAULT_DEPTH}）`,
  '  --jobs <数>               同時に動かす数（1以上の整数。既定は論理コアの数の半分）',
  '  --csv <フォルダ>          表のほかに CSV を書き出す',
].join('\n');

/**
 * 回の条件。
 * @typedef {Object} Conditions
 * @property {number} runs 1人あたりの回数
 * @property {number} seed 始めの種（回の番号 i の種は `seed + i`）
 * @property {{ id: string, level: number }[]} heroes 始めから持っている英雄とレベル（初めの英雄を必ず含む）
 * @property {string[]} prefer 優先して使う英雄の id
 * @property {import('./player.mjs').PlayStyle[]} styles 回す遊び手の性格（1人か3人。読みの深さは同じ）
 * @property {number} jobs 同時に動かす数
 * @property {string|null} csv CSV を書き出すフォルダ（書き出さないときは null）
 */

/**
 * 使える英雄の一覧の文。
 * @returns {string} 1行に `id 名前 上限`
 */
function heroListText() {
  const lines = Object.entries(RULES.heroes).map(([id, spec]) => `  ${id} ${spec.name} 上限 ${spec.maxLevel}`);
  return ['使える英雄（id 名前 レベルの上限）:', ...lines].join('\n');
}

/**
 * 英雄の指定の誤りの文（使える英雄の一覧を付ける）。
 * @param {string} reason 理由
 * @returns {{ error: string }} 誤り
 */
function heroError(reason) {
  return { error: `${reason}\n${heroListText()}` };
}

/**
 * 数字だけの文字を、範囲の中の整数にする。
 * @param {string} text 文字
 * @param {number} min 下限
 * @param {number} [max] 上限
 * @returns {number|null} 整数。数字だけでない・範囲の外なら null
 */
function integerOf(text, min, max = Number.MAX_SAFE_INTEGER) {
  if (!/^\d+$/.test(text)) return null;
  const value = Number(text);
  return value >= min && value <= max ? value : null;
}

/**
 * `--heroes` の値を読む。初めの英雄は、書かれていなければ初めのレベルで先頭に足す。
 * @param {string|undefined} text 値（指定がなければ undefined）
 * @returns {{ heroes: { id: string, level: number }[] } | { error: string }} 英雄の並びか誤り
 */
function parseHeroes(text) {
  const heroes = [];
  for (const item of text === undefined ? [] : text.split(',')) {
    const parts = item.split(':');
    if (parts.length !== 2) return heroError(`--heroes は id:レベル の並びです: ${item}`);
    const [id, levelText] = parts;
    if (!Object.hasOwn(RULES.heroes, id)) return heroError(`知らない英雄の id です: ${id}`);
    const { maxLevel } = RULES.heroes[id];
    const level = integerOf(levelText, 1, maxLevel);
    if (level === null) return heroError(`${id} のレベルは 1〜${maxLevel} の整数です: ${levelText}`);
    if (heroes.some((hero) => hero.id === id)) return heroError(`同じ英雄が2回あります: ${id}`);
    heroes.push({ id, level });
  }
  const { id, level } = RULES.startHero;
  if (!heroes.some((hero) => hero.id === id)) heroes.unshift({ id, level });
  return { heroes };
}

/**
 * `--prefer` の値を読む。まだ仲間でない英雄も書ける。
 * @param {string|undefined} text 値（指定がなければ undefined）
 * @returns {{ prefer: string[] } | { error: string }} id の並びか誤り
 */
function parsePrefer(text) {
  const prefer = [];
  for (const id of text === undefined ? [] : text.split(',')) {
    if (!Object.hasOwn(RULES.heroes, id)) return heroError(`知らない英雄の id です: ${id}`);
    if (prefer.includes(id)) return heroError(`同じ英雄が2回あります: ${id}`);
    prefer.push(id);
  }
  return { prefer };
}

/**
 * 引数の並びを「名前 → 値」にする。
 * @param {readonly string[]} argv 引数の並び
 * @returns {{ values: Map<string, string> } | { error: string }} 名前と値か誤り
 */
function valuesOf(argv) {
  const values = new Map();
  for (let i = 0; i < argv.length; i += 2) {
    const name = argv[i];
    const value = argv[i + 1];
    if (!NAMES.includes(name)) return { error: `知らない引数です: ${name}` };
    if (values.has(name)) return { error: `同じ引数が2回あります: ${name}` };
    if (value === undefined || value === '' || value.startsWith('--')) return { error: `${name} の値がありません` };
    values.set(name, value);
  }
  return { values };
}

/**
 * 引数を読んで、回の条件にする。例外は投げない。
 * @param {readonly string[]} argv 引数の並び（`process.argv.slice(2)`）
 * @returns {{ conditions: Conditions } | { error: string }} 条件か、理由の文（英雄の誤りは使える英雄の一覧を含む）
 */
export function parseArgs(argv) {
  const read = valuesOf(argv);
  if (read.error !== undefined) return read;
  const { values } = read;

  const runs = values.has('--runs') ? integerOf(values.get('--runs'), 1) : DEFAULT_RUNS;
  if (runs === null) return { error: `--runs は 1 以上の整数です: ${values.get('--runs')}` };

  let seed = DEFAULT_SEED;
  if (values.has('--seed')) {
    const text = values.get('--seed');
    if (!/^\d{8}$/.test(text)) return { error: `--seed は 8 桁の数です: ${text}` };
    seed = Number(text);
  }

  const heroes = parseHeroes(values.get('--heroes'));
  if (heroes.error !== undefined) return heroes;
  const prefer = parsePrefer(values.get('--prefer'));
  if (prefer.error !== undefined) return prefer;

  let biases = COMPARE_BIASES;
  if (values.has('--bias')) {
    const bias = integerOf(values.get('--bias'), 0, MAX_BIAS);
    if (bias === null) return { error: `--bias は 0〜${MAX_BIAS} の整数です: ${values.get('--bias')}` };
    biases = [bias];
  }

  let depth = DEFAULT_DEPTH;
  if (values.has('--depth')) {
    const text = values.get('--depth');
    if (text !== '0' && text !== '1') return { error: `--depth は 0 か 1 です: ${text}` };
    depth = Number(text);
  }

  const jobs = values.has('--jobs')
    ? integerOf(values.get('--jobs'), 1)
    : Math.max(1, Math.floor(availableParallelism() / 2));
  if (jobs === null) return { error: `--jobs は 1 以上の整数です: ${values.get('--jobs')}` };

  return {
    conditions: {
      runs,
      seed,
      heroes: heroes.heroes,
      prefer: prefer.prefer,
      styles: biases.map((bias) => ({ bias, depth })),
      jobs,
      csv: values.get('--csv') ?? null,
    },
  };
}
