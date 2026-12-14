# RES: 作業計画・作業レポート Interrupt : デバッグの窓をカテゴリで切り替える
* 参照元REQ: `./_log/req/261211_0959_Interrupt_デバッグの窓をカテゴリで切り替える.md`

## 1. 作業目的
`?debug` のゲームのメニューの窓の DEBUG タブは、今はすべての項目を1本のスクロールする領域に縦に並べていて、目当ての項目までが遠い。DEBUG タブの一番上（タブの列のすぐ下）に「← カテゴリ名 →」の切り替えの行を置き、その下に選んだカテゴリ（進行・敵・自軍・強化・英雄・ルール・表示の7つ）の項目だけを出す。ルールのカテゴリは、城・★の抽選・激昂の組と、今戦っている敵の組だけを出す。選んだカテゴリは、窓を閉じて開き直しても覚えておく（保存はしない）。各項目の文字・範囲・刻み・押したときの動き、ルール層、盤面のデバッグの口の操作の中身、メニューのほかのタブは変えない。

着手の前提の確認: `oz/VERSION` は `0.3.0`。`oz/ENGINE_API_UI.md` 26章に、5種類の部品と `addScroll` の任意の項目 `visible`（「隠した部品（`visible`）」）と「カテゴリごとに中身を替える使い方の例」があり、REQ に書かれた要点（偽のとき描かれず押せず `label`・`read`・`format`・`enabled` も呼ばれない／領域を隠すと中もすべて出ない／隠した部品も中身の高さに数える／`visible` は `draw` から呼ばれるので状態を変えない／右端の 12 は帯が優先）と食い違いはない。タブのオブジェクトに `addTabs` は足せない（必ずエラー）ので、カテゴリの切り替えはタブではなくボタンと `visible` で作る。

## 2. アーキテクチャ設計
### 要件1: カテゴリの切り替え
*   **形**: エンジンの資料の「カテゴリごとに中身を替える使い方の例」に従う。DEBUG タブのオブジェクト（`MenuScene` が `addTabs` で作り、`build(tab, close)` に渡すもの）に、
    1.  切り替えの行（タブに直接足す。スクロールしない）: 左から「←」ボタン（`addButton`）、カテゴリ名の表示（`addValue`）、「→」ボタン（`addButton`）。
    2.  カテゴリごとのスクロールする領域（`tab.addScroll`）を、切り替えの行の下の同じ矩形に重ねて足す。各領域の `visible` は「今のカテゴリがその領域のカテゴリか」を返すだけ（状態を変えない）。
*   **切り替え**: 「→」の `onPress` で次、「←」の `onPress` で前のカテゴリへ移す。端では反対の端へ回り込む。カテゴリを変えるのはこの2つの `onPress` の中だけ（`visible`・`label` の中では読むだけ）。窓やタブは作り直さない。
*   **カテゴリ名の表示**: `addValue` の `label` を関数にして「進行 1/7」の形の文字を返し、`read` は `''`（今の DEBUG タブの見出し・一覧の行と同じ書き方。`MENU_LOOK.value` は左に項目名・右に値の文字を描く）。
*   **スクロールの位置**: 領域ごとにエンジンが持つ（隠している間も保たれる）ので、窓を開いている間はカテゴリを切り替えて戻っても位置はそのまま。窓を開き直すと領域は新しく作られ、上端から出る（要件4のとおり上端に戻ってよい）。
*   **ホイール**: `MenuScene` は今も窓の `onWheel` を渡していない（ホイールでは動かない）。この REQ では変えない（要件5・【関係する範囲】で `MenuScene.js` は読むだけ）。

### 要件2: カテゴリの並びと中身
*   カテゴリの識別子と並び（この順。`js/scenes/debugCategory.js` の `DEBUG_CATEGORIES`）: `progress`（進行）・`enemy`（敵）・`own`（自軍）・`upgrades`（強化）・`heroes`（英雄）・`rules`（ルール）・`display`（表示）。画面の名前は `js/view/debugText.js` の表で引く。
*   各カテゴリの中身（今の部品をそのまま移す。部品の `label`・`read`・`write`・`format`・`enabled`・`onPress`・範囲・刻みは変えない。中の並びは今の並びの相対の順を保つ）:
    *   `progress`: ステージの表示（`stageLabel`）、ACT −1・ACT +1・ボスへ（`actButtons`）、ステージ −5・−1・+1・+5（`stageButtons`）、始まりの場面を出す（`lineupIntroButton`）、この先の並びの見出しと一覧（`lineupLabel`・`lineupRows`）。
    *   `enemy`: 敵の見出しと選択肢の列（`enemyLabel`・`enemyRows`）、敵の次の行動（`intentLabel`・`intentChoices`）、この戦闘のターン（`battleTurn`）、敵の HP（`enemyHp`・`enemyButtons`）、子を 0 にする・親を 0 にする（`enemyPartButtons`）、子・亡者 +5・子・亡者を 0 にする（`enemyMinionButtons`）、溜め +5・溜めを 0 にする（`enemyStockButtons`）、兵器の3つ（`enemySiegeButtons`）。
    *   `own`: 兵の数の見出しと3本のスライダー（`troopNote`・`troopSliders`）、城の HP（`castleHp`・`castleButtons`）、ジョーカーの見出しとボタン（`jokerLabel`・`jokerButtons`）。
    *   `upgrades`: 強化の見出し（`upgradeLabel`）、3択を出す・強化をすべて外す・ACT バフを出す（`upgradeButtons`）、強化ごとの「取る」（`upgradeAddButtons`）。
    *   `heroes`: 英雄の見出し・全部解放・英雄ごとの行（`heroLabel`・`heroUnlockAll`・`heroRows`）。
    *   `rules`: 要件3。
    *   `display`: FPS を表示（`fpsCheckbox`）、FPS の値（`fpsValue`）、焼き付けで描く（`bakeCheckbox`）。
*   **配置**（`js/view/debugLayout.js`）: 今の1本の積み上げを、カテゴリごとに y = 0 から積み直す。部品の大きさ・間（`GAP`・`LABEL_H`・`SLIDER_H`・`BUTTON_H` など）と、横の並べ方（半分・3等分・4等分・全幅）は今のまま。今の順で隣どうしだった部品の間は今と同じ間を空ける。
    *   切り替えの行（窓の内側の原点）: 今の領域（`MENU_LAYOUT.creditArea`）の上端に高さ `SWITCH_H`（= `BUTTON_H`）の行を置く。「←」は左端・幅 `ARROW_W`、「→」は右端・幅 `ARROW_W`、カテゴリ名の表示はその間（両側に `BUTTON_GAP` を空ける）。行の幅は `creditArea.width` の全幅（スクロールしないので帯を空けない）。
    *   カテゴリの領域（窓の内側の原点。全カテゴリで同じ矩形）: `x = creditArea.x`、`y = creditArea.y + SWITCH_H + GAP`、`width = creditArea.width`、`height = creditArea.height - SWITCH_H - GAP`。中の部品は今と同じく右端の 12（`SCROLL_BAND`）を空ける（`ROW_W`）。
    *   ルールの並び（`debugRuleLayout`）は、`ruleTop` をやめて y = 0 から積む（元に戻すボタン → 組ごとの見出しとスライダー。積み方は今のまま）。

### 要件3: ルールのカテゴリは今の敵の組だけを出す
*   エンジンの資料のとおり、1本の領域の中で部品ごとに `visible` を切り替えると、隠した組も中身の高さに数えられて空いた余白をスクロールすることになる（敵の組の項目の数は 3〜14 本で差が大きい）。このため、**ルールのカテゴリは敵の組ごとに領域を1つずつ作って同じ矩形に重ねる**。
    *   敵の組ごとの領域の中身: 元に戻すボタン、敵でない組（城・★の抽選・激昂。`ruleGroups()` の `enemyName` が null の組を、`ruleGroups()` の順のまま）の見出しとスライダー、その敵の組の見出しとスライダー。
    *   その領域の `visible`: 「ルールのカテゴリが選ばれている」かつ「`debug.enemyTypeId()` がその組の識別子（`group`）と同じ」。
    *   どの敵の組にも当たらない敵（今の設定にはいないが、敵の種類にルールの値の項目が1つもないとき）のために、敵でない組だけを持つ領域を1つ足し、`visible` は「ルールのカテゴリが選ばれている」かつ「今の敵の識別子がどの敵の組にも当たらない」とする（ルールのカテゴリが空にならないため。新しい機能ではない）。
*   敵の組の識別子（`group`）は、その敵の種類の識別子（`enemyTypeId()`・`enemyChoices()` の `typeId` と同じ値）である（ルール層の `ruleGroups` は `config.enemies` の鍵で敵の組を見分ける）。この決まりを、ゲーム側の口 `BoardDebug.ruleGroups` のドキュメントコメントに書く（中身は変えない）。
*   「ルールの値を元に戻す」は、どの領域のボタンも今と同じ `debug.resetRuleValues()`（ほかの敵の値も含めて全部戻す）。
*   敵でない組のスライダーは敵の組ごとの領域に重ねて作られるが、どれも同じ `debug.ruleValue(id)`・`debug.setRuleValue(id, v)` につなぐので値は1つ（出ている領域の1本だけが描かれ押せる）。
*   スクロールの位置は敵の組ごとの領域が持つ。窓を開いている間に敵を切り替えると、その敵の領域の位置（初めは上端）で出て、元の敵に戻すと元の位置で出る。

### 要件4: 選んだカテゴリを覚えておく
*   **持ち主**: 新しいファイル `js/scenes/debugCategory.js` のモジュールの中の変数（今のカテゴリの番号。初めは 0＝進行）。`js/view/` には置かない。`BoardDebug`（窓を開くたびに `js/main.js` で作り直される）にも置かない。モジュールの変数はページを読み込み直すまで残るので、窓を閉じて開き直しても最後に選んだカテゴリが出る。`window` にプロパティは足さない。
*   **保存しない**: `Storage` は使わない。ページを読み込み直したら「進行」に戻る。
*   **新しいゲーム**: 「もう一度」・タイトルから始めた新しいゲームでも、前のカテゴリのまま（戻さない）。理由: 覚えておく値はページの間だけ持つモジュールの変数で、ゲームを始める所（`js/main.js` の `createBoard` など）に戻す口を足さずに済み、デバッグのルールの値の写し（`debugRules`）がページの間残るのとそろう。
*   **口**: `DEBUG_CATEGORIES`（識別子の並び・凍結）、`debugCategoryIndex()`（今の番号を返す。読むだけ）、`isDebugCategory(id)`（今のカテゴリか。読むだけ。`visible` から呼ぶ）、`stepDebugCategory(delta)`（前後へ移す。回り込む。「←」「→」の `onPress` の中だけで呼ぶ）。

### 要件5: 変えないこと
*   各部品の `label`・`read`・`write`・`format`・`enabled`・`onPress`・範囲・刻みはそのまま移す（「3択を出す」「ACT バフを出す」「始まりの場面を出す」の `close()` を含む）。
*   ルール層（`js/rules/`）、`BoardDebug` の操作の中身、`MenuScene.js`・`main.js`・`menuLayout.js`・メニューのほかのタブは変えない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/scenes/`（DEBUG タブの組み立てと部品のつなぎ、選んでいるカテゴリの持ち主）、`./js/view/`（DEBUG タブの配置と文字）
*   **関連する論理クラス・モジュール**:
    *   `js/scenes/debugTab.js`（更新）: 切り替えの行とカテゴリごとの領域を足し、各カテゴリの部品を盤面のデバッグの口などへつなぐ。
    *   `js/scenes/debugCategory.js`（新規）: カテゴリの並びと選んでいるカテゴリ（ページの間だけ持つ。保存しない）。
    *   `js/scenes/debugRuleSliders.js`（更新）: ルールのカテゴリ（敵の組ごとの領域）を足す。
    *   `js/scenes/boardDebug.js`（更新。`ruleGroups` のドキュメントコメントだけ）。
    *   `js/view/debugLayout.js`（更新）: 切り替えの行・カテゴリの領域・カテゴリごとの配置、ルールの並びの配置。
    *   `js/view/debugText.js`（更新）: カテゴリの名前、切り替えの行の文字。
    *   読むだけ: `js/scenes/MenuScene.js`（`MenuTab.build(tab, close)`）、`js/main.js`（`createDebugMenu`）、`js/view/menuLayout.js`（`MENU_LAYOUT.creditArea`）。

### 参照する責務
*   `PROJECT_ARCHITECTURE.md` 1章: `js/scenes/` はシーンとその補助。import: `oz`・`js/rules/`・`js/view/`・`js/anim/`・`js/audio/`。`js/view/` は描き方・画面の配置・当たり判定。import は `js/view/` の中と `js/looks/` だけ（`js/rules/`・`js/anim/` は JSDoc の型の参照だけ）。
*   `PROJECT_ARCHITECTURE.md` 2章: デバッグの状態の書き換えは `js/rules/debugControls.js`・`debugRules.js`（ゲーム側は `BoardDebug` を通す）。URL・デバッグの入口は `js/main.js` の `isDebugQuery`、ほかは `Engine.debug` を読む。
*   `js/scenes/debugTab.js`（今）: DEBUG タブ（MenuTab）を作り、領域の部品を盤面のデバッグの口（BoardDebug）と FPS の表示につなぐ。英雄の段は英雄の記録の口 `heroStore.js` につなぐ（その回の英雄は変えない）。焼き付けのチェックボックスは `troopBakes.js` の設定。ルール層は import しない。
*   `js/scenes/debugRuleSliders.js`（今）: DEBUG タブのルールの値の並び（元に戻すボタン・組の見出し・スライダー）を領域に足し、盤面のデバッグの口につなぐ。スライダーの範囲の表を持つ。ルール層は import せず、値の変更は debug の操作の口でだけ行う。
*   `js/scenes/boardDebug.js`: 盤面のデバッグの口。ルール層のデバッグ用の操作を呼び、DEBUG タブが読む値を答える。持つのは盤面の部品の参照だけで、ほかの状態は持たない。
*   `js/view/debugLayout.js`（今）: DEBUG タブのスクロールする領域と中の部品の位置・大きさ、FPS の表示の隅を値で持ち、敵・強化・山札・英雄の数から配置を、ルールの値の並びの矩形を項目の数から求める。import は `menuLayout.js` の `MENU_LAYOUT` だけ。
*   `js/view/debugText.js`: DEBUG タブの文字を凍結した定数で持ち、表示の文字を作る。何も import しない。
*   `js/view/menuLayout.js`: メニューの窓の大きさと部品の位置・大きさを定数で持つ。状態は持たない。
*   `js/scenes/MenuScene.js`: 受け取ったタブの一覧で窓を組み立てる。`MenuTab.build(tab, close)` は addTabs が返したそのタブのオブジェクトと窓を閉じる関数を受けて部品を足す。
*   `PROJECT_CONSTITUTION.md` 3章: `js/view/` に状態を持たせない。`draw` の中（`visible`・`label`・`read`・`format`）で状態を変えない。`window` にプロパティを足さない。エンジンは `oz/ENGINE_API.md`・`oz/ENGINE_API_UI.md` のとおりにだけ使う。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし。フォルダ・import の向きは変わらない（新しい `js/scenes/debugCategory.js` は `js/scenes/` の中で、何も import しないか `js/scenes/` の中だけ）。選んでいるカテゴリは DEBUG タブ（`debugTab.js`）だけが使う値で、1か所に置かないと壊れる層をまたぐ概念ではないため、2章には足さない（持ち主はファイルの先頭の責務定義に書く）。このため、開発資料へ反映する最終タスクは置かない。タスク6 の確認でも影響なし。

## 3. タスクリスト
*   [x] タスク1: カテゴリの名前と切り替えの行の文字を足す
    *   **監査** : なし（文字の定数と文字を作る関数を足すだけ）
    *   **対象ファイル** :
        *   `./js/view/debugText.js` : 更新
    *   **作業内容** :
        *   `DEBUG_TEXT` に `categoryPrev: '←'`・`categoryNext: '→'` を足す（型の JSDoc も足す）。
        *   カテゴリの識別子から名前を引く凍結した表 `DEBUG_CATEGORY_TEXT`（`progress: '進行'`・`enemy: '敵'`・`own: '自軍'`・`upgrades: '強化'`・`heroes: '英雄'`・`rules: 'ルール'`・`display: '表示'`）を足す（JSDoc）。
        *   `debugCategoryText(id, index, count)` を足す（JSDoc）。表にあればその名前、なければ識別子そのものに、` ${index + 1}/${count}` を付けた文字（例「進行 1/7」）を返す。
        *   先頭の責務定義に「カテゴリの名前」を足す（3行以内）。

*   [x] タスク2: 選んでいるカテゴリの持ち主を作る
    *   **監査** : あり（新しい状態の持ち主・新しいファイル）
    *   **対象ファイル** :
        *   `./js/scenes/debugCategory.js` : 新規
    *   **作業内容** :
        *   先頭の責務定義（3行以内）: DEBUG タブのカテゴリの並びと、選んでいるカテゴリ（ページを読み込み直すまでモジュールの中に持つ。保存しない）を持ち、前後へ回り込んで移す。何も import しない。
        *   `DEBUG_CATEGORIES`: 凍結した識別子の配列 `['progress', 'enemy', 'own', 'upgrades', 'heroes', 'rules', 'display']`（JSDoc に、画面の名前は `debugText.js` の `DEBUG_CATEGORY_TEXT`、配置は `debugLayout.js` のカテゴリごとの項目と同じ識別子であることを書く）。
        *   モジュールの変数（今の番号。初めは 0）。JSDoc に、ページの間だけ持ち保存しないこと、窓を開き直しても・新しいゲーム（「もう一度」・タイトルから）でも戻さないこと、`BoardDebug` は窓を開くたびに作り直されるのでここに持つことを書く。
        *   `debugCategoryIndex()`: 今の番号を返す（読むだけ）。
        *   `isDebugCategory(id)`: 今のカテゴリが `id` かを返す（読むだけ。部品の `visible` から呼ぶので状態を変えないことを JSDoc に書く）。
        *   `stepDebugCategory(delta)`: 番号を `delta` だけ動かし、並びの数で割った余りで回り込む（負でも 0〜6 に収める）。JSDoc に「状態を変えるのはここだけで、ボタンの `onPress` の中だけで呼ぶ（`draw` の中から呼ばない）」と書く。
        *   すべての export に JSDoc を付ける。

*   [x] タスク3: DEBUG タブの配置をカテゴリごとに分ける
    *   **監査** : あり（配置の型の形を変え、タスク4・5 がそれを使う）
    *   **対象ファイル** :
        *   `./js/view/debugLayout.js` : 更新
    *   **作業内容** :
        *   試遊で決め直す値の定数を足す: 切り替えの行の高さ `SWITCH_H`（= `BUTTON_H`）、「←」「→」の幅 `ARROW_W`（88）。
        *   領域 `AREA` を、切り替えの行の下（`y = creditArea.y + SWITCH_H + GAP`、`height = creditArea.height - SWITCH_H - GAP`、x・幅は `creditArea` のまま）にする。
        *   切り替えの行の矩形 `switcher: { prev, name, next }`（窓の内側の原点。`creditArea.y` の行。prev は左端・幅 `ARROW_W`、next は右端・幅 `ARROW_W`、name はその間で両側に `BUTTON_GAP`）を返す。
        *   `createDebugLayout(enemyCount, upgradeCount, deckCount, heroCount)` の戻り値を、カテゴリごとの項目に分ける（各カテゴリの矩形は、そのカテゴリの領域の中身の左上が原点で y = 0 から積む。部品の大きさ・間・横の並べ方・今の順で隣どうしだった部品の間は今のまま）:
            *   `progress`: `stageLabel`・`actButtons`・`stageButtons`・`lineupIntroButton`・`lineupLabel`・`lineupRows`
            *   `enemy`: `enemyLabel`・`enemyRows`・`intentLabel`・`intentChoices`・`battleTurn`・`enemyHp`・`enemyButtons`・`enemyPartButtons`・`enemyMinionButtons`・`enemyStockButtons`・`enemySiegeButtons`（敵の HP の表示は `battleTurn` の下。今の城の HP の段が抜けた分を詰める）
            *   `own`: `troopNote`・`troopSliders`・`castleHp`・`castleButtons`・`jokerLabel`・`jokerButtons`（城の HP は修理の兵のスライダーの下、ジョーカーは城の HP のボタンの下。どちらも間は `GAP`）
            *   `upgrades`: `upgradeLabel`・`upgradeButtons`・`upgradeAddButtons`
            *   `heroes`: `heroLabel`・`heroUnlockAll`・`heroRows`
            *   `display`: `fpsCheckbox`・`fpsValue`・`bakeCheckbox`
            *   ほかに `switcher` と `area`。`ruleTop` はやめる。
            *   カテゴリの項目名は `debugCategory.js` の `DEBUG_CATEGORIES` の識別子と同じにする（`rules` は `debugRuleLayout` で求めるので項目を持たない）。`js/view/` から `js/scenes/` は import しない（識別子をそろえることを JSDoc に書く）。
        *   `debugRuleLayout(groupSizes)`: 引数 `ruleTop` をやめ、y = 0 から積む（元に戻すボタン → 組ごとの見出しとスライダー。積み方は今のまま）。
        *   `DebugLayout` の typedef、`createDebugLayout`・`debugRuleLayout` の JSDoc、先頭の責務定義（切り替えの行とカテゴリごとの領域の配置を持つこと。3行以内）を新しい形に書き直す。`DEBUG_FPS_POSITION` は変えない。
        *   このタスクの後、タスク5 が終わるまで `debugTab.js`・`debugRuleSliders.js` は古い形を使っていて DEBUG タブは動かない（構文チェックと `node tools/check.mjs` は通す）。

*   [x] タスク4: ルールのカテゴリを敵の組ごとの領域で作る
    *   **監査** : あり（領域の組み方と出し方の決まり、ファイルをまたぐ）
    *   **対象ファイル** :
        *   `./js/scenes/debugRuleSliders.js` : 更新
        *   `./js/scenes/boardDebug.js` : 更新（`ruleGroups` のドキュメントコメントだけ。コードは変えない）
    *   **作業内容** :
        *   `boardDebug.js` の `ruleGroups()` の JSDoc に「敵の組の `group` は、その敵の種類の識別子（`enemyTypeId()`・`enemyChoices()` の `typeId` と同じ値）」と書き足す。ほかの行・コードは変えない。
        *   `debugRuleSliders.js` の `addRuleSliders(area, debug, ruleTop)` を、領域1つに「元に戻すボタン・渡された組の並びの見出しとスライダー」を足す下請け（例: `addRuleGroups(area, debug, groups)`。配置は `debugRuleLayout(groups の項目の数)`）に変える。見出しの文字・スライダーの作り方（`addRuleSlider`・`unitRange`・`RULE_SLIDERS`・`RULE_FORMATS`）は変えない。
        *   ルールのカテゴリを足す口 `addRuleCategory(tab, debug, areaRect, shown)` を足して export する（JSDoc）。`tab` は DEBUG タブのオブジェクト、`areaRect` はカテゴリの領域の矩形（`createDebugLayout` の `area`）、`shown` はルールのカテゴリが選ばれているかを返す関数（読むだけ）。
            *   `debug.ruleGroups()` を1回読み、敵でない組（`enemyName` が null。順のまま）と敵の組に分ける。
            *   敵の組ごとに `tab.addScroll({ ...areaRect, visible: () => shown() && debug.enemyTypeId() === group.group })` を足し、その領域に「敵でない組 + その敵の組」を下請けで足す。
            *   敵でない組だけの領域を1つ足し、`visible` は `shown()` かつ今の敵の識別子がどの敵の組の `group` にも当たらないとき。
            *   `visible` は読むだけで状態を変えない（`draw` から呼ばれる）ことを JSDoc に書く。隠した部品も中身の高さに数えるので、1本の領域で組ごとに隠さず、敵の組ごとに領域を重ねる理由も JSDoc に書く。
        *   先頭の責務定義を「ルールのカテゴリ（敵の組ごとに重ねた領域。元に戻すボタン・城・★の抽選・激昂の組と、その敵の組）を DEBUG タブに足し、盤面のデバッグの口につなぐ。スライダーの範囲の表を持つ」の趣旨に書き直す（3行以内。ルール層は import しない）。
        *   このタスクの後も、タスク5 が終わるまで `debugTab.js` は古い口を呼んでいる。

*   [x] タスク5: DEBUG タブに切り替えの行とカテゴリごとの領域を組む
    *   **監査** : あり（タブの組み立ての作り替え、状態の読み書きの場所）
    *   **対象ファイル** :
        *   `./js/scenes/debugTab.js` : 更新
    *   **作業内容** :
        *   import を変える: `debugCategory.js` の `DEBUG_CATEGORIES`・`debugCategoryIndex`・`isDebugCategory`・`stepDebugCategory`、`debugRuleSliders.js` の `addRuleCategory`、`debugText.js` の `debugCategoryText`。
        *   切り替えの行を足す関数（例: `addCategorySwitcher(tab, switcher)`。JSDoc）: タブに直接、「←」ボタン（`label: DEBUG_TEXT.categoryPrev`、`onPress: () => stepDebugCategory(-1)`）、カテゴリ名の表示（`label: () => debugCategoryText(DEBUG_CATEGORIES[debugCategoryIndex()], debugCategoryIndex(), DEBUG_CATEGORIES.length)`、`read: () => ''`）、「→」ボタン（`label: DEBUG_TEXT.categoryNext`、`onPress: () => stepDebugCategory(1)`）を足す。
        *   `buildDebugTab` を作り替える: 配置を求め、切り替えの行を足し、カテゴリごとに `tab.addScroll({ ...layout.area, visible: () => isDebugCategory(id) })` を足して、そのカテゴリの部品を足す関数を呼ぶ。ルールは `addRuleCategory(tab, debug, layout.area, () => isDebugCategory('rules'))`。
        *   カテゴリごとの部品を足す関数を分ける（それぞれ JSDoc。中身は今の `buildDebugTab` の該当部分をそのまま移し、矩形だけ `layout.<カテゴリ>.<項目>` に替える）: 進行（`close` を受ける。「始まりの場面を出す」）、敵、自軍（兵の数・城の HP（`addHpControls`）・ジョーカー）、強化（`close` を受ける。「3択を出す」「ACT バフを出す」）、英雄（`heroIds` を受ける）、表示（FPS のチェックボックス・FPS の値・焼き付けのチェックボックス）。部品の `label`・`read`・`write`・`format`・`enabled`・`onPress`・範囲は変えない。
        *   先頭の責務定義を新しい形に書き直す（3行以内。例: DEBUG タブ（MenuTab）を作る。一番上にカテゴリの切り替えの行（debugCategory.js の選んでいるカテゴリを前後へ移す）、その下にカテゴリごとの領域を重ねて今のカテゴリだけを出し、部品を盤面のデバッグの口・英雄の記録の口（heroStore.js）・FPS の表示・焼き付けの設定（troopBakes.js）につなぐ。ルール層は import しない）。`buildDebugTab`・`createDebugTab` の JSDoc も新しい形に書き直す（カテゴリを変えるのは「←」「→」の `onPress` の中だけ、`visible` は読むだけであることを含む）。
        *   `TROOP_SLIDER`・`TURN_SLIDER`・`HP_LOW`・`STAGE_STEPS`・`ACT_STEPS`・`MINION_STEP`・`STOCK_STEP`・`TROOP_KINDS` の値は変えない。

*   [x] タスク6: JSDoc の記載漏れの確認と検証
    *   **監査** : なし（確認と検証だけ）
    *   **対象ファイル** :
        *   タスク1〜5 の対象ファイル（直すのは記載漏れがあったときのコメントだけ）
    *   **作業内容** :
        *   タスク1〜5 で足した・変えた関数・定数・型に JSDoc の漏れがないこと、先頭の責務定義が3行以内で新しい形に合っていることを確かめる。
        *   変更した .js それぞれに `node --input-type=module --check < <ファイル>` を実行し、`node tools/check.mjs` が `OK` を出すことを確かめる。
        *   旧い口（`ruleTop`・`addRuleSliders`）を呼ぶ所が残っていないことを grep で確かめる。
        *   開発資料に影響が判明したら、資料本体は直さず『開発資料の更新予定』欄に追記する。

*   [x] タスク7: 作業レポートを完成させる
    *   **監査** : なし（レポートの記入だけ）
    *   **対象ファイル** :
        *   `./_log/res/261211_0959_RES_Interrupt_デバッグの窓をカテゴリで切り替える.md` : 更新
    *   **作業内容** :
        *   「4. 詳細作業内容」の各タスクの欄を記入し、「5. 懸念事項・要確認ポイント」に実装で気づいた点を足す。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: カテゴリの名前と切り替えの行の文字を足す
*   **作業内容** :
    *   `js/view/debugText.js` に `DEBUG_TEXT.categoryPrev`（'←'）・`categoryNext`（'→'）（型の JSDoc も）、凍結表 `DEBUG_CATEGORY_TEXT`、関数 `debugCategoryText(id, index, count)`（「進行 1/7」の形。表にない識別子は識別子そのもの）を足した。先頭の責務定義に「カテゴリの名前」を足した（3行以内）。構文チェックは通した。

### タスク2: 選んでいるカテゴリの持ち主を作る
*   **作業内容** :
    *   新規 `js/scenes/debugCategory.js` を作った。`DEBUG_CATEGORIES`（凍結）、モジュール変数 `categoryIndex`（初め 0）、`debugCategoryIndex()`・`isDebugCategory(id)`（読むだけ）・`stepDebugCategory(delta)`（回り込み、負でも収める）。何も import しない。先頭の責務定義は3行以内。すべてに JSDoc を付けた。

### タスク3: DEBUG タブの配置をカテゴリごとに分ける
*   **作業内容** :
    *   `js/view/debugLayout.js` を更新。`SWITCH_H`（= `BUTTON_H`）・`ARROW_W`（88）を足し、`AREA` を切り替えの行の下に変え、`SWITCHER`（prev・name・next）を足した。`createDebugLayout` の戻り値を `area`・`switcher`・`progress`・`enemy`・`own`・`upgrades`・`heroes`・`display` に分け、各カテゴリを y = 0 から積み直した（部品の大きさ・間・横の並べ方は今のまま。敵の HP は `battleTurn` の下、城の HP は修理の兵の下、ジョーカーは城の HP のボタンの下）。`ruleTop` をやめ、`debugRuleLayout(groupSizes)` は y = 0 から積む。typedef・JSDoc・先頭の責務定義を書き直した。構文チェックと `node tools/check.mjs`（OK）は通した。

### タスク4: ルールのカテゴリを敵の組ごとの領域で作る
*   **作業内容** :
    *   `boardDebug.js` の `ruleGroups()` の JSDoc に、敵の組の `group` は `enemyTypeId()`・`enemyChoices()` の `typeId` と同じ値、と書き足した（コードは変えていない）。
    *   `debugRuleSliders.js`: `addRuleSliders` を、領域1つに元に戻すボタンと渡された組の並びを足す非公開の `addRuleGroups(area, debug, groups)` に変え（配置は `debugRuleLayout(項目の数)`）、公開の `addRuleCategory(tab, debug, areaRect, shown)` を足した。敵の組ごとに `visible: shown() && enemyTypeId() === group` の領域を足し、敵でない組だけの領域（`visible`: `shown()` かつ今の敵がどの敵の組にも当たらない）も1つ足す。JSDoc に、`visible` は読むだけであること、組ごとに領域を重ねる理由を書いた。先頭の責務定義を書き直した（ルール層は import しない）。構文チェックと `node tools/check.mjs`（OK）は通した。`debugTab.js` は古い口 `addRuleSliders` を呼んだままで、タスク5 で直す。

### タスク5: DEBUG タブに切り替えの行とカテゴリごとの領域を組む
*   **作業内容** :
    *   `js/scenes/debugTab.js` を更新。import を `debugCategory.js`・`addRuleCategory`・`debugCategoryText` に替え、切り替えの行を足す `addCategorySwitcher`（←・カテゴリ名・→。カテゴリを変えるのは `onPress` の中だけ）と、カテゴリごとの部品を足す `addProgressItems`（close を受ける）・`addEnemyItems`・`addOwnItems`・`addUpgradeItems`（close を受ける）・`addHeroItems`（heroIds を受ける）・`addDisplayItems` に分け、`buildDebugTab` はカテゴリごとに `tab.addScroll({ ...layout.area, visible: () => isDebugCategory(id) })` を足してこれらを呼び、ルールは `addRuleCategory` を呼ぶ形に作り替えた。部品の中身・範囲の定数は変えず、矩形だけ `layout.<カテゴリ>.<項目>` に替えた。先頭の責務定義と `buildDebugTab`・`createDebugTab` の JSDoc を書き直した。構文チェックと `node tools/check.mjs`（OK）は通した。

### タスク6: JSDoc の記載漏れの確認と検証
*   **作業内容** :
    *   タスク1〜5 の対象 6 ファイルの JSDoc と先頭の責務定義（3行以内）を確認し、漏れなし。監査で見つかった2点をコメントだけ直した: `debugTab.js` の `buildDebugTab` の `@param close` に「ACT バフを出す」を足した。`boardDebug.js` の `ruleGroups()` の `@returns` に「激昂」を足した。
    *   6 ファイルすべての構文チェック OK、`node tools/check.mjs` は OK。`ruleTop`・`addRuleSliders` は `js/` に残っていない。開発資料への影響なし。

### タスク7: 作業レポートを完成させる
*   **作業内容** :
    *   「4. 詳細作業内容」のタスク1〜7 の欄を記入し、「5. 懸念事項・要確認ポイント」にタスク3〜6 で気づいた点（関係範囲外で読んだ物、部品の数、ルールのカテゴリのスクロール位置、新しいゲームでのカテゴリ、ホイール、自軍の高さ、発注者に見てほしい所）が揃っていることを確認した。追加の懸念はなし。コードは変えていない。
    *   通しの監査の指摘の修正（コメントと RES だけ）: 4章末尾の重複見出し「開発資料の更新予定」を削除し、2章の欄に「タスク6 の確認でも影響なし。」を足した。`boardDebug.js` の `ruleGroups()` の JSDoc 1行目に「激昂」を足した。`debugTab.js` のコメントの名前を `progress.stageButtons`・`progress.actButtons`・`own.troopSliders` に直した。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの**: 敵の組の識別子と敵の種類の識別子が同じかを確かめるため、ルール層の `js/rules/debugRules.js` の `ruleGroups`・`isEnemyGroup`（`config.enemies` の鍵で敵の組を見分ける）、`js/rules/debugControls.js` の `enemyChoices`、`js/rules/Game.js` の `spawnEnemy` 周辺（grep で数行）を読んだ。また、組ごとの項目の数を知るため、`node` で `ruleGroups(structuredClone(RULES))` と `enemyChoices` を一時のスクリプト（作業用フォルダ。リポジトリの外）で出した。結果: 敵でない組は 城 1・★の抽選 4・激昂 2、敵の組は 19 種類すべてにあり 3〜14 本、組の識別子は `enemyChoices` の `typeId` と同じ。`js/view/menuLook.js` の `drawValue`（左に項目名・右に値）も、カテゴリ名の表示の形を決めるために読んだ。ルール層は変えない。
*   **タスク3〜5 の間は DEBUG タブが動かない**: 配置の形（タスク3）とルールの口（タスク4）を先に変えるので、タスク5 が終わるまで `debugTab.js` は古い形を呼ぶ。通しの確認はタスク5 の後（タスク6）に行う。
*   **部品の数**: ルールのカテゴリは敵でない組（見出し 3・スライダー 7・元に戻すボタン 1）を敵の組ごとの領域（19＋敵でない組だけの1）に重ねて作るので、部品の数は今より約 220 増える（描かれ押されるのは出ている領域の部品だけ）。窓を開く時の重さに差が出ないかを見てほしい。
*   **ルールのカテゴリのスクロールの位置**: 敵の組ごとの領域が位置を持つので、窓を開いている間に敵を切り替えると、ルールのカテゴリはその敵の領域の位置（初めは上端）で出る。元の敵に戻すと元の位置。カテゴリだけを行き来したときの位置は保たれる（要件1）。
*   **新しいゲームでのカテゴリ**: 「もう一度」・タイトルから始めた新しいゲームでも、前に選んだカテゴリのまま（ページを読み込み直したときだけ「進行」に戻る）。
*   **ホイール**: `MenuScene` は窓の `onWheel` を渡していないので、今と同じくホイールでは動かない（この REQ では変えない）。
*   **自軍のカテゴリの高さ**: 兵の数・城の HP・ジョーカーで中身の高さが領域の高さを少し越える見込み（数十の分だけスクロールする）。
*   **発注者に見てほしい所**（テストプレイ）:
    *   DEBUG タブの一番上に「← カテゴリ名 →」が出て、7つのカテゴリ（進行・敵・自軍・強化・英雄・ルール・表示）を左右で行き来でき、端で回り込む（表示で「→」→進行、進行で「←」→表示）。
    *   各カテゴリに要件2の項目だけが出て、今と同じく動く（スクロール中のスライダー・ボタンの押しやすさを含む）。
    *   ルールのカテゴリに、城・★の抽選・激昂と今の敵の組だけが出る。敵のカテゴリで敵を切り替えると組が替わる（ボスも同じ）。「ルールの値を元に戻す」は今と同じく全部を戻す。
    *   窓を閉じて開き直しても、最後に選んだカテゴリが出る。
