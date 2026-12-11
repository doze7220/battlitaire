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

ゲームの REQ で参照してよいエンジンの資料は `oz/ENGINE_API.md` と分冊の `oz/ENGINE_API_UI.md`（UI 部品）だけである（3D の層は使わない）。その中身を本資料に書き写さない（二重管理になり、食い違うため）。

## 1. 層の地図
*   `index.html`: ページ（import map（`oz` → `./oz/index.js`・`assets/` → `./assets/`）・canvas・`js/main.js` の読み込み・CSS）。
*   `oz/`: エンジン（OZ Engine）。`PROJECT_CONSTITUTION.md` 3章のとおり扱う。
*   `js/main.js`: 起動とシーンを作る関数。import: `oz`・`js/scenes/`・`js/rules/`・`js/audio/`。
*   `js/rules/`: ルール層（状態・操作・計算・設定）。import は `js/rules/` の中だけ。`js/rules/behaviors/` は行動の決まりの種類ごとの実装。
*   `js/scenes/`: シーンとその補助（入力・段階の管理・保存・音のきっかけ）。import: `oz`・`js/rules/`・`js/view/`・`js/anim/`・`js/audio/`。
*   `js/looks/`: 敵・城・自軍の兵の見え方と予告の札の値（表示の設定。敵の種類ごとの `enemies/` とその一覧と、共通の値）。import は `js/looks/` の中だけ。import してよいのは `js/view/`・`js/anim/`。
*   `js/view/`: 描き方・画面の配置・当たり判定。import は `js/view/` の中と `js/looks/` だけ（例外: `spriteView.js`・`troopBakes.js`（2章を参照））。`js/rules/`・`js/anim/` は JSDoc の型の参照だけ。
*   `js/anim/`: 時間で進む見た目の動き。import は `js/anim/` の中と `js/looks/` だけ（例外: `js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js`）。ほかは JSDoc の型の参照だけ。
*   `js/audio/`: 音の設定の値（何も import しない）。`js/ui/`: バーチャルパッド（使わない）。import: `oz`。
*   `assets/`: `sprites/`（スプライトJS）・`sounds/`（効果音）・`bgm/`（BGM。`sounds/`・`bgm/` の mp3 は発注者が用意）・`icon/`（WEB アイコン。`index.html` の `link`）・`images/`。
*   `tools/`（開発用のスクリプト。実行時に読まない）・`_doc/`（発注者・設計AI用の資料）・`_log/`（REQ / RES）・`.claude/`（Claude Code の設定）。

## 2. 責務の持ち主
*   プレイ用の乱数: `Math.random` を呼ぶのは `js/scenes/playRng.js` の `newPlayRng`。状態を戻せる乱数の計算は `js/rules/rng.js`。
*   日付: 端末の日付を読むのは `js/scenes/dateSeed.js` の `todaySeed`。
*   URL・デバッグの入口: URL を読むのは `js/main.js` の `isDebugQuery`。ほかは `Engine.debug` を読む。
*   保存: `Storage` を呼ぶのは `js/main.js`（`Storage.open`）と `js/scenes/settingsStore.js`・`suspendStore.js`・`bestStore.js`・`heroStore.js`。中断データの形は `js/rules/suspendData.js`、ベストの形は `js/rules/bestScores.js`、英雄の記録の形・読み方・書き換えは `js/rules/heroRecord.js`（ほかで書かない）。
*   音: `Sound` を呼ぶのは `js/scenes/soundCues.js`・`bgmCues.js`。音の名前・音量・曲の表は `js/audio/soundConfig.js`。
*   スプライト: `assets/sprites/` を import するのは `js/view/spriteView.js`。`oz` の `CanvasCache` を使うのは `js/view/troopBakes.js`。
*   ユニットの絵の向きと大きさ: 決まり（倍率・基準点・向き）、陣営の向きの符号、絵の上の点の左右の入れ替えは `js/view/spriteView.js`。敵の側で左右反転して描くのは `spriteView.js` の `drawUnit`・`drawUnitFit` と `js/view/troopView.js` の `drawTroop` の3か所だけ（ほかは陣営を渡す）。
*   当たり判定: `js/view/layout.js` の `hitTest`・`titleHitTest`・`turnHitTest`・`howToHitTest`、`resultLayout.js`、`upgradeChoiceLayout.js`（`Engine.addButton` は使わない）。
*   調整値: ルールは `js/rules/config.js` の `RULES`。演出の時間は `js/anim/animConfig.js`・`bannerConfig.js`・`lineupIntroConfig.js`・`battleAnimConfig.js`（敵ごとの速さ・駆け寄り・飛び方は `js/looks/`）。
*   攻防の結果: `js/rules/battle.js` の `computeBattle`。当たる順（既定 `RULES.strikeOrder`）・空振りの判定・受け止めの量は `js/rules/enemyStrike.js`。
*   ステージの加算は `js/rules/stageBonus.js`。激昂の倍率は `js/rules/enemyRage.js`。束の補正の式と、札ごとの合計・内訳（束の補正・4スートそろいの札への割り振り）は `js/rules/release.js`（ほかで書かない）。敵の行動の形は `js/rules/enemyActions.js`。
*   敵の仕組みの呼び合わせ: `js/rules/enemyTurn.js`・`enemyBattle.js`・`enemyCamp.js` の表（`Game.js` に書かない。例外は魅了の `charmMarked`）。
*   石像の仕組み: `js/rules/enemyStone.js`。精鋭1体ずつのポイントの割り振りは `js/rules/enemyRaise.js` の `elitePointsOf`（英雄を含む陣地の精鋭の割り振りの入口は `campElitePointsOf`）。
*   ジョーカー: 札がジョーカーかの見分けは `js/rules/card.js` の `isJoker`、置ける列・決まった数字・束のつながりは `js/rules/joker.js`、山札に入れる・山札へ戻る抽選・山札の残りの枚数は `js/rules/jokerDeck.js`、区切りを切る・つなぐのは `js/rules/release.js`（ほかで書かない）。
*   英雄: 種類の表は `RULES.heroes`、型と効き目の表・常駐の判定とその量（ターンの頭の金貨・城の弓兵の剣・城の結界・城を直す量・山札の見える枚数）・守りの修理の量・控えに戻る確率は `js/rules/heroes.js`、放った後の行き先の表・控えに戻る抽選・控えのロックは `js/rules/heroAfter.js`、束の兵の付け替えと上乗せは `js/rules/release.js` の `reshapeRelease`（ほかで書かない）。
*   魅了（放った兵が敵につく量と予告）: `js/rules/enemyCharm.js`。魅了（小）（陣地の兵を奪う量と人数の抽選）: `js/rules/enemyBeguile.js`。
*   ACT の区切りとクリアの決着: `js/rules/actPlace.js`。始まりの場面に並べる ACT の敵とボスまでの数: `js/rules/actLineup.js`。
*   ACT ごとの背景: 表は `js/looks/battleStageLooks.js` の `backdrops`、引く・共通の倍率は `js/view/actBackdrop.js`。
*   3択の表の種類・修理の札・英雄の枠（ボスの表を引く・出すか・出す英雄）・候補の抽選と札の並び: `js/rules/upgradeOffer.js`。
*   デバッグの状態の書き換え: `js/rules/debugControls.js`・`debugRules.js`。
*   首の仕組み（首ごとの噛む先と受け止めの割り振り・全回復）: `js/rules/enemyHeads.js`。
*   演出のきっかけの時刻: `js/anim/battleTimeline.js`（例外: 兵器に当たる段は `siegeShow.js` の `addSiegeHit`、全回復の段は `headShow.js` の `addRegrow`）。
*   画面の配置の値: 敵・城・自軍の兵の置き場所と予告の札の中の間は `js/looks/`。画面ごとの配置（予告の札の置き場所を含む）は `js/view/` の `layout.js`（盤面・タイトル・遊び方）と `*Layout.js`。
*   人数の表示と敵の予告の枠の見た目（枠の塗り・角の丸み・数字のフォントと色）: `js/looks/hudBoxLooks.js`（ほかで書かない）。

## 3. ソースの引き方
*   全ファイルの先頭の責務定義を並べて読む（Git Bash）: `for f in $(git ls-files 'js/*.js'); do echo "== $f"; sed -n '0,/\*\//p' "$f"; done`
*   書き足す手順は次の先頭。`js/rules/config.js`（敵の種類・ACT・強化の種類・3択の表の種類・点の項目・英雄の種類）・`js/rules/upgradeEffects.js`（効き方）・`js/rules/enemyBehaviors.js`（行動の決まり）・`js/rules/enemyCamp.js`・`js/rules/columnMarks.js`（列の印）・`js/rules/suspendData.js`（中断データの項目）・`js/view/spriteView.js`（スプライト）・`js/view/intentCards.js`（予告の札の部分）。
*   シーンを足すときの決まりは `js/scenes/debugModeLayer.js` の `drawDebugModeLayer`。
*   ソースに置き場のない約束: 識別子と画面の名前の対応は、スート `sword`＝剣・`shield`＝盾・`potion`＝ハンマー・`muscle`＝金貨、ゲージ・出来事の `heal`＝修理、`phase`＝画面の「ターン」。コード・コメントは識別子の側の呼び名で書く。
*   機械的な決まりの検査は `tools/check.mjs`（表は先頭）。
