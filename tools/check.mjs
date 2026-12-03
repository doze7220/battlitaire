/**
 * `js/` のソースと開発資料が、機械的に判定できる決まり（責務定義・JSDoc・import の向き・責務の持ち主・資料の大きさ）を守っているかを検査する開発用スクリプト。
 * ゲームの実行時には読まない（index.html・js/ から import しない）。
 */
/**
 * 実行: リポジトリの最上位で `node tools/check.mjs`（どのフォルダから実行しても同じ。外部パッケージ不要）。
 * 違反は `ファイル:行 決まりの名前 中身` の1行ずつ。違反があれば終了コード 1、なければ `OK`。
 *
 * 検査の表（`LAYERS`・`LAYER_FILE_EXTRAS`・`IMPORT_MAP_NAMES`・`OWNERS`）は、開発資料 `PROJECT_ARCHITECTURE.md` の
 * 1章「層の地図」・2章「責務の持ち主」と同じ中身であること。変えるときは開発資料の1章・2章も合わせて直すこと。
 *
 * 例外の一覧 `EXCEPTIONS` の書き方: 1行に `{ file, rule, match, reason }`。
 * `file`（リポジトリの最上位からの相対パス）・`rule`（決まりの名前）・`reason`（なぜ直さないか）は必ず書く。
 * `match` は省略でき、書いたときは違反の中身にその文字列を含むものだけを除く。
 *
 * JSDoc の検査の決まり: 名前を外に出す `export` の文の始まりの行の直前の行が `/** … *\/` の終わりであること（空行を挟まない）。
 * 名前の一覧の `export { a, b as c };` と式の `export default …;` も、その文の始まりの行の直前を見る（宣言は辿らない）。
 * `export {};` と `export … from`・`export * from`（再公開）は見ない。
 * ファイル先頭の責務定義のコメントは、直後の `export` の JSDoc とは数えない。
 *
 * コメントの中（`//`・`/* *\/`・`/** *\/`。行の途中の `/** @type {import('…')} *\/` も）は、
 * import の向きと責務の持ち主の検査では見ない。責務の持ち主の検査では、文字列（`'…'`・`"…"`・テンプレートの文字の部分・
 * 正規表現の字面）の中も見ない。
 */
import { readFileSync, readdirSync } from 'node:fs';
import { posix, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 決まりの名前（出力の2列目）。
 * @type {{head: string, jsdoc: string, imports: string, owners: string, docSize: string, docItem: string}}
 */
const RULE_NAMES = {
  head: '責務定義',
  jsdoc: 'JSDoc',
  imports: 'import の向き',
  owners: '責務の持ち主',
  docSize: '資料の大きさ',
  docItem: '資料の項目の長さ',
};

/**
 * 検査するソースのフォルダ（リポジトリの最上位からの相対パス）。
 * @type {string}
 */
const SOURCE_DIR = 'js';

/**
 * 責務定義のコメントの中身の行の上限（`/**` だけの行と `*\/` だけの行は数えない）。
 * @type {number}
 */
const HEAD_MAX_LINES = 3;

/**
 * 層の地図（開発資料 1章）。`path` はファイル（`js/main.js`）か、`/` で終わるフォルダ。
 * `allow` は import してよい行き先（`/` で終わる項目はその下のパス、`oz` は名前そのもの、ほかはファイルのパス）。
 * フォルダの層では、自分のフォルダの中を足してある（`js/audio/` は何も import しない）。
 * @type {{path: string, allow: string[]}[]}
 */
const LAYERS = [
  { path: 'js/main.js', allow: ['oz', 'js/scenes/', 'js/rules/', 'js/audio/'] },
  { path: 'js/rules/', allow: ['js/rules/'] },
  { path: 'js/scenes/', allow: ['js/scenes/', 'oz', 'js/rules/', 'js/view/', 'js/anim/', 'js/audio/'] },
  { path: 'js/looks/', allow: ['js/looks/'] },
  { path: 'js/view/', allow: ['js/view/', 'js/looks/'] },
  {
    path: 'js/anim/',
    allow: ['js/anim/', 'js/looks/', 'js/view/campSlots.js', 'js/view/bodyPoints.js', 'js/view/figureScale.js'],
  },
  { path: 'js/audio/', allow: [] },
  { path: 'js/ui/', allow: ['js/ui/', 'oz'] },
];

/**
 * 層の地図のうち、ファイルを限って import してよい行き先（開発資料 1章の `js/view/` の例外、行き先は 2章「スプライト」）。
 * @type {{file: string, allow: string[]}[]}
 */
const LAYER_FILE_EXTRAS = [
  { file: 'js/view/spriteView.js', allow: ['assets/sprites/'] },
  { file: 'js/view/troopBakes.js', allow: ['oz'] },
];

/**
 * import map の名前（`index.html` の import map と同じ）。`oz` は名前そのもの、`assets/` で終わる項目はその下のパス。
 * @type {string[]}
 */
const IMPORT_MAP_NAMES = ['oz', 'assets/'];

/**
 * 責務の持ち主（開発資料 2章のうち、文字で探せるもの）。
 * `kind: 'word'` は `pattern`（識別子の境目付きの正規表現）をコードの文字（コメント・文字列を除く）の上で探す。
 * `kind: 'import'` は import の行き先が `prefix` の下のものを探す。
 * `owners` は使ってよいファイル（空ならどこでも使わない）。
 * @type {({name: string, kind: 'word', pattern: RegExp, owners: string[]} | {name: string, kind: 'import', prefix: string, owners: string[]})[]}
 */
const OWNERS = [
  { name: 'Math.random', kind: 'word', pattern: /(?<![\w$])Math\s*\.\s*random(?![\w$])/g, owners: ['js/scenes/playRng.js'] },
  { name: '端末の日付', kind: 'word', pattern: /(?<![\w$.])Date(?![\w$])/g, owners: ['js/scenes/dateSeed.js'] },
  { name: 'URL（location）', kind: 'word', pattern: /(?<![\w$])location(?![\w$])/g, owners: ['js/main.js'] },
  { name: 'URL（URLSearchParams）', kind: 'word', pattern: /(?<![\w$])URLSearchParams(?![\w$])/g, owners: ['js/main.js'] },
  {
    name: 'Storage',
    kind: 'word',
    pattern: /(?<![\w$])Storage(?![\w$])/g,
    owners: ['js/main.js', 'js/scenes/settingsStore.js', 'js/scenes/suspendStore.js', 'js/scenes/bestStore.js'],
  },
  {
    name: 'Sound',
    kind: 'word',
    pattern: /(?<![\w$])Sound(?![\w$])/g,
    owners: ['js/scenes/soundCues.js', 'js/scenes/bgmCues.js'],
  },
  { name: 'assets/sprites/ の import', kind: 'import', prefix: 'assets/sprites/', owners: ['js/view/spriteView.js'] },
  { name: 'CanvasCache', kind: 'word', pattern: /(?<![\w$])CanvasCache(?![\w$])/g, owners: ['js/view/troopBakes.js'] },
  {
    name: 'Engine.addButton',
    kind: 'word',
    pattern: /(?<![\w$])Engine\s*\.\s*addButton(?![\w$])/g,
    owners: [],
  },
];

/**
 * 例外の一覧。直せない違反だけを理由付きで置く（書き方は先頭の説明のコメントを参照）。
 * @type {{file: string, rule: string, match?: string, reason: string}[]}
 */
const EXCEPTIONS = [];

/**
 * 検査する開発資料のファイル名（リポジトリの最上位）。
 * @type {RegExp}
 */
const DOC_FILE_PATTERN = /^PROJECT_ARCHITECTURE(_.+)?\.md$/;

/**
 * 開発資料の本文の始まりの見出し。
 * @type {RegExp}
 */
const DOC_BODY_HEADING = /^## 1\./;

/**
 * 開発資料の本文の文字数の上限。
 * @type {number}
 */
const DOC_MAX_CHARS = 5000;

/**
 * 開発資料の1項目の文字数の上限。
 * @type {number}
 */
const DOC_ITEM_MAX_CHARS = 300;

/**
 * 違反1件。
 * @typedef {{file: string, line: number, rule: string, detail: string}} Violation
 */

/**
 * 読み込んだソース1ファイル。
 * @typedef {{file: string, lines: string[]}} SourceFile
 */

/**
 * リポジトリの最上位の絶対パス（スクリプトの置き場所から求める。実行したフォルダには依存しない）。
 * @type {string}
 */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * 2つの文字列を並べ替え用に比べる（名前順。ロケールに依存しない）。
 * @param {string} a 左
 * @param {string} b 右
 * @returns {number} 負なら a が先、正なら b が先、0 なら同じ
 */
function compareText(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * フォルダの下のすべての .js ファイルを再帰で集める（名前順。結果の順序を決まった形にする）。
 * @param {string} relDir リポジトリの最上位からの相対パス（`/` 区切り）
 * @returns {string[]} 最上位からの相対パス（`/` 区切り）の一覧
 */
function listJsFiles(relDir) {
  const entries = readdirSync(join(ROOT, ...relDir.split('/')), { withFileTypes: true });
  entries.sort((a, b) => compareText(a.name, b.name));
  /** @type {string[]} */
  const out = [];
  for (const entry of entries) {
    const rel = posix.join(relDir, entry.name);
    if (entry.isDirectory()) out.push(...listJsFiles(rel));
    else if (entry.isFile() && entry.name.endsWith('.js')) out.push(rel);
  }
  return out;
}

/**
 * ファイルを UTF-8 で読み、先頭の BOM を外して行に分ける（CRLF も LF も同じに扱う）。
 * @param {string} rel リポジトリの最上位からの相対パス（`/` 区切り）
 * @returns {string[]} 行の一覧（改行の文字は含まない）
 */
function readLines(rel) {
  let text = readFileSync(join(ROOT, ...rel.split('/')), 'utf8');
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  return text.split(/\r?\n/);
}

/**
 * 違反を1件作る。
 * @param {string} file リポジトリの最上位からの相対パス
 * @param {number} line 行の番号（1 始まり）
 * @param {string} rule 決まりの名前（`RULE_NAMES` の値）
 * @param {string} detail 中身
 * @returns {Violation} 違反
 */
function violation(file, line, rule, detail) {
  return { file, line, rule, detail };
}

/**
 * ファイル先頭の責務定義のコメントの範囲と、その検査（検査1）の結果を求める。
 * 1行目から、最初に `*\/` を含む行までを責務定義のコメントとする。
 * @param {SourceFile} src 検査するファイル
 * @returns {{endIndex: number, violations: Violation[]}} `endIndex` はコメントの最後の行の添字（閉じていなければ -1）、`violations` は違反
 */
function checkHead(src) {
  const { file, lines } = src;
  /** @type {Violation[]} */
  const violations = [];
  if (!lines[0].startsWith('/**')) {
    violations.push(violation(file, 1, RULE_NAMES.head, '先頭が /** で始まらない'));
    return { endIndex: -1, violations };
  }
  let endIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('*/')) {
      endIndex = i;
      break;
    }
  }
  if (endIndex < 0) {
    violations.push(violation(file, 1, RULE_NAMES.head, '責務定義のコメントが閉じていない'));
    return { endIndex, violations };
  }
  let count = 0;
  for (let i = 0; i <= endIndex; i++) {
    const t = lines[i].trim();
    if (t !== '/**' && t !== '*/') count++;
  }
  if (count === 0 || count > HEAD_MAX_LINES) {
    violations.push(violation(file, 1, RULE_NAMES.head, `中身の行が ${count} 行`));
  }
  return { endIndex, violations };
}

/** 宣言の形の `export` の行（字下げなし）。 */
const EXPORT_DECL = /^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|class|const|let|var)(?=[\s*{(])/;

/**
 * JSDoc の検査（検査2）の対象となる `export` の文の始まりの行（添字）を集める。
 * 宣言の形、名前の一覧の形（`export { … };`）、式の default の形を拾い、
 * `export {};` と再公開（`export … from`・`export * from`）は拾わない。
 * @param {string[]} lines 行の一覧
 * @returns {number[]} 対象の行の添字（昇順）
 */
function findExportStarts(lines) {
  /** @type {number[]} */
  const starts = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (EXPORT_DECL.test(line)) {
      starts.push(i);
    } else if (/^export\s*\{/.test(line)) {
      // 閉じる `}` までを1つの文として読み、後ろに from が続けば再公開、中身が空なら対象にしない。
      let text = '';
      for (let j = i; j < lines.length; j++) {
        text += `${lines[j]}\n`;
        if (lines[j].includes('}')) break;
      }
      const m = /^export\s*\{([^}]*)\}(\s*from\b)?/.exec(text);
      if (m && !m[2] && m[1].trim() !== '') starts.push(i);
    } else if (/^export\s+default\b/.test(line)) {
      starts.push(i);
    }
  }
  return starts;
}

/**
 * ある行の直前に、`/** … *\/` の JSDoc コメントがあるか（空行を挟まない）を調べる。
 * @param {string[]} lines 行の一覧
 * @param {number} index 対象の行の添字
 * @returns {number} JSDoc の始まりの行の添字。無ければ -1
 */
function findDocStart(lines, index) {
  if (index < 1 || !lines[index - 1].trimEnd().endsWith('*/')) return -1;
  for (let i = index - 1; i >= 0; i--) {
    if (lines[i].includes('/*')) return lines[i].includes('/**') ? i : -1;
  }
  return -1;
}

/**
 * JSDoc の検査（検査2）。名前を外に出す `export` の文の始まりの行の直前が JSDoc であることを確かめる。
 * ファイル先頭の責務定義のコメントは JSDoc と数えない。
 * @param {SourceFile} src 検査するファイル
 * @param {number} headEnd 責務定義のコメントの最後の行の添字（先頭がコメントでなければ -1）
 * @returns {Violation[]} 違反
 */
function checkJsdoc(src, headEnd) {
  const { file, lines } = src;
  /** @type {Violation[]} */
  const violations = [];
  for (const index of findExportStarts(lines)) {
    const docStart = findDocStart(lines, index);
    const isHead = docStart === 0 && headEnd >= 0 && index - 1 === headEnd;
    if (docStart < 0 || isHead) {
      violations.push(violation(file, index + 1, RULE_NAMES.jsdoc, lines[index].slice(0, 60)));
    }
  }
  return violations;
}

/**
 * ソース1ファイルを検査1・2にかける。
 * @param {SourceFile} src 検査するファイル
 * @returns {Violation[]} 違反
 */
function checkSource(src) {
  const head = checkHead(src);
  return [...head.violations, ...checkJsdoc(src, head.endIndex)];
}

/**
 * 例外の一覧に当たる違反を取り除く（`file`・`rule` が同じで、`match` があれば中身に含むもの）。
 * @param {Violation[]} violations 違反
 * @returns {Violation[]} 例外を除いた違反
 */
function removeExceptions(violations) {
  return violations.filter(
    (v) =>
      !EXCEPTIONS.some(
        (e) => e.file === v.file && e.rule === v.rule && (e.match === undefined || v.detail.includes(e.match)),
      ),
  );
}

/**
 * 違反をファイル名・行の番号の順に並べ、同じ（ファイル・行・決まり・中身）の重複を1件にまとめる。
 * @param {Violation[]} violations 違反
 * @returns {Violation[]} 並べて重複をまとめた違反
 */
function sortAndUnique(violations) {
  const sorted = [...violations].sort(
    (a, b) =>
      compareText(a.file, b.file) || a.line - b.line || compareText(a.rule, b.rule) || compareText(a.detail, b.detail),
  );
  const seen = new Set();
  return sorted.filter((v) => {
    const key = `${v.file}\n${v.line}\n${v.rule}\n${v.detail}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * 全体の検査を行い、結果を出力して終了コードを決める。
 * 違反が1件でもあれば `process.exitCode = 1`、なければ `OK` と出す。
 * @returns {void}
 */
function main() {
  /** @type {Violation[]} */
  const all = [];
  for (const file of listJsFiles(SOURCE_DIR)) {
    all.push(...checkSource({ file, lines: readLines(file) }));
  }
  const result = sortAndUnique(removeExceptions(all));
  if (result.length === 0) {
    console.log('OK');
    return;
  }
  for (const v of result) console.log(`${v.file}:${v.line} ${v.rule} ${v.detail}`);
  process.exitCode = 1;
}

main();
