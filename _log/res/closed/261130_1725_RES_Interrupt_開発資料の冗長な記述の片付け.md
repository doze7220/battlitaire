# RES: 作業計画・作業レポート (Interrupt) : 開発資料の冗長な記述の片付け（資料にしかないものをソースのコメントへ移し、資料を入口の地図に縮める。ロジックは変えない）
* 参照元REQ: `./_log/req/261130_1725_Interrupt_開発資料の冗長な記述の片付け.md`

## 1. 作業目的
開発資料 `PROJECT_ARCHITECTURE.md` は、冒頭の記載方針（入口の地図。1章「層の地図」・2章「責務の持ち主」・3章「ソースの引き方」の3つだけ・5,000 字まで）の前の章立て（1章 プロジェクトフォルダ構造・2章 データ構造・3章 処理フロー・4章 各モジュールの責務リファレンス）のまま、約 19.7 万字ある。
本作業では、資料にしかない記述のうちコードを読む人に要るものを、`js/` の各ファイルの先頭の責務定義とドキュメントコメントへ移し（`PROJECT_CONSTITUTION.md` 3章「決まりと手順はソースに書く」「責務の持ち主を守る」）、そのうえで資料を入口の地図の3つの章に縮める。コードのロジック（実行される行）は1行も変えない。資料とソースのコメントを合わせて読めば、今の資料から読み取れる仕様の中身（ゲームの決まり・状態の形・処理の順・ファイルの責務・ファイルをまたぐ決まり・足すときの手順）が、要件4の範囲を除いてすべて読み取れる状態を保つ。

## 2. アーキテクチャ設計

### 要件1: 資料を入口の地図の3つの章に縮める
* 縮めるのはタスク18だけが行う（`.js` は変えない）。新しい資料は「冒頭（記載方針・`_log/dir/` の注意・エンジンの資料の注意）」「1. 層の地図」「2. 責務の持ち主」「3. ソースの引き方」だけで、全体（冒頭を含む）5,000 字まで。
* 1項目（箇条1つ・表の1行）は表示で3行または300字まで。コードの名前は識別子のまま。経緯・予定・DIR・REQ・RES への参照は書かない。
* 新しい章の項目の元は、下の振り分けの表で「冒頭に残す」「1章」「2章」「3章」とした行。たたき台は下の「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」。

### 要件2: 消す前に、資料にしかないものをソースへ移す
* コメントを移すタスク（タスク1〜15）が、振り分けの表で自分の受け持ちの行を、移し先のコメントと突き合わせ、書いてないものだけを書き足す。`PROJECT_ARCHITECTURE.md` は変えない。
* **複数のファイルに書き足す手順の置き方（全部の手順でそろえる）**: その種類の一覧・表を持つファイルの**先頭の責務定義の JSDoc のすぐ後**に、種類ごとに独立した JSDoc ブロックを1つ置く。形は次のとおり（先頭の責務定義そのものは3行以内のまま変えない）。1つのファイルが複数の種類の表を持つ場合（`js/rules/config.js` の敵・強化・点の項目）は、このブロックを種類ごとに並べる。**空行は足さない**: ブロックは先頭の責務定義のコメントの直後に空行を挟まずに続け、ブロックとブロックの間にも空行を入れない（`.js` に足すのはコメントの行だけ。要件5）。
  ```
  /**
   * 足すときに書き足す所（<種類の名前>）:
   * - <ファイル> の <表・関数> に1行（<項目>）。
   * - …（条件つきの行は「<条件>ときは」で始める）
   */
  ```
  手順を置くファイルは次のとおり（ほかのファイルに手順を置かない。ほかのファイルのコメントから指すときは「`js/rules/config.js` の先頭の『足すときに書き足す所（敵の種類）』を参照」の形にする）。
  * `js/rules/config.js`: 敵の種類・強化の種類・点の項目（タスク1）
  * `js/rules/upgradeEffects.js`: 強化の効き方の種類（タスク3）
  * `js/rules/enemyBehaviors.js`: 行動の決まりの種類（タスク5）
  * `js/rules/columnMarks.js`: 列の印の種類（タスク2）
  * `js/rules/suspendData.js`: 中断データの項目（`FIELDS`）（タスク7）
  * `js/view/spriteView.js`: スプライト（足す・描き直して差し替える）（タスク11）
  * 手順のブロックにしないもの: `js/scenes/debugModeLayer.js` は種類の一覧・表を持たないので、「`Engine.changeScene` で切り替わるシーンを足すときは `draw` の頭で `drawDebugModeLayer` を呼ぶ」は、`drawDebugModeLayer` のドキュメントコメントに「この順に呼ぶ」型の決まりとして書く（タスク15）。`js/scenes/menuTabs.js` の「DEBUG タブは呼ぶ側が一覧の後ろに足す」も、`createMenuTabs` のドキュメントコメントに書く（タスク15）。
* 決まりの置き場（「この順に呼ぶ」「〜だけが読む」など）は、その決まりを**守る側**の関数・型のドキュメントコメント。守る所が複数なら1か所を正とし、ほかは「`ファイル` の `関数` のコメントを参照」。

### 要件3: 仕様の中身が変わって見える箇所は、発注者に確かめてから直す
* 各タスクは、次に当たる箇所を**移さず・消さず**、そのタスクの「4. 詳細作業内容」の欄に「発注者に確かめる箇所」として、表 `| 振り分けの表の行 | 資料の今の文（要約可。識別子は原文のまま） | 移し先と書く文の案（または消す案） | 確かめる理由 |` で挙げる。
  * 資料の記述と、移し先のコメント（またはコード）の中身が食い違っているもの（値・条件・例外）。
  * 経緯の言い回しの中に、今の仕様の事実が混ざっていて、消すと事実が抜ける・意味が変わるもの。
  * ふさわしい移し先（守る側の関数・型・設定・表）が見つからないもの。振り分けの表の移し先が自分のタスクのファイルでないほうがよいと判断したもの。
  * 資料の3つの章に残すか、ソースへ移すか、判断が分かれるもの。
* タスク16（承認ポイント）で、実装統括AIが発注者に1件ずつ採否を確かめ、タスク16の欄に記録する。タスク17がソースの側を反映し、資料の側は振り分けの表の該当行に採否を書き込んでタスク18に引き継ぐ。

### 要件4: 次の作業で組み直す画面側のファイル
* **コメントを変えないファイル**（どのタスクも変えない）: `js/view/enemyFigures.js`・`js/view/hordePlaces.js`・`js/view/hordeSkins.js`・`js/view/minionPlaces.js`・`js/view/minionSkins.js`・`js/view/siegePlaces.js`・`js/view/layout.js`・`js/view/intentView.js`・`js/view/intentParts.js`・`js/view/battleText.js`・`js/anim/enemyShows.js`・`js/anim/battleAnimConfig.js`。
* 範囲の記述（敵の絵・群れ・子・うり坊・攻城兵器の位置・大きさ・並ぶ場所・待つ場所、城・自軍の兵の位置・大きさ、怒りマークの位置・大きさ、予告の札の描き分け・並び・文字・位置、攻防の演出のうち敵ごとに「どの見せ方を使うか」とその敵だけの値）は、ソースへ移さずに消すだけ（振り分けの表で「要件4（消すだけ）」）。
* 範囲の記述に**ファイルをまたぐ決まりや複数のファイルに書き足す手順**が含まれていたら、ソースへは移さず、振り分けの表で「要件4（次の作業で移す）」とし、タスク29の表に「次の作業で移す」として挙げる（資料の今の文と、移し先の見当）。座標・大きさなどの値そのものは挙げない。
* **範囲外の記述でも、移し先が上の12ファイルのどれかになるもの**は、同じ扱いにする（値・大きさは「消すだけ」、決まり・意味・手順は「次の作業で移す」）。ただし、範囲外のファイルに守る側があればそこへ移す（例: 敵の種類を足す手順は `config.js` に書き、そのうち上の12ファイルへの書き足しの行だけを「次の作業で移す」にする）。

### 要件5: 変えてよいファイルと所
* 変えてよいのは、`PROJECT_ARCHITECTURE.md`（タスク18・タスク30・タスク29b（発注者が採った反映）だけ）と、`js/` の各ファイルの先頭の責務定義・ドキュメントコメント（要件4のファイルを除く）と、本RESだけ。
* `.js` の差分は、コメントの行の追加・書き換えだけ。実行される行・行の並び・空行・字下げ・import の並び・識別子は変えない（コメントのブロックを足すための新しい行の追加はよい）。**`.js` に足すのはコメントの行だけで、空行は足さない**（手順のブロックも、先頭の責務定義のコメントの直後に空行を挟まずに続ける）。既存のコメントの言い回し・並びは、書き足す所の外は変えない。
* `_doc/`・`_log/` のほかのファイル・`oz/`・`assets/`・`index.html`・`tools/`・`PROJECT_CONSTITUTION.md` は変えない（`tools/makeSounds.mjs` は読むだけ）。
* 新しい事実・説明を足さない（今の資料にある記述を移す・縮めるだけ）。

### 要件6: 大きさの記録
* 縮める前の `PROJECT_ARCHITECTURE.md`: **197,385 字**（Python の `len`。UTF-8 で読み、改行 471 個を含む。改行を除くと 196,914 字。471 行。計画の時点のコミット `d5dd8cc`）。
* 縮めた後の文字数は、タスク30が同じ数え方で数えて、タスク30の欄に書く。

### 全タスク共通の作業の決まり（コメントを移すタスク・突き合わせのタスク）
1. **読む資料の範囲**: 振り分けの表のうち「タスク」欄に自分の番号（`T<n>`。`T<n>`＝タスクn）がある行だけ。突き合わせのタスク（タスク19〜28）は、タスクリストに書いた「対応するコメントを移すタスク」の番号が「タスク」欄にある行だけ。表の「L」は `PROJECT_ARCHITECTURE.md` の行番号（コミット `d5dd8cc` の内容。タスク18の前はファイルの今の内容と同じ。タスク18の後は `git show d5dd8cc:PROJECT_ARCHITECTURE.md` で読む）。1行が数千字の行があるので、行は次のように 400 字ずつに割って読む（`<N>` は行番号）。
   `cd /d/ozlab/battlitaire && PYTHONIOENCODING=utf-8 python -c "import sys;l=open('PROJECT_ARCHITECTURE.md',encoding='utf-8').read().split('\n')[int(sys.argv[1])-1];[print(l[i:i+400]) for i in range(0,len(l),400)]" <N>`
   1つの行が複数の表の行（例: B30a〜B30ac）に分かれているときは、表の「資料の項目」の書き出し・要約で自分の分を見分け、自分の分だけを扱う。
2. **移し先との突き合わせ**: 移し先のファイルの先頭の責務定義と該当する関数・型のドキュメントコメントを読み、資料の記述と同じ中身（言い回しが違っても中身が同じ）があれば「もとから書いてあった」とし、書き足さない。なければ書き足す。ファイルの一覧・索引のような記述は、各ファイルの先頭の責務定義に同じことがあれば「もとから」でよい。
3. **書き方**: 先頭の責務定義は3行以内に保ち、収まらない細部は主な関数・型のドキュメントコメントへ。足すのはコメントの行だけで、空行は足さない（要件5）。識別子は日本語に言い換えない。経緯（どの Phase で足した・変えたか、「〜のまま」「旧称」「今は〜（前は〜）」、「版◯で足した」）・予定（「後で差し替える」「試遊で決め直す」）・DIR・REQ・RES への参照・開発資料の章への参照は書かない。今の動き・今の事実・今の決まりは移す。
4. **自分のタスクのファイル以外は変えない**。振り分けの表の移し先が自分のファイルでも、守る側が別のファイルだと判断したら、書かずに要件3に挙げる。
5. **要件4のファイルは開かないでよい（変えない）**。表で「要件4」とある行は扱わない（タスク18・タスク29が扱う）。
6. **構文チェック**: 変更した `.js` ファイルごとに `node --input-type=module --check < <ファイル>`（`PROJECT_CONSTITUTION.md` 1章）。
7. **報告**: そのタスクの「4. 詳細作業内容」の欄に、表 `| 振り分けの表の行 | 結果 |`（結果は「書き足した: `ファイル` の `関数／型／先頭`」「もとから: `ファイル` の `関数／型／先頭`」「消すだけ（経緯・予定・重複）」「要件3へ」のどれか）と、「発注者に確かめる箇所」の表（なければ「なし」）と、構文チェックの結果を書く。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./` の `PROJECT_ARCHITECTURE.md`（開発資料）、`./js/rules/`（ルール層）・`./js/rules/behaviors/`（行動の決まりの種類ごとの実装）・`./js/anim/`（演出）・`./js/view/`（描画と配置）・`./js/scenes/`（シーンとその補助）・`./js/main.js`（起動）・`./js/audio/`（音の設定）・`./js/ui/`（バーチャルパッド）のコメント。
*   **関連する論理クラス**: 新しいクラス・ファイルは作らない。手順のブロックを置く表: `RULES`（`config.js`。`enemies`・`upgrades`・`scoreItems`）・`UPGRADE_EFFECTS`・`BEHAVIORS`・`MARK_KINDS`・`FIELDS`・`SPRITE_IDS`／`SPRITE_TABLE`。

### 参照する責務
*   `PROJECT_CONSTITUTION.md` 3章: ルールと画面の分離・調整値の一元化・乱数の受け渡し・ファイル先頭の責務定義（3行以内）・ドキュメントコメントの義務・**決まりと手順はソースに書く**（ファイルをまたぐ決まりは守る側の関数・型のコメント、複数ファイルの手順はその種類の一覧・表を持つファイルの先頭のコメント。開発資料には書かない）・**責務の持ち主を守る**。
*   今の資料の4章の層の行（`PROJECT_ARCHITECTURE.md` L248〜L258）の要約（新しい1章の元にもなる）:
    *   `js/main.js`: `Engine.start` の設定と起動時に1回だけ行う準備（`Storage.open`・音の読み込み・設定の反映・URL の `?debug`・FPS の表示の消去）、盤面・タイトル・メニュー・結果の画面などのシーンを作る関数。
    *   `js/rules/`: ルール（山札・捨て札・列・置けるかの判定・放つ計算・ゲージ・行動回数・敵の行動・攻防の計算・決着）とその設定、デバッグ用の操作、プレイ用の乱数の計算と中断データの形。`oz` や `js/` のほかのフォルダを import しない。Canvas・DOM・音・時間・`Math.random` を扱わない。
    *   `js/rules/behaviors/`: 行動の決まりの種類ごとの実装（1種類 = 1ファイル。一覧は `enemyBehaviors.js`）。
    *   `js/scenes/`: シーン（`Scene` の継承）とその補助（`Scene` を継承しない）。入力を受けてルール層の操作を呼ぶ・`anim` の時間を進める・`view` を呼んで描く・効果音と BGM を鳴らす（`Sound` を呼ぶのは `soundCues.js`・`bgmCues.js` だけ）。
    *   `js/view/`: 描き方・画面の配置・座標からの当たり判定・描き方の資源（兵の焼き付け `troopBakes.js`。`oz` の import はここの `CanvasCache` だけ）。ゲームの状態を変えない。`Sound` を import しない。
    *   `js/anim/`: 時間で進む見た目の動きと補間、音を合わせるきっかけを答えること。描画しない。`Sound` を import しない。`js/view/` の実行時の import は `campSlots.js`・`figureScale.js`・`bodyPoints.js` だけ。
    *   `js/audio/`: 効果音と BGM の名前とパスの一覧・音量・BGM のフェードと待ち時間・戦闘の曲の表。何も import しない。
    *   `js/ui/`: 土台から残したバーチャルパッド（使わない）。
*   各タスクが扱うファイルの責務は、そのファイルの先頭の責務定義（3章の引き方のコマンドで並べて読める）を正とする。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
本作業そのものが資料の作り直しである。タスク18が、振り分けの表と発注者の採否に従って、次のたたき台を直して書く（項目の言い回し・取捨はタスク18が要件1の形と 5,000 字に合わせて決める。下は今の資料・コードで確かめた中身）。
*   **冒頭**: 今の L1〜L2（見出し）・L4〜L9（記載方針）・L11（`_log/dir/` の注意）・L13（エンジンの資料の注意）をそのまま残す。L15（エンジンのどの機能をどこで使っているか）は消す。
*   **1. 層の地図**（フォルダごとに1行と、import してよい向き。向きの例外はファイル名だけ）:
    *   `index.html`: ページ（import map（`oz` → `./oz/index.js`・`assets/` → `./assets/`）・canvas・`js/main.js` の読み込み・CSS）。
    *   `oz/`: エンジン（OZ Engine）。`PROJECT_CONSTITUTION.md` 3章のとおり扱う。
    *   `js/main.js`: 起動とシーンを作る関数。import: `oz`・`js/scenes/`・`js/rules/`・`js/audio/`。
    *   `js/rules/`: ルール層（状態・操作・計算・設定）。import は `js/rules/` の中だけ。`js/rules/behaviors/`: 行動の決まりの種類ごとの実装。
    *   `js/scenes/`: シーンとその補助（入力・段階の管理・保存・音のきっかけ）。import: `oz`・`js/rules/`・`js/view/`・`js/anim/`・`js/audio/`。
    *   `js/view/`: 描き方・画面の配置・当たり判定。import は `js/view/` の中だけ（例外: `spriteView.js` → `assets/sprites/`、`troopBakes.js` → `oz`）。`js/rules/`・`js/anim/` は JSDoc の型の参照だけ。
    *   `js/anim/`: 時間で進む見た目の動き。import は `js/anim/` の中だけ（例外: `js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js`）。ほかは JSDoc の型の参照だけ。
    *   `js/audio/`: 音の設定の値（何も import しない）。`js/ui/`: 土台から残したバーチャルパッド（使わない）。
    *   `assets/sprites/`（スプライトJS）・`assets/sounds/`（効果音）・`assets/bgm/`（BGM）・`assets/icon/`（WEB アイコン。`index.html` の `link`）・`assets/images/`。
    *   `tools/`（開発用のスクリプト。実行時に読まない）・`_doc/`（発注者・設計AI用の資料）・`_log/`（REQ / RES）・`.claude/`（Claude Code の設定）。
*   **2. 責務の持ち主**（「概念 → 持ち主のファイル（ほかで書かない・呼ばないもの）」。計画の時点で grep で持ち主の外にないことを確かめた（5章））:
    *   プレイ用の乱数 → `Math.random` を呼ぶのは `js/scenes/playRng.js` の `newPlayRng`、状態を戻せる乱数の計算は `js/rules/rng.js`。ルール層は渡された乱数だけを使う。
    *   日付 → 端末の日付を読むのは `js/scenes/dateSeed.js`（`todaySeed`）。呼ぶのは `js/main.js` の `createBoard`。
    *   URL・デバッグの入口 → URL を読むのは `js/main.js` の `isDebugQuery`。ほかは `Engine.debug` を読む。
    *   保存 → `Storage` を呼ぶのは `js/main.js`（`Storage.open`）と `js/scenes/settingsStore.js`・`suspendStore.js`・`bestStore.js`。中断データの形は `js/rules/suspendData.js`、ベストの形は `js/rules/bestScores.js`。
    *   音 → `Sound` を呼ぶのは `js/scenes/soundCues.js`・`bgmCues.js`。音の名前・音量・曲の表は `js/audio/soundConfig.js`。
    *   スプライト → `assets/sprites/` を import するのは `js/view/spriteView.js`。キャンバスキャッシュ（`CanvasCache`）→ `js/view/troopBakes.js`。
    *   当たり判定 → `js/view/layout.js` の `hitTest`・`titleHitTest`・`turnHitTest`・`howToHitTest`、`resultLayout.js`、`upgradeChoiceLayout.js`（`Engine.addButton` は使わない）。画面の配置の値 → `js/view/layout.js` など。
    *   ルールの調整値 → `js/rules/config.js`（`RULES`）。演出の時間 → `js/anim/animConfig.js`・`bannerConfig.js`・`battleAnimConfig.js`。
    *   攻防の結果 → `js/rules/battle.js` の `computeBattle`（呼ぶのは `enemyBattle.js` の `resolveEnemyBattle`）。演出は出来事を写すだけで計算し直さない。
    *   ステージの加算 → `js/rules/stageBonus.js`。激昂の倍率 → `js/rules/enemyRage.js`（予告の量にかけるのは `enemyIntent.js`、兵器の威力は `enemySiege.js`）。束の補正の式 → `js/rules/release.js`。敵の行動の形 → `js/rules/enemyActions.js`。
    *   敵の仕組みの呼び合わせ → `js/rules/enemyTurn.js`・`enemyBattle.js` の表（`Game.js` に書かない）。
    *   デバッグの状態の書き換え → `js/rules/debugControls.js`・`debugRules.js`（呼ぶのは `js/scenes/boardDebug.js`）。
    *   演出のきっかけの時刻 → `js/anim/battleTimeline.js`（そのほかの「式はここだけ」はそのファイルの先頭のとおり。兵器の段は要件3の確認の結果に従う）。
*   **3. ソースの引き方**:
    *   全ファイルの先頭の責務定義を並べて読むコマンド（Git Bash。計画の時点で 206 ファイルが出ることを確かめた。タスク18が実際に動かして確かめる）: `for f in $(git ls-files 'js/*.js'); do echo "== $f"; sed -n '0,/\*\//p' "$f"; done`
    *   複数のファイルに書き足す手順を持つファイル: `js/rules/config.js`（敵の種類・強化の種類・点の項目）・`js/rules/upgradeEffects.js`（効き方）・`js/rules/enemyBehaviors.js`（行動の決まり）・`js/rules/columnMarks.js`（列の印）・`js/rules/suspendData.js`（中断データの項目）・`js/view/spriteView.js`（スプライト）。シーンを足すときの決まりは `js/scenes/debugModeLayer.js` の `drawDebugModeLayer`。
    *   ソースに置き場のない約束: 識別子と画面の名前の対応（スート `sword`＝剣・`shield`＝盾・`potion`＝ハンマー・`muscle`＝金貨、ゲージ `heal`＝修理、`phase`＝画面の「ターン」。コード・コメントは識別子の側の呼び名で書く）。
*   各タスクの実行時に影響が判明した場合は、この欄へ追記する。
*   **完了の記録（タスク30）**: 資料は冒頭と1〜3章に縮め済み（タスク18・タスク29b）。縮める前 197,385 字 → 縮めた後 4,292 字（Python の `len`・改行を含む）。

### 振り分けの表
* 表の「L」は `PROJECT_ARCHITECTURE.md`（コミット `d5dd8cc`）の行番号。「タスク」の `T<n>` はタスクn。今の章の記述は、どの行もタスク18が消す（「冒頭に残す」「1章」「2章」「3章」の行はタスク18が新しい章に書き直す）。
* 「ソースへ移す」の移し先は見当。タスクは移し先のコメントと突き合わせ、もとから書いてあれば書き足さない。「要件4（次の作業で移す）」の行はタスク29が表に挙げる。1つの行に複数のタスクが書いてある場合、各タスクは「振り分け」欄で自分の番号（`（T<n>）`）が付いた移し先・中身だけを扱う（番号の付いていない行は、自分のタスクのファイルに当たる移し先だけを扱う）。
* 発注者の採否（タスク16）で扱いが変わった行は、タスク17がこの表の「採否」列に書き込む（空欄は採否なし）。

#### 冒頭（L1〜L15）
| ID | 資料の項目 | 振り分け | タスク | 採否 |
| --- | --- | --- | --- | --- |
| A1 | L1〜L2 見出し「PROJECT_ARCHITECTURE.md」「バトリティア 入口の地図」 | 冒頭に残す | T18 | |
| A2 | L4「本資料は、AIが本プロジェクトのソースを読み始めるための入口の地図である…」 | 冒頭に残す（記載方針） | T18 | |
| A3 | L5〜L9 箇条「書くのは次の3つだけ」「大きさの目安は 5,000 字まで」「ソースに書くもの」「経緯は書かない」「重複させない」 | 冒頭に残す（記載方針） | T18 | |
| A4 | L11「※ `_log/dir/` は本資料に記載しない…」 | 冒頭に残す | T18 | |
| A5 | L13「ゲームの REQ で参照してよいエンジンの資料は `oz/ENGINE_API.md` だけ…」 | 冒頭に残す（エンジンの資料の注意） | T18 | |
| A6 | L15 エンジンのどの機能（`CanvasCache`・`Ui`・`Storage`・FPS・開発モード）をどこで使っているかの段 | 移さずに消す（`import ... from 'oz'` で引ける） | T18 | |
| A7 | L15 の中の今の事実「FPS の表示は起動の直後に消す（`js/main.js`）」 | ソースへ移す（`js/main.js` の先頭・`Engine.start` の直後の処理のコメント） | T15 | |
| A8 | L15 の中の今の事実「キャンバスキャッシュで兵の群れ（兵・ゴブリン・オーガ・シールド・炎。自軍の3種は `:auto`・`:elite` の焼き付けも持つ）とシールドマークを焼き付けで描く（`troopBakes.js`。盤面のシーンが作り・手放す）」 | ソースへ移す（`js/view/troopBakes.js` の先頭・`openTroopBakes`。`:auto`・`:elite` は `js/view/troopView.js` の `createTroopBakes`） | T12 | |
| A9 | L15「開発モード（起動設定 `debug`・`Engine.debug`）は URL の `?debug` で使っている」 | 重複（D4a の2章の行と `js/main.js` の `isDebugQuery`）。消す | T18 | |

#### 1章 プロジェクトフォルダ構造（L17〜L60）
| ID | 資料の項目 | 振り分け | タスク | 採否 |
| --- | --- | --- | --- | --- |
| B1 | L17 区切り線・L19 見出し「1. プロジェクトフォルダ構造」 | 移さずに消す（章立ての変更） | T18 | |
| B2 | L20「AIは新規にファイルを作成…4章を唯一の正解（SSOT）とし…」 | 移さずに消す（今の4章を指す古い方針。新しい冒頭の記載方針が代わる） | T18 | |
| B3 | L22〜L23・L50 ツリーの枠（```・`battlitaire/`） | 移さずに消す（1章は箇条で書く） | T18 | |
| B4 | L24 `index.html`（import map と canvas） | 1章（`index.html` の1行。B23・E2 と合わせる） | T18 | |
| B5 | L25〜L30 `oz/` と中（`ENGINE_API.md`・`VERSION`・`FINGERPRINTS.txt`・`index.js`・`src/`） | 1章（`oz/` の1行だけ）。中の各ファイルの扱いは `PROJECT_CONSTITUTION.md` 3章と重複するので消す | T18 | |
| B6 | L31〜L32 `js/`・`main.js`（起動） | 1章 | T18 | |
| B7 | L33 `rules/`（ルール層。エンジン・画面に依存しない） | 1章 | T18 | |
| B8 | L34 `rules/behaviors/`（1種類 = 1ファイル。種類の一覧は `rules/enemyBehaviors.js`） | 1章（一覧のファイル名は3章の手順のファイルに含める） | T18 | |
| B9 | L35 `scenes/` | 1章 | T18 | |
| B10 | L36 `view/` | 1章 | T18 | |
| B11 | L37 `anim/` | 1章 | T18 | |
| B12 | L38 `audio/` | 1章 | T18 | |
| B13 | L39 `ui/`（エンジンの `Ui` とは別物） | 1章 | T18 | |
| B14 | L40〜L41 `assets/`・`images/` | 1章 | T18 | |
| B15 | L42 `icon/`（4つのファイル名。`index.html` の `link` で指定） | 1章（ファイル名の並びは消し、`index.html` の `link` で指定する、だけ） | T18 | |
| B16 | L43 `bgm/` | 1章 | T18 | |
| B17 | L44 `sounds/`（WAV は `tools/makeSounds.mjs` の仮の音、mp3 は発注者が用意） | 1章 | T18 | |
| B18 | L45 `sprites/`（エディタの書き出しと手で書いた仮のスプライト） | 1章 | T18 | |
| B19 | L46 `tools/` | 1章 | T18 | |
| B20 | L47 `_doc/` | 1章 | T18 | |
| B21 | L48 `_log/` | 1章 | T18 | |
| B22 | L49 `.claude/` | 1章 | T18 | |
| B23 | L52 import map（`oz` → `./oz/index.js`、`assets/` → `./assets/`） | 1章（`index.html` の行に含める） | T18 | |
| B24 | L53 WEB アイコンの `rel` とサイズ | 移さずに消す（`index.html` の `link` にある。`index.html` は変えない） | T18 | |
| B25a | L54「`assets/sprites/` のスプライトは `js/view/spriteView.js` だけが import」（末尾の `effect_fire.js`・`effect_hit.js` も同じ） | ソースへ移す（`spriteView.js` の先頭にもとからあるかを T11 が確かめる）。2章（スプライトの持ち主） | T18・T11 | |
| B25b | L54「向きを変えるために回さず、描いた向きのまま描く（`drawTroopFigure` の `tilt`・`enemyView.js` の `applyFootPose` で傾け・縮めるのはよい）」「絵の敵は左（城の方）を向いて描く」「群れの敵は兵1体の絵を群れで並べる・猪の親子は両方」「基準点は体の中ほど・地面に立たせるときは `maxY` を足元にそろえる」 | ソースへ移す（`js/view/spriteView.js` の先頭の手順のブロック「足すときに書き足す所（スプライト）」） | T11 | タスク16 #21: 消す |
| B25c | L54「絵の範囲は凍結した表に持ち、描く位置・大きさには `bounds` を使わない（焼き付けの範囲だけ `troopFigureBakeBounds`）」「差し替えたら表の値を新しい `bounds` に合わせる」「今の表と `bounds` の差（炎・ヒットマーク・背景は同じ、城・巨人・ネクロマンサー・ゴーレム・ドラゴンは約 1、剣・盾・ハンマー・金貨は約 2〜3、兵・侵略軍の兵・ゴブリン・骸骨・亡者・オーガは表が x ±99・y ±98、`bounds` が x ±106・y ±105）」「合わせると約 7% 小さくなるので今の値のまま残す」「兵らを描き直して差し替えるときは表を `bounds` に合わせ、`layout.js` の `TROOP_SIZE` も見直す」 | ソースへ移す（`spriteView.js` の `SPRITE_TABLE` の JSDoc。差し替えの手順の部分は先頭の手順のブロック）。「前の書き出しの値」は経緯として消す。`TROOP_SIZE` は要件4のファイルの定数だが、守る側は `spriteView.js` の差し替えの手順なので `spriteView.js` に書く | T11 | タスク16 #22: 消す |
| B25d | L54 各スプライトの由来（`unit_wolf.js`・`unit_boar.js`・`unit_uribo.js`・`unit_mushroom.js`・`unit_slime.js`・`unit_slime_child.js`・`unit_necromancer.js`・`unit_golem.js`・`unit_undead.js`・`unit_invader.js`・`unit_catapult.js`・`unit_skeleton.js`・`unit_ogre.js`・`effect_hit.js`：どれのコピーか・置き換えた色・手で書いた仮で `source` を持つ・線は黒・向き・表の範囲が何と同じか・オーガは顔を体の楕円の内側に収める）と「描き直したら `SPRITE_TABLE` の◯の行を新しい `bounds` に合わせる」「`SIEGE_PLACES` は高さと割合で持つ」 | ソースへ移す（`spriteView.js` の `SPRITE_TABLE` の該当行のコメントか `SPRITE_IDS` の JSDoc）。「後でエディタで描き直して差し替える」は予定、「発注者の決定」「コードで色を重ねる仕組みはない」のうち前者は経緯として消す（後者は今の事実として移す） | T11 | タスク16 #23: 消す（`soldier` は書いた: `spriteView.js` の `SPRITE_IDS`） |
| B25e | L54「石は絵にせず、コードの灰色の丸で描く」 | ソースへ移す（`js/view/siegeView.js` の `drawSiegeShot`） | T12 | |
| B25f | L54「群れの体は長い方の辺を `HORDE_PLACES` の `size` にして描くので、縦横比が変わっても大きさの決め方は同じ」 | 要件4（次の作業で移す） | T29 | |
| B26a | L55 スートとカードの表の枠の対応（`sword`→sword・`shield`→shield・`potion`→hammer・`muscle`→gold。スートの絵と同じ。未知のスートは剣の枠） | ソースへ移す（`js/view/suitStyle.js` の `frame`） | T11 | |
| B26b | L55「手で書いた仮のスプライト（今の見た目を写したもの。`source` を持ち…開ける）」「後で発注者がエディタで調整して…差し替える（ゲーム側のコードは変えない）」 | ソースへ移す（今の事実は `spriteView.js` の `SPRITE_IDS` のカードの行へ）。予定は消す | T11 | タスク16 #24: 消す |
| B26c | L55「エディタでカードを描くときの約束」（原点がカードの中心・100×140 の実寸・2px の線・`drawSpriteStretched` で縦横別の倍率・はみ出しも同じ倍率・100×140 は `CARD_ART_RANGE` の1か所・`bounds` は読まない） | ソースへ移す（`spriteView.js` の `CARD_ART_RANGE`・`drawSpriteStretched` の JSDoc。約束は先頭の手順のブロック） | T11 | タスク16 #45: 消す |
| B26d | L55「カードの数字・中央のスートの絵・色の重ね・強調の枠・空き枠・捨て札の枠はスプライトにせずコードで描く」 | ソースへ移す（`js/view/cardView.js` の先頭） | T11 | タスク16 #46: 消す |
| B26e | L55 札の「+◯」（左上の数字の右・少し下げてオレンジの縁取り・1 以上のときだけ・`drawCardFace`・`drawCardFlip` の引数 `bonus`・札は書き換えず `game.cardBonus(card)` を各描画部品が受けて渡す・`BONUS_*` の定数） | ソースへ移す（`cardView.js` の `drawCardFace`・`drawCardFlip`・`BONUS_*`） | T11 | |
| B27a | L56 ロゴ・数字のスプライトの一覧（`logo_turn.js` の識別子は `LOGO_IDS.phase`） | ソースへ移す（`spriteView.js` の `LOGO_IDS`。「のまま」は今の事実「TURN の識別子は `phase`」として書く） | T11 | |
| B27b | L56「手で書いた仮のスプライト（直線だけの太いブロック体・後ろに色の板…）」「漢字の『準備終了』は後で発注者が描いて差し替える」 | ソースへ移す（今の事実は `spriteView.js` の `LOGO_IDS`）。予定は消す | T11 | タスク16 #25: 消す |
| B27c | L56「エディタでロゴ・数字を描くときの約束」（原点が中心・倍率 1・演出の倍率・数字は 56×76 の枠・`DIGIT_CELL`・大きさの目安・`LOGO_IDS`・数字の表で引き `bounds` は読まない） | ソースへ移す（`spriteView.js` の `DIGIT_CELL`・`drawLogo`・`drawDigits` と先頭の手順のブロック） | T11 | |
| B27d | L56「ステージの始まりの敵の名前はロゴではなく、`bannerView.js` が文字で描く」 | ソースへ移す（`js/view/bannerView.js`） | T11 | |
| B28a | L57 予告の絵のスプライトの一覧・手で書いた仮・後で差し替える | ソースへ移す（今の事実は `spriteView.js` の `INTENT_IDS`）。予定は消す | T11 | |
| B28b | L57「エディタで予告の絵を描くときの約束」（原点が中心・40×40・倍率 1・`INTENT_CELL`・`INTENT_IDS` で引き `bounds` は読まない・味方の兵の剣・盾の絵と見分けやすい色と形） | ソースへ移す（`spriteView.js` の `INTENT_CELL`・`drawIntentIcon` と先頭の手順のブロック） | T11 | |
| B28c | L57 攻撃の側の種類と絵の対応 `INTENT_ICONS`・表にない種類は「？」・防御の絵 `DEFENSE_ICON` | 要件4（消すだけ） | T18 | |
| B29 | L58 スプライトの一覧（`assets/sprites/` の各ファイルと用途・仮かどうか・何のコピーか）・「まだゲームで使っていないもの（`unit_goblin_attack.js` など5つ）」・識別子の表の名前 | ソースへ移す（`spriteView.js` の `SPRITE_IDS` の JSDoc。使っていない5つは先頭の手順のブロックの近く） | T11 | タスク16 #23: 消す（`soldier` は B25d のとおり書いた） |
| B30a | L59「画面の論理解像度は縦長（720×1280）。`js/main.js` の `screen` で決める」 | ソースへ移す（`js/main.js` の `screen`） | T15 | |
| B30b | L59「画面は上から『戦闘』（`BATTLE_H`）・『行動のゲージの帯』（`ACTION_BAR_H`）・『ソリティア』（残り）。高さは `BATTLE_H`（1つだけ）で決まり、ほかの段はそこと `ACTION_BAR_H`・画面の大きさから計算する」 | 要件4（次の作業で移す。`layout.js`） | T29 | |
| B30c | L59 背景の空・草・地面の y の範囲、城の中心 x、陣地の並び（防御 → 城 → 攻撃 → 修理）・敵の側の陣地（`enemy`・`enemyGuard`・`flame`）、兵の足元の範囲（y 145〜335。`GROUND_OFFSET`・`FIELD_H`）、`groundY`・`lift`（スライム・猪の親）・城の足元（`CASTLE_BOTTOM_MARGIN`）・`CONTACT_HALF_H` の値、群れの矩形（`HORDE_AREA_X`）・`HORDE_PLACES` の各行の値・うり坊の帯の座標、侵略軍の群れの範囲、兵器の絵の位置、兵器の HP ゲージの座標 | 要件4（消すだけ。値はコードにある） | T18 | |
| B30d | L59「帯と絵の手前の範囲 `front` は `minionPlaces.js` の `createFigureBands` が親の絵の矩形・当たる高さから作り、`layout.js` が `createHordePlaces` へ渡す」「群れと親の絵は別々の表の行で描く」 | 要件4（次の作業で移す） | T29 | |
| B30e | L59「兵が城・敵に当たる・城に入るときの足元は、陣地での高さの割合のまま、兵の足元の範囲の中央から上下 `CONTACT_HALF_H` の範囲に縮める」 | ソースへ移す（`js/anim/troopRoster.js` の当たる・城に入る関数）。値は要件4 | T9 | |
| B30f | L59「群れは味方の兵と同じ番号から決まる R2 列（`campSlot`。帯の行は `bandSlot`。乱数なし）でばらけて並ぶ（番号ごとに位置が決まり、番号の大きい方から消えるので残りの位置は動かない）」 | ソースへ移す（`js/view/campSlots.js` の `campSlot`・`bandSlot`） | T12 | |
| B30g | L59 戦闘の段の描く順（背景 → 城・敵の絵より奥の兵（足元の y が `groundY` より小さい兵。シールド・炎を除く）→ 城 → 敵の絵（段取りの間は群れ・シールドマークも）→ 攻城兵器 → 絵の手前の子 → 手前の兵（シールド・炎を含む）→ 怒りマーク → 予告の札と数え下ろし。兵は段の中で切り抜く。足元の y の順に描く） | ソースへ移す（`js/view/battleStageView.js` の先頭・描く関数。E-L423 と重なる） | T12 | |
| B30h | L59 画面の最上部のゲージ（城と敵の HP ゲージ・左右の端の HP の数字・敵の名前とレベル（レベルはステージの番号・左詰め）・激昂の文字（小数第1位・右詰め・段取りも演出中も同じ場所）・TURN と戦闘のターンの番号（枠の区画・押せるボタンの見た目・押せる範囲は区画より広い）・金貨のゲージ（GOLD のラベル・`per`（5）個のブロック・根元から・5 で満タン（次のターンの行動 +1）・超えた分の重ね・赤い丸のバッジ）） | ソースへ移す（`js/view/topGaugeView.js`。E-L401 と重なる）。「TURN の番号は `battleTurn`」は C8c | T11 | |
| B30i | L59「これらは戦闘の段の中のほかの表示より手前で、揺れでは揺らさない」 | ソースへ移す（`js/view/battleShowView.js` の描く関数） | T12 | |
| B30j | L59 行動のゲージの帯（基本の行動回数のブロック・残りだけ左から・金貨で増えた分は金貨の色で上書き）・「ACTION POINT」のラベル（GOLD と同じ見た目・色は埋まったブロックの色）・強化の表示（「+1(10%)」・上限でオレンジ・「・この戦闘 +1」・値は `game.actionUpgradeStatus()` を文字にするだけ・強化がなければ足さない） | ソースへ移す（`js/view/actionGaugeView.js`）。`ACTION_STATUS_GAP` の値は要件4 | T11 | |
| B30k | L59「（行動のゲージの帯は）段取りの間も攻防の演出中も出し、戦闘の段（揺れ・暗さ・敵を倒したときの案内の暗幕を含む）より手前、準備終了の暗幕・結果の画面より奥に描き、揺れでは揺らさない」 | ソースへ移す（`js/view/boardView.js` の描く関数。攻防の演出中は `js/scenes/BattleShowScene.js` の `draw`（E-L442 と重なる）） | T11・T14 | |
| B30l | L59「山札・捨て札・手札の行は帯のすぐ下から（手札の場所は手札1枠分に固定。2以上は縮めた枠（`HAND_COMPACT_SCALE`）を左上（奥）から右下（手前）へ斜めに重ねる）」 | ソースへ移す（`js/view/handLayout.js`） | T11 | |
| B30m | L59「当たりは手前の枠から調べる」（手札の枠） | 要件4（次の作業で移す。`layout.js` の `hitTest`） | T29 | |
| B30n | L59 列の領域（高さ 576px）と放つボタン（画面の下端の近く）の位置 | 要件4（消すだけ。値） | T18 | |
| B30o | L59「戦闘の段にフェーズ・城の HP・敵の名前と HP の枠・予告の枠・数え下ろしの枠はない」 | 要件3（判断が分かれるもの。今の事実だが、移し先（`js/view/battleStageView.js` の先頭など）に書くか消すかを発注者に確かめる。T12 が「発注者に確かめる箇所」に挙げる） | T12 | タスク16 #51: 消す |
| B30o2 | L59 同じ文の括弧の中「（敵の名前とレベルと「激昂」は上の最上部のゲージの一部）」 | 重複（B30h。`js/view/topGaugeView.js`）。消す | T18 | |
| B30p | L59 敵の次の行動の予告の札（攻撃の側・防御の側の並び・防御だけの予告・赤い札・怒りを溜めるの札・右端で左へ寄せる・子を持つ敵の札の並び・印の札・兵器の札と「発動まで あとN」・ゴーレムの札・巨人の数え下ろし・札の位置と下端・`intentDy`・`gap`・敵の入りと一緒に動き HP 0 で消える） | 要件4（消すだけ）。ファイルをまたぐ決まり（`drawSplitIntent` の札の間は `layout.js` の `INTENT_MINION_GAP_X`・「+」は `battleText.js` の `intentMinionJoinText`／札の下端は人数の表示の枠の下端にそろえる／`gap: null` の札は体が縮んでも下がらない（`enemyFigures.js` の `intentFollowsBody`・`figureScale.js` の `scaledIntentY`））は要件4（次の作業で移す） | T18・T29 | |
| B30q | L59「印の列（`game.columnMark()`）は列の領域を薄い紫に染め（札より奥）、放つ矢印の上に渦巻きの印を描く（`columnMarkView.js`。放たれると消える）」 | ソースへ移す（`js/view/columnMarkView.js`。C39f と重複） | T11 | |
| B30r | L59 子スライム・亡者の待つ帯（親の絵と同じ横の範囲・当たる高さの上下・足元の y・`MINION_BAND_MARGIN`・`createMinionPlaces` が作る・帯と `front` は `createFigureBands`・剣の通り道に控えない） | 要件4（消すだけ。作り方の決まりは次の作業で移す） | T18・T29 | |
| B30s | L59「番号が偶数なら上の帯・奇数なら下の帯（`campSlots.js` の `bandSlot`。番号だけで決まり、数によらない）」「段取りの間の待つ子・攻防の始めの待っていた子・生まれて跳ぶ子・亡者が歩く先は、同じ番号で必ず同じ位置」 | ソースへ移す（`campSlots.js` の `bandSlot`） | T12 | タスク16 #52: 消す |
| B30t | L59「下の帯の子（`isMinionInFront`）は親の絵の手前、上の帯の子は奥」「段取りの間は `drawEnemyFigure` が（子は `drawMinions` で）群れ（奥）→ 奥の子 → 絵 → 手前の子 → 群れ（手前）→ シールドマーク の順に描き、攻防の演出中は `troopView.js` の層 `'minionFront'` を `battleStageView.js` が攻城兵器の後に描く」 | ソースへ移す（`js/view/enemyView.js` の `drawEnemyFigure`・`drawMinions`、`js/view/troopView.js` の層 `'minionFront'`、`battleStageView.js`）。`isMinionInFront` の決まりそのものは要件4 | T12 | |
| B30u | L59 ネクロマンサーの亡者の札・ターンの始まりの文字（[攻撃 8 + 亡者 5][盾 4]） | 要件4（消すだけ） | T18 | |
| B30v | L59「兵器の絵は敵の絵の後・手前の兵の前に描く（兵器がなければ出さない）」「ターンの始まりに上から落ちて現れる（`siegeArrival.js`）」 | ソースへ移す（描く順は `battleStageView.js`（B30g と同じ所）、現れる動きは `js/anim/siegeArrival.js`） | T12・T8 | |
| B30w | L59 兵器の HP ゲージ（空の部分は敵の HP ゲージと同じ色・満たす部分は茶色の橙・左端が根元）と右詰めの「攻城兵器 15」を兵器があるあいだだけ出す | ソースへ移す（`topGaugeView.js`）。座標・`TopGaugeLayout.siegeBar` は要件4（消すだけ） | T11 | |
| B30x | L59 ゴーレムの体の前のシールドの印（溜めの量。10 個で止める）とその左の数字（縁取り・いつも出す・0 なら出さない・`shieldCountView.js` の `drawShieldCount`） | ソースへ移す（数字は `js/view/shieldCountView.js`）。印の上限 `shieldMax`・数字の位置 `shieldCount` は要件4（消すだけ） | T12 | |
| B30y | L59 人数の枠（城の絵の左に横に並べる・幅 278（`TROOP_COUNTER_W`。数 3 桁と「+99」が収まる幅）・押せる範囲 `turnHit` の下の部分に重なる・人数の表示は押せない部品で、枠の右側をタップすると TURN のメニューが開く） | ソースへ移す（`js/view/troopCountView.js`）。値は要件4 | T11 | |
| B30z | L59「枠の数は『人数 + 精鋭の上振れ』で、上振れがあるときだけ数がオレンジ（`ELITE_ACCENT_COLOR`）・右下に小さな『+◯』」 | ソースへ移す（`troopCountView.js` の `drawTroopCounter`。E-L433 と重複） | T11 | |
| B30aa | L59 山札の左下の精鋭の角（暗い半透明の板・青い丸・「20%」・上限 50% でオレンジ・能力の「 +2」・札がめくれても動かない） | ソースへ移す（`js/view/deckView.js`。E-L397 と重複） | T11 | |
| B30ab | L59「スキルの置き場所は未定」 | 移さずに消す（予定） | T18 | |
| B30ac | L59「列の下の『放つ』ボタンは文字のない上向き矢印の絵で、押せる範囲は列のカードの幅×高さ 80 を保つ」 | ソースへ移す（`js/view/columnView.js`）。押せる範囲の値は要件4（`layout.js` の `hitTest`） | T11 | |
| B31a | L60 怒りマークを出す条件と色（激昂は赤 `#e53935`、猪の親子の怒りの局面（`enemySituationOf(parts) === 'enraged'`）はオレンジ `#ffb347`、敵の左上に1つだけ、重なれば赤だけ） | ソースへ移す（条件は `js/scenes/rageMarkPick.js` の `rageMarkPickOf`、色は `js/view/rageMarkView.js` の `RAGE_MARK_COLORS`） | T14・T12 | |
| B31b | L60 形（Canvas のパス・4つの象限に角ばった「く」の字・暗い縁取り） | ソースへ移す（`rageMarkView.js` の `drawRageMark`） | T12 | |
| B31c | L60 脈打ち（周期 1200ms・幅 ±12%・`rageMarkPulse.js` の式を、段取りの間は `EnemyIdle` の時計、攻防の演出の間は演出の時計（ヒットストップで止まる）から求める） | ソースへ移す（`js/anim/rageMarkPulse.js`、時計の出所は `js/anim/enemyIdle.js`（T8）・`js/anim/battleDirector.js` の `markScale`（T9）） | T8・T9 | |
| B31d | L60 マークを付ける体の選び（識別子ではなく表の有無と HP（`bodyHp.js`）・`rageMarkBodyOf`・絵 → 縮んだ絵の矩形の左上・群れ → 群れの体が入る範囲の左上（体の数によらず動かない）・うり坊だけの猪の親子は帯の範囲の左上） | ソースへ移す（`rageMarkView.js` の `rageMarkBodyOf`） | T12 | |
| B31e | L60 中心の内側への量 `RAGE_MARK_INSET`（12px・12px）・大きさ `RAGE_MARK_SIZE`（32px）（`layout.js` の `rageMarkCenter`・`rageMarkSize`）・「初期値で、試遊で決め直す」 | 要件4（消すだけ）。予定は消す | T18 | |
| B31f | L60 描く順（手前の兵の後・予告の札の前） | ソースへ移す（`battleStageView.js`。B30g と同じ所） | T12 | |
| B31g | L60「段取りの間は敵の入りと一緒に出て（入りが見えない間は描かず、横のずれは絵と同じ）、攻防の演出の間は攻防の前の状態のまま（`BattleShowScene` が `init` で1回だけ選ぶので、攻防の途中で最後のうり坊が倒れてもオレンジは出ず、次の段取りから出る）、絵の敵は絵が消える・倒れる動きと一緒に動き、群れの敵は演出の HP が 0 になると消える」 | ソースへ移す（`js/scenes/BattleShowScene.js` の `init`（E-L442 と重なる）・`rageMarkView.js` の `drawRageMark`） | T14・T12 | |
| B31h | L60「どの出し方でもゲームの結果は変わらない」 | 移さずに消す（`PROJECT_CONSTITUTION.md` 3章と重複） | T18 | |
| B31i | L60「最上部の『激昂 ⚔×1.2』の文字は今のまま」 | 移さずに消す（経緯） | T18 | |

#### 2章 データ構造（Model）の概要（L62〜L210）
| ID | 資料の項目 | 振り分け | タスク | 採否 |
| --- | --- | --- | --- | --- |
| C1 | L62 区切り線・L64 見出し | 移さずに消す | T18 | |
| C2 | L65「ルール層が持つ状態である。画面の側は読むだけ…フィールドの正確な形はコード（JSDoc）を正とし…」 | 移さずに消す（`PROJECT_CONSTITUTION.md` 3章「ルールと画面の分離」と重複） | T18 | |
| C3 | L67 カード（スートと数字・ID・特殊な効果は持たない・後からフィールドを足せるようオブジェクトにする） | ソースへ移す（`js/rules/card.js` の先頭・生成関数） | T2 | |
| C4 | L68 山札（スートごとに1つ・上から順・見えるのは一番上・見える枚数は設定値） | ソースへ移す（`js/rules/piles.js`） | T2 | タスク16 #36: 書いた（`piles.js` の `Deck`） |
| C5 | L69 捨て札（1つの山・入るもの・山札が尽きたらそのスートを混ぜて戻す） | ソースへ移す（`piles.js` の補充の関数。捨て札を作るのは `Game.js`） | T2 | |
| C6 | L70 列（本数は設定値・下から順・空いた列には何でも・ちょうど1つ下か一周・スートを問わない・長さに上限なし） | ソースへ移す（`js/rules/columns.js`） | T2 | |
| C7 | L71 手札（枠の数 = `handSize` + 取った手札の枠・`growHand`・`shrinkHand`（外した枠の札は捨て札の後ろへ）・行動1つで入れ・置く・束には入らない・フェーズをまたいで残る） | ソースへ移す（`js/rules/hand.js`・`Game.js` の `hand`） | T2 | |
| C8a | L72 スート・ゲージの識別子と画面の名前の対応（`sword`＝剣・`shield`＝盾・`potion`＝ハンマー・`muscle`＝金貨、ゲージ `attack`・`defense`・`heal`＝修理・`muscle`＝金貨、`phase` は画面では「ターン」「TURN」） | 3章（ソースに置き場のないプロジェクト全体の約束）。「旧・薬」「旧・力こぶ」は経緯として消す | T18 | |
| C8b | L72「出来事の `heal` は画面では『修理』（結果の記録には修理の合計を持たない）。敵の回復（`enemyHeal`）は画面でも『回復』」 | ソースへ移す（`js/rules/battle.js` の出来事の型） | T6 | タスク29b #1: 書く（`PROJECT_ARCHITECTURE.md` 3章の対応の行） |
| C8c | L72「最上部と始まりの演出に出す TURN の番号は通しの `phase` ではなく `battleTurn`（結果の画面の『総ターン数』（`phases`）と、フェーズの始まりを出したかの印（`boardFlow.js` の `introPhase`）は通しの `phase`）」 | ソースへ移す（`js/rules/Game.js` の `phase`・`battleTurn`。`introPhase` は `js/scenes/boardFlow.js`） | T2・T14 | |
| C8d | L72「以下のルール層の説明は識別子の側の呼び名で書く」 | 3章（C8a の行に含める） | T18 | |
| C9 | L73 ゲージ（4つ・攻撃・防御・回復はフェーズの終わりに0・力こぶだけ持ち越す・4スートそろいの加算（`allSuitsBonus` + 足し分・1回の放つで1度）・ターンの頭の自動兵士（`turnGainsOf`・`Game.advancePhase`）・ゲージは兵のポイントの合計（人数 + 上振れ。`Game.release`。金貨・自動兵士は精鋭にならない）・`game.elites` もフェーズの終わりに0） | ソースへ移す（`js/rules/phase.js`・`release.js`・`Game.js` の `advancePhase`・`release`） | T2 | タスク16 #58: 書いた（C40h と同じ。`Game.js` の `release`） |
| C10 | L74 城（HP の現在値と最大値） | ソースへ移す（`js/rules/combatants.js`） | T4 | |
| C11a | L75 敵の状態の項目（`hp`・`parts`（親と子を持つ敵だけ値、`hp` は合計）・`minions`・`defenseStock`・`siege`・予告 `EnemyIntent`） | ソースへ移す（`combatants.js` の敵の型・`createEnemy`） | T4 | |
| C11b | L75 予告と行動の項目（`minions`・`mark`・`stock`・攻撃の側と防御の側・`guard`（加算の前・予告に残らない）・`defense`（表示・シールドの数・攻防はこれだけを読む）・`amount` と `baseAmount`（DEBUG の数え直しの元だけ）・中の種類 `variant`（表示の違いだけ）・`burn`・`spendStock`・`sureHeal`（1回の攻防で消える）・防御は毎ターンの予告で決まる） | ソースへ移す（`combatants.js` の `EnemyAction`・`EnemyIntent`） | T4 | |
| C11c | L75 敵の種類の項目（名前・★・最大 HP・防御（任意。狼の群れ・猪の親子・骸骨・スライムは持たない）・行動の決まり） | ソースへ移す（`js/rules/config.js` の `EnemySpec`） | T1 | タスク16 #1: 消す |
| C11d | L75「敵は負けるまで続き、いまの敵はステージの番号（`stageNumber`。1 から。何体目の敵か。内部の段階 `stage` とは別物）から決まる」「敵の名前に付くレベル（Lv）はステージの番号」「ゲームは `stageNumber` と種を持ち、敵を倒した後の次のフェーズでステージの番号を 1 進める」 | ソースへ移す（`Game.js` の `stageNumber`・`seed`） | T2 | |
| C11e | L75「ステージの★の抽選」（ステージ 1 から順・`draws` を書いた順・確率 = `risePercent` × 戻ってからのステージ数・頭打ち・整数で比べる・`resetBy`・始まりは全部戻った直後・ステージ 1 は★1・強敵は 2〜4 ステージほどの間隔・乱数は `seededIndex(seed, STREAM.star, …)`・同じ日付なら同じ並び・`{ star, position }`・覚えた並びの鍵と求め直し・答えは引数だけで決まる）・★3は8%ずつ・★2は30%ずつ | ソースへ移す（`js/rules/starDraw.js` の `starDrawAt`。今の値の意味は `config.js` の `StageStarsSpec` にもあれば重複として扱う） | T4 | タスク16 #11: 消す |
| C11f | L75 どの★がどの並びの決まりで選ぶか（`stageStars.baseOrder`・`draws` の `order`・`'motion'`・`'bag'`・`STAGE_ORDERS`・知らない名前は Error・今は★1が `motion`、★2・★3が `bag`・★の数字・識別子で分岐しない） | ソースへ移す（`js/rules/stageOrder.js` の `enemyTypeIdOfStage`・`STAGE_ORDERS`） | T4 | |
| C11g | L75「最初の1体」（動きの組・くじ袋それぞれの `first`・最初の袋の最後には置かない・今は★2 巨人・★3 ドラゴン・設定にない／★の違う敵はいつも Error） | ソースへ移す（`stageOrder.js`・`js/rules/bagOrder.js`） | T4 | タスク16 #59: 書いた（`config.js` の `StarDrawSpec` の `first`） |
| C11h | L75「敵の並びの決まり（動きの組）」（`behavior.type`・`enemyMotionsOfStar`・`position` の数え方（別の★を挟んでも続けて・★1 は強敵を飛ばす）・`motionIndexAt`・`seededIndex(seed, STREAM.member, …)`・★1の3つの組と `motion`・`motionKeyOf`・同じ動き・同じ敵が隣り合わない・ステージ 1〜3 は3つの動きが1回ずつ・★2・★3では使わない） | ソースへ移す（`js/rules/motionOrder.js`・`js/rules/enemyTypes.js` の `enemyMotionsOfStar`・`motionKeyOf`・`stageOrder.js`）。「猪の親子の導入前と変わらない」は経緯として消す | T4 | タスク16 #12: 消す |
| C11i | L75「敵の並びの決まり（くじ袋）」（袋の大きさ・袋の番号と何番目か・最後を先に決める・最初は「この袋の最後・前の袋の最後」を除く・真ん中は混ぜる・乱数の鍵と番号の式・前の袋を順に計算しない・今の★2 の5種と★3・敵が増えると並びが変わる） | ソースへ移す（`bagOrder.js`） | T4 | |
| C11j | L75「ステージの加算」（`stageGrowth`・章（5ステージ）ごと・今の値・ステージ 1 を除く・最後の章の量を先でも使う・端数切り捨て・求めるのは `stageBonus.js` の1か所・HP は敵を作るとき（`combatants.js`。`grownMaxHp`）・攻撃・防御は予告を作るとき（`enemyIntent.js`。足すのはここ1か所）） | ソースへ移す（`js/rules/stageBonus.js` の `stageBonusOf`・`grownMaxHp`）＋ 2章に1行 | T4・T18 | |
| C11k | L75 行動の決まりの9種類（`js/rules/behaviors/<種類>.js`・各ファイルが `{ initialState, isState, planNext, countdown, isOpening }` を1つ export・一覧と呼び分けは `BEHAVIORS`・行動を作る関数は `enemyActions.js`・`rollAmount` は `amountRoll.js`） | ソースへ移す（`js/rules/enemyBehaviors.js` の先頭・`BEHAVIORS`） | T5 | |
| C12 | L76 予告の攻撃の量（幅から渡された乱数で1つ・最小と最大が同じなら一定・攻撃の行動ならステージの加算を足して `baseAmount`・振りかぶり・吸い込むは 0・激昂の倍率をかけて切り捨てて `amount`・攻防はその値） | ソースへ移す（`js/rules/enemyIntent.js` の `createIntent`） | T4 | |
| C13 | L77 毎ターン攻撃と防御（`steady`。防御は敵の種類の `defense.chance`・ゴブリン・オーガ・ネクロマンサーは 100%・ネクロマンサーの行動も `steady`） | ソースへ移す（`js/rules/behaviors/steady.js`） | T5 | タスク16 #3: 消す |
| C14 | L78 周期の攻撃（`cycle`） | ソースへ移す（`behaviors/cycle.js`。数え下ろしの問い合わせが `null` になる決まりは `enemyBehaviors.js` の `behaviorCountdown`） | T5 | |
| C15 | L79 吸い込んでからブレス（`inhale`） | ソースへ移す（`behaviors/inhale.js`） | T5 | |
| C16 | L80 溜めて大攻撃（`buildup`） | ソースへ移す（`behaviors/buildup.js`） | T5 | タスク16 #4: 消す |
| C17 | L81 攻撃か防御のどちらか（`either`） | ソースへ移す（`behaviors/either.js`） | T5 | |
| C18 | L82 毎ターン攻撃だけ（`assault`） | ソースへ移す（`behaviors/assault.js`） | T5 | |
| C19 | L83 親と子の局面ごとの行動（`brood`。`BROOD_PLANS`・`lastVariant`・局面ごとの決め方・局面は `planEnemyTurn` が `enemySituationOf(enemy.parts)` で求めて渡す・局面を持たない決まりは `situation` を読まない） | ソースへ移す（`behaviors/brood.js`。`situation` の決まりは `enemyBehaviors.js` の `planBehaviorAction`） | T5 | |
| C20 | L84 混乱の周期（`confuse`） | ソースへ移す（`behaviors/confuse.js`） | T5 | |
| C21 | L85 防御を溜めて体当たり（`hoard`） | ソースへ移す（`behaviors/hoard.js`） | T5 | |
| C22 | L86 攻撃の直後の回復（決まりの設定の任意の項目・攻撃したフェーズの攻防ごとに1回・城への被害の後・最大 HP で頭打ち・識別子で分岐しない） | ソースへ移す（`enemyBehaviors.js` の `rollAttackHeal`。城への被害の後に増えることは `battle.js` にあれば重複） | T5 | タスク16 #54: 書いた（`battle.js` の `computeBattle`） |
| C23 | L87 防御の量（`guard` を持つとき・設定のない敵は 0・抽選の順（張るか → 量。張らなくても2回）・ステージの加算・乱数の順・隙のターンは張らず乱数も呼ばない（隙の一覧）・持ち越す敵は溜めを足す） | ソースへ移す（`js/rules/enemyIntent.js` の `createIntent`・`js/rules/enemyDefense.js` の `rollDefense`）。隙の一覧は C13〜C21 と重複 | T4 | タスク16 #2: 消す |
| C24a | L88 激昂（`rage` の `fromTurn`・`stepPercent`・倍率の式・16 で 120・上限なし・切り捨てと1体のポイントの倍数・`rageStatusOf`・`ragedAmount`・予告にかけるのは `enemyIntent.js`（`createIntent`・`refreshIntent`）だけ・体当たりは溜めを足した威力全体（例の数字）・かけないもの・識別子で分岐しない・次の敵に持ち越さない） | ソースへ移す（`js/rules/enemyRage.js`・`enemyIntent.js` の `refreshIntent`）＋ 2章に1行。「21 ターン目以降も防御はふつうどおり」は今の事実として移す | T4・T18 | タスク16 #33: 消す／#40: 書いた（`enemyRage.js` の `ragedAmount`） |
| C24b | L88「ゲームの問い合わせ `enemyRage()`（`{ enraged, percent }`）が答え、画面（最上部の文字・怒りマーク）・BGM（激昂の曲）はこれを読むだけ」 | ソースへ移す（`Game.js` の `enemyRage`） | T2 | |
| C25 | L89 1体のポイント（`unitPoints`・書かなければ 1・`unitPoints.js` が読む・`Game.enemyUnitPoints()`・幅はポイントで書き倍数にする・抽選は倍数から等確率（乱数の順と回数は 1 の敵と同じ）・加算と激昂も倍数に切り捨て・`battle.js` はポイントを知らない） | ソースへ移す（`js/rules/unitPoints.js`・`js/rules/amountRoll.js` の `rollAmount`） | T4 | タスク16 #55: 書いた（`battle.js` の `computeBattle`） |
| C26a | L90 札が燃える（ブレスの攻防・城の被害の後（城が落ちなければ）・設定の範囲から枚数・札のある列から1本を選んで一番上・すぐ捨て札へ・列がすべて空なら止まる・山札・手札・捨て札は燃えない・補充しない・`burn` から読み識別子で分岐しない・城が落ちる攻防でも燃やす札は先に決めるが燃えない） | ソースへ移す（`js/rules/cardBurn.js`） | T4 | タスク16 #54: 書いた（C22 と同じ1か所） |
| C26b | L90「乱数は、回復の抽選 → 燃やす枚数（1回）→ 燃やす列（1枚ごとに1回）の順」 | ソースへ移す（`js/rules/enemyBattle.js` の `resolveEnemyBattle`） | T6 | |
| C27 | L91 フェーズ（`phase`・`battleTurn`（1 から・敵が替われば 1・予告の前に更新・画面の TURN の番号）・行動回数と残り・段階 `'planning'`／`'result'`／`'choosing'`／`'over'`・敵を倒した `'result'` からは3択を経ないと進めない） | ソースへ移す（`Game.js`） | T2 | |
| C28 | L92 攻防の出来事の並び（量が 0 の出来事は入れない・敵の攻撃の側は必ず入る・`enemyDefend`・`cardBurn`（`burns`）・`enemyHeal`・`enemyBlock`（余った防御は持ち越さない）・`enemyDefeat`・決着は `'lose'` だけ・`enemyDamage.parts`・入力と結果の `enemyParts`・Error になる場合・子の出来事（`minionAttack`・`minions`・`minionSpawn`）・亡者（`raised`・`raisedByMinions`）・兵器（`siegeHit`・`siegeBreak`・`siegeFire`）・演出の段は出来事を写す） | ソースへ移す（`js/rules/battle.js` の出来事の型・`computeBattle`。入力の作り方・`BATTLE_INPUTS`・`AFTER_BATTLE` の行は `js/rules/enemyBattle.js`） | T6 | タスク16 #56: 書いた（`battleSteps.js` の `buildBattleSteps`） |
| C29 | L93 結果の記録（`GameStats` の各項目・最大の一撃の数え方（兵器の攻撃で城が落ちた攻防は数える）・`gameStats()` は深い写し・新しいゲームで 0） | ソースへ移す（`js/rules/gameStats.js`。（`Game.js` の `gameStats` にもとからある）） | T7 | |
| C30a | L94 スコア（敵を1体倒すたびに項目ごとに求めて足す・式と初期値は `config.scoreItems`・書いた順が内訳の並び・`SCORE_RULES`・`scoreDefeat`・`scoreItemIds`・`DefeatScore`・乱数は呼ばない） | ソースへ移す（`js/rules/score.js`） | T7 | |
| C30b | L94「点は敵を倒した攻防（`resolveBattle`）の中で、戦闘の記録から求めて結果の記録に足す（3択の段階の保存より前）。負けた敵の分は入らない」「倒した攻防の結果は `defeat.score`」 | ソースへ移す（`Game.js` の `resolveBattle`） | T2 | |
| C30c | L94「0 点の項目は内訳には入るが取った回数に数えず、見せるときに出さないのは `scoreText.js`」 | ソースへ移す（取った回数は `gameStats.js` の `addDefeat`（T7）、見せないのは `js/view/scoreText.js`（T13）） | T7・T13 | |
| C31a | L95 戦闘の記録（`turns`・`castleDamaged`（兵器の攻撃も被害）・`longestRun`・点の項目が読む戦闘の事実だけを持ち、判定は計算の表に置く・中断データの項目） | ソースへ移す（`js/rules/battleRecord.js`） | T7 | |
| C31b | L95「`battleRecord` は `spawnEnemy` で新しくなり（敵が替わる・デバッグの敵の切り替え）、`release`（`recordRelease`）と `resolveBattle`（`recordBattle`）で足す」 | ソースへ移す（`Game.js` の `battleRecord`） | T2 | |
| C32 | L96 点の項目を足すときに書き足す所 | ソースへ移す（`config.js` の手順のブロック「点の項目」）。「`SUSPEND_VERSION` は上げる（`isGameStats`・`isBattleRecord` が形を確かめるため）」を含む | T1 | |
| C33a | L97 設定の項目と意味（スート〜強化の設定の各項目、敵の種類ごとの数値（`star`・`defense`（持つ敵）・`unitPoints`・行動の決まりと量の幅・確率・`split`・`raise`・`carryDefense`・`siege`・`motion`・`brood`）、`stageStars`・`stageGrowth`・`rage`・一周の切り替え・手札の枠・`upgradeSlots`・`upgradeChoiceCount`・`castleRepairPercent`・`eliteBasePower`・`upgrades` の1行の項目） | ソースへ移す（`config.js` の `Rules` と各型（`EnemySpec`・`EnemyBehaviorSpec`・`EnemyBroodSpec`・`EnemySplitSpec`・`EnemySiegeSpec`・`StageStarsSpec`・`StarDrawSpec`・`StageGrowthSpec`・`RageSpec`・`UpgradeSpec`・`ScoreItemsSpec`）。値そのものはコードにあるので書かない） | T1 | |
| C33b | L97「敵の種類は `enemies` に1行足せば増える」「書いた順（12種）が DEBUG タブの並びと、同じ動きの中の敵の番号になる」「ゲーム全体の並びの設定は持たない」 | ソースへ移す（`config.js` の `enemies` と手順のブロック「敵の種類」） | T1 | |
| C33c | L97「ゲームが使うのは `RULES`（凍結）だが、デバッグのゲームだけは同じ形の写し（凍結しない・`js/main.js` が最初のゲームで `createDebugRules()` で1回だけ作りページを読み込み直すまで持つ・保存しない）を使い、DEBUG タブで城・★の抽選・激昂・敵の 110 個の値を変えられる。ふつうのゲームはいつも `RULES`」 | ソースへ移す（`js/rules/debugRules.js` の `createDebugRules`（T7）、作って持つ所は `js/main.js` の `createDebugBoard`（T15）） | T7・T15 | |
| C33d | L97「ルール層の設定のファイル1か所にまとめる」 | 移さずに消す（`PROJECT_CONSTITUTION.md` 3章「調整値の一元化」と重複） | T18 | |
| C34a | L98 親と子を持つ敵の概要（`brood`・親（中くらいの絵）と子（うり坊の群れ。1体1ポイント）・計算は `enemyParts.js`（何も import しない）・画面・演出は読むだけ） | ソースへ移す（`js/rules/enemyParts.js` の先頭） | T6 | タスク16 #13: 消す |
| C34b | L99 HP の分け方（`partMaxHps`・式・奇数なら親が1多い・`hp === parent + child` を保つ・ゲージ・倒したか・記録・点は `hp` を読む） | ソースへ移す（`enemyParts.js` の `partMaxHps`・`createEnemyParts`） | T6 | タスク16 #14: 消す |
| C34c | L100 局面（`together`・`enraged`・`young`・`null`・予告を決めるときだけ読む・攻防で変わると次のターンの予告から） | ソースへ移す（`enemyParts.js` の `enemySituationOf`） | T6 | タスク16 #41: 書いた（`enemyTurn.js` の `planEnemyTurn`） |
| C34d | L101 当たる順（`brood.hitOrder`・`default`・守るターンは親 → 子・`battlePartsOf`・`splitPartDamage`・相殺・合計・倒したかは分けない） | ソースへ移す（`enemyParts.js` の `battlePartsOf`・`splitPartDamage`） | T6 | タスク16 #15: 消す |
| C34e | L102 倒したのは合計 0 のとき1回だけ・敵の回復は扱わない（`enemyHeal` で Error） | ソースへ移す（`battle.js` の `computeBattle` の `enemyParts`） | T6 | |
| C34f | L103 体の見せ方 `brood` と画面（群れの体と絵の体を両方持つ・`hordeHpOf`・`figureHpOf`（`bodyHp.js`）・`enemyView.js` は段取りの間群れを奥・親の絵を手前・子が 0 なら群れなし・親が 0 なら絵なし） | ソースへ移す（`js/view/bodyHp.js`・`js/view/enemyView.js`）。行動の説明は C19、怒りマークは B31、札は要件4（消すだけ） | T12 | |
| C35a | L104 子を持つ敵の概要（`split`・与えたダメージ × percent ÷ 100 の切り上げ・`minion` の呼び名・次のターンのふつうの攻撃に上乗せ・上限・加算・激昂なし・倒した攻防では生まれない・`enemySplit.js` の関数） | ソースへ移す（`js/rules/enemySplit.js` の先頭・`minionBirths`） | T6 | |
| C35b | L105 状態と予告（`enemy.minions` は攻防の後は生まれた数・予告の `minions` は `enemyIntentOf` が `INTENT_ADDITIONS` の2行目で写す・0 でも付く・ほかの敵は持たない・敵が替わると 0・識別子で分岐せず `hasMinions`） | ソースへ移す（`enemySplit.js` の `intentWithMinions`・`hasMinions`、`js/rules/enemyTurn.js` の `INTENT_ADDITIONS`） | T6 | |
| C35c | L106 攻防（上乗せ・合計の式はそのまま・子が先・剣では消せない・盾の兵と相打ち・越えた分が城） | ソースへ移す（`enemySplit.js` の `minionShares`・`battle.js`） | T6 | |
| C35d | L107 見せ方（待つ場所から行進 → 盾の兵と1対1で相打ち → 越えた分が城 → 敵自身の打撃 → 自軍の突撃 → ダメージの後に足元から生まれて跳ぶ・`minionShow.js`・`minionHatchMs`・`KIND_PHASES.minion`） | ソースへ移す（`js/anim/minionShow.js`（T10）・`troopJitter.js`（T9））。待つ場所の位置・札・文字は要件4（消すだけ） | T10・T9 | |
| C35e | L108 亡者の敵の概要（`raise: true`・兵が倒されると亡者・呼び名は `minion`・同じ仕組み・違いは数の決まり方・両方持つと足し合わせ） | ソースへ移す（`js/rules/enemyRaise.js` の先頭・`enemySplit.js` の `hasMinions`） | T6 | タスク16 #16: 消す |
| C35f | L109 亡者になる兵（敵自身の攻撃で死んだ盾・シールドで死んだ剣・前のターンの亡者と相打ちの盾・ならないもの・倒した／城が落ちた攻防では 0・人数で数える・並び・精鋭は使い切られたら1体・割り切れない上振れ） | ソースへ移す（`enemyRaise.js` の `raiseTroopsOf`・`troopDeaths`） | T6 | |
| C35g | L110 見せ方（亡者に変わる。その場で消える・同じ所から歩く・`raiseShow.js` の `watchRaise`・`raiseFallen`・時刻の順・`raiseWalkMs`・歩きは次の段と重なり演出の終わりだけが延びうる・前のターンの亡者は行進・攻撃の始まりの音は鳴らさない） | ソースへ移す（`js/anim/raiseShow.js`（T10）。音を鳴らさないのは `js/scenes/soundCues.js` の `ENEMY_ATTACK_SE`（T14））。待つ場所・絵・札・文字は要件4（消すだけ） | T10・T14 | |
| C35h | L111 本体に当たった剣は城へ帰る（当たる位置の手前で止まる・`touchTroopPoints`・`chargePoints` の `keep`・すべての段の後に城へ帰る・人数の表示は当たりの時刻に減る（`rosterEndTimes`）・上振れは当たりの間も下がらない） | ソースへ移す（`js/anim/troopRoster.js` の `chargePoints`・`rosterEndTimes`、`js/anim/troopMotion.js` の `touchTroopPoints`）。`ENEMY_SHOWS` の列 `swordsReturn` であることは要件4（次の作業で移す） | T9・T29 | |
| C35i | L112 どちらが何を持つか（人数はルール層・演出はどの体を亡者にするかを選ぶだけ・DEBUG で精鋭の能力を変えたときだけずれうる（Error にしない）） | ソースへ移す（`raiseShow.js` の `raiseFallen`） | T10 | |
| C35j | L113 描く体の数（ステージ 100 のネクロマンサーで最大 521 など・目安 500・釣り合う数）・「重さは試遊で見る」 | 要件3の候補（測定の事実で、ふさわしい移し先が見つからない）。予定は消す | T10 | タスク16 #26: 消す |
| C36a | L114 溜める敵の概要（`carryDefense: true` だけが持ち越す・ほかは消える・`enemyStock.js`（何も import しない）・`carriesDefense`・`computeBattle` は変えない） | ソースへ移す（`js/rules/enemyStock.js` の先頭） | T6 | |
| C36b | L115 溜めの持ち方（`enemy.defenseStock`・予告の `defense` の中身（防御を取る・攻撃・身をかがめる・体当たり）） | ソースへ移す（`enemyStock.js` の `intentWithStock`。状態の項目は C11a と同じ所） | T6 | |
| C36c | L116 予告への付け方（`intentWithStock`・`stock`・何度通しても同じ・`amount` は触らない・`stockedIntent`（`refreshIntent` で数え直す・乱数なし）・呼ぶのは `enemyIntentOf`（`INTENT_ADDITIONS` の1行目）と `setEnemyStock`・体当たりの威力の式） | ソースへ移す（`enemyStock.js` の `intentWithStock`（T6）、`js/rules/enemyIntent.js` の `stockedIntent`・`refreshIntent`（T4）） | T6・T4 | |
| C36d | L117 攻防の後の溜め（`stockAfterBattle`・`defense − enemyBlock`・倒した攻防は 0・城が落ちた攻防はそのまま・体当たりは 0・`AFTER_BATTLE` の `defenseStock` の行・`Game.resolveBattle` が入れる） | ソースへ移す（`enemyStock.js` の `stockAfterBattle`・`enemyBattle.js` の `AFTER_BATTLE`） | T6 | |
| C36e | L118 体当たりの威力の決まる時（身をかがめるのターンの攻防の後の溜めで決まる・削るほど弱い・上限なし）・例の数字・「中断データは形・版を変えず、読み戻した予告の量はそのまま使う」 | ソースへ移す（`js/rules/enemyStock.js` の `stockAfterBattle`。例の数字の移し先が見つからなければ要件3） | T6 | タスク16 #17: 消す |
| C36f | L119 見せ方（印は溜めの量・数字・剣が当たるたびに剥がれ 1 ずつ減る・`shieldCountAt`・`BattleLook.shieldCount`・体当たりは `dashStraight` で `heavy`・身をかがめるは `charge`） | ソースへ移す（`js/anim/enemyBody.js` の `shieldCountAt`（T10）・`js/anim/battleDirector.js`（T9））。`shieldMax`・`ENEMY_SHOWS` の行は要件4（消すだけ） | T10・T9 | |
| C37a | L120 攻城兵器の概要（`siege`（`EnemySiegeSpec`）・`hasSiege`・侵略軍は `steady` と `defense`・狙い・盾で防げない大ダメージ・`enemySiege.js`（`amountRoll.js`・`enemyRage.js`・`stageBonus.js`・`unitPoints.js` だけを import）） | ソースへ移す（`js/rules/enemySiege.js` の先頭） | T6 | タスク16 #18: 消す |
| C37b | L121 設定と状態（`siege` の各項目の意味・`enemy.siege` の `{ engine, untilNext }`・`engine` の各項目・行動の決まりの状態に入れない理由） | ソースへ移す（設定は `config.js` の `EnemySiegeSpec`（T1）、状態は `enemySiege.js` の `SiegeState`（T6）） | T1・T6 | |
| C37c | L122 ターンの始まりの数えと出し方（`advanceSiege`・`planEnemyTurn` が予告と決まりの状態の後に呼ぶ・`TURN_ADVANCES` の `siege` の行・撃つまでを 1 減らす・最初のターンの抽選・`spawnSiegeEngine`・HP と威力の丸め・乱数の順・兵器のない敵は乱数なし・例） | ソースへ移す（`enemySiege.js` の `advanceSiege`・`spawnSiegeEngine`、`enemyTurn.js` の `TURN_ADVANCES`） | T6 | |
| C37d | L123 威力の求め方（`siegePowerOf`・撃つターンの激昂の倍率・数字は変わらない・式はここ1か所・予告に入れない理由・画面・演出は `game.siegeEngine()` だけを読む） | ソースへ移す（`enemySiege.js` の `siegePowerOf`（T6）、`Game.js` の `siegeEngine`（T2）） | T6・T2 | |
| C37e | L124 攻防（敵の防御 → 兵器 → 本体・例・傷は残る・最後（修理の後）に撃つ・盾は使われない・撃たない条件・城が落ちれば負け・攻防の後の次の兵器の抽選・倒した攻防では残らない・`siegeBattleInput`・`siegeHitOf`・`siegeFireOf`・兵器のない敵は今と同じ） | ソースへ移す（`enemySiege.js` の各関数・`battle.js`） | T6 | |
| C37f | L125 見せ方（仮の投石機・群れの前・`SiegeArrival`（時計は `BoardScene`）・剣が当たるたびに HP の表示値が減る・0 で崩れる・撃つ段は修理の後に石が弧を描き着いた時刻にヒットマークと城の HP の減り・巨人の攻撃の音・倒すと崩れる・`siegeShow.js` の受け持ち・`BattleSnapshot.siege`） | ソースへ移す（`js/anim/siegeShow.js`・`battleSteps.js` の `BattleSnapshot`（T10）、`js/anim/siegeArrival.js`（T8））。位置・`SIEGE_SHOW`・札・最上部の表示・文字は要件4（消すだけ）または B30w | T10・T8 | |
| C37g | L125 の中「兵器に当たる段の長さときっかけの時刻を求める式は、`battleTimeline.js` の `dropEnemyHpByHits` と同じ形で `siegeShow.js` の `addSiegeHit` にもある。`battleTimeline.js` の先頭の責務の『きっかけの時刻の式はここだけ』の文言とはずれている」（E-L351・E-L362 の末尾も同じ） | 要件3（資料と移し先のコメントが食い違う。`battleTimeline.js`・`siegeShow.js` の先頭をどう書くか）。T10 が両ファイルの分をまとめて挙げる（T9 は `battleTimeline.js` の先頭の『きっかけの時刻の式はここだけ』の文言を変えない） | T10 | タスク16 #43: 書いた（`siegeShow.js` の `addSiegeHit`・`battleTimeline.js` の先頭） |
| C37h | L126 描く体の数（実測）・「発注者の判断待ち」・「実機の重さは未測定で、試遊で見る」 | 要件3の候補（測定の事実と判断待ちの事実の移し先が見つからない） | T10 | タスク16 #27: 消す（判断待ちの件は完了報告の「設計への申し送り」へ） |
| C37i | L127 兵器の数字（ステージ 1・30・100 で HP 15・23・44、威力の元 20・49・137） | 要件3の候補（例の数字の移し先。`enemySiege.js` の `spawnSiegeEngine` の例として書くか消すか） | T6 | タスク16 #19: 消す |
| C38a | L128「敵の種類は識別子で引く表に1行ずつ足す（敵の種類の識別子で分岐する if は書かない）」 | ソースへ移す（`config.js` の手順のブロック「敵の種類」） | T1 | |
| C38b | L129 ★2・★3の敵を足すとき・最初に出る敵を変えるとき・★の種類（★4 など）を足すとき（`draws` の1行・`debugText.js` の `RULE_ITEM_TEXT` の `riseStar{★}`・`scoreItems.strong.byStar`・どの★の敵もいない設定は Error） | ソースへ移す（`config.js` の手順のブロック「敵の種類」） | T1 | |
| C38c | L130 ルール層（`enemies` に1行の項目・`unitPoints` の書き方・`debugIntents.js` の `INTENT_TABLE`・`debugRuleItems.js`（`VALIDATORS`・`RULE_SLIDERS`・`debugText.js` の項目名・時期）・`debugText.js` の `INTENT_CHOICE_TEXT`・`kind` が新しいときの `battle.js`・`suspendData.js` の `INTENT_KINDS` と `SUSPEND_VERSION`） | ソースへ移す（`config.js` の手順のブロック「敵の種類」）。「行動の決まりが新しいとき（`behaviors/`・`BEHAVIORS`）・行動の形が新しいとき（`enemyActions.js`）」は `enemyBehaviors.js` の手順のブロック（C38o）を正とし、`config.js` からは参照する | T1 | タスク16 #7: 消す |
| C38c2 | L130 の中の `battleText.js` の `VARIANT_LABELS`・`ACTION_LABELS`・`AMOUNTLESS_KINDS`、`intentView.js` の `INTENT_ICONS`・`EMPHASIZED_VARIANTS`、`intentParts.js` への書き足し | 要件4（次の作業で移す） | T29 | |
| C38d | L131 ルール層（敵の状態・予告・攻防への足し。`createEnemy`・`TURN_ADVANCES`（`{ key, advance }`）・`INTENT_ADDITIONS`（`{ add }`）・`BATTLE_INPUTS`（`{ key, input }`）・`AFTER_BATTLE`（`{ key, after }`）に1行ずつ・`Game.js` は `Object.assign` で入れるので書き足さない） | ソースへ移す（`config.js` の手順のブロック「敵の種類」。表の行の形は `enemyTurn.js`・`enemyBattle.js` の表の JSDoc にもあれば重複（T6）） | T1 | |
| C38e | L132 演出（`ENEMY_SHOWS` に1行・`ATTACK_SHOWS`・`DASH_STYLES`・`heavy`・`charge`・`hordeCharge`・`dents`・`pace`・`swordsReturn`・`ENEMY_PACES`） | 要件4（次の作業で移す） | T29 | |
| C38f | L133 絵（`ENEMY_FIGURES`・`HORDE_SKINS`・`HORDE_PLACES`・`bands`・`createFigureBands`） | ソースへ移す（末尾の「どちらもスプライトの `spriteView.js` の `SPRITE_IDS`・`SPRITE_TABLE` と `assets/sprites/` が要る」は `config.js` の手順のブロック）。ほかは要件4（次の作業で移す） | T29・T1 | |
| C38g | L134 音（`soundCues.js` の `ENEMY_ATTACK_SE`（任意）・戦闘の曲は敵によらない `BATTLE_BGM` なので足さない・`soundConfig.js` の `ENEMY_HIT_RATE`（任意。なければ 1）） | ソースへ移す（`config.js` の手順のブロック「敵の種類」） | T1 | |
| C38h | L135 遊び方の4ページ目の敵ごとの段（`howToText.js` の `rows`・`howToArt.js` の絵。任意。今はゴブリン・巨人・ドラゴンだけ） | ソースへ移す（`config.js` の手順のブロック「敵の種類」） | T1 | タスク16 #5: 消す |
| C38i | L136〜L141 親と子を持つ敵を足すとき: L136 見出し（`brood` の有無・`enemy.parts`）・L137（`brood` の `childPercent`・`hitOrder`・`motion`）・L138（局面・`brood.js` の `planNext`・`BROOD_PLANS`・`debugIntents.js` の `ids`・`debugControls.js`・`ENEMY_SITUATIONS`）・L139 のうち `enemyBody.js` の `BODY_SETUPS`・`BODY_HITS` の `brood` の行・`battleSteps.js` の `enemyHit`・演出は量を計算し直さない・L140 のうち `bodyHp.js` の `hordeHpOf`・`figureHpOf`・`enemyPortrait.js`・L141 中断データ（`parts`・`isEnemyPartsShape`・`brood` を足す・外すだけでは版は上げない） | ソースへ移す（`config.js` の手順のブロック「敵の種類」の親と子の段）。「版 7 は項目 `parts` を足したときに上げた」は経緯として消す | T1 | タスク16 #28: このままでよい |
| C38i2 | L139 の `ENEMY_SHOWS` で `body: 'brood'`、L140 の `ENEMY_FIGURES`・`HORDE_SKINS`・`HORDE_PLACES`（`area`・`bands`・`area.h`） | 要件4（次の作業で移す） | T29 | |
| C38j | L142〜L147 子を持つ敵を足すとき: L142 見出し（`split`・`hasMinions`）・L143（`split` の `percent`・行動の決まりは要らない・DEBUG の `splitItems`・ボタン・攻防・中断データは書き足さない）・L145 のうち「子のスプライトは `spriteView.js` の `SPRITE_IDS`・`SPRITE_TABLE` と `assets/sprites/`」・L147（子を持つ敵を足すだけでは版は上げない・`isEnemyMinionsShape`） | ソースへ移す（`config.js` の手順のブロック「敵の種類」の子の段）。「版 8 で足したので」は経緯として消す | T1 | タスク16 #28: このままでよい |
| C38j2 | L144 `swordsReturn` は `false`・L145 `ENEMY_FIGURES` に絵の行・`MINION_SKINS`・`MINION_PLACES`・`MINION_BAND_MARGIN`・`HORDE_SKINS` には足さない・L146 `battleText.js` の `MINION_LABELS` | 要件4（次の作業で移す） | T29 | |
| C38k | L148〜L152 亡者の敵を足すとき: L148 見出し・L149（`raise: true`・`percent` は要らない・`enemyRaise.js`・行動の決まりは要らない・`defense`・DEBUG のボタン・攻防・中断データは書き足さない・分裂の割合の項目は `split` の敵だけ）・L150 のうちスプライト（`SPRITE_IDS`・`SPRITE_TABLE`・`assets/sprites/`）・L151 のうち `raiseShow.js` は敵ごとの行が要らない・`hatch` は使わない・L152（版は上げない・`isEnemyMinionsShape` が `hasMinions` で確かめる） | ソースへ移す（`config.js` の手順のブロック「敵の種類」の亡者の段） | T1 | タスク16 #28: このままでよい |
| C38k2 | L150 `ENEMY_FIGURES`・`MINION_SKINS`・`MINION_PLACES`・`HORDE_SKINS` に足さない・`MINION_LABELS`（「亡者」）・L151 `ENEMY_SHOWS` の `swordsReturn`（`true`） | 要件4（次の作業で移す） | T29 | |
| C38l | L153〜L157 溜める敵を足すとき: L153 見出し（違いは持ち越すことだけ・`carryDefense`・`carriesDefense`）・L154（`carryDefense: true`・`spendStock: true` は `enemyActions.js`（`tackleAction` の要領）・`INTENT_ADDITIONS` の1行目・`AFTER_BATTLE` の `defenseStock` の行・`Game.js` は書き足さない・攻防・中断データ・DEBUG のボタンは書き足さない・`defense` は書かない）・L156 のうち音（`ENEMY_ATTACK_SE.golem` の例）・L157（版は上げない・`isEnemyStockShape`） | ソースへ移す（`config.js` の手順のブロック「敵の種類」の溜めの段）。「版 11 で足したので」は経緯として消す | T1 | タスク16 #28: このままでよい |
| C38l2 | L155 `ENEMY_FIGURES` の `shieldMax`・`shieldCount`・L156 `ENEMY_SHOWS` の `dash`・`heavy`・`charge` | 要件4（次の作業で移す） | T29 | |
| C38m | L158〜L162 攻城兵器を持つ敵を足すとき: L158 見出し（剣の当たる順と最後に撃つことだけが違う・`hasSiege`）・L159（`siege` の項目・行動の決まりは要らない・`battle.js`・`Game.js`・`suspendData.js` は書き足さない・`TURN_ADVANCES`・`BATTLE_INPUTS`／`AFTER_BATTLE` の `siege` の行・`debugRuleItems.js` の `siegeItems`）・L160 のうちスプライト・L161 のうち音（`soundCues.js` の `BATTLE_CUE_SE`（`siegeHit`・`siegeFire`）は全敵共通）・L162（版は上げない・`isSiegeShape`） | ソースへ移す（`config.js` の手順のブロック「敵の種類」の兵器の段）。「版 12 で足したので」は経緯として消す | T1 | タスク16 #7: 消す／#28: このままでよい |
| C38m2 | L160 `SIEGE_PLACES` に1行（項目・行がないのに兵器を持つ敵を描くと Error）・`HORDE_PLACES` で兵器の場所を空ける・L161 `ENEMY_SHOWS` の行はふつう・`SIEGE_SHOW` は全敵共通 | 要件4（次の作業で移す） | T29 | |
| C38n | L163 列に印を付ける敵を足すとき（行動に `mark: { kind }`（`confusedAction` の要領）・`INTENT_ADDITIONS` の3行目 `withMarkColumn`・`MARK_KINDS` に1行・ひとりでに放つ操作の本体と書き足しの要不要・別の効き目なら `Game`・`canResolveBattle`・`boardFlow.js`・`BoardScene.js` を見直す・`markLooks.js` の `MARK_LOOKS` に1行・選び方を変えるときは `pickMarkColumn`・印の種類を足すだけでは版を上げない・`isColumnMarkShape`） | ソースへ移す（`js/rules/columnMarks.js` の手順のブロック「列の印の種類」）。`config.js` の「敵の種類」のブロックからは参照する。「版 10 で `mark` を足したので」は経緯として消す | T2 | タスク16 #29: 書いた（`columnMarks.js` の先頭の手順のブロック） |
| C38n2 | L163 の `battleText.js` の `MARK_LABELS`・`MARK_CALL_LABELS` に1行 | 要件4（次の作業で移す） | T29 | |
| C38o | L130 の「行動の決まりが新しいときは `behaviors/` にその種類のファイルを1つ（`{ initialState, isState, planNext, countdown, isOpening }` を1つ export）と `BEHAVIORS` に1行、行動の形が新しければ `enemyActions.js` に行動を作る関数、`debugIntents.js` の `INTENT_TABLE` に1行」（E-L297 末尾・E-L287・E-L317 末尾と同じ） | ソースへ移す（`js/rules/enemyBehaviors.js` の手順のブロック「行動の決まりの種類」） | T5 | |
| C39a | L164 列の印の概要（敵が列を指し、その列の束を攻防の前にひとりでに放たせる・`columnMarks.js`） | ソースへ移す（`columnMarks.js` の先頭） | T2 | |
| C39b | L165 持ち方（`mark` の `{ kind, column, settled }`・`MarkRequest`・`enemyIntentOf` が `INTENT_ADDITIONS` の3行目で `withMarkColumn`・`createIntent` の後・求めがなければキーを持たない・ターンの始めに1回決まり、ターンの間は変わらない） | ソースへ移す（`columnMarks.js` の `ColumnMark`・`withMarkColumn`。`INTENT_ADDITIONS` の行は `enemyTurn.js`（T6）にもあれば重複） | T2 | |
| C39c | L166 印の列の選び方（`pickMarkColumn`。枚数 → 数値の合計（`computeRelease` の `sum`。札の +◯ を含み束の補正は入らない）→ 左・全部空なら 0・乱数なし） | ソースへ移す（`columnMarks.js` の `pickMarkColumn`） | T2 | |
| C39d | L167 印の種類の表（`MARK_KINDS`（ルール）と `markLooks.js` の `MARK_LOOKS`（見た目）・表にない種類はルール層は印として扱わず画面は描かない） | ソースへ移す（`columnMarks.js` の `MARK_KINDS`（T2）・`js/view/markLooks.js` の `MARK_LOOKS`（T11）） | T2・T11 | タスク16 #44: 消す |
| C39e | L168 ひとりでに放つ操作（呼ぶ時（行動を使い切って動きが止まった後・準備終了の前・`boardFlow.js` の `'mark'`）・`releaseColumn(c, spendAction)` で同じ本体・行動を使わない・空振り・`settled: true`・済むまで `canResolveBattle` が偽・`columnMark()`・`canReleaseMarked()` の条件・自分で放っても済みにならない） | ソースへ移す（`Game.js` の `releaseMarked`・`canReleaseMarked`・`columnMark`・`canResolveBattle`（T2）、呼ぶ時は `js/scenes/boardFlow.js`（T14）） | T2・T14 | |
| C39f | L169 見せ方（印の列の染め・渦巻き（`columnMarkView.js`）・「混乱！」（`MarkCallShow`。時間は `animConfig.js`）） | ソースへ移す（`js/view/columnMarkView.js`（T11）・`js/anim/markCallShow.js`（T8））。札・始まりの文字の「混乱 ＋ 」は要件4（消すだけ） | T11・T8 | |
| C40a | L170 強化の概要（敵を1体倒すたびに3択と「城を修理」・ルール層（`upgradeEffects.js`・`upgrades.js`・`upgradeOffer.js`・`Game.js`）が持ち画面は読むだけ） | ソースへ移す（`js/rules/upgrades.js` の先頭など。もとからあれば消すだけ） | T3 | |
| C40b | L171 取った強化（`game.upgrades`・回数と効いた量・新しい `Game` で空・強化で変わる値は `config.js` を書き換えずこの状態から求める（関数の一覧）・上限のある強化と `canOffer`・`isCapped`・DEBUG の「取る」も止まる） | ソースへ移す（`upgrades.js` の `UpgradeState`・`js/rules/upgradeBoosts.js` の先頭） | T3 | タスク16 #39: 消す |
| C40c | L172 3択の候補（`game.upgradeOffer` の形・`next`（`'stage'`・`'planning'`）・`'choosing'` の間だけ持ち選ぶと `null`） | ソースへ移す（`js/rules/upgradeOffer.js` の `UpgradeOffer`（T3）・`Game.js` の `upgradeOffer`（T2）） | T3・T2 | |
| C40d | L173 枠と抽選（`slot`・`upgradeSlots`・出せる強化の条件・枠を重ならないように選ぶ・足りないときの埋め方・候補が少なくなる場合・乱数の順・今の設定の確率（特別の枠 ≈54.3%・ほか ≈81.9%）・兵士の枠の中の重み） | ソースへ移す（`upgradeOffer.js` の `drawUpgradeChoices`） | T3 | タスク16 #9・#37: 消す／#38: 書いた（`upgradeOffer.js` の `drawUpgradeChoices`） |
| C40d2 | L173 末尾「3択の抽選を除けば、強化を取らないゲームの攻防・予告・乱数の呼び出しは強化の導入前と同じ」 | 要件3の候補（経緯の言い回しに今の事実（強化を取らなければ乱数の呼び出しが増えない）が混ざる） | T3 | タスク16 #31: 消す |
| C40e | L174 城の枠の強化（`castleMaxHp`（+5〜10。最大・今の HP とも増える）・`autoSword`・`autoShield`・`autoHammer`（次のターンの頭から毎ターン +1・取った回数ぶん）） | ソースへ移す（`config.js` の `upgrades` の各行のコメント） | T1 | |
| C40f | L175 カードの枠（`swordCards` など（効き方 `cardSuit`・重み 0.5）・`rank1Cards`〜`rank7Cards`（`cardRank`・重み 1）・`allSuits`（3回まで）・`combo`（3回まで・`previewCards`）） | ソースへ移す（`config.js` の `upgrades` の各行） | T1 | |
| C40g | L176 兵士の枠（精鋭の確率3種（`eliteChance`・重み 2・1回 5〜10%・上限 50%・上限の手前の値・DEBUG の「取る」は 5%）・精鋭の能力3種（`elitePower`・重み 1・+1・上限なし・乱数なし・`requires`・DEBUG の「取る」は確率なしでも取れる）） | ソースへ移す（設定の行は `config.js`（T1）、効き方は `js/rules/upgradeEffects.js` の `eliteChance`・`elitePower` の行（T3）） | T1・T3 | タスク16 #10: 消す／#34: 書いた（`config.js` の精鋭の能力の行） |
| C40h | L177 精鋭（対象のスート・確率・ポイント = 1 + 能力・上振れ・抽選の乱数の順（`drawElites`）・確率 0 では呼ばない・`Game.release` の中の順・`game.elites`・0 に戻る時・`clearEliteOf`・`eliteStatus()`・`eliteBoost()`・結果の `elites`） | ソースへ移す（`js/rules/elites.js` の `drawElites`（T3）、`Game.js` の `release`・`eliteStatus`・`eliteBoost`（T2）、結果の型は `planningResults.js`（T2）） | T3・T2 | タスク16 #32: 消す／#35: 書いた（`elites.js` の `drawElites`）／#58: 書いた（`Game.js` の `release`） |
| C40i | L178 特別の枠（`actionChance`（1回 5〜10%・上限 50%・重み 2）・`battleAction`（`after`・重み 2）・`handSlot`（1回だけ・重み 1）） | ソースへ移す（`config.js` の `upgrades` の各行） | T1 | |
| C40j | L179 札の +◯（そのスートの量 + その数字の量・`cardBonusOf`・札は書き換えずどこにあっても求まる・`game.cardBonus(card)`・置けるかと束の補正の枚数は変えない） | ソースへ移す（`upgradeBoosts.js` の `cardBonusOf`（T3）・`Game.js` の `cardBonus`（T2）） | T3・T2 | |
| C40k | L180 放つ計算の足し分（`computeRelease(cards, config, boost)`・`releaseBoostOf`・区切りの合計・束の補正は `× (1 + コンボの段)`（式は `scaledReleaseBonus`・`bundleBonus` の1か所）・4スートそろいの量・強化を取らなければ同じ値） | ソースへ移す（`js/rules/release.js` の `computeRelease`） | T2 | |
| C40l | L181 ターンの始まりの行動（`advancePhase` の順・行動の数 = `start.actions` + 「この戦闘の間」 + 発動分・率 0 では乱数を呼ばない（`turnUpgradeActions`）・`NextPhaseResult` の `battleActions`・`chanceActions`・保存より前に決まる） | ソースへ移す（`Game.js` の `advancePhase`（T2）・`upgradeBoosts.js` の `turnUpgradeActions`（T3）） | T2・T3 | |
| C40m | L182「この戦闘の間」の足し分（`game.battleActionBonus`・重ねて取っても増えない・`beginUpgradeChoice` で 0・新しい `Game` で 0・中断データの項目） | ソースへ移す（`Game.js` の `battleActionBonus`） | T2 | タスク16 #57: もとから（`upgradeEffects.js` の `battleActions`。書き足しなし） |
| C40n | L183 行動のゲージの表示の値（`game.actionUpgradeStatus()` の形・率 0 なら `chance` は `null`） | ソースへ移す（`Game.js` の `actionUpgradeStatus`） | T2 | |
| C40o | L184 手札の枠の数（`config.handSize` + 取った「手札の枠」・`handSizeOf`・取ったその場で `game.hand` が伸びる） | ソースへ移す（`upgradeBoosts.js` の `handSizeOf`） | T3 | |
| C40p | L185 城を修理（いつも付く・`castleRepairPercent`%・切り捨て・頭打ち・`castleRepairAmount`・修理の量は結果の記録に入らない） | ソースへ移す（`upgrades.js` の `castleRepairAmount`） | T3 | |
| C40q | L186 自動兵士（ルール層はゲージに足すだけ・画面はターンの始まりに薄いオレンジの兵として現し、人数の表示に含め、攻防ではふつうの兵と混じる・名簿の印 `auto`・動き・結果は印によらない） | ソースへ移す（ルール側は `upgrades.js` の `turnGainsOf`（T3）、画面側は `js/anim/campTroops.js` の `appear`（T8）・`js/anim/troopRoster.js` の `markAutoTroops`（T9）） | T3・T8・T9 | |
| C40r | L187 操作（`beginUpgradeChoice`（`'result'` で敵が倒れているときだけ・候補の写しを返す）→ `chooseUpgrade`（`next: 'stage'` なら `advancePhase`）・`upgradePreview`・`repairPreview`（状態を変えず文字の側で足し算しない）） | ソースへ移す（`Game.js`） | T2 | |
| C41a | L188 強化の種類を足すとき（識別子で引く表に1行・DEBUG のボタン・「強化」タブ・3択の抽選・中断データの確かめは設定の一覧から組み立てるので書き足さない・`take` が `game.upgrades` 以外の状態を持つときは `Game` と `FIELDS` の1行（`save`・`check`・`load`）と `SUSPEND_VERSION`・消す時点と `untake` の戻し） | ソースへ移す（`config.js` の手順のブロック「強化の種類」） | T1 | |
| C41b | L189 ルール層の設定（`upgrades` に1行の項目・効き方ごとの値・`after`・`requires`・兵士の枠の決まり（同じゲージに行を足さない・新しい兵のゲージを足すときの2行と `UPGRADE_TEXTS` の2行と `OWN_KINDS`・`TROOP_LOOKS`・`waitingElites` の手直し）・新しい枠は `upgradeSlots` と `UPGRADE_SLOT_TEXT`） | ソースへ移す（`config.js` の手順のブロック「強化の種類」） | T1 | タスク16 #6: 消す |
| C41c | L190 文字（`upgradeText.js` の `UPGRADE_TEXTS` に1行・`name`・`choice(value, preview)`・`taken(row)`・`row` の形・`takenUpgradeLines`・キーは `config.upgrades` と一致・前後の値は `preview` の値を並べるだけ） | ソースへ移す（手順は `config.js` の手順のブロック「強化の種類」（T1）。「キーは一致させる」「並べるだけ」の決まりは `js/view/upgradeText.js` の `UPGRADE_TEXTS`（T13）） | T1・T13 | |
| C41d | L191 効き方（既存の11種・新しい効き方のときだけ `UPGRADE_EFFECTS` に1行 `Object.freeze({ ...EFFECT_DEFAULTS, … })`・口の一覧・`roll`・`fixedValue`・`preview` は必ず書く・ほかは既定でよい） | ソースへ移す（`js/rules/upgradeEffects.js` の手順のブロック「強化の効き方の種類」）。`config.js` の「強化の種類」のブロックからは参照する | T3 | |
| C41e | L192 合計は種類ごとに書き足さず表から引く（`upgrades.js`・`upgradeBoosts.js` が合計・`Game`・`release.js` は書き足さない・`status`・`preview` はゲームの問い合わせを読んでよい・「強化」タブの行は `status` から・「まだ強化を取っていません」は回数で判定・4スートそろい・コンボは同じ効き方の行は1つの前提） | ソースへ移す（`upgradeEffects.js` の手順のブロック「強化の効き方の種類」） | T3 | |
| C41f | L193 新しい効き方が見た目や攻防に関わるとき（見せ方を別に足す・精鋭が関わるファイルの一覧（`troopView.js`・`campTroops.js`・`releaseShow.js`・`troopCountView.js`・`boardView.js`・`deckView.js`・`troopRoster.js`・`enemyBody.js`・`enemyAttacks.js`・`impactLog.js`・`battleTimeline.js`・`troopCounter.js`・中断データの `elites`）） | ソースへ移す（`config.js` の手順のブロック「強化の種類」） | T1 | |
| C42 | L194 画面の操作の途中の状態（選択中の山札・手札の枠・束などはルール層の状態に入れず、シーンが持つ） | ソースへ移す（`js/scenes/boardSelection.js` の先頭） | T14 | |
| C43 | L195 並びの向き（山札は `cards[0]` が一番上、列は `[0]` が一番下） | ソースへ移す（`piles.js`・`columns.js`） | T2 | |
| C44a | L196 乱数（2本・プレイ用の乱数の用途・`Rng`（sfc32・`next()`・`state()`・`setState(state)`）・`Game` は `rng` として受け取り `this.random = rng.next`・再開のときは中断データの `rng` から作り直す・ルール層は `Math.random`・日付を直接読まない） | ソースへ移す（`js/rules/rng.js` の `Rng`・`Game.js` の constructor） | T2 | |
| C44b | L196「始めの状態は『はじめる』のたびに `playRng.js` の `newPlayRng()` が `Math.random` から1回だけ作る（`js/` で `Math.random` を呼ぶのはここだけ）」「敵の並びの種は `dateSeed.js` が端末の日付から作り、ゲームを作るときに外から渡す（乱数ではなく、プレイ用の乱数の呼ぶ順・回数には影響しない）」 | ソースへ移す（細部は `js/scenes/playRng.js`・`js/scenes/dateSeed.js`（T14））。2章（乱数・日付の持ち主） | T18・T14 | |
| C45 | L197 操作の結果（何が起きたかを返す・放った束の内訳と `allSuits`・`elites`・ゲージの `gains` は人数・`MarkReleaseResult` の形・空振りは `null`・放つ印がなければ `null`・演出はこの結果を見て動く） | ソースへ移す（`js/rules/planningResults.js`） | T2 | |
| C46 | L199 保存（設定・中断データ・ベストは同じ `Storage` に別の名前・各ファイル・デバッグのときの扱い・`SETTINGS_STORAGE` の `version`（1）は上げない・足した名前は `defaults` に足す） | ソースへ移す（`js/scenes/settingsStore.js` の `SETTINGS_STORAGE`・`suspendStore.js`・`bestStore.js`）＋ 2章（保存の持ち主） | T15・T18 | |
| C47a | L200 ベストの保存（名前 `bestScores`・既定値 `null`・`BEST_DEFAULTS` を `js/main.js` が `defaults` に足す・読み書きは `recordBestScores` だけ・保存された日付が今日と違えば今日のベストは 0・同じ点・低い点は更新しない・戻り値の形・デバッグは `null`） | ソースへ移す（`js/scenes/bestStore.js` の `recordBestScores`） | T15 | タスク16 #60: 書いた（`bestScores.js` の `updateBestScores`） |
| C47b | L200「形・壊れた値を『ベストなし』にする読み方（`readBestScores`）・書き換えと NEW の判定（`updateBestScores`）はルール層の純粋な計算。『今日』は `game.seed`（年月日の整数）で表し、ルール層は日付を読まない」 | ソースへ移す（`js/rules/bestScores.js`） | T7 | |
| C47c | L200「呼ぶのは負けの結果が出た1回（`BattleShowScene`。中断データを消すのと同じ所）で、戻り値を結果の画面へ渡す」 | ソースへ移す（`js/scenes/BattleShowScene.js`。E-L442 と重複） | T14 | |
| C48 | L202 中断データの概要（ブラウザを閉じても「再開」から閉じたターンの始まり（または3択の段階）に戻る・1つだけ・上書き） | ソースへ移す（`js/rules/suspendData.js` の先頭） | T7 | |
| C49a | L203 いつの状態か（各ターンの始まり（抽選が決まった後・操作の前）と3択の段階） | ソースへ移す（`suspendData.js` の先頭か `toSuspendData`） | T7 | |
| C49b | L203 保存を呼ぶ4か所（`BoardScene.init`・`BattleShowScene.goToNextPhase()`・`goToUpgradeChoice()`・`UpgradeChoiceScene`） | ソースへ移す（`js/scenes/suspendStore.js` の `saveSuspend`。E-L459 と重複） | T15 | |
| C50a | L204 版の履歴（何を足したとき何から上げたか・版 11 のデータは捨てられる） | 移さずに消す（経緯） | T18 | |
| C50b | L204「版番号はここ1か所。今は 12」「★の抽選・くじ袋の決まりにしても形と版は変えない（並びそのものは持たず、`seed`・ステージの番号・今の敵から続く）」 | ソースへ移す（`suspendData.js` の `SUSPEND_VERSION`）。「抽選・袋を入れる前の途中のゲームは今の敵のまま続き、次のステージから新しい並び」は経緯として消す | T7 | |
| C50c | L204 項目の表 `FIELDS`（形と全項目・各項目の確かめ（`isEliteState`・`isEnemyPartsShape`・`isEnemyMinionsShape`・`isEnemyStockShape`・`isSiegeShape`・`isColumnMarkShape`・`isGameStats`・`isBattleRecord`）と捨てる形・`battleRecord` は `stats` と `upgrades` の間・`structuredClone`） | ソースへ移す（`suspendData.js` の `FIELDS`。各確かめの細部は各ファイルの `is…Shape` にあれば重複） | T7 | |
| C51 | L205 持たないもの（`outcome`・`config`・画面や演出の状態・再開した3択は入りから・激昂は戦闘のターンと設定から決まる・予告の量は保存した値のまま） | ソースへ移す（`suspendData.js`） | T7 | |
| C52 | L206 口（`toSuspendData`・`readSuspendData`（例外を投げない）・`restoreGame`・決まりの状態は `enemyBehaviors.js` の `isBehaviorState` で、種類で分岐する if を `suspendData.js` に書かない） | ソースへ移す（`suspendData.js` の各関数） | T7 | |
| C53a | L207 捨てる条件（`readSuspendData` が `null` を返すとき・数値だけ変わったときは捨てない（`check` は設定の数値と比べない）・敵を倒したときは消さない・手札の長さは `handSizeOf` と比べる・`isHandConsistent` を呼ぶ順） | ソースへ移す（`suspendData.js` の `readSuspendData`・`isHandConsistent`） | T7 | |
| C53b | L207「`loadSuspend` がその中断データだけを保存から消す（`?debug` では消さずに `null`）」「負けの結果が画面に出たときも消す（`BattleShowScene.update`）」「『はじめる』は確かめずに新しい盤面を作り、`BoardScene.init` の保存が上書きする」 | ソースへ移す（`js/scenes/suspendStore.js` の `loadSuspend`（T15）・`BattleShowScene.js`（T14）・`BoardScene.js` の `init`（T14）） | T15・T14 | タスク16 #53: 書いた（`TitleScene.js` の `startGame`） |
| C54 | L208 `FIELDS` に足す決まり（1行足す・`check` は形だけ・`load` は写して使う・`SUSPEND_VERSION` を上げる） | ソースへ移す（`suspendData.js` の手順のブロック「中断データの項目」）＋ 3章にファイル名 | T7・T18 | |
| C55 | L210 アウトゲーム成長は扱う Phase で別のデータとして足す・保存は `Storage` | 移さずに消す（予定。`PROJECT_CONSTITUTION.md` 3章「先回り実装の禁止」） | T18 | |

#### 3章 処理フロー（L212〜L240）
| ID | 資料の項目 | 振り分け | タスク | 採否 |
| --- | --- | --- | --- | --- |
| D1 | L212 区切り線・L214 見出し・L216 見出し「起動と画面の流れ」 | 移さずに消す | T18 | |
| D2a | L217 画面の流れ（`index.html` → `js/main.js`（`Engine.start`）→ BOOT（最初の入力・音を鳴らせるようにする）→ TITLE → 盤面 →（負けの結果の画面）→「もう一度」で新しい盤面（スタートの音）／「タイトルへ」で TITLE・BOOT へは戻らない） | ソースへ移す（`js/main.js` の先頭・シーンを作る関数、`js/scenes/BootScene.js`） | T15 | |
| D2b | L217 タイトル（ボタンの並び・中断データがあるときだけ橙の「再開」（閉じた場所の文字・3択の段階の文字）・Enter・Space・「遊び方」「設定」にキーなし・「設定」は押して離したときにメニューを積む・`init` で `loadSuspend()` を1回だけ（毎ティック・毎描画では読まない）・共通の `enterBoard`（曲を止める → スタートの音 → `Engine.changeScene`）） | ソースへ移す（`js/scenes/TitleScene.js`） | T15 | |
| D2c | L217「盤面は『はじめる』のたびに `createBoard` で作られ、1回だけ今日の日付の種を読み（`todaySeed`。端末の日付を読むのはここだけ）、プレイ用の乱数も1回だけ作って盤面へ渡す（同じ日は同じ敵）」「『再開』では `createResumedBoard(suspend)` が中断データを渡して盤面を作る（日付も `Math.random` も読み直さない）」 | ソースへ移す（`js/main.js` の `createBoard`・`createResumedBoard`）＋ 2章（日付・乱数の持ち主） | T15・T18 | |
| D2d | L217 遊び方（HOWTO。4ページ・「まえへ」「つぎへ」（← →）・「タイトルへ」・Escape・開くたびに1ページ目・タイトル画面からだけ開く） | ソースへ移す（`js/scenes/HowToScene.js`） | T15 | |
| D3 | L218 メニューの窓（開く所と条件・`createMenu`・`createBoardMenu`・`Engine.pushScene`・タブの並びと中身・「まだ強化を取っていません」・タイトルは2つ・盤面は3つ（デバッグはさらに DEBUG）・開くたびに先頭の「設定」・閉じ方・開いている間は背面の `update` が止まり入力は届かない・タブの一覧を受けて組み立てるので後からタブを足せる） | ソースへ移す（`js/scenes/MenuScene.js`・`menuTabs.js`・`upgradeTab.js`・`js/main.js` の `createMenu`・`createBoardMenu`（T15）、開ける条件は `boardFlow.js` の `canOpenMenu`（T14）） | T15・T14 | |
| D4a | L219 デバッグの判定（`?debug`・`?debug=1`・`?a=1&debug` は真、なし・`?debug=0`・`?debugx=1` は偽）・URL を読むのは `isDebugQuery` の1か所・ほかは `Engine.debug` | ソースへ移す（`js/main.js` の `isDebugQuery`）＋ 2章（デバッグの入口） | T15・T18 | |
| D4b | L219「`Engine.debug` を読むのは `createBoard`・`drawDebugModeLayer`・`settingsStore.js` の `writeValue`・`suspendStore.js` の3つの口と `writeSuspend`・`bestStore.js` の `recordBestScores` だけ」 | 2章（デバッグの入口の行にまとめる）。各ファイルの側にもとからあるかは T15 が確かめる | T18・T15 | |
| D4c | L219「DEBUG」「MODE」の赤い2行（レイヤー `'main'` の手前の `'debugMode'`・いちばん下に積まれるシーン（BOOT・TITLE・HOWTO・盤面）が `draw` の頭で `drawDebugModeLayer` を呼ぶ・`Engine.changeScene` で切り替わるシーンを足すときは `draw` の頭で呼ぶ・`MenuScene`・`BattleShowScene` は呼ばない） | ソースへ移す（`js/scenes/debugModeLayer.js` の `drawDebugModeLayer` のドキュメントコメント。「`Engine.changeScene` で切り替わるシーンを足すときは `draw` の頭で呼ぶ」も手順のブロックにせず、このコメントに「この順に呼ぶ」型の決まりとして書く）＋ 3章に `debugModeLayer.js` の `drawDebugModeLayer`（シーンを足すときの決まり） | T15・T18 | |
| D4d | L219 デバッグでは FPS は消えた状態で始まり（`Engine.start` の直後に `Engine.fpsVisible = false`）・何も保存しない（3つの store・「再開」も出ない・結果の画面のベストの欄は「デバッグでは記録しません」）・Enter・Space は「はじめる」・デバッグのゲームも `newPlayRng()` を使う | ソースへ移す（`js/main.js`・各 store・`TitleScene.js`（T15）。結果の画面の文字は `js/view/resultText.js`（T13）） | T15・T13 | |
| D4e | L219「ふつうのときは `createDebugBoard`・`createDebugMenu` は呼ばれず、DEBUG タブへの道はない」 | ソースへ移す（`js/main.js` の `createDebugBoard`・`createDebugMenu`） | T15 | |
| D5a | L220 DEBUG タブの付き方（`createBoard` が `Engine.debug` で `createDebugBoard`・`createDebugMenu` が `createMenuTabs([強化タブ])` の後ろに `debugTab.js` のタブ・盤面の部品 `BoardMenuTarget`・ふつうの盤面・タイトルには付かない） | ソースへ移す（`js/main.js`・`js/scenes/boardDebug.js` の `BoardMenuTarget`） | T15 | |
| D5b | L220 兵の数のスライダー（0〜99 は目安・強化で超えうる・超えた値はつまみが端・数は値のまま・数を変えるとそのゲージの精鋭がなくなる（`setTroopGauge` が `clearEliteOf`）・今の値のままなら何も変わらない） | ソースへ移す（`js/scenes/debugTab.js` の `TROOP_SLIDER`（T15）・`js/rules/debugControls.js` の `setTroopGauge`（T7）） | T15・T7 | |
| D5c | L220 ステージの表示とボタン4つ（1 より下へ行かない・上の限りなし）・先の並びの一覧（20 行・1行の形・1行目は今の敵と「▶」・袋の位置「袋◯の◯番目」（`LineupRow.bag`・1 から・並びの上での位置・敵を切り替えても変わらない）・`stageLineupRow`・1行の高さ 56・下がる量（1208）） | ソースへ移す（`debugTab.js`（T15）・`js/rules/debugLineup.js`（T7）・`js/view/debugText.js` の `lineupRowText`・`js/view/debugLayout.js` の `LINEUP_ROWS`・`LINEUP_ROW_H`（T13））。「試遊で決め直す値」は予定として消す | T15・T7・T13 | |
| D5d | L220 今の敵の種類の切り替え（1段2つ）・敵の次の行動の指定（決まりごとの選択肢・毒キノコの「混乱＋…」（印の列と間隔の引き直し）・「攻撃と防御」は印を外し残りは変えない・猪の親子は今の局面でできる行動だけ（枠は局面ごとの最大）・ゴーレム（体当たりの威力は今の溜め）） | ソースへ移す（`js/rules/debugIntents.js` の `INTENT_TABLE`・`js/rules/debugControls.js`） | T7 | |
| D5e | L220 この戦闘のターンの番号（スライダー 1〜40・「敵の次の行動」の下） | ソースへ移す（`debugTab.js` の `TURN_SLIDER`） | T15 | |
| D5f | L220 城と敵の HP（「1 にする」「満タンにする」・親と子の扱い・予告は変えない）・「子を 0 にする」「親を 0 にする」（条件・1 を残す・予告の決め直し・ボタンはどの敵でも出る・`zeroEnemyChild`・`zeroEnemyParent`・`zeroPart`）・「子・亡者 +5」「子・亡者を 0 にする」・「溜め +5」「溜めを 0 にする」・「兵器を出す」「このターン発動にする」「兵器の HP を 1 にする」（効く条件・何もしない条件・乱数・触らないもの） | ソースへ移す（`debugControls.js` の各関数（T7）。`zeroPart` は `js/rules/enemyParts.js`（T6）） | T7・T6 | |
| D5g | L220 強化（見出し・「3択を出す」（窓を閉じ次の更新で積む・選ぶと今の段取りへ戻る）・「強化をすべて外す」・「{名前} を取る（今 N 回）」（一覧から組み立てる・今は 26 個・1列（`UPGRADE_COLS`））・上限は何も起きない・効く時期（自動兵士・精鋭・行動の数は次のターンから）・最大 HP の「取る」は +5（`fixedUpgradeValue`）ですぐ増える・手札の枠はその場で増える・すべて外すと手札と「この戦闘の間」） | ソースへ移す（`debugControls.js` の強化の操作（T7）・`debugTab.js`（T15）・`debugLayout.js` の `UPGRADE_COLS`（T13）・`js/rules/upgrades.js` の `fixedUpgradeValue`（T3）） | T7・T15・T13・T3 | |
| D5h | L220 FPS の表示（チェックボックスと値・14章）・「焼き付けで描く」（FPS の値の下・入れると焼き付け・盤面ごとに「入れた」から・保存しない・攻防の演出中も同じ） | ソースへ移す（`debugTab.js`（T15）・`js/view/troopBakes.js` の `troopBakesEnabled`（T12）） | T15・T12 | |
| D5i | L220 ルールの値（並び・元に戻すボタン・組の見出しの並び・スライダー 110 個・1体のポイントの刻み・項目名の横に効く時期・値の種類と範囲と文字（`slime.split.percent`・`stageStars.*.rise`・`rage.fromTurn`・`rage.stepPercent`・`RULE_SLIDERS`）・`config.js` の値を範囲の外にしたら見直す・写しの値は `debugRules.js` の操作でだけ変える・効く時期の一覧・すぐ効く値の扱い（最大 HP・親と子の `fitPartsToMax`・猪の項目名「最大 HP（合計）」）・最小 ≤ 最大・「元に戻す」で 110 個・保存しない） | ソースへ移す（`js/scenes/debugRuleSliders.js` の `RULE_SLIDERS`・`RULE_FORMATS`（T15）・`js/rules/debugRules.js`・`debugRuleItems.js`（T7）・`js/view/debugText.js` の時期の文字（T13）） | T15・T7・T13 | |
| D5j | L220「部品は盤面のデバッグの口（`boardDebug.js` の `BoardDebug`）を呼ぶだけで、ルールの状態は、ルール層のデバッグ用の操作（`debugControls.js`）と、ルールの値の操作（`debugRules.js`）でだけ変わる」 | ソースへ移す（`js/scenes/boardDebug.js` の先頭）＋ 2章（デバッグの状態の書き換え） | T18・T15 | |
| D5k | L220 戦闘のターンの番号の変更（段取りの間・今の予告の量を激昂の倍率で数え直す・抽選し直さない・乱数なし・元に戻すと元の量・敵を切り替えると 1・表示と曲も合う（`BoardDebug` が `flow.matchRageBgm`）） | ソースへ移す（`debugControls.js` の `setBattleTurn`（T7）・`boardDebug.js` の `setBattleTurn`（T15）） | T7・T15 | |
| D5l | L220 ステージを移す（`moveStage`。そのステージの敵・HP 満タン・決まりの状態は初期値・予告を決め直す・戦闘のターンは 1）・敵の切り替え（`switchEnemy`。種類だけ・番号は変えない・加算は今のステージ・倒すと次のステージのふつうの敵）・段取りの間だけ効く・触らないもの・兵が動いている間（`releaseShow.isBusy()`）は兵の数を変えられない（見出しで知らせる）・ステージの始まりは出さず戦闘の曲だけ（`enterSwitchedEnemy`） | ソースへ移す（`debugControls.js`（T7）・`boardDebug.js`・`debugTab.js`（T15）・`js/scenes/boardFlow.js` の `enterSwitchedEnemy`（T14）） | T7・T15・T14 | タスク16 #42: 書いた（`debugControls.js` の `moveStage`・`switchEnemy`） |
| D6a | L221 起動の手順（`Storage.open`（`SETTINGS_STORAGE` の `defaults` に `SUSPEND_DEFAULTS`・`BEST_DEFAULTS`・`key`・`version` は設定のまま）・`applySoundSettings`（`SE_VOLUME`・`BGM_VOLUME` は保存の初期値）・`Assets.load`（効果音と BGM を同じ `sounds` で）・`Engine.start` の直後に `Engine.fpsVisible = false`（デバッグでは FPS を左上に出した状態で始まるため））・BOOT では音を鳴らさない | ソースへ移す（`js/main.js`・`js/scenes/BootScene.js`） | T15 | |
| D6b | L221 タイトルの曲（TITLE に入るとループ・遊び方との行き来で途切れず頭に戻らない・遊び方は効果音を鳴らさない・「はじめる」「再開」で短いフェードアウトで止めてスタートの音・結果の画面から「タイトルへ」で頭から・「もう一度」はスタートの音（BGM は負けた時点で止まっていて新しい盤面が自分で流す）） | ソースへ移す（`TitleScene.js`・`HowToScene.js`（T15）・`js/scenes/bgmCues.js`・`ResultScene.js`（T14）） | T15・T14 | |
| D6c | L221 戦闘の曲（最初の曲の時刻（待ち時間 `BGM_TIMING.startToStageMs` の後・ターンの始まりからの再開・TURN 2 以降の再開・3択の段階からの再開は待ち 0 で流さず約束も立てない（`BoardFlow.resumeFrom`）・3択の後は次のステージの始まりと同時）・どの敵でも同じ（`BATTLE_BGM` の `normal`＝`stage`・`battleBgmName(enraged)`・`game.enemyRage()` を読むだけ）・ステージの始まりと同じ時刻に頭から・ステージの間はループ・激昂の曲（`enraged`＝`rage`・`dragon.mp3`）へ激昂に入るターンの始まりでクロスフェード（`rageFadeMs`）・次の敵で戻る・`playBattleBgm` と `matchBattleBgm` の使い分け） | ソースへ移す（`bgmCues.js`・`boardFlow.js`（T14）・`js/audio/soundConfig.js` の `BATTLE_BGM`・`BGM_TIMING`（T15）） | T14・T15 | |
| D6d | L221 攻防の演出で HP が 0 になった瞬間に BGM を短いフェードアウトで止め、敵を倒した後の案内・負けの結果と同時に `win`・負けの音・そのほかの効果音は盤面から鳴らす | ソースへ移す（`js/scenes/BattleShowScene.js`・`soundCues.js`） | T14 | |
| D6e | L221「BGM・効果音の呼び出し（音量の設定を含む）は `bgmCues.js`・`soundCues.js` の中だけで行う」 | 2章（音の持ち主） | T18 | |
| D7a | L223 見出し・L224 冒頭の予告の決め方の要約（行動回数（基本5・金貨で最大+2）・決まりごとの予告の決め方・防御の抽選・持ち越す敵・隙・激昂の要約） | 重複（C9・C13〜C24・C36・C40l）。消す | T18 | |
| D7b | L224「次のフェーズへ進むときは、予告の前に `battleTurn` を更新する」「敵を倒した後のフェーズでは、3択で強化を選んだ後に、次のステージへの入れ替えもここで（予告の前に）行う（ゲームの最初はステージ 1 で、ルール層を作るとき）」 | ソースへ移す（`Game.js` の `advancePhase`・`chooseUpgrade`・constructor。C27 と重なる） | T2 | |
| D7c | L224 兵器を数えるのは予告と決まりの状態の後・中断データの保存の4か所・自動兵士の量・行動回数の足し | 重複（C37c・C49b・C9・C40l）。消す | T18 | |
| D7d | L224 ステージの始まり（新しい敵が右の画面の外から入る・STAGE のロゴと番号（数字の絵）・敵の名前（文字）・約 1500ms・戦闘の曲も同時・終わるまでタップを無視・入る前の敵は描かない）→ フェーズの始まり（TURN のロゴ・戦闘のターンの番号・予告の文字・数え下ろし・約 1000ms・タップを無視） | ソースへ移す（段階は `js/scenes/boardFlow.js`（T14）、見た目は `js/view/bannerView.js`（T11）、長さは `js/anim/bannerConfig.js`・入りは `js/anim/enemyEntrance.js`（T8））。予告の文字の例（「攻撃 3 ／ 防御 2」など）は要件4（消すだけ） | T14・T11・T8 | |
| D7e | L224 フェーズの始まり（TURN の表示と同時）に自動兵士が陣地の家へ現れる（`autoTroopAppearMs` かけて濃くなる）・現れるまで人数の表示は「ルール層の値 − 自動兵士の量」 | ソースへ移す（`js/anim/campTroops.js` の `appear`・`releaseShow.js` の `landAuto`（T8）・`BoardScene.js`（T14）） | T8・T14 | |
| D7f | L224 兵器が出たターンの兵器もフェーズの始まりと同時に上から落ちて現れる（`siegeArrival.js`。それまでは兵器の絵・ゲージ・札は出さない） | ソースへ移す（`js/anim/siegeArrival.js`） | T8 | タスク16 #61: 書いた（`boardView.js` の `topGaugeValues`・`siegeView.js` の `drawSiegeEngine`。札は書かず（RES 5章））；タスク29b #8: 申し送り |
| D7g | L224 再開した盤面（戦闘のターンが 2 以上：ステージの始まりを出さず・敵は初めから立つ・待ちの間は合図も曲もなく盤面もメニューも触れない・待ちの後に曲と TURN を同時に。1 ならふつう）・再開の `init` では保存も消去もしない・3択の段階なら `update` の頭ですぐ同じ候補の3択を積む（合図を出さない・メニューを開けない・タップを受けない） | ソースへ移す（`boardFlow.js` の `resumeFrom`・`BoardScene.js`） | T14 | |
| D7h | L224 敵の次の行動の予告はいつも札で出す・巨人は数え下ろし | 要件4（消すだけ） | T18 | |
| D8a | L225「段取り中: 入力をシーンが受け、当たりを `view` の配置で調べ、ルール層の操作を呼び、結果を `anim` に渡す」 | 重複（`PROJECT_CONSTITUTION.md` 3章・D13b）。消す | T18 | |
| D8b | L225 放つ見せ方（下から玉に変わる（待ちは最大約 0.4 秒）・上る・区切りごとに合体して式（足す量 = 枚数 − 1・最大 +6・0 は加算量だけ）・攻撃・防御・修理の玉は陣地へ弧を描いて飛んで弾ける・兵が1体ずつずれて家へ跳ぶ・精鋭は後ろの体が青い兵（`landTroops` の `elites`・`elitePoints`）・数え上げは人数 + 上振れまで） | ソースへ移す（`js/anim/releaseShow.js`・`orbTrack.js`（T8））。式の文字は要件4（`battleText.js`） | T8 | |
| D8c | L225 金貨の玉は最上部の金貨のゲージへ飛び、着くとゲージが伸びる（表示値はルール層の値 − まだ着いていない分） | ソースへ移す（`releaseShow.js`） | T8 | タスク16 #49: 消す |
| D8d | L225 4スートそろい（最後の区切りの玉が飛び始めるのと同時に「4スート +1」（約 0.9 秒）・4つの小さな玉が少しずつずれて飛ぶ・+1 の兵・全部着くまで準備終了は出ない） | ソースへ移す（`js/anim/allSuitsTrack.js`・`releaseShow.js`） | T8 | |
| D8e | L225「捨て札の枚数は放った時点で増える」 | ソースへ移す（`js/view/deckView.js`） | T11 | |
| D8f | L225 段取りの間の兵（陣地の家で待ち放つたびに増える）・人数の表示（段取りの間も出す・ルール層の値 − まだ着いていない分・上振れの表示値は `extraValues`、なければ `game.eliteBoost()` の `extra`（`boardView.js` の `troopExtras`）） | ソースへ移す（`js/view/boardView.js` の `troopExtras`） | T11 | |
| D8g | L225 陣地の兵の呼吸・戦闘の段の敵の伸び縮み（群れは1体ずつずれた拍子・絵は足元を軸に） | ソースへ移す（`js/anim/troopBreath.js`・`enemyIdle.js`） | T8 | |
| D8h | L225「群れの敵は HP ÷ 1体のポイント（切り上げ）の体で、割り切れなければ前の1体が傷ついた姿（傾いて暗い）」 | ソースへ移す（`js/view/bodyPoints.js`） | T12 | |
| D8i | L225 カードの動き（置く・束を移すで長い列の詰めが変わると、動くカードが着いてから（`cardMoveMs` の後）もとからあったカードが滑らかに動く（`columnSettleMs`・移す元の列も同じ時刻から・放つでは起きない・燃える札では起きない））・山札のめくれ（`deckFlipDelayMs` の後・待つ間は下のカードが裏のまま・補充のめくれも同じ） | ソースへ移す（`js/anim/planningMotion.js`・`columnSettle.js`） | T8 | |
| D9a | L226 準備終了と BATTLE!（全部終わってから準備終了（効果音・暗くする）・出きった後のタップで BATTLE!（効果音・約 700ms）・消えた後に `resolveBattle`・使い切ってから準備終了までタップを無視し選択を外す・準備終了中のタップは BATTLE! を始めるだけ・BATTLE! の間のタップは何も起きない） | ソースへ移す（`js/scenes/boardFlow.js`・`BoardScene.js`） | T14 | |
| D9b | L226 攻防の計算の中身の順（相殺・城・ブレスで燃やす・回復・敵の防御での相殺・自軍の攻撃・修理） | 重複（C28）。消す | T18 | |
| D9c | L226 ひとりでに放つ印の段階（行動を使い切って動きが止まったとき・`canReleaseMarked()`・準備終了の前に `'mark'` が `releaseMarked` を呼ぶ・「混乱！」・空振り・玉と兵が全部着いてから準備終了・印のないターンは通らない） | ソースへ移す（`boardFlow.js`。C39e と重なる） | T14 | |
| D9d | L226「演出の長さは `js/anim/bannerConfig.js` の `BANNER_ANIM`、段階の管理は `js/scenes/boardFlow.js`」 | 移さずに消す（索引。各ファイルの先頭にある） | T18 | |
| D10a | L227 攻防の演出のシーンを `Engine.pushScene` で積む・待っていた兵の数を引き継ぐ（家の番号は 0 から・自動兵士の印も）・自軍の兵は時刻 0 から同じ家・`form` の段は敵の守りが現れる段だけ | ソースへ移す（`js/scenes/BattleShowScene.js`（T14）・`js/anim/battleTimeline.js`（T9）） | T14・T9 | |
| D10b | L227 兵の動き（1人＝1体・弾む（`BATTLE_ANIM.moveStyle` で揺れるにも）・相打ち・当たった後・打撃で逆向きへ弾かれ放物線で落ちる（自軍は左・敵の群れは右）・シールド・炎・絵の体は別・段の中だけに描く・修理は城に入って消え HP が増える・使われなかった兵は城へ帰る） | ソースへ移す（`js/anim/troopMotion.js`・`troopRoster.js`） | T9 | |
| D10c | L227 人数を兵が消えるたびに減らす（ポイントで数え、精鋭は使われた分） | ソースへ移す（`js/anim/troopCounter.js`） | T9 | |
| D10d | L227 名簿は攻防の始めに1回だけ作り、毎フレームは時計から位置を計算するだけ | ソースへ移す（`troopRoster.js`・`battleDirector.js`） | T9 | |
| D10e | L227 兵ごとのずれ（種類と番号から・乱数なし）・当たる間隔（`hitStaggerMs`・上限 `hitStaggerMaxMs`）・当たるたびに音・HP の表示値は当たりのポイントの分ずつ減る | ソースへ移す（`js/anim/troopJitter.js`・`troopRoster.js`・`battleTimeline.js`（T9）。音は `soundCues.js`（T14）） | T9・T14 | |
| D10f | L227 当たる・城に入るときの足元（`CONTACT_HALF_H`） | 重複（B30e）。消す | T18 | |
| D10g | L227 攻防の見せ方の敵ごとの部分（敵の種類ごとの表は `enemyShows.js`・猪の親子の並び（`lift` 45・足元 y 290・帯）・子の攻撃のうり坊・守るターンのシールド・突進・大突進は `dashStraight`・群れの敵の絵・大きさ・並ぶ場所の表・狼の群れの `march`・オーガの 1.5 倍・ヒットストップ 2 倍・音 0.7（`pace`・`ENEMY_PACES`・`ENEMY_HIT_RATE`）・シールドを張る敵の一覧・駆け寄る敵と `DASH_STYLES`（`dashSwift` を使う敵がいない）・ゴーレムの `slow`・ドラゴンのブレス・侵略軍の赤い兵） | 要件4（消すだけ）。ファイルをまたぐ決まり（`ENEMY_SHOWS` の `pace` は `ENEMY_PACES` の名前・`dash` は `DASH_STYLES` の項目名・音の高さは `soundConfig.js` の `ENEMY_HIT_RATE` を敵の種類で引く・`hordeCharge` の敵は `TroopSwarm.applyChargePose`）は要件4（次の作業で移す） | T18・T29 | |
| D10h | L227 見せ方の仕組み（親子は出来事 `enemyDamage.parts` のとおり当たる先ごとの段 `enemyHit`（計算し直さない）・親の絵は親の HP 0 の段の終わりに落ちうり坊は残る（`isEnemyFigureDown`）・HP の表示は合計・群れは HP ÷ 1体のポイントの体・攻撃の群れと守りの群れは同時に右から跳ねて現れる・ポイントで消し合う（`pointMatch.js`。オーガの例）・体は1体目の当たりで傷つきポイントを使い切ると落ちる・守りの余りは帰る・攻撃の量 0 なら守りだけ・「-N」は HP が減る量（`impactLog.js`）・シールドは防御の量の数・剥がれた後の兵の数がダメージ・打撃はヒットマークと防御の兵が弾かれる・駆け寄り（`dash`）と戻り（`dashBack`。城が落ちるときは戻らない）・打撃・突撃・修理は駆け寄り・戻りの後） | ソースへ移す（`js/anim/enemyBody.js`・`enemyAttacks.js`・`battleSteps.js`・`dashSteps.js`（T10）・`troopRoster.js`・`impactLog.js`・`pointMatch.js`（T9））。ポイントで消し合う・「-N」・守りの余りは T9、体・打撃・駆け寄り・当たる先ごとの段は T10 | T10・T9 | タスク16 #20: 消す |
| D10i | L227 子・亡者・ゴーレムの見せ方 | 重複（C35d・C35g・C35h・C36f）。消す | T18 | |
| D10j | L227 侵略軍との攻防の見せ方（剣の当たる順・兵器の HP の表示値・崩れる・撃つ段・時間割の `siege`） | 重複（C37f）。消す | T18 | |
| D10k | L227 札が燃える段（敵の攻撃の段と同時に始まる・1枚ずつ炎・赤く明滅・捨て札へ飛ぶ・敵の攻撃の段がなければ城の被害の後・燃える札の上の小さな炎） | ソースへ移す（`js/anim/burnTrack.js`・`battleSteps.js`） | T10 | |
| D10l | L227 絵の敵を倒すと跳ねて落ちる・スライムは HP の割合で縮み（シールドの並び・当たる位置・札の高さも合わせる）・体に当たった兵でへこむ（シールドでは起こさず倒れ始めの手前で戻る・`figureDent.js`）・倒した後の余りは城へ帰る・落ちるもの・現れるもの・ヒットマークは段の中だけ | ソースへ移す（`enemyBody.js`・`figureDent.js`（T10）、縮みは `js/view/figureScale.js`（T12））。札の高さは要件4 | T10・T12 | |
| D10m | L227 敵ごとの攻撃の音を鳴らす時（撃つ瞬間＝敵の攻撃の最初の段の始め・狼の群れは `enemyMarch` の始め・駆け寄る敵は駆け寄った後の打撃の始め・ブレスは炎が出始めるとき）・鳴らさないもの | ソースへ移す（`js/scenes/soundCues.js` の `ENEMY_ATTACK_SE`（T14）・`js/anim/battleCues.js` の `'enemyAttackStart'`（T9）） | T14・T9 | |
| D10n | L227 攻防の演出中も背面の盤面は、演出の写しから燃える前の列と捨て札の枚数で見える | ソースへ移す（`BattleShowScene.js`（燃える段の盤面の見た目）・`boardView.js`） | T14・T11 | |
| D10o | L227 敵の回復は城の被害の後に HP が増え、緑の「+量」が浮き出る段 | ソースへ移す（`js/anim/popTrack.js`・`battleTimeline.js`） | T9 | |
| D10p | L227 攻防のエフェクト（ヒットストップ（演出の時計だけ止まる・同じ時刻は1回・段ごとの上限）・白い光・「-N」と粒（HP が減らない当たりでは出ない）・修理の粒・大きな一撃（ヒットストップが長い・戦闘の段の中の絵が揺れ、ソリティアの段・最上部のゲージ・人数の表示は揺れない・撃つ瞬間に光る）・ための段（後ろに反って膨らみ段が暗くなる・音なし）・待機の呼吸（ための動き・倒れる動きを優先）・踏み込みの加速（当たる時刻は変わらない）・演出の終わりはエフェクトが消える時刻を含む） | ソースへ移す（`js/anim/hitStop.js`・`impactFx.js`・`stageFx.js`・`chargeShow.js`・`battleFx.js`（T10）・`js/view/battleShowView.js`（T12））。大きな一撃・ための動きの敵の一覧は要件4（消すだけ） | T10・T12 | |
| D10q | L227 攻防の演出の途中のタップでは何も起きない（早送り・スキップはない）・最上部の HP ゲージと数字は演出の HP の表示値・終わったら `Engine.popScene` | ソースへ移す（`BattleShowScene.js`） | T14 | タスク16 #62: 書いた（`battleShowView.js` の `drawBattleShow`） |
| D11a | L228 決着も撃破もなければ演出の終わりから少し間を置いて自動で次のフェーズへ | ソースへ移す（`BattleShowScene.js` の `goToNextPhase`） | T14 | |
| D11b | L228 倒した敵の案内（「○○を倒した！」・内訳（取れた項目だけ・2列の格子・`DEFEAT_TALLY_ANIM` の間隔で順に・速さの倍率に従う）・合計（「+975　SCORE 3,250」）・「タップで次へ」は出そろった後・出そろう前のタップは何もしない・`DefeatTally` の時計は `BattleShowScene` が演出の後に進める） | ソースへ移す（`BattleShowScene.js`（T14）・`js/anim/defeatTally.js`（T8）・`js/view/defeatLayout.js`・`battleShowView.js` の `drawDefeat`（T12）・`js/view/scoreText.js`（T13）） | T14・T8・T12・T13 | |
| D11c | L228 3択の画面（暗幕・次の敵の絵・名前・Lv・右からずれてスライドして入る札（候補3つと「城を修理」）・約 600ms は押せない・1タップで決まる・選んだ札の反応（押し込み・光・ほかは薄く）・その後に `chooseUpgrade`・速さの設定に合わせない一定の長さ・BGM は止まったまま・選ぶと次のステージへ進み保存・ステージの始まり → フェーズの始まり） | ソースへ移す（`js/scenes/UpgradeChoiceScene.js`（T14）・`js/anim/upgradeChoiceShow.js`・`upgradeChoiceConfig.js`（T8）・`js/view/upgradeChoiceView.js`（T13）） | T14・T8・T13 | |
| D11d | L228 城の HP が 0 になったときだけ負けとして決着 | 重複（C28）。消す | T18 | |
| D11e | L228 決着したら演出の終わりに、負けの音と同じ1回に中断データを消し（倒したときは消さない）、ベストを記録し（デバッグでは記録しない）、結果の画面を積む | ソースへ移す（`BattleShowScene.js`。E-L442 と重複） | T14 | |
| D11f | L228 結果の画面（板は画面の高さの約 8 割・並び・中身のドラッグのスクロール・右端のつまみ・ボタンは板の下に固定・押して同じボタンの上で離したときだけ・「もう一度」と「タイトルへ」の行き先・積まれている間も背面は描かれ続ける） | ソースへ移す（`js/scenes/ResultScene.js`（T14）・`js/view/resultLayout.js`・`resultView.js`・`resultText.js`（T13）・`js/scenes/dragScroll.js`（T15）） | T14・T13・T15 | |
| D12a | L230 見出し「自軍の複数ポイントの兵（精鋭）の消し合いの作り（攻防）」 | 移さずに消す | T18 | |
| D12b | L231 並びと引き継ぎ（ふつうの兵が先・精鋭が後ろ（`sortRanked`・`markEliteTroops`）・`waitingElites` で引き継ぎ時刻 0 から同じ家・合わなければ Error・`BattleSnapshot.elites`） | ソースへ移す（`js/anim/troopRoster.js`・`battleTimeline.js`（T9）・`battleSteps.js`（T10））。「`battle.js` はポイントを知らない」は C25 と重複 | T9・T10 | |
| D12c | L232 相打ち（`clashPairs`・`matchPoints`・最後の組の切り方・自軍の兵の組は同じ時刻で合計を1回で減らす（理由）・敵の側は組ごと） | ソースへ移す（`troopRoster.js` の `clashPairs`・`js/anim/pointMatch.js`） | T9 | |
| D12d | L233 敵・シールドへの当たり（`chargePairs`・`TroopHit[]`・`chargePoints`（`spendFromFront`）・精鋭は自分のポイントをシールド・守り → 敵の順に使う・境目の精鋭・`strikes`（`EnemyStrike`）・`impactLog.js` が「-N」を1つにまとめる・`dropEnemyHpByHits`） | ソースへ移す（`troopRoster.js`・`impactLog.js`・`battleTimeline.js`（T9）・`enemyBody.js`（T10）） | T9・T10 | |
| D12e | L234 打撃・修理（`strikeTroops`・`spendFront`・ヒットマークは打たれた兵のいまの位置・盾の精鋭はそのポイントだけ止める・ハンマーの精鋭（`enterCastle`）・`addHeal`） | ソースへ移す（`js/anim/enemyAttacks.js`（T10）・`troopRoster.js`・`battleTimeline.js`（T9）） | T10・T9 | |
| D12f | L235 人数の表示値（`troopCounter.js`・`rosterPointDrops`・`touchTroopPoints`（`woundHits`・`woundAt` は変えない）・`rosterEndTimes`（理由）） | ソースへ移す（`troopCounter.js`・`troopRoster.js`・`troopMotion.js`） | T9 | |
| D13a | L237 見出し「1ティックの中での役割」 | 移さずに消す | T18 | |
| D13b | L238「シーンが入力を受け、ルール層の操作を呼び、結果を `anim` に渡す。操作が成り立ったときは、シーンが効果音を鳴らす」 | 重複（`PROJECT_CONSTITUTION.md` 3章・`soundCues.js` の先頭）。消す | T18 | |
| D13c | L238 ポインタ入力は `'down'` で受ける・例外（BOOT・TITLE・遊び方は押して離したとき（`'up'`）・メニューの窓は種類によらず窓へ・結果の画面（ボタンは `'up'`・中身は `'down'`・`'move'`・`'up'` でスクロール・`resultHitTest`）） | ソースへ移す（各シーンの `onPointer`：`BootScene`・`TitleScene`・`HowToScene`・`MenuScene`（T15）・`ResultScene`・`BoardScene`（T14）） | T15・T14 | |
| D13d | L238「当たり判定は `js/view/layout.js` の `hitTest` で行う（`Engine.addButton` は使わない）」 | 2章（当たり判定の持ち主）。`layout.js` は要件4 | T18 | |
| D13e | L238 盤面のタップの処理の順（`'down'` → TURN の区画（`flow.canOpenMenu(game)` かつ `layout.turnHitTest`）→ 札が動いている間の無視 → `flow.tap(game)` → 行動を使い切っていれば選択を外す → 盤面の操作） | ソースへ移す（`js/scenes/BoardScene.js` の `onPointer`） | T14 | |
| D13f | L238 タップを無視する間の一覧・準備終了が出ているときのタップは BATTLE! を始める | ソースへ移す（`BoardScene.js`・`boardFlow.js` の `tap`） | T14 | |
| D13g | L239「シーンが `anim` の時間を進める。ルール層の状態は変えない」 | 重複（`PROJECT_CONSTITUTION.md` 3章）。消す | T18 | |
| D13h | L239 盤面の時計はエンジンの `dt` をそのまま足す（倍率なし）・攻防の演出のシーンは `battleSpeedRate()` を攻防の始めに1回読んで `dt` に掛ける（結果は変わらない） | ソースへ移す（`BoardScene.js`・`BattleShowScene.js`） | T14 | |
| D13i | L239 攻防の演出の管理は壁の時計とヒットストップの並びで演出の時計を求め、見た目・HP・音のきっかけは演出の時計で答える（時間割の時刻は変えない）・HP 0 を演出の時計で答える | ソースへ移す（`js/anim/battleDirector.js`） | T9 | |
| D13j | L239 時計を進めた直後に直前の進みの間のきっかけを見て効果音を鳴らす（`draw` では鳴らさない）・BGM はシーンの `update`・入力・`init`（タイトル）で行い `draw` では行わない | ソースへ移す（`js/scenes/soundCues.js`・`bgmCues.js` の先頭） | T14 | |
| D13k | L239 盤面の段階の管理がスタートの後の待ち時間と合図の時計を `update` の `dt` で数える | ソースへ移す（`boardFlow.js`） | T14 | |
| D13l | L240 `draw`（シーンが `view` を呼び、状態と `anim` の見た目の値から描く・状態は変えない） | 重複（`PROJECT_CONSTITUTION.md` 3章）。消す | T18 | |

#### 4章 各モジュールの責務リファレンス（L242〜L471）
| ID | 資料の項目 | 振り分け | タスク | 採否 |
| --- | --- | --- | --- | --- |
| E1 | L242 区切り線・L244 見出し・L246〜L247 表の頭 | 移さずに消す | T18 | |
| E2 | L248 `index.html`（import map・canvas・`js/main.js` の読み込み・CSS／ゲームの処理は違反） | 1章（`index.html` の行） | T18 | |
| E3 | L249 `oz/` | 1章（`oz/` の行）。中身は `PROJECT_CONSTITUTION.md` 3章と重複 | T18 | |
| E-L250 | L250 `js/main.js` の書いてよいこと | ソースへ移す（`js/main.js` の先頭・各関数）。「URL を読むのはここだけ」は2章（D4a と同じ） | T15 | |
| E4 | L251 `js/rules/` の書いてよいこと・違反 | 1章（ルール層の行と import の向き）。違反の列は `PROJECT_CONSTITUTION.md` 3章と重複。デバッグ用の操作・写しは2章（D5j） | T18 | |
| E5 | L252 `js/scenes/` | 1章（シーンの行と向き）＋ 2章（`Sound` の持ち主） | T18 | |
| E6 | L253 `js/view/`（`oz` の import は `troopBakes.js` の `CanvasCache` だけ） | 1章（向きの例外 `troopBakes.js`）。`campSlots.js` などを `anim` からも使う理由は E-L383・E-L387・E-L388 | T18 | |
| E7 | L254 `js/anim/`（`js/view/campSlots.js`・`figureScale.js`・`bodyPoints.js` の実行時の import・ほかは JSDoc の型だけ・音のきっかけを答える） | ソースへ移す（例外の理由は `campSlots.js`・`figureScale.js`・`bodyPoints.js` の先頭（T12））。1章（向きの例外はファイル名だけ） | T18・T12 | |
| E8 | L255 `js/audio/` | 1章 | T18 | |
| E9 | L256 `tools/` | 1章 | T18 | |
| E10 | L257 `js/ui/`（使う予定がない） | 1章（今の事実「使わない」として） | T18 | |
| E11 | L258 `assets/`（書き出したスプライトJSの手編集は違反） | 1章。違反の列は `PROJECT_CONSTITUTION.md` 3章と重複 | T18 | |
| E12 | L260〜L263 見出し「作成済みのファイル」・表の頭 | 移さずに消す | T18 | |
| E-L264 | `js/rules/config.js`（`RULES` の中身・敵12種の各設定・`stageStars`・`stageGrowth`・`rage`・強化の設定・`scoreItems`・写し） | ソースへ移す（`config.js` の先頭・`Rules` と各型・`enemies`・`upgrades` の各行のコメント。値そのものはコードにある） | T1 | |
| E-L265 | `js/rules/debugRuleItems.js` | ソースへ移す（同ファイルの先頭・主な関数・型） | T7 | タスク16 #7: 消す |
| E-L266 | `js/rules/debugRules.js` | ソースへ移す（同上） | T7 | |
| E-L267 | `js/rules/card.js` | ソースへ移す（同上） | T2 | |
| E-L268 | `js/rules/rng.js` | ソースへ移す（同上） | T2 | |
| E-L269 | `js/rules/suspendData.js`（「版 11 のデータは捨てられる」「このとき版を 10 に上げた」「版 11 で足した」「版 12 で足した」は経緯として消す） | ソースへ移す（同上） | T7 | タスク29b #2: 書く（`Game.js` の先頭） |
| E-L270 | `js/rules/shuffle.js` | ソースへ移す（同上） | T2 | |
| E-L271 | `js/rules/piles.js` | ソースへ移す（同上） | T2 | |
| E-L272 | `js/rules/columns.js` | ソースへ移す（同上） | T2 | |
| E-L273 | `js/rules/release.js` | ソースへ移す（同上）。「束の補正の式はここ1か所」は2章にも | T2 | |
| E-L274 | `js/rules/columnMarks.js` | ソースへ移す（同上） | T2 | |
| E-L275 | `js/rules/Game.js`（状態・操作・問い合わせ・`enterStage`・`spawnEnemy` の呼ばれ方・記録への足し・強化・精鋭・次のフェーズ・敵の仕組みは `enemyTurn.js`・`enemyBattle.js` を呼んで返った値を入れるだけ・列の印・兵器の問い合わせ） | ソースへ移す（同上）。「敵の仕組みの呼び合わせを `Game.js` に書かない」は2章にも。「抽選を呼ぶ順・回数は乱数の替え前と同じ」は経緯の言い回し（今の事実が混ざれば要件3） | T2 | タスク16 #30: 消す |
| E-L276 | `js/rules/upgradeEffects.js` | ソースへ移す（同上） | T3 | タスク16 #8: 消す |
| E-L277 | `js/rules/upgrades.js` | ソースへ移す（同上） | T3 | |
| E-L278 | `js/rules/upgradeOffer.js` | ソースへ移す（同上） | T3 | |
| E-L279 | `js/rules/upgradeBoosts.js` | ソースへ移す（同上） | T3 | |
| E-L280 | `js/rules/elites.js` | ソースへ移す（同上） | T3 | |
| E-L281 | `js/rules/gameStats.js` | ソースへ移す（同上） | T7 | |
| E-L282 | `js/rules/battleRecord.js` | ソースへ移す（同上） | T7 | |
| E-L283 | `js/rules/score.js` | ソースへ移す（同上） | T7 | |
| E-L284 | `js/rules/bestScores.js` | ソースへ移す（同上） | T7 | |
| E-L285 | `js/rules/combatants.js` | ソースへ移す（同上） | T4 | |
| E-L286 | `js/rules/amountRoll.js` | ソースへ移す（同上） | T4 | |
| E-L287 | `js/rules/enemyActions.js`（「行動の形を作るのはここだけ。新しい行動の形が要るときはここに関数を1つ足す」を含む） | ソースへ移す（同上）。「行動の形はここだけ」は2章にも | T4 | |
| E-L288〜L296 | `js/rules/behaviors/steady.js`・`assault.js`・`cycle.js`・`inhale.js`・`buildup.js`・`either.js`・`brood.js`・`confuse.js`・`hoard.js`（各1行） | ソースへ移す（各ファイルの先頭・実装の JSDoc） | T5 | |
| E-L297 | `js/rules/enemyBehaviors.js`（末尾「新しい決まりを足すときは…」は C38o） | ソースへ移す（同ファイルの先頭・各口） | T5 | |
| E-L298 | `js/rules/enemyTurn.js`（「新しい敵の状態・予告への付け足しは表に1行足す」を含む） | ソースへ移す（同上） | T6 | |
| E-L299 | `js/rules/enemyBattle.js`（「新しい攻防への入力・攻防の後の敵の状態は表に1行足す」を含む） | ソースへ移す（同上） | T6 | |
| E-L300 | `js/rules/enemyParts.js` | ソースへ移す（同上） | T6 | |
| E-L301 | `js/rules/enemySplit.js` | ソースへ移す（同上） | T6 | |
| E-L302 | `js/rules/enemyRaise.js` | ソースへ移す（同上） | T6 | |
| E-L303 | `js/rules/enemyStock.js` | ソースへ移す（同上） | T6 | |
| E-L304 | `js/rules/enemySiege.js` | ソースへ移す（同上） | T6 | |
| E-L305 | `js/rules/enemyDefense.js` | ソースへ移す（同上） | T4 | |
| E-L306 | `js/rules/enemyTypes.js` | ソースへ移す（同上） | T4 | |
| E-L307 | `js/rules/stageOrder.js` | ソースへ移す（同上） | T4 | |
| E-L308 | `js/rules/starDraw.js` | ソースへ移す（同上） | T4 | |
| E-L309 | `js/rules/debugLineup.js` | ソースへ移す（同上） | T7 | |
| E-L310 | `js/rules/seededIndex.js` | ソースへ移す（同上） | T4 | |
| E-L311 | `js/rules/motionOrder.js` | ソースへ移す（同上） | T4 | |
| E-L312 | `js/rules/bagOrder.js` | ソースへ移す（同上） | T4 | |
| E-L313 | `js/rules/stageBonus.js` | ソースへ移す（同上） | T4 | |
| E-L314 | `js/rules/unitPoints.js` | ソースへ移す（同上） | T4 | |
| E-L315 | `js/rules/enemyIntent.js`（「新規の `stockedIntent`」の「新規の」は経緯として除く） | ソースへ移す（同上） | T4 | |
| E-L316 | `js/rules/enemyRage.js` | ソースへ移す（同上） | T4 | |
| E-L317 | `js/rules/debugIntents.js`（末尾「新しい決まりを足すときの DEBUG の指定はこの表の1行」は C38o） | ソースへ移す（同上） | T7 | |
| E-L318 | `js/rules/debugControls.js`（「DEBUG タブから `boardDebug.js` 経由でだけ呼ばれる」を含む） | ソースへ移す（同上） | T7 | タスク29b #3: 消す |
| E-L319 | `js/rules/cardBurn.js` | ソースへ移す（同上） | T4 | |
| E-L320 | `js/rules/battle.js` | ソースへ移す（同上） | T6 | |
| E-L321 | `js/rules/phase.js` | ソースへ移す（同上） | T2 | |
| E-L322 | `js/rules/hand.js` | ソースへ移す（同上） | T2 | |
| E-L323 | `js/rules/planningResults.js` | ソースへ移す（同上） | T2 | |
| E-L324 | `js/anim/animConfig.js` | ソースへ移す（同上） | T8 | |
| E-L325 | `js/anim/easing.js` | ソースへ移す（同上） | T8 | |
| E-L326 | `js/anim/bannerConfig.js` | ソースへ移す（同上） | T8 | |
| E-L327 | `js/anim/bannerShow.js` | ソースへ移す（同上） | T8 | |
| E-L328 | `js/anim/enemyEntrance.js` | ソースへ移す（同上） | T8 | |
| E-L329 | `js/anim/cardTween.js` | ソースへ移す（同上） | T8 | |
| E-L330 | `js/anim/deckFlip.js` | ソースへ移す（同上） | T8 | |
| E-L331 | `js/anim/gaugeCount.js` | ソースへ移す（同上） | T8 | タスク16 #48: 消す |
| E-L332 | `js/anim/columnSettle.js` | ソースへ移す（同上） | T8 | |
| E-L333 | `js/anim/planningMotion.js` | ソースへ移す（同上） | T8 | |
| E-L334 | `js/anim/boardAnimator.js` | ソースへ移す（同上） | T8 | |
| E-L335 | `js/anim/orbTrack.js` | ソースへ移す（同上） | T8 | |
| E-L336 | `js/anim/allSuitsTrack.js` | ソースへ移す（同上） | T8 | |
| E-L337 | `js/anim/campTroops.js` | ソースへ移す（同上） | T8 | |
| E-L338 | `js/anim/releaseShow.js` | ソースへ移す（同上） | T8 | |
| E-L339 | `js/anim/markCallShow.js` | ソースへ移す（同上） | T8 | |
| E-L340 | `js/anim/popTrack.js` | ソースへ移す（同上） | T9 | |
| E-L341 | `js/anim/battleCues.js` | ソースへ移す（同上） | T9 | |
| E-L342 | `js/anim/battleAnimConfig.js` | 要件4（消すだけ）。ファイルをまたぐ決まり（`ENEMY_PACES` は `enemyShows.js` の `pace` の名前・`DASH_STYLES` は `dash` の項目名・`figureDash.js` が `DASH_STYLES` を読む）は要件4（次の作業で移す） | T18・T29 | |
| E-L343 | `js/anim/battleSteps.js` | ソースへ移す（同上） | T10 | |
| E-L344 | `js/anim/enemyShows.js` | 要件4（消すだけ）。ファイルをまたぐ決まり（`pace` は `ENEMY_PACES` の名前・`dash` は `DASH_STYLES` の項目名・`swordsReturn` は `troopRoster.js` の `keep`・`soundCues.js` の `ENEMY_ATTACK_SE` は同じ引き方・`battleDirector.js` が `enemyPace(...).stopScale` を引く・`SIEGE_SHOW` は全敵共通）は要件4（次の作業で移す） | T18・T29 | |
| E-L345 | `js/anim/enemyAttacks.js` | ソースへ移す（同上） | T10 | |
| E-L346 | `js/anim/enemyBody.js` | ソースへ移す（同上） | T10 | |
| E-L347 | `js/anim/dashSteps.js` | ソースへ移す（同上） | T10 | |
| E-L348 | `js/anim/minionShow.js` | ソースへ移す（同上） | T10 | |
| E-L349 | `js/anim/raiseShow.js` | ソースへ移す（同上） | T10 | |
| E-L350 | `js/anim/siegeArrival.js` | ソースへ移す（同上） | T8 | |
| E-L351 | `js/anim/siegeShow.js`（末尾の式のずれは C37g。T10 が要件3として挙げる） | ソースへ移す（同上） | T10 | |
| E-L352 | `js/anim/figureDash.js` | ソースへ移す（同上） | T10 | |
| E-L353 | `js/anim/figureDent.js` | ソースへ移す（同上） | T10 | |
| E-L354 | `js/anim/hitMarks.js` | ソースへ移す（同上） | T10 | |
| E-L355 | `js/anim/troopJitter.js`（「試遊で決め直す値」は予定として消す） | ソースへ移す（同上） | T9 | |
| E-L356 | `js/anim/troopMotion.js` | ソースへ移す（同上） | T9 | |
| E-L357 | `js/anim/troopRoster.js` | ソースへ移す（同上） | T9 | |
| E-L358 | `js/anim/troopSwarm.js` | ソースへ移す（同上） | T9 | |
| E-L359 | `js/anim/troopCounter.js` | ソースへ移す（同上） | T9 | |
| E-L360 | `js/anim/burnTrack.js` | ソースへ移す（同上） | T10 | |
| E-L361 | `js/anim/hpTrack.js` | ソースへ移す（同上） | T9 | |
| E-L362 | `js/anim/battleTimeline.js`（末尾の式のずれは C37g。T10 が要件3として挙げるので T9 は扱わない） | ソースへ移す（同上） | T9 | |
| E-L363 | `js/anim/battleDirector.js` | ソースへ移す（同上） | T9 | タスク29b #4: 直す（`BattleLook.troopExtras` のコメント） |
| E-L364 | `js/anim/pointMatch.js` | ソースへ移す（同上） | T9 | |
| E-L365 | `js/anim/impactLog.js` | ソースへ移す（同上） | T9 | |
| E-L366 | `js/anim/hitStop.js` | ソースへ移す（同上） | T10 | |
| E-L367 | `js/anim/impactFx.js` | ソースへ移す（同上） | T10 | |
| E-L368 | `js/anim/chargeShow.js` | ソースへ移す（同上） | T10 | |
| E-L369 | `js/anim/stageFx.js` | ソースへ移す（同上） | T10 | |
| E-L370 | `js/anim/battleFx.js` | ソースへ移す（同上） | T10 | |
| E-L371 | `js/anim/upgradeChoiceConfig.js`（「試遊で決め直す値」は予定として消す） | ソースへ移す（同上） | T8 | |
| E-L372 | `js/anim/upgradeChoiceShow.js` | ソースへ移す（同上） | T8 | |
| E-L373 | `js/anim/troopBreath.js` | ソースへ移す（同上） | T8 | |
| E-L374 | `js/anim/enemyIdle.js` | ソースへ移す（同上） | T8 | |
| E-L375 | `js/anim/rageMarkPulse.js` | ソースへ移す（同上） | T8 | |
| E-L376 | `js/anim/defeatTallyConfig.js` | ソースへ移す（同上） | T8 | |
| E-L377 | `js/anim/defeatTally.js` | ソースへ移す（同上） | T8 | |
| E-L378 | `js/view/spriteView.js`（「兵・ゴブリンの絵の範囲の表が `bounds` と違う理由（1章のスプライトの決まり）を持つ」は B25c の中身を指す） | ソースへ移す（同上） | T11 | |
| E-L379 | `js/view/bannerLayout.js` | ソースへ移す（同上） | T11 | |
| E-L380 | `js/view/bannerView.js` | ソースへ移す（同上） | T11 | |
| E-L381 | `js/view/suitStyle.js` | ソースへ移す（同上） | T11 | |
| E-L382 | `js/view/layout.js` | 要件4（消すだけ）。ファイルをまたぐ決まり（`createEnemyFigures`・`createDefeatLayout`・`createSiegePlaces`・`createMinionPlaces`・`createFigureBands` は呼ぶだけ／`campSlots.js` を R2 列の式を味方の兵と共有するため import／`BattleLayout.enemy` は外から読まない／札の基準の位置で右端からはみ出すときは `intentView.js` が左へ寄せる・札の下端は人数の表示の枠の下端にそろえる／ブロックの数はシーンが渡す／`turnHitTest` は `hitTest` に混ぜない／`hitTest` は手札の枠の数を受け手前の枠から調べる／結果の画面の配置は `resultLayout.js`）は要件4（次の作業で移す） | T18・T29 | |
| E-L383 | `js/view/campSlots.js`（「anim → view の初めての実行時の import」の「初めての」は経緯として除き、`anim` から実行時に import される事実と理由（時間で進まない純粋関数）を残す） | ソースへ移す（同上） | T12 | |
| E-L384 | `js/view/hordePlaces.js` | 要件4（消すだけ）。「`HORDE_SKINS` と同じ識別子」「帯と `front` は `createHordePlaces` の引数 `figureBands` から受け取る」は要件4（次の作業で移す） | T18・T29 | |
| E-L385 | `js/view/minionSkins.js` | 要件4（消すだけ）。「`HORDE_SKINS` とは別（足すと群れの敵として描かれる）」は要件4（次の作業で移す） | T18・T29 | |
| E-L386 | `js/view/minionPlaces.js` | 要件4（消すだけ）。「`createFigureBands` は帯で並ぶ群れの敵も `layout.js` 経由で使う」「`isMinionInFront` の第2引数の意味」「`layout.js` が呼ぶ」は要件4（次の作業で移す） | T18・T29 | |
| E-L387 | `js/view/bodyPoints.js` | ソースへ移す（同上） | T12 | |
| E-L388 | `js/view/figureScale.js` | ソースへ移す（同上） | T12 | |
| E-L389 | `js/view/enemyFigures.js`（「狼は群れの敵になり行を外した」は経緯） | 要件4（消すだけ）。「`intentFollowsBody` が偽なら札を下げない（`figureScale.js` の `scaledIntentY`）」「`layout.js` が呼ぶ」は要件4（次の作業で移す） | T18・T29 | |
| E-L390 | `js/view/shieldCountView.js` | ソースへ移す（同上） | T12 | |
| E-L391 | `js/view/hordeSkins.js` | 要件4（消すだけ）。「大きさ・並ぶ場所は `hordePlaces.js` の `HORDE_PLACES`（同じ識別子）で決める」は要件4（次の作業で移す） | T18・T29 | |
| E-L392 | `js/view/siegePlaces.js` | 要件4（消すだけ）。「行がないのに兵器を持つ敵を描くと Error」「`layout.js` の `BattleLayout.siegePlaces` に持たれる」は要件4（次の作業で移す） | T18・T29 | |
| E-L393 | `js/view/siegeView.js` | ソースへ移す（同上） | T12 | |
| E-L394 | `js/view/releaseLayout.js` | ソースへ移す（同上） | T11 | |
| E-L395 | `js/view/orbView.js` | ソースへ移す（同上） | T11 | |
| E-L396 | `js/view/cardView.js` | ソースへ移す（同上） | T11 | |
| E-L397 | `js/view/deckView.js` | ソースへ移す（同上） | T11 | |
| E-L398 | `js/view/columnView.js` | ソースへ移す（同上） | T11 | |
| E-L399 | `js/view/markLooks.js` | ソースへ移す（同上） | T11 | |
| E-L400 | `js/view/columnMarkView.js` | ソースへ移す（同上） | T11 | |
| E-L401 | `js/view/topGaugeView.js` | ソースへ移す（同上） | T11 | |
| E-L402 | `js/view/actionGaugeView.js` | ソースへ移す（同上） | T11 | |
| E-L403 | `js/view/boardView.js` | ソースへ移す（同上） | T11 | タスク16 #47: 消す |
| E-L404 | `js/view/battleText.js` | 要件4（消すだけ）。「出す側の判定は `intentParts.js`」「内訳・合計の文字は `scoreText.js`」「結果の画面の文字は `resultText.js`」「溜めの数字の文字 `stockCountText` は `shieldCountView.js` が使う」は要件4（次の作業で移す） | T18・T29 | |
| E-L405 | `js/view/titleText.js` | ソースへ移す（同上） | T13 | |
| E-L406 | `js/view/titleView.js` | ソースへ移す（同上） | T13 | |
| E-L407 | `js/view/debugModeView.js`（「試遊で決め直す値」は予定として消す） | ソースへ移す（同上） | T13 | |
| E-L408 | `js/view/debugText.js` | ソースへ移す（同上） | T13 | |
| E-L409 | `js/view/debugLayout.js`（「試遊で決め直す値」は予定として消す） | ソースへ移す（同上） | T13 | |
| E-L410 | `js/view/menuLayout.js` | ソースへ移す（同上） | T13 | |
| E-L411 | `js/view/menuText.js` | ソースへ移す（同上） | T13 | |
| E-L412 | `js/view/creditText.js`（「発注者がここだけを書き換える（行を足せば窓に行が増える）」） | ソースへ移す（同上） | T13 | |
| E-L413 | `js/view/howToText.js`（「設定の値を変えたらこの文章も手で直す」「ページの追加・削除・並べ替えもこのファイルだけで済む」） | ソースへ移す（同上） | T13 | |
| E-L414 | `js/view/howToRichText.js` | ソースへ移す（同上） | T13 | |
| E-L415 | `js/view/howToArt.js` | ソースへ移す（同上） | T13 | |
| E-L416 | `js/view/howToView.js` | ソースへ移す（同上） | T13 | |
| E-L417 | `js/view/resultView.js` | ソースへ移す（同上） | T13 | |
| E-L418 | `js/view/resultText.js` | ソースへ移す（同上） | T13 | |
| E-L419 | `js/view/resultLayout.js` | ソースへ移す（同上） | T13 | |
| E-L420 | `js/view/enemyPortrait.js` | ソースへ移す（同上） | T12 | |
| E-L421 | `js/view/scoreText.js` | ソースへ移す（同上） | T13 | |
| E-L422 | `js/view/defeatLayout.js` | ソースへ移す（同上） | T12 | |
| E-L423 | `js/view/battleStageView.js` | ソースへ移す（同上） | T12 | |
| E-L424 | `js/view/intentParts.js` | 要件4（消すだけ）。「札と始まりの文字が共用する」は要件4（次の作業で移す） | T18・T29 | |
| E-L425 | `js/view/intentView.js` | 要件4（消すだけ）。「子を持つ敵は `minionSkinOf` に行のある敵」「印の札の色と絵は `markLooks.js` から」「札と数え下ろしの高さは `scaledIntentY`」は要件4（次の作業で移す） | T18・T29 | |
| E-L426 | `js/view/enemyView.js` | ソースへ移す（同上） | T12 | |
| E-L427 | `js/view/bodyHp.js` | ソースへ移す（同上） | T12 | |
| E-L428 | `js/view/rageMarkView.js` | ソースへ移す（同上） | T12 | |
| E-L429 | `js/view/troopBakes.js` | ソースへ移す（同上）。「`CanvasCache.create` を呼ぶのはここだけ」は2章にも | T12 | |
| E-L430 | `js/view/troopView.js` | ソースへ移す（同上） | T12 | |
| E-L431 | `js/view/eliteStyle.js` | ソースへ移す（同上） | T11 | |
| E-L432 | `js/view/hitMarkView.js` | ソースへ移す（同上） | T12 | |
| E-L433 | `js/view/troopCountView.js` | ソースへ移す（同上）。「枠の幅は `layout.js` の `TROOP_COUNTER_W`」の値は要件4 | T11 | |
| E-L434 | `js/view/battleShowView.js` | ソースへ移す（同上） | T12 | タスク16 #50: 消す |
| E-L435 | `js/view/battleFxView.js` | ソースへ移す（同上） | T12 | |
| E-L436 | `js/view/upgradeChoiceLayout.js` | ソースへ移す（同上） | T13 | |
| E-L437 | `js/view/upgradeText.js` | ソースへ移す（同上） | T13 | |
| E-L438 | `js/view/upgradeChoiceView.js` | ソースへ移す（同上） | T13 | |
| E-L439 | `js/view/handView.js` | ソースへ移す（同上） | T11 | |
| E-L440 | `js/view/handLayout.js` | ソースへ移す（同上） | T11 | |
| E-L441 | `js/scenes/BoardScene.js` | ソースへ移す（同上） | T14 | |
| E-L442 | `js/scenes/BattleShowScene.js` | ソースへ移す（同上） | T14 | タスク29b #5: 変えない |
| E-L443 | `js/scenes/rageMarkPick.js` | ソースへ移す（同上） | T14 | |
| E-L444 | `js/scenes/TitleScene.js` | ソースへ移す（同上） | T15 | |
| E-L445 | `js/scenes/HowToScene.js` | ソースへ移す（同上） | T15 | |
| E-L446 | `js/scenes/MenuScene.js` | ソースへ移す（同上） | T15 | |
| E-L447 | `js/scenes/UpgradeChoiceScene.js` | ソースへ移す（同上） | T14 | |
| E-L448 | `js/scenes/upgradeTab.js` | ソースへ移す（同上） | T15 | |
| E-L449 | `js/scenes/menuTabs.js`（「DEBUG タブは呼ぶ側が一覧の後ろに足す（このファイルは変えない）」） | ソースへ移す（同上）。「DEBUG タブは呼ぶ側が一覧の後ろに足す」は手順のブロックにせず、`createMenuTabs` のドキュメントコメントに書く | T15 | |
| E-L450 | `js/scenes/debugModeLayer.js` | ソースへ移す（同上） | T15 | |
| E-L451 | `js/scenes/debugTab.js`（`TROOP_SLIDER`・`TURN_SLIDER` を見直す決まり・`Engine.fpsVisible`・`fpsPosition` への代入はチェックボックスの `write` の中だけ） | ソースへ移す（同上） | T15 | タスク29b #6: 直す |
| E-L452 | `js/scenes/debugRuleSliders.js` | ソースへ移す（同上） | T15 | |
| E-L453 | `js/scenes/boardDebug.js` | ソースへ移す（同上） | T15 | |
| E-L454 | `js/scenes/settingsStore.js` | ソースへ移す（同上）＋ 2章（保存の持ち主） | T15 | |
| E-L455 | `js/scenes/soundCues.js` | ソースへ移す（同上）＋ 2章（音の持ち主） | T14 | |
| E-L456 | `js/scenes/boardSelection.js` | ソースへ移す（同上） | T14 | |
| E-L457 | `js/scenes/boardFlow.js` | ソースへ移す（同上） | T14 | |
| E-L458 | `js/scenes/playRng.js` | ソースへ移す（同上）＋ 2章（乱数の持ち主） | T14 | |
| E-L459 | `js/scenes/suspendStore.js` | ソースへ移す（同上）＋ 2章（保存の持ち主） | T15 | |
| E-L460 | `js/scenes/bestStore.js` | ソースへ移す（同上）＋ 2章（保存の持ち主） | T15 | |
| E-L461 | `js/scenes/ResultScene.js` | ソースへ移す（同上） | T14 | |
| E-L462 | `js/scenes/dragScroll.js` | ソースへ移す（同上） | T15 | |
| E-L463 | `js/scenes/dateSeed.js` | ソースへ移す（同上）＋ 2章（日付の持ち主） | T14 | |
| E-L464 | `js/audio/soundConfig.js`（「`turnEnd` の名前はなくなった」は経緯。「`ready`・`battleStart` は今はどちらも仮に `turnEnd.wav`」は今の事実） | ソースへ移す（同上） | T15 | |
| E-L465 | `tools/makeSounds.mjs` | `tools/makeSounds.mjs` の先頭に同じ中身があれば消すだけ（このファイルは変えない。違えば要件3） | T15 | タスク29b #7: 消す |
| E-L466 | `js/scenes/bgmCues.js` | ソースへ移す（同上）＋ 2章（音の持ち主） | T14 | |
| E13 | L468 見出し「土台から残したファイル」 | 移さずに消す | T18 | |
| E-L469 | `js/main.js`（起動の手順・シーンを作る関数と渡し合い・`createResult`・`createBoard`・`createResumedBoard`・`createDebugBoard`・`createDebugMenu`・写し `debugRules`・最初のシーン・レイヤー・`virtualPad`・`debug`・`fpsVisible`） | ソースへ移す（`js/main.js` の先頭・各関数・`config`） | T15 | |
| E-L470 | `js/scenes/BootScene.js` | ソースへ移す（同上） | T15 | |
| E-L471 | `js/ui/virtualPadConfig.js`・`js/ui/virtualPadView.js`（「使わない予定」は今の事実「使わない」、「1280×720 のときに決めたままで、縦画面では未調整」は今の事実「配置は 1280×720 の画面用で、縦の画面に合わせていない」として移す） | ソースへ移す（両ファイルの先頭） | T15 | |

## 3. タスクリスト
*   [x] タスク1: コメントを移す（ルール層の設定と、敵・強化・点の項目を足す手順）
    *   **対象ファイル** :
        *   `./js/rules/config.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   2章の「全タスク共通の作業の決まり」に従い、振り分けの表で `T1` の行（C11c・C32・C33a・C33b・C37b・C38a〜C38m（要件4の部分を除く）・C40e〜C40g・C40i・C41a〜C41c・C41f・E-L264）を移し先のコメントと突き合わせ、書いてないものだけを書き足す。
        *   先頭の責務定義（今の1行）の直後に（空行を挟まずに）、手順のブロック「足すときに書き足す所（敵の種類）」「足すときに書き足す所（強化の種類）」「足すときに書き足す所（点の項目）」を置く（形は要件2）。敵の種類のブロックは、ルール層・★の種類・音・遊び方・親と子・子・亡者・溜め・兵器の段に分け、要件4のファイルへの書き足し（C38c2・C38e・C38f・C38i2・C38j2・C38k2・C38l2・C38m2）は書かない。行動の決まりと印の種類は `enemyBehaviors.js`・`columnMarks.js` の手順のブロックを、効き方は `upgradeEffects.js` の手順のブロックを参照する形にする。
        *   設定の意味は `Rules`・各型（`EnemySpec` など）と `enemies`・`upgrades` の各行の JSDoc／行のコメントに書き足す（JSDoc スタイル）。
        *   構文チェックを行い、「4. 詳細作業内容」のタスク1の欄に行ごとの結果と「発注者に確かめる箇所」を記載する。
*   [x] タスク2: コメントを移す（ルール層の盤面・ゲーム全体・列の印）
    *   **対象ファイル** :
        *   `./js/rules/card.js`・`rng.js`・`shuffle.js`・`piles.js`・`columns.js`・`release.js`・`columnMarks.js`・`Game.js`・`phase.js`・`hand.js`・`planningResults.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T2` の行（C3〜C7・C8c・C9・C11d・C24b・C27・C30b・C31b・C37d・C38n・C39a〜C39e・C40c・C40h・C40j・C40k・C40l・C40m・C40n・C40r・C43・C44a・C45・D7b・E-L267・E-L268・E-L270〜E-L275・E-L321〜E-L323）を突き合わせ、書いてないものだけを先頭の責務定義・JSDoc に書き足す。
        *   `columnMarks.js` の先頭の責務定義の直後に（空行を挟まずに）手順のブロック「足すときに書き足す所（列の印の種類）」を置く（C38n。`battleText.js` への書き足しは書かない）。
        *   構文チェックを行い、タスク2の欄に記載する。
*   [x] タスク3: コメントを移す（ルール層の強化と精鋭）
    *   **対象ファイル** :
        *   `./js/rules/upgradeEffects.js`・`upgrades.js`・`upgradeOffer.js`・`upgradeBoosts.js`・`elites.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T3` の行（C40a〜C40d2・C40g・C40h・C40j・C40l・C40o・C40p・C40q・C41d・C41e・D5g の `fixedUpgradeValue`・E-L276〜E-L280）を突き合わせ、書いてないものだけを書き足す。
        *   `upgradeEffects.js` の先頭の責務定義の直後に（空行を挟まずに）手順のブロック「足すときに書き足す所（強化の効き方の種類）」を置く（C41d・C41e）。
        *   構文チェックを行い、タスク3の欄に記載する。
*   [x] タスク4: コメントを移す（ルール層の敵の生成・並び・予告・激昂）
    *   **対象ファイル** :
        *   `./js/rules/combatants.js`・`amountRoll.js`・`enemyActions.js`・`enemyDefense.js`・`enemyTypes.js`・`stageOrder.js`・`starDraw.js`・`seededIndex.js`・`motionOrder.js`・`bagOrder.js`・`stageBonus.js`・`unitPoints.js`・`enemyIntent.js`・`enemyRage.js`・`cardBurn.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T4` の行（C10・C11a・C11b・C11e〜C11j・C12・C23・C24a・C25・C26a・C36c の `stockedIntent`・`refreshIntent`・E-L285〜E-L287・E-L305〜E-L308・E-L310〜E-L316・E-L319）を突き合わせ、書いてないものだけを書き足す。
        *   構文チェックを行い、タスク4の欄に記載する。
*   [x] タスク5: コメントを移す（ルール層の行動の決まり）
    *   **対象ファイル** :
        *   `./js/rules/enemyBehaviors.js`・`./js/rules/behaviors/steady.js`・`assault.js`・`cycle.js`・`inhale.js`・`buildup.js`・`either.js`・`brood.js`・`confuse.js`・`hoard.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T5` の行（C11k・C13〜C22・C38o・E-L288〜E-L297）を突き合わせ、書いてないものだけを書き足す。
        *   `enemyBehaviors.js` の先頭の責務定義の直後に（空行を挟まずに）手順のブロック「足すときに書き足す所（行動の決まりの種類）」を置く（C38o。`behaviors/` のファイル・`BEHAVIORS`・`enemyActions.js`・`debugIntents.js` の `INTENT_TABLE`）。
        *   構文チェックを行い、タスク5の欄に記載する。
*   [x] タスク6: コメントを移す（ルール層の攻防の計算と敵の仕組み）
    *   **対象ファイル** :
        *   `./js/rules/battle.js`・`enemyBattle.js`・`enemyTurn.js`・`enemyParts.js`・`enemySplit.js`・`enemyRaise.js`・`enemyStock.js`・`enemySiege.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T6` の行（C8b・C26b・C28・C34a〜C34e・C35a〜C35c・C35e・C35f・C36a〜C36e・C37a〜C37e・C37i・D5f の `zeroPart`・E-L298〜E-L304・E-L320）を突き合わせ、書いてないものだけを書き足す。
        *   構文チェックを行い、タスク6の欄に記載する。
*   [x] タスク7: コメントを移す（ルール層の記録・中断データ・デバッグ）
    *   **対象ファイル** :
        *   `./js/rules/gameStats.js`・`battleRecord.js`・`score.js`・`bestScores.js`・`suspendData.js`・`debugRuleItems.js`・`debugRules.js`・`debugLineup.js`・`debugIntents.js`・`debugControls.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T7` の行（C29・C30a・C30c・C31a・C33c・C47b・C48・C49a・C50b・C50c・C51〜C53a・C54・D5b〜D5d・D5f・D5g・D5i・D5k・D5l・E-L265・E-L266・E-L269・E-L281〜E-L284・E-L309・E-L317・E-L318）を突き合わせ、書いてないものだけを書き足す。
        *   `suspendData.js` の先頭の責務定義の直後に（空行を挟まずに）手順のブロック「足すときに書き足す所（中断データの項目）」を置く（C54）。
        *   構文チェックを行い、タスク7の欄に記載する。
*   [x] タスク8: コメントを移す（演出の盤面・放つ・合図・待機・3択・倒したときの内訳）
    *   **対象ファイル** :
        *   `./js/anim/animConfig.js`・`easing.js`・`bannerConfig.js`・`bannerShow.js`・`enemyEntrance.js`・`cardTween.js`・`deckFlip.js`・`gaugeCount.js`・`columnSettle.js`・`planningMotion.js`・`boardAnimator.js`・`orbTrack.js`・`allSuitsTrack.js`・`campTroops.js`・`releaseShow.js`・`markCallShow.js`・`siegeArrival.js`・`upgradeChoiceConfig.js`・`upgradeChoiceShow.js`・`troopBreath.js`・`enemyIdle.js`・`rageMarkPulse.js`・`defeatTallyConfig.js`・`defeatTally.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T8` の行（B30v の現れる動き・B31c・C37f の `siegeArrival.js`・C39f の `markCallShow.js`・C40q の `campTroops.js`・D7d・D7e・D7f・D8b〜D8d・D8g・D8i・D11b の `defeatTally.js`・D11c・E-L324〜E-L339・E-L350・E-L371〜E-L377）を突き合わせ、書いてないものだけを書き足す。
        *   構文チェックを行い、タスク8の欄に記載する。
*   [x] タスク9: コメントを移す（演出の攻防のうち、兵の名簿・消し合い・時間割）
    *   **対象ファイル** :
        *   `./js/anim/troopRoster.js`・`troopMotion.js`・`troopCounter.js`・`pointMatch.js`・`impactLog.js`・`troopJitter.js`・`troopSwarm.js`・`battleTimeline.js`・`battleDirector.js`・`hpTrack.js`・`popTrack.js`・`battleCues.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T9` の行（B30e・B31c の `battleDirector.js`・C35d の `troopJitter.js`・C35h・C36f の `battleDirector.js`・C40q の `troopRoster.js`・D10a の `battleTimeline.js`・D10b〜D10d・D10e（音を除く）・D10h のうち T9 の分・D10m の `battleCues.js`・D10o・D12b〜D12f のうち T9 の分・D13i・E-L340・E-L341・E-L355〜E-L359・E-L361〜E-L365）を突き合わせ、書いてないものだけを書き足す。`enemyShows.js`・`battleAnimConfig.js` は変えない。`battleTimeline.js` の先頭の「きっかけの時刻の式はここだけ」の文言は変えない（C37g はタスク10が要件3として挙げる）。
        *   構文チェックを行い、タスク9の欄に記載する。
*   [x] タスク10: コメントを移す（演出の攻防のうち、敵の体・攻撃・子・亡者・兵器・エフェクト）
    *   **対象ファイル** :
        *   `./js/anim/enemyBody.js`・`enemyAttacks.js`・`dashSteps.js`・`figureDash.js`・`figureDent.js`・`minionShow.js`・`raiseShow.js`・`siegeShow.js`・`burnTrack.js`・`hitMarks.js`・`hitStop.js`・`impactFx.js`・`chargeShow.js`・`stageFx.js`・`battleFx.js`・`battleSteps.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T10` の行（C35d の `minionShow.js`・C35g の `raiseShow.js`・C35i・C35j・C36f の `enemyBody.js`・C37f の `siegeShow.js`・`battleSteps.js`・C37g・C37h・D10h のうち T10 の分・D10k・D10l の `enemyBody.js`・`figureDent.js`・D10p の `js/anim/` の分・D12b の `battleSteps.js`・D12d の `enemyBody.js`・D12e の `enemyAttacks.js`・E-L343・E-L345〜E-L349・E-L351〜E-L354・E-L360・E-L366〜E-L370）を突き合わせ、書いてないものだけを書き足す。`enemyShows.js`・`battleAnimConfig.js` は変えない。
        *   構文チェックを行い、タスク10の欄に記載する（C37g は `battleTimeline.js`・`siegeShow.js` の両方の分をまとめて要件3として挙げる。C35j・C37h も要件3として挙げる）。
*   [x] タスク11: コメントを移す（描画のスプライト・盤面の部品・ゲージ）
    *   **対象ファイル** :
        *   `./js/view/spriteView.js`・`suitStyle.js`・`cardView.js`・`deckView.js`・`columnView.js`・`markLooks.js`・`columnMarkView.js`・`handView.js`・`handLayout.js`・`releaseLayout.js`・`orbView.js`・`bannerLayout.js`・`bannerView.js`・`boardView.js`・`actionGaugeView.js`・`topGaugeView.js`・`eliteStyle.js`・`troopCountView.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T11` の行（B25a の確かめ・B25b〜B25d・B26a〜B26e・B27a〜B27d・B28a・B28b・B29・B30h・B30j〜B30l・B30q・B30w・B30y〜B30aa・B30ac・C39d の `markLooks.js`・C39f の `columnMarkView.js`・D7d の `bannerView.js`・D8e・D8f・D10n の `boardView.js`・E-L378〜E-L381・E-L394〜E-L403・E-L431・E-L433・E-L439・E-L440）を突き合わせ、書いてないものだけを書き足す。
        *   `spriteView.js` の先頭の責務定義の直後に（空行を挟まずに）手順のブロック「足すときに書き足す所（スプライト）」を置く（B25b・B25c の差し替えの手順・B26c・B27c・B28b の約束・B29 の使っていないスプライト）。
        *   構文チェックを行い、タスク11の欄に記載する。
*   [x] タスク12: コメントを移す（描画の戦闘の段）
    *   **対象ファイル** :
        *   `./js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js`・`bodyHp.js`・`shieldCountView.js`・`siegeView.js`・`troopBakes.js`・`troopView.js`・`hitMarkView.js`・`battleStageView.js`・`battleShowView.js`・`battleFxView.js`・`enemyView.js`・`rageMarkView.js`・`enemyPortrait.js`・`defeatLayout.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T12` の行（A8・B25e・B30f・B30g・B30i・B30o・B30s・B30t・B30v の描く順・B30x・B31a の色・B31b・B31d・B31f・B31g の `drawRageMark`・C34f・D5h の `troopBakes.js`・D8h・D10l の `figureScale.js`・D10p の `battleShowView.js`・D11b の `defeatLayout.js`・`drawDefeat`・E7 の例外の理由・E-L383・E-L387・E-L388・E-L390・E-L393・E-L420・E-L422・E-L423・E-L426〜E-L430・E-L432・E-L434・E-L435）を突き合わせ、書いてないものだけを書き足す。
        *   B30o（「戦闘の段に〜の枠はない」）は移さず、要件3（判断が分かれるもの）として「発注者に確かめる箇所」に挙げる。
        *   構文チェックを行い、タスク12の欄に記載する。
*   [x] タスク13: コメントを移す（描画の画面と文字）
    *   **対象ファイル** :
        *   `./js/view/titleText.js`・`titleView.js`・`debugModeView.js`・`debugText.js`・`debugLayout.js`・`menuLayout.js`・`menuText.js`・`creditText.js`・`howToText.js`・`howToRichText.js`・`howToArt.js`・`howToView.js`・`resultView.js`・`resultText.js`・`resultLayout.js`・`scoreText.js`・`upgradeChoiceLayout.js`・`upgradeText.js`・`upgradeChoiceView.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T13` の行（C30c の `scoreText.js`・C41c の `upgradeText.js`・D4d の `resultText.js`・D5c・D5g の `debugLayout.js`・D5i の `debugText.js`・D11b の `scoreText.js`・D11c の `upgradeChoiceView.js`・D11f・E-L405〜E-L419・E-L421・E-L436〜E-L438）を突き合わせ、書いてないものだけを書き足す。
        *   構文チェックを行い、タスク13の欄に記載する。
*   [x] タスク14: コメントを移す（シーンの盤面・攻防・3択・結果と、音・乱数・日付の補助）
    *   **対象ファイル** :
        *   `./js/scenes/BoardScene.js`・`BattleShowScene.js`・`UpgradeChoiceScene.js`・`ResultScene.js`・`rageMarkPick.js`・`boardSelection.js`・`boardFlow.js`・`soundCues.js`・`bgmCues.js`・`playRng.js`・`dateSeed.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   振り分けの表で `T14` の行（B30k の `BattleShowScene.js`・B31a の条件・B31g の `init`・C8c の `introPhase`・C35g の音・C39e の呼ぶ時・C42・C44b・C47c・C53b の `BattleShowScene`・`BoardScene`・D3 の `canOpenMenu`・D5l の `enterSwitchedEnemy`・D6b〜D6d・D7d・D7e・D7g・D9a・D9c・D10a・D10e の音・D10m・D10n・D10q・D11a〜D11c・D11e・D11f・D13c の `ResultScene`・`BoardScene`・D13e・D13f・D13h・D13j・D13k・E-L441〜E-L443・E-L447・E-L455〜E-L458・E-L461・E-L463・E-L466）を突き合わせ、書いてないものだけを書き足す。
        *   構文チェックを行い、タスク14の欄に記載する。
*   [x] タスク15: コメントを移す（起動・タイトル・遊び方・メニュー・デバッグの部品・保存・音の設定・バーチャルパッド）
    *   **対象ファイル** :
        *   `./js/main.js` : 更新（コメントだけ）
        *   `./js/scenes/BootScene.js`・`TitleScene.js`・`HowToScene.js`・`MenuScene.js`・`menuTabs.js`・`upgradeTab.js`・`debugModeLayer.js`・`debugTab.js`・`debugRuleSliders.js`・`boardDebug.js`・`settingsStore.js`・`suspendStore.js`・`bestStore.js`・`dragScroll.js` : 更新（コメントだけ）
        *   `./js/audio/soundConfig.js`・`./js/ui/virtualPadConfig.js`・`./js/ui/virtualPadView.js` : 更新（コメントだけ）
        *   `./tools/makeSounds.mjs` : 読むだけ（変えない）
    *   **作業内容** :
        *   振り分けの表で `T15` の行（A7・B30a・C33c の `createDebugBoard`・C46・C47a・C49b・C53b の `loadSuspend`・D2a〜D2d・D3・D4a〜D4e・D5a〜D5c・D5e・D5g〜D5l・D6a〜D6c・D11f の `dragScroll.js`・D13c・E-L250・E-L444〜E-L446・E-L448〜E-L454・E-L459・E-L460・E-L462・E-L464・E-L465・E-L469〜E-L471）を突き合わせ、書いてないものだけを書き足す。
        *   このタスクのファイルには手順のブロックを置かない。D4c の「`Engine.changeScene` で切り替わるシーンを足すときは `draw` の頭で呼ぶ」は `debugModeLayer.js` の `drawDebugModeLayer` のドキュメントコメントに、E-L449 の「DEBUG タブは呼ぶ側が一覧の後ろに足す」は `menuTabs.js` の `createMenuTabs` のドキュメントコメントに書く（どちらも「この順に呼ぶ」型の決まり。もとから書いてあれば書き足さない）。
        *   構文チェックを行い、タスク15の欄に記載する。
*   [x] タスク16: 発注者の確認（承認ポイント。テストプレイの代わり。実装統括AIが行う）
    *   **対象ファイル** :
        *   本RES : 更新（タスク16の欄）
    *   **作業内容** :
        *   タスク1〜15の欄の「発注者に確かめる箇所」を集めて発注者に見せ、1件ずつ採否（採る／採らない／別案）を確かめる。採否を、タスク16の欄に表 `| 振り分けの表の行 | 確かめた箇所 | 採否 | 採ったときの書く文（ソース・資料のどちら） |` で記録する。コード・資料は変えない。
*   [x] タスク17: 発注者に確かめた箇所の反映（固定タスク）
    *   **対象ファイル** :
        *   タスク16の欄で「採る」とされ、ソースのコメントに書くとされた箇所の `.js`（要件4のファイルを除く） : 更新（コメントだけ）
        *   本RES : 更新（振り分けの表の「採否」列）
    *   **作業内容** :
        *   タスク16の欄に記録された採否のうち、ソースのコメントに書くものを書き足す（JSDoc スタイル。空行は足さない。記録のないものは反映しない）。資料の側の扱いは、振り分けの表の該当行の「採否」列に書き込み、タスク18に引き継ぐ。
        *   変更した `.js` の構文チェックを行い、タスク17の欄に記載する。挙げた箇所が1つも無い・採ったものが1つも無い場合は、このタスクは不要とし、その旨を欄に書いて [x] にする。
*   [x] タスク18: 資料を縮める（新しい1〜3章を書き、今の章と記述をすべて消す）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新（本REQ では開発資料そのものが成果物なので、このタスクが書き換えることを明示的な例外とする）
    *   **作業内容** :
        *   振り分けの表のうち「冒頭に残す」「1章」「2章」「3章」の行と「採否」列に従い、2章「開発資料の更新予定」のたたき台を直して、冒頭・1. 層の地図・2. 責務の持ち主・3. ソースの引き方を書く。今の L15 と L17 以降（今の1〜4章）はすべて消す。`.js` は変えない。
        *   2章の各行の持ち主が今のコードで持ち主の中だけにあるかを grep で確かめ直し（5章の確かめと同じ）、外にあれば直さずに5章に挙げる。
        *   書いた項目が要件1の形（3つの章・1項目3行または300字まで・識別子そのもの・経緯なし）に合っているか、全体が 5,000 字まで（2章の数え方）かを確かめる。3章の「責務定義を並べて読むコマンド」を実際に動かし、206 ファイル（`js/` の全ファイル）の先頭の責務定義が出ることを確かめる。
        *   タスク18の欄に、書いた項目と、消した今の章の記述（振り分けの表の行の範囲）を記載する。
*   [x] タスク19: 突き合わせ（固定タスク。ルール層の設定・盤面・ゲーム全体。対応するコメントを移すタスク: タスク1・タスク2）
    *   **対象ファイル** :
        *   タスク1・タスク2の対象ファイルのうち、コメントにない行が見つかったファイル : 更新（コメントだけ）
        *   本RES : 更新（タスク19の欄）
    *   **作業内容** :
        *   振り分けの表でタスク欄に `T1`・`T2` がある「ソースへ移す」の行（資料から消した決まり・手順・ゲームの決まり・設定の意味・ファイルの責務。複数のタスクの行は `T1`・`T2` の分だけ）の一つずつについて、今どのファイル・関数・型のコメントにあるかを確かめ、タスク19の欄に表 `| 振り分けの表の行 | 資料の今の文の要約 | 今ある所（`ファイル` の `関数`／`型`／先頭） |` で書く。タスク1・タスク2の欄の結果を出発点にしてよい。
        *   コメントにない行は移し先のコメントに書き足し（JSDoc スタイル。空行は足さない）、構文チェックを行う。
*   [x] タスク20: 突き合わせ（固定タスク。ルール層の強化・敵の生成と予告・行動の決まり。対応するタスク: タスク3〜5）
    *   **対象ファイル** :
        *   タスク3〜5の対象ファイルのうち、コメントにない行が見つかったファイル : 更新（コメントだけ）
        *   本RES : 更新（タスク20の欄）
    *   **作業内容** :
        *   振り分けの表でタスク欄に `T3`・`T4`・`T5` がある「ソースへ移す」の行について、タスク19と同じ表をタスク20の欄に書き、コメントにない行は書き足して構文チェックを行う。
        *   受け持つ行の数が T19・T21 と同じくらいなので、T3〜T5 を1本にまとめた。
*   [x] タスク21: 突き合わせ（固定タスク。ルール層の攻防・敵の仕組み・記録・中断データ・デバッグ。対応するタスク: タスク6・タスク7）
    *   **対象ファイル** :
        *   タスク6・タスク7の対象ファイルのうち、コメントにない行が見つかったファイル : 更新（コメントだけ）
        *   本RES : 更新（タスク21の欄）
    *   **作業内容** :
        *   振り分けの表でタスク欄に `T6`・`T7` がある「ソースへ移す」の行について、タスク19と同じ表をタスク21の欄に書き、コメントにない行は書き足して構文チェックを行う。
*   [x] タスク22: 突き合わせ（固定タスク。演出の盤面・放つ・合図・待機・3択・内訳。対応するタスク: タスク8）
    *   **対象ファイル** :
        *   タスク8の対象ファイルのうち、コメントにない行が見つかったファイル : 更新（コメントだけ）
        *   本RES : 更新（タスク22の欄）
    *   **作業内容** :
        *   振り分けの表でタスク欄に `T8` がある「ソースへ移す」の行について、タスク19と同じ表をタスク22の欄に書き、コメントにない行は書き足して構文チェックを行う。
*   [x] タスク23: 突き合わせ（固定タスク。演出の兵の名簿・消し合い・時間割。対応するタスク: タスク9）
    *   **対象ファイル** :
        *   タスク9の対象ファイルのうち、コメントにない行が見つかったファイル : 更新（コメントだけ）
        *   本RES : 更新（タスク23の欄）
    *   **作業内容** :
        *   振り分けの表でタスク欄に `T9` がある「ソースへ移す」の行について、タスク19と同じ表をタスク23の欄に書き、コメントにない行は書き足して構文チェックを行う。
*   [x] タスク24: 突き合わせ（固定タスク。演出の敵の体・攻撃・子・亡者・兵器・エフェクト。対応するタスク: タスク10）
    *   **対象ファイル** :
        *   タスク10の対象ファイルのうち、コメントにない行が見つかったファイル : 更新（コメントだけ）
        *   本RES : 更新（タスク24の欄）
    *   **作業内容** :
        *   振り分けの表でタスク欄に `T10` がある「ソースへ移す」の行について、タスク19と同じ表をタスク24の欄に書き、コメントにない行は書き足して構文チェックを行う。
*   [x] タスク25: 突き合わせ（固定タスク。描画のスプライト・盤面の部品・ゲージ。対応するタスク: タスク11）
    *   **対象ファイル** :
        *   タスク11の対象ファイルのうち、コメントにない行が見つかったファイル : 更新（コメントだけ）
        *   本RES : 更新（タスク25の欄）
    *   **作業内容** :
        *   振り分けの表でタスク欄に `T11` がある「ソースへ移す」の行について、タスク19と同じ表をタスク25の欄に書き、コメントにない行は書き足して構文チェックを行う。
*   [x] タスク26: 突き合わせ（固定タスク。描画の戦闘の段・画面と文字。対応するタスク: タスク12・タスク13）
    *   **対象ファイル** :
        *   タスク12・タスク13の対象ファイルのうち、コメントにない行が見つかったファイル : 更新（コメントだけ）
        *   本RES : 更新（タスク26の欄）
    *   **作業内容** :
        *   振り分けの表でタスク欄に `T12`・`T13` がある「ソースへ移す」の行について、タスク19と同じ表をタスク26の欄に書き、コメントにない行は書き足して構文チェックを行う。
*   [x] タスク27: 突き合わせ（固定タスク。シーンの盤面・攻防・3択・結果と補助。対応するタスク: タスク14）
    *   **対象ファイル** :
        *   タスク14の対象ファイルのうち、コメントにない行が見つかったファイル : 更新（コメントだけ）
        *   本RES : 更新（タスク27の欄）
    *   **作業内容** :
        *   振り分けの表でタスク欄に `T14` がある「ソースへ移す」の行について、タスク19と同じ表をタスク27の欄に書き、コメントにない行は書き足して構文チェックを行う。
*   [x] タスク28: 突き合わせ（固定タスク。起動・タイトル・メニュー・デバッグ・保存・音の設定・バーチャルパッド。対応するタスク: タスク15）
    *   **対象ファイル** :
        *   タスク15の対象ファイル（`tools/makeSounds.mjs` を除く）のうち、コメントにない行が見つかったファイル : 更新（コメントだけ）
        *   本RES : 更新（タスク28の欄）
    *   **作業内容** :
        *   振り分けの表でタスク欄に `T15` がある「ソースへ移す」の行について、タスク19と同じ表をタスク28の欄に書き、コメントにない行は書き足して構文チェックを行う。
*   [x] タスク29: 突き合わせ（固定タスク。要件4の「次の作業で移す」の一覧）
    *   **対象ファイル** :
        *   本RES : 更新（タスク29の欄。`.js` は変えない）
    *   **作業内容** :
        *   振り分けの表でタスク欄に `T29` がある行（「要件4（次の作業で移す）」）と、タスク1〜15の欄で要件4として挙がった箇所を、タスク29の欄に表 `| 振り分けの表の行 | 資料の今の文 | 次の作業で移す（移し先の見当） |` で挙げる（座標・大きさの値そのものは挙げない）。資料の今の文は `git show d5dd8cc:PROJECT_ARCHITECTURE.md` で読む。現場設計が次の作業の REQ に書き写す。
*   [x] タスク29b（追加）: 突き合わせで挙がった確かめる箇所の反映
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md`・`js/rules/Game.js`・`js/anim/battleDirector.js`・`js/scenes/debugTab.js` : 更新（1行の書き足し・書き換えだけ）
        *   本RES : 更新（タスク29bの欄・振り分けの表の採否列・5章）
    *   **作業内容** :
        *   突き合わせ（タスク19〜29）で挙がった確かめる箇所8件の発注者の採否のとおりに反映する（「書く」「直す」の4件だけ。実行される行は変えない）。
*   [x] タスク30: 参照の整合と大きさの記録（固定タスク。最後）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新（参照先の名前を合わせる場合だけ）
        *   参照先の名前を合わせる必要が見つかった `.js`（要件4のファイルを除く） : 更新（コメントだけ）
        *   本RES : 更新（タスク30の欄・2章の要件6）
    *   **作業内容** :
        *   資料の中の参照（ファイル名・識別子）と、移したコメントの中の参照（「`ファイル` の `関数` のコメントを参照」「先頭の『足すときに書き足す所（…）』を参照」など）の参照先がすべてあるかを確かめ、なければ参照先の名前を合わせるだけで直す（新しい事実を足さない）。
        *   ソースのコメントに、開発資料の今の章（「1章のスプライトの決まり」「データ構造」「処理フロー」「責務リファレンス」など）を指す参照が残っていないかを `grep` で確かめる（`ENGINE_API.md` の章番号は対象外）。
        *   資料の文字数を2章の数え方（Python の `len`。UTF-8）で数え、タスク30の欄に縮める前（197,385 字）と後の文字数を書く。変更した `.js` があれば構文チェックを行う。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: コメントを移す（ルール層の設定と、敵・強化・点の項目を足す手順）
*   **作業内容** :
    *   変更したファイルは `js/rules/config.js` だけ（コメントの行の追加と、既存の `@property` 3行の文末への追記のみ。実行される行は変えていない）。
    *   先頭の責務定義（1行）の直後（空行なし）に、手順のブロック「足すときに書き足す所（敵の種類）」「足すときに書き足す所（強化の種類）」「足すときに書き足す所（点の項目）」を置いた。敵の種類のブロックは、ルール層・★の種類・絵（スプライトだけ）・音・遊び方・親と子・子・亡者・溜め・兵器の段と、列の印（`columnMarks.js` のブロックを参照）に分けた。要件4のファイルへの書き足し（C38c2・C38e・C38f の `ENEMY_FIGURES` ほか・C38i2・C38j2・C38k2・C38l2・C38m2）は書いていない。
    *   行動の決まり・行動の形は `enemyBehaviors.js`、列の印は `columnMarks.js`、強化の効き方は `upgradeEffects.js`、スプライトは `spriteView.js` の先頭の「足すときに書き足す所（…）」を参照する形にした（ブロックの名前は要件2の手順のとおり。それぞれ担当タスクがその名前で置くこと）。
    *   `Rules` の `enemies`・`upgrades`・`scoreItems` の `@property` の文末に、足す手順と並び順の意味を追記した。`enemies` の行のうち特別な設定を持つ猪の親子・スライム・ネクロマンサー・ゴーレム・侵略軍の行と、`upgrades` の各枠の行（城・自動兵士・精鋭の確率と能力・スートの札・数字の札・`allSuits`・`combo`・特別の3種）に、`/** … */` の1行（または複数行）コメントを足した。
    *   diff 監査の指摘3点の修正（`js/rules/config.js` のコメントの行だけ）: (1) 手順のブロックの敵の種類の `enemies` の行から並びの意味の文を外し、「書いた順の意味は `Rules` の `enemies` を参照」にした（`Rules` の `@property enemies` を正）。(2) 絵の行の条件を外し、元の文に合わせて「絵の敵・群れの敵とも、…が要る」にした。(3) 精鋭の能力の行の「（確率 0 のゲージの能力は出ない）」を外した（移さず・消さず、下の発注者に確かめる箇所に C40g として足した）。構文チェックは修正後も成功。
    *   diff 監査の指摘2点の2回目の修正（`js/rules/config.js` のコメントの行と本欄だけ）: (1) 下の表の「C38 系（元の L191 の一部）」の行を「C41d（元の L191 の一部）」に直し、理由を `UPGRADE_EFFECTS` の種類の数に直した。(2) 点の項目のブロックの `scoreItems` の行を「書いた順の意味は `Rules` の `scoreItems` を参照」にし、`Rules` の `@property scoreItems` から「計算は…文字は…」を外して「足す手順は先頭の『足すときに書き足す所（点の項目）』を参照」だけにした。あわせて diff 全体を見直し、同じ事実が手順のブロックと型の `@property`・行のコメントの2か所に書かれていた所を、並び・意味は型の `@property`（例は `enemies`／`upgrades` の行のコメント）、足す手順はブロックを正として、他方を参照の形にした: 敵の種類のブロックの `defense`・`unitPoints`（→ `EnemySpec`）、★の種類の `stageStars.draws` の項目（→ `StarDrawSpec`）と「表にない★は 0 点」（→ `ScoreItemsSpec` の `strong`）、親と子の `brood`・`motion`（→ `EnemyBroodSpec`・`EnemySpec`）、子の `split`（→ `EnemySplitSpec`）とスライムの行動の決まり（→ `slime` の行）、亡者の数え方（→ `EnemySpec` の `raise`）とネクロマンサーの行動の決まり・`defense`（→ `necromancer` の行・ルール層の行）、溜めの「ほかの敵は書かない＝防御は消える」（→ `EnemySpec` の `carryDefense`）、兵器の侵略軍の行動の決まり（→ `invaders` の行）。`golem` の行のコメントの「`defense` は書かない」理由はブロックの溜めの段を正とし、行は参照の形にした。強化の種類のブロックの `upgrades` の行の項目と効き方ごとの値の列挙、`after`・`requires` の意味（→ `UpgradeSpec`。精鋭の例は `upgrades` の精鋭の能力の行）。`Rules` の `@property enemies` の「1行足せば敵の種類が増える」は手順のブロックと重なるので外し、`enemies`・`upgrades` の `@property` の手順の参照を「…を参照」の形にそろえた。新しい事実は足していない。構文チェック（`node --input-type=module --check < js/rules/config.js`）は成功。`git diff` は追加 103 行・削除 3 行のまま。
    *   diff 監査の指摘2点の3回目の修正（`js/rules/config.js` のコメントの行と本欄だけ）: (1) 敵の種類のブロックのルール層で、条件なしに並べていた `debugIntents.js` の `INTENT_TABLE`・`debugRuleItems.js` の組み立て（必要なときの `VALIDATORS`・`RULE_SLIDERS`・`debugText.js` の項目名・時期を含む）・`debugText.js` の `INTENT_CHOICE_TEXT` の3行を、元の L130 のとおり「行動の決まりが新しいとき」の条件付きで、「行動の決まりが新しいときは、さらに次の表に書き足す」の条件の行の子の行にした（どの表も `behavior.type` か行動の識別子で引くので、既にある行動の決まりで敵を足すときは書き足さない、と条件の行に書いた）。あわせて「行動の決まりが新しいとき・行動の形が新しいときは `enemyBehaviors.js` のブロックを参照」の行を、その条件の行の前に移した。置き場所はルール層の段のまま。(2) 下の構文チェックの行の「改行は CRLF のまま」を「改行は LF のまま（HEAD と同じ）」に直した。構文チェック（`node --input-type=module --check < js/rules/config.js`）は成功。`git diff` は追加 104 行・削除 3 行（条件の行を1行足した）。
    *   diff 監査の指摘の4回目の修正（`js/rules/config.js` のコメントの行と本欄だけ）: (1) 敵の種類のブロックのルール層の条件の行から「（行動の識別子が新しいとき）」を外した（元の L130 に無く、`assault` のように新しい行動の決まりが既にある行動の識別子 `attack` を使う場合があり意味がずれるため）。(2) 同じ行の括弧の理由「どの表も行動の決まりの種類 `behavior.type` か行動の識別子で引くので、」を外した（元の L130 に無く、「必要なときは」の表は値の種類・項目名で引くので正しくないため）。条件の行は「行動の決まりが新しいときは、さらに次の表に書き足す（既にある行動の決まりで敵を足すときは書き足さない）:」。子の行の「（`behavior.type` で引く）」「（キーは行動の識別子）」はそのまま。(3) 本欄の3回目の修正の欄と下の表の C38c の行の条件の書き方を「行動の決まりが新しいとき」に直した。構文チェック（`node --input-type=module --check < js/rules/config.js`）は成功。`git diff` は追加 104 行・削除 3 行のまま。
    *   構文チェック: `node --input-type=module --check < js/rules/config.js` は成功。`git diff` は追加 104 行・削除 3 行（削除3行は上記 `@property` の文末追記で書き換えた行）。改行は LF のまま（HEAD と同じ）。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | C11c | もとから: `config.js` の `EnemySpec`（`name`・`star`・`maxHp`・`unitPoints`・`defense`・`behavior`）。「防御を持たない敵」の列挙は書かず、要件3へ（下の表） |
    | C32 | 書き足した: `config.js` の先頭の手順のブロック「足すときに書き足す所（点の項目）」（`SUSPEND_VERSION` を上げることを含む） |
    | C33a | もとから: `config.js` の `Rules` と各型（`EnemySpec`・`EnemyBehaviorSpec`・`EnemyBroodSpec`・`EnemySplitSpec`・`EnemySiegeSpec`・`StageStarsSpec`・`StarDrawSpec`・`StageGrowthSpec`・`RageSpec`・`UpgradeSpec`・`ScoreItemsSpec`）。足りなかった並びの意味は C33b で書き足した |
    | C33b | 書き足した: `config.js` の `Rules` の `enemies` と、先頭の手順のブロック「足すときに書き足す所（敵の種類）」のルール層 |
    | C37b | もとから: `config.js` の `EnemySiegeSpec`（`hp`・`power`・`firstTurn`・`interval`・`fuse` の意味）。状態 `enemy.siege` の部分は T6 の受け持ち |
    | C38a | 書き足した: `config.js` の先頭の手順のブロック「敵の種類」 |
    | C38b | 書き足した: 同「敵の種類」の★の種類 |
    | C38c | 書き足した: 同「敵の種類」のルール層（`battleText.js`・`intentView.js`・`intentParts.js` への書き足しの部分は C38c2 として要件4。行動の決まり・行動の形は `enemyBehaviors.js` のブロックの参照。`debugIntents.js` の `INTENT_TABLE`・`debugRuleItems.js` の組み立て・`debugText.js` の `INTENT_CHOICE_TEXT` は、元の L130 のとおり「行動の決まりが新しいとき」の条件付きで書いた） |
    | C38d | 書き足した: 同「敵の種類」のルール層（敵の状態・予告・攻防への足し） |
    | C38f | 書き足した: 同「敵の種類」の絵（スプライトの1行だけ。ほかは要件4） |
    | C38g | 書き足した: 同「敵の種類」の音 |
    | C38h | 書き足した: 同「敵の種類」の遊び方 |
    | C38i | 書き足した: 同「敵の種類」の親と子（「版 7 は…上げた」は経緯として書かず、「足す・外すだけでは `SUSPEND_VERSION` は上げない」だけ書いた） |
    | C38j | 書き足した: 同「敵の種類」の子（版の経緯は書かない） |
    | C38k | 書き足した: 同「敵の種類」の亡者 |
    | C38l | 書き足した: 同「敵の種類」の溜め（版の経緯は書かない） |
    | C38m | 書き足した: 同「敵の種類」の兵器（版の経緯は書かない） |
    | C40e | 書き足した: `config.js` の `upgrades` の `castleMaxHp`・`autoSword`（自動兵士3種をまとめて）の行のコメント |
    | C40f | 書き足した: `config.js` の `upgrades` の `swordCards`（スートの札）・`rank1Cards`（数字の札）・`allSuits`・`combo` の行のコメント |
    | C40g | 書き足した: `config.js` の `upgrades` の `eliteSword`（精鋭の確率3種と能力3種をまとめて）の行のコメント。1回の増え方・上限の手前の値・DEBUG の「取る」の値は効き方の側（T3 の `upgradeEffects.js`）の受け持ち。ただし元の L176「確率 0 のスートの能力は出ない」は移していない（下の発注者に確かめる箇所の C40g の行） |
    | C38g（元の L134 の一部） | 書かなかった: 「オーガは 0.7」は `ENEMY_HIT_RATE` の値（コードにある値）なので移していない |
    | C41d（元の L191 の一部） | 書かなかった: 「今は11種」は `upgradeEffects.js` の `UPGRADE_EFFECTS` の種類の数（コードにある値）なので移していない。`config.js` の「強化の種類」のブロックは `UPGRADE_EFFECTS` を参照する形 |
    | C40i | 書き足した: `config.js` の `upgrades` の `actionChance`・`battleAction`・`handSlot` の行のコメント |
    | C41a | 書き足した: 先頭の手順のブロック「足すときに書き足す所（強化の種類）」 |
    | C41b | 書き足した: 同「強化の種類」のルール層の設定（兵士の枠の決まり・新しい枠を含む） |
    | C41c | 書き足した: 同「強化の種類」の文字（手順。「キーは一致させる」「並べるだけ」も手順の行に書いた。T13 が `upgradeText.js` の `UPGRADE_TEXTS` に同じ決まりを書くときは、そちらを正とし、ここは参照にしてもよい） |
    | C41f | 書き足した: 同「強化の種類」の見た目や攻防に関わるときの行 |
    | E-L264 | 書き足した: `config.js` の先頭の手順のブロック・`Rules` の `enemies`／`upgrades`／`scoreItems`・`enemies` の特別な行・`upgrades` の各行のコメント（値そのものは書かない。写し `createDebugRules` は C33c として T7・T15） |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | C11c（L75・L97） | 防御は「任意。狼の群れ・猪の親子・骸骨・スライムは持たない」（L75）。L97 は防御を持つ敵を「ゴブリン・オーガ・巨人・ネクロマンサー・侵略軍・ドラゴン」と書く | `EnemySpec.defense` には敵の名前の列挙を書かない（今の「行動と別に防御を抽選する敵だけが持つ」のまま）。列挙を消す案 | 資料の2つの列挙が食い違っている。コードでは毒キノコ（`mushroom`）が `defense`（75%・2〜4）を持ち、ゴーレム（`golem`）は持たない。どちらの列挙も今の `RULES` と合わない |
    | C40g（L176） | 兵士の枠の精鋭の能力は「確率 0 の**スート**の能力は出ない」 | `config.js` のコメントには書いていない（外した）。書く文の案「確率 0 のゲージの能力は出ない」 | 資料は「スート」、コードの意味（requires の確率を取ったゲージ）に合わせると「ゲージ」で、言い回しが変わる。どちらの言い方で残すか |
    | C38h（L135） | 遊び方の4ページ目の敵ごとの段は任意（今はゴブリン・巨人・ドラゴンだけ） | 「任意」までを書いた。「今は〜だけ」は現況の値として書かない（`howToText.js` の `rows`・`howToArt.js` が正）。 | 現況の列挙を落としてよいか。今の `rows` の中身はこのタスクで確かめていない |
    | C41b（L189） | 兵士の枠の決まりの「3つのゲージは今の6行ですでに使われている」 | 「3つのゲージはすでに使われている」と書いた（「今の6行」の数は書かない） | 数を落としてよいか（事実は変えていないが言い回しを変えた） |
    | C38j・C38k・C38l・C38m・C38i（L141・L147・L152・L157・L162） | 「版 N で足したので、〜を足すだけでは版は上げない」 | 「〜を足すだけでは `SUSPEND_VERSION` は上げない（形の確かめは `isXxxShape`）」とだけ書き、「版 N で足した」は消した | 「足すだけでは版は上げない」は今の決まりなので残した。経緯の言い回しを落としたことの確認（言い回しの整理のみ。事実は変えていない） |
    | C38c・C38m・C38i（`debugRuleItems.js`） | 「兵器の 8 本」 | 「兵器の項目」とだけ書き、本数は書かない | 数は `debugRuleItems.js` の値なので移さなかった。それでよいか |
    | C38d・C38l・C38m ほか（ブロック間の参照） | 資料は各手順を直接書いていた | 「行動の決まりの種類」「列の印の種類」「強化の効き方の種類」「スプライト」の4つの手順のブロックを参照する書き方にした | これらのブロックの名前は要件2のとおり。担当タスク（T2・T3・T5・T11）が同じ名前で置かないと参照が切れる（タスク19〜28の突き合わせで確認する） |

### タスク2: コメントを移す（ルール層の盤面・ゲーム全体・列の印）
*   **作業内容** :
    *   変更したファイルは `js/rules/` の `card.js`・`piles.js`・`columns.js`・`hand.js`・`release.js`・`columnMarks.js`・`planningResults.js`・`Game.js`（コメントの行の追加と、既存のコメントの行の文末・文中への書き足しのみ。実行される行・空行・字下げ・import は変えていない。`rng.js`・`shuffle.js`・`phase.js` は突き合わせの結果、書き足しなし）。
    *   `columnMarks.js` の先頭の責務定義の直後（空行なし）に、手順のブロック「足すときに書き足す所（列の印の種類）」を置いた（`battleText.js` の `MARK_LABELS`・`MARK_CALL_LABELS` への書き足しは要件4なので書いていない。版の行は書いていない）。
    *   修正（diff 監査の指摘）: 発注者に確かめる箇所の4件（C4・C38n・C40m・C9/C40h）のコメントを外し、追加の前の文に戻した（タスク17で採ったものを書き足す）。`advancePhase` の既存コメントの「。率 0 では乱数を呼ばない」を元の文言に戻し、足した行の「（率 0 では呼ばない）」を外した。C9 の「力こぶだけ持ち越す」の所を `config.js` の `keptGauges`（値）に直した。表（振り分け・確かめる箇所）を合わせて直した。変えた `piles.js`・`columnMarks.js`・`Game.js` の構文チェックは再度成功。
    *   構文チェック: `card.js`・`piles.js`・`columns.js`・`hand.js`・`release.js`・`columnMarks.js`・`planningResults.js`・`Game.js` のすべてで `node --input-type=module --check < <ファイル>` は成功。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | C3 | 書き足した: `card.js` の `Card`（「特殊な効果は今は持たない」「配列やタプルではなくオブジェクト」）。ID・スート・数字はもとから |
    | C4 | 要件3へ（書いていない。「見えるのは一番上のカードだけ（見える枚数は設定値）」は下の発注者に確かめる箇所）。`cards[0]` が一番上は `piles.js` の `Deck` にもとから |
    | C5 | 書き足した: `Game.js` の `discard`（1つの山・入るもの）、`piles.js` の `refillEmptyDecks`（捨て札を作るのは `Game.js`）。尽きたらそのスートを混ぜて戻すのは `refillEmptyDecks` にもとから |
    | C6 | 書き足した: `columns.js` の `createColumns`（長さに上限はない）。下から順・何でも置ける・ちょうど1つ下か一周・スートを問わないは `createColumns`・`canStack`・`canPlaceOn`・`StackConfig` にもとから。本数・一周の切り替えは設定の値 |
    | C7 | 書き足した: `hand.js` の `Hand`（枠の数の決まり・行動1つで入れて置く・束には入らない）。後ろへ足す `growHand`・外した枠の札を返す `shrinkHand` は `hand.js` にもとから、外した枠の札を捨て札の後ろへ移すのは `upgradeEffects.js` の `handSlot`（T3）にもとから。フェーズをまたいで残るは `Game.js` の `hand` にもとから |
    | C8c | 書き足した: `Game.js` の `phase`（総ターン数・`introPhase` は通しの `phase`）・`battleTurn`（画面の TURN の番号） |
    | C9 | 書き足した: `release.js` の `AllSuitsBonus`（`allSuitsBonus` + 足し分・1回の放つで1度だけ）、（`releaseColumn` のゲージは兵のポイントの合計・金貨・自動兵士は精鋭にならない、は要件3へ（書いていない）。下の発注者に確かめる箇所）。ゲージの戻しは `phase.js`（「残すゲージ以外は0」）に、力こぶだけ持ち越すは `config.js` の `keptGauges`（値）に、自動兵士は `Game.js` の `advancePhase`・`autoTroopGains` に、`elites` の 0 戻しは `Game.js` の `elites` にもとから |
    | C11d | 書き足した: `Game.js` の `stageNumber`（負けるまで続く・番号から決まる・Lv・最初は 1・倒した後の次のフェーズで 1 進める）。`seed` はもとから |
    | C24b | 書き足した: `Game.js` の `enemyRage`（画面・BGM はこれを読むだけ） |
    | C27 | 書き足した: `Game.js` の `battleTurn`（更新の仕方）。`phase`・行動回数と残り・段階・倒した後は3択を経ないと進めないは `Game.js` の各フィールドと `canStartNextPhase` にもとから |
    | C30b | 書き足した: `Game.js` の `resolveBattle`（倒したときの点・保存より前・負けた敵の分は入らない・`defeat.score`）。`BattleResult` の `defeat` はもとから |
    | C31b | 書き足した: `Game.js` の `battleRecord` |
    | C37d | もとから: `Game.js` の `siegeEngine`（乱数を呼ばず状態も変えない・画面・演出・写しはこれだけを読む・兵器の値の中身）。威力の式・予告に入れない理由は `enemySiege.js` の `siegePowerOf`（T6） |
    | C38n | 書き足した: `columnMarks.js` の先頭の手順のブロック「足すときに書き足す所（列の印の種類）」のうち版の行以外。「印の種類を足すだけでは版を上げない」の行は要件3へ（書いていない。「版 10 で `mark` を足したので」は経緯として書かない） |
    | C39a | もとから: `columnMarks.js` の先頭の責務定義 |
    | C39b | 書き足した: `columnMarks.js` の `ColumnMark`（ターンの始めに1回決まり、ターンの間は変わらない）・`withMarkColumn`（印の求めがなければ `mark` のキーを持たない）。`mark` の形・`MarkRequest`・`createIntent` の後はもとから。`INTENT_ADDITIONS` の3行目は `enemyTurn.js`（T6）にもとから |
    | C39c | 書き足した: `columnMarks.js` の `pickMarkColumn`（束の補正は入らない）。枚数 → 数値の合計 → 左・全部空なら 0・乱数なしはもとから |
    | C39d | 書き足した: `columnMarks.js` の `MARK_KINDS`（表にない種類はルール層は印として扱わない）。画面の `MARK_LOOKS` は T11 |
    | C39e | 書き足した: `Game.js` の `releaseMarked`（自分で放っても済みにならない）・`columnMark`（`settled` は含まない・済みなら `null`）。同じ本体・行動を使わない・空振り・済むまで `canResolveBattle` が偽・`canReleaseMarked` の条件はもとから。呼ぶ時は `boardFlow.js`（T14） |
    | C40c | 書き足した: `Game.js` の `upgradeOffer`（選ぶと `null` に戻る）。形・`next` は `offerUpgrades` の `next` と `upgradeOffer.js`（T3）にもとから |
    | C40h | 書き足した: `Game.js` の `eliteStatus`（山札の角・「強化」タブが読む）・`eliteBoost`（演出が読む）。`releaseColumn` の中の順は要件3へ（書いていない）。`drawElites` の乱数の順・`clearEliteOf` は T3・T7、確率 0 では呼ばない・0 に戻る時・結果の `elites` は `Game.js`・`planningResults.js` にもとから |
    | C40j | もとから: `Game.js` の `cardBonus`（書き換えず・どこにあっても）。置けるかと束の補正の枚数は変えないは `upgradeBoosts.js` の `cardBonusOf`（T3）の受け持ち |
    | C40k | もとから: `release.js` の `ReleaseBoost`・`ReleaseSegment`・`NO_RELEASE_BOOST`・`scaledReleaseBonus`・`bundleBonus`。式は1か所は先頭の責務定義に書き足した |
    | C40l | 書き足した: `Game.js` の `advancePhase`（行動の数の式・発動の抽選・保存より前に決まる）。`NextPhaseResult` の `battleActions`・`chanceActions` はもとから。`turnUpgradeActions` は T3 |
    | C40m | 要件3へ（書いていない。`Game.js` の `battleActionBonus` の「取ると入る・重ねて取っても増えない・中断データの項目」）。`beginUpgradeChoice` で 0・新しい `Game` で 0 はもとから |
    | C40n | もとから: `Game.js` の `actionUpgradeStatus` |
    | C40r | 書き足した: `Game.js` の `upgradePreview`（文字の側で足し算しない）・`repairPreview`（参照）。`beginUpgradeChoice`・`chooseUpgrade` はもとから |
    | C43 | もとから: `piles.js` の `Deck`・`columns.js` の `createColumns` |
    | C44a | 書き足した: `Game.js` の constructor（ルール層は `rng` と `seed` だけを使い `Math.random`・日付を読まない・プレイ用の乱数の用途・再開のときの作り直し）。`Rng`・sfc32・`next()`・`state()`・`setState` は `rng.js`、`this.rng`・`this.random = rng.next` は `Game.js` のフィールドにもとから。`newPlayRng` は T14 |
    | C45 | 書き足した: `planningResults.js` の `PlanningResult`（何が起きたかを返す・演出はこの結果を見て動く）。内訳・`allSuits`・`elites`・`gains` は人数・`MarkReleaseResult` の形・空振りは `null` は `ReleaseResult`・`MarkReleaseResult` に、放つ印がなければ `null` は `Game.js` の `releaseMarked` にもとから |
    | D7b | 書き足した: `Game.js` の `advancePhase`（倒した後は3択で選んだ後に次のステージへの入れ替えを予告の前に行う）・`stageNumber`（最初はステージ 1）。`battleTurn` を予告の前に更新するは C27 の `battleTurn` |
    | E-L267 | もとから: `card.js` の先頭の責務定義 |
    | E-L268 | もとから: `rng.js` の先頭の責務定義と各関数・型（`rngStateOfSeed`・`isRngState`・`createRng`・`Rng`・`RngState`） |
    | E-L270 | もとから: `shuffle.js` の先頭の責務定義 |
    | E-L271 | 書き足した: `piles.js` の `refillEmptyDecks`（捨て札を作るのは `Game.js`）。ほかはもとから |
    | E-L272 | もとから: `columns.js` の先頭の責務定義 |
    | E-L273 | 書き足した: `release.js` の先頭の責務定義（式は `scaledReleaseBonus`・`bundleBonus` の1か所）。ほかはもとから |
    | E-L274 | 書き足した: `columnMarks.js`（C38n〜C39d のとおり）。名前の一覧・`import` は `release.js` だけはもとから |
    | E-L275 | 書き足した: `Game.js` のクラス（敵の仕組みの呼び合わせは `Game.js` に書かない・敵の仕組みの表の置き場）・`enterStage`・`spawnEnemy`（呼ばれ方）・`intentOf`（組み立ては `enemyIntent.js`）・`outcome`（決着は負けだけ）・`upgrades`（強化で変わる値は `config` を書き換えず状態で持つ・負けると消える）・C8c〜C40r で書き足した所。状態・操作・問い合わせの一覧・`planIntent`・`resolveBattle` の任せ方・強化の操作・精鋭・`siegeEngine` は先頭の責務定義と各メソッドにもとから。「抽選を呼ぶ順・回数は乱数の替え前と同じ」は要件3へ |
    | E-L321 | もとから: `phase.js` の先頭の責務定義 |
    | E-L322 | もとから: `hand.js` の先頭の責務定義と `growHand`・`shrinkHand` |
    | E-L323 | もとから: `planningResults.js` の先頭の責務定義・`ReleaseResult`・`MarkReleaseResult` |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | C4（L68） | 山札は「見えるのは一番上のカードだけ（見える枚数は設定値）」 | `piles.js` の `Deck` に、そのまま「見えるのは一番上のカードだけ（見える枚数は設定値）」と書く案 | 「一番上のカードだけ」と「見える枚数は設定値」が、読み方によって食い違って見える。元のままにしたので、どちらかに直すか |
    | E-L275（L267〜L275 の表） | 「抽選を呼ぶ順・回数は乱数の替え前と同じ」 | 移さず消す案 | 乱数の替えの経緯の言い回しだが、「今の事実」が混ざるかを確かめたい（混ざるなら `Game.js` のコメントへ書く文の案: 「抽選を呼ぶ順・回数は…」の中身が分かれば決める） |
    | C38n（L163） | 「中断データは版 10 で `mark` を足したので、印の種類を足すだけでは版を上げない」 | 列の印の手順のブロックに「印の種類を足すだけでは `SUSPEND_VERSION` は上げない（形の確かめは `isColumnMarkShape`。種類は表から引く）。」と書く案（「版 10 で足した」は消す） | 「版」を `SUSPEND_VERSION` と書いた（タスク1の C38j 系と同じ読み方）。経緯の言い回しを落としたことと、語の読み替えの確認 |
    | C40m（L182） | 「次の戦闘の間 行動 +1」を取ると入り、重ねて取っても増えない | `Game.js` の `battleActionBonus` に「「次の戦闘の間 行動 +1」を取ると入り（重ねて取っても増えない）」「中断データの項目」と書く案 | 「重ねて取っても増えない」は強化の効き方（`upgradeEffects.js`。T3）の動きでもあり、置き場が `Game.js` でよいか |
    | C9・C40h（`releaseColumn`） | 精鋭を含むゲージの足し方（L73）・`Game.release` の中の順（L177） | `Game.js` の `releaseColumn` に、中の順（`computeRelease` → `drawElites` → ゲージに `gains`（人数）+ 上振れを足す → `elites` に足す（`addElites`）→ 捨て札・行動 → 山札の補充）と、ゲージは兵のポイントの合計（放った兵の人数に精鋭の上振れを足した値。金貨・自動兵士は精鋭にならない）を書く案 | `release` のコメントにある「放つ量が決まった後・山札の補充の前に精鋭を抽選し…」と一部重なる。`release` と `releaseColumn` のどちらを正にするか（今は書いていない） |

### タスク3: コメントを移す（ルール層の強化と精鋭）
*   **作業内容** :
    *   変更したファイルは `js/rules/` の `upgradeEffects.js`・`upgrades.js`・`upgradeOffer.js`・`upgradeBoosts.js`・`elites.js`（コメントの行の追加と、既存のコメントの行の文末への書き足しのみ。実行される行・空行・字下げ・import は変えていない。`git diff --numstat -- js/` は追加 22 行・削除 5 行（elites 1/1・upgradeBoosts 1/0・upgradeEffects 11/3・upgradeOffer 4/1・upgrades 5/0）で、削除は文末に書き足した行の書き換え）。
    *   `upgradeEffects.js` の先頭の責務定義の直後（空行なし）に、手順のブロック「足すときに書き足す所（強化の効き方の種類）」を置いた（C41d・C41e。口の一覧は `UpgradeEffect` を参照する形にし、同じ列挙を重ねて書いていない。「今は11種」は `UPGRADE_EFFECTS` の種類の数なので書いていない）。
    *   修正（diff 監査の指摘）: 確かめる箇所に挙げた C40d の `upgradeChoiceCount`・C40h の「スート」・C40b の `isUpgradeCapped` の括弧の列挙の書き足しを外した。手順のブロックの「強化」タブの行（5行目。`upgrades.js`・`upgradeText.js` にもとから）・`EliteDraw` の `extra` の文末の書き足し・`drawUpgradeChoices` の「同じ強化は重ならない」・`turnGainsOf` の「（ターンの頭）」も消した。構文チェックは5ファイルとも再実行して成功。
    *   修正（2回目）: 確かめる箇所の C40d（`upgradeChoiceCount`）の「資料の今の文」から「最大 `upgradeChoiceCount`（3）個選び」を外し、振り分けの結果の C40d に `drawUpgradeChoices` へ書いた（「（3）」だけ外した）ことを書き添えた。差分の行数を `git diff --numstat -- js/` で確かめて追加 22 行・削除 5 行に直した。E-L278 に `drawUpgradeChoices` へ移した文を書き添えた。`.js` は変えていない。
    *   構文チェック: 5ファイルすべてで `node --input-type=module --check < <ファイル>` は成功。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | C40a | 書き足した: `upgrades.js` の先頭の責務定義（敵を1体倒すたびの3択と「城を修理」・ルール層が持ち画面は読むだけ・種類ごとの分岐は表に任せる）。3択に「城を修理」がいつも付くことはここ（C40p の `castleRepairAmount` には書いていない） |
    | C40b | 書き足した: `upgrades.js` の `UpgradeState`（強化で変わる値は状態から求める・関数の一覧）・`isUpgradeCapped`（上限のある強化は上限で `canOffer` が偽・DEBUG の「取る」も止まる。上限の種類の括弧の列挙は書かず、確かめる箇所に残す）。`game.upgrades` の形・新しい `Game` で空・`config.js` を書き換えないは `UpgradeTaken`・`Game.js` の `upgrades` にもとから |
    | C40c | 書き足した: `upgradeOffer.js` の `UpgradeOffer` の `next`（敵を倒した後は `'stage'`・DEBUG の「3択を出す」は `'planning'`）。`{ choices: [{ id, value }], next }` の形はもとから。「選んでいる間だけ持ち、選ぶと `null`」は `Game.js` の `upgradeOffer`（T2）にもとから |
    | C40d | 書き足した: `upgradeOffer.js` の `drawUpgradeChoices`（枠・枠の重み・枠を重ならないように選ぶ・足りないときの埋め方・候補が少なくなる場合・値に取った記録も渡す）。「最大 `upgradeChoiceCount` 個選び」は書いた（元の L173 に識別子がもとからある。設定の値「（3）」だけを外した）。「枠が `upgradeChoiceCount` 個に満たないとき」の数の言い回しは書かず、確かめる箇所に残す。出せる強化の条件と乱数の順（枠 → 枠の中 → 埋め → 値）はもとから。`roll` の乱数の呼び出しと今の設定の確率・兵士の枠の中の重みは要件3へ（下の表） |
    | C40d2 | 要件3へ（書いていない。下の表） |
    | C40g（効き方の側） | 書き足した: `upgradeEffects.js` の `eliteChance` の行（上限の手前の3択の値は `min(抽選, 上限 − 今の率)`・上限に着くと3択に出ない）・`elitePower` の行（DEBUG の「取る」は確率を取らなくても取れる）。乱数なし・上限なし・`requires` で出す条件（`drawUpgradeChoices`）・`preview`・`status` はもとから。「DEBUG の「取る」は 5%」は要件3へ。確率 0 のスートの能力は出ない（T1 から続く）も要件3 |
    | C40h | 書き足した: `elites.js` の `clearEliteOf`（DEBUG の兵の数のスライダー）。乱数の順・確率 0 では呼ばない・`EliteStatus`（`points` = 1 + 能力）・`EliteState` の形はもとから。`EliteDraw` の `extra` の「人数は変わらず、ゲージ = 人数 + 上振れ」は `Game.js` の `release`・`planningResults.js` の `gains` にもとから。「確率を取ったスートの兵が精鋭になる」は `drawElites` に書かず確かめる箇所に残す。`game.elites`・`eliteStatus()`・`eliteBoost()`・結果の `elites` は `Game.js`・`planningResults.js`（T2）にもとから。`Game.release` の中の順は T2 の要件3 |
    | C40j | 書き足した: `upgradeBoosts.js` の `cardBonusOf`（そのスートの札 + その数字の札・並べるための数字と束の補正の枚数の数え方は変えない）。札そのものは書き換えないはもとから。山札・手札・列・捨て札のどこにあっても・`game.cardBonus(card)` は `Game.js` の `cardBonus`（T2）にもとから |
    | C40l | もとから: `upgradeBoosts.js` の `turnUpgradeActions`（発動率が 0 より大きいときだけ乱数を1回呼ぶ・率 0 では呼ばない）・`actionChanceOf`。行動の数の式・`battleActions`・`chanceActions`・保存より前に決まるは `Game.js` の `advancePhase`（T2）にもとから |
    | C40o | もとから: `upgradeBoosts.js` の `handSizeOf`（設定の初めの枠の数 + `handSlots` の合計・中断データの確かめが使う）。取ったその場で `game.hand` が伸びるは `upgradeEffects.js` の `handSlot` の行にもとから |
    | C40p | 書き足した: `upgrades.js` の `castleRepairAmount`（百分率は設定の `castleRepairPercent`・修理の量は結果の記録に入らない）。最大 HP の百分率・切り捨て・頭打ちはもとから。「今は 30」は設定の値なので書いていない |
    | C40q | 書き足した: `upgrades.js` の `turnGainsOf`（自動兵士: ルール層はゲージに足すだけ。「ターンの頭」は直前の行にあるので重ねない）。画面側（薄いオレンジの兵・人数の表示・名簿の印 `auto`）は T8・T9 の受け持ち |
    | C41d | 書き足した: `upgradeEffects.js` の先頭の手順のブロック「足すときに書き足す所（強化の効き方の種類）」の1・2行目。`EFFECT_DEFAULTS` の既定（何もしない・0・いつも出せる・`status` は効いた量の合計）は `EFFECT_DEFAULTS` のコメントに書き足した。口の一覧・各口の意味は `UpgradeEffect` にもとから |
    | C41e | 書き足した: `upgradeEffects.js` の先頭の手順のブロックの3〜4行目（合計は表から引く・`status`・`preview` はゲームの問い合わせを読んでよい）。「強化」タブの行と「まだ強化を取っていません」はもとから: `upgrades.js` の `takenUpgradeRows`・`js/view/upgradeText.js` の `takenUpgradeLines`。4スートそろい・コンボの `preview`・`status` は同じ効き方の行は1つの前提は `allSuitsBoost`・`comboBoost` の行にもとから |
    | D5g（`fixedUpgradeValue`） | もとから: `upgrades.js` の `fixedUpgradeValue`（DEBUG の「取る」で取る値・乱数なし）。「最大 HP の「取る」は +5」は設定の値（`castleMaxHp` の `range` の下限）なので書いていない。ほかは T7・T15・T13 |
    | E-L276 | 書き足した: `upgradeEffects.js` の先頭の責務定義の足し（手順のブロック）・`EFFECT_DEFAULTS`・`comboBoost` の行（束の補正の式のため `release.js` を import する）。表・口・`effectOf`（表にないものは Error）・渡された乱数だけを使うはもとから。「今は11種」は書いていない |
    | E-L277 | 書き足した: `upgrades.js` の先頭の責務定義（種類ごとの分岐は表に任せる）。関数の一覧・`UpgradeRow`・`castleRepairPreview`・`isUpgradeState` はもとから |
    | E-L278 | 書き足した: `upgradeOffer.js` の `drawUpgradeChoices`（C40d のとおり。L278 の「（枠は選び直さない）」を `drawUpgradeChoices` の埋め方の行へ移した（同じ括弧の「重み 0 の枠の強化は出ない」は L173（C40d）から））。`UpgradeOffer`・`isUpgradeOffer`・乱数の順はもとから |
    | E-L279 | もとから: `upgradeBoosts.js` の先頭の責務定義・各関数・`EliteStatus`・`handSizeOf`（中断データの確かめが使う） |
    | E-L280 | もとから: `elites.js` の先頭の責務定義・各関数・`isEliteState`（プロトタイプまで確かめる）。`drawElites` の足しは C40h |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | C40d2（L173 末尾） | 「3択の抽選を除けば、強化を取らないゲームの攻防・予告・乱数の呼び出しは強化の導入前と同じ」 | 移さず消す案（書くなら `drawUpgradeChoices` に「強化を取らないゲームでは、攻防・予告・乱数の呼び出しは3択の抽選を除いて増えない」の案） | 経緯（導入前との比較）の言い回しに今の事実（強化を取らなければ乱数の呼び出しが増えない）が混ざる。残すか消すか |
    | C40d（L173。`roll` の乱数） | 値（`roll`）は「最大 HP・アクションポイントは幅から1回、ほかは乱数なし」 | `UpgradeEffect` の `roll` に書く案は、元の文のまま「最大 HP・アクションポイントは幅から1回、ほかは乱数なし。`roll` は取った記録も受ける」 | コードでは精鋭の確率（`eliteChance`）の `roll` も幅から1回乱数を呼ぶので、資料の列挙と食い違う。書かなかった（「`roll` は取った記録も受ける」だけは `drawUpgradeChoices` に書いた） |
    | C40d（L173。今の設定の確率・兵士の枠の中の重み） | 「今の設定は兵士の枠に強化（精鋭の確率3種・能力3種）が入っているので、候補の枠は城・兵士・カード・特別の4つで、各枠が候補に入る確率は 特別の枠 ≈54.3%・ほかの枠 ≈81.9%（兵士の枠の中は、取る前は確率の3つが 1/3 ずつ。確率を取った後は、その確率と能力が重みで並ぶ。上限の確率・確率 0 のスートの能力は出ない）」 | 移さず消す案（現況の設定から出る値で、設定を変えると古くなる） | 設定の値から計算した数字で、設定とともに変わる。「確率 0 のスートの能力は出ない」は T1 の C40g（スート／ゲージの言い回し）と同じ |
    | C40d（L173。`upgradeChoiceCount`） | 「枠が3つに満たないときは」 | 「枠が `upgradeChoiceCount` 個に満たないときは」と書く案（3 は設定の値なので識別子に直す）。コメントには書いていない | 数を識別子に言い換えるか。それでよいか |
    | C40g（L176。DEBUG の「取る」は 5%） | 精鋭の確率の「DEBUG の「取る」は 5%」 | 移さず消す案（`fixedValue` は `min(幅の下限, 上限 − 今の率)`。5 は設定の値） | 設定の値（幅の下限）なので書かなかった。「幅の下限」と書く案もある |
    | C40h（L177。確率 0 のゲージ） | 「確率 0 のゲージ（金貨を含む）では乱数を呼ばないので、精鋭の強化を取らないゲームの乱数の呼び出しは今までと同じ」 | 移さず消す案（「確率 0 では呼ばない」は `drawElites` にもとから。「金貨を含む」「今までと同じ」だけを書かない） | 「今までと同じ」は経緯の言い回しに今の事実が混ざる（C40d2 と同じ種類） |
    | C40h（L177。「スート」と書いた） | 「確率を取ったスート（剣・盾・ハンマー。金貨・自動兵士は対象外）の兵」 | `drawElites` に、元の文のまま「スート」と書く案（コメントには書いていない） | コードでは「ゲージ」（`attack`・`defense`・`heal`）で、`EliteState` などは「ゲージ」と書いている。言い回しがそろっていない。どちらで書くか |
    | E-L276（L276） | 効き方の表は「今は `castleMaxHp`・…の11種」 | 書かない案（種類の数は `UPGRADE_EFFECTS` が正） | 現況の列挙を落としてよいか（C41d・タスク1と同じ） |
    | C40b（`isUpgradeCapped`） | 「取れる回数に上限がある強化（4スートそろい・コンボ・手札の枠は設定の `maxCount`、アクションポイントは発動率の `maxPercent`）は、上限に着くと3択に出ない」 | 移さず、`isUpgradeCapped` には「上限のある強化は上限で `canOffer` が偽」とだけ書いた。列挙を書くなら精鋭の確率 `eliteChance` も加える案 | 精鋭の確率 `eliteChance` も `maxPercent` で上限に着く（`upgradeEffects.js` の `eliteChance`）のに、資料の列挙は抜けていて、コードと食い違って見える。列挙の入れ方（精鋭の確率を足す・書かない）を決めたい |

### タスク4: コメントを移す（ルール層の敵の生成・並び・予告・激昂）
*   **作業内容** :
    *   変更したファイル（`js/rules/` のコメントの行だけ。実行される行・空行は変えていない）: `combatants.js`・`amountRoll.js`・`enemyActions.js`・`stageOrder.js`・`starDraw.js`・`bagOrder.js`・`enemyIntent.js`・`enemyRage.js`・`cardBurn.js`。変えなかったファイル（もとから足りていた）: `enemyDefense.js`・`enemyTypes.js`・`seededIndex.js`・`motionOrder.js`・`stageBonus.js`・`unitPoints.js`。
    *   `git diff --numstat`（`js/rules/`）: amountRoll 1/1・bagOrder 3/2・cardBurn 2/2・combatants 2/1・enemyActions 1/0・enemyIntent 1/1・enemyRage 1/1・stageOrder 4/0・starDraw 3/0（追加/削除）。合計は追加 18 行・削除 8 行（削除は、既存の行の文末に文を付け足した行が「変更」として数えられたもの。付け足しの前の文はそのまま）。
    *   構文チェック: 15 ファイルすべてに `node --input-type=module --check < <ファイル>` を実行し成功。
    *   作業ツリーの改行は CRLF で、編集ツールが LF で書き直した（HEAD は LF なので `git diff` は上の行数のとおり）。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | C10 | もとから: `combatants.js` の `Castle` |
    | C11a | もとから: `combatants.js` の `Enemy`（`hp`・`parts`・`minions`・`defenseStock`・`siege`・`intent`）。`EnemyIntent` の `minions`・`mark`・`stock` も `EnemyIntent` にもとから |
    | C11b | 書き足した: `combatants.js` の `EnemyIntent`（予告は攻撃の側と防御の側を同時に持つ・防御は毎ターンの予告で決まる）、`EnemyAction` の `sureHeal`（次のフェーズの予告はふつうに作り直すので `sureHeal` は1回の攻防で消える）。ほかはもとから: `EnemyAction`（`kind`・`guard`・`variant` の13種・`burn`・`spendStock`・`mark`）・`EnemyIntent`（`amount`・`baseAmount`・`defense`・`minions`・`stock`・`mark`）。`variant` の13種は型の値と突き合わせ済み |
    | C11e | 書き足した: `starDraw.js` の `starDrawAt`（同じ日付なら同じ並び・ステージ 1 から順に求める理由・★の識別子で分岐しない・鍵が変わる例）。ほかはもとから: `starDraw.js` の先頭・`PERCENT`・`StarMemo`・`memoKey`・`extend`・`starDrawAt`（`{ star, position }`・鍵・写しはゲームの状態でない）、`config.js` の `StarDrawSpec`・`StageStarsSpec`。「ステージ 1 はかならず★1」「★3 8%・★2 30%」「強敵は 2〜4 ステージの間隔」「★2 → ★3 の2連続」は要件3へ（下の表）。「今は★3 → ★2」は設定の値なので書いていない |
    | C11f | 書き足した: `stageOrder.js` の `STAGE_ORDERS`（敵の識別子で分岐しない）。ほかはもとから: `stageOrder.js` の先頭・`enemyTypeIdOfStage` の1行目・`starDrawAt` の `@param seed`（どの敵かは日付から作った種とステージの番号だけから決まる）・`starRuleOf`（`baseOrder`・`draws` の行・★の数字で分岐しない）・`pickOf`・`enemyTypeIdOfStage`（知らない名前は Error）、`config.js` の `StarDrawSpec` の `order`・`StageStarsSpec` の `baseOrder`（`'motion'`・`'bag'`）。「今は★1が `motion`、★2・★3が `bag`」は設定の値なので書いていない |
    | C11g | 書き足した: `stageOrder.js` の `motionTypeIdAt`（何番目かが 0 のステージは `first`。`first` を書いた行だけ）・`bagTypeIdAt`（最初の袋の先頭は `first` があればそれ）。ほかはもとから: `stageOrder.js` の `pickOf`（`first` が設定にない・★の違う敵は Error）、`bagOrder.js` の `lastOfBag`（最初の袋の最後には `first` を置かない）。「今は★2 巨人・★3 ドラゴン」は設定の値なので書いていない。「種類が増えても最初に出る敵は守られる」は要件3へ（下の表） |
    | C11h | 書き足した: `stageOrder.js` の `motionTypeIdAt`（動きの番号は `motionIndexAt`・同じ動きの中の敵は `seededIndex(seed, STREAM.member, stageNumber, 数)`）。ほかはもとから: `enemyTypes.js` の `enemyMotionsOfStar`・`motionKeyOf`（`motion` があればそれ、なければ `behavior.type`）、`motionOrder.js` の先頭・`motionIndexAt`（組の中は1回ずつ・組の境目でも続かない）、`starDraw.js` の `starDrawAt`（別の★を挟んでも続けて数える）、`seededIndex.js` の `STREAM`。「猪の親子の導入前と変わらない」は消すだけ（経緯）。「同じ敵が隣り合わない」「ステージ 1〜3 は3つの動きが1回ずつ」「★1の3つの組」「★2・★3では動きの組を使わない」は要件3へ／設定の値（下の表）。「★1 は強敵を飛ばして数える」は `starDrawAt` の「同じ★の中の何番目か」の定義にもとから |
    | C11i | 書き足した: `bagOrder.js` の先頭（覚える写しも持たない）・`bagMemberAt`（`size` が 1 のときは同じ中身が続く・その★の敵が増えると同じ日付でも並びが変わる）、`stageOrder.js` の `bagTypeIdAt`（袋の大きさはその★の全種の数・設定に書いた順は中身の数え方だけ）。ほかはもとから: `bagOrder.js` の `BagLane`・`keyOf`・`lastOfBag`・`firstOfBag`・`bagSlotOf`・`bagMemberAt`（袋の番号と何番目か・最後を先に決める・大きさ 2 は最後がいつも同じ・最初は最後と前の袋の最後を除く・真ん中は混ぜる）、`stageOrder.js` の `StagePick`（`lane`・`lanes`）。「今の★2 の5種」「袋が5つ」「★3はドラゴンが続く」は設定の値なので書いていない |
    | C11j | もとから: `combatants.js` の `createEnemy` の1行目・`@param bonus`・`@returns`・先頭（最大 HP のステージの加算は敵を作るとき `grownMaxHp` に足す）、 `stageBonus.js` の先頭（求めるのはこのファイルだけ）・`stageBonusOf`（章ごと・最後の章はそれより先でも使う・ステージ 1 を除く・端数切り捨て）・`grownMaxHp`、`config.js` の `StageGrowthSpec`・`ChapterGrowth`、`enemyIntent.js` の先頭（攻撃・防御の加算を足すのはここだけ）・`createIntent`（1体のポイントの倍数に切り捨て）。「章（5ステージごと）」「今の値（+2%・+0.25・0.5・0.75・1・1.25）」は設定の値なので書いていない。資料の2章に1行は T18 |
    | C12 | 書き足した: `amountRoll.js` の `rollAmount`（最小と最大が同じなら一定）。ほかはもとから: `enemyIntent.js` の `createIntent`（`baseAmount`・`amount`・振りかぶり・吸い込むは 0）、`combatants.js` の `EnemyAction` の `amount`・`EnemyIntent`（予告にそのまま出し攻防はその値） |
    | C23 | 書き足した: `enemyIntent.js` の `createIntent`（大防御も同じ道）。もとから: 乱数の順（行動の決まりの抽選 → 張るか → 防御の量）は `enemyTurn.js` の L70 のコメント・`rollDefense`、 `createIntent`（`guard` を持つときは乱数を呼ばず加算を足す・設定のない敵は 0・隙は乱数を呼ばず 0・`rollDefense`・張れば加算を足す）、`enemyDefense.js` の `rollDefense`（張るか → 量・張らなくても2回・0 でも張ったなら 0）、`enemyIntent.js` の `stockedIntent`・`combatants.js` の `EnemyIntent`（持ち越す敵の溜め）。「防御を持たない敵の列挙」は要件3へ（タスク1の C11c と同じ）。「隙のターンの一覧」は C13〜C21（T5）と重複（消すだけ） |
    | C24a | 書き足した: `enemyRage.js` の先頭（どの敵も同じ決まりで、敵の識別子で分岐しない）。ほかはもとから: `enemyIntent.js` の先頭の「このファイルだけ」が予告の量に限られること（同じ行・`enemySiege.js` の `siegePowerOf`（攻城兵器の威力）にもとから）、`enemyRage.js` の `rageStatusOf`（式・例 16 → 120・上限なし）・`ragedAmount`（整数だけ・1体のポイントの倍数に切り捨て・例 0 → 0）・先頭（激昂の式はここだけ）、`config.js` の `RageSpec`（`fromTurn`・`stepPercent`）、`enemyIntent.js` の先頭・`refreshIntent`（体当たりは溜めを足した威力全体・例 15 ターン目まで 9、16 ターン目 10、17 ターン目 12）、`enemySiege.js` の `siegePowerOf`（攻城兵器の威力に同じ倍率）、`Game.js` の `battleTurn`（敵が替わると 1 に戻る）・`enemyRage()`（画面・BGM はこれを読むだけ）。「倍率をかけないもの」の列挙・「21 ターン目以降も防御はふつうどおり」は要件3へ（下の表）。「今は 16・20」は設定の値なので書いていない。資料の2章に1行は T18 |
    | C25 | もとから: `amountRoll.js` の `rollAmount`（`random()` は必ず1回呼ぶ）、 `unitPoints.js` の先頭・`unitPointsOf`（書かなければ 1）・`floorToUnit`、`amountRoll.js` の `rollAmount`（倍数から等確率・幅は倍数で書く＝設定の責任）、`createIntent`・`ragedAmount`・`grownMaxHp`（加算・激昂・最大 HP も倍数に切り捨て）、`Game.js` の `enemyUnitPoints`。「オーガは 2」は設定の値なので書いていない。「攻防の計算（`battle.js`）はポイントを知らない」は守る側が T6 のファイルなので要件3へ |
    | C26a | 書き足した: `cardBurn.js` の `planActionBurns`（山札・手札・捨て札は燃えない）・`applyBurns`（山札の補充はしない）。ほかはもとから: `cardBurn.js` の `planActionBurns`（枚数に1回・1枚ごとに列の選択に1回・札のある列がなくなったら止める）・`applyBurns`（列の一番上から捨て札へ）・`BurnedCard`、`enemyBattle.js` の `resolveEnemyBattle`（乱数は 回復の抽選 → 燃やす枚数 → 燃やす列。攻防の計算より前に燃やす札を決める）、`battle.js` の `burns`・`burned`（城が落ちたときは燃えない）、`Game.js` の `resolveBattle`（`applyBurns`）。「城の被害の後に燃やす」順は、もとから: `battle.js` の `computeBattle` の順序（L68） |
    | C36c（`stockedIntent`・`refreshIntent`） | もとから: `enemyIntent.js` の `refreshIntent`（`baseAmount` ＋ `stockSpentOf` に倍率・何度通しても同じ・乱数なし・例）・`stockedIntent`（`intentWithStock` の後に `refreshIntent`・乱数なし・持ち越さない敵は予告そのもの）。呼ぶ側は `enemyTurn.js` の `INTENT_ADDITIONS`（1行目・`stockedIntent`）・`debugControls.js` の溜めの共通処理（`stockedIntent`）に、`refreshIntent` を呼ぶ DEBUG の側は `EnemyIntent` の `baseAmount` にもとから |
    | E-L285 | もとから: `combatants.js` の先頭・`Castle`・`Enemy`・`EnemyAction`・`EnemyIntent`・`createEnemy`（加算後の最大 HP は1体のポイントの倍数）。最大 HP のステージの加算は C11j で書き足した |
    | E-L286 | もとから: `amountRoll.js` の先頭・`rollAmount`（乱数は必ず1回・何も import しない）。使う側の一覧は索引なので書かない（`rollAmount` を使う各ファイルが import している） |
    | E-L287 | 書き足した: `enemyActions.js` の先頭（行動の形（`kind`・`variant`・`guard`・`spendStock`・`burn`・`mark`）を作るのはここだけ・新しい行動の形が要るときはここに関数を1つ足す）。`kind`・`variant`・`guard`・`spendStock` は `js/rules/` で `enemyActions.js` の外に作る所がないこと、`burn`・行動の `mark` も同じことを grep で確かめた。ほかはもとから: `enemyActions.js` の各関数（乱数の呼び方・`unit`）・`breathAction`（燃やす札の範囲は設定の写し）・`confusedAction`・`tackleAction`（`spendStock`）。「行動の形はここだけ」の資料の2章への1行は T18 |
    | E-L305 | もとから: `enemyDefense.js` の先頭・`rollDefense`（1体のポイントの倍数・張らなければ `null`） |
    | E-L306 | もとから: `enemyTypes.js` の先頭と各関数（`enemyTypeIds`・`enemyTypeIdsOfStar`・`motionKeyOf`・`enemyMotionsOfStar`・`enemySpecOf`（ない識別子は Error）） |
    | E-L307 | もとから: `stageOrder.js` の先頭（乱数は呼ばない・`first`）・`enemyTypeIdOfStage`・`stageBagSlotOf`（袋でなければ `null`）・`pickOf` の `@throws`。「同じ動き・同じ敵が隣り合わない」は C11h のとおり要件3へ |
    | E-L308 | もとから: `starDraw.js` の先頭（乱数は呼ばず日付も読まない・写しはゲームの状態でない・答えは引数だけで決まる）・`PERCENT`・`extend`（`seededIndex(seed, STREAM.star, …)`・確率・`resetBy`）・`starDrawAt`。「★の識別子で分岐する if は書かない」は C11e で書き足した。`seededIndex.js` だけを import することは import 行にある |
    | E-L310 | もとから: `seededIndex.js` の先頭（前の番号を順に計算せず・乱数も呼ばない）・`STREAM`（凍結・混ぜ合わせの値でルールの数値ではない・全 8 つの用途）・`mix32`・`seededIndex` |
    | E-L311 | もとから: `motionOrder.js` の先頭（前を順に計算せず求める）・`motionIndexAt`（組の中は1回ずつ・組の境目でも続かない）・`lastOfGroup`・`firstOfGroup` |
    | E-L312 | もとから: `bagOrder.js` の先頭・`bagSlotOf`・`bagMemberAt`（袋の中は全部が1回ずつ・入れ直した直後は直前と違う・`firstIndex` で固定）・`lastOfBag`・`firstOfBag`。大きさ 1 を除くことは C11i で書き足した |
    | E-L313 | もとから: `stageBonus.js` の先頭（加算量を求めるのはこのファイルだけ）・`stageBonusOf`・`grownMaxHp`（切り捨て・unit の倍数）、`enemyIntent.js` の `createIntent`（攻撃・防御の加算の切り捨て） |
    | E-L314 | もとから: `unitPoints.js` の先頭・`unitPointsOf`・`floorToUnit`（何も import しない） |
    | E-L315 | もとから: `enemyIntent.js` の先頭・`createIntent`・`refreshIntent`・`stockedIntent`（「新規の」は経緯として書かない）。攻城兵器の威力の但し書きは C24a のとおりもとから |
    | E-L316 | もとから: `enemyRage.js` の先頭・`rageStatusOf`・`ragedAmount`・`RageStatus`（`unitPoints.js` だけを import することは import 行にある）。敵の識別子を読まないことは C24a で書き足した |
    | E-L319 | もとから: `cardBurn.js` の先頭・`planActionBurns`・`applyBurns`・`BurnedCard` |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | C11e（L75） | 「（ステージ 1 はかならず★1、ステージ 2 は★3 8%・★2 30%）」「★3は8%ずつ・★2は30%ずつ上がる」「強敵（★2・★3）は 2〜4 ステージほどの間隔で、ときどき2連続する」「★2が出ても★3は戻らないので、★2 → ★3 の2連続がありうる」 | 移さず消す案（設定の値 `risePercent`・`resetBy` から出る結果）。書くなら `starDrawAt` に「ステージ 1 は戻ってからのステージ数が 0 なので、どの抽選も外れて `base` になる」の案 | 設定を変えると古くなる数・結果の言い回し。「ステージ 1 はかならず `base`」は設定によらない事実なので、書くかどうか |
    | C11g（L75） | 「今は★2 巨人・★3 ドラゴン（種類が増えても最初に出る敵は守られる）」 | 「種類が増えても最初に出る敵は守られる」だけを `StarDrawSpec` の `first` に追記する案（「今は…」は設定の値なので書かない）。移さず消す案もある | 設定の値と今の事実（`first` は並びの決まりに依らず最初に出る）が1文に混ざる |
    | C11h（L75） | 「★1…では同じ動き・同じ敵が隣り合わず、ステージ 1〜3 は3つの動きが1回ずつ出る」「★2・★3では動きの組を使わない」 | 移さず消す案（動きの数 3・どの★が `motion` かは設定の値。「同じ動きが続かない」は `motionIndexAt` にもとから）。書くなら `motionTypeIdAt` に「同じ動きが隣り合わなければ同じ敵も隣り合わない」の案 | 「同じ敵が隣り合わない」は動きの組が重ならない前提の結果（コードの保証は動きだけ）で、設定の値に依る |
    | C23（L87） | 「敵の種類が防御の設定を持たないとき（狼の群れ・猪の親子・骸骨・スライム・ゴーレムの攻撃・溜める・大攻撃・突進・怒りを溜める・大突進・身をかがめる・体当たり）は抽選せず 0。…持つとき（ゴブリン・オーガ・巨人・ドラゴン）は…」 | 移さず消す案（防御を持つ敵は設定の `defense` の有無で決まり、`createIntent` が `spec.defense !== undefined` で見る。タスク1の C11c と同じ） | 敵の名前・行動名の現況の列挙で、設定を変えると古くなる。列挙の中の行動名はコードの行動（`enemyActions.js` の各関数）と照合していない |
    | C24a（L88。かけないもの） | 「防御（防御を取るの今回足す量を含む）・行動の型・周期・確率・攻撃の直後の回復・燃やす札の枚数・子（スライムの子スライム）の数・溜めそのもの（溜まり方・攻防の後の溜め・`stock.spent`）にはかけない」 | `ragedAmount` に「倍率をかけるのは攻撃の量だけ（防御・行動の型・周期・確率・攻撃の直後の回復・燃やす札の枚数・子の数・溜めの溜まり方・攻防の後の溜めにはかけない）」と書く案。コードでは `ragedAmount` の呼び先は `createIntent`・`refreshIntent`・`siegePowerOf` だけなので、挙げた物は倍率を受けない | 列挙の中の「溜めそのもの（`stock.spent`）」は、同じ資料の「体当たりは `baseAmount` ＋ `stock.spent` の威力全体にかける」と矛盾して見える。`stock.spent` の値自体はそのままだが、威力の中では倍率を受ける。言い回しの決め方を確かめたい。書かなかった |
    | C24a（L88。21 ターン目） | 「21 ターン目以降も防御はふつうどおり。」 | 移さず消す案。書くなら `createIntent` に「防御は何ターン目でも激昂の倍率をかけない」（「21」は書かない）の案 | 「21」は設定の `fromTurn`（16）と合わず、何の数字か分からない。「防御に倍率をかけない」は `createIntent` の `defense` の行にもとからある |
    | C26a（L90。敵の種類で分岐しない） | 「ゲーム・攻防の計算は敵の種類で分岐しない」（`burn` は行動の設定の任意の項目から読む） | `battle.js` の `computeBattle` か `Game.js` の `resolveBattle` に書く案。移さず消す案もある | 守る側が `battle.js`／`Game.js` で本タスクのファイルでない。`planActionBurns` に書いた前半（`burn` から読む）はもとから `action.burn` の1行目にある |
    | C25（L89） | 「攻防の計算（`battle.js`）はポイントを知らない（量はポイントのまま）」 | `battle.js` の `computeBattle` に書く案（T6 の受け持ち）。移さず消す案もある | 守る側（`battle.js`）が本タスクのファイルでない。`battle.js` の「ポイント」の語は兵のポイント（`TroopPoints`）で、1体のポイントではない |

    *   **監査の指摘による修正**: 次を直した。(1) `amountRoll.js` の「乱数を呼ぶ順と回数は…」・`combatants.js` の `createEnemy` の「最大 HP のステージの加算は…」・`stageOrder.js` の `enemyTypeIdOfStage` の「どの敵かは…」・`enemyIntent.js` の `createIntent` の「乱数の順は…」・先頭の「このファイルだけというのは…」を消した（もとからあるため。C25・C11j・C11f・C23・C24a・E-L315 の欄を「もとから」に直した）。(2) `cardBurn.js` の `planActionBurns` の2行目を消し、「ゲーム・攻防の計算は敵の種類で分岐しない」を発注者に確かめる箇所へ移し、「山札の補充はしない。」は `applyBurns` のコメントへ移した。(3) `combatants.js` の `sureHeal` の「印は…」を「`sureHeal` は…」にした。(4) `stageOrder.js` の `motionTypeIdAt` の括弧を「（`first` を書いた行だけ）」に縮めた。(5) C26a の「城の被害の後に燃やす」順を、もとから: `battle.js` の `computeBattle` の順序（L68）に直した。変えた5ファイルに構文チェックを行い成功。`git diff --numstat -- js/rules/` は上の行数に直した。
    *   **記載の修正（2回目）**: `git diff -- js/rules/` の実差分に合わせ、RES の記載だけを直した（`.js` は変えていない）。(1) E-L315 の「攻城兵器の威力の但し書き」を「C24a のとおりもとから」に直した。(2) C24a の行で、`enemyIntent.js` の先頭の「このファイルだけ」が予告の量に限られることを「書き足した:」から「ほかはもとから:」へ移した。(3) 5章「タスク4の目視確認」から、消した文（`enemyIntent.js` の先頭の「このファイルだけというのは…」・`stageOrder.js` の `motionTypeIdAt` の「書かなければ以降の選び方」）の記載を消し、`enemyActions.js` の重なりの件だけを残した。

### タスク5: コメントを移す（ルール層の行動の決まり）
*   **作業内容** :
    *   変更したファイル（コメントの行の追加だけ。実行される行・空行・既存のコメントは変えていない）: `js/rules/enemyBehaviors.js`（手順のブロック「足すときに書き足す所（行動の決まりの種類）」を先頭の責務定義の直後に空行なしで置いた）・`behaviors/inhale.js`・`behaviors/buildup.js`・`behaviors/hoard.js`。変えなかったファイル（もとから足りていた）: `behaviors/steady.js`・`assault.js`・`cycle.js`・`either.js`・`confuse.js`・`brood.js`（局面を求めて渡す所は `config.js` の先頭の手順のブロックにあるため書き足していない）。
    *   `git diff --numstat`（`js/rules/`）: enemyBehaviors 7/0・inhale 2/0・buildup 2/0・hoard 1/0（追加/削除。brood は差分なし）。合計は追加 12 行・削除 0 行。
    *   構文チェック: 変更した4ファイルと `brood.js` に `node --input-type=module --check < <ファイル>` を実行し成功。
    *   **監査の指摘による修正**: (1) `enemyBehaviors.js` の手順のブロックの `enemyActions.js`・`INTENT_TABLE` の行を要件2の形（「<条件>ときは」）にそろえ、`enemyActions.js` の行は同ファイルの先頭を参照するだけにした（タスク4の文と重ねない）。C38o は `INTENT_TABLE` などを C38c（`config.js` のブロック）を正とする参照で妥当としたので、確かめる箇所の表と5章から C38o を消した。(2) `inhale.js` の追加行から「（どちらも種類の抽選はせず、量の抽選だけ）」と「吸い込むの予告では量の抽選はしない。」を消した（もとからある文と重なるため）。`buildup.js` の「大攻撃の次のターンは溜める抽選をせず」を「大攻撃の次のターンはふつうの攻撃。」にした。(3) `brood.js` に足した「局面は `planEnemyTurn` が…」を消した（`config.js` の先頭にタスク1が書いてある）。(4) C16 の「今の狼の群れは溜めの長さが 1」を C13 と同じく確かめる箇所へ移した（ソースには書かない）。
    *   書く前に、設定の意味（確率・幅・回数の項目）が `config.js` の `EnemyBehaviorSpec` にもとからあることを確かめた。決まりごとの抽選の流れ・状態の意味だけを、決まりの側（`behaviors/` の各ファイル）に書き足した。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | C11k | もとから: `enemyBehaviors.js` の先頭・`BehaviorImpl`（`{ initialState, isState, planNext, countdown, isOpening }`）・`BEHAVIORS`（9種類）、各 `behaviors/*.js` の先頭（種類ごとのファイル）、`amountRoll.js` の先頭（`rollAmount`）、`enemyActions.js` の先頭（行動の形を作る） |
    | C13 | もとから: `behaviors/steady.js` の `steadyBehavior`（乱数は攻撃の量の抽選・数え下ろしは持たない・隙のターンはない・防御は `createIntent` が抽選）・先頭（ネクロマンサー）、`config.js` の `EnemyBehaviorSpec`・`EnemySpec` の `defense`・`raise`。「ゴブリン・オーガ・ネクロマンサーは 100%」は要件3へ（下の表） |
    | C14 | もとから: `behaviors/cycle.js` の `cycleBehavior`（`countdown`・乱数は攻撃のフェーズだけ・数え下ろし・隙は攻撃のターン）、`config.js` の `EnemyBehaviorSpec` の `cycleLength`（最後のフェーズで攻撃、ほかは振りかぶり）、`enemyBehaviors.js` の `behaviorCountdown`（数え下ろしを持たない決まりは null） |
    | C15 | 書き足した: `behaviors/inhale.js` の `inhaleBehavior`（直前の予告ごとの次の予告・直前に予告した行動を状態に持つ（予告の時点で進める））。ほかはもとから: 同ファイルの `inhaleBehavior`（`lastVariant`・乱数・数え下ろしは持たない・隙は吸い込むターン）、`enemyActions.js` の `inhaleAction`（振りかぶりの一種）、`config.js` の `inhaleChance` |
    | C16 | 書き足した: `behaviors/buildup.js` の `buildupBehavior`（`turnsToHeavy`・`chargeTurns` の意味・溜める → 大攻撃 → ふつうの攻撃の流れ・大攻撃の次はふつうの攻撃）。ほかはもとから: 同ファイルの乱数・数え下ろし（溜めが2ターン以上の間だけ）・隙は常に真、`config.js` の `chargeChance`・`chargeTurns`・`heavyRange`。「今の狼の群れは溜めの長さが 1」は要件3へ（下の表）。「敵は防御の設定を持たない」は設定の現況なので消すだけ |
    | C17 | もとから: `behaviors/either.js` の `eitherBehavior`（乱数の流れ・数え下ろしは持たない・隙は攻撃のターン）、`config.js` の `attackChance`（外れたら防御だけ）・`guardRange`・`bigGuardChance`、`enemyActions.js` の `bigGuardAction`・`guardAction`、`enemyIntent.js` の `createIntent`（設定のない敵は 0） |
    | C18 | もとから: `behaviors/assault.js` の `assaultBehavior`（乱数は量の抽選の1回だけ・防御しない・状態は持たない・隙はすべてのターン）、`enemyTurn.js` の `INTENT_ADDITIONS`（子の数を付ける・子を持つ敵だけ）、`battle.js` の `computeBattle`（襲う子はふつうの攻撃に上乗せ） |
    | C19 | もとから: `config.js` の先頭の手順のブロック（親と子の段。局面は `planEnemyTurn` が `enemySituationOf(enemy.parts)` で求めて渡す）、`behaviors/brood.js` の `BROOD_PLANS`（局面ごとの決め方）・`broodBehavior`（`lastVariant`・乱数・数え下ろしは持たない・隙は守る以外のターン）、`enemyBehaviors.js` の `BehaviorImpl`・`planBehaviorAction`（`situation` は `brood` だけが読む） |
    | C20 | もとから: `behaviors/confuse.js` の `confuseBehavior`（`untilConfuse`・乱数の回数・強い攻撃か厚い守りに混乱の印の求め・隙は強い攻撃のターンだけ・数え下ろしは持たない）、`enemyActions.js` の `confusedAction`、`config.js` の `heavyChance`・`firstConfuseTurn`・`confuseInterval`・`heavyRange` |
    | C21 | 書き足した: `behaviors/hoard.js` の `hoardBehavior`（並びの繰り返し）。ほかはもとから: 同ファイルの状態（`untilFortify`・`fortifiesLeft`・`tackleNext`）・乱数・体当たりの次のターンから始め直す・数え下ろしは持たない・隙は体当たりのターン、`config.js` の `firstFortifyTurn`・`fortifyInterval`・`fortifyCount`・`fortifyRange`・`golem` の行（`defense` は書かない）・手順のブロックの溜めの段、`enemyActions.js` の `fortifyAction`・`crouchAction`・`tackleAction`（`spendStock`） |
    | C22 | もとから: `enemyBehaviors.js` の `rollAttackHeal`（`attackHeal` の抽選・最大 HP での頭打ちは `battle.js`・`sureHeal` は必ず回復・乱数は1回）、`battle.js` の `computeBattle`（城の被害 → 札が燃える → 敵の回復の順）、`combatants.js` の `EnemyAction` の `sureHeal`。「識別子で分岐しない」は要件3へ（下の表） |
    | C38o | 書き足した: `enemyBehaviors.js` の先頭の手順のブロック「足すときに書き足す所（行動の決まりの種類）」（`behaviors/` のファイル・`BEHAVIORS`・行動の形が新しいときは `enemyActions.js` の先頭を参照・`INTENT_TABLE` などは `config.js` の先頭の敵の種類のブロック（C38c）を参照） |
    | E-L288 | もとから: `behaviors/steady.js` の先頭・`steadyBehavior` |
    | E-L289 | もとから: `behaviors/assault.js` の先頭・`assaultBehavior` |
    | E-L290 | もとから: `behaviors/cycle.js` の先頭・`cycleBehavior` |
    | E-L291 | もとから: `behaviors/inhale.js` の先頭・`inhaleBehavior` |
    | E-L292 | もとから: `behaviors/buildup.js` の先頭・`buildupBehavior` |
    | E-L293 | もとから: `behaviors/either.js` の先頭・`eitherBehavior` |
    | E-L294 | もとから: `behaviors/brood.js` の先頭・`BROOD_PLANS`・`broodBehavior`（`situation` を読むのは `brood` だけは `BehaviorImpl` にもとから） |
    | E-L295 | もとから: `behaviors/confuse.js` の先頭・`confuseBehavior` |
    | E-L296 | もとから: `behaviors/hoard.js` の先頭・`hoardBehavior` |
    | E-L297 | もとから: `enemyBehaviors.js` の先頭（一覧・口・攻撃の直後の回復の抽選）・各口の JSDoc（`isBehaviorState` は保存したデータの確かめ用）・`rollAttackHeal`。末尾「新しい決まりを足すときは…」は C38o で書き足した |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | C13（L77） | 「ゴブリン・オーガ・ネクロマンサーは 100%（毎ターン張る）」 | 移さず消す案（設定の `defense.chance` の値・敵の名前の列挙）。書くなら `steadyBehavior` に「防御を張るかは行動の決まりでなく敵の種類の設定の `defense` で決まる」（名前・100% は書かない）の案 | 設定の値と敵の名前の現況の列挙で、設定を変えると古くなる。「防御は `createIntent` が抽選」は `steadyBehavior` にもとからある |
    | C22（L86） | 「ゲーム・攻防の計算は設定を渡すだけで、特定の敵の名前や識別子では分岐しない」 | `enemyBehaviors.js` の `rollAttackHeal` に「設定を渡すだけで、特定の敵の名前や識別子では分岐しない」を書く案。移さず消す案もある | 守る側は攻防の計算（`battle.js`・`enemyBattle.js`）で、`rollAttackHeal` に書くと「ゲーム・攻防の計算は」の主語がずれる（タスク4の C26a と同じ型の文） |
    | C16（L80） | 「今の狼の群れは溜めの長さが 1」 | 移さず消す案（設定の `chargeTurns` の現況の値）。ソースには書かない | 設定の値の現況で、設定を変えると古くなる |

### タスク6: コメントを移す（ルール層の攻防の計算と敵の仕組み）
*   **作業内容** :
    *   変更したファイル（コメントの行の追加だけ。実行される行・空行・既存のコメントの言い回しは変えていない。既存の行の削除・置き換えはない）: `js/rules/battle.js`・`enemyParts.js`・`enemySplit.js`・`enemyRaise.js`・`enemyStock.js`・`enemySiege.js`。変えなかったファイル（もとから足りていた）: `enemyBattle.js`・`enemyTurn.js`。
    *   diff 監査の指摘（9点）で修正した内容: (1) `enemyParts.js` の `enemySituationOf` の追加行を消した（C34c は要件3へ）。(2) `enemySplit.js` の `minionShares` の追加行を消し、「子は自軍の剣では消せない（剣は敵にだけ当たる）」を `battle.js` の `computeBattle` へ移した。(3) `enemyRaise.js` の `raiseTroopsOf` の追加行を消し、「本体に当たった剣・使われなかった兵・修理・金貨は亡者にならない」だけを `battle.js` の `computeBattle` の `raise` の段へ移した。(4) `siegeFireOf` の1行目に付け足した文を消し、元の文に戻した。(5) `siegeHitOf` の例を `battle.js` の `BattleInput` の `siege` へ移した。(6) `EnemyParts` の `hp` を `Enemy` の `hp`（`enemy.hp`）と書いた。(7) `enemySplit.js` の先頭は「コードの呼び名は `minion`。」だけ、`enemyRaise.js` の先頭は「襲い方・予告・状態・中断データは…違いは数の決まり方だけ」だけにし、`enemyParts.js` の先頭の追加行は消した。(8) `splitPartDamage` の追加行を消した。(9) `BattleEvent` の `heal` の行を消した。
    *   2回目の修正: `battle.js` の `computeBattle` で、足した「子は自軍の剣では消せない（剣は敵にだけ当たる）。」を「余った防御は消える。」の行と「敵の防御の余りも消える（…）」の行の間から、後者の後ろへ移した（文言・既存の行は変えていない）。下の表の C37e の「もとから」の場所を、実際のコメント（`siegeFireOf`・`enemySiege.js` の先頭・`BattleCalc` の `siege`）に合わせて直した。`git diff --numstat` と構文チェックの結果は下のとおり変わらない。
    *   `git diff --numstat`（`js/`）: battle 5/0・enemyParts 1/0・enemySplit 2/0・enemyRaise 1/0・enemyStock 1/0・enemySiege 2/0（追加/削除）。合計は追加 12 行・削除 0 行。
    *   構文チェック: 変更した6ファイルに `node --input-type=module --check < <ファイル>` を実行し成功。
    *   先頭の責務定義は3行以内のまま（`enemySplit.js`・`enemyRaise.js` は説明の行を1行足して3行。`enemyParts.js` は足していない）。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | C8b | もとから: `upgrades.js` の「結果の記録は修理の合計を持たない」。画面の名前の対応（`heal` は「修理」・`enemyHeal` は「回復」）は3章に残す予定で、`battle.js` には書いていない |
    | C26b | もとから: `enemyBattle.js` の `resolveEnemyBattle`（回復の抽選 → 燃やす枚数 → 燃やす列 → 兵器の次の抽選の順）、`cardBurn.js` の `planActionBurns`（枚数に1回・1枚ごとに列の選択に1回） |
    | C28 | 書き足した: `battle.js` の `BattleEvent`（`enemyBlock` の量は自軍の攻撃の量と敵の防御の量の小さい方）、`computeBattle`（倒したのは親と子の合計が 0 のときの1回だけ）。ほかはもとから: `battle.js` の `BattleInput`・`BattleEvent`・`BattleCalc`・`computeBattle`（量 0 の出来事は入らない・敵の攻撃の側は必ず入る・`enemyDefend` は 0 なら入らない・`cardBurn`/`burns`・`enemyHeal`・余った防御は消える・`enemyDefeat`・決着は `'lose'` だけ・`parts`・入力と結果の `enemyParts`・Error になる場合・`minionAttack`・`minions`・`minionSpawn`・`raised`・`raisedByMinions`・`siegeHit`・`siegeBreak`・`siegeFire`・入力の `siege`・結果の `siege`）、`enemyBattle.js` の `BATTLE_INPUTS`・`AFTER_BATTLE`・`resolveEnemyBattle`（入力の作り方・`Game.resolveBattle` が入れること）、`Game.js` の `resolveBattle`。「演出の段は出来事を写す」は要件3へ（下の表） |
    | C34a | 書き足していない（「1体で親と子の2つの体を持つ」は `config.js` と重なるので削った）。もとから: 先頭（何も import しない・ルール層）。「親（中くらいの絵）」「子（うり坊の群れ。1体1ポイント）」は要件3へ（下の表） |
    | C34b | 書き足した: `enemyParts.js` の `EnemyParts`（HP のゲージ・数・倒したかの判定・結果の記録・点は `Enemy` の `hp`（`enemy.hp`）を読む）。ほかはもとから: `partMaxHps`（式）・`createEnemyParts`、`combatants.js` の `Enemy` の `parts`（`hp === parts.parent + parts.child` を保つ）・`createEnemy`。「奇数なら親が1多い」は要件3へ（下の表） |
    | C34c | 要件3へ（書いていない。下の表） |
    | C34d | 書き足していない（倒したかを親と子に分けないのは守る側が `computeBattle` で、C34e に書いた）。もとから: `battlePartsOf`（`kind` から当たる順・なければ `default`）・`BattleParts`・`splitPartDamage`（相殺は防御で止まった後・当たる順に分ける）、`config.js` の `EnemyBroodSpec` の `hitOrder`。`default`・`guard` の中身は要件3へ（下の表） |
    | C34e | 書き足した: `battle.js` の `computeBattle`（倒したのは合計 0 のときの1回だけ・親だけ・子だけが 0 になっても `enemyDefeat`・倒した数・点は数えない）。ほかはもとから: 同関数（敵の回復があるときは Error） |
    | C35a | 書き足した: `enemySplit.js` の先頭（コードの呼び名は `minion`）。ほかはもとから: `minionBirths`（式・上限・ステージの加算・激昂の倍率はない）、`battle.js` の `BattleEvent`・`BattleCalc` の `minions`・`computeBattle`（倒した攻防では生まれない）、先頭（何も import しない・関数の一覧）、`config.js` の `EnemySplitSpec` |
    | C35b | 書き足した: `enemySplit.js` の `intentWithMinions`（子の数が 0 でも付ける）。ほかはもとから: 同関数（子を持つ敵だけ付ける・持たない敵はそのまま）・`hasMinions`（`split` か `raise` の有無）、`combatants.js` の `Enemy` の `minions`・`createEnemy`（敵が替わると 0）、`battle.js` の `BattleCalc` の `minions`（倒した・城が落ちた攻防では 0）、`enemyTurn.js` の `INTENT_ADDITIONS`（2行目）・`enemyIntentOf`、`config.js` の先頭の子の段（識別子で分岐しない・`hasMinions`） |
    | C35c | 書き足した: `battle.js` の `computeBattle`（子は自軍の剣では消せない・剣は敵にだけ当たる）。ほかはもとから: `enemySplit.js` の `minionShares`（子が先・合計は今の式・盾の兵と相打ちになり越えた分が城に当たる）、`battle.js` の `computeBattle`（子が先）・`BattleEvent`（`minions`） |
    | C35e | 書き足した: `enemyRaise.js` の先頭（襲い方・予告・状態・中断データは `enemySplit.js` の子と同じ仕組みで違いは数の決まり方だけ）。ほかはもとから: `enemySplit.js` の `hasMinions`（`split` か `raise`）・`battle.js` の `BattleCalc` の `minions`（生まれた子と亡者の合計）。「今の設定ではどちらか一方だけ」は設定の現況なので要件3へ（下の表） |
    | C35f | 書き足した: `battle.js` の `computeBattle`（`raise` の段。本体に当たった剣・使われなかった兵・修理・金貨は亡者にならない）。ほかはもとから: `battle.js` の `computeBattle`・`config.js`（敵自身の攻撃で死んだ盾・防御で死んだ剣・亡者との相打ちの盾・人数で数える）、 `troopDeaths`（並び・精鋭は使い切られたら1体・割り切れない上振れ）、`battle.js` の `BattleEvent`（`raised`・`raisedByMinions`。倒した・城が落ちた攻防では 0） |
    | C36a | もとから: `enemyStock.js` の先頭・`carriesDefense`（設定の `carryDefense: true`・何も import しない）、`battle.js` の `computeBattle`（余った防御は消える・持ち越す敵の余りは `enemyStock.js` で求める・この計算は変えない）、`config.js` の先頭の溜める敵の段（識別子で分岐しない・`carriesDefense`） |
    | C36b | もとから: `combatants.js` の `Enemy` の `defenseStock`（持ち越さない敵は 0）・`createEnemy`、`enemyStock.js` の `intentWithStock`（防御を取る・攻撃・身をかがめるは溜め ＋ 素の防御・体当たりは素の防御）・`isEnemyStockShape` |
    | C36c | もとから: `enemyStock.js` の `intentWithStock`（`stock { gain, spent }`・何度通しても同じ・`amount` は触らない・`stockedIntent` を通すこと）、`enemyIntent.js` の `stockedIntent`・`refreshIntent`（タスク4）、`enemyTurn.js` の `INTENT_ADDITIONS`（1行目）・`enemyIntentOf`、`debugControls.js` の溜めを付け直す共通の処理（`stockedIntent`） |
    | C36d | もとから: `enemyStock.js` の `stockAfterBattle`（`defense − enemyBlock`・倒した攻防は 0・城が落ちた攻防はそのまま・体当たりは 0）、`enemyBattle.js` の `AFTER_BATTLE`（3行目 `defenseStock`）・`resolveEnemyBattle`、`Game.js` の `resolveBattle`（返った値を `enemy` に入れる） |
    | C36e | 書き足した: `enemyStock.js` の `stockAfterBattle`（体当たりの予告は身をかがめるのターンの攻防の後の溜めで決まる・削るほど弱い・上限なし）。例の数字・「中断データは形・版を変えず、読み戻した予告の量はそのまま使う」は要件3へ（下の表） |
    | C37a | もとから: `enemySiege.js` の先頭（攻城兵器・盾で防げない大ダメージ・設定の `siege` の有無・識別子で分岐しない）・`hasSiege`・import 行（`amountRoll.js`・`enemyRage.js`・`stageBonus.js`・`unitPoints.js`）、`config.js` の `EnemySiegeSpec`。侵略軍の行動・狙いは要件3へ（下の表） |
    | C37b | もとから: `config.js` の `EnemySiegeSpec`（タスク1）、`enemySiege.js` の `SiegeEngine`・`SiegeState`（`{ engine, untilNext }`・`engine` の各項目・持たない敵は `null`）。書き足した: `SiegeState`（行動の決まりの状態には入れない理由） |
    | C37c | もとから: `enemySiege.js` の `advanceSiege`（呼ぶ順・撃つまでを 1 減らす・最初のターンの抽選・乱数の数・例）・`spawnSiegeEngine`（HP と威力の丸め・乱数 1 回）、`enemyTurn.js` の `TURN_ADVANCES`（`siege` の行）・`planEnemyTurn`（乱数の順）。兵器のない敵は乱数なし・状態そのままは `advanceSiege` にもとから |
    | C37d | 書き足した: `enemySiege.js` の `siegePowerOf`（予告に入れない理由）。ほかはもとから: 同関数（式はここだけ・撃つターンの激昂の倍率・数字は変わらない）、`Game.js` の `siegeEngine`（画面・演出・写しはこれだけを読む） |
    | C37e | 書き足した: `battle.js` の `BattleInput` の `siege`（例の数字）。ほかはもとから: `siegeFireOf`（撃たない条件のうち兵器なし・撃つターンでない・壊れた・本体を倒した、`min(威力, 城の HP)`）、`enemySiege.js` の先頭（盾で防げない）、`battle.js` の `BattleCalc` の `siege`（城が落ちた攻防は撃っていない）、`siegeAfterBattle`（傷は残る・撃った・壊れた兵器は消えて次の兵器までを抽選・倒した攻防では残らない・城が落ちた攻防はそのまま）・`siegeBattleInput`、`battle.js` の `BattleInput` の `siege`・`BattleEvent`・`computeBattle`（敵の防御 → 兵器 → 本体・修理の後に撃つ・城が落ちれば `lose`・兵器のない敵は `null`） |
    | C37i | 要件3へ（下の表） |
    | D5f の `zeroPart` | もとから: `enemyParts.js` の `zeroPart`（もう片方が 0 のときは 0 にせず 1 を残す）。ボタンの条件・予告の決め直しは `debugControls.js`（タスク7） |
    | E-L298 | もとから: `enemyTurn.js` の先頭・`INTENT_ADDITIONS`・`TURN_ADVANCES`・`enemyIntentOf`・`planEnemyTurn`（読むだけ・乱数の順・付け足しは乱数を呼ばない）。「新しい敵の状態・予告への付け足しは表に1行足す」は `config.js` の先頭の敵の種類の手順のブロック（タスク1。表の行の形 `{ key, advance }`・`{ add }` も）にもとから |
    | E-L299 | もとから: `enemyBattle.js` の先頭・`BATTLE_INPUTS`・`AFTER_BATTLE`・`resolveEnemyBattle`（読むだけ・乱数の順）。「新しい攻防への入力・攻防の後の敵の状態は表に1行足す」は `config.js` の先頭の敵の種類の手順のブロック（表の行の形 `{ key, input }`・`{ after }` も）にもとから |
    | E-L300 | もとから: `enemyParts.js` の先頭（純粋な計算の一覧・何も import しない）・各関数 |
    | E-L301 | もとから: `enemySplit.js` の先頭・各関数（`minionBirths`・`minionShares`・`intentWithMinions`・`isEnemyMinionsShape`・`hasMinions`） |
    | E-L302 | もとから: `enemyRaise.js` の先頭・各関数（`TroopPoints`・`troopPointsOf`・`troopDeaths`・`raiseTroopsOf`） |
    | E-L303 | もとから: `enemyStock.js` の先頭・各関数（`carriesDefense`・`intentWithStock`・`stockSpentOf`・`stockAfterBattle`・`isEnemyStockShape`）。識別子で分岐しないことは `config.js` の先頭の溜める敵の段にもとから |
    | E-L304 | もとから: `enemySiege.js` の先頭・各関数（`hasSiege`・`createSiegeState`・`spawnSiegeEngine`・`advanceSiege`・`siegePowerOf`・`siegeEngineView`・`siegeBattleInput`・`siegeHitOf`・`siegeFireOf`・`siegeAfterBattle`・`isSiegeShape`） |
    | E-L320 | もとから: `battle.js` の先頭・`BattleInput`・`BattleEvent`・`BattleCalc`・`computeBattle`（親と子への分け方・子・亡者・兵器の入力と出来事・余った防御・持ち越す敵の溜めは `enemyBattle.js` の `AFTER_BATTLE`）。`battle.js` の先頭の責務定義は3行のまま変えていない |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | C28 | 「演出の段はどれも出来事の1つの項目をそのまま写す」 | `anim/battleSteps.js`（段を作る側）の先頭に書く案。移さず消す案もある | 守る側が演出（`js/anim/`。タスク9・10 の受け持ち）で、本タスクのファイルでない。`battleSteps.js` の先頭に「ルールの判定や計算はせず」はもとからある |
    | C34a（L98） | 「親（中くらいの絵の敵が1体）と子（うり坊の群れ。1体1ポイント）」 | 移さず消す案（絵の大きさ・群れの数え方は設定・描画側の値）。書くなら `enemyParts.js` の先頭へ | 絵の大きさ（要件4の範囲）と設定の値（`unitPoints`）が混ざる |
    | C34b（L99） | 「猪の親子は `childPercent` 50 なので、奇数なら親が1多い」 | 移さず消す案（設定の値から出る結果）。書くなら `partMaxHps` に「`childPercent` が 50 のとき奇数なら親が1多い」 | 設定を変えると古くなる。式 `子 = floor(最大 HP × childPercent / 100)`・親 = 残りは `partMaxHps` にもとからある |
    | C34c（L100） | 「局面は予告を決めるとき（…）だけ読むので、攻防で局面が変わると次のターンの予告から新しい局面の行動になる」 | 案A: 「だけ」を外した文（予告を決めるときの局面で行動が決まり、攻防で局面が変わると次のターンの予告から新しい局面の行動になる）を `enemySituationOf` か `planEnemyTurn` に書く。案B: 「だけ」を書く。案C: 消す | `enemySituationOf` を読むのは `planEnemyTurn` のほか `debugControls.js`（DEBUG の選択肢）と `scenes/rageMarkPick.js`（怒りマークの選び）にもあり、「予告を決めるときだけ」はコードと食い違う。「だけ」を除いてよいか。今は書いていない |
    | C34d（L101） | 「ふだんのターン・突進・大突進などは `default`（子 → 余りが親）、守るターン（`guard`）は防御で止まった後、親 → 余りが子」 | 移さず消す案（設定の `hitOrder` の値。`config.js` の行を読めば分かる） | 設定の値・行動名の列挙で、設定を変えると古くなる |
    | C35e（L108） | 「今の設定ではどちらか一方だけを持つ。両方持つと子の数は足し合わせになる」 | 「今の設定では〜」は移さず消す案。「両方持つと子の数は足し合わせになる」は `battle.js` の `BattleCalc` の `minions`（生まれた数と亡者の人数の合計）にもとからある | 設定の現況を含む |
    | C36e（L118） | 「剣を出さず、防御を取る 3 回・量の最大・間隔 3 のとき、ステージ 1 で溜め 18・体当たり 23、ステージ 30 で 39・73、ステージ 100 で 90・212」 | 移さず消す案（設定の値と数え方に依る例）。書くなら `stockAfterBattle` の例として | 設定を変えると古くなる数 |
    | C36e（L118。中断データ） | 「中断データは形・版を変えず、読み戻した予告の量はそのまま使う」 | `suspendData.js` の `SUSPEND_VERSION` か `FIELDS` の溜めの行に書く案（タスク7）。移さず消す案もある | 守る側が `suspendData.js`（タスク7）で本タスクのファイルでない。「版を変えない」は `config.js` の先頭の溜める敵の段（`SUSPEND_VERSION` は上げない）にもとから。読み戻した予告の量を数え直さないことは、コードの読み込みで `refreshIntent`・`stockedIntent` を呼ばない（grep）ことと合う |
    | C37a（L120） | 「侵略軍の行動は新しい行動の決まりではなく今の `steady`（毎ターン攻撃 3〜5）と敵の設定の `defense`（防御 2〜4。毎ターン）で、狙いは「守りながら、剣で壊せ」」 | 移さず消す案（敵の名前・数・設計の狙い。設定の `invaders` の行を読めば分かる）。`config.js` の `siege` の手順に「行動の決まりは要らない（どの行動の決まりの敵にも付けられる）」はもとからある | 設定の値・敵の名前の現況と、設計の狙いの文 |
    | C37i（L127） | 「兵器の HP は ステージ 1・30・100 で 15・23・44、威力の元は 20・49・137（激昂のかかる 16 ターン目以降に撃つ兵器はさらに ×1.2 以上）」 | 移さず消す案（設定の値から出る数。式は `spawnSiegeEngine` にもとからある）。書くなら `spawnSiegeEngine` の例として | 設定を変えると古くなる数。「×1.2」と「16 ターン目」は設定の `rage` の値 |

### タスク7: コメントを移す（ルール層の記録・中断データ・デバッグ）
*   **作業内容** :
    *   変更したファイルは `js/rules/` の `suspendData.js`・`bestScores.js`・`debugLineup.js`・`debugRules.js`・`debugIntents.js`・`debugControls.js`・`debugRuleItems.js` の7つ（コメントの行の追加だけ。`git diff` は追加 19 行・削除 0 行。実行される行・空行は変えていない。`git diff --numstat -- js/` は bestScores 1・debugControls 4・debugIntents 1・debugLineup 1・debugRuleItems 1・debugRules 1・suspendData 10）。`gameStats.js`・`battleRecord.js`・`score.js` は変えていない（すべてもとから）。
    *   `suspendData.js` の先頭の責務定義の直後（空行なし）に手順のブロック「足すときに書き足す所（中断データの項目）」を置いた（C54）。
    *   構文チェック: 対象10ファイルすべてに `node --input-type=module --check < js/rules/<ファイル>` を実行し、すべて成功。
    *   diff 監査の指摘の修正（`debugRules.js`・`suspendData.js`・`debugRuleItems.js` のタスク7で足したコメントの行と本欄・5章だけ）: (1) `createDebugRules` は「写しの値は、このファイルの操作でだけ変える。」の1文だけにした。(2) `suspendData.js` の先頭の「（1つだけ。上書きで保存する）」を消した。(3) `RuleItem` の「効く時期の意味」は括弧の中身のある5つだけにした。(4) 手順のブロックは表の名前にファイルのパスを付け、「`load` は値を写して使う」の句を外した。(5) `SUSPEND_VERSION` は「並びそのものは持たず、`seed`・ステージの番号・今の敵から続く」だけにした。(6) `SuspendData` は「激昂の倍率は持たない（予告の `amount`・`baseAmount` は保存した値のまま）」の形に縮めた。(7) C51 の行・5章を直した。構文チェックは3ファイルとも成功。`git diff --numstat -- js/` は追加の合計 19 行・削除 0 行のまま。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | C29 | もとから: `gameStats.js` の `GameStats`・`createGameStats`・`tallyBattle`・`addDefeat`・`COUNT_FIELDS`、`Game.js` の `gameStats`（深い写し） |
    | C30a | もとから: `score.js` の先頭・`SCORE_RULES`・`scoreItemIds`・`scoreDefeat`・`DefeatScore`、`Game.js` の `resolveBattle`（攻防の中で足す・3択の保存より前・乱数は呼ばない・負けた敵の分は入らない） |
    | C30c | もとから: `score.js` の `ScoreBreakdown`・`scoreDefeat`（0 点も内訳に入る・出さないのは画面の側）、`gameStats.js` の `addDefeat`（点が 0 でなければ回数を 1 足す） |
    | C31a | もとから: `battleRecord.js` の先頭・`BattleRecord`・`CASTLE_DAMAGE_EVENTS`・`recordBattle`・`recordRelease`、`Game.js` の `battleRecord`（`spawnEnemy` で新しくなる・足す所）、`suspendData.js` の `FIELDS`・`SuspendData` の `battleRecord` |
    | C33c | 書き足した: `debugRules.js` の `createDebugRules`（写しの値はこのファイルの操作でだけ変える）。もとから: 保存しない（`js/main.js`）・ふつうのゲームはいつも `RULES`（`js/scenes/BoardScene.js`・`js/rules/Game.js`）。もとから: 同ファイルの先頭（デバッグのゲームが使う写し・写しを使うゲームだけに効く）・`copyPlain`（凍結しない）。`js/main.js` の `createDebugBoard` が最初のゲームで1回だけ作る点は T15 の受け持ち（守る側） |
    | C47b | 書き足した: `bestScores.js` の `updateBestScores`（保存された日付が今日と違えば今日のベストは 0 とみなす）。もとから: 同ファイルの先頭（日付の取得・保存をしない）・`readBestScores`（壊れた値はベストなし）・`BestScores`（`date` はゲームの種）・`updateBestScores`（NEW の判定・同じ点は更新しない・日付はそのゲームの日付で書き換える） |
    | C48 | 書き足した: `suspendData.js` の先頭（「再開」から続けるためのデータ）。もとから: `js/scenes/suspendStore.js`（1つだけ・上書き） |
    | C49a | 書き足した: `suspendData.js` の `toSuspendData`（ターンの始まりは予告などの抽選が決まった後・3択の段階は敵を倒した後）。もとから: 同関数・`SuspendData` の `stage`（操作の前・段階の名前） |
    | C50b | 書き足した: `suspendData.js` の `SUSPEND_VERSION`（並びそのものは持たず、`seed`・ステージの番号・今の敵から続く）。もとから: 同定数（版番号はここ1か所）。「抽選・袋を入れる前の途中のゲームは…」は経緯として書かない（消すだけ） |
    | C50c | もとから: `suspendData.js` の `FIELDS`・`SuspendField`（保存・確かめ・戻しの1行・共有しない写し）・`SuspendData` の各 `@property`（全項目と意味。`parts`・`minions`・`defenseStock`・`siege` を持つ敵・持たない敵の値）・`FIELDS` の各行の `check`（各ファイルの `isEliteState`・`isEnemyPartsShape`・`isEnemyMinionsShape`・`isEnemyStockShape`・`isSiegeShape`・`isColumnMarkShape`・`isGameStats`・`isBattleRecord` を呼ぶ。細部は各ファイルの関数にある）・`isIntentShape`（予告の各項目の確かめ）、`upgrades.js` の先頭（強化で変わる値は状態から求める）。`battleRecord` が `stats` と `upgrades` の間にあることは `FIELDS` の並びそのもの（コードで読み取れる）なので書いていない |
    | C51 | 書き足した: `suspendData.js` の `SuspendData`（再開した3択は入りから始める・激昂の倍率は持たない・予告の `amount`・`baseAmount` は保存した値のまま）。もとから: 同型の「保存しないもの: `outcome`・`config`・画面の状態」。「予告の量は保存した値のまま」はタスク6の欄の「C36e（L118。中断データ）」の「読み戻した予告の量はそのまま使う」と同じ事実で、C51 の行として書いた（タスク16で C36e（中断データ）を確かめるときに合わせて見る） |
    | C52 | 書き足した: `suspendData.js` の `FIELDS` の `enemy` の行（決まりの状態の確かめは `isBehaviorState`。種類で分岐する if を書かない）。もとから: `toSuspendData`・`readSuspendData`（例外を投げない）・`restoreGame`（乱数の状態も保存したものに戻る）、`enemyBehaviors.js` の `isBehaviorState` |
    | C53a | もとから: `suspendData.js` の `readSuspendData`（版番号・形・`actionsLeft <= actionsMax`・段階の整合・手札の長さ・全部の札の組を順に見る。敵の数値などは設定と比べない）・`isStageConsistent`・`isHandConsistent`（`handSizeOf` と比べる。設定の `handSize` とは比べない）・`hasAllCards`。「`readSuspendData` が `null` を返したとき `loadSuspend` が保存から消す・`?debug` では消さない・負けの結果で消す・敵を倒したときは消さない・「はじめる」は確かめない」は `suspendStore.js`・`BattleShowScene.js`・`BoardScene.js`（T14）の受け持ち |
    | C54 | 書き足した: `suspendData.js` の先頭の手順のブロック「足すときに書き足す所（中断データの項目）」。`FIELDS` の説明（「状態が増えたらここへ1行足し、`SUSPEND_VERSION` を上げる」）と一部重なる（既存の文は変えない方針なので、ブロックは `check` の決まりを足す形にした（`load` の決まりは `SuspendField` の `@property load` にもとから）。5章の記載を参照） |
    | D5b | 書き足した: `debugControls.js` の `setTroopGauge`（今の値のままにしたときは何も変わらず精鋭も消えない）。もとから: 同関数（段取り中・0 以上の整数・精鋭がなくなる・`clearEliteOf`）。「0〜99 は目安・超えた値はつまみが端」は `debugTab.js` の `TROOP_SLIDER`（T15） |
    | D5c | 書き足した: `debugLineup.js` の `stageLineupRow`（今のステージの行も並びの上の袋の位置を出す・敵を切り替えても変わらない）。もとから: 同ファイルの先頭・`LineupRow`（1行の項目・袋の位置は 1 から・並びの上の位置）・`stageLineupRow`（今のステージは今の敵）。20 行・1行の高さ・下がる量・行の文字は `debugTab.js`（T15）・`debugText.js`・`debugLayout.js`（T13）。「試遊で決め直す値」は予定として書かない（消すだけ） |
    | D5d | 書き足した: `debugIntents.js` の `INTENT_TABLE` の `confuse` の行のコメント（「混乱＋…」の予告に印の列が付く・「攻撃と防御」は印を外す）。もとから: 同表の `confuse`（間隔を引き直す・今の決まりの状態を残す）・`hoard`（行動の指定ごとの状態）・`brood`（局面ごとにできる行動）、`debugControls.js` の `intentChoiceIdsOf`（猪の親子は今の局面でできる行動だけ）・`intentChoiceSlotCount`（枠は局面ごとの最大）。ゴーレムの体当たりの威力が今の溜めで決まることは `enemyStock.js` の `stockAfterBattle` にもとから。行動の名前・どの敵がどの行動を持つかはコードの表の値 |
    | D5f | 書き足した: `debugControls.js` の `clearEnemyStock`（体当たりの攻撃の分は残る）。もとから: `setEnemyHp`・`zeroEnemyPart`・`zeroEnemyChild`・`zeroEnemyParent`（予告の決め直し）・`addEnemyMinions`・`clearEnemyMinions`・`setEnemyStock`・`addEnemyStock`・`clearEnemyStock`・`spawnEnemySiege`・`fireEnemySiegeNow`・`setEnemySiegeHpToOne`（効く条件・何もしない条件・乱数・触らないもの）。`zeroPart` は `enemyParts.js`（T6）にもとから。「ボタンはどの敵でも出る」は `debugTab.js`（T15） |
    | D5g | 書き足した: `debugControls.js` の `addUpgrade`（精鋭の確率・能力は次に放つときから効く・城の最大 HP は取ったときにすぐ最大 HP も今の HP も増える）。もとから: `addUpgrade`・`clearAllUpgrades`（手札は設定の枠・捨て札・「この戦闘の間」の足し分は 0・今のターンの行動の数は変えない）・`openUpgradeChoice`（選ぶと今の段取りへ戻る・ステージは進まない）、`upgradeEffects.js` の `elitePower`（DEBUG の「取る」は確率を取らなくても取れる）、`upgrades.js` の `fixedUpgradeValue`（T3）。「窓を閉じ次の更新で積む」は `debugTab.js`（T15）。「26 個」「1列」は値・配置（`UPGRADE_COLS`。T13） |
    | D5i | 書き足した: `debugRuleItems.js` の `RuleItem`（効く時期 `timing` のうち 'nextCharge'・'nextFortify'・'nextTackle'・'nextStage'・'nextSiege' の括弧の中身だけ）。もとから: `debugRules.js` の先頭・`applyNow`（すぐ効く値・親と子の `fitPartsToMax`・今の HP は超えるときだけ下げる・激昂は数え直す）・`ruleGroups`（並び）・`ruleTiming`（`'onAppear'`）・`setRuleValue`（最小 ≤ 最大・刻み）・`resetRuleValues`、`debugRuleItems.js` の `RuleItem` の `unit`・`rangeItems`・`BEHAVIOR_ITEMS` の `confuse`・`hoard` のコメント（スライダーに出さない値）。個数（110）は書かない（値）。値の種類と範囲・文字・時期の文字は `debugRuleSliders.js`（T15）・`debugText.js`（T13） |
    | D5k | もとから: `debugControls.js` の `setBattleTurn`（段取り中・数え直す・乱数は呼ばない・元の番号に戻すと元の量）と `switchEnemy`（戦闘のターンの番号は 1 に戻す）。表示と曲が合う点は `boardDebug.js`（T15） |
    | D5l | 書き足した: `debugControls.js` の `switchEnemy`（加算は今のステージの分・倒すと次のステージのふつうの敵）。もとから: `moveStage`（そのステージのふつうの敵・HP 満タン・決まりの状態は初期値・予告を決め直す・戦闘のターンは 1）・`switchEnemy`（種類だけ・段取り中だけ・触らないもの）、`Game.js` の `spawnEnemy`。「戦闘の記録は触らない」は食い違いのため要件3へ（下の表）。`releaseShow.isBusy()`・`enterSwitchedEnemy` は T15・T14 |
    | E-L265 | もとから: `debugRuleItems.js` の先頭・`RuleItem`・`item`・`rangeItems`・`BEHAVIOR_ITEMS`・`defenseItems`・`siegeItems`・`splitItems`・`stageStarItems`・`rageItems`・`buildItems`・`RULE_ITEMS`・`ruleItemById` |
    | E-L266 | もとから: `debugRules.js` の先頭・各関数（`createDebugRules`・`ruleGroups`・`ruleItemInfo`・`ruleValue`・`ruleTiming`・`setRuleValue`・`resetRuleValues`） |
    | E-L269 | 書き足した/もとから: `suspendData.js`（C48〜C54 の行のとおり）。「版 11 のデータは捨てられる」「このとき版を 10 に上げた」「版 11・12 で足した」は経緯として書かない（`SUSPEND_VERSION` の既存の履歴の行は変えていない） |
    | E-L281 | もとから: `gameStats.js` の先頭・各関数（`createGameStats`・`tallyBattle`・`addRelease`・`addDefeat`・`isGameStats`） |
    | E-L282 | もとから: `battleRecord.js` の先頭・各関数（`createBattleRecord`・`longestSegmentOf`・`recordRelease`・`recordBattle`・`isBattleRecord`） |
    | E-L283 | もとから: `score.js` の先頭・各関数・型 |
    | E-L284 | もとから: `bestScores.js` の先頭・各関数・型（C47b の行のとおり1行足した） |
    | E-L309 | もとから: `debugLineup.js` の先頭・`LineupRow`・`stageLineupRow` |
    | E-L317 | もとから: `debugIntents.js` の先頭・`INTENT_TABLE`・各関数。末尾の「新しい決まりを足すときの DEBUG の指定はこの表の1行」は `enemyBehaviors.js` の先頭の手順のブロック（T5）にもとから |
    | E-L318 | もとから: `debugControls.js` の先頭の責務定義（DEBUG タブから呼ばれる）・各関数。「`boardDebug.js` 経由でだけ呼ばれる」は呼ぶ側（`boardDebug.js`。T15）の決まりで、本ファイルには書かない（`config.js` と `boardDebug.js` だけが `debugControls.js` を参照している） |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | D5l（L220） | 「操作は段取りの間だけ効き、行動の回数・通しのフェーズの番号・山札・列・手札・金貨のゲージ・結果の記録・戦闘の記録は触らない」（ステージを移す・敵の切り替えの共通の文） | 戦闘の記録を除いた文（山札・列・手札・ゲージ・結果の記録は触らない。戦闘の記録は `spawnEnemy` で新しくなる）を `moveStage`・`switchEnemy` に書く案。または消す案 | コードと食い違う。`Game.js` の `spawnEnemy` が戦闘の記録（`battleRecord`）を新しくするので、`moveStage`・`switchEnemy` を呼ぶと戦闘の記録は触られる。今の `moveStage`・`switchEnemy` のコメントは「結果の集計は触らない」（結果の記録 `stats` のこと）だけで、戦闘の記録は書いていない |

### タスク8: コメントを移す（演出の盤面・放つ・合図・待機・3択・倒したときの内訳）
*   **作業内容** :
    *   振り分けの表の `T8` の行を、対象24ファイルの先頭の責務定義・ドキュメントコメントと突き合わせた。`.js` の差分は7ファイルのコメント行の追加のみ（`git diff --stat -- js/`: 7 files, 7 insertions(+), 2 deletions(-)。2 deletions は既存の1行の末尾へ文を付け足した行 = `enemyEntrance.js` の `enemyEntranceOffset` の1行目・`siegeArrival.js` の `SiegeArrival` の1行コメント）。空行は足していない。
    *   書き足した所: `enemyEntrance.js`（`enemyEntranceOffset`）・`planningMotion.js`（`buildPlanningMotion`）・`campTroops.js`（`appear`）・`siegeArrival.js`（`SiegeArrival`）・`troopBreath.js`（先頭）・`enemyIdle.js`（`EnemyIdle.update`）・`releaseShow.js`（`start`）。ほかの17ファイルは変えていない（もとから）。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | B30v（現れる動き） | もとから: `siegeArrival.js` の先頭・`SiegeArrival`・`look`（上から落ちて現れる・フェーズの始まりを出していない間は見えない）。描く順は T12 |
    | B31c | もとから: `rageMarkPulse.js`（`RAGE_MARK_PULSE`・`rageMarkScale`）、`enemyIdle.js` の先頭・`EnemyIdleLook.markScale`（段取りの間は自分の時計から求める）。攻防の演出の間の時計（ヒットストップで止まる）は `battleDirector.js` の `markScale`（T9） |
    | C37f（`siegeArrival.js`） | 書き足した: `siegeArrival.js` の `SiegeArrival`（`BoardScene` が持つ）。もとから: 同ファイルの先頭・`look`。`siegeShow.js` 側は T10 |
    | C39f（`markCallShow.js`） | もとから: `markCallShow.js` の先頭・`MarkCallShow`・`look`（時間は `ANIM_TIMING`）、`animConfig.js` の `markCall*` |
    | C40q（`campTroops.js`） | 書き足した: `campTroops.js` の `appear`（濃くなる時間は `autoTroopAppearMs`）。もとから: `appear` の「印を付ける」・`autoCounts`・`releaseShow.js` の `landAuto`（人数の表示を現れる時間で数え上げる）、名簿の印 `auto` は `troopRoster.js`・`troopSwarm.js`（T9）、薄いオレンジは `troopView.js`（T11）。ルール側は T3 |
    | D7d | もとから: `bannerConfig.js` の `BANNER_ANIM`・`enemyEntrance.js` の `EnemyEntranceLook`・`bannerShow.js`（先頭・`enemyOffset`・`isWaitingTap`・`isBattleCallOver`）。段階・タップ無視・曲は `boardFlow.js`（T14）、見た目は `bannerView.js`（T11） |
    | D7e | 書き足した: `campTroops.js` の `appear`（濃くなる時間 `autoTroopAppearMs`）。もとから: `releaseShow.js` の `landAuto`・`view` の `held`（まだ現れていない自動兵士の量を表示値から引く）。「TURN の表示と同時」は呼ぶ側（`BoardScene.js`。T14） |
    | D7f | もとから: `siegeArrival.js` の先頭・`SiegeArrival`・`look`。「兵器が現れるまで（フェーズの始まりを出すまで）は、兵器のゲージ・札を出さない」はどのコメントにもない（ゲージを隠すのは `boardView.js:91`。T11）。発注者に確かめる箇所に挙げた |
    | D8b | もとから: `orbTrack.js` の先頭・各型・`flyPoint`、`animConfig.js` の `orb*`、`releaseShow.js` の先頭・`addArrival`（人数 + 上振れまで・後ろの `elites` 体は精鋭）、`campTroops.js` の `land`（`elites`・`points`）。足す量の式は `release.js`（T2）・式の文字は要件4。兵が1体ずつずれて家へ跳ぶのは `troopRoster.js` の `landTroops`（T9）。精鋭の青い兵は `config.js` の先頭・`troopView.js`（T11）にもとから |
    | D8c | もとから: `releaseShow.js` の `ReleaseLook.gaugeValues`（まだ数えていない分のあるゲージだけの表示値）・`view` の `held`・`addArrival`（金貨は `coinCountMs` で数え上げる）。資料の「着いていない」とコードの「まだ数えていない」の食い違いは発注者に確かめる箇所に挙げた |
    | D8d | もとから: `allSuitsTrack.js` の先頭・`createAllSuitsTrack`（基準の時刻）・各型、`animConfig.js` の `allSuits*`、`releaseShow.js` の `start`・`addArrival`（区切りの玉と共用）・`isBusy`。「全部着くまで準備終了は出ない」はもとから: `BoardScene.js` の `update`・`releaseShow.js` の `isBusy` |
    | D8g | 書き足した: `troopBreath.js` の先頭（群れの兵は名簿の `goblin`・`enemyGuard`・`enemy`）。もとから: `troopBreath.js` の `KIND_PHASE`・`breathScale`、`enemyIdle.js` の先頭・`sampleFigurePose`・`update`。「絵は足元を軸に」はもとから: `enemyView.js`（L113） |
    | D8i | 書き足した: `planningMotion.js` の `buildPlanningMotion`（束を移すときは移す元の列も同じ時刻から・攻防の演出中の燃える札では詰め直しは起きない）。もとから: 同関数・`release` の行のコメント・`deckFlipDelayMs` の行のコメント、`columnSettle.js`・`deckFlip.js`・`animConfig.js` |
    | D11b（`defeatTally.js`） | もとから: `defeatTally.js` の先頭・`DefeatTallyLook`・`isComplete`・`look`、`defeatTallyConfig.js`。「`BattleShowScene` が速さの倍率を掛けた時間を渡す・出そろう前のタップは何もしない」は呼ぶ側（T14） |
    | D11c | もとから: `upgradeChoiceShow.js` の先頭・`isSettled`・`choose`・`isDone`・`look`、`upgradeChoiceConfig.js` の `UpgradeChoiceAnim`（演出の速さの設定には合わせない一定の長さ）。`chooseUpgrade`・BGM・保存は `UpgradeChoiceScene.js`（T14） |
    | E-L324 | もとから: `animConfig.js` の先頭・`AnimTiming` |
    | E-L325 | もとから: `easing.js` の先頭・各関数 |
    | E-L326 | もとから: `bannerConfig.js` の先頭・`BannerAnim` |
    | E-L327 | もとから: `bannerShow.js` の先頭・`sampleBannerLook`・`BannerShow` |
    | E-L328 | 書き足した: `enemyEntrance.js` の `enemyEntranceOffset`（式はここだけ）。もとから: 先頭・`EnemyEntranceLook` |
    | E-L329 | もとから: `cardTween.js` の先頭・各型・各関数 |
    | E-L330 | もとから: `deckFlip.js` の先頭・各型・各関数 |
    | E-L331 | もとから: `gaugeCount.js` の先頭・各型・各関数（書き足しなし。資料の「`releaseShow.js` から使う」はコードの使われ方と合わないので発注者に確かめる箇所に挙げた） |
    | E-L332 | もとから: `columnSettle.js` の先頭・`buildColumnSettle`（詰めが変わらなければ null）・`sampleColumnSettle` |
    | E-L333 | もとから: `planningMotion.js` の先頭・`BoardSnapshot`・`buildPlanningMotion`。D8i の行のとおり1行足した |
    | E-L334 | もとから: `boardAnimator.js` の先頭・`BoardAnimView`（`columnYs`）・`start`・`view` |
    | E-L335 | もとから: `orbTrack.js` の先頭（時刻の式はここだけ）・`flyPoint` |
    | E-L336 | もとから: `allSuitsTrack.js` の先頭・`createAllSuitsTrack` |
    | E-L337 | 書き足した: `campTroops.js` の `appear`。もとから: 先頭・`land`・`setCount`・`autoCounts`・`eliteUnits` |
    | E-L338 | 書き足した: `releaseShow.js` の `start`（結果の `elites` を玉ごとに `addArrival` へ渡す）。もとから: 先頭・`addArrival`・`landAuto`・`waitingElites`・`setCampCount`・`waitingAutoCounts` |
    | E-L339 | もとから: `markCallShow.js` の先頭・`MarkCallShow`・`look` |
    | E-L350 | 書き足した: `siegeArrival.js` の `SiegeArrival`（C37f の行のとおり）。もとから: 先頭・`start`・`update`・`look` |
    | E-L371 | もとから: `upgradeChoiceConfig.js` の先頭・`UpgradeChoiceAnim`。「試遊で決め直す値」は既存の文のまま（変えていない） |
    | E-L372 | もとから: `upgradeChoiceShow.js` の先頭・各メソッド |
    | E-L373 | 書き足した: `troopBreath.js` の先頭（D8g の行のとおり）。もとから: `KIND_PHASE`・`breathScale` |
    | E-L374 | 書き足した: `enemyIdle.js` の `update`（群れの伸び縮みは `enemyHasHorde` で決める）。もとから: 先頭・`EnemyIdleLook`・`sampleFigurePose`・`update` の `count` |
    | E-L375 | もとから: `rageMarkPulse.js` の先頭・`RAGE_MARK_PULSE`・`rageMarkScale` |
    | E-L376 | もとから: `defeatTallyConfig.js` の先頭・`DefeatTallyAnim` |
    | E-L377 | もとから: `defeatTally.js` の先頭・`DefeatTallyLook`・`update`・`isComplete`・`look`。時計の渡し方は D11b の行のとおり呼ぶ側（T14） |

    **発注者に確かめる箇所**

    1. D7f: 資料の「兵器が現れるまで（フェーズの始まりを出すまで）は、兵器のゲージ・札を出さない」は、どのコメントにもない。ゲージを隠しているのは `js/view/boardView.js:91`（T11 のファイル）。移し先の案は `boardView.js` の `topGaugeValues` のコメント（`siegeArrival.js` は守る側ではない）。
    2. E-L331: 資料の「`gaugeCount.js` は区切りごとのまだ数えていない分を求めるのに使う（`releaseShow.js` から）」はコードと合わない（`releaseShow.js` は自動兵士・上振れの数え上げにも使う）。コメントには移さなかった。
    3. D8c: 資料の「ゲージの表示値は『ルール層のゲージの値 − まだ着いていない分』」の「着いていない」は、コードの `ReleaseLook.gaugeValues`（「まだ数えていない分のあるゲージだけの表示値」）の「まだ数えていない」と言い方が食い違う。コメントには移さなかった。

    **構文チェック**: `node --input-type=module --check < <ファイル>` を変更した7ファイル（`enemyEntrance.js`・`planningMotion.js`・`campTroops.js`・`siegeArrival.js`・`troopBreath.js`・`enemyIdle.js`・`releaseShow.js`）と、修正で触った `gaugeCount.js` で実行し、すべてエラーなし。

    **修正（diff 監査の指摘）**: D7f・D8c・E-L331・C40q・D7e・E-L337・E-L338・D8d・D8g の行と上の確かめる箇所を実差分に合わせた。`campTroops.js` の `appear` は1行に削り、`gaugeCount.js` の先頭と `releaseShow.js` の `view` の足した行は消し、`releaseShow.js` の `start` に E-L338 の1行を足した。

### タスク9: コメントを移す（演出の攻防のうち、兵の名簿・消し合い・時間割）
*   **作業内容** :
    *   変更したファイルは `js/anim/troopRoster.js`・`battleCues.js`・`battleDirector.js`・`battleTimeline.js` の4つ（コメントの行の追加と、既存の文の末尾への付け足しだけ。空行は足していない。実行される行は変えていない）。`troopMotion.js`・`troopCounter.js`・`pointMatch.js`・`impactLog.js`・`troopJitter.js`・`troopSwarm.js`・`hpTrack.js`・`popTrack.js` は、突き合わせの結果すべてもとから書いてあったので変えていない。`enemyShows.js`・`battleAnimConfig.js` は変えていない。`battleTimeline.js` の先頭の「きっかけの時刻の式はここだけ」の文言は変えていない。
    *   構文チェック: `node --input-type=module --check < <ファイル>` を変更した4ファイルで実行し、すべてエラーなし。`git diff`（`js/`）は 4 ファイル・追加 10 行・削除 4 行（削除4行は既存の文の末尾へ付け足した行の書き換え）。
    *   修正: D10m・D10o の「発注者に確かめる箇所」の行を消し、D10m・D10o・D10b の結果と5章のタスク9の記載を直した（`.js` は変えていない）。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | B30e | もとから: `troopRoster.js` の `contactY`・`chargeTo`・`chargePoints`・`enterCastle`（陣地での高さの割合のまま `contactTop`〜`contactBottom` へ縮める）。`CONTACT_HALF_H` の値は `layout.js`（要件4）。相手と組になって当たるときの y は書き足した: `chargePairs`（「行き先の y は相手の y」） |
    | B31c（`battleDirector.js`） | もとから: `battleDirector.js` の `BattleLook.markScale`（演出の時計から求める。ヒットストップの間は止まる） |
    | C35d（`troopJitter.js`） | もとから: `troopJitter.js` の `KIND_PHASES`（`minion` の値・表にない種類にはずれを入れない） |
    | C35h | もとから: `troopRoster.js` の `chargePoints`（`keep`）・`rosterEndTimes`、`troopMotion.js` の `touchTroopPoints`。精鋭の上振れ「+◯」が当たりの間も下がらない理由は書き足した: `rosterEndTimes`（D12f の行と同じ文）。`ENEMY_SHOWS` の列 `swordsReturn` は要件4 |
    | C36f（`battleDirector.js`） | もとから: `battleDirector.js` の `BattleLook.shieldCount`（剣が当たった時刻ごとに 1 ずつ減る・シールドを張らない体は 0） |
    | C40q（`troopRoster.js`） | もとから: `troopRoster.js` の `markAutoTroops`・`spawnTroops` の `auto`、`troopMotion.js` の `TroopUnit.auto`（見た目だけの印。動き・時刻・結果は変えない） |
    | D10a（`battleTimeline.js`） | もとから: `battleTimeline.js` の `buildBattleTimeline`（`waiting`・`waitingAuto`・`waitingElites`・家の番号は 0 から・時刻 0 から置く）・`addForm`（`form` の段は敵の守りが現れる段） |
    | D10b | もとから: `troopMotion.js` の先頭・`KNOCK_DIRS`・`TroopKind`・`sampleTroop`・`troopHitEnd`、`troopRoster.js` の `enterCastle`・`finishTroops`・`marchSquad`・`clashPairs`。段の中だけに描く: もとから `battleShowView.js` の先頭（T12 のファイル） |
    | D10c | もとから: `troopCounter.js` の先頭・`TroopCounter`・`sampleTroopCounts`・`sampleTroopExtras` |
    | D10d | もとから: `troopRoster.js` の `TroopRoster`（攻防の始めに1回作る）、`troopMotion.js` の `TroopUnit`・`sampleTroop`、`troopSwarm.js` の `sample` |
    | D10e（音を除く） | もとから: `troopJitter.js`・`troopRoster.js` の `chargeDelay`・`CHARGE_PACES`（`hitStaggerMs`・`hitStaggerMaxMs`）、`battleTimeline.js` の `dropEnemyHpByHits` |
    | D10h（T9 の分） | 書き足した: なし。もとから: `troopMotion.js` の `spendTroopPoints`（体は1体目の当たりで傷つき、ポイントを使い切ると落ちる）、`troopRoster.js` の `finishTroops`（守りの余りは右へ帰る）、`impactLog.js` の `ImpactLog.amount`・`recordEnemyHit`（「-N」は HP が減る量・1つの当たりで1回）。`pointMatch.js` のオーガの例は要件3へ（下の表） |
    | D10m（`battleCues.js`） | 書き足した: `battleCues.js` の `buildBattleCues`（狼の群れ・駆け寄る敵・ブレスの撃つ瞬間）。ブレスの時刻はコードで確かめた（`enemyShows.js` の `breath: 'flames'`・`flames` は口から出る炎・`battleSteps.js` が最初に `enemyMarch` を積み・`ENEMY_ATTACK_STEP_TYPES` が `enemyMarch` を含む）。もとから: `ENEMY_ATTACK_STEP_TYPES`・`buildBattleCues`（敵の攻撃の最初の段の始め）。鳴らさないものは `soundCues.js`（T14） |
    | D10o | もとから: `popTrack.js` の先頭、`battleTimeline.js` の `addEnemyHeal`（HP の表示が増えて量が浮き出る段）、`battleShowView.js` の `drawEnemyHealPop`（L81・緑の量）、`battle.js`（L23・L141-143 の出来事の順）。「城の被害の後」「緑」ともコードにもとからある |
    | D12b（T9 の分） | 書き足した: `troopRoster.js` の `sortRanked`（使われるのは前からなので、精鋭はふつうの兵が全員使われた後になる）。もとから: `sortRanked`・`TroopRoster.ranked`・`markEliteTroops`・`battleTimeline.js` の `buildBattleTimeline`（`waitingElites`・合わなければ Error）。「`battle.js` はポイントを知らない」は C25 と重複（消すだけ）。`BattleSnapshot.elites` は T10 |
    | D12c | 書き足した: `troopRoster.js` の `clashPairs`（組ごとに減らすと最初の組で終わり方が決まり、2つ目で Error になる）。もとから: `clashPairs`（最後の組の切り方・同じ兵の組は同じ時刻で合計を1回で減らす・敵の側は組ごと）、`pointMatch.js` の `matchPoints` |
    | D12d（T9 の分） | 書き足した: `troopRoster.js` の `chargePoints`（精鋭はシールド・敵の守り → 敵の順に使う・境目の精鋭）。もとから: `chargePairs`・`chargePoints`（`spendFromFront`・`targetX` の関数は前の兵までに使ったポイントの合計を受ける）・`TroopHit`・`EnemyStrike`・`TroopRoster.strikes`、`impactLog.js` の `recordEnemyHit`（`strikes` から当たりごとに「-N」を1つにまとめる）、`battleTimeline.js` の `dropEnemyHpByHits`。`enemyBody.js` は T10 |
    | D12e（T9 の分） | もとから: `troopRoster.js` の `spendFront`（打撃は前からポイントを使う・動かさない）・`enterCastle`（入る兵の残りのポイントと時刻を返す）、`battleTimeline.js` の `addHeal`（入る兵のポイントの累積が量に着いた時刻まで HP が増える）・`addStrikeBlock`。`strikeTroops`・ヒットマークの位置・盾の精鋭は `enemyAttacks.js`（T10） |
    | D12f | もとから: `troopCounter.js`・`troopRoster.js` の `rosterPointDrops`・`rosterEndTimes`、`troopMotion.js` の `touchTroopPoints`（`woundHits` に入れ `woundAt` は変えない）。`rosterEndTimes` の理由は書き足した（C35h の行と同じ） |
    | D13i | 書き足した: `battleDirector.js` の `BattleDirector`（見た目・HP・音のきっかけは演出の時計で答える・時間割の時刻は変えない）。もとから: `wall`・`clock`・`isKnockedOut`・`cuesInLastUpdate`・`update`。`BattleShowScene` の時計の渡し方は T14 |
    | E-L340 | もとから: `popTrack.js` の先頭・`PopTrack`・`samplePopTrack` |
    | E-L341 | もとから: `battleCues.js` の先頭・`BattleCue`・`buildBattleCues`・`knockoutTime`。撃つ瞬間のきっかけは D10m の行のとおり書き足した |
    | E-L355 | もとから: `troopJitter.js` の先頭・`KIND_PHASES`・`startJitter`・`durationScale`（「試遊で決め直す値」は予定として書かない） |
    | E-L356 | もとから: `troopMotion.js` の先頭・各型・`KNOCK_DIRS`・`sampleTroop`・`troopHitEnd`・`touchTroopPoints`・`vanishTroopEnd` |
    | E-L357 | 書き足した: `troopRoster.js` の `sortRanked`（D12b）・`enterTroops`（動きの長さのばらつきは入れない）・`chargePairs`（行き先の y は相手の y）・`clashPairs`・`chargePoints`・`rosterEndTimes`。もとから: 先頭・`spawnTroops`・`markEliteTroops`・`markAutoTroops`・`removeTroops`・`landTroops`・`clearEliteTroops`・`placeTroops`・`popTroops`・`spendFront`・`marchSquad`・`chargeTo`・`enterCastle`・`exitTroops`・`finishTroops`・`rosterPointDrops`・`CAMP_OF`・`staggerDelay`・`launchDelays`・`fallOutOf`。`frontTroopX` の「絵の敵の駆け寄りの行き先に使う」は `figureDash.js` の `DASH_TARGETS` にもとから（T10 のファイル）なので `frontTroopX` には書いていない |
    | E-L358 | もとから: `troopSwarm.js` の先頭・`TroopSwarmLook`・`sample`・`applyChargePose`・`breathe` |
    | E-L359 | もとから: `troopCounter.js` の先頭・`TroopCounter`・`createTroopCounter`・`countUpTo`・`sampleTroopCounts`・`sampleTroopExtras` |
    | E-L361 | もとから: `hpTrack.js` の先頭・`sampleHp` |
    | E-L362 | 書き足した: `battleTimeline.js` の `addEnemyHit`（当たる先 `step.part` を敵の体へ渡す・親の絵が倒れる時刻は `isEnemyFigureDown`）・`buildBattleTimeline`（敵の体に親と子の HP を渡す）。もとから: 先頭・`BattleTimeline`・各 `add*`・`STEP_BUILDERS`・`buildBattleTimeline`（待っていた兵・子・亡者・攻城兵器の呼び出しと演出の終わり）。C37g（式のずれ）は T10 |
    | E-L363 | もとから: `battleDirector.js` の先頭・`BattleLook`・`constructor`・`sampleLooks`・`cuesInLastUpdate`・`isKnockedOut`・`view`・`HORDE_BODY_KIND` |
    | E-L364 | もとから: `pointMatch.js` の先頭・`matchPoints`・`spendFromFront` |
    | E-L365 | もとから: `impactLog.js` の先頭・`IMPACT_KINDS`・`ImpactLog`・`IMPACT_RULES` の各記録の関数・`recordStepImpacts` |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | D10h（T9 の分。L227） | 「ポイントで消し合い（`pointMatch.js`。1体のポイントが 1 ならこれまでと同じ1対1。オーガ（2ポイント）なら、攻撃のオーガ1体と盾の兵2体・守りのオーガ1体と剣の兵2体・群れのオーガ1体に剣の兵2体）」 | `pointMatch.js` の先頭に例を書く案（「1体のポイントが 2 の体なら、体1体と相手2体が組になる」の形）。書かず消す案もある | 例の「オーガ（2ポイント）」は敵の名前と設定の値（`unitPoints`）なので、扱いをそろえて書いていない。「全部 1 ポイントなら1対1」は `pointMatch.js` にもとからある |

### タスク10: コメントを移す（演出の攻防のうち、敵の体・攻撃・子・亡者・兵器・エフェクト）
*   **作業内容** :
    *   変更したファイルは `js/anim/battleSteps.js`・`dashSteps.js`・`raiseShow.js` の3つ（コメントの行の追加と、既存の行の末尾への付け足しだけ。空行は足していない。実行される行は変えていない）。`minionShow.js`・`impactFx.js`・`enemyBody.js`・`enemyAttacks.js`・`figureDash.js`・`figureDent.js`・`siegeShow.js`・`burnTrack.js`・`hitMarks.js`・`hitStop.js`・`chargeShow.js`・`stageFx.js`・`battleFx.js` は、書き足すものがなく変えていない（`enemyShows.js`・`battleAnimConfig.js` も変えていない）。
    *   構文チェック: `node --input-type=module --check < <ファイル>` を変更した3ファイル（と、修正で戻した `minionShow.js`・`impactFx.js`）で実行し、すべてエラーなし。`git diff --stat -- js/` は 3 ファイル・追加 6 行・削除 2 行（削除2行は既存の行の末尾へ付け足した行の書き換え。`battleSteps.js` の `enemyGuards`・`parallel`）。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | C35d（`minionShow.js`） | もとから: `minionShow.js` の `minionAttackSteps`（盾の兵との相打ち・城への当たり・子が 0 なら段を作らない）・`marchMinions`・`hatchMinions`（敵の足元から待つ場所へ跳ぶ・`minionHatchMs`）。書き足した: `battleSteps.js` の `buildBattleSteps`（子の段は敵自身の打撃の段より先）。もとから: `battle.js` の `BattleEvent`（`minionSpawn` は `enemyDamage` の直後）。`troopJitter.js` は T9 |
    | C35g（`raiseShow.js`） | もとから: `raiseShow.js` の先頭（その場で消えて同じ位置から歩く）・`RAISE_VICTIMS`・`watchRaise`・`raiseFallen`（時刻の順・同じ時刻は写しの並びの順・`raiseWalkMs`）。もとから: `battleTimeline.js` の `BuildState.riseEnd`（演出の終わりに含める）・`minionShow.js` の `minionAttackSteps`（10・12 行）・`raiseShow.js` の先頭（亡者（子））。攻撃の始まりの音は鳴らさないのは `soundCues.js` の `ENEMY_ATTACK_SE`（T14） |
    | C35i | 書き足した: `raiseShow.js` の `raiseFallen`（DEBUG でターンの途中に精鋭の能力を変えたときだけ、演出の亡者の数とルール層の数がずれうる・次のターンの待つ亡者の数はルール層の数）。もとから: 同ファイルの先頭（人数は出来事の項目の写し・ルールの数え直しはしない）・`raiseFallen`（Error にしない） |
    | C35j | 要件3へ（下の表） |
    | C36f（`enemyBody.js`） | もとから: `enemyBody.js` の `EnemyBody`（`shieldMax`・`shieldDrops`）・`hitEnemyShield`（印の上限・当たった時刻の記録）・`shieldCountAt`（数字の残りの数）。`BattleLook.shieldCount` は T9（`battleDirector.js`）。`shieldMax`・体当たりの `dashStraight`・`heavy`・`charge` は要件4（消すだけ） |
    | C37f（`siegeShow.js`・`battleSteps.js`） | もとから: `siegeShow.js` の先頭・`SiegeBody`・`siegeStepsOf`・`addSiegeHit`（当たるたびに HP の表示値が減る・`breaks` で崩れる）・`addSiegeFire`（着いた時刻にヒットマーク）・`sampleSiege`（傾いて沈み薄くなる）、`battleSteps.js` の `BattleSnapshot.siege`（`game.siegeEngine()`）・`buildBattleSteps`（兵器の出来事は `siegeStepsOf`）、`battleTimeline.js` の `addEnemyHit`（倒すと兵器も崩れる）・`addSiegeFireStep`（着いた時刻から城の HP が減る）、`battle.js` の出来事の順序（修理の後に撃つ）、`soundCues.js` の表（`siegeFire` は `giantAttack`）。`siegeArrival.js` は T8。式のずれ（C37g）は要件3へ（下の表） |
    | C37g | 要件3へ（下の表。`battleTimeline.js`・`siegeShow.js` の両方の分をまとめて挙げる） |
    | C37h | 要件3へ（下の表） |
    | D10h（T10 の分。`enemyBody.js`・`enemyAttacks.js`・`battleSteps.js`・`dashSteps.js`） | 書き足した: `battleSteps.js` の `BattleStep`（`form` は守りを出す敵だけ・敵の攻撃があれば攻撃の側と同時で攻撃の量が 0 なら守りだけ）・`dashSteps.js` の `insertDashSteps`（打撃・自軍の突撃・修理は駆け寄り・戻りが終わった後に始まる）。もとから: `enemyBody.js` の `BODY_SETUPS`・`BODY_HITS`・`hitEnemyBody`（群れは1体のポイントで消し合い・体は傷つき使い切ると落ちる・当たる先 `part` ごと・`isEnemyFigureDown`・`partHp`）・`createEnemyBody`（シールドは防御の量の数）・`BattleStep.part`、`enemyAttacks.js` の `enterEnemyTroops`・`ENTRANCES`（守りの群れは攻撃の後ろから跳ねて現れる）・`strikeTroops`（ヒットマークと防御の兵が弾かれる）、`dashSteps.js` の `insertDashSteps`（`dash`・`dashBack`・城が落ちるときは戻らない）、`battle.js` の出来事の順序（剥がれた後の当たりがダメージ）。ポイントで消し合う・「-N」・守りの余りは T9 |
    | D10k | 書き足した: `battleSteps.js` の `buildBattleSteps`（敵の攻撃の段がなければ札が燃える段は城の被害の後）。もとから: `battleSteps.js` の先頭・`BattleStep.parallel`（敵の攻撃の段と同時）、`burnTrack.js` の先頭・`burnCardOffsets`・`BurnBoardLook`（1枚ずつ・赤く明滅・札の上の炎の大きさ・捨て札へ飛ぶ） |
    | D10l（`enemyBody.js`・`figureDent.js`） | もとから: `enemyBody.js` の `defeatEnemyBody`・`EnemyBody`（`hitX`・`shieldHitX`・`dents`・`maxHp`）・`createEnemyBody`（シールドの並べ先は攻防の前の HP の倍率）・`hitEnemyBody`（シールドに当たった兵は `dents` に記録しない）、`figureDent.js` の先頭・`dentAmount`（倒れ始めの手前で戻る）・`applyDent`、`troopRoster.js` の `finishTroops`（使われなかった兵は城へ帰る）。縮みは `figureScale.js`（T12）。「落ちるもの・現れるもの・ヒットマークは戦闘の段の中だけに描く」はもとから: `battleShowView.js` の先頭・`battleStageView.js` の `drawTroopLayer` |
    | D10p（`js/anim/` の分） | もとから: `impactFx.js` の `ImpactPopLook`（`enemyDamage`・`castleDamage` の当たり。HP が減らない当たりでは「-N」は出ない）、`hitStop.js` の先頭・`createHitStops`（同じ時刻は1回・段ごとの上限・大きな一撃は長い・`stopScale`・修理の当たりでは止まらない）・`showTimeAt`、`impactFx.js` の先頭・`ImpactFx`（白い光・粒・修理の粒）・`ImpactSparkLook`、`stageFx.js` の先頭・`StageFx`（揺れ・暗さ・撃つ瞬間の光）、`chargeShow.js` の先頭・`sampleChargePose`（後ろへ反る・膨らむ）、`troopSwarm.js` の `applyChargePose`（狼の群れ）、`battleFx.js` の先頭・`battleFxEnd`、`battleTimeline.js` の `BattleTimeline.endTime`（演出の終わりはエフェクトが消える時刻を含む）。ための段が音なしなのはもとから: `battleTimeline.js` の `addCharge`（きっかけの時刻はない）・`soundCues.js` の `playBattleCueSe`（対応表にない種類は鳴らさない）。揺れない範囲は `battleShowView.js`（T12）、呼吸は T8、踏み込みの加速は T9 |
    | D12b（`battleSteps.js`） | もとから: `battleSteps.js` の `BattleSnapshot.elites`（`game.eliteBoost()` の写し）。並びと引き継ぎは T9 |
    | D12d（`enemyBody.js`） | もとから: `enemyBody.js` の `hitEnemyShield`・`hitEnemyBody`（`TroopHit[]`・精鋭は1回で自分のポイントを使う・`strikes` に足す）・`BODY_HITS`、`troopRoster.js` の `EnemyStrike`・`TroopRoster.strikes`・`chargePoints`。「-N」は T9（`impactLog.js`） |
    | D12e（`enemyAttacks.js`） | もとから: `enemyAttacks.js` の先頭・`strikeTroops`（`spendFront`・精鋭は一部だけ使われて傷ついて残りうる・ヒットマークは打たれた兵のいまの位置の体の中心）。盾の精鋭・ハンマーの精鋭・`addHeal` は T9 |
    | E-L343 | もとから: `battleSteps.js` の先頭・`BattleSnapshot`・`BattleStep`（`kind`・`from`・`to`・`style`・`heavy`・`raised`・`pairs`）・`buildBattleSteps`・`enemyShows.js` の `AttackShow`・`DefenseShow`（`blockStep`・`unit`）・`battle.js` の `BattleEvent`（`minionSpawn` は `enemyDamage` の直後）。書き足した: `BattleStep`（`enemyGuards`・`parallel`）・`buildBattleSteps`（`charge` の段・燃える段・子の段の順） |
    | E-L345 | もとから: `enemyAttacks.js` の先頭・`ENTRANCES`・`enterEnemyTroops`（`bodyPoints.js` の `splitPoints`）・`strikeTimes`（式は1か所）・`strikeTroops`・`strikeCastle` |
    | E-L346 | もとから: `enemyBody.js` の先頭・`EnemyBody`・`EnemyFigureLook`・`BODY_SETUPS`・`BODY_HITS`・`createEnemyBody`・`hitEnemyShield`・`shieldCountAt`・`hitEnemyBody`・`isEnemyFigureDown`・`defeatEnemyBody`・`enemyFigureFalling`・`enemyFigureFallAt`・`sampleEnemyFigure`、`figureScale.js` の先頭（縮んだ体の当たる位置・シールドの範囲） |
    | E-L347 | もとから: `dashSteps.js` の先頭・`insertDashSteps` |
    | E-L348 | もとから: `minionShow.js` の先頭・`minionAttackSteps`・`placeWaitingMinions`・`checkWaitingMinions`・`marchMinions`・`hatchMinions`（配置は引数で受け `campBands.minion` で確かめる・`raised` の写し） |
    | E-L349 | もとから: `raiseShow.js` の先頭・`RAISE_VICTIMS`・`watchRaise`・`raiseFallen` |
    | E-L351 | もとから: `siegeShow.js` の先頭・`SiegeBody`・`createSiegeBody`・`sampleSiege`・`siegeBodyEnd`・`siegeStepsOf`・`addSiegeHit`・`addSiegeFire`。末尾の式のずれは C37g（要件3へ） |
    | E-L352 | もとから: `figureDash.js` の先頭（行き先の式と進み方・跳ねの式はここだけ）・`DASH_TARGETS`・`dashForward`・`dashBack`・`sampleFigureDash`・`DASH_STYLES`（`battleAnimConfig.js`） |
    | E-L353 | もとから: `figureDent.js` の先頭・`dentAmount`・`applyDent` |
    | E-L354 | もとから: `hitMarks.js` の先頭・`HitMarkList`・`HitMarkSwarm` |
    | E-L360 | もとから: `burnTrack.js` の先頭・`burnCardOffsets`（時刻の式は1か所）・`BurnBoardLook`・`sampleBurnBoard` |
    | E-L366 | もとから: `hitStop.js` の先頭・`createHitStops`（`stopScale`）・`showTimeAt` |
    | E-L367 | もとから: `impactFx.js` の先頭（粒の散り方の式はここだけ）・`ImpactFx`・`ImpactPopLook`（`enemyDamage`・`castleDamage`）。もとから: `ImpactPopLook`（HP が減らない当たりでは出ない） |
    | E-L368 | もとから: `chargeShow.js` の先頭・`chargeWindows`・`chargeLevel`・`sampleChargePose`、`troopSwarm.js` の `applyChargePose` |
    | E-L369 | もとから: `stageFx.js` の先頭・`createStageFx`・`sampleStageFx` |
    | E-L370 | もとから: `battleFx.js` の先頭・`BattleFx`・`battleFxEnd` |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | C35j | L113「ステージ 100 のネクロマンサーに盾を毎ターン 200 人出し続けると、同時に見える体は最大 521（名簿は 753）で、目安の 500 を超えるのはこの場合だけ（盾 80 人では 284、ステージ 30 の盾 200 人では 457）。」「盾を出し続けると亡者は「前のターンの盾の人数＋敵の防御」まで増え、その後は釣り合う（盾 200・ステージ 100 で最大 232。城で受けると 0 に戻る）。」「重さは試遊で見る。」 | 案: 書かずに消す（測定の事実で、守る側の関数・型がない。「重さは試遊で見る」は予定）。「亡者は前のターンの盾の人数＋敵の防御まで増える」は `raiseShow.js` の `raiseFallen` に書く案もある | 測定値（521・753・500・284・457・232）の移し先がなく、亡者の増え方（今の仕組みの事実）が混ざっている。書く・消すの判断が分かれる |
    | C37h | L126「同時に見える体（群れ・敵の攻撃と守りの兵・自軍の兵・兵器 1）の最大は、ステージ 100 で、自軍が兵器を壊す量（剣 92・盾 122・修理 20）の攻防で 551、多めの量（×1.5）で 668、ステージ 30 で 242・296、ステージ 1 で 130・163。ゴブリンの軍勢（…ステージ 100）の 421・514 より多く、目安の 500 を約 1 割（見積もり量）〜約 3 割（多めの量）超える（発注者の判断待ち。群れの HP 166 と兵器を壊す剣の分が効く）。実機の重さは未測定で、試遊で見る。」 | 案: 書かずに消す（測定の事実・判断待ち・予定で、守る側の関数・型がない） | 「発注者の判断待ち」とある事実で、消すと判断待ちの事実が抜ける。発注者の判断が要る |
    | C37g（`battleTimeline.js`・`siegeShow.js`） | L125「兵器に当たる段の長さときっかけの時刻を求める式は、`battleTimeline.js` の `dropEnemyHpByHits` と同じ形で `siegeShow.js` の `addSiegeHit` にもある。`battleTimeline.js` の先頭の責務の「きっかけの時刻の式はここだけ」の文言とはずれている」（E-L351・E-L362 の末尾も同じ） | 案: `siegeShow.js` の `addSiegeHit` のコメントに「兵器に当たる段の長さときっかけの時刻を求める式は、`battleTimeline.js` の `dropEnemyHpByHits` と同じ形でここにもある」と書き、`battleTimeline.js` の先頭の「きっかけの時刻の式はここだけ」を、兵器に当たる段を除く言い方に直す案。または式を1か所に寄せる（コメントだけの作業の外）。`siegeShow.js` の先頭の責務定義は変えない | 資料の記述と移し先の先頭の文言が食い違う（要件3の1つ目）。どちらの文を正とするか（先頭を直す・ずれを残す）を決める必要がある |

    **修正**: 監査の指摘を直した。D10p（ための段の音なし）・D10l（描く場所）は、もとからある（`battleTimeline.js` の `addCharge`・`soundCues.js` の `playBattleCueSe`・`battleShowView.js` の先頭・`battleStageView.js` の `drawTroopLayer`）ため「発注者に確かめる箇所」から消した。`raiseShow.js` の「亡者の歩きは次の段と重なり…」、`battleSteps.js` の「生まれる子の段 `minionSpawn` は…」、`impactFx.js` の「HP が減らない当たりでは出ない」の付け足し、`minionShow.js` の「前のターンの亡者は…」を消して、`minionShow.js`・`impactFx.js` は元に戻した（`git diff` に出ない）。

### タスク11: コメントを移す（描画のスプライト・盤面の部品・ゲージ）
*   **作業内容** :
    *   `.js` の差分は 7 ファイル・コメントの行だけ（`git diff --stat` で 27 行追加・2 行削除。削除の2行は既存の行の末尾への付け足しで、`deckView.js` の `drawDiscard` の `count`・`topGaugeView.js` の `TopGaugeValues.siege`）。変えたのは `spriteView.js`（先頭の責務定義の直後に手順のブロック「足すときに書き足す所（スプライト）」を1つ・`SPRITE_IDS`・`SPRITE_TABLE`・`LOGO_IDS`・`LOGO_TABLE`・`INTENT_IDS`・`INTENT_CELL` の JSDoc に追記）・`deckView.js`・`columnView.js`・`actionGaugeView.js`・`boardView.js`・`topGaugeView.js`・`troopCountView.js`。`cardView.js`（監査の修正で書き足しを元に戻した）・`suitStyle.js`・`markLooks.js`・`columnMarkView.js`・`handView.js`・`handLayout.js`・`releaseLayout.js`・`orbView.js`・`bannerLayout.js`・`bannerView.js`・`eliteStyle.js` は変えていない。
    *   手順のブロックは「書き足す所（`assets/sprites/` に置き・`spriteView.js` で import し・`SPRITE_IDS` と `SPRITE_TABLE`（絵の範囲）に1行）・向きを変えるために回さない・絵の敵は左向き、群れの敵は兵1体の絵を並べる・基準点・描き直したときは `SPRITE_TABLE` のコメントを参照・描くときの約束は各定数のコメントを参照・使っていない5つのスプライト」の7行（ブロック全体は 10 行）。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | B25a | もとから: `spriteView.js` の先頭（`assets/sprites/` を import するのはこのモジュールだけ。`effect_fire.js`・`effect_hit.js` も同ファイルで import） |
    | B25b | 書き足した: `spriteView.js` の先頭の手順のブロック（書き足す所・回さない・左向き・群れの敵・基準点と `maxY`）。絵の敵・群れの敵の名前の列挙と猪の親子の2行は要件3へ |
    | B25c | もとから: `spriteView.js` の `SpriteEntry`・`SPRITE_TABLE`（表を `bounds` に合わせ直す・兵らの範囲と `bounds` の差・7% 小さくなる・`TROOP_SIZE`）・`troopFigureBakeBounds`。書き足した: `SPRITE_TABLE`（侵略軍の兵 `invader` も兵と同じ値）・先頭の手順のブロック（描き直したときは `SPRITE_TABLE` のコメントを参照）。「今の表と `bounds` の差」の列挙は要件3へ |
    | B25d | 要件3へ（各スプライトの由来・仮かどうか・「描き直したら◯の行を合わせる」の個別の行。`SPRITE_TABLE` のコメントにもとからある一般の手順は B25c） |
    | B26a | もとから: `suitStyle.js` の `SuitLook.frame`・`SUIT_LOOKS`（4スートの枠）・`DEFAULT_SUIT_LOOK`（未知のスートは剣の枠） |
    | B26b | 書き足した: `spriteView.js` の `SPRITE_IDS`（カードの表の枠・裏は手で書いた仮のスプライトで `source` を持ち「開く」で開ける）。「今の見た目を写したもの」は要件3へ。予定（後で差し替える）は消した（手順のブロックにも書いていない） |
    | B26c | もとから: `spriteView.js` の `CARD_ART_RANGE`（原点が中心・100×140・縦横別の倍率・はみ出しも同じ倍率・`bounds` は読まない）・`drawSpriteStretched`・`SPRITE_IDS`（`cardFront*`）。書き足した: 先頭の手順のブロック（約束は各定数のコメントを参照）。「エディタの太さ 2px の線はゲームでも 2px」は要件3へ |
    | B26d | もとから: `cardView.js` の先頭・`drawCardFace`（表の枠はスプライト、その上に数字と中央のスートの絵を重ねる）・`drawEmptySlot`・`drawCardTint`・`drawHighlight`・`deckView.js` の `drawDiscard`（捨て札の枠）。資料の「中央のスートの絵はスプライトにせずコードで描く」は要件3へ |
    | B26e | もとから: `cardView.js` の `BONUS_*`（数字の右・数字の上端からの下げ幅・オレンジ・縁取り）・`drawCardFace`・`drawCardFlip` の `bonus`（1 以上のときだけ）。もとから: `boardView.js` の `drawBoard`（札には `game.cardBonus` の値を渡して描く）・`upgradeBoosts.js` の先頭。書き足しはない（監査の修正で元に戻した） |
    | B27a | 書き足した: `spriteView.js` の `LOGO_IDS`（`ready`・`battle`・`phase`（TURN）・`stage` の対応）。もとから: `LOGO_TABLE` |
    | B27b | 要件3へ（ロゴ・数字の「手で書いた仮のスプライト」の記述が `assets/sprites/` の今のファイルと合わない）。予定（後で差し替える）は消すだけ |
    | B27c | もとから: `spriteView.js` の `LOGO_TABLE`（原点が中心・倍率 1・`bounds` は読まない）・`drawLogo`（倍率をかける）・`DIGIT_SPRITES`・`DIGIT_CELL`（56×76・並べる間隔は幅）・`drawDigits`・`LOGO_IDS`（`SPRITE_IDS` とは別）。書き足した: `LOGO_TABLE`（ロゴの大きさの目安）・先頭の手順のブロック（約束は各定数のコメントを参照）。ロゴの目安は `assets/sprites/` の4つの `bounds` に収まることを確かめた |
    | B27d | もとから: `bannerView.js` の先頭（敵の名前の文字）・`BannerValues.enemyName`（ステージの始まりに文字で描く） |
    | B28a | 書き足した: `spriteView.js` の `INTENT_IDS`（6つの対応・手で書いた仮のスプライトで `source` を持ち「開く」で開ける。6つのヘッダが「仮のスプライト」であることを確かめた）。予定は消すだけ |
    | B28b | もとから: `spriteView.js` の `INTENT_CELL`（原点が中心・40×40・倍率 1・`bounds` は読まない）・`INTENT_IDS`・`drawIntentIcon`。書き足した: `INTENT_CELL`（味方の兵の剣・盾の絵と見分けやすい色と形にする）・先頭の手順のブロック |
    | B29 | 書き足した: `spriteView.js` の先頭の手順のブロック（使っていない5つ。どの `js/` からも import されていないことを確かめた）・`SPRITE_IDS`（`background`・スート・`fire`・`hit`・`cardFront*`・`cardBack` の用途）。もとから: `SPRITE_IDS` の識別子の表・`LOGO_IDS`・`INTENT_IDS`・`DIGIT_SPRITES`。`soldier` の用途（「敵の側の兵の体」）と各スプライトの仮かどうかは要件3へ |
    | B30h | もとから: `topGaugeView.js` の先頭・`TopGaugeValues`（`level`・`rage`・`coins`・`coinConversion`）・`drawHpBar`・`drawCoinGauge`（根元から・超えた分の重ね・赤い丸のバッジ）・`rageLabelText`（`battleText.js`。小数第1位）。書き足した: `drawTopGauges`（HP の数字は縁取り・名前は左詰め・激昂は右詰め・段取りも演出中も同じ場所）・`drawTurnBox`（押せるボタンの見た目）。もとから: `layout.js` の `turnHit`（押せる範囲）・`config.js`（満タン1本が次のターンの行動 +1）。C8c の `battleTurn` はタスク2の分 |
    | B30j | もとから: `actionGaugeView.js` の `drawActionGauge`・`drawActionGaugeLabel`（ラベル・強化の表示の形・上限でオレンジ・強化がなければラベルだけ・値は文字にするだけ）・`chanceTextParts`・`battleActionText`。書き足した: `drawActionGaugeLabel`（ラベルの見た目は「GOLD」と同じ。フォント・縁取りの太さ・色が一致することを確かめた） |
    | B30k | もとから: `boardView.js` の `drawBoard`（行動のゲージの帯とラベルは戦闘の段より後に描く順）。`BattleShowScene.js` の `draw`（揺らさない・戦闘の段より手前）はタスク14の受け持ち。「準備終了の暗幕・結果の画面より奥」は `BoardScene.js` の `draw` が `drawBoard` の後に `drawBanner` を呼ぶ順で決まる（タスク14の受け持ち） |
    | B30l | もとから: `handLayout.js` の先頭・`HAND_COMPACT_SCALE`・`handSlotRects`（場所は手札1枠分・2枠以上は縮めて左上（奥）から右下（手前）へ斜め）。「山札・捨て札・手札の行は帯のすぐ下から」は移し先が `layout.js`（要件4のファイル）のため要件4（値は消すだけ。決まりなら次の作業で移す。タスク29が拾う） |
    | B30q | もとから: `columnMarkView.js` の `drawColumnMarkTint`（札より奥・染め）・`drawColumnMarkIcon`（放つ矢印の上）・`markLooks.js` の `MarkLook.tint`・`boardView.js` の `drawBoard`（済んでいない印だけ描く） |
    | B30w | もとから: `topGaugeView.js` の先頭・`TopGaugeValues.siege`（あるときだけ描く）・`drawHpBar`・`SIEGE_COLOR`・`siegeGaugeText`。書き足した: `TopGaugeValues.siege`（空の部分は敵の HP ゲージと同じ色・左端が根元・文字は右詰め） |
    | B30y | もとから: `troopCountView.js` の先頭・`drawTroopCounter`・`layout.js` の `TROOP_COUNTER_W`（3桁と「+99」）・`turnHit`（押せる範囲。`layout.js:355` 付近）。書き足した: `troopCountView.js` の `drawTroopCounter`（枠の右側をタップすると TURN のメニューが開く。`BoardScene.js` の `turnHitTest` の呼びを確かめた） |
    | B30z | もとから: `troopCountView.js` の `drawTroopCounter`（`counts`＝人数 + 精鋭の上振れ・`extras`＝数をオレンジにして右下に「+◯」）・`eliteStyle.js` の `ELITE_ACCENT_COLOR` |
    | B30aa | もとから: `deckView.js` の `drawEliteCorner`・`DeckViewState.elite`（暗い板・青い丸・「20%」・能力の「 +2」）。書き足した: `drawEliteCorner`（札がめくれても動かない・札の左下の数字・マークに重なる）・`drawDeck`（札・空き枠・残り枚数の後、選択枠・「捨てる」帯の前に描く）。上限でオレンジ（`ELITE_ACCENT_COLOR`）は `eliteStyle.js` の先頭にもとから。上限の 50% の値は書かない |
    | B30ac | 書き足した: `columnView.js` の `drawReleaseButton`（「文字は出さない」。上向きの矢印・角丸はもとから同じ関数のコメントとコードにある）。押せる範囲の値は要件4（`layout.js` の `hitTest`） |
    | C39d（`markLooks.js`） | もとから: `markLooks.js` の `MARK_LOOKS`（印の種類 → 見た目）・`markLookOf`（表にない種類は null）。「表にない種類は画面は描かない」は要件3へ |
    | C39f（`columnMarkView.js`） | もとから: `columnMarkView.js` の `drawColumnMarkTint`・`drawColumnMarkIcon`・`drawMarkCall`・`MarkCallLook`（`MarkCallShow.look()` の戻り値と同じ形） |
    | D7d（`bannerView.js`） | もとから: `bannerView.js` の先頭・`drawPhaseIntro`・`drawStageIntro`（ロゴ・番号・予告の文字・数え下ろし・敵の名前）・`BannerValues` |
    | D8e | 書き足した: `deckView.js` の `drawDiscard`（`count` は放った時点で増える。`Game.js` の `releaseColumn` が放った時点で `discard` へ足すことを確かめた） |
    | D8f（`boardView.js`） | もとから: `boardView.js` の `troopCounts`・`troopExtras`（放つ演出の表示値を優先し、なければ `game.eliteBoost()`）・`drawBoard`（3択の間は人数の表示を描かない） |
    | D10n（`boardView.js`） | もとから: `boardView.js` の先頭・`drawBoard` の `burn`（札が燃える段は渡された見た目の値で列・捨て札の枚数を差し替える）。`BattleShowScene.js` はタスク14 |
    | E-L378 | 書き足した/もとから: `spriteView.js` の各関数（`spriteFitRect`・`spriteFitScale`・`spriteScaledRect`・`drawSpriteFit`・`drawSpriteCentered`・`drawSpriteStretched`・`drawTroopFigure`・`troopFigureBakeBounds`・`drawLogo`・`drawDigits`・`drawIntentIcon`）と `SPRITE_TABLE`・`SPRITE_IDS` にもとから。兵・ゴブリンの範囲が `bounds` と違う理由は B25c |
    | E-L379 | もとから: `bannerLayout.js` の先頭・`BannerLayout` |
    | E-L380 | もとから: `bannerView.js` の先頭・`BannerValues`（`enemyTypeId`・`siege`）・定数の文字の色・縁・最大の幅 |
    | E-L381 | もとから: `suitStyle.js` の先頭・`SUIT_LOOKS`・`GAUGE_SPRITES`・`gaugeSprite`・`DEFAULT_SUIT_LOOK`（未知のスートは剣の枠） |
    | E-L394 | もとから: `releaseLayout.js` の先頭・`ReleaseGeometry`・`releaseGeometry`・`flyTarget`（陣地・金貨のゲージ）・`ALL_SUITS_EDGE` |
    | E-L395 | もとから: `orbView.js` の先頭・`drawReleaseCards`（`bonusOf`）・`drawReleaseOrbs` |
    | E-L396 | もとから: `cardView.js` の先頭・各関数（`drawCardFace`・`drawCardBack`・`drawCardFlip`・`drawEmptySlot`・`drawCardTint`・`drawHighlight`・`roundRectPath`） |
    | E-L397 | もとから: `deckView.js` の先頭・`DeckViewState`・`drawDeck`・`drawDiscard`（着いていない分を引く）・`drawEliteCorner`・`ELITE_FONT`。値を渡す側は `boardView.js` の `drawBoard`（`game.eliteStatus()`） |
    | E-L398 | もとから: `columnView.js` の先頭・`drawColumn`（`bonusOf`・`hiddenIds`・`cardYs`・`runFrom`） |
    | E-L399 | もとから: `markLooks.js` の先頭・`MARK_LOOKS`・`markLookOf`・`drawMarkIcon` |
    | E-L400 | もとから: `columnMarkView.js` の先頭・各関数・定数 |
    | E-L401 | もとから/書き足した: B30h・B30w と同じ |
    | E-L402 | もとから/書き足した: B30j と同じ |
    | E-L403 | もとから: `boardView.js` の先頭・`drawBoard`（取りまとめ・`columnYs`・`bonusOf`・`burn`・`idle`・`entrance`・`siegeArrival`・`rageMark`・`game.eliteStatus()`・`game.actionUpgradeStatus()`）・`troopExtras`・`siegeValues`。書き足した: `drawBoard`（`unitPoints: game.enemyUnitPoints()` を戦闘の段へ渡す）。「動いているカードを最後（手前）に描く」は要件3へ |
    | E-L431 | もとから: `eliteStyle.js` の先頭・`ELITE_BODY_COLOR`・`ELITE_ACCENT_COLOR`（使う側は人数の表示・山札の角・兵の体） |
    | E-L433 | もとから: `troopCountView.js` の先頭・`drawTroopCounter`。枠の幅の値は要件4 |
    | E-L439 | もとから: `handView.js` の先頭・`HandViewState`・`drawHand`（`slotsFor`・奥の枠から順・`hiddenIds`・`bonusOf`） |
    | E-L440 | もとから: `handLayout.js` の先頭・`HAND_COMPACT_SCALE`・`handSlotRects` |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | B25b | L54「絵の敵（猪の親・スライム・巨人・毒キノコ・ネクロマンサー・ゴーレム・ドラゴン）は左（城の方）を向いて描く（群れの敵のゴブリン・オーガ・狼の群れ・骸骨・侵略軍は兵1体の絵を群れで並べて描く。猪の親子は親を絵の敵として、子のうり坊を群れとして、両方描く）」 | 案: 手順のブロックの2行目に、敵の名前の列挙を足さず「猪の親子は親を絵の敵・子を群れとして両方描く」の1行だけ足す。または列挙ごと消す（敵の一覧は `enemyFigures.js`・`hordeSkins.js` にある） | 敵の名前の列挙は書かない決まり（扱いをそろえる）。手順のブロックには名前を書かずに「絵の敵」「群れの敵」とだけ書いた |
    | B25c | L54「今の表の値は、炎（`effect_fire`）・ヒットマーク（`effect_hit`）・背景（`background`）では `bounds` と同じで、城（`unit_castle`）・巨人（`unit_giant`）・ネクロマンサー（`unit_necromancer`。巨人と同じ値）・ゴーレム（`unit_golem`。巨人と同じ値）・ドラゴン（`unit_dragon`）は各辺が約 1、剣・盾・ハンマー・金貨（…）は各辺が約 2〜3 だけ `bounds` より小さい。」 | 案: 書かずに消す（今の表の値と `bounds` の差の説明）。または食い違わない分だけ `SPRITE_TABLE` のコメントに足す（炎・ヒットマーク・背景は同じ、城・巨人・ドラゴンは各辺が約 1、剣・盾・ハンマー・金貨は約 2〜3） | `assets/sprites/` の今の `bounds` と比べると、ゴーレムは x −135〜158・y −196〜222、ネクロマンサーは x −167〜90・y −120〜143 で、表（巨人と同じ値）と大きく違う。資料の「ネクロマンサー・ゴーレムは約 1」と食い違う。猪の親・うり坊・スライム・子スライム・毒キノコ・狼・投石機の表の値も `bounds` と合っていない（資料は触れていない） |
    | B25d・B29 | L54・L58 各スプライトの由来（`unit_wolf.js`・`unit_boar.js`・`unit_uribo.js`・`unit_mushroom.js`・`unit_slime.js`・`unit_slime_child.js`・`unit_necromancer.js`・`unit_golem.js`・`unit_undead.js`・`unit_invader.js`・`unit_catapult.js`・`unit_skeleton.js`・`unit_ogre.js` が「仮」「◯のコピーで先頭の説明の1行目だけ違う」「色の置き換え」「手で書いた」）と、L58「`unit_solder.js`（自軍の兵・敵の側の兵の体）」・「仮」の付いた各スプライトの一覧 | 案: 各スプライトの由来・仮かどうかは書かずに消す（`assets/sprites/` の各ファイルのヘッダにある）。`soldier` の用途は「自軍の兵の体」だけを `SPRITE_IDS` に書く案 | `assets/sprites/` の今のヘッダは、`unit_boar.js`・`unit_wolf.js`・`unit_uribo.js`・`unit_slime.js`・`unit_slime_child.js`・`unit_mushroom.js`・`unit_necromancer.js`・`unit_golem.js` が「OZ Vector Editor が出力したスプライト」で、「仮」「コピー」の記述と合わない。「仮」「手で書いた」のままなのは `unit_catapult.js`・`unit_ogre.js`・`unit_skeleton.js`・`unit_undead.js`・`unit_invader.js` だけ。`TROOP_LOOKS`（`troopView.js`）では敵の側の兵（`enemy`・`enemyGuard`・`goblin`）の体は `soldier` でなく `goblin`（`soldier` は自軍の兵）で、資料の「敵の側の兵の体」と食い違う |
    | B26b | L55「手で書いた仮のスプライト（今の見た目を写したもの。…）」 | 案: 「今の見た目を写したもの」は書かずに消す（`SPRITE_IDS` には「手で書いた仮のスプライト（`source` を持ち…）」だけ書いた） | 「今の見た目を写したもの」はコード・`assets/sprites/` のどちらでも確かめられない |
    | B26c | L55「（エディタの太さ 2px の線はゲームでも 2px）」 | 案: 書かずに消す | `drawSpriteStretched` はカードの矩形（`layout.js` で計算した `cardW`×`cardH`）に倍率をかけて描くので、カードが 100×140 でなければ 2px の線は 2px にならない。資料の言い方と中身が違って見える |
    | B26d | L55「カードの数字・中央のスートの絵・色の重ね・強調の枠・空き枠・捨て札の枠はスプライトにせず、コードで描く」 | 案: 書かずに消す（`cardView.js` の `drawCardFace` に「表の枠はスプライト、その上に数字と中央のスートの絵を重ねる」ともとからある） | `drawCardFace` は中央のスートの絵をスートのスプライト（`drawSpriteCentered`）で描いており、「スプライトにせずコードで描く」と食い違って見える（カードの表の枠のスプライトには含めない、という意味なら資料の言い方を直す必要がある） |
    | B27b | L56「手で書いた仮のスプライト（直線だけの太いブロック体の英字・数字。ロゴの後ろに色の板。`source` を持ち…）」 | 案: 書かずに消す（ロゴ・数字の仮かどうかは各ファイルのヘッダにある） | `assets/sprites/` の今のヘッダは、`logo_ready.js`・`logo_battle.js`・`logo_turn.js`・`logo_stage.js`・`digit_1.js`〜`digit_7.js`・`digit_9.js` が「OZ Vector Editor が出力したスプライト」で、「仮のスプライト」のままなのは `digit_0.js`・`digit_8.js` だけ。資料の「手で書いた仮」と合わない |
    | C39d（`markLooks.js`） | L167「表にない種類はルール層は印として扱わず画面は描かない」 | 案: `MARK_LOOKS` のコメントには「表にない種類は null」（`markLookOf`）のまま、「画面は描かない」は書かない | `drawColumnMarkTint` は何も描かないが、`drawColumnMarkIcon`・`drawMarkIcon` は表にない種類でも丸と「？」を描くので「画面は描かない」と食い違う |
    | E-L403 | L403「動いているカードを最後（手前）に描く」 | 案: 書かずに消す（`drawBoard` の1行目に描く順がもとからある） | `drawBoard` の順は「動いているカード → 玉と式 → 「混乱！」」で、動いているカードは最後ではない。資料の言い方と中身が違って見える |

    構文チェック: `node --input-type=module --check < js/view/spriteView.js`・`cardView.js`・`deckView.js`・`columnView.js`・`actionGaugeView.js`・`boardView.js`・`topGaugeView.js`・`troopCountView.js` の8ファイルすべてエラーなし。

    **修正**: diff 監査の指摘を直した。(1) `spriteView.js` の手順のブロックの先頭に書き足す所の1行（`assets/sprites/` に置き・`spriteView.js` で import し・`SPRITE_IDS` と `SPRITE_TABLE` に1行）を足した。(2) 手順のブロックの「カードの表の枠・裏と予告の絵は、描き直したら…差し替える」（予定の言い換え）を消した（B26b・B28a の予定は消した）。(3) もとからある事実の重ねを削った: `topGaugeView.js` の `drawTurnBox`（「押せるボタンの見た目。」だけ）・`drawCoinGauge`（「満タン1本が次のターンの行動 +1」を消した）、`troopCountView.js`（「枠の右側をタップすると TURN のメニューが開く。」だけ）、`cardView.js`（`bonus` の括弧を消して元に戻した。差分なし）、`deckView.js` の `drawEliteCorner`（「札がめくれても動かず、札の左下の数字・マークに重なる。」だけ）。(4) `columnView.js` の `drawReleaseButton` を「文字は出さない。」にした。(5) B30l を要件3の表から外し、要件4（値は消すだけ。決まりなら次の作業で移す）にした。(6) 差分は 7 ファイル・27 行追加・2 行削除。構文チェックは8ファイルすべてエラーなし（修正後に再実行）。

### タスク12: コメントを移す（描画の戦闘の段）
*   **作業内容** :
    *   振り分けの表の `T12` の行を、対象16ファイルの先頭の責務定義・ドキュメントコメントと突き合わせた。`.js` の差分は8ファイルのコメント行の追加のみ（`git diff --stat -- js/`: 8 files, 10 insertions(+), 1 deletion(-)。1 deletion は `siegeView.js` の `SiegeDrawValues.body` の既存の1行の末尾へ文を付け足した行）。空行は足していない。
    *   書き足した所: `campSlots.js`（先頭）・`figureScale.js`（先頭）・`troopBakes.js`（先頭・`TroopBakeSet`）・`troopView.js`（`drawTroopSwarm`）・`enemyPortrait.js`（`drawEnemyPortrait`）・`siegeView.js`（`SiegeDrawValues.body`）・`shieldCountView.js`（`drawShieldCount`）・`battleShowView.js`（`drawBattleShow`）。ほかの8ファイル（`bodyPoints.js`・`bodyHp.js`・`hitMarkView.js`・`battleStageView.js`・`battleFxView.js`・`enemyView.js`・`rageMarkView.js`・`defeatLayout.js`）は変えていない（もとから）。
    *   構文チェック: 変更した8ファイルすべてで `node --input-type=module --check < <ファイル>` が成功した。
    *   監査後の修正: `campSlots.js:4` の書き出しを「何も import せず、時間で進まない。」に削った（2行目の「純粋関数」と重ねない）。結果の表の B30s・B31d・E-L430・E7・E-L434 を直し、要件3の表（発注者に確かめる箇所）から B31d・E-L430 の行を外し、B30s の偶数・奇数の件を外し、E-L434 の案を `battleShowView.js:118` の行内のコメントに足す形にした。修正後の `git diff --stat -- js/`: 8 files, 10 insertions(+), 1 deletion(-)（変わらず）。`campSlots.js` の構文チェックは成功した。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | A8 | もとから: `troopBakes.js` の `TroopBakeSet`（盤面のシーンが `init` で作り `destroy` で手放す）、`troopView.js` の `createTroopBakes`・`bakeSizes`（見た目の表ごと・シールドは並べ先の大きさごと・`:auto`・`:elite`・子と群れの絵）。値の列挙（敵の名前）は書かない |
    | B25e | もとから: `siegeView.js` の `drawSiegeShot`（灰色の丸＋黒い縁を描く） |
    | B30f | もとから: `campSlots.js` の先頭・`campSlot`（乱数なし・何番目かだけで決まり、ほかの兵が消えても変わらない）。味方の兵と同じ式は `layout.js`（要件4のファイル。L711 のコメント）にもある |
    | B30g | もとから: `battleStageView.js` の先頭・`drawBattleStage`・`drawTroopLayer`（描く順・段の中で切り抜く・境目 `groundY`）、`troopView.js` の `drawTroopSwarm`・`OVER_FIGURE_KINDS`（奥の兵・手前の兵の決まり・シールド・炎は手前・`order` の順＝奥から手前）、`enemyView.js` の `drawEnemyFigure`（段取りの間は群れ・シールドマークも） |
    | B30i | 書き足した: `battleShowView.js` の `drawBattleShow`（最上部のゲージは戦闘の段の中のほかの表示より手前で、揺れでは揺らさない） |
    | B30o | 要件3へ（下の表） |
    | B30s | 要件3へ（「同じ番号で必ず同じ位置」の列挙のみ。下の表）。偶数・奇数で上の帯・下の帯に分かれる件は要件4（消すだけ。`layout.js:138`・`:711`・`:756` にもとから）。「番号だけで決まり、数によらない」はもとから: `campSlots.js` の `bandSlot` |
    | B30t | もとから: `enemyView.js` の `drawEnemyFigure`・`drawMinions`（群れ（奥）→ 奥の子 → 絵 → 手前の子 → 群れ（手前）→ シールドマーク・下の帯の子は絵の手前）、`troopView.js` の先頭・`drawTroopSwarm`（層 `'minionFront'`）、`battleStageView.js` の先頭・`drawBattleStage`（攻城兵器の後に描く） |
    | B30v（描く順） | もとから: `battleStageView.js` の先頭・`drawBattleStage`（敵の絵の後・手前の兵の前）、`siegeView.js` の `drawSiegeEngine`（`siege` が null なら何もしない）。現れる動きは T8 |
    | B30x | もとから: `shieldCountView.js` の先頭・`drawShieldCount`（縁取り・0 以下は描かない）、`enemyView.js` の `drawEnemyFigure`（`shieldCount` を持つ絵にはそのターンの防御の量の数字も）。「文字は `battleText.js` の `stockCountText`」は書き足した: `shieldCountView.js` の `drawShieldCount`。印の上限・数字の位置は要件4（消すだけ） |
    | B31a（色） | もとから: `rageMarkView.js` の `RageMarkKind`・`RAGE_MARK_COLORS`（`rage` 激昂・赤、`enraged` 猪の親子の怒りの局面・オレンジ。値もコードにある） |
    | B31b | もとから: `rageMarkView.js` の `RAGE_MARK_SHAPE`・`QUADRANTS`・`drawRageMarkShape`（4つの象限の「く」の字の折れ線・縁取り → 芯の順・暗い縁取りの色） |
    | B31d | もとから: `rageMarkView.js` の `rageMarkBodyOf`（表の有無と体の HP・識別子で分岐しない）・`drawRageMark`（絵は縮んだ体の左上）、`figureScale.js` の `scaledTopLeft`、`layout.js` の `rageMarkCenter`（群れは群れの体が入る範囲の左上・体の数によらない。要件4のファイル）。「うり坊だけの猪の親子は帯の範囲の左上」は怒りマークの位置で、要件4（消すだけ。守る側 `layout.js` が要件4のファイル） |
    | B31f | もとから: `battleStageView.js` の先頭・`drawBattleStage`（手前の兵の後・予告の前） |
    | B31g（`drawRageMark`） | もとから: `rageMarkView.js` の `drawRageMark`（段取りの間は入りの見た目に従い、攻防の演出の間は絵の体は絵の見た目に合わせて見えなければ描かず、群れの体は演出の HP が 0 以下なら描かない）。`init` で1回だけ選ぶ側は T14 |
    | C34f | もとから: `bodyHp.js` の先頭・`hordeHpOf`・`figureHpOf`、`enemyView.js` の `drawEnemyFigure`（群れ（奥）→ 絵（手前）・絵の体の HP が 0 より大きいときだけ絵）、`bodyPoints.js` の `splitPoints`（0 以下は空） |
    | D5h（`troopBakes.js`） | 書き足した: `troopBakes.js` の `TroopBakeSet`（「焼き付けで描く」の設定は盤面ごとに「入れた」から・保存せず・攻防の演出中も同じ）。もとから: `troopBakesEnabled`・`setTroopBakesEnabled`（入れると焼き付けで描く）。`debugTab.js` は T15 |
    | D8h | もとから: `bodyPoints.js` の先頭・`splitPoints`（切り上げ・端数の体が前）・`isWoundedBody`、`troopView.js` の `drawWoundedFigure`・`drawTroop` の `wounded`（傾いて暗い） |
    | D10l（`figureScale.js`） | もとから: `figureScale.js` の先頭・`bodyScale`（HP の割合）・`scaledX`（当たる x）・`scaledShieldArea`（シールドの並び）・`scaledIntentY`（札の高さ） |
    | D10p（`battleShowView.js`） | 書き足した: `drawBattleShow`（最上部のゲージ・人数の表示は揺れでは揺らさない）。もとから: 先頭（段の暗さと光を重ねる・揺らして段の中で切り抜く）、`battleFxView.js` の先頭・`drawStageOverlay`（暗さ・撃つ瞬間の光）・`drawSparks`（修理の粒の色） |
    | D11b（`defeatLayout.js`・`drawDefeat`） | もとから: `defeatLayout.js` の先頭・`createDefeatLayout`・`DefeatLayout.itemSpot`（内訳の2列の格子）、`battleShowView.js` の `drawDefeat`（取れた項目の内訳・合計・出そろった後のタップの案内・`tally` の濃さに従う） |
    | E7 | 書き足した: `campSlots.js` の先頭（何も import せず、時間で進まない・anim からも使う）、`figureScale.js` の先頭（時間で進まない・anim から使う）。もとから: `figureScale.js` の先頭（何も import しない。2行目）、 `bodyPoints.js` の先頭（何も import しない、時間で進まない純粋関数・anim・scenes からも使う） |
    | E-L383 | 書き足した: `campSlots.js` の先頭（`layout.js`・anim の `troopRoster.js`・`enemyAttacks.js` が実行時に import して使う。「初めての」は書かない）。もとから: `bandSlot`（番号 i は帯 `bands[i % 帯の数]` の `floor(i / 帯の数)` 番目。帯が1つなら `campSlot` と同じ） |
    | E-L387 | もとから: `bodyPoints.js` の先頭・各関数 |
    | E-L388 | 書き足した: `figureScale.js` の先頭（時間で進まず、`enemyBody.js`（anim）・`intentView.js` などが使う）。もとから: 各関数（`scaledTopLeft` を含む）・`ScaleFigure.intentFollowsBody` |
    | E-L390 | 書き足した: `shieldCountView.js` の `drawShieldCount`（文字は `battleText.js` の `stockCountText`）。もとから: 先頭・`drawShieldCount`（右揃え・縦は中央・0 以下は描かない・白の太字に濃い青の縁取り・状態は変えず、ルール層・anim は import しない）。呼ぶ側（段取りの間は `enemyView.js`、攻防の演出中は `battleShowView.js`）はそれぞれ先頭・`drawEnemyFigure` にもとからある |
    | E-L393 | 書き足した: `siegeView.js` の `SiegeDrawValues.body`（落ちて現れる・崩れて消える見た目を含む）。もとから: 先頭・`drawSiegeEngine`（足元を軸に傾け・下げ・濃さ）・`drawSiegeShot` |
    | E-L420 | 書き足した: `enemyPortrait.js` の `drawEnemyPortrait`（3択の画面の次の敵の絵と結果の画面が共有する）。もとから: 先頭・`BroodPortrait`・`BROOD_PORTRAIT`・`drawEnemyPortrait`（群れの敵は体の絵・絵の敵はその絵・両方を持つ敵は親の絵の手前に子を3体） |
    | E-L422 | もとから: `defeatLayout.js` の先頭・`createDefeatLayout`・`itemSpot`（純粋な計算・何も import しない） |
    | E-L423 | もとから: `battleStageView.js` の先頭・`drawTroopLayer`・`drawBattleStage` の `state`（`minionFront`・`hordeFront` を3つの層に渡す・敵の絵の見た目・ための姿勢・待機の見た目・入りの見た目・`unitPoints`・兵器の値・怒りマーク・兵は段の中で切り抜く） |
    | E-L426 | もとから: `enemyView.js` の先頭・`drawHorde`・`drawMinions`・`applyFootPose`・`drawShieldMark`・`drawEnemyFigure`（段取りの間の描く順・入りの見た目・攻防の演出中は絵だけを切り抜く・シールドは `drawTroop` の `'shield'`・`shieldMax`・`shieldCount`）。シールドが焼き付けの対象であることは `troopView.js` の `createTroopBakes`・`bakeSizes` にもとから |
    | E-L427 | もとから: `bodyHp.js` の先頭・`hordeHpOf`・`figureHpOf` |
    | E-L428 | もとから: `rageMarkView.js` の先頭・各型・各定数・`rageMarkBodyOf`・`drawRageMarkShape`・`drawRageMark` |
    | E-L429 | 書き足した: `troopBakes.js` の先頭（スプライト・兵の種類は知らない・`oz` は `CanvasCache` だけ import する）。もとから: 先頭（入れ物・`CanvasCache` を呼ぶのはここだけ）・`TroopBakeSet`・`current`（いま使っている入れ物を1つだけ持つ）・各関数。「`CanvasCache.create` を呼ぶのはここだけ」の2章側は T18 |
    | E-L430 | 書き足した: `troopView.js` の `drawTroopSwarm`（名簿の `auto`・`elite` の印を `drawTroop` へ渡す）。もとから: 先頭・`TROOP_LOOKS`・`TroopLook`・`drawWoundedFigure`・`drawTintedFigure`・`createTroopBakes`・`drawTroop`・`drawTroopSwarm`（奥・手前の層・`minionFront`・`hordeFront`・シールド・炎はいつも手前・`enemyTypeId`・精鋭・自動兵士・傷ついた姿）。子の焼き付けの大きさ（子スライム 24px）は要件4（消すだけ。値は `minionPlaces.js:26`） |
    | E-L432 | もとから: `hitMarkView.js` の先頭（ヒットマーク（仮のスプライト）を見た目の値の位置・大きさ・濃さで描く） |
    | E-L434 | もとから: `battleShowView.js` の先頭・`drawBattleShow`・`drawEnemyHealPop`・`drawDefeat`（戦闘の段・最上部のゲージ・人数の表示・敵の回復の量の浮き出し・ヒットマーク・倒した敵の案内・怒りマークの受け渡し・段の暗さと光）、`troopCountView.js` の `drawTroopCounter`（上振れ。T13）。「ヒットマークは兵の上」「敵の HP に演出の HP の表示値と最大 HP を渡す」は書き足した（`drawBattleShow`）。石以外の3つ（兵器の絵・予告の札・最上部のゲージ）が兵器の体が見える間だけ出ることは `battleShowView.js:118` の行内のコメントにもとから。飛ぶ石の扱いは要件3へ（下の表） |
    | E-L435 | もとから: `battleFxView.js` の先頭・`drawImpactFx`・`drawStageOverlay`（白い光・粒・「-N」・暗さ・撃つ瞬間の光・状態は変えず、ルール層・anim は実行時に import しない） |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | B30o（L59） | 「戦闘の段にフェーズ・城の HP・敵の名前と HP の枠・予告の枠・数え下ろしの枠はない」（続けて「（敵の名前とレベルと「激昂」は上の最上部のゲージの一部）」） | `battleStageView.js` の `drawBattleStage` に「戦闘の段にフェーズ・城の HP・敵の名前と HP の枠・予告の枠・数え下ろしの枠は描かない（最上部のゲージの一部は `battleShowView.js` が描く）」と書く案。または消す案 | 今の事実（コードにも枠を描く処理はない）だが、「ない」という否定の記述で、書く場所（段の描画か最上部のゲージか）が決まらない。資料の3つの章に残すか、ソースへ移すか、消すか判断が分かれる |
    | B30s（L59） | 「段取りの間の待つ子・攻防の始めの待っていた子・生まれて跳ぶ子・亡者が歩く先は、同じ番号で必ず同じ位置」 | 「同じ番号で必ず同じ位置」の列挙は書かず、「番号だけで決まり数によらない」（もとから）で足りるとして消す案 | 「待つ子・待っていた子・生まれて跳ぶ子・亡者」の列挙は、呼ぶ側（`troopRoster.js` の `homeOf`（陣地 `minion` の帯）・`minionShow.js`・`raiseShow.js`）の話で、`bandSlot` の「番号だけで決まる」が守る決まりそのもの（列挙は呼ぶ側の言い方）。偶数・奇数で上の帯・下の帯に分かれる件は要件4（消すだけ。`layout.js:138`・`:711`・`:756` にもとから）で、ここには挙げない |
    | E-L434（L434） | 「攻防の演出中の兵器の絵・飛ぶ石・兵器の HP ゲージ・兵器の札を、兵器の体が見える間だけ描く」 | `battleShowView.js:118` の行内のコメントに飛ぶ石の扱い（`look.siege.shot.visible` のときに描く）を足す案、または何もしない案 | 石以外の3つ（兵器の絵・予告の札・最上部のゲージ）は `battleShowView.js:118` の行内のコメントにもとからある。資料とコードが食い違う。`drawBattleShow` は兵器の体が見えない間は `siege` を null にして絵・予告の札・最上部のゲージから外すが、飛ぶ石（`drawSiegeShot`）は `look.siege` が null でなければ体が見えなくても描く（撃って消えた後に石が飛ぶ） |

### タスク13: コメントを移す（描画の画面と文字）
*   **作業内容** :
    *   振り分けの表の `T13` の行を、対象19ファイルの先頭の責務定義・ドキュメントコメントと突き合わせた。`.js` の差分は8ファイルのコメント行の書き換えのみ（`git diff --stat -- js/`: 8 files, 8 insertions(+), 8 deletions(-)。どれも既存の1行の末尾への付け足しで、空行は足していない）。
    *   書き足した所: `debugModeView.js`（先頭）・`howToRichText.js`（先頭）・`howToText.js`（先頭）・`howToArt.js`（`drawPlainTroop`）・`debugText.js`（`lineupRowText`）・`debugLayout.js`（`DebugLayout` の型）・`resultText.js`（`ResultModel.bests`）・`resultLayout.js`（`ResultLayout.buttons`）。ほかの11ファイルは変えていない（もとから）。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | C30c（`scoreText.js`） | もとから: `scoreText.js` の `defeatScoreLines`（0 点の項目は出さない）。取った回数に数えない側は T7 |
    | C41c（`upgradeText.js`） | もとから: `config.js` の先頭の手順のブロック「強化の種類」（L67。`UPGRADE_TEXTS` に1行・`name`・`choice(value, preview)`・`taken(row)`・`row` の形・`takenUpgradeLines`・「キーは `upgrades` と一致させる」・「`preview` が返した値…を並べるだけ」）。`upgradeText.js` の先頭（値を並べるだけで計算しない）・`UpgradeRowLike`・`UpgradePreviewLike`（`left`・`cards`・`actions`）・`takenUpgradeLines`・`upgradeTextOf`（表にない識別子は Error）。同じ事実を2か所に書かないため `UPGRADE_TEXTS` には書き足さなかった |
    | D4d（`resultText.js`） | 書き足した: `resultText.js` の `ResultModel.bests`（デバッグでは欄に「デバッグでは記録しません」の1行が出る）。もとから: `RESULT_TEXT.lines.debug`。出す処理はコードの `placeResultPieces`（`resultLayout.js` L266-268。`bests` が null なら `debug` の行）で、コメントには無い（コメントは `resultText.js` の `ResultModel.bests`＝書き足した）。ほかは T15 |
    | D5c（`debugLayout.js`・`debugText.js`） | もとから: `debugLayout.js` の `LINEUP_ROWS`・`LINEUP_ROW_H`（行の間は空けない）・`DebugLayout` の型（`lineupLabel`・`lineupRows`・敵の見出し以降はその分下がる）、`debugText.js` の `lineupRowText`（今のステージの行は先頭に印「▶」・★の行は末尾に袋の位置）、`debugLineup.js` の `LineupRow.bag`・`stageLineupRow`（1 から・並びの上の位置・敵を切り替えても変わらない）。書き足した: `lineupRowText`（ほかの行の先頭は全角の空白）。行の数・高さ・下がる量は値（コードにある）。「試遊で決め直す値」は予定として消す |
    | D5g（`debugLayout.js`） | もとから: `debugLayout.js` の `UPGRADE_COLS`（1 なら1段に1つ・縮みすぎるため）・`UPGRADE_W`・`DebugLayout` の型（`upgradeAddButtons`・1段に `UPGRADE_COLS` 個ずつ）。ほかは T7・T15・T3 |
    | D5i（`debugText.js`） | もとから: `debugText.js` の `RULE_ITEM_TEXT`・`RULE_TIMING_TEXT`（時期の文字の12個）・`ruleItemText`（項目名の横に時期）・`wholePercentText`・`percentText`。値の文字（「最大 HP（合計）」ほか）はコードにある |
    | D11b（`scoreText.js`） | もとから: `scoreText.js` の `defeatScoreLines`（0 点の項目は出さない・項目の並びの順）・`defeatTotalText`（例「+975　SCORE 3,250」） |
    | D11c（`upgradeChoiceView.js`） | もとから: `upgradeChoiceView.js` の先頭・`drawUpgradeChoice`・`drawNextEnemy`・`drawCard`（スライドのずれ・倍率・濃さ・光）・`UpgradeChoiceModel`・`upgradeChoiceModel`、`upgradeText.js` の `nextEnemyText`（最上部のゲージと同じ書き方） |
    | D11f（`resultLayout.js`・`resultView.js`・`resultText.js`） | 書き足した: `resultLayout.js` の `ResultLayout.buttons`（板の下に固定する）。もとから: `resultLayout.js` の先頭・`placeResultPieces`・`scrollThumb`・`resultHitTest`、`resultView.js` の先頭・`drawResultScreen`（見える範囲で切り抜く・つまみ）・`drawResultButton`。板の高さは値（`PANEL_H_RATIO`）。ほかは T14・T15 |
    | E-L405 | もとから: `titleText.js` の先頭・`resumePlaceText`（3択の段階は「STAGE 5・強化を選ぶ」） |
    | E-L406 | もとから: `titleView.js` の先頭・`drawTitle`（中断データがないときは null・配置の `resumeButton` があるときだけ描く・状態は変えない） |
    | E-L407 | 書き足した: `debugModeView.js` の先頭（何も import しない）。もとから: 先頭（右下に出す2行・出すかどうかは呼ぶ側が決める・状態は変えない）・各定数。「試遊で決め直す値」は予定として消す |
    | E-L408 | もとから: `debugText.js` の先頭・`DEBUG_TEXT`・各表・各関数（何も import しない） |
    | E-L409 | 書き足した: `debugLayout.js` の `DebugLayout` の型（強化の段は FPS のチェックボックスの上）。もとから: 先頭（import は `menuLayout.js` の `MENU_LAYOUT` だけ）・`AREA`・`DebugLayout`・`createDebugLayout`・`debugRuleLayout`・`DEBUG_FPS_POSITION`。下がる段数・個数は値（コードにある） |
    | E-L410 | もとから: `menuLayout.js` の先頭・`MENU_LAYOUT`（`upgradeArea`・`upgradeLine` を含む）。何も import しない |
    | E-L411 | もとから: `menuText.js` の先頭・`MENU_TEXT`（演出の速さの選択肢の文字は `settingsStore.js` の `BATTLE_SPEEDS`）・`volumePercentText` |
    | E-L412 | もとから: `creditText.js` の先頭（発注者はここだけを書き換える）・`CREDIT_LINES`（行を足せば窓に行が増える） |
    | E-L413 | 書き足した: `howToText.js` の先頭（何も import しない）。もとから: 先頭（設定の値を変えたら文章も手で直す）・`HOW_TO_ART_IDS`・`HOW_TO_ART_LABELS`・`HOW_TO_PAGES`（印の書き方・ページの追加・削除・並べ替え）・`HOW_TO_LABELS` |
    | E-L414 | 書き足した: `howToRichText.js` の先頭（何も import しない）。もとから: 先頭（印・割り付け・行頭禁止・ぶら下げ）・`wrapRichText`（1行に収まらないかたまりに限り1文字単位）・`drawRichLines` |
    | E-L415 | 書き足した: `howToArt.js` の `drawPlainTroop`（大きさが盤面と違うので直接描かれる）。もとから: 先頭（描く口は `spriteView.js`・`cardView.js`・`troopView.js` の export だけ・焼き付けの資源には触れない・止まった絵で状態は変えない）・各定数（区画に対する割合）・`drawHowToArt` |
    | E-L416 | もとから: `howToView.js` の先頭・`TONE_COLORS`（絵柄の色は `SUIT_LOOKS` から読む）・`drawParagraphs`（段落の間は半行）・`drawEnemyRows`・`drawButton`（押せないときは薄く） |
    | E-L417 | もとから: `resultView.js` の先頭・`PieceDrawer`・`PIECE_DRAWERS`・`drawPortraitsPiece`・`drawLostPiece`・`drawResultScreen`（状態は変えない）・`resultView.js` の `BUTTON_FILL_PRESSED`（L76。押している間のボタンの塗りの色（明るい）） |
    | E-L418 | もとから: `resultText.js` の先頭・`RESULT_TEXT`・`ResultModel`・`resultModel`（計算はしない） |
    | E-L419 | もとから: `resultLayout.js` の先頭・`ResultLayout`・`ResultPiece`・`createResultLayout`・`placeResultPieces`・`resultHitTest`・`scrollThumb`・`PORTRAIT_HORDE`・`LOST_HORDE`。何も import しない |
    | E-L421 | もとから: `scoreText.js` の先頭・`SCORE_ITEM_TEXTS`（識別子は `config.scoreItems` と同じ）・各関数（計算も足し算もしない・何も import しない・表にない識別子は Error） |
    | E-L436 | もとから: `upgradeChoiceLayout.js` の先頭・`createUpgradeChoiceLayout`・`upgradeChoiceHitTest`（何も import しない） |
    | E-L437 | もとから: `upgradeText.js` の先頭・`UPGRADE_SLOT_TEXT`・`UPGRADE_NONE_TEXT`・`eliteChanceText`・`elitePowerText`・`CHANCE_ACCENT_FROM`・`ChoiceText.titleAccent`・`repairChoiceText`・`nextEnemyText`・`takenUpgradeLines`（`game.takenUpgradeRows()` の結果）。精鋭の確率の金色の分かれ目の値は値（`CHANCE_ACCENT_FROM`） |
    | E-L438 | もとから: `upgradeChoiceView.js` の先頭（ルール層・anim は型の参照だけ）・`NEXT_ENEMY_HORDE`・`drawNextEnemy`（`drawEnemyPortrait` に渡す）・`UpgradeChoiceModel`（`titleAccent`）・`drawCard`（見出しの後ろに金色で続けて描く） |

    **発注者に確かめる箇所**: なし

    構文チェック: 変更した8ファイル（`debugModeView.js`・`howToRichText.js`・`howToText.js`・`howToArt.js`・`debugText.js`・`debugLayout.js`・`resultText.js`・`resultLayout.js`）すべてで `node --input-type=module --check < <ファイル>` が成功した。

    修正（E-L413 ほか）: `howToText.js` の先頭の責務定義の3行目末尾に「何も import しない。」を足した（E-L413 を「書き足した」に変更）。E-L417 の `drawResultButton` の記載を `resultView.js` の `BUTTON_FILL_PRESSED`（L76）に直した。D4d の `placeResultPieces` はコメントではなくコード（`resultLayout.js` L266-268）である旨を明記した。差分は8 files, 8 insertions(+), 8 deletions(-)。`howToText.js` の構文チェックは成功。

### タスク14: コメントを移す（シーンの盤面・攻防・3択・結果と、音・乱数・日付の補助）
*   **作業内容** :
    *   振り分けの表の `T14` の行を、対象11ファイルの先頭の責務定義・ドキュメントコメントと突き合わせた。`.js` の差分は10ファイルのコメント行の追加・書き換えのみ（`git diff --stat -- js/`: 10 files, 24 insertions(+), 10 deletions(-)。書き換えの10行は、既存の1行の末尾への付け足し。空行は足していない）。`UpgradeChoiceScene.js` は変えていない（もとから）。
    *   書き足した所: `BoardScene.js`（`init`・`update`・`showPlanningResult`・`onPointer`・`draw`）・`BattleShowScene.js`（`init`・`onPointer`・`draw`）・`boardFlow.js`（`introStageNumber`・`update` の `dt`）・`soundCues.js`（先頭）・`bgmCues.js`（先頭・`stopTitleBgm`・`playBattleBgm`）・`boardSelection.js`（先頭）・`rageMarkPick.js`（先頭）・`playRng.js`（先頭）・`dateSeed.js`（先頭）・`ResultScene.js`（先頭・`onPointer`）。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | B30k | もとから: `BattleShowScene.js` の `draw`（揺らさない・戦闘の段より手前）、`BoardScene.js` の `draw`（`drawBoard` の後に合図を描く）、`ResultScene.js`（盤面・攻防の演出のシーンの上に積む） |
    | B31a | もとから: `rageMarkPick.js` の `rageMarkPickOf`（激昂は赤・重なれば赤の1つだけ・親と子を持つ敵の怒りの局面はオレンジ・体が決まらなければ null）。色の値は T12 |
    | B31g | もとから: `BattleShowScene.js` の `init`（攻防の前の写しから1回だけ選ぶ・最後のうり坊が倒れてもオレンジは出ない）・`BoardScene.js` の `draw`（毎回選ぶ）。出す・消す動きは `rageMarkView.js`（T12） |
    | C8c | もとから: `Game.js` の `phase`（L125。通しの番号・フェーズの始まりを出したかの印は `boardFlow.js` の `introPhase`）、`boardFlow.js` の `introPhase`（フェーズの始まりを出したフェーズの番号）。「最上部と始まりの演出に出す番号は `battleTurn`」は `Game.js`（T2） |
    | C35g | もとから: `soundCues.js` の `ENEMY_ATTACK_SE`（表にない敵は攻撃の始まりの音を持たない。亡者を出す敵（`necromancer`）が表にないことをコードで確かめた） |
    | C39e | もとから: `boardFlow.js` の `update`（5. 段取りが止まっていて印が残っていれば `'mark'`・準備終了の前）、`BoardScene.js` の `update`・`releaseMarked` |
    | C42 | 書き足した: `boardSelection.js` の先頭（画面の操作の途中の状態はルール層の状態に入れず、シーンが持つ）。`BoardScene.js` の `selection` はもとから |
    | C44b | 書き足した: `playRng.js` の先頭（`createBoard` だけが呼ぶ・シーンの補助）・`dateSeed.js` の先頭（同じ）。もとから: `playRng.js` の先頭・`newPlayRng`（`Math.random` から1回だけ・新しいゲームの）、`dateSeed.js` の先頭・`seedOfDate`・`todaySeed`、`Game.js` の constructor（L86・89。種は乱数ではなく並びの決定には乱数を呼ばない）、`main.js` の `createBoard`（種と乱数を1回だけ作る） |
    | C47c | もとから: `BattleShowScene.js` の `update`（負けの結果が出たとき中断データを消してベストを記録し結果の画面へ渡す）・先頭 |
    | C53b | もとから: `BattleShowScene.js` の `update`（負けの結果で消す）、`BoardScene.js` の `init`（新しいゲームの直後に保存する）、`suspendStore.js` の `saveSuspend`（上書きで保存。L28）。`loadSuspend`・「はじめる」は T15 |
    | D3 | もとから: `boardFlow.js` の `canOpenMenu`（真になる間・偽になる間）、`BoardScene.js` の `onPointer`（`canOpenMenu` が真で TURN の区画のとき窓を積む） |
    | D5l | もとから: `boardFlow.js` の `enterSwitchedEnemy`（ステージの始まりを出したことにして出さず・戦闘の曲を流す） |
    | D6b | 書き足した: `bgmCues.js` の `stopTitleBgm`（「再開」でも止める。`TitleScene.js` の `enterBoard` が両方で `stopTitleBgm` を呼ぶことをコードで確かめた）、`ResultScene.js` の `onPointer`（「タイトルへ」で頭から・「もう一度」は盤面が自分で流す・BGM は負けた時点で止まっている）。もとから: `bgmCues.js` の `playTitleBgm`（同じ曲なら何もしない）、`ResultScene.js` の `onPointer`（「もう一度」はスタートの音）。ほかは T15 |
    | D6c | 書き足した: `bgmCues.js` の `playBattleBgm`（ステージの間はループで流れ続ける（ループはエンジンの決まり。`oz/ENGINE_API.md` 21章）・フェーズ・演出で途切れない・次の敵のステージの始まりでふだんの曲に戻る）。もとから: `bgmCues.js` の `battleBgmName`・`matchBattleBgm`・先頭、`boardFlow.js` の先頭・`resumeFrom`（曲の約束）・`update`（3・4）・`stageWaitMs`。`BATTLE_BGM`・`BGM_TIMING` は T15 |
    | D6d | もとから: `BattleShowScene.js` の `stopBgmOnKnockout`・`update`（HP が 0 で BGM を止める・演出が終わったとき1回だけ負けの音・敵を倒した音）、`soundCues.js` の `outcomeSeName` |
    | D7d | もとから: `boardFlow.js` の `update`（3・4）・`tap`・`entranceLook`（ステージの始まりを出す前の敵は描かない）。見た目は T11、長さ・入りは T8 |
    | D7e | もとから: `BoardScene.js` の `update`（`'turn'` で自動兵士を陣地に現す）・`draw`（フェーズの始まりを出すまで自動兵士の量を引く） |
    | D7g | もとから: `boardFlow.js` の `resumeFrom`・`isPending`・`tap`・`canOpenMenu`・`update`（4）、`BoardScene.js` の `update`（3択の段階なら3択の画面を積む）・`init`。書き足した: `BoardScene.js` の `init`（戻すときは中断データの消去もしない。`init` が `clearSuspend` を呼ばないこと・`clearSuspend` の呼び元が `BattleShowScene.js` の `update` と `suspendStore.js` だけであることを `grep` で確かめた） |
    | D9a | もとから: `boardFlow.js` の `update`（6）・`tap`、`BoardScene.js` の `update`・`startBattle`・`onPointer`（行動を使い切っていれば選択を外す） |
    | D9c | もとから: `boardFlow.js` の `update`（5）、`BoardScene.js` の `update`（全部止まってから `flow.update`・「混乱！」が消えるまで準備終了を待つ）・`releaseMarked`（空振りは何も見せない・「混乱！」の時計） |
    | D10a | もとから: `BattleShowScene.js` の `BattleShowOptions.waiting`・`waitingAuto`・`waitingElites`・`init`（時間割へ渡す）、`BoardScene.js` の `startBattle`。家の番号・`form` の段は T9 |
    | D10e | もとから: `BattleShowScene.js` の `update`（きっかけの効果音を鳴らす）、`soundCues.js` の `battleCueSeName`・`battleCueSeRate`・`HIT_CUE_TYPES`。ずれ・間隔は T9 |
    | D10m | もとから: `soundCues.js` の `ENEMY_ATTACK_SE`（鳴らさないもの）・`battleCueSeName`（`'enemyAttackStart'`）。鳴らす時は `battleCues.js` の `buildBattleCues`（T9）にもとから |
    | D10n | もとから: `BattleShowScene.js` の `boardLook`、`BoardScene.js` の `draw`（`boardLook()` を `drawBoard` に渡す）。`boardView.js` は T11 |
    | D10q | 書き足した: なし（`BattleShowScene.js` の `draw` に足した「最上部の HP の表示値」の文は、行っているのが `battleShowView.js` の `drawBattleShow` で守る側が別のファイルのため消した。下の「発注者に確かめる箇所」）。もとから: `onPointer`（早送り・スキップはない）・`goToNextPhase`（`Engine.popScene`） |
    | D11a | もとから: `BattleShowScene.js` の `update`・`goToNextPhase` |
    | D11b | もとから: `BattleShowScene.js` の `update`（内訳の動きを演出が終わった後に `dt` × 倍率で進める）・`onPointer`（出そろう前は何もしない）・`tally`。ほかは T8・T12・T13 |
    | D11c | もとから: `UpgradeChoiceScene.js` の先頭・`update`（演出の速さの設定には合わせない）・`finish`・`onPointer`、`BattleShowScene.js` の `goToUpgradeChoice`（BGM は止まったまま）。ほかは T8・T13 |
    | D11e | もとから: `BattleShowScene.js` の `update`（負けの結果が出ていれば中断データを消し・ベストを記録（デバッグでは記録しない）・結果の画面を積む。敵を倒したときは消さない） |
    | D11f | もとから: `ResultScene.js` の先頭・`init`・`onPointer`（押して同じボタンの上で離したときだけ・「もう一度」と「タイトルへ」の行き先・中身のスクロール）・`draw`（背面の盤面が描く）。ほかは T13・T15 |
    | D13c | もとから: `ResultScene.js` の `onPointer`（ボタンは `'up'`・中身は `'down'`・`'move'`・`'up'` でスクロール）、`BoardScene.js` の `onPointer`（`'down'` だけ処理する） |
    | D13e | もとから: `BoardScene.js` の `onPointer`（`'down'` → TURN の区画 → 札が動いている間の無視 → `flow.tap` → 行動を使い切っていれば選択を外す → 盤面の操作） |
    | D13f | 書き足した: `BoardScene.js` の `onPointer`（行動が残っていれば、玉と兵の動きの間は無視しない。無視するのが `animator.isBusy()`・`releaseShow.isHoldingCards()` だけであることをコードで確かめた）。もとから: `boardFlow.js` の `tap`・`isPending`（準備終了が出ているときのタップは BATTLE! を始める・合図の間・始まりの待ちの間・3択の間） |
    | D13h | もとから: `BoardScene.js` の `update`（`dt` をそのまま足し倍率は掛けない）、`BattleShowScene.js` の `init`・`update`（倍率を1回読み `dt` に掛ける・攻防の結果は変わらない） |
    | D13j | 書き足した: `soundCues.js` の先頭（連鎖・攻防のきっかけの音は `draw` では鳴らさず、鳴らす時は `BoardScene.js`・`BattleShowScene.js` の `update` のコメントを参照。「時計を進めた直後に…鳴らす」は `update` のコメントにもとから。呼び元が `BoardScene.js` の `update`・`BattleShowScene.js` の `update` で、`draw` に `playSe` が無いことを確かめた）、`bgmCues.js` の先頭（BGM は `update`・入力・`init`（タイトル）で流し・止め、`draw` では行わない。呼び元が `TitleScene.js` の `init`・`enterBoard`、`boardFlow.js` の `update`、`BattleShowScene.js` の `update` であることを `grep` で確かめた） |
    | D13k | 書き足した: `boardFlow.js` の `update` の `@param dt`（スタートの後の待ち時間と合図の時計は `dt` で数える）。もとから: `stageWaitMs`・`update` の本文（`banner.update(dt)`） |
    | E-L441 | 書き足した: `BoardScene.js` の `init`（配置へ渡す基本の行動回数と `per`・戻すときは消去もしない。「行動のゲージのブロックの数として」は資料にないので書かない）・`update`（`EnemyIdle` へ渡す体の数・攻城兵器の現れる動きの時計（`SiegeArrival`）も進める）・`showPlanningResult`（放つ演出の配置へ渡すゲージの識別子）・`onPointer`・`draw`（攻城兵器の現れる見た目）。もとから: 先頭・`BoardOptions`（`rules`・`rng`・`seed`・`suspend`・`createResult`・`createMenu`）・`destroy`・`releaseMarked`・`createUpgradeChoice`・`startBattle`・`draw`（`boardLook`・自動兵士の量・怒りマーク）。`createMenu` の中身（設定・強化・クレジット・DEBUG）は T15、`releaseShow.view` の `elites`（`game.eliteBoost()`）は `releaseShow.js`（T8）にもとから |
    | E-L442 | 書き足した: `BattleShowScene.js` の `init`（群れの敵の配置は `troopsFor` で引く）・`onPointer`（決着のタップでタイトルへ行く道はない）・`draw`（ラベルは戦闘の段がラベルの範囲を描き直すため演出の間はこちらが見える）。もとから: 先頭・`BattleShowOptions`・`boardLook`・`stopBgmOnKnockout`・`goToNextPhase`・`goToUpgradeChoice`・`update`・`init`（怒りマーク・倍率）。きっかけの音に渡す敵の種類・行動の中の種類は `soundCues.js` の `playBattleCueSe` の `@param` にもとから |
    | E-L443 | 書き足した: `rageMarkPick.js` の先頭（`enemyParts.js` の `enemySituationOf` と `rageMarkView.js` の `rageMarkBodyOf` だけを import。import 文で確かめた）。もとから: 先頭（状態を持たず乱数を呼ばず状態を変えない）・`rageMarkPickOf` |
    | E-L447 | もとから: `UpgradeChoiceScene.js` の先頭・`update`・`finish`・`onPointer`（`'down'` のみ・入りきった後）・`draw`（ゲームの状態は選ぶ操作でだけ変わる） |
    | E-L455 | 書き足した: `soundCues.js` の先頭（`Sound.playSe`・`Sound.seVolume` を触るのはここだけ。`grep` で確かめた）。もとから: 先頭・`PLANNING_SE`・`BATTLE_CUE_SE`（`strikeBlock`・`strikeCastle`・`siegeHit`・`siegeFire` は表そのもの）・`HIT_CUE_TYPES`（`siegeHit` を含む）・`chainSeRate`・`playMarkReleaseSe`・`ENEMY_ATTACK_SE`（猪の行は突進・大突進だけ・ゴーレムは `default` を持たず `tackle` だけ・引き方は `enemyShows.js` と同じ）・`DEFEAT_SE`・`setSeVolume`・`playSeVolumeCheckSe`・`battleCueSeRate`（`ENEMY_HIT_RATE`・なければ 1） |
    | E-L456 | もとから: `boardSelection.js` の先頭（選択の状態・タップに応じた遷移・ルール層の操作の呼び出し・表示用の値）。C42 の分は書き足した |
    | E-L457 | 書き足した: `boardFlow.js` の `introStageNumber`（番号が変わるたびに出すので同じ種類の敵が続いても毎回出る）・`update` の `dt`。もとから: 先頭・`resumeFrom`・`update`・`isTurnStartPending`・`enterSwitchedEnemy`・`matchRageBgm`・`tap`・`canOpenMenu`・`entranceLook`・`bannerLook` |
    | E-L458 | 書き足した: `playRng.js` の先頭（シーンの補助・`createBoard` だけが呼ぶ）。もとから: 先頭・`newPlayRng`（`Math.random` を呼ぶ唯一の所） |
    | E-L461 | 書き足した: `ResultScene.js` の先頭（ルールの判定・計算はしない）。もとから: 先頭・`ResultOptions`・`init`・`onPointer`・`draw`（描くのは `resultView.js` の `drawResultScreen`） |
    | E-L463 | 書き足した: `dateSeed.js` の先頭（シーンの補助・`createBoard` だけが呼ぶ）。もとから: 先頭（日付を読むのはこのファイルだけ・時間の経過には使わない）・`seedOfDate`・`todaySeed` |
    | E-L466 | 書き足した: `bgmCues.js` の先頭（どの曲が流れているかはエンジンが持つ）・`stopTitleBgm`（「再開」でも止める）・`playBattleBgm`。もとから: 先頭（`Sound` の BGM を触るのはここだけ・状態は持たない）・`battleBgmName`・`playTitleBgm`・`matchBattleBgm`・`stopBgmOnKnockout`・`setBgmVolume` |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | D10q（L227） | 「最上部の HP ゲージと数字は演出の HP の表示値で縮み・減る（敵の回復では増える）」（d5dd8cc L227） | `battleShowView.js` の `drawBattleShow` に「最上部の HP ゲージと数字は演出の HP の表示値（`look.enemyHp`・`look.castleHp`）で縮み・減る（敵の回復では増える）」と書く案。`battleShowView.js` の `drawBattleShow` のコメント（L105）にすでに敵の HP の分がある。足りないのは城の HP と「縮み・減る（回復では増える）」 | 描いているのは `battleShowView.js` の `drawBattleShow` で、`BattleShowScene.js` の `draw` はそれを呼ぶだけ（守る側が別のファイル）。`battleShowView.js` は T12 の受け持ちで、T12 の D10p の行（最上部のゲージ・人数の表示は揺れでは揺らさない）と並べて書くかどうかを決めたい |

    **修正**: diff 監査の指摘を直した。(1) `BoardScene.js` の `draw` の攻城兵器の文を「攻城兵器の現れる見た目（`siegeArrival.look`）も drawBoard へ渡す。」に直した。(2) `BattleShowScene.js` の `draw` の「最上部の HP ゲージと数字は…」の1文を消し、D10q を上の表へ移した。(3) `BoardScene.js` の `init` の行から「行動のゲージのブロックの数として」を外した。(4) `soundCues.js` の先頭の文を「連鎖・攻防のきっかけの音は draw では鳴らさない（鳴らす時は BoardScene.js・BattleShowScene.js の update のコメントを参照）。」に縮めた。(5) `BoardScene.update` のコメントに「攻城兵器の現れる動きの時計（SiegeArrival）も進める。」を1行足した。`git diff --stat -- js/` は 10 files, 24 insertions(+), 10 deletions(-)。構文チェック（`BoardScene.js`・`BattleShowScene.js`・`soundCues.js`）は成功した。

    構文チェック: 変更した10ファイル（`BoardScene.js`・`BattleShowScene.js`・`ResultScene.js`・`rageMarkPick.js`・`boardSelection.js`・`boardFlow.js`・`soundCues.js`・`bgmCues.js`・`playRng.js`・`dateSeed.js`）と変えていない `UpgradeChoiceScene.js` のすべてで `node --input-type=module --check < <ファイル>` が成功した。

### タスク15: コメントを移す（起動・タイトル・遊び方・メニュー・デバッグの部品・保存・音の設定・バーチャルパッド）
*   **作業内容** :
    *   振り分けの表の `T15` の行を、対象のファイルの先頭の責務定義・ドキュメントコメントと突き合わせた。`.js` の差分は14ファイルのコメント行だけ（新しい行の追加 18 行・既存の文の後ろへの付け足し 6 行。`git diff` で数えた）。`tools/makeSounds.mjs` は読むだけで変えていない。手順のブロックは置いていない（`drawDebugModeLayer`・`createMenuTabs` の決まりは、どちらももとから書いてあった）。
    *   書き足した所: `js/main.js` の先頭・`BootScene.js` の先頭・`HowToScene.js` のクラスのコメント・`TitleScene.js` の `init`・`onPointer`・`MenuScene.js` の `onPointer`・`debugTab.js` の `TURN_SLIDER`・`buildDebugTab`・`debugRuleSliders.js` の `addRuleSlider`・`addRuleSliders`・`boardDebug.js` の `BoardDebug`・`settingsStore.js` の先頭・`SETTINGS_STORAGE`・`writeValue`・`suspendStore.js` の先頭・`saveSuspend`・`bestStore.js` の先頭・`dragScroll.js` の先頭・`soundConfig.js` の先頭・`SE_VOLUME`・`BGM_VOLUME`・`virtualPadConfig.js` の `VIRTUAL_PAD_LAYOUT`。
    *   `TitleScene.js` の `init` に足した「曲はループで流れ、遊び方の画面との行き来では途切れず頭に戻らない」は、`ResultScene.js` の `onPointer` の「「タイトルへ」で戻るとタイトルの曲が頭から流れる」とは別の事実（結果の画面から戻る道は `TitleScene.js` に書かず、`ResultScene.js` に任せた）。

    | 振り分けの表の行 | 結果 |
    | --- | --- |
    | A7 | もとから: `js/main.js` の先頭（起動の直後の FPS の表示の消去）・末尾の `Engine.fpsVisible = false` のコメント |
    | B30a | もとから: `js/main.js` の `screen`（縦長・論理解像度） |
    | C33c（`createDebugBoard`） | もとから: `js/main.js` の `debugRules`（最初のデバッグのゲームで作り、ページを読み込み直すまで持つ・保存しない）・`createDebugBoard`（最初の1回だけ作り、盤面へ `rules` として渡す）。ふつうのゲームはいつも `RULES`: `BoardScene.js` の `BoardOptions.rules`（T14）にもとから |
    | C46 | 書き足した: `settingsStore.js` の `SETTINGS_STORAGE`（中断データやベストの名前を足しても `version` は上げない・足した名前は `defaults` に足す・中断データの形の版は `SUSPEND_VERSION`）・先頭（設定の値の持ち主はここだけ・中断データは混ぜない）・`writeValue`（設定で `Storage.set` を呼ぶのはこの関数だけ。`grep` で確かめた）。もとから: `js/main.js` の末尾の準備（3つの名前を1つの `Storage` に開く・`key`・`version` は設定のまま）、`settingsStore.js` の先頭・`writeValue`（デバッグのときは保存せず持つ）、`suspendStore.js`・`bestStore.js` の先頭（デバッグのときは保存も読み込みもしない）。`version` の値「1」は値（コードにある。`settingsStore.js:36`）なので書かない |
    | C47a | もとから: `bestStore.js` の先頭（唯一の所）・`BEST_NAME`・`BEST_DEFAULTS`（`js/main.js` が `defaults` に足す: `js/main.js` の末尾の準備）・`recordBestScores`（保存は1回・戻り値の形・デバッグは `null`）、`rules/bestScores.js` の `updateBestScores`（同じ点は更新しない・保存された日付が今日と違えば今日のベストは 0）。「低い点は更新しない」は守る側が `bestScores.js`（このタスクのファイルでない）なので下の表へ |
    | C49b | 書き足した: `suspendStore.js` の `saveSuspend`（呼ぶのは4か所だけ。`grep` で `saveSuspend(` の呼び出しが `BoardScene.js` の `init`・`BattleShowScene.js` の `goToNextPhase`・`goToUpgradeChoice`・`UpgradeChoiceScene.js` の `finish` の4か所だけであることを確かめた） |
    | C53b（`loadSuspend`） | もとから: `suspendStore.js` の `loadSuspend`（合わないときはその中断データだけを消して `null`・デバッグでは `null`）、`BattleShowScene.js` の `update`・`BoardScene.js` の `init`（T14）。「「はじめる」は確かめずに新しい盤面を作り、`BoardScene.init` の保存が上書きする」は下の表へ |
    | D2a | 書き足した: `BootScene.js` の先頭（最初の入力を受けて音を鳴らせるようにする・BOOT では音を鳴らさない）。もとから: `js/main.js` の先頭・`config`（画面の流れ・BOOT へは戻らない）・`createBoot`・`createTitle`・`createResult`（「もう一度」は `createBoard`）、`BootScene.js` の先頭・`BootOptions.next` |
    | D2b | 書き足した: `TitleScene.js` の `init`（曲はループで流れ、遊び方の画面との行き来では途切れず頭に戻らない）・`onPointer`（「設定」で積んでもタイトルの曲は途切れない）。もとから: `TitleScene.js` の先頭・クラスのコメント（ボタンの並び・中断データがあるときだけ「再開」・Enter・Space の振り分け・「設定」は押して離したときにメニューを積む・`init` で1回だけ読む）・`this.suspend`・`init`・`enterBoard`（曲を止める → スタートの音 → `Engine.changeScene`）・`onKeyDown`、`titleText.js` の「STAGE N・強化を選ぶ」（T13）。橙の色・ボタンの位置は描く側（`titleView.js`・`layout.js`） |
    | D2c | もとから: `js/main.js` の `createBoard`（今日の日付の種を1回だけ・プレイ用の乱数も1回だけ・両方の盤面へ渡す）・`createResumedBoard`（日付の種も乱数も新しく作らない）、`dateSeed.js` の先頭（日付を読むのはこのファイルだけ）、`rules/starDraw.js`（同じ日付なら同じ並び） |
    | D2d | 書き足した: なし。「タイトル画面からだけ開く」は `js/main.js`（L2・L155）にもとからあるので `HowToScene.js` には書かない。もとから: `HowToScene.js` の先頭・`init`（1ページ目から）・`onPointer`・`onKeyDown`（← →・Escape）、`js/main.js` の `createHowTo`（新しい画面は1ページ目から）、`howToText.js` の「4ページ目」（T13） |
    | D3 | 書き足した: `MenuScene.js` の `onPointer`（ポインタを種類によらずそのまま窓へ渡す）。もとから: `MenuScene.js` の先頭・クラスのコメント（積んでいる間は下の `update` が止まり入力も届かない）・`close`（1回だけ外す）・`onKeyDown`（Escape）、`menuTabs.js` の先頭・`createMenuTabs`（設定・間に入れるタブ・クレジットの順。DEBUG タブは呼ぶ側が一覧の後ろに足す）、`upgradeTab.js` の先頭・`buildUpgradeTab`（行の数は強化の種類の数）、`js/main.js` の `createMenu`（強化タブなし）・`createBoardMenu`（設定・強化・クレジット）・`createDebugMenu`（並びは 設定・強化・クレジット・DEBUG）、`boardFlow.js` の `canOpenMenu`（T14）、開くたびに先頭の「設定」: もとから `js/main.js`（開くたびに新しい窓。L104・L112・L121）・`menuTabs.js` の `createMenuTabs`（「設定」が先頭の並び。L83）、`upgradeText.js` の `takenUpgradeLines`（取った回数で判定・「まだ強化を取っていません」。T13） |
    | D4a | もとから: `js/main.js` の `isDebugQuery`（真・偽の例・同じ名前が2つあるときは初めの値）・`config` の `debug`（URL を読むのはここだけ） |
    | D4b | もとから: `js/main.js` の `createBoard`（`Engine.debug` が真のとき）、`debugModeLayer.js` の `drawDebugModeLayer`・先頭、`settingsStore.js` の `writeValue`（コメントにはない。`Engine.debug` を読むのはここだけであることを `grep` で確かめた）、`suspendStore.js` の `saveSuspend`・`loadSuspend`・`clearSuspend`・`writeSuspend`、`bestStore.js` の `recordBestScores`。`js/scenes/` で `Engine.debug` を読むコードはこの一覧と同じ（`grep` で確かめた） |
    | D4c | もとから: `debugModeLayer.js` の `drawDebugModeLayer`（いちばん下に積まれるシーン（`Engine.changeScene` で切り替わるシーン）の `draw` の頭でレイヤーごとに呼ぶ・上に積むシーンからは呼ばない）・`DEBUG_MODE_LAYER`・先頭、`js/main.js` の `config.layers`。「足すときは `draw` の頭で呼ぶ」は、この決まりが `Engine.changeScene` で切り替わるシーン全部に係る書き方なので書き足さなかった。呼んでいるシーンは `BootScene`・`TitleScene`・`HowToScene`・`BoardScene` の4つ（`grep` で確かめた） |
    | D4d | もとから: `js/main.js` の `Engine.fpsVisible = false` のコメント・`createBoard`（デバッグのゲームも `newPlayRng` を使う）、`settingsStore.js`・`suspendStore.js`・`bestStore.js` の先頭（デバッグのときは保存しない）、`suspendStore.js` の `loadSuspend`（デバッグは `null`）・`TitleScene.js` の先頭・`onKeyDown`（中断データがなければ「はじめる」）。結果の画面のベストの欄の文字は `resultText.js`（T13） |
    | D4e | もとから: `js/main.js` の `createBoard`（デバッグのときだけ `createDebugBoard`）・`createDebugMenu`（デバッグのゲームの盤面だけが使う）・`createBoardMenu`（デバッグでないふつうの盤面が使う） |
    | D5a | もとから: `js/main.js` の `createBoard`・`createDebugBoard`・`createDebugMenu`（標準のタブの一覧の後ろに DEBUG タブ）・`createMenu`（タイトルは強化タブなし）、`boardDebug.js` の `BoardMenuTarget`、`BoardScene.js` の `BoardOptions.createMenu`（TURN の区画で盤面の部品を渡して積む。T14） |
    | D5b | もとから: `debugTab.js` の `TROOP_SLIDER`（上限は目安・強化で超えうる・超えた値はつまみが端で数は値のまま・数を変えるとそのゲージの精鋭がなくなる・今の値のままなら何も変わらない）、`boardDebug.js` の `setTroops`（ゲージと陣地の兵の数をそろえる・その種類の精鋭はなくなる） |
    | D5c | 書き足した: `debugTab.js` の `buildDebugTab`（先の並びの一覧の1行は `lineupRowText(debug.stageLineupRow(i))` の文字で、描くたびに読むだけ）。もとから: `debugTab.js` の `STAGE_STEPS`（ステージを移るボタンの移る数）・先頭（ステージのボタンの下に先の並びの一覧）、`boardDebug.js` の `moveStage`（1 より前には戻れない）・`stageLineupRow`、`debugControls.js` の `moveStage`（上の限りはない）。20 行・1行の高さ・下がる量・行の文字は `debugLayout.js`・`debugText.js`（T13）。「試遊で決め直す値」は消すだけ（予定） |
    | D5e | 書き足した: `debugTab.js` の `TURN_SLIDER`（`config.js` の `rage` を変えたら見直す）。もとから: `TURN_SLIDER`（DEBUG タブのスライダーの範囲でルールの値ではない・激昂の始まるターンのスライダーの上限から10ターン先まで試せる範囲）、`debugLayout.js` の `battleTurnY`（次の行動の選択肢の下。T13） |
    | D5g | 書き足した: `debugTab.js` の `buildDebugTab`（強化の「{名前} を取る（今 N 回）」は強化の一覧から組み立てる・種類を足しても書き足さない）。もとから: `debugTab.js` の `buildDebugTab` の `@param close`（「3択を出す」が成り立ったときに窓を閉じる）、`BoardScene.js` の `update`（3択の段階なら積む。T14）、`boardDebug.js` の `upgradeIds`・`addUpgrade`（上限に着いていれば何もしない）・`clearUpgrades`・`openUpgradeChoice`。ほかは T7・T13・T3 |
    | D5h | もとから: `debugTab.js` の先頭（強化の段・FPS の下に焼き付けで描くかのチェックボックス）・`buildDebugTab`（FPS の表示のチェックボックスと値・「焼き付けで描く」のチェックボックス） |
    | D5i | 書き足した: `debugRuleSliders.js` の `addRuleSlider`（項目名の横に効く時期の文字を出す）・`addRuleSliders`（組の見出しは、敵の組は敵の名前、城・★の抽選・激昂は `ruleGroupText` の文字。`debugRuleItems.js` の組（`castle`・`stageStars`・`rage`）で確かめた）。もとから: `debugRuleSliders.js` の先頭（ルール層は import しない・値の変更は debug の操作の口でだけ）・`RULE_SLIDERS`（DEBUG タブのスライダーの範囲・`config.js` の値を範囲の外にしたら見直す・最大 HP は刻み 2・激昂の上がる量は刻み 10）・`unitRange`（1体のポイントの刻み）・`RULE_FORMATS`・`addRuleSliders`（元に戻すボタン・組の見出し・スライダー）。値の文字の例（「8%」「20%」「30%」）は値（コードにある。`config.js` と `RULE_FORMATS`）なので書かない。ほかは T7・T13 |
    | D5j | 書き足した: `boardDebug.js` の `BoardDebug`（`Sound` は呼ばない。import が無いことを確かめた）。もとから: `boardDebug.js` の先頭・`BoardDebug`（読む口は状態を変えない・操作の口はルール層の操作でだけ状態を変える）、`debugRuleSliders.js` の先頭（値の変更は debug の操作の口でだけ）、`debugTab.js` の先頭（ルール層は import しない） |
    | D5k | もとから: `boardDebug.js` の `setBattleTurn`（見た目は描くときにルール層を読んで合う・曲だけ `matchRageBgm` で合わせる・変わったときだけ）・`setRuleValue`・`resetRuleValues`。ほかは T7 |
    | D5l | 書き足した: `debugTab.js` の `buildDebugTab`（兵の数の見出しは、兵が動いている間は変えられないと知らせる文字になる）。もとから: `boardDebug.js` の `troopsLocked`・`setTroops`（兵が動いている間は何もしない）・`switchEnemy`・`moveStage`（ステージの始まりを出さずに戦闘の曲を流す）、`boardFlow.js` の `enterSwitchedEnemy`（T14）。ほかは T7 |
    | D6a | 書き足した: `soundConfig.js` の `SE_VOLUME`・`BGM_VOLUME`（保存の初期値として `settingsStore.js` が使う）、`BootScene.js` の先頭（BOOT では音を鳴らさない）。もとから: `js/main.js` の末尾の準備のコメント（`Storage.open`・`key`・`version` は設定のまま・保存された音量の反映・効果音と BGM の読み込みを終えてから `Engine.start`）・`Engine.fpsVisible = false` のコメント（デバッグでは FPS を左上に出した状態で始まるため・出し入れは DEBUG タブから）、`soundConfig.js` の `SOUND_FILES`・`BGM_FILES`（同じ `Assets.load` の `sounds` に渡す）、`SUSPEND_DEFAULTS`・`BEST_DEFAULTS`（各ファイル） |
    | D6b | 書き足した: `TitleScene.js` の `init`（曲はループで流れ、遊び方の画面との行き来では途切れず頭に戻らない）、`HowToScene.js` のクラスのコメントの末尾（効果音は鳴らさない）。もとから: `TitleScene.js` の `init`（同じ曲が流れていれば何もしない）・`enterBoard`、`bgmCues.js` の `stopTitleBgm`、`ResultScene.js` の `onPointer`（「タイトルへ」で頭から・「もう一度」はスタートの音。T14）。結果の画面から戻るときの文は `TitleScene.js` に書いていない（`ResultScene.js` と重ねないため） |
    | D6c | もとから: `soundConfig.js` の `BATTLE_BGM`（敵の種類によらず同じ）・`BGM_FILES`・`BGM_TIMING`（`startToStageMs`・`rageFadeMs`）、`bgmCues.js`・`boardFlow.js`（T14） |
    | D11f（`dragScroll.js`） | もとから: `dragScroll.js` の先頭・`DragScroll`・`begin`・`move`・`end` |
    | D13c | 書き足した: `MenuScene.js` の `onPointer`（種類によらずそのまま窓へ渡す）。もとから: `BootScene.js` の `onPointer`（押して離したとき）・`TitleScene.js` の `onPointer`（押して同じボタンの中で離したとき）・`HowToScene.js` の `onPointer`（同じ）。`ResultScene`・`BoardScene` は T14 |
    | E-L250 | 書き足した: `js/main.js` の先頭（ルール・描画・シーンの中身は書かない・`Sound` は直接書かず `settingsStore.js` の口を呼ぶ・日付も `Math.random` も読まない）。もとから: `js/main.js` の先頭・各関数・`config`（URL を読むのはここだけ・`Engine.debug` で `createDebugBoard` を選ぶ・起動の直後に FPS の表示を消す・`createDebugBoard` が写しを作る） |
    | E-L444 | 書き足した: `TitleScene.js` の `init`・`onPointer`（D2b・D6b と同じ）。もとから: 先頭・`TitleOptions.resume`・`startGame`・`resumeGame`・`onKeyDown`・`draw`（`DEBUG MODE`）、`js/main.js` の `createBoard`（デバッグのときはデバッグの盤面）、`suspendStore.js` の `loadSuspend`（デバッグでは `null`） |
    | E-L445 | 書き足した: `HowToScene.js` のクラスのコメントの末尾（効果音は鳴らさない）。もとから: 先頭・`draw`（`DEBUG MODE`・描くのは `howToView.js`） |
    | E-L446 | もとから: `MenuScene.js` の先頭・`MenuTab`・`MenuOptions`・`init`・`close`・`onKeyDown`（タブの中身は呼ぶ側から受け取る・`close` も渡す・1回だけ外す）。ポインタの扱いは D13c で書き足した |
    | E-L448 | もとから: `upgradeTab.js` の先頭（読むだけ・描くたびに状態から読む）・`buildUpgradeTab`（行の数は強化の種類の数）。「まだ強化を取っていません」は取った回数で判定: `upgradeText.js` の `takenUpgradeLines`（T13） |
    | E-L449 | もとから: `menuTabs.js` の先頭・`createMenuTabs`（設定・間に入れるタブ・クレジットの順・後で DEBUG タブなどを足すときは呼ぶ側（`main.js`）がこの配列の後ろに足す・`innerTabs` は設定とクレジットの間に入れるタブ）・`buildSettingsTab`・`buildCreditsTab` |
    | E-L450 | もとから: `debugModeLayer.js` の先頭（`Scene` を継承しない）・`DEBUG_MODE_LAYER`・`drawDebugModeLayer`（D4c と同じ） |
    | E-L451 | 書き足した: `debugTab.js` の `buildDebugTab`（先の並びの一覧の1行の読み方・敵の選択肢の列は敵の数に応じた段ごとに足す・強化のボタンは一覧から組み立てる・`Engine.fpsVisible`・`Engine.fpsPosition` への代入はチェックボックスの `write` の中だけ（ほかに `js/main.js`）。`grep` で確かめた）・`TURN_SLIDER`（`config.js` の `rage` を変えたら見直す）。もとから: 先頭・`TROOP_SLIDER`（`config.js` の値を変えたら見直す・今の値のままなら何も変わらない）・`TURN_SLIDER`（DEBUG タブの値でルールの値ではない）・`STAGE_STEPS`・`MINION_STEP`・`STOCK_STEP`・`buildDebugTab`（「焼き付けで描く」を `troopBakes.js` の設定につなぐ・最後にルールの値の並び） |
    | E-L452 | 書き足した: `debugRuleSliders.js` の `addRuleSlider`・`addRuleSliders`（D5i と同じ）。もとから: 先頭（ルール層は import しない）・`RULE_SLIDERS`（DEBUG タブのスライダーの範囲・`config.js` の値を範囲の外にしたら見直す）・`unitRange`・`RULE_FORMATS`・`addRuleSliders` の `@param ruleTop`（`createDebugLayout` の値）。値の文字の例（「8%」「20%」「30%」）は値（コードにある。`config.js` と `RULE_FORMATS`）なので書かない |
    | E-L453 | 書き足した: `boardDebug.js` の `BoardDebug`（`Sound` は呼ばない）。もとから: 先頭・`BoardMenuTarget`・`BoardDebug`（持つのは参照だけ・見た目は anim・段階の管理の口で合わせる）・`setRuleValue`・`resetRuleValues`・`setBattleTurn`（`matchRageBgm`）・`switchEnemy`・`moveStage`（`enterSwitchedEnemy`）・`stageLineupRow`・`setTroops`・各操作の口 |
    | E-L454 | 書き足した: `settingsStore.js` の先頭（設定の値の持ち主はここだけ・中断データは混ぜない）・`writeValue`（設定で `Storage.set` を呼ぶのはこの関数だけ）・`SETTINGS_STORAGE`（C46 と同じ）。もとから: 先頭（値の表・保存の設定・`Sound` は import しない）・`VOLUME_RANGE`・`BATTLE_SPEEDS`・`DEFAULT_BATTLE_SPEED`・`readVolume`・`battleSpeedId`（壊れた値は初期値）・`unsavedValues`（デバッグでは保存せず持つ）。2章の側は T18 |
    | E-L459 | 書き足した: `suspendStore.js` の先頭（シーンの補助・`Scene` を継承しない）・`saveSuspend`（呼ぶのは4か所だけ）。もとから: 先頭（唯一の所・デバッグのときは保存も消去も読み込みもしない・設定の値は扱わない・`Engine.debug` は `Engine.start` の後だけ読めるのでシーンからだけ呼ぶ）・`SUSPEND_DEFAULTS`・`writeSuspend`（保存の値を書く唯一の関数）・`loadSuspend`（`readSuspendData` に通し、合わなければその中断データだけを消して `null`）・`clearSuspend` |
    | E-L460 | 書き足した: `bestStore.js` の先頭（シーンの補助・`Scene` を継承しない）。もとから: 先頭（唯一の所・デバッグのときは読み書きしない・値の形・書き換えは `rules/bestScores.js` の持ち分・シーンからだけ呼ぶ）・`BEST_NAME`（このファイルだけが使う）・`BEST_DEFAULTS`・`recordBestScores`（読む → `updateBestScores` → 書く・戻り値・デバッグは `null`） |
    | E-L462 | 書き足した: `dragScroll.js` の先頭（シーンの補助・`Scene` を継承しない）。もとから: 先頭（状態と操作・何も import しない純粋な状態）・`DragScroll`（`offset`・`dragging`・`lastY`・`begin`・`move`・`end`・上端 0 と下端 `max` で止まる） |
    | E-L464 | 書き足した: `soundConfig.js` の先頭（`ENEMY_HIT_RATE` も持つ）・`SE_VOLUME`・`BGM_VOLUME`（保存の初期値として `settingsStore.js` が使う）。もとから: 先頭（効果音・BGM の名前とパス・音量の初期値・フェードと待ち時間・戦闘の曲の表・連鎖の音程）・`SOUND_FILES`（`ready`・`battleStart` は今はどちらも仮に行動終了の音のファイル）・`BGM_FILES`（`SOUND_FILES` と名前を重ねない）・`BATTLE_BGM`（敵の識別子は持たない）・`ENEMY_HIT_RATE`（表にない敵は 1）・`BGM_TIMING`・`CHAIN_PITCH`。「`turnEnd` の名前はなくなった」は消すだけ（経緯）。オーガ 0.7 は値（コードにある。`soundConfig.js:75`）なので書かない |
    | E-L465 | 消すだけ（`tools/makeSounds.mjs` の先頭に同じ中身がある: 仮の効果音の合成・`win`・`lose`・`start` などの mp3 は作らない・`assets/sounds/` に書き出す・外部パッケージ不要）。このファイルは変えていない |
    | E-L469 | もとから: `js/main.js` の先頭・各関数（`createBoard`・`createResumedBoard`・`createDebugBoard`・`debugRules`・`createResult`・`createHowTo`・`createMenu`・`createBoardMenu`・`createDebugMenu`・`createTitle`・`createBoot`）・`config`（最初のシーン・レイヤー・`virtualPad`・`debug`）・末尾の準備・`Engine.fpsVisible = false` のコメント。「`Sound` は直接書かない」「日付も `Math.random` も読まない」は先頭に書き足した（E-L250）。「ふつうの盤面は `rules` を渡さず、いつも `RULES`」は `BoardScene.js` の `BoardOptions.rules`（T14） |
    | E-L470 | 書き足した: `BootScene.js` の先頭（D2a と同じ）。もとから: 先頭・`BootOptions.next`・`draw`（`DEBUG MODE`）。決着後に BOOT へ戻らない: `js/main.js` の `config` |
    | E-L471 | 書き足した: `virtualPadConfig.js` の `VIRTUAL_PAD_LAYOUT`（末尾に「（操作はタップとドラッグだけ）」）。もとから: 同じ `VIRTUAL_PAD_LAYOUT`（配置は 1280×720 のときに決めたまま・縦画面では未調整・`virtualPad` は `false`）、`js/main.js` の `config.virtualPad` のコメント（`false` にすると表示も画像の読み込みもしない）、`virtualPadView.js` の先頭・`loadVirtualPadImages`・`drawVirtualPad`（`virtualPadView.js` には同じ文を重ねて書かなかった） |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | C53b（L207） | 「「はじめる」は確かめずに新しい盤面を作り、`BoardScene.init` の保存が上書きする。」 | `TitleScene.js` の `startGame` のコメントに「確かめずに新しい盤面を作り、`BoardScene.init` の保存が上書きする。」を足す案（または `loadSuspend` のコメント） | 「確かめずに」の対象が文だけでは読めない（コードでは `TitleScene.init` が中断データを `loadSuspend` で読み、合わないものはそこで消える。「はじめる」はその結果を使わずに新しい盤面を作る）。元の言い回しと中身が違って見える |
    | C47a（L200） | 「同じ点・低い点は更新しない（NEW にならない）」 | `rules/bestScores.js` の `updateBestScores` に「低い点も更新しない」を足す案（今は「同じ点は更新しない（NEW にしない）」だけ） | 守る側が `bestScores.js` で、このタスクのファイルでない |

    **修正（diff 監査の指摘）**: (1) `HowToScene.js` の先頭の4行目を消し（3行以内）、「効果音は鳴らさない。」をクラスのコメント（L19）の末尾へ移した。(2) 要件3の表から C46・D5i・E-L452・E-L464 を外し、結果の表に「値（コードにある）なので書かない」と書いた。(3) `virtualPadConfig.js` の先頭の足した行を消し、「（操作はタップとドラッグだけ）」を `VIRTUAL_PAD_LAYOUT` のコメントの末尾へ移した。(4) D3 に開くたびに先頭の「設定」の根拠を書いた。(5) D4b の `writeValue` の記載を `grep` で確かめた事実として書き直した。(6) 5章のタスク15の目視確認の `init` の1行を「残す」に直した。修正後の `git diff --stat -- js/`: 14 files, 24 insertions(+), 6 deletions(-)。`HowToScene.js`・`virtualPadConfig.js` の構文チェックは成功した。

    構文チェック: 変更した14ファイル（`js/main.js`・`BootScene.js`・`TitleScene.js`・`HowToScene.js`・`MenuScene.js`・`debugTab.js`・`debugRuleSliders.js`・`boardDebug.js`・`settingsStore.js`・`suspendStore.js`・`bestStore.js`・`dragScroll.js`・`soundConfig.js`・`virtualPadConfig.js`）を `node --input-type=module --check < <ファイル>` で確かめ、すべて通った。変えていない `menuTabs.js`・`upgradeTab.js`・`debugModeLayer.js`・`virtualPadView.js` は構文チェックの対象外。

### タスク16: 発注者の確認（承認ポイント）
*   **作業内容** :
    *   発注者の採否: 全件 推奨どおり（2026-11-30）。下の表の『推奨』の列が採否。

#### A. 設定の値・今の列挙・測定値（設定を変えると古くなる）— 推奨はすべて「消す」

設定（`config.js`）やコードが正になっているので、資料にあった「今は〜」の数や敵の名前の並びは書かない、という扱いにそろえます。

| # | 箇所 | 資料の内容（要約） | 採否（推奨どおり） |
| --- | --- | --- | --- |
| 1 | C11c | 防御を持つ敵・持たない敵の名前の列挙（資料の中でも2か所で食い違い、今の設定とも合わない） | 消す |
| 2 | C23 | 防御の抽選をする敵・しない敵（行動名つき）の列挙 | 消す |
| 3 | C13 | 「ゴブリン・オーガ・ネクロマンサーは 100%（毎ターン張る）」 | 消す |
| 4 | C16 | 「今の狼の群れは溜めの長さが 1」 | 消す |
| 5 | C38h | 遊び方の4ページ目の敵の段は「今はゴブリン・巨人・ドラゴンだけ」（「任意」までは書いた） | 消す |
| 6 | C41b | 兵士の枠の「今の6行」の数（「3つのゲージはすでに使われている」は書いた） | 消す |
| 7 | C38c ほか | DEBUG の「兵器の 8 本」の本数 | 消す |
| 8 | E-L276 | 強化の効き方の表は「今は11種」 | 消す |
| 9 | C40d | 今の設定で各枠が3択に入る確率（≈54.3%・≈81.9% など） | 消す |
| 10 | C40g | DEBUG の「取る」は 5% | 消す |
| 11 | C11e | ステージ1は必ず★1、★3 8%・★2 30% ずつ上がる、強敵は2〜4ステージおき、★2→★3 の2連続がありうる | 消す |
| 12 | C11h | ★1では同じ動き・同じ敵が隣り合わず、ステージ1〜3は3つの動きが1回ずつ（「同じ動きが続かない」はもとから書いてある） | 消す |
| 13 | C34a | 猪の親子の「親は中くらいの絵1体・子はうり坊の群れ（1体1ポイント）」 | 消す |
| 14 | C34b | 「猪の親子は childPercent 50 なので奇数なら親が1多い」（式はもとから書いてある） | 消す |
| 15 | C34d | 猪の親子のどのターンが親先・子先か（設定の hitOrder の値） | 消す |
| 16 | C35e | 「今の設定ではどちらか一方だけを持つ」（足し合わせになることはもとから書いてある） | 消す |
| 17 | C36e | 溜める敵の数値の例（ステージ1で溜め18・体当たり23 など） | 消す |
| 18 | C37a | 侵略軍の行動（steady＋defense）と狙い「守りながら、剣で壊せ」 | 消す |
| 19 | C37i | 兵器の HP・威力のステージごとの値（15・23・44 など） | 消す |
| 20 | D10h | 消し合いの例「オーガ（2ポイント）なら盾の兵2体と組」（「全部1ポイントなら1対1」はもとから書いてある） | 消す |
| 21 | B25b | 絵の敵・群れの敵の名前の列挙（敵の一覧は `enemyFigures.js`・`hordeSkins.js` にある） | 消す |
| 22 | B25c | スプライトの絵の範囲と bounds の差の説明（ゴーレム・ネクロマンサーなどは今の素材と大きく食い違う） | 消す |
| 23 | B25d・B29 | 各スプライトが「仮」「◯のコピー」などの由来（今の素材ファイルのヘッダと食い違う。由来はヘッダにある） | 消す（ただし `SPRITE_IDS` に「`soldier` は自軍の兵の体」だけは**書く**。資料の「敵の側の兵の体」はコードと違う） |
| 24 | B26b | カードの枠の「今の見た目を写したもの」 | 消す |
| 25 | B27b | ロゴ・数字が「手で書いた仮」（今の素材は `digit_0`・`digit_8` 以外は仮でない） | 消す |
| 26 | C35j | ネクロマンサー戦で同時に見える体の数の測定値（521 など）と「重さは試遊で見る」 | 消す |
| 27 | C37h | 兵器つきの攻防の体の数の測定値（551 など）と「**発注者の判断待ち**」「実機の重さは未測定で試遊で見る」 | 消す（判断待ちの件は、完了報告の「設計への申し送り」で現場設計に戻す） |

#### B. 経緯の言い回し（「前は〜」「導入前と同じ」など）

| # | 箇所 | 資料の内容（要約） | 採否（推奨どおり） |
| --- | --- | --- | --- |
| 28 | C38j・C38k・C38l・C38m・C38i | 「版 N で足したので、〜を足すだけでは版は上げない」→「〜を足すだけでは `SUSPEND_VERSION` は上げない」とだけ書いた（実施済み） | このままでよい |
| 29 | C38n | 列の印も同じく「印の種類を足すだけでは `SUSPEND_VERSION` は上げない（形の確かめは `isColumnMarkShape`）」 | 書く（28 とそろえる） |
| 30 | E-L275 | 「抽選を呼ぶ順・回数は乱数の替え前と同じ」 | 消す |
| 31 | C40d2 | 「強化を取らないゲームの攻防・予告・乱数の呼び出しは強化の導入前と同じ」 | 消す |
| 32 | C40h | 「確率0のゲージでは乱数を呼ばないので…今までと同じ」（「確率0では呼ばない」はもとから書いてある） | 消す |
| 33 | C24a | 「21 ターン目以降も防御はふつうどおり」（21 は設定の 16 と合わない。「防御に倍率をかけない」はもとから書いてある） | 消す |

#### C. 資料の言い方とコードが食い違う・言い換えが要るもの

| # | 箇所 | 資料の内容（要約）と食い違い | 採否（推奨どおり） |
| --- | --- | --- | --- |
| 34 | C40g | 精鋭の能力「確率0の**スート**の能力は出ない」。コードの意味では「ゲージ」 | 書く：「確率 0 のゲージの能力は出ない」 |
| 35 | C40h | 精鋭「確率を取った**スート**（剣・盾・ハンマー）の兵」。コードは「ゲージ」 | 書く：`drawElites` に「ゲージ」の言い方で |
| 36 | C4 | 山札「見えるのは一番上のカードだけ（見える枚数は設定値）」。設定は `visibleCount: 1` | 書く：`Deck` に「見える枚数は設定の `visibleCount`」の形で（「一番上だけ」は外す） |
| 37 | C40d（roll） | 強化の値「最大HP・アクションポイントは幅から1回、ほかは乱数なし」。精鋭の確率も幅から1回呼ぶので食い違う | 消す（各効き方の `roll` を読めば分かる） |
| 38 | C40d（枠の数） | 「枠が3つに満たないときは」 | 書く：「枠が `upgradeChoiceCount` 個に満たないときは」 |
| 39 | C40b | 上限のある強化の列挙に精鋭の確率が抜けている | 消す（今の「上限のある強化は上限で `canOffer` が偽」のまま） |
| 40 | C24a（倍率をかけないもの） | 列挙の「溜めそのもの（`stock.spent`）」が「体当たりは威力全体にかける」と矛盾して見える | 書く：`ragedAmount` に「倍率をかけるのは攻撃の量だけ（防御・行動の型・周期・確率・攻撃の直後の回復・燃やす札の枚数・子の数・溜めの溜まり方・攻防の後の溜めにはかけない）」（`stock.spent` の語は入れない） |
| 41 | C34c | 「局面は予告を決めるときだけ読む」。実際は DEBUG と怒りマークの選びも読む | 書く：「だけ」を外して `planEnemyTurn` に「予告を決めるときの局面で行動が決まり、攻防で局面が変わると次のターンの予告から新しい局面の行動になる」 |
| 42 | D5l | DEBUG のステージを移す・敵の切り替えは「戦闘の記録は触らない」。実際は敵を出し直すと戦闘の記録は新しくなる | 書く：`moveStage`・`switchEnemy` に「山札・列・手札・ゲージ・結果の記録は触らない（戦闘の記録は `spawnEnemy` で新しくなる）」 |
| 43 | C37g | 兵器に当たる段の時刻の式が `siegeShow.js` にもあり、`battleTimeline.js` 先頭の「きっかけの時刻の式はここだけ」とずれる | 書く：`siegeShow.js` の `addSiegeHit` に「同じ形の式が `battleTimeline.js` の `dropEnemyHpByHits` にもある」、`battleTimeline.js` の先頭の文の後ろに「（兵器に当たる段は `siegeShow.js` の `addSiegeHit`）」を付け足す（式を1か所に寄せるコードの直しは今回しない。申し送りに挙げる） |
| 44 | C39d | 列の印「表にない種類は画面は描かない」。実際は丸と「？」を描く部品がある | 消す（今のコメントのまま） |
| 45 | B26c | カードの線「エディタの 2px はゲームでも 2px」。カードの大きさで変わる | 消す |
| 46 | B26d | 「中央のスートの絵はスプライトにせずコードで描く」。実際はスプライトで描く | 消す |
| 47 | E-L403 | 「動いているカードを最後（手前）に描く」。実際の順は最後ではない（描く順はもとから書いてある） | 消す |
| 48 | E-L331 | `gaugeCount.js` は「区切りの数え残りに使う」。実際は自動兵士・上振れの数え上げにも使う | 消す（各関数のコメントはもとからある） |
| 49 | D8c | ゲージの表示値は「まだ**着いていない**分」を引く。コードは「まだ**数えていない**分」 | 消す（`ReleaseLook.gaugeValues` にもとからある） |
| 50 | E-L434 | 兵器の絵・飛ぶ石・ゲージ・札は「体が見える間だけ描く」。飛ぶ石だけは撃って消えた後も描く（ほか3つはもとから書いてある） | 消す |
| 51 | B30o | 「戦闘の段にフェーズ・城の HP・…の枠はない」（否定の記述） | 消す |
| 52 | B30s | 「待つ子・跳ぶ子・亡者…は同じ番号で必ず同じ位置」（「番号だけで決まる」はもとから書いてある） | 消す |
| 53 | C53b | 「『はじめる』は確かめずに新しい盤面を作り、`BoardScene.init` の保存が上書きする」（「確かめずに」の対象が読めない） | 書く：`TitleScene.js` の `startGame` に「中断データがあっても使わずに新しい盤面を作り、`BoardScene.init` の保存が上書きする」 |

#### D. 守る側がそのタスクの外のファイルだったもの（書く場所を決めれば書ける）

| # | 箇所 | 資料の内容（要約） | 採否（推奨どおり） |
| --- | --- | --- | --- |
| 54 | C22・C26a | 「ゲーム・攻防の計算は敵の種類や識別子で分岐しない（設定を渡すだけ）」 | 書く：`battle.js` の `computeBattle` に1か所 |
| 55 | C25 | 「攻防の計算（`battle.js`）は1体のポイントを知らない（量はポイントのまま）」 | 書く：`battle.js` の `computeBattle` に |
| 56 | C28 | 「演出の段はどれも出来事の1つの項目をそのまま写す」 | 書く：`battleSteps.js` の `buildBattleSteps` に |
| 57 | C40m | 「次の戦闘の間 行動 +1」は「重ねて取っても増えない」 | 書く：重ねないことを決めている所（コードで確かめて置く） |
| 58 | C9・C40h | 放つときの中の順（式 → 精鋭の抽選 → ゲージ → 精鋭 → 捨て札・行動 → 山札の補充）とゲージの量 | 書く：`Game.js` の `release` を正にして、足りない順だけ書き足す（`releaseColumn` には書かない） |
| 59 | C11g | 「種類が増えても最初に出る敵は守られる」（`first`） | 書く：`StarDrawSpec` の `first` に |
| 60 | C47a | ベスト記録は「低い点も更新しない」（今は「同じ点は更新しない」だけ） | 書く：`bestScores.js` の `updateBestScores` に |
| 61 | D7f | 資料 L224「兵器が出たターンの兵器も、フェーズの始まりと同時に上から落ちて現れる（`siegeArrival.js`。それまでは兵器の絵・ゲージ・札は出さない）」のうち括弧の後半がどこにも無い | 書く：ゲージを隠す `boardView.js` の `topGaugeValues` と、絵・札を隠す `siegeView.js` の該当関数に |
| 62 | D10q | 「最上部の HP ゲージと数字は演出の HP の表示値で縮み・減る（敵の回復では増える）」（敵の HP の分はもとから書いてある） | 書く：`battleShowView.js` の `drawBattleShow` に城の HP と「縮み・減る（回復では増える）」 |

#### 参考（決めることはない／扱いだけ確認）

* C36e（中断データの「読み戻した予告の量はそのまま使う」）は、タスク7で `suspendData.js` の `SuspendData` に書いた（C51）。資料からは消す。
* 手順のブロックどうしの参照（敵の種類 → 行動の決まり・列の印・強化の効き方・スプライト）は、名前がそろっていることを突き合わせのタスクで確かめる。
* スプライトの「仮」の書き方がそろっていない：カードの枠・裏と予告の絵は `SPRITE_IDS`・`INTENT_IDS` に「手で書いた仮のスプライト」と書いた（素材のヘッダも「仮」のまま）。ユニット・ロゴは上の 23・25 のとおり書かない。**推奨：このまま**（カード・予告の絵は素材が今も仮なので）。

### タスク17: 発注者に確かめた箇所の反映
*   **作業内容** :
    *   タスク16の採否（全件 推奨どおり）のうち、ソースのコメントに書くものを書き足した。コメントの行だけの追加（`git diff --numstat -- js/`: 19 ファイル、追加 21 行・削除 7 行。空行の追加なし。削除 7 行は、既存の行の末尾に文を足した行（`piles.js`・`bestScores.js`・`battleTimeline.js` の各1行と `config.js`・`debugControls.js` の各2行）が「変更」と数えられたもので、既存の文言は変えていない。新しい行は 14 行）。資料の側は、振り分けの表の「採否」列に書き込んだ（タスク18へ）。

    | タスク16の # | 結果 |
    | --- | --- |
    | 23（B25d・B29） | 書いた: `spriteView.js` の `SPRITE_IDS` に「`soldier` は自軍の兵の体。」 |
    | 29（C38n） | 書いた: `columnMarks.js` の先頭の手順のブロック「足すときに書き足す所（列の印の種類）」に「中断データ: 印の種類を足すだけでは `SUSPEND_VERSION` は上げない（形の確かめは `isColumnMarkShape`）。」（`isColumnMarkShape` が `Object.hasOwn(MARK_KINDS, …)` で種類を表から引くことを確かめた） |
    | 34（C40g） | 書いた: `config.js` の精鋭の能力の行（`eliteSwordPower` ほかのまとめのコメント）の末尾に「確率 0 のゲージの能力は出ない。」 |
    | 35（C40h） | 書いた: `elites.js` の `drawElites` に「確率を取ったゲージ（`attack`・`defense`・`heal`。`muscle`・自動兵士は対象外）の兵が、確率で精鋭になる。」（確率の行の `gauge` が `attack`・`defense`・`heal` の3つで、自動兵士は `drawElites` を通らない（`autoTroopGains`）ことを確かめた。資料の「金貨」は識別子の `muscle` と書いた） |
    | 36（C4） | 書いた: `piles.js` の `Deck` に「見える枚数は設定の `visibleCount`。」（「一番上だけ」は外した） |
    | 38（C40d・枠の数） | 書いた: `upgradeOffer.js` の `drawUpgradeChoices` に「枠が `upgradeChoiceCount` 個に満たないときは、」（既存の「候補の枠（…）に属する、…埋める」の行の前に新しい1行。文は次の行へ続く） |
    | 40（C24a） | 書いた: `enemyRage.js` の `ragedAmount` に「倍率をかけるのは攻撃の量だけ（防御・行動の型・周期・確率・攻撃の直後の回復・燃やす札の枚数・子の数・溜めの溜まり方・攻防の後の溜めにはかけない）。」（呼び先が `createIntent`・`refreshIntent`・`siegePowerOf` だけなのを確かめた。`stock.spent` の語は入れていない） |
    | 41（C34c） | 書いた: `enemyTurn.js` の `planEnemyTurn` に「予告を決めるときの局面で行動が決まり、攻防で局面が変わると次のターンの予告から新しい局面の行動になる。」 |
    | 42（D5l） | 書いた: `debugControls.js` の `moveStage`・`switchEnemy` の既存の行「…結果の集計は触らない」の後ろに「（戦闘の記録は `spawnEnemy` で新しくなる）」だけを付け足した（発注者の了承を得て、既存の行の後ろに括弧で足す形にした（2026-12-01））。（`enterStage`・`switchEnemy` とも `spawnEnemy` を呼び、`spawnEnemy` が `battleRecord` を新しくすることを確かめた。） |
    | 43（C37g） | 書いた: `siegeShow.js` の `addSiegeHit` に「同じ形の式が `battleTimeline.js` の `dropEnemyHpByHits` にもある。」、`battleTimeline.js` の先頭の「きっかけの時刻の式はここだけにある」の後ろに「（兵器に当たる段は `siegeShow.js` の `addSiegeHit`）」。式を1か所に寄せるコードの直しはしていない（申し送り） |
    | 53（C53b） | 書いた: `TitleScene.js` の `startGame` に「中断データがあっても使わずに新しい盤面を作り、`BoardScene.init` の保存が上書きする。」 |
    | 54・55（C22・C26a・C25） | 書いた: `battle.js` の `computeBattle` に1行（「敵の種類や識別子では分岐しない（設定を渡すだけ）。1体のポイントを知らない（量はポイントのまま）。」） |
    | 56（C28） | 書いた: `battleSteps.js` の `buildBattleSteps` に「演出の段はどれも出来事の1つの項目をそのまま写す。」 |
    | 57（C40m） | もとから: `upgradeEffects.js` の `battleActions`（「次の戦闘の間の行動（敵を倒すまで毎ターン行動が増える。重ねて取っても足し分は増えない）」。重ねないことを決めているのは `take` の `Math.max` で、この行のコメントが守る側）。中断データの項目は `suspendData.js` の `battleActionBonus` の行・`SuspendData` の `battleActionBonus`、0 に戻す所は `Game.js` の `battleActionBonus`・`beginUpgradeChoice` にもとから。書き足しなし |
    | 58（C9・C40h） | 書いた: `Game.js` の `release` に「精鋭の抽選の後は、ゲージ → `elites`（`addElites`）→ 捨て札・行動 → 山札の補充の順。」（既存の「放つ量が決まった後・山札の補充の前に精鋭を抽選し」と重ならないよう、足りない順だけにした）（`releaseColumn` の中の順で確かめた。`releaseColumn` には書いていない。ゲージの量は `release` の既存の文「ゲージには人数に精鋭の上振れを足し」がもとから） |
    | 59（C11g） | 書いた: `config.js` の `StarDrawSpec` の `first` に「種類が増えても最初に出る敵は守られる。」 |
    | 60（C47a） | 書いた: `bestScores.js` の `updateBestScores` に「低い点も更新しない。」（`score > ` で比べることを確かめた） |
    | 61（D7f） | 書いた: `boardView.js` の `topGaugeValues` に「兵器が落ちて現れる（`siegeArrival.js`）まで、兵器のゲージは出さない。」、`siegeView.js` の `drawSiegeEngine` に「兵器が落ちて現れる（`siegeArrival.js`）まで、兵器の絵は描かない。」。「札」は書いていない（5章） |
    | 62（D10q） | 書いた: `battleShowView.js` の `drawBattleShow` に「最上部の HP ゲージと数字は演出の HP の表示値（`look.enemyHp`・`look.castleHp`）で縮み・減る（敵の回復では増える）。」 |
    | 1〜22・24〜33・37・39・44〜52 | 消す（書かない）。振り分けの表の「採否」列に書き込んだ |
    | 28 | このままでよい（実施済み。採否列に書き込んだ） |

    **構文チェック**: 変えた19ファイル（`js/anim/battleSteps.js`・`battleTimeline.js`・`siegeShow.js`、`js/rules/Game.js`・`battle.js`・`bestScores.js`・`columnMarks.js`・`config.js`・`debugControls.js`・`elites.js`・`enemyRage.js`・`enemyTurn.js`・`piles.js`・`upgradeOffer.js`、`js/scenes/TitleScene.js`、`js/view/battleShowView.js`・`boardView.js`・`siegeView.js`・`spriteView.js`）に `node --input-type=module --check < <ファイル>` を行い、すべて成功。

    **修正（diff 監査の指摘）**: (1) #29: `columnMarks.js` の文から「。種類は表から引く」を消した。(2) #58: `Game.js` の `release` の足した行を、既存の文と重なる部分を外し「精鋭の抽選の後は、ゲージ → `elites`（`addElites`）→ 捨て札・行動 → 山札の補充の順。」にした。(3) #42: 足した行を消し、`moveStage`・`switchEnemy` の既存の「…結果の集計は触らない」の後ろに「（戦闘の記録は `spawnEnemy` で新しくなる）」だけを付け足した。発注者の了承を得て、既存の行の後ろに括弧で足す形にした（2026-12-01）。(4) 振り分けの表の #7 の採否: C38m を「タスク16 #7: 消す／#28: このままでよい」、E-L265 を「タスク16 #7: 消す」にした。行数は上のとおり（19 ファイル、追加 21・削除 7）に直した。変えた `columnMarks.js`・`Game.js`・`debugControls.js` の構文チェックは再度成功。

    **修正（2回目）**: 結果の表の #42（D5l）の行の末尾に残っていた修正前の一文（「承認された文のまま書いたので、既存の行の…と重なる」）を消し、括弧の中は確かめた事実だけにした（`git diff js/rules/debugControls.js` で、`:64`・`:82` とも既存の行の後ろに括弧で足しただけで重なりがないことを確かめた）。`.js` は変えていない。

### タスク18: 資料を縮める（新しい1〜3章を書き、今の章と記述をすべて消す）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` を、冒頭（今の L1〜L14 をそのまま。L15 は消した）・1. 層の地図（10項目）・2. 責務の持ち主（14項目）・3. ソースの引き方（4項目）に書き直した。今の L15・L17 以降（今の1〜4章。振り分けの表の A6〜A9・B1〜B31・C1〜C55・D1〜D13・E1〜E13・E-L の全行）は、ソースへ移したもの・重複・経緯・予定・要件4の消すだけのものとして消した。`.js` は変えていない。
    *   書いた項目: 1章＝`index.html`・`oz/`・`js/main.js`・`js/rules/`（`behaviors/` を含む）・`js/scenes/`・`js/view/`・`js/anim/`・`js/audio/`＋`js/ui/`・`assets/`・`tools/`＋`_doc/`＋`_log/`＋`.claude/`。2章＝乱数・日付・URL とデバッグの入口・保存・音・スプライトと `CanvasCache`・当たり判定・調整値・攻防の結果・加算と激昂と束の補正と行動の形・敵の仕組みの呼び合わせ・デバッグの状態の書き換え・演出のきっかけの時刻・画面の配置の値。3章＝責務定義を並べて読むコマンド・手順を持つ6ファイル・シーンを足すときの決まり（`drawDebugModeLayer`）・識別子と画面の名前の対応。
    *   大きさ: 全体 4,287 字（修正後。Python の `len`・改行を含む。上限 5,000 字）。箇条はすべて 300 字以下（最長の行は 240 字）。経緯・予定への記述なし。冒頭の記載方針の文言にある語（経緯・DIR・REQ・RES）と、2章の `_log/dir/` の注意は残している。
    *   持ち主の確かめ（`grep`）: `Math.random` を呼ぶ行は `playRng.js` の1か所（ほかはコメント）。`new Date`・`Date.now`・`performance.now` は `dateSeed.js` だけ。`location`・`URLSearchParams` は `main.js` だけ。`Storage.` は `main.js`・`settingsStore.js`・`suspendStore.js`・`bestStore.js` だけ。`Sound.` は `bgmCues.js`・`soundCues.js`（`soundConfig.js` はコメントだけ）。`assets/sprites` の import は `spriteView.js` だけ（`config.js` はコメントだけ）。`CanvasCache` は `troopBakes.js` だけ。`Engine.addButton` は使われていない（`debugTab.js`・`debugRuleSliders.js` の `area.addButton` はメニューの部品の口）。持ち主の外の使用は見つからなかった。ただし、演出のきっかけの時刻の式は `siegeShow.js:141`（`addSiegeHit`）にも同じ形であり、持ち主の外にある（1か所に寄せるのは申し送り）。2章の行は `battleTimeline.js` に `addSiegeHit` を添えて書いた。
    *   監査後の修正: 1章 `js/ui/` を「バーチャルパッド（使わない）。import: `oz`」（`virtualPadView.js:5`）に、`js/view/` の例外をファイル名だけ（`spriteView.js`・`troopBakes.js`）に直し、`troopBakes.js` が `oz` の `CanvasCache` を使うことは2章のスプライトの行だけに書いた。2章の日付・攻防の結果・乱数の付け足し（ソース・憲法にあるもの）を消した。2章に「画面の配置の値」の行を戻した（`layout.js` の定数と `createLayout`・`createTitleLayout`・`createHowToLayout`、`menuLayout.js`・`resultLayout.js`・`upgradeChoiceLayout.js`・`bannerLayout.js`・`releaseLayout.js`）。1章 `assets/` に「`sounds/`・`bgm/` の mp3 は発注者が用意」を足した。2章は14項目になった。
    *   コマンドの確認（Git Bash）: `git ls-files 'js/*.js'` は 206 ファイル。コマンドで出た `== ` の見出しは 206、先頭の `*/` で閉じる責務定義も 206 で、空の出力はなかった。

### タスク19: 突き合わせ（ルール層の設定・盤面・ゲーム全体）
*   **作業内容** :
    *   `git show d5dd8cc:PROJECT_ARCHITECTURE.md` の L67〜L97・L128〜L141 を読み直し、振り分けの表で `T1`・`T2` がある68行（C3〜E-L323）を、今の `js/rules/config.js`・`card.js`・`piles.js`・`columns.js`・`hand.js`・`release.js`・`phase.js`・`columnMarks.js`・`planningResults.js`・`rng.js`・`shuffle.js`・`Game.js`・`upgradeOffer.js`・`upgradeBoosts.js`・`upgradeEffects.js`・`elites.js` を開いて確かめた。コメントにない行は見つからなかったので、書き足しはない（`.js` は変えていない。構文チェックは変更なしのため行わない）。
    *   「タスク16で消すと採った」もの（#1・#5〜#8・#10・#30 など）・要件4の範囲・経緯・設定の値は書いていないことを確かめた。タスク17で書いたもの（#4 `Deck`、#29 `columnMarks.js`、#34 `config.js` の精鋭の能力の行、#35 `drawElites`、#58 `Game.js` の `release`、#59 `StarDrawSpec` の `first`）も今のファイルにあることを確かめた。
    *   複数のタスクの行は、T1・T2 の分だけを確かめた（T3・T6・T7・T11・T13・T14 の分は、それぞれの突き合わせのタスクの受け持ち）。

    | 振り分けの表の行 | 資料の今の文の要約 | 今ある所 |
    | --- | --- | --- |
    | C3 | カード（スート・数字・ID・特殊な効果は持たない・オブジェクト） | `card.js` の先頭と `Card` |
    | C4 | 山札（スートごとに1つ・`cards[0]` が一番上・見える枚数は設定値） | `piles.js` の `Deck`（「見える枚数は設定の `visibleCount`」。タスク16 #36） |
    | C5 | 捨て札（1つの山・入るもの・尽きたらそのスートを混ぜて戻す） | `Game.js` の `discard`（フィールド）、`piles.js` の `refillEmptyDecks` |
    | C6 | 列（本数は設定値・下から順・何でも置ける・ちょうど1つ下か一周・スートを問わない・長さに上限なし） | `columns.js` の `createColumns`・`canStack`・`canPlaceOn`・`StackConfig`、`config.js` の `Rules` の `columnCount`・`rankWrap` |
    | C7 | 手札（枠の数・`growHand`・`shrinkHand` と外した札・行動1つで入れ置く・束には入らない・フェーズをまたいで残る） | `hand.js` の `Hand`・`growHand`・`shrinkHand`、`upgradeEffects.js` の `handSlot`（外した枠の札は捨て札の後ろへ）、`Game.js` の `hand` |
    | C8c | 画面の TURN の番号は `battleTurn`、「総ターン数」（`phases`）と `introPhase` は通しの `phase` | `Game.js` の `phase`・`battleTurn` |
    | C9 | ゲージ（戻し・力こぶだけ持ち越す・4スートそろいの加算・自動兵士・ゲージは兵のポイントの合計・金貨と自動兵士は精鋭にならない・`elites` も 0 に戻る） | `phase.js` の `computePhaseStart`、`config.js` の `keptGauges`、`release.js` の `AllSuitsBonus`、`Game.js` の `advancePhase`・`release`・`elites`、`elites.js` の `drawElites` |
    | C11c | 敵の種類の項目（名前・★・最大 HP・防御・行動の決まり）。防御を持たない敵の列挙 | `config.js` の `EnemySpec`。列挙は消す（タスク16 #1） |
    | C11d | `stageNumber`・敵はこの番号から決まる・Lv・種・次のフェーズで 1 進める | `Game.js` の `stageNumber`・`seed` |
    | C24b | `enemyRage()` が答え、画面・BGM は読むだけ | `Game.js` の `enemyRage` |
    | C27 | フェーズ（`phase`・`battleTurn`・行動回数と残り・段階・倒した後は3択を経ないと進めない） | `Game.js` の `phase`・`battleTurn`・`actionsMax`・`actionsLeft`・`stage`・`canStartNextPhase` |
    | C30b | 点は `resolveBattle` の中で戦闘の記録から求める・保存より前・負けた敵の分は入らない・`defeat.score` | `Game.js` の `resolveBattle` |
    | C31b | `battleRecord` は `spawnEnemy` で新しくなり、`release`・`resolveBattle` で足す | `Game.js` の `battleRecord` |
    | C32 | 点の項目を足すときに書き足す所（`SUSPEND_VERSION` を含む） | `config.js` の先頭「足すときに書き足す所（点の項目）」 |
    | C33a | 設定の項目と意味（敵の種類ごとの数値・`stageStars`・`stageGrowth`・`rage`・一周・手札の枠・`upgradeSlots`・`upgradeChoiceCount`・`castleRepairPercent`・`eliteBasePower`・`upgrades` の1行の項目） | `config.js` の `Rules` と各型（`EnemySpec`・`EnemyBehaviorSpec`・`EnemyBroodSpec`・`EnemySplitSpec`・`EnemySiegeSpec`・`StageStarsSpec`・`StarDrawSpec`・`StageGrowthSpec`・`RageSpec`・`UpgradeSpec`・`ScoreItemsSpec`） |
    | C33b | 敵の種類は `enemies` に1行・書いた順が DEBUG タブの並びと番号・ゲーム全体の並びの設定は持たない | `config.js` の `Rules` の `enemies`、先頭「足すときに書き足す所（敵の種類）」のルール層 |
    | C37b | `siege` の各項目の意味（設定側） | `config.js` の `EnemySiegeSpec`（状態 `enemy.siege` は T6） |
    | C37d | `game.siegeEngine()` だけを読む（T2 の分） | `Game.js` の `siegeEngine` |
    | C38a | 敵の種類は識別子で引く表に1行ずつ（if は書かない） | `config.js` の先頭「敵の種類」の1行目 |
    | C38b | ★2・★3の敵・最初に出る敵・★の種類を足すとき（Error を含む） | 同「敵の種類」の「★の種類」 |
    | C38c | ルール層（`enemies` の1行・`unitPoints`・行動の決まりが新しいとき・`kind` が新しいとき） | 同「敵の種類」のルール層（行動の決まり・行動の形は `enemyBehaviors.js` の先頭を参照）。「兵器の 8 本」の本数は書かない（タスク16 #7） |
    | C38d | 敵の状態・予告・攻防への足し（`createEnemy`・`TURN_ADVANCES`・`INTENT_ADDITIONS`・`BATTLE_INPUTS`・`AFTER_BATTLE`・`Game.js` は書き足さない） | 同「敵の種類」のルール層の最後の行と `config.js` 15行目 |
    | C38f | 絵（スプライトの手順の部分） | 同「敵の種類」の絵（`spriteView.js` の先頭を参照）。ほかは要件4（次の作業で移す） |
    | C38g | 音（`ENEMY_ATTACK_SE`・`BATTLE_BGM`・`ENEMY_HIT_RATE`） | 同「敵の種類」の音 |
    | C38h | 遊び方の4ページ目の敵ごとの段は任意 | 同「敵の種類」の遊び方（「今は〜だけ」は消す。タスク16 #5） |
    | C38i | 親と子を持つ敵を足すとき | 同「敵の種類」の親と子 |
    | C38j | 子を持つ敵を足すとき | 同「敵の種類」の子 |
    | C38k | 亡者の敵を足すとき | 同「敵の種類」の亡者 |
    | C38l | 溜める敵を足すとき | 同「敵の種類」の溜め |
    | C38m | 攻城兵器を持つ敵を足すとき | 同「敵の種類」の兵器 |
    | C38n | 列に印を付ける敵を足すとき・印の種類を足す手順 | `columnMarks.js` の先頭「足すときに書き足す所（列の印の種類）」（`config.js` の「敵の種類」の末尾の行から参照） |
    | C39a | 列の印の概要 | `columnMarks.js` の先頭の責務定義 |
    | C39b | `mark` の持ち方（`ColumnMark`・`MarkRequest`・`withMarkColumn`・ターンの間は変わらない） | `columnMarks.js` の `MarkRequest`・`ColumnMark`・`withMarkColumn`。`INTENT_ADDITIONS` の3行目は同ファイルの先頭の手順のブロック |
    | C39c | 印の列の選び方 | `columnMarks.js` の `pickMarkColumn` |
    | C39d | 印の種類の表（`MARK_KINDS`・`MARK_LOOKS`） | `columnMarks.js` の `MARK_KINDS`（`MARK_LOOKS` は T11）。「表にない種類は画面は描かない」は消す（タスク16 #44） |
    | C39e | ひとりでに放つ操作（呼ぶ時・行動を使わない・空振り・済むまで `canResolveBattle` が偽・`columnMark`・`canReleaseMarked`・自分で放っても済みにならない） | `Game.js` の `releaseMarked`・`canReleaseMarked`・`columnMark`・`canResolveBattle`（呼ぶ時の `boardFlow.js` は T14） |
    | C40c | 3択の候補（形・`next`・`'choosing'` の間だけ持つ） | `Game.js` の `upgradeOffer`（フィールド）・`beginUpgradeChoice`、`upgradeOffer.js` の `UpgradeOffer` |
    | C40e | 城の枠の強化 | `config.js` の `upgrades` の `castleMaxHp`・自動兵士の行のコメント |
    | C40f | カードの枠の強化 | `config.js` の `upgrades` の札・数字の札・`allSuits`・`combo` の行のコメント |
    | C40g | 兵士の枠の精鋭の確率・能力（設定の側） | `config.js` の `upgrades` の `eliteSword` の行のコメント（「確率 0 のゲージの能力は出ない」はタスク17で書いた。「今の 5%」などは書かない） |
    | C40h | 精鋭（`Game.release` の中の順・`game.elites`・`eliteStatus()`・`eliteBoost()`・結果の `elites`）（T2 の分） | `Game.js` の `release`・`elites`・`eliteStatus`・`eliteBoost`、`planningResults.js` の `ReleaseResult` |
    | C40i | 特別の枠の強化 | `config.js` の `upgrades` の `actionChance`・`battleAction`・`handSlot` の行のコメント |
    | C40j | 札の +◯（`game.cardBonus(card)`・書き換えない・どこにあっても） | `Game.js` の `cardBonus`（枚数は変えないは `upgradeBoosts.js` の `cardBonusOf`） |
    | C40k | 放つ計算の足し分（`ReleaseBoost`・束の補正の式は1か所・4スートそろい） | `release.js` の先頭・`ReleaseBoost`・`NO_RELEASE_BOOST`・`scaledReleaseBonus`・`bundleBonus`・`computeRelease` |
    | C40l | ターンの始まりの行動（`advancePhase` の順・行動の数・発動の抽選・保存より前） | `Game.js` の `advancePhase`・`NextPhaseResult` の `battleActions`・`chanceActions` |
    | C40m | 「この戦闘の間」の足し分（重ねても増えない・`beginUpgradeChoice` で 0・中断データの項目） | `Game.js` の `battleActionBonus`・`beginUpgradeChoice`、`upgradeEffects.js` の `battleActions`（重ねない。タスク16 #57）、`suspendData.js` の `battleActionBonus` |
    | C40n | 行動のゲージの表示の値 | `Game.js` の `actionUpgradeStatus` |
    | C40r | 3択の操作（`beginUpgradeChoice`・`chooseUpgrade`・`upgradePreview`・`repairPreview`） | `Game.js` の各メソッド |
    | C41a | 強化の種類を足すとき | `config.js` の先頭「足すときに書き足す所（強化の種類）」 |
    | C41b | ルール層の設定・兵士の枠の決まり・新しい枠 | 同「強化の種類」のルール層の設定（「今の6行」は書かない。タスク16 #6） |
    | C41c | 文字（`UPGRADE_TEXTS`・キーは一致・並べるだけ） | 同「強化の種類」の文字（`upgradeText.js` は T13） |
    | C41f | 新しい効き方が見た目や攻防に関わるとき | 同「強化の種類」の最後の行 |
    | C43 | 並びの向き | `piles.js` の `Deck`、`columns.js` の `createColumns` |
    | C44a | 乱数（`Rng`・`Game` は `rng`・再開のときの作り直し・`Math.random`・日付を読まない） | `rng.js` の `Rng`、`Game.js` の `constructor` と `rng`・`random` のフィールド |
    | C45 | 操作の結果（何が起きたかを返す・演出はこの結果を見て動く・`MarkReleaseResult`・空振りは `null`） | `planningResults.js` の `PlanningResult`・`ReleaseResult`・`MarkReleaseResult`、`Game.js` の `releaseMarked` |
    | D7b | 予告の前に `battleTurn` を更新・倒した後は3択の後に次のステージへ（予告の前）・最初はステージ 1 | `Game.js` の `battleTurn`・`advancePhase`・`stageNumber` |
    | E-L264 | `config.js` の中身 | `config.js` の先頭・`Rules` と各型・`enemies`・`upgrades` の各行のコメント。写しは `debugRules.js` の先頭（L2-3） |
    | E-L267 | `card.js` | `card.js` の先頭 |
    | E-L268 | `rng.js` | `rng.js` の先頭と各関数・型 |
    | E-L270 | `shuffle.js` | `shuffle.js` の先頭 |
    | E-L271 | `piles.js` | `piles.js` の先頭と `refillEmptyDecks` |
    | E-L272 | `columns.js` | `columns.js` の先頭 |
    | E-L273 | `release.js`（束の補正の式は1か所） | `release.js` の先頭 |
    | E-L274 | `columnMarks.js` | `columnMarks.js` の先頭と手順のブロック |
    | E-L275 | `Game.js`（状態・操作・問い合わせ・`enterStage`・`spawnEnemy`・敵の仕組みは任せる） | `Game.js` の先頭・各メソッド・各フィールド。「抽選を呼ぶ順・回数は乱数の替え前と同じ」は消す（タスク16 #30） |
    | E-L321 | `phase.js` | `phase.js` の先頭 |
    | E-L322 | `hand.js` | `hand.js` の先頭 |
    | E-L323 | `planningResults.js` | `planningResults.js` の先頭 |

    **発注者に確かめる箇所**: なし。

### タスク20: 突き合わせ（ルール層の強化・敵の生成と予告・行動の決まり）
*   **作業内容** :
    *   `git show d5dd8cc:PROJECT_ARCHITECTURE.md` の L74〜L90・L130・L170〜L192・L276〜L297・L305〜L319 を読み直し、振り分けの表で `T3`・`T4`・`T5` がある行（T3: C40a〜C40d2・C40g・C40h・C40j・C40l・C40o〜C40q・C41d・C41e・D5g・E-L276〜E-L280、T4: C10・C11a・C11b・C11e〜C11j・C12・C23・C24a・C25・C26a・C36c・E-L285〜E-L287・E-L305〜E-L308・E-L310〜E-L316・E-L319、T5: C11k・C13〜C22・C38o・E-L288〜E-L297）の一つずつについて、今の `js/rules/` の `upgradeEffects.js`・`upgrades.js`・`upgradeOffer.js`・`upgradeBoosts.js`・`elites.js`・`combatants.js`・`amountRoll.js`・`enemyActions.js`・`stageOrder.js`・`starDraw.js`・`bagOrder.js`・`motionOrder.js`・`seededIndex.js`・`stageBonus.js`・`unitPoints.js`・`enemyTypes.js`・`enemyDefense.js`・`enemyIntent.js`・`enemyRage.js`・`cardBurn.js`・`enemyBehaviors.js`・`behaviors/` の9ファイルを開いて確かめた（前のタスクの欄の記載を写さず、元の文の事実ごとに今のコメントの行を見た）。関連する呼び側・守る側（`Game.js`・`config.js`・`battle.js`・`enemyBattle.js`・`enemyTurn.js`・`enemySiege.js`・`debugControls.js`・`upgradeText.js`）も開いて確かめた。
    *   コメントにない行は1か所だけ見つかり、書き足した: `upgradeEffects.js` の `UPGRADE_EFFECTS.actionChance` の行のコメント（同ファイルの `actionChance` の `roll`・`fixedValue` はコードで `spec.maxPercent - taken.amount` を持つが、コメントには無かった）。元の C40i（L178）の「上限の手前の3択の値は「上限 − 今の率」で頭打ち」を、既存の文の後ろ（同じ行の文末）にそのまま付け足した。`config.js` の `actionChance` の行（L610）は「合計は maxPercent まで」だけで、頭打ちの値の決まりは書いていない。精鋭の確率側は `eliteChance` の行（L204）にもとからある。上限に着くと3択に出ない（`isCapped`）は元の L178 の `actionChance` には無い（L177 の精鋭の確率の文）ので書いていない。
    *   `git diff --numstat -- js/` は追加 1 行・削除 1 行（`upgradeEffects.js`。既存のコメントの行の文末に付け足したため「変更」として数えられる）。`node --input-type=module --check < js/rules/upgradeEffects.js` は成功。
    *   「タスク16で消すと採った」もの（#2・#3・#4・#8・#9・#10・#11・#12・#30・#31・#32・#33・#37・#39・#54・#55 の「消す」側など）・要件4の範囲・経緯・設定の値は書いていない。タスク17で書いたもの（#34・#35・#38・#40・#54・#55・#57・#58・#59）が今のファイルにあることを確かめた。
    *   複数のタスクの行は、T3・T4・T5 の分だけを確かめた（C40c・C40g・C40h・C40j・C40l の `Game.js`・`config.js`・`planningResults.js` の側は T19、C36c の `enemyStock.js` の側・C28 などは T21、C40q の画面側は T22・T23、D5g の `debugControls.js` などは T21・T26・T28 の受け持ち）。
    *   前の突き合わせの監査の指摘（C40i の actionChance の頭打ち）は、上のとおり `upgradeEffects.js` に書き足した（C40i は T19 の行で、守る側が T3 のファイルだったため）。

    | 振り分けの表の行 | 資料の今の文の要約 | 今ある所 |
    | --- | --- | --- |
    | C40a | 強化の概要（敵を1体倒すたびに3択と「城を修理」・ルール層が持ち画面は読むだけ） | `upgrades.js` の先頭の責務定義の2行目 |
    | C40b | 取った強化（種類 → 回数と量・新しい `Game` で空・負けると消える・`config.js` を書き換えず状態から求める（関数の一覧）・上限のある強化と `canOffer`・`isCapped`・DEBUG の「取る」も止まる） | `upgrades.js` の `UpgradeState`（関数の一覧）・`isUpgradeCapped`（上限・`canOffer`・DEBUG の「取る」）、`upgradeEffects.js` の `UpgradeTaken`、`Game.js` の `upgrades`（新しいゲームで空・負けると消える・`config` を書き換えない） |
    | C40c | 3択の候補（形・`next`・`'choosing'` の間だけ持ち選ぶと `null`） | `upgradeOffer.js` の `UpgradeChoice`・`UpgradeOffer`（`next` の行き先）、`Game.js` の `upgradeOffer` |
    | C40d | 枠と抽選（`slot`・`upgradeSlots`・出せる強化の条件（`canOffer`・`after`・`requires`）・枠を重ならないように選ぶ・足りないときの埋め方・候補が少なくなる場合・乱数の順・`roll` に取った記録も渡す） | `upgradeOffer.js` の先頭と `drawUpgradeChoices`。設定の確率・兵士の枠の中の重みは消す（#9・#37）。`upgradeChoiceCount` は `drawUpgradeChoices` に書いてある（#38） |
    | C40d2 | 強化を取らないゲームの乱数の呼び出しは導入前と同じ | 消す（#31） |
    | C40g（T3 の分） | 精鋭の確率の効き方（上限の手前は `min(抽選, 上限 − 今の率)`・上限に着くと3択に出ない）・能力の効き方（上限なし・乱数なし・`requires`・DEBUG の「取る」は確率なしでも取れる） | `upgradeEffects.js` の `eliteChance` の行のコメント（L203〜205）・`elitePower` の行のコメント（L222〜）、`upgradeOffer.js` の `drawUpgradeChoices`（`requires`） |
    | C40h（T3 の分） | 精鋭（対象のゲージ・確率・ポイント = 1 + 能力・上振れ・抽選の乱数の順・確率 0 では呼ばない・`clearEliteOf`・`eliteStatus()` の形） | `elites.js` の `drawElites`（対象のゲージ・乱数の順・確率 0 では呼ばない）・`EliteDraw`（上振れ）・`clearEliteOf`、`upgradeBoosts.js` の `EliteStatus`（`points` = 1 + 能力） |
    | C40j（T3 の分） | 札の +◯（そのスートの量 + その数字の量・書き換えない・並べるための数字と束の補正の枚数は変えない） | `upgradeBoosts.js` の `cardBonusOf` |
    | C40l（T3 の分） | 発動の抽選は率が 0 より大きいときだけ乱数を1回呼ぶ | `upgradeBoosts.js` の `turnUpgradeActions` |
    | C40o | 手札の枠の数（初めの枠の数 + 取った「手札の枠」・取ったその場で `game.hand` が伸びる） | `upgradeBoosts.js` の `handSizeOf`、`upgradeEffects.js` の `handSlot` の行のコメント |
    | C40p | 城を修理（いつも付く・百分率は設定の `castleRepairPercent`・切り捨て・頭打ち・修理の量は結果の記録に入らない） | `upgrades.js` の先頭（いつも付く）・`castleRepairAmount`（切り捨て・頭打ち・設定・結果の記録） |
    | C40q（T3 の分） | 自動兵士（ルール層はゲージに足すだけ） | `upgrades.js` の `turnGainsOf` |
    | C41d | 効き方（新しい効き方のときだけ表に1行・口の一覧・`roll`・`fixedValue`・`preview` は必ず書く・ほかは既定でよい・既定の中身） | `upgradeEffects.js` の先頭の手順のブロック（1・2行目）・`UpgradeEffect`（口の一覧）・`EFFECT_DEFAULTS`。「今は11種」は書かない（#8） |
    | C41e | 合計は表から引く・`Game`・`release.js` は書き足さない・`status`・`preview` はゲームの問い合わせを読んでよい・「強化」タブの行は `status` から・「まだ強化を取っていません」は回数で判定・4スートそろい・コンボは同じ効き方の行は1つの前提 | `upgradeEffects.js` の先頭の手順のブロック（3・4行目）・`allSuitsBoost`・`comboBoost` の行のコメント、`upgrades.js` の `takenUpgradeRows`、`js/view/upgradeText.js` の `takenUpgradeLines` |
    | D5g（T3 の分） | DEBUG の「取る」で取る値 | `upgrades.js` の `fixedUpgradeValue`（値の列挙・「+5」は書かない） |
    | E-L276 | 効き方の表（キーは設定の `effect`・各口・既定の口を広げる・`release.js` を import する・分岐しない・`effectOf` は表にないものは Error・渡された乱数だけ） | `upgradeEffects.js` の先頭・`UpgradeEffect`・`EFFECT_DEFAULTS`・`comboBoost` の行のコメント・`effectOf`。種類の列挙は書かない（#8） |
    | E-L277 | 取った強化の状態と問い合わせ・取る・外す・DEBUG の値・取る前と後・修理の量と前後・形の確かめ・分岐は表に任せる | `upgrades.js` の先頭と各関数 |
    | E-L278 | 3択の抽選の乱数の順・出せる強化の条件・候補の形の確かめ・渡された乱数だけ | `upgradeOffer.js` の先頭・`drawUpgradeChoices`・`UpgradeOffer`・`isUpgradeOffer` |
    | E-L279 | 取った強化から求める値（札の +◯・放つ計算の足し分・ターンの始まりの行動・手札の枠・精鋭）・分岐は表に任せる・発動の抽選・中断データの確かめが使う | `upgradeBoosts.js` の先頭・各関数・`EliteStatus`・`handSizeOf` |
    | E-L280 | 精鋭の抽選と状態の生成・足す・空にする・形の確かめ（プロトタイプまで）・何も import しない・渡された乱数だけ | `elites.js` の先頭・各関数・`isEliteState` |
    | C10 | 城（現在値と最大値） | `combatants.js` の `Castle` |
    | C11a | 敵の状態の項目（`hp`・`parts`（親と子を持つ敵だけ値・`hp` は合計）・`minions`・`defenseStock`・`siege`・予告） | `combatants.js` の `Enemy` |
    | C11b | 予告と行動の項目（`minions`・`mark`・`stock`・攻撃の側と防御の側・`guard`・`defense`・`amount` と `baseAmount`・`variant` の13種・`burn`・`spendStock`・`sureHeal`・防御は毎ターンの予告で決まる） | `combatants.js` の `EnemyAction`（`guard`・`variant`・`burn`・`spendStock`・`sureHeal`・`mark`）・`EnemyIntent`（`amount`・`baseAmount`・`defense`・攻撃の側と防御の側・`minions`・`stock`・`mark`） |
    | C11e | ステージの★の抽選（ステージ 1 から順・`draws` を書いた順・確率・頭打ち・整数で比べる・`resetBy`・始まりは全部戻った直後・乱数は `seededIndex(seed, STREAM.star, …)`・同じ日付なら同じ並び・`{ star, position }`・覚えた並びの鍵と求め直し・答えは引数だけ） | `starDraw.js` の先頭・`PERCENT`・`StarMemo`・`memoKey`・`extend`・`starDrawAt`。「ステージ 1 はかならず★1」「★3 8%・★2 30%」「強敵は 2〜4 ステージの間隔」は消す（#11） |
    | C11f | どの★がどの並びの決まりで選ぶか（`baseOrder`・`order`・`STAGE_ORDERS`・知らない名前は Error・★の数字・識別子で分岐しない） | `stageOrder.js` の先頭・`starRuleOf`・`STAGE_ORDERS`・`pickOf`・`enemyTypeIdOfStage` |
    | C11g | 最初の1体（動きの組・くじ袋それぞれの `first`・最初の袋の最後には置かない・設定にない／★の違う敵は Error） | `stageOrder.js` の `motionTypeIdAt`・`bagTypeIdAt`・`pickOf`、`bagOrder.js` の `lastOfBag`、`config.js` の `StarDrawSpec` の `first`（#59） |
    | C11h | 動きの組（`behavior.type`・`enemyMotionsOfStar`・`position` の数え方・`motionIndexAt`・`seededIndex(seed, STREAM.member, …)`・`motionKeyOf`） | `enemyTypes.js` の `motionKeyOf`・`enemyMotionsOfStar`、`motionOrder.js` の先頭・`motionIndexAt`、`stageOrder.js` の `motionTypeIdAt`、`starDraw.js` の `starDrawAt`。「同じ敵が隣り合わない」「ステージ 1〜3」「猪の親子の導入前と変わらない」は消す（#12） |
    | C11i | くじ袋（袋の大きさ・袋の番号と何番目か・最後を先に決める・最初は「この袋の最後・前の袋の最後」を除く・真ん中は混ぜる・乱数の鍵と番号の式・前の袋を順に計算しない・敵が増えると並びが変わる） | `bagOrder.js` の先頭・`BagLane`・`keyOf`・`lastOfBag`・`firstOfBag`・`bagSlotOf`・`bagMemberAt`、`stageOrder.js` の `bagTypeIdAt`・`StagePick` |
    | C11j | ステージの加算（章ごと・ステージ 1 を除く・最後の章の量を先でも使う・端数切り捨て・求めるのは1か所・HP は敵を作るとき・攻撃・防御は予告を作るとき） | `stageBonus.js` の先頭・`stageBonusOf`・`grownMaxHp`、`combatants.js` の `createEnemy`、`enemyIntent.js` の先頭・`createIntent`、`config.js` の `StageGrowthSpec`。値は書かない |
    | C11k | 行動の決まりの9種類（`behaviors/<種類>.js`・`{ initialState, isState, planNext, countdown, isOpening }`・一覧と呼び分けは `BEHAVIORS`・行動を作る関数は `enemyActions.js`・`rollAmount` は `amountRoll.js`） | `enemyBehaviors.js` の先頭・`BehaviorImpl`・`BEHAVIORS`、`behaviors/*.js` の各先頭、`enemyActions.js` の先頭、`amountRoll.js` の先頭 |
    | C12 | 予告の攻撃の量（幅から乱数で1つ・最小と最大が同じなら一定・加算を足して `baseAmount`・振りかぶり・吸い込むは 0・倍率をかけて切り捨てて `amount`・攻防はその値） | `amountRoll.js` の `rollAmount`、`enemyIntent.js` の `createIntent`、`combatants.js` の `EnemyIntent`・`EnemyAction` の `amount` |
    | C13 | 毎ターン攻撃と防御（`steady`・攻撃の量の抽選・防御は敵の種類の設定・ネクロマンサーの行動も `steady`・亡者は `raise`） | `behaviors/steady.js` の先頭・`steadyBehavior`、`config.js` の `EnemySpec` の `raise`（L203）・`necromancer` の行（L430）。「ゴブリン・オーガ・ネクロマンサーは 100%」は書かない（タスク5の確かめる箇所。#3 消す） |
    | C14 | 周期の攻撃（`cycle`・数え下ろし・乱数・隙・数え下ろしを持たない決まりは `null`） | `behaviors/cycle.js` の `cycleBehavior`、`config.js` の `cycleLength`、`enemyBehaviors.js` の `behaviorCountdown`、`Game.js` の数え下ろしの問い合わせ（L237） |
    | C15 | 吸い込んでからブレス（`inhale`・直前の予告ごとの次の予告・吸い込むは行動しない・直前に予告した行動を状態に持つ） | `behaviors/inhale.js` の `inhaleBehavior`、`enemyActions.js` の `inhaleAction`、`combatants.js` の `EnemyAction` の `kind` |
    | C16 | 溜めて大攻撃（`buildup`・`turnsToHeavy`・`chargeTurns`・溜める → 大攻撃 → ふつうの攻撃・数え下ろし・隙） | `behaviors/buildup.js` の `buildupBehavior`、`config.js` の `chargeChance`・`chargeTurns`。「今の狼の群れは 1」は書かない（#4 消す） |
    | C17 | 攻撃か防御のどちらか（`either`・攻撃 → 大防御 → 防御の抽選・隙は攻撃のターン・攻撃のターンの防御は 0） | `behaviors/either.js` の `eitherBehavior`、`enemyIntent.js` の `createIntent` |
    | C18 | 毎ターン攻撃だけ（`assault`・乱数1回・防御しない・状態を持たない・隙はすべて・子が上乗せされる） | `behaviors/assault.js` の `assaultBehavior`、`enemyTurn.js` の `INTENT_ADDITIONS`、`battle.js` の `computeBattle` |
    | C19 | 親と子の局面ごとの行動（`brood`・`BROOD_PLANS`・`lastVariant`・局面ごとの決め方・局面は `planEnemyTurn` が `enemySituationOf(enemy.parts)` で求めて渡す・局面を持たない決まりは `situation` を読まない） | `behaviors/brood.js` の `BROOD_PLANS`・`broodBehavior`、`config.js` の先頭の親と子を持つ敵の手順、`enemyBehaviors.js` の `BehaviorImpl`・`planBehaviorAction` |
    | C20 | 混乱の周期（`confuse`・`untilConfuse`・最初の混乱・混乱のターン・印の求め・乱数の回数・隙・加算・激昂は `createIntent`） | `behaviors/confuse.js` の `confuseBehavior`、`enemyActions.js` の `confusedAction`、`config.js` の `firstConfuseTurn`・`heavyChance`・`confuseInterval`、`enemyIntent.js` の先頭 |
    | C21 | 防御を溜めて体当たり（`hoard`・状態・並び・乱数・体当たりの次のターンから始め直す・隙・防御は行動が持つ） | `behaviors/hoard.js` の `hoardBehavior`、`enemyActions.js` の `fortifyAction`・`crouchAction`・`tackleAction`、`config.js` の `firstFortifyTurn` と手順のブロックの溜めの段 |
    | C22 | 攻撃の直後の回復（決まりの設定の任意の項目・攻撃したフェーズの攻防ごとに1回・城への被害の後・最大 HP で頭打ち・識別子で分岐しない・`sureHeal`） | `enemyBehaviors.js` の `rollAttackHeal`・先頭の責務定義（決まりの設定の攻撃の直後の回復の抽選。種類ごとの実装に持たず入口が持つ形）、`config.js` の `attackHeal`、`battle.js` の `computeBattle`（順序・「敵の種類や識別子では分岐しない」）、`enemyBattle.js` の先頭・`resolveEnemyBattle`、`combatants.js` の `sureHeal` |
    | C23 | 防御の量（`guard` を持つとき乱数を呼ばず加算を足す・設定のない敵は 0・隙は乱数を呼ばない・張るか → 量（張らなくても2回）・加算・持ち越す敵は溜めを足す） | `enemyIntent.js` の `createIntent`、`enemyDefense.js` の `rollDefense`、`enemyTurn.js` の `planEnemyTurn`（乱数の順）、`combatants.js` の `EnemyIntent`。隙の一覧・防御を持たない敵の列挙は書かない（#2 消す） |
    | C24a | 激昂（`fromTurn`・`stepPercent`・倍率の式・上限なし・切り捨てと1体のポイントの倍数・予告にかけるのは `enemyIntent.js` だけ・体当たりは溜めを足した威力全体（例）・かけないもの・識別子で分岐しない） | `enemyRage.js` の先頭・`rageStatusOf`・`ragedAmount`（かけないもの・整数だけ・例）、`enemyIntent.js` の先頭・`refreshIntent`（体当たり・例）、`enemySiege.js` の `siegePowerOf`（攻城兵器の威力は別に倍率をかける）、`Game.js` の `battleTurn`（L127。敵が替わると 1 に戻る）。「21 ターン目以降も防御はふつうどおり」は書かない（#33 消す） |
    | C25 | 1体のポイント（`unitPoints`・書かなければ 1・`unitPoints.js` が読む・`Game.enemyUnitPoints()`・幅はポイントで書き倍数にする・抽選は倍数から等確率・加算と激昂も倍数に切り捨て・`battle.js` はポイントを知らない） | `unitPoints.js` の先頭・`unitPointsOf`・`floorToUnit`、`amountRoll.js` の `rollAmount`、`createIntent`・`ragedAmount`・`grownMaxHp`、`Game.js` の `enemyUnitPoints`（L202）、`battle.js` の `computeBattle`（L72「1体のポイントを知らない」。#55） |
    | C26a | 札が燃える（ブレスの攻防・城の被害の後・設定の範囲から枚数・1本を選んで一番上・すぐ捨て札へ・列がすべて空なら止まる・山札・手札・捨て札は燃えない・補充しない・`burn` から読み識別子で分岐しない・城が落ちる攻防では燃えない） | `cardBurn.js` の先頭・`planActionBurns`・`applyBurns`、`enemyActions.js` の `breathAction`、`battle.js` の `computeBattle`（順序・「敵の種類や識別子では分岐しない」・`burns`・`burned`）、`enemyBattle.js` の `resolveEnemyBattle`（乱数の順） |
    | C36c（T4 の分） | `stockedIntent`・`refreshIntent`（何度通しても同じ・乱数なし・`amount` を数え直す・持ち越さない敵は予告そのもの） | `enemyIntent.js` の `refreshIntent`・`stockedIntent`。呼び側は `enemyTurn.js` の `INTENT_ADDITIONS`・`debugControls.js` の溜めの共通処理（L305）・`config.js`（L46） |
    | C38o | 行動の決まりを足すときの書き足す所 | `enemyBehaviors.js` の先頭の手順のブロック「足すときに書き足す所（行動の決まりの種類）」 |
    | E-L285 | `combatants.js`（敵の状態の生成・予告の型・`parts`・`minions`・`defenseStock`・`siege`・`mark`・`stock`・`spendStock`・`behaviorState`） | `combatants.js` の先頭・各型・`createEnemy`。作り方の参照先（行動の決め方・防御の量・予告のファイル名）は索引なので書かない（各ファイルの先頭にある） |
    | E-L286 | `amountRoll.js`（`rollAmount`・乱数は必ず1回・何も import しない） | `amountRoll.js` の先頭・`rollAmount`。使う側の一覧は索引なので書かない |
    | E-L287 | `enemyActions.js`（行動の形を作る関数・形を作るのはここだけ・新しい行動の形が要るときは関数を1つ足す・ブレスの燃やす札の範囲は設定の写し・`rollAmount` で抽選） | `enemyActions.js` の先頭・各関数 |
    | E-L288〜L296 | `behaviors/` の9ファイル（各決まりの状態・乱数・数え下ろし・隙） | 各ファイルの先頭と実装の JSDoc（上の C13〜C21 のとおり） |
    | E-L297 | `enemyBehaviors.js`（一覧・呼び分ける口・`isBehaviorState` は保存したデータの確かめ用・`situation`・`rollAttackHeal`・新しい決まりを足すとき） | `enemyBehaviors.js` の先頭・手順のブロック・各口・`rollAttackHeal` |
    | E-L305 | `enemyDefense.js`（張るか → 量・張らなければ `null`・1体のポイントの倍数） | `enemyDefense.js` の先頭・`rollDefense` |
    | E-L306 | `enemyTypes.js` | `enemyTypes.js` の先頭と各関数 |
    | E-L307 | `stageOrder.js`（乱数は呼ばない・`first`・`stageBagSlotOf`） | `stageOrder.js` の先頭・各関数 |
    | E-L308 | `starDraw.js`（乱数は呼ばず日付も読まない・写しはゲームの状態でない・答えは引数だけ・`seededIndex.js` だけを import） | `starDraw.js` の先頭・`extend`・`starDrawAt`・import 行 |
    | E-L310 | `seededIndex.js`（前の番号を順に計算せず乱数も呼ばない・`STREAM`・`mix32`） | `seededIndex.js` の先頭・`STREAM`・`mix32`・`seededIndex` |
    | E-L311 | `motionOrder.js` | `motionOrder.js` の先頭・`motionIndexAt`・`lastOfGroup`・`firstOfGroup` |
    | E-L312 | `bagOrder.js`（大きさ 1 を除く・`firstIndex` で固定・乱数は `STREAM`・`seededIndex.js` だけを import） | `bagOrder.js` の先頭・`bagSlotOf`・`bagMemberAt`・import 行 |
    | E-L313 | `stageBonus.js`（加算量を求めるのはこのファイルだけ・`grownMaxHp` は1か所・攻撃・防御の切り捨ては `enemyIntent.js`） | `stageBonus.js` の先頭・`grownMaxHp`、`enemyIntent.js` の `createIntent` |
    | E-L314 | `unitPoints.js`（何も import しない） | `unitPoints.js` の先頭・各関数 |
    | E-L315 | `enemyIntent.js`（ステージの加算・防御の量・倍率・`refreshIntent`・`stockedIntent`・予告にステージの加算を足し倍率をかけるのは1か所（攻城兵器の威力は `enemySiege.js`）） | `enemyIntent.js` の先頭・`createIntent`・`refreshIntent`・`stockedIntent`、`enemySiege.js` の `siegePowerOf`（「新規の」は書かない） |
    | E-L316 | `enemyRage.js`（激昂の式はここ1か所・`unitPoints.js` だけを import・敵の識別子を読まない） | `enemyRage.js` の先頭・各関数・import 行 |
    | E-L319 | `cardBurn.js`（燃やす札の決め方と列から捨て札への移し・乱数は渡されたものだけ） | `cardBurn.js` の先頭・`planActionBurns`・`applyBurns` |

    **発注者に確かめる箇所**: なし。

### タスク21: 突き合わせ（ルール層の攻防・敵の仕組み・記録・中断データ・デバッグ）
*   **作業内容** :
    *   `git show d5dd8cc:PROJECT_ARCHITECTURE.md` の L72・L90・L92〜L95・L97・L98〜L127・L200〜L208・L220・L265・L266・L269・L281〜L284・L298〜L304・L309・L317・L318・L320 を読み直し、振り分けの表で `T6`・`T7` がある行（T6: C8b・C26b・C28・C34a〜C34e・C35a〜C35c・C35e・C35f・C36a〜C36e・C37a〜C37e・C37i・D5f の `zeroPart`・E-L298〜E-L304・E-L320、T7: C29・C30a・C30c・C31a・C33c・C47b・C48・C49a・C50b・C50c・C51〜C53a・C54・D5b〜D5d・D5f・D5g・D5i・D5k・D5l・E-L265・E-L266・E-L269・E-L281〜E-L284・E-L309・E-L317・E-L318）の一つずつについて、今の `js/rules/` の `battle.js`・`enemyBattle.js`・`enemyTurn.js`・`enemyParts.js`・`enemySplit.js`・`enemyRaise.js`・`enemyStock.js`・`enemySiege.js`・`suspendData.js`・`bestScores.js`・`gameStats.js`・`battleRecord.js`・`score.js`・`debugLineup.js`・`debugRules.js`・`debugRuleItems.js`・`debugIntents.js`・`debugControls.js` を開いて確かめた（前のタスクの欄の記載を写さず、元の文の事実ごとに今のコメントの行を見た）。呼び側・守る側として `Game.js`・`combatants.js`・`enemyIntent.js`・`config.js`・`columnMarks.js`・`js/main.js`・`js/scenes/suspendStore.js`・`bestStore.js`・`dateSeed.js`・`BoardScene.js`・`BattleShowScene.js`・`UpgradeChoiceScene.js`・`TitleScene.js`・`boardDebug.js`・`js/anim/battleSteps.js` も開いて確かめた。
    *   コメントにない行は3か所見つかり、元の文のとおり書き足した（コメントの行の追加だけ。空行の追加なし。最初は4か所目として `restoreGame` に「`Game.js` はこのファイルを import しない。」を足したが、守る側は import しない側の `Game.js` でタスク6・7の外なので、監査の指摘で消し、下の確かめる箇所へ移した）: (1) `debugControls.js` の `chooseEnemyIntent` に「加算と防御の量は `game.intentOf` で付ける。」（E-L317・E-L318。コードは `game.intentOf(action)` を呼ぶが、コメントには無かった）。(2) `debugRules.js` の `applyNow` に「激昂の値は、敵の識別子では分けず、項目の種類（`rageTurn`・`rageStep`）で決める。」（E-L266。「乱数は呼ばない」は既存の文にあり、「敵の識別子では分けない」が無かった）。(3) `enemyParts.js` の `isEnemyPartsShape` に「最大 HP とは比べない。」（C50c。コードは `hp` との合計だけを比べる）。
    *   `git diff --numstat -- js/`: `debugControls.js` 1/0・`debugRules.js` 1/0・`enemyParts.js` 1/0（追加/削除。合計は追加 3 行・削除 0 行。`suspendData.js` は差分なし。修正後に取り直した）。実行される行・空行は変えていない。構文チェック: 3ファイルに `node --input-type=module --check < <ファイル>` を実行し、すべて成功。
    *   「タスク16で消すと採った」もの（#13〜#19 の「消す」側。C34a の猪の親子の絵・数、C34b の奇数なら親が1多い、C34d の `default`・`guard` の中身、C35e の今の設定の現況、C36e の数字の例、C37a の侵略軍の行動と狙い、C37i の数字）・要件4の範囲・経緯（`SUSPEND_VERSION` の版の履歴・「版 11 のデータは捨てられる」など）・設定の値（スライダー 110 個・20 行・26 個・今は 12 など）は書いていない・「ある」とも数えていない。タスク17で書いたもの（#41 の `planEnemyTurn`・#42 の `moveStage`・`switchEnemy`・#53 の `TitleScene.js` の `startGame`・#54・#55 の `battle.js` の `computeBattle`・#56 の `buildBattleSteps`・#60 の `updateBestScores`）が今のファイルにあることを確かめた。
    *   「`debugRuleItems.js:179` 付近の「…の 8 本」」の確認: `debugRuleItems.js` の `siegeItems` の `@returns`（今は L179。「…撃つまで 最小・最大] の 8 本。持たない敵は空」）は、もとからある文である。タスク7の前のコミット（`dd32ee0^`）の同じファイルに同じ文があり（当時は L178。タスク7が `RuleItem` に1行足した分だけ行がずれた）、タスク7の差分（`RuleItem` に「効く時期 `timing` の意味」の1行）には入っていない。このタスクでも足していない。もとからある文なので変えない（タスク16 #7 は資料から「兵器の 8 本」を消す採否で、ソースの既存のコメントは対象外）。
    *   複数のタスクの行は T6・T7 の分だけを確かめた（C36c の `enemyIntent.js` の側は T4（タスク20）、C37b の `config.js` の `EnemySiegeSpec` は T1（タスク19）、C37d の `Game.js` の `siegeEngine` は T2（タスク19）、D5g の `upgrades.js` の `fixedUpgradeValue` は T3（タスク20）、D5b・D5c・D5d・D5f・D5g・D5i・D5k・D5l の画面側（`debugTab.js`・`debugRuleSliders.js`・`boardDebug.js`・`boardFlow.js`）・文字（`debugText.js`）・配置（`debugLayout.js`）は T13・T14・T15 の受け持ち）。ただし C47b・C49a・C53a の元の文の事実は、守る側のコメントを開いて確かめた（下の表）。

    *   **diff 監査の指摘による修正**: (1) `suspendData.js` の `restoreGame` に足した「`Game.js` はこのファイルを import しない。」を消した（`Game.js` に `suspendData` の import が無いことは確かめ直した。守る側は `Game.js` でタスク6・7の外なので、E-L269 として確かめる箇所へ）。(2) C34c の括弧は `planEnemyTurn` の既存の文と同じ中身なので、もとからあるものとし、確かめる箇所から外した。(3) C8b の「結果の記録に修理の合計がない」の根拠を `gameStats.js` の `GameStats`（L18〜L26）に替え、確かめる理由から `enemyHeal` を外した。(4) E-L318 の「HP・攻撃・防御を決める操作は1体のポイントの倍数に合わせる」は、`setCastleHp`・`setEnemyHp`（L185-217）が倍数に合わせないのでコードと食い違い、確かめる箇所へ。(5) C50b の元の文 L204 の「★の抽選・くじ袋の決まりにしても形と版は変えない」は経緯として消した、と表に明記した。修正後、`suspendData.js` の `node --input-type=module --check` は成功し、`git diff --numstat -- js/` はタスク21の分が `debugControls.js`・`debugRules.js`・`enemyParts.js` に各 1/0（合計追加 3 行）になった。
    *   **2回目の修正（RES だけ）**: (1) 前回の修正で E-L269・E-L318 の2行をタスク6の欄の確かめる箇所の表に入れ、そこの C34c の行を消していたので、タスク6の欄を HEAD の内容に戻した。(2) E-L269・E-L318 の2行は下のタスク21の確かめる箇所の表に入れ、同じ表の C34c の行を消した（もとから `enemyTurn.js` の `planEnemyTurn`）。(3) C8b は、本表の行・確かめる理由・5章から `enemyHeal` を外し、出来事の `heal`（＝修理）の画面の名前の対応だけにした（敵の回復はコードの呼び名と画面の名前が同じで `battle.js` L23 にある）。(4) `git diff --numstat` の記載から `BootScene.js` の行を消した（今は出ない。改行だけの見かけの差だった）。

    | 振り分けの表の行 | 資料の今の文の要約 | 今ある所（`ファイル` の `関数`／`型`／先頭） |
    | --- | --- | --- |
    | C8b | 出来事の `heal`＝画面では「修理」（結果の記録には修理の合計を持たない） | 結果の記録に修理の合計がないことは `gameStats.js` の `GameStats`（L18〜L26 の項目に修理の合計が無い）。出来事の `heal`＝修理の画面の名前の対応は今のコメントに無く、新しい `PROJECT_ARCHITECTURE.md` の3章にもゲージ `heal`＝修理だけがある → 下の確かめる箇所へ。敵の回復はコードの呼び名と画面の名前が同じで、`battle.js` の `BattleInput`（L23）にもとからある |
    | C26b | 乱数は 回復の抽選 → 燃やす枚数（1回）→ 燃やす列（1枚ごとに1回）の順 | `enemyBattle.js` の `resolveEnemyBattle`（攻撃の直後の回復の抽選 → 燃やす枚数 → 燃やす列 → （計算の後）兵器の次の抽選）、`cardBurn.js` の `planActionBurns`（枚数に1回、1枚ごとに列の選択に1回） |
    | C28（T6 の分） | 出来事の並び。量 0 の相殺・ダメージ・回復は入れない・敵の攻撃の側（`enemyAttack`・`enemyWindup`・`enemyGuard`）は必ず入り、振りかぶり・防御だけは量 0・演出の段は作らない・`enemyDefend`（量は予告の `defense`・0 なら入らない）・`cardBurn`（量は燃えた枚数・`burns`・城の被害の後・敵の回復の前）・`enemyHeal`（城の被害・札が燃えるの後・敵の防御での相殺の前・量 0 なら入らない）・`enemyBlock`（量は自軍の攻撃と敵の防御の小さい方・余った防御は持ち越さない・持ち越す敵は `Game` が `enemyStock.js` で溜めに）・`enemyDefeat`（HP が 0 なら必ず入り回復が続く）・決着は `'lose'` だけ・`enemyDamage.parts`（当たる順・量 0 は入れない・合計は `enemyDamage` の量）・入力と結果の `enemyParts`（持たない敵は `null`・城が落ちた攻防は入力のまま）・Error になる場合（合計が敵の HP と違う・親子の敵の回復）・`resolveEnemyBattle` が `BATTLE_INPUTS`・`AFTER_BATTLE` で入力と敵の状態を作り `BattleResult` には足さない・子（`minionAttack`・`minions`・`minionSpawn`・入力の `minions`・`split`・結果の `minions`）・亡者（`raised`・`raisedByMinions`・入力の `raise`・結果の `minions` は子と亡者の合計・倒した／城が落ちた攻防は 0）・兵器（`siegeHit`・`siegeBreak`・`siegeFire`・入力の `siege`・結果の `siege`・`BattleResult` には足さず `siegeAfterBattle` が敵の状態に）・演出の段は出来事を写す | `battle.js` の `BattleInput`（`enemyParts`・`minions`・`split`・`siege`（例）・`raise`・`burns`）・`BattleEvent`（量 0 は入らない・敵の攻撃の側は必ず入る・`minionAttack`・`minionSpawn`・`siegeHit`・`siegeBreak`・`siegeFire`・`enemyWindup`・`enemyGuard`（防御の量は続く `enemyDefend`）・`enemyDefeat`・`enemyBlock` の量・`parts`・`raised`・`raisedByMinions`）・`BattleCalc`（`outcome` は `'lose'` か `null`・`burned`・`enemyParts`・`minions`・`siege`）・`computeBattle`（余った防御は消える・Error・順序（敵の行動 → 防御 → 子 → 相殺 → 城の被害 → 札が燃える → 敵の回復 → 防御での相殺 → 兵器 → 敵への攻撃 → 撃破・生まれた子 → 回復 → 兵器が撃つ）・`raise` の数え方・倒したのは合計 0 のときの1回だけ）、`enemyBattle.js` の `BATTLE_INPUTS`・`AFTER_BATTLE`・`EnemyBattleOutcome`（攻防の後に `game.enemy` へ入れる値）・`resolveEnemyBattle`、`Game.js` の `resolveBattle`（返った値を城・敵の状態に入れる）、`enemySiege.js` の `siegeAfterBattle`。「それ自体の演出の段は作らない」は `js/anim/battleSteps.js` の `buildBattleSteps`（「量が 0 の段は作らない」。ための動きを見せる振りかぶりだけ `charge` の段）、「演出の段は出来事を写す」も同関数（タスク16 #56） |
    | C29 | 結果の記録（`GameStats` の各項目・`enemyDefeat` 1つごとに 1・最大の一撃（とどめの超過を含み、敵の攻撃で城が落ちた攻防は数えない・兵器の攻撃で城が落ちた攻防は数える）・ゲームが持ち `gameStats()` は深い写し・新しいゲームで 0） | `gameStats.js` の `GameStats`・`COUNT_FIELDS`・`createGameStats`・`tallyBattle`・`addRelease`・`addDefeat`、`Game.js` の `gameStats`（深い写し）・`stats`（新しいゲームで 0 から） |
    | C30a | スコア（敵を倒すたびに項目ごと・式と初期値は `config.scoreItems`・書いた順が内訳の並び・`SCORE_RULES`・`scoreDefeat`・`scoreItemIds`・攻防の中で戦闘の記録から足す・3択の保存より前・負けた敵の分は入らない・`defeat.score`（`DefeatScore`）・乱数は呼ばない） | `score.js` の先頭・`SCORE_RULES`・`scoreItemIds`・`scoreDefeat`・`DefeatScore`、`Game.js` の `resolveBattle`（点を求めて足す・3択の保存より前・乱数は呼ばない・負けた敵の分は入らない）・`BattleResult` の `defeat` |
    | C30c（T7 の分） | 0 点の項目は内訳には入るが取った回数に数えず、見せるときに出さないのは `scoreText.js` | `score.js` の `ScoreBreakdown`・`scoreDefeat`（0 点も並びに入れる・出さないのは画面の側）、`gameStats.js` の `addDefeat`（点が 0 でなければ回数を 1 足す） |
    | C31a | 戦闘の記録（`turns`・`castleDamaged`（兵器の攻撃も被害）・`longestRun`・`spawnEnemy` で新しくなり `release`・`resolveBattle` で足す・点の項目が読む事実だけを持ち判定は計算の表・中断データの項目） | `battleRecord.js` の先頭・`BattleRecord`・`CASTLE_DAMAGE_EVENTS`・`recordRelease`・`recordBattle`、`Game.js` の `battleRecord`、`suspendData.js` の `FIELDS`・`SuspendData` の `battleRecord` |
    | C33c（T7 の分） | ふつうのゲームはいつも `RULES`（凍結）・デバッグのゲームだけ同じ形の写し（凍結しない・`js/main.js` が最初のゲームで `createDebugRules()` で1回だけ作りページを読み込み直すまで持つ・保存しない）・DEBUG タブで城・★の抽選・激昂・敵の値を変えられる | `debugRules.js` の先頭（デバッグのゲームが使う写し・写しを使うゲームだけに効く）・`createDebugRules`（凍結していない写し・写しの値はこのファイルの操作でだけ変える）・`copyPlain`・`ruleGroups`（城 → ★の抽選 → 激昂 → 敵）、`debugRuleItems.js` の先頭（DEBUG タブで変えられるルールの値）、`js/main.js` の `debugRules`（「最初のデバッグのゲームで作り、ページを読み込み直すまで持つ。保存しない」）、`BoardScene.js` の `BoardOptions` の `rules`（省略は `RULES`・デバッグでは写し）、`Game.js` の `constructor`（`config` の既定は `RULES`） |
    | C34a | 親と子を持つ敵（`brood`・計算は `enemyParts.js`（何も import しない）・画面・演出は読むだけ） | `enemyParts.js` の先頭（親と子を持つ敵の純粋な計算・何も import せず画面・エンジンには触れない・ルール層）。「画面・演出は結果と状態を読むだけ」は `PROJECT_CONSTITUTION.md` 3章（ルールと画面の分離）の一般則で、この敵だけの決まりではない。親（中くらいの絵）・子（うり坊の群れ・1体1ポイント）は「消す」（#13） |
    | C34b | HP の分け方（`partMaxHps`・式・`hp === parent + child` を保つ・ゲージ・数・倒したか・記録・点は `hp` を読む・ステージの加算の後の最大 HP で分ける） | `enemyParts.js` の `partMaxHps`（式）・`createEnemyParts`（`maxHp` はステージの加算の後）・`EnemyParts`（`Enemy` の `hp` を読む）、`combatants.js` の `Enemy` の `parts`（`hp === parts.parent + parts.child` を保つ）・`createEnemy`。「奇数なら親が1多い」は「消す」（#14） |
    | C34c | 局面（`together`・`enraged`・`young`・`null`・予告を決めるとき `planEnemyTurn` が渡す・攻防で変わると次のターンの予告から） | `enemyParts.js` の `ENEMY_SITUATIONS`・`enemySituationOf`、`enemyTurn.js` の `planEnemyTurn`（「予告を決めるときの局面で行動が決まり、攻防で局面が変わると次のターンの予告から新しい局面の行動になる」。タスク16 #41）。括弧の「攻防の結果の画面を見ている間の予告は前の局面のまま」は、`planEnemyTurn` の「攻防で局面が変わると次のターンの予告から新しい局面の行動になる」と同じ中身で、もとからある（もとから: `enemyTurn.js` の `planEnemyTurn`） |
    | C34d | 当たる順（`brood.hitOrder`・`battlePartsOf`・`splitPartDamage`・相殺・合計・倒したかは分けない） | `enemyParts.js` の `BattleParts`・`battlePartsOf`（`kind` から順・なければ `default`）・`splitPartDamage`、`config.js` の `EnemyBroodSpec` の `hitOrder`、`battle.js` の `computeBattle`（`enemyDamage` の量は合計・倒したのは合計 0 のときだけ）・`BattleEvent` の `parts`（量の合計は `amount`）。`default`・`guard` の中身は「消す」（#15） |
    | C34e | 倒したのは合計 0 のとき1回だけ（親だけ・子だけが 0 でも `enemyDefeat`・倒した数・点は数えない）・敵の回復は扱わない（`enemyHeal` で Error） | `battle.js` の `computeBattle`（倒したのは合計 0 のときの1回だけ・`enemyDefeat`・倒した数・点は数えない）・`BattleInput` の `enemyParts`（`enemyHeal` は 0）・`computeBattle` の Error |
    | C35a | 子を持つ敵（`split`・与えたダメージ × percent ÷ 100 の切り上げ・コードの呼び名は `minion`・次のターンのふつうの攻撃に上乗せ・上限・加算・激昂なし・倒した攻防では生まれない・関数の一覧・何も import しない・画面では子スライム） | `enemySplit.js` の先頭（責務・何も import しない・コードの呼び名は `minion`・スライムの子スライム・亡者）・`minionBirths`（式・上限・ステージの加算・激昂の倍率はない）、`battle.js` の `BattleEvent`・`BattleCalc` の `minions`（倒した攻防では生まれない）・`computeBattle`（子をふつうの攻撃に上乗せ）、`config.js` の `EnemySplitSpec` |
    | C35b | `enemy.minions` は攻防の後は生まれた数・予告の `minions` は `enemyIntentOf` が `INTENT_ADDITIONS` の2行目で写す・0 でも付く・ほかの敵は持たない・敵が替わると 0・識別子で分岐せず `hasMinions` | `enemySplit.js` の `intentWithMinions`（子を持つ敵だけ・0 でも付ける）・`hasMinions`、`combatants.js` の `Enemy` の `minions`・`createEnemy`（`minions` は 0）、`battle.js` の `BattleCalc` の `minions`、`enemyTurn.js` の `INTENT_ADDITIONS`（2行目）・`enemyIntentOf`、`Game.js` の `intentOf`・`spawnEnemy`、`config.js` の先頭の子の段 |
    | C35c | 攻防（上乗せ・合計の式はそのまま・子が先・剣では消せない・盾の兵と相打ち・越えた分が城） | `enemySplit.js` の `minionShares`（子が先・合計は呼ぶ側の今の式・盾の兵と相打ち・城の被害も子の分が先）、`battle.js` の `computeBattle`（子が先・子は自軍の剣では消せない（剣は敵にだけ当たる））・`BattleEvent` の `minions` |
    | C35e | 亡者の敵（`raise: true`・兵が倒されると亡者・コードの呼び名は `minion`・襲い方・予告・状態・中断データは子と同じ仕組みで違いは数の決まり方だけ・両方持つと足し合わせ） | `enemyRaise.js` の先頭（死んだ自軍の兵を亡者にする・襲い方・予告・状態・中断データは `enemySplit.js` の子と同じ仕組みで違いは数の決まり方だけ）、`enemySplit.js` の先頭（コードの呼び名は `minion`）・`hasMinions`（`split` か `raise`）、`battle.js` の `BattleCalc` の `minions`（生まれた数と亡者の人数の合計）、`config.js` の `EnemySpec` の `raise`。「今の設定ではどちらか一方だけ」は「消す」（#16） |
    | C35f | 亡者になる兵（敵自身の攻撃で死んだ盾・シールドで死んだ剣・前のターンの亡者と相打ちの盾・ならないもの・倒した／城が落ちた攻防では 0・人数・並び・精鋭は使い切られたら1体・割り切れない上振れ・出来事 `raised`・`raisedByMinions`） | `battle.js` の `BattleEvent`（`raisedByMinions`・`raised`・倒した・城が落ちた攻防では 0）・`computeBattle`（`raise` の数え方・本体に当たった剣・使われなかった兵・修理・金貨は亡者にならない）、`enemyRaise.js` の `TroopPoints`・`troopPointsOf`・`troopDeaths`（並び・精鋭は使い切られたら1体・割り切れない上振れ・人数）・`raiseTroopsOf` |
    | C36a | 溜める敵（`carryDefense: true` だけが持ち越す・ほかは消える・何も import しない・`carriesDefense`・識別子で分岐しない・`computeBattle` は変えない） | `enemyStock.js` の先頭（何も import しない）・`carriesDefense`（設定に `carryDefense: true`）、`battle.js` の `computeBattle`（余った防御は消える・持ち越す敵の余りは `enemyStock.js` で求める・この計算は変えない）、`config.js` の `EnemySpec` の `carryDefense`・先頭の敵の種類の手順のブロック（識別子で分岐する if は書かない・持ち越すかは `carryDefense: true`（`carriesDefense`）で決まる） |
    | C36b | 溜めの持ち方（`enemy.defenseStock`・持ち越さない敵は 0・予告の `defense`＝防御を取る：溜め ＋ 今回足す量、攻撃・身をかがめる：溜め、体当たり：0） | `combatants.js` の `Enemy` の `defenseStock`・`createEnemy`、`enemyStock.js` の `intentWithStock`（`spendStock` の予告（体当たり）は `defense`＝素の防御、それ以外は `defense`＝溜め＋素の防御・例） |
    | C36c（T6 の分） | 予告への付け方（`intentWithStock`・`stock { gain, spent }`・何度通しても同じ・`amount` は触らない・`stockedIntent`・呼ぶのは `enemyIntentOf`（`INTENT_ADDITIONS` の1行目）と `setEnemyStock`・体当たりの威力は溜めを足した威力全体に倍率をかけ溜めそのものにはかけない） | `enemyStock.js` の `intentWithStock`・`stockSpentOf`（何度通しても同じ・`amount` は付け直さない・`stockedIntent` を通すこと）、`enemyTurn.js` の `INTENT_ADDITIONS`（1行目）・`enemyIntentOf`、`debugControls.js` の `setEnemyStock`（`stockedIntent`・溜めを足した威力全体に激昂の倍率）、`enemyIntent.js` の `refreshIntent`・`stockedIntent`（T4。タスク20の欄）、`combatants.js` の `EnemyAction` の `spendStock`・`EnemyIntent`（`Game.intentOf` の `stockedIntent`） |
    | C36d | 攻防の後の溜め（`stockAfterBattle`・`defense − enemyBlock`・倒した攻防は 0・城が落ちた攻防はそのまま・体当たりは 0・`AFTER_BATTLE` の `defenseStock` の行・`Game.resolveBattle` が入れる） | `enemyStock.js` の `stockAfterBattle`、`enemyBattle.js` の `AFTER_BATTLE`（3行目 `defenseStock`）・`resolveEnemyBattle`、`Game.js` の `resolveBattle`（返った値を城・敵の状態に入れる） |
    | C36e | 体当たりの威力の決まる時（身をかがめるのターンの攻防の後の溜めで決まる・削るほど弱い・上限なし）・例の数字・中断データは形・版を変えず読み戻した予告の量はそのまま使う | `enemyStock.js` の `stockAfterBattle`（体当たりの予告は身をかがめるのターンの攻防の後の溜めで決まる・削るほど弱い・溜めに上限はない）、`suspendData.js` の `SuspendData`（「激昂の倍率は持たない（予告の `amount`・`baseAmount` は保存した値のまま）」）、`config.js` の先頭の溜める敵の段（`SUSPEND_VERSION` は上げない）。数字の例は「消す」（#17） |
    | C37a | 攻城兵器の敵（`siege`・`EnemySiegeSpec`・`hasSiege`・盾で防げない大ダメージ・`enemySiege.js` の import は `amountRoll.js`・`enemyRage.js`・`stageBonus.js`・`unitPoints.js` だけ・識別子で分岐しない） | `enemySiege.js` の先頭・`hasSiege`・import 行、`config.js` の `EnemySiegeSpec`・`EnemySpec` の `siege`。侵略軍の行動・狙いは「消す」（#18） |
    | C37b（T6 の分） | `enemy.siege`＝`{ engine, untilNext }`（持たない敵は `null`）・`engine` の各項目・`untilNext`・行動の決まりの状態に入れない理由 | `enemySiege.js` の `SiegeEngine`・`SiegeState`（行動の決まりの状態に入れない理由・溜め `defenseStock`・子 `minions` と同じ置き方）、`combatants.js` の `Enemy` の `siege`。設定の各項目の意味は `config.js` の `EnemySiegeSpec`（T1。タスク19） |
    | C37c | `advanceSiege`（`planEnemyTurn` が予告と決まりの状態の後に呼ぶ・`TURN_ADVANCES` の `siege` の行・撃つまでを 1 減らす・最初のターンの抽選・`spawnSiegeEngine`・HP と威力の丸め・乱数の順・兵器のない敵は乱数なし・例） | `enemySiege.js` の `advanceSiege`（呼ぶ順・撃つまでを 1 減らす・最初のターンの抽選・乱数の数・例）・`spawnSiegeEngine`（HP・威力の丸め・乱数 1 回）、`enemyTurn.js` の `TURN_ADVANCES`（`siege` の行）・`planEnemyTurn`（乱数は行動の決まりの抽選 → 防御の抽選 → 兵器の数えの順） |
    | C37d（T6 の分） | 威力の求め方（`siegePowerOf`・撃つターンの激昂の倍率を威力の元にかけて切り捨てる・数字は変わらない・式はここ1か所・予告に入れない理由・画面・演出は `game.siegeEngine()` だけを読む） | `enemySiege.js` の `siegePowerOf`（式はここだけ・撃つターンの激昂の倍率・数字は変わらない・DEBUG で数え直る・予告に入れない理由）、`enemyRage.js` の `ragedAmount`（倍率をかけて 1 体のポイントの倍数に切り捨てる）、`Game.js` の `siegeEngine`（画面・演出・写しはこれだけを読む）・`enemySiege.js` の `SiegeView` |
    | C37e | 攻防（敵の防御 → 兵器 → 本体・例・傷は残る・最後（修理の後）に撃つ・盾は使われない・撃たない条件・城が落ちれば負け・攻防の後の次の兵器の抽選・倒した攻防では残らない・`siegeBattleInput`・`siegeHitOf`・`siegeFireOf`・兵器のない敵は今と同じ） | `battle.js` の先頭・`BattleInput` の `siege`（例・`fires` なら修理の後に威力の全部が城の被害）・`BattleEvent`（`siegeHit`・`siegeBreak`・`siegeFire`）・`BattleCalc` の `siege`（城が落ちた攻防は入力のまま・撃っていない）・`computeBattle`（順序・城が落ちれば `lose`）、`enemySiege.js` の先頭（盾で防げない）・`siegeBattleInput`・`siegeHitOf`・`siegeFireOf`（撃たない条件・`min(威力, 城の HP)`）・`siegeAfterBattle`（傷は残る・撃った・壊れた兵器は消えて次の兵器までを抽選・倒した攻防は残らない・城が落ちた攻防はそのまま・乱数 1 回）。「兵器のない敵は今と同じ」は `BattleInput` の `siege`（省く・`null` は兵器がない）・`BattleCalc` の `siege`（`null`）にある |
    | C47b | 形・壊れた値を「ベストなし」にする読み方・書き換えと NEW の判定はルール層の純粋な計算・「今日」は `game.seed`（年月日の整数）で表しルール層は日付を読まない・保存された日付が今日と違えば今日のベストは 0 とみなす・同じ点・低い点は更新しない・呼ぶのは負けの結果が出た1回・戻り値は結果の画面へ | `bestScores.js` の先頭（保存・読み込み・日付の取得はしない）・`BestScores`（`date` はゲームの種）・`readBestScores`（壊れた値はベストなし）・`updateBestScores`（同じ点・低い点は更新しない・日付違いは今日のベストを 0 とみなす・日付はそのゲームの日付で書き換える）、`dateSeed.js` の `seedOfDate`（年×10000＋月×100＋日）、`bestStore.js` の `recordBestScores`（戻り値・デバッグは `null`）、`BattleShowScene.js` の `update`（負けの結果が出ていれば中断データを消してベストを記録し結果の画面を積む） |
    | C48 | 中断データの概要（ブラウザを閉じても「再開」から閉じたターンの始まり（または3択の段階）に戻る・1つだけ・上書き） | `suspendData.js` の先頭（ブラウザを閉じても「再開」から続けるためのデータ・ターンの始まり、または3択の段階）、`suspendStore.js` の先頭・`SUSPEND_NAME`（保存の名前は1つ）・`saveSuspend`（上書きで保存する） |
    | C49a | いつの状態か（各ターンの始まり（予告などの抽選が決まった後・操作の前）と3択の段階（敵を倒した後）・保存を呼ぶ4か所（新しいゲームの `BoardScene.init`（再開の盤面では呼ばない）・`goToNextPhase`・`goToUpgradeChoice`・`UpgradeChoiceScene`）） | `suspendData.js` の `toSuspendData`（ターンの始まりは予告などの抽選が決まった後・3択の段階は敵を倒した後・操作の前に呼ぶ）・`SuspendData` の `stage`、`suspendStore.js` の `saveSuspend`（呼ぶのは次の4か所だけ。4か所とも元の文のとおり）。呼ぶ側の `BoardScene.js` の `init`（再開では保存しない）・`BattleShowScene.js` の `goToNextPhase`・`goToUpgradeChoice` にも書いてある |
    | C50b | 版番号はここ1か所・★の抽選・くじ袋の決まりにしても形と版は変えない（並びそのものは持たず、`seed`・ステージの番号・今の敵から続く） | `suspendData.js` の `SUSPEND_VERSION`（版番号はここ1か所・並びそのものは持たず、`seed`・ステージの番号・今の敵から続く）。「抽選・袋を入れる前の途中のゲームは…」は経緯で「消す」。元の文 L204 の「★の抽選・くじ袋の決まりにしても形と版は変えない」も経緯として消した（今の事実の側は `SUSPEND_VERSION` の L31-32 で足りる） |
    | C50c | 項目の表 `FIELDS`（形・全項目・各項目の確かめ・捨てる形・`battleRecord` は `stats` と `upgrades` の間・`structuredClone`）。`parts`・`minions`・`defenseStock`・`siege` を持つ敵・持たない敵の値と形違いは捨てる・`mark` の確かめ・設定の数値とは比べない | `suspendData.js` の `SuspendField`（保存・確かめ・戻しの1行・共有しない写し）・`FIELDS`・`SuspendData` の各 `@property`（全項目・`enemy` の `parts`・`minions`・`defenseStock`・`siege`）・`isIntentShape`（予告の各項目・`mark` は `isColumnMarkShape`・`spendStock`）、`enemyParts.js` の `isEnemyPartsShape`（親子の敵は `parent`・`child` だけで 0 以上の整数・合計が `hp` と同じ・親子でない敵は `null` だけ。**今回「最大 HP とは比べない。」を書き足した**）、`enemySplit.js` の `isEnemyMinionsShape`、`enemyStock.js` の `isEnemyStockShape`（設定の数値とは比べない）、`enemySiege.js` の `isSiegeShape`（5つのキー・余分なキーは false・設定の数値とは比べない）、`columnMarks.js` の `isColumnMarkShape`、`gameStats.js` の `isGameStats`、`battleRecord.js` の `isBattleRecord`、`upgrades.js` の先頭（強化で変わる値は状態から求める）。`battleRecord` が `stats` と `upgrades` の間にあることは `FIELDS` の並びそのもの |
    | C51 | 持たないもの（`outcome`・`config`・画面や演出の状態・再開した3択は入りから・激昂は戦闘のターンと設定から決まる・予告の量は保存した値のまま） | `suspendData.js` の `SuspendData`（保存しないもの: `outcome`（いつも null）・`config`・画面の状態・再開した3択は入りから始める・激昂の倍率は持たない（予告の `amount`・`baseAmount` は保存した値のまま）） |
    | C52 | 口（`toSuspendData`・`readSuspendData`（例外を投げない）・`restoreGame`（乱数の状態も戻る）・決まりの状態は `isBehaviorState` で種類で分岐する if を書かない） | `suspendData.js` の `toSuspendData`（ゲームは変えない）・`readSuspendData`・`restoreGame`・`FIELDS` の `enemy` の行のコメント、`enemyBehaviors.js` の `isBehaviorState` |
    | C53a | 捨てる条件（`readSuspendData` が `null`・敵の数値だけが変わったときは捨てない・敵を倒したときは消さない・手札の長さは `handSizeOf` と比べ呼ぶ順・`loadSuspend` が消す・`?debug` では消さない・負けの結果で消す・「はじめる」は確かめない） | `suspendData.js` の `readSuspendData`（版番号・形・`actionsLeft <= actionsMax`・段階の整合・手札の長さ・全部の札の組の順・敵の数値などは設定と比べない）・`isStageConsistent`（3択の段階でない敵の HP 0 を捨てる）・`isHandConsistent`（`handSizeOf` と比べる・設定の `handSize` とは直接比べない）・`hasAllCards`、`suspendStore.js` の `loadSuspend`（読めないときはその中断データだけを消してから `null`・デバッグなら `null`）、`BattleShowScene.js` の `update`（負けの結果が出ていれば中断データを消す）、`BoardScene.js` の `init`（再開するときは消去もしない）、`TitleScene.js` の `startGame`（タスク16 #53）。「敵を倒したときは消さない」は、消すのが「負けの結果が出ていれば」だけと書いてある `BattleShowScene.js` の `update` に当たる（書き足しなし） |
    | C54 | `FIELDS` に足す決まり（1行足す・`check` は形だけ・設定の数値と比べない・`load` は値を写して使う・`SUSPEND_VERSION` を上げる） | `suspendData.js` の先頭の手順のブロック「足すときに書き足す所（中断データの項目）」（`FIELDS` に1行・`check` は形だけで設定の数値と比べない・`SUSPEND_VERSION` を上げる）、`SuspendField` の `load`（値を写して使う）。3章にファイル名は新しい `PROJECT_ARCHITECTURE.md` の3章にある |
    | D5b（T7 の分） | `setTroopGauge`（段取り中・0 以上の整数・精鋭がなくなる（`clearEliteOf`）・今の値のままなら何も変わらず精鋭も消えない・数は値のまま） | `debugControls.js` の `setTroopGauge`（段取り中・兵のゲージ・0 以上の整数・上限は決めない・精鋭はなくなる・今の値のままなら何も変わらず精鋭も消えない）。「0〜99 は目安・つまみが端」は `debugTab.js` の `TROOP_SLIDER`（T15） |
    | D5c（T7 の分） | 先の並びの一覧の1行（1行の形・今のステージ・袋の位置（`LineupRow.bag`・1 から・並びの上での位置・敵を切り替えても変わらない）・`stageLineupRow`）・ステージの移りは 1 より下へ行かず上の限りなし | `debugLineup.js` の先頭・`LineupRow`・`stageLineupRow`（今のステージの行も並びの上の位置・DEBUG で敵を切り替えても変わらない）、`debugControls.js` の `moveStage`（行き先は 1 以上・上の限りはない） |
    | D5d | 次の行動の指定（混乱の「混乱＋…」は印の列が付き間隔を引き直す・「攻撃と防御」は印を外し残りは変えない・猪の親子は今の局面でできる行動だけ・枠は局面ごとの最大・ゴーレム（体当たりの威力は今の溜め）） | `debugIntents.js` の `INTENT_TABLE`（`confuse` の行の2行のコメント・`brood` の行・`hoard` の行）・`planChosenIntent`（`state` は `confuse` の「攻撃と防御」と `hoard` だけが読む）、`debugControls.js` の `intentChoiceIdsOf`・`intentChoiceSlotCount`・`chooseEnemyIntent`（決まりの状態を渡す）、`enemyStock.js` の `stockAfterBattle`・`enemyIntent.js` の `refreshIntent`（体当たりの威力は溜めで決まる） |
    | D5f | 城と敵の HP（1 にする・満タン・親と子の扱い・予告は変えない）・親・子を 0 にする（条件・1 を残す・予告の決め直し・`zeroPart`）・子・亡者の操作・溜めの操作・兵器の3つ（効く条件・何もしない条件・乱数・触らないもの） | `debugControls.js` の `setCastleHp`・`setEnemyHp`・`zeroEnemyPart`・`zeroEnemyChild`・`zeroEnemyParent`・`addEnemyMinions`・`clearEnemyMinions`・`setEnemyStock`・`addEnemyStock`・`clearEnemyStock`（体当たりの攻撃の分は残る）・`spawnEnemySiege`・`fireEnemySiegeNow`・`setEnemySiegeHpToOne`、`enemyParts.js` の `zeroPart`・`partsWithTotal`（「ボタンはどの敵でも出る」は `debugTab.js`（T15）） |
    | D5g（T7 の分） | 強化の操作（「3択を出す」・選ぶと今の段取りへ戻る・「すべて外す」（手札と「この戦闘の間」）・上限は何も起きない・効く時期・城の最大 HP はすぐ増える・手札の枠はその場で増える） | `debugControls.js` の `upgradeChoices`・`addUpgrade`（上限で止まる・自動兵士・アクションポイント・次の戦闘の間は次のターンの頭から・手札の枠はその場・精鋭は次に放つときから・城の最大 HP はすぐ）・`clearAllUpgrades`・`openUpgradeChoice`（選ぶと今の段取りへ戻る・ステージは進まない）、`upgradeEffects.js` の `elitePower`（確率を取らなくても取れる。T3）、`upgrades.js` の `fixedUpgradeValue`（T3） |
    | D5i（T7 の分） | ルールの値（並び・元に戻す・組の見出しの並び・1体のポイントの刻み・効く時期の意味・写しの値は `debugRules.js` の操作でだけ変える・すぐ効く値の扱い（最大 HP・`fitPartsToMax`）・最小 ≤ 最大・元に戻す・保存しない） | `debugRules.js` の先頭・`createDebugRules`・`applyNow`（すぐ効く値・親と子の `fitPartsToMax`・今の HP は超えるときだけ下げる・激昂は数え直す。**今回「敵の識別子では分けない」を書き足した**）・`ruleGroups`・`ruleItemInfo`（`unit`）・`ruleTiming`（`'onAppear'`）・`setRuleValue`（最小 ≤ 最大・刻み）・`resetRuleValues`、`debugRuleItems.js` の `RuleItem`（効く時期 `timing` の意味・`unit`）・`rangeItems`・`BEHAVIOR_ITEMS` の `confuse`・`hoard` のコメント（スライダーに出さない値）、`js/main.js` の `debugRules`（保存しない）。猪の項目名・時期の文字は `debugText.js`（T13）、値の範囲・刻みは `debugRuleSliders.js`（T15） |
    | D5k（T7 の分） | 戦闘のターンの番号の変更（段取りの間・数え直す・抽選し直さない・乱数なし・元に戻すと元の量・敵を切り替えると 1） | `debugControls.js` の `setBattleTurn`・`switchEnemy`（戦闘のターンの番号は 1 に戻す）。表示と曲が合う点は `boardDebug.js`（T15） |
    | D5l（T7 の分） | `moveStage`（そのステージの敵・HP 満タン・決まりの状態は初期値・予告を決め直す・戦闘のターンは 1）・`switchEnemy`（種類だけ・番号は変えない・加算は今のステージ・倒すと次のステージのふつうの敵）・段取りの間だけ・触らないもの | `debugControls.js` の `moveStage`・`switchEnemy`（タスク16 #42 の「（戦闘の記録は `spawnEnemy` で新しくなる）」を含む）、`Game.js` の `enterStage`・`spawnEnemy`。`releaseShow.isBusy()`・`enterSwitchedEnemy` は T15・T14 |
    | E-L265 | `debugRuleItems.js`（`RULE_ITEMS`・`ruleItemById`・城・★の抽選・激昂・敵の種類・防御・行動の決まりごとに組み立て・`unit`・`assault`・`split`・`confuse`（最初の混乱のターンは出さない）・`rangeItems` の `timing`・ゴーレム（最初の防御を取るターンは出さない）・兵器の項目） | `debugRuleItems.js` の先頭・`RuleItem`・`item`・`rangeItems`・`BEHAVIOR_ITEMS`（`confuse`・`hoard` のコメント）・`defenseItems`・`siegeItems`・`splitItems`・`stageStarItems`・`rageItems`・`buildItems`・`RULE_ITEMS`・`ruleItemById`。個数（13 本・6 本・9 本・14 本・8 本）は値で書かない |
    | E-L266 | `debugRules.js`（`createDebugRules`・問い合わせ・操作・最小 ≤ 最大・すぐ効く値・`VALIDATORS`・`unit`・`fitPartsToMax`・`isEnemyGroup`・`ruleTiming`・`applyNow`（城の最大 HP は強化の足し分を足す・激昂は敵の識別子で分けず乱数を呼ばない）・DEBUG タブから `boardDebug.js` 経由でだけ呼ばれる・写しは `js/main.js` が作る） | `debugRules.js` の先頭・各関数（`createDebugRules`・`ruleGroups`・`ruleItemInfo`・`ruleValue`・`ruleTiming`・`setRuleValue`・`resetRuleValues`・`applyNow`・`isEnemyGroup`・`VALIDATORS`）、`js/main.js` の `debugRules`。「`boardDebug.js` 経由でだけ呼ばれる」は新しい `PROJECT_ARCHITECTURE.md` の2章（「デバッグの状態の書き換え: `debugControls.js`・`debugRules.js`（呼ぶのは `boardDebug.js`）」）に残り、ソースの側は `boardDebug.js` の先頭が「ルール層のデバッグ用の操作を呼び」と呼ぶ側を書いている |
    | E-L269 | `suspendData.js`（`SUSPEND_VERSION`・`FIELDS`・`isStageConsistent`・`isHandConsistent`・各口・札の全部の組は `createDecks` で作った札と比べる・`Game.js`・`rng.js`・`piles.js` などを import し `Game.js` はこのファイルを import しない・各項目の確かめ・版の足した履歴） | `suspendData.js` の先頭・各関数・`hasAllCards`（`createDecks` で作った札と比べる）・`restoreGame`・手順のブロック。「`Game.js` はこのファイルを import しない」は書かない（守る側は `Game.js` でタスク6・7の外）→ 下の確かめる箇所へ。版の履歴は経緯（`SUSPEND_VERSION` の既存の行は変えていない） |
    | E-L281 | `gameStats.js`（`createGameStats`・`tallyBattle`・`addRelease`・`addDefeat`・`isGameStats`・最大の一撃は兵器の攻撃で城が落ちた攻防も剣の分を数える） | `gameStats.js` の先頭・各関数（`tallyBattle` に兵器の攻撃で城が落ちた攻防は数えるとある） |
    | E-L282 | `battleRecord.js`（各関数・城が被害を受けたかに兵器の攻撃（量 1 以上）も数える） | `battleRecord.js` の先頭・`CASTLE_DAMAGE_EVENTS`・`recordBattle`（量が 1 以上）・各関数 |
    | E-L283 | `score.js`（`SCORE_RULES`・`scoreItemIds`・`scoreDefeat`・`DefeatScore`・表にない識別子は Error） | `score.js` の先頭・`SCORE_RULES`・`scoreItemIds`・`scoreRuleOf`（`@throws`）・`scoreDefeat`・`DefeatScore` |
    | E-L284 | `bestScores.js`（`BestScores`・`readBestScores`・`updateBestScores(stored, date, score)`・`Storage` には触らない・読み書きは `bestStore.js`） | `bestScores.js` の先頭（保存・読み込み・日付の取得はしない・何も import しない）・各関数・型、`bestStore.js` の先頭（読み書きはここ） |
    | E-L298 | `enemyTurn.js`（`planEnemyTurn`・`enemyIntentOf`・表の行の形と3行・読むだけ・乱数の順・付け足しは乱数を呼ばない・新しい付け足しは表に1行足す） | `enemyTurn.js` の先頭・`INTENT_ADDITIONS`・`TURN_ADVANCES`・`enemyIntentOf`・`planEnemyTurn`、`Game.js` の `planIntent`（`Object.assign` で入れる）・`intentOf`。「表に1行足す」は `config.js` の先頭の敵の種類の手順のブロック（`TURN_ADVANCES`（行は `{ key, advance }`）・`INTENT_ADDITIONS`（行は `{ add }`）） |
    | E-L299 | `enemyBattle.js`（`resolveEnemyBattle`・乱数の順・`BATTLE_INPUTS` の5行・`AFTER_BATTLE` の4行・読むだけ・新しい入力・状態は表に1行足す） | `enemyBattle.js` の先頭・`BATTLE_INPUTS`・`AFTER_BATTLE`・`resolveEnemyBattle`、`Game.js` の `resolveBattle`。「表に1行足す」は `config.js` の先頭の敵の種類の手順のブロック（`BATTLE_INPUTS`（行は `{ key, input }`）・`AFTER_BATTLE`（行は `{ key, after }`）） |
    | E-L300 | `enemyParts.js`（何も import しない・各関数） | `enemyParts.js` の先頭・各関数（`partMaxHps`・`createEnemyParts`・`enemySituationOf`・`battlePartsOf`・`splitPartDamage`・`fitPartsToMax`・`partsWithTotal`・`zeroPart`・`isEnemyPartsShape`） |
    | E-L301 | `enemySplit.js`（何も import しない・各関数・`hasMinions` が `intentWithMinions`・`isEnemyMinionsShape` の判定に使われる） | `enemySplit.js` の先頭・各関数（`intentWithMinions`・`isEnemyMinionsShape` が `hasMinions` で判定する） |
    | E-L302 | `enemyRaise.js`（何も import しない・`TroopPoints`・`troopPointsOf`・`troopDeaths`・`raiseTroopsOf`） | `enemyRaise.js` の先頭・各関数・型 |
    | E-L303 | `enemyStock.js`（何も import しない・各関数・識別子で分岐しない・呼ぶのは `stockedIntent`） | `enemyStock.js` の先頭・各関数（`intentWithStock` に「予告に溜めを付けるときは `stockedIntent` を通すこと」）・`config.js` の先頭の敵の種類の手順のブロック（識別子で分岐する if は書かない） |
    | E-L304 | `enemySiege.js`（import 4つ・`Math.random` は呼ばず渡された乱数だけ・識別子で分岐しない・各関数） | `enemySiege.js` の先頭（渡された乱数だけ・識別子では分岐しない）・import 行・各関数 |
    | E-L309 | `debugLineup.js`（`stageLineupRow`・`bag`・offset 0 は今の敵・★と名前は設定から・状態は変えない・`stageOrder.js`・`enemyTypes.js` だけを import） | `debugLineup.js` の先頭（`import` は `stageOrder.js` と `enemyTypes.js` だけ・状態は読むだけで変えない）・`LineupRow`・`stageLineupRow` |
    | E-L317 | `debugIntents.js`（`INTENT_TABLE`・`intentChoiceIds`・`planChosenIntent`・加算と防御の量は `debugControls.js` が `game.intentOf` で付ける・`chosenIntentOf`・乱数は渡されたものだけ・`brood`・`confuse`・`hoard` の行・新しい決まりを足すときは表の1行） | `debugIntents.js` の先頭・`INTENT_TABLE`・各関数、`debugControls.js` の `chooseEnemyIntent`（**今回「加算と防御の量は `game.intentOf` で付ける。」を書き足した**）、`enemyBehaviors.js` の先頭の手順のブロックと `config.js` の先頭の敵の種類の手順のブロック（`debugIntents.js` の `INTENT_TABLE` に1行） |
    | E-L318 | `debugControls.js`（各操作・段取り中だけ・問い合わせ・`boardDebug.js` 経由でだけ呼ばれる・1体のポイントの倍数・親と子・子・溜め・兵器の操作・次の行動の指定は `behaviorState` を渡す・`hasMinions`・`carriesDefense`） | `debugControls.js` の先頭・各関数（`setTroopGauge`・`moveStage`・`switchEnemy`・`addUpgrade`・`clearAllUpgrades`・`openUpgradeChoice`・`chooseEnemyIntent`・`setBattleTurn`・`setCastleHp`・`setEnemyHp`・`zeroEnemyChild`・`zeroEnemyParent`・`addEnemyMinions`・`clearEnemyMinions`・`addEnemyStock`・`clearEnemyStock`・`spawnEnemySiege`・`fireEnemySiegeNow`・`setEnemySiegeHpToOne`・`troopGaugeIds`・`enemyChoices`・`intentChoiceIdsOf`・`intentChoiceSlotCount`）。攻撃・防御の倍数は `debugIntents.js` の `planChosenIntent` の `unit`・`debugRules.js` の `setRuleValue`。元の文の「HP・攻撃・防御を決める操作は1体のポイントの倍数に合わせる」は、`debugControls.js` の `setCastleHp`・`setEnemyHp`（L185-217）が倍数に合わせない（1 以上・最大 HP 以下の整数）ので食い違う → 下の確かめる箇所へ。「`boardDebug.js` 経由でだけ呼ばれる」は E-L266 の行のとおり新しい資料の2章に残る。「`Game.js` は変えない」は経緯（書かない） |
    | E-L320 | `battle.js`（出来事・親と子・子・亡者・持ち越す敵の余り・兵器） | `battle.js` の先頭（3行・変えていない）・`BattleInput`・`BattleEvent`・`BattleCalc`・`computeBattle`（C28 の行のとおり） |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | C8b（L72） | 「出来事の `heal` は画面では「修理」（結果の記録には修理の合計を持たない）。…」 | 新しい資料の3章の「識別子と画面の名前の対応」の行に「出来事の `heal`＝修理」を足す案。または `battle.js` の `BattleEvent` に書く案。または消す案 | 3章は今「ゲージ `heal`＝修理」だけを書き、出来事の `heal` の画面の名前（修理）は、ソースにも資料にも残っていない（画面の文字は `battleText.js`（要件4の範囲）にある）。振り分けの表では「識別子と画面の名前の対応は3章に残す」行と重なる。敵の回復はコードの呼び名と画面の名前が同じで `battle.js` L23 にあるので、ここでは扱わない |
    | E-L269 | 「`suspendData.js` は…`Game.js`・`rng.js`・`piles.js` などを import し `Game.js` はこのファイルを import しない…」 | `Game.js` の先頭に「中断データのファイルを import しない」と書く案（守る側は `Game.js`）。または消す案 | 事実は正しい（`Game.js` の import に `suspendData` は無い）。守る側は import しない側の `Game.js` で、タスク6・7の外。`suspendData.js` の `restoreGame` に足した文は消した |
    | E-L318 | 「HP・攻撃・防御を決める操作は1体のポイントの倍数に合わせる」 | 攻撃・防御は `chooseEnemyIntent` が `planChosenIntent` へ `game.enemyUnitPoints()` を渡す、と書き、HP は外す案。または消す案 | `setCastleHp`・`setEnemyHp`（`debugControls.js` L185-217）は 1 以上・最大 HP 以下の整数を受け、倍数に合わせない。元の文のままではコードと食い違う |

### タスク22: 突き合わせ（演出の盤面・放つ・合図・待機・3択・内訳）
*   **作業内容** :
    *   `git show d5dd8cc:PROJECT_ARCHITECTURE.md` の L59・L60・L125・L169・L186・L224・L225・L228・L324〜L339・L350・L371〜L377 を読み直し、振り分けの表で `T8` がある行（B30v・B31c・C37f・C39f・C40q・D7d・D7e・D7f・D8b〜D8d・D8g・D8i・D11b・D11c・E-L324〜E-L339・E-L350・E-L371〜E-L377）の一つずつについて、今の `js/anim/` の `animConfig.js`・`easing.js`・`bannerConfig.js`・`bannerShow.js`・`enemyEntrance.js`・`cardTween.js`・`deckFlip.js`・`gaugeCount.js`・`columnSettle.js`・`planningMotion.js`・`boardAnimator.js`・`orbTrack.js`・`allSuitsTrack.js`・`campTroops.js`・`releaseShow.js`・`markCallShow.js`・`siegeArrival.js`・`upgradeChoiceConfig.js`・`upgradeChoiceShow.js`・`troopBreath.js`・`enemyIdle.js`・`rageMarkPulse.js`・`defeatTallyConfig.js`・`defeatTally.js` の24ファイルを開いて確かめた（前のタスクの欄の記載を写さず、元の文の事実ごとに今のコメントの行を見た）。呼び側・守る側として `BoardScene.js`・`BattleShowScene.js`・`UpgradeChoiceScene.js`・`boardDebug.js`・`troopRoster.js`・`troopSwarm.js`・`troopMotion.js`・`battleDirector.js`・`battleAnimConfig.js`・`enemyShows.js`・`js/view/boardView.js`・`siegeView.js`・`troopView.js`・`enemyView.js`・`troopCountView.js`・`js/rules/release.js` も開いて確かめた。
    *   コメントにない行は1か所見つかり、元の文のとおり書き足した（コメントの行の追加だけ。空行の追加なし）: `campTroops.js` の `CampTroops.setCount` に「DEBUG タブ用。」（E-L337 の「（`setCount`。DEBUG タブ用）」。`campTroops.js` の `setCount`・`releaseShow.js` の `setCampCount` のコメントに無く、`boardDebug.js` の `setTroops` は呼ぶ側で「DEBUG タブ用」とは書いていない）。前のタスク8の欄には E-L337 の `setCount` が「もとから」とあったが、「DEBUG タブ用」は無かったので足した。
    *   `git diff --numstat -- js/`: `campTroops.js` 1/0（追加/削除。合計は追加 1 行・削除 0 行）。実行される行・空行は変えていない。構文チェック: `node --input-type=module --check < js/anim/campTroops.js` は成功。
    *   **修正（diff 監査）**: D8i の行の「待つ間は裏のまま」は `deckFlip.js` のコメントになく（コードだけ）、`planningMotion.js` L134 の行コメントにあるので、置き場をそちらに直した（RES だけ。`.js` は変えていない）。
    *   「タスク16で消すと採った」もの（#48 の E-L331 `gaugeCount.js` の「`releaseShow.js` から使う」、#49 の D8c の金貨のゲージの表示値）は書いていない・「ある」とも数えていない（下の表では「消す」と書いた）。値（周期 1200ms・幅 ±12%・約 1500ms・約 1000ms・約 0.4 秒・約 0.9 秒・約 600ms・最大 +6 など）・要件4の範囲（予告の文字の例・式の文字・位置・大きさ）は書いていない・「ある」とも数えていない。複数のタスクの行は T8 の分と、元の文の事実の守る側のコメントを開いて確かめた（下の表）。

    | 振り分けの表の行 | 資料の今の文の要約 | 今ある所（`ファイル` の `関数`／`型`／先頭） |
    | --- | --- | --- |
    | B30v（現れる動き） | 兵器は、ターンの始まりに上から落ちて現れる（`siegeArrival.js`） | `siegeArrival.js` の先頭（ターンの始まりに攻城兵器が上から落ちて現れる動きの時計・見た目）・`SiegeArrival`・`look`（出たターンでフェーズの始まりをまだ出していない間は見えない）。描く順（敵の絵の後・手前の兵の前・兵器がなければ出さない）は T12 の行で、`siegeView.js` の `drawSiegeEngine`（`siege` が null なら何もしない）にもある |
    | B31c | 怒りマークの脈打ち（`rageMarkPulse.js` の式・段取りの間は `EnemyIdle` の時計・攻防の演出の間は演出の時計（ヒットストップで止まる）） | `rageMarkPulse.js` の先頭・`RAGE_MARK_PULSE`・`rageMarkScale`（式・周期 0 以下なら 1）、`enemyIdle.js` の先頭（怒りマークの脈打ちの倍率を自分の時計から書く）・`EnemyIdleLook.markScale`・`update`、`battleDirector.js` の `BattleLook.markScale`（演出の時計から求める・ヒットストップの間は時計と一緒に止まる。T9 のファイル） |
    | C37f（`siegeArrival.js`） | `SiegeArrival`（時計は `BoardScene` が持つ）・ターンの始まりに上から落ちて現れる | `siegeArrival.js` の `SiegeArrival`（「`BoardScene` が持つ」）・先頭・`start`・`look`。`siegeShow.js` 側は T10 |
    | C39f（`markCallShow.js`） | 「混乱！」（`MarkCallShow`。時間は `animConfig.js`） | `markCallShow.js` の先頭・`MarkCallShow`・`look`（時間は `ANIM_TIMING` を読む）、`animConfig.js` の先頭・`AnimTiming` の `markCall*`。渦巻きは T11 |
    | C40q（`campTroops.js`） | 画面はターンの始まりに自動兵士を薄いオレンジの兵として陣地へ現し、人数の表示に含め、攻防ではふつうの兵と混じって動く（名簿の印 `auto`。動き・結果は印によらない） | `campTroops.js` の `appear`（印を付ける・濃くなる時間は `autoTroopAppearMs`）・`autoCounts`、`releaseShow.js` の `landAuto`（人数の表示を現れる時間で数え上げる）・`view` の `held`、`troopRoster.js` の先頭・`spawnTroops` の `auto`・L294 の関数（印は見た目だけ。動き・時刻・結果は変えない）、`troopMotion.js` の `TroopUnit.auto`（動き・時刻・結果には影響しない）、`troopSwarm.js` の `auto`、`troopView.js` の先頭（自動兵士は薄いオレンジの体） |
    | D7d | ステージの始まり（敵が右の画面の外から入る・約 1500ms・入る前の敵は描かない）→ フェーズの始まり（約 1000ms） | `bannerConfig.js` の `BannerAnim`（`phaseMs`・`stageMs`・`enemyEnterMs`）、`bannerShow.js` の先頭・`enemyOffset`・`isWaitingTap`・`isBattleCallOver`、`enemyEntrance.js` の先頭・`EnemyEntranceLook`（`visible` が偽なら敵の絵を描かない）。タップの無視・曲は `boardFlow.js`・`BoardScene.js`、見た目は `bannerView.js`（T14・T11） |
    | D7e | フェーズの始まりに自動兵士が陣地の家へ現れ（`autoTroopAppearMs` かけて濃くなる）、現れるまで人数の表示は「ルール層の値 − 自動兵士の量」 | `campTroops.js` の `appear`、`releaseShow.js` の `landAuto`・`view` の `held`（まだ現れていない自動兵士の量を表示値から引く）、`BoardScene.js` の `update`（`'turn'` で `landAuto`）・`draw`（フェーズの始まりを出すまで `autoTroopGains` を渡す） |
    | D7f | 兵器が出たターンの兵器もフェーズの始まりと同時に上から落ちて現れる（それまでは兵器の絵・ゲージ・札は出さない） | `siegeArrival.js` の先頭・`SiegeArrival`・`look`、`siegeView.js` の `drawSiegeEngine`（兵器が落ちて現れるまで描かない）、`boardView.js` の `topGaugeValues`（兵器のゲージは出さない）。札は「タスク16 #61: 書いた」のとおり書かない（5章タスク17） |
    | D8b | 放つ見せ方（玉に変わる・上る・合体して式・弧を描いて飛んで弾ける・兵が1体ずつずれて家へ跳ぶ・精鋭は後ろの体が青い兵・数え上げは人数 + 上振れまで） | `orbTrack.js` の先頭・各型・`flyPoint`、`animConfig.js` の `orb*`（`orbConvertStaggerMs`・`orbConvertMaxMs`・`orbRiseMs`・`orbMergeMs`・`orbFormulaMs`・`orbFlyMs`・`orbBurstMs`）、`releaseShow.js` の先頭・`start`・`addArrival`（後ろの `elites` 体は精鋭・数え上げは「人数 + 上振れ」まで）、`campTroops.js` の `land`（`elites`・`points`）、`troopRoster.js` の `landTroops`（1体ごとの遅れとずれ・後ろの体が精鋭）、`release.js` の `ReleaseSegment.bonus`・`bundleBonus`（足す量の式）。精鋭の青い体は `troopView.js`。式の文字・位置は要件4 |
    | D8c | 金貨の玉は最上部の金貨のゲージへ飛び、着くとゲージが伸びる（表示値はルール層の値 − まだ着いていない分） | タスク16 #49: 消す（書かない・「ある」とも数えない） |
    | D8d | 4スートそろい（最後の区切りの玉が飛び始めるのと同時・4つの小さな玉が少しずつずれて飛ぶ・+1 の兵・全部着くまで準備終了は出ない） | `allSuitsTrack.js` の先頭・`createAllSuitsTrack`（基準の時刻 `t` は最後の区切りの玉が飛び始める時刻）・各型、`animConfig.js` の `allSuits*`（`allSuitsFlyStaggerMs` など）、`releaseShow.js` の `start`（`flyStart` を基準に渡す）・`addArrival`（区切りの玉と共用）・`isBusy`、`BoardScene.js` の `update`（玉・兵が全部止まっているかを渡す） |
    | D8g | 陣地の兵の呼吸・戦闘の段の敵の伸び縮み（群れは1体ずつずれた拍子・絵は足元を軸に） | `troopBreath.js` の先頭・`KIND_PHASE`・`breathScale`（兵ごとの位相は番号から。乱数なし）、`enemyIdle.js` の先頭・`EnemyIdle.update`（番号ごとの位相）・`sampleFigurePose`、`enemyView.js` の `drawEnemyFigure` の `idle`（絵は足元を軸に、群れは1体ずつ。L113） |
    | D8i | カードの動き（長い列の詰め直し・山札のめくれ） | `planningMotion.js` の `buildPlanningMotion`（動くカードが着いてから（`cardMoveMs` の後）・移す元の列も同じ時刻から・燃える札では起きない・`deckFlipDelayMs` の後・補充のめくれも同じ）・`BoardSnapshot`・`release` の行のコメント（放つでは起きない）、`columnSettle.js` の先頭・`buildColumnSettle`・`sampleColumnSettle`、`deckFlip.js` の先頭・`sampleDeckFlip`、`planningMotion.js` の `buildPlanningMotion` の中のめくれの行のコメント（L134。待つ間は裏のまま）、`animConfig.js` の `columnSettleMs`・`deckFlipDelayMs` |
    | D11b（`defeatTally.js`） | 内訳は `DEFEAT_TALLY_ANIM` の間隔で順に・出そろった後にタップの案内・出そろう前のタップは何もしない・`DefeatTally` の時計は `BattleShowScene` が演出の後に進める（速さの倍率に従う） | `defeatTally.js` の先頭・`DefeatTallyLook`・`isComplete`・`look`、`defeatTallyConfig.js` の先頭・`DefeatTallyAnim`、`BattleShowScene.js` の `update`（演出が終わった後だけ `dt` × 倍率で進める）・`onPointer`（内訳が出そろう前は何もしない）。画面の側は T12・T13 |
    | D11c | 3択の画面の動き（札が右からずれて入る・入りきるまで押せない・1タップで決まる・選んだ札の反応・速さの設定に合わせない一定の長さ・BGM は止まったまま） | `upgradeChoiceShow.js` の先頭・`isSettled`・`choose`・`isDone`・`look`（候補の並び、最後が修理）、`upgradeChoiceConfig.js` の `UpgradeChoiceAnim`（演出の速さの設定には合わせない（誤タップを防ぐ一定の長さ））、`UpgradeChoiceScene.js` の先頭・`update`・`finish`、`BattleShowScene.js` の `goToUpgradeChoice`（BGM は止まったまま）。画面は T13 |
    | E-L324 | `animConfig.js`（演出の時間を1か所に凍結して持つ） | `animConfig.js` の先頭（金貨の数字が増える時間・めくれ・詰め直し・4スートそろい・「混乱！」を含む）・`AnimTiming`・`ANIM_TIMING` |
    | E-L325 | `easing.js`（`easeOutBack` を含む） | `easing.js` の先頭・各関数 |
    | E-L326 | `bannerConfig.js` | `bannerConfig.js` の先頭・`BannerAnim`・`BANNER_ANIM` |
    | E-L327 | `bannerShow.js`（描画・状態の変更・音はしない） | `bannerShow.js` の先頭・`BannerLook`・`sampleBannerLook`・`BannerShow` |
    | E-L328 | `enemyEntrance.js`（式はここだけ・`EnemyEntranceLook`） | `enemyEntrance.js` の先頭・`EnemyEntranceLook`・`enemyEntranceOffset`（「式はここだけ」） |
    | E-L329 | `cardTween.js` | `cardTween.js` の先頭・各型・各関数 |
    | E-L330 | `deckFlip.js` | `deckFlip.js` の先頭・各型・各関数 |
    | E-L331 | `gaugeCount.js`（「`releaseShow.js` から使う」） | タスク16 #48: 消す（書かない・「ある」とも数えない）。`gaugeCount.js` の先頭・各型・各関数は今のコメントにある |
    | E-L332 | `columnSettle.js`（配置（`columnCardRects`）から組み立て・詰めが変わらなければ作らない） | `columnSettle.js` の先頭・`ColumnSettle`・`buildColumnSettle`（`layout` の `columnCardRects`・変わらなければ null）・`sampleColumnSettle` |
    | E-L333 | `planningMotion.js`（`handSize`・手札の枠の矩形・詰め直しとめくれの時刻・放つは補充のめくれだけ） | `planningMotion.js` の先頭（放った札は `releaseShow.js` が見せる）・`BoardSnapshot` の `handSize`・`buildPlanningMotion`（枠の数・縮めた枠・`settles`・`deckFlipDelayMs`）・`release` の行のコメント |
    | E-L334 | `boardAnimator.js`（すべて終わったか（列の詰め直しを含む）・`columnYs`） | `boardAnimator.js` の先頭・`BoardAnimView` の `columnYs`・`start`（終わりの時刻に列の詰め直しを含める）・`view` |
    | E-L335 | `orbTrack.js`（時刻の式はここ1か所・`flyPoint` を export して4スートそろいの玉と共用） | `orbTrack.js` の先頭（「時刻の式はここだけ」）・`flyPoint`（「区切りの玉と4スートそろいの玉で共用」） |
    | E-L336 | `allSuitsTrack.js`（時刻の式はここ1か所・基準は最後の区切りの玉が飛び始める時刻・弧の式は `orbTrack.js` の `flyPoint`） | `allSuitsTrack.js` の先頭（「4スートそろいの時刻の式はここだけ」）・`createAllSuitsTrack` の `t`・import（`flyPoint`） |
    | E-L337 | `campTroops.js`（`setCount`。DEBUG タブ用・`appear`・`autoCounts`・`land` の `elites`・`eliteUnits`・精鋭を消してから数をそろえる） | **書き足した**: `CampTroops.setCount`（「DEBUG タブ用。」）。もとから: 先頭・`land`（`elites`・`points`）・`appear`（印つき・`autoTroopAppearMs`）・`autoCounts`・`eliteUnits`（攻防の時間割へ引き継ぐ）・`setCount`（精鋭を消してから数をそろえる・精鋭を消したときも入れ物を作り直す）・`sample`（全員が家に着いた後は呼吸の伸び縮みだけ） |
    | E-L338 | `releaseShow.js`（4スートそろいの含み方・着いたとき兵・金貨を足す処理は区切りの玉と共通・`setCampCount`・`landAuto`・`waitingAutoCounts`・`view` の `held`・精鋭の `start`・`extraCounts`・`extraValues`・`waitingElites`・動いている間は呼ばない） | `releaseShow.js` の先頭・`ReleaseLook.extraValues`・`start`（結果の `elites` を玉ごとに `addArrival` へ渡す）・`addArrival`（共用・精鋭・数え上げは「人数 + 上振れ」まで）・`landAuto`・`waitingAutoCounts`・`waitingElites`・`setCampCount`（動いている間は呼ばない）・`view`（`held`・`elites`）・`extraCounts`。人数の表示の「+◯」の元は `boardView.js` の `troopExtras`・`troopCountView.js` にもある |
    | E-L339 | `markCallShow.js`（ゲームの結果は決めない） | `markCallShow.js` の先頭（ゲームの状態は変えない）・`MarkCallShow`・`look` |
    | E-L350 | `siegeArrival.js`（`start(engine)`・`update(dt)`・`look(engine, pending)`・`BoardScene` が持つ・フェーズの始まりをまだ出していない間は見えない） | `siegeArrival.js` の先頭・`SiegeArrival`（「`BoardScene` が持つ」）・`start`・`update`・`look` |
    | E-L371 | `upgradeChoiceConfig.js`（試遊で決め直す値） | `upgradeChoiceConfig.js` の先頭（「値は試遊で決め直す」）・`UpgradeChoiceAnim`・`UPGRADE_CHOICE_ANIM`。「試遊で決め直す値」は予定として消す（振り分けの表）が、既存の文のまま変えていない |
    | E-L372 | `upgradeChoiceShow.js` | `upgradeChoiceShow.js` の先頭・`UpgradeChoiceLook`・`isSettled`・`choose`・`chosenIndex`・`isDone`・`look`（時計と選んだ時刻だけから求める） |
    | E-L373 | `troopBreath.js`（群れの兵は名簿の `goblin`・`enemyGuard`・`enemy`・位相は種類と番号から・乱数なし） | `troopBreath.js` の先頭（群れの兵は名簿の `goblin`・`enemyGuard`・`enemy`。乱数なし）・`KIND_PHASE`（種類ごとの位相のずれ）・`breathScale`（番号から位相を求める） |
    | E-L374 | `enemyIdle.js`（`EnemyIdle`・`sampleFigurePose`・絵の式はここだけ・群れの敵は HP ÷ 1体のポイントの数の体・`enemyHasHorde`・`markScale`） | `enemyIdle.js` の先頭（絵の伸び縮みの式はここだけ・`markScale`）・`EnemyIdleLook`・`sampleFigurePose`・`update`（群れの伸び縮みは `enemyHasHorde` で決める・`count` は群れの体の数）。HP を1体のポイントで割った数の体は `enemyView.js` の `drawHorde` のコメントと `BoardScene.js` の `update`（`bodyCount(hordeHpOf(敵), game.enemyUnitPoints())`） |
    | E-L375 | `rageMarkPulse.js`（式・何も import しない） | `rageMarkPulse.js` の先頭（何も import しない）・`RAGE_MARK_PULSE`・`rageMarkScale` |
    | E-L376 | `defeatTallyConfig.js` | `defeatTallyConfig.js` の先頭・`DefeatTallyAnim`・`DEFEAT_TALLY_ANIM` |
    | E-L377 | `defeatTally.js`（時計は `update(ms)`・`BattleShowScene` が倍率を掛けた時間を渡す・ゲームの結果は変えない） | `defeatTally.js` の先頭（ゲームの状態に触れない）・`DefeatTallyLook`・`update`・`isComplete`・`look`。時計の渡し方は D11b の行のとおり `BattleShowScene.js` の `update` |

    **発注者に確かめる箇所**

    なし（前のタスク8の3件は、タスク16 の #61・#49・#48 で採否が決まっている）。

### タスク23: 突き合わせ（演出の兵の名簿・消し合い・時間割）
*   **作業内容** :
    *   `git show d5dd8cc:PROJECT_ARCHITECTURE.md` の L59・L60・L107・L111・L119・L186・L227・L231〜L235・L239・L340・L341・L355〜L359・L361〜L365 を読み直し、振り分けの表で `T9` がある行（B30e・B31c・C35d・C35h・C36f・C40q・D10a〜D10e・D10h（T9 の分）・D10m・D10o・D12b〜D12f・D13i・E-L340・E-L341・E-L355〜E-L359・E-L361〜E-L365。C37g は T10 の行で、T9 は `battleTimeline.js` の先頭の文言を変えない）の一つずつについて、今の `js/anim/` の `troopRoster.js`・`battleCues.js`・`battleDirector.js`・`battleTimeline.js`・`troopMotion.js`・`troopCounter.js`・`pointMatch.js`・`impactLog.js`・`troopJitter.js`・`troopSwarm.js`・`hpTrack.js`・`popTrack.js` の12ファイルを全文開いて確かめた（前のタスクの欄の記載を写さず、元の文の事実ごとに今のコメントの行を見た）。守る側・呼び側として `enemyBody.js`・`enemyAttacks.js`・`figureDash.js`・`enemyShows.js`・`battleAnimConfig.js`・`siegeShow.js`・`campTroops.js`・`js/view/layout.js`・`troopView.js`・`js/rules/battle.js`・`js/rules/config.js` も開いて（または `grep` で）確かめた。
    *   コメントにない行は5か所見つかり、元の文のとおり書き足した（コメントの行の追加だけ。空行の追加なし）: ① `troopMotion.js` の先頭の責務定義の3行目「弾かれて落ちる動きは放物線。」（E-L356・D10b の「放物線」。`js/` に「放物線」の語はなかった）、② `troopCounter.js` の `sampleTroopExtras` の「表示の「+◯」になる。」（E-L359 の「表示の「+◯」」。`troopCounter.js` に「+◯」の語はなかった。`battleDirector.js` の `BattleLook.troopExtras` の「表示は後のタスク」は、`battleShowView.js` L150 が `look.troopExtras` を `drawTroopCounter` に渡し `troopCountView.js` が「+◯」を描くコードと食い違う。既存のコメントは変えず、下の「発注者に確かめる箇所」に挙げた）、③ `impactLog.js` の `recordStrikeCastle` の「`castleDamage` の量は 1。」（E-L365 の「`strikeCastle` の段…の `castleDamage` は量 1」。`ImpactLog.amount` の説明は「ほかの当たり・修理は 1」で `castleDamage` の `strikeCastle` の分は書いていなかった）、④ `troopRoster.js` の `marchSquad` の「動きの長さのばらつきを入れる。」（E-L357 の「動きの長さのばらつき（行進・城に入る・右の画面の外へ帰す・段取りの間に家へ跳ぶ。画面の外・口から現れる動きには入れない）」のうち行進。城に入る（`enterCastle`）・右の画面の外へ帰す（`exitTroops`）・家へ跳ぶ（`landTroops`）は「兵ごとにずれる」「ずれた長さ」ともとからあり、画面の外・口から現れる動き（`enterTroops`）は「入れない」とある）、⑤ `troopMotion.js` の `TroopKind` の「enemy＝攻撃の群れの兵・enemyGuard＝守りの群れの兵。」（E-L357。元の文の意味は T9 のファイルに無く、`layout.js` にだけあった）。
    *   `git diff --numstat -- js/`: `troopCounter.js`・`impactLog.js`・`troopRoster.js` が各 1/0、`troopMotion.js` は 2/0（追加/削除。合計は追加 5 行・削除 0 行）。差分のハンクの位置は `troopMotion.js` L4・L12・`troopCounter.js` L74・`impactLog.js` L196・`troopRoster.js` L572（いずれも JSDoc の中。実行される行・空行は変えていない）。構文チェック: `node --input-type=module --check < <ファイル>` を4ファイルで実行し、すべて成功。
    *   「タスク16で消すと採った」もの（D10h の消し合いの例「オーガ（2ポイント）なら盾の兵2体と組」＝#20）は書いていない・「ある」とも数えていない（下の表では「消す」と書いた）。値（周期・`CONTACT_HALF_H` の 30・`hitStaggerMs` などの値・オーガの `rate` 0.7・倍率）・要件4の範囲（敵ごとの見せ方の表の中身）・予定（E-L355 の「試遊で決め直す値」）は書いていない・「ある」とも数えていない。複数のタスクの行（C35d・C40q・D10a・D10e・D10m・D12b・D12d・D12e）は T9 の分と、元の文の事実の守る側のコメントを開いて確かめた（下の表）。
    *   **diff 監査後の修正**: ① `battleDirector.js` の `BattleLook.troopExtras` の「表示は後のタスク」がコード（`battleShowView.js` L150・`troopCountView.js`）と食い違うことを確かめ、既存のコメントは変えず「発注者に確かめる箇所」に1件足し、5章の目視確認を合わせた。② E-L357 の `enemy`／`enemyGuard` の意味が T9 のファイルになく `layout.js` にだけあったため、`troopMotion.js` の `TroopKind` のコメントに「enemy＝攻撃の群れの兵・enemyGuard＝守りの群れの兵。」の1行を足し（書き足しは5か所・`troopMotion.js` は 2/0、合計は追加 5 行・削除 0 行。構文チェックは成功）、表の E-L357 を書き足した旨に直し、`kindSizes` は要件4（消すだけ）とした。③ 2つ目の箇条が書き足した5か所のうち4件しか挙げていなかったため、⑤（`troopMotion.js` の `TroopKind` の1行）を足した。

    | 振り分けの表の行 | 資料の今の文の要約 | 今ある所（`ファイル` の `関数`／`型`／先頭） |
    | --- | --- | --- |
    | B30e | 兵が城・敵に当たる・城に入るときの足元は、陣地での高さの割合のまま、兵の足元の範囲の中央から上下 `CONTACT_HALF_H` の範囲に縮める | `troopRoster.js` の `contactY`（陣地の範囲 `fieldTop`〜`fieldBottom` での高さの割合のまま `contactTop`〜`contactBottom` へ縮める）・`chargeTo`・`enterCastle`（行き先の y は同じ縮めた y）・`chargePairs`（「行き先の y は相手の y」）・`chargePoints`（「`chargeTo` と同じ遅れ・脚で行き先へ進め」）。`CONTACT_HALF_H` の値は要件4 |
    | B31c（T9 の分） | 怒りマークの脈打ちを、攻防の演出の間は演出の時計（ヒットストップで止まる）から求める | `battleDirector.js` の `BattleLook.markScale`（「演出の時計から求める。ヒットストップの間は時計と一緒に止まる。1 で等倍」）・先頭（「怒りマークの脈打ちの倍率」）。式・段取りの間の時計は T8（タスク22の欄） |
    | C35d（T9 の分） | 子の兵ごとのずれは `troopJitter.js` の `KIND_PHASES.minion` | `troopJitter.js` の `KIND_PHASES`（`minion` は `enemy` と同じ値・表にない種類にはずれを入れない）。「試遊で決め直す値」は予定として書かない。見せ方は `minionShow.js`（T10） |
    | C35h | 本体に当たった剣は城へ帰る（当たる位置の手前で止まる・`touchTroopPoints`・`chargePoints` の `keep`・すべての段の後に城へ帰る・人数の表示は当たりの時刻に減る（`rosterEndTimes`）・上振れは当たりの間も下がらない） | `troopRoster.js` の `chargePoints`（`keep`: 「着いた時刻に落ちたり傷ついたりせず、ポイントだけ減らして残る（`touchTroopPoints`。残った兵は最後に使われなかった兵と一緒に城へ帰る）」）・`rosterEndTimes`（当たりの時刻に人数が減る・「上振れ「ポイント − 人数」が当たりの間に下がらないため」）、`troopMotion.js` の `touchTroopPoints`（終わり方を決めず残る。後で城へ帰る）、`enemyBody.js` の `EnemyBody.swordsReturn`・`BODY_HITS`（絵は `body.swordsReturn` を `keep` に渡す）。`ENEMY_SHOWS` の列 `swordsReturn` は要件4（次の作業で移す＝タスク29） |
    | C36f（T9 の分） | 剣が当たるたびに数字が 1 ずつ減る（`BattleLook.shieldCount`。時間割の `shieldCountAt` が出来事の量から求める） | `battleDirector.js` の `BattleLook.shieldCount`（剣が当たった時刻ごとに 1 ずつ減る・シールドを張らない体は 0）・`view`（`shieldCountAt(tl.body, this.clock)`）、`enemyBody.js` の `shieldCountAt`（攻防の前の数から、その時刻までに剣のポイントが当たった数を引く・張らない体は 0）・`hitEnemyShield`（`shieldDrops`）。体当たり・身をかがめるの `dashStraight`・`heavy`・`charge` は要件4（消すだけ） |
    | C40q（T9 の分） | 名簿の印 `auto`（動き・結果は印によらない） | `troopRoster.js` の `spawnTroops` の `auto`・`markAutoTroops`（「見た目だけの印。動き・時刻・結果は変えない」）、`troopMotion.js` の `TroopUnit.auto`（「動き・時刻・結果には影響せず、見た目の色だけに使う」）、`troopSwarm.js` の `TroopSwarmLook.auto`・先頭（名簿から読んで入れ物へ書く）、`battleTimeline.js` の `buildBattleTimeline` の `waitingAuto`。薄いオレンジの体は `troopView.js` の先頭。ルール側は T3、人数の表示は T8 |
    | D10a（T9 の分） | 待っていた兵の数を引き継ぎ（家の番号は 0 から・自動兵士の印も）、自軍の兵は時刻 0 から同じ家・`form` の段は敵の守りが現れる段だけ | `battleTimeline.js` の `buildBattleTimeline`（`waiting`: 家の番号は 0 から数−1・`waitingAuto`: 番号 0 から数−1 に印を付ける・`waitingElites`・先頭「待っていた自軍の兵・子の引き継ぎ」・時刻 0 から置く）・`addForm`（「敵の守りが画面の外…から守りの陣地へ跳ねて現れる段」）。`BattleShowScene` の側は T14 |
    | D10b | 兵の動き（1人＝1体・弾む（`BATTLE_ANIM.moveStyle` で揺れるにも）・相打ち・当たった後・打撃で逆向きへ弾かれ放物線で落ちる（自軍は左・敵の群れは右）・シールド・炎・絵の体は別・段の中だけに描く・修理は城に入って消え HP が増える・使われなかった兵は城へ帰る） | `troopMotion.js` の先頭（弾む・揺れる・進む向きと逆へ弾かれて落ちる・その場で消える・踏み込み・当たって残る）・**書き足した: 先頭の3行目「弾かれて落ちる動きは放物線。」**・`KNOCK_DIRS`（-1＝左・1＝右。表にない種類（`shield`・`flame`・`figure`）は横に動かない）・`TroopKind`・`sampleTroop`（`BATTLE_ANIM.moveStyle` が未知のときの `@throws`）、`battleAnimConfig.js` の `moveStyle`（'hop'＝弾む／'sway'＝揺れる）、`troopRoster.js` の `TroopRoster`（兵1体ずつの名簿）・`chargePairs`・`clashPairs`・`marchSquad`（相打ちの組）・`enterCastle`・`finishTroops`（自軍は城へ帰って消え、敵の側は右の画面の外へ走って消える）・`addHeal`（`battleTimeline.js`。入る兵のポイントの累積が量に着いた時刻まで HP が増える）。段の中だけに描くのは `battleShowView.js` の先頭（T12 のファイル）にもとから |
    | D10c | 人数を兵が消えるたびに減らす（ポイントで数え、精鋭は使われた分） | `troopCounter.js` の先頭（兵のポイントの表示値）・`TroopCounter`・`createTroopCounter`・`sampleTroopCounts`（ポイント。精鋭がいなければ人数）・`sampleTroopExtras`（上振れ）、`troopRoster.js` の `rosterPointDrops` |
    | D10d | 名簿は攻防の始めに1回だけ作り、毎フレームは時計から位置を計算するだけ | `troopRoster.js` の `TroopRoster`（「攻防の始めに1回作り、段ごとに脚と終わり方を足していく」）、`troopMotion.js` の `TroopUnit`（「攻防の始めに作り、毎フレームは書き換えない」）・`sampleTroop`、`troopSwarm.js` の先頭（名簿は読むだけ）・`sample`、`battleDirector.js` の `sampleLooks`・`update` |
    | D10e（音を除く） | 兵ごとのずれ（種類と番号から・乱数なし）・当たる間隔（`hitStaggerMs`・上限 `hitStaggerMaxMs`）・HP の表示値は当たりのポイントの分ずつ減る | `troopJitter.js` の先頭（乱数は使わず、同じ種類と番号から必ず同じ値）・`startJitter`・`durationScale`、`troopRoster.js` の `CHARGE_PACES`（`'hit'`＝`hitStaggerMs`・`hitStaggerMaxMs`）・`chargeDelay`・`staggerDelay`・`launchDelays`（前からの遅れ＋兵ごとのずれ）、`battleTimeline.js` の `dropEnemyHpByHits`（当たりごとにそのポイントだけ減る）。当たるたびに音は `soundCues.js`（T14）にもとから |
    | D10h（T9 の分） | ポイントで消し合う（`pointMatch.js`。オーガの例）・体は1体目の当たりで傷つきポイントを使い切ると落ちる・守りの余りは帰る・「-N」は HP が減る量 | `pointMatch.js` の先頭（全部 1 ポイントなら1対1）・`matchPoints`・`spendFromFront`、`troopMotion.js` の `spendTroopPoints`（残れば傷ついた姿・0 以下なら終わり方を決める）、`troopRoster.js` の `finishTroops`（敵の側は右の画面の外へ走って消える）、`impactLog.js` の `ImpactLog.amount`（HP が減る量）・`recordEnemyHit`（量はその当たりのポイント・「-N」と光は1回）。オーガの例（2ポイント）は「タスク16 #20: 消す」（書かない・「ある」とも数えない） |
    | D10m（T9 の分） | 敵ごとの攻撃の音を鳴らす時（撃つ瞬間＝敵の攻撃の最初の段の始め・狼の群れは `enemyMarch` の始め・駆け寄る敵は駆け寄った後の打撃の始め・ブレスは炎が出始めるとき） | `battleCues.js` の `ENEMY_ATTACK_STEP_TYPES`・`buildBattleCues`（最初の段の start に `'enemyAttackStart'`・狼の群れは `enemyMarch` の始め・駆け寄る敵は駆け寄った後の打撃の始め・ブレスは炎が出始めるとき）・`BattleCue.type`。鳴らさないものは `soundCues.js`（T14） |
    | D10o | 敵の回復は城の被害の後に HP が増え、緑の「+量」が浮き出る段 | `battleTimeline.js` の `addEnemyHeal`（敵の HP の表示が増えて、量が浮き出る段）、`popTrack.js` の先頭・`PopTrack`、`js/rules/battle.js` の `castleDamage` → `enemyHeal` の出来事の順（`BattleEvent`・`computeBattle` の並び）。緑は `battleShowView.js` の `drawEnemyHealPop`（T12） |
    | D12b（T9 の分） | 自軍の前からの並びはふつうの兵が先・精鋭が後ろ（`sortRanked`・`markEliteTroops`）・`waitingElites` で引き継ぎ時刻 0 から同じ家・合わなければ Error | `troopRoster.js` の `sortRanked`（「使われるのは前からなので、精鋭はふつうの兵が全員使われた後になる」）・`TroopRoster.ranked`・`markEliteTroops`、`battleTimeline.js` の `buildBattleTimeline`（`waiting` と `waitingElites` が `before` の数・上振れと合わなければ Error）。`BattleSnapshot.elites` は T10、「`battle.js` はポイントを知らない」は C25 と重複（消すだけ） |
    | D12c | 相打ち（`clashPairs`・`matchPoints`・最後の組の切り方・自軍の兵の組は同じ時刻で合計を1回で減らす（理由）・敵の側は組ごと） | `troopRoster.js` の `clashPairs`（最後の組は「amount − それまでの合計」・同じ兵の組は同じ時刻（遅れの番号は兵ごと）・組の合計を1回で減らす（組ごとに減らすと最初の組で終わり方が決まり、2つ目で Error になる）・敵の側は組ごとの時刻）、`pointMatch.js` の `matchPoints` |
    | D12d（T9 の分） | 敵・シールドへの当たり（`chargePairs`・`TroopHit[]`・`chargePoints`（`spendFromFront`）・精鋭はシールド・守り → 敵の順に使う・境目の精鋭・`strikes`（`EnemyStrike`）・`impactLog.js` が「-N」を1つにまとめる・`dropEnemyHpByHits`） | `troopRoster.js` の `chargePairs`・`chargePoints`（`spendFromFront`・`targetX` の関数は前の兵までに使ったポイントの合計を受ける・精鋭は1回の当たりで自分のポイントを、シールド・敵の守り → 敵の順に使う・境目の精鋭）・`TroopHit`・`EnemyStrike`・`TroopRoster.strikes`（「`enemyBody.js` が足し、`impactLog.js` が読む」）、`impactLog.js` の `recordEnemyHit`（当たりごとに「-N」と光を1回）、`battleTimeline.js` の `dropEnemyHpByHits`。`enemyBody.js` は T10 |
    | D12e（T9 の分） | 打撃・修理（`spendFront`・`enterCastle`・`addHeal`・盾の精鋭はそのポイントだけ止める・ハンマーの精鋭は入るときそのポイントだけ HP を直す） | `troopRoster.js` の `spendFront`（前からポイントを使う・動かさない）・`enterCastle`（入る兵の残りのポイントと時刻を返す）、`battleTimeline.js` の `addHeal`（入る兵の残りのポイントの累積が量に着いた時刻まで増える）・`addStrikeBlock`（前からの防御の兵のポイントが打撃の量だけ使われる）。`strikeTroops`（`enemyAttacks.js`）・ヒットマークの位置・盾の精鋭は T10 |
    | D12f | 人数の表示値（`troopCounter.js`・`rosterPointDrops`・`touchTroopPoints`（`woundHits` に入れ `woundAt` は変えない）・`rosterEndTimes`（理由）） | `troopCounter.js`（D10c の行のとおり）、`troopRoster.js` の `rosterPointDrops`（人数の表示値の元）・`rosterEndTimes`（当たりの時刻に人数が減る・上振れが当たりの間に下がらないため）、`troopMotion.js` の `touchTroopPoints`（`woundHits` に足す・終わり方を決めず傷ついた姿にもしない）・`TroopUnit.woundHits` |
    | D13i（T9 の分） | 攻防の演出の管理は壁の時計とヒットストップの並びで演出の時計を求め、見た目・HP・音のきっかけは演出の時計で答える（時間割の時刻は変えない）・HP 0 を演出の時計で答える | `battleDirector.js` の `BattleDirector`（「見た目・HP・音のきっかけは演出の時計で答える（時間割の時刻は変えない）」）・`wall`・`clock`・`isKnockedOut`（演出の時計が `knockoutAt` に達したか）・`cuesInLastUpdate`・`update`（L137 の行コメント: 最初の `update` だけ時刻 0 のきっかけを含める）。時計の渡し方は T14 |
    | E-L340 | `popTrack.js`（数字の浮き出し・量と時刻ごとの濃さ・時計からの見た目） | `popTrack.js` の先頭・`PopTrack`・`createPopTrack`・`samplePopTrack` |
    | E-L341 | `battleCues.js`（きっかけの種類・時刻の昇順・時刻の式は時間割の1か所・敵の攻撃の始まり・HP が 0 になる時刻・兵器の段） | `battleCues.js` の先頭（時刻の式は持たない・式は `battleTimeline.js` の1か所）・`BattleCue.type`（`block`・`enemyBlock`・`shieldBlock`・`castleHit`・`enemyHit`・`heal`・`enemyHeal`・`burn`・`strikeBlock`・`strikeCastle`・`siegeHit`・`siegeFire`・`enemyAttackStart`）・`buildBattleCues`・`knockoutTime` |
    | E-L355 | `troopJitter.js`（動き出しのずれ・動きの長さの倍率・種類と番号から決める純粋関数・乱数なし・対象の種類・`minion` の値） | `troopJitter.js` の先頭・`KIND_PHASES`・`startJitter`・`durationScale`（「試遊で決め直す値」は予定として書かない） |
    | E-L356 | `troopMotion.js`（記録の作成と追記・跳ねて落ちる長さ・弾む・揺れる・弾かれて放物線で落ちる（`KNOCK_DIRS`・`dx`）・城に入って消える・`rush`・`idle`・種類・`size`・`glide`・`troopHitEnd`・ポイント・傷・`auto`・`elite`・`touchTroopPoints`・`vanishTroopEnd`） | `troopMotion.js` の先頭（**書き足した: 3行目「弾かれて落ちる動きは放物線。」**）・`TroopKind`・`KNOCK_DIRS`・`TroopLeg.rush`・`TroopEnd`（`dx`・`points`）・`TroopUnit`（`auto`・`elite`・`points`・`woundAt`・`woundHits`）・`TroopSample.idle`・`fallDuration`・`troopHitEnd`・`spendTroopPoints`・`touchTroopPoints`・`vanishTroopEnd`。自動兵士の薄いオレンジ・精鋭の青は `troopView.js` の先頭にもとから |
    | E-L357 | `troopRoster.js`（出す・置く・落とす・消し合う・城に入る・帰す・家へ跳ばす・`spawnTroops` の `auto`・`markAutoTroops`・`frontTroopX`・`spendFront`・`chargePoints`・`markEliteTroops`・`clearEliteTroops`・`rosterPointDrops`・`chargeTo`・`removeTroops`・`staggerDelay`・ずれの足し方・動きの長さのばらつき・`pace`・足元の y・複数ポイントの兵・`sortRanked`・`clashPairs`・`strikes`・`CAMP_OF`・`keep`・`rosterEndTimes`） | `troopRoster.js` の先頭・各関数・各型（上の各行のとおり）。**書き足した: `marchSquad` の「動きの長さのばらつきを入れる。」・`troopMotion.js` の `TroopKind`（「enemy＝攻撃の群れの兵・enemyGuard＝守りの群れの兵。」。元の文のこの意味は T9 のファイルに無く `layout.js` にだけあった）**。ほか、`frontTroopX`（家の x が一番前・精鋭は並びの後ろへ回るので家の位置で決める）の「絵の敵の駆け寄りの行き先に使う」は `figureDash.js` の `DASH_TARGETS`（`defense` は一番前の防御の兵の右）にもとから。`clearEliteTroops` の「`setCount` が使う」と `removeTroops` の「DEBUG タブの兵の数用」は `campTroops.js` の `CampTroops.setCount`（「DEBUG タブ用。」・精鋭を消してから数をそろえる）にもとから。種類ごとの描く大きさ（`kindSizes`）は「ある」と数えず、要件4（消すだけ。`js/view/layout.js` の `TroopLayout` にある）。陣地の項目名の `flame`＝炎は `layout.js`（要件4のファイル）にある。`CAMP_OF`・`homeOf`（`campBands` にあれば `bandSlot`、なければ `campSlot`）・`fallOutOf`・`enterTroops`（動きの長さのばらつきは入れない）・`launchDelays`（一番早い兵は段の始めに出る）・`CHARGE_PACES`・`contactY` はもとから |
    | E-L358 | `troopSwarm.js`（全員の見た目を型付き配列の入れ物へ書く・`sample`・`breathe`・`wounded`・`auto`・`elite`・`applyChargePose`） | `troopSwarm.js` の先頭・`TroopSwarmLook`（`homeY`: 下の帯の子を絵の手前に描くかの判定に使う）・`sample`（`order` を `sortY` の昇順に並べ直す）・`applyChargePose`（種類の見えていて待機中の兵・`chargeK` が 0 より大きくないときは何も書かない）・`breathe` |
    | E-L359 | `troopCounter.js`（人数の表示値・`sampleTroopCounts`（表示の数）・`sampleTroopExtras`（表示の「+◯」）・時刻の昇順と累積は作るときに1回・問い合わせは二分探索） | `troopCounter.js` の先頭（「減る時刻と量の並びは攻防の始めに1回だけ作り、毎回の問い合わせは二分探索で答える」）・`createTroopCounter`（時刻の昇順と累積はここで1回だけ作る）・`countUpTo`・`sampleTroopCounts`・`sampleTroopExtras`（**書き足した: 「表示の「+◯」になる。」**） |
    | E-L361 | `hpTrack.js`（HP の表示値の変わり方・整数の表示値） | `hpTrack.js` の先頭・`HpChange`・`sampleHp`（整数の表示値） |
    | E-L362 | `battleTimeline.js`（段から時刻・名簿・人数・HP・浮き出し・燃える札・体・ヒットマーク・当たりの記録・きっかけを組み立てる・`charge`・`dash`・`dashBack`・`battleFxEnd`・`parallel`・待っていた兵・`clashStartOf`・敵の HP の表示値・精鋭・`addHeal`・当たり・シールドのきっかけ・`pace`・敵の体・子・亡者・兵器・式のずれ（C37g は T10）） | `battleTimeline.js` の先頭（きっかけの時刻の式はここだけ・待っていた自軍の兵・子の引き継ぎ・亡者・攻城兵器の呼び出し）・`BattleTimeline`（`body`・`hitMarks`・`impacts`・`endTime`）・`addCharge`・`addDash`・`addDashBack`・`buildBattleTimeline`（`parallel`・`waiting`・`waitingAuto`・`waitingElites`・敵の体に親と子の HP を渡す）・`clashStartOf`・`dropEnemyHpByHits`・`addHeal`・`addEnemyHit`（当たる先 `step.part`・`isEnemyFigureDown`・兵器も崩れ始める）・`addShieldBlock`（きっかけは着いた時刻ごと）・`addCastleHit`（その敵の `moveScale` 倍）・`BuildState.riseEnd`・`addSiegeHitStep`・`addSiegeFireStep`。敵の側の兵の動きの倍率は `battleAnimConfig.js` の `EnemyPace.moveScale`・`enemyShows.js` の `enemyPace` にもとから。兵器の消え終わり・石の着きを演出の終わりに含めるのは `siegeShow.js` の `siegeBodyEnd` にもとから |
    | E-L363 | `battleDirector.js`（壁の時計とヒットストップから演出の時計・終わったか・見た目の入れ物・`troopExtras`・`pose`・直前の進みの間の音のきっかけ（最初の進みは時刻 0 を含む）・`isKnockedOut`・止めの長さの倍率・`shieldCount`・`hordeCharge` の敵・`siege`・`markScale`） | `battleDirector.js` の先頭・`BattleLook`（`troopExtras`・`pose`・`shieldCount`・`siege`・`markScale`）・`BattleDirector`・`constructor`（`stops`: 敵の種類の止めの長さの倍率）・`wall`・`clock`・`firstUpdate`・`HORDE_BODY_KIND`・`hordeCharge`・`sampleLooks`・`update`・`cuesInLastUpdate`・`isKnockedOut`・`isFinished`・`isReadyToLeave`・`boardView`・`view` |
    | E-L364 | `pointMatch.js`（消し合いの組 `matchPoints`・割り振り `spendFromFront`・何も import しない純粋関数・`troopRoster.js` が使う） | `pointMatch.js` の先頭（何も import しない純粋関数）・`PointPair`・`matchPoints`・`spendFromFront`（`Infinity` は全員の全部・足りなければ Error）。「`troopRoster.js` が使う」は `troopRoster.js` の `chargePairs`（「`matchPoints` の組」）・`spendFront`・`chargePoints`（「`spendFromFront`」）にもとから（`pointMatch.js` を import するのは `troopRoster.js` だけ） |
    | E-L365 | `impactLog.js`（当たりの記録・段ごとに終わり方が決まった兵とヒットマークから・段の種類ごとの表・時刻の式は持たない・傷ついた当たり・`enemyHit` の `strikes`・HP が減る量 `amount`・`castleHit`・`strikeCastle`・`siegeHit`・`siegeFire`） | `impactLog.js` の先頭・`IMPACT_KINDS`・`ImpactLog.amount`・`StepWatch`・`ImpactEvent.wound`・`recordAllHit`・`recordCastleHit`（残りのポイントを前から合計が `step.amount` になるまで・最後は残りの量。`step.amount` は `battle.js` の `BattleEvent`「量は実際に変わった値」）・`recordEnemyHit`（`siegeHit` も同じ）・`recordSiegeFire`・`recordStrikeCastle`（**書き足した: 「`castleDamage` の量は 1。」**）・`recordRepair`・`IMPACT_RULES`・`recordStepImpacts`。「精鋭は 2 以上」は `TroopUnit.elite`・`landTroops` の `elitePoints` にもとから |

    **発注者に確かめる箇所**

    前のタスク9の1件（D10h のオーガの例）は、タスク16 の #20 で「消す」と決まっている。新しく1件:

    *   E-L363（資料の今の文: L363「人数の上振れ（`troopExtras`）」、L359「表示の「+◯」」）: `battleDirector.js` の `BattleLook.troopExtras` のコメントの「表示は後のタスク」を消す、または「表示の「+◯」」に直す案。理由: コメントとコードの食い違い（`js/view/battleShowView.js` L150 が `look.troopExtras` を `drawTroopCounter` に渡し、`troopCountView.js` が「+◯」を描く。`troopCounter.js` の `sampleTroopExtras` に足した「表示の「+◯」になる。」とも食い違う）。

### タスク24: 突き合わせ（演出の敵の体・攻撃・子・亡者・兵器・エフェクト）
*   **作業内容** :
    *   `git show d5dd8cc:PROJECT_ARCHITECTURE.md` の L107・L109〜L113・L119・L125・L126・L227（敵の体・攻撃・子・亡者・兵器・エフェクトの部分）・L231・L233・L234・L343・L345〜L349・L351〜L354・L360・L366〜L370 を読み直し、振り分けの表で `T10` がある行（C35d・C35g・C35i・C35j・C36f・C37f・C37g・C37h・D10h（T10 の分）・D10k・D10l・D10p・D12b・D12d・D12e・E-L343・E-L345〜E-L349・E-L351〜E-L354・E-L360・E-L366〜E-L370）の一つずつについて、今の `js/anim/` の `battleSteps.js`・`dashSteps.js`・`raiseShow.js`・`minionShow.js`・`enemyBody.js`・`enemyAttacks.js`・`siegeShow.js`・`burnTrack.js`・`figureDent.js`・`hitStop.js`・`impactFx.js`・`chargeShow.js`・`stageFx.js`・`battleFx.js`・`hitMarks.js` を全文（`figureDash.js` は先頭と各関数のコメント）開いて確かめた（前のタスクの欄の記載を写さず、元の文の事実ごとに今のコメントの行を見た）。守る側・呼び側として `battleTimeline.js`・`troopRoster.js`・`troopMotion.js`・`troopSwarm.js`・`js/rules/battle.js`・`js/scenes/soundCues.js` も開いて（または `grep` で）確かめた。`enemyShows.js`・`battleAnimConfig.js` は要件4のファイルなので、これらのコメントは「もとから」に数えず、変えていない。
    *   コメントにない行は1か所見つかり、元の文のとおり書き足した（コメントの行の追加だけ。空行の追加なし）: `minionShow.js` の `hatchMinions` の「時間は `BATTLE_ANIM.minionHatchMs`。」（C35d＝元の資料 L107 の「時間は `BATTLE_ANIM.minionHatchMs`」。L348 には無い。同じ種類の `raiseWalkMs` は `raiseFallen` のコメントにあるが、`hatchMinions` のコメントには時間の設定の名前が無かった）。
    *   `git diff --numstat -- js/`: `minionShow.js` 1/0 だけ（追加/削除。合計は追加 1 行・削除 0 行）。差分のハンクの位置は `minionShow.js` L87（`hatchMinions` の JSDoc の中）。実行される行・空行は変えていない。構文チェック: `node --input-type=module --check < js/anim/minionShow.js` を実行し、成功。
    *   **diff 監査後の修正**: ① `battleSteps.js` L99 に足した「敵の防御の受け止めは…」の1行を消した（`enemyShows.js:42-45` の `DEFENSE_SHOWS` の値そのもので要件4。`buildBattleSteps` は引いた `blockStep` を使うだけ。書き足しは `minionShow.js` の1か所だけ・`js/` の変更は `minionShow.js` 1/0 だけ・構文チェックは `minionShow.js` の1ファイル）。表の E-L343 を要件4（消すだけ）に直し、5章の項目を合わせた。② `hatchMinions` の「時間は `BATTLE_ANIM.minionHatchMs`。」の出典は元の資料 L107（C35d）だけで L348 には無いので、2つ目の箇条の出典を C35d だけにし、表の E-L348 の「書き足した」を外した。③ 突き合わせの表を3列（振り分けの表の行・資料の今の文の要約・今ある所）に直した。④ コメントでないものを明記した（D10h・D12d の `BODY_HITS`＝コードの `BODY_HITS`（`enemyBody.js` L143〜）、E-L352 の `DASH_STYLES`＝コードの import（L6）と `styleOf`）。
    *   「タスク16で消すと採った」もの（C35j の測定値と「重さは試遊で見る」＝#26、C37h の測定値と判断待ち＝#27）は書いていない・「ある」とも数えていない。C37g は #43 で「書いた」と決まっており、`siegeShow.js` の `addSiegeHit`（「同じ形の式が `battleTimeline.js` の `dropEnemyHpByHits` にもある。」）と `battleTimeline.js` の先頭（「兵器に当たる段は `siegeShow.js` の `addSiegeHit`」）に今ある（このタスクでは書いていない）。値（周期・`minionHatchMs` の 450 など）・要件4の範囲（敵ごとの見せ方の表の中身・予告の札・待つ場所・位置・大きさ）・予定（「試遊で決め直す」「後で差し替える」）は書いていない・「ある」とも数えていない。

    | 振り分けの表の行 | 資料の今の文の要約 | 今ある所（`ファイル` の `関数`／`型`／先頭） |
    | --- | --- | --- |
    | C35d（`minionShow.js`） | 子の見せ方（待つ場所から盾の兵と相打ち・越えた分が城へ・敵自身の打撃・自軍の突撃・敵へのダメージの後に敵の足元から新しい子が待つ場所へ跳ぶ・時間は `BATTLE_ANIM.minionHatchMs`・子が 0 匹なら出さない） | もとから: `minionShow.js` の `minionAttackSteps`（盾の兵との相打ち・城への当たり・子が 0 なら段を作らない）・`marchMinions`（待つ場所の子が盾の兵と組になって前へ進む）・`hatchMinions`（敵の絵の足元の中央から待つ場所の番号 0 から順の位置へ跳ぶ）、`battleSteps.js` の `buildBattleSteps`（「子の段は敵自身の打撃の段より先に置く」・出来事を段にする順）・`MARCH_BEFORE`（「自軍の突撃」を敵へのダメージなどの直前に差し込む）・`EVENT_TO_STEP`（`minionSpawn`）、`js/rules/battle.js` の `BattleEvent`（`minionSpawn` は `enemyDamage` の直後）。書き足した: `minionShow.js` の `hatchMinions`（「時間は `BATTLE_ANIM.minionHatchMs`。」。出典は元の資料 L107＝C35d）。兵ごとのずれ（`KIND_PHASES.minion`）は T9（タスク23の欄）。待つ場所・下の帯の子の絵の手前・予告の札・文字は要件4（消すだけ）または T9 |
    | C35g（`raiseShow.js`） | 亡者に変わる兵は倒れた瞬間にその場で消え、同じ所から待つ場所へ歩く（段の前に写す・段の組み立ての後に終わり方の時刻順に `raised` 人だけ替える・歩く時間は `raiseWalkMs`・歩きは次の段と重なり演出の終わりだけ延びうる） | もとから: `raiseShow.js` の先頭（その場で消して同じ位置から待つ場所へ歩く）・`RAISE_VICTIMS`・`watchRaise`（段の前に倒れうる兵を写す）・`raiseFallen`（段の組み立ての後・終わり方の時刻の順（同じなら写しの並びの順）・`raiseWalkMs`）、`troopMotion.js` の `vanishTroopEnd`（跳ねて落ちる終わり方をその場で消える終わり方に替える）、`battleTimeline.js` の `BuildState.riseEnd`（亡者が待つ場所に着く最後の時刻。演出の終わりに含める）、`minionShow.js` の `minionAttackSteps`（亡者との相打ちの段に `raisedByMinions` を `raised` として写す）。「亡者の歩きは次の段と重なる」は、`riseEnd` が段の長さに入らず演出の終わりにだけ含まれる形（`battleTimeline.js` の `buildBattleTimeline`）で、コメントには「演出の終わりに含める」とだけある（前のタスク10の監査で付け足しを外した。そのままにした）。攻撃の始まりの音を鳴らさないのは `soundCues.js` の `ENEMY_ATTACK_SE`（T14）。待つ場所・絵・予告の札・文字は要件4（消すだけ） |
    | C35i | 亡者の人数はルール層が決め、演出は出来事の人数のとおりに体を選ぶだけ（DEBUG でターンの途中に精鋭の能力を変えたときだけ演出の数とルール層の数がずれうる・Error にしない） | もとから: `raiseShow.js` の先頭（人数は出来事の項目の写し・ルールの数え直しはしない）・`raiseFallen`（倒れた兵が count より少なくても Error にしない・DEBUG でターンの途中に精鋭の能力を変えたときだけ演出の亡者の数とルール層の数がずれうる・次のターンの待つ亡者の数はルール層の数） |
    | C35j | 描く体の数の測定値（ネクロマンサー・盾 200 人など）と「重さは試遊で見る」 | 要件3へ（前のタスク10の1件。タスク16 #26: 消す） |
    | C36f（`enemyBody.js`） | シールドの印の上限（`shieldMax`）・数字は溜めの量・剣が当たるたびに印が剥がれ数字が 1 ずつ減る（`shieldCountAt`・`BattleLook.shieldCount`）・体当たりの `dashStraight`・`heavy`・身をかがめるの `charge` | もとから: `enemyBody.js` の `EnemyBody`（`shieldMax`: 印の上限・`shieldStart`: 攻防の前のシールドの数で張らない体は 0・`shieldDrops`）・`hitEnemyShield`（当たるたびに印を落とす・上限があれば残りが上限以下になってからの分だけ・当たった時刻は `shieldDrops` に記録）・`shieldCountAt`（攻防の前の数から、その時刻までに当たった数を引く）。`BattleLook.shieldCount` は T9（タスク23の欄）。`shieldMax` の値・体当たりの `dashStraight`・`heavy`・身をかがめるの `charge`・数字の描き方は要件4（消すだけ）または T12 |
    | C37f（`siegeShow.js`・`battleSteps.js`） | 兵器の見せ方（剣が当たるたびに HP の表示値が減る `siegeHit`・0 で崩れる・修理の後に石が城へ弧を描く `siegeFire`・撃った兵器は崩れて消える・出来事から `siegeStepsOf` が段を作る・位置・札・文字） | もとから: `siegeShow.js` の先頭・`SiegeBody`・`siegeStepsOf`（`siegeFire` の `heavy` は `isHeavySiegeFire` で `enemyShows.js` の表を読む）・`addSiegeHit`（攻撃の兵を前から量のポイントぶん `hitX` へ進める・当たりごとに HP の表示値がそのポイントだけ減る・`breaks` なら段の終わりに崩れ始める）・`addSiegeFire`（段の始めに石が城へ弧を描いて飛び、着いた時刻にヒットマークを1つ出し、撃った兵器はその時刻から崩れて消える・盾の兵は動かさない）・`sampleSiege`（傾いて沈み薄くなる・石は弧を描く）・`siegeBodyEnd`、`battleSteps.js` の `BattleSnapshot.siege`（`game.siegeEngine()`）・`buildBattleSteps`（兵器の出来事は `siegeStepsOf`）、`battleTimeline.js` の `addEnemyHit`（倒すと兵器も崩れる）・`addSiegeFireStep`（着いた時刻から城の HP が減る）、`js/rules/battle.js` の `BattleEvent`（`siegeFire` は修理の後に撃つとき必ず入る・本体を倒した・兵器を壊した攻防では撃たない）、`soundCues.js` の表（`siegeFire` は `giantAttack`）。`siegeArrival.js` は T8。兵器の位置・`SIEGE_SHOW` の値・札・最上部の表示・文字は要件4（消すだけ）または T12 |
    | C37g | 兵器の `siegeShow.js` の式と `battleTimeline.js` の `dropEnemyHpByHits` の式が同じ形である旨の注意 | もとから（タスク16 #43: 書いた）: `siegeShow.js` の `addSiegeHit`（「同じ形の式が `battleTimeline.js` の `dropEnemyHpByHits` にもある。」）・`battleTimeline.js` の先頭（「きっかけの時刻の式はここだけにある（兵器に当たる段は `siegeShow.js` の `addSiegeHit`）」）。このタスクでは書き足していない |
    | C37h | 兵器の描く体の数の実測値と発注者の判断待ち | 要件3へ（前のタスク10の1件。タスク16 #27: 消す） |
    | D10h（T10 の分。`enemyBody.js`・`enemyAttacks.js`・`battleSteps.js`・`dashSteps.js`） | 演出の段は出来事の1つの項目をそのまま写す・`form`・`part`・`parallel`・群れの体の数・体の当たり方と倒れ方・守りの兵は攻撃の兵の後ろから・打撃のヒットマーク・`dash`／`dashBack` の差し込み・出来事の順序 | もとから: `battleSteps.js` の `BattleStep`（`part`: `enemyDamage` に `parts` があるときだけ付く当たる先・`form`: 守りを出す敵だけ・`parallel`: 敵の攻撃があれば攻撃の側と同時に現れる、攻撃の量が 0 なら守りだけが現れる）・`buildBattleSteps`（「演出の段はどれも出来事の1つの項目をそのまま写す」・`enemyDamage.parts` の当たる先ごとに `enemyHit`）、`enemyBody.js` の `BODY_SETUPS`（群れは `splitPoints(hp, unit)` の数の体）・コードの `BODY_HITS`（`enemyBody.js` L143〜。コメントではない）・`hitEnemyBody`（群れは1体のポイントで消し合い・体は傷つきポイントを使い切ると落ちる・親子の体は当たる先 `part` で分ける）・`isEnemyFigureDown`（親子の体は親の残りの HP が 0 以下のとき）・`createEnemyBody`（シールドは防御の量の数）・`hitEnemyShield`、`enemyAttacks.js` の `ENTRANCES`（守りの兵は攻撃の兵の後ろから）・`enterEnemyTroops`・`strikeTroops`（ヒットマークと防御の兵が弾かれて落ちる）、`dashSteps.js` の `insertDashSteps`（`dash`・`dashBack`・城が落ちるときは戻らない・打撃・自軍の突撃・修理は駆け寄り・戻りが終わった後に始まる）、`js/rules/battle.js` の出来事の順序（剥がれた後の当たりがダメージ）。ポイントで消し合う・「-N」・守りの余りは T9（タスク23の欄）。猪の親子の並び・守るターンのシールドの張る敵・子の攻撃のうり坊の出方・駆け寄りの敵の一覧は要件4（消すだけ） |
    | D10k | 札が燃える段は敵の攻撃と同時に始め、攻撃の段がなければ城の被害の後に置く・燃える段の時刻の式は `burnTrack.js` の1か所・明滅・捨て札へ飛ぶ | もとから: `battleSteps.js` の先頭（札が燃える段は敵の攻撃と同時に始める）・`buildBattleSteps`（敵の攻撃の段がなければ札が燃える段は城の被害の後に置く）・`BattleStep.parallel`、`burnTrack.js` の先頭（燃える段の時刻の式はここ1か所・明滅は札の上の炎の大きさを含む）・`burnCardOffsets`・`BurnBoardLook`（残っている列・飛んでいる札・明滅・着いていない枚数）・`createBurnTracks`（捨て札へ飛ぶ） |
    | D10l（`enemyBody.js`・`figureDent.js`） | 倒れたとき絵が跳ねて落ちる・へこむ敵は当たった時刻からへこみ（倒れ始めの手前で 0 へ寄せる）・シールドの並べ先は攻防の前の HP の倍率・使われなかった兵は城へ帰る | もとから: `enemyBody.js` の `defeatEnemyBody`（倒れたとき絵が跳ねて落ちる）・`EnemyBody`（`hitX`・`shieldHitX`・`maxHp`: 攻防の前の HP の倍率をかけた位置・`dents`）・`createEnemyBody`（シールドの並べ先は攻防の前の HP の倍率）・`hitEnemyBody`（へこむ敵は着いた時刻を `dents` に記録・シールドに当たった兵は記録しない）・`enemyFigureFallAt`、`figureDent.js` の先頭・`dentAmount`（倒れ始めの手前で量を 0 へ寄せ、倒れ始め以後は 0）・`applyDent`、`troopRoster.js` の `finishTroops`（使われなかった兵は城へ帰る）。縮みは `figureScale.js`（T12）。ヒットマークなどを戦闘の段の中だけに描くのは `battleShowView.js` の先頭・`battleStageView.js` の `drawTroopLayer`（T12） |
    | D10p（`js/anim/` の分） | ヒットストップ・白い光・「-N」・粒・揺れ・ための段の暗さ・撃つ瞬間の光・ための姿勢・演出の終わりはエフェクトが消える時刻を含む・対応表にない種類は音を鳴らさない | もとから: `hitStop.js` の先頭・`createHitStops`（同じ時刻は1回・段ごとの合計に上限・大きな一撃は長い・`stopScale`・修理の当たりでは止まらない）・`showTimeAt`（演出の時計だけが止まる）、`impactFx.js` の先頭・`ImpactFx`・`ImpactFlashLook`（白い光）・`ImpactPopLook`（`enemyDamage`・`castleDamage` の当たりの「-N」）・`ImpactSparkLook`（ダメージの粒・修理の粒）、`stageFx.js` の先頭（揺れ・ための段の暗さ・撃つ瞬間の光）・`createStageFx`、`chargeShow.js` の先頭・`sampleChargePose`（後ろへ反る・膨らむ）、`troopSwarm.js` の `applyChargePose`（種類の見えていて待機中の兵に重ねる）、`battleFx.js` の先頭・`battleFxEnd`、`battleTimeline.js` の `BattleTimeline.endTime`（演出の終わりはエフェクトが消える時刻を含む）・`addCharge`（きっかけの時刻はない）・`soundCues.js` の `playBattleCueSe`（対応表にない種類は鳴らさない）。揺れない範囲は `battleShowView.js`（T12）、呼吸は T8、踏み込みの加速は T9。大きな一撃・ための動きの敵の一覧は要件4（消すだけ） |
    | D12b（`battleSteps.js`） | 攻防の前の写し `BattleSnapshot.elites` は `game.eliteBoost()` の写し | もとから: `battleSteps.js` の `BattleSnapshot.elites`（「`game.eliteBoost()` の写し」）。並びと引き継ぎは T9（タスク23の欄） |
    | D12d（`enemyBody.js`） | 精鋭は1回の当たりで自分のポイントを使い、名簿の `strikes` に足す（`impactLog.js` が「-N」にする）・群れは `chargePairs`・絵は `chargePoints` | もとから: `enemyBody.js` の `hitEnemyShield`・`hitEnemyBody`（精鋭は1回の当たりで自分のポイントを使う・当たりごとに名簿の `strikes` に足す・`impactLog.js` が「-N」にする）・`BODY_HITS`（コードの `BODY_HITS` の群れは `chargePairs`・絵は `chargePoints`。コメントではない）、`troopRoster.js` の `EnemyStrike`（「`bodies`: その当たりで減った体と減った時刻」）・`TroopRoster.strikes`・`chargePoints`。「-N」を1つにまとめるのは T9（`impactLog.js`） |
    | D12e（`enemyAttacks.js`） | 打撃は防御の兵の前から `spendFront` でポイントを使い、精鋭は一部だけ使われて傷ついて残りうる・ヒットマークは打たれた兵のいまの位置の体の中心 | もとから: `enemyAttacks.js` の先頭・`strikeTroops`（前からポイントを `spendFront` で使う・精鋭は1回の打撃でそのポイントだけ止め、一部なら傷ついて残る・ヒットマークは打たれた兵のいまの位置の体の中心）。ハンマーの精鋭・`addHeal` は T9 |
    | E-L343 | `battleSteps.js`: 攻防の前の値の写し（各項目）と出来事の並びから演出の段の並びを組み立てる（敵の攻撃の段・`charge`・燃える段・子の段・駆け寄りと戻りの差し込み）。敵の防御の受け止めの段の種類（群れ `enemyBlock`・絵 `shieldBlock`）は `enemyShows.js` の `DEFENSE_SHOWS` の値で要件4（消すだけ） | もとから: `battleSteps.js` の先頭・`BattleSnapshot`（`enemyMaxHp`・`enemyDefense`・`enemyUnit`・`elites`・`enemyParts`・`enemyMinions`・`siege`・`attack`・`defense`・`heal` は人数 + 上振れ）・`BattleStep`（`kind`・`from`・`to`・`style`・`heavy`・`raised`・`pairs`・`enemyGuards`・`parallel`）・`buildBattleSteps`（敵の攻撃の段・`charge` の段・燃える段・子の段・駆け寄りと戻りの差し込み）・`MARCH_BEFORE`。敵の防御の受け止めの段の種類（群れ `enemyBlock`・絵 `shieldBlock`）は `enemyShows.js` の `DEFENSE_SHOWS` の値で要件4（消すだけ）。`buildBattleSteps` は引いた `blockStep` を使うだけ |
    | E-L345 | `enemyAttacks.js`: 敵の側の兵を画面の外・口から家へ出すこと・打撃の時刻の式・ヒットマークの記録 | もとから: `enemyAttacks.js` の先頭・`ENTRANCES`（守りの兵は攻撃の兵の後ろから）・`enterEnemyTroops`（体の数は `splitPoints(amount, unit)`）・`strikeTimes`（式は1か所）・`strikeTroops`・`strikeCastle` |
    | E-L346 | `enemyBody.js`: 敵の体（群れ・シールド・当たる・剥がれる・倒れる）と時計からの絵の見た目 | もとから: `enemyBody.js` の先頭・`EnemyBody`（`style`・`hitX`・`figure`・`maxHp`・`dash`・`contactX`・`dents`・`swordsReturn`・`partHp`・`shieldMax`）・`EnemyFigureLook`・`BODY_SETUPS`・コードの `BODY_HITS`・`createEnemyBody`・`hitEnemyShield`・`shieldCountAt`・`hitEnemyBody`・`isEnemyFigureDown`・`defeatEnemyBody`・`enemyFigureFalling`・`enemyFigureFallAt`・`sampleEnemyFigure`、`figureScale.js` の先頭（縮んだ体の当たる位置・シールドの範囲。T12） |
    | E-L347 | `dashSteps.js`: 打撃の段の前に `dash`・最後の打撃の後に `dashBack` を差し込む | もとから: `dashSteps.js` の先頭・`STRIKE_TARGETS`・`insertDashSteps` |
    | E-L348 | `minionShow.js`: 子の段・名簿の置き方・数の確かめ・行進・生まれた子の跳び。配置は引数で受け、`js/view/` は import しない・`raised` を写す | もとから: `minionShow.js` の先頭・`minionAttackSteps`・`placeWaitingMinions`・`checkWaitingMinions`・`marchMinions`・`hatchMinions`（配置は引数 `battleLayout` で受ける）・`placeWaitingMinions`（`@throws`: 子の陣地（`campBands.minion`）がないとき）・`minionAttackSteps`（`raised` の写し）。「時間は `BATTLE_ANIM.minionHatchMs`」は L348 には無い（C35d の行）。「`js/view/` は import しない」は控える側の決まりで、新しい資料の1章の層の地図（`js/anim/` は `js/anim/` の中だけ import）に当たる（このファイルの import は `battleAnimConfig.js`・`troopRoster.js` だけで、`js/view/` は JSDoc の型の参照だけ）ので書いていない |
    | E-L349 | `raiseShow.js`: 亡者に変える見せ方（`RAISE_VICTIMS`・`watchRaise`・`raiseFallen`）。ルールの判定や数え直しはしない | もとから: `raiseShow.js` の先頭・`RAISE_VICTIMS`・`watchRaise`・`raiseFallen`（`@throws`: 配置に子の陣地（`campBands.minion`）がないとき） |
    | E-L351 | `siegeShow.js`: 兵器の体の記録と見た目・出来事から兵器の段を作る・段の長さときっかけの時刻を返す・式のずれ | もとから: `siegeShow.js` の先頭・`SiegeBody`・`createSiegeBody`・`sampleSiege`・`siegeBodyEnd`・`siegeStepsOf`・`addSiegeHit`（返す `duration` と `cueTimes`）・`addSiegeFire`（返すのは石が着く時刻）。末尾の式のずれは C37g（#43 で書いた） |
    | E-L352 | `figureDash.js`: 絵の敵の駆け寄り・戻りの記録（行き先の式と進み方・跳ねの式はここだけ）と時計からの見た目。見せ方の値は `battleAnimConfig.js` の `DASH_STYLES` | もとから: `figureDash.js` の先頭（行き先の式と、進み方・跳ねの式はここだけ）・`DashLeg`・`DASH_TARGETS`（`castle`: 城に当たる位置・`defense`: 一番前の防御の兵の右、兵がいなければ `castle`）・`dashForward`・`dashBack`・`sampleFigureDash`・`DASH_STYLES`（コードの import（L6）と `styleOf` が `battleAnimConfig.js` の値を引く。コメントは引数の説明で名前を挙げるだけ） |
    | E-L353 | `figureDent.js`: へこみの量（続けて当たる間は 1 に張り付く・倒れ始めの手前で 0 へ寄せる）と姿勢への重ね。姿勢の入れ物へ書くだけ | もとから: `figureDent.js` の先頭・`dentAmount`（1回ぶんの和を 1 で頭打ち・倒れ始めの手前で 0 へ寄せ、倒れ始め以後は 0）・`applyDent`（姿勢の入れ物へ書くだけ） |
    | E-L354 | `hitMarks.js`: ヒットマークの記録と時計からの見た目を型付き配列の入れ物へ書く | もとから: `hitMarks.js` の先頭・`HitMarkList`・`HitMarkSwarm`・`HitMarkLook` |
    | E-L360 | `burnTrack.js`: 札が燃える段の1枚ごとの時刻（式は1か所）・移動の記録・時計からの盤面の見た目 | もとから: `burnTrack.js` の先頭・`burnCardOffsets`（時刻の式は1か所）・`BurnBoardLook`・`sampleBurnBoard` |
    | E-L366 | `hitStop.js`: ヒットストップの並び・敵の種類の倍率 `stopScale`・演出の時計 `showTimeAt`。時間割の時刻は変えない | もとから: `hitStop.js` の先頭・`createHitStops`（`stopScale`）・`showTimeAt` |
    | E-L367 | `impactFx.js`: 当たりの光・「-N」・粒を時計から入れ物へ書く（式はここだけ・乱数なし）。「-N」と粒は HP が減る当たりと修理 | もとから: `impactFx.js` の先頭（粒の散り方の式はここだけ・乱数なし）・`ImpactFx`・`ImpactPopLook`（`enemyDamage`・`castleDamage` の当たり。`amount`: 減る量）・`ImpactSparkLook`（ダメージの当たり・修理）。量の割り振りは `impactLog.js` の `ImpactLog.amount`（T9） |
    | E-L368 | `chargeShow.js`: ための段の窓・強さ・姿勢。狼の群れの体にも `applyChargePose` で重ねる | もとから: `chargeShow.js` の先頭・`chargeWindows`・`chargeLevel`・`sampleChargePose`、`troopSwarm.js` の `applyChargePose`（`chargeShow.js` の `ChargePoseLook` を重ねる） |
    | E-L369 | `stageFx.js`: 揺れ・暗さ・撃つ瞬間の光の記録と時計からの見た目 | もとから: `stageFx.js` の先頭・`createStageFx`・`sampleStageFx` |
    | E-L370 | `battleFx.js`: エフェクトの見た目の入れ物の取りまとめと、エフェクトが消える時刻 | もとから: `battleFx.js` の先頭・`BattleFx`・`battleFxEnd` |

    **発注者に確かめる箇所**

    なし（前のタスク10の3件（C35j・C37g・C37h）は、タスク16 の #26・#43・#27 で採否が決まっている）。

### タスク25: 突き合わせ（描画のスプライト・盤面の部品・ゲージ）
*   **作業内容** :
    *   `git show d5dd8cc:PROJECT_ARCHITECTURE.md` の L54〜L59・L167・L169・L224・L225・L227（盤面の部分）・L378〜L381・L394〜L403・L431・L433・L439・L440 を読み直し、振り分けの表で `T11` がある行（B25a〜B25d・B26a〜B26e・B27a〜B27d・B28a・B28b・B29・B30h・B30j〜B30l・B30q・B30w・B30y〜B30aa・B30ac・C39d の `markLooks.js`・C39f の `columnMarkView.js`・D7d の `bannerView.js`・D8e・D8f・D10n の `boardView.js`・E-L378〜E-L381・E-L394〜E-L403・E-L431・E-L433・E-L439・E-L440）の一つずつについて、今の `js/view/` の `spriteView.js`・`suitStyle.js`・`cardView.js`・`deckView.js`・`columnView.js`・`actionGaugeView.js`・`boardView.js`・`topGaugeView.js`・`troopCountView.js`・`markLooks.js`・`columnMarkView.js`・`bannerLayout.js`・`bannerView.js`・`releaseLayout.js`・`orbView.js`・`handView.js`・`handLayout.js`・`eliteStyle.js` を全文開いて確かめた（前のタスクの欄の記載を写さず、元の文の事実ごとに今のコメントの行を見た）。呼び側・守る側として `BoardScene.js`・`releaseShow.js`・`battleSteps.js`・`config.js`・`phase.js`・`upgradeBoosts.js` も開いて（または `grep` で）確かめた。`layout.js`・`battleText.js` は要件4のファイルなので、これらのコメントは「もとから」に数えず、変えていない。
    *   コメントにない行は2か所見つかり、元の文のとおり書き足した（コメントの行の追加だけ。空行の追加なし）: `topGaugeView.js` の `drawTopGauges` の「「激昂」は敵が激昂しているあいだだけ描く。」（B30h＝元の資料 L59 の「敵が激昂しているあいだだけ「激昂 ⚔×1.2」」・L401 の「（敵が激昂しているあいだだけ。…）」。`TopGaugeValues.rage` の説明は `enraged` のときの `percent` の形だけで、描く条件は書いていなかった）・`troopCountView.js` の `drawTroopCounter` の「人数の表示は押せない部品。」（B30y＝元の資料 L59）。
    *   `git diff --numstat -- js/`: `topGaugeView.js` 1/0・`troopCountView.js` 1/0（追加/削除。合計は追加 2 行・削除 0 行。`troopCountView.js` は下の「diff 監査の指摘による修正」で足した）。差分のハンクの位置は `topGaugeView.js` L253（`drawTopGauges` の JSDoc の中）・`troopCountView.js` L36（`drawTroopCounter` の JSDoc の中）。実行される行・空行は変えていない。構文チェック: `node --input-type=module --check < js/view/topGaugeView.js` と `node --input-type=module --check < js/view/troopCountView.js` を実行し、どちらも成功。
    *   **前のタスク11の表の直し（このタスクの表では実際の置き場で書いた。タスク11の欄は変えていない）**: ① B30h の「`config.js`（満タン1本が次のターンの行動 +1）」は、そのとおりの文が `config.js` に無い。当たるのは `config.js` の `Rules.muscleConversion`（「力こぶの換算。gauge のゲージが per ごとに行動回数 +1、最大 maxBonus。」）と `phase.js` の `PhaseStart.bonusActions`（「力こぶの換算で増える行動回数」）・`computePhaseStart`（「次のフェーズの頭のゲージと行動回数を求める」）で、満タンの側は `topGaugeView.js` の `TopGaugeValues.coinConversion`（「満タン = per。1 ブロック＝金貨 1 枚」）と `drawCoinGauge`（「満タンの金貨 per」）。② B30h の `rageLabelText`（`battleText.js`。小数第1位）と `layout.js` の `turnHit` は要件4のファイルなので「もとから」に数えず、下の表で要件4とした。③ B30y の `layout.js` の `TROOP_COUNTER_W`・`turnHit` も同じく要件4。
    *   「タスク16で消すと採った」もの（B25b の敵の名前の列挙と猪の親子の2行＝#21、B25c の今の表と `bounds` の差の列挙＝#22、B25d・B29 の各スプライトの由来・仮かどうか＝#23、B26b の「今の見た目を写したもの」＝#24、B27b の仮の記述＝#25、B26c の「2px の線」＝#45、B26d の「スプライトにせずコードで描く」＝#46、C39d の「画面は描かない」＝#44、E-L403 の「動いているカードを最後（手前）に描く」＝#47）は書いていない・「ある」とも数えていない。値（`per` の 5・上限 50%・枠の幅・位置・大きさ・フォントなど）・予定（「後で差し替える」）・要件4の範囲は書いていない・「ある」とも数えていない。

    | 振り分けの表の行 | 資料の今の文の要約 | 今ある所（`ファイル` の `関数`／`型`／先頭） |
    | --- | --- | --- |
    | B25a | `assets/sprites/` は `spriteView.js` だけが import（`effect_fire.js`・`effect_hit.js` も） | もとから: `spriteView.js` の先頭（L3「assets/sprites/ を import するのはこのモジュールだけ」）・コードの import（L39・L40 の `effectFire`・`effectHit`）。`js/` で `assets/sprites` を import するのは `spriteView.js` だけ（`config.js` の「`assets/sprites/`」はコメントの語） |
    | B25b | 回さず描いた向きのまま描く（`drawTroopFigure` の `tilt`・`enemyView.js` の `applyFootPose` で傾け・縮めるのはよい）・絵の敵は左（城の方）向き・群れの敵は兵1体の絵を並べる・基準点は体の中ほどで地面に立たせるときは `maxY` を足元にそろえる | もとから（タスク11が書いた）: `spriteView.js` の先頭の手順のブロック「足すときに書き足す所（スプライト）」（L8 回さない・`tilt`・`applyFootPose`、L9 左向き・群れの敵、L10 基準点と `maxY`）。名前の列挙と猪の親子はタスク16 #21: 消す |
    | B25c | 絵の範囲は凍結した表・描く位置と大きさに `bounds` を使わない・焼き付けにだけ `troopFigureBakeBounds`・差し替えたら表を新しい `bounds` に合わせる・兵・ゴブリン・骸骨・亡者・オーガと侵略軍の兵は表が x ±99・y ±98 で `bounds` が x ±106・y ±105（太さ 16 の線を含む）・合わせると約 7% 小さくなるので今の値のまま・兵らを差し替えるときは `layout.js` の `TROOP_SIZE` も見直す | もとから: `spriteView.js` の `SpriteEntry`（L117「描く位置・大きさにはスプライトの bounds を読まない。焼き付ける範囲（troopFigureBakeBounds）にだけ読む」）・`SPRITE_TABLE`（L136〜L141 凍結した表・x ±99・y ±98 と x ±106・y ±105（太さ 16 の線を含む）・兵の描く大きさの基準・約 7%・今の値を残す・差し替えるとき表を新しい bounds に合わせ直し `TROOP_SIZE` も見直す・侵略軍の兵も兵と同じ値）・`troopFigureBakeBounds`（L510「スプライトの bounds は焼き付ける範囲にだけ使う」）・`bakeSourceRange`、先頭の手順のブロック（L11 描き直して差し替えるときは `SPRITE_TABLE` のコメントを参照）。今の表と `bounds` の差の列挙はタスク16 #22: 消す。括弧の中はタスク16 #22 で消す・「前の書き出しの値」は経緯として消す |
    | B25d | 各スプライトの由来（コピー・色の置き換え・手で書いた仮・`SIEGE_PLACES`）と「描き直したら◯の行を合わせる」の個別の行 | タスク16 #23: 消す。一般の「描き直したら表を合わせる」は B25c（`SPRITE_TABLE`・先頭の手順のブロック）にもとから。`soldier` の用途は `SPRITE_IDS`（L79「`soldier` は自軍の兵の体」）に書いてある（タスク11） |
    | B26a | カードの表の枠とスートの対応（`sword`→sword・`shield`→shield・`potion`→hammer・`muscle`→gold。スートの絵と同じ。未知のスートは剣の枠） | もとから: `suitStyle.js` の `SuitLook.frame`・`SUIT_LOOKS`（スートの識別子ごとの `sprite` と `frame` の対）・`DEFAULT_SUIT_LOOK`（「未知のスートは剣の枠で描く」） |
    | B26b | カードの表の枠・裏は手で書いた仮のスプライト（`source` を持ち「開く」で開ける） | もとから（タスク11が書いた）: `spriteView.js` の `SPRITE_IDS`（L80）。「今の見た目を写したもの」はタスク16 #24: 消す |
    | B26c | カードを描くときの約束（原点がカードの中心・100×140 の実寸・矩形に縦横別々の倍率で合わせる・はみ出しも同じ倍率・`CARD_ART_RANGE` の1か所・`bounds` は読まない） | もとから: `spriteView.js` の `CARD_ART_RANGE`（L126〜L133）・`drawSpriteStretched`（L347〜L349）・`SPRITE_IDS`（`cardFront*`）、先頭の手順のブロック（L12 約束は各定数のコメントを参照）。「2px の線」はタスク16 #45: 消す |
    | B26d | 数字・中央のスートの絵・色の重ね・強調の枠・空き枠・捨て札の枠はスプライトにせずコードで描く | タスク16 #46: 消す。参考: `cardView.js` の先頭・`drawCardFace`（「表の枠はスートごとのスプライト、その上に左上の数字と中央のスートの絵を重ねる」）・`drawEmptySlot`・`drawCardTint`・`drawHighlight`・`deckView.js` の `drawDiscard` |
    | B26e | 札の「+◯」（数字の右・少し下げてオレンジの縁取り・1 以上のときだけ・`drawCardFace`・`drawCardFlip` の引数 `bonus`・札は書き換えず `game.cardBonus(card)` を各描画部品が受けて渡す・位置・大きさ・色は `BONUS_*`） | もとから: `cardView.js` の先頭（「強化の量「+◯」は数字の右下に文字で描き」）・`BONUS_*` の直前のコメント（数字の右に空ける幅・数字の上端からの下げ幅・文字・色・縁取り）・`drawCardFace`（`bonus`: 1 以上なら数字の右下にオレンジの「+◯」・0 なら何も足さない）・`drawCardFlip`（`bonus`）、`boardView.js` の `drawBoard`（「札には game.cardBonus の値（札の +◯）を…渡して描く」）、`upgradeBoosts.js` の `cardBonusOf`（「札そのものは書き換えない」）、各描画部品の `bonusOf`（`deckView.js` の `DeckViewState`・`columnView.js` の `drawColumn`・`handView.js` の `HandViewState`・`orbView.js` の `drawReleaseCards`） |
    | B27a | ロゴ・数字のスプライトの一覧（`logo_turn.js` の識別子は `LOGO_IDS.phase`） | もとから（タスク11が書いた）: `spriteView.js` の `LOGO_IDS`（L179「`ready` は準備終了、`battle` は BATTLE!、`phase` は TURN、`stage` は STAGE のロゴ」）・`LOGO_TABLE`・`DIGIT_SPRITES` |
    | B27b | ロゴ・数字は手で書いた仮・漢字の「準備終了」は後で差し替える | タスク16 #25: 消す（予定・仮かどうかは書いていない） |
    | B27c | ロゴ・数字を描くときの約束（原点が中心・倍率 1・演出の倍率をかける・数字は 56×76 の枠・並べる間隔は枠の幅・大きさの目安・`LOGO_IDS`・数字の表で引き `bounds` は読まない） | もとから: `spriteView.js` の `LOGO_TABLE`（L191・L192 原点が中心・倍率 1・`bounds` は読まない・大きさの目安）・`DIGIT_SPRITES`（L204・L205 56×76 の枠・並べる間隔は `DIGIT_CELL.w`・`bounds` は読まない）・`DIGIT_CELL`・`drawLogo`（「倍率 scale をかけて描く」）・`drawDigits`（「各桁を枠の幅の間隔で左から並べ、全体の中心の x を cx…」）・`LOGO_IDS`（「SPRITE_IDS とは別」）、先頭の手順のブロック（L12） |
    | B27d | ステージの始まりの敵の名前はロゴでなく `bannerView.js` が文字で描く | もとから: `bannerView.js` の先頭（「敵の名前の文字」）・`BannerValues.enemyName`（「ステージの始まりに文字で描く」）・`drawStageIntro` |
    | B28a | 予告の絵のスプライトの一覧（手で書いた仮で `source` を持ち「開く」で開ける） | もとから（タスク11が書いた）: `spriteView.js` の `INTENT_IDS`（L217〜L218 6つの対応・手で書いた仮のスプライト）。予定は書いていない |
    | B28b | 予告の絵を描くときの約束（原点が中心・40×40・倍率 1・`INTENT_IDS` で引き `bounds` は読まない・味方の兵の剣・盾の絵と見分けやすい色と形） | もとから: `spriteView.js` の `INTENT_CELL`（L243〜L248 原点が中心・40×40・倍率 1・`bounds` は読まない・見分けやすい色と形）・`INTENT_TABLE`・`drawIntentIcon`（「倍率 1 で描く」・`INTENT_IDS` の値）、先頭の手順のブロック（L12） |
    | B29 | スプライトの一覧（用途・仮かどうか・コピー）・まだ使っていない5つ・識別子の表 | もとから: `spriteView.js` の `SPRITE_IDS`（L78 `background` は戦闘の段の背景・スートの絵はカードの真ん中・兵の持ち物・ゲージ・`fire` はブレスの炎・燃える札の炎・`hit` はヒットマーク、L79 `soldier`、L80 `cardFront*`・`cardBack`）・`LOGO_IDS`・`INTENT_IDS`・`DIGIT_SPRITES`。書いた（タスク11）: 先頭の手順のブロック（L13 使っていない5つ）。由来・仮かどうかはタスク16 #23: 消す |
    | B30h | 最上部のゲージ（城と敵の HP ゲージ・左右の端の HP の数字・敵の名前とレベル（左詰め・レベルはステージの番号）・激昂（小数第1位・右詰め・敵が激昂しているあいだだけ・段取りも演出中も同じ場所）・TURN と戦闘のターンの番号（枠の区画・押せるボタンの見た目・押せる範囲は区画より広い）・金貨のゲージ（GOLD のラベル・`per`（5）個のブロック・根元から・満タンで次のターンの行動 +1・超えた分の重ね・赤い丸のバッジ）） | もとから: `topGaugeView.js` の先頭（責務）・`TopGaugeValues`（`level`: ステージの番号・`rage`・`coins`・`coinConversion`: 満タン = per・1 ブロック＝金貨 1 枚）・`drawHpBar`（外側の端から根元（中央）へ縮む）・`drawCoinGauge`（GOLD のラベル・根元から・超えた分を別の色で重ねる・`floor(v / per)` 個の赤い丸のバッジ・per が 0 以下ならバッジなし）・`drawTurnBox`（「押せるボタンの見た目」）・`drawTopGauges`（HP の数字は縁取り・敵の名前とレベルは左詰め・激昂は右詰め・段取りも演出中も同じ場所）。書き足した（このタスク）: `drawTopGauges`（「激昂」は敵が激昂しているあいだだけ描く）。`per` 個のブロックは `BoardScene.js` の `init`（「金貨のゲージのブロックの数として力こぶの換算の per（config.muscleConversion.per）を渡す」）。満タン1本で行動 +1 は `config.js` の `Rules.muscleConversion`（「gauge のゲージが per ごとに行動回数 +1、最大 maxBonus」）・`phase.js` の `PhaseStart.bonusActions`・`computePhaseStart`。要件4（消すだけ）: 激昂の文字は小数第1位まで（`battleText.js:166` の `rageLabelText`）・押せる範囲は区画より広い（`layout.js` の `turnHit`）。値（`per` の 5）は書かない。「TURN の番号は `battleTurn`」は C8c（タスク2） |
    | B30j | 行動のゲージの帯（基本の行動回数のブロック・残りだけ左から・金貨で増えた分は金貨の色で上書き）・「ACTION POINT」のラベル（GOLD と同じ見た目・色は埋まったブロックの色）・強化の表示（「+1(10%)」・上限でオレンジ・「・この戦闘 +1」・値は `game.actionUpgradeStatus()` を文字にするだけ・強化がなければ足さない） | もとから: `actionGaugeView.js` の `drawActionGauge`（残りの行動の数だけ左から・`bonus` は左のブロックから金貨の色）・`BONUS_COLOR`（金貨のゲージの基本の色と同じ）・`drawActionGaugeLabel`（「ラベルの見た目は金貨のゲージの「GOLD」のラベルと同じ」・色は `FILLED_COLOR`・`status` があれば右に「+1(10%)」（上限に着いていれば `CAPPED_COLOR`）と「・この戦闘 +1」・`status` が `null` などならラベルだけ・`status` の `@param`「`game.actionUpgradeStatus()`」）・`chanceTextParts`・`battleActionText`（「値は渡されたものを文字にするだけ」）。基本の行動回数のブロックの数は `BoardScene.js` の `init`（「配置には、ルール層の基本の行動回数（config.baseActions）…を渡す」）。要件4（消すだけ）: ラベルの位置・`ACTION_STATUS_GAP` |
    | B30k | 行動のゲージの帯は戦闘の段より手前に描く（段取りの間も攻防の演出中も出す） | もとから: `boardView.js` の `drawBoard`（描く順「…戦闘の段 → 人数の表示 → 最上部のゲージ → 行動のゲージの帯 → 行動のゲージのラベル → 山札・捨て札…」）。攻防の演出中・揺らさない・暗幕との前後はタスク14の受け持ち（`BattleShowScene.js`・`BoardScene.js`） |
    | B30l | 山札・捨て札・手札の行は帯のすぐ下から・手札の場所は手札1枠分に固定・2以上は縮めた枠（`HAND_COMPACT_SCALE`）を左上（奥）から右下（手前）へ斜めに重ねる | もとから: `handLayout.js` の先頭（「手札の場所（上の行の手札1枠分の矩形）と枠の数から…（2枠以上は縮めて斜めに重ねる）」）・`HAND_COMPACT_SCALE`・`handSlotRects`（1枠以下は場所の写し・2枠以上は左上（奥）から右下（手前）へ斜めに）。「行は帯のすぐ下から」は要件4（消すだけ。`layout.js`） |
    | B30q | 印の列（`game.columnMark()`）は列の領域を薄い紫に染め（札より奥）・放つ矢印の上に渦巻きの印・放たれると消える | もとから: `columnMarkView.js` の `drawColumnMarkTint`（「列のカードより先＝奥に描く」）・`drawColumnMarkIcon`（「放つ矢印の上に印…放つボタンの後に描く」）、`markLooks.js` の `MarkLook.tint`（「薄い色」）・`MARK_ICONS` の `swirl`（渦巻き）、`boardView.js` の `drawBoard`（「印の列（game.columnMark()。済んでいない印だけ）は、列の染めを札の奥に、印を放つボタンの手前に描く」） |
    | B30w | 兵器の HP ゲージ（空の部分は敵の HP ゲージと同じ色・満たす部分は茶色の橙・左端が根元）と右詰めの「攻城兵器 15」を兵器があるあいだだけ出す | もとから: `topGaugeView.js` の先頭・`TopGaugeValues.siege`（「兵器がなければ null か省く。あるときだけ…ゲージの空の部分は敵の HP ゲージと同じ色で左端が根元、文字は右詰め」）・`SIEGE_COLOR`（茶色の橙）・`drawHpBar` |
    | B30y | 人数の枠（城の絵の左・幅 278・`turnHit` の下の部分に重なる・人数の表示は押せない部品で、枠の右側をタップすると TURN のメニューが開く） | もとから: `troopCountView.js` の先頭（「戦闘の段の左上に…枠つきで描く」）・`drawTroopCounter`（「枠の右側をタップすると TURN のメニューが開く」）。書き足した（このタスク）: `drawTroopCounter` の「人数の表示は押せない部品。」（入力の決まりで、元の資料 L59 の言い方のまま。`layout.js:355` の `TROOP_COUNTER_W` のコメントにしか無かった）。要件4（消すだけ）: 枠の幅 278・`turnHit` との重なり |
    | B30z | 枠の数は「人数 + 精鋭の上振れ」で、上振れがあるときだけ数がオレンジ（`ELITE_ACCENT_COLOR`）・右下に小さな「+◯」 | もとから: `troopCountView.js` の先頭（「精鋭の上振れがあれば数をオレンジにして右下に「+◯」」）・`drawTroopCounter`（`counts`: 人数 + 精鋭の上振れ・`extras`: 0 より大きいと数をオレンジにして右下に「+◯」を出す）、`eliteStyle.js` の `ELITE_ACCENT_COLOR`（「人数の表示の数・「+◯」」）、`battleSteps.js` の `BattleSnapshot.attack`（「…兵のポイントの合計 = 人数 + 精鋭の上振れ」） |
    | B30aa | 山札の左下の精鋭の角（暗い板・青い丸・「20%」・上限でオレンジ・能力の「 +2」・札がめくれても動かない・札の左下の数字・マークに重なる） | もとから: `deckView.js` の先頭（「山札の左下に精鋭の確率と能力を出す」）・`DeckViewState.elite`（`percent` が 0 なら出さない）・`drawDeck`（「精鋭の角は、札・空き枠・残り枚数の後、選択枠・「捨てる」帯の前に描く」）・`drawEliteCorner`（「青い丸・確率「20%」・能力「 +2」（能力を取っているとき）を暗い板の上に」「札がめくれても動かず、札の左下の数字・マークに重なる」）、`eliteStyle.js` の `ELITE_BODY_COLOR`・`ELITE_ACCENT_COLOR`（「山札の角の上限の %」）。上限の 50% の値は書かない |
    | B30ac | 列の下の「放つ」ボタンは文字のない上向き矢印の絵・押せる範囲は列のカードの幅×高さ 80 を保つ | もとから: `columnView.js` の `drawReleaseButton`（「領域の中央に上向きの矢印…文字は出さない」）。押せる範囲の値は要件4（消すだけ。`layout.js` の `hitTest`） |
    | C39d（`markLooks.js`） | 印の種類の表（`MARK_LOOKS`）・表にない種類は画面は描かない | もとから: `markLooks.js` の `MARK_LOOKS`（「印の種類（columnMarks.js の MARK_KINDS のキー）→ 見た目の表」）・`markLookOf`（表にない種類は null）。「画面は描かない」はタスク16 #44: 消す |
    | C39f（`columnMarkView.js`） | 見せ方（印の列の染め・渦巻き・「混乱！」（`MarkCallShow`。時間は `animConfig.js`）） | もとから: `columnMarkView.js` の先頭・`drawColumnMarkTint`・`drawColumnMarkIcon`・`drawMarkCall`・`MarkCallLook`（「`MarkCallShow.look()` の戻り値と同じ形」）、`markLooks.js` の `MARK_ICONS`（`swirl`）。時間は T8 |
    | D7d（`bannerView.js`） | フェーズの始まり（TURN のロゴ・戦闘のターンの番号・予告の文字・数え下ろし）・ステージの始まり（STAGE のロゴ・番号・敵の名前の文字） | もとから: `bannerView.js` の先頭・`drawPhaseIntro`（ロゴ・番号・予告の文字・数え下ろし）・`drawStageIntro`（ロゴ・番号・敵の名前）・`BannerValues`（`turn`・`stageNumber`・`enemyName`・`countdown`・`siege`）。段階・タップ無視は T14、長さ・入りは T8 |
    | D8e | 捨て札の枚数は放った時点で増える | もとから（タスク11が書いた）: `deckView.js` の `drawDiscard`（`count`:「ルール層の値。放った時点で増える」） |
    | D8f（`boardView.js`） | 段取りの間の人数の表示（ルール層の値 − まだ着いていない分・上振れの表示値は `extraValues`、なければ `game.eliteBoost()` の `extra`）・3択の間は出さない | もとから: `boardView.js` の `troopCounts`（「ルール層の値 − まだ着いていない分。放つ演出の表示値を優先する」）・`troopExtras`（「放つ演出の上振れの表示値を優先し、なければルール層の精鋭の上振れ」）・`drawBoard`（「人数の表示（3択の間は描かない）」）、`releaseShow.js` の `view`（`held`:「まだ現れていない自動兵士の数…そのゲージの表示値から引く」） |
    | D10n（`boardView.js`） | 攻防の演出中も背面の盤面は、演出の写しから燃える前の列と捨て札の枚数で見える | もとから: `boardView.js` の先頭（「札が燃える段は、渡された見た目の値で列・捨て札の枚数・明滅と札の上の炎・飛ぶ札を差し替える」）・`drawBoard`（`burn`）。`BattleShowScene.js` は T14 |
    | E-L378 | `spriteView.js`: 識別子の表・絵の範囲の表・位置と大きさを合わせて描く（足元をそろえて矩形に収める・中心にそろえる・体と持ち物を重ねる `drawTroopFigure`・足元を軸にした伸び縮み）・予告の絵の表・兵・ゴブリンの表が `bounds` と違う理由・焼き付ける範囲・炎・ヒットマーク・カードの枠と裏・`CARD_ART_RANGE`・`drawSpriteStretched`・`spriteFitRect`・`spriteFitScale`・`spriteScaledRect`（城の絵の矩形に使う）・ロゴ・数字の表・`DIGIT_CELL` | もとから: `spriteView.js` の先頭・`SPRITE_IDS`・`SPRITE_TABLE`・`spriteFitRect`・`spriteFitScale`・`spriteScaledRect`・`drawSpriteFit`・`drawSpriteCentered`・`drawSpriteStretched`・`drawLogo`・`drawIntentIcon`・`drawDigits`・`drawTroopFigure`（`scaleX`・`scaleY`:「足元が軸」）・`troopFigureBakeBounds`・`INTENT_IDS`・`INTENT_CELL`・`LOGO_IDS`・`DIGIT_CELL`。兵・ゴブリンの表が `bounds` と違う理由は B25c。要件4（消すだけ）: `spriteScaledRect` を城の絵の矩形に使う（`layout.js` が呼ぶ） |
    | E-L379 | `bannerLayout.js`: 合図の配置を `layout.js` の配置の矩形から求める・状態は変えず・ルール層は import しない | もとから: `bannerLayout.js` の先頭・`BannerLayout`（準備終了の暗幕・各ロゴ・始まりの数字と文字の位置・`enemyEntryDX`） |
    | E-L380 | `bannerView.js`: 合図の描画・敵の種類の識別子を渡して子の名前を引く・兵器を足す・敵の名前の文字（白・縁取り・太字・最大の幅に収める） | もとから: `bannerView.js` の先頭・`BannerValues`（`enemyTypeId`:「予告の文字の子の名前を選ぶ」・`siege`:「予告の文字の最後に「兵器 20 あと1」を足す」）・`TEXT_FILL`・`TEXT_STROKE`・`ENEMY_NAME_FONT`（`bold`）・`drawOutlinedText`（`maxW`:「文字の最大の幅」） |
    | E-L381 | `suitStyle.js`: スート・ゲージの見た目（絵・色・ゲージの識別子 → スートの絵 `gaugeSprite`・カードの表の枠 `frame`・未知のスートは剣の枠） | もとから: `suitStyle.js` の先頭・`SuitLook`・`SUIT_LOOKS`・`GAUGE_SPRITES`・`gaugeSprite`・`DEFAULT_SUIT_LOOK` |
    | E-L394 | `releaseLayout.js`: 放つ演出の配置（放った札の矩形・合体する位置と飛ぶ先・玉の大きさ・弧の持ち上がり・式の向き・4スートそろいの文字と玉）を `layout.js` の配置の矩形から求める・飛ぶ先は陣地または金貨のゲージ（シーンが渡す識別子）・区切りと4スートそろいで共通・画面の左右の端から余白を空けて収める | もとから: `releaseLayout.js` の先頭・`ReleaseGeometry`・`releaseGeometry`（`coinGauge`:「陣地のない区切りのうち、最上部の金貨のゲージへ飛ぶもの」・`@throws`）・`flyTarget`（「陣地があればその中心、金貨のゲージなら金貨の棒の中心」）・`ALL_SUITS_EDGE`（「画面の左右の端から空ける間」）。シーンが識別子を渡すのは `BoardScene.js` の `showPlanningResult`（「…金貨のゲージの識別子（config.muscleConversion.gauge）と4スートそろいの玉のゲージの識別子（allSuits の各 gauge）を渡す」）。「区切りと4スートそろいで共通」はコメントでなくコードの `flyTarget`（`releaseGeometry` と `allSuitsGeometry` の両方が呼ぶ） |
    | E-L395 | `orbView.js`: 放つ演出の見た目（玉に変わる前の札（札の +◯ を受けて描く）・玉・弾ける玉・区切りの式の文字・4スートそろいの文字） | もとから: `orbView.js` の先頭・`drawReleaseCards`（`bonusOf`）・`drawReleaseOrbs` |
    | E-L396 | `cardView.js`: カード面（表の枠はスプライト・その上に数字と真ん中のスートの絵・強化で伸びた札は数字の右に「+◯」（オレンジ））・裏・めくれ・空き枠・強調枠・色の重ね・角丸パス | もとから: `cardView.js` の先頭・`drawCardFace`・`drawCardBack`・`drawCardFlip`・`drawEmptySlot`・`drawCardTint`・`drawHighlight`・`roundRectPath` |
    | E-L397 | `deckView.js`: 山札・捨て札の描画（めくれ・札の +◯・捨て札は着いていない分を引く）・精鋭の角（`DeckViewState.elite`・`percent` が 0 より大きいときだけ・札・空き枠・残り枚数の後、選択枠・「捨てる」帯の前）・値は `boardView.js` が `game.eliteStatus()` から渡す | もとから: `deckView.js` の先頭・`DeckViewState`・`drawDeck`・`drawDiscard`（`pending`:「出す枚数は count から引く」）・`drawEliteCorner`・`ELITE_FONT`（値は書かない）、`boardView.js` の `drawBoard`（「山札には game.eliteStatus() の値…を渡して」） |
    | E-L398 | `columnView.js`: 列と放つボタンの描画（札の +◯・長い列の詰めと選んだ束の枠・着いていないカードを隠す・詰め直し中の各カードの上端 y を受けて描く（なければ枚数から求める）） | もとから: `columnView.js` の先頭・`drawColumn`（`bonusOf`・`hiddenIds`・`cardYs`:「配列で長さが cards.length と同じならこれを使い、そうでなければ columnCardYs で求める」・`runFrom`） |
    | E-L399 | `markLooks.js`: 印の種類ごとの見た目の表（`MARK_LOOKS`・`markLookOf`・渦巻きの印の絵 `drawMarkIcon`）・表にない種類は引かない・状態は読まず何も変えない | もとから: `markLooks.js` の先頭（「状態は変えず、ルール層・anim は import しない」）・`MARK_LOOKS`・`markLookOf`（表にない種類は null）・`drawMarkIcon` |
    | E-L400 | `columnMarkView.js`: 印の列の染め・放つ矢印の上の印・列の上の「混乱！」の描画とその大きさ・位置の定数・状態は変えない | もとから: `columnMarkView.js` の先頭・各関数・定数 |
    | E-L401 | `topGaugeView.js`: 最上部のゲージの描画（HP ゲージ・HP の数字・敵の名前とレベル・激昂（敵が激昂しているあいだだけ）・TURN の区画・金貨・兵器の HP ゲージ）・値は呼ぶ側から受け取る・状態は変えず、ルール層・anim は実行時に import しない | もとから/書き足した: B30h・B30w と同じ（書き足し: `drawTopGauges` の「激昂」の条件）。先頭（「状態は変えず、値は呼ぶ側から受け取る。ルール層・anim は実行時に import しない」）。金貨が放つ演出の表示値なのは `boardView.js` の `topGaugeValues`（「金貨は放つ演出の表示値。玉が着くまで増えない」）、攻防の演出中の HP の表示値は T12（`battleShowView.js`） |
    | E-L402 | `actionGaugeView.js`: 行動のゲージの帯・「ACTION POINT」のラベル・強化の表示（値は呼ぶ側から受け取り文字にするだけ） | もとから: B30j と同じ。先頭（「状態は変えず、値は呼ぶ側から受け取る」） |
    | E-L403 | `boardView.js`: 盤面全体の描画の取りまとめ・各部品に `anim` の見た目の値を渡す・札の +◯ の問い合わせを渡す・3択の間は人数の表示を描かない・燃える段の差し替え・`unitPoints`・印の列・「混乱！」・兵器の値・怒りマークと `idle.markScale` | もとから: `boardView.js` の先頭・`drawBoard`（描く順・`columnYs`・`bonusOf`・`burn`・`idle`・`entrance`・`siegeArrival`・`rageMark`・`game.eliteStatus()`・`game.actionUpgradeStatus()`・`markCall`）・`troopExtras`・`siegeValues`・`topGaugeValues`（「兵器が落ちて現れる（`siegeArrival.js`）まで、兵器のゲージは出さない」）。書き足した（タスク11）: `drawBoard`（「戦闘の段へ、ルール層の敵の1体のポイント（`unitPoints: game.enemyUnitPoints()`）も渡す」）。「動いているカードを最後（手前）に描く」はタスク16 #47: 消す |
    | E-L431 | `eliteStyle.js`: 精鋭の見た目の色（体の青・上限や上振れのオレンジ）を1か所に持つ・何も import しない・`troopView.js`・`troopCountView.js`・`deckView.js` が使う | もとから: `eliteStyle.js` の先頭（「何も import しない」）・`ELITE_BODY_COLOR`（精鋭の兵の体）・`ELITE_ACCENT_COLOR`（人数の表示の数・「+◯」、山札の角の上限の %）。使う側は `troopView.js`・`troopCountView.js`・`deckView.js` の import（コード） |
    | E-L433 | `troopCountView.js`: 人数の表示の描画（枠・スートの絵・人数の文字）・数は人数 + 上振れで、上振れが 0 より大きい役割は数を `ELITE_ACCENT_COLOR`・右下に小さな「+◯」を同じ色で添える・枠の幅は `layout.js` の `TROOP_COUNTER_W` | もとから: B30y・B30z と同じ（`troopCountView.js` の先頭・`drawTroopCounter` の `counts`・`extras`）。枠の幅は要件4（消すだけ） |
    | E-L439 | `handView.js`: 手札の枠の描画（見出し・空き枠・カード（札の +◯）・選択と入れられる枠の目印・着いていないカードを隠す・枠の矩形は枠の数で `slotsFor` から引き奥の枠から順に描く） | もとから: `handView.js` の先頭・`HandViewState`（`selectedSlot`・`holdSlots`・`hiddenIds`・`bonusOf`）・`drawHand`（「枠は手札の枠の数（hand.length）から配置の slotsFor で引き、奥…から手前の順に描く」） |
    | E-L440 | `handLayout.js`: 手札の場所と枠の数から各枠の矩形を求める（1枠は場所そのまま・2枠以上は `HAND_COMPACT_SCALE` で縮めて斜めに重ねる）・何も import しない純粋関数 | もとから: `handLayout.js` の先頭（「何も import しない純粋関数」）・`HAND_COMPACT_SCALE`・`handSlotRects` |

    **発注者に確かめる箇所**

    なし（B25c の括弧は、括弧の中をタスク16 #22 で消す・「前の書き出しの値」は経緯として消すと採決済み）。

    **要件4（消すだけ）**: B30h「激昂」の文字は小数第1位まで（`battleText.js:166` の `rageLabelText`。1つの関数の中の書式で、ファイルをまたぐ決まりではない）・B30h「押せる範囲は区画より広い」（`layout.js` の `turnHit`）・B30l「行は帯のすぐ下から」・B30y「枠の幅 278・`turnHit` の下の部分に重なる」・B30ac「押せる範囲は…高さ 80 を保つ」・B30j のラベルの位置と `ACTION_STATUS_GAP`・E-L378 の `spriteScaledRect` を城の絵の矩形に使うこと（`layout.js`）。

    *   **diff 監査の指摘による修正**: ① B25c の括弧は採否が決まっている（括弧の中はタスク16 #22・「前の書き出しの値」は振り分けの表の B25c で経緯として消す）ので、表の B25c の行の「…は下の確かめる箇所へ」をその形に書き換え、「発注者に確かめる箇所」を「なし」にし、5章の「B25c の括弧…は要件3に1件挙げた」を直した。② B30h の「激昂の文字は小数第1位まで」は1つの関数の中の書式なので「次の作業で移す」から「要件4（消すだけ）」に移し、`battleText.js:166` を添えた（表の B30h の行・要件4の欄・5章の「タスク29へ」を合わせた）。③ B30y の「人数の表示は押せない部品」は入力の決まりで、今は要件4のファイル `layout.js:355` にしか無かったので、`troopCountView.js` の `drawTroopCounter` の JSDoc に元の文（`git show d5dd8cc:PROJECT_ARCHITECTURE.md` L59）の言い方のまま「人数の表示は押せない部品。」を1行書き足した（コメントの行の追加だけ・空行なし。表の B30y の行と5章を「書き足した（このタスク）」に直した）。`git diff --numstat -- js/`: `topGaugeView.js` 1/0・`troopCountView.js` 1/0。`node --input-type=module --check < js/view/troopCountView.js` は成功。
    *   **2回目の修正**: 要件4（消すだけ）の B30y から「・人数の表示は押せない部品」を消した（`drawTroopCounter` に書き足したので消すだけではない。表の B30y の行と合わせた）。
    *   **3回目の修正**: 「コメントにない行は1か所」を「2か所」にして `troopCountView.js` の `drawTroopCounter` の「人数の表示は押せない部品。」を並べ、5章の「書き足した1か所」を「書き足した2か所（`topGaugeView.js` の `drawTopGauges`・`troopCountView.js` の `drawTroopCounter`）」に直した（実差分に合わせた）。
    *   **4回目の修正**: `git diff --numstat` の項目のハンクの位置に `troopCountView.js` L36（`drawTroopCounter` の JSDoc の中）を足し、構文チェックの対象に `troopCountView.js` を並べた（2ファイルとも実行し成功）。欄と5章を読み直し、ほかに1か所のときの記載は残っていない。

    **開発資料の更新予定**: 影響なし（このタスクの変更は `topGaugeView.js`・`troopCountView.js` のコメント各1行だけ）。

### タスク26: 突き合わせ（描画の戦闘の段・画面と文字）
*   **作業内容** :
    *   `git show d5dd8cc:PROJECT_ARCHITECTURE.md` の L15・L54・L59・L60・L94・L103・L190・L219・L220・L225・L227・L228・L254・L383・L387・L388・L390・L393・L405〜L423・L426〜L430・L432・L434〜L438 を読み直し、振り分けの表で `T12`・`T13` がある「ソースへ移す」の行（T12: A8・B25e・B30f・B30g・B30i・B30o・B30s・B30t・B30v の描く順・B30x・B31a の色・B31b・B31d・B31f・B31g の `drawRageMark`・C34f・D5h の `troopBakes.js`・D8h・D10l の `figureScale.js`・D10p の `battleShowView.js`・D11b の `defeatLayout.js`・`drawDefeat`・E7 の例外の理由・E-L383・E-L387・E-L388・E-L390・E-L393・E-L420・E-L422・E-L423・E-L426〜E-L430・E-L432・E-L434・E-L435。T13: C30c の `scoreText.js`・C41c の `upgradeText.js`・D4d の `resultText.js`・D5c・D5g の `debugLayout.js`・D5i の `debugText.js`・D11b の `scoreText.js`・D11c の `upgradeChoiceView.js`・D11f・E-L405〜E-L419・E-L421・E-L436〜E-L438）の一つずつについて、今の `js/view/` の `campSlots.js`・`figureScale.js`・`bodyPoints.js`・`bodyHp.js`・`hitMarkView.js`・`battleStageView.js`・`shieldCountView.js`・`siegeView.js`・`defeatLayout.js`・`enemyView.js`・`rageMarkView.js`・`troopBakes.js`・`troopView.js`（先頭・`TROOP_LOOKS`・`createTroopBakes`・`bakeSizes`・`drawTroop`・`drawTroopSwarm`）・`battleShowView.js`・`enemyPortrait.js`・`battleFxView.js`・`troopCountView.js`（`drawTroopCounter`）、`scoreText.js`・`upgradeText.js`・`resultText.js`・`debugLayout.js`・`debugText.js`・`debugModeView.js`・`titleText.js`・`titleView.js`・`menuLayout.js`・`menuText.js`・`creditText.js`・`howToText.js`・`howToRichText.js`・`howToArt.js`・`howToView.js`・`resultView.js`・`resultLayout.js`・`upgradeChoiceLayout.js`・`upgradeChoiceView.js` を開いて確かめた（前のタスク12・13の欄の記載を写さず、元の文の事実ごとに今のコメントの行を見た）。呼び側・守る側として `config.js`（`UPGRADE_TEXTS` の手順の行）・`enemyFigures.js` を開き、`campSlots.js`・`figureScale.js`・`bodyPoints.js`・`CanvasCache` の呼び手・使い手は `grep` で確かめた。`layout.js`・`battleText.js`・`enemyFigures.js` など要件4のファイルのコメントは「もとから」に数えていない。
    *   **コメントにない行は見つからなかった（書き足し 0 か所）。** ただし E-L417 の `drawPortraitsPiece`・`drawLostPiece` から `drawEnemyPortrait` を呼ぶこと、E-L420・E-L438 の `NEXT_ENEMY_HORDE` を渡すこと、E-L434 の `battleShowView.js` が姿勢を渡すことは、コードにだけあり、コードを読めば分かることとして書き足していない（判断）。`.js` は1行も変えていない（`git diff --numstat -- js/` は空）ので、構文チェックは行っていない。
    *   「タスク16で消すと採った」もの（B30o の「ない」の記述＝#51、B30s の「同じ番号で必ず同じ位置」の列挙＝#52、E-L434 の兵器の石の扱い＝#50）は書いていない・「ある」とも数えていない。値（位置・大きさ・フォント・色の値・行の数・高さ・`UPGRADE_COLS` の今の値・`CHANCE_ACCENT_FROM` の値（9））・予定（「試遊で決め直す値」）・要件4の範囲は書いていない・「ある」とも数えていない。

    | 振り分けの表の行 | 資料の今の文の要約 | 今ある所（`ファイル` の `関数`／`型`／先頭） |
    | --- | --- | --- |
    | A8（L15） | 兵の群れ（兵・ゴブリン・オーガ・シールド・炎。自軍の3種は `:auto`・`:elite` も）とシールドマークを焼き付けで描く・盤面のシーンが作り・手放す | もとから: `troopBakes.js` の `TroopBakeSet`（「盤面のシーンが `init` で作り `destroy` で手放す」）、`troopView.js` の `createTroopBakes`（見た目ごと・大きさごと・`:wounded`・`:auto`・`:elite`・子の絵）・`bakeSizes`（シールドは並べ先の大きさごと）・`enemyView.js` の `drawShieldMark`（`drawTroop` の `'shield'`）。敵の名前の列挙は書かない |
    | B25e（L54） | 石は絵にせず、コードの灰色の丸で描く | もとから: `siegeView.js` の `drawSiegeShot`（「灰色の丸＋黒い縁」） |
    | B30f（L59） | 群れは味方の兵と同じ番号から決まる R2 列（`campSlot`・帯の行は `bandSlot`・乱数なし）・番号の大きい方から消えて残りの位置は動かない・足元の y の順に描く | もとから: `campSlots.js` の先頭・`campSlot`（「何番目かだけで決まり、ほかの兵が消えても変わらない」）・`bandSlot`、`enemyView.js` の `drawHorde`（足元の y の小さい順・「並びの番号の大きい体が前（次に当たる体）」L25＝番号の大きい方から消える）、`troopView.js` の `drawTroopSwarm`（order の順＝奥から手前）。味方の兵と同じ式は要件4（次の作業で移す。E-L382・タスク29） |
    | B30g（L59） | 戦闘の段の描く順（背景 → 奥の兵 → 城 → 敵の絵（段取りの間は群れ・シールドマークも）→ 攻城兵器 → 絵の手前の子 → 手前の兵 → 怒りマーク → 予告と数え下ろし）・兵は段の中で切り抜く・足元の y の順・シールド・炎は手前 | もとから: `battleStageView.js` の先頭・`drawBattleStage`・`drawTroopLayer`（段の中で切り抜く・境目 `groundY`）、`enemyView.js` の `drawEnemyFigure`、`troopView.js` の `drawTroopSwarm`・`OVER_FIGURE_KINDS` |
    | B30i（L59） | 最上部のゲージ・人数の表示は戦闘の段の中のほかの表示より手前で、揺れでは揺らさない | もとから: `battleShowView.js` の `drawBattleShow`（最上部のゲージは戦闘の段の中のほかの表示より手前に・敵を倒したときの案内の暗幕の下に描き、人数の表示とともに揺れ（`look.stage.shakeX`・`shakeY`）では揺らさない） |
    | B30o（L59） | 戦闘の段にフェーズ・城の HP・敵の名前と HP の枠・予告の枠・数え下ろしの枠はない | タスク16 #51: 消す |
    | B30s（L59） | 番号が偶数なら上の帯・奇数なら下の帯（`bandSlot`。番号だけで決まり、数によらない）・待つ子・待っていた子・生まれて跳ぶ子・亡者が歩く先は同じ番号で必ず同じ位置 | もとから: `campSlots.js` の `bandSlot`（「番号 i は帯 `bands[i % bands.length]` の `Math.floor(i / bands.length)` 番目…番号だけで決まり数によらない」）、`enemyView.js` の `drawMinions`（`minionSlots`:「番号だけで決まり、子の数によらない」）。「同じ番号で必ず同じ位置」の列挙はタスク16 #52: 消す。偶数・奇数で上の帯・下の帯に分かれる件は要件4（消すだけ） |
    | B30t（L59） | 下の帯の子は親の絵の手前・上の帯の子は奥・段取りの間は群れ（奥）→ 奥の子 → 絵 → 手前の子 → 群れ（手前）→ シールドマークの順・攻防の演出中は層 `'minionFront'` を `battleStageView.js` が攻城兵器の後に描く | もとから: `enemyView.js` の `drawEnemyFigure`・`drawMinions`（`front`:「偽: 絵の奥の子（上の帯）、真: 絵の手前の子（下の帯）」）、`troopView.js` の先頭・`drawTroopSwarm`（`minionFront`・`hordeFront` → 層 `'minionFront'`）、`battleStageView.js` の先頭・`drawBattleStage`（攻城兵器の後）。`isMinionInFront` の使い方はもとから `troopView.js` の `drawTroopSwarm`（L348）。決まりそのもの（`minionPlaces.js`）は要件4（消すだけ） |
    | B30v（L59。描く順） | 兵器の絵は敵の絵の後・手前の兵の前に描く（兵器がなければ出さない） | もとから: `battleStageView.js` の先頭・`drawBattleStage`、`siegeView.js` の `drawSiegeEngine`（`siege` が null なら何もしない）。現れる動きは T8 |
    | B30x（L59） | ゴーレムの体の前のシールドの印（溜めの量。上限で止める）とその左の数字（縁取り・いつも出す・0 なら出さない） | もとから: `shieldCountView.js` の先頭・`drawShieldCount`（右揃え・縦は中央・0 以下は描かない・縁取り・文字は `battleText.js` の `stockCountText`）、`enemyView.js` の `drawEnemyFigure`（絵に `shieldMax` があればその数まで・`shieldCount` を持つ絵にはそのターンの防御の量の数字も）、`battleShowView.js` の先頭（「溜めを持つ敵のシールドの残りの数の数字」。`drawBattleShow` の JSDoc には無く、置き場は先頭だけ）。印の上限の値・数字の位置は要件4（消すだけ） |
    | B31a（L60。色） | 激昂は赤・猪の親子の怒りの局面はオレンジ・敵の左上 | もとから: `rageMarkView.js` の先頭（「敵の左上に出す漫符。激昂は赤・怒りの局面はオレンジ」）・`RageMarkKind`・`RAGE_MARK_COLORS`。出す条件・重なれば赤だけは T14（`rageMarkPick.js`） |
    | B31b（L60） | 形（Canvas のパス・4つの象限の「く」の字の折れ線・暗い縁取り） | もとから: `rageMarkView.js` の `RAGE_MARK_SHAPE`・`QUADRANTS`・`drawRageMarkShape`（縁取り → 芯の順・中心を軸に `pulse` 倍）・`RAGE_MARK_OUTLINE_COLOR`（暗い色） |
    | B31d（L60） | 付ける体は識別子でなく表の有無と HP（`rageMarkBodyOf`）・絵は縮んだ絵の矩形の左上・群れは群れの体が入る範囲の左上 | もとから: `rageMarkView.js` の `rageMarkBodyOf`（「識別子では分岐しない」）・`drawRageMark`（「絵の体の位置は縮んだ体の左上」）、`figureScale.js` の `scaledTopLeft`。群れの左上・うり坊だけの猪の親子は帯の範囲の左上は要件4（消すだけ。守る側 `layout.js` の `rageMarkCenter`） |
    | B31f（L60） | 描く順は手前の兵の後・予告の札の前 | もとから: `battleStageView.js` の先頭・`drawBattleStage` |
    | B31g（L60。`drawRageMark`） | 段取りの間は入りの見た目に従う（見えなければ描かず・横のずれは絵と同じ）・攻防の演出の間は絵の体は絵の動きと一緒に・群れの体は演出の HP が 0 以下で消える | もとから: `rageMarkView.js` の `drawRageMark`。`init` で1回だけ選ぶ側は T14 |
    | C34f（L103） | 群れの体と絵の体の HP を `hordeHpOf`・`figureHpOf` で読む・段取りの間は群れが奥・親の絵が手前・子が 0 なら群れなし・親が 0 なら絵なし | もとから: `bodyHp.js` の先頭・`hordeHpOf`・`figureHpOf`、`enemyView.js` の `drawEnemyFigure`（群れ → 奥の子 → 絵 → …・絵は絵の体の HP が 0 より大きいときだけ）、`bodyPoints.js` の `splitPoints`・`bodyCount`（0 以下は空・0） |
    | D5h（L220。`troopBakes.js`） | 「焼き付けで描く」は盤面ごとに「入れた」から・保存しない・攻防の演出中も同じ・入れると焼き付けで描く | もとから: `troopBakes.js` の `TroopBakeSet`（「`enabled` は盤面ごとに「入れた」から始まり、保存せず、攻防の演出中も同じ」）・`troopBakesEnabled`・`setTroopBakesEnabled`。`debugTab.js` は T15 |
    | D8h（L225） | 群れの敵は HP ÷ 1体のポイント（切り上げ）の体・割り切れなければ前の1体が傷ついた姿（傾いて暗い） | もとから: `bodyPoints.js` の先頭・`splitPoints`（端数の体を先頭）・`bodyCount`・`isWoundedBody`、`enemyView.js` の `drawHorde`（「傷ついた姿で描く」）、`troopView.js` の `drawWoundedFigure`（`WOUND_TILT`・`WOUND_SHADE`）・`drawTroop` の `wounded`（「傾いて暗い」） |
    | D10l（L227。`figureScale.js`） | スライムは HP の割合で縮み（シールドの並び・当たる位置・札の高さも合わせる） | もとから: `figureScale.js` の先頭・`bodyScale`・`scaledX`・`scaledShieldArea`・`scaledIntentY`。ほかは T10 |
    | D10p（L227。`battleShowView.js`） | 大きな一撃で戦闘の段の中の絵が揺れ、最上部のゲージ・人数の表示は揺れない・撃つ瞬間に光る・段が暗くなる・白い光・「-N」と粒・修理の粒 | もとから: `battleShowView.js` の先頭（「揺らして段の中で切り抜く戦闘の段…段の暗さと光」）・`drawBattleShow`（最上部のゲージ・人数の表示は揺れでは揺らさない）、`battleFxView.js` の先頭・`drawImpactFx`・`drawStageOverlay`（暗さ・撃つ瞬間の光）・`REPAIR_SPARK_COLOR`（修理の粒の色）。「HP が減らない当たりでは出ない」は演出側（T10） |
    | D11b（L228。`defeatLayout.js`・`drawDefeat`） | 倒した敵の案内（内訳の2列の格子・合計・出そろった後のタップの案内・`tally` の濃さに従う） | もとから: `defeatLayout.js` の先頭・`createDefeatLayout`・`DefeatLayout.itemSpot`、`battleShowView.js` の `drawDefeat`（`tally` が null なら内訳・合計・案内は描かない）。時計と出そろう前のタップは T8・T14 |
    | E7（L254） | `js/anim/` が `campSlots.js`・`figureScale.js`・`bodyPoints.js` を実行時に import する例外の理由 | もとから: `campSlots.js` の先頭（何も import せず、時間で進まない・`troopRoster.js`・`enemyAttacks.js` が実行時に import）、`figureScale.js` の先頭（何も import せず・時間で進まず `enemyBody.js`（anim）が使う）、`bodyPoints.js` の先頭（何も import しない、時間で進まない純粋関数（anim・scenes からも使う））。使い手は `grep` で確かめた（`campSlots.js` は `anim/troopRoster.js`・`enemyAttacks.js`、`bodyPoints.js` は `anim/enemyBody.js`・`enemyAttacks.js`・`scenes/BoardScene.js`） |
    | E-L383 | `campSlots.js`: 陣地・群れの矩形と何番目かから家の位置（乱数なしの R2 列・何も import しない純粋関数）・`bandSlot`・`layout.js`・anim の `troopRoster.js`・`enemyAttacks.js` が実行時に import して使う | もとから: `campSlots.js` の先頭・`campSlot`・`bandSlot` |
    | E-L387 | `bodyPoints.js`: 群れの体の割り振り（体の数・体ごとのポイント・傷ついた体か）・何も import しない・時間で進まない | もとから: `bodyPoints.js` の先頭・`splitPoints`・`bodyCount`・`isWoundedBody` |
    | E-L388 | `figureScale.js`: 絵の敵の体の大きさ（HP → 倍率・足元を軸に縮む）・当たる x・シールドの範囲（幅・高さは変えない）・予告の札の高さ（`intentFollowsBody` が偽なら下げない）・縮んだ絵の矩形の左上・何も import しない・`enemyBody.js`（anim）・`intentView.js` などが使う | もとから: `figureScale.js` の先頭・`ScaleFigure`（`intentFollowsBody`）・各関数 |
    | E-L390 | `shieldCountView.js`: 溜めた防御の量の数字（右揃え・縦は中央・0 以下は描かない・白の太字に濃い青の縁取り・文字は `stockCountText`）・段取りの間は `enemyView.js`・攻防の演出中は `battleShowView.js` が呼ぶ・状態は変えず、ルール層・anim は import しない | もとから: `shieldCountView.js` の先頭・`drawShieldCount`、`enemyView.js` の先頭・`drawEnemyFigure`（溜めの数字）、`battleShowView.js` の先頭・`drawBattleShow` |
    | E-L393 | `siegeView.js`: 兵器の絵（落ちて現れる・崩れて消える見た目つき・足元を軸に傾け・下げ・濃さ）と飛ぶ石（灰色の丸と黒い縁）・値は受け取るだけで状態は変えない | もとから: `siegeView.js` の先頭・`SiegeDrawValues.body`・`drawSiegeEngine`・`drawSiegeShot` |
    | E-L420 | `enemyPortrait.js`: 敵の絵を矩形に描く（群れの敵は体の絵を数体・絵の敵はその絵・両方を持つ敵は親の絵の前に子）・3択の画面の次の敵の絵と結果の画面が共有する | もとから: `enemyPortrait.js` の先頭・`BroodPortrait`・`BROOD_PORTRAIT`・`drawEnemyPortrait`（「3択の画面の次の敵の絵と結果の画面が共有する」）。`NEXT_ENEMY_HORDE` を渡すのは `upgradeChoiceView.js` の `drawNextEnemy` の本体で、コードにだけある（E-L438） |
    | E-L422 | `defeatLayout.js`: 倒したときの案内の配置（「倒した！」・内訳の2列の格子・合計・タップの案内）・純粋関数 | もとから: `defeatLayout.js` の先頭・`DefeatLayout`・`createDefeatLayout` |
    | E-L423 | `battleStageView.js`: 最上段の描画の取りまとめ・各部品に見た目の値（敵の絵の見た目・ための姿勢・待機の見た目・入りの見た目・`unitPoints`・兵器の値・怒りマーク）を渡す・兵は段の中で切り抜く・`minionFront`・`hordeFront` を層に渡す | もとから: `battleStageView.js` の先頭・`drawTroopLayer`・`drawBattleStage`（`state` の各項目） |
    | E-L426 | `enemyView.js`: 段取りの間の群れ・絵・子・シールドマーク・入りの見た目・攻防の演出中は絵だけを切り抜いて描く（群れ・シールドは名簿の1体として別に描かれる）・シールドは `drawTroop` の `'shield'`（焼き付けの対象）・待機の伸び縮み（足元を軸に・群れは1体ずつ・シールドマークは伸び縮みしない）・体の大きさの倍率 | もとから: `enemyView.js` の先頭・`drawHorde`・`drawMinions`・`applyFootPose`・`drawShieldMark`・`drawEnemyFigure`。焼き付けの対象は `troopView.js` の `createTroopBakes`・`bakeSizes` |
    | E-L427 | `bodyHp.js`: 群れの体（子）・絵の体（親）の HP を読む純粋関数（何も import しない） | もとから: `bodyHp.js` の先頭・`hordeHpOf`・`figureHpOf` |
    | E-L428 | `rageMarkView.js`: 怒りマークの描画と付ける体の選び・時刻を読まず状態は変えない・ルール層・anim は import しない・型 | もとから: `rageMarkView.js` の先頭・各型・各定数・`rageMarkBodyOf`・`drawRageMarkShape`・`drawRageMark` |
    | E-L429 | `troopBakes.js`: 入れ物（`CanvasCache` を呼ぶのはここだけ・`dispose()`）・`openTroopBakes`・`findTroopBake`・設定・いま使っている入れ物を1つだけ持つ・描き方の資源でゲームの状態ではなく保存しない・スプライト・兵の種類は知らない（`oz` は `CanvasCache` だけ） | もとから: `troopBakes.js` の先頭・`TroopBakeSet`・`current`・各関数。`CanvasCache` を使うのは `troopBakes.js` だけ（`grep` で確かめた）。2章側は T18 |
    | E-L430 | `troopView.js`: 兵1体の描画（見た目の表・焼き付けの一覧を作る `createTroopBakes`・描き分けは `drawTroop` の1か所）・名簿を奥から描く（`groundY` を境目・シールド・炎はいつも手前・`minionFront`・`hordeFront`・精鋭・自動兵士の印・傷ついた姿） | もとから: `troopView.js` の先頭・`TROOP_LOOKS`・`TroopLook`・`drawWoundedFigure`・`drawTintedFigure`・`createTroopBakes`・`drawTroop`・`drawTroopSwarm`・`OVER_FIGURE_KINDS`。子の焼き付けの大きさの値は要件4（消すだけ） |
    | E-L432 | `hitMarkView.js`: ヒットマークを見た目の値の位置・大きさ・濃さで描く | もとから: `hitMarkView.js` の先頭・`drawHitMarks` |
    | E-L434 | `battleShowView.js`: 攻防の演出中の最上段の描画の取りまとめ（戦闘の段・最上部のゲージ・人数の表示・敵の回復の量の浮き出し・ヒットマーク・倒した敵の案内・怒りマークの受け渡し・段の暗さと光・演出中の絵の左の数字・ための姿勢を渡す） | もとから: `battleShowView.js` の先頭・`drawBattleShow`（敵の HP に演出の HP の表示値を渡す・ヒットマークは兵の上・最上部の HP ゲージと数字は演出の HP の表示値）・`drawEnemyHealPop`・`drawDefeat`、`troopCountView.js` の `drawTroopCounter`（上振れ。T11）。「ための姿勢を渡す」は、`battleShowView.js` が渡すのはコードにだけある（L135 の `pose: look.pose`）。コメントでの置き場は `battleStageView.js` の `drawBattleStage` の `state.pose`（L48）・`enemyView.js` の `drawEnemyFigure` の `pose`（L112）。兵器の体が見える間だけ出すものはタスク16 #50: 消す |
    | E-L435 | `battleFxView.js`: 攻防のエフェクト（白い光・粒・「-N」・暗さ・撃つ瞬間の光）・状態は変えず、ルール層・anim は実行時に import しない | もとから: `battleFxView.js` の先頭・`drawImpactFx`・`drawStageOverlay` |
    | C30c（L94。`scoreText.js`） | 0 点の項目は内訳には入るが、見せるときに出さない | もとから: `scoreText.js` の `defeatScoreLines`（「0 点の項目は出さない」）。取った回数に数えない側は T7 |
    | C41c（L190。`upgradeText.js`） | `UPGRADE_TEXTS` に1行・`name`・`choice(value, preview)`・`taken(row)`・`row` の形・キーは `config.upgrades` と一致・前後の値は `preview` の値を並べるだけ | もとから: `config.js` の先頭の手順のブロック「強化の種類」（`UPGRADE_TEXTS` に1行・`row` の形・「キーは `upgrades` と一致させる」・「`preview` が返した値…を並べるだけにする」）、`upgradeText.js` の先頭（「値を並べるだけで前後の値の計算はしない」）・`UpgradeTextSpec`・`takenUpgradeLines`・`upgradeTextOf`（表にない識別子は Error）。同じ事実を2か所に書かないため `UPGRADE_TEXTS` には書かない |
    | D4d（L219。`resultText.js`） | 結果の画面のベストの欄は「デバッグでは記録しません」 | もとから: `resultText.js` の `ResultModel.bests`（「デバッグでは null（欄には「デバッグでは記録しません」の1行が出る）」）・`RESULT_TEXT`。ほかは T15 |
    | D5c（L220。`debugLayout.js`・`debugText.js`） | 先の並びの一覧（行の形・先頭の印「▶」・袋の位置・敵の見出し以降はその分下がる） | もとから: `debugLayout.js` の `DebugLayout`（`lineupLabel`・`lineupRows`・「`LINEUP_ROWS` 行・行の間は空けない…敵の見出し以降はその分だけ下がる」）、`debugText.js` の `lineupRowText`（今のステージの行は先頭に印「▶」・ほかは全角の空白・★の行は末尾に袋の位置）。行の数・高さ・下がる量は値。「試遊で決め直す値」は予定（経緯）として消す |
    | D5g（L220。`debugLayout.js`） | 強化の「取る」の並び（1列・`UPGRADE_COLS`） | もとから: `debugLayout.js` の `UPGRADE_COLS`（「1 なら 1段に1つ。…2列では縮みすぎるため」）・`DebugLayout`（`upgradeAddButtons`・「1段に `UPGRADE_COLS` 個ずつ」）。ほかは T7・T15・T3 |
    | D5i（L220。`debugText.js`） | ルールの値の項目名の横に効く時期・時期の文字・百分率 | もとから: `debugText.js` の先頭・`RULE_ITEM_TEXT`・`RULE_TIMING_TEXT`（識別子 → 文字の12項目）・`ruleItemText`（「項目名（時期）」）・`percentText`・`wholePercentText`。ほかは T15・T7 |
    | D11b（L228。`scoreText.js`） | 内訳は取れた項目だけ・合計「+975　SCORE 3,250」 | もとから: `scoreText.js` の `defeatScoreLines`（0 点の項目は出さない・項目の並びの順）・`defeatTotalText`（例「+975　SCORE 3,250」） |
    | D11c（L228。`upgradeChoiceView.js`） | 3択の画面の暗幕・次の敵の絵・名前と Lv・札 | もとから: `upgradeChoiceView.js` の先頭・`drawUpgradeChoice`・`drawNextEnemy`・`drawCard`、`upgradeText.js` の `nextEnemyText`（「最上部のゲージと同じ書き方」）。スライドの動きは T8・T14 |
    | D11f（L228。`resultLayout.js`・`resultView.js`・`resultText.js`） | 板・並び・見える範囲で切り抜く・位置のつまみ・ボタンは板の下に固定 | もとから: `resultLayout.js` の先頭・`ResultLayout`（`viewport`:「ここで切り抜く」・`buttons`:「板の下に固定する」・`scrollBar`）・`placeResultPieces`・`scrollThumb`・`resultHitTest`、`resultView.js` の先頭・`drawResultScreen`（見える範囲で切り抜く・位置の表示）・`drawResultButton`。板の高さは値。ほかは T14・T15 |
    | E-L405 | `titleText.js`: タイトルの文字・「再開」の下の場所の文字（3択の段階は「STAGE N・強化を選ぶ」） | もとから: `titleText.js` の先頭・`resumePlaceText` |
    | E-L406 | `titleView.js`: タイトル画面の描画（中断データがないときは null・配置の `resumeButton` があるときだけ「再開」を描く・状態は変えない） | もとから: `titleView.js` の先頭・`drawTitle`（`resumePlace`） |
    | E-L407 | `debugModeView.js`: 右下の「DEBUG」「MODE」の描画・出すかどうかは呼ぶ側（`debugModeLayer.js`）が決める・状態は変えない・何も import しない | もとから: `debugModeView.js` の先頭。「試遊で決め直す値」は予定（経緯）として消す |
    | E-L408 | `debugText.js`: DEBUG タブの文字を凍結した定数で持ち、文字にする関数・何も import しない・敵の名前は `config.js` の `name` | もとから: `debugText.js` の先頭・`DEBUG_TEXT`・各表（`RULE_GROUP_TEXT`・`INTENT_CHOICE_TEXT` ほか）・各関数（`hpText`・`fpsText`・`stageStepText`・`intentChoiceText`・`ruleGroupText`・`upgradeAddText` ほか） |
    | E-L409 | `debugLayout.js`: DEBUG タブの領域・部品の配置（`enemyRows`・`ruleTop`・`lineupRows`・`battleTurn`・`bakeCheckbox`・`DEBUG_FPS_POSITION`・`debugRuleLayout`）・強化の段は敵の HP の下・FPS の上・import は `menuLayout.js` の `MENU_LAYOUT` だけ | もとから: `debugLayout.js` の先頭（「import は menuLayout.js の MENU_LAYOUT だけ」）・`DebugLayout`・`createDebugLayout`（`battleTurnY`:「次の行動の選択肢の下」）・`debugRuleLayout`・`DEBUG_FPS_POSITION`。「試遊で決め直す値」は予定（経緯）として消す。下がる段数・個数は値 |
    | E-L410 | `menuLayout.js`: メニューの窓の大きさ・部品の位置（`upgradeArea`・`upgradeLine` を含む）を凍結した定数で持つ・何も import しない | もとから: `menuLayout.js` の先頭・`MENU_LAYOUT`（型に `creditArea`・`upgradeArea`・`upgradeLine`） |
    | E-L411 | `menuText.js`: メニューの窓の文字・音量の百分率・演出の速さの選択肢の文字は `settingsStore.js` に置く | もとから: `menuText.js` の先頭・`MENU_TEXT`（「演出の速さの選択肢の文字は settingsStore.js の BATTLE_SPEEDS に置く」）・`volumePercentText` |
    | E-L412 | `creditText.js`: クレジットの行・発注者はここだけを書き換える・行を足せば窓に行が増える | もとから: `creditText.js` の先頭（「発注者はここだけを書き換える」）・`CREDIT_LINES`（「行を足せば窓の「クレジット」タブに行が増える」） |
    | E-L413 | `howToText.js`: 遊び方の文字・設定の値を変えたら文章も手で直す・印の書き方・ページの追加・削除・並べ替え・何も import しない | もとから: `howToText.js` の先頭（設定の値を変えたら手で直す・何も import しない）・`HOW_TO_ART_IDS`・`HOW_TO_ART_LABELS`・`HOW_TO_PAGES`（「印の書き方」・「ページの追加・削除・並べ替え」）・`HowToPage`・`HowToEnemyRow` |
    | E-L414 | `howToRichText.js`: 印の読み取り・幅に合わせた割り付け（句読点の後と `|` でだけ折り返す・行頭禁止・ぶら下げ・1行を超えるかたまりだけ1文字単位）・色の付いた行を描く・状態を持たず何も import しない | もとから: `howToRichText.js` の先頭・`wrapRichText`・`drawRichLines` |
    | E-L415 | `howToArt.js`: 遊び方の絵（識別子ごとに区画に対する割合で組み立てて描く）・描く口は `spriteView.js`・`cardView.js`・`troopView.js` の export だけ・焼き付けの資源には触れない（大きさが盤面と違うので直接描かれる）・止まった絵で状態は変えない | もとから: `howToArt.js` の先頭・各定数・`drawHowToArt`・`drawPlainTroop`（「大きさが盤面と違うので直接描かれる」） |
    | E-L416 | `howToView.js`: 遊び方の画面の組み立てと描画（本文は `howToRichText.js`・絵は `howToArt.js`・段落の間は半行・4ページ目の敵ごとの段・ボタンは押せないときは薄く・`TONE_COLORS` の絵柄の色は `SUIT_LOOKS`） | もとから: `howToView.js` の先頭・`TONE_COLORS`・`drawParagraphs`・`drawEnemyRows`・`drawButton` |
    | E-L417 | `resultView.js`: 結果の画面の描画（暗幕・板・見える範囲で切り抜いた中身・部品の種類ごとの描き方の表 `PIECE_DRAWERS`・敵の絵は `enemyPortrait.js`・つまみ・ボタンは押している間は明るい色）・状態は変えない | もとから: `resultView.js` の先頭・`PieceDrawer`・`PIECE_DRAWERS`・`drawResultScreen`・`BUTTON_FILL_PRESSED`（「押している間のボタンの塗りの色（明るい）」）、敵の絵は `enemyPortrait.js` の `drawEnemyPortrait`（「3択の画面の次の敵の絵と結果の画面が共有する」L40-41）。`resultView.js` の `drawPortraitsPiece`・`drawLostPiece` はコメントには書かず、`drawEnemyPortrait` を呼ぶのはコードだけ |
    | E-L418 | `resultText.js`: 結果の画面の文字の表・`resultModel`（ルールの値を文字にして並べるだけで計算しない） | もとから: `resultText.js` の先頭・`RESULT_TEXT`・`ResultModel`・`resultModel` |
    | E-L419 | `resultLayout.js`: 結果の画面の配置・部品の並べ方・当たり・つまみ・敵の絵の群れの大きさ・何も import しない純粋関数 | もとから: `resultLayout.js` の先頭・`ResultLayout`・`ResultPiece`・`createResultLayout`・`placeResultPieces`・`resultHitTest`・`scrollThumb`・`PORTRAIT_HORDE`・`LOST_HORDE` |
    | E-L421 | `scoreText.js`: 点の項目の文字の表（識別子は `config.scoreItems` と同じ）・点の数字の書き方・内訳の行と合計・計算も足し算もしない・何も import しない・表にない識別子は Error | もとから: `scoreText.js` の先頭・`SCORE_ITEM_TEXTS`・各関数（`@throws` に表にない識別子） |
    | E-L436 | `upgradeChoiceLayout.js`: 3択の画面の配置・タップの当たり・何も import しない | もとから: `upgradeChoiceLayout.js` の先頭・`createUpgradeChoiceLayout`・`upgradeChoiceHitTest` |
    | E-L437 | `upgradeText.js`: 強化の文字（`UPGRADE_TEXTS`・枠の名前の表・修理の文字・次の敵の文字・取った強化の行・「まだ強化を取っていません」）・前後の値は `preview` の値を並べるだけ・兵士の枠の6種は共通の作り方・精鋭の確率の金色の見出し・何も import しない | もとから: `upgradeText.js` の先頭・`UPGRADE_SLOT_TEXT`・`UPGRADE_NONE_TEXT`・`eliteChanceText`・`elitePowerText`・`CHANCE_ACCENT_FROM`・`ChoiceText.titleAccent`・`repairChoiceText`・`nextEnemyText`・`takenUpgradeLines`。分かれ目の値は値 |
    | E-L438 | `upgradeChoiceView.js`: 3択の画面の描画・`upgradeChoiceModel`（見出しの金色の部分 `titleAccent`）・次の敵の絵は `drawEnemyPortrait` に `NEXT_ENEMY_HORDE` を渡す・状態は変えず、ルール層・anim は型の参照だけ | もとから: `upgradeChoiceView.js` の先頭・`NEXT_ENEMY_HORDE`・`drawNextEnemy`・`UpgradeChoiceModel`・`drawCard`（`titleAccent`:「見出しの後ろに続く金色の文字」・`ACCENT_COLOR`）。「次の敵の絵は `drawEnemyPortrait` に `NEXT_ENEMY_HORDE` を渡す」はコードにだけある（`drawNextEnemy` の本体）。コメントでの置き場は `enemyPortrait.js` の `drawEnemyPortrait`（E-L420） |

    **発注者に確かめる箇所**

    なし（B30o・B30s の列挙・E-L434 の兵器の石の扱いはタスク16で消すと採決済み。コメントとコードの食い違いは見つからなかった）。

    **要件4（消すだけ）**: B30t の `isMinionInFront` の決まりそのもの（`minionPlaces.js`）・B30s の偶数・奇数で上の帯・下の帯・B30x の印の上限と数字の位置・B31d の群れの左上・うり坊だけの猪の親子の帯の範囲の左上（`layout.js` の `rageMarkCenter`）・E-L430 の子の焼き付けの大きさ。

    **要件4（次の作業で移す）**: B30f の味方の兵と同じ式（`layout.js`。E-L382・タスク29）。

    **値・経緯（消す）**: D5c の行の数・高さ・下がる量・E-L409 の下がる段数・個数は値（コードにある。`debugLayout.js`・要件4の外）。「試遊で決め直す値」は予定（経緯）として消す。

    *   **1回目の修正**: ① E-L417 の敵の絵の置き場を `enemyPortrait.js` の `drawEnemyPortrait`（L40-41）にし、`drawPortraitsPiece`・`drawLostPiece` はコードだけとした。② E-L438・E-L420 の「`NEXT_ENEMY_HORDE` を渡す」はコードにだけある（`drawNextEnemy` の本体）と書き分け、置き場を `drawEnemyPortrait` とした。③ B30x の括弧を `battleShowView.js` の先頭の文に合わせ、置き場を先頭だけにした。④ E-L434 に「ための姿勢を渡す」を足し、`drawBattleStage` の `state.pose`（L48）・`drawEnemyFigure` の `pose`（L112）を挙げた。⑤ B30f に `drawHorde` の「並びの番号の大きい体が前」（L25）を足した。⑥ 要件4の行から、D5c・E-L409 の値は「値（コードにある）」に、「試遊で決め直す値」は予定（経緯）として消すに分けた。⑦ B30f の味方の兵と同じ式を「次の作業で移す（E-L382・タスク29）」にした。⑧ B30t の `isMinionInFront` を、使い方（`drawTroopSwarm` L348）と決まりそのもの（要件4）に分け、要件4の行にも出した。`.js` は変えていない。
    *   **2回目の修正**: ① 「要件4（消すだけ）」の段落を消すだけの5件（B30t・B30s・B30x・B31d・E-L430）だけにし、B30f の味方の兵と同じ式は「要件4（次の作業で移す）」の段落へ、D5c・E-L409 の値と「試遊で決め直す値」は「値・経緯（消す）」の段落へ移した。② E-L434 の「ための姿勢を渡す」を、`battleShowView.js` が渡すのはコードにだけある（L135 の `pose: look.pose`）、コメントでの置き場は `drawBattleStage` の `state.pose`（L48）・`drawEnemyFigure` の `pose`（L112）と書き分けた（E-L438 の書き方に合わせた）。③ この欄のまとめと5章のタスク26の項目に、E-L417・E-L420・E-L438・E-L434 のコードにだけある事実は書き足していない（判断）の1文を足した。④ 値の並びの `CHANCE_ACCENT_FROM` を「`CHANCE_ACCENT_FROM` の値（9）」に直した（`upgradeText.js` L40）。⑤ 読み直しで、D5c・E-L407・E-L409 の行の「「試遊で決め直す値」は消すだけ」を、要件4（消すだけ）と紛れないよう「予定（経緯）として消す」に揃えた。`.js` は変えていない。
    *   **3回目の修正**: 冒頭の開いて確かめたファイルの一覧に、E-L434 の行で挙げている `troopCountView.js`（`drawTroopCounter`）を足した（L41 の `extras` に「上振れ」があることを開いて確かめた）。`.js` は変えていない。

    **開発資料の更新予定**: 影響なし（このタスクで `.js` は変えていない）。

### タスク27: 突き合わせ（シーンの盤面・攻防・3択・結果と補助）
*   **作業内容** :
    *   `git show d5dd8cc:PROJECT_ARCHITECTURE.md` の L59（B30k の部分）・L60・L72・L110・L168・L194・L196・L200・L207・L218・L220（D5l の部分）・L221・L224（D7d・D7e・D7g の部分）・L226・L227（D10a・D10e・D10m・D10n・D10q の部分）・L228・L238・L239・L441・L442・L443・L447・L455・L456・L457・L458・L461・L463・L466 を読み直し、振り分けの表で `T14` がある「ソースへ移す」の47行の一つずつについて、今の `js/scenes/` の `BoardScene.js`・`BattleShowScene.js`・`UpgradeChoiceScene.js`・`ResultScene.js`・`rageMarkPick.js`・`boardSelection.js`（先頭）・`boardFlow.js`・`soundCues.js`・`bgmCues.js`・`playRng.js`・`dateSeed.js` を全部開いて確かめた（前のタスク14の欄の記載を写さず、元の文の事実ごとに今のコメントの行を見た）。守る側・呼び側として `Game.js`（L58・L86〜L89・L125〜L128）・`soundConfig.js`（`BATTLE_BGM`・`BGM_TIMING`）・`battleCues.js`（L26）・`battleShowView.js`（L107）・`siegeArrival.js` の `look`・`releaseShow.js` の `view`・`bannerView.js`（`enemyTypeId`）・`layout.js`（L139）・`TitleScene.js`（L76）を開き、`Sound.playBgm`・`Sound.stopBgm`・`Sound.playSe`・`Sound.seVolume`・`Sound.bgmVolume` を触る所は `grep` で確かめた（`bgmCues.js`・`soundCues.js` のほかはコメントの中だけ）。`layout.js`・`battleText.js`・`enemyFigures.js` など要件4のファイルのコメントは「もとから」に数えていない。
    *   **コメントにない行は見つからなかった（書き足し 0 か所）。** `.js` は1行も変えていない（`git diff --numstat -- js/` は空）ので、構文チェックは行っていない。`BattleShowScene.js` の `init` の既存のコメント「群れの敵の配置は troopsFor で引く。」は、誤りではなく子を持つ敵・標準の敵の場合に触れていないだけ（`troopsFor` は群れの敵には専用の配置を返す。`layout.js:668-681` の `troopsByType`）なので、既存のコメントを変えずに下の「発注者に確かめる箇所」に「変えない」案を並べて挙げた。ただし E-L455 の `BATTLE_CUE_SE` の `strikeBlock`・`strikeCastle`・`siegeHit`・`siegeFire`、`HIT_CUE_TYPES` に `siegeHit` を含むこと、D6d の「敵によらない」、D7d の `drawBanner` の引数は、コードにだけあり、コードを読めば分かることとして書き足していない（判断）。
    *   「タスク16で採否が決まった」もの（C53b の「はじめる」の文＝#53 書いた（`TitleScene.js` の `startGame`。L76 で確かめた）、D5l＝#42 書いた（`debugControls.js`）、D10q の HP ゲージの表示値＝#62 書いた（`battleShowView.js` の `drawBattleShow` L107 で確かめた））は、このタスクの「もとから」には数えていない。値（約 1500ms・約 700ms・約 600ms・`autoTroopAppearMs`・`hitStaggerMs` など）・予定・要件4の範囲は書いていない・「ある」とも数えていない。
    *   **1回目の修正**: ① E-L442 の確かめる箇所を、「誤りではなく、子を持つ敵（`layout.js:744-751`）・標準の敵に触れていないだけ」に直し（`troopsFor` は群れの敵には専用の配置を返す＝`layout.js:668-681`。コメントはタスク14（c131b5b）で資料の文を写して足したもの）、案に「変えない」を並べた。4章の2つ目の箇条・5章・E-L442 の行も揃えた。② E-L441 に `main.js` の `createBoardMenu`（L112）・`createDebugMenu`（L121）（T15）を足した。③ D6d の「そのほかの効果音は盤面から鳴らす」の置き場を `BoardScene.js` の先頭（L4）・`onPointer`（L256）にし、「敵によらない」はコードの形から読んだと明記した。④ D7d の置き場を `bannerView.js` の `BannerValues`（L29-37）に直し、`drawBanner` の引数はコードにだけあるとした。⑤ D11f の「背面は描かれ続ける」の置き場を `oz/ENGINE_API.md:173` と `ResultScene` のクラスのコメントにした。⑥ 4章の2つ目の箇条と5章に、コードにだけある事実は書き足していない（判断）の1文を足した。`.js` は変えていない。

    | 振り分けの表の行 | 資料の今の文の要約 | 今ある所（`ファイル` の `関数`／`型`／先頭） |
    | --- | --- | --- |
    | B30k（L59） | 行動のゲージの帯は段取りの間も攻防の演出中も出し、戦闘の段（揺れ・暗さ・敵を倒したときの案内の暗幕を含む）より手前、準備終了の暗幕・結果の画面より奥に描き、揺れでは揺らさない | もとから: `BattleShowScene.js` の `draw`（行動のゲージのラベルを重ねる・揺らさない・戦闘の段より手前。演出の間も出す）、`BoardScene.js` の `draw`（`drawBoard` の後に合図（準備終了・BATTLE!…）を描く＝合図より奥）、`BoardScene.js`・`BattleShowScene.js` のクラスのコメント・`ResultScene.js` のクラスのコメント（結果の画面は盤面・攻防の演出のシーンの上に積む）。帯そのものを描く `drawBoard` は T11 |
    | B31a（L60。条件） | 激昂は赤・猪の親子の怒りの局面（`enemySituationOf(parts) === 'enraged'`）はオレンジ・敵の左上に1つだけ・重なれば赤だけ | もとから: `rageMarkPick.js` の先頭・`rageMarkPickOf`（激昂の間は赤で「怒りの局面と重なっても赤の1つだけ」・親と子を持つ敵の怒りの局面（親だけが残った状態）はオレンジ・どちらでもなければ null・付ける体が決まらなければ null）、`BoardScene.js` の `draw`・`BattleShowScene.js` の先頭（「敵の左上の怒りマーク」）。色の値・形は T12 |
    | B31g（L60。選ぶ側） | 攻防の演出の間は攻防の前の状態のまま（`BattleShowScene` が `init` で1回だけ選ぶので、最後のうり坊が倒れてもオレンジは出ず、次の段取りから出る）・段取りの間は毎回選ぶ | もとから: `BattleShowScene.js` の `init`（攻防の前の写し（種類・HP・親子の HP）から1回だけ選ぶ・最後のうり坊が倒れてもオレンジは出ない）・先頭・`rageMark` フィールド、`BoardScene.js` の `draw`（毎回 `rageMarkPickOf` で選ぶ・DEBUG で値を変えると次の描画からすぐ出る・消える）。入りと一緒に出る・絵の動きと一緒に動く・演出の HP が 0 で消えるは `rageMarkView.js` の `drawRageMark`（T12） |
    | C8c（L72） | 最上部と始まりの演出に出す TURN の番号は通しの `phase` ではなく `battleTurn`（総ターン数の `phases`・`introPhase` は通しの `phase`） | もとから: `Game.js` の `phase`（L125。通しの番号・「総ターン数」（`phases`）・`boardFlow.js` の `introPhase`）・`battleTurn`（L127。「画面の TURN の番号（最上部・始まりの演出）はこちら」）、`boardFlow.js` の `introPhase`（フェーズの始まりを出したフェーズの番号）・`update`（`game.phase` と比べる） |
    | C35g（L110。音） | 亡者を出す敵（`necromancer`）の攻撃の始まりの音は鳴らさない | もとから: `soundCues.js` の `ENEMY_ATTACK_SE`（「goblins・skeletons・slime など表にない敵は持たない（鳴らさない）」。`necromancer` が表にないことを `ENEMY_ATTACK_SE` の本体で確かめた）・`enemyAttackSeName`（表にない敵は null）。ほかは T10 |
    | C39e（L168。呼ぶ時） | 行動を使い切って動きが止まった後・準備終了の前に `'mark'` で `releaseMarked` を呼ぶ・自分で放つのと同じ本体 | もとから: `boardFlow.js` の `update`（5. 段取りが止まっていて印が残っていれば `'mark'`・準備終了の前。ルールの操作は呼ばない）、`BoardScene.js` の `update`（`'mark'` で `releaseMarked`）・`releaseMarked`（自分で放つのと同じ音・動き・放つ演出・空振りは何も見せない）・`showPlanningResult`（タップとひとりでに放つの共通）。ほかは T2 |
    | C42（L194） | 画面の操作の途中の状態（選択中の山札・手札の枠・束など）はルール層の状態に入れず、シーンが持つ | もとから: `boardSelection.js` の先頭（「選択中の山札・手札の枠・束など、画面の操作の途中の状態はルール層の状態に入れず、シーンが持つ」）、`BoardScene.js` の `selection` |
    | C44b（L196） | 始めの状態は `newPlayRng()` が `Math.random` から1回だけ作る（`js/` で `Math.random` を呼ぶのはここだけ）・敵の並びの種は `dateSeed.js` が端末の日付から作りゲームを作るときに外から渡す（乱数ではなく、プレイ用の乱数の呼ぶ順・回数には影響しない） | もとから: `playRng.js` の先頭・`newPlayRng`（`Math.random` は1回だけ・「js/ で Math.random を呼ぶ唯一の所」・呼ぶのは `main.js` の `createBoard` だけ）、`dateSeed.js` の先頭・`seedOfDate`・`todaySeed`（日付を読むのはこのファイルだけ）、`BoardScene.js` の `BoardOptions.rng`・`seed`（新しいゲームのときだけ渡される・ゲームへ渡す）、`Game.js` の constructor（L86〜L89。`rng` とは別で、並びの決定には乱数を呼ばない） |
    | C47c（L200。呼ぶ所） | 呼ぶのは負けの結果が出た1回（`BattleShowScene`。中断データを消すのと同じ所）で、戻り値を結果の画面へ渡す | もとから: `BattleShowScene.js` の先頭・`update`（演出が終わったとき1回だけ・負けの結果が出ていれば中断データを消してベストを記録し結果の画面を積む）・`BattleShowOptions.createResult`（記録したベスト（デバッグは null）を渡して積む）・`bests` フィールド。`recordBestScores` の側は T15 |
    | C53b（L207。T14 の分） | 負けの結果が画面に出たときも消す（`BattleShowScene.update`）・「はじめる」は確かめずに新しい盤面を作り、`BoardScene.init` の保存が上書きする | もとから: `BattleShowScene.js` の `update`（負けの結果が出ていれば中断データを消す）、`BoardScene.js` の `init`（新しいゲームの直後に保存する）。「はじめる」の文は タスク16 #53: 書いた（`TitleScene.js` の `startGame`）。ほかは T15 |
    | D3（L218。開ける条件） | TURN の区画（段取りの間のうち合図が出ておらず、スタート・ステージ・フェーズの始まりの待ちでないとき）から窓を積む | もとから: `boardFlow.js` の `canOpenMenu`（真になる間・偽になる間（スタートの待ち・ステージとフェーズの始まりの待ちと合図の間・準備終了・BATTLE!・3択の間））、`BoardScene.js` の `onPointer`（`canOpenMenu` が真で `turnHitTest` に当たれば窓を積む）・`BoardOptions.createMenu`。メニューの窓の中身・タブは T15 |
    | D5l（L220。`enterSwitchedEnemy`） | ステージの始まりは出さず戦闘の曲だけ（`enterSwitchedEnemy`） | もとから: `boardFlow.js` の `enterSwitchedEnemy`（ステージの始まりを出したことにして出さず・激昂の状態に合う戦闘の曲を流す・同じ曲ならエンジンが何もしない）。ほかは T7・T15（#42 書いた） |
    | D6b（L221。T14 の分） | 「再開」でも止める・結果の画面から「タイトルへ」で戻ると頭から・「もう一度」はスタートの音（BGM は負けた時点で止まっていて新しい盤面が自分で流す） | もとから: `bgmCues.js` の `playTitleBgm`（同じ曲が流れていれば何もしない）・`stopTitleBgm`（「再開」でも止める）、`ResultScene.js` の `onPointer`（「タイトルへ」でタイトルの曲が頭から・「もう一度」はスタートの音で新しい盤面が自分で曲を流す・BGM は負けた時点で止まっている）。ほかは T15 |
    | D6c（L221。戦闘の曲） | 最初の曲の時刻・ターンの始まりからの再開・TURN 2 以降の再開・3択の段階からの再開は待ち 0 で流さず約束も立てない・3択の後は次のステージの始まりと同時・どの敵でも同じ・ステージの始まりと同じ時刻に頭から・ステージの間はループ・激昂の曲へ激昂に入るターンの始まりでクロスフェード・次の敵で戻る・`playBattleBgm` と `matchBattleBgm` の使い分け | もとから: `boardFlow.js` の先頭・`stageWaitMs`・`resumeFrom`（再開の約束・3択の段階は待ち 0・曲の約束なし）・`update`（3. 戦闘の曲とステージの始まりを同時に・4. 再開の曲の約束があれば曲を鳴らし、なければ激昂の状態に合う曲へ合わせて）、`bgmCues.js` の `battleBgmName`・`playBattleBgm`（ステージの始まり・再開・敵の入れ替え。ステージの間はループで流れ続け、次の敵のステージの始まりでふだんの曲に戻る）・`matchBattleBgm`（ターンの始まり・DEBUG。別の曲ならクロスフェード）、`BattleShowScene.js` の `goToUpgradeChoice`（BGM は止まったまま）。`BATTLE_BGM`（「敵の種類によらず同じ」・`normal`・`enraged`）・`BGM_TIMING`（`startToStageMs`・`rageFadeMs`）は `soundConfig.js`（T15） |
    | D6d（L221） | 攻防の演出で HP が 0 になった瞬間に BGM を短いフェードアウトで止め、敵を倒した後の案内・負けの結果と同時に `win`・負けの音・そのほかの効果音は盤面から鳴らす・BGM・効果音の呼び出しは `bgmCues.js`・`soundCues.js` の中だけ | もとから: `BattleShowScene.js` の先頭・`stopBgmOnKnockout`・`update`、`bgmCues.js` の先頭（`Sound.playBgm`・`stopBgm`・`bgmVolume` を触るのはここだけ）・`stopBgmOnKnockout`、`soundCues.js` の先頭（`Sound.playSe`・`Sound.seVolume` を触るのはここだけ）・`DEFEAT_SE`（音の名前 `win`）・`OUTCOME_SE`・`outcomeSeName`。「そのほかの効果音は盤面から鳴らす」は `BoardScene.js` の先頭（L4「操作・連鎖のきっかけで効果音を鳴らし（soundCues.js）」）・`onPointer`（L256「操作が成り立ったときに効果音を鳴らす（soundCues.js）」）。「敵によらない」はコメントに無く、`outcomeSeName` が敵を引数に取らないコードの形から読んだ（コードにだけある事実で、書き足していない）。`grep` で `Sound.` を触る所がこの2ファイルだけであることを確かめた |
    | D7d（L224） | ステージの始まり（戦闘の曲も同時・終わるまでタップを無視・入る前の敵は描かない）→ フェーズの始まり（TURN のロゴ・戦闘のターンの番号・予告の文字・数え下ろし・タップを無視） | もとから: `boardFlow.js` の `update`（3・4）・`tap`・`isPending`・`entranceLook`（ステージの始まりを出す前の敵は描かない）、`bannerView.js` の `BannerValues`（L29-37。T11。始まりの演出に渡す値の `turn`・`stageNumber`・`enemyName`・`intent`・`countdown`）。`BoardScene.js` の `draw` が `drawBanner` へ渡す引数はコードにだけある（書き足していない）。見た目は T11、長さ・入りは T8 |
    | D7e（L224） | フェーズの始まり（TURN の表示と同時）に自動兵士が陣地の家へ現れる・現れるまで人数の表示は「ルール層の値 − 自動兵士の量」 | もとから: `BoardScene.js` の `update`（`'turn'` で自動兵士を陣地に現す。量は `autoTroopGains`）・`draw`（フェーズの始まりを出すまで自動兵士の量を引く）、`boardFlow.js` の `isTurnStartPending`（「自動兵士がまだ陣地に現れていないので人数の表示から引く量を渡す目印」）、`releaseShow.js` の `view` の `held` |
    | D7g（L224） | 再開した盤面（戦闘のターンが 2 以上：ステージの始まりを出さず・敵は初めから立つ・待ちの間は合図も曲もなく盤面もメニューも触れない・待ちの後に曲と TURN を同時に）・再開の `init` では保存も消去もしない・3択の段階なら `update` の頭ですぐ同じ候補の3択を積む（合図を出さない・メニューを開けない・タップを受けない） | もとから: `boardFlow.js` の `resumeFrom`・`isPending`・`tap`・`canOpenMenu`・`update`（4）、`BoardScene.js` の `init`（「戻すときは中断データの消去もしない」・保存はしない）・`update`（3択の段階なら3択の画面を積んで戻る）・`createUpgradeChoice`、`UpgradeChoiceScene.js` の `init`（候補は `game.upgradeOffer` から）、`suspendData.js` の `upgradeOffer`（3択の候補を保存する）。ほかは T7 |
    | D9a（L226） | 全部終わってから準備終了（効果音・暗くする）・出きった後のタップで BATTLE!（効果音）・消えた後に `resolveBattle`・使い切ってから準備終了までタップを無視し選択を外す・準備終了中のタップは BATTLE! を始めるだけ・BATTLE! の間のタップは何も起きない | もとから: `boardFlow.js` の `update`（1・6）・`tap`（準備終了が出きっていれば BATTLE! を始めて音を鳴らす・合図が出ている間は盤面を触らせない）、`BoardScene.js` の `update`（`'battle'` で `startBattle`）・`startBattle`（攻防の解決）・`onPointer`（行動を使い切っていれば選択を外して戻る） |
    | D9c（L226） | ひとりでに放つ印の段階（行動を使い切って動きが止まったとき・`canReleaseMarked()`・準備終了の前に `'mark'` が `releaseMarked` を呼ぶ・「混乱！」・空振り・玉と兵が全部着いてから準備終了・印のないターンは通らない） | もとから: `boardFlow.js` の先頭・`update`（5）、`BoardScene.js` の `update`（全部止まってから `flow.update`・「混乱！」が消えるまで準備終了を待つ）・`releaseMarked`（空振りは何も見せない・列の上に「混乱！」の時計）。印のないターンに通らないのは、`update`（5）が「ひとりでに放つ印が残っている」ときだけ `'mark'` を返す書き方で足りる（否定の文は書き足していない） |
    | D10a（L227。T14 の分） | 攻防の演出のシーンを `Engine.pushScene` で積む・待っていた兵の数を引き継ぐ（自動兵士の印も） | もとから: `BoardScene.js` の `startBattle`（待っている兵の数・自動兵士の印のある数・待っている精鋭を演出のシーンへ渡して積む）、`BattleShowScene.js` の `BattleShowOptions.waiting`・`waitingAuto`・`waitingElites`・`init`（時間割へ渡す）。家の番号・`form` の段は T9 |
    | D10e（L227。音） | 当たるたびに音 | もとから: `BattleShowScene.js` の `update`（その間に起きた攻防のきっかけの効果音を鳴らす）、`soundCues.js` の `battleCueSeName`・`battleCueSeRate`・`HIT_CUE_TYPES`・`BATTLE_CUE_SE`。ずれ・間隔・HP の表示値は T9 |
    | D10m（L227） | 敵ごとの攻撃の音を鳴らす時（撃つ瞬間・狼の群れは `enemyMarch` の始め・駆け寄る敵は駆け寄った後の打撃の始め・ブレスは炎が出始めるとき）・鳴らさないもの | もとから: `soundCues.js` の `ENEMY_ATTACK_SE`（表にない敵は鳴らさない・猪は突進・大突進だけ・ゴーレムは `tackle` だけ）・`battleCueSeName`（`'enemyAttackStart'` は `battleCues.js` のきっかけの種類と同じ文字列）、鳴らす時は `battleCues.js`（L26「狼の群れは `enemyMarch` の始め、駆け寄る敵は駆け寄った後の打撃の始め、ブレスは炎が出始めるとき」。T9） |
    | D10n（L227） | 攻防の演出中も背面の盤面は、演出の写しから燃える前の列と捨て札の枚数で見える | もとから: `BattleShowScene.js` の `boardLook`（背面の盤面のシーンが読む、札が燃える段の盤面の見た目）・先頭、`BoardScene.js` の `draw`（積んだ演出のシーンの `boardLook()` を `drawBoard` に渡す）。`boardView.js` は T11 |
    | D10q（L227） | 攻防の演出の途中のタップでは何も起きない（早送り・スキップはない）・最上部の HP ゲージと数字は演出の HP の表示値・終わったら `Engine.popScene` | もとから: `BattleShowScene.js` の先頭（「演出の途中のタップでは何もしない」）・`onPointer`（終わっていなければ何もしない・早送り・スキップはない）・`goToNextPhase`・`goToUpgradeChoice`（`Engine.popScene`）。HP の表示値の文は タスク16 #62: 書いた（`battleShowView.js` の `drawBattleShow` L107 で確かめた） |
    | D11a（L228） | 決着も撃破もなければ演出の終わりから少し間を置いて自動で次のフェーズへ | もとから: `BattleShowScene.js` の先頭・`update`（決着も敵の撃破もしていなければ間の後に次のフェーズへ進めて戻る）・`goToNextPhase` |
    | D11b（L228。T14 の分） | 出そろった後の「タップで次へ」・出そろう前のタップは何もしない・`DefeatTally` の時計は `BattleShowScene` が演出の後に進める | もとから: `BattleShowScene.js` の `update`（演出が終わった後だけ内訳の動きを `dt` × 倍率で進める）・`onPointer`（内訳が出そろった後だけ3択の画面へ）・`tally`・`init`。ほかは T8・T12・T13 |
    | D11c（L228。T14 の分） | 1タップで決まる・選んだ札の反応のあとに `chooseUpgrade`・速さの設定に合わせない一定の長さ・BGM は止まったまま・選ぶと次のステージへ進み保存・ステージの始まり → フェーズの始まり | もとから: `UpgradeChoiceScene.js` の先頭・クラスのコメント（強化3つ＋城を修理）・`update`（演出の速さの設定には合わせない）・`finish`（選ぶ操作を呼んで次のステージへ進んだら中断データを保存して外れる）・`onPointer`（入りきった後の `'down'` だけ）、`BattleShowScene.js` の `goToUpgradeChoice`（BGM は止まったまま）、`boardFlow.js` の `update`（3・4）。ほかは T8・T13 |
    | D11e（L228） | 決着したら演出の終わりに、負けの音と同じ1回に中断データを消し（倒したときは消さない）、ベストを記録し（デバッグでは記録しない）、結果の画面を積む | もとから: `BattleShowScene.js` の先頭・`update`（演出が終わったとき1回だけ・負けの結果が出ていれば中断データを消してベストを記録し（デバッグでは記録しない）結果の画面を積む）・`outcomeSePlayed`。「倒したときは消さない」は、消す条件を「負けの結果が出ていれば」だけと書いてある `update` で足りると読んだ（否定の文は書き足していない。タスク21の C53a と同じ扱い） |
    | D11f（L228。T14 の分） | 押して同じボタンの上で離したときだけ・「もう一度」と「タイトルへ」の行き先・中身のドラッグのスクロール・積まれている間も背面は描かれ続ける | もとから: `ResultScene.js` の先頭・`init`・`onPointer`・`draw`・クラスのコメント（盤面・攻防の演出のシーンの上に積む）。「積まれている間も背面は描かれ続ける」は、エンジンの決まり（`oz/ENGINE_API.md:173`「積むと、背面のシーンは update が止まり、draw は続く」）と `ResultScene` のクラスのコメント（盤面・攻防の演出のシーンの上に積む）から読める。ほかは T13・T15 |
    | D13c（L238。T14 の分） | ポインタ入力は `'down'` で受ける・結果の画面（ボタンは `'up'`・中身は `'down'`・`'move'`・`'up'` でスクロール・`resultHitTest`） | もとから: `BoardScene.js` の `onPointer`（押したとき（`'down'`）だけ処理する）、`ResultScene.js` の `onPointer`（`'down'` はボタンなら記録・見える範囲ならスクロールを始める・`'move'`・`'up'`・`resultHitTest`）。ほかは T15 |
    | D13e（L238） | 盤面のタップの処理の順（`'down'` → TURN の区画 → 札が動いている間の無視 → `flow.tap(game)` → 行動を使い切っていれば選択を外す → 盤面の操作） | もとから: `BoardScene.js` の `onPointer`（`canOpenMenu` かつ `turnHitTest` → 札の動き・山札のめくれ・玉に変わる前の札の無視 → `BoardFlow.tap`（false なら選択を外して戻る）→ 行動を使い切っていれば選択を外して戻る → 当たった場所に応じた操作） |
    | D13f（L238） | タップを無視する間の一覧（スタートの待ち・ステージとフェーズの始まり（`BattleShowScene` が外れてからそれらが始まるまでを含む）・札の動き・列の詰め直し・山札のめくれ・玉に変わる前の札・使い切ってから準備終了が出きるまで（行動が残っていれば、玉と兵の動きの間は無視しない）・BATTLE! の間）・準備終了が出ているときのタップは BATTLE! を始める | もとから: `BoardScene.js` の `onPointer`（札の動き・山札のめくれ・玉に変わる前の札が残っている間は無視・行動が残っていれば、玉と兵の動きの間は無視しない・行動を使い切っていれば選択を外して戻る）、`boardFlow.js` の `tap`（準備終了が出きっていれば BATTLE! を始めて音を鳴らす・合図が出ている間・始まりの待ちの間・3択の間）・`isPending`（`BattleShowScene` が外れた直後のフレームでは入力が先に届くことがあるため） |
    | D13h（L239） | 盤面の時計はエンジンの `dt` をそのまま足す（倍率なし）・攻防の演出のシーンは `battleSpeedRate()` を攻防の始めに1回読んで `dt` に掛ける（結果は変わらない） | もとから: `BoardScene.js` の `update`（「dt はエンジンが渡した値をそのまま足し、倍率は掛けない」）、`BattleShowScene.js` の `init`（倍率を1回読む）・`speedRate`・`update`（`dt` に倍率を掛けた時間を足す・攻防の結果は変わらない） |
    | D13j（L239） | 時計を進めた直後にきっかけを見て効果音を鳴らす（`draw` では鳴らさない）・BGM はシーンの `update`・入力・`init`（タイトル）で行い `draw` では行わない | もとから: `BoardScene.js` の `update`（進めた直後に連鎖の効果音を鳴らす）、`BattleShowScene.js` の `update`（その間に起きた攻防のきっかけの効果音を鳴らす）、`soundCues.js` の先頭（連鎖・攻防のきっかけの音は `draw` では鳴らさない）、`bgmCues.js` の先頭（BGM を流す・止めるのはシーンの `update`・入力・`init`（タイトル）で行い、`draw` では行わない）。`draw` に `Sound` を呼ぶ所が無いことを `grep` で確かめた（`Sound.` を触るのは `bgmCues.js`・`soundCues.js` だけ） |
    | D13k（L239） | 盤面の段階の管理がスタートの後の待ち時間と合図の時計を `update` の `dt` で数える | もとから: `boardFlow.js` の `update` の `@param dt`（「スタートの後の待ち時間と合図の時計は、この dt で数える」）・`stageWaitMs` |
    | E-L441 | `BoardScene.js`: 焼き付けの作る・手放す・`rules`・`rng`・`seed`・`suspend`・`createMenu`・`createResult`・配置へ渡す値・放つ演出の配置へ渡す識別子・時計・連鎖の音・段階の管理・`'mark'`・「混乱！」・`SiegeArrival`・怒りマーク・3択・`landAuto`・待機の体の数・`eliteBoost()`・`enemyTypeId` | もとから: 先頭・`BoardOptions`（`rules`・`rng`・`seed`・`suspend`・`createResult`・`createMenu`）・`init`（`restoreGame`・`saveSuspend`・`resumeFrom`・配置へ渡す基本の行動回数と `per`・手札の枠の数は渡さない・焼き付けを作る）・`destroy`・`update`（時計・連鎖の音・`EnemyIdle` へ渡す体の数・`SiegeArrival`・`'turn'`・`'mark'`・3択の段階）・`releaseMarked`・`showPlanningResult`（放つ演出の配置へ渡すゲージの識別子）・`createUpgradeChoice`・`startBattle`・`onPointer`・`draw`（`boardLook`・自動兵士の量・`siegeArrival.look`・怒りマーク・合図・DEBUG MODE）。`releaseShow.view` の `elites`（`game.eliteBoost()`）は `releaseShow.js` の `view`、`enemyTypeId` は `bannerView.js` の `enemyTypeId`（L34）、`createBoard` の `rng`・`seed` を渡す側は `main.js`（T15）、`BoardMenuTarget` の型は `boardDebug.js`（T15）。盤面のメニューのタブ（設定・強化・クレジット・デバッグでは DEBUG も）は `main.js` の `createBoardMenu`（L112）・`createDebugMenu`（L121）（T15） |
    | E-L442 | `BattleShowScene.js`: 攻防の演出のシーン（`waiting`・敵を倒した後のタップ・`DefeatTally`・`goToNextPhase`・負けの結果・ラベル・BGM・効果音・倍率・`troopsFor`・`ENEMY_HIT_RATE`・`waitingAuto`・`waitingElites`・`goToUpgradeChoice`・怒りマーク） | もとから: 先頭・`BattleShowOptions`・`init`・`boardLook`・`stopBgmOnKnockout`・`goToNextPhase`・`goToUpgradeChoice`・`update`・`onPointer`（決着のタップでタイトルへ行く道はない）・`draw`（ラベルは戦闘の段がラベルの範囲を描き直すため演出の間はこちらが見える・怒りマークを `drawBattleShow` へ渡す）。きっかけの音に渡す敵の種類・行動の中の種類は `soundCues.js` の `playBattleCueSe` の `@param`、当たりの音の高さは `battleCueSeRate`（`ENEMY_HIT_RATE`）。「群れの敵の配置は `troopsFor` で引く」は `init` の説明にあり、誤りではない（`troopsFor` は群れの敵には専用の配置を返す。`layout.js:668-681` の `troopsByType`）が、子を持つ敵（子の陣地を足した配置。`layout.js:744-751`）・標準の敵（`troops`）の場合に触れていない（下の「発注者に確かめる箇所」） |
    | E-L443 | `rageMarkPick.js`: `rageMarkPickOf` → `{ kind, body }` または null・激昂は赤・猪の親子の怒りの局面はオレンジ・倒れていれば null・乱数を呼ばず状態を変えない・`enemySituationOf` と `rageMarkBodyOf` だけを import | もとから: 先頭（import するのはその2つだけ・状態を持たず乱数を呼ばず状態を変えない）・`rageMarkPickOf`（返す形・色・体が決まらなければ null）。`import` 文で確かめた |
    | E-L447 | `UpgradeChoiceScene.js`: 時計を進め・入りきった後の1タップ（`'down'` のみ）・`chooseUpgrade`・次のステージへ進んだときだけ保存・`Engine.popScene`・ゲームの状態は選ぶ操作でだけ変わる | もとから: 先頭（「ゲームの状態は選ぶ操作でしか変えない」）・`update`・`finish`（`result.nextPhase !== null` のときだけ `saveSuspend`・1回だけ）・`onPointer`（`'down'` だけ・入りきった後）・`draw`（状態は変えない） |
    | E-L455 | `soundCues.js`: 段取り・連鎖・準備終了・BATTLE!・攻防のきっかけ・決着の効果音・`chainSeRate`・`start`・`ENEMY_ATTACK_SE`・`DEFEAT_SE`・`setSeVolume`・`playSeVolumeCheckSe`・`ENEMY_HIT_RATE`・猪の行・`playMarkReleaseSe`・ゴーレムの行・兵器の段 | もとから: 先頭（`Sound.playSe`・`Sound.seVolume` を触るのはここだけ）・`PLANNING_SE`・`BATTLE_CUE_SE`（`strikeBlock`・`strikeCastle`・`siegeHit`・`siegeFire` は表そのもの）・`OUTCOME_SE`・`START_SE`・`DEFEAT_SE`・`READY_SE`・`BATTLE_START_SE`・`chainSeRate`（1枚ごとに音程を上げ、上限で頭打ち）・`playChainSe`・`playStartSe`・`ENEMY_ATTACK_SE`（引き方は `enemyShows.js` の `enemyAttackShow` と同じ・猪の行は突進・大突進だけ・ゴーレムは `default` を持たず `tackle` だけ）・`battleCueSeName`・`HIT_CUE_TYPES`（`siegeHit` を含む）・`battleCueSeRate`（`ENEMY_HIT_RATE`・なければ 1）・`playMarkReleaseSe`・`setSeVolume`・`SE_VOLUME_CHECK_SE`・`playSeVolumeCheckSe`。狼の群れの `enemyMarch` の始めは `battleCues.js`（L26。T9）。敵の名前の列挙は書かない |
    | E-L456 | `boardSelection.js`: 選択の状態・タップに応じた遷移・ルール層の操作の呼び出し・選択から表示用の値を作る | もとから: 先頭・`BoardSelection`・`TapStep`・`applyTap`・`boardUiFor` |
    | E-L457 | `boardFlow.js`: 区切りの段階の管理・`introStageNumber`（同じ種類の敵が続いても毎回出る）・戦闘の曲と効果音・`BannerShow`・`canOpenMenu`・敵の入りの見た目・合図の見た目・BATTLE! が終わったことを返す・`resumeFrom`・`resumeBgmPending`・`isPending`・`enterSwitchedEnemy`・`matchRageBgm`・戻り値・`isTurnStartPending`・3択の段階の再開・`'mark'` | もとから: 先頭（ルール層の問い合わせを読む・戦闘の曲・準備終了・BATTLE! の音・中断データから戻した盤面の始まり方・3択の間は触らせない・メニューを開かせない・ルールの操作は呼ばない）・コンストラクタの `introStageNumber`・`resumeBgmPending`・`resumeFrom`・`update`（戻り値・各段階・`'mark'` は準備終了より前）・`isTurnStartPending`・`enterSwitchedEnemy`・`matchRageBgm`・`tap`・`isPending`・`canOpenMenu`・`entranceLook`・`bannerLook` |
    | E-L458 | `playRng.js`: `newPlayRng()` を `Math.random` から作った始めの状態で作る・`js/` で `Math.random` を呼ぶのはここだけ・呼ぶのは `main.js` の `createBoard` だけ・シーンの補助 | もとから: 先頭・`newPlayRng` |
    | E-L461 | `ResultScene.js`: 結果の画面のシーン（`BattleShowScene` が積む）・`init`・2つのボタン・`retry`・`title`・`DragScroll`・描くのは `resultView.js` の `drawResultScreen`・ルールの判定・計算はしない | もとから: 先頭（ルールの判定・計算はしない）・`ResultOptions`（`retry`・`title`）・`init`（ゲームを1回だけ読む）・`onPointer`・`draw`（`drawResultScreen`）。`BattleShowScene` が積むのは `BattleShowScene.js` の先頭・`update` |
    | E-L463 | `dateSeed.js`: `seedOfDate`・`todaySeed`・日付を読むのはこのファイルだけ・時間の経過には使わない・シーンの補助・呼ぶのは `main.js` の `createBoard` だけ | もとから: 先頭・`seedOfDate`・`todaySeed` |
    | E-L466 | `bgmCues.js`: タイトルの曲・戦闘の曲（`battleBgmName(enraged)`・`playBattleBgm`・`matchBattleBgm`）・止める・`setBgmVolume`・状態は持たない（どの曲が流れているかはエンジンが持つ） | もとから: 先頭・`TITLE_BGM`・`battleBgmName`・`playTitleBgm`・`stopTitleBgm`・`playBattleBgm`・`matchBattleBgm`・`stopBgmOnKnockout`・`setBgmVolume` |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | E-L442（L442） | 「群れの敵の配置は `troopsFor` で引く。」（資料の文は `BattleShowScene.js` の `init` の既存のコメントと同じ。このコメントはタスク14（c131b5b）で資料の文を写して足したもの） | 案A: 変えない（コメントも資料も今のまま）。案B: `init` のコメントを「兵の配置は `troopsFor`（その敵の識別子）で引く。」に直す。 | `troopsFor` は群れの敵には専用の配置を返す（`layout.js:668-681` の `troopsByType`）ので、今の文は誤りではない。触れていないのは、子を持つ敵（子の陣地を足した配置。`layout.js:744-751`）・標準の敵（`troops`）の場合だけ。案B は群れの敵の情報を落とし、子を持つ敵の事実は要件4のファイル `layout.js` にしか無く、足すと「新しい事実を足さない」に触れる。案A（変えない）を勧める。既存のコメントは変えていない |

    **要件4（消すだけ）**: D7d の予告の文字の例（「攻撃 3 ／ 防御 2」など）。**要件4（次の作業で移す）**: なし。

    **値（書かない）**: D6c の `BGM_TIMING`・`BATTLE_BGM` の値、D7d の「約 1500ms」「約 1000ms」、D9a の「約 700ms」、D11c の「約 600ms」、D7e の `autoTroopAppearMs`、D10e の `hitStaggerMs`・`hitStaggerMaxMs` は値（コードにある。T15・T8・T9 のファイル）。

    **開発資料の更新予定**: 影響なし（このタスクで `.js` は変えていない）。

### タスク28: 突き合わせ（起動・タイトル・メニュー・デバッグ・保存・音の設定・バーチャルパッド）
*   **作業内容** :
    *   `git show d5dd8cc:PROJECT_ARCHITECTURE.md` の L15・L59（B30a の部分）・L97（C33c の部分）・L199・L200・L203・L207（C53b の部分）・L217・L218・L219・L220・L221・L228（D11f の `dragScroll.js` の部分）・L238（D13c の部分）・L250・L444・L445・L446・L448〜L454・L459・L460・L462・L464・L465・L469・L470・L471 を読み直し、振り分けの表で `T15` がある51行（A7・B30a・C33c・C46・C47a・C49b・C53b・D2a〜D2d・D3・D4a〜D4e・D5a〜D5c・D5e・D5g〜D5l・D6a〜D6c・D11f・D13c・E-L250・E-L444・E-L445・E-L446・E-L448〜E-L454・E-L459・E-L460・E-L462・E-L464・E-L465・E-L469〜E-L471）の一つずつについて、今のファイルを全部開いて確かめた（前のタスク15の欄の記載を写さず、元の文の事実ごとに今のコメントの行を見た）。表の各行の「今ある所」に挙げたファイル・関数・行を開いて確かめた。他タスクの印（Tn）を付けたものは、そのタスクの受け持ちの置き場として、ある所を開いて確かめた。`tools/makeSounds.mjs` は先頭と `RECIPES`（L192-224）を読んだ（読むだけ）。`Engine.debug` と `Engine.fpsVisible`・`Engine.fpsPosition` を触る所と `Storage.set` の呼び出しは `grep` で確かめた（下の D4b・E-L451・E-L454）。要件4のファイルは `layout.js` だけで、そのコメントは「もとから」に数えていない（`titleView.js`・`debugLayout.js` は要件4のファイルではない）。
    *   **コメントにない行は見つからなかった（書き足し 0 か所）。** `.js` は1行も変えていない（`git diff --numstat -- js/` は空）ので、構文チェックは行っていない。`tools/makeSounds.mjs` も変えていない。コードにだけあって、コードを読めば分かることとして書き足していないもの（判断）は、D2d の遊び方のページ数（`HOW_TO_PAGES` の長さ。`HowToScene.js` は `canNext` でその長さと比べるだけ）、D3 の「設定」タブの部品（`buildSettingsTab` の音量スライダー2本と選択肢の列。設定の値は `settingsStore.js` の先頭にあり、`menuTabs.js` の先頭は「各タブの部品を設定の読み書きの口につないで足す」と書く）・「クレジット」タブの中身（`CREDIT_LINES`。文面は `creditText.js`）、D4b の「`Engine.debug` を読むのは…だけ」の一覧（`grep` で確かめたコードの事実）、E-L449 の「各タブの部品（スライダー・選択肢の列・文字の表示・スクロールする領域）」（いずれも「コードにだけある」に数え、行の中にもそう書いた）。タスク16で採否が決まったもの（C47a の「低い点も更新しない」＝#60 で書いた（`bestScores.js` の `updateBestScores`）、C53b の「はじめる」の文＝#53 書いた（`TitleScene.js` の `startGame`。L76 で確かめた）、D5l＝#42 で戦闘の記録の句を書いた（`debugControls.js:64`・`:82`。ほかの中身は T7 の受け持ちでもとから））は、行の頭を「もとから（一部はタスク17 #60／#53／#42 で書いた）」の形にし、「もとから」に数えている（タスク17 で書いた分は、その旨を行に書いた）。値（`version` の 1・画面の大きさ・音量の初期値・ルールの値の範囲・文字の例・スライダーの数 110 個・行の数・つまみの端の値・E-L464 の `SOUND_FILES` のファイルの種類（mp3 と wav の別。パスの拡張子）など）・予定（「試遊で決め直す値」）・経緯（`turnEnd` の名前がなくなった）・要件4の範囲は、書き足していない・「ある」とも数えていない。
    *   食い違いは2か所あった。(1) 既存のコメントがコードと食い違う: `debugTab.js` の `MINION_STEP`（L43）のコメントは「「子スライム +5」ボタン1回で足す子の数」だが、ボタンの文字は「子・亡者 +5」（`debugTab.js:200` の `minionAddText(MINION_STEP)`、`debugText.js:264-269` の `minionAddText`）で、元の資料 L451 も「子・亡者 +5」（足す数は `MINION_STEP`）。(2) 資料の記述がコードと食い違う: 元の資料 L465 の「仮の効果音（WAV 16bit モノラル）のうち `win`・`lose` を除いたものを合成」は、`tools/makeSounds.mjs` の `RECIPES`（L192-224。flip・place・discard・release・chain・turnEnd・block・castleHit・enemyHit・heal の wav だけを作り、`start`・`giantAttack`・`dragonClaw`・`dragonBreath` なども作らない）と合わない。先頭のコメント（L2「`win`・`lose`・`start` などの mp3 は作らない」）はコードと合う。既存のコメントはどちらも変えず、E-L451 の `MINION_STEP` と E-L465 は「もとから」に数えず、下の「発注者に確かめる箇所」に2件挙げた。ほかは食い違いは見つからなかった（`TitleScene.js` の `startGame`・`bgmCues.js` の `stopTitleBgm` の「「再開」でも止める」・`main.js` の `Engine.fpsVisible` のコメント・`virtualPadConfig.js` の L7 の「1280×720 のときに決めた配置のまま」は、どれもコードと合っている。`bgmCues.js` の先頭は「はじめる」と HP が 0 になった瞬間に止めると書き、「再開」でも止めることは `stopTitleBgm` の文にある。食い違いではなく、先頭の列挙が短い）。

    | 振り分けの表の行 | 資料の今の文の要約 | 今ある所（`ファイル` の `関数`／`型`／先頭） |
    | --- | --- | --- |
    | A7（L15） | FPS の表示は起動の直後に消す（`js/main.js`） | もとから: `js/main.js` の先頭（L3「起動の直後の FPS の表示の消去」）・末尾の `Engine.fpsVisible = false` の直前のコメント（L176） |
    | B30a（L59） | 画面の論理解像度は縦長（720×1280）。`js/main.js` の `screen` で決める | もとから: `js/main.js` の `screen`（L26「解像度（縦長の画面。論理解像度 720×1280）」）。720×1280 は値（コードにある） |
    | C33c（L97。`js/main.js` の分） | デバッグのゲームは `RULES` と同じ形の写し（凍結しない・`js/main.js` が最初のゲームで `createDebugRules()` で1回だけ作り、ページを読み込み直すまで持つ・保存しない）を使い、DEBUG タブで値を変えられる。ふつうのゲームはいつも `RULES` | もとから: `js/main.js` の `debugRules`（L64-68。最初のデバッグのゲームで作り、ページを読み込み直すまで持つ・保存しない）・`createDebugBoard`（L70-80。最初の1回だけ作り、盤面へ `rules` として渡す・同じ写しを次のデバッグのゲームにも渡すので変えた値は残る）、`debugTab.js` の先頭・`buildDebugTab`（最後にルールの値の並び）・`debugRuleSliders.js` の先頭、`BoardScene.js` の `BoardOptions.rules`（L42。省略は `RULES`・デバッグでは写し。T14）。写しの作り方は `debugRules.js`（T7）。「110 個」は値（個数）なので書かない |
    | C46（L199） | 設定・中断データ・ベストは同じ `Storage` に別の名前・各ファイル・デバッグのときの扱い・`SETTINGS_STORAGE` の `version`（1）は上げない・足した名前は `defaults` に足す | もとから: `js/main.js` の末尾の準備のコメント（L170。3つの名前を1つの `Storage` に開く・`key`・`version` は設定のまま）、`settingsStore.js` の先頭（L2-4。デバッグでは保存せずページを閉じるまで持つ・設定の値の持ち主はここだけ・中断データは混ぜない）・`SETTINGS_STORAGE`（L29-33。中断データやベストの名前を足しても `version` は上げない・足した名前は `defaults` に足す・中断データの形の版は `SUSPEND_VERSION`）・`writeValue`（L60-62。設定で `Storage.set` を呼ぶのはこの関数だけ）、`suspendStore.js` の先頭（L2。デバッグのときは保存も消去も読み込みもしない）・`SUSPEND_NAME`・`SUSPEND_DEFAULTS`、`bestStore.js` の先頭（L2。デバッグのときは保存も読み込みもしない）・`BEST_NAME`・`BEST_DEFAULTS`。`version` の 1 は値（`settingsStore.js:36`）なので書かない。2章の側は T18 |
    | C47a（L200） | ベストの保存（名前 `bestScores`・既定値 `null`・`BEST_DEFAULTS` を `js/main.js` が `defaults` に足す・読み書きは `recordBestScores` だけ・保存された日付が今日と違えば今日のベストは 0・同じ点・低い点は更新しない・戻り値の形・デバッグは `null`） | もとから（一部はタスク17 #60 で書いた）: `bestStore.js` の先頭（L2。唯一の所）・`BEST_NAME`・`BEST_DEFAULTS`（L12-16。既定値 `null`・`defaults` に足す）・`recordBestScores`（L18-23。保存は1回・戻り値の形・デバッグは `null`）、`js/main.js` の末尾の準備のコメント（L170。設定・中断データ・ベストの名前を1つの `Storage` に開く。`BEST_DEFAULTS` を `defaults` に足すことのコメントとしては `bestStore.js` の `BEST_DEFAULTS`（L12-16。「`Storage.open` の defaults に足す名前と既定値」）で足りる）、`rules/bestScores.js` の `updateBestScores`（L65-66。同じ点は更新しない・保存された日付が今日と違えば今日のベストは 0。「低い点も更新しない」は #60 で書いたもの） |
    | C49b（L203） | 保存を呼ぶ4か所（`BoardScene.init`・`BattleShowScene.goToNextPhase()`・`goToUpgradeChoice()`・`UpgradeChoiceScene`） | もとから: `suspendStore.js` の `saveSuspend`（L28-30。呼ぶのは次の4か所だけ。新しいゲームの `BoardScene.init`（再開の盤面では呼ばない）・`BattleShowScene.goToNextPhase()`・`BattleShowScene.goToUpgradeChoice()`・`UpgradeChoiceScene`（選んで次のステージへ進んだとき）。「ターンの始まり、または3択の段階」も同じ文にある） |
    | C53b（L207。T15 の分） | `loadSuspend` がその中断データだけを保存から消す（`?debug` では消さずに `null`）。負けの結果が出たときも消す（`BattleShowScene.update`）。「はじめる」は確かめずに新しい盤面を作り、`BoardScene.init` の保存が上書きする | もとから（一部はタスク17 #53 で書いた）: `suspendStore.js` の `loadSuspend`（L39-41。版番号・形・設定が合わず読めないときはその中断データだけを消してから `null`・デバッグなら `null`）。「はじめる」の文は #53 で書いた（`TitleScene.js` の `startGame`）。ほかは T14 |
    | D2a（L217） | 画面の流れ（`index.html` → `js/main.js`（`Engine.start`）→ BOOT（最初の入力を受け、音を鳴らせるようにする）→ TITLE → 盤面 →（負けの結果の画面）→「もう一度」で新しい盤面（スタートの音）／「タイトルへ」で TITLE・BOOT へは戻らない） | もとから: `js/main.js` の先頭（L2。BOOT → TITLE ⇄ 遊び方、TITLE → 盤面（新規か再開）→ 負け → 結果の画面 → 盤面（もう一度）かTITLE）・`config` の `scene`（L155。BOOT の next はタイトル画面・負けると結果の画面が積まれ、「タイトルへ」で TITLE へ戻り、BOOT へは戻らない）・`createResult`（L83-84。「もう一度」は `createBoard`・「タイトルへ」はタイトル画面）・`createBoot`（進む先はタイトル画面）・`createTitle`、`BootScene.js` の先頭（L4。最初の入力を受けて音を鳴らせるようにする・BOOT では音を鳴らさない）・`BootOptions.next`。「もう一度」のスタートの音は `ResultScene.js`（T14） |
    | D2b（L217） | タイトル（ボタンの並び・中断データがあるときだけ橙の「再開」（閉じた場所の文字・3択の段階の文字）・Enter・Space・「遊び方」「設定」にキーなし・「設定」は押して離したときにメニューを積む・`init` で `loadSuspend()` を1回だけ（毎ティック・毎描画では読まない）・共通の `enterBoard`（曲を止める → スタートの音 → `Engine.changeScene`）） | もとから: `TitleScene.js` の先頭（L2-4。「再開」（中断データがあるときだけ。下に再開の場所の文字）・「はじめる」・Enter・Space で盤面へ、「遊び方」「設定」・ボタンはこのシーンで押して離したとき・曲を止めてスタートの音・中断データは `init` で1回だけ読む）・クラスのコメント（L24。ボタンの並び・中断データがあるときの Enter・Space と「再開」は再開）・`this.suspend`（L45。`init` で1回だけ読む）・`init`（L52-55）・`enterBoard`（L63-67）・`onPointer`（L91。押したボタンと同じボタンの中で離したとき）・`onKeyDown`（L110。Enter・Space だけ・ほかのキーは何もしない）、`titleText.js`（T13。「STAGE N・強化を選ぶ」）。橙の色は、もとから: `titleView.js` の「再開」の塗りの色の定数 `RESUME_FILL`（L28）。ボタンの位置（`layout.js:152`）は要件4（消すだけ）。文字は `titleText.js`（T13） |
    | D2c（L217） | 盤面は「はじめる」のたびに `createBoard` で作られ、1回だけ今日の日付の種を読み（`todaySeed`。端末の日付を読むのはここだけ）、プレイ用の乱数も1回だけ作って盤面へ渡す（同じ日は同じ敵）。「再開」では `createResumedBoard(suspend)` が中断データを渡して盤面を作る（日付も `Math.random` も読み直さない） | もとから: `js/main.js` の `createBoard`（L40-44。今日の日付の種 `todaySeed` を1回だけ読み・プレイ用の乱数 `newPlayRng` も1回だけ作り、ふつうの盤面・デバッグの盤面の両方へ渡す）・`createResumedBoard`（L54-56。日付の種も乱数も新しく作らない・種と乱数の状態は中断データの中）、`dateSeed.js` の先頭・`todaySeed`（日付を読むのはこのファイルだけ）、`playRng.js` の先頭・`newPlayRng`（`Math.random` は1回だけ・呼ぶのは `createBoard` だけ）、`rules/starDraw.js`（L77。同じ日付なら同じ並び） |
    | D2d（L217） | 遊び方（HOWTO。4ページ・「まえへ」「つぎへ」（← →）・「タイトルへ」・Escape・開くたびに1ページ目・タイトル画面からだけ開く） | もとから: `HowToScene.js` の先頭（L2-3。まえへ／つぎへ／タイトルへ・← →・Escape キー）・`init`（L40-42。1ページ目から）・`onPointer`（L66-67）・`onKeyDown`（L84-85）、`js/main.js` の `createHowTo`（L96-97。新しい画面は1ページ目から・戻る先はタイトル画面）・先頭 L2（TITLE ⇄ 遊び方）・`config` の `scene`（L155。`howTo` はタイトル画面が持つ）。ページ数 4 はデータ `HOW_TO_PAGES` の長さ（コードにだけある。書いていない） |
    | D3（L218） | メニューの窓（開く所と条件・`createMenu`・`createBoardMenu`・`Engine.pushScene`・タブの並びと中身・「まだ強化を取っていません」・タイトルは2つ・盤面は3つ（デバッグはさらに DEBUG）・開くたびに先頭の「設定」・閉じ方・開いている間は背面の `update` が止まり入力は届かない・タブの一覧を受けて組み立てるので後からタブを足せる） | もとから: `MenuScene.js` の先頭（L2-3。窓だけを持つ・受け取ったタブの一覧で窓を組み立てる・閉じるボタン・窓の外・Escape で外す・タブの中身は呼ぶ側から受け取る）・クラスのコメント（L21。積んでいる間は下のシーンの `update` が止まり入力も届かない）・`MenuOptions.tabs`・`close`（L56-57。1回だけ外す）・`onKeyDown`（L75。Escape）、`menuTabs.js` の先頭・`createMenuTabs`（L82-85。設定・間に入れるタブ・クレジットの順・DEBUG タブは呼ぶ側が一覧の後ろに足す・L83 が「設定」を先頭に置く）、`upgradeTab.js` の先頭・`buildUpgradeTab`（L11。行の数は強化の種類の数・描くたびに読む）、`js/main.js` の `createMenu`（L103-104。標準のタブの一覧・開くたびに新しい窓・強化タブなし）・`createBoardMenu`（L111-112。設定・強化・クレジット・開くたびに新しい窓）・`createDebugMenu`（L120-121。並びは 設定・強化・クレジット・DEBUG）・`createTitle`（L129-130。「設定」で積むメニューを作る関数）・`config` の `scene`（L155。メニューの窓はタイトル画面の「設定」と盤面の TURN の区画から開く）、`TitleScene.js` の `onPointer`（L91。メニューを積む）、`BoardOptions.createMenu`・`boardFlow.js` の `canOpenMenu`（T14）、`upgradeText.js` の `takenUpgradeLines`（L242-246。取った回数で判定・取っていなければ取っていないときの文字1行。T13）。「設定」タブの部品・「クレジット」の中身はコードにだけある（上の判断） |
    | D4a（L219） | デバッグの判定（`?debug`・`?debug=1`・`?a=1&debug` は真、なし・`?debug=0`・`?debugx=1` は偽）・URL を読むのは `isDebugQuery` の1か所・ほかは `Engine.debug` | もとから: `js/main.js` の `isDebugQuery`（L29-34。真・偽の例・同じ名前が2つあるときは初めの値）・`config` の `debug`（L156。URL を読むのはここだけ）。2章の側は T18 |
    | D4b（L219） | `Engine.debug` を読むのは `createBoard`・`drawDebugModeLayer`・`settingsStore.js` の `writeValue`・`suspendStore.js` の3つの口と `writeSuspend`・`bestStore.js` の `recordBestScores` だけ | もとから: `js/main.js` の `createBoard`（L41。`Engine.debug` が真のときは `createDebugBoard`）、`debugModeLayer.js` の `drawDebugModeLayer`・先頭（L2）、`settingsStore.js` の `writeValue`（L61-62。コメントは `Engine.debug` が真のときの扱い）、`suspendStore.js` の `saveSuspend`・`loadSuspend`・`clearSuspend`・`writeSuspend`（L18-21）、`bestStore.js` の `recordBestScores`（L19）は、それぞれの `Engine.debug` の扱いのコメント（もとから）。「`Engine.debug` を読むのは…だけ」という一覧そのものはコメントにない。コードにだけある（書き足していない・判断。`grep` で確かめたコードの事実）。`grep` で `js/` の `Engine.debug` を読むコードが `main.js:50`・`bestStore.js:25`・`debugModeLayer.js:20`・`settingsStore.js:68`・`suspendStore.js:24・35・45・58` だけであることを確かめた（この一覧と同じ）。2章の側は T18 |
    | D4c（L219） | 「DEBUG」「MODE」の赤い2行（レイヤー `'main'` の手前の `'debugMode'`・いちばん下に積まれるシーン（BOOT・TITLE・HOWTO・盤面）が `draw` の頭で `drawDebugModeLayer` を呼ぶ・`Engine.changeScene` で切り替わるシーンを足すときは `draw` の頭で呼ぶ・`MenuScene`・`BattleShowScene` は呼ばない） | もとから: `debugModeLayer.js` の `drawDebugModeLayer`（L11-14。いちばん下に積まれるシーン（`Engine.changeScene` で切り替わるシーン）の `draw` の頭でレイヤーごとに呼ぶ・上に積むシーンからは呼ばない）・`DEBUG_MODE_LAYER`（L8）・先頭、`js/main.js` の `config`（L154。奥から `'main'`・いちばん手前に「DEBUG MODE」のレイヤー・デバッグのときだけ描かれる）、`BootScene.js`・`TitleScene.js`・`HowToScene.js` の `draw`。「足すときは `draw` の頭で呼ぶ」は、この決まりが `Engine.changeScene` で切り替わるシーン全部に係る書き方なので書き足さなかった。赤い2行を描くのは `debugModeView.js`（T13 の範囲） |
    | D4d（L219） | デバッグでは FPS は消えた状態で始まり（`Engine.start` の直後に `Engine.fpsVisible = false`）・何も保存しない（3つの store・「再開」も出ない・結果の画面のベストの欄は「デバッグでは記録しません」）・Enter・Space は「はじめる」・デバッグのゲームも `newPlayRng()` を使う | もとから: `js/main.js` の末尾（L176-177。デバッグでは FPS を左上に出した状態で始まるので消す）・`createBoard`（L42-43。デバッグの盤面にも乱数を渡す）、`settingsStore.js`・`suspendStore.js`・`bestStore.js` の先頭（デバッグのときは保存しない）、`suspendStore.js` の `loadSuspend`（デバッグは `null`）・`TitleScene.js` の `onKeyDown`（L110-118。中断データがなければ「はじめる」）。結果の画面のベストの欄の文字は `resultText.js`（L36・L59。T13） |
    | D4e（L219） | ふつうのときは `createDebugBoard`・`createDebugMenu` は呼ばれず、DEBUG タブへの道はない | もとから: `js/main.js` の `createBoard`（L41。デバッグのときだけ `createDebugBoard`）・`createDebugMenu`（L121。デバッグのゲームの盤面だけが使う）・`createBoardMenu`（L112。デバッグでないふつうの盤面が使う） |
    | D5a（L220） | DEBUG タブの付き方（`createBoard` が `Engine.debug` で `createDebugBoard`・`createDebugMenu` が `createMenuTabs([強化タブ])` の後ろに `debugTab.js` のタブ・盤面の部品 `BoardMenuTarget`・ふつうの盤面・タイトルには付かない） | もとから: `js/main.js` の `createBoard`（L41）・`createDebugBoard`（L70-71。メニューの窓を作る関数だけ `createDebugMenu`）・`createDebugMenu`（L120-121。標準のタブの一覧の後ろに DEBUG タブ）・`createMenu`（L104。タイトルは強化タブなし）・`createBoardMenu`（L112。デバッグでないふつうの盤面）、`boardDebug.js` の `BoardMenuTarget`（L41-48。`game`・`releaseShow`・`flow`）、`BoardScene.js` の `BoardOptions.createMenu`（T14） |
    | D5b（L220） | 兵の数のスライダー（0〜99 は目安・強化で超えうる・超えた値はつまみが端・数は値のまま・数を変えるとそのゲージの精鋭がなくなる（`setTroopGauge` が `clearEliteOf`）・今の値のままなら何も変わらない） | もとから: `debugTab.js` の `TROOP_SLIDER`（L12-17。上限は目安・強化（札の +◯・コンボ・自動兵士・精鋭の上振れ）で超えうる・超えた値はつまみが端に描かれ数は値のまま・数を変えるとそのゲージの精鋭はなくなる・今の値のままなら何も変わらず精鋭も消えない）、`boardDebug.js` の `setTroops`（L229-231。兵が動いている間は何もしない・ゲージと陣地の兵の数をそろえる・その種類の精鋭はなくなる）。`setTroopGauge` 側は T7 |
    | D5c（L220） | ステージの表示とボタン4つ（1 より下へ行かない・上の限りなし）・先の並びの一覧（20 行・1行の形・1行目は今の敵と「▶」・袋の位置・`stageLineupRow`・1行の高さ 56・下がる量（1208）） | もとから: `debugTab.js` の `STAGE_STEPS`（L36-37。ステージを移るボタンの移る数）・先頭（L3。ステージのボタンの下に先の並びの一覧）・`buildDebugTab`（L90。先の並びの一覧の1行は `lineupRowText(debug.stageLineupRow(i))` の文字で描くたびに読むだけ）、`boardDebug.js` の `moveStage`（L249-251。1 より前には戻れない）・`stageLineupRow`（L169-170）、`debugControls.js` の `moveStage`（L81。1 以上・上の限りはない）、`debugLineup.js`（T7）、`debugText.js` の `lineupRowText`・`debugLayout.js` の `LINEUP_ROWS`・`LINEUP_ROW_H`（T13）。20 行・56・1208 は値。「試遊で決め直す値」は予定として消す |
    | D5e（L220） | この戦闘のターンの番号（スライダー 1〜40・「敵の次の行動」の下） | もとから: `debugTab.js` の `TURN_SLIDER`（L22-25。戦闘のターンの番号のスライダー・DEBUG タブのスライダーの範囲でルールの値ではない・激昂の始まるターンのスライダーの上限 30 まで動かしても 10 ターン先まで試せる範囲・`config.js` の `rage` を変えたら見直す）、`debugLayout.js` の `battleTurnY`（T13）。上限 30 は `RULE_SLIDERS.rageTurn`（`debugRuleSliders.js:22`）と合っている |
    | D5g（L220） | 強化（見出し・「3択を出す」・「強化をすべて外す」・「{名前} を取る（今 N 回）」（一覧から組み立てる・今は 26 個・1列（`UPGRADE_COLS`））・上限は何も起きない・効く時期・最大 HP の「取る」は +5（`fixedUpgradeValue`）・手札の枠はその場で増える・すべて外すと手札と「この戦闘の間」） | もとから: `debugTab.js` の `buildDebugTab`（L91。「{名前} を取る（今 N 回）」は強化の一覧から組み立てる・種類を足しても書き足さない）・`@param close`（L95。「3択を出す」が成り立ったときに窓を閉じる）・先頭（L3。強化の段）、`boardDebug.js` の `upgradeIds`（設定に書いた順）・`upgradeCount`・`addUpgrade`（L374-375。上限に着いていれば何もしない）・`clearUpgrades`（L382-383。手札の枠は1枠に戻り・外した枠の札は捨て札へ）・`openUpgradeChoice`（L389-391。3択の段階にしたら true＝窓を閉じる合図）、`BoardScene.js` の `update`（3択の段階なら積む。T14）。ほかは `debugControls.js`・`debugRuleItems.js`（T7）・`debugLayout.js` の `UPGRADE_COLS`（T13）・`upgrades.js` の `fixedUpgradeValue`（T3）。26 個は値 |
    | D5h（L220） | FPS の表示（チェックボックスと値・14章）・「焼き付けで描く」（FPS の値の下・入れると焼き付け・盤面ごとに「入れた」から・保存しない・攻防の演出中も同じ） | もとから: `debugTab.js` の先頭（L3。強化の段・FPS の下に焼き付けで描くかのチェックボックス（`troopBakes.js` の設定））・`buildDebugTab`（L87-89。FPS の下に「焼き付けで描く」のチェックボックス・最後にルールの値の並び）。入れる・外す・盤面ごと・保存しない・攻防の演出中も同じは `troopBakes.js` のクラス `TroopBakeSet` のコメント（L20-22。T12） |
    | D5i（L220） | ルールの値（並び・元に戻すボタン・組の見出しの並び・スライダー 110 個・1体のポイントの刻み・項目名の横に効く時期・値の種類と範囲と文字・`config.js` の値を範囲の外にしたら見直す・写しの値は `debugRules.js` の操作でだけ変える・効く時期の一覧・すぐ効く値の扱い・最小 ≤ 最大・「元に戻す」で 110 個・保存しない） | もとから: `debugRuleSliders.js` の先頭（L2-3。元に戻すボタン・組の見出し・スライダー・スライダーの範囲の表・ルール層は import せず値の変更は debug の操作の口でだけ）・`RULE_SLIDERS`（L8-12。DEBUG タブのスライダーの範囲でルールの値ではない・`config.js` の値を範囲の外にしたら見直す・敵の最大 HP は刻み 2・激昂の上がる量は刻み 10）・`unitRange`（L46-48。1体のポイントの刻み）・`RULE_FORMATS`（L35-36。値の文字の付け方）・`addRuleSlider`（L63-64。項目名の横に効く時期の文字を出す）・`addRuleSliders`（L90-92。元に戻すボタン・組の見出し（敵の組は敵の名前、城・★の抽選・激昂は `ruleGroupText` の文字））、`boardDebug.js` の `ruleGroups`・`ruleItemInfo`・`ruleValue`・`ruleTiming`・`setRuleValue`・`resetRuleValues`（L121-122。`RULES` の値に戻す）、`js/main.js` の `debugRules`（L64-65。保存しない・ページを読み込み直すまで持つ）。写しの操作・項目 ID（`slime.split.percent`・`stageStars.star2.rise`・`rage.fromTurn` ほか）・効く時期の一覧・最小 ≤ 最大は `debugRules.js`・`debugRuleItems.js`（T7。`debugRuleItems.js:206`・`:218-231` で項目 ID を確かめた）、時期の文字は `debugText.js`（T13）。「110 個」・値の文字の例（「8%」「20%」「30%」）は値なので書かない |
    | D5j（L220） | 部品は盤面のデバッグの口（`BoardDebug`）を呼ぶだけで、ルールの状態は、ルール層のデバッグ用の操作（`debugControls.js`）と、ルールの値の操作（`debugRules.js`）でだけ変わる | もとから: `boardDebug.js` の先頭（L2-3。ルール層のデバッグ用の操作（ルールの値・攻城兵器を含む）を呼ぶ）・`BoardDebug`（L50-53。読む口は状態を変えない・操作の口はルール層の操作でだけ状態を変える・`Sound` は呼ばない。`import` に `Sound` はない）、`debugRuleSliders.js` の先頭（値の変更は debug の操作の口でだけ）、`debugTab.js` の先頭（ルール層は import しない） |
    | D5k（L220） | 戦闘のターンの番号の変更（段取りの間・今の予告の量を激昂の倍率で数え直す・抽選し直さない・乱数なし・元に戻すと元の量・敵を切り替えると 1・表示と曲も合う（`BoardDebug` が `flow.matchRageBgm`）） | もとから: `boardDebug.js` の `setBattleTurn`（L267-268。見た目は描くときにルール層を読んで合う・曲だけ段階の管理の口（`matchRageBgm`）で合わせる・変わったときだけ）・`setRuleValue`（L112-113）・`resetRuleValues`（L121-122）。数え直し・乱数なし・敵を切り替えると 1 は `debugControls.js` の `setBattleTurn`・`switchEnemy`（T7） |
    | D5l（L220） | ステージを移す（`moveStage`）・敵の切り替え（`switchEnemy`）・段取りの間だけ効く・触らないもの・兵が動いている間（`releaseShow.isBusy()`）は兵の数を変えられない（見出しで知らせる）・ステージの始まりは出さず戦闘の曲だけ（`enterSwitchedEnemy`） | もとから（一部はタスク17 #42 で書いた）: `boardDebug.js` の `troopsLocked`（L137-138。兵が動いている間は兵の数を変えられない）・`setTroops`（L230。兵が動いている間は何もしない）・`switchEnemy`（L241-242。入れ替わったらステージの始まりを出さずに戦闘の曲を流す）・`moveStage`（L249-250。同じ）、`debugTab.js` の `buildDebugTab`（L90。兵の数の見出しは、兵が動いている間は変えられないと知らせる文字になる）、`boardFlow.js` の `enterSwitchedEnemy`（T14）。#42 で書いたのは戦闘の記録の句（`debugControls.js:64`・`:82`）。ほかの中身は T7 の受け持ちでもとから |
    | D6a（L221） | 起動の手順（`Storage.open`（`SETTINGS_STORAGE` の `defaults` に `SUSPEND_DEFAULTS`・`BEST_DEFAULTS`・`key`・`version` は設定のまま）・`applySoundSettings`（`SE_VOLUME`・`BGM_VOLUME` は保存の初期値）・`Assets.load`（効果音と BGM を同じ `sounds` で）・`Engine.start` の直後に `Engine.fpsVisible = false`）・BOOT では音を鳴らさない | もとから: `js/main.js` の末尾の準備のコメント（L170。設定・中断データ・ベストの名前を1つの `Storage` に開く・保存された音量を反映する・`key`・`version` は設定のまま・効果音と BGM を読み込み終えてから `Engine.start`）・`Engine.fpsVisible = false` のコメント（L176。デバッグでは FPS を左上に出した状態で始まるので消す・出し入れは DEBUG タブから）、`soundConfig.js` の `SOUND_FILES`（L8。`BGM_FILES` と合わせて `Assets.load` の `sounds` に渡す）・`BGM_FILES`（L37。同じ `Assets.load` の `sounds`）・`SE_VOLUME`（L48-50）・`BGM_VOLUME`（L55-57。どちらも保存の初期値として `settingsStore.js` が使う）、`suspendStore.js` の `SUSPEND_DEFAULTS`・`bestStore.js` の `BEST_DEFAULTS`（「`Storage.open` の defaults に足す名前と既定値」）、`settingsStore.js` の `applySoundSettings`（L150-151。起動時に1回・`Storage.open` の後に呼ぶ）、`BootScene.js` の先頭（L4。BOOT では音を鳴らさない） |
    | D6b（L221） | タイトルの曲（TITLE に入るとループ・遊び方との行き来で途切れず頭に戻らない・遊び方は効果音を鳴らさない・「はじめる」「再開」で短いフェードアウトで止めてスタートの音・結果の画面から「タイトルへ」で頭から・「もう一度」はスタートの音（BGM は負けた時点で止まっていて新しい盤面が自分で流す）） | もとから: `TitleScene.js` の先頭（L4。タイトルの曲を流し、盤面へ進むときは曲を止めてスタートの音を鳴らす）・`init`（L52-53。同じ曲が流れていれば何もしない・曲はループで流れ、遊び方の画面との行き来では途切れず頭に戻らない）・`enterBoard`（L63-64）、`HowToScene.js` のクラスのコメント（L19。効果音は鳴らさない）、`bgmCues.js` の `playTitleBgm`（L21-22。同じ曲が流れていれば何もしない）・`stopTitleBgm`（L29-30。「はじめる」で短いフェードアウトで止める・「再開」でも止める）、`ResultScene.js` の `onPointer`（T14）。値（フェードの長さ）は `BGM_TIMING` |
    | D6c（L221） | 戦闘の曲（最初の曲の時刻（待ち時間 `BGM_TIMING.startToStageMs` の後・ターンの始まりからの再開・TURN 2 以降の再開・3択の段階からの再開は待ち 0 で流さず約束も立てない（`BoardFlow.resumeFrom`）・3択の後は次のステージの始まりと同時）・どの敵でも同じ（`BATTLE_BGM` の `normal`＝`stage`・`battleBgmName(enraged)`・`game.enemyRage()` を読むだけ）・ステージの始まりと同じ時刻に頭から・ステージの間はループ・激昂の曲（`enraged`＝`rage`・`dragon.mp3`）へ激昂に入るターンの始まりでクロスフェード（`rageFadeMs`）・次の敵で戻る・`playBattleBgm` と `matchBattleBgm` の使い分け） | もとから: `soundConfig.js` の `BATTLE_BGM`（L61-67。戦闘の曲の名前・敵の種類によらず同じ・normal＝激昂していないとき／enraged＝しているとき。`normal`＝`stage`・`enraged`＝`rage` はコードの値）・`BGM_FILES`（`rage` は `dragon.mp3`。コードの値）・`BGM_TIMING`（L78-84。`startToStageMs`・`rageFadeMs`）、`bgmCues.js` の `battleBgmName`・`playBattleBgm`（L37-39。ステージの始まり・再開・敵の入れ替え・ステージの間はループ・次の敵のステージの始まりでふだんの曲に戻る）・`matchBattleBgm`（L47-49。ターンの始まり・DEBUG・別の曲ならクロスフェード）・引数の `game.enemyRage().enraged`、`boardFlow.js` の `resumeFrom`（L45-49。3択の段階はスタートの待ちを 0 にして曲の約束は立てない・TURN 2 以降は曲を鳴らす約束 `resumeBgmPending`。T14） |
    | D11f（L228。`dragScroll.js` の分） | 結果の画面の中身のドラッグのスクロール | もとから: `dragScroll.js` の先頭（L2-3。状態と操作・何も import しない純粋な状態）・`DragScroll`（L7）・`begin`・`move`（L34。指を上へ動かすと中身も上へ動く＝位置が増える・ドラッグ中でなければ何もしない）・止まる範囲は `offset`（L15。0〜max。0 が一番上）と `max`（L10・L13）・`end`。ほかは `ResultScene.js`（T14）・`resultLayout.js` ほか（T13） |
    | D13c（L238。T15 の分） | ポインタ入力は `'down'` で受ける・例外（BOOT・TITLE・遊び方は押して離したとき（`'up'`）・メニューの窓は種類によらず窓へ・結果の画面） | もとから: `BootScene.js` の `onPointer`（L62-63）・クラスのコメント（L25。押す（離す）かキーを押すと次の画面へ）、`TitleScene.js` の `onPointer`（L91。押したボタンと同じボタンの中で離したとき）、`HowToScene.js` の `onPointer`（L66-67。同じ）、`MenuScene.js` の `onPointer`（L66-67。種類によらず（`'down'` に限らず）そのまま窓へ渡す）。`ResultScene`・`BoardScene` は T14 |
    | E-L250 | `js/main.js` の書いてよいこと（`Engine.start` の設定・起動時に1回だけ行う準備・音の読み込みと保存された設定の反映・`createBoard` で種と乱数を1回だけ・`createResumedBoard`・URL を読むのはここだけ・`Engine.debug` で `createDebugBoard` を選ぶ・起動の直後に FPS の表示を消す・`createDebugBoard`（写し `debugRules`）・`createDebugMenu`）と書いてはいけないこと（ルール、描画、シーンの中身） | もとから: `js/main.js` の先頭（L2-4。`Engine.start` の呼び出し・画面の流れを作る関数・`Storage.open`・保存された設定の反映・効果音・BGM の読み込み・URL の ?debug を読んで起動設定に渡す・FPS の表示の消去・`debugRules` の保持・ルール・描画・シーンの中身は書かない・`Sound` は直接書かず `settingsStore.js` の口を呼ぶ・日付も `Math.random` も読まない）・各関数・`config`（L156。URL を読むのはここだけ）・末尾の準備 |
    | E-L444 | `js/scenes/TitleScene.js` | もとから: 先頭・`TitleOptions`（`resume`・`menu`）・クラスのコメント・`init`・`enterBoard`・`startGame`・`resumeGame`・`onPointer`（「設定」で積んでもタイトルの曲は途切れない）・`onKeyDown`・`draw`（`drawDebugModeLayer`）、`js/main.js` の `createBoard`（デバッグの盤面）、`suspendStore.js` の `loadSuspend`（デバッグでは `null` なので「再開」は出ない）。「再開」の下の文字は `titleText.js`（T13） |
    | E-L445 | `js/scenes/HowToScene.js` | もとから: 先頭（L2-4。今のページの番号・まえへ／つぎへ／タイトルへのボタン（このシーンで押して離したとき）・← →・Escape・描くのは `howToView.js`・「DEBUG MODE」のレイヤー）・クラスのコメント（L19。効果音は鳴らさない）・`draw` |
    | E-L446 | `js/scenes/MenuScene.js` | もとから: 先頭（L2-3）・`MenuTab`（L9-13。`build` は窓を閉じる関数を受ける）・`MenuOptions`・`init`・`close`・`onPointer`（L66-67。種類によらず窓へ）・`onKeyDown`。「タブの数・名前・中身は持たない」は先頭の「タブの中身は呼ぶ側から受け取る」と `MenuOptions.tabs` で足りる |
    | E-L448 | `js/scenes/upgradeTab.js` | もとから: 先頭（L2-3。盤面だけ・読むだけで状態は変えない・行の文字は描くたびにゲームの状態から読む）・`buildUpgradeTab`（L11。行の数は強化の種類の数・最低 1）・`createUpgradeTab`。取った種類を一覧の順に詰める: `Game.js` の `takenUpgradeRows`（L457）・`upgrades.js` の `takenUpgradeRows`（L88）。「まだ強化を取っていません」は `upgradeText.js` の `takenUpgradeLines`（T13） |
    | E-L449 | `js/scenes/menuTabs.js` | もとから: 先頭（L2-3。標準のタブ（「設定」「クレジット」・間に別のタブを入れられる）の一覧・各タブの部品を設定の読み書きの口につないで足す）・`createMenuTabs`（L82-85。設定・間に入れるタブ・クレジットの順・DEBUG タブなどは呼ぶ側（`main.js`）が一覧の後ろに足す・`innerTabs`（盤面の「強化」タブなど）は設定とクレジットの間）・`buildSettingsTab`・`buildCreditsTab`。「各タブの部品（スライダー・選択肢の列・文字の表示・スクロールする領域）」の一覧はコードにだけある（書き足していない・判断。先頭は「各タブの部品を設定の読み書きの口につないで足す」まで） |
    | E-L450 | `js/scenes/debugModeLayer.js` | もとから: 先頭（L2-3。「DEBUG MODE」のいちばん手前のレイヤーの名前・デバッグのときだけ描く・`Scene` を継承しない）・`DEBUG_MODE_LAYER`・`drawDebugModeLayer`（D4c と同じ） |
    | E-L451 | `js/scenes/debugTab.js`（`TROOP_SLIDER`・`TURN_SLIDER` を見直す決まり・`Engine.fpsVisible`・`fpsPosition` への代入はチェックボックスの `write` の中だけ） | もとから: 先頭（L2-3）・`TROOP_SLIDER`（L12-17。`config.js` の値（数字の範囲・束の補正・行動回数・力こぶの換算・`allSuitsBonus`・自動兵士の強化）を変えたら見直す・今の値のままなら何も変わらない）・`TURN_SLIDER`（L22-25。`config.js` の `rage` を変えたら見直す）・`STAGE_STEPS`・`STOCK_STEP`・`buildDebugTab`（L87-92。「焼き付けで描く」を `troopBakes.js` の設定につなぐ・最後にルールの値の並び・敵の選択肢の列は敵の数に応じた段ごと・`Engine.fpsVisible`・`Engine.fpsPosition` への代入は FPS のチェックボックスの `write` の中だけ（ほかに `js/main.js` が起動の直後に `fpsVisible` を消す））。`grep` で `js/` の `fpsVisible`・`fpsPosition` を触るコードが `debugTab.js:260-263`・`main.js:177` だけであることを確かめた。食い違い: `MINION_STEP`（L43）のコメントは「「子スライム +5」ボタン1回で足す子の数」だが、ボタンの文字と元の資料は「子・亡者 +5」（`debugTab.js:200`・`debugText.js:264-269`）。「もとから」に数えず、下の「発注者に確かめる箇所」に挙げた |
    | E-L452 | `js/scenes/debugRuleSliders.js` | もとから: 先頭（L2-3。ルールの値の並び・スライダーの範囲の表・ルール層は import せず値の変更は debug の操作の口でだけ）・`RULE_SLIDERS`（L8-12）・`unitRange`（L46-48）・`RULE_FORMATS`（L35-36）・`addRuleSlider`・`addRuleSliders`（`ruleTop` は `createDebugLayout` の値）。範囲の値・値の文字の例は値なので書かない |
    | E-L453 | `js/scenes/boardDebug.js` | もとから: 先頭（L2-3。ルール層のデバッグ用の操作を呼ぶ・段取りの間の兵の数・戦闘の曲・ステージの始まりの印を合わせる・DEBUG タブが読む値を答える・`Scene` を継承しない）・`BoardMenuTarget`（L41-48）・`BoardDebug`（L50-53。持つのは盤面の部品の参照だけ・読む口は状態を変えない・見た目は anim・段階の管理の口で合わせる・`Sound` は呼ばない）・`ruleGroups`ほかルールの値の口・`setBattleTurn`（`matchRageBgm`）・`switchEnemy`・`moveStage`（`enterSwitchedEnemy`）・`stageLineupRow`（L169-170。ルール層を呼ぶだけ）・`setTroops`・強化の口・攻城兵器の操作の口3つ・子の口・溜めの口 |
    | E-L454 | `js/scenes/settingsStore.js` | もとから: 先頭（L2-4。設定の値の表と保存の設定・今の値を答え・新しい値を保存し・起動時に音量を反映する口・デバッグのときは保存せず変えた値をページを閉じるまで持つ・`Sound` は import せず音量は `bgmCues.js`・`soundCues.js` の口で渡す・設定の値の持ち主はここだけ・中断データは混ぜない）・`VOLUME_RANGE`・`BATTLE_SPEEDS`・`DEFAULT_BATTLE_SPEED`・`SETTINGS_STORAGE`・`readVolume`・`bgmVolume`・`battleSpeedId`（壊れた値・表にない値は初期値）・`unsavedValues`（L44-45）・`writeValue`（L60-62。設定で `Storage.set` を呼ぶのはこの関数だけ。`grep` で `Storage.set` の呼び出しが `settingsStore.js:72`・`suspendStore.js:25`・`bestStore.js:28` だけであることを確かめた）・`applySoundSettings`。2章の側は T18 |
    | E-L459 | `js/scenes/suspendStore.js` | もとから: 先頭（L2-4。中断データを読み書き・消去する唯一の所・デバッグのときは保存も消去も読み込みもしない・設定の値は扱わない・`Engine.debug` は `Engine.start` の後だけ読めるのでシーンからだけ呼ぶ・シーンの補助（`Scene` を継承しない））・`SUSPEND_NAME`・`SUSPEND_DEFAULTS`・`writeSuspend`（L18-21。保存の値を書く唯一の関数）・`saveSuspend`（呼ぶのは4か所だけ）・`loadSuspend`（`readSuspendData` に通し合わなければその中断データだけを消して `null`）・`clearSuspend`。2章の側は T18 |
    | E-L460 | `js/scenes/bestStore.js` | もとから: 先頭（L2-4。ベストを読み書きする唯一の所・デバッグのときは保存も読み込みもしない・値の形・書き換えの計算は `rules/bestScores.js` の持ち分・`Engine.debug` は `Engine.start` の後だけ読めるのでシーンからだけ呼ぶ・シーンの補助（`Scene` を継承しない））・`BEST_NAME`（L9。このファイルだけが使う）・`BEST_DEFAULTS`・`recordBestScores`（L18-23。読む → `updateBestScores` → 書く（コードの順）・保存は1回・戻り値・デバッグは `null`）。2章の側は T18 |
    | E-L462 | `js/scenes/dragScroll.js` | もとから: 先頭（L2-4。位置・ドラッグ中か・前の y と操作（始める・動かす・終える）・何も import せず純粋な状態・シーンの補助（`Scene` を継承しない））・`DragScroll`・`max`（L10・L13。位置の最大）・`offset`（L15。0〜max。0 が一番上＝止まる範囲）・`begin`・`move`・`end` |
    | E-L464 | `js/audio/soundConfig.js`（`SOUND_FILES`・`BGM_FILES`・`SE_VOLUME`・`BGM_VOLUME`・`BGM_TIMING`・`BATTLE_BGM`・`CHAIN_PITCH`・`ENEMY_HIT_RATE`。「`turnEnd` の名前はなくなった」は経緯。「`ready`・`battleStart` は今はどちらも仮に `turnEnd.wav`」は今の事実） | もとから: 先頭（L2-4。効果音と BGM の名前とパスの一覧・SE と BGM の音量の初期値・BGM のフェードと待ち時間・戦闘の曲の表・連鎖の音程・`ENEMY_HIT_RATE` も持つ・値だけを持ち `oz` も `js/` のほかのファイルも import しない・音を鳴らさない）・`SOUND_FILES`（L8-13。`ready`・`battleStart` は今はどちらも仮に行動終了の音のファイル（`turnEnd.wav`）・`win` は敵を倒したときの音）・`BGM_FILES`（L37-38。`SOUND_FILES` と名前を重ねない）・`SE_VOLUME`・`BGM_VOLUME`（保存の初期値として `settingsStore.js` が使う）・`BATTLE_BGM`（敵の種類によらず同じ）・`ENEMY_HIT_RATE`（L69-71。表にない敵は 1）・`BGM_TIMING`（`rageFadeMs` を含む）・`CHAIN_PITCH`（1枚ごとの半音の数と上限）。mp3 と wav の別・オーガ 0.7 は値（コードにある。`soundConfig.js:16-34`・`75`）なので書かない。「`turnEnd` の名前はなくなった」は消すだけ（経緯） |
    | E-L465 | `tools/makeSounds.mjs` | 食い違い: 元の資料 L465 の「仮の効果音（WAV 16bit モノラル）のうち `win`・`lose` を除いたものを合成」は、コードと食い違う。`tools/makeSounds.mjs` の `RECIPES`（L192-224）は flip・place・discard・release・chain・turnEnd・block・castleHit・enemyHit・heal の wav だけを作り、`start`・`giantAttack`・`dragonClaw`・`dragonBreath` など（`soundConfig.js:30-33` の mp3）も作らない。先頭のコメント（L2「`win`・`lose`・`start` などの mp3 は作らない」）はコードと合う（先頭 L3-4 に実行は `node tools/makeSounds.mjs`（外部パッケージ不要）・ゲームの実行時には読まない）。「もとから」に数えず、下の「発注者に確かめる箇所」に挙げた。このファイルは変えていない |
    | E-L469 | `js/main.js`（起動の手順・シーンを作る関数と渡し合い・`createResult`・`createBoard`・`createResumedBoard`・`createDebugBoard`・`createDebugMenu`・写し `debugRules`・最初のシーン・レイヤー・`virtualPad`・`debug`・`fpsVisible`） | もとから: 先頭（L2-4）・`createBoard`（L40-44）・`createResumedBoard`（L54-56）・`debugRules`（L64-65）・`createDebugBoard`（L70-72）・`createResult`（L82-84。盤面から攻防の演出のシーンを通して呼ばれる・`target` の `game`・`battleLayout`・`bests`）・`createHowTo`・`createMenu`・`createBoardMenu`（L111-113。`BoardMenuTarget` を受けて強化タブを足す）・`createDebugMenu`・`createTitle`（L129-130）・`createBoot`・`config`（L152-157。最初のシーンは BOOT・レイヤー・`virtualPad`・`debug`）・末尾の準備（L170）・`Engine.fpsVisible = false` のコメント（L176）。「ふつうの盤面は `rules` を渡さず、いつも `RULES`」は `BoardScene.js` の `BoardOptions.rules`（T14） |
    | E-L470 | `js/scenes/BootScene.js` | もとから: 先頭（L2-4。最初の入力を受ける画面（黒い背景と「TAP SCREEN」）・入力で次の画面へ進む・「DEBUG MODE」のレイヤー）・`BootOptions.next`・`draw`。進む先はタイトル画面: `js/main.js` の `createBoot`（L145）・`config` の `scene`（L155）。決着後に BOOT へ戻らない: `config` の `scene`（L155） |
    | E-L471 | `js/ui/virtualPadConfig.js`・`js/ui/virtualPadView.js`（「使わない予定」は今の事実「使わない」、「1280×720 のときに決めたままで、縦画面では未調整」は今の事実「配置は 1280×720 の画面用で、縦の画面に合わせていない」として移す） | もとから: `virtualPadConfig.js` の `VIRTUAL_PAD_LAYOUT`（L6-7。1280×720 のときに決めた配置のまま・縦画面では未調整・`virtualPad` は `false` で使わない・操作はタップとドラッグだけ）・先頭（L2-3）、`js/main.js` の `config`（L157。`virtualPad: false` で表示も画像の読み込みもしない・今は使わない）、`virtualPadView.js` の先頭（L2-3。バーチャルパッドの画像の読み込みと描画）。`virtualPadView.js` には同じ文を重ねて書かない |

    **発注者に確かめる箇所**

    | 振り分けの表の行 | 資料の今の文 | 移し先と書く文の案（または消す案） | 確かめる理由 |
    | --- | --- | --- | --- |
    | E-L451 | 「子・亡者 +5」（足す数は `MINION_STEP`） | `debugTab.js` の `MINION_STEP` のコメントの「子スライム +5」を「子・亡者 +5」に直す案／変えない案 | 既存のコメントが `debugText.js:264-269` のボタンの文字と食い違う |
    | E-L465 | 「仮の効果音（WAV 16bit モノラル）のうち `win`・`lose` を除いたものを合成して `assets/sounds/` に書き出す（`win`・`lose` は発注者が用意した mp3）」 | 消す（`tools/makeSounds.mjs` の先頭のコメントは変えない） | 資料の記述がコードと食い違う（`RECIPES`（L192-224）は `start`・`giantAttack`・`dragonClaw`・`dragonBreath` なども作らない）。先頭のコメント（L2）はコードと合う |

    （ほかに要件3に当たる箇所は見つからなかった。C47a の「低い点は更新しない」はタスク15で挙げ、タスク16 #60 で採られ、タスク17 で `bestScores.js` の `updateBestScores` に書いた。C53b の「はじめる」の文もタスク16 #53 で採られ、タスク17 で `TitleScene.js` の `startGame` に書いた。既存のコメントは変えていない）。
    **要件4の「次の作業で移す」**: なし（このタスクの行に要件4のファイルへ移す決まり・手順はなかった。D2b のボタンの位置（`layout.js:152`）だけが要件4（消すだけ）で、橙の色は `titleView.js` の `RESUME_FILL`（L28）にもとからある。D5c の 20 行・56・1208 と D5e の位置は値で、`debugLayout.js`・`debugText.js`（T13）の側）。
    **開発資料の更新予定**: なし（資料本体に影響する点は見つからなかった）。
    **構文チェック**: `.js` を変えていないので行っていない。確認した差分: `git diff --numstat -- js/` は空。
    **修正（1回目）**: 挙げたコードの行を開いて確かめて直した。(1) 要件4のファイルは `layout.js` だけにした（`titleView.js`・`debugLayout.js` は要件4ではない）。(2) D2b の橙の色は `titleView.js` の `RESUME_FILL`（L28）にもとからある、要件4（消すだけ）はボタンの位置（`layout.js:152`）だけにした。(3) D5h の置き場を `troopBakes.js` の `TroopBakeSet` のコメント（L20-22）にした。(4) D11f・E-L462 の止まる範囲を `dragScroll.js` の `offset`（L15）・`max`（L10・L13）にした。(5) E-L448 の「一覧の順に詰める」を `Game.js` の `takenUpgradeRows`（L457）・`upgrades.js` の `takenUpgradeRows`（L88）にした。(6) E-L470 の「進む先はタイトル画面」を `main.js` の `createBoot`（L145）・`config` の `scene`（L155）にした。(7) `virtualPadConfig.js` は L7 にした。(8) D4b の「`Engine.debug` を読むのは…だけ」と E-L449 の各タブの部品を「コードにだけある」に足した（行・作業内容・5章）。(9) C47a・C53b・D5l の行の頭を「もとから（一部はタスク17 #60／#53／#42 で書いた）」にし、まとめと合わせた。(10) D4b・E-L459 の `writeSuspend` を L18-21 にそろえた。`.js` は変えていない。
    **修正（2回目）**: 挙げたコードの行を開いて確かめて直した。(1) `debugTab.js` の `MINION_STEP`（L43）のコメント「「子スライム +5」」が、ボタンの文字「子・亡者 +5」（`debugTab.js:200` の `minionAddText(MINION_STEP)`・`debugText.js:264-269`）と元の資料 L451 と食い違うので、E-L451 の行で「もとから」から外して食い違いとして書き、「発注者に確かめる箇所」に表で1件挙げ、作業内容の3つめの箇条と5章の要件3の記載を直した（既存のコメントは変えていない）。(2) D4c の `debugModeView.js` を T13 の範囲にした。(3) C46 の `settingsStore.js` の先頭を L2-4 にした。(4) C47a の `js/main.js` を末尾の準備のコメント（L170）にし、`BEST_DEFAULTS` を `defaults` に足すことのコメントは `bestStore.js` の `BEST_DEFAULTS`（L12-16）で足りると書いた。(5) D11f の `dragScroll.js` の先頭を L2-3 にした。(6) D5l の行の末尾を「#42 で書いたのは戦闘の記録の句（`debugControls.js:64`・`:82`）。ほかの中身は T7 の受け持ちでもとから」にし、作業内容の2つめの箇条と5章の D5l の記載もこれに合わせた。(7) 作業内容の1つめの箇条を「`T15` がある51行」にした。`.js` は変えていない。
    **修正（3回目）**: 挙げたコードの行を開いて確かめて直した（作業記録だけの直し）。(1) E-L465 の行の「同じ中身がある」を、元の資料 L465 の「`win`・`lose` を除いたものを合成」が `tools/makeSounds.mjs` の `RECIPES`（L192-224。`start`・`giantAttack`・`dragonClaw`・`dragonBreath` なども作らない）と食い違い、先頭のコメント（L2）はコードと合うという説明に書き換え、「発注者に確かめる箇所」に E-L465 を1件足した（消す案。コメントは変えない）。作業内容の3つめの箇条と5章のタスク28の項目の件数（食い違い・要件3）を2件にした。(2) D5i の項目 ID の確かめ先を `debugRuleItems.js:206`・`:218-231` にした（`slime.split.percent` は L206）。(3) E-L448 の行の1回目の「「まだ強化を取っていません」・」を消した（`Game.js:457`・`upgrades.js:88` にこの文は無く、置き場は `upgradeText.js` の `takenUpgradeLines`（T13））。(4) 「発注者に確かめる箇所」の表の後ろの段落の C47a・C53b を「タスク16 #60／#53 で採られ、タスク17 で書いた」の形にそろえた。`.js` と `tools/` は変えていない。
    **修正（4回目）**: 作業内容の1つめの箇条に、`tools/makeSounds.mjs` は先頭と `RECIPES`（L192-224）を読んだこと・`grep` で `Storage.set` の呼び出しも確かめたことを足し（開いたファイル・関数の列挙は修正（5回目）で「今ある所」を開いて確かめた、の書き方にした）、2つめの箇条を「タスク16で採否が決まったもの」にし、E-L464 の mp3 と wav の別を2つめの箇条と5章で「コードにだけある」から値の側へ移し、値の列挙から「ページ数」を外した。`.js` と `tools/` は変えていない。
    **修正（5回目）**: 作業内容の1つめの箇条の開いたファイル・関数の列挙をやめ、表の各行の「今ある所」（他タスクの印のものはその置き場）を開いて確かめた、の書き方にした。5章の `grep` の対象を1つめの箇条とそろえ（`Storage.set` を足し、`TROOP_SLIDER`・`TURN_SLIDER` は開いて確かめたものとして分けた）、2つめの箇条を「＝#60 で書いた」にした。`.js` と `tools/` は変えていない。

### タスク29: 突き合わせ（要件4の「次の作業で移す」の一覧）
*   **作業内容** :
    *   振り分けの表でタスク欄に `T29` がある行と、タスク1〜28の欄で要件4として挙がった箇所を集め、資料の今の文（`git show d5dd8cc:PROJECT_ARCHITECTURE.md` の行。実際にその文がある行だけを出典に挙げた）と移し先の見当を下の表に挙げた。タスク1〜28の欄・振り分けの表の最終の扱いに従い、「消すだけ」・「もとから」・「書き足した」に変わったものは入れていない（下の「含めなかったもの（主なもの）」。全件は挙げていない）。
    *   `.js` は変えていない（要件4のファイルは変えていない。D7f の確かめで `intentView.js:479` だけを開いた）。守る側の置き場として `js/scenes/soundCues.js`・`js/anim/troopRoster.js`・`js/anim/battleDirector.js`・`js/anim/figureDash.js`・`js/rules/config.js`・`js/rules/columnMarks.js` を `grep` で確かめた（`ENEMY_ATTACK_SE` の「引き方は enemyShows.js の enemyAttackShow と同じ」は `soundCues.js` の L149 に、`keep` は `troopRoster.js` の `chargePoints` に、`enemyPace(...).stopScale` は `battleDirector.js` の L70 に、`DASH_STYLES` の import は `figureDash.js` の L6 に、敵の種類・列の印の手順のブロックは `config.js` の L3・`columnMarks.js` の L6 にある）。
    *   移し先は見当で、現場設計が次の作業の REQ に書き写す。座標・大きさ・敵ごとの値は挙げていない。

    **次の作業で移す（要件4のファイルへ・要件4のファイルが守る側のもの）**

    | 振り分けの表の行 | 資料の今の文（元の資料の出典の行） | 次の作業で移す（移し先の見当） |
    | --- | --- | --- |
    | B25f | 「群れの体は長い方の辺を `HORDE_PLACES` の `size` にして描くので、縦横比が変わっても大きさの決め方は同じ」（L54。うり坊の括弧の中） | `hordePlaces.js` の `HORDE_PLACES` の `size` のコメント |
    | B30b | 「画面は上から「戦闘」（`BATTLE_H`）・「行動のゲージの帯」（`layout.js` の `ACTION_BAR_H`）・「ソリティア」（残り）で、最上段（戦闘）の高さは `js/view/layout.js` の `BATTLE_H`（1つだけ）で決まり、ほかの段の位置・大きさはそこと `ACTION_BAR_H`・画面の大きさから計算する」（L59） | `layout.js` の `BATTLE_H`・`ACTION_BAR_H` と配置を作る関数のコメント |
    | B30d | 「帯と絵の手前の範囲 `front`（…）は `minionPlaces.js` の `createFigureBands` が親の絵の矩形・当たる高さから作り、`layout.js` が `createHordePlaces` へ渡す」「群れと親の絵は別々の表の行で描く」（L59） | `minionPlaces.js` の `createFigureBands`・`layout.js` の群れの配置を作る所・`hordePlaces.js` の `createHordePlaces`（引数 `figureBands`） |
    | B30m | 「当たりは手前の枠から調べる」（手札の枠。L59）。L382 の「`hitTest` は手札の枠の数を受け、手前の枠から調べる」も同じ | `layout.js` の `hitTest` |
    | B30p | 予告の札のうち、ファイルをまたぐ3つ。「札の並び全体を合計の幅で中央にそろえ、右端からはみ出すときは左へ寄せる（`intentView.js` の `drawSplitIntent`。札の間は `layout.js` の `INTENT_MINION_GAP_X`。「+」は `battleText.js` の `intentMinionJoinText`）」・「札の下端は左上の人数の表示の枠の下端にそろえる…」・「`gap: null` の札は体が縮んでも下がらない（`enemyFigures.js` の `intentFollowsBody`・`figureScale.js` の `scaledIntentY`）」（L59） | `intentView.js` の `drawSplitIntent`（札の間・「+」）、`layout.js` の札の位置（札の下端）、`enemyFigures.js` の `intentFollowsBody`（`figureScale.js` の `scaledIntentY` を参照） |
    | B30r | 「…は待つ間、…上と下の2つの帯に控える（…`minionPlaces.js` の `createMinionPlaces` が絵の矩形・`groundY`・`contactTop`・`contactBottom` から作る（帯と `front` は `createFigureBands`。帯で並ぶ群れ（…）も同じ関数を使う）。剣の通り道に控えない）」（L59） | `minionPlaces.js` の `createMinionPlaces`・`createFigureBands` |
    | B30f（E-L382） | 「…群れの並び（群れの矩形の中の、`campSlots.js` の `campSlot` による R2 列。帯で並べる群れ（…）は親の絵の上下の帯の `bandSlot`。HP の数によらず番号ごとに位置が決まる。…）…」「同じフォルダの `campSlots.js`（R2 列の式を味方の兵と共有するため）…を import する」（L382）。`campSlots.js` 側は先頭と `campSlot` にもとからある | `layout.js` の群れの並び（`hordeSlots`・`minionSlots`）と先頭（`campSlots.js` を import する理由） |
    | C35h | 「`ENEMY_SHOWS` の列 `swordsReturn` が真の敵では、絵の本体に当たった剣は消えず、当たる位置の手前で止まり…すべての段の後に使われなかった兵と一緒に城へ帰る」（L111。L227 に「`ENEMY_SHOWS` の `swordsReturn`」）。`troopRoster.js` の `chargePoints` の `keep`・`enemyBody.js` の `swordsReturn` 側は書いてある | `enemyShows.js` の列 `swordsReturn`（`enemySwordsReturn`）のコメント |
    | C38c2 | 敵の種類を足す手順（ルール層。L130）のうち、「…`battleText.js` の `VARIANT_LABELS`、`intentView.js` の `INTENT_ICONS`（予告の札の絵）・`EMPHASIZED_VARIANTS`（赤い札にする中の種類）、`intentParts.js`（予告の攻撃の側・防御の側の分け方）」。行動の `kind` が新しいときは「…`battleText.js` の `ACTION_LABELS`・`AMOUNTLESS_KINDS`…」（条件つき） | `js/rules/config.js` 先頭の「足すときに書き足す所（敵の種類）」に、上の `battleText.js`・`intentView.js`・`intentParts.js` への行を足す（「行動の決まりが新しいときは」「行動の `kind` が新しいときは」の条件つきの行） |
    | C38e | 敵の種類を足す手順（演出。L132）: 「`enemyShows.js` の `ENEMY_SHOWS` に1行（体の見せ方・攻撃の見せ方（`ATTACK_SHOWS`。駆け寄るなら `dash` と `battleAnimConfig.js` の `DASH_STYLES` の項目）・大きな一撃 `heavy`・ための動き `charge`・群れの体がための姿勢を見せるか `hordeCharge`（必須。…）・当たるとへこむか `dents`・動きの速さと止めの長さ `pace`（必須）・本体に当たった剣を城へ帰すか `swordsReturn`（必須。…））。`pace` は `battleAnimConfig.js` の `ENEMY_PACES` の名前（…出る・進む・城に当たる動きの長さの倍率とヒットストップの長さの倍率）」 | `config.js` 先頭の「足すときに書き足す所（敵の種類）」に `enemyShows.js`・`battleAnimConfig.js` の行を足す |
    | C38f | 敵の種類を足す手順（絵。L133）: 「絵の敵は `enemyFigures.js` の `ENEMY_FIGURES` に1行（高さ・足元を地面から持ち上げる量 `lift`（必須。…）・シールド（張らなければ `null`）・当たる位置・口・予告の札・`minScale`・シールドの印の上限 `shieldMax` と残りの数の数字の位置 `shieldCount`（どちらも必須。ターンをまたいで防御を溜める敵だけ値を持ち、ほかは `null`））、群れの敵は `hordeSkins.js` の `HORDE_SKINS` に1行と、…`hordePlaces.js` の `HORDE_PLACES` に同じ識別子で1行（兵の大きさ・群れ・攻撃の陣地・守りの陣地の範囲。標準なら `null`。全行に必須の列 `bands`＝真なら群れを親の絵の上下の帯に並べ、`area: null`・帯と絵の手前の範囲は親の絵の矩形から `createFigureBands` で作る）」。末尾の「どちらもスプライトの…が要る」は `config.js` の手順のブロックに書いてある（T1） | `config.js` 先頭の「足すときに書き足す所（敵の種類）」に `enemyFigures.js`・`hordeSkins.js`・`hordePlaces.js` の行を足す |
    | C38i2 | 猪の親子（L139・L140）: 「`enemyShows.js` の `ENEMY_SHOWS` で `body: 'brood'`…」「親は `enemyFigures.js` の `ENEMY_FIGURES` に1行、子は `hordeSkins.js` の `HORDE_SKINS` と `hordePlaces.js` の `HORDE_PLACES`（子の大きさ・群れの範囲（`area`。…高さ `area.h` は任意…）・攻撃・守りの陣地）に同じ識別子で1行」 | `config.js` の敵の種類のブロックの「親と子」の行に足す |
    | C38j2 | 子を持つ敵スライム（L144〜L146）: 「`enemyShows.js` の `ENEMY_SHOWS` の行の `swordsReturn`（必須の列）は `false`…」「その敵は `enemyFigures.js` の `ENEMY_FIGURES` に絵の行を持つこと（…）。`minionSkins.js` の `MINION_SKINS`（子の絵）と `minionPlaces.js` の `MINION_PLACES`（子の大きさだけ。待つ場所は絵の矩形 `rect` と当たる高さから決まる上下の帯で、余白は `MINION_BAND_MARGIN`）に同じ識別子で1行。…`HORDE_SKINS` には足さない（足すと群れの敵として描かれる）」「`battleText.js` の `MINION_LABELS`（子の名前。ターンの始まりの文字）」 | `config.js` の敵の種類のブロックの「子」の行に足す。「足すと群れの敵として描かれる」は `minionSkins.js` の `MINION_SKINS` のコメントにも（E-L385） |
    | C38k2 | ネクロマンサー（L150・L151）: 「…`enemyFigures.js` の `ENEMY_FIGURES`・`minionSkins.js` の `MINION_SKINS`・`minionPlaces.js` の `MINION_PLACES`（子の大きさだけ。待つ場所は上下の帯で絵の矩形から決まる）に同じ識別子で1行。…`HORDE_SKINS` には足さない」「…`battleText.js` の `MINION_LABELS`。…」「`enemyShows.js` の `ENEMY_SHOWS` の `swordsReturn`（必須。本体に当たった剣を城へ帰すなら `true`。…）」 | `config.js` の敵の種類のブロックの「亡者」の行に足す |
    | C38l2 | 溜め（ゴーレム。L155・L156）: 「`enemyFigures.js` の `ENEMY_FIGURES` の列 `shieldMax`（印の上限）・`shieldCount`（数字の位置）に値を書く（必須の列。ほかの敵は `null`）」「`ENEMY_SHOWS` の行に、体当たりの駆け寄り（`dash`）・大きな一撃（`heavy`）・身をかがめるのための動き（`charge`）を書く…」 | `config.js` の敵の種類のブロックの「溜め」の行に足す |
    | C38m2 | 兵器の段（L160・L161）: 「`siegePlaces.js` の `SIEGE_PLACES` に同じ識別子で1行（…予告の札を下げる量 `intentDy`。行がないのに兵器を持つ敵を描くと Error）。群れの敵なら `hordePlaces.js` の `HORDE_PLACES` で兵器の場所を空けるように群れの範囲と陣地を決める」「`ENEMY_SHOWS` の行はふつうの敵と同じ。兵器の撃つ段は `enemyShows.js` の `SIEGE_SHOW`（…）で全敵共通」 | `config.js` の敵の種類のブロックの「兵器の段」の行に足す |
    | C38n2 | 列に印を付ける敵（L163）: 「新しい印の種類は…`battleText.js` の `MARK_LABELS`・`MARK_CALL_LABELS` に1行」 | `js/rules/columnMarks.js` 先頭の「足すときに書き足す所（列の印の種類）」に `battleText.js` の行を足す |
    | D10g | 「この動きの速さ・止めの長さ・音の高さは敵の種類ごとの表（`ENEMY_SHOWS` の `pace`・`ENEMY_PACES`・`ENEMY_HIT_RATE`）の値…」「…駆け寄り（`dash`。…見せ方は `DASH_STYLES`。…）…」「…ための動きを見せる敵（…（`ENEMY_SHOWS` の `hordeCharge`）は並んでいる群れの体の全員が…`TroopSwarm.applyChargePose`）…」（L227）。守る側の `soundConfig.js` の `ENEMY_HIT_RATE` は書いてある | `enemyShows.js` の `pace`（`ENEMY_PACES` の名前・音の高さは `soundConfig.js` の `ENEMY_HIT_RATE` を敵の種類で引く）・`dash`（`DASH_STYLES` の項目名）・`hordeCharge`（`troopSwarm.js` の `applyChargePose` を参照） |
    | E-L342 | 「敵の種類ごとの動きの速さ・止めの長さの倍率の表（`ENEMY_PACES`。…）を持つ」「駆け寄りの見せ方（行き・戻りの長さと跳ね・進み方）は別の凍結した表 `DASH_STYLES`（…）で持つ」（L342）。「見せ方の値は `battleAnimConfig.js` の `DASH_STYLES`」（L352。`figureDash.js` が読む。`figureDash.js` の import にある） | `battleAnimConfig.js` の `ENEMY_PACES`（`enemyShows.js` の `pace` が引く名前）・`DASH_STYLES`（`enemyShows.js` の `dash` の項目名。`figureDash.js` が読む） |
    | E-L344 | 「各行は動きの速さと止めの長さの名前（`pace`。必須。`ENEMY_PACES` の名前）を持ち、引く関数 `enemyPace` がある」「…攻撃の見せ方ごとの駆け寄りの見せ方の名前（`dash`。`DASH_STYLES` の項目名。駆け寄らないものは `null`）…」「兵器の撃つ段を大きな一撃にする表 `SIEGE_SHOW`…（敵ごとでなく全敵共通）」（L344）。「攻防の前の写しの敵の種類から止めの長さの倍率（`enemyShows.js` の `enemyPace(before.enemyTypeId).stopScale`）を引き、ヒットストップの並びを作る `createHitStops` に渡す」（L363。引くのは `battleDirector.js`）。「…（`ENEMY_ATTACK_SE`。…引き方は `enemyShows.js` と同じ）…」（L455。`soundCues.js` のコメントにもとからある）。表の列 `swordsReturn`（L111・L344。`troopRoster.js` の `chargePoints` の `keep` に渡る） | `enemyShows.js` の `ENEMY_SHOWS`・`enemyPace`・`SIEGE_SHOW` のコメント（`pace` は `ENEMY_PACES` の名前・`dash` は `DASH_STYLES` の項目名・`swordsReturn` は `troopRoster.js` の `keep`・`soundCues.js` の `ENEMY_ATTACK_SE` は同じ引き方・`battleDirector.js` が `enemyPace(...).stopScale` を引く・`SIEGE_SHOW` は全敵共通） |
    | E-L382 | 「…`layout.js` は呼ぶだけ」（`createEnemyFigures`・`createDefeatLayout`。`createSiegePlaces`・`createMinionPlaces`・`createFigureBands`・`createHordePlaces` も呼んで渡す）・「…`BattleLayout.enemy`（…）は、いまは layout.js の中で敵の回復の量の表示の位置（…）の基準にだけ使い、外からは読まない」・「札の基準の位置で、右端からはみ出すときは `intentView.js` が左へ寄せる。札の下端は人数の表示の枠の下端にそろえる」・「ブロックの数はシーンが渡す…」（金貨のゲージ・行動のゲージの帯）・「中央の TURN の区画…を含み、盤面の `Layout` の `turnHitTest(x, y)` で当たりを答える。`hitTest` には混ぜない」・「結果の画面の配置は `resultLayout.js` が持つ」（L382）。`hitTest` が手札の枠の数を受け手前の枠から調べるのは B30m、`campSlots.js` を import する理由は B30f に挙げた | `layout.js` の先頭と各関数のコメント |
    | E-L384 | 「…`HORDE_PLACES`（`HORDE_SKINS` と同じ識別子。標準なら `null`）…」「帯と絵の手前の範囲 `front` は `createHordePlaces` の引数 `figureBands` から受け取り、配置 `HordePlace` の `bands`・`front` に持つ」（L384） | `hordePlaces.js` の `HORDE_PLACES`・`createHordePlaces`・`HordePlace` のコメント |
    | E-L385 | 「群れの敵の表 `HORDE_SKINS` とは別（足すと群れの敵として描かれる）」（L385） | `minionSkins.js` の `MINION_SKINS` のコメント |
    | E-L386 | 「…`createFigureBands(typeId, { groundY, fieldH, contactTop, contactBottom, rect })`（型 `FigureBands`。帯で並ぶ群れの敵（…）も `layout.js` 経由で使う）…」「…`isMinionInFront(front, homeY, x)`（第2引数は、子は家の足元の y、帯で並ぶ群れの手前の範囲の判定では地面の上のいまの足元の y）。`layout.js` が呼ぶ」「…`createMinionPlaces`（帯と `front` は `createFigureBands` に任せる）…」（L386） | `minionPlaces.js` の `createFigureBands`・`isMinionInFront`・`createMinionPlaces` のコメント |
    | E-L389 | 「…札が体の縮みについて下がるか（`intentFollowsBody`＝`gap` が `null` でない）…」「`layout.js` が呼ぶ」（L389）。`gap: null` の札は体が縮んでも下がらない（`figureScale.js` の `scaledIntentY`）は L59（B30p と同じ） | `enemyFigures.js` の `intentFollowsBody`・`createEnemyFigures` のコメント |
    | E-L391 | 「大きさ・並ぶ場所は `hordePlaces.js` の `HORDE_PLACES`（同じ識別子）で決める」（L391） | `hordeSkins.js` の `HORDE_SKINS` のコメント |
    | E-L392 | 「…行がないのに兵器を持つ敵を描くと Error」「…組み立て（`createSiegePlaces({ groundY })`。…`layout.js` の `BattleLayout.siegePlaces` に持たれる）」（L392） | `siegePlaces.js` の `SIEGE_PLACES`・`createSiegePlaces` のコメント |
    | E-L404 | 「出す側の判定は `intentParts.js`」「内訳・合計の文字は `scoreText.js`」「結果の画面の文字は `resultText.js`」「溜めの数字の文字は `stockCountText`」（L404。`stockCountText` を使うのは `shieldCountView.js`） | `battleText.js` の先頭と `stockCountText` のコメント |
    | E-L424 | 「札と始まりの文字が共用する」（L424。`intentParts` の判定） | `intentParts.js` の `intentParts` のコメント |
    | E-L425 | 「子を持つ敵（`minionSkinOf` に行のある敵）…」「…印の札は `drawMarkBadge`（札の色と絵は `markLooks.js` から）で描く」「札と数え下ろしの高さは、背の低い絵の敵では絵の上端から `gap` 上。体が縮む…は `scaledIntentY` で下がる」（L425） | `intentView.js` の `drawEnemyIntent`・`drawSplitIntent`・`drawMarkBadge` のコメント |

    **含めなかったもの（主なもの。全件は挙げていない。最終の扱いが変わったもの・消すだけのもの）**: B30l の「山札・捨て札・手札の行は帯のすぐ下から」（タスク11の欄は「タスク29が拾う」と書いたが、タスク25の欄で位置として要件4（消すだけ）にした）。B30h の「激昂」の文字の小数第1位（タスク25で消すだけ）・`turnHit`（値）。B30s の偶数・奇数で上の帯・下の帯（消すだけ）。B30t の `isMinionInFront` の決まりそのもの（`minionPlaces.js`。消すだけ。E-L386 の第2引数の意味は上の表に挙げた）。タスク24の E-L343（`DEFENSE_SHOWS` の値。消すだけ）。B30y の「人数の表示は押せない部品」（タスク25で `drawTroopCounter` に書き足した）。B30e の `CONTACT_HALF_H`・B30ac の高さ・E-L433 の枠の幅・B30j の `ACTION_STATUS_GAP`・E-L378 の `spriteScaledRect`・B31e の大きさ・B30x の印の上限と数字の位置・B31d の怒りマークの位置・D7d の予告の文字の例・D2b のボタンの位置は値・位置（消すだけ）。

    **発注者に確かめる箇所**: 1件（要件3）。

    | 振り分けの表の行 | 資料の文（元の資料の出典の行）と今のコード | 案 | 理由 |
    | --- | --- | --- | --- |
    | D7f | 資料の今の文は元の L224 の「兵器が出たターンの兵器も、フェーズの始まりと同時に上から落ちて現れる（`siegeArrival.js`。それまでは兵器の絵・ゲージ・札は出さない）」。事実は、タスク16 #61 で採り、タスク17 で絵（`siegeView.js`）とゲージ（`boardView.js` の `topGaugeValues`）に書いた。札は `battleStageView.js:64` → `intentView.js:479` が `siege !== null` だけで描くので、`body.visible` が偽の間も出るように見える（`boardView.js:70-73` の `siegeValues` は兵器がある限り null でない） | 札も隠すのが仕様ならコードの直しが要る（今回はしない。申し送り）／札は出してよいなら資料の文の「札」を外したと記録する | 資料の文とコードの食い違い |

    **開発資料の更新予定**: なし。
    **構文チェック**: `.js` を変えていないので行っていない。確認した差分: `git diff --numstat -- js/` は空。
    **修正（1回目）**: 挙げたコードの行を開いて確かめて直した。(1) E-L342 の行の引用から「標準 `normal`・オーガ `slow`」を外し（C38e と同じ扱い）、C38k2 の行から「ネクロマンサーは `true`」の例を消した。(2) 「含めなかったもの」の見出しと1つ目の箇条の紹介を「主なもの」（全件は挙げていない）にした。(3) D7f は「次の作業の前に確かめること」の区分をやめ、「発注者に確かめる箇所」の表に1件挙げた（`battleStageView.js:64`・`intentView.js:479`・`boardView.js:70-73`・`:92` を開いて確かめた）。5章の記載も合わせた。`.js` は変えていない。
    **修正（2回目）**: 表の「資料の今の文」を `git show d5dd8cc:PROJECT_ARCHITECTURE.md` の元の行と1つずつ照らして直した。(1) C38i2（L140）の引用から「猪の親子は `bands: true` で `area: null`、親の絵の上下の帯に並べる」を外して「…」にし、「高さ `area.h` は任意」の後の句も「…」にした。(2) 文の途中を省いた所に「…」を入れた: C38e（L132。`hordeCharge`・`swordsReturn` の「今は〜」の句、`ENEMY_PACES` の標準・オーガの名前）・C38f（L133。`lift` の「ふつうは 0」、「大きさ・並ぶ場所は」）・C38j2（L145。「子は絵の足元から生まれる」、子のスプライトの文）・C38k2（L150・L151。スプライトの文、ネクロマンサーの「亡者」・`true` の例。L150 の省いていたファイル名と `MINION_PLACES` の括弧は元の文のとおりに戻し、「亡者」は特定の敵の値なので外した）・C38m2（L161。`SIEGE_SHOW` の括弧）・B30d（L59。`front` の座標）・D10g（L227。`DASH_STYLES` の後の句）・E-L342（L342。`ENEMY_PACES` の括弧の中）・E-L382（L382。`enemyHealText` の括弧）。(3) 元の文と言い方が違っていた B30r（L59）と B30f（L382）の引用を元の文の形に直した。(4) 作業内容の2つめの箇条の括弧を「要件4のファイルは変えていない。D7f の確かめで `intentView.js:479` だけを開いた」にした。読み直して、表に座標・大きさ・敵ごとの値が残っていないことを確かめた。追って、(5) どの敵がどの見せ方・値を持つかを示す敵の名前も引用から外して「…」にした（D10g の「狼の群れ」（`hordeCharge` を持つ敵）、B30r・B30f・E-L386 の「猪の親子のうり坊」（帯で並ぶ群れ）、B30r の「子スライム・亡者」（帯に控える子）、E-L425 の「スライム」（体が縮む敵））。各行の頭の「猪の親子」「ゴーレム」などは元の資料の手順の項目の呼び名で引用ではなく、C38k2 の移し先の「亡者」は `config.js` のブロックの行の呼び名なので残した。(6) 文の始め・終わりを省いた引用にも、省いた側に「…」を付け、全部の行でそろえた（B30p・B30f・C38c2・C38i2・C38j2・C38k2・C38l2・D10g・E-L344・E-L382・E-L384・E-L386・E-L389・E-L392・E-L425。C38j2 の L144・C38k2 の L151 の頭の `enemyShows.js` の、E-L344 の L363 の文は元の文のとおりに戻した）。5章のタスク29の項目は変える所がなかった。`.js` は変えていない。
    **修正（3回目）**: E-L342 の2つめの引用に、省いていた「（行き・戻りの長さと跳ね・進み方）」を元の L342 のとおりに戻した（敵ごとの値ではない）。B30b の引用の『』を元の L59 と同じ「」に戻した。C38m2 の行の頭から「侵略軍。」を外した（元の見出し L158 に侵略軍の名前は無い）。C38j2 の「`ENEMY_SHOWS` の行の `swordsReturn`（必須の列）は `false`…」は、子を持つ敵を足すときの手順の値（その種類の敵に共通の決まり）で、特定の敵の値ではないので残した。C38k2 の『ネクロマンサーは `true`』は特定の敵の例なので外した。表の引用を「…」で区切った各片が元の文にそのままあることを、元の文と1つずつ照らして確かめた（違いは、元の L132・L133 の太字の印 `**` を引用に写していないことだけ）。`.js` は変えていない。

### タスク29b（追加）: 突き合わせで挙がった確かめる箇所の反映
*   **作業内容** :
    *   発注者に確かめる箇所（タスク21・23・27・28・29の欄）の8件を、次の表にまとめて見せた。

    | # | 箇所 | 中身 | 推奨 |
    | --- | --- | --- | --- |
    | 1 | C8b | 資料の「出来事の `heal` は画面では『修理』」の対応が、ソースにも新しい資料にも無い（新しい資料の3章は「ゲージ `heal`＝修理」だけ）。 | **書く**：新しい資料の3章の対応の行を「ゲージ・出来事の `heal`＝修理」にする |
    | 2 | E-L269 | 資料の「`Game.js` は中断データのファイル（`suspendData.js`）を import しない」。事実は正しいが、ソースのどこにも書いていない（守る側は `Game.js`）。 | **書く**：`Game.js` の先頭のコメントに「`suspendData.js` は import しない」を足す（先頭の責務定義が3行を超えるならクラスのコメントへ） |
    | 3 | E-L318 | 資料の「HP・攻撃・防御を決める DEBUG の操作は1体のポイントの倍数に合わせる」。実際は攻撃・防御だけで、HP の操作は倍数に合わせない（コードと食い違う）。攻撃・防御の分は `planChosenIntent` の側に書いてある。 | **消す** |
    | 4 | `troopExtras`（タスク23） | 既存のコメント `battleDirector.js` の `BattleLook.troopExtras` が「表示は後のタスク」のまま。実際はもう「+◯」として表示している（予定の言い回しが古くなっている）。 | **直す**：「表示は後のタスク」を「表示は人数の右下の「+◯」」にする |
    | 5 | E-L442 | 既存のコメント `BattleShowScene.init` の「群れの敵の配置は `troopsFor` で引く」。誤りではないが、子を持つ敵・ふつうの敵の場合に触れていない。 | **変えない** |
    | 6 | E-L451 | 既存のコメント `debugTab.js` の `MINION_STEP` が「『子スライム +5』ボタン」のまま。実際のボタンの文字は「子・亡者 +5」。 | **直す**：「子スライム +5」を「子・亡者 +5」にする |
    | 7 | E-L465 | 資料の「効果音の合成ツールは `win`・`lose` 以外を作る」。実際は `start`・巨人やドラゴンの攻撃音なども作らない（ツールの先頭のコメントは正しい）。 | **消す** |
    | 8 | D7f | 資料の「兵器が落ちて現れるまでは、兵器の絵・ゲージ・**札**は出さない」。絵とゲージは隠しているが、**札（予告）は現れる前から出ている**ように見える（コードの食い違い）。 | **申し送り**：「札も隠す」が仕様なら、コードの直しが要るので次の作業へ回す（今回はコードを変えない） |

    **発注者の採否: 全件 推奨どおり（2026-12-01）**

    **反映**:
    *   #1 C8b（書く）: `PROJECT_ARCHITECTURE.md` の3章の対応の行の「ゲージ `heal`＝修理」を「ゲージ・出来事の `heal`＝修理」にした（ほかの行は変えていない）。
    *   #2 E-L269（書く）: `js/rules/Game.js` の先頭の責務定義は2行なので、その末尾に「`suspendData.js` は import しない。」を足した。
    *   #3 E-L318・#7 E-L465（消す）・#5 E-L442（変えない）: 何もしない（資料に書かないだけ）。
    *   #4 `troopExtras`（直す）: `js/anim/battleDirector.js` の `BattleLook.troopExtras` のコメントの「表示は後のタスク」を「表示は人数の右下の「+◯」」にした。振り分けの表では E-L363 の行に記した。
    *   #6 E-L451（直す）: `js/scenes/debugTab.js` の `MINION_STEP` のコメントの「子スライム +5」を「子・亡者 +5」にした。
    *   #8 D7f（申し送り）: 兵器の札を現れる前から出している件。「札も隠す」が仕様ならコードの直し（`intentView.js` ほか）が要るので次の作業へ回す。今回はコードを変えていない。

    **修正**: 監査の指摘で、振り分けの表の採否列に書いた先を足し、2章の要件5にタスク29bを足し、5章に申し送り2件を足した（RES のみ）。
    **構文チェック**: `node --input-type=module --check` で `Game.js`・`battleDirector.js`・`debugTab.js` とも通った。
    **差分の行数**: `git diff --numstat` は `PROJECT_ARCHITECTURE.md` 1/1、`js/anim/battleDirector.js` 1/1、`js/rules/Game.js` 1/1、`js/scenes/debugTab.js` 1/1（追加/削除。本RESを除く）。
    **資料の文字数**（Python の `len`）: 4,292 字（5,000字以内）。3章の対応の行は221字（300字以内）。

### タスク30: 参照の整合と大きさの記録
*   **作業内容** :
    *   **資料の中の参照**: `PROJECT_ARCHITECTURE.md` のバッククォートの中のファイル名・識別子をすべて、`js/` と、`js/` の外の資料・フォルダ（`index.html`・`assets/` の各フォルダ・`tools/`・`PROJECT_CONSTITUTION.md` 3章・`_doc/PROJECT_PHASE_TRANSITION_CLEANUP.md` 4章・`oz/ENGINE_API.md`）の実在と突き合わせた。欠けているものはなかった。
    *   **ソースのコメントの参照**: 「足すときに書き足す所（…）」の参照先8つ（敵の種類・強化の種類・点の項目・行動の決まりの種類・強化の効き方の種類・列の印の種類・中断データの項目・スプライト）は、いずれも該当ファイルの先頭に実在する。「`SPRITE_TABLE`・`CARD_ART_RANGE`・`LOGO_TABLE`・`DIGIT_SPRITES`・`DIGIT_CELL`・`INTENT_CELL` のコメントを参照」「`enemyActions.js` の先頭を参照」「`upgradePreview` のコメントを参照」の参照先も実在する。
    *   **直した1か所**: `js/rules/config.js` の `enemies` の `golem` 行のコメント（L442）の「先頭の「足すときに書き足す所（敵の種類）」の溜めの段を参照」は、先頭のブロックに「溜めの段」という見出しがなく、実際の見出しは「ターンをまたいで防御を溜める敵（ゴーレムのように）を足すとき」の項目だったので、参照先の名前を「「ターンをまたいで防御を溜める敵」の段を参照」に合わせた（コメントだけ。実行される行は変えていない。新しい事実は足していない）。
    *   **開発資料の章を指す参照の `grep`**: `js/` に対し「PROJECT_ARCHITECTURE」「開発資料」「責務リファレンス」「処理フロー」「データ構造」「資料」「責務の持ち主」「ソースの引き方」「層の地図」「N章」を検索した（`ENGINE_API.md` の章番号は対象外）。開発資料の章を指す参照は残っていなかった。ヒットは `card.js`・`piles.js` の先頭の「データ構造」（一般語）、`config.js` の「1章のステージ数」「章ごと」（ゲームの章）、`debugLayout.js:269`・`menuLayout.js:6` のエンジンの資料の章番号（14章・26章）だけ。要件4のファイルの参照で挙げるものもなし。
    *   **資料の文字数**（Python の `len`・UTF-8・改行を含む）: 縮める前 **197,385 字** → 縮めた後 **4,292 字**（5,000 字以内）。
    *   **修正（監査）**: 作業記録の3か所（確かめた範囲の書き方・突き合わせの範囲・完了の記録の章の言い方）を直した。
    *   **構文チェック**: 変更した `js/rules/config.js` を `node --input-type=module --check` で確かめ、通った。`git diff --numstat` は `js/rules/config.js` 1/1。資料は変えていない。

## 5. 懸念事項・要確認ポイント
* **タスク30の目視確認**: 参照の整合で直したのは `config.js` L442 のコメント1か所だけ（「溜めの段」→ 先頭のブロックの実際の見出しの「ターンをまたいで防御を溜める敵」の段）。ゴーレムの `defense` を書かない理由は、そのブロックの「行動の決まりが新しいときは…（防御は行動が持つ量と溜めから決まるので、`defense` は書かない）」の行にあり、参照先が指すのはその項目。このREQで足した「…を参照」28行（`git diff d5dd8cc -- js` の追加行）の参照先は、どれも今のファイルにある（監査で全行を確かめた）。
* **タスク29bの目視確認**: 発注者が全件推奨どおりと答えたので、「書く」「直す」の4件（C8b・E-L269・`troopExtras`・E-L451）だけを反映した。`Game.js` の先頭の責務定義は2行だったので、末尾に1文を足した（3行以内）。コメントと資料の1行の書き足し・書き換えで、実行される行は変えていない。D7f の兵器の札は申し送り（コードは変えていない）。申し送り（今回は変えない）: (a) `js/view/debugLayout.js:83` のコメントが「`enemyMinionButtons`（子スライム +5・子スライムを 0 にする…）」のままで、ボタンの文字「子・亡者 +5」「子・亡者を 0 にする」と食い違う。(b) `js/rules/battle.js:17` の `heal` の説明が「回復ゲージの値」で、3章の約束（`heal`＝修理）の呼び名とずれる。
* **タスク29の目視確認**: 表は振り分けの表の `T29` の行と、タスク1〜28の欄で要件4として挙がった箇所を集め、タスク25の最終の扱い（B30h の小数第1位・B30l の「行は帯のすぐ下から」は消すだけ）・タスク24の E-L343（消すだけ）・タスク25の B30y（書き足した）に従って入れなかった（4章のタスク29の欄「含めなかったもの」）。敵の種類を足す手順（C38c2・C38e・C38f・C38i2・C38j2・C38k2・C38l2・C38m2）は、書き足す先が `config.js` のブロック、足す行が要件4のファイル（`enemyShows.js` ほか）への書き足しなので、次の作業でこれらのファイルがまとまった後に `config.js` の手順のブロックへ足す。C38n2 は `columnMarks.js` のブロックへ。E-L344 の `ENEMY_ATTACK_SE` の「引き方は同じ」は `soundCues.js`（L149）に、C35h の `keep` は `troopRoster.js` の `chargePoints` に、もとからある。D7f の兵器の札は要件3として発注者に確かめる箇所に1件挙げた（`boardView.js:92` の `topGaugeValues` は `body.visible` を見るが、札を描く `battleStageView.js:64` → `intentView.js:479` は `siege !== null` だけで描く。`boardView.js:70-73` の `siegeValues` は兵器がある限り null でない。札も隠すならコードの直しが要る＝今回はしない・申し送り／札は出してよいなら資料の文の「札」を外したと記録する）。`.js` の差分なし。開発資料の更新予定はなし。
* **タスク28の目視確認**: T15 の51行は、E-L451 の `MINION_STEP` と E-L465 を除き、今のコメントにあった（書き足しなし。`.js` の差分なし）。食い違いは2件。`debugTab.js` の `MINION_STEP`（L43）の既存のコメントは「「子スライム +5」ボタン1回で足す子の数」で、ボタンの文字「子・亡者 +5」（`debugTab.js:200`・`debugText.js:264-269`）と元の資料 L451 と食い違う（直す案／変えない案）。元の資料 L465 の「`win`・`lose` を除いたものを合成」は、`tools/makeSounds.mjs` の `RECIPES`（L192-224。`start`・`giantAttack`・`dragonClaw`・`dragonBreath` なども作らない）と食い違う。先頭のコメント（L2「`win`・`lose`・`start` などの mp3 は作らない」）はコードと合う（消す案。コメントは変えない）。既存のコメントはどちらも変えず、要件3としてタスク28の欄の「発注者に確かめる箇所」に挙げた。前のタスク15の欄を写さず、各ファイルを開いて行を確かめ直した（行番号は今のファイルのもの）。C47a の「低い点も更新しない」は #60 で `bestScores.js` の `updateBestScores` に、C53b の「はじめる」の文は #53 で `TitleScene.js` の `startGame` に、D5l の戦闘の記録の句は #42 で `debugControls.js`（`:64`・`:82`）に書いてある（一部はタスク17 で書いたもの。行の頭は「もとから（一部はタスク17 #60／#53／#42 で書いた）」で、「もとから」に数えている）。D2d のページ数（`HOW_TO_PAGES` の長さ）、D3 の「設定」タブの部品（`buildSettingsTab`）・「クレジット」タブの中身（`CREDIT_LINES`）、D4b の「`Engine.debug` を読むのは…だけ」（`grep` で確かめたコードの事実）、E-L449 の「各タブの部品（スライダー・選択肢の列・文字の表示・スクロールする領域）」は、コードにだけあり、コードを読めば分かることとして書き足していない（判断）。値（`version` の 1・720×1280・「110 個」・「26 個」・音量の初期値・スライダーの範囲・文字の例・`SOUND_FILES` の mp3 と wav の別）・経緯（`turnEnd` の名前がなくなった）・予定（「試遊で決め直す値」）は書いていない。`debugTab.js` の `TROOP_SLIDER`・`TURN_SLIDER` の「`config.js` の値を変えたら見直す」は、開いて確かめた。`Engine.debug` を読む所・`Engine.fpsVisible`・`Engine.fpsPosition` への代入の場所・`Storage.set` の呼び出しは、`grep` でコードと合うことを確かめた。要件3に挙げる箇所は E-L451 の `MINION_STEP` のコメントと E-L465 の資料の記述の2件。要件4の「次の作業で移す」・開発資料の更新予定は、なし。
* **タスク27の目視確認**: T14 の47行は、今のコメントにすべてあった（書き足しなし。`.js` の差分なし）。要件3に1件（E-L442 の「群れの敵の配置は `troopsFor` で引く」。`BattleShowScene.js` の `init` の既存のコメントで、タスク14（c131b5b）で資料の文を写して足したもの。`troopsFor` は群れの敵には専用の配置を返す（`layout.js:668-681`）ので誤りではなく、子を持つ敵（`layout.js:744-751`）・標準の敵（`troops`）の場合に触れていないだけ。「変えない」案を並べた。既存のコメントは変えていない）を挙げた。D11e の「（倒したときは消さない）」は、消す条件を「負けの結果が出ていれば」だけと書いてある `update` のコメントで足りると読み、否定の文は書き足していない（タスク21の C53a と同じ扱い）。D9c の「印のないターンは通らない」も、`update`（5）が印が残っているときだけ `'mark'` を返す書き方で足りると読んだ。E-L441 の「兵器の値」は `siegeArrival.look(engine, pending)` の `engine`（`game.siegeEngine()`）で渡る形で、`BoardScene.js` の `draw` には「`siegeArrival.look` を渡す」とだけある。ただし E-L455 の `BATTLE_CUE_SE` の `strikeBlock`・`strikeCastle`・`siegeHit`・`siegeFire`、`HIT_CUE_TYPES` に `siegeHit` を含むこと、D6d の「敵によらない」、D7d の `drawBanner` の引数は、コードにだけあり、コードを読めば分かることとして書き足していない（判断）。`bgmCues.js` の先頭は「はじめる」と HP が 0 になった瞬間に止めると書き、「再開」でも止めることは `stopTitleBgm` の文にある（食い違いではなく、先頭の列挙が短い）。
* **タスク26の目視確認**: T12・T13 の行は、今のコメントにすべてあった（書き足しなし。`.js` の差分なし）。ただし E-L417 の `drawPortraitsPiece`・`drawLostPiece` から `drawEnemyPortrait` を呼ぶこと、E-L420・E-L438 の `NEXT_ENEMY_HORDE` を渡すこと、E-L434 の `battleShowView.js` が姿勢を渡すことは、コードにだけあり、コードを読めば分かることとして書き足していない（判断）。B30o・B30s の「同じ番号で必ず同じ位置」の列挙・E-L434 の兵器の石の扱いはタスク16で消すと採決済みなので重ねて挙げていない。`campSlots.js` の先頭が挙げる使い手（`layout.js`・`troopRoster.js`・`enemyAttacks.js`）と `grep` の結果（`js/anim/troopJitter.js` は `campSlots.js` をコメントの中の語として挙げるだけで import していない）は合っている。要件3に挙げる箇所はなし。
* **タスク25の目視確認**: T11 の行は、書き足した2か所（`topGaugeView.js` の `drawTopGauges`・`troopCountView.js` の `drawTroopCounter`）以外は、今のコメントにあった。前のタスク11の表の B30h は「`config.js`（満タン1本が次のターンの行動 +1）」と「`rageLabelText`（`battleText.js`。小数第1位）」「`layout.js` の `turnHit`」を「もとから」に挙げていたが、前者は `config.js` の `muscleConversion` と `phase.js` に、後2者は要件4のファイルなので、このタスクの表で置き場を直した（タスク11の欄は変えていない）。「激昂」の文字の小数第1位は1つの関数の中の書式なので要件4（消すだけ。`battleText.js:166`）にした。B25c の括弧は採否が決まっている（括弧の中はタスク16 #22・「前の書き出しの値」は経緯として消す）ので確かめる箇所は無い。B30y の「人数の表示は押せない部品」は入力の決まりで `layout.js:355` のコメントにしか無かったので、`drawTroopCounter` の JSDoc に元の文のまま書き足した（このタスク。`drawTroopCounter` の「枠の右側をタップすると TURN のメニューが開く」はもとからある）。`releaseLayout.js` の「区切りと4スートそろいで共通」はコメントでなくコード（`flyTarget` を両方が呼ぶ形）にだけある。
* **タスク24の目視確認**: T10 の行は、書き足した1か所（`minionShow.js` の `hatchMinions` の「時間は `BATTLE_ANIM.minionHatchMs`。」。出典は元の資料 L107＝C35d）以外は、今のコメントにあった。敵の防御の受け止めの段の種類（群れ `enemyBlock`・絵 `shieldBlock`）は `enemyShows.js`（要件4のファイル）の `DEFENSE_SHOWS` の値で、`buildBattleSteps` は引いた `blockStep` を使うだけなので、書き足さず要件4（消すだけ）とした。「亡者の歩きは次の段と重なり、演出の終わりだけが延びうる」（C35g）は、前のタスク10の監査で付け足しを外した経緯があり、`BuildState.riseEnd`（「演出の終わりに含める」）で足りるとしたままにした。`minionShow.js` の「`js/view/` は import しない」（E-L348）は新しい資料の1章の層の地図に当たるので書かなかった。要件3に挙げる箇所はなし。
* **タスク23の目視確認**: T9 の行は、書き足した5か所（`troopMotion.js` の先頭の「弾かれて落ちる動きは放物線。」・`troopMotion.js` の `TroopKind` の「enemy＝攻撃の群れの兵・enemyGuard＝守りの群れの兵。」・`troopCounter.js` の `sampleTroopExtras` の「表示の「+◯」になる。」・`impactLog.js` の `recordStrikeCastle` の「`castleDamage` の量は 1。」・`troopRoster.js` の `marchSquad` の「動きの長さのばらつきを入れる。」）以外は、今のコメントにあった。`troopMotion.js` の先頭の責務定義は説明の行を1行足して3行になった（長ければ分け方を見直す）。`pointMatch.js` の「`troopRoster.js` が使う」・`clearEliteTroops` の「`setCount` が使う」・`removeTroops` の「DEBUG タブの兵の数用」・`frontTroopX` の「絵の敵の駆け寄りの行き先に使う」は、呼ぶ側（呼び手）のコメントにあるので守る側には書き足していない（読みにくければ守る側に足す）。C35h の「当たる位置の手前で止まる」は、止まる位置を決める `BODY_HITS`（`enemyBody.js`・T10 のファイル）の行き先 `hitX` の側にあり、`chargePoints` の `keep` の説明には「当たる位置の手前」の語はない。要件3に挙げる箇所は1件（`battleDirector.js` の `BattleLook.troopExtras` の「表示は後のタスク」。コードと食い違う）。`kindSizes` は要件4（消すだけ）。
* **タスク22の目視確認**: T8 の行は、書き足した1か所（`campTroops.js` の `CampTroops.setCount` の「DEBUG タブ用。」）以外は、今のコメントにあった。「DEBUG タブ用」は呼び手（`boardDebug.js` の `setTroops`）の事実を呼ばれる側（`setCount`）に書いたもので、`releaseShow.js` の `setCampCount` には書いていない（同じ事実を2か所に書かない）。読みにくければ `setCampCount` の側へ移す。E-L374 の「群れの敵は HP ÷ 1体のポイントの数の体」は `enemyIdle.js` の `update` の `count`（群れの体の数）と `enemyView.js` の `drawHorde` のコメント（HP を1体のポイントで割った数の体。切り上げ）にあり、`enemyIdle.js` に割り算の式は書き足していない。`troopBreath.js` の先頭は「兵ごとの位相は番号から」と書き、位相が種類にも依ること（`KIND_PHASE`）は表のコメントにある（既存の文は変えていない）。
* **タスク21の目視確認**: T6・T7 の行は、書き足した3か所（`chooseEnemyIntent` の「加算と防御の量は `game.intentOf` で付ける。」・`applyNow` の「敵の識別子では分けない」・`isEnemyPartsShape` の「最大 HP とは比べない。」）以外は、今のコメントにあった。`debugRuleItems.js` の `siegeItems` の「…の 8 本」は、タスク7の前のコミットからある文（このタスクでもタスク7でも足していない）なので変えていない。要件3に3件（C8b の出来事の `heal`（＝修理）の画面の名前、E-L269 の「`Game.js` はこのファイルを import しない」、E-L318 の「HP・攻撃・防御を決める操作は1体のポイントの倍数に合わせる」）を挙げた（C34c の括弧は `planEnemyTurn` の文と同じ中身でもとからある）。C8b を採ると新しい `PROJECT_ARCHITECTURE.md` の3章の対応の行に足すことになる（開発資料の更新予定に当たる）。C53a の「敵を倒したときは消さない」は、消すのが「負けの結果が出ていれば」だけと書いてある `BattleShowScene.js` の `update` に当たると読んだ（否定の文は書き足していない）。`suspendData.js` の `readSuspendData` が「段階の整合・手札の長さ・全部の札の組」の順に見ることは、呼ぶ順の文としてではなく列挙の順で書いてある。
* **タスク20の目視確認**: T3・T4・T5 の行は、`upgradeEffects.js` の `actionChance` の行に1文を足した以外はすべて今のコメントにあった（追加 1 行・削除 1 行は既存の行の文末への付け足し）。足した文は元の C40i（L178）の「上限の手前の3択の値は「上限 − 今の率」で頭打ち」そのままで、`eliteChance` の行（L204）の同じ種類の文と重なるが、別の行の別の効き方なので重ねてよいと判断した。`rollAttackHeal` の「種類によらず入口に残す」（E-L297）は、先頭の責務定義（「決まりの設定の攻撃の直後の回復の抽選」）と `behaviors/` の実装に持たない形で読めるので書き足さなかった。読みにくければ `rollAttackHeal` に「決まりの設定の任意の項目 `attackHeal` の抽選なので、種類によらず入口に残す」を足す。
* **タスク19の目視確認**: T1・T2 の68行は、資料から消した決まり・手順がすべて今のコメントにあった（書き足しなし。`.js` の差分なし）。T3・T6・T7・T11・T13・T14 と複数のタスクにまたがる行（C37b の状態・C37d の `siegePowerOf`・C39d の `MARK_LOOKS`・C39e の `boardFlow.js`・C40g の効き方・C40h の `drawElites` の乱数の順・C41c の `upgradeText.js`）は、それぞれ T1・T2 以外の分の突き合わせのタスクの受け持ち。
* **タスク17の目視確認**: (1) D7f（#61）の「札」は書かなかった。資料の「それまでは兵器の絵・ゲージ・札は出さない」のうち、絵（`siegeView.js` の `drawSiegeEngine`）とゲージ（`boardView.js` の `topGaugeValues`）は `body.visible` で隠すことを確かめて書いたが、兵器の札は `intentView.js` の `drawEnemyIntent`（要件4のファイル）が `siege !== null` で描き、盤面の `drawBoard` は `siege`（`body` 付き）をそのまま渡すので、`body.visible` が偽の間も札が出る形に見える（攻防の演出 `drawBattleShow` は見えない間 `siege` を null にして出さない）。札の隠し方は要件4の次の作業で確かめる（タスク29へ）。(2) C40h・C9（#58）は承認どおり `release` に書いたが、中の順を実装しているのは `releaseColumn`（`release` と `releaseMarked` の両方が呼ぶ）。「ひとりでに放つ」道（`releaseMarked`）にも同じ順が当たる。(3) #42 は、発注者の了承を得て、既存の行の後ろに括弧で足す形にした（重なりなし）。(4) #38 は既存の「候補の枠…」の行の前に条件の1行だけを足した（文は次の行へ続く）。(5) #43 の `battleTimeline.js` の先頭は、「ここだけにある」の後ろ（句点の前）に括弧を足した。式を1か所に寄せるコードの直しはしていない（完了報告の申し送り）。(6) #57 は書き足しなし（`battleActions` のコメントにもとから）。
* **タスク15の目視確認**: `TitleScene.js` の `init` に足した「曲はループで流れ、遊び方の画面との行き来では途切れず頭に戻らない」は、同じ `init` の「同じ曲が流れていれば何もしない」の結果に当たるので、言い直しではない（ループで流れる・遊び方の画面との行き来で途切れないは、ほかに無い事実）ので残す（結果の画面から戻るときの文は `ResultScene.js` にあり、重ねていない）。`drawDebugModeLayer` の「`Engine.changeScene` で切り替わるシーンを足すときは `draw` の頭で呼ぶ」は、もとからの「いちばん下に積まれるシーン（`Engine.changeScene` で切り替わるシーン）の `draw` の頭で…呼ぶ」と同じ決まりなので書き足さなかった。`main.js` の先頭に足した3行目は、E-L250 の「書いてはいけないこと」（ルール、描画、シーンの中身）と、E-L469 の「`Sound` は直接書かない」・「日付も `Math.random` も読まない」を1文にまとめた。`suspendStore.js`・`bestStore.js`・`dragScroll.js` の先頭に足した「シーンの補助（`Scene` を継承しない）」は資料の文のまま（3ファイルに `extends Scene` が無いことを確かめた）。要件3に2件（C53b・C47a）を挙げた（C46・D5i・E-L452・E-L464 は値なので書かず、結果の表に理由を書いた）。
* **タスク13の目視確認**: C41c（`UPGRADE_TEXTS` のキーを `config.upgrades` に一致させる決まり）は `config.js` の手順のブロック（L67）にもとからあるので `upgradeText.js` には書き足さなかった（振り分けの表は `UPGRADE_TEXTS` を移し先に挙げている）。D4d は `ResultModel.bests` の説明に「欄には「デバッグでは記録しません」の1行が出る」を付け足した（出す処理はコードの `placeResultPieces`（`resultLayout.js` L266-268）で、コメントには無い。文字は `RESULT_TEXT.lines.debug`）。E-L413 の「何も import しない」は `howToText.js` のコメントに無かったので先頭に書き足した。`DebugLayout` の型に足した「強化の段は FPS のチェックボックスの上」は `createDebugLayout` の `fpsCheckY` の位置で確かめた。
* **タスク12の目視確認**: `battleShowView.js` の `drawBattleShow` に足した2行（敵の HP に演出の HP の表示値を渡す・ヒットマークは兵の上／最上部のゲージは段の中のほかの表示より手前・暗幕の下・揺らさない）は、コードの呼ぶ順（`drawBattleStage` → シールドの数字 → 飛ぶ石 → ヒットマーク → エフェクト → `restore` → 暗さ・光 → 人数の表示 → 最上部のゲージ → 倒したときの案内）に合わせて書いた。`campSlots.js` の先頭に足した import 元の列挙（`layout.js`・`troopRoster.js`・`enemyAttacks.js`）は `grep` で確かめた。`figureScale.js` は資料どおり「`enemyBody.js`（anim）・`intentView.js` など」と書いた（ほかに `enemyView.js`・`layout.js`・`rageMarkView.js` も使う）。要件3に3件（B30o・B30s・E-L434）を挙げた。
* **タスク11の目視確認**: `spriteView.js` の手順のブロックは、`SPRITE_TABLE`・`CARD_ART_RANGE`・`LOGO_TABLE`・`DIGIT_SPRITES`・`DIGIT_CELL`・`INTENT_CELL` にもとからある約束・手順を重ねず、それらのコメントを指す形にした（同じ事実を2か所に書かないため）。`SPRITE_IDS` に足した用途（`background`・スート・`fire`・`hit`）は、使っているファイル（`troopView.js`・`boardView.js`・`cardView.js`・`hitMarkView.js`）で確かめた。`topGaugeView.js` の `TopGaugeValues.siege` の説明は既存の括弧の中に付け足したので、読みにくければ分け方を見直す。`assets/sprites/` の今のヘッダと資料の各スプライトの記述（仮・コピー）が合わない所は、4章のタスク11の「発注者に確かめる箇所」に挙げた。 「仮のスプライト」の扱いがそろっていない: カードの枠・裏・予告の絵は `SPRITE_IDS`・`INTENT_IDS` のコメントに「手で書いた仮のスプライト」と書いた（`assets/sprites/card_front_sword.js:4`・`intent_attack.js:4` のヘッダにも「仮のスプライト」とある）一方、ユニット・ロゴは要件3の案が「ヘッダにあるので書かない」になっている。どちらにそろえるかをタスク16で発注者に確かめる。
* **タスク10の目視確認**: `battleSteps.js` の `buildBattleSteps` の足した文は、`battle.js` の出来事の順序（子・城の被害・燃える・敵へのダメージ）に合わせて書いた（子が生まれる段の順は `battle.js` の `BattleEvent` にもとからある）。C35j・C37h は測定値のため書かず、C37g は 4章の「発注者に確かめる箇所」に挙げた。
* **タスク9の目視確認**: `battleDirector.js` の `BattleDirector` の1行目に足した「見た目・HP・音のきっかけは演出の時計で答える（時間割の時刻は変えない）」は、`clock` フィールドの説明と一部重なる（決まりの言い方としてクラスの説明に置いた）。`troopRoster.js` の `rosterEndTimes` の「上振れ…下がらないため。」は直前の文を受ける理由として次の行に足した。`chargePoints` の精鋭の使い方の文は、`chargePairs`（守り）にも係るが、1か所（`chargePoints`）にだけ書いた。オーガの例（D10h）は4章の「発注者に確かめる箇所」に挙げた。
* **タスク8の目視確認**: `troopBreath.js` の先頭に足した「群れの兵は名簿の `goblin`・`enemyGuard`・`enemy`」は、既存の文の「ゴブリン」の言い方と並ぶ（既存の文は変えていない）。`planningMotion.js` の `buildPlanningMotion` に足した「攻防の演出中の燃える札では詰め直しは起きない」は、`buildPlanningMotion` が段取りの操作の結果（`BoardScene.js` の呼び出し）だけを扱う点から書いた。D8d の「全部着くまで準備終了は出ない」と D11b の `BattleShowScene` の時計の渡し方は、呼ぶ側（T14）の受け持ちとして書かなかった。
* **タスク7の目視確認**: `suspendData.js` の手順のブロック（C54）は、`FIELDS` の既存の説明（「状態が増えたらここへ1行足し、`SUSPEND_VERSION` を上げる」）と一部重なる（既存の文は変えない方針）。重なりを減らすなら、タスク17以降で `FIELDS` の説明を短くするか、ブロックの2行目を外す。`suspendData.js` の先頭の責務定義は説明の行を1行足して3行になった（長ければ分け方を見直す）。`debugRuleItems.js` の `RuleItem` に足した「効く時期の意味」は、識別子と呼び名の組を書かず、括弧の中身のある5つだけにした（`nextSiege` は既存の `@property timing` の括弧の説明と近い）。C36e（タスク6の確かめる箇所。中断データ）と同じ事実を、C51 として `suspendData.js` の `SuspendData` に書いた（タスク7）。
* **タスク6の目視確認**: `enemySplit.js`・`enemyRaise.js` の先頭の責務定義は説明の行を1行足して3行になった（長ければ分け方を見直す）。`enemyBattle.js`・`enemyTurn.js` は、足す手順が `config.js` の先頭の敵の種類のブロックにもとからあるため変えていない。既存の行の削除・置き換えはなく、追加のみ（`enemySiege.js` の `siegeFireOf` の1行目も元のまま）。
* **タスク5の目視確認**: `enemyBehaviors.js` の手順のブロックの `INTENT_TABLE` の行は `config.js` の先頭の敵の種類のブロックを指す参照にした。`enemyActions.js` の行は「先頭を参照」だけにして、タスク4の文と重ねていない。`behaviors/` の各ファイルの先頭の責務定義は変えていない。
* **タスク3の目視確認**: `js/rules/upgradeEffects.js` の手順のブロック（C41e の「合計は表から引く」）は、`upgrades.js`・`upgradeBoosts.js` の合計する側に同じ決まりを書かず、ブロックを正にした。`upgrades.js` の先頭の責務定義は説明文が2行になった（長ければ分け方を見直す）。
* **タスク2の目視確認**: `js/rules/columnMarks.js` の手順のブロックは `battleText.js` の `MARK_LABELS`・`MARK_CALL_LABELS` への書き足しの行が入らない（要件4。タスク29の表で挙げる）。`Game.js` の `phase`・`battleTurn`・`stageNumber` などのフィールドのコメントが長くなったので、読みにくければ分け方を見直す。
* **2章の持ち主の確かめ（計画の時点の grep）**: `Math.random` を呼ぶのは `js/scenes/playRng.js` だけ（`js/rules/rng.js` はコメントの中の語だけ）。`Storage.open/get/set` は `js/main.js`・`settingsStore.js`・`suspendStore.js`・`bestStore.js` だけ。`Sound.` の呼び出しは `soundCues.js`・`bgmCues.js` だけ（`js/audio/soundConfig.js` はコメントの中の語だけ）。`CanvasCache.` は `js/view/troopBakes.js` だけ。日付（`new Date`・`Date.now`）は `js/scenes/dateSeed.js` だけ。`location.` は `js/main.js` だけ。`performance.now` はなし。`computeBattle(` の呼び出しは `js/rules/enemyBattle.js` だけ。`ragedAmount(` を呼ぶのは `enemyIntent.js`・`enemySiege.js`（資料のとおり）。`assets/sprites/` の import は `js/view/spriteView.js` だけ。`Engine.debug` を読むのは資料の一覧のファイル（`BoardScene.js` はコメントの中の語だけ）。いずれも持ち主の外での使用は見つかっていない。タスク18が書く時点で確かめ直す。
* **import の向き（計画の時点の確かめ）**: `js/rules/` は `js/rules/` の中だけ、`js/anim/` の外への実行時の import は `js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js` だけ、`js/view/` の外は `assets/sprites/`（`spriteView.js`）と `oz`（`troopBakes.js`）だけ、`js/ui/virtualPadView.js` は `oz` を import する。1章の向きの元にする。
* **きっかけの時刻の式の置き場（C37g）**: 資料は「兵器に当たる段の式が `siegeShow.js` の `addSiegeHit` にもあり、`battleTimeline.js` の先頭の『きっかけの時刻の式はここだけ』とずれている」と書いている。2章の「演出のきっかけの時刻」の行の書き方と、両ファイルの先頭の文言は、タスク16の発注者の確認の結果に従う（コードは直さない）。
* **`js/rules/config.js` の先頭の責務定義**: 今は非常に長い1行の JSDoc である。本作業は書き足す所の外を変えないため、この1行は変えない（手順のブロックはその直後に置く）。
* **敵の種類を足す手順の欠け**: 要件4により、`config.js` の「敵の種類」の手順のブロックには、演出・絵・予告の札・文字（`enemyShows.js`・`battleAnimConfig.js`・`enemyFigures.js`・`hordeSkins.js`・`hordePlaces.js`・`minionSkins.js`・`minionPlaces.js`・`siegePlaces.js`・`intentView.js`・`intentParts.js`・`battleText.js`）への書き足しの行が入らない。次の作業でこれらのファイルがまとめられた後に、タスク29の「次の作業で移す」の表から書き足す必要がある。
* **測定の事実の置き場（C35j・C37h）**: 描く体の数の実測と「発注者の判断待ち」は、ソースに置き場がない見込み。要件3として発注者に扱い（ソースのどこかに残す・消す）を確かめる。
* **タスク4の目視確認**: `js/rules/enemyActions.js` の先頭に「新しい行動の形が要るときはここに関数を1つ足す」を書いた。タスク5の `enemyBehaviors.js` の手順のブロックに `enemyActions.js` への書き足しの行を入れるときは、同じ文を重ねず「`enemyActions.js` の先頭を参照」の形にするか、どちらを正にするか決める。
* **縮めた資料の章番号と、ほかの資料**: `_doc/COWORK_STATUS.md`・DIR などが今の資料の章（1〜4章）を名指ししている場合、その直しは本作業の後に現場設計が行う（本作業では変えない）。
* **タスク14の目視確認**: ほとんどの行は、シーンの各ファイルにもとからあった（`BoardScene.js`・`BattleShowScene.js`・`boardFlow.js` の `update`・`tap`・`canOpenMenu`・`resumeFrom` など）。書き足したのは、資料にあってコメントに無かった呼び方・渡す値（`BoardScene.js` の `init` の配置への基本の行動回数と `per`、`update` の `EnemyIdle` へ渡す体の数と `SiegeArrival` の時計を進めること、`showPlanningResult` の放つ演出の配置へ渡すゲージの識別子、`draw` の攻城兵器の現れる見た目）と、持ち主の決まり（`playRng.js`・`dateSeed.js` の「`createBoard` だけが呼ぶ」、`soundCues.js` の「`Sound.playSe`・`Sound.seVolume` を触るのはここだけ」）。E-L441 の資料は体の数を2つの言い方（`bodyCount(hp, enemyUnitPoints())`・`hordeHpOf` から求める）で書いていたので、コードの `bodyCount(hordeHpOf(敵), game.enemyUnitPoints())` に合わせて1文にした。`BattleShowScene.js` の `draw` に足した「戦闘の段がラベルの範囲を描き直すため、演出の間はこちらが見える」は、`layout.js` の行動のゲージのラベルが戦闘の段に少しはみ出す（L202）ことと、`BoardScene.js` が `drawBoard` でラベルを先に描くことから書いた（`layout.js` は変えていない）。D6b の `bgmCues.js` `stopTitleBgm` に足した「再開」は資料の「「はじめる」・「再開」でタイトルの曲を…止めて」による（`TitleScene.js` の `enterBoard` が両方から呼ばれることで確かめた）。D7g の「再開の `init` では消去もしない」は `clearSuspend` の呼び元（`BattleShowScene.js`・`suspendStore.js`）で確かめた。

* **タスク18（資料の書き直し）**: 2章の「`Engine.debug` を読むのは `createBoard` などだけ」（D4b）は、たたき台どおり「ほかは `Engine.debug` を読む」だけにした（`BoardScene.js` などにも読む所はあり、列挙すると 300 字を超えるため。各ファイルの側の記述はタスク15の確認による）。3章のコマンドは Git Bash 用で、PowerShell では `sed` がないため動かない（Git Bash で確かめた）。
