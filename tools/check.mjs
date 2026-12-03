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
 * 開発資料の項目の始まりとみなす行（箇条の記号 `* `・`- `・`+ `・`1. ` で始まる行。前の空白は許す）。
 * @type {RegExp}
 */
const DOC_BULLET = /^\s*(?:[*+-]|\d+\.)\s/;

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

/**
 * 宣言の形の `export` の行（字下げなし）。
 * @type {RegExp}
 */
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
      // 閉じる `}` の行までに、次の1行（`}` と `from` が別の行のとき）を足して1つの文として読む。
      // 後ろに from が続けば再公開、中身が空なら対象にしない。
      let text = '';
      for (let j = i; j < lines.length; j++) {
        text += `${lines[j]}\n`;
        if (lines[j].includes('}')) {
          if (j + 1 < lines.length) text += `${lines[j + 1]}\n`;
          break;
        }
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
 * コメントの始まりは、上へ辿って最初の「前の空白を除いて `/*` で始まる行」とする（本文の行に `js/*` のような語があっても読み違えない）。
 * 辿る途中に、`/*` で始まらず、`*` でも始まらない行（コメントの本文でない行）があれば JSDoc でない。
 * @param {string[]} lines 行の一覧
 * @param {number} index 対象の行の添字
 * @returns {number} JSDoc の始まりの行の添字。無ければ -1
 */
function findDocStart(lines, index) {
  if (index < 1 || !lines[index - 1].trimEnd().endsWith('*/')) return -1;
  for (let i = index - 1; i >= 0; i--) {
    const t = lines[i].trimStart();
    if (t.startsWith('/*')) return t.startsWith('/**') ? i : -1;
    if (!t.startsWith('*')) return -1;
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
 * 正規表現の字面の始まりとみなす、直前の空白でない文字。
 * @type {string}
 */
const REGEX_PREV_CHARS = '(,=:[!&|?{};+-*%<>~^';

/**
 * 正規表現の字面の始まりとみなす、直前の語。
 * @type {string[]}
 */
const REGEX_PREV_WORDS = [
  'return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw', 'yield', 'await',
];

/**
 * ソースの読み分け。1文字ずつの状態遷移で、同じ長さ・同じ改行の位置のまま次の2つを作る（消す文字は空白にし、改行は残す）。
 * `code` はコメントだけを空白にしたもの（import の文の検査用）。
 * `bare` は `code` からさらに文字列・テンプレートの文字の部分・正規表現の字面の中身を空白にしたもの（責務の持ち主の語の検査用）。
 * テンプレートの `${ … }` の中は式として残す。コメントの始まり（`//`・`/*`）は正規表現の始まりの判定より先に見る。
 * @param {string} text ソース全体（行を `\n` でつないだもの）
 * @returns {{code: string, bare: string}} コメントを消したもの、コメントと文字列の中も消したもの
 */
function maskSource(text) {
  const code = text.split('');
  const bare = text.split('');
  /**
   * 1文字を空白にする（改行は残す）。
   * @param {string[]} arr 書き換える配列
   * @param {number} i 位置
   * @returns {void}
   */
  const blank = (arr, i) => {
    if (arr[i] !== '\n' && arr[i] !== '\r') arr[i] = ' ';
  };
  /** @type {{depth: number}[]} */
  const tplStack = [];
  let mode = 'code';
  let lastSig = '';
  let lastWordEnd = -1;
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const next = text[i + 1];
    if (mode === 'code') {
      if (c === '/' && next === '/') {
        mode = 'line';
        blank(code, i);
        blank(bare, i);
        i++;
        continue;
      }
      if (c === '/' && next === '*') {
        mode = 'block';
        blank(code, i);
        blank(bare, i);
        blank(code, i + 1);
        blank(bare, i + 1);
        i += 2;
        continue;
      }
      if (c === '/') {
        let isRegex = lastSig === '' || REGEX_PREV_CHARS.includes(lastSig);
        if (!isRegex && /[\w$]/.test(lastSig)) {
          let s = lastWordEnd;
          while (s > 0 && /[\w$]/.test(text[s - 1])) s--;
          isRegex = REGEX_PREV_WORDS.includes(text.slice(s, lastWordEnd + 1));
        }
        if (isRegex) {
          mode = 're';
          lastSig = '/';
          i++;
          continue;
        }
      }
      if (c === "'" || c === '"') {
        mode = c;
        lastSig = c;
        i++;
        continue;
      }
      if (c === '`') {
        mode = 'tpl';
        lastSig = c;
        i++;
        continue;
      }
      if (c === '{' && tplStack.length > 0) tplStack[tplStack.length - 1].depth++;
      if (c === '}' && tplStack.length > 0) {
        if (tplStack[tplStack.length - 1].depth === 0) {
          tplStack.pop();
          mode = 'tpl';
          i++;
          continue;
        }
        tplStack[tplStack.length - 1].depth--;
      }
      if (!/\s/.test(c)) {
        lastSig = c;
        lastWordEnd = i;
      }
      i++;
    } else if (mode === 'line') {
      if (c === '\n') mode = 'code';
      else {
        blank(code, i);
        blank(bare, i);
      }
      i++;
    } else if (mode === 'block') {
      blank(code, i);
      blank(bare, i);
      if (c === '*' && next === '/') {
        blank(code, i + 1);
        blank(bare, i + 1);
        mode = 'code';
        i += 2;
      } else {
        i++;
      }
    } else if (mode === 'tpl') {
      if (c === '`') {
        mode = 'code';
        i++;
      } else if (c === '$' && next === '{') {
        tplStack.push({ depth: 0 });
        mode = 'code';
        lastSig = '{';
        i += 2;
      } else if (c === '\\') {
        blank(bare, i);
        if (i + 1 < text.length) blank(bare, i + 1);
        i += 2;
      } else {
        blank(bare, i);
        i++;
      }
    } else if (mode === 're') {
      // 正規表現の字面。`[ … ]` の中の `/` は終わりとみなさない。
      let inClass = false;
      while (i < text.length && text[i] !== '\n') {
        const ch = text[i];
        if (ch === '\\') {
          blank(bare, i);
          if (i + 1 < text.length && text[i + 1] !== '\n') blank(bare, i + 1);
          i += 2;
          continue;
        }
        if (ch === '[') inClass = true;
        else if (ch === ']') inClass = false;
        else if (ch === '/' && !inClass) break;
        blank(bare, i);
        i++;
      }
      mode = 'code';
      lastSig = ')';
      if (i < text.length && text[i] === '/') i++;
    } else {
      // 'や" の文字列。`\` の次の1文字は飛ばす。
      if (c === '\\') {
        blank(bare, i);
        if (i + 1 < text.length && text[i + 1] !== '\n') blank(bare, i + 1);
        i += 2;
      } else if (c === mode || c === '\n') {
        mode = 'code';
        i++;
      } else {
        blank(bare, i);
        i++;
      }
    }
  }
  return { code: code.join(''), bare: bare.join('') };
}

/**
 * 文字の位置から行の番号（1 始まり）を求める道具を作る（改行の位置の表を作って二分探索する。検査3・4で共用）。
 * @param {string} text ソース全体（行を `\n` でつないだもの）
 * @returns {(pos: number) => number} 位置から行の番号を返す関数
 */
function makeLineOf(text) {
  /** @type {number[]} */
  const breaks = [];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') breaks.push(i);
  return (pos) => {
    let lo = 0;
    let hi = breaks.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (breaks[mid] < pos) lo = mid + 1;
      else hi = mid;
    }
    return lo + 1;
  };
}

/**
 * import の文（`import … from '…'`・`import '…'`）を拾う正規表現。`code` の上で `m` フラグ。
 */
const IMPORT_STATEMENT = /^import\s+(?:[\w$*{},\s]+?\s+from\s*)?(['"])([^'"\n]+)\1/gm;

/**
 * 再公開の文（`export … from '…'`・`export * from '…'`）を拾う正規表現。`code` の上で `m` フラグ。
 * `export` の直後を `*` か `{…}` に限るので、`export function f({ from, to })` のような宣言は拾わない。
 */
const REEXPORT_STATEMENT = /^export\s+(?:\*(?:\s+as\s+[\w$]+)?|\{[\w$,\s]*\})\s*from\s*(['"])([^'"\n]+)\1/gm;

/**
 * import の行き先を、リポジトリの最上位からの相対パスで求める。
 * `.` で始まる指定は import する側の場所から、ほかは `IMPORT_MAP_NAMES` で引く。
 * @param {string} file import する側のファイル（最上位からの相対パス）
 * @param {string} spec import の指定の文字列
 * @returns {string | null} 行き先。import map にない名前なら null
 */
function resolveImport(file, spec) {
  if (spec.startsWith('.')) return posix.normalize(posix.join(posix.dirname(file), spec));
  for (const name of IMPORT_MAP_NAMES) {
    if (name.endsWith('/') ? spec.startsWith(name) : spec === name) return spec;
  }
  return null;
}

/**
 * 行き先が、`allow` の項目のどれかに当たるか（`/` で終わる項目はその下のパス、ほかは同じパス・名前）。
 * @param {string} dest 行き先
 * @param {string[]} allow 許す行き先の項目
 * @returns {boolean} 当たれば true
 */
function matchesAllow(dest, allow) {
  return allow.some((item) => (item.endsWith('/') ? dest.startsWith(item) : dest === item));
}

/**
 * import する側のファイルの層（`LAYERS` の行）を求める。複数に当たれば `path` の長い方。
 * @param {string} file ファイル（最上位からの相対パス）
 * @returns {{path: string, allow: string[]} | null} 層。どこにも当たらなければ null
 */
function findLayer(file) {
  /** @type {{path: string, allow: string[]} | null} */
  let best = null;
  for (const layer of LAYERS) {
    const hit = layer.path === file || (layer.path.endsWith('/') && file.startsWith(layer.path));
    if (hit && (!best || layer.path.length > best.path.length)) best = layer;
  }
  return best;
}

/**
 * ファイルが import する行き先の1件。
 * @typedef {{line: number, spec: string, dest: string | null}} ImportRef
 */

/**
 * import の向きの検査（検査3）。`code` の上で import・再公開の文を拾い、行き先を `LAYERS`・`LAYER_FILE_EXTRAS` で判定する。
 * 層の地図にないファイル、import map にない名前も違反にする。行き先の一覧は検査4（import の行の持ち主）でも使う。
 * @param {string} file ファイル（最上位からの相対パス）
 * @param {string} code コメントを消したソース（行を `\n` でつないだもの）
 * @param {(pos: number) => number} lineOf 位置から行の番号を求める関数
 * @returns {{violations: Violation[], imports: ImportRef[]}} 違反と、行き先の一覧（文の出てくる順）
 */
function checkImports(file, code, lineOf) {
  /** @type {Violation[]} */
  const violations = [];
  /** @type {ImportRef[]} */
  const imports = [];
  const layer = findLayer(file);
  if (!layer) violations.push(violation(file, 1, RULE_NAMES.imports, '層の地図にない場所'));
  const extras = LAYER_FILE_EXTRAS.filter((e) => e.file === file).flatMap((e) => e.allow);
  /** @type {{index: number, spec: string}[]} */
  const found = [];
  for (const re of [IMPORT_STATEMENT, REEXPORT_STATEMENT]) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(code)) !== null) found.push({ index: m.index, spec: m[2] });
  }
  found.sort((a, b) => a.index - b.index);
  for (const { index, spec } of found) {
    const line = lineOf(index);
    const dest = resolveImport(file, spec);
    imports.push({ line, spec, dest });
    if (dest === null) {
      violations.push(violation(file, line, RULE_NAMES.imports, `import map にない名前 ${spec}`));
    } else if (layer && !matchesAllow(dest, layer.allow) && !matchesAllow(dest, extras)) {
      violations.push(violation(file, line, RULE_NAMES.imports, `${dest}（${layer.path} からは import しない）`));
    }
  }
  return { violations, imports };
}

/**
 * 責務の持ち主の検査（検査4）。`OWNERS` の語は `bare`（コメント・文字列を除いたもの）の上で探し、
 * import の行は検査3の行き先の一覧で判定する。持ち主の外のファイルで当たった行ごとに違反にする。
 * @param {string} file ファイル（最上位からの相対パス）
 * @param {string} bare コメントと文字列の中を消したソース（行を `\n` でつないだもの）
 * @param {ImportRef[]} imports 検査3で求めた行き先の一覧
 * @param {(pos: number) => number} lineOf 位置から行の番号を求める関数
 * @returns {Violation[]} 違反
 */
function checkOwners(file, bare, imports, lineOf) {
  /** @type {Violation[]} */
  const violations = [];
  for (const owner of OWNERS) {
    if (owner.owners.includes(file)) continue;
    const detail = `${owner.name}（持ち主: ${owner.owners.length > 0 ? owner.owners.join('・') : 'なし'}）`;
    if (owner.kind === 'word') {
      owner.pattern.lastIndex = 0;
      let m;
      while ((m = owner.pattern.exec(bare)) !== null) {
        violations.push(violation(file, lineOf(m.index), RULE_NAMES.owners, detail));
      }
      owner.pattern.lastIndex = 0;
    } else {
      for (const ref of imports) {
        if (ref.dest !== null && ref.dest.startsWith(owner.prefix)) {
          violations.push(violation(file, ref.line, RULE_NAMES.owners, detail));
        }
      }
    }
  }
  return violations;
}

/**
 * ソース1ファイルを検査1〜4にかける。
 * @param {SourceFile} src 検査するファイル
 * @returns {{violations: Violation[], imports: ImportRef[], masked: {code: string, bare: string}, lineOf: (pos: number) => number}}
 *   違反、import の行き先の一覧、読み分けたソース、位置から行を求める関数
 */
function checkSource(src) {
  const head = checkHead(src);
  const text = src.lines.join('\n');
  const masked = maskSource(text);
  const lineOf = makeLineOf(text);
  const imp = checkImports(src.file, masked.code, lineOf);
  return {
    violations: [
      ...head.violations,
      ...checkJsdoc(src, head.endIndex),
      ...imp.violations,
      ...checkOwners(src.file, masked.bare, imp.imports, lineOf),
    ],
    imports: imp.imports,
    masked,
    lineOf,
  };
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
 * 開発資料の本文（`DOC_BODY_HEADING` に当たる最初の行から終わりまで）を項目に分け、項目ごとの文字数を数える。
 * 空行と見出し（`#` で始まる行）は項目に入らず、そこで前の項目が終わる。箇条の記号の行は新しい項目を始める。
 * `|` で始まる行（表の1行）と、字下げのない記号で始まらない行（段落の行）は、それだけで1項目。
 * 字下げした記号で始まらない行は前の項目の続き（前の項目が無ければ新しい項目）。
 * 項目の文字数は、各行の前後の空白を除いたコードポイントの数の合計。
 * @param {string[]} lines 資料の全行
 * @param {number} bodyIndex 本文の最初の行の添字
 * @returns {{line: number, chars: number}[]} 項目の最初の行（1 始まり）と文字数
 */
function splitDocItems(lines, bodyIndex) {
  /** @type {{line: number, chars: number}[]} */
  const items = [];
  /** @type {{line: number, chars: number} | null} */
  let cur = null;
  /**
   * 1行の文字数（前後の空白を除いたコードポイントの数）。
   * @param {string} s 行
   * @returns {number} 文字数
   */
  const len = (s) => [...s.trim()].length;
  for (let i = bodyIndex; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t === '' || t.startsWith('#')) {
      cur = null;
    } else if (t.startsWith('|')) {
      cur = null;
      items.push({ line: i + 1, chars: len(lines[i]) });
    } else if (DOC_BULLET.test(lines[i])) {
      cur = { line: i + 1, chars: len(lines[i]) };
      items.push(cur);
    } else if (/^\s/.test(lines[i])) {
      if (cur) {
        cur.chars += len(lines[i]);
      } else {
        cur = { line: i + 1, chars: len(lines[i]) };
        items.push(cur);
      }
    } else {
      cur = null;
      items.push({ line: i + 1, chars: len(lines[i]) });
    }
  }
  return items;
}

/**
 * 開発資料1ファイルの検査（検査5）。本文の文字数（`DOC_MAX_CHARS`）と項目の長さ（`DOC_ITEM_MAX_CHARS`）を調べる。
 * `DOC_BODY_HEADING` の見出しが無ければ違反にし、項目の検査はしない。
 * @param {string} file 資料のファイル名（リポジトリの最上位）
 * @param {string[]} lines 資料の全行
 * @returns {Violation[]} 違反
 */
function checkDoc(file, lines) {
  /** @type {Violation[]} */
  const violations = [];
  const bodyIndex = lines.findIndex((l) => DOC_BODY_HEADING.test(l));
  if (bodyIndex < 0) {
    violations.push(violation(file, 1, RULE_NAMES.docSize, '## 1. の見出しがない'));
    return violations;
  }
  let total = 0;
  for (let i = bodyIndex; i < lines.length; i++) total += [...lines[i]].length;
  if (total > DOC_MAX_CHARS) {
    violations.push(violation(file, bodyIndex + 1, RULE_NAMES.docSize, `本文 ${total} 字（上限 ${DOC_MAX_CHARS}）`));
  }
  for (const item of splitDocItems(lines, bodyIndex)) {
    if (item.chars > DOC_ITEM_MAX_CHARS) {
      violations.push(
        violation(file, item.line, RULE_NAMES.docItem, `項目 ${item.chars} 字（上限 ${DOC_ITEM_MAX_CHARS}）`),
      );
    }
  }
  return violations;
}

/**
 * リポジトリの最上位にある開発資料（`DOC_FILE_PATTERN` に当たるファイル）の一覧を名前順で返す。
 * @returns {string[]} ファイル名の一覧
 */
function listDocFiles() {
  return readdirSync(ROOT, { withFileTypes: true })
    .filter((e) => e.isFile() && DOC_FILE_PATTERN.test(e.name))
    .map((e) => e.name)
    .sort(compareText);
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
    all.push(...checkSource({ file, lines: readLines(file) }).violations);
  }
  for (const file of listDocFiles()) all.push(...checkDoc(file, readLines(file)));
  const result = sortAndUnique(removeExceptions(all));
  if (result.length === 0) {
    console.log('OK');
    return;
  }
  for (const v of result) console.log(`${v.file}:${v.line} ${v.rule} ${v.detail}`);
  process.exitCode = 1;
}

main();
