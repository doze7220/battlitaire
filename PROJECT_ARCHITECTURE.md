# PROJECT_ARCHITECTURE.md
## バトリティア 入口の地図

本資料は、AIが本プロジェクトのソースを読み始めるための入口の地図である。どのファイルが何を担うか・関数の中身・ファイルをまたぐ決まり・複数のファイルに書き足す手順は、すべてソースに書いてあり、ソースを直接読む。
* **書くのは次の3つだけ**：1章「層の地図」（フォルダごとの責務を1行ずつと、import・呼び出ししてよい向き）、2章「責務の持ち主」（1か所に置かないと壊れる概念と、その持ち主のファイル）、3章「ソースの引き方」（ソースのどこに何が書いてあるかの約束と、ソースに置き場のないプロジェクト全体の約束）。
* **大きさの目安は 5,000 字まで**（分冊はそれぞれ。この冒頭の記載方針と注記を除き、1章からの本文で数える）。これを超えるのは、ソースに書くべきものが混ざっている印である。超えたら、まずソースへ移す。
* **分冊**：ソースへ移しても 5,000 字を超えるなら、領域（表示・音・保存など、一緒に読むことの多い範囲）を大見出しにして、大見出しごとに分冊（本資料と同じ場所の `PROJECT_ARCHITECTURE_<領域>.md`）に分ける。本資料には、大見出しの一覧（領域名・分冊のパス・1行の説明）と、領域をまたぐ層の地図・責務の持ち主だけを残す。分冊も本資料と同じ3章立て・同じ方針で書く。読む側は、作業に関係する領域の分冊だけを読む。
* **ソースに書くもの**（本資料には書かない）：ファイルの責務（各ファイルの先頭の責務定義）、関数・型の中身と使い方（ドキュメントコメント）、「ここだけで求める」「ほかで数え直さない」「この順に呼ぶ」のようなファイルをまたぐ決まりの中身と理由（その決まりを守る側の関数・型のドキュメントコメント）、複数のファイルに書き足す手順（その種類の一覧・表を持つファイルの先頭のコメント）。
* **経緯は書かない**：どのPhaseで足した・変えたか、まだ変えていないこと、旧称、予定（〜で作る・〜で直す）、DIR・REQ・RES への参照は書かない。今の形だけを書く。いつ・なぜ変えたかは DIR・REQ・RES と git の履歴で辿れる。
* **重複させない**：同じ事実は1か所にだけ書く。ソースに書いてあることは、本資料に書かない。

※ `_log/dir/` は本資料に記載しない（DIRは実装AIに直接読ませない設計のため。`_doc/PROJECT_PHASE_TRANSITION_CLEANUP.md` 4章参照）。

## 1. 層の地図
*   `index.html`: ページ。import map は `oz` → `./oz/index.js`・`assets/` → `./assets/`。
*   `oz/`: エンジン（OZ Engine。3D の層 `three/` は使わない）。扱いは `PROJECT_CONSTITUTION.md` 3章。
*   `js/main.js`: 起動とシーンを作る関数。import: `oz`・`js/scenes/`・`js/rules/`・`js/audio/`。
*   `js/rules/`: ルール層（状態・操作・計算・設定）。import は中だけ（`config.js` は `js/master/` も）。`js/rules/behaviors/` は行動の決まりの種類ごとの実装。
*   `js/master/`: マスターデータの表（遊びの釣り合いの値）。何も import しない。import してよいのは `js/rules/config.js`（と `tools/`）だけ。
*   `js/scenes/`: シーンとその補助（入力・段階の管理・保存・音のきっかけ）。import: `oz`・`js/rules/`・`js/view/`・`js/anim/`・`js/audio/`。
*   `js/looks/`: 敵・城・自軍の兵の見え方と予告の札・盤面の印の値（表示の設定）。import は中だけ。import してよいのは `js/view/`・`js/anim/`（と `tools/`）。
*   `js/view/`: 描き方・画面の配置・当たり判定。import は中と `js/looks/` だけ（例外: 2章の「スプライト」）。`js/rules/`・`js/anim/` は JSDoc の型の参照だけ。
*   `js/anim/`: 時間で進む見た目の動き。import は中と `js/looks/` だけ（例外: `js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js`）。ほかは JSDoc の型の参照だけ。
*   `js/audio/`: 音の設定の値（何も import しない）。`js/ui/`: バーチャルパッド（使わない）。import: `oz`。
*   `assets/`: `sprites/`（スプライトJS）・`sounds/`（効果音）・`bgm/`（BGM）（この2つの mp3 は発注者が用意）・`icon/`・`images/`。
*   `tools/`: 開発用のスクリプト（実行時に読まない。役目は各ファイルの先頭）。`check.mjs` の import は `oz/tools/` と `node:*` だけ。
*   `_doc/`（発注者・設計AI用の資料）・`_log/`（REQ / RES）・`.claude/`（Claude Code の設定）。

## 2. 責務の持ち主
*   マスターの表の行の読み方: `js/rules/masterRows.js`。1行＝値1つの表は `valueRows.js`（敵は `buildEnemies.js`）。値の名前と設定の置き場の対応: 表の種類ごとに `build*.js` の1つ。
*   ★の抽選の確率を戻す決まり: `buildEnemyPools.js`。★の候補: `enemyTypes.js` の `enemyTypeIdsOfStar`。
*   通しの番号で引くステージの行: `stageSpecs.js` の `stageSpecOf`。3択の表の種類（敵を倒した後）と、ACT バフの★の抽選・出せるかの判定: `upgradeOffer.js`。
*   強化の合計（道中と ACT バフを合わせた値と頭打ち。列・英雄の枠・ジョーカーの枚数、城の結界とシールドを合わせた量、控えに置く行動の数、ジョーカーがすぐ戻る・敵の妨害を防ぐ・総攻撃の回数も）: `upgradeBoosts.js`。
*   総攻撃で放つ列と、押せるかの判定: `releaseAll.js`。
*   プレイ用の乱数: `Math.random` は `js/scenes/playRng.js` の `newPlayRng`。
*   日付: `Engine.today`・`Date` は `js/scenes/dateSeed.js` の `todaySeed`。
*   URL・デバッグの入口: URL は `js/main.js` の `isDebugQuery`。ほかは `Engine.debug`。
*   保存: `Storage` は `js/main.js`（`Storage.open`）と `js/scenes/settingsStore.js`・`suspendStore.js`・`bestStore.js`・`heroStore.js`・`saveVersionStore.js`。
*   保存データの型の番号と、消す範囲: `js/rules/saveVersion.js`。
*   音: `Sound` は `js/scenes/soundCues.js`・`bgmCues.js`。
*   スプライト: `assets/sprites/` の import は `js/view/spriteView.js`、`oz` の `CanvasCache` は `troopBakes.js`。
*   シルエットの作り方: `js/view/silhouetteBake.js`。未解放の英雄を替える判断: `heroFigure.js`。
*   ユニットの絵の向きと大きさ: `js/view/spriteView.js`。敵の側の左右反転は `drawUnit`・`drawUnitFit` と `troopView.js` の `drawTroop` だけ（ほかは陣営を渡す）。
*   戦闘の段の基準の線（y）と、城・絵の敵の置き場所: `js/view/layout.js` の `createBattleLayout`（x の値は `js/looks/battleStageLooks.js`）。
*   当たり判定: `js/view/layout.js`・`resultLayout.js`・`upgradeChoiceLayout.js`・`lineupIntroLayout.js`（`Engine.addButton` は使わない）。盤面の列の配置: `js/scenes/BoardScene.js` の `boardLayout`。
*   攻防の結果（城が一度だけ倒れないの判定も）: `battle.js` の `computeBattle`。当たる順・空振りの判定・受け止めの量は `enemyStrike.js`。
*   ステージの加算は `stageBonus.js`、激昂の倍率は `enemyRage.js`、敵の行動の形は `enemyActions.js`。束の補正の式と、札ごとの合計・内訳は `release.js`。
*   敵の仕組みの呼び合わせ: `enemyTurn.js`・`enemyBattle.js`・`enemyCamp.js` の表（`Game.js` に書かない。例外は魅了の `charmMarked`）。
*   精鋭1体ずつのポイントの割り振り: `enemyRaise.js` の `elitePointsOf`（英雄を含む陣地の割り振りの入口は `campElitePointsOf`）。
*   ジョーカー: 見分けと英雄の枠は `card.js`、札の id は `piles.js` の `jokerCardOf`、置ける列・数字・束のつながりは `joker.js`、山札に入れる位置・残り・戻る抽選・取り除くは `jokerDeck.js`、区切りは `release.js`、攻防の後に控えへ戻る札（残りの回数・どれが待つか・どこへ戻るか）は `jokerReturn.js`。
*   英雄: 効き目と常駐の判定・量（枠ごとの合わせ方、敵の守りを抜ける兵の判定、盾が受けた量から返す量も）は `heroes.js`、放った兵の行き先を控えで変える量と玉ごとの分けは `releaseConvert.js`、放った後の行き先と控えに戻る抽選は `heroAfter.js`、束の兵の付け替えと上乗せは `release.js` の `reshapeRelease`、出撃と休み・選べるか・替えてよいかは `heroRoster.js`。放つ束だけの精鋭の確率は `upgradeBoosts.js` の `eliteStatusOf`。
*   もらえる英雄の候補と抽選: `heroGift.js`。英雄のレベルの上限: `buildHeroes.js`。
*   敵の妨害を防ぐかの判定と残りの回数: `ailmentGuard.js`。
*   魅了の量と予告: `enemyCharm.js`。魅了（小）の量と人数の抽選: `enemyBeguile.js`。
*   ACT の区切りとクリアの決着: `actPlace.js`。
*   クリアの報酬（出すか・選べる英雄・受け取り済みか）: `clearReward.js`。保存と記録の順は `js/scenes/clearRewardFlow.js`。
*   首ごとの噛む先と受け止めの割り振り・一斉攻撃と全回復の量: `enemyHeads.js`。
*   軍勢の数え（駆けつける数・上限と線・攻めてくる人数・攻防の後の人数）: `enemyLegion.js`。城に通った攻撃で減る行動回数: `enemyTheft.js`。
*   穴掘りの数え（待機の数の抽選・剣が当たった数・生き残り・城への直接攻撃の量）: `enemyBurrow.js`。
*   デス詠唱の数え（中断の線・本体に通ったダメージ・中断したか）: `enemyChant.js`。
*   デスの数え（デスの行動か・即死する兵の人数）: `enemyDeath.js`。
*   演出のきっかけの時刻: `js/anim/battleTimeline.js`（例外: `siegeShow.js` の `addSiegeHit`・`legionShow.js` の `addLegionHit`・`burrowShow.js` の `addDiggerHit`・`addBurrowRaid`・`headShow.js` の `addRegrow`）。

## 3. ソースの引き方
*   全ファイルの先頭の責務定義を並べて読む（Git Bash）: `for f in $(git ls-files 'js/*.js'); do echo "== $f"; sed -n '0,/\*\//p' "$f"; done`
*   パス: フォルダを書かない `.js` のファイル名は、同じ項目で前にあるいちばん近い `js/` からのパスと同じフォルダ。無ければ `js/rules/`。
*   書き足す手順は、その種類の一覧・表を持つファイルの先頭のコメントにある。探し方: `git grep -l 書き足す -- 'js/*.js'`
*   シーンを足すときの決まりは `js/scenes/debugModeLayer.js` の `drawDebugModeLayer`。
*   識別子と画面の名前の対応: スート `sword`＝剣・`shield`＝盾・`potion`＝ハンマー・`muscle`＝金貨、ゲージ・出来事の `heal`＝修理、`phase`＝画面の「ターン」。コード・コメントは識別子の側の呼び名で書く。
