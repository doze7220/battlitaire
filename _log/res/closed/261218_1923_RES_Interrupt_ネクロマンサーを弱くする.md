# RES: 作業計画・作業レポート (Interrupt) : ネクロマンサーを弱くする（亡者になるのは敵の攻撃で死んだ盾の兵だけにし、剣の兵はどう死んでも亡者にしない。剣の扱いと演出は、ほかの敵とまったく同じにする）
* 参照元REQ: `./_log/req/261218_1923_Interrupt_ネクロマンサーを弱くする.md`

## 1. 作業目的
ネクロマンサーの亡者の決まりを弱め、亡者になるのは「敵の攻撃で死んだ盾の兵」（亡者との相打ちで死んだ盾を含む）だけにする。剣の兵は、敵の防御で死んでも・本体に当たっても・使われなくても亡者にならず、剣の数え・演出（敵の防御で倒れる・本体に当たった所で消える）はほかの敵とまったく同じにする。
そのために、ルール層の剣の亡者の数え（入力・出来事の項目・式）と、演出の剣を亡者に変える道・本体に当たった剣を城へ帰すネクロマンサーだけの仕組み（見え方の `show.swordsReturn` とその受け渡し）を片付ける。盾の亡者の数え方と演出、グリフォンの空振りの剣が城へ帰る動き（`chargePoints` の `keep`）、遊びの値・演出の時間・中断データの形・セーブデータの型の番号は変えない。あわせて、敵情報の説明・マスターの表の `memo`・ソースのコメント・発注者向けの敵のアイデアメモを新しい決まりに合わせる。

## 2. アーキテクチャ設計
### 要件1: 剣の兵を亡者にしない（ルール層）
* **入力 `raise` の形**: 盾だけの形 `{ shield: TroopPoints }` にする。形の持ち主は `js/rules/enemyRaise.js` とし、新しい型 `RaiseTroops`（`@typedef {Object} RaiseTroops` / `@property {TroopPoints} shield 盾の兵のポイントの形`）をそこに置く。`raiseTroopsOf` の戻り値と `battle.js` の `BattleInput.raise` の型は、どちらも `import('./enemyRaise.js').RaiseTroops|null` を参照する（`battle.js` に形を書き写さない）。
  * `raiseTroopsOf` は `sword` を作らない（`gauges.attack`・`elites.attack`・`heroPowers.attack` を読まない）。引数の並び（`spec, gauges, elites, heroPowers`）は変えない（`enemyBattle.js` の表の行のコードは変えずに済む）。
* **`computeBattle` の亡者の数え**: `bySword` の行を消し、`raisedTotal = byMinions + byStrike` にする。`byMinions`・`byStrike` の式・`blockEvent.raisedByMinions`・`blockEvent.raised` の付け方は1文字も変えない。`enemyBlockEvent.raised` を付ける行を消す。
* **使われなくなる値の片付け（`battle.js` の中だけ）**:
  * `strikeEnemy` の戻り値から `swordTroops`・`enemyBlocked`・`enemyBlockEvent` を外す（呼び出し元で使っていたのは亡者の数えの1か所だけ。`grep` で確かめ済み）。`swordTroops` の計算の行（`const swordTroops = evade ? 0 : swordRemain;`）も消す。`enemyBlocked` は中の計算（軍勢・兵器・本体の量）に使うので局所の値として残す。`enemyBlockEvent` の局所の変数はやめ、`if (enemyBlocked > 0) events.push({ type: 'enemyBlock', amount: enemyBlocked });` にする（出来事の中身・順は同じ）。
  * `computeBattle` の `const { swordTroops, enemyBlocked, enemyBlockEvent, siegeHp, born, enemyDefeated, partsAfter } = strike;` を `const { siegeHp, born, enemyDefeated, partsAfter } = strike;` にする。
  * `lostBattle` の引数 `enemyBlockEvent` と、その 0 埋めの行（`if (raise && enemyBlockEvent) enemyBlockEvent.raised = 0;`）を外し、2か所の呼び出しから `enemyBlockEvent: ...` を外す。`block` の 0 埋めは今のまま。
* 剣が敵の防御に当たる量・本体に当たる量・敵の HP の減り・出来事の量の式・並びは変えない（変わるのは結果の `minions` と、出来事 `enemyBlock` に `raised` が付かなくなることだけ）。
* 敵の種類の識別子で分岐する if は足さない（亡者を作るかは今のとおり設定の `raise` だけで決まる）。

### 要件2: 剣の演出を、ほかの敵とまったく同じにする
* **敵の防御で死んだ剣**: `raiseShow.js` の `RAISE_VICTIMS` を `block: 'defense'`・`strikeBlock: 'defense'` の2行だけにする（型も `Readonly<Record<string, 'defense'>>`、`RaiseWatch.kind` も `'defense'`）。`battleSteps.js` の `enemyBlock` の出来事から作る段（`defenseShow.blockStep`＝`enemyBlock`／`shieldBlock`）に `...raisedMarkOf(event)` を付けない。これで剣の段に `raised` が付く道と、剣を亡者に変える選びの道の両方がなくなる。
  * `watchRaise` の「城の弓兵の兵（`archer`）は写さない」の絞り込み（`&& !unit.archer`）は、弓兵が名簿の `attack` の兵で、`attack` を亡者に変える行がなくなるため使われない。片付けて、説明の行も消す。弓兵の印の説明（`troopMotion.js` の `TroopUnit.archer`、`troopRoster.js` の弓兵を足す関数の説明）から「亡者の兵の選び」「`watchRaise`」の言葉を外す。
* **本体に当たった剣**: 見え方の `show.swordsReturn`（`enemyLooks.js` の `ShowLook` の項目と、`js/looks/enemies/` の全25ファイルの1行）・`enemyShows.js` の `enemySwordsReturn`・`enemyBody.js` の体の `swordsReturn`（型の項目・`horde` と `figure` の準備の値・`BODY_HITS.figure` から `chargePoints` へ渡す最後の引数）を片付ける。`BODY_HITS.figure` は `chargePoints(roster, 'attack', count, body.hitX, t, BATTLE_ANIM.hitMoveMs, 'hit')` になり、`keep` は既定の false（＝ほかの絵の敵と同じく当たった所で落ちる）。
* **残すもの**: `troopRoster.js` の `chargePoints` の引数 `keep` と `troopMotion.js` の `touchTroopPoints` は、グリフォンが飛び去った後の空振り（`flightShow.js` の `swingAtNothing` が `keep` に `true` を直に渡す）が使うので残す。説明の「城へ帰る剣」を、グリフォンの空振りの剣の話に直す。`flightShow.js` は変えない。
* 盾の兵が亡者に変わる演出（`raiseFallen`・`raiseWalkMs`・`minionShow.js` の相打ちの段の `raised`）は今のまま。

### 要件3: 敵の説明の文を直す
* `js/view/enemyInfoText.js` の `ENEMY_GUIDES.necromancer` を REQ の5行にする。
* `js/master/enemies.js` の `necromancer` の行・`js/master/enemySkills.js` の `necromancer_raise` の行の `memo` だけを REQ の文にする（ほかの列・行の並び・`flag` は変えない）。
* ほかにネクロマンサー・亡者の決まりを画面の文で説明している所は、`js/view`・`js/scenes` を「亡者」で検索して見つからなかった（`battleText.js` の `MINION_LABELS` の「亡者」と DEBUG のボタンの文は名前だけで、決まりの説明ではない）。

### 要件4: ソースのコメントを今の形に直す
* 「剣の兵が亡者になる」「本体に当たった剣は城へ帰る」と読める言葉を、変えるファイルから消し、「亡者になるのは敵の攻撃で死んだ盾の兵（亡者との相打ちを含む）だけ」に直す。直す所はタスクごとに挙げる。

### 要件5: 敵のアイデアメモに1行足す
* `_doc/バトリティア_アイデアメモ_敵.md` の「**ネクロマンサー**（発注者の案）」の項目の最後の行（86 行目「- 迫ること: 死なせるな。…」）の直後に、REQ の1行をそのまま足す（元の行は変えない。87 行目の空行の前に入れる）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/rules/`（ルール層。亡者の数え）、`./js/anim/`（演出。亡者に変える見せ方・剣の当たり）、`./js/looks/`（見え方の値）、`./js/view/`（敵情報の文）、`./js/master/`（`memo` の列だけ）、`./_doc/`（REQ がパス指定した敵のアイデアメモの1行だけ）
*   **関連する論理クラス**: `computeBattle`・`strikeEnemy`・`lostBattle`（`battle.js`）、`raiseTroopsOf`・`troopDeaths`・型 `TroopPoints`／新しい型 `RaiseTroops`（`enemyRaise.js`）、`BATTLE_INPUTS` の行 `raise`（`enemyBattle.js`）、`hasMinions`（`enemySplit.js`）、`RAISE_VICTIMS`・`watchRaise`・`raiseFallen`（`raiseShow.js`）、`raisedMarkOf`・`buildBattleSteps`（`battleSteps.js`）、`EnemyBody`・`BODY_SETUPS`・`BODY_HITS`（`enemyBody.js`）、`enemySwordsReturn`（`enemyShows.js`。消す）、`chargePoints`（`troopRoster.js`）、`touchTroopPoints`・`TroopUnit`（`troopMotion.js`）、`ShowLook`（`enemyLooks.js`）、`ENEMY_GUIDES`（`enemyInfoText.js`）

### 参照する責務
*   層の地図（`PROJECT_ARCHITECTURE.md` 1章）:
    *   `js/rules/`: ルール層（状態・操作・計算・設定）。import は中だけ（`config.js` は `js/master/` も）。
    *   `js/master/`: マスターデータの表（遊びの釣り合いの値）。何も import しない。
    *   `js/looks/`: 敵・城・自軍の兵の見え方と予告の札の値（表示の設定）。import は中だけ。import してよいのは `js/view/`・`js/anim/`（と `tools/`）。
    *   `js/view/`: 描き方・画面の配置・当たり判定。import は中と `js/looks/` だけ。`js/rules/`・`js/anim/` は JSDoc の型の参照だけ。
    *   `js/anim/`: 時間で進む見た目の動き。import は中と `js/looks/` だけ（例外: `js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js`）。ほかは JSDoc の型の参照だけ。
*   責務の持ち主（同 2章）:
    *   攻防の結果: `battle.js` の `computeBattle`。当たる順・空振りの判定・受け止めの量は `enemyStrike.js`。
    *   精鋭1体ずつのポイントの割り振り: `enemyRaise.js` の `elitePointsOf`（英雄を含む陣地の割り振りの入口は `campElitePointsOf`）。
    *   敵の仕組みの呼び合わせ: `enemyTurn.js`・`enemyBattle.js`・`enemyCamp.js` の表。
    *   演出のきっかけの時刻: `js/anim/battleTimeline.js`。
*   各ファイルの先頭の責務定義（抜粋）:
    *   `js/rules/enemyRaise.js`: 死んだ自軍の兵を亡者にする敵の純粋な計算（前から使ったポイントで死んだ兵の人数・攻防に渡す兵のポイントの形）と、精鋭1体ずつのポイントの割り振り（亡者・石像・魅了（小）が使う）と、陣地の兵の分け方。何も import しない。→ 今回「敵の攻撃で死んだ盾の兵」に言い直す。入力 `raise` の形（`RaiseTroops`）の持ち主もここ。
    *   `js/rules/battle.js`: 攻防の出来事の並びと結果を求める純粋な計算。子を持つ敵では生まれる子の数（亡者の敵は死んだ兵の人数を足す）を返す。
    *   `js/rules/enemyBattle.js`: 1回の攻防の計算の組み立て（計算の入力の仕組みごとの表 `BATTLE_INPUTS`、`computeBattle` の呼び出し、攻防の後の敵の状態の表）。
    *   `js/rules/enemySplit.js`: 子（スライムの子スライム・亡者）を持つ敵の純粋な計算（子を持つか・生まれる数・子の分・予告への子の数の付け方・中断データの形の確かめ）。
    *   `js/rules/config.js`: ルール層の設定の1か所。先頭に「足すときに書き足す所」、型 `EnemySpec`。
    *   `js/anim/raiseShow.js`: 死んだ自軍の兵を亡者（子）に変える見せ方。ルールの判定や数え直しはせず（人数は出来事の項目の写し）、描画も状態の変更も行わない。
    *   `js/anim/battleSteps.js`: 攻防の前の値の写しと、出来事の並びから演出の段の並びを組み立てる。ルールの判定や計算はしない。
    *   `js/anim/enemyBody.js`: 敵の体（群れ・絵・シールドを名簿へ置く、攻撃の兵が当たる…）と、時計からの絵の見た目とシールドの残りの数を求める。描画も状態の変更もしない。
    *   `js/anim/enemyShows.js`: 敵ごとの攻防の見せ方・速さ・駆け寄りの値・飛び方の値は表示の設定から引き、攻撃の見せ方ごとの段の作り方の表を持つ。引くだけ。
    *   `js/anim/troopRoster.js`: 兵1体ずつの名簿を作り、段ごとに兵へ脚と終わり方を割り当てる（当たって残る剣を含む）。
    *   `js/anim/troopMotion.js`: 兵1体の動きの式（当たって残る（終わり方を決めずポイントだけ減らす）・落ちる終わり方をその場で消えるに替える（亡者に変わる兵）の式はここだけ）。
    *   `js/anim/flightShow.js`: 飛ぶ段と空振り（`swingAtNothing` が `chargePoints` の `keep` に true を渡す）。変えない。
    *   `js/looks/enemies/*.js`: 見え方の値を凍結して持つ。何も import しない。
    *   `js/looks/enemyLooks.js`: 見え方の一覧 `ENEMY_LOOKS` と型を持つ。`js/looks/enemies/` だけを import する。
    *   `js/view/enemyInfoText.js`: 「敵情報」タブの文字（敵の種類ごとの行動の説明の表 `ENEMY_GUIDES`）。計算はせず値を並べるだけ。
*   守る決まり（REQ の Constraints）: `js/rules/` は中だけを import する。`js/looks/` は値だけを持ち何も import しない。`js/view/`・`js/anim/` はルール層を実行時に import しない。描画の中で状態を変えない。敵の種類の識別子で分岐する if を書かない。演出は亡者の人数を数え直さない（出来事の項目の写しだけを使う）。`js/master/` は `memo` の列だけを直す。`assets/sprites/`・`oz/` は変えない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（層の地図・責務の持ち主・ソースの引き方は変わらない。入力 `raise` の形の型 `RaiseTroops` は `enemyRaise.js` の中の型で、2章に挙げる概念の持ち主の追加・移動ではない）。

## 3. タスクリスト
*   [x] タスク1: ルール層から剣の亡者の数えを外す（入力 `raise` を盾だけの形にし、使われなくなる値を片付ける）と、前後の比べ
    *   **監査** : あり（ルール層の数えの変更と、ファイルをまたぐ入力の形・内部の戻り値・引数の片付け）
    *   **対象ファイル** :
        *   `./js/rules/enemyRaise.js` :（更新）
        *   `./js/rules/battle.js` :（更新）
        *   `./js/rules/enemyBattle.js` :（更新。コメントだけ）
        *   `./js/rules/enemySplit.js` :（更新。コメントだけ）
        *   `./js/rules/config.js` :（更新。コメントだけ。亡者の項目だけで、`show.swordsReturn` の言葉はタスク3）
    *   **作業内容** :
        *   作業の前に、前後を比べる基準を用意する（下の「前後の比べ」の 1）。
        *   `enemyRaise.js`:
            *   先頭の責務定義の「死んだ自軍の兵を亡者…にする敵の純粋な計算（前から使ったポイントで死んだ兵の人数・攻防に渡す兵のポイントの形）」を「敵の攻撃で死んだ盾の兵を亡者…にする敵の純粋な計算（前から使ったポイントで死んだ兵の人数・攻防に渡す盾の兵のポイントの形）」の意味に直す（3行以内を守る）。
            *   `TroopPoints` の typedef の後に、新しい型 `RaiseTroops`（`@typedef {Object} RaiseTroops` / `@property {TroopPoints} shield 盾の兵のポイントの形`）を JSDoc 付きで置く。説明に「攻防に渡す亡者の入力の形（`battle.js` の `BattleInput.raise`）。亡者になるのは敵の攻撃で死んだ盾の兵だけなので、盾だけを持つ。形はここだけで決める」の意味を書く。
            *   `raiseTroopsOf` の本体から `sword: ...` の行を消す。JSDoc の1行目を「攻防に渡す、盾の兵のポイントの形を作る」、`@param gauges` を「ゲージ（`defense`）の値」に、`@param heroPowers` を「ゲージ → 陣地の英雄1体ずつのポイント（…。読むのは `defense` だけ。省くと英雄なし）」に、`@returns` を `{RaiseTroops|null}` に直す。引数の並びは変えない。
            *   `troopDeaths`・`troopPointsOf`・`campElitePointsOf`・`splitCampTroops`・`elitePointsOf` の中身は変えない。
        *   `battle.js`:
            *   先頭の責務定義の「生まれる子の数（亡者の敵は死んだ兵の人数を足す）」を「生まれる子の数（亡者の敵は敵の攻撃で死んだ盾の兵の人数を足す）」にする。
            *   `BattleInput.raise` の型を `import('./enemyRaise.js').RaiseTroops|null` にし、説明を「盾の兵のポイントの形（省く・null は亡者を作らない敵。あれば敵の攻撃と亡者との相打ちで死んだ盾の兵の人数を数えて出来事 `block` に出す。剣の兵は亡者にならない）」にする。
            *   `BattleInput.archer` の説明の「亡者にならない。」を消す（剣は亡者の数えに入らないので、弓兵だけの話でなくなる）。
            *   `BattleEvent` の説明: 63 行目の末尾「（`enemyBlock` の `raised` は 0）」を消す。`raised` の項目を「`block` のうち、敵自身の攻撃で死んで亡者になる盾の兵の人数（入力の `raise` があるときだけ。亡者との相打ちの分（`raisedByMinions`）を含まない。倒した・城が落ちた攻防では 0）」にする（`enemyBlock` の名を外す）。
            *   `BattleCalc.minions` の説明の「亡者の敵では亡者になった兵の人数」を「亡者の敵では亡者になった盾の兵の人数」にする。
            *   `computeBattle` の JSDoc: 104 行目を「入力の `raise` があるときは、盾の兵が前から使ったポイントで使い切られた人数を数え（`troopDeaths`）、出来事 `block`（`raisedByMinions`・`raised`）に付ける。」にし、106 行目を「剣の兵（敵の防御に当たった剣・本体に当たった剣・使われなかった剣。城の弓兵の矢も）・使われなかった兵・修理・金貨は亡者にならない（剣の数え・出来事はほかの敵と同じ）。」にし、125 行目「亡者の数え（入力の `raise`）の剣の兵の死は…弓兵は亡者にならない。」は消して「弓兵がいない（矢が 0）ときの道・式・出来事は今のまま。」だけを残す（124 行目の弓兵の説明の続きとして読めるように）。
            *   `computeBattle` の本体: 上の設計どおり、`strike` の分割代入から `swordTroops`・`enemyBlocked`・`enemyBlockEvent` を外し、`bySword` の行と `if (enemyBlockEvent) enemyBlockEvent.raised = bySword;` を消し、`raisedTotal = byMinions + byStrike;` にする。`byMinions`・`byStrike`・`blockEvent` への付け方は変えない。`lostBattle` の2か所の呼び出しから `enemyBlockEvent: null`・`enemyBlockEvent: strike.enemyBlockEvent` を外す。
            *   `strikeEnemy`: `const swordTroops = …` の行を消し、`enemyBlockEvent` の変数をやめて `if (enemyBlocked > 0) events.push({ type: 'enemyBlock', amount: enemyBlocked });` にし、戻り値から `swordTroops`・`enemyBlocked`・`enemyBlockEvent` を外す。JSDoc の `@returns` の型と説明（「当たった剣の兵（空振りは 0）・」「相殺した量・`enemyBlock` の出来事（なければ null）・」）も合わせて外す。量の式（`swordAttack`・`enemyBlocked`・`legionHit`・`siegeHit`・`dealt`）は変えない。
            *   `lostBattle`: 引数 `enemyBlockEvent` と `if (raise && enemyBlockEvent) enemyBlockEvent.raised = 0;` を消す。JSDoc の「亡者の入力があれば `block`（と `enemyBlock`）の亡者の数を 0 にし」を「亡者の入力があれば `block` の亡者の数を 0 にし」に、`@param` の型から `enemyBlockEvent: BattleEvent|null` を、説明から「`block` と `enemyBlock` の出来事」を「`block` の出来事」に直す。
            *   ほかの道（守り・先制・結界・兵器・軍勢・魅了（小）・石化・首）の式・出来事は触らない。
        *   `enemyBattle.js`: 表 `BATTLE_INPUTS` の説明の行 4 の「`raise`（亡者の自軍の兵。`raiseTroopsOf`。…）」を「`raise`（亡者になりうる盾の兵。`raiseTroopsOf`。…）」にする。表 `AFTER_BATTLE` の説明の行 2 の「`minions`（死んだ兵が次の子の数）」を「`minions`（敵の攻撃で死んだ盾の兵が次の子の数）」にする。表の行のコードは変えない。
        *   `enemySplit.js`: `hasMinions` の JSDoc の「`raise`（死んだ自軍の兵の人数だけ生まれる）」を「`raise`（敵の攻撃で死んだ盾の兵の人数だけ生まれる）」にする。コードは変えない。
        *   `config.js`（亡者の項目だけ）:
            *   先頭の「足すときに書き足す所」の 57 行目「死んだ兵を次のターンの攻撃に足す敵（ネクロマンサーの亡者）を足すとき（…）:」を「敵の攻撃で死んだ盾の兵を次のターンの攻撃に足す敵（ネクロマンサーの亡者）を足すとき（…。剣の兵は亡者にならず、剣の数え・演出はほかの敵と同じ）:」の意味に直す。
            *   63 行目「死んだ兵が亡者に変わる見せ方（`js/anim/raiseShow.js`）は、段の出来事の `raised`・`raisedByMinions` があれば…」を「死んだ盾の兵が亡者に変わる見せ方（`js/anim/raiseShow.js`）は、盾の段の出来事 `block` の `raised`・`raisedByMinions` があれば…」にする。
            *   `EnemySpec` の `raise` の説明を「亡者の設定（任意。`true` の敵だけ、敵の攻撃で死んだ盾の兵（亡者との相打ちを含む）が、死んだ人数だけ次のターンに襲う子（亡者）になる。剣の兵は亡者にならない）。」にする。
            *   ほかの行（36・54・61 行目の `show.swordsReturn` の言葉）はタスク3で直すので、ここでは触らない。
        *   **前後の比べ**（テストのファイルは作らず、スクラッチパッドで行う。リポジトリに残さない）:
            1. 変更の前の基準: `git archive fcbf309 js/rules js/master | tar -x -C <スクラッチパッド>/before`（読むだけの git 操作。`fcbf309` は本計画を立てた時点の HEAD）で、変更の前の `js/rules/`・`js/master/` を取り出す。
            2. スクラッチパッドに比べの .mjs を書き、`<スクラッチパッド>/before/js/rules/battle.js`・`enemyRaise.js` と、リポジトリの `js/rules/battle.js`・`enemyRaise.js` を `file://` の URL で import して、同じ入力で `computeBattle` を呼ぶ。前の入力の `raise` は前の `raiseTroopsOf({ raise: true }, gauges, elites)`、後の入力は今の `raiseTroopsOf({ raise: true }, gauges, elites)` で作る（ほかの項目は同じ）。
            3. 少なくとも次の場合を比べる（敵の行動は `{ kind: 'attack', amount, defense, strikeOrder: ['defense'], evade: false }`、城 30/30、敵の HP 52）:
                * A: 剣が敵の防御より少ない（例: 攻撃 3・盾 0・敵の防御 6・敵の攻撃 3）。前の `minions` は剣の分（3）を含み、後の `minions` は 0。後の出来事 `enemyBlock` に `raised` のキーがない。
                * B: 盾が敵の攻撃で死ぬ（例: 盾 5（精鋭 1・上振れ 2 を含む形も1つ）・敵の攻撃 6・待つ亡者 `minions: 2`）。後の `minions`・`block.raised`・`block.raisedByMinions` が前と同じ。
                * C: 剣・盾を両方出す（例: 攻撃 10・盾 4・敵の攻撃 5・防御 4・待つ亡者 1）。前の出来事から `enemyBlock` の `raised` を消したものと、後の出来事が深く一致する。`castleHp`・`enemyHp`・`strikingAttack` などほかの結果も一致し、`minions` は「前の `minions` − 前の `enemyBlock.raised`」と一致する。
                * D: 城が落ちる攻防（先制あり・なしの両方。先制は入力 `firstStrike` に `HeroFirstStrike` の形の値を入れる。形は `js/rules/heroes.js` の型を読んで合わせる）と、敵を倒す攻防。`block.raised`・`raisedByMinions` が前後とも 0 で、ほかは C と同じ比べで一致する。
                * E: 城の弓兵あり（入力 `archer: { power: 2 }` など。形は `heroes.js` の `HeroArcher`）で剣が敵の防御に当たる攻防。C と同じ比べで一致する。
            4. 結果（各場合の前後の `minions`・`raised` の値と、一致したか）を「4. 詳細作業内容」のタスク1に書く。食い違いが C の比べ方の外で出たら、作業を止めて報告する。
        *   変えた .js ごとに憲法1章の構文チェック（`node --input-type=module --check < <ファイル>`）を通す。
        *   JSDoc は、型 `RaiseTroops` を含め、変えた関数・型のすべてに付いていることを確かめる。
*   [x] タスク2: 演出から剣を亡者に変える道を外す
    *   **監査** : あり（演出の表と段の項目を外し、ファイルをまたぐ弓兵の除外の説明を片付ける）
    *   **対象ファイル** :
        *   `./js/anim/raiseShow.js` :（更新）
        *   `./js/anim/battleSteps.js` :（更新）
        *   `./js/anim/troopRoster.js` :（更新。弓兵を足す関数の説明の1行だけ。`keep` の説明はタスク3）
        *   `./js/anim/troopMotion.js` :（更新。`TroopUnit.archer` の説明だけ。ほかはタスク3）
    *   **作業内容** :
        *   `raiseShow.js`:
            *   先頭の責務定義を「敵の攻撃で死んだ盾の兵を亡者（子）に変える見せ方。…」の意味に直す（3行以内）。
            *   `RAISE_VICTIMS` から `enemyBlock`・`shieldBlock` の行を消し、`block: 'defense'`・`strikeBlock: 'defense'` だけにする。型を `Readonly<Record<string, 'defense'>>` にし、説明を「段の種類 → 倒れて亡者になりうる自軍の兵の種類（凍結した表）。亡者になるのは敵の攻撃で死んだ盾の兵（`block`・`strikeBlock`）だけで、剣の段（敵の防御の `enemyBlock`・`shieldBlock`）は載せない（剣はほかの敵と同じく倒れる）。」の意味にする。
            *   `RaiseWatch.kind` の型を `'defense'` にする。
            *   `watchRaise` の `open` の絞り込みから `&& !unit.archer` を外し（`list.filter((unit) => unit.end === null)`）、JSDoc の「城の弓兵の兵（`archer`）は写さない（弓兵は亡者にならない）。」の行を消す。
            *   `raiseFallen` の中身は変えない。
        *   `battleSteps.js`:
            *   `enemyBlock` の出来事から段を作る所（`if (event.type === 'enemyBlock')` の中）の `...raisedMarkOf(event)` を外す（`steps.push({ type: defenseShow.blockStep, amount: event.amount })`）。
            *   `BattleStep.raised` の説明を「`block`・`strikeBlock` のみ: この段で倒れた盾の兵のうち亡者に変わる人数（出来事 `block` の `raised`（子の相打ちの段は `raisedByMinions`）の写し。出来事が持つときだけ付く）」にする。
            *   `raisedMarkOf` の説明を「出来事が亡者になる人数 `raised`（敵自身の攻撃で死んだ盾の分）を持つときだけ…」に、`@param event` を「出来事（`block`。城の被害の段にも呼ばれるが `raised` を持たない）」の意味に直す。中身は変えない。
        *   `troopRoster.js`: 城の弓兵を足す関数の説明（320 行目）の「石化・魅了（小）・亡者の兵の選びからも除く（`petrifyTroops`・`buildBeguileTrack`・`watchRaise`）。」を「石化・魅了（小）の兵の選びからも除く（`petrifyTroops`・`buildBeguileTrack`）。」にする。
        *   `troopMotion.js`: `TroopUnit.archer` の説明（88 行目）の「人数の表示の元・石化・魅了（小）・亡者の兵の選びから除くためだけに使い」を「人数の表示の元・石化・魅了（小）の兵の選びから除くためだけに使い」にする。
        *   `minionShow.js`・`battleTimeline.js` は変えない（相打ちの段の `raised` と、`watchRaise`・`raiseFallen` の呼び出しは今のまま）。
        *   変えた .js ごとに構文チェックを通す。JSDoc を確かめる。
*   [x] タスク3: 本体に当たった剣を城へ帰すネクロマンサーだけの仕組みを片付ける
    *   **監査** : あり（見え方の項目・関数・体の値・引数の受け渡しをファイルをまたいで外し、同じ `keep` を使うグリフォンの空振りを壊さないことを確かめる）
    *   **対象ファイル** :
        *   `./js/looks/enemyLooks.js` :（更新）
        *   `./js/looks/enemies/` の全25ファイル（`basilisk.js`・`blackKnight.js`・`boar.js`・`demonLord.js`・`demonSoldiers.js`・`dragon.js`・`elderLich.js`・`emperor.js`・`giant.js`・`goblinKing.js`・`goblins.js`・`golem.js`・`griffon.js`・`hydra.js`・`imperialSoldiers.js`・`imperials.js`・`mushroom.js`・`necromancer.js`・`ogres.js`・`salamander.js`・`siren.js`・`skeletons.js`・`slime.js`・`thieves.js`・`wolf.js`） :（更新）
        *   `./js/anim/enemyShows.js` :（更新）
        *   `./js/anim/enemyBody.js` :（更新）
        *   `./js/anim/troopRoster.js` :（更新。先頭の責務定義と `chargePoints` の説明）
        *   `./js/anim/troopMotion.js` :（更新。`woundHits` と `touchTroopPoints` の説明）
        *   `./js/rules/config.js` :（更新。先頭の `show` の言葉だけ）
    *   **作業内容** :
        *   `enemyLooks.js`: `ShowLook` の `@property {boolean} swordsReturn …` の行を消す。
        *   `js/looks/enemies/` の25ファイル: `show` の中の `swordsReturn: false,`（`necromancer.js` は `swordsReturn: true,`）の1行だけを消す。ほかの値・並びは変えない。`necromancer.js` の `necromancerLook` の説明の「本体に当たった剣は城へ帰る」を消す（「ネクロマンサーの見え方（絵の敵。亡者は `minion` で持ち、`horde` は null）。」）。
        *   `enemyShows.js`: `enemySwordsReturn` の関数と JSDoc を消す。
        *   `enemyBody.js`:
            *   import から `enemySwordsReturn` を外す（`import { enemyBodyStyle, enemyDents } from './enemyShows.js';`）。
            *   先頭の責務定義の「（精鋭は自分のポイントを1回で使う。絵の体に当たって城へ帰る剣を含む）」を「（精鋭は自分のポイントを1回で使う）」にする。
            *   `EnemyBody` の `@property {boolean} swordsReturn …` の行を消し、`BODY_SETUPS.horde` の `swordsReturn: false,`・`BODY_SETUPS.figure` の `swordsReturn: enemySwordsReturn(typeId),` を消す（`brood`・`legion` は `...body` の写しなので書き足さない）。
            *   `BODY_HITS.figure` の `chargePoints` の呼び出しの最後の引数 `body.swordsReturn` を外す（`'hit'` までの7引数）。
        *   `troopRoster.js`:
            *   先頭の責務定義の「当たる（敵の HP を減らす当たりの記録・当たって残る剣を含む）」を「当たる（敵の HP を減らす当たりの記録・空振りして当たって残る剣を含む）」の意味に直す。
            *   `chargePoints` の `@param keep` を「真なら、着いた時刻に落ちたり傷ついたりせず、ポイントだけ減らして残る（`touchTroopPoints`。グリフォンが飛び去った後の空振りの剣（`flightShow.js` の `swingAtNothing`）が使い、残った兵は最後に使われなかった兵と一緒に城へ帰る）。省くと false（敵の体への当たりはいつも false）」の意味に直す。`chargePoints` のコードは変えない。
            *   `rosterEndTimes` の説明（「当たって残りのポイントを使い切り、後で城へ帰った兵」）はグリフォンの空振りにも当てはまる一般の言葉なので変えない。
        *   `troopMotion.js`:
            *   `TroopUnit.woundHits` の説明の「（傷ついた当たりと、城へ帰る剣の当たり。…）」を「（傷ついた当たりと、空振りして残る剣の当たり（グリフォンが飛び去った後）。…）」にする。
            *   `touchTroopPoints` の説明の「（当たって落ちずに残る。後で城へ帰る）」を「（当たって落ちずに残る。後で城へ帰る。グリフォンが飛び去った後の空振りの剣が使う）」の意味に直す。コードは変えない。
        *   `config.js`（`show` の言葉だけ）: 36 行目の `show` の必須の項目の並びから「`swordsReturn`・」を消す。54 行目の「`show.swordsReturn` は `false`。」を消す。61 行目の「本体に当たった剣を城へ帰すなら `show.swordsReturn: true`。」を消す。
        *   `flightShow.js` は変えない（`swingAtNothing` は `keep` に `true` を直に渡しており、体の値を読まない）。
        *   確かめ: `git grep swordsReturn` と `git grep enemySwordsReturn` が何も出さない（`_log/` の REQ・RES は除いて見る: `git grep -n swordsReturn -- ':!_log'`。REQ・RES の中の言葉は数えない）。
        *   変えた .js ごとに構文チェックを通す（25ファイルを含む）。JSDoc を確かめる。
*   [x] タスク4: 敵の説明の文・マスターの表の `memo`・敵のアイデアメモを直す
    *   **監査** : なし（文字・`memo` の列・資料の1行だけで、判断の要らない変更）
    *   **対象ファイル** :
        *   `./js/view/enemyInfoText.js` :（更新）
        *   `./js/master/enemies.js` :（更新。`necromancer` の行の `memo` だけ）
        *   `./js/master/enemySkills.js` :（更新。`necromancer_raise` の行の `memo` だけ）
        *   `./_doc/バトリティア_アイデアメモ_敵.md` :（更新。1行足すだけ）
    *   **作業内容** :
        *   `enemyInfoText.js`: `ENEMY_GUIDES.necromancer` の配列を次の5要素にする（ほかの敵の行は触らない）: `'毎ターン、攻撃と'`・`'防御を同時にする。'`・`'攻撃で死んだ盾の兵が'`・`'亡者になり、次の'`・`'ターンの攻撃に加わる。'`。
        *   `enemies.js`: `necromancer` の行の `memo: '死んだ自軍の兵が亡者になる'` を `memo: '敵の攻撃で死んだ盾の兵が亡者になる'` にする。ほかの列は変えない。
        *   `enemySkills.js`: `necromancer_raise` の行の `memo` を `'ネクロマンサー: 亡者の印（敵の攻撃で死んだ盾の兵が、死んだ人数だけ次のターンに襲う）'` にする。ほかの列は変えない。
        *   アイデアメモ: 「**ネクロマンサー**（発注者の案）」の項目の「- 迫ること: 死なせるな。予告を見て、剣を出すか・寝かせるか・盾を出すかを選べ（…）。」の行（今の 86 行目）の直後に、次の1行をそのまま足す（元の行は消さない・直さない。後ろの空行はそのまま）:
            `- 261218: 剣を外した。亡者になるのは敵の攻撃で死んだ盾だけで、剣の扱い（敵の防御で死ぬ数・本体に当たった後の動き）はほかの敵と同じ。亡者を使う強い形は、ボスのエルダーリッチの役にする（エルダーリッチは今ハリボテ）。`
        *   変えた .js ごとに構文チェックを通す。
*   [x] タスク5: 通しの確かめ（決まりの検査・識別子の検査・残った言葉の検索）
    *   **監査** : なし（確かめを走らせて結果を書くだけ）
    *   **対象ファイル** :
        *   なし（コードは変えない。結果は本RESに書く）
    *   **作業内容** :
        *   ゲームのルートで `node tools/check.mjs` と `node tools/checkIds.mjs` を走らせ、どちらも OK で終わることを確かめる。
        *   `git grep -n swordsReturn -- ':!_log'`・`git grep -n enemySwordsReturn -- ':!_log'` が何も出さないことを確かめる。
        *   剣の亡者の言葉が残っていないかを検索で確かめる: `git grep -n -e "敵の防御で死んだ" -e "城へ帰る剣" -e "raise.sword" -e "enemyBlockEvent" -- 'js/*.js'`（`battleSteps.js` の `buildBattleSteps` の局所の変数 `enemyBlockEvent`（出来事を探して量を読むだけ）は亡者と関係しないので残ってよい。それ以外が出たら直す所を報告する）。
        *   `git grep -n "raised" -- 'js/anim/*.js' 'js/rules/*.js'` で、`raised` が盾の段・出来事 `block` だけに付いていることを目で確かめる（`upgradeBoosts.js`・`deckView.js` の精鋭の `raised` は別の意味）。
        *   タスク1〜4で変えた .js の構文チェックを通しでもう一度走らせる。
        *   結果を「4. 詳細作業内容」のタスク5に書く。
*   [x] タスク6: JSDoc の記載漏れの確認・作業レポートの完成・開発資料の更新予定の確認
    *   **監査** : なし（確認と記録だけ）
    *   **対象ファイル** :
        *   `./_log/res/261218_1923_RES_Interrupt_ネクロマンサーを弱くする.md` :（更新）
    *   **作業内容** :
        *   タスク1〜4で変えた関数・型・表（`RaiseTroops`・`raiseTroopsOf`・`computeBattle`・`strikeEnemy`・`lostBattle`・`RAISE_VICTIMS`・`RaiseWatch`・`watchRaise`・`raisedMarkOf`・`BattleStep`・`EnemyBody`・`chargePoints`・`touchTroopPoints`・`TroopUnit`・`ShowLook`）の JSDoc に漏れ・古い言葉（剣の亡者・本体に当たった剣が城へ帰る）がないことを確かめる。
        *   本RESの「4. 詳細作業内容」を全タスク分そろえ、「5. 懸念事項・要確認ポイント」に実装で気づいたことを足す。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）に影響が出るかを確かめる。層の地図・責務の持ち主・ソースの引き方が変わらなければ、資料本体は変えず「開発資料の更新予定」は「特になし」のままにする（REQ の固定タスク「開発資料への反映」は、変わらないため不要）。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: ルール層から剣の亡者の数えを外す（入力 `raise` を盾だけの形にし、使われなくなる値を片付ける）と、前後の比べ
*   **作業内容** :
    *   `enemyRaise.js`: 責務定義を盾の兵に直し、型 `RaiseTroops`（`{ shield }`）を追加。`raiseTroopsOf` は `sword` を作らず、戻り値を `RaiseTroops|null` にした（引数の並びは同じ）。
    *   `battle.js`: `BattleInput.raise` を `RaiseTroops|null` 参照にし、`bySword`・`enemyBlockEvent.raised` を消して `raisedTotal = byMinions + byStrike`。`strikeEnemy` の戻り値から `swordTroops`・`enemyBlocked`・`enemyBlockEvent` を外し（`enemyBlocked` は局所の値）、`enemyBlock` は直に push。`lostBattle` の `enemyBlockEvent` 引数と0埋めを削除。責務定義・`BattleEvent`・`BattleCalc.minions`・`computeBattle`・`strikeEnemy`・`lostBattle`・`archer` の JSDoc を指示どおり直した。
    *   `enemyBattle.js`（表の説明2か所）・`enemySplit.js`（`hasMinions`）・`config.js`（足すときの2行と `EnemySpec.raise`）はコメントだけ直した。`show.swordsReturn` の言葉（config.js 36・54・61 行目）はタスク3のため未変更。
    *   構文チェック: 変更した5ファイルとも `node --input-type=module --check` を通過。`node tools/check.mjs` は「check: OK（339 ファイル）」。
    *   前後の比べ: 基準は `git archive fcbf309`（スクラッチパッドの before）。スクラッチパッドの cmp.mjs（リポジトリ外）で前後の `computeBattle` を比べ、すべて一致（前の `enemyBlock.raised` を消せば出来事は深く一致、`minions` は前 − 前の `enemyBlock.raised`、`block.raised`・`raisedByMinions` は同じ）。
        * A（攻3・盾0・敵防御6・敵攻撃3）: 前 minions 3 → 後 0。後の `enemyBlock` に `raised` なし。
        * B（盾5・敵攻撃6・待つ亡者2）: 前後とも minions 5、block [raised 3, byMinions 2]。精鋭を含む形（盾8・精鋭1・上振れ2）も前後とも 6、block [4, 2]。
        * C（攻10・盾4・敵攻撃5・防御4・亡者1）: 前 8 → 後 4（差 4＝前の `enemyBlock.raised`）、block [3, 1]。精鋭の剣を含む形（C2）: 前 6 → 後 2。
        * D: 城が落ちる攻防（先制なし・あり）は前後とも minions 0・block [0, 0]。先制で倒せず敵の攻撃を受ける攻防: 前 5 → 後 3。敵を倒す攻防: 前後とも 0・block [0, 0]。
        * E（弓兵 power 2・剣3・盾2・敵防御8・亡者1）: 前 5 → 後 2、ほかの結果は一致。

### タスク2: 演出から剣を亡者に変える道を外す
*   **作業内容** :
    *   `raiseShow.js`: 責務定義を盾の兵に直し、`RAISE_VICTIMS` を `block`・`strikeBlock`（`'defense'`）の2行だけにして型・説明を直し、`RaiseWatch.kind` を `'defense'` に。`watchRaise` の `&& !unit.archer` と説明の行を削除。`raiseFallen` は変えていない。
    *   `battleSteps.js`: `enemyBlock` の出来事から作る段の `...raisedMarkOf(event)` を外し、`BattleStep.raised`・`raisedMarkOf` の説明を指示どおり直した（`raisedMarkOf` の中身は同じ）。
    *   `troopRoster.js`（弓兵を足す関数の説明1行）・`troopMotion.js`（`TroopUnit.archer` の説明）から「亡者の兵の選び」「`watchRaise`」の言葉を外した。
    *   構文チェック: 変更した4ファイルとも通過。`node tools/check.mjs` は「check: OK（339 ファイル）」。`minionShow.js`・`battleTimeline.js` は未変更。
    *   監査の指摘で、`battleSteps.js` の `BattleStep.raised` の説明の「出来事の `raised`」を計画どおり「出来事 `block` の `raised`」に直した（構文チェック・`tools/check.mjs` 再通過）。

### タスク3: 本体に当たった剣を城へ帰すネクロマンサーだけの仕組みを片付ける
*   **作業内容** :
    *   `enemyLooks.js`: `ShowLook.swordsReturn` の行を削除。`js/looks/enemies/` の25ファイル: `show` の `swordsReturn` の1行だけを削除（`necromancer.js` は説明の「本体に当たった剣は城へ帰る」も削除）。
    *   `enemyShows.js`: `enemySwordsReturn` と JSDoc を削除。`enemyBody.js`: import・`EnemyBody.swordsReturn`・`horde`/`figure` の値・`BODY_HITS.figure` の最後の引数を削除し、先頭の責務定義の言葉を直した（`chargePoints` は `keep` 既定の false で呼ぶ）。
    *   `troopRoster.js`（先頭の責務定義・`chargePoints` の `@param keep`）・`troopMotion.js`（`woundHits`・`touchTroopPoints` の説明）をグリフォンの空振りの剣の話に直した（コードは変えていない）。`config.js` は `show` の言葉3か所から `swordsReturn` を消した。`flightShow.js` は未変更。
    *   確かめ: `git grep -n -e swordsReturn -e enemySwordsReturn -- js tools` が何も出さない。変えた .js（25ファイル含む）はすべて構文チェック通過。`node tools/check.mjs` は「check: OK（339 ファイル）」。

### タスク4: 敵の説明の文・マスターの表の `memo`・敵のアイデアメモを直す
*   **作業内容** :
    *   `enemyInfoText.js`: `ENEMY_GUIDES.necromancer` の3行目を `'攻撃で死んだ盾の兵が'` にした（ほかの4行・ほかの敵は不変）。
    *   `enemies.js`: `necromancer` の `memo` を `'敵の攻撃で死んだ盾の兵が亡者になる'` に。`enemySkills.js`: `necromancer_raise` の `memo` を計画どおりの文に。ほかの列・行は不変。
    *   `_doc/バトリティア_アイデアメモ_敵.md`: 86 行目の直後（87 行目）に「- 261218: 剣を外した。…」の1行を足した（元の行は不変、後ろの空行はそのまま）。
    *   構文チェック: 変更した3つの .js とも通過。

### タスク5: 通しの確かめ（決まりの検査・識別子の検査・残った言葉の検索）
*   **作業内容** :
    *   `node tools/check.mjs` は「check: OK（339 ファイル）」、`node tools/checkIds.mjs` は OK。
    *   `git grep -- ':!_log'` の形は使えなかったため、検索範囲をパスで明示する形（`-- js tools PROJECT_ARCHITECTURE.md _doc`）に置き換えた。`swordsReturn`・`enemySwordsReturn` は何も出なかった。
    *   `git grep -n -e "敵の防御で死んだ" -e "城へ帰る剣" -e "raise.sword" -e "enemyBlockEvent" -- 'js/*.js'`: 出たのは `battleSteps.js` 217・219 行目の局所変数 `enemyBlockEvent`（出来事を探して量を読むだけ）のみ。計画どおり残してよいもの。ほかは出ず、直す所なし。
    *   `raised` の検索（`js/anim/*.js`・`js/rules/*.js`）: 盾の段・出来事 `block`（`raised`・`raisedByMinions`）・`raiseShow.js`・`minionShow.js`・`battleTimeline.js` の呼び出しだけ。`battleSteps.js` 273 行目の `raisedMarkOf` は `block`／`castleDamage` の出来事から作る段（`enemyBlock` の段ではない）で、`enemyBlock` の段には付いていない。`upgradeBoosts.js` の `raised` は精鋭の別の意味。
    *   タスク1〜4で変えた .js（`git diff --name-only fcbf309 HEAD` の js・tools 配下の .js 全部）の構文チェックを通しで再実行し、すべて通過。コードは変えていない。

### タスク6: JSDoc の記載漏れの確認・作業レポートの完成・開発資料の更新予定の確認
*   **作業内容** :
    *   対象の関数・型・表（`RaiseTroops`・`raiseTroopsOf`・`computeBattle`・`strikeEnemy`・`lostBattle`・`RAISE_VICTIMS`・`RaiseWatch`・`watchRaise`・`raisedMarkOf`・`BattleStep`・`EnemyBody`・`chargePoints`・`touchTroopPoints`・`TroopUnit`・`ShowLook`）の JSDoc を、`js/` の検索（「剣の兵」「剣…亡者」「城へ帰る」「watchRaise」「亡者の兵の選び」）と目で確かめた。剣の亡者・本体に当たった剣が城へ帰る、と読める言葉は残っていない。残った「城へ帰る」は `troopMotion.js` の `touchTroopPoints`・`troopRoster.js` の `chargePoints` の説明（グリフォンの空振りの剣の話）と、`battleAnimConfig.js` の `returnMs`（使われなかった兵）で、どちらも今の動きに合っている。`config.js`・`battle.js` の説明には「剣の兵は亡者にならない」と書かれている。記載漏れはなく、コードは変えていない。
    *   本RESの「4. 詳細作業内容」を全タスク分そろえ、「5. 懸念事項・要確認ポイント」は計画時の記述に足すことがなかった（実装で新たに気づいた点なし）。
    *   開発資料（`PROJECT_ARCHITECTURE.md`）への影響: 層の地図・責務の持ち主・ソースの引き方は変わらない。「開発資料の更新予定」は「特になし」のまま。資料本体は変えていない。

## 5. 懸念事項・要確認ポイント
* **【関係する範囲】の外で読んだもの（計画時）**:
    * `js/rules/enemySplit.js` の `hasMinions` の前後（REQ では「読むだけの見込み」）。説明に「`raise`（死んだ自軍の兵の人数だけ生まれる）」があり、剣を含むと読めるので、タスク1でコメントだけ直す計画にした。
    * `js/anim/troopRoster.js` の城の弓兵を足す関数の説明（320 行目）と `rosterEndTimes`、`js/anim/troopMotion.js` の `TroopUnit.archer`（88 行目）。`watchRaise` の弓兵の除外が、剣の行を外すと使われなくなるため、説明の言葉を合わせて直す（タスク2）。
    * `js/anim/battleTimeline.js` の先頭と `watchRaise`・`raiseFallen` の呼び出し（727〜734 行目）、`js/anim/impactLog.js` の `woundHits` の使い方（`grep` だけ）。どちらも変えない。
    * `js/rules/suspendData.js` の敵の状態の説明（`grep` だけ）。中断データの形は待っている子・亡者の数 `minions` だけで、剣・盾のポイントの形は保存しない。保存の形は変わらないので、セーブデータの型の番号（`SAVE_VERSION` `01.04.06`）は上げない。
    * `_doc/バトリティア_アイデアメモ_敵.md` の 78〜89 行目（REQ がパス指定した「ネクロマンサー」の項目。足す位置の確かめのため）。
* **弓兵の除外の片付け（タスク2）**: `watchRaise` の `!unit.archer` は、`RAISE_VICTIMS` が盾（`defense`）だけになると、弓兵（名簿の `attack`）が選ばれる道がなくなるので外す。将来、剣の段を亡者の表に戻すときは、弓兵の除外も戻す必要がある（今回はやらない）。
* **前後の比べの基準（タスク1）**: 前の基準は、計画時の HEAD `fcbf309` の `js/rules/`・`js/master/` を `git archive` でスクラッチパッドに取り出したもの。タスクごとのコミットで HEAD が進んでも、`fcbf309` を指せば同じ基準になる。
* **演出の目視（テストプレイ）**: 敵の防御で死んだ剣がほかの敵と同じように倒れること、本体に当たった剣が当たった所で消えること、盾の亡者の歩き・「攻撃8 +5」の出方が今のままであること、グリフォンが飛び去ったターンの空振りの剣が城へ帰ることは、Node では確かめられないので、発注者のテストプレイで確かめてほしい（REQ の「テストプレイで確かめること」）。
