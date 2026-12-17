# RES: 作業計画・作業レポート (Interrupt) : 城と大きな敵の原点を基準の線にそろえる
* 参照元REQ: `./_log/req/261216_2240_Interrupt_城と大きな敵の原点を基準の線にそろえる.md`

## 1. 作業目的
戦闘フィールドの基準の線（兵の足元の範囲の真ん中。画面の y 240）の上に、城（x 240）と絵の敵（x 620）の置き場所を1つずつ固定し、絵の原点をそこに合わせて描く。絵の高さを測って置く高さを決める処理をなくす。あわせて、突進を相手の置き場所まで走り込む形に変え、ヒュドラの首を体と同じ原点の4つの絵に分けて、首が伸びる動きをなくす。要件4・5のほかは、画面の見た目を 0.25px 以内の差に保つ。

## 2. アーキテクチャ設計

### 要件1: 基準の線と置き場所
* **線の y の持ち主**は `js/view/layout.js` の `createBattleLayout` の中の1つの値 `lineY = groundY - fieldH / 2`（335 − 95 = 240）。`contactTop`・`contactBottom`・守りのドームの縁を求める高さ（今の `guardContactY`）も、この `lineY` から求める形に替え、`groundY - fieldH / 2` をほかに書かない（どれも値は変わらない）。線の決まり（何の線か・城と絵の敵の原点が載ること・背景の原点もここに来ること）は `lineY` のコメントに書く。
* **置き場所の x の持ち主**は `js/looks/battleStageLooks.js` の `castle.cx`（240）と `enemy.cx`（620）。値は変えず、説明を「置き場所の x」に直す。
* 描く側へ渡す点は2つだけ。
  * 城: `BattleLayout.castlePlace`（`{ x: castle.cx, y: lineY }`。凍結）。`battleStageView.js` は、城の絵をこの点に `drawUnit` する。
  * 絵の敵: `EnemyFigure.origin`（`{ x: enemy.cx, y: lineY }`）。今の `EnemyFigure.foot` をこれに置き換える（`foot` は残さない）。
* 背景は今までどおり `drawSpriteFit` で段の区画に収めて描く。範囲が y −240〜120 になるので、原点は画面の (360, 240) に出る。背景の置き方のコードは変えない。
* `createEnemyFigures` の引数は `{ lineY, centerX, maxHeight }` にする（`fieldTop`・`fieldBottom` をなくす）。`unitBoundsOf`・`unitScaleOf` を使って高さを測る式は消す。

### 要件2: 絵の原点をずらす
* 使うスクリプトは1回だけのもので、作業用の一時フォルダ（リポジトリの外）に置き、リポジトリに残さない。
* 対象の25ファイル（背景6・城・敵17・首の元）は、どれも `const spriteData = ` の後ろが `JSON.stringify(データ, null, 2)` と1文字も違わない形で、改行は LF、BOM なしであることを確かめてある。よって、次の手順で、数値のほかを1文字も変えずに書き換えられる。
  1. ファイルを文字として読み、import した既定の export から `draw` を除いたデータを `JSON.stringify(データ, null, 2)` にした文字列が、`const spriteData = ` の直後にそのままあることを確かめる（違えば止める）。
  2. データの中の、数値の `x` と `y` を両方持つすべてのオブジェクト（`points` の要素・`segments` の `control1`・`control2`・だ円の要素自身。`elements` と `source` の両方。`children` があればその中も）に `x += dx`・`y += dy`、`bounds` の `minX`・`maxX` に dx、`minY`・`maxY` に dy を足す。dx が 0 のときは x に触れない。
  3. 同じ形で文字列にして、元の部分とだけ差し替える（前の説明と後ろの描く関数は元の文字のまま。LF のまま）。
* 対象のファイルのデータには、グラデーション・複合パス・不透明度は無いことを確かめてある（`fillGradient`・`opacity` のキーがない）。作業のときに見つかったら、止めて報告する。
* `unit_necromancer.js` と `unit_elder_lich.js` には、`source.shapes` の先頭に空のフォルダ（`"type": "group"`・`"children": []`）が1つずつある。中に座標はないので、空のまま書き写す。ほかの対象のファイルにフォルダは無い。
* **着手の前提**: `assets/sprites/` がコミット `5bec237` と同じであること（`git diff --stat 5bec237 -- assets/sprites` が空）。違っていたら、着手せず報告する。今の `bounds` は次のとおり（小数3桁に丸めたもの）。

| ファイル | 動かす量 (x, y) | 今の minX | 今の minY | 今の maxX | 今の maxY |
| --- | --- | --- | --- | --- | --- |
| `background_act1.js`〜`background_act6.js` | (0, +20) | −360 | −260 | 360 | 100 |
| `unit_castle.js` | (0, +200) | −145.334 | −596.702 | 144.084 | 1.079 |
| `unit_giant.js` | (0, +185) | −152.062 | −370.725 | 123.236 | 31.222 |
| `unit_golem.js` | (0, +195) | −151.093 | −390.244 | 142.354 | 28.333 |
| `unit_dragon.js` | (0, +185) | −182.904 | −369.131 | 138 | 31.128 |
| `unit_salamander.js` | (0, +185) | −198.904 | −369.131 | 122 | 31.128 |
| `unit_griffon.js` | (0, +187) | −201.904 | −373.131 | 119 | 27.128 |
| `unit_goblin_king.js` | (0, +140) | −140.8 | −280.508 | 217.629 | 12.8 |
| `unit_necromancer.js` | (0, +124) | −122 | −247.024 | 135.350 | 16.158 |
| `unit_elder_lich.js` | (0, +124) | −122 | −247.024 | 135.350 | 16.158 |
| `unit_slime.js` | (0, +121) | −202 | −241 | 189 | 18 |
| `unit_mushroom.js` | (0, +91) | −105.438 | −181.5 | 91 | 12.007 |
| `unit_boar.js` | (0, +90) | −135.229 | −180.313 | 171.367 | 17.759 |
| `unit_siren.js` | (0, +89) | −119.407 | −177.933 | 42.426 | 8.913 |
| `unit_hydra.js` | (0, +84) | −338.433 | −167.550 | 123.512 | 27.613 |
| `unit_emperor.js` | (0, +71) | −55.821 | −141.399 | 51.236 | 12.222 |
| `unit_black_knight.js` | (0, +71) | −55.821 | −141.399 | 51.236 | 12.222 |
| `unit_demon_lord.js` | (0, +71) | −55.821 | −141.399 | 51.236 | 12.222 |
| `unit_basilisk.js` | (0, +52) | −197.854 | −103.582 | 132.808 | 45.993 |
| `unit_hydra_head.js`（首1〜4の写しの元） | 1: (+96, −156)・2: (+58, −196)・3: (+19, −228)・4: (−19, −252) | −36.187 | −102 | 36.429 | 2 |

### 要件3: 見た目を変えないこと
* 体の枠・城の枠の下端を、線からの下向きの距離で置く。値の名前は `bottomDy`（画面の px）とし、`width`・`height` と同じ並びに書く。城は `BATTLE_STAGE_LOOKS.castle.bottomDy` ＝ 100（今の `bottomMargin` を置き換える。幅・高さと同じく背景の倍率をかける前の原寸）、敵は `FigureLook.bottomDy`（必須の項目）。

| 敵 | `bottomDy` | 敵 | `bottomDy` | 敵 | `bottomDy` |
| --- | --- | --- | --- | --- | --- |
| `giant` | 92.5 | `necromancer` | 62 | `hydra` | 42 |
| `golem` | 97.5 | `elderLich` | 62 | `emperor` | 35.5 |
| `dragon` | 92.5 | `slime` | 60.5 | `blackKnight` | 35.5 |
| `salamander` | 92.5 | `mushroom` | 45.5 | `demonLord` | 35.5 |
| `griffon` | 93.5 | `boar` | 45 | `basilisk` | 26 |
| `goblinKing` | 70 | `siren` | 44.5 | | |

* 体の枠は `rect = { x: centerX - w / 2, y: lineY + bottomDy - h, w, h }`（w・h の求め方は今のまま）。シールドの並べ先・口・数字・軍勢の数・怒りマーク・魅了・金貨・子の帯・生まれる所は、今までどおりこの `rect` から求めるので、計算の式は変えない。城の枠から求めるもの（ドーム・弓兵・当たりの範囲・玉の着く所）も同じ。
* 縮み・傾き・伸び縮みの軸は、今までどおり `rect` の下端の中央（`enemyView.js` の `applyFootPose`、`figureScale.js`）。絵を描く点（`origin`）とは別である。`figureScale.js` は式を変えず、先頭の責務定義の言葉だけをタスク3で直す。`minionPlaces.js`・`rageMarkView.js`・`beguileView.js`・`theftView.js`・`castleGuardView.js`・`castleArcherView.js`・`releaseLayout.js`・`lineupSilhouette.js`・`howToArt.js` は変えない。
* 倒れる動き（`enemyBody.js` の `fall`）の始まりの点と消える y は、今までどおり `rect` から求める。
* 計画のときに計算した枠の下端の差は、最大 0.25px（スライム）。

### 要件4: 突進は相手の原点まで走り込む
* **自軍の剣 → 絵の敵**: `EnemyBody.hitX` を、絵の置き場所の x（`figure.origin.x`）にする。シールドに当たる剣（`hitEnemyShield`）・空振りの剣（`flightShow.js` の `swingAtNothing`）・城へ帰る剣・弓兵の矢も、同じ `body.hitX` を読む。
  * これで要らなくなるもの（`EnemyBody` の `shieldHitX`・`figure`・`maxHp`、`BODY_HITS` の絵の行の HP の倍率の計算、`BODY_HITS` の各関数と `hitEnemyBody` の引数 `shownHp`、`troopRoster.js` の `chargePoints` が行き先の x `targetX` を関数で受ける分岐と、そのためだけの `spent`）は消す。`chargePoints` の `targetX` は数値だけにする（`chargeTo` の同じ分岐は今回の対象にしない）。縮む軸の x が置き場所の x と同じなので、縮んでも止まる所は変わらない。
* **敵の側の兵・炎・襲う子 → 城**: `TroopLayout.castleHitX` を、城の置き場所の x（`castlePlace.x`）にする。`BATTLE_STAGE_LOOKS.castle.hitInset` は消す。`castleTargetOf`・`addCastleHit` の式は変えない。`castleEntryX` も `castlePlace.x` から取る（値は今と同じ 240）。
* **体ごと突進する敵**: 行き先によって、絵のどの点を合わせるかが違う。`figureDash.js` の `DASH_TARGETS` を「着く x」ではなく「横のずれ dx」を返す表に替える。引数は（名簿、絵の原点の x `originX`、絵の前の縁の x `contactX`）。
  * `castle` と、兵がいないときの `defense`・`attack`・`heal`: `castleHitX − originX`（＝ 240 − 620 ＝ −380）。
  * `guard`: `guardHitX − contactX`（今のまま）。
  * 兵がいるときの `defense`・`attack`・`heal`: `一番前の兵の x + contactGap − contactX`（今のまま）。
  * `dashForward` は `(dash, roster, originX, contactX, to, style, t)` とし、`battleTimeline.js` の `addDash` が `body.hitX`・`body.contactX` を渡す。
* 絵の前の縁: `EnemyFigure.hitX` を `frontX` に改名する（値の式は今のまま `px(def.hit)`）。読むのは `EnemyBody.contactX`（今までどおり攻防の前の HP の倍率をかける）だけになる。見え方の値の名前 `figure.hit` は残し、説明を「絵の前の縁（体ごと突進する敵が、途中の兵・守りのドームの手前で止まる所）」に直す。攻城兵器の `siege.hit`・`SiegePlace.hitX` は変えない。
* 止まる x の前と後（画面の x。計画のときの計算）:

| 対象 | 前 | 後 |
| --- | --- | --- |
| 剣 → 猪の親 | 568.32 | 620 |
| 剣 → スライム（HP 最大）・キノコ | 562.81 | 620 |
| 剣 → 巨人・ゴーレム・皇帝・黒騎士 | 571.74 | 620 |
| 剣 → ネクロマンサー・エルダーリッチ | 581.39 | 620 |
| 剣 → サラマンダー・グリフォン・バジリスク・ヒュドラ・セイレーン・ドラゴン・魔王 | 563.79 | 620 |
| 剣 → ゴブリンキング | 557.00 | 620 |
| 敵の側の兵・炎・襲う子 → 城 | 302.5 | 240 |
| 体ごとの突進 → 城（横のずれ）: ゴーレム | −269.24 | −380 |
| 同: グリフォン | −261.29 | −380 |
| 同: キノコ・スライム（HP 最大） | −260.31 | −380 |
| 同: 猪の親 | −265.82 | −380 |

### 要件5: ヒュドラの首
* 見え方: `figure.heads` を、首の番号の順の識別子の並び `Object.freeze(['hydraHead1', 'hydraHead2', 'hydraHead3', 'hydraHead4'])` にする（型は `ReadonlyArray<string>`。型 `HeadsLook` は消す）。
* 配置: `EnemyFigure.heads` を `ReadonlyArray<{ sprite: string, top: { x: number, y: number } }> | null` にする。`top` は、首の絵の範囲の上端の、左右の真ん中の画面の位置。`unitBoundsOf(sprite)` の範囲 `b` から `x = sidePointX(origin.x, side, (b.minX + b.maxX) / 2 × unitScaleOf)`・`y = origin.y + b.minY × unitScaleOf` で、`enemyFigures.js` だけで求める。
* 描き方（`headView.js`）: 首は `ctx.translate(0, pose.drop)`・`globalAlpha *= pose.alpha` だけをかけ、体と同じ点 `figure.origin` に `drawUnit` する。傾け・縮め・付け根へ移す処理はなくす。数字は `top` から `BATTLE_STAGE_LOOKS.headLabel.above`（新しい値。29）だけ上に出し、`rise`・`row × gap` で上へずらすのは今のまま。
* 姿勢 `HeadPose` は `{ alpha, drop, label }` だけにする。
* 肖像（始まりの場面・敵情報・結果の画面）: `drawPortraitHeads` は、体の絵を枠に収めたときの原点の画面の位置と倍率に合わせて、4つとも体と同じ原点・倍率で描く。
* 時間割（`headShow.js`）:
  * 落ちる動きは、倒れる体（`enemyBody.js` の `fall`）と同じ作り方にする。首ごとに `createTroopUnit('figure', i, top.x, top.y, 0, 0)` を作り、`setTroopEnd(unit, 'fall', 落ち始める時刻, 段の下端の y)` で終わり方を決める。`top.y`（首の絵の上端）を始まりの点にし、段の下端（`battleLayout.area.y + area.h`）を消える y にするので、首の絵の全体が段の下へ出たときに消える。式・値（`popHeight`・`popMs`・`fallAccel`）は `troopMotion.js` のものを使い、書き写さない。種類 `'figure'` は横へ弾かれないので、横へ飛ばない。
  * 落ちる首は、体から離れて自分だけで落ちる。首は体と同じずれ（`figure.dy`）の中で描くので、落ちる首の `drop` からは、体のずれを引く（`sampleHeads(track, clock, bodyDy)`。`bodyDy` は `battleDirector.js` の `this.figure.dy`）。引かないと、最後の首と体が同時に落ちるときに2倍の速さで落ちる。
  * 生える首は `growAt` から `regrowMs` で `alpha` 0 → 1、`drop` は 0。まだ落ちている首も、`growAt` からはこの形にする。
  * 終わりの時刻 `headTrackEnd` は、落ちる首は `unit.end.doneAt`（`growAt` がある首は数えない）、生える首は `growAt + regrowMs`、数字は今のまま `at + headLabelMs` の最大。
  * 落ちる時刻・生える時刻・数字の時刻と `row` の決め方は変えない。
* 消す値: `battleAnimConfig.js` の `headFallMs`・`headFallDrop`・`headFallTilt`・`headLungeLeadMs`・`headLungeBackMs`、`headShow.js` の `lungeReach`・時間割の `lungeAt`。

### 要件6・7: メモとコメント
* `_doc/SPRITE_RULES.md` はタスク6、ソースのコメントは、それぞれのタスクで変えるファイルの中を直す。`spriteView.js` の先頭の決まりは、タスク2（基準点・絵の敵の置き方・背景の範囲）とタスク4（首）で直す。

### 途中の状態（タスクの間）
* タスク1の後: 置く高さの決め方だけが替わり、絵は体の枠の下端の中央（`foot`）に描く。見た目は今と 0.25px 以内で同じ。
* タスク2の後: 絵と描く点を同時に替えるので、絵がずれたまま止まる状態はない。首は、まだ元の絵 `hydraHead` を体の枠の付け根に描く（同じ位置に出る）。
* タスク4の後・タスク5の前: 首の位置・重なり・数字は新しい形。落ちる首は下がって薄くなる（傾かない）、伸びない、全回復では時刻が来るとすぐ現れる。動きが崩れるのはこの間だけで、エラーは出ない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./assets/sprites/`（絵）、`./js/looks/`（見え方の値）、`./js/view/`（配置と描き方）、`./js/anim/`（動き）、`./_doc/SPRITE_RULES.md`（発注者向けのメモ）
*   **関連する論理クラス**: `BattleLayout`・`TroopLayout`（`layout.js`）、`EnemyFigure`（`enemyFigures.js`）、`FigureLook`（`enemyLooks.js`）、`BattleStageLooks`（`battleStageLooks.js`）、`EnemyBody`（`enemyBody.js`）、`FigureDash`（`figureDash.js`）、`HeadTrack`（`headShow.js`）、`HeadPose`（`headView.js`）、`TroopUnit`（`troopMotion.js`）

### 参照する責務
*   層: `js/looks/` は値だけを持ち、import は中だけ。`js/view/` の import は中と `js/looks/` だけ。`js/anim/` の import は中と `js/looks/`、例外として `js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js` だけ（ほかの `js/view/` は JSDoc の型の参照だけ。配置は引数で受け取る）。どちらもルール層を実行時に import しない。
*   `assets/sprites/` の import は `js/view/spriteView.js` だけ。敵の側の左右反転は `drawUnit`・`drawUnitFit`・`troopView.js` の `drawTroop` だけ（ほかは陣営を渡す）。右向きの絵の上の点を画面の x にする式は `sidePointX` だけ。
*   `js/view/layout.js`: 画面の配置。`createBattleLayout` が戦闘の段の配置を作る。
*   `js/view/enemyFigures.js`: 敵の見え方の `figure` から、絵の敵ごとの配置を組み立てる（必要な基準の値は引数で受け取る）。
*   `js/view/headView.js`: 首と首ごとの数字を、渡された姿勢のとおりに描く。
*   `js/anim/figureDash.js`: 行き先の式と、駆け寄りの進み方・上下の高さ・跳ねの式はここだけに置く。
*   `js/anim/troopMotion.js`: 弾む・揺れる・跳ねて落ちる式はここだけに置く。
*   `js/anim/headShow.js`: 首の時間割と全回復の段の記録を作り、時計から首の姿勢を求める。
*   `js/anim/battleTimeline.js`: 演出のきっかけの時刻の持ち主。`js/anim/battleAnimConfig.js`: 攻防の演出の設定の値の持ち主。
*   首の数・噛む先・量・落ちる境目（`fallAt`）はルール層の値を読むだけで、数え直さない。描画の中で状態を変えない。敵の種類の識別子で分岐する if を書かない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   2章「責務の持ち主」に次の1行を足す（「ユニットの絵の向きと大きさ」の行の後）。本文は今 4,868 字（`check.mjs` の数え方）で、この行は 111 字なので、足しても 5,000 字に収まる。
    *   `*   戦闘の段の基準の線（y）と、城・絵の敵の置き場所: `js/view/layout.js` の `createBattleLayout`（x の値は `js/looks/battleStageLooks.js`）。`

## 3. タスクリスト
※ 全タスク共通:
* 変更した `.js` は、憲法1章の構文チェック（`node --input-type=module --check < ファイル`）と `node tools/check.mjs`・`node tools/checkIds.mjs` を通す。
* 既存のファイルの改行を変えない。`js/` の対象ファイルは LF と CRLF が混ざっているので、ファイルごとの今の改行のままにする（対象の絵のファイルと `_doc/SPRITE_RULES.md` は LF）。
* 確かめのスクリプトは作業用の一時フォルダに置き、リポジトリに残さない。変更の前の値は、`git archive 5bec237 js assets` を一時フォルダに展開したものから取る（`git checkout` などは使わない）。`js/view/` を Node で import するときは、`tools/checkIds.mjs` の `checkHeroIds` と同じ `registerHooks` で `assets/` を読み替える。配置は `createLayout({ screen: { width: 720, height: 1280 }, deckCount: 4, columnCount: 5, actionBlockCount: 3, coinBlockCount: 10 }).battle` で取れる。

*   [x] タスク1: 体の枠と城の枠を、基準の線からの決まった量で置く（見た目は変えない）
    *   **監査** : あり（配置の持ち主を替える、ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/looks/battleStageLooks.js` : 更新
        *   `./js/looks/enemyLooks.js` : 更新（型 `FigureLook` とその説明）
        *   `./js/looks/enemies/` の `giant.js`・`golem.js`・`dragon.js`・`salamander.js`・`griffon.js`・`goblinKing.js`・`necromancer.js`・`elderLich.js`・`slime.js`・`mushroom.js`・`boar.js`・`siren.js`・`hydra.js`・`emperor.js`・`blackKnight.js`・`demonLord.js`・`basilisk.js` : 更新（`bottomDy` の1行だけ）
        *   `./js/view/enemyFigures.js` : 更新
        *   `./js/view/layout.js` : 更新
    *   **作業内容** :
        *   城の `bottomMargin: 20` を `bottomDy: 100` に置き換える。敵17種の `figure` の `height` の次に、要件3の表の `bottomDy` を足す。型の説明も直す（下端の、基準の線からの下向きの距離。絵の範囲から計算せず、絵の大きさ・形を大きく変えたら手で直す値であること）。
        *   `createBattleLayout` に `lineY` を作り、城の枠の y を `lineY + (bottomDy − height) × 倍率`、`contactTop`・`contactBottom` を `lineY ∓ contactHalfH`、ドームの縁の高さを `lineY` から求める。線の決まりを `lineY` のコメントに書く。
        *   `createEnemyFigures` の引数を `{ lineY, centerX, maxHeight }` にし、`bounds` から足元を求める式と、その import・説明を消す。`foot` はこのタスクではまだ残し、体の枠の下端の中央 `{ x: centerX, y: lineY + bottomDy }` とする。
        *   確かめ: 変更の前と後で、絵の敵17種の `rect`・`foot`・`shieldArea`・`mouth`・`shieldCount`・`legionCount`・`hitX`・首の付け根、`rageMarkCenter`（倍率 1 と 0.5）、`minionPlaces`、`hordePlaces` の帯、`charmAbsorbSpot`・`charmIdleSpots`、城の `castle`・`castleGuard`・`castleArcher`・`troops.archerHome`・`castleHitArea`・`guardHitX`・`guardHitArea`・`contactTop`・`contactBottom` の差を計算し、どれも 0.25px 以内（丸めの誤差 1e-9 まで許す）であることを詳細作業内容に書く。
        *   JSDoc の記載漏れがないことを確認し、詳細作業内容を書く。開発資料に影響が出たら「更新予定」に足す。

*   [x] タスク2: 背景・城・敵17種の絵をずらし、原点を置き場所に合わせて描く
    *   **監査** : あり（絵をずらす変更）
    *   **対象ファイル** :
        *   `./assets/sprites/background_act1.js`〜`background_act6.js`・`unit_castle.js`・要件2の表の敵の絵17枚 : 更新（座標の平行移動だけ。首の絵 `unit_hydra_head.js` はこのタスクでは触らない）
        *   `./js/view/spriteView.js` : 更新
        *   `./js/view/layout.js` : 更新
        *   `./js/view/enemyFigures.js` : 更新
        *   `./js/view/battleStageView.js` : 更新
        *   `./js/view/enemyView.js` : 更新
        *   `./js/view/headView.js` : 更新
        *   `./js/view/charmLayout.js` : 更新（`fig.foot.x` → `fig.origin.x` と説明だけ）
        *   `./js/looks/battleStageLooks.js` : 更新（`castle.cx`・`enemy.cx` の説明だけ）
    *   **作業内容** :
        *   着手の前提（要件2）を確かめてから、要件2の手順でずらす。
        *   `SPRITE_TABLE` の背景の6行を `minY: -240, maxY: 120` に直す。`backdropFitScale` の確かめは残す。
        *   `BattleLayout.castlePlace` を足し、`drawBattleStage` の城をこの点に描く。`EnemyFigure.foot` を `origin`（`{ x: centerX, y: lineY }`）に置き換え、`enemyView.js` の2か所の `drawUnit`・`headView.js` の `drawPortraitHeads`・`charmLayout.js`・`layout.js` の `rageMarkCenter` を `origin` に替える。`applyFootPose` は変えない（軸は `rect` の下端の中央）。
        *   `spriteView.js`: `drawUnit` の引数と `unitFitPlacement` の戻り値の名前を、足元ではなく絵の原点を表す名前（`originX`・`originY`）に替え（読むのは `drawUnitFit` と `headView.js` だけ）、先頭の決まりと関数の説明を「足元が原点の絵（自軍の兵・英雄・群れの兵・子・亡者・攻城兵器）」と「基準の線が原点の絵（城・絵の敵・首）」の2種類に分けて直す。背景の範囲（x −360〜360・y −240〜120。原点の高さが基準の線）も直す。線の決まりの中身は `layout.js` の `lineY` を指すだけにする。`unitBoundsOf` の説明はタスク4で直す（タスク1の後からタスク4までは、一時的に読む所がない）。
        *   確かめ（どれも詳細作業内容に書く）:
            1. ずらしたファイルごとに、前と後の `elements`・`bounds`・`source` を突き合わせ、`x`・`y` の差が表の量と同じ（1e-9 まで許す）で、ほかの値・キー・並びに差がなく、`const spriteData` の外の文字が1文字も変わっていないこと。
            2. 「ファイル・動かした x, y・前の範囲・後の範囲」の表（発注者が手元の元データをずらすために使う）。
            3. 城・敵17種の絵の画面の範囲（置く点 ＋ `bounds` × 0.5。敵は左右反転）と、ヒュドラの首の画面の位置が、変更の前と 0.25px 以内で同じこと。タスク1で見た点が動いていないこと。背景の範囲が段の区画ちょうどで、原点が (360, `lineY`) に来ること。
            4. 枠に収める所（`unitFitPlacement` で求める絵の左上・大きさと、肖像の首の位置）が、変更の前と同じこと。
        *   JSDoc の記載漏れがないことを確認し、詳細作業内容を書く。開発資料に影響が出たら「更新予定」に足す。

*   [x] タスク3: 突進を相手の置き場所まで走り込ませる
    *   **監査** : あり（当たる所の決め方を替える、ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/view/layout.js` : 更新（`castleHitX`・`castleEntryX` と型の説明）
        *   `./js/view/enemyFigures.js` : 更新（`hitX` → `frontX`）
        *   `./js/looks/battleStageLooks.js` : 更新（`hitInset` を消す）
        *   `./js/looks/enemyLooks.js` : 更新（`FigureLook.hit`・`ShowLook.swordsReturn` の説明）
        *   `./js/anim/enemyBody.js` : 更新
        *   `./js/anim/figureDash.js` : 更新
        *   `./js/anim/troopRoster.js` : 更新（`chargePoints` の `targetX` を数値だけにする。分岐と JSDoc）
        *   `./js/view/figureScale.js` : 更新（先頭の責務定義のコメントだけ）
        *   `./js/anim/battleTimeline.js` : 更新（`addDash`・`addEnemyHit` の呼び方と、`castleTargetOf`・`addCastleHit`・`addDash` の説明）
        *   `./js/anim/flightShow.js`・`./js/anim/dashSteps.js`・`./js/anim/battleSteps.js`・`./js/anim/enemyShows.js` : 更新（止まる所の説明のコメントだけ。「城の前」「当たる位置の手前で止まり」を今の形に）
    *   **作業内容** :
        *   要件4の設計のとおりに替える。`enemyBody.js` の `contactX` は、今までどおり `scaledX(figure, figure.frontX, scale)`。
        *   `troopRoster.js` の `chargePoints` は、`typeof targetX === 'function'` の分岐と `spent` を消し、`targetX` の JSDoc を `{number}`（行き先の x）に直す。`chargeTo` は触らない。直す前に、`chargePoints` に関数を渡す呼び出しが `js/` に残っていないことを確かめる。
        *   `figureScale.js` の先頭の責務定義の「大きさに合わせた当たる位置」を、「大きさに合わせた絵の前の縁の位置」に直す（コードは変えない）。
        *   動きの時間・跳ね・進み方・縦の散らばり（`contactTop`〜`contactBottom`）は変えない。群れの敵・軍勢・子・攻城兵器に当たる剣（`chargePairs`・`siegeShow.js`・`legionShow.js`）は触らない。
        *   確かめ: 段の並びを作って `buildBattleTimeline` を動かすか、関数を直接呼んで、要件4の表の後の値（剣 620、城 240、体ごとの突進 −380）になること、縮んだスライムでも剣が 620・突進が −380 であること、守り・結界の行き先と途中の兵の前で止まる x が変更の前と同じこと（タスク1の 0.25px の範囲も x には響かない）を、前と後の値で詳細作業内容に書く。
        *   `hitInset`・`bottomMargin`・`shieldHitX` を読む所が `js/`・`tools/` に残っていないことを確かめる。
        *   JSDoc の記載漏れがないことを確認し、詳細作業内容を書く。開発資料に影響が出たら「更新予定」に足す。

*   [x] タスク4: ヒュドラの首を4つの絵に分け、体と同じ原点に描く
    *   **監査** : あり（絵をずらす変更と、首の配置の作り替え）
    *   **対象ファイル** :
        *   `./assets/sprites/unit_hydra_head1.js`〜`unit_hydra_head4.js` : 新規（`unit_hydra_head.js` を動かした写し）
        *   `./assets/sprites/unit_hydra_head.js` : 削除
        *   `./js/view/spriteView.js` : 更新（import・`SPRITE_IDS` とその型・`SPRITE_TABLE` の `hydraHead` を `hydraHead1`〜`hydraHead4` に替える。先頭の決まりの首・ファイル名の項、`unitBoundsOf` の説明）
        *   `./js/looks/enemyLooks.js` : 更新（`FigureLook.heads` の型、`HeadsLook` を消す、`heads.spots` の説明）
        *   `./js/looks/enemies/hydra.js` : 更新
        *   `./js/looks/battleStageLooks.js` : 更新（`headLabel.above: 29` と説明）
        *   `./js/view/enemyFigures.js` : 更新（`heads`）
        *   `./js/view/headView.js` : 更新
        *   `./js/view/enemyView.js` : 更新（首の説明のコメントだけ）
        *   `./js/rules/config.js` : 更新（コメントだけ。先頭の「首ごとに噛む先を持つ敵を足すとき」の `figure.heads`（首の絵・高さ・伸びる量・首ごとの付け根）を、首の番号の順の絵の識別子に直す）
    *   **作業内容** :
        *   着手の前に、`unit_hydra_head.js` がコミット `5bec237` と同じことを確かめる。要件2の手順で、表の量だけ動かした写しを4つ作り（LF）、元のファイルを消す。
        *   要件5の見え方・配置・描き方・肖像・数字の設計のとおりに替える。重なりの順（体 → 首1 → … → 首4 → シールドの印）は変えない。
        *   `HeadPose` の型・`REST_POSE`・`HIDDEN_POSE` を `{ alpha, drop, label }` にする。`headShow.js` はタスク5で直すので、ここでは触らない（まだ返している `scale`・`reach`・`tilt` は描く側が読まない）。
        *   数字は、落ちる首と一緒に動かさない（`pose.drop` を足さない。懸念事項2）。
        *   確かめ（詳細作業内容に書く）: 首1〜4ごとに、元の首の絵との `elements`・`bounds`・`source` の差が表の量と同じでほかに差がないこと、「今の首の絵をいくつ動かした写しか」と前後の範囲の表、戦闘の段での首の絵と数字の位置・肖像での首の位置が変更の前と 0.25px 以内で同じこと（計画のときの計算では、首の絵が最大 0.18px、数字が最大 0.20px の差）。
        *   `hydraHead`（番号なし）・`unit_hydra_head.js`・`spots`・首の `reach` を読む所が `js/`（`headShow.js` を除く）・`tools/` に残っていないことを確かめる（`rageMarkView.js` の `reach` は別の意味なので残る）。
        *   JSDoc の記載漏れがないことを確認し、詳細作業内容を書く。開発資料に影響が出たら「更新予定」に足す。

*   [x] タスク5: 首の動きを替える（伸びない・ぽこっと跳ねて落ちる・薄い状態から現れる）
    *   **監査** : あり（時間割の作り替え）
    *   **対象ファイル** :
        *   `./js/anim/headShow.js` : 更新
        *   `./js/anim/battleTimeline.js` : 更新（`buildHeadTrack` の呼び方と、先頭・`heads` の説明）
        *   `./js/anim/battleDirector.js` : 更新（`sampleHeads` に体のずれを渡す、`heads` の説明）
        *   `./js/anim/battleAnimConfig.js` : 更新（5つの値を消す。先頭の説明と `regrowMs` の説明）
        *   `./js/anim/troopMotion.js` : 更新（コメントだけ。種類 `figure` を首の落ちる動きにも使うこと）
    *   **作業内容** :
        *   要件5の時間割の設計のとおりに替える。`HeadTrackEntry` は `{ initial, fall: TroopUnit|null, growAt, label }`。`buildHeadTrack(before, timedSteps, enemyHpChanges, battleLayout, typeId)` とし、首の配置は `battleLayout.enemyFigures[typeId].heads` から読む。首を持つ敵（`before.heads` が null でない）なのに、絵の配置の首がない・数が `total` より少ないときは Error にする。`sampleTroop` の書き込み先は、`enemyBody.js` の `DASH_SCRATCH` と同じく、モジュールの中の作業用の入れ物にする。
        *   数字の時刻 `label.at` は、今の `lungeAt` と同じ求め方（その首の行を持つ段の最初のきっかけ）を、そのまま使う。
        *   確かめ（一時のスクリプトで、詳細作業内容に書く）: 首が1本・複数同時・全部（倒したとき）・先制で落ちる場合の、落ち始める時刻が変更の前と同じこと。落ちる首の画面での動きが、体の倒れる動きと重なっても `troopMotion.js` の1体分の動きと同じこと。首の絵の上端が段の下端に着く時刻まで攻防が終わらないこと。全回復で `alpha` が 600ms で 0 → 1 になり、落ちている途中の首も元の場所に現れること。伸びる動きがないこと。
        *   `headLunge`・`headFall`・`lungeAt`・首の `reach`・`scale`・`tilt` を読む所が `js/`・`tools/` に残っていないことを確かめる。
        *   JSDoc の記載漏れがないことを確認し、詳細作業内容を書く。開発資料に影響が出たら「更新予定」に足す。

*   [x] タスク6: 発注者向けのメモを直す
    *   **監査** : なし（資料の文章だけ）
    *   **対象ファイル** :
        *   `./_doc/SPRITE_RULES.md` : 更新（`_doc/` の中はこのファイルだけ）
    *   **作業内容** :
        *   REQ の要件6を読み、そのとおりに直す（1章の基準点を2種類に分ける、4章にヒュドラの首、5章の背景の範囲と場所の目安、背景に重ねて描くときの注意、ほかの所の「基準点は足元」と読める言葉）。決まりの番号・章立ては変えない。重ねて描くときの注意は5章に入れる。
        *   計画のときに確かめた数: 背景の座標で、城の置き場所 (240 − 360, 0) ＝ (−120, 0)、敵の置き場所 (620 − 360, 0) ＝ (260, 0)、兵の足元の範囲 y 145 − 240 〜 335 − 240 ＝ −95〜95。キャラのエディタでは2倍なので、城は右へ 240、敵は左右反転してから右へ 520、段の上端 −480・下端 240、足元の範囲 −190〜190。
        *   詳細作業内容を書く。

*   [x] タスク7: 【固定タスク】通しの確かめと、開発資料への反映
    *   **監査** : なし（確かめと資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新（この最終タスクだけの例外）
    *   **作業内容** :
        *   REQ の「完了の目安」を通しで確かめ、結果を詳細作業内容に書く: `node tools/check.mjs`・`node tools/checkIds.mjs` が OK。変えた `.js` の構文チェック。`hydraHead`（番号なし）・`unit_hydra_head.js`・`spots`・`reach`・`headLunge`・`headFall`・`hitInset`・城の `bottomMargin` を読む所が `js/`・`tools/` にない（別の意味の同じ語を除く）。`bounds` から絵を置く高さを求める処理と、`groundY - fieldH / 2` を書く所が `lineY` のほかにない。`SAVE_VERSION` と `js/rules/`（`config.js` のコメントを除く）・`js/master/` に差がない。`assets/sprites/` で変わったのが要件2の表のファイルだけ。ソースの直しが要ると分かったら、直さずに報告する。
        *   「開発資料の更新予定」を確認し、`PROJECT_ARCHITECTURE.md` に反映する（冒頭の記載方針に従い、今の形だけを書く。改行は CRLF のまま）。反映の後に `node tools/check.mjs` が通る（本文 5,000 字以内）ことを確かめる。超えたら、今ある行を、持ち主が分かるまま短くする。

## 4. 詳細作業内容
※ タスク実行時にそれぞれ記入する。

### タスク1: 体の枠と城の枠を、基準の線からの決まった量で置く（見た目は変えない）
*   **作業内容** :
    *   `battleStageLooks.js`: 城の `bottomMargin: 20` を `bottomDy: 100` に置き換え（型の説明も直した）。
    *   `enemyLooks.js`: `FigureLook` に `bottomDy`（必須）を足し、説明を直した。`enemies/` の17ファイルの `height` の次に要件3の表の値を1行ずつ足した（元の改行のまま）。
    *   `layout.js`: `createBattleLayout` に `lineY = groundY - fieldH / 2` を足し（役割はコメントに書いた）、城の足元 y を `lineY + bottomDy × 倍率`、`contactTop`・`contactBottom` を `lineY ∓ contactHalfH`、`guardContactY` を `lineY` にした。`createEnemyFigures` へ `{ lineY, centerX, maxHeight }` を渡す。
    *   `enemyFigures.js`: 引数を `{ lineY, centerX, maxHeight }` にし、`foot = { x: centerX, y: lineY + def.bottomDy }`。`unitBoundsOf`・`unitScaleOf` の import と式を消した。`foot` は残してある（タスク2で `origin` に替える）。
    *   確かめ: `git archive 5bec237` の展開物（一時フォルダ）と現在の `createLayout(...).battle` を、数値の葉すべて（587個。要求の点を含む）で突き合わせた。城の `castle`・`castleGuard`・`castleArcher`・`troops`（`archerHome` 含む）・`castleHitArea`・`guardHitX`・`guardHitArea`・`contactTop`・`contactBottom` の差は 1e-9 以下。絵の敵17種の差は最大 0.25px（slime の `rect.y`・`foot.y`・`shieldArea.y`・`minionPlaces.slime.hatch.y`）。ほかの最大: necromancer・elderLich 0.244、salamander・griffon・dragon 0.217、giant 0.181、emperor・blackKnight・demonLord 0.150、goblinKing 0.127、mushroom 0.125、hydra 0.113、basilisk 0.105、boar 0.078、golem 0.061、siren 0.017。x 方向の差はなし。`bottomMargin`・`fieldTop/fieldBottom` を引数に渡す所は `js/`・`tools/` に残っていない。
    *   変えた `.js` の構文チェック・`node tools/check.mjs`・`node tools/checkIds.mjs` は OK。JSDoc の記載漏れなし。開発資料への新たな影響なし（既存の更新予定のとおり）。
    *   監査の指摘を直した（コメントのみ。コード・値は不変）: `lineY` のコメントを「城・絵の敵の絵の原点と背景の原点が線に載る。枠の下端は線から `bottomDy` 下（城は倍率あり）」に直し、懸念事項4の関係（背景は線と連動しない）を足した。`enemyFigures.js` の `foot` の JSDoc から「タスク2で `origin` に替わる」を消した。構文チェック・`tools/check.mjs` は OK。

### タスク2: 背景・城・敵17種の絵をずらし、原点を置き場所に合わせて描く
*   **作業内容** :
    *   着手の前提: `git diff --stat 5bec237 -- assets/sprites` が空であることを確かめてから着手した。
    *   絵のずらし（一時スクリプト。リポジトリの外）: 24ファイル（背景6・城・敵17）を要件2の手順（読み込んだデータの `JSON.stringify(データ, null, 2)` が `const spriteData = ` の直後にそのままあることを確かめ、`x`・`y` を両方持つオブジェクトの `y` に dy を足し、`bounds` の `minY`・`maxY` に dy を足して、同じ形で差し替え）で書き換えた。dx は全て 0 なので x には触れていない。キーの集まりは children・closed・control1・control2・endAngle・fillColor・format・id・kind・locked・name・points・radiusX・radiusY・rotation・segments・shapes・startAngle・strokeColor・strokePosition・strokeWidth・type・version・visible・x・y のみで、`fillGradient`・`opacity` は無かった。LF・BOM なしのまま。
    *   `spriteView.js`: `SPRITE_TABLE` の背景6行を `minY: -240, maxY: 120` に直した（`backdropFitScale` の確かめは残した）。`drawUnit` の引数を `originX`・`originY`、`unitFitPlacement` の戻り値を `{ originX, originY, scale }` に替え、`drawUnitFit` を合わせた。先頭の決まり（倍率の項を「足元が原点の絵」と「基準の線が原点の絵（城・絵の敵）」の2種類に分け、背景の範囲 x −360〜360・y −240〜120、絵の敵・城を置く高さは `bounds` を使わず基準の線と `bottomDy` で決めること）、`SPRITE_TABLE` と `drawUnit`・`unitFitPlacement`・`sidePointX`・`unitRange`・`SIDES` などの説明の「足元」を「原点」に直した。`unitBoundsOf` の説明は「`enemyFigures.js` が読む」の1行だけ消した（読む所が今は無い。残りの説明はタスク4で直す）。首の項（先頭の決まりの例外の文）はタスク4で直すので触っていない。
    *   `layout.js`: `BattleLayout.castlePlace`（`Object.freeze({ x: castleLook.cx, y: lineY })`。型の説明つき）を足し、返す値に入れた。`rageMarkCenter` は `fig.origin.x` を読む。
    *   `enemyFigures.js`: `EnemyFigure.foot` を `origin`（`{ x: centerX, y: lineY }`）に置き換え（`foot` は残していない）。体の枠は `rect = { x: origin.x - w / 2, y: lineY + bottomDy - h, w, h }`（式の値は変わらない）、`px` は `origin.x` から求める。型と関数の説明を直した。
    *   `battleStageView.js`: 城を `castlePlace` に `drawUnit`（城の枠 `castle` から足元を求める式を消した）。`enemyView.js`: 2か所の `drawUnit` を `fig.origin`、`applyFootPose` は変えていない。`headView.js`: `drawPortraitHeads` が `placement.originX/originY` と `figure.origin` を使う（首の絵は、タスク4まで元の `hydraHead` を体の枠の付け根に描く）。`charmLayout.js`: `fig.origin.x` と説明。`battleStageLooks.js`: `castle.cx`・`enemy.cx` の説明を「置き場所の x」に直した（値は変えていない）。
    *   確かめ（一時スクリプトで、`git archive 5bec237` の展開物と `git archive HEAD`（タスク1の後）の展開物と現在を、`registerHooks` で `assets/` を読み替えて突き合わせた）:
        1. ずらした24ファイルごとに、前と後の `elements`・`source` の全ての数値の葉・キー・並びを突き合わせ、点（`x` と `y` を両方持つオブジェクト）の `y` の差が表の量と同じ（1e-9 以内）、ほかの数値・文字・キーの差がなく、`bounds` の `minX`・`maxX` は不変・`minY`・`maxY` は表の量だけ動き、`const spriteData = ` の前と `};` の後の文字が1文字も変わっていないことを確認した（24ファイルとも OK。`git diff --stat 5bec237 -- assets/sprites` の変更ファイルは24ファイルだけ）。
        2. ずらした量と前後の範囲の表（座標の数は、動かした `x`・`y` を持つオブジェクトの数。`elements` と `source` の合計）:

| ファイル | 動かした (x, y) | 前の範囲（x / y） | 後の y の範囲（x は不変） | 動かした点の数 |
| --- | --- | --- | --- | --- |
| `background_act1.js` | (0, +20) | -360〜360 / -260〜100 | -240〜120 | 400 |
| `background_act2.js` | (0, +20) | -360〜360 / -260〜100 | -240〜120 | 416 |
| `background_act3.js` | (0, +20) | -360〜360 / -260〜100 | -240〜120 | 400 |
| `background_act4.js` | (0, +20) | -360〜360 / -260〜100 | -240〜120 | 400 |
| `background_act5.js` | (0, +20) | -360〜360 / -260〜100 | -240〜120 | 416 |
| `background_act6.js` | (0, +20) | -360〜360 / -260〜100 | -240〜120 | 416 |
| `unit_castle.js` | (0, +200) | -145.334〜144.084 / -596.702〜1.079 | -396.702〜201.079 | 734 |
| `unit_giant.js` | (0, +185) | -152.062〜123.236 / -370.725〜31.222 | -185.725〜216.222 | 72 |
| `unit_golem.js` | (0, +195) | -151.093〜142.354 / -390.244〜28.333 | -195.244〜223.333 | 96 |
| `unit_dragon.js` | (0, +185) | -182.904〜138 / -369.131〜31.128 | -184.131〜216.128 | 188 |
| `unit_salamander.js` | (0, +185) | -198.904〜122 / -369.131〜31.128 | -184.131〜216.128 | 188 |
| `unit_griffon.js` | (0, +187) | -201.904〜119 / -373.131〜27.128 | -186.131〜214.128 | 188 |
| `unit_goblin_king.js` | (0, +140) | -140.8〜217.629 / -280.508〜12.8 | -140.508〜152.8 | 22 |
| `unit_necromancer.js` | (0, +124) | -122〜135.35 / -247.024〜16.158 | -123.024〜140.158 | 318 |
| `unit_elder_lich.js` | (0, +124) | -122〜135.35 / -247.024〜16.158 | -123.024〜140.158 | 318 |
| `unit_slime.js` | (0, +121) | -202〜189 / -241〜18 | -120〜139 | 144 |
| `unit_mushroom.js` | (0, +91) | -105.438〜91 / -181.5〜12.007 | -90.5〜103.007 | 354 |
| `unit_boar.js` | (0, +90) | -135.229〜171.367 / -180.313〜17.759 | -90.313〜107.759 | 228 |
| `unit_siren.js` | (0, +89) | -119.407〜42.426 / -177.933〜8.913 | -88.933〜97.913 | 78 |
| `unit_hydra.js` | (0, +84) | -338.433〜123.512 / -167.55〜27.613 | -83.55〜111.613 | 84 |
| `unit_emperor.js` | (0, +71) | -55.821〜51.236 / -141.399〜12.222 | -70.399〜83.222 | 60 |
| `unit_black_knight.js` | (0, +71) | -55.821〜51.236 / -141.399〜12.222 | -70.399〜83.222 | 60 |
| `unit_demon_lord.js` | (0, +71) | -55.821〜51.236 / -141.399〜12.222 | -70.399〜83.222 | 60 |
| `unit_basilisk.js` | (0, +52) | -197.854〜132.808 / -103.582〜45.993 | -51.582〜97.993 | 122 |

        3. 画面の範囲（置く点 ＋ `bounds` × 0.5。敵は左右反転）の変更の前（`5bec237`）との差は、絵の敵17種で最大 0.25px（slime。ほかは giant 0.181・necromancer/elderLich 0.244・salamander/griffon/dragon 0.217・emperor/blackKnight/demonLord 0.150・goblinKing 0.127・mushroom 0.125・hydra 0.113・basilisk 0.105・boar 0.078・golem 0.061・siren 0.017。タスク1の差と同じ）。城の範囲は 4 辺とも差 0（置く点 (240, 240)）。`castlePlace` は `{ x: 240, y: 240 }`（`lineY`）、城の枠 `castle` は HEAD と同じ。背景は `drawSpriteFit` が出す原点が前 (360, 260) → 後 (360, 240) で倍率 1（背景の範囲が段の区画 720×360 ちょうど。原点が (360, `lineY`) に来る）、絵は 20 ずらしたので画面の中身の位置は同じ。ヒュドラの首（元の絵 `hydraHead` の位置）は、`heads` の全項目・`rect` ほかが HEAD と完全に同じ（`foot` を除く）。タスク1で見た点（`rect`・`shieldArea`・`mouth` ほか）も、HEAD との比較で `rect` の差 0、`foot` を除く配置の JSON が全 17 種で一致した。
        4. `unitFitPlacement` で求める枠に収める所（枠 (100, 50, 200, 220) で17種）は、前の足元から求めた絵の左上・倍率と、今の原点から求めた絵の左上・倍率の差が 3e-14 以下。肖像のヒュドラの首の位置（`placement` の原点・倍率に段の座標の点を写した位置）も前との差 3e-14。
    *   構文チェック（変えた `.js` 8本）・`node tools/check.mjs`・`node tools/checkIds.mjs` は OK。JSDoc の記載漏れなし。`fig.foot`・`figure.foot`・`placement.foot*` を読む所は `js/`・`tools/` に残っていない（攻城兵器の `SiegePlace.foot` は別の意味で残る）。開発資料への新たな影響なし（既存の更新予定のとおり）。

### タスク3: 突進を相手の置き場所まで走り込ませる
*   **作業内容** :
    *   `layout.js`: `castleHitX`・`castleEntryX` を `castlePlace.x`（240）から取り、型の説明を直した。`battleStageLooks.js`: `castle.hitInset` を型の説明ごと消した。
    *   `enemyFigures.js`: `EnemyFigure.hitX` を `frontX`（式は `px(def.hit)` のまま）に改名し説明を直した。`enemyLooks.js`: `FigureLook.hit`・`ShowLook.swordsReturn` の説明を直した。`figureScale.js`: 先頭の責務定義の言葉だけ「絵の前の縁の位置」に直した。
    *   `enemyBody.js`: `EnemyBody.hitX` を `figure.origin.x`、`contactX` を `scaledX(figure, figure.frontX, scale)` にし、`shieldHitX`・`figure`・`maxHp` を消した。`BODY_HITS` の各関数と `hitEnemyBody` から `shownHp` を消し（呼び出しは `battleTimeline.js` の `addEnemyHit` だけで、そこも直した）、絵の行は `body.hitX` を `chargePoints` へ数値で渡す。`hitEnemyShield` も `body.hitX`。
    *   `troopRoster.js`: `chargePoints` の `typeof targetX === 'function'` の分岐と `spent` を消し、`targetX` の JSDoc を `{number}` にした（`chargeTo` は触っていない）。直す前に、`chargePoints` を呼ぶ所（`battleTimeline.js`・`flightShow.js`・`siegeShow.js`・`enemyBody.js`）は数値しか渡していないことを確かめた。
    *   `figureDash.js`: `DASH_TARGETS` を横のずれ dx を返す表（引数は名簿・`originX`・`contactX`）にし、`frontTroopTarget` を `frontTroopDx` に替えた。`dashForward(dash, roster, originX, contactX, to, style, t)`。`battleTimeline.js` の `addDash` が `body.hitX`・`body.contactX` を渡す。`castleTargetOf`・`addCastleHit`・`addDash` の説明と、`flightShow.js`・`dashSteps.js`・`battleSteps.js`・`enemyShows.js` の説明のコメントを今の形に直した（コードは変えていない）。
    *   確かめ（一時スクリプトで、`git archive 5bec237` の展開物と現在を `registerHooks` で読み替えて比べた。敵17種×HP 満タンと 10/100 の縮み）:
        *   剣（`hitEnemyShield`・`hitEnemyBody` の後の剣の止まる x）: 前→後 猪の親 568.32→620、スライム（HP 最大）562.81→620、巨人・ゴーレム・皇帝・黒騎士 571.735→620、ネクロマンサー・エルダーリッチ 581.395→620、ゴブリンキング 557→620 ほか全17種が 620。縮んだスライム（HP 10/100）は前 588.5455 → 後 620。
        *   体ごとの突進 → 城（dx）: 猪の親 −265.82→−380、スライム（HP 最大）−260.31→−380（HP 10/100 は前 −286.0455→−380）、巨人 −269.235→−380、ネクロマンサー −278.895→−380。全17種で −380。
        *   守り（`guard`）・兵がいるときの `attack`・`defense` の突進の dx は、全17種・両 HP で前と完全に同じ。
        *   `TroopLayout`: `castleHitX` 302.5→240、`castleEntryX` 240→240、`guardHitX` 317.5701…→317.5701…（同じ）。
    *   変えた `.js` 13本の構文チェック・`node tools/check.mjs`・`node tools/checkIds.mjs` は OK。`hitInset`・`bottomMargin`・`shieldHitX` を読む所は `js/`・`tools/` に残っていない。JSDoc の記載漏れなし。開発資料への新たな影響なし（既存の更新予定のとおり）。
    *   監査の指摘で、`enemyFigures.js`・`enemyLooks.js` のコメントの「当たる位置」（見え方の `figure.hit` から求めるもの）を「絵の前の縁の位置」に直した（コメントのみ。動き・値は変えない）。

### タスク4: ヒュドラの首を4つの絵に分け、体と同じ原点に描く
*   **作業内容** :
    *   着手の前提: `unit_hydra_head.js` が `5bec237` と同じ（`git diff` が空）、LF・BOM なし、`const spriteData = ` の後ろが `JSON.stringify(データ, null, 2)` と1文字も違わない形であることを確かめてから、一時スクリプト（リポジトリの外）で4つの写しを作り、元のファイルを消した。`fillGradient`・`opacity` のキーは無かった。
    *   絵: `unit_hydra_head1.js`〜`unit_hydra_head4.js`（LF）。`x`・`y` を両方持つオブジェクト（`elements`・`source` とも）を 1: (+96, −156)・2: (+58, −196)・3: (+19, −228)・4: (−19, −252) だけ動かし、`bounds` も同じ量だけ動かした（前: x −36.187〜36.429・y −102〜2）。後の範囲: 1: x 59.813〜132.429・y −258〜−154、2: x 21.813〜94.429・y −298〜−194、3: x −17.187〜55.429・y −330〜−226、4: x −55.187〜17.429・y −354〜−250。ファイルの前の説明と後ろの描く関数は元の文字のまま。`unit_hydra_head.js` は削除した。
    *   `spriteView.js`: import・`SPRITE_IDS`（と型）・`SPRITE_TABLE` の `hydraHead` を `hydraHead1`〜`hydraHead4` に替えた。先頭の決まりは、基準の線が原点の絵に首を足し、ファイル名の項に `unit_<敵>_head<首の番号>.js` を足し、首の落ちる傾き・生える大きさを例外とした文を消した。`unitBoundsOf` の説明（読む所は `enemyFigures.js`）、`unitRange`・`unitBoundsOf` の「エディタの座標。原点が基準点」、`SPRITE_TABLE` の「描き直して差し替えるとき」の言い方（2種類のどちらかに合わせて原点を置く）、先頭の「絵の上の点」の例（絵の敵の前の縁・口・シールドの並べ先、攻城兵器の当たる位置）を直した（前のタスクの監査の指摘）。
    *   `enemyLooks.js`: `FigureLook.heads` を `ReadonlyArray<string>` にし、`HeadsLook` を消した。`heads.spots` の説明を消した。`hydra.js`: `heads` を `['hydraHead1', …, 'hydraHead4']` にし、先頭の説明を直した（CRLF のまま）。`battleStageLooks.js`: `headLabel.above: 29` と説明を足した。
    *   `enemyFigures.js`: `heads` を `{ sprite, top }` の並び（`top` は首の絵の範囲の上端の左右の真ん中。`unitBoundsOf`・`unitScaleOf` から、このファイルだけで求める）にした。`headView.js`: `HeadPose` を `{ alpha, drop, label }` にし、`drawFigureHeads` は `translate(0, drop)`・`globalAlpha *= alpha` だけで首を `figure.origin` に `drawUnit`、`drawHeadLabels` は `top` から `above` 上へ（`drop` は足さない）、`drawPortraitHeads` は首の数を `figure.heads.length` から数える。`enemyView.js`・`config.js` はコメントだけ直した（`enemyView.js` の `heads` の説明は、前のタスクの監査の指摘どおり「体と同じ原点に描き」に）。`headShow.js` は触っていない（まだ `scale`・`reach`・`tilt` を返すが描く側は読まない）。
    *   確かめ（一時スクリプト）: 元の首の絵と写し4つの、`elements`・`source` の全ての数値の葉・キー・並びを突き合わせ、点の差が表の量と同じ（1e-9 以内）でほかの差がないこと、`bounds` が表の量だけ動いていることを確認した（4ファイルとも）。戦闘の段（`createEnemyFigures({ lineY: 240, centerX: 620, maxHeight: 1000 })`）の首の絵の上端 `top` は、1〜4 で (571.939, 111)・(590.939, 91)・(610.439, 75)・(629.439, 63)。変更の前の首の絵の上端（付け根の点 ＋ 絵の `bounds.minY` × 0.5。左右の真ん中は敵の側の反転込み）は y が同じ、x が 0.18px 以内の差。数字の位置（`top.y − 29`）は前（付け根 y − 80）と 82・62・46・34 で同じ。構文チェック（変えた `.js` 8本）・`node tools/check.mjs`・`node tools/checkIds.mjs` は OK。
    *   `hydraHead`（番号なし）・`unit_hydra_head.js`・`spots`・`heads.reach`・`heads.height`・`HeadsLook` を読む所は `js/`・`tools/` に残っていない（`headShow.js` と、タスク5で消す `battleAnimConfig.js` の `headFall*`・`headLunge*` を除く）。改行は `git ls-files --eol` で確かめた（`enemyFigures.js`・`config.js`・`hydra.js` は CRLF、`spriteView.js`・`headView.js`・`enemyView.js`・`enemyLooks.js`・`battleStageLooks.js`・首の絵4つは LF）。JSDoc の記載漏れなし。開発資料への新たな影響なし（既存の更新予定のとおり）。

### タスク5: 首の動きを替える（伸びない・ぽこっと跳ねて落ちる・薄い状態から現れる）
*   **作業内容** :
    *   `headShow.js`: `HeadTrackEntry` を `{ initial, fall, growAt, label }` にした（`fall` は種類 `figure` の `TroopUnit`。`createTroopUnit('figure', i, top.x, top.y, 0, 0)` を `setTroopEnd(…, 'fall', 落ち始める時刻, battleLayout.area.y + area.h)` で終わらせる）。`buildHeadTrack(before, timedSteps, enemyHpChanges, battleLayout, typeId)` とし、`battleLayout.enemyFigures[typeId].heads` から `top` を読む（首の配置がない・`total` より少ないときは Error）。`lungeAt`・`lungeReach` を消し、数字の時刻 `label.at` は同じ求め方（その首の行を持つ段の最初のきっかけ）のまま。`sampleHeads(track, clock, bodyDy)` は、落ちる首は `sampleTroop`（モジュール内の作業用の入れ物 `FALL_SCRATCH`）の `footY − homeY − bodyDy` を `drop` に、見えなくなったら `alpha` 0。生える首は `growAt` から `regrowMs` で `alpha` 0 → 1・`drop` 0。`headTrackEnd` は、`growAt` のある首は `growAt + regrowMs`、ない落ちる首は `fall.end.doneAt`、数字は `at + headLabelMs`。`HeadPose` は `{ alpha, drop, label }` だけを返す。先頭の責務と JSDoc も直した。
    *   `battleTimeline.js`: `buildHeadTrack(before, timed, state.enemyChanges, boardLayout.battle, before.enemyTypeId)` に替え、先頭と `heads` の説明を直した。`battleDirector.js`: `sampleHeads(tl.heads, this.clock, this.figure.dy)`、`heads` の説明を直した。`battleAnimConfig.js`: `headFallMs`・`headFallDrop`・`headFallTilt`・`headLungeLeadMs`・`headLungeBackMs` を消し（型・値とも）、先頭の説明と `regrowMs` の説明を直した。`troopMotion.js`: コメントだけ（種類 `figure` を首の落ちる動きにも使うこと）。
    *   タスク4の監査の直し残し: `spriteView.js` の `drawUnit` の JSDoc を「城・絵の敵・ヒュドラの首」「絵の敵と首 `EnemyFigure.origin`」に直した（コメントのみ）。
    *   確かめ（一時スクリプト、リポジトリの外。偽の配置と時間割で確かめた）: 落ちる首の `drop` は、`troopMotion.js` の1体分の動き（`sampleTroop`）と同じ値（落ち始めから 200ms で −12.25、`bodyDy` 10 を渡すと −22.25＝体のずれを引いた値）。落ち始めの時刻は、敵の HP の表示の変化の始まり（500）と同じ。複数同時（首1・2）でも首ごとに独立に落ちる。`headTrackEnd` は落ちる首の `fall.end.doneAt`（首の上端が段の下端に着く時刻）を返す。全回復では、落ちている途中の首も `growAt` から `alpha` 0 → 1（`regrowMs`＝600ms）・`drop` 0 になり、`growAt + regrowMs` で終わる。伸びる動き・傾き・縮みは出力にない。配置の首がないと Error。
    *   確かめ2（本物の配置・本物の `buildBattleTimeline` での前後比較。一時スクリプト、リポジトリの外）: `createLayout({ screen: { width: 720, height: 1280 }, deckCount: 4, columnCount: 5, actionBlockCount: 3, coinBlockCount: 10 })` と `buildBattleTimeline` に、ヒュドラの `before`（HP 84・首4本・`fallAt` [0,21,42,63]）と、手で組んだ段（`march`・`enemyHit`・`strikeCastle`（`bites` つき）・`regrow`）を渡し、`git archive 5bec237` の展開物（`registerHooks` で `assets/` を読み替え）と現在で動かして比べた。段はルール層の攻防の結果からは作らず、型に合わせて組んだ。先制は `before.firstStrike` に印を付け、先頭に `enemyHit` を置く形で見た（出来事 `firstStrike` からの段ではない）。
        *   1. 落ち始める時刻（前は `fallAt`、今は `fall.end.time`）・数字の時刻と `row`・`growAt`: 6つの場合すべて前と同じ。1本（84→59）: 首4が 2638.799。複数同時（84→39）: 首3が 2737.284・首4が 2260.011。全部（84→0）: 首1〜4が 2805.466・2552.454・2299.442・2046.43。先制（先頭の `enemyHit` で 84→54）: 首4が 1039.655。数字は 1本・複数・先制で、at 3305.466（先制は 3309.410）・`row` 0・1・2。落ちた後に全回復（84→39→84）: 落ち始め 2737.284・2260.011、`growAt` 2955.466。
        *   2. 攻防の終わりの時刻（前 → 後）は、すべて同じ。1本 4616.563 → 4616.563、複数 4602.605 → 4602.605、全部 3634.897 → 3634.897、先制 4638.133 → 4638.133、全回復 1624.779 → 1624.779、落ちた後に全回復 4552.605 → 4552.605。首が消える時刻 `fall.end.doneAt` は、1本 3245.6、複数 3335.242・2866.812、全部 3375.783・3138.344・2897.4・2653.23、先制 1646.456で、どれも終わりの時刻以下。
        *   3. 倒したとき（全部）: 体は 2805.466 に落ち始め 3398.185 に見えなくなる。首は、最後（首1）が 3375.783 に見えなくなる（体より約 22ms 前）。首の上端の画面の y は、体の倒れる動きを含めて 25ms ごとに見て、首1が 3361 で y 342 → 3386 で消える（段の下端 y 360 に着く時刻に消える）。体が先に消えて首が途中で急に消える場面はなかった。
        *   4. 全回復（HP 30 → 84、首3・4が見えていない）: `growAt` から 0・150・300・450・600ms で `alpha` 0・0.25・0.5・0.75・1（`drop` 0）。落ちている途中の首も `growAt` の瞬間に `alpha` 0・`drop` 0 になり、同じ割合で 0 → 1（`growAt` の1ms前は落ちている途中の `drop` −9.2、`growAt` で元の場所に薄く現れる）。
        *   不具合は見つからなかった。
    *   `headLunge`・`headFall`・`lungeAt`・首の `reach`・`scale`・`tilt` を読む所は `js/`・`tools/` に残っていない。変えた `.js` 6本の構文チェック・`node tools/check.mjs`・`node tools/checkIds.mjs` は OK。改行は前後で `git ls-files --eol` のとおり（`troopMotion.js` だけ作業ツリーが CRLF で、そのまま CRLF を保った。ほか5本は LF）。JSDoc の記載漏れなし。開発資料への新たな影響なし（既存の更新予定のとおり）。

### タスク6: 発注者向けのメモを直す
*   **作業内容** :
    *   `_doc/SPRITE_RULES.md`（LF のまま）を要件6のとおりに直した。冒頭の説明に「ヒュドラの首」を足した。1章: 絵の敵の例外の項を消し、基準点を「足元が原点」（自軍の兵・英雄・群れの敵の兵・子・亡者・攻城兵器）と「基準の線が原点」（城・絵の敵・ボス・猪の親子の親・ヒュドラの首。足は原点より下、線の上下は絵で決める、左右は反転の軸がキャラの真ん中）の2種類にし、敵の側の反転の項と、絵の大きさ・形を大きく変えたときに体の枠を開発の側で直す旨を足した。4章: `unit_hydra_head<番号>.js` の項（同じ原点・重なり順・首4から落ちる・数字は首の絵の上端の真ん中の上）を足した。5章: 範囲を x −360〜360・y −240〜120 に直し、原点の高さが基準の線であること、場所の目安（城 (−120, 0)・敵 (260, 0)・足元の範囲 y −95〜95）を書き、「背景に重ねて描くとき」の小見出しで2倍・左右反転・右へ 240／520・段の上端 −480・下端 240・足元の範囲 −190〜190 を書いた。決まりの番号・章立ては変えていない。2・3章に「基準点は足元」と読める言葉は無く、直していない。

### タスク7: 【固定タスク】通しの確かめと、開発資料への反映
*   **作業内容** :
    *   通しの確かめ（REQ の完了の目安）: `node tools/check.mjs`（334 ファイル）・`node tools/checkIds.mjs` は OK。`5bec237` からの変更の `.js`（`js/`・`tools/`）すべてが憲法1章の構文チェックを通った。
    *   `hydraHead`（番号なし）・`unit_hydra_head.js`・`headLunge`・`headFall`・`hitInset`・`bottomMargin` を読む所は `js/`・`tools/` に無い。`spots` は別の意味（`charmLayout.js`・`charmView.js` などの変数、`lineupIntroView.js` の `lineupSpots`、`upgradeChoiceView.js` の `CardTextSpots`）だけ。`reach` も別の意味（`charmView.js` の散る距離、`rageMarkView.js` の怒りマークの形）だけ。
    *   `bounds` から絵を置く高さを求める処理は無い（`unitBoundsOf` を読むのは、首の絵の上端 `top` を求める `enemyFigures.js` だけ）。`groundY - fieldH / 2` を書くのは `layout.js` の `lineY`（とそのコメント）だけ。
    *   `SAVE_VERSION`: `js/master/` に差なし。`js/rules/` の差は `config.js` のコメント1行だけ（首の説明）。`SAVE_VERSION` は上げていない。
    *   `assets/sprites/` の変更（`git diff --name-status 5bec237 HEAD`）は、背景6・`unit_castle.js`・敵17種・首の写し `unit_hydra_head1〜4.js`（元の `unit_hydra_head.js` は削除）だけで、要件2の表のとおり。ソースの直しが要る点は見つからなかった。
    *   絵の座標の差・画面の位置の差 0.25px 以内・止まる所の前後の値は、タスク1〜5の詳細作業内容のとおり（再計算はしていない）。
    *   `PROJECT_ARCHITECTURE.md`（CRLF のまま）: 2章「責務の持ち主」の「ユニットの絵の向きと大きさ」の行の後に、更新予定の1行（戦闘の段の基準の線（y）と、城・絵の敵の置き場所）を足した。ほかの記述は、今の形のままで間違いがないので変えていない。反映の後に `node tools/check.mjs` は OK（本文 5,000 字以内）。

### 通しの監査の後の修正
*   敵を足す手順のコメントに、必須の `bottomDy` が抜けていたので足した（コメントだけ。コードの動き・値は変えていない）。
    *   `js/rules/config.js` の「絵の敵は `figure`（…）」の列挙。
    *   `js/looks/enemyLooks.js` の `FigureLook` の説明「全部の絵の敵で `width`・`bottomDy`・`shieldMax`・`shieldCount` を必ず書く。」
*   5章の番号「15.」が2つあったので、タスク7のほうを 16 にした。

## 5. 懸念事項・要確認ポイント
0. （タスク1）`battleStageLooks.js` は LF、`enemyLooks.js`・`layout.js`・`enemyFigures.js` は CRLF、`enemies/` は元の改行のまま変えた。`createBattleLayout` の `lineY` は関数内の定数で、タスク2で `castlePlace` を作るときに同じ関数内で使う。
1. **落ちる首と倒れる体**: HP が 0 になると、最後の首と体がほぼ同時に落ちる。REQ の「首だけがぽこっと跳ねて落ちる」に合わせ、落ちる首からは体のずれを引いて、首が自分の動きだけで落ちるようにする（要件5）。見え方はテストプレイで確かめてほしい。
2. **首ごとの数字は、落ちる首と一緒に動かさない**: 今は首が下がると数字も下がる（最大 40px）。新しい落ち方では段の下まで落ちるので、一緒に動かすと数字が読めない。REQ は「出す場所はその首の絵の範囲の上端から」としているので、首の元の場所に固定する。数字が出ている 700ms の間に首が落ち始めたときだけ、今と違って見える。
3. **`js/rules/config.js` のコメント**: REQ は `js/rules/` を関係しない範囲としているが、先頭の「足すときに書き足す所」に、首の絵・高さ・伸びる量・付け根を書く手順が残っていて、今回の変更で間違いになる。コメントの1行だけをタスク4で直す計画にした（コードと値は変えない）。
4. **背景の原点と基準の線**: 背景の原点が線の上に来るのは、絵の範囲（y −240〜120）と段の高さから決まり、コードで線に合わせているのではない。兵の足元の範囲（`ground.offset`・`troops.fieldH`）を変えると、城と敵は線と一緒に動くが、背景は動かない。この関係を `lineY` のコメントに書く。
5. **猪の親子・皇帝に当たる剣**: 帯で並ぶ群れの敵では、足元の y が下の帯（y 280 以上）にある間の兵は、絵の手前に描かれる（今の決まり）。剣が今より深く入るので、走り込む途中で絵の手前から奥へ切り替わる所が、今より絵の中に寄ることがある。奥と手前の境目は変えない決まりなので、そのままにする。
6. **読んだ範囲**: REQ の範囲の外で次を読んだ。`js/anim/troopRoster.js`（剣・敵の兵の行き先の受け方）、`js/anim/battleDirector.js`（首の姿勢と体のずれを渡す所）、`js/anim/battleSteps.js`・`enemyShows.js`・`impactLog.js`・`minionShow.js`・`siegeShow.js`（止まる位置を使う所と説明の有無）、`js/view/troopView.js`（兵の奥と手前の決まり）、`js/view/boardView.js`・`battleShowView.js`（首・数字を渡す所）、`js/view/silhouetteBake.js`、`js/rules/enemyHeads.js`（落ちる境目 `fallAt` の意味）、`js/rules/config.js` の先頭のコメント。
7. **テストプレイで見てほしい所**: REQ の「テストプレイで確かめること」のとおり。コードと計算では、絵の見え方・手応え・コンソールのエラーの有無までは確かめられない。
8. （タスク2）`unitBoundsOf`（`spriteView.js`）は、読む所が `js/` に無くなった（絵の敵の置く高さを `bounds` から求める式が無くなったため）。タスク4で首の置き場所を求めるのに使う前提なので、この時点では消さず、説明の「`enemyFigures.js` が読む」の1行だけ外した。タスク4で説明を直す。
9. （タスク2）絵の座標は、`assets/sprites/` の対象24ファイルの `elements` と `source` の両方を動かした。発注者が手元の元データ（OZ Vector Editor で開くもの）を同じ量だけずらす表は、詳細作業内容の確かめ2のとおり（背景は y に +20、城は +200 …）。ずらす前の元データのまま上書き保存すると、絵と置き場所がずれる。
10. （タスク2）画面の見た目の目視確認: 城・絵の敵17種・背景の位置が前と同じに見えること（最大 0.25px の差）。肖像（始まりの場面・敵情報・結果）のヒュドラの首の位置。
11. （タスク3）`dashForward` に絵の原点の x として `body.hitX`（置き場所の x。縮んでも不変）を渡している。体ごと突進する敵が城へ走り込むと、縮んだ体でも原点が城の置き場所 240 に着く（縮む軸の x と原点の x が同じなので、見た目の軸も 240）。テストプレイで、大きな敵が城へ突進して重なる深さを目視してほしい。兵がいるときの `defense`・`attack`・`heal` で兵が1体もいないときも `castle` と同じ -380 になる。
12. （タスク4）首の絵の元データ（OZ Vector Editor で開くもの）は、手元の `unit_hydra_head` を首1〜4の別々のファイルにして、表の量（1: (+96, −156)・2: (+58, −196)・3: (+19, −228)・4: (−19, −252)）だけずらした形に差し替える必要がある。元の1つの首のまま上書き保存すると、首が体の原点に重なって出る。
13. （タスク4）タスク4の後・タスク5の前は、`headShow.js` が `scale`・`reach`・`tilt` を返し続けるが描く側は読まない。落ちる首は傾かず下がって薄くなる。目視確認: 首4本と数字の位置が前と同じに見えること、肖像（始まりの場面・敵情報・結果）の首。
14. （タスク5）落ちる首は薄くならず（`alpha` 1 のまま）、ぽこっと跳ねてから加速して段の下へ出て消える。目視確認: 首が1本・複数・全部（倒したとき）落ちる動き、先制で落ちる場合、全回復で薄い状態から 600ms で現れること、最後の首と体が同時に落ちるとき首が体と別々に落ちること（体のずれを引いている）。
15. （タスク5）`js/view/battleText.js:135` の「首の先に出す」という説明は、首が伸びなくなって実際の位置（首の絵の上端の上）と合わないが、対象外のファイルなので直していない。直す場合は別の作業で。
16. （タスク7）通しの確かめは、コマンドと検索で行った。絵の見え方・手応え・コンソールのエラーの有無は、REQ の「テストプレイで確かめること」のとおり目視で確かめてほしい。`unitBoundsOf` を読むのは `enemyFigures.js` の首の上端の計算だけで、ここを増やすと「`bounds` から置く高さを決める」形に戻るので注意。
* **テストプレイの結果**: 発注者が「OK」と答えた。兵が絵の奥に隠れて当たった手応えが足りるか、城に重なる敵で城・弓兵・ドームが見えなくて困らないか、についての個別の答えはなかった。
