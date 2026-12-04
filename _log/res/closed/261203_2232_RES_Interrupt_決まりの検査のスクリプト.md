# RES: 作業計画・作業レポート (Interrupt) : 決まりの検査のスクリプト（機械的に判定できる決まりを `tools/check.mjs` で検査し、憲法 1章の検査コマンドにする）
* 参照元REQ: `./_log/req/261203_2232_Interrupt_決まりの検査のスクリプト.md`

## 1. 作業目的
憲法 1章の「検査コマンド」は今「なし」で、その間はすべてのタスクを監査ありとして扱っている。機械的に判定できる5つの決まり（ファイル先頭の責務定義、`export` の JSDoc、層の地図の import の向き、責務の持ち主の外での使用、開発資料の大きさ・1項目の長さ）を検査するスクリプト `tools/check.mjs` を、Node の組み込みだけで作る。今のコードで違反がない状態にし（コメントだけで直せるものは直し、直せないものは例外の一覧に理由付きで置く）、最後に憲法 1章の検査コマンドを `node tools/check.mjs` に書き換え、開発資料 3章に1行足す。ゲームの動き・見た目は何も変わらない（`js/` で変えてよいのは先頭の責務定義とドキュメントコメントだけ）。

## 2. アーキテクチャ設計

### 全体の形
*   `tools/check.mjs` は1ファイル。外部パッケージ・`package.json`・外部コマンド（`git` など）を使わない。使う組み込みは `node:fs`（`readFileSync`・`readdirSync`）・`node:path`（`posix`・`join`・`dirname`）・`node:url`（`fileURLToPath`）だけ。
*   リポジトリの最上位は、スクリプトの置き場所から求める（`join(dirname(fileURLToPath(import.meta.url)), '..')`。`tools/makeSounds.mjs` の `OUT_DIR` と同じやり方）。`process.cwd()` は使わない。これで、どのフォルダから実行しても同じ結果になる。
*   読むのは、`js/` の下のすべての .js（再帰。`readdirSync(…, { withFileTypes: true })` で辿り、名前順に並べて結果を決まった順にする）と、最上位の開発資料（`PROJECT_ARCHITECTURE.md` と、同じ場所の `PROJECT_ARCHITECTURE_*.md`）だけ。`oz/`・`assets/` は辿らず、開かない（`from 'oz'`・`from 'assets/sprites/…'` は import の文字列として見るだけ）。
*   ファイルの読み方: UTF-8 で読み、先頭の BOM（`﻿`）があれば外し、行は `/\r?\n/` で分ける（今の .js には CRLF のものがある）。
*   **出力**: 違反は1件1行で `ファイル:行 決まりの名前 中身`。ファイルはリポジトリの最上位からの相対パスで、区切りは `/`（Windows でも。パスはいつも `posix` で組み立てる）。違反はファイル名・行の番号の順に並べて出す。同じファイル・同じ行・同じ決まり・同じ中身の重複は1件にまとめる。違反が1件でもあれば `process.exitCode = 1`、なければ `OK` とだけ出して終了コード 0。
*   **決まりの名前**は表 `RULE_NAMES` に置く6つ: `責務定義`・`JSDoc`・`import の向き`・`責務の持ち主`・`資料の大きさ`・`資料の項目の長さ`。

### スクリプトの先頭の形（表は1か所）
1行目から次の順に置く。表はすべてこの先頭の部分にだけ置き、検査の関数の中にはフォルダ名・ファイル名・語・上限の数を直書きしない（関数は表を引数か、先頭の定数として読むだけ）。
1.  **責務定義**（3行以内の `/** … */`）: 「`js/` のソースと開発資料が、機械的に判定できる決まり（責務定義・JSDoc・import の向き・責務の持ち主・資料の大きさ）を守っているかを検査する開発用スクリプト。ゲームの実行時には読まない。」の趣旨。
2.  **説明のコメント**（責務定義のすぐ後の別の `/** … */`、または責務定義に続く `//` の行）に次を書く。
    *   実行のしかた: リポジトリの最上位で `node tools/check.mjs`（どのフォルダから実行しても同じ。外部パッケージ不要）。違反は `ファイル:行 決まりの名前 中身` の1行ずつ、違反があれば終了コード 1、なければ `OK`。
    *   検査の表（`LAYERS`・`LAYER_FILE_EXTRAS`・`IMPORT_MAP_NAMES`・`OWNERS`）は、開発資料 `PROJECT_ARCHITECTURE.md` の1章「層の地図」・2章「責務の持ち主」と同じ中身であること。**変えるときは開発資料の1章・2章も合わせて直す**こと。
    *   例外の一覧 `EXCEPTIONS` の書き方: 1行に `{ file, rule, match, reason }`。`file`（リポジトリの最上位からの相対パス）・`rule`（決まりの名前）・`reason`（なぜ直さないか）は必ず書く。`match` は省略でき、書いたときは違反の中身にその文字列を含むものだけを除く。
    *   JSDoc の検査の決まり: 名前を外に出す `export` の文の始まりの行の直前の行が `/** … */` の終わりであること（**空行を挟まない**）。名前の一覧の `export { a, b as c };` と式の `export default …;` も、その文の始まりの行の直前を見る（宣言は辿らない）。`export {};` と `export … from`・`export * from`（再公開）は見ない。ファイル先頭の責務定義のコメントは、直後の `export` の JSDoc とは数えない。
    *   コメントの中（`//`・`/* */`・`/** */`。行の途中の `/** @type {import('…')} */` も）は、import の向きと責務の持ち主の検査では見ない。責務の持ち主の検査では、文字列（`'…'`・`"…"`・テンプレートの文字の部分・正規表現の字面）の中も見ない。
3.  **import**（`node:fs`・`node:path`・`node:url`）。
4.  **表**（それぞれに JSDoc を付ける）:
    *   `RULE_NAMES`: 決まりの名前6つ（`{ head: '責務定義', jsdoc: 'JSDoc', imports: 'import の向き', owners: '責務の持ち主', docSize: '資料の大きさ', docItem: '資料の項目の長さ' }` の形）。
    *   `SOURCE_DIR`: `'js'`。
    *   `HEAD_MAX_LINES`: `3`（責務定義の中身の行の上限）。
    *   `LAYERS`: 層の地図（下の「検査3」）。
    *   `LAYER_FILE_EXTRAS`: 1章の層ごとの例外のうち、ファイルを限った import してよい先（下の「検査3」）。
    *   `IMPORT_MAP_NAMES`: import map の名前（`'oz'` は名前そのもの、`'assets/'` はその下のパス。`index.html` の import map と同じ）。
    *   `OWNERS`: 責務の持ち主（下の「検査4」）。
    *   `EXCEPTIONS`: 例外の一覧（今は空の配列の予定。要件3で直せない違反が出たときだけ行を置く）。
    *   `DOC_FILE_PATTERN`: `/^PROJECT_ARCHITECTURE(_.+)?\.md$/`。`DOC_BODY_HEADING`: `'## 1.'`（行の頭がこの文字列で始まる行）。`DOC_MAX_CHARS`: `5000`。`DOC_ITEM_MAX_CHARS`: `300`。
5.  **関数**（それぞれに JSDoc。引数・戻り値・責務を書く）と、最後に本体（違反を集めて、例外を除き、並べて出し、終了コードを決める）。

### ソースの読み分け（共通の下ごしらえ）
*   関数 `maskSource(text)` を1つ作り、同じ長さ・同じ改行の位置のまま、次の2つの文字列を返す（消す文字は空白に置き換え、改行は残すので、位置から行の番号を求められる）。
    *   `code`: コメント（`//` から行末、`/*` から `*/`）だけを空白にしたもの。import の文の検査に使う（import の文字列は残る）。
    *   `bare`: `code` から、さらに文字列（`'…'`・`"…"`）とテンプレート（`` `…` `` の文字の部分。`${ … }` の中は式として残す。入れ子も数える）と正規表現の字面の中身を空白にしたもの。責務の持ち主の語の検査に使う。
*   読み方は1文字ずつの状態遷移（コード・行コメント・ブロックコメント・`'` の文字列・`"` の文字列・テンプレート・正規表現）。文字列の中の `\` の次の1文字は飛ばす。コードの状態では、`//`・`/*` をコメントの始まりとして、下の正規表現の始まりの判定より先に見る（今のコードには `= /** @type {…} */ (x)` の形が多く（例: `js/rules/battle.js` 219 行目）、`=` の後の `/` を正規表現と読むと読み違えるため）。コメントの始まりでない `/` は、直前の空白でない文字が `( , = : [ ! & | ? { } ; + - * % < > ~ ^` のどれか、ファイルの先頭、または直前の語が `return`・`typeof`・`case`・`do`・`else`・`in`・`of`・`new`・`delete`・`void`・`throw`・`yield`・`await` のとき正規表現の始まりとみなし、ほかは割り算とみなす（今のコードの正規表現の字面は `js/view/scoreText.js` の `.replace(/\B(?=(\d{3})+(?!\d))/g, …)` の1つ）。正規表現の中の `[ … ]` の中の `/` は終わりとみなさない。
*   位置から行の番号を求める関数（改行の位置の表を作って二分探索、または先頭からの改行の数）を1つ作り、検査3・4で共用する。

### 要件1・要件2: 検査の中身

#### 検査1 `責務定義`（`js/` のすべての .js）
*   1行目（BOM を外した後）が `/**` で始まらなければ違反（行 1、中身 `先頭が /** で始まらない`）。
*   1行目から、最初に `*/` を含む行までを責務定義のコメントとする。`*/` が見つからなければ違反（行 1、中身 `責務定義のコメントが閉じていない`）。
*   中身の行 = そのコメントの行のうち、前後の空白を除いて `/**` だけの行と `*/` だけの行を除いたもの（`/** 責務 */` の1行の形は中身1行）。中身の行が0行、または `HEAD_MAX_LINES`（3）を超えたら違反（行 1、中身 `中身の行が N 行`）。

#### 検査2 `JSDoc`（`js/` のすべての .js）
*   対象の行（宣言の形）: 行頭（字下げなし）が `/^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|class|const|let|var)(?=[\s*{(])/` に当たる行。
*   対象の行（名前の一覧の形）: 行頭（字下げなし）の `export {` で始まり、閉じる `}` の後に `from` の無い文（`export { a, b as c };`。複数行に分かれたものも拾う）。その文の始まりの行を対象の行にする（一覧の各名前の宣言は辿らない）。
*   対象の行（式の default の形）: 行頭（字下げなし）の `export default` で始まり、宣言の形に当たらない文（`export default foo;`・`export default { … };` など）。その文の始まりの行を対象の行にする（式が識別子でも、その宣言は辿らない）。
*   対象にしないもの: `export {};`（一覧が空。名前を外に出さない）、`export { … } from '…'`・`export * from …`（再公開。JSDoc は元のファイルの宣言で見る）。
*   直前の行（空行を挟まない）の末尾（後ろの空白を除く）が `*/` で、そのコメントの始まり（その行から上へ辿って最初の、前の空白を除いて `/*` で始まる行。途中に `*` で始まらない行＝コメントの本文でない行があれば、始まりは無く JSDoc でない）が `/**` であれば合格。ほかは違反（行 = 対象の行、中身 = その行の先頭 60 字ほど）。
*   直前のコメントがファイル先頭の責務定義のコメント（検査1で求めた範囲）なら違反とする（責務定義は JSDoc と数えない）。
*   下調べでは、今の `export class` 27・`export const` 156・`export function` 589 の行はすべて、空行を挟まず `/** … */` が直前にあった。責務定義のすぐ後に `export` が来るファイルもなかった。名前の一覧の `export { … }` と `export … from`・`export * from`、`export default` は今のコードに無く、`export {};` は `js/rules/planningResults.js` の1つだけ。

#### 検査3 `import の向き`（`js/` のすべての .js）
*   **拾う文**（`code` の上で、`m` フラグの正規表現。行頭の `import`・`export` だけを見る。今のコードの import・export の文はすべて字下げなしで始まる）:
    *   `/^import\s+(?:[\w$*{},\s]+?\s+from\s*)?(['"])([^'"\n]+)\1/gm`（`import x from '…'`・`import { a, b } from '…'`（複数行に分かれたものも。`[\w$*{},\s]` は改行を含む）・`import * as x from '…'`・`import '…'`）。
    *   `/^export\s+(?:\*(?:\s+as\s+[\w$]+)?|\{[\w$,\s]*\})\s*from\s*(['"])([^'"\n]+)\1/gm`（`export … from '…'`）。
    *   名前の部分を `[\w$*{},\s]` に限るので、`export function f({ from, to })` のような宣言を import の文と読み違えない。動的な `import('…')` は見ない（今のコードの `import('…')` はすべて JSDoc の型の参照で、`code` では空白になっている）。
    *   行の番号は、文の始まり（`import`・`export` の語）の行。
*   **行き先の求め方**: `.` で始まる指定は、import する側のファイルの場所から `posix.normalize(posix.join(posix.dirname(file), spec))` で、リポジトリの最上位からの相対パスにする。`.` で始まらない指定は `IMPORT_MAP_NAMES` で引く（`'oz'` はそのまま `oz`、`assets/` で始まるものはそのパス）。どちらでもない指定は違反（中身 `import map にない名前 <指定>`）。
*   **import する側の層**: `LAYERS` の行のうち、`path` がファイルと同じ（`js/main.js`）か、`path` が `/` で終わりファイルがその下にある行。複数に当たれば `path` の長い方。どの行にも当たらないファイルは、import の文の有無にかかわらず違反（行 1、中身 `層の地図にない場所`）。
*   **合否**: 行き先が、その層の `allow`、または `LAYER_FILE_EXTRAS` のそのファイルの `allow` のどれかに当たれば合格。当たり方: `/` で終わる項目はその下のパス、`oz` は名前そのもの、ほかはファイルのパスと同じとき。当たらなければ違反（中身 `<行き先>（<層の path> からは import しない）`）。
*   **表 `LAYERS`**（開発資料 1章のとおり。「import:」の一覧に、フォルダの層では自分のフォルダの中を足す。読み方は 5章 懸念事項の1つ目）:

| `path` | `allow` | 1章の元の記述 |
| --- | --- | --- |
| `js/main.js` | `oz`・`js/scenes/`・`js/rules/`・`js/audio/` | import: `oz`・`js/scenes/`・`js/rules/`・`js/audio/` |
| `js/rules/` | `js/rules/` | import は `js/rules/` の中だけ（`behaviors/` も中） |
| `js/scenes/` | `js/scenes/`・`oz`・`js/rules/`・`js/view/`・`js/anim/`・`js/audio/` | import: `oz`・`js/rules/`・`js/view/`・`js/anim/`・`js/audio/` |
| `js/looks/` | `js/looks/` | import は `js/looks/` の中だけ（`enemies/` も中） |
| `js/view/` | `js/view/`・`js/looks/` | import は `js/view/` の中と `js/looks/` だけ |
| `js/anim/` | `js/anim/`・`js/looks/`・`js/view/campSlots.js`・`js/view/bodyPoints.js`・`js/view/figureScale.js` | import は `js/anim/` の中と `js/looks/` だけ（例外: `campSlots.js`・`bodyPoints.js`・`figureScale.js`） |
| `js/audio/` | （なし） | 何も import しない |
| `js/ui/` | `js/ui/`・`oz` | import: `oz` |

*   **表 `LAYER_FILE_EXTRAS`**（1章の `js/view/` の例外。行き先は 2章「スプライト」から）:
    *   `{ file: 'js/view/spriteView.js', allow: ['assets/sprites/'] }`
    *   `{ file: 'js/view/troopBakes.js', allow: ['oz'] }`
*   1章の「`js/looks/` を import してよいのは `js/view/`・`js/anim/`」と「`js/view/` の `js/rules/`・`js/anim/`、`js/anim/` のほかは JSDoc の型の参照だけ」は、import する側の `allow` にそれが無いことで守られる（別の行を足さない）。`index.html`・`oz/`・`assets/`・`tools/` 等の 1章の行は `js/` の外なので表に置かない。
*   下調べ（一時スクリプトで今の import の文をすべて層の組に分けた結果）: 1章の向きと例外の外に出るものはなかった。`js/ui/virtualPadView.js` → `js/ui/` の中、`js/scenes/` → `js/scenes/` の中（30 件）は、自分のフォルダの中として合格になる。

#### 検査4 `責務の持ち主`（`js/` のすべての .js）
*   **表 `OWNERS`**（開発資料 2章のうち、文字で探せるもの。1行に `{ name, kind, pattern / prefix, owners }`）:

| `name` | `kind` と探すもの | `owners`（使ってよいファイル） | 2章の元の記述 |
| --- | --- | --- | --- |
| `Math.random` | 語 `/(?<![\w$])Math\s*\.\s*random(?![\w$])/` | `js/scenes/playRng.js` | プレイ用の乱数 |
| 端末の日付 | 語 `/(?<![\w$.])Date(?![\w$])/`（`new Date`・`Date.now`・`Date.parse` などをまとめて拾う） | `js/scenes/dateSeed.js` | 日付 |
| URL（`location`） | 語 `/(?<![\w$])location(?![\w$])/` | `js/main.js` | URL・デバッグの入口 |
| URL（`URLSearchParams`） | 語 `/(?<![\w$])URLSearchParams(?![\w$])/` | `js/main.js` | URL・デバッグの入口 |
| `Storage` | 語 `/(?<![\w$])Storage(?![\w$])/` | `js/main.js`・`js/scenes/settingsStore.js`・`js/scenes/suspendStore.js`・`js/scenes/bestStore.js` | 保存 |
| `Sound` | 語 `/(?<![\w$])Sound(?![\w$])/` | `js/scenes/soundCues.js`・`js/scenes/bgmCues.js` | 音 |
| `assets/sprites/` の import | import の行き先が `assets/sprites/` の下 | `js/view/spriteView.js` | スプライト |
| `CanvasCache` | 語 `/(?<![\w$])CanvasCache(?![\w$])/` | `js/view/troopBakes.js` | スプライト |
| `Engine.addButton` | 語 `/(?<![\w$])Engine\s*\.\s*addButton(?![\w$])/` | （なし。どこでも使わない） | 当たり判定 |

*   語の行（`kind: 'word'`）は、`bare`（コメントと文字列を消したもの）の上で `g` フラグで探し、持ち主の外のファイルで当たった行ごとに違反（中身 `<name>（持ち主: <owners を・でつないだもの、なければ なし>）`）。識別子の境目（`(?<![\w$])`・`(?![\w$])`）で探すので、`soundConfig`・`SETTINGS_STORAGE`・`playSound` などには当たらない。`area.addButton` は `Engine.` が前に無いので当たらない。
*   import の行（`kind: 'import'`）は、検査3で求めた行き先を使い、持ち主の外のファイルで行き先が `prefix` の下なら違反。検査3と同じ文で二重に違反が出ることがある（`js/view/` のほかのファイルが `assets/sprites/` を import したとき）が、どちらも本当の違反なのでそのままにする。
*   2章から足したもの: なし（2章のほかの項目は、当たり判定・調整値・攻防の計算・呼び合わせの表など、文字では判定できない）。
*   下調べ: コメントの中の名前（`js/main.js` 先頭の `Math.random`・`Sound`・`Storage.open`、`js/audio/soundConfig.js` の `Sound.seVolume`、`js/rules/config.js` の `assets/sprites/`、`js/anim/battleCues.js`・`markCallShow.js` の `Sound`、`js/view/troopBakes.js` の `CanvasCache` など）のほかに、持ち主の外での使用は見当たらなかった。

#### 検査5 `資料の大きさ`・`資料の項目の長さ`（開発資料）
*   対象: リポジトリの最上位で `DOC_FILE_PATTERN` に当たるファイル（`PROJECT_ARCHITECTURE.md` と `PROJECT_ARCHITECTURE_*.md`）のそれぞれ。今は `PROJECT_ARCHITECTURE.md` だけ。
*   本文 = `DOC_BODY_HEADING`（`## 1.`）に当たる最初の行から終わりまで。見出しが無ければ違反（`資料の大きさ`、行 1、中身 `## 1. の見出しがない`）とし、そのファイルの項目の検査はしない。
*   `資料の大きさ`: 本文の各行の文字数（`[...line].length`。コードポイントの数。改行の `\r`・`\n` は数えない。行の中の空白・記号・見出しの行は数える）の合計が `DOC_MAX_CHARS` を超えたら違反（行 = `## 1.` の見出しの行、中身 `本文 N 字（上限 5000）`）。
*   `資料の項目の長さ`: 本文を項目に分け、項目の文字数（項目の各行の前後の空白を除いた文字数の合計。箇条の記号を含む）が `DOC_ITEM_MAX_CHARS` を超えたら違反（行 = 項目の最初の行、中身 `項目 N 字（上限 300）`）。項目の分け方:
    *   空行と見出しの行（`#` で始まる）は項目に入らず、そこで前の項目が終わる。
    *   前の空白を除いて箇条の記号（`* `・`- `・`+ `・`1. ` の形）で始まる行は、新しい項目を始める（字下げした入れ子の箇条も別の1項目）。
    *   `|` で始まる行（表の1行）は、それだけで1項目。
    *   字下げした（前に空白のある）、記号で始まらない行は、前の項目の続きとして合わせて数える（前の項目が無ければ新しい項目）。
    *   字下げのない、記号で始まらない行（段落の行）は、それだけで1項目。
*   下調べ（REQ を受けた時点）: 本文 3,897 字（`## 1.` は 16 行目）。長い項目は 48 行目 274 字・44 行目 273 字・39 行目 186 字。どちらの違反もない。

### 要件3: 今のコードで走らせ、違反を片付ける
*   スクリプトができたら今のコードで走らせ、出た違反をすべて RES の詳細作業内容に挙げる。
*   違反がスクリプトの読み違い（コメント・文字列の中を拾った、識別子の一部を拾った、import の文を読み違えた、項目の分け方を誤ったなど）なら、例外にせずスクリプトを直す。
*   コメントだけで直せる違反（責務定義の書き足し・3行への縮め、JSDoc の書き足し・空行の削除）は直す。直す所の外のコメントの言い回しは変えない。実行される行（import の文を含む）は1行も変えない。直したファイル・行・理由を RES に挙げる。
*   ロジックを変えないと直らない違反（import の向き・持ち主の外での使用）は直さず、`EXCEPTIONS` に `file`・`rule`・`match`・`reason` を付けて置き、RES の 5章に挙げる。
*   **一時的な違反での確かめ**（リポジトリの中のファイルは書き換えない）: スクラッチ（セッションのスクラッチのフォルダ。リポジトリの外）に作業用のフォルダ（例 `<スクラッチ>/checkcopy/`）を作り、`js/`・`PROJECT_ARCHITECTURE.md`・`tools/check.mjs` だけをコピーする（`oz/`・`assets/` はコピーしない）。最上位はスクリプトの置き場所から求めるので、`node <スクラッチ>/checkcopy/tools/check.mjs` はコピーの側を検査する。コピーの側に一時的な違反を入れて、各検査が見つけること、読み違いを起こさないことを確かめる（中身は 3章のタスク6）。確かめが済んだら作業用のフォルダを消す。

### 要件4: 憲法と開発資料に反映する（最終タスク）
*   `PROJECT_CONSTITUTION.md` 1章の「検査コマンド」の行（9 行目）を、`*   **検査コマンド:** \`node tools/check.mjs\`（\`OK\` と出れば違反なし。検査の中身と表はスクリプトの先頭のコメント）` に書き換える。今の括弧の中（「なし」の間の扱い・検査の対象の説明）は、スクリプトの先頭のコメントと重なり、「なし」でなくなるので消す。ほかの行は変えない。
*   `PROJECT_ARCHITECTURE.md` 3章「ソースの引き方」の最後（「ソースに置き場のない約束」の行の後）に、`*   機械的な決まりの検査は \`tools/check.mjs\`（表は先頭）。` を1行足す。ほかの行は変えない。
*   書き換えた後に `node tools/check.mjs` を走らせ、`OK` になることを確かめる（足した1行で本文は約 40 字増えて約 3,940 字の見込み）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./tools/`（開発用のスクリプト。実行時に読まない）。検査の対象として読むのは `./js/`（すべての層）と最上位の `PROJECT_ARCHITECTURE*.md`。
*   **関連する論理クラス**: クラスは作らない。`tools/check.mjs` の表（`RULE_NAMES`・`SOURCE_DIR`・`HEAD_MAX_LINES`・`LAYERS`・`LAYER_FILE_EXTRAS`・`IMPORT_MAP_NAMES`・`OWNERS`・`EXCEPTIONS`・`DOC_FILE_PATTERN`・`DOC_BODY_HEADING`・`DOC_MAX_CHARS`・`DOC_ITEM_MAX_CHARS`）と、関数（ファイルの一覧・読み込み・`maskSource`・位置から行・検査1〜5・例外を除く・出力）。

### 参照する責務
*   開発資料 1章「層の地図」（検査3の表の元。今の記述）:
    *   `js/main.js`: 起動とシーンを作る関数。import: `oz`・`js/scenes/`・`js/rules/`・`js/audio/`。
    *   `js/rules/`: ルール層（状態・操作・計算・設定）。import は `js/rules/` の中だけ。`js/rules/behaviors/` は行動の決まりの種類ごとの実装。
    *   `js/scenes/`: シーンとその補助（入力・段階の管理・保存・音のきっかけ）。import: `oz`・`js/rules/`・`js/view/`・`js/anim/`・`js/audio/`。
    *   `js/looks/`: 敵・城・自軍の兵の見え方と予告の札の値。import は `js/looks/` の中だけ。import してよいのは `js/view/`・`js/anim/`。
    *   `js/view/`: 描き方・画面の配置・当たり判定。import は `js/view/` の中と `js/looks/` だけ（例外: `spriteView.js`・`troopBakes.js`（2章を参照））。`js/rules/`・`js/anim/` は JSDoc の型の参照だけ。
    *   `js/anim/`: 時間で進む見た目の動き。import は `js/anim/` の中と `js/looks/` だけ（例外: `js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js`）。ほかは JSDoc の型の参照だけ。
    *   `js/audio/`: 音の設定の値（何も import しない）。`js/ui/`: バーチャルパッド（使わない）。import: `oz`。
    *   `tools/`: 開発用のスクリプト。実行時に読まない。
*   開発資料 2章「責務の持ち主」（検査4の表の元。文字で探せる所）:
    *   プレイ用の乱数: `Math.random` を呼ぶのは `js/scenes/playRng.js` の `newPlayRng`。
    *   日付: 端末の日付を読むのは `js/scenes/dateSeed.js` の `todaySeed`。
    *   URL・デバッグの入口: URL を読むのは `js/main.js` の `isDebugQuery`（`location.search` を渡すのも `js/main.js`）。
    *   保存: `Storage` を呼ぶのは `js/main.js`（`Storage.open`）と `js/scenes/settingsStore.js`・`suspendStore.js`・`bestStore.js`。
    *   音: `Sound` を呼ぶのは `js/scenes/soundCues.js`・`bgmCues.js`。
    *   スプライト: `assets/sprites/` を import するのは `js/view/spriteView.js`。`oz` の `CanvasCache` を使うのは `js/view/troopBakes.js`。
    *   当たり判定: `Engine.addButton` は使わない（UI 部品の窓の `area.addButton`（`oz/ENGINE_API.md` 26章）は別物）。
*   憲法 3章: ファイル先頭の責務定義（3行以内の JSDoc）とドキュメントコメントの義務。`oz/src/` は読まない・検索しない。`oz/`・`assets/` は変えない。
*   `tools/makeSounds.mjs` の先頭: 責務定義の後に実行のしかた（`node tools/makeSounds.mjs`、外部パッケージ不要）と「ゲームの実行時には読まない」を書く形。`tools/check.mjs` も同じ書き方にそろえる。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   3章「ソースの引き方」の最後に `*   機械的な決まりの検査は \`tools/check.mjs\`（表は先頭）。` を1行足す（最終タスク）。
*   1章・2章は書き換えない（表を資料に合わせる）。

## 3. タスクリスト
※ 共通の作業（どのタスクでも行う）:
* **JSDoc**: 追加・変更した関数・表（定数）の JSDoc と、`tools/check.mjs` の先頭の責務定義（3行以内）・説明のコメントの記載漏れ・古い説明の残りがないことを確かめる。
* **構文チェック**: `tools/check.mjs` は `node --check tools/check.mjs`。`js/` の .js を変えたときは `node --input-type=module --check < <ファイル>`。
* **レポート**: 本 RES の「4. 詳細作業内容」に、そのタスクの作業内容と確かめの結果を記入する。
* **開発資料**: 影響が出ることが分かったら、資料本体は直さず『開発資料の更新予定』欄に追記する。
* **守ること**: `js/` で変えてよいのは先頭の責務定義とドキュメントコメントだけ（実行される行・import の文は変えない）。スクリプトは `oz/`・`assets/` の中を開かない。確かめでも `oz/src/` を読まない・検索しない。一時的なファイルはスクラッチに置き、リポジトリに残さない。`package.json` を作らない。git の状態を変える操作はしない。

*   [x] タスク1: `tools/check.mjs` の土台と表、検査1 `責務定義`・検査2 `JSDoc`
    *   **監査** : あり（検査コマンドが「なし」の間はすべて監査あり。新しいスクリプトの土台と表）
    *   **対象ファイル** :
        *   `./tools/check.mjs` :（新規）
    *   **作業内容** :
        *   2章「スクリプトの先頭の形」のとおり、責務定義（3行以内）・説明のコメント（実行のしかた、表は開発資料 1章・2章と同じ中身であること、「変えるときは開発資料の1章・2章も合わせて直す」こと、例外の一覧の書き方、JSDoc の検査は空行を挟まないこと、コメント・文字列の中は見ないこと）・import・表をすべて置く。表 `LAYERS`・`LAYER_FILE_EXTRAS`・`IMPORT_MAP_NAMES`・`OWNERS` も、このタスクで 2章の表のとおりに中身まで書く（使う検査はタスク2・3で作る）。`EXCEPTIONS` は空の配列。各表に JSDoc（形と意味）を付ける。
        *   最上位の求め方（スクリプトの置き場所から）、`js/` の .js の一覧（再帰・名前順・posix の相対パス）、ファイルの読み込み（BOM を外す・`/\r?\n/` で分ける）、違反の記録（`{ file, line, rule, detail }`）、例外を除く関数（`file`・`rule` が同じで、`match` があれば中身に含むもの）、並べて重複をまとめて出す関数、終了コードを決める本体を作る。
        *   検査1 `責務定義`・検査2 `JSDoc` を 2章のとおりに作る（検査2は、名前の一覧の形・式の default の形も、その export の文の始まりの行の直前を見る。宣言は辿らない）。
        *   各関数に JSDoc（引数・戻り値・責務）を付ける。
        *   `node --check tools/check.mjs` と、リポジトリの最上位で `node tools/check.mjs` を走らせ、結果（今のコードで検査1・2の違反が出るか）を記録する。違反が出たら、読み違いか本当の違反かだけを見分けて記録する（直すのはタスク5）。

*   [x] タスク2: 検査3 `import の向き`（ソースの読み分け `maskSource` を含む）
    *   **監査** : あり（検査コマンドが「なし」の間はすべて監査あり。import の文の読み取りと層の判定）
    *   **対象ファイル** :
        *   `./tools/check.mjs` :（更新）
    *   **作業内容** :
        *   2章「ソースの読み分け」のとおり `maskSource`（`code`・`bare` を返す）と位置から行の番号を求める関数を作る（`bare` はタスク3で使う）。
        *   2章「検査3」のとおり、`code` の上で import・`export … from` の文を拾い（複数行に分かれた文も）、行き先を求め（相対パスは import する側の場所から、`oz`・`assets/…` は `IMPORT_MAP_NAMES` で）、`LAYERS`・`LAYER_FILE_EXTRAS` で合否を決める。層の地図にないファイル、import map にない名前も違反にする。行き先の一覧（ファイルごと）は、タスク3の import の行の持ち主の検査でも使えるように、関数の戻り値として返す。
        *   追加した関数に JSDoc を付ける。説明のコメントに足すことがあれば足す。
        *   `node --check tools/check.mjs` と `node tools/check.mjs` を走らせ、検査3の結果を記録する（読み違いならこのタスクで直す。本当の違反の片付けはタスク5）。

*   [x] タスク3: 検査4 `責務の持ち主`
    *   **監査** : あり（検査コマンドが「なし」の間はすべて監査あり。持ち主の外での使用の判定）
    *   **対象ファイル** :
        *   `./tools/check.mjs` :（更新）
    *   **作業内容** :
        *   2章「検査4」のとおり、`OWNERS` の語の行は `bare` の上で識別子の境目付きで探し、import の行はタスク2の行き先で判定する。持ち主の外のファイルで当たった行ごとに違反にする。
        *   追加した関数に JSDoc を付ける。
        *   `node --check tools/check.mjs` と `node tools/check.mjs` を走らせ、検査4の結果を記録する（コメント・文字列・識別子の一部・`area.addButton` を拾っていたら、このタスクでスクリプトを直す）。

*   [x] タスク4: 検査5 `資料の大きさ`・`資料の項目の長さ`
    *   **監査** : あり（検査コマンドが「なし」の間はすべて監査あり。資料の数え方）
    *   **対象ファイル** :
        *   `./tools/check.mjs` :（更新）
    *   **作業内容** :
        *   2章「検査5」のとおり、最上位の `DOC_FILE_PATTERN` に当たるファイルを読み、本文（`## 1.` から終わり）の文字数（コードポイント、改行を除く）と、項目ごとの文字数を数えて上限と比べる。
        *   追加した関数に JSDoc を付ける。
        *   `node --check tools/check.mjs` と `node tools/check.mjs` を走らせ、検査5の結果と、**今の本文の文字数**・長い項目の上位3つ（行・字数）を記録する（数え方の確かめのため、一時的にスクラッチの一時スクリプトから同じ関数の結果を出してもよい。スクリプト本体に表示の口は足さない）。

*   [x] タスク5: 今のコードで走らせ、違反を片付ける
    *   **監査** : あり（検査コマンドが「なし」の間はすべて監査あり。`js/` のコメントを直すことがある）
    *   **対象ファイル** :
        *   `./tools/check.mjs` :（更新。読み違いの直し、`EXCEPTIONS` の行。どちらも無ければ変えない）
        *   `./js/` のうち、コメントだけで直せる違反があったファイル :（更新。責務定義・ドキュメントコメントだけ。無ければ変えない。直したファイル・行・理由を詳細作業内容に挙げる）
    *   **作業内容** :
        *   リポジトリの最上位で `node tools/check.mjs` を走らせ、出た違反をすべて詳細作業内容に挙げる（出なければ `OK` と記録する）。
        *   2章「要件3」のとおりに片付ける: 読み違いはスクリプトを直す／コメントだけで直せるものは `js/` のコメントを直す（直す所の外の言い回しは変えない、実行される行は変えない）／ロジックを変えないと直らないものは `EXCEPTIONS` に `file`・`rule`・`match`・`reason` を付けて置き、5章に挙げる。
        *   `js/` を変えたときは、そのファイルを `node --input-type=module --check < <ファイル>` で確かめる。`tools/check.mjs` を変えたときは `node --check tools/check.mjs`。
        *   最後に `node tools/check.mjs` が `OK`（終了コード 0）になることを確かめる。

*   [x] タスク6: 一時的な違反で各検査を確かめる（リポジトリの外のコピーで）
    *   **監査** : あり（検査コマンドが「なし」の間はすべて監査あり。検査が違反を見つけられることの確かめ）
    *   **対象ファイル** :
        *   `./tools/check.mjs` :（確かめで読み違い・見落としが見つかったときだけ更新。無ければ変えない）
    *   **作業内容** :
        *   2章「要件3」の一時的な違反での確かめのとおり、スクラッチに作業用のフォルダを作り `js/`・`PROJECT_ARCHITECTURE.md`・`tools/check.mjs` だけをコピーして、コピーの側に違反を入れて走らせる（リポジトリの中のファイルは書き換えない）。確かめる項目は下の表のとおり（見つけるべきものが出ること、拾ってはいけないものが出ないこと）。
        *   **確かめる項目**（コピーの側に入れる。1つずつ入れて走らせても、まとめて入れて出た行を見比べてもよい）:

        | 検査 | 入れるもの | 期待する結果 |
        | --- | --- | --- |
        | 責務定義 | あるファイルの先頭のコメントを消す | `責務定義`（先頭が `/**` でない）が行 1 に出る |
        | 責務定義 | あるファイルの責務定義の中身を4行にする | `責務定義`（中身の行が 4 行）が出る |
        | 責務定義 | 中身1行の `/** … */` の1行の形にする | 出ない |
        | JSDoc | JSDoc の無い `export function x() {}`・`export const y = 1;` を足す | それぞれの行に `JSDoc` が出る |
        | JSDoc | `/** … */` と `export` の間に空行を1行入れる | `JSDoc` が出る |
        | JSDoc | `/* … */`（`/**` でない）の直後の `export class` | `JSDoc` が出る |
        | JSDoc | `export {};` を足す | 出ない |
        | JSDoc | JSDoc の無い `export { p };` を足す（最上位の `function p() {}` には JSDoc を付けておく） | 一覧の行に `JSDoc` が出る（宣言の JSDoc は見ない） |
        | JSDoc | 直前に JSDoc を付けた `export { p, q as r };` を足す | 出ない |
        | JSDoc | `export { x } from './a.js';`（同じ層の中）を足す | `JSDoc` は出ない（同じ層の中なので `import の向き` も出ない） |
        | JSDoc | 別々のファイルに、JSDoc の無い `export default { a: 1 };` と、JSDoc を付けた `export default { b: 1 };` を足す | JSDoc の無い方の `export default {` の行にだけ `JSDoc` が出る |
        | JSDoc | さらに別のファイルに、JSDoc の無い `export default d;` を足す（最上位の `const d = 1;` には JSDoc を付けておく） | `export default d;` の行に `JSDoc` が出る |
        | import の向き | `js/rules/` のファイルに `import { Engine } from 'oz';` | `import の向き` が出る |
        | import の向き | `js/rules/` のファイルに複数行に分かれた `import {\n  a,\n  b,\n} from '../view/layout.js';` | 文の始まりの行に `import の向き`（`js/view/layout.js`）が出る |
        | import の向き | `js/view/` のほかのファイルに `export { x } from '../anim/easing.js';` | `import の向き` が出る |
        | import の向き | `js/anim/` のファイルに `import { a } from '../view/layout.js';`（例外の3つの外） | `import の向き` が出る（`campSlots.js` なら出ない） |
        | import の向き | `js/audio/soundConfig.js` に `import './x.js';` | `import の向き` が出る |
        | import の向き | `import x from 'lodash';`・`import y from './oz/index.js'`（`js/main.js` から） | `import map にない名前`・`import の向き` が出る |
        | import の向き | `js/foo/a.js`（層の地図にない場所）を作る | 行 1 に `import の向き`（層の地図にない場所）が出る |
        | import の向き | コメントの中の `import { x } from '../view/a.js';` と、行の途中の `/** @type {import('../view/x.js').Foo} */`、JSDoc を付けた `export function f({ from, to }) {}` | 出ない |
        | 責務の持ち主 | `js/rules/` のファイルに `const r = Math.random();`・`Date.now()`・`new Date()` | `責務の持ち主` が出る |
        | 責務の持ち主 | `js/view/` のファイルに `Sound.playSe('x');`・`Storage.get('x');`・`location.search`・`new URLSearchParams('')`・`CanvasCache.create()`・`Engine.addButton({})` | それぞれ `責務の持ち主` が出る |
        | 責務の持ち主 | `js/scenes/` のほかのファイルに `import a from 'assets/sprites/x.js';` | `責務の持ち主` と `import の向き`（`js/scenes/` は `assets/` を許していない）の両方が出る |
        | 責務の持ち主 | コメントの中の `Math.random`・`Sound.seVolume`、文字列 `'Storage'`・テンプレート `` `Sound ${n}` ``、`soundConfig`・`playSound`・`mySound`・`SETTINGS_STORAGE`・`area.addButton({})` | 出ない（テンプレートの `${ … }` の中の識別子は式として見る） |
        | 資料の大きさ | コピーの `PROJECT_ARCHITECTURE.md` の本文に、合計 5,000 字を超えるまで短い箇条を足す | `## 1.` の行に `資料の大きさ` が出る |
        | 資料の大きさ | `## 1.` より前（冒頭の記載方針）にだけ長い文を足す | 出ない |
        | 資料の項目の長さ | 301 字の箇条1つ、字下げした続きの行を合わせて 301 字になる箇条、表の 301 字の1行 | 各項目の最初の行に `資料の項目の長さ` が出る |
        | 資料の大きさ・項目 | `PROJECT_ARCHITECTURE_test.md`（`## 1.` から始まり 301 字の箇条を持つ）を足す | そのファイルに `資料の項目の長さ` が出る。`## 1.` の無い分冊なら `資料の大きさ`（見出しがない）が出る |
        | 出力 | 違反があるとき | 終了コード 1、パスの区切りが `/`、ファイル・行の順 |

        *   リポジトリの最上位と、別のフォルダ（例 `js/` や `tools/`、スクラッチ）から `node <リポジトリ>/tools/check.mjs` を走らせ、同じ出力（`OK`）になることを確かめる。違反の出力の区切りが `/` であることを、コピーの側の結果で確かめる。
        *   読み違い・見落としが見つかったらリポジトリの `tools/check.mjs` を直し、もう一度コピーし直して確かめ、リポジトリで `node tools/check.mjs` が `OK` のままであることを確かめる。
        *   確かめが済んだら、作業用のフォルダを消す。結果（入れた違反と出た行）を詳細作業内容に記録する。

*   [x] タスク7（最終・固定）: 憲法 1章の検査コマンドの書き換えと、開発資料 3章への1行の追加
    *   **監査** : あり（検査コマンドが「なし」の間はすべて監査あり。憲法・開発資料の書き換え）
    *   **対象ファイル** :
        *   `./PROJECT_CONSTITUTION.md` :（更新。1章の「検査コマンド」の行だけ）
        *   `./PROJECT_ARCHITECTURE.md` :（更新。3章に1行足すだけ）
    *   **作業内容** :
        *   2章「要件4」のとおり、`PROJECT_CONSTITUTION.md` 1章の「検査コマンド」の行を `*   **検査コマンド:** \`node tools/check.mjs\`（\`OK\` と出れば違反なし。検査の中身と表はスクリプトの先頭のコメント）` に書き換える。ほかの行は変えない。
        *   `PROJECT_ARCHITECTURE.md` 3章の最後に `*   機械的な決まりの検査は \`tools/check.mjs\`（表は先頭）。` を1行足す。ほかの行は変えない。各タスクで『開発資料の更新予定』に追記されたものがあれば合わせて反映する（資料冒頭の記載方針に従い、Phase の番号・経緯は書かない）。
        *   ※ 実装AIによる開発資料・憲法の書き換えは原則禁止であるが、**この最終タスクのみ明示的な例外とする**（後続タスクが無く、資料の変更で他タスクの前提が動く危険が無いため）。個別の実装タスク内で資料・憲法を書き換えてはならない。
        *   書き換えた後に `node tools/check.mjs` を走らせ、`OK` になることを確かめる。本文の文字数（書き換えた後）を詳細作業内容に記録する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: `tools/check.mjs` の土台と表、検査1 `責務定義`・検査2 `JSDoc`
*   **作業内容** :
    *   `tools/check.mjs` を新規作成。責務定義（3行）、説明のコメント（実行のしかた・表と開発資料の対応・`EXCEPTIONS` の書き方・JSDoc の決まり・コメント/文字列は見ないこと）、import（`node:fs`・`node:path`・`node:url`）、表（`RULE_NAMES`・`SOURCE_DIR`・`HEAD_MAX_LINES`・`LAYERS`・`LAYER_FILE_EXTRAS`・`IMPORT_MAP_NAMES`・`OWNERS`・`EXCEPTIONS`（空）・`DOC_*`）を JSDoc 付きで置いた。`LAYERS`・`OWNERS` は2章の表のとおり中身まで記入（`OWNERS` の正規表現は `g` フラグ付き。タスク3で使うとき `lastIndex` に注意）。
    *   関数: `compareText`（名前順の比べ方）、`listJsFiles`（再帰・名前順・posix）、`readLines`（BOM 除去・`/\r?\n/`）、`violation`、`checkHead`（検査1）、`findExportStarts`・`findDocStart`・`checkJsdoc`（検査2。宣言・名前の一覧（複数行可）・式の default を拾い、`export {};` と再公開は除く。責務定義のコメントの直後は違反）、`checkSource`、`removeExceptions`、`sortAndUnique`、`main`（`ROOT` はスクリプトの場所から求める）。
    *   確かめ: `node --check tools/check.mjs` 通過。リポジトリの最上位で `node tools/check.mjs` は `OK`（終了コード 0）で、今のコードに検査1・2の違反はなし。スクラッチの一時コピー（確認後に削除済み）で、先頭コメントなし・責務定義4行・JSDoc 無しの export 宣言・名前の一覧が検出され、`export {};` と空行を挟んだ責務定義外の JSDoc 付きの扱いが期待どおりであることを簡易確認した（本格的な確かめはタスク6）。
    *   `js/` は変更していない。

### タスク2: 検査3 `import の向き`（ソースの読み分け `maskSource` を含む）
*   **作業内容** :
    *   `tools/check.mjs` に追加: `maskSource(text)`（`code`・`bare` を返す状態遷移。コメントの始まりを正規表現の判定より先に見る。テンプレートの `${ }` は入れ子を数えて式として残す）、`makeLineOf`（改行位置の表の二分探索）、`IMPORT_STATEMENT`・`REEXPORT_STATEMENT`、`resolveImport`・`matchesAllow`・`findLayer`、`checkImports`（違反と、ファイルごとの行き先の一覧 `imports` を返す）。
    *   `checkSource` の戻り値を `{ violations, imports, masked, lineOf }` に変えた（`imports`・`masked.bare`・`lineOf` はタスク3で使う）。`main` は今は `.violations` だけ使う。（後の通しの監査で戻り値を違反の一覧 `Violation[]` に絞った。）
    *   確かめ: `node --check` 通過。リポジトリの最上位と `js/` からの実行で `OK`（終了コード 0）。今のコードに検査3の違反・読み違いはなし。スクラッチの一時コピー（確認後に削除済み）に、層違反の import・複数行の import・`lodash`・`export … from` の層違反・`audio` の import・層の地図にない `js/foo/a.js` を入れ、期待どおり出ること、コメント内の import・行の途中の `import('…')`・`export function f({ from, to })`・テンプレートの中の入れ子の文字列・正規表現（`/\B(?=…)/g`）を拾わないことを簡易確認した（本格的な確かめはタスク6）。
    *   `js/` は変更していない。

### タスク3: 検査4 `責務の持ち主`
*   **作業内容** :
    *   `tools/check.mjs` に `checkOwners(file, bare, imports, lineOf)` を追加し、`checkSource` から呼ぶ（違反の一覧に足す）。`kind: 'word'` は `bare` の上で `pattern` を探し（`lastIndex` を前後で 0 に戻す）、持ち主の外のファイルで当たった行ごとに違反（中身 `<name>（持ち主: …・…／なし）`）。`kind: 'import'` はタスク2の `imports` の行き先が `prefix` の下なら違反。
    *   タスク2の監査の軽微な指摘を直した: `IMPORT_STATEMENT` の JSDoc から「名前の部分を `[\w$*{},\s]` に限るので、`export function f({ from, to })` のような宣言は拾わない。」の1文を消し、`REEXPORT_STATEMENT` の JSDoc に「`export` の直後を `*` か `{…}` に限るので、…宣言は拾わない」と正しい理由で移した（コメントだけ。正規表現・処理は不変）。
    *   確かめ: `node --check` 通過。リポジトリの最上位で `node tools/check.mjs` は `OK`（終了コード 0）、検査4の違反・読み違いなし。スクラッチの一時コピー（削除済み）で、`js/rules/` のファイルの `Math.random`・`Date.now`・`Storage`（テンプレートの `${ }` の中）・`Engine.addButton`・`location` と、`js/scenes/` の `assets/sprites/` の import（検査3と検査4の両方）が出ること、コメント内の語・文字列 `'Storage'`・テンプレートの文字の部分の `Sound`・`soundConfig`・`area.addButton` が出ないことを簡易確認した（本格的な確かめはタスク6）。
    *   `js/` は変更していない。

### タスク4: 検査5 `資料の大きさ`・`資料の項目の長さ`
*   **作業内容** :
    *   `tools/check.mjs` に追加: 表 `DOC_BULLET`（箇条の行の正規表現。JSDoc 付き）、`splitDocItems`（項目の分け方どおり。空行・見出しで区切り、箇条は新項目、`|` 行と字下げのない段落行は単独の1項目、字下げした記号なしの行は前の項目の続き）、`checkDoc`（`## 1.` 見出しが無ければ `資料の大きさ`・行 1・`## 1. の見出しがない` で項目検査なし。本文の字数はコードポイント、上限超過は見出しの行に出す）、`listDocFiles`（最上位の `DOC_FILE_PATTERN` に当たるファイルを名前順）。`main` が各資料を `checkDoc` にかけて違反に足す。
    *   確かめ: `node --check` 通過。リポジトリの最上位で `node tools/check.mjs` は `OK`（終了コード 0）。スクラッチの一時コピー（削除済み）で同じ関数の結果を出した値: 今の本文 **3,897 字**（`## 1.` は 16 行目、上限 5000）。長い項目の上位3つは 48 行目 274 字・44 行目 273 字・39 行目 186 字（上限 300。どちらの違反もなし）。下調べの数字と一致。スクリプト本体に表示の口は足していない。
    *   `js/` は変更していない。

### タスク5: 今のコードで走らせ、違反を片付ける
*   **作業内容** :
    *   リポジトリの最上位で `node tools/check.mjs` を走らせた結果は `OK`（終了コード 0）。違反は 0 件だった。`js/` から実行しても同じ `OK`。
    *   そのため、読み違いの直しも `js/` のコメントの修正も `EXCEPTIONS` への追加もなく、`tools/check.mjs`・`js/` は変更していない（`EXCEPTIONS` は空のまま）。`node --check tools/check.mjs` も通過。

### タスク6: 一時的な違反で各検査を確かめる（リポジトリの外のコピーで）
*   **作業内容** :
    *   スクラッチに `checkcopy/`（`js/`・`PROJECT_ARCHITECTURE.md`・`tools/check.mjs` だけ）を作り、一時的な違反を入れて走らせた（リポジトリの中のファイルは書き換えていない。確かめ後に `checkcopy/` を削除済み）。表の項目はすべて期待どおりだった。
    *   責務定義: 先頭コメントなし → `t1.js:1 責務定義 先頭が /** で始まらない`。中身4行 → `t2.js:1 … 中身の行が 4 行`。`/** … */` の1行の形 → 出ない。
    *   JSDoc: JSDoc 無しの `export function x() {}`・`export const y = 1;` → 各行に出た。空行を挟んだ `export const` → 出た。`/* … */` 直後の `export class` → 出た。`export {};` → 出ない。JSDoc 無しの `export { p };` → 出た（`p` の宣言の JSDoc は見ない）。JSDoc 付きの `export { p as p2, p as r };`・複数行の `export {\n z as z2,\n };` → 出ない。`export { z } from './t3.js';` → 出ない（`import の向き` も出ない）。JSDoc 無しの `export default { a: 1 };` → その行に出る。JSDoc 付きの `export default { b: 1 };` → 出ない。JSDoc 無しの `export default d;`（`d` には JSDoc 付き）→ その行に出た。
    *   import の向き: `js/rules/` の `from 'oz'`・複数行の import（`../view/layout.js`、文の始まりの行）・`lodash`（`import map にない名前 lodash`）→ 出た。`js/main.js` の `./oz/index.js` → `js/oz/index.js（js/main.js からは import しない）`が出た（相対パスなので `import map にない名前` ではなく向きの違反）。`js/view/` の `export { x } from '../anim/easing.js'` → 出た。`js/anim/` の `../view/layout.js` → 出た、`campSlots.js` → 出ない。`js/audio/` の `import './x.js'` → 出た。`js/foo/a.js`・`js/main_t.js` → 行 1 に `層の地図にない場所`。コメント内の import・行の途中の `/** @type {import('…')} */`・JSDoc 付き `export function f({ from, to }) {}` → 出ない。
    *   責務の持ち主: `js/rules/` の `Math.random()`・`Date.now()`・`new Date()` → 出た。`js/view/` の `Sound`・`Storage`・`location`・`URLSearchParams`・`CanvasCache`・`Engine.addButton` → それぞれ出た（`Engine.addButton` は持ち主 なし）。`js/scenes/` の `import a from 'assets/sprites/x.js'` → `責務の持ち主` と `import の向き` の両方。コメント内の `Math.random`・`Sound.seVolume`、文字列 `'Storage'`・テンプレートの文字の `Sound`・`soundConfig`・`playSound`・`mySound`・`SETTINGS_STORAGE`・`area.addButton` → 出ない。テンプレートの `${Storage.get('a')}` → 出た（式として見る）。
    *   資料: 本文に 300 行の短い箇条を足した → `PROJECT_ARCHITECTURE.md:16 資料の大きさ 本文 7687 字`。`## 1.` の前に長い文だけ足した → 出ない。301 字の箇条・字下げの続きを足して 301 字になる箇条・301 字の表の行 → 各項目の最初の行に `資料の項目の長さ 項目 301 字`（300 字の箇条は出ない）。`PROJECT_ARCHITECTURE_test.md`（301 字の箇条）→ `資料の項目の長さ`、`## 1.` の無い `PROJECT_ARCHITECTURE_nohead.md` → `資料の大きさ ## 1. の見出しがない`。
    *   出力: 違反ありで終了コード 1、パスの区切りは `/`、ファイル・行の順。リポジトリの最上位・`js/`・`tools/`・スクラッチから `node <リポジトリ>/tools/check.mjs` を走らせて、どれも `OK`（終了コード 0）。
    *   **監査で挙がった疑いの確かめと直し**（`tools/check.mjs` を直した。`js/` は変更していない）:
        *   1（`findDocStart`）: 確かめた結果、本文に `js/*` を含む正しい JSDoc の `export const` が旧版で `JSDoc` 違反になった（読み違い）。`findDocStart` を「上へ辿って最初の、前の空白を除いて `/*` で始まる行」を JSDoc の始まりとするよう直した（JSDoc のコメントも更新）。直した後は出ない。
        *   2（`findExportStarts`）: 旧版で `export { z as z5 }\nfrom './t3.js';`（`}` と `from` が別の行）が `JSDoc` 違反になった（読み違い）。`export {\n  a,\n} from './a.js';`（`}` と `from` が同じ行）は旧版でも出なかった。`}` の行の次の1行も文に含めて `from` を見るよう直した。直した後は2つとも出ない。
        *   3（項目の分け方）: 字下げのない段落の行の直後の字下げした行は、新しい項目になる（段落の行はそれだけで1項目で、続きにならない）。2章の「字下げのない、記号で始まらない行（段落の行）は、それだけで1項目」に字面どおりなので直さなかった。判断は5章に書いた。今の資料にはこの形の所はない。
        *   4（コメントだけ）: `EXPORT_DECL` の JSDoc に `@type {RegExp}` を足した。本 RES タスク1の「関数:」に `compareText` を足した。
    *   **監査の再指摘の直し**: `findDocStart` が、`/*` で始まらない行を飛ばしてコメントの外のコードまで上がっていた。上へ辿る途中、前の空白を除いて `/*` で始まる行なら今のとおり判定し、そうでなく `*` で始まる行（コメントの本文・`*/`）でもない行に当たったら `-1`（JSDoc でない）にした（JSDoc のコメントも更新）。RES 2章 検査2・5章の記述も、この動きに合わせて書き換えた。スクラッチの一時コピー（`js/`・`PROJECT_ARCHITECTURE.md`・`tools/check.mjs`）で確かめ、コピーは削除した: JSDoc 無しの `/** f */ function f(){}` + `let z = 1; /* note\n */` + `export const y` → `JSDoc` 違反。`foo(); /** x */` の直後の `export const`（上に `/**` あり）→ `JSDoc` 違反。本文に `js/*` を含む正しい JSDoc の `export const`・1行 JSDoc の `export const` → 出ない。今の `js/` の JSDoc の行は今までどおり（違反なし）。
    *   直した後、`node --check tools/check.mjs` 通過。同じ一時コピーで上の項目を確かめ直し、リポジトリの最上位で `node tools/check.mjs` は `OK`（終了コード 0）。

### タスク7（最終・固定）: 憲法 1章の検査コマンドの書き換えと、開発資料 3章への1行の追加
*   **作業内容** :
    *   `PROJECT_CONSTITUTION.md` 1章の「検査コマンド」の行を `node tools/check.mjs`（`OK` と出れば違反なし。検査の中身と表はスクリプトの先頭のコメント）に書き換えた。ほかの行は変えていない。
    *   `PROJECT_ARCHITECTURE.md` 3章の最後に `*   機械的な決まりの検査は \`tools/check.mjs\`（表は先頭）。` を1行足した。ほかの行は変えていない。『開発資料の更新予定』に追記されたものはなかった。
    *   書き換え後、リポジトリの最上位で `node tools/check.mjs` は `OK`（終了コード 0）。開発資料の本文（`## 1.` 以降、改行を除くコードポイント数）は約 3,937 字（上限 5000）。

### 通しの監査の指摘の直し
*   `tools/check.mjs` だけを直した（`js/`・憲法・開発資料は不変）。
    *   `checkSource` の戻り値を `Violation[]` に絞り、JSDoc の `@returns` と `main` の呼び出し（`.violations` を外した）を合わせた。タスク2の欄の文にも、絞ったことを書き添えた。
    *   `IMPORT_STATEMENT`・`REEXPORT_STATEMENT` の JSDoc に `@type {RegExp}` を足した（コメントだけ）。
    *   `DOC_BODY_HEADING` を文字列 `'## 1.'`（JSDoc は `@type {string}`）にし、`checkDoc` の見出しの探し方を `lines.findIndex((l) => l.startsWith(DOC_BODY_HEADING))`、違反の中身を `` `${DOC_BODY_HEADING} の見出しがない` `` にした（判定と出力は同じ）。`splitDocItems` の JSDoc の「に当たる」も「で始まる」に合わせ、RES 2章の表の値も文字列の形に書き換えた。
*   確かめ: `node --check tools/check.mjs` 通過。最上位で `node tools/check.mjs` は `OK`（終了コード 0）。スクラッチの一時コピーで、`## 1.` の見出しの無い `PROJECT_ARCHITECTURE_test.md` は `資料の大きさ ## 1. の見出しがない` の行が出た。JSDoc の無い export、層違反の import（`js/rules/` から `oz`）、持ち主の外の `Math.random` も従来どおり出た。コピーは消した。
*   diff 監査の指摘（`DOC_BODY_HEADING` の文字列化）の確かめ: `node --check tools/check.mjs` 通過。最上位で `node tools/check.mjs` は `OK`（終了コード 0）。スクラッチの一時コピー（`js/`・`PROJECT_ARCHITECTURE.md`・`tools/check.mjs`）で、`## 1.` の見出しの無い `PROJECT_ARCHITECTURE_test.md` は `PROJECT_ARCHITECTURE_test.md:1 資料の大きさ ## 1. の見出しがない` が出た。本文を 6,007 字にすると `## 1.` の行（3行目）に `資料の大きさ 本文 6007 字（上限 5000）` が出た。コピーは消した。

## 5. 懸念事項・要確認ポイント
* **1章の「import:」の読み方**: `js/main.js` と `js/scenes/`・`js/ui/` の行は「import: …」と行き先だけを並べ、自分のフォルダの中を書いていない。一方で `js/scenes/` → `js/scenes/` の中（30 件）、`js/ui/virtualPadView.js` → `js/ui/virtualPadConfig.js` の import が今ある。フォルダの層では自分のフォルダの中は常に許すと読み、表の `allow` に自分のフォルダを足した。`js/main.js` はファイル1つの層なので足すものはない。`js/audio/` は「何も import しない」と明記されているので、自分のフォルダの中も許さない（今は `soundConfig.js` の1ファイルで import も無い）。
* **`js/view/` の例外の行き先**: 1章は `spriteView.js`・`troopBakes.js` を例外として挙げ、行き先は「2章を参照」としている。2章のとおり `spriteView.js` → `assets/sprites/`、`troopBakes.js` → `oz` と読んだ。`troopBakes.js` が `oz` から `CanvasCache` 以外の名前を import しても、検査3では止まらない（`Sound`・`Storage`・`Engine.addButton` は検査4で止まる。`Engine` そのものは止まらない）。
* **`js/anim/` の例外**: 1章の `js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js` は、`js/anim/` のどのファイルからも import してよいと読んだ（今 import しているのは `enemyAttacks.js`・`enemyBody.js`・`troopRoster.js`）。
* **検査の重なり**: `assets/sprites/` の import は、検査3（層の向き）と検査4（持ち主）の両方で違反になることがある。どちらも本当の違反なので、二重に出すままにした。
* **検査2の「直前」**: 空行を挟まない（直前の行が `/** … */` の終わり）に決めた。今のコードはすべてこの形だった。
* **検査2の名前の一覧と再公開**: REQ が対象外にしているのは `export {};` のように名前を外に出さないものだけで、`from` の無い名前の一覧 `export { a, b as c };` と `export default <式>;`（宣言の形でない default）は「名前を外に出す export」に入ると読み、対象にした。どちらも REQ の文言どおり、その export の文の始まりの行の直前だけを見る（各名前・識別子の宣言は辿らない。発注者の判断で簡素化した）。`export … from '…'`・`export * from …` は再公開なので対象にせず、JSDoc は元のファイルの宣言で見る。`export {};` は対象にしない。今のコードに名前の一覧・再公開・`export default` は無く、`export {};` が1つ（`js/rules/planningResults.js`）ある。
* **検査2で責務定義を JSDoc と数えない**: 「直前のコメントがファイル先頭の責務定義なら違反」は REQ に書かれていない、決めた読み方である（責務定義はファイルの責務で、すぐ後の `export` の説明ではないため）。今のコードで該当するファイルは0件。
* **検査4で文字列の中も見ない**: REQ はコメントの中を見ないことを求めている。表示の文字や説明の文字列に `Storage`・`Sound` などの語が入っても誤って拾わないよう、文字列・テンプレートの文字の部分・正規表現の字面の中も見ないことにした（`assets/sprites/` だけは import の文字列で判定する）。そのため `window['location']` のような、文字列で名前を書く使い方は拾わない。
* **`location` の拾い方**: 識別子の境目だけで探すので、`window.location` は拾い、ゲームのデータに `location` という名前のプロパティを作った場合も拾う（今のコードには無い）。そうなったときは、名前を変えるか例外の一覧に置くかを別に決める。
* **動的な `import('…')`**: REQ の範囲（実行時の静的な import の文）に合わせ、実行される動的な import は見ない（今のコードには無い。`import('…')` はすべて JSDoc の型の参照）。
* **2章から足した項目**: なし。
* **項目の分け方（段落の直後の字下げ行）**: 字下げのない段落の行の直後に字下げした行が来ると、字下げした行は新しい項目になる（段落の行は「それだけで1項目」なので続きにならない）。2章の記述の字面どおりなので直していない。続きとして数えたいときは、2章の分け方と `splitDocItems` を合わせて直す。今の `PROJECT_ARCHITECTURE.md` にこの形はない。
* **検査2のコメントの始まり**: JSDoc の始まりは、上へ辿って最初の「前の空白を除いて `/*` で始まる行」とした。コードの後ろに書かれたコメント（`foo(); /** … */`）の直後の `export` は、その行が `/*` でも `*` でも始まらず辿りが止まるので JSDoc と数えない（その上に `/**` があっても数えない。今のコードに無い）。
