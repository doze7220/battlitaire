# RES: 作業計画・作業レポート (Interrupt) : 開発資料を縮め、敵を足しても伸びない書き方にする
* 参照元REQ: `./_log/req/261224_0114_Interrupt_開発資料を縮め敵を足しても伸びない書き方にする.md`

## 1. 作業目的
開発資料 `PROJECT_ARCHITECTURE.md` の本文（今 4,953 字、上限 5,000 字）を 4,000 字くらいに縮め、敵の仕組みを足しても2章に名前を足さなくてよい書き方にする。
1つのファイルだけで決めるものの持ち主は、ソースのコメントの「ここだけ」の印で引く形にする。そのために、本文から外す事実が印でたどれるように、足りない印をソースのコメントに足す。
ゲームの動き・見た目・値・セーブデータは変えない。`js/` で触るのはコメントだけ。

## 2. アーキテクチャ設計
### 要件1: 開発資料を書き換える（最終の固定タスク）
* 冒頭の記載方針の「書くのは次の3つだけ」の項目の末尾に、REQ の要件1 の引用の1文を足す。
* 2章を、REQ の要件1 の「縮めた後の2章」のコードブロックの中身に、そのまま置き換える。1章・3章は変えない。
* 計画の時点で REQ の文面を当てはめて数えた結果は 3,982 字（今は 4,953 字）。REQ の数字と同じ。
* 今の2章と突き合わせた結果、乱数・日付・URL・`Storage`・`Sound`・スプライトの import・`CanvasCache`・`Engine.addButton` の行は、1字も変わらない（`tools/check.mjs` の `DEPENDENCIES`・`FORBIDDEN_TOKENS` は直さない）。
* 改行コードは CRLF のまま。

### 要件2: 「ここだけ」の印
印の決まり:
* 先頭の責務定義に足すときは、今ある行の末尾に続けて書く。行は増やさない。
* 確かめて事実だった範囲だけを書く。「数えと量」の一部がほかのファイルにもあるものは、印の文を、そのファイルだけで決めている範囲に絞る。
* 同じ数え・式がほかのファイルにもあるもの（`enemyBeguile.js`・`enemyLegion.js`）は、REQ の決まりどおり先頭に印を足さない。どちらも関数のコメントに印がすでにあるので、`git grep` ではたどれる。詳しくは5章。

確かめた結果の対応表（「先頭」＝ファイルの先頭の責務定義、「関数」＝関数のコメント。フォルダを書かないものは `js/rules/`）:

| 外す事実 | 持ち主 | 計画の時点の結果と、すること |
| --- | --- | --- |
| ★の抽選の確率を戻す決まり | `buildEnemyPools.js` | 印あり（先頭）。変えない |
| ★の候補 | `enemyTypes.js` の `enemyTypeIdsOfStar` | 印なし。関数に足す（タスク2） |
| 通しの番号で引くステージの行 | `stageSpecs.js` | 印あり（先頭）。変えない |
| 3択の表の種類、出せるか | `upgradeOffer.js` の `defeatOfferKind`・`isOfferable` | 印あり（関数）。変えない |
| ACT バフの★の抽選 | `upgradeOffer.js` の `drawStarChoices` | 印なし。抽選を持つのはこの関数。関数に足す（タスク2） |
| 強化の合計のかっこの中 | `upgradeBoosts.js` | 印あり（関数。列・英雄の枠・ジョーカーの枚数・城の結界・控えに置く行動・控えに戻る回数・総攻撃・妨害を防ぐ回数）。変えない |
| 総攻撃で放つ列と、押せるか | `releaseAll.js` | 印あり（先頭）。変えない |
| 城が一度だけ倒れないの判定 | `battle.js` の `endureFall` | 印あり（先頭・関数）。変えない |
| 減った最大 HP と、城を直す式 | `castleHp.js` | 印なし。先頭に足す（タスク2） |
| ステージの加算 | `stageBonus.js` | 印あり（先頭）。変えない |
| 激昂の倍率 | `enemyRage.js` | 印あり（先頭）。変えない |
| 精鋭1体ずつのポイントの割り振り | `enemyRaise.js` の `elitePointsOf`・`campElitePointsOf` | 印あり（関数）。変えない |
| 枠ごとの合わせ方・抜ける兵・返す量 | `heroes.js` | 印あり（関数）。変えない |
| 行き先を変える量と、玉ごとの分け | `releaseConvert.js` | 印あり（先頭）。変えない |
| もらえる英雄の候補と抽選 | `heroGift.js` | 印なし。先頭に足す（タスク2） |
| 英雄のレベルの上限 | `buildHeroes.js` | 印あり（先頭・関数）。変えない |
| 敵の妨害を防ぐかの判定 | `ailmentGuard.js` | 印あり（先頭）。変えない |
| 敵の妨害を防ぐ残りの回数 | `ailmentGuard.js` の `ailmentGuardsLeftOf` | 印なし。関数に足す（タスク2） |
| 列に残る火 | `columnFire.js` | 印は関数 `planColumnFires` にだけある。先頭に足す（`columnFires` の名前も。タスク1） |
| 魅了 | `enemyCharm.js` | 印は関数にだけある。先頭に足す（タスク1） |
| 魅了（小） | `enemyBeguile.js` | 印は関数（`rollBeguileCount`・`beguileTakenOf`）にある。人数の数えが `battle.js` にもあるので、先頭には足さない |
| 首と全回復 | `enemyHeads.js` | 印なし。先頭に足す（タスク1） |
| 軍勢 | `enemyLegion.js` | 印は関数（上限・線・駆けつける前の人数・攻防の後の人数）にある。攻めてくる人数の頭打ちが `enemyActions.js` にもあるので、先頭には足さない |
| 行動回数の盗み | `enemyTheft.js` | 先頭は「このファイルの `stolenBy` だけ」で、`git grep` の形に合わない。先頭を直す（タスク1） |
| 穴掘り | `enemyBurrow.js` | 印は関数にだけある。先頭に足す（タスク1） |
| デス詠唱 | `enemyChant.js` | 印は関数 `chantLineOf` にだけある。先頭に足す（タスク1） |
| デス | `enemyDeath.js` | 印あり（先頭）。変えない |
| 復讐の剣 | `enemyRevenge.js` | 印なし。先頭に足す（タスク1） |
| 本体に通った量 | `bodyDamage.js` | 印なし。先頭に足す（タスク1） |
| ACT の区切り | `actPlace.js` | 印あり（先頭・関数）。変えない |
| クリアの決着 | `actPlace.js` の `battleOutcomeOf` | 印なし。関数に足す（タスク2） |
| クリアの報酬 | `clearReward.js` | 印なし。先頭に足す（タスク2。範囲は「選べる英雄と上げる中身」。5章） |
| クリアの報酬の保存と記録の順 | `js/scenes/clearRewardFlow.js` | 先頭の責務定義に書いてある。変えない |
| 演出の時刻の例外の5つの関数 | `js/anim/battleTimeline.js` | 先頭に5つともそろっている。要件3 の文を足す（タスク2） |
| （表に無い）攻城兵器・子・溜め・石像・親と子・敵の防御 | `enemySiege.js`・`enemySplit.js`・`enemyStock.js`・`enemyStone.js`・`enemyParts.js`・`enemyDefense.js` | 先頭に足す（タスク1）。`enemySiege.js` の `siegePowerOf` の関数の印は残す |

### 要件3: 敵の仕組みを足すときの決まり
* `js/rules/config.js` の「足すときに書き足す所（敵の種類）」の「- ルール層:」の中、「ターンをまたいで持つ新しい敵の状態…」の項目の直前に、1項目を足す。ここは責務定義ではないので、行を1つ増やしてよい。
* `js/anim/battleTimeline.js` の先頭の3行目、例外の並びのかっこの終わり（「きっかけの時刻は返さない」の直後、`）` の前）に、短い文を足す。行は増やさない。

### 要件4: 確かめ
* 検査は3つとも、計画の時点で合格している（`check.mjs`・`checkIds.mjs`・`listStages.mjs --check`）。
* コメントだけかの確かめ（合格したタスクは1つずつコミットされるので、比べる起点をタスクで変える）:
  * タスク1・2（コミット前の差分を見る）: `git diff -U0 -- js | grep -E '^[+-]' | grep -vE '^(\+\+\+|---)' | grep -vE '^[+-][[:space:]]*\*'` の出力が空になること。
  * タスク3（計画のコミットを起点にする）: `git log --oneline` で、この RES の名前に ` PLAN` が付いたコミットを探し、`git diff -U0 <PLANのコミット> -- js | grep -E '^[+-]' | grep -vE '^(\+\+\+|---)' | grep -vE '^[+-][[:space:]]*\*'` の出力が空になること。あわせて、`git diff --stat <PLANのコミット> -- js` に対象の 23 ファイル（タスク1 の 14 とタスク2 の 9）が出ること（空振りでないこと）を確かめる。
* 改行コードの確かめ: 作業の前後で `git ls-files --eol` の作業ツリーの側（`w/`）が変わらないこと。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/rules/`（ルール層）、`./js/anim/`（`battleTimeline.js` だけ）、ルートの `PROJECT_ARCHITECTURE.md`
*   **関連する論理クラス**: 上の対応表の関数・モジュール

### 参照する責務
*   `js/rules/`: ルール層（状態・操作・計算・設定）。import は中だけ（`config.js` は `js/master/` も）。
*   `js/anim/`: 時間で進む見た目の動き。ルール層の量は写しを使うだけで、数え直さない。
*   `battle.js`: 攻防の出来事の並びと結果を求める計算。仕組みごとの数えは、仕組みのファイルの関数を呼んで求める。
*   `enemyActions.js`: 敵の行動の形。`enemyIntent.js`: 予告に加算・激昂の倍率・振りかぶりの割合をかける。`amountRoll.js`: 幅の中の量の抽選。
*   `config.js` の先頭: 種類を足すときに書き足す手順の置き場所。
*   憲法3章「決まりと手順はソースに書く」: 決まりは守る側の関数のコメントに、手順は一覧を持つファイルの先頭に書く。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   記載方針の「書くのは次の3つだけ」の項目に、REQ の1文を足す。
*   2章を、REQ の「縮めた後の2章」に置き換える。
*   1章・3章は変えない。反映はタスク3（最終の固定タスク）だけで行う。

## 3. タスクリスト
*   [x] タスク1: 敵の仕組みのファイルの先頭に印を足す（要件2 の前半）
    *   **監査** : あり（印の範囲が事実と合うかの判断が要る）
    *   **対象ファイル** :
        *   `./js/rules/enemyCharm.js`・`enemyHeads.js`・`enemyTheft.js`・`enemyBurrow.js`・`enemyChant.js`・`enemyRevenge.js`・`bodyDamage.js`・`columnFire.js` :（更新。先頭のコメントだけ）
        *   `./js/rules/enemySiege.js`・`enemySplit.js`・`enemyStock.js`・`enemyStone.js`・`enemyParts.js`・`enemyDefense.js` :（更新。先頭のコメントだけ）
    *   **作業内容** :
        *   足す前に、下の範囲がほかの `js/` のファイルに書かれていないかを、呼び出し元と語の検索でもう一度確かめる。書かれていれば足さず、5章に書く。
        *   先頭の責務定義の、指定した行の末尾に文を続ける。行は増やさない。ほかの言い回しは変えない。

        | ファイル | 足す所 | 足す文 |
        | --- | --- | --- |
        | `enemyCharm.js` | 3行目の末尾 | 敵についた兵の数えと、それで決まる予告の量を求めるのはここだけ（ほかで数え直さない）。 |
        | `enemyHeads.js` | 3行目の末尾 | 首の数・噛む先・割り振り・全回復の量を求めるのはここだけ。 |
        | `enemyTheft.js` | 3行目の2つ目の文を置き換え | 減る量の計算（割り算・上限）はここだけ（`stolenBy`）。 |
        | `enemyBurrow.js` | 3行目の末尾 | 穴掘りの数えと、直接攻撃の量（結界・城で減る前）を求めるのはここだけ（ほかで数え直さない）。 |
        | `enemyChant.js` | 3行目の末尾 | 中断の線と、中断したかを決めるのはここだけ。 |
        | `enemyRevenge.js` | 3行目の末尾 | 来るまでの残りのターンの抽選と、攻防の後の溜まった量を求めるのはここだけ。 |
        | `bodyDamage.js` | 2行目の末尾 | 出来事の並びから合計を求めるのはここだけ。 |
        | `columnFire.js` | 2行目の末尾 | 状態は敵の `columnFires`。決めるのはここだけ（ほかで数え直さない）。 |
        | `enemySiege.js` | 3行目の末尾 | 撃つまでの数え・威力・当たる量を求めるのはここだけ。 |
        | `enemySplit.js` | 3行目の末尾 | 与えたダメージから生まれる数の式はここだけ。 |
        | `enemyStock.js` | 3行目の末尾 | 溜めの付け方と、攻防の後の溜めを求めるのはここだけ（威力は `enemyIntent.js`）。 |
        | `enemyStone.js` | 3行目の末尾 | 石像の兵の数え（石になる・砕けた後・消える・解ける）はここだけ（砕ける量は `battle.js`）。 |
        | `enemyParts.js` | 3行目の末尾 | 親と子への HP の分け方と、局面を求めるのはここだけ。 |
        | `enemyDefense.js` | 3行目の末尾 | 張るかと量の抽選はここだけ（行動が決める防御 `guard` は `enemyActions.js`）。 |

        *   コードの行が変わっていないことと、改行コードが変わっていないことを確かめる（2章の要件4 のコマンド）。`node tools/check.mjs` を通す。
        *   JSDoc コメントの記載漏れがないことを確認し、4章のタスク1 を書く。開発資料への影響が分かったら、更新予定の欄に追記する（資料は直さない）。
*   [x] タスク2: 残りの印と、敵の仕組みを足すときの決まりを書く（要件2 の後半・要件3）
    *   **監査** : あり（印の範囲が事実と合うかの判断が要る）
    *   **対象ファイル** :
        *   `./js/rules/castleHp.js`・`heroGift.js`・`clearReward.js` :（更新。先頭のコメントだけ）
        *   `./js/rules/ailmentGuard.js`・`enemyTypes.js`・`upgradeOffer.js`・`actPlace.js` :（更新。関数のコメントだけ）
        *   `./js/rules/config.js`・`./js/anim/battleTimeline.js` :（更新。先頭のコメントだけ）
    *   **作業内容** :
        *   足す前に、タスク1 と同じ確かめをする。

        | ファイル | 足す所 | 足す文 |
        | --- | --- | --- |
        | `castleHp.js` | 2行目の末尾 | 城を直す式と、減った分を収める式はここだけ（例外は下の「言葉」の段）。 |
        | `heroGift.js` | 3行目の末尾 | 候補と抽選を決めるのはここだけ。 |
        | `clearReward.js` | 3行目の末尾 | 選べる英雄と上げる中身を決めるのはここだけ。 |
        | `ailmentGuard.js` の `ailmentGuardsLeftOf` | 説明の1行目の末尾 | 残りの回数（上限 − 使った回数）を求めるのはここだけ。 |
        | `enemyTypes.js` の `enemyTypeIdsOfStar` | 説明の1行目の末尾 | ★の候補を絞るのはここだけ。 |
        | `upgradeOffer.js` の `drawStarChoices` | 説明の1行目の末尾 | ACT バフの★を引くのはここだけ。 |
        | `actPlace.js` の `battleOutcomeOf` | 説明の1行目の末尾 | クリアの決着を決めるのはここだけ。 |

        *   `castleHp.js` の「言葉」の段にある、敵を倒した後の回復の例外の説明は、そのまま残す。
        *   `config.js` に足す項目（2章の要件3 の場所）: 「新しい敵の仕組みの数え・量・形の確かめは、`js/rules/enemy〈仕組みの名前〉.js` の1ファイルに置き、先頭の責務定義に「数えと量を求めるのはここだけ」と書く。2つ以上の仕組みが使う式は、`bodyDamage.js` のように別のファイルに分け、同じ印を書く。開発資料（`PROJECT_ARCHITECTURE.md`）には名前を足さない。」
        *   `battleTimeline.js` に足す文（2章の要件3 の場所）: 「。例外を足したら、この並びに足す」
        *   コードの行と改行コードが変わっていないことを確かめる。`node tools/check.mjs` を通す。
        *   JSDoc コメントの記載漏れがないことを確認し、4章のタスク2 を書く。開発資料への影響が分かったら、更新予定の欄に追記する（資料は直さない）。
*   [x] タスク3（固定タスク）: 開発資料を書き換え、全体を確かめる（要件1・要件4）
    *   **監査** : あり（外した事実が、ソースからたどれるかを見る）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新。REQ の例外として、このタスクだけで書き換える）
    *   **作業内容** :
        *   タスク1・2 が [x] であることを確かめてから始める。
        *   REQ の要件1 のとおりに、記載方針の1文と2章を書き換える。CRLF のまま保つ。ソースと食い違う行があれば、その行だけ直し、理由を4章に書く（本文は 4,200 字を超えない）。
        *   本文の字数を、`checkArchitectureDoc` と同じ数え方で数える。
        *   `node tools/check.mjs`・`node tools/checkIds.mjs`・`node tools/listStages.mjs --check` を通す（同時に走らせてよい）。
        *   `js/` の変更がコメントだけであることを、全体でもう一度確かめる。タスク1・2 はコミット済みなので、起点なしの `git diff` は使わず、2章の要件4 の「タスク3」のコマンド（計画のコミットが起点）を使う。`git diff --stat <PLANのコミット> -- js` に対象の 23 ファイルが出ることも確かめる。
        *   2章の1つ目の項目の `git grep` を実行し、対応表のファイルが全部出ることを確かめる（`clearRewardFlow.js`・`battleTimeline.js` を除く）。
        *   4章のタスク3 に、確かめた結果で直した対応表（外した事実・移した先・先頭か関数か）と、書き換えた後の字数を書く。
        *   テストプレイの確認の項目は「タイトルからステージ1 の BATTLE まで、ふつうに動く」だけ。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 敵の仕組みのファイルの先頭に印を足す
*   **作業内容** :
    *   `js/rules/` の14ファイルの先頭の責務定義に、3章の表の文をそのまま足した（`enemyTheft.js` は2つ目の文の置き換え）。行は増やしていない。
    *   足す前に、呼び出し元と語を `js/` で検索し直した。表の範囲と食い違って、足すのをやめたファイルはない（判断の要った所は5章）。
    *   確かめた結果: コメント以外の差分は空。`git ls-files --eol js` は作業の前後で同じ。14ファイルの構文チェックと `node tools/check.mjs` は合格。
    *   開発資料の更新予定に足すものはない。

### タスク2: 残りの印と、敵の仕組みを足すときの決まりを書く
*   **作業内容** :
    *   3章の表の7か所（`castleHp.js`・`heroGift.js`・`clearReward.js` の先頭と、`ailmentGuardsLeftOf`・`enemyTypeIdsOfStar`・`drawStarChoices`・`battleOutcomeOf` の説明の1行目）に、表の文をそのまま足した。
    *   `config.js` の「- ルール層:」の「ターンをまたいで持つ新しい敵の状態…」の直前に1項目（1行）を足し、`battleTimeline.js` の先頭の例外の並びのかっこの終わりに「。例外を足したら、この並びに足す」を足した。
    *   タスク1 の監査の指摘の直し: `enemySiege.js` の先頭の印の「当たる量」を「剣が兵器に当たる量」に直した（`siegeHitOf` は `min(剣の量, 兵器の HP)` を返し、`battle.js` はこれを呼ぶ。城への被害の量は指していない）。行は増やしていない。
    *   足す前に、呼び出し元と語を `js/` で検索し直した。表の範囲と食い違って、足すのをやめたものはない（判断の要った所は5章）。
    *   確かめた結果: コメント以外の差分は空。`git ls-files --eol js` は作業の前後で同じ。変えた10ファイルの構文チェックと `node tools/check.mjs` は合格。
    *   開発資料の更新予定に足すものはない。

### タスク3: 開発資料を書き換え、全体を確かめる
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` の記載方針の「書くのは次の3つだけ」の項目に REQ の1文を足し、2章を REQ の「縮めた後の2章」にそのまま置き換えた（改行は CRLF のまま）。ソースと食い違って直した行はない。1章・3章は変えていない。
    *   書き換えた後の本文は 3,982 字（書き換える前は 4,953 字。`checkArchitectureDoc` と同じ数え方）。
    *   `node tools/check.mjs`・`node tools/checkIds.mjs`・`node tools/listStages.mjs --check` は合格。
    *   PLAN のコミット（`ef3fdda`）を起点にした `js/` の差分は、コメント以外が空。`git diff --stat` は 23 ファイル。
    *   2章の `git grep` の結果に、下の表のファイル（`clearRewardFlow.js`・`battleTimeline.js` を除く）が全部出ることを確かめた。
    *   本文から外した事実と、移した先（「先頭」＝ファイルの先頭の責務定義、「関数」＝関数のコメント。フォルダを書かないものは `js/rules/`）:

| 外した事実 | 移した先のファイル | 先頭か関数か |
| --- | --- | --- |
| ★の抽選の確率を戻す決まり | `buildEnemyPools.js` | 先頭 |
| ★の候補 | `enemyTypes.js` の `enemyTypeIdsOfStar` | 関数 |
| 通しの番号で引くステージの行 | `stageSpecs.js` | 先頭 |
| 敵を倒した後の3択の表の種類、出せるかの判定 | `upgradeOffer.js` の `defeatOfferKind`・`isOfferable` | 関数 |
| ACT バフの★の抽選 | `upgradeOffer.js` の `drawStarChoices` | 関数 |
| 強化の合計のかっこの中 | `upgradeBoosts.js` | 関数 |
| 総攻撃で放つ列と、押せるか | `releaseAll.js` | 先頭 |
| 城が一度だけ倒れないの判定 | `battle.js`（`endureFall`） | 先頭と関数 |
| 減った最大 HP と、城を直す式 | `castleHp.js` | 先頭 |
| ステージの加算 | `stageBonus.js` | 先頭 |
| 激昂の倍率 | `enemyRage.js` | 先頭 |
| 精鋭1体ずつのポイントの割り振り | `enemyRaise.js` の `elitePointsOf`・`campElitePointsOf` | 関数 |
| 英雄の枠ごとの合わせ方・守りを抜ける兵・盾が受けた量から返す量 | `heroes.js` | 関数 |
| 放った兵の行き先を変える量の玉ごとの分け | `releaseConvert.js` | 先頭 |
| もらえる英雄の候補と抽選 | `heroGift.js` | 先頭 |
| 英雄のレベルの上限 | `buildHeroes.js` | 先頭と関数 |
| 敵の妨害を防ぐかの判定 | `ailmentGuard.js` | 先頭 |
| 敵の妨害を防ぐ残りの回数 | `ailmentGuard.js` の `ailmentGuardsLeftOf` | 関数 |
| 列に残る火（状態の `columnFires` も） | `columnFire.js` | 先頭（どの列に残るかは関数にも） |
| 魅了の数えと量 | `enemyCharm.js` | 先頭と関数 |
| 魅了（小）の数えと量 | `enemyBeguile.js` | 関数（先頭には無い。5章） |
| 首と全回復の数えと量 | `enemyHeads.js` | 先頭 |
| 軍勢の数えと量 | `enemyLegion.js` | 関数（先頭には無い。5章） |
| 行動回数の盗み | `enemyTheft.js` | 先頭と関数 |
| 穴掘りの数えと量 | `enemyBurrow.js` | 先頭と関数 |
| デス詠唱の数え | `enemyChant.js` | 先頭と関数 |
| デスの数え | `enemyDeath.js` | 先頭と関数 |
| 復讐の剣の数えと量 | `enemyRevenge.js` | 先頭 |
| 本体に通った量 | `bodyDamage.js` | 先頭 |
| ACT の区切り | `actPlace.js` | 先頭と関数 |
| クリアの決着 | `actPlace.js` の `battleOutcomeOf` | 関数 |
| クリアの報酬（選べる英雄と上げる中身） | `clearReward.js` | 先頭 |
| クリアの報酬を出すか（始めるか。DEBUG を除く） | `Game.js` の `canBeginClearReward` | 関数 |
| クリアの報酬の保存と記録の順 | `js/scenes/clearRewardFlow.js` | 先頭（変えていない） |
| 演出のきっかけの時刻の例外の5つの関数の名前 | `js/anim/battleTimeline.js` | 先頭 |

    *   テストプレイの確認の項目は「タイトルからステージ1 の BATTLE まで、ふつうに動く」だけ。

### 追加の修正（全タスクの後）: クリアの報酬を「出すか」の持ち主に印を足す
*   **作業内容** :
    *   本文から外した「クリアの報酬を出すか」が 2章の `git grep` で出なかった（REQ の表がこの関数を挙げていなかった）ので、`js/rules/Game.js` の `canBeginClearReward` のコメントの今ある行に「クリアの後に報酬を始めるかを決めるのはここだけ（DEBUG を除く）。」を足した。コードの行と改行コード、`PROJECT_ARCHITECTURE.md` は変えていない。
    *   `node tools/check.mjs`・`node tools/checkIds.mjs`・`node tools/listStages.mjs --check` は合格。

## 5. 懸念事項・要確認ポイント
REQ の表と実際のソースが違った所（どれも、コードもファイルの分け方も直さない）:
* **魅了（小）の人数の数えが2か所にある。** 奪う兵の人数の合計を、`enemyBeguile.js` の `beguileTakenOf` と、`battle.js` の `beguiledPeopleOf`（妨害を防ぐ判定の大きさ）の両方が足している。このため `enemyBeguile.js` の先頭には印を足さない。関数の印（2か所）で `git grep` には出る。
* **軍勢の、攻めてくる人数の頭打ちが2か所にある。** 「予告の人数と軍勢の数の小さいほう」を、`enemyLegion.js` の `legionBattleInput` と、`enemyActions.js` の `onslaughtAction` の両方が求めている。構えで決まる人数（割合をかけて切り上げ）も `enemyActions.js` の `rallyAction` にある。このため `enemyLegion.js` の先頭には印を足さない。関数の印（4つの事実）で `git grep` には出る。
* **クリアの報酬の「出すか」の持ち主は `clearReward.js` ではない。** クリアの後に始めるかは `Game.js` の `canBeginClearReward` が決め（関数のコメントに印がある。DEBUG を除く）、`clearReward.js` が決めるのは、選べる英雄がいるか（`hasRewardPick`）までである。再開のときに選べる英雄がいなければ画面を出さずに終える所は、`clearRewardFlow.js` の `skipRewardIfNone` にある（同じ `hasRewardPick` を呼ぶ）。受け取り済みかも、`clearRewardFlow.js` が `pick` が空かを直接見ている。`clearReward.js` の印は「選べる英雄と上げる中身」に絞る。

印の範囲を絞ったもの（一部を `battle.js` などが決めている）:
* 子: 城の側の子の分を、結界と城に割る所と、次のターンの子の数の合計（生まれた子・亡者・デスの寝返り）は `battle.js` にある。
* 石像: 砕ける量（攻撃の合計と石の盾のポイントの小さいほう）は `battle.js` にある。
* 攻城兵器: 当たった後の残りの HP の引き算と、結界で減る分は `battle.js` にある。
* 穴掘り: 城への直接攻撃の量のうち、結界で減る分と、城の残りの HP で頭打ちにする分は `battle.js`（`raidBarrier`・`raidDamage`）にある。`enemyBurrow.js` が求めるのは、減る前の量（`raid × power`）まで。
* 溜め: 体当たりの威力は `enemyIntent.js` にある（コメントにも書いてある）。
* 減った最大 HP: 減る量は `battle.js` の `takeEnemyStrike` が決め、敵を倒した攻防で 0 に戻すのも `battle.js` である。中断データの確かめ（`suspendData.js`）には、今の最大 HP と同じ引き算が1か所ある（値の確かめだけで、直す式ではない）。
* デス詠唱・復讐の剣: 演出（`chantShow.js`・`revengeShow.js`）は、敵の HP の表示の変化から残りと溜まった量を足し引きする。どちらも「表示の写しで、判定や合計はしない」とコメントに書いてあるので、別の数えとは見なさなかった。

確認してほしいこと:
* 新しい2章の「敵の仕組みの数えと量: 仕組み1つにつき1ファイル」は、上の魅了（小）・軍勢では、わずかに例外がある。資料の文面は REQ のとおりにする予定である。例外をなくすには関数を移す必要があり、今回の範囲の外なので、別の REQ にするかは発注者の判断になる。

読んだ範囲（REQ の【関係する範囲】の外）:
* 印が事実かを確かめるため、`js/` と `tools/` の全体を語で検索し、呼び出し元の該当の所を読んだ。主なものは `battle.js`・`Game.js`・`enemyIntent.js`・`enemyActions.js`・`debugIntents.js`・`debugControls.js`・`upgrades.js`・`upgradeEffects.js`・`starDraw.js`・`stageOrder.js`・`gameStats.js`・`behaviors/reign.js`・`js/anim/` の `chantShow.js`・`revengeShow.js`・`legionShow.js`・`stoneShow.js`・`releaseShow.js`・`js/view/charmLayout.js`・`js/scenes/clearRewardFlow.js`。
* 字数の数え方を合わせるため、`oz/tools/checkDocs.mjs` を読んだ。

タスク1 で判断した所（どれも印の文は表のとおり）:
* `enemyHeads.js` の「割り振り」は、噛みつきを首ごとに兵と城へ割り振ること（`biteTargetsOf`・`absorbBites`）を指す。一斉攻撃の首の数だけの量の並び（`bites`）と合計を作るのは `enemyActions.js` の `volleyAction`。
* `columnFire.js` の「決めるのはここだけ」は、火がどの列に残り、いつ消えるかの決まりを指す。妨害を防いだ攻防で火が残らないようにする所は `battle.js` の `burnCards` にある。

タスク2 で判断した所（どれも印の文は表のとおり）:
* `castleHp.js` の「城を直す式」は、傷ついた城を直すこと（`repairCastle`）を指す。強化で最大 HP が上がるときに今の HP も同じだけ増やす所（`upgradeEffects.js` の `castleMaxHp` の `take`）は、直す式とは見なさなかった。
* `enemyTypes.js` の「★の候補を絞る」は、排出テーブルから★で絞ること（`config.js` の言う「★の候補」）を指す。その候補から、動きの組や袋でどの敵を選ぶかは `stageOrder.js` が決める。
* `clearReward.js` の「上げる中身を決める」は、どの中身が報酬に選べるか（`rewardRaiseOf`。レベル上げだけ）を指す。中身の値（今と次のレベル）は `heroRecord.js` が求める（同じ行の手前に書いてある）。

作業のときの注意:
* 対象のファイルの改行コードは、作業ツリーで CRLF と LF が混ざっている（ファイルごとには1種類）。CRLF は `config.js`・`enemyBurrow.js`・`enemyCharm.js`・`enemySiege.js`・`enemyStone.js`・`enemyTypes.js`・`upgradeOffer.js`・`battleTimeline.js`・`PROJECT_ARCHITECTURE.md`。ほかの対象は LF。

タスク3 で気づいた所:
* 本文から外した「クリアの報酬（出すか・受け取り済みか）」は、`clearReward.js` の印の範囲（選べる英雄と上げる中身）に入らない。出すかは `Game.js` の `canBeginClearReward`（追加の修正で印を足したので `git grep` で出る）、受け取り済みかは `clearRewardFlow.js` を読む（上の「REQ の表と実際のソースが違った所」のとおり）。
* 2章の `git grep` は「ここだけ」「このファイルだけ」「この関数だけ」の形だけを拾う。今後、印を足すときはこの3つの形にする（「ここでだけ」などは出ない）。
