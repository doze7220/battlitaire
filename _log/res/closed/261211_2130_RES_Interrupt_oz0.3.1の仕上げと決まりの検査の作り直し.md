# RES: 作業計画・作業レポート Interrupt : oz/ 0.3.1 の仕上げと決まりの検査の作り直し
* 参照元REQ: `./_log/req/261211_2130_Interrupt_oz0.3.1の仕上げと決まりの検査の作り直し.md`

## 1. 作業目的
発注者が `oz/` を 0.3.1 に置き換えた（`oz/VERSION` は `0.3.1`）。0.3.1 で `oz/` に入ったエンジンの資料の入口 `oz/README.md` と決まりの検査のスクリプト `oz/tools/` に合わせて、`oz/README.md` 10-3 の Claude Code の順（憲法に貼った文面の差し替えと1章の検査コマンド、`CLAUDE.md`・`README.md`・開発資料の直し、検査を `oz/tools/` を呼ぶ小さい `tools/check.mjs` にすること）を行う。

今の `tools/check.mjs`（826 行。検査の処理を自分で持つ）を、このゲームの決まりの表 `RULES` だけを持ち `oz/tools/checkGame.mjs` に渡す形に作り直す。作り直した検査で出る既存の `js/` の違反のうち、ゲームの動きを変えずに直せるもの（責務定義の書き方 7 ファイル・ドキュメントコメントの抜け 7 か所。どれもコメントだけ）を直す。`js/scenes/dateSeed.js` の `new Date()`（標準の決まり「時間の取得」）は、エンジンに今日の日付を読む口が無いので直さず、この1件を残して完了とする（連絡票は出してある）。ゲームの動き（`js/` の処理）・`index.html`・`assets/`・`tools/makeSounds.mjs`・`.claude/settings.json`・`oz/` の中は変えない。

着手の前提の確認（計画立案時）: 要件4の表で今の `js/` を試しに検査した（`oz/tools/checkGame.mjs` の `withStandardRules` と `oz/tools/checkRunner.mjs` の `collectFiles`・`checkFiles` を、スクラッチの場所のスクリプトから呼んだ。リポジトリのファイルは変えていない）。対象 283 ファイル、違反は REQ の要件5と同じ 15 件（責務定義 7・ドキュメントコメント 7・時間の取得 1）で、ほかの違反は無かった。今の開発資料は本文 4,940 字（改行を除く）で、開発資料の違反は無い。

## 2. アーキテクチャ設計
### 要件1: 憲法（`PROJECT_CONSTITUTION.md`）を新しい文面にする
*   **差し替える範囲**: 3章の末尾の、前に貼った文面 11 項（`*   **前置き（エンジンとゲーム側）:**` の行から `*   **グローバル汚染の禁止:**` の行まで。今の 33〜43 行）。
*   **差し替える文面**: `oz/README.md` 5-2 の囲み（` ````markdown ` と ` ```` ` の間）の中の 14 行（今の `oz/README.md` 114〜127 行。`*   **前置き（エンジンとゲーム側）:**` から `*   **決まりの検査:**` まで）を、1字も変えずにそのまま写す。囲みの記号と囲みの外の文は写さない。
*   **確かめ方**（Git Bash。ゲームのルートで。出力が `SAME` なら1字も違わない）:
    `diff <(sed -n '/^````markdown$/,/^````$/p' oz/README.md | sed '1d;$d' | tr -d '\r') <(sed -n '/^\*   \*\*前置き（エンジンとゲーム側）:\*\*/,/^\*   \*\*決まりの検査:\*\*/p' PROJECT_CONSTITUTION.md | tr -d '\r') && echo SAME`
*   **ほかの項との重なり・食い違い（5-1）**: 計画立案時に3章のほかの項（フレームワーク・ビルドツールの禁止、ルールと画面の分離、調整値の一元化、乱数の受け渡し、先回り実装の禁止、勝手な外部ライブラリの導入禁止、責務定義の義務付け、ドキュメントコメントの義務付け、決まりと手順はソースに書く、責務の持ち主を守る）と新しい文面を照らした。重なり・食い違いは見つからなかった（「ルールと画面の分離」の「ルール層は、エンジン（`oz`）も…import してはならない。Canvas・DOM・音にも触れない」は、新しい「入口の一本化」「音と保存はエンジンを使う」と向きが同じで矛盾しない。責務定義・ドキュメントコメントの項は、貼る文面に入っていない（5-1 のとおりゲームの憲法で決める））。このため、ほかの項は直さない予定。実行時に改めて照らし、直す所があればほかの項の側を直し、どこをなぜ直したかを4章に書く。
*   **1章の検査コマンド（7-4）**: 9 行目の検査コマンドの行の括弧の中を変え、行を次にする（今の「`OK` と出れば違反なし。検査の中身と表はスクリプトの先頭のコメント」は消す）。1章のほかの行（実行環境・検証コマンドなど）は変えない。

```markdown
*   **検査コマンド:** `node tools/check.mjs`（ゲームのルートで実行する。合格なら終了コード 0）
```
*   新しい文面の「時間の受け渡し」は `new Date()`（引数なし）を挙げる。`js/scenes/dateSeed.js` の `todaySeed` は、日付の種のために `new Date()` を使っていて、検査で違反になる（要件5で直さない。5章の懸念事項）。憲法の文面は変えない。

### 要件2: `CLAUDE.md`・`README.md` を直す
*   **`CLAUDE.md`**: 最初の段落の「エンジンの使い方は `oz/ENGINE_API.md` と分冊の `oz/ENGINE_API_UI.md`（UI 部品）だけを見る（3D の層は使わないので `oz/ENGINE_API_THREE.md` は読まない）。」の文を、次にする。段落のほかの文と、ほかの段落（DIR/REQ/RES の案内・セッションの種類とスキルの案内）は変えない。
    *   「エンジンの資料の入口は `oz/README.md` である。エンジンの使い方を知るには、`oz/README.md` から読み始め、`oz/ENGINE_API.md` と分冊の `oz/ENGINE_API_UI.md`（UI 部品）だけを見る（3D の層は使わないので `oz/ENGINE_API_THREE.md` は読まない）。」
*   **`README.md`**: 箇条書きの2つ目の「エンジンの使い方は `oz/ENGINE_API.md` と分冊の `oz/ENGINE_API_UI.md`（UI 部品）だけを見ます（3D の層は使いません）。」の文を、次にする。ほかの文・節（同梱しているもの・開発の進め方）は変えない。
    *   「エンジンの資料の入口は `oz/README.md` です。エンジンの使い方は、`oz/README.md` から読み始め、`oz/ENGINE_API.md` と分冊の `oz/ENGINE_API_UI.md`（UI 部品）だけを見ます（3D の層は使いません）。」
*   `README.md` は改行が CRLF のファイルである。今の改行のまま直す。

### 要件3: 開発資料（`PROJECT_ARCHITECTURE.md`）を直す
*   最後の固定タスク（タスク7）で反映する。反映する本文は、下の『開発資料の更新予定』にそのまま書いた（計画立案時に `oz/tools/checkDocs.mjs` の `checkArchitectureDoc` で測り、本文 4,982 字・最も長い項目 242 字で、上限 5,000 字・300 字の違反は無い）。
*   書き足すもの: 1章 `oz/` の行（`README.md` から `tools/` までの 10 個と、`tools/` は決まりの検査の共通の部分とエンジンの標準の決まり）、1章 `tools/` の行（`makeSounds.mjs`・`check.mjs`（import は `oz/tools/` と `node:*` だけ）・`js/` は `oz/tools/` を import しない）、3章「ゲームの REQ で参照してよいエンジンの資料」（冒頭の注記から移す）、3章「決まりの検査」（表は `tools/check.mjs`、検査の処理と標準の決まりは `oz/tools/`）、3章「パス」（下の縮め方の 3 の約束）。1章の import map は `index.html` の行のまま（`oz` と `assets/` の2つ。`oz/three`・`three` の行は書かない）。
*   **縮め方**（事実は減らさない。言い回しと、パスの書き方の約束で縮める）:
    1.  **2章の「（ほかで書かない）」5か所を外す**（保存・ステージの加算の項の `release.js`・ジョーカー・英雄・人数の表示）。憲法3章「責務の持ち主を守る」が、2章に挙げたすべての概念について「持ち主のファイルの外で書かない」と決めていて、同じ事実の重複であるため。
    2.  **2章の「を呼ぶのは」「を import するのは」「を使うのは」を「は」「の import は」にする**（プレイ用の乱数・保存・音・スプライト）。2章は見出しのとおり「概念: 持ち主」の並びなので、意味は変わらない。
    3.  **フォルダを書かない `.js` のファイル名の約束を3章に書き、広げて使う**: 「フォルダを書かない `.js` のファイル名は、同じ項目で前にあるいちばん近い `js/` からのパスと同じフォルダ（フォルダならその中）。無ければ `js/rules/`」。今の資料もすでに同じ項目の2つ目からフォルダを省いている（`suspendStore.js`・`enemyBattle.js`・`debugRules.js` など）ので、その約束を書き出し、2章・3章の `js/rules/` で始まる最初のパス（`config.js`・`battle.js`・`stageBonus.js`・`enemyTurn.js`・`enemyStone.js`・`card.js`・`heroes.js`・`enemyCharm.js`・`actPlace.js`・`upgradeOffer.js`・`debugControls.js`・`enemyHeads.js`、3章の書き足す手順の `config.js`）と、同じ項目で2つ目以降の同じフォルダのパス（`enemyStrike.js`・`enemyRage.js`・`release.js`・`joker.js`・`jokerDeck.js`・`heroAfter.js`・`enemyBeguile.js`・`actLineup.js`・`enemyRaise.js`・`bestScores.js`・`heroRecord.js`・2章「スプライト」の `troopBakes.js`・3章の `upgradeEffects.js` から `suspendData.js`・`intentCards.js`）のフォルダを省く。
        *   **約束の範囲**: 約束は `.js` のファイル名だけに当てる。フォルダ（`src/`・`sprites/`・`behaviors/` など）と `.js` 以外のファイル（`README.md`・`index.html`・`check.mjs` など）は約束の外で、今の資料と同じ書き方のまま（1章の `oz/`・`assets/`・`tools/` の行の並びに入れ子の意味は無い）。
        *   **約束に当たると読み違える所はフォルダを書く**: 1章 `oz/` の行の `index.js` は、前に `js/` からのパスが無く `js/rules/index.js` と読めてしまうので、`oz/index.js` と書く。ほかのフォルダを書かない `.js` のファイル名は、計画立案時にすべて `git ls-files` の置き場と照らし、約束どおりに読めることを確かめた（例: 1章 `js/anim/` の行の `bodyPoints.js` は前の `js/view/campSlots.js` と同じ `js/view/`、2章「スプライト」の `troopBakes.js` は前の `js/view/spriteView.js` と同じ `js/view/`、2章の `layout.js`・`*Layout.js` は前の `js/view/` の中、3章の書き足す手順の `intentCards.js` は前の `js/view/spriteView.js` と同じ `js/view/`、`config.js`・`battle.js` などは前に `js/` からのパスが無いので `js/rules/`）。
        *   **並び**: 1章 `oz/` の行は、ファイルとフォルダを並べた後に「扱いは `PROJECT_CONSTITUTION.md` 3章。」を置く。`assets/` の行は今の並び（`icon/` の後に `images/`）のまま。`tools/` の行は `makeSounds.mjs`・`check.mjs` の順。
        *   1章 `js/view/` の行の例外は「2章の「スプライト」」と書く（そこに `spriteView.js`・`troopBakes.js` と許す先がある）。1章の「import は `js/rules/` の中だけ」などの自分のフォルダは「中」と書く。
    4.  **細かい言い回し**: 保存の「中断データの形は…、ベストの形は…、英雄の記録の形・読み方・書き換えは…」を「形は、中断データが…、ベストが…、英雄の記録（読み方・書き換えも）が…」に。ステージの加算の項は3つの持ち主を「、」でつないで1文に。ジョーカーの「山札に入れる・山札へ戻る抽選・山札の残りの枚数」を「山札に入れる・戻る抽選・残りの枚数」に。ユニットの絵の「敵の側で左右反転して描くのは…の3か所だけ」を「敵の側の左右反転は…だけ」に（挙げた3つの関数は残す）。`assets/` の「`bgm/`（BGM。`sounds/`・`bgm/` の mp3 は発注者が用意）」を「`bgm/`（BGM）（この2つの mp3 は発注者が用意）」に。3章の「ソースに置き場のない約束: 識別子と画面の名前の対応は、」を「識別子と画面の名前の対応:」に（3章の見出しの説明に「ソースに置き場のない約束」が入っているため）。
    5.  **冒頭の注記（14 行目の段落）を3章へ移す**: 本文の前の「ゲームの REQ で参照してよいエンジンの資料は…」の段落と、その後の空行を消し、3章に「ゲームの REQ で参照してよいエンジンの資料: `oz/README.md`・`oz/ENGINE_API.md`・`oz/ENGINE_API_UI.md`（3D の層は使わない）。中身は本資料に書き写さない。」を置く（理由の「二重管理になり、食い違うため」は、冒頭の記載方針「重複させない」と同じなので書かない）。
*   消さない事実（縮めた後も残る）: 層の地図の各行の import してよい向きと例外（`js/view/` の2ファイル・`js/anim/` の3ファイル・JSDoc の型の参照だけ）、2章のすべての概念と持ち主のファイル・関数名、3章の責務定義を並べるコマンド・書き足す手順の8ファイル・シーンを足すときの決まり・識別子と画面の名前の対応。

### 要件4: `tools/check.mjs` を、`oz/tools/` を呼ぶ表だけのファイルに作り直す
*   **形**（`oz/README.md` 7-1 の最小の形）: ファイルの中身を全部書き直す。`import { defineRules, runGameCheckIfDirect } from '../oz/tools/checkGame.mjs';`（import はこの1行だけ。`checkGameFiles` と `checkFiles` の export は置かない。自動テストを置かないため）。表 `RULES` を `defineRules({ … })` で作って `export const RULES` にし、ファイルの最後の行で `runGameCheckIfDirect(import.meta.url, RULES);` を呼ぶ。今の自前の処理（`RULE_NAMES`・`LAYERS`・`OWNERS`・`EXCEPTIONS`・`maskSource`・`checkHead`・`checkJsdoc`・`checkImports`・`checkDoc`・`main` など）は1つも残さない。
*   **先頭のコメント**:
    *   1つ目のブロック（責務定義。`/**` だけの行で始め、中身は3行以内、`*/` だけの行で閉じる）: このゲームの決まりの表 `RULES` を持ち、`oz/tools/` の検査に渡す入口（`node tools/check.mjs` で実行する開発用のスクリプト）。検査の処理とエンジンの標準の決まりは `oz/tools/` に任せ、ここには表だけを書く。ゲームの実行時には読まない（`index.html`・`js/` から import しない）。
    *   2つ目のブロック（`/*` で始める普通のコメント。責務定義の直後）に次の3つを書く。
        1.  **表と開発資料**: `DEPENDENCIES` は開発資料 `PROJECT_ARCHITECTURE.md` の1章「層の地図」、`FORBIDDEN_TOKENS` と `DEPENDENCIES` の `assets/sprites/**` の行は2章「責務の持ち主」と同じ中身である。表を変えるときは開発資料の1章・2章も合わせて直し、開発資料を変えるときは表も合わせて直す。
        2.  **表を変えるときの書き足す手順**（`oz/README.md` 7-2 の最後の箇条書きを参考にする）: `js/` の下にフォルダ（層）を足したら `DEPENDENCIES` に行を足し（最後の `js/**` の行より前。ファイルを限った行はそのフォルダの行より前。上から最初に合った行が使われる）、`HEAD`・`DOC_COMMENTS` の範囲に入っているかを見直す。層の import してよい向きを変えたら、その行の `allow` を直す。責務の持ち主（2章の、語で探せる概念）を足したら `FORBIDDEN_TOKENS` に行を足す（`rule` は `責務の持ち主`、`scope` は `['js/**']`、`allowedIn` は持ち主のファイル、`patterns` は語の前後に `(?<![\w$])` と `(?![\w$])` を付けた `g` 付きの式、`message` は持ち主が分かる短い文。標準の決まりと同じ語（`localStorage`・`AudioContext` など）の行は書かない（二重に出る））。import で守る持ち主（`assets/sprites/` など）は `DEPENDENCIES` の `allow` で守る（持ち主の行だけが許す）。`index.html` の import map を変えたら `IMPORT_MAP` を同じ置き換えに直す。`js/` の外に検査するソースのフォルダを足したら `SOURCE_ROOTS`・`GAME_SCOPE`・`HEAD`・`DOC_COMMENTS` を見直し、`.js`・`.mjs` 以外の拡張子のソースを置くなら `SOURCE_EXTENSIONS` を直す。開発資料の大きさの目安を変えたら `DOC_FILES` を直す（開発資料の冒頭の記載方針と合わせる）。
        3.  **表で書けない決まり**（開発資料と憲法の文面で守る）: (1) 層の地図に無い場所のファイルは、最後の `js/**` の行で import をしているものだけが違反になり、import をしていないファイルは見逃す。(2) 数値・文字列などの定数（例 `export const X = 3;`）と、名前の一覧の `export { a, b };`・`export default 式;` には、ドキュメントコメントを求めない（`oz/tools/checkSource.mjs` の `checkDocComments` の「対象にしないもの」。憲法3章「ドキュメントコメントの義務付け」で守る）。
*   **表 `RULES` の中身**（この順に書く。各項目の意味は `oz/tools/checkRunner.mjs` の型 `Rules`。`RULES` の直前に JSDoc（「このゲームの決まりの表（凍結）。項目の意味は oz/tools/checkRunner.mjs の型 Rules」））:
    *   `SOURCE_ROOTS: ['js']`、`SOURCE_EXTENSIONS: ['.js', '.mjs']`、`GAME_SCOPE: ['js/**']`、`HTML_FILES: ['index.html']`。
    *   `IMPORT_MAP: { 'oz': 'oz/index.js', 'assets/': 'assets/' }`。
    *   `DEPENDENCIES`（`{ from, allow }` の配列。この順）:
        1. `{ from: 'js/main.js', allow: ['oz/index.js', 'js/scenes/**', 'js/rules/**', 'js/audio/**'] }`
        2. `{ from: 'js/rules/**', allow: ['js/rules/**'] }`
        3. `{ from: 'js/scenes/**', allow: ['js/scenes/**', 'oz/index.js', 'js/rules/**', 'js/view/**', 'js/anim/**', 'js/audio/**'] }`
        4. `{ from: 'js/looks/**', allow: ['js/looks/**'] }`
        5. `{ from: 'js/view/spriteView.js', allow: ['js/view/**', 'js/looks/**', 'assets/sprites/**'] }`
        6. `{ from: 'js/view/troopBakes.js', allow: ['js/view/**', 'js/looks/**', 'oz/index.js'] }`
        7. `{ from: 'js/view/**', allow: ['js/view/**', 'js/looks/**'] }`
        8. `{ from: 'js/anim/**', allow: ['js/anim/**', 'js/looks/**', 'js/view/campSlots.js', 'js/view/bodyPoints.js', 'js/view/figureScale.js'] }`
        9. `{ from: 'js/audio/**', allow: [] }`
        10. `{ from: 'js/ui/**', allow: ['js/ui/**', 'oz/index.js'] }`
        11. `{ from: 'js/**', allow: [] }`（層の地図に無い場所のファイルの import を違反にする）
    *   `FORBIDDEN_TOKENS`（`{ rule, scope, allowedIn, patterns, message }` の配列。`rule` はすべて `'責務の持ち主'`、`scope` はすべて `['js/**']`。式は今の `OWNERS` の `pattern` と同じ。この順）:
        1. `allowedIn: ['js/scenes/playRng.js']`、`patterns: [/(?<![\w$])Math\s*\.\s*random(?![\w$])/g]`、`message: 'Math.random を呼ぶのは js/scenes/playRng.js だけです'`
        2. `allowedIn: ['js/scenes/dateSeed.js']`、`patterns: [/(?<![\w$.])Date(?![\w$])/g]`、`message: '端末の日付（Date）を読むのは js/scenes/dateSeed.js だけです'`
        3. `allowedIn: ['js/main.js']`、`patterns: [/(?<![\w$])location(?![\w$])/g, /(?<![\w$])URLSearchParams(?![\w$])/g]`、`message: 'URL を読むのは js/main.js だけです'`
        4. `allowedIn: ['js/main.js', 'js/scenes/settingsStore.js', 'js/scenes/suspendStore.js', 'js/scenes/bestStore.js', 'js/scenes/heroStore.js']`、`patterns: [/(?<![\w$])Storage(?![\w$])/g]`、`message: 'Storage を呼ぶのは js/main.js と js/scenes/ の settingsStore.js・suspendStore.js・bestStore.js・heroStore.js だけです'`
        5. `allowedIn: ['js/scenes/soundCues.js', 'js/scenes/bgmCues.js']`、`patterns: [/(?<![\w$])Sound(?![\w$])/g]`、`message: 'Sound を呼ぶのは js/scenes/soundCues.js・bgmCues.js だけです'`
        6. `allowedIn: ['js/view/troopBakes.js']`、`patterns: [/(?<![\w$])CanvasCache(?![\w$])/g]`、`message: 'CanvasCache を使うのは js/view/troopBakes.js だけです'`
        7. `allowedIn: []`、`patterns: [/(?<![\w$])Engine\s*\.\s*addButton(?![\w$])/g]`、`message: 'Engine.addButton は使いません（当たり判定は js/view/ の hitTest など）'`
    *   `HEAD: { scope: ['js/**', '*.html'], marker: '', maxLines: 3 }`（このゲームの責務定義には決まった印を求めないので `marker` は空文字。`index.html` も見る）。
    *   `DOC_COMMENTS: { scope: ['js/**'], consts: ['js/**'] }`。
    *   `DOC_FILES: { pattern: /^PROJECT_ARCHITECTURE(_.+)?\.md$/, maxChars: 5000, maxItemChars: 300, bodyStart: /^## 1\./ }`。
    *   書かない項目: `SKIP_PATHS`・`HTML_FORBIDDEN_REFS`・`DENIED_IMPORTS`・`NAMES`・`SAMPLE_MARKERS`・`REEXPORT_ONLY`・`TEST_PLACEMENT`。例外の一覧（今の `EXCEPTIONS` は空）は移さない（新しい表に例外の口は無い）。
*   **今の決まりから新しい表への対応**（漏れの確かめ用）:
    *   今の `LAYERS` 8 行・`LAYER_FILE_EXTRAS` 2 行 → `DEPENDENCIES` の 1〜10（`oz` は `oz/index.js`、`/` で終わる項目は `/**`）。今の「層の地図にない場所」→ 11 の行（import をしていないファイルは見逃す。表で書けない決まり (1)）。
    *   今の `IMPORT_MAP_NAMES` → `IMPORT_MAP`。今の「import map にない名前」→ `oz/tools/checkDeps.mjs` の「解決できません」の違反（同じく importの向き）。
    *   今の `OWNERS` の語 8 行 → `FORBIDDEN_TOKENS` の 1〜7（`location`・`URLSearchParams` は1行にまとめる）。今の `OWNERS` の import の行（`assets/sprites/` は `js/view/spriteView.js` だけ）→ `DEPENDENCIES` の 5 の行（ほかの行は `assets/sprites/**` を許さない。決まりの名前は「importの向き」になる）。
    *   今の責務定義の検査（先頭が `/**`・中身 3 行以内）→ `HEAD`（1行目が `/**` だけか1行で閉じる形を求めるので、より厳しい。要件5）。
    *   今の JSDoc の検査（`export` の直前）→ `DOC_COMMENTS`（外に出さない関数・クラス・メソッド・データ構造の定数にも求めるので広い。外に出す数値・文字列の定数などには求めない。表で書けない決まり (2)）。
    *   今の資料の大きさ・項目の長さ → `DOC_FILES`（上限は同じ）。
*   **出力**: 合格なら `check: OK（N ファイル）`、違反は `パス:行 決まりの名前: 中身`（終了コード 1）。決まりの名前は「責務定義」「ドキュメントコメント」「importの向き」「責務の持ち主」「時間の取得」「開発資料の大きさ」「開発資料の項目の長さ」など（今の「JSDoc」「資料の大きさ」から変わる。そのままでよい）。
*   **作り直した直後の出力**（計画立案時の試しの検査の結果。この 15 行。順は `oz/tools/` が並べる）:
    *   `js/anim/charmShow.js:24`・`js/anim/deckPeek.js:13`・`js/anim/enemyIdle.js:56`・`js/anim/markCallShow.js:20`・`js/anim/siegeArrival.js:20`・`js/anim/totalFlash.js:53` の「ドキュメントコメント: メソッド constructor の直前に…」
    *   `js/rules/bagOrder.js:1`・`heroAfter.js:1`・`heroes.js:1`・`joker.js:1`・`jokerDeck.js:1`・`stageOrder.js:1`・`starDraw.js:1` の「責務定義: 1行目が `/**` で始まる責務定義の JSDoc ではありません」
    *   `js/scenes/dateSeed.js:20 時間の取得: 時間を自分で取得できません（経過時間は引数で受け取ります）: new Date()`
    *   `js/view/cardView.js:54 ドキュメントコメント: const EMPTY_DASH の直前に…`

### 要件5: 作り直した検査で出る違反を直す
*   **責務定義の書き方（7 ファイル。コメントだけ）**: `js/rules/bagOrder.js`・`heroAfter.js`・`heroes.js`・`joker.js`・`jokerDeck.js`・`stageOrder.js`・`starDraw.js` の1行目 `/** 本文…` を、`/**` だけの行と ` * 本文…` の行に分ける。今の2行目以降の ` * …` の行はそのまま。最後の行が ` * 本文… */` で閉じているファイル（`bagOrder.js`・`heroAfter.js`・`stageOrder.js`・`starDraw.js`）は、本文の行の末尾の ` */` を外して、次に ` */` だけの行を置く（ほかのファイルの書き方とそろえる）。中身の行は今と同じ数（2〜3 行。3 行以内）で、文は1字も変えない。
*   **ドキュメントコメントの抜け（7 か所。足すだけ）**:
    *   コンストラクタ（どれも引数なし。2字下げの `constructor() {` の直前に、同じ字下げの1行の `/** … */` を足す。作る状態の初めの値を、本体のフィールドのコメントに合わせて短く書く）: `js/anim/charmShow.js` の `CharmShow`（例「時計を 0 にし、記録を持たず、止まった状態で作る。」）・`js/anim/deckPeek.js` の `DeckPeek`（例「どの山札も持ち上がっていない状態で作る。」）・`js/anim/enemyIdle.js` の `EnemyIdle`（例「時計を 0 にし、伸び縮みを書いた群れが無い状態で作る。」）・`js/anim/markCallShow.js` の `MarkCallShow`（例「印を出していない状態で作る。」）・`js/anim/siegeArrival.js` の `SiegeArrival`（例「現れる動きが動いていない状態で作る。」）・`js/anim/totalFlash.js` の `TotalFlash`（例「光らせる札が無い状態で作る。」）。
    *   定数: `js/view/cardView.js` の `const EMPTY_DASH = [6, 5];` の直前に `/** 空の列の枠の破線の形（線と間の長さ。drawEmptySlot が ctx.setLineDash に渡す）。 */` を足す。前後のほかの定数（文字列・数値）には足さない（検査の対象でなく、REQ の範囲の外）。
*   **直さないもの**: `js/scenes/dateSeed.js` の `todaySeed` の `new Date()`（標準の決まり「時間の取得」。エンジンに今日の日付を読む口が無い。連絡票は出してある）。別の書き方で `Date` を作る・別名で呼ぶ・表の範囲を変える、などの検査を通すための書き換えもしない。
*   着手時に、上に無い標準の決まりの違反が出たら、ゲームの動きを変えずに直せるものだけ直す。動きが変わるもの・エンジンに口が無いものは直さず、作業を止めて5章に書く。

### 要件6: 変えないこと
*   ゲームの動き（`js/` の処理）、`index.html`、`assets/`、`tools/makeSounds.mjs`、`.claude/settings.json`、`oz/` の中（`oz/tools/` を含む）。`js/` の変更はコメントだけ。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./tools/`（決まりの検査の入口）、`./js/rules/`・`./js/anim/`・`./js/view/`（コメントだけ）、ルートの資料（`PROJECT_CONSTITUTION.md`・`CLAUDE.md`・`README.md`・`PROJECT_ARCHITECTURE.md`）
*   **関連する論理クラス・モジュール**:
    *   `tools/check.mjs`（作り直し）: このゲームの決まりの表 `RULES` を持ち、`oz/tools/checkGame.mjs` の `runGameCheckIfDirect` に渡す。
    *   `oz/tools/checkGame.mjs`（読むだけ）: `defineRules`・`runGameCheckIfDirect`、標準の決まり（`withStandardRules`）。`oz/tools/checkRunner.mjs`（読むだけ）: 表の型 `Rules`・ファイルの集め方・出力。`oz/tools/checkSource.mjs`・`checkDeps.mjs`・`checkTokens.mjs`・`checkDocs.mjs`（読むだけ）: 各検査。
    *   `js/rules/bagOrder.js`・`heroAfter.js`・`heroes.js`・`joker.js`・`jokerDeck.js`・`stageOrder.js`・`starDraw.js`（責務定義の書き方だけ）。
    *   `js/anim/charmShow.js`・`deckPeek.js`・`enemyIdle.js`・`markCallShow.js`・`siegeArrival.js`・`totalFlash.js`（`constructor` の JSDoc だけ）、`js/view/cardView.js`（`EMPTY_DASH` の JSDoc だけ）。
    *   読むだけ: `js/scenes/dateSeed.js`、`index.html`（import map と先頭のコメント）。

### 参照する責務
*   `PROJECT_ARCHITECTURE.md` 1章（今）: `index.html` はページ（import map（`oz` → `./oz/index.js`・`assets/` → `./assets/`）・canvas・`js/main.js` の読み込み・CSS）。`oz/` はエンジン（憲法3章のとおり扱う）。`js/main.js` の import は `oz`・`js/scenes/`・`js/rules/`・`js/audio/`。`js/rules/` の import は中だけ。`js/scenes/` の import は `oz`・`js/rules/`・`js/view/`・`js/anim/`・`js/audio/`。`js/looks/` の import は中だけ。`js/view/` の import は中と `js/looks/` だけ（例外 `spriteView.js`・`troopBakes.js`）。`js/anim/` の import は中と `js/looks/` だけ（例外 `js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js`）。`js/audio/` は何も import しない。`js/ui/` の import は `oz`。`tools/` は開発用のスクリプト（実行時に読まない）。
*   `PROJECT_ARCHITECTURE.md` 2章（今。表の `FORBIDDEN_TOKENS` に当たるもの）: `Math.random` は `js/scenes/playRng.js`。端末の日付は `js/scenes/dateSeed.js` の `todaySeed`。URL は `js/main.js`。`Storage` は `js/main.js` と `js/scenes/settingsStore.js`・`suspendStore.js`・`bestStore.js`・`heroStore.js`。`Sound` は `js/scenes/soundCues.js`・`bgmCues.js`。`assets/sprites/` の import は `js/view/spriteView.js`。`CanvasCache` は `js/view/troopBakes.js`。`Engine.addButton` は使わない。
*   `PROJECT_ARCHITECTURE.md` 3章（今）: 機械的な決まりの検査は `tools/check.mjs`（表は先頭）。
*   `tools/check.mjs`（今）: `js/` のソースと開発資料が、機械的に判定できる決まり（責務定義・JSDoc・import の向き・責務の持ち主・資料の大きさ）を守っているかを検査する開発用スクリプト。ゲームの実行時には読まない。表は開発資料の1章・2章と同じ中身。
*   `js/rules/` の7ファイル: ルール層（純粋な関数・乱数は渡された関数だけ）。今回は先頭のコメントの書き方だけを直す。
*   `js/anim/` の6ファイル: 時間で進む見た目の動きの時計（描画せず、ゲームの状態に触れない）。今回は `constructor` の JSDoc を足すだけ。
*   `js/view/cardView.js`: カード1枚の表・裏・めくれ・空き枠などを描く（状態は変えない）。今回は `EMPTY_DASH` の JSDoc を足すだけ。
*   `js/scenes/dateSeed.js`: 端末の日付から敵の並びの種を作る。日付を読むのはこのファイルだけで、時間の経過には使わない（直さない）。
*   `PROJECT_CONSTITUTION.md` 1章: 検証コマンドは `node --input-type=module --check < <変更した .js ファイル>`。3章: 責務定義は最先頭行から JSDoc で3行以内。クラス・関数・メソッド・データ構造には JSDoc。決まりと手順はソースに書き、開発資料には書かない。`oz/` の中は編集しない。`oz/src/`・`oz/three/src/`・`oz/three/vendor/` は読まない。今の文面で読んでよいとあるのは `oz/ENGINE_API.md` と分冊・`oz/VERSION`・`oz/FINGERPRINTS.txt` だけである。`oz/README.md` と `oz/tools/` を読んでよいのは、差し替え後の文面（`oz/README.md` 5-2 の「エンジンの内部を読むことの禁止」）と REQ の【関係する範囲】による（今の憲法3章には書いてない）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   タスク7で、次のとおりに反映する（要件3）。
    *   **冒頭**: 14 行目の段落（「ゲームの REQ で参照してよいエンジンの資料は `oz/ENGINE_API.md` と…（二重管理になり、食い違うため）。」）と、その次の空行を消す（3章へ移す）。1〜13 行目（記載方針と `_log/dir/` の注記）は変えない。
    *   **本文**: `## 1. 層の地図` の行から終わりまでを、次の本文にそっくり置き換える（計画立案時に `oz/tools/checkDocs.mjs` の `checkArchitectureDoc` で測った: 本文 4,982 字、最も長い項目 242 字）。下の囲みは、この RES の章見出しと紛れないよう各行の頭に空白 4 字を付けてある。写すときは各行の頭の空白 4 字と囲みの記号を除く。

    ```markdown
    ## 1. 層の地図
    *   `index.html`: ページ（import map（`oz` → `./oz/index.js`・`assets/` → `./assets/`）・canvas・`js/main.js` の読み込み・CSS）。
    *   `oz/`: エンジン（OZ Engine）。`README.md`（エンジンの資料の入口）・`ENGINE_API.md`・`ENGINE_API_UI.md`・`ENGINE_API_THREE.md`・`VERSION`・`FINGERPRINTS.txt`・`oz/index.js`・`src/`・`three/`（3D の層）・`tools/`（決まりの検査の共通の部分とエンジンの標準の決まり）。扱いは `PROJECT_CONSTITUTION.md` 3章。
    *   `js/main.js`: 起動とシーンを作る関数。import: `oz`・`js/scenes/`・`js/rules/`・`js/audio/`。
    *   `js/rules/`: ルール層（状態・操作・計算・設定）。import は中だけ。`behaviors/` は行動の決まりの種類ごとの実装。
    *   `js/scenes/`: シーンとその補助（入力・段階の管理・保存・音のきっかけ）。import: `oz`・`js/rules/`・`js/view/`・`js/anim/`・`js/audio/`。
    *   `js/looks/`: 敵・城・自軍の兵の見え方と予告の札の値（表示の設定。敵の種類ごとの `enemies/` とその一覧と、共通の値）。import は中だけ。import してよいのは `js/view/`・`js/anim/`。
    *   `js/view/`: 描き方・画面の配置・当たり判定。import は中と `js/looks/` だけ（例外: 2章の「スプライト」）。`js/rules/`・`js/anim/` は JSDoc の型の参照だけ。
    *   `js/anim/`: 時間で進む見た目の動き。import は中と `js/looks/` だけ（例外: `js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js`）。ほかは JSDoc の型の参照だけ。
    *   `js/audio/`: 音の設定の値（何も import しない）。`js/ui/`: バーチャルパッド（使わない）。import: `oz`。
    *   `assets/`: `sprites/`（スプライトJS）・`sounds/`（効果音）・`bgm/`（BGM）（この2つの mp3 は発注者が用意）・`icon/`（WEB アイコン。`index.html` の `link`）・`images/`。
    *   `tools/`: 開発用のスクリプト（実行時に読まない）。`makeSounds.mjs`（効果音の合成。検査と関係ない）・`check.mjs`（決まりの検査の入口。import は `oz/tools/` と `node:*` だけ）。`js/` は `oz/tools/` を import しない。
    *   `_doc/`（発注者・設計AI用の資料）・`_log/`（REQ / RES）・`.claude/`（Claude Code の設定）。

    ## 2. 責務の持ち主
    *   プレイ用の乱数: `Math.random` は `js/scenes/playRng.js` の `newPlayRng`。状態を戻せる乱数の計算は `js/rules/rng.js`。
    *   日付: 端末の日付を読むのは `js/scenes/dateSeed.js` の `todaySeed`。
    *   URL・デバッグの入口: URL を読むのは `js/main.js` の `isDebugQuery`。ほかは `Engine.debug` を読む。
    *   保存: `Storage` は `js/main.js`（`Storage.open`）と `js/scenes/settingsStore.js`・`suspendStore.js`・`bestStore.js`・`heroStore.js`。形は、中断データが `js/rules/suspendData.js`、ベストが `bestScores.js`、英雄の記録（読み方・書き換えも）が `heroRecord.js`。
    *   音: `Sound` は `js/scenes/soundCues.js`・`bgmCues.js`。音の名前・音量・曲の表は `js/audio/soundConfig.js`。
    *   スプライト: `assets/sprites/` の import は `js/view/spriteView.js`、`oz` の `CanvasCache` は `troopBakes.js`。
    *   ユニットの絵の向きと大きさ: 決まり（倍率・基準点・向き）・陣営の向きの符号・絵の上の点の左右の入れ替えは `js/view/spriteView.js`。敵の側の左右反転は `spriteView.js` の `drawUnit`・`drawUnitFit` と `troopView.js` の `drawTroop` だけ（ほかは陣営を渡す）。
    *   当たり判定: `js/view/layout.js` の `hitTest`・`titleHitTest`・`turnHitTest`・`howToHitTest`、`resultLayout.js`、`upgradeChoiceLayout.js`（`Engine.addButton` は使わない）。
    *   調整値: ルールは `config.js` の `RULES`。演出の時間は `js/anim/animConfig.js`・`bannerConfig.js`・`lineupIntroConfig.js`・`battleAnimConfig.js`（敵ごとの速さ・駆け寄り・飛び方は `js/looks/`）。
    *   攻防の結果: `battle.js` の `computeBattle`。当たる順（既定 `RULES.strikeOrder`）・空振りの判定・受け止めの量は `enemyStrike.js`。
    *   ステージの加算は `stageBonus.js`、激昂の倍率は `enemyRage.js`、敵の行動の形は `enemyActions.js`。束の補正の式と札ごとの合計・内訳（束の補正・4スートそろいの札への割り振り）は `release.js`。
    *   敵の仕組みの呼び合わせ: `enemyTurn.js`・`enemyBattle.js`・`enemyCamp.js` の表（`Game.js` に書かない。例外は魅了の `charmMarked`）。
    *   石像の仕組み: `enemyStone.js`。精鋭1体ずつのポイントの割り振りは `enemyRaise.js` の `elitePointsOf`（英雄を含む陣地の精鋭の割り振りの入口は `campElitePointsOf`）。
    *   ジョーカー: 札がジョーカーかの見分けは `card.js` の `isJoker`、置ける列・決まった数字・束のつながりは `joker.js`、山札に入れる・戻る抽選・残りの枚数は `jokerDeck.js`、区切りを切る・つなぐのは `release.js`。
    *   英雄: 種類の表は `RULES.heroes`、型と効き目の表・常駐の判定とその量（ターンの頭の金貨・城の弓兵の剣・城の結界・城を直す量・山札の見える枚数）・守りの修理の量・控えに戻る確率は `heroes.js`、放った後の行き先の表・控えに戻る抽選・控えのロックは `heroAfter.js`、束の兵の付け替えと上乗せは `release.js` の `reshapeRelease`。
    *   魅了（放った兵が敵につく量と予告）: `enemyCharm.js`。魅了（小）（陣地の兵を奪う量と人数の抽選）: `enemyBeguile.js`。
    *   ACT の区切りとクリアの決着: `actPlace.js`。始まりの場面に並べる ACT の敵とボスまでの数: `actLineup.js`。
    *   ACT ごとの背景: 表は `js/looks/battleStageLooks.js` の `backdrops`、引く・共通の倍率は `js/view/actBackdrop.js`。
    *   3択の表の種類・修理の札・英雄の枠（ボスの表を引く・出すか・出す英雄）・候補の抽選と札の並び: `upgradeOffer.js`。
    *   デバッグの状態の書き換え: `debugControls.js`・`debugRules.js`。
    *   首の仕組み（首ごとの噛む先と受け止めの割り振り・全回復）: `enemyHeads.js`。
    *   演出のきっかけの時刻: `js/anim/battleTimeline.js`（例外: 兵器に当たる段は `siegeShow.js` の `addSiegeHit`、全回復の段は `headShow.js` の `addRegrow`）。
    *   画面の配置の値: 敵・城・自軍の兵の置き場所と予告の札の中の間は `js/looks/`。画面ごとの配置（予告の札の置き場所を含む）は `js/view/` の `layout.js`（盤面・タイトル・遊び方）と `*Layout.js`。
    *   人数の表示と敵の予告の枠の見た目（枠の塗り・角の丸み・数字のフォントと色）: `js/looks/hudBoxLooks.js`。

    ## 3. ソースの引き方
    *   全ファイルの先頭の責務定義を並べて読む（Git Bash）: `for f in $(git ls-files 'js/*.js'); do echo "== $f"; sed -n '0,/\*\//p' "$f"; done`
    *   パス: フォルダを書かない `.js` のファイル名は、同じ項目で前にあるいちばん近い `js/` からのパスと同じフォルダ（フォルダならその中）。無ければ `js/rules/`。
    *   書き足す手順は次の先頭。`config.js`（敵の種類・ACT・強化の種類・3択の表の種類・点の項目・英雄の種類）・`upgradeEffects.js`（効き方）・`enemyBehaviors.js`（行動の決まり）・`enemyCamp.js`・`columnMarks.js`（列の印）・`suspendData.js`（中断データの項目）・`js/view/spriteView.js`（スプライト）・`intentCards.js`（予告の札の部分）。
    *   シーンを足すときの決まりは `js/scenes/debugModeLayer.js` の `drawDebugModeLayer`。
    *   識別子と画面の名前の対応: スート `sword`＝剣・`shield`＝盾・`potion`＝ハンマー・`muscle`＝金貨、ゲージ・出来事の `heal`＝修理、`phase`＝画面の「ターン」。コード・コメントは識別子の側の呼び名で書く。
    *   ゲームの REQ で参照してよいエンジンの資料: `oz/README.md`・`oz/ENGINE_API.md`・`oz/ENGINE_API_UI.md`（3D の層は使わない）。中身は本資料に書き写さない。
    *   決まりの検査: 表は `tools/check.mjs`（変えるときの手順は先頭）、検査の処理とエンジンの標準の決まりは `oz/tools/`。
    ```

*   各タスクの実行時に影響が判明した場合は、この欄へ追記する（資料本体への反映はタスク7で行う）。

## 3. タスクリスト
*   [x] タスク1: `tools/check.mjs` を `oz/tools/` を呼ぶ表だけのファイルに作り直す（要件4）
    *   **監査** : あり（今の決まりが新しい表に漏れなく移っているかを見る。検査の仕組みの置き換え）
    *   **対象ファイル** :
        *   `./tools/check.mjs` : 更新（中身をすべて書き直す）
    *   **作業内容** :
        *   作業の前に、`oz/README.md` 7章（7-1〜7-3）と `oz/tools/checkRunner.mjs` の型 `Rules`、`oz/tools/checkGame.mjs` の `defineRules`・`runGameCheckIfDirect` を読む（読むだけ。直さない）。
        *   2章「要件4」の形・先頭のコメント（責務定義の JSDoc 3行以内と、表と開発資料・書き足す手順・表で書けない決まりの2つの普通のコメント）・表 `RULES` の中身（項目と行の順、式、`message`）のとおりに書く。`RULES` に JSDoc を付ける。今の自前の処理は残さない。
        *   `node --input-type=module --check < tools/check.mjs` で構文を確かめる。
        *   `node tools/check.mjs` を実行し、出力が2章「要件4」の「作り直した直後の出力」の 15 行と同じで、終了コードが 1 であることを確かめる（違っていれば、実際の出力を正として4章に書き、上に無い標準の決まりの違反は要件5の最後の箇条のとおり扱う）。
        *   開発資料の記載への影響は、2章『開発資料の更新予定』に書いた（1章の `tools/` の行・3章の決まりの検査）。ほかに影響が見つかったらそこへ追記する（資料本体は直さない）。
        *   4章のタスク1に、作業内容と実行した出力を書く。

*   [x] タスク2: 責務定義の書き方を直す（要件5。7 ファイル。コメントだけ）
    *   **監査** : なし（先頭のコメントの行の分け方だけ。文は変えない）
    *   **対象ファイル** :
        *   `./js/rules/bagOrder.js` : 更新（先頭のコメントだけ）
        *   `./js/rules/heroAfter.js` : 更新（先頭のコメントだけ）
        *   `./js/rules/heroes.js` : 更新（先頭のコメントだけ）
        *   `./js/rules/joker.js` : 更新（先頭のコメントだけ）
        *   `./js/rules/jokerDeck.js` : 更新（先頭のコメントだけ）
        *   `./js/rules/stageOrder.js` : 更新（先頭のコメントだけ）
        *   `./js/rules/starDraw.js` : 更新（先頭のコメントだけ）
    *   **作業内容** :
        *   2章「要件5」の責務定義の書き方のとおり、1行目を `/**` だけにし、本文を次の行の ` * ` からにする。` */` は本文の後ろの1行にする。本文の文字・中身の行の数（3行以内）は変えない。ファイルの今の改行コードのまま直す。
        *   7 ファイルそれぞれ `node --input-type=module --check < <ファイル>` を通す。
        *   `node tools/check.mjs` を実行し、「責務定義」の 7 件が消え、残りがドキュメントコメントの 7 件と `dateSeed.js` の1件であることを確かめる。
        *   開発資料への影響は無い（2章『開発資料の更新予定』に追記は要らない）。4章のタスク2に作業内容を書く。

*   [x] タスク3: ドキュメントコメントの抜けを足す（要件5。7 か所。コメントだけ）
    *   **監査** : なし（JSDoc を足すだけ）
    *   **対象ファイル** :
        *   `./js/anim/charmShow.js` : 更新（`constructor` の JSDoc だけ）
        *   `./js/anim/deckPeek.js` : 更新（`constructor` の JSDoc だけ）
        *   `./js/anim/enemyIdle.js` : 更新（`constructor` の JSDoc だけ）
        *   `./js/anim/markCallShow.js` : 更新（`constructor` の JSDoc だけ）
        *   `./js/anim/siegeArrival.js` : 更新（`constructor` の JSDoc だけ）
        *   `./js/anim/totalFlash.js` : 更新（`constructor` の JSDoc だけ）
        *   `./js/view/cardView.js` : 更新（`EMPTY_DASH` の JSDoc だけ）
    *   **作業内容** :
        *   2章「要件5」のドキュメントコメントの抜けのとおり、6 つの `constructor() {` の直前に同じ字下げの1行の JSDoc（作る状態の初めの値。本体のフィールドのコメントと食い違わない文）を、`EMPTY_DASH` の直前に JSDoc を足す。処理・ほかのコメントは変えない。
        *   7 ファイルそれぞれ `node --input-type=module --check < <ファイル>` を通す。
        *   `node tools/check.mjs` を実行し、出力が `js/scenes/dateSeed.js:20 時間の取得: …: new Date()` の1行だけで、終了コードが 1 であることを確かめる。
        *   開発資料への影響は無い。4章のタスク3に作業内容を書く。

*   [x] タスク4: 憲法の貼った文面を差し替え、1章の検査コマンドを直す（要件1）
    *   **監査** : あり（貼った文面が `oz/README.md` 5-2 と1字も違わないか、ほかの項との重なりの直し）
    *   **対象ファイル** :
        *   `./PROJECT_CONSTITUTION.md` : 更新（1章の検査コマンドの行と、3章の貼った文面）
    *   **作業内容** :
        *   `oz/README.md` 5章（5-1・5-2）と 7-4 を読む。
        *   2章「要件1」のとおり、3章の前に貼った 11 項を、`oz/README.md` 5-2 の囲みの中の 14 行にそっくり差し替える（`oz/README.md` の行を写す。手で打ち直さない）。2章「要件1」の確かめ方のコマンドで `SAME` と出ることを確かめる。
        *   3章のほかの項と、新しい文面の重なり・食い違いを照らす（計画立案時には無かった）。あればほかの項の側を直し、どこをなぜ直したかを4章に書く。無ければ「無かった」と4章に書く。
        *   1章の検査コマンドの行を、2章「要件1」の文にする。
        *   開発資料への影響は無い（1章の `oz/` の行は「扱いは憲法3章」と参照するだけ）。4章のタスク4に作業内容と確かめた結果を書く。

*   [x] タスク5: `CLAUDE.md`・`README.md` にエンジンの資料の入口を書く（要件2）
    *   **監査** : なし（決めた文に置き換えるだけ）
    *   **対象ファイル** :
        *   `./CLAUDE.md` : 更新（最初の段落の1文だけ）
        *   `./README.md` : 更新（箇条書きの2つ目の1文だけ）
    *   **作業内容** :
        *   2章「要件2」の文に置き換える。ほかの文・段落・節は変えない。`README.md` は今の改行（CRLF）のまま。
        *   開発資料への影響は無い。4章のタスク5に作業内容を書く。

*   [x] タスク6: 通しの確認（JSDoc・構文・検査・作業レポート）
    *   **監査** : なし（確認と記入だけ）
    *   **対象ファイル** :
        *   `./_log/res/261211_2130_RES_Interrupt_oz0.3.1の仕上げと決まりの検査の作り直し.md` : 更新（4章の記入）
    *   **作業内容** :
        *   タスク1〜3 で変えた `.js`・`.mjs`（`tools/check.mjs` と `js/` の 14 ファイル）の JSDoc の記載漏れが無いことを確かめる（`tools/check.mjs` の責務定義が3行以内で、`RULES` などに JSDoc があること。`js/` の 14 ファイルは足した JSDoc と先頭の責務定義）。
        *   変えた 15 ファイルすべてで `node --input-type=module --check < <ファイル>` を通す。
        *   `node tools/check.mjs` の出力が `dateSeed.js` の1行だけであることを確かめる。
        *   `git diff --stat` で、変えたファイルがタスク1〜5 の対象だけで、`js/` の変更がコメントだけであること（`git diff -- js/` の `+`・`-` の行がコメントの行だけ）を確かめる。`oz/`・`index.html`・`assets/`・`tools/makeSounds.mjs`・`.claude/settings.json` に変更が無いことを確かめる。
        *   4章のタスク1〜6 の記入が揃っていることを確かめ、2章『開発資料の更新予定』に各タスクの追記が要るものが無いかを見直す。

*   [x] タスク7: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映（最終・固定）
    *   **監査** : あり（縮めた所で事実が減っていないか）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新
    *   **作業内容** :
        *   2章『開発資料の更新予定』を読み、冒頭の注記の段落を消し、`## 1. 層の地図` から終わりまでを、そこに書いた本文にそっくり置き換える（囲みの記号は写さず、各行の頭の空白 4 字を除く）。タスク1〜6 で追記された更新予定があれば合わせて反映する（その場合も本文 5,000 字・1項目 300 字以内に収める）。
        *   反映の後、`node tools/check.mjs` を実行し、「開発資料の大きさ」「開発資料の項目の長さ」の違反が無く、出力が `dateSeed.js` の1行だけであることを確かめる。
        *   2章「要件3」の縮め方と「消さない事実」に照らして、今の資料（`git diff -- PROJECT_ARCHITECTURE.md` の `-` の行）の事実がすべて新しい本文に残っていることを確かめる。
        *   4章のタスク7に作業内容と、検査の出力・本文の字数を書く。5章の懸念事項に、実行時に気づいたことを足す。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: `tools/check.mjs` を `oz/tools/` を呼ぶ表だけのファイルに作り直す（要件4）
*   **作業内容** :
    *   `oz/README.md` 7章、`oz/tools/checkGame.mjs` の `defineRules`・`runGameCheckIfDirect` を読んだ上で、`tools/check.mjs` を全面的に書き直した。import は `defineRules`・`runGameCheckIfDirect` の1行だけ。責務定義（3行）、続けて普通のコメント（表と開発資料・書き足す手順・表で書けない決まり）、JSDoc 付きの `export const RULES = defineRules({…})`（要件4の順どおり）、最後に `runGameCheckIfDirect(import.meta.url, RULES);`。今の自前の処理と `EXCEPTIONS` は残していない。
    *   `node --input-type=module --check < tools/check.mjs`: 通った。
    *   `node tools/check.mjs`: 終了コード 1。出力は要件4の「作り直した直後の出力」と同じ 15 行（anim 6 件のドキュメントコメント・rules 7 件の責務定義・`js/scenes/dateSeed.js:20` の時間の取得・`js/view/cardView.js:54` のドキュメントコメント）。上に無い違反は無かった。

### タスク2: 責務定義の書き方を直す（要件5。7 ファイル。コメントだけ）
*   **作業内容** :
    *   7 ファイル（`js/rules/` の bagOrder・heroAfter・heroes・joker・jokerDeck・stageOrder・starDraw）の1行目 `/** 本文` を `/**` だけの行と ` * 本文` の行に分けた。` */` が本文の末尾にあった4ファイル（bagOrder・heroAfter・stageOrder・starDraw）は、末尾の ` */` を外して次に ` */` だけの行を置いた。文は1字も変えず、各ファイルの今の改行コード（heroes・stageOrder は CRLF）のまま直した。
    *   7 ファイルとも `node --input-type=module --check` を通った。`node tools/check.mjs`: 責務定義の 7 件が消え、残りはドキュメントコメント 7 件（anim 6・cardView 1）と `js/scenes/dateSeed.js:20` の時間の取得 1 件の計 8 行、終了コード 1。`git diff --stat` は 7 ファイル・コメントの行だけ。

### タスク3: ドキュメントコメントの抜けを足す（要件5。7 か所。コメントだけ）
*   **作業内容** :
    *   `js/anim/` の charmShow・deckPeek・enemyIdle・markCallShow・siegeArrival・totalFlash の `constructor() {` の直前に、同じ字下げの1行の JSDoc（作る状態の初めの値。要件5の例の文）を足した。`js/view/cardView.js` の `const EMPTY_DASH = [6, 5];` の直前に、要件5の1行の JSDoc を足した。ほかは変えず、今の改行コード（CRLF）のまま。
    *   7 ファイルとも `node --input-type=module --check` を通った。`node tools/check.mjs`: 出力は `js/scenes/dateSeed.js:20 時間の取得: …: new Date()` の1行だけ、終了コード 1。`git diff --stat` は 7 ファイル・各 +1 行。

### タスク4: 憲法の貼った文面を差し替え、1章の検査コマンドを直す（要件1）
*   **作業内容** :
    *   `oz/README.md` 5章・7-4 を読んだ。`PROJECT_CONSTITUTION.md` 3章の前に貼った 11 項（33〜43 行）を、`oz/README.md` 114〜127 行の 14 行（sed で行を抜いて差し替え。手で打ち直していない）に差し替えた。要件1の確かめ方のコマンドで `SAME` と出た。改行は LF のまま。
    *   1章 9 行目の検査コマンドの行を「`node tools/check.mjs`（ゲームのルートで実行する。合格なら終了コード 0）」にした。1章のほかの行は変えていない。
    *   3章のほかの項（フレームワーク・ビルドツールの禁止、ルールと画面の分離、調整値の一元化、乱数の受け渡し、先回り実装の禁止、勝手な外部ライブラリの導入禁止、責務定義、ドキュメントコメント、決まりと手順はソースに書く、責務の持ち主を守る）と新しい文面を照らした。重なり・食い違いは無かったので、ほかの項は直していない。

### タスク5: `CLAUDE.md`・`README.md` にエンジンの資料の入口を書く（要件2）
*   **作業内容** :
    *   `CLAUDE.md` 最初の段落と `README.md` 箇条書き2つ目の1文を、要件2の文に置き換えた（「エンジンの資料の入口は `oz/README.md`…」を前に足し、「使い方は」以下を「`oz/README.md` から読み始め、」付きにした）。ほかの文・段落・節は変えていない。`README.md` は CRLF のまま。

### タスク6: 通しの確認（JSDoc・構文・検査・作業レポート）
*   **作業内容** :
    *   JSDoc: `tools/check.mjs` は責務定義 4 行目までの JSDoc（本文3行）と `RULES` の JSDoc あり。`js/` の 14 ファイルは足した JSDoc と先頭の責務定義を確認し、漏れ無し。
    *   構文: 変えた 15 ファイル（`tools/check.mjs`・`js/` 14）すべて `node --input-type=module --check` が通った。
    *   `node tools/check.mjs`: 出力は `js/scenes/dateSeed.js:20 時間の取得: …: new Date()` の1行だけ、終了コード 1。
    *   差分（タスク1の直前のコミットからの `git diff --stat`）: 対象は CLAUDE.md・README.md・PROJECT_CONSTITUTION.md・本 RES・tools/check.mjs・js/ 14 ファイルのみ。`js/` の `+`・`-` の行はコメントの行だけ。`oz/`・`index.html`・`assets/`・`tools/makeSounds.mjs`・`.claude/settings.json` に変更無し。
    *   開発資料への追記が要るタスク1〜6 の項目は無い（2章の更新予定のまま）。

### タスク7: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映（最終・固定）
*   **作業内容** :
    *   冒頭の注記の段落（14 行目）とその次の空行を消し、`## 1. 層の地図` から終わりまでを2章『開発資料の更新予定』の本文に置き換えた（1〜13 行目は変えていない。改行は LF のまま）。計画監査の指摘に従い、1章 `js/rules/` の行の `behaviors/` は今の資料と同じ `js/rules/behaviors/` と書いた。
    *   `node tools/check.mjs`: 出力は `js/scenes/dateSeed.js:20 時間の取得: …: new Date()` の1行だけ（終了コード 1）。開発資料の大きさ・項目の長さの違反は無い。本文（`## 1.` から終わりまで、改行を除く）の字数は 4,992 字（上限 5,000 字）。
    *   diff 監査の指摘（本文の中で同じ事実を2回書いている）に従い、3章「決まりの検査」の項目を「検査の処理とエンジンの標準の決まりは `oz/tools/`」から「処理と標準の決まりは1章 `oz/` の行の `tools/`」（参照の形）に直した。1章の行は変えていない。直した後も `node tools/check.mjs` の出力は `js/scenes/dateSeed.js:20` の1件だけで、本文の字数は 4,991 字から 4,992 字になった。
    *   `git diff -U0 -- PROJECT_ARCHITECTURE.md` の `-` の行と新しい本文を照らし、消した事実が無い（冒頭の注記は3章へ、縮めた言い回しは意味が同じ）ことを確かめた。

## 5. 懸念事項・要確認ポイント
*   **完了しても `node tools/check.mjs` は終了コード 1**: `js/scenes/dateSeed.js:20` の `new Date()`（標準の決まり「時間の取得」）の1件が残る（発注者の判断で、この1件を残して完了とする）。憲法に貼る新しい文面の「時間の受け渡し」は `new Date()`（引数なし）を挙げるが、このファイルは時間の経過ではなく今日の日付の種に使っている。エンジンに今日の日付を読む口が無いため、直さず、検査を通すための書き換えもしない。エンジンが直ったら別の Interrupt で差し替える（連絡票 `D:\ozlab\ozengine-web\_doc\BRIDGE_FROM_BATTLITAIRE.md` は現場設計AIが出してある）。
*   **新しい検査で変わる点（REQ の「表で書けない決まり」2つのほかに、計画立案時に `oz/tools/` を読んで気づいたもの）**: (a) 開発資料の検査は、`## 1.` の見出しが無いとき違反にせず全体を本文として数える（今は「見出しがない」の違反）。(b) 開発資料の項目は箇条と表の行だけで、字下げの無い普通の段落の行は項目に数えない（今は段落の1行も1項目として 300 字を見ていた）。(c) 責務定義は1行目が `/**` だけか1行で閉じる形を求める（今は `/**` で始まればよかった。要件5で直す）。(d) ドキュメントコメントは外に出さない関数・クラス・メソッド・データ構造の定数にも求める（今より広い）。(e) `.mjs` も集め、`index.html` の先頭のコメントも見る。(f) `tools/` の中は検査しない（7-1 のとおり）。どれも REQ の表の中身のまま受け入れる前提で、表は変えない。(a)・(b) は開発資料の冒頭の記載方針（本文は箇条で書く）で守られる。
*   **開発資料のパスの書き方の約束を足す**: 縮めるために、3章に「パス: フォルダを書かない `.js` のファイル名は、同じ項目で前にあるいちばん近い `js/` からのパスと同じフォルダ（フォルダならその中）。無ければ `js/rules/`」を足し、2章の多くの `js/rules/` を省く。今も同じ項目の2つ目からはフォルダを省いていたので、その書き方を言葉にしたもの。約束は `.js` のファイル名だけに当て（フォルダと `.md`・`.html`・`.mjs` などは約束の外）、約束に当たると読み違える1章 `oz/` の行の `index.js` は `oz/index.js` と書く（2章「要件3」の縮め方の 3）。読む側（REQ を作る設計AI・実装AI）がこの約束を知らずに2章のファイル名だけで探すと迷うおそれがある（ファイル名は `js/` の中で重ならないので、`git ls-files` で引ける）。発注者の判断で、別の縮め方（例えば分冊）にしてもよい。
*   **開発資料は上限の近く**: 反映後の本文は 4,992 字（上限 5,000 字。`js/rules/behaviors/` を省かず書いたため計画時の 4,982 字から増えた）。次に開発資料に書き足す Phase では、先に分冊（冒頭の記載方針の「分冊」）か、ソースへ移せる記述が無いかを考える必要がある。
*   **読んだ範囲**（REQ の【関係する範囲】の外、または挙げ方と違うもの）: `.claude/settings.json` を、4つの規則が入っていることの確かめのために表示した（直さない）。RES の書き方を合わせるために `_log/res/` の直近の RES（`261211_0959_RES_Interrupt_デバッグの窓をカテゴリで切り替える.md`）の冒頭〜タスクリストと、過去の RES のタスクの見出しを見た。要件5の 14 ファイルは先頭のコメントと、直す行の前後だけを読んだ（`js/view/cardView.js` は `EMPTY_DASH` を使う `drawEmptySlot` の `setLineDash` の行も）。`oz/tools/checkScan.mjs` は読んでいない（型の名前だけを他のファイルから参照した）。試しの検査は、スクラッチの場所に置いたスクリプトから `oz/tools/` を import して実行した（リポジトリのファイルは変えていない。`oz/src/`・`oz/three/` は読んでいない）。
*   **発注者に見てほしい所（テストプレイ）**:
    *   ゲームを静的サーバで開き、コンソールにエラーが出ない。タイトルから始めて、山札から札を積んで放ち、敵とのバトルが今までどおり進む（音・保存・中断からの再開を含め、変わった所が無い）。
    *   今日の敵の並び（日付の種）が、作業の前と同じ。
    *   `node tools/check.mjs` の出力が `dateSeed.js` の1件だけである（発注者が実行して確かめる場合。ゲームのルートで実行する。終了コードは 1）。
