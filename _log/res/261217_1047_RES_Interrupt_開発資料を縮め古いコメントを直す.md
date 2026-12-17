# RES: 作業計画・作業レポート (Interrupt) : 開発資料を縮め、古いコメントを直す（`PROJECT_ARCHITECTURE.md` の本文を 4,300 字くらいにし、今の形と合わないコメントと、使われない名前・重なった処理を片付ける。動き・見た目・値は変えない）
* 参照元REQ: `./_log/req/261217_1047_Interrupt_開発資料を縮め古いコメントを直す.md`

## 1. 作業目的
開発資料 `PROJECT_ARCHITECTURE.md` の本文は 4,979 字で、`tools/check.mjs` の上限 5,000 字に近い。ソースに書いてある事実を外して 4,257 字に縮める。あわせて、今の形と合わないコメントを直し、使われない名前と重なった処理を片付ける。

遊びの値・演出・見た目・画面の文字・音・乱数を呼ぶ順と回数・Error になる条件と文・保存データの形と型の番号（`SAVE_VERSION`）は変えない。

## 2. アーキテクチャ設計

### 全タスクの決まり
* **変える前のコミットは `ca6c3ea`**。変える前のコードは `git show ca6c3ea:<パス>`、まとめて要るときは `git archive ca6c3ea js tools assets | tar -x -C <スクラッチ>` で取り出す（`oz/` は取り出さない。リポジトリの状態を変える git 操作はしない）。
* 変える前の値（計画の時点で測った）: `RULES` の `JSON.stringify` は 15,387 字・sha1 `09da81dd13b79e93b39c3e96736d4d0115d7be69`。`node tools/listStages.mjs` の出力の sha1 は `0661ae4c207c375d274de405500774793b13e1cf`（Git Bash で `| sha1sum`）。`check.mjs`・`checkIds.mjs`・`listStages.mjs --check` はどれも `OK`。
* コメントには今の形だけを書く（経緯・予定・Phase の番号・DIR・REQ・RES への参照を書かない）。敵・英雄の名前は、要らない所では並べない。先頭の責務定義は3行以内を保つ（行を足さず、今の行の中を直す）。
* 下の表に無い古いコメントを見つけても直さず、5章に書く。行番号は書かないので、語で探す。
* 比べるスクリプトは使い捨てにし、スクラッチに置く（リポジトリに残さない）。`assets/` を import するファイルを Node で読むときは、`tools/checkIds.mjs` と同じく `node:module` の `registerHooks` で `assets/` を読み替える。`js/view/` を読むときは `oz` も読み替える（`tools/listStages.mjs` の `--check` と同じ形で、空の `Engine` の代わりに空の `CanvasCache` を export する `data:` の URL にする。`oz/` の中は読まない）。`drawLineupIntro` を比べるとき（タスク5）は、引数 `silhouette` に `null` を渡す（焼き付けを作らないので `CanvasCache` は呼ばれない）。
* どのタスクの後も、変えた `.js`・`.mjs` の構文チェック（`node --input-type=module --check < <ファイル>`）と `node tools/check.mjs` の `OK` を確かめる。
* コメントだけのタスク（1・2）では、`git diff -U0` の変わった行がすべてコメントの行であることを確かめる（実行される行・空行の並び・字下げを変えない）。

### 要件1: 開発資料の本文を縮める
* `## 1. 層の地図` の行から終わりまでを、REQ の「縮めた後の本文」の囲みの中にそのまま置き換える。`## 1.` より前は変えない。
* 計画の時点で、今の本文・ソース・`tools/check.mjs` と1行ずつ照らした結果、直す行はない。
    * 責務の持ち主と例外は落ちていない。挙げたファイルと関数は実在する。
    * `DEPENDENCIES`（各フォルダの import の向き・`spriteView.js`・`troopBakes.js`・`js/anim/` の3ファイルの例外）・`FORBIDDEN_TOKENS`（7行の持ち主）・`IMPORT_MAP`（2つ）と同じ中身のまま。
    * 字数は 4,257（1章 1,417・2章 2,350・3章 490）、いちばん長い1行は 154 字（上限 300）。
* 外した事実の置き場を確かめた結果:

| 外した事実 | 確かめた結果 |
| --- | --- |
| 表の形の確かめ・`flag`・`id`・1ファイル＝1つの表 | `masterRows.js` の先頭にある |
| 違う桁ごとに消す範囲を保存に当てる所 | `saveVersionStore.js` の先頭にある |
| 当たる順の既定 | `enemyStrike.js` の `strikeOrderOf`（「持たなければ設定の既定」と `@param config` の `RULES`・`strikeOrder`）にある |
| 束の補正・4スートそろいの札ごとの割り振り | `release.js` の先頭・`columnCardTotals` にある |
| 休みの後の英雄・出た回数の持ち越し | `heroRoster.js` の先頭にある |
| 剣が軍勢に当たる量、予告の量 | `enemyLegion.js`・`enemyTheft.js` の先頭にある |
| 全回復の段のきっかけの時刻 | `battleTimeline.js` の先頭に**ない** → タスク2で書き足す |
| `checkIds.mjs`・`listStages.mjs` が読む所 | `listStages.mjs` の先頭にある。`checkIds.mjs` は表の名前だけでフォルダがない → タスク1で書き足す |
| `js/` が `oz/tools/` を import しないこと・読んでよいエンジンの資料・検査の置き場 | 憲法1章・3章にある |

### 要件2: 今の形と合わないコメントを直す（コメントだけ）
下の「直す形」は文の中身の指定で、前後の文に合わせて言い回しを整えてよい。

**ルール層・マスター・道具（タスク1）**

| ファイル・所 | 直す形 |
| --- | --- |
| `js/rules/combatants.js` の `EnemyAction` の `mark` | 「`enemyTurn.js` の `enemyIntentOf` が `withMarkColumn` で列の印に置き換える（`Game.intentOf` はそれを呼ぶだけ）」 |
| 同 `EnemyIntent` の `baseAmount` の説明と、予告の `mark` の説明（`Game.intentOf` とある2か所） | 溜めを付けるのは `enemyTurn.js` の `enemyIntentOf` が通す `stockedIntent`、`enemy.intent` に入る予告は `enemyIntentOf` の戻り値、と書く |
| 同 `Enemy` の `legion` | 「皇帝の前に溜まる軍勢の兵。敵の種類 `imperialSoldiers`（帝国兵）とは別」 |
| `js/rules/battle.js` の `computeBattle`（「敵の防御の余りも消える（…）」） | 持ち越す敵の余りは、`enemyBattle.js` の `AFTER_BATTLE` の行 `defenseStock` が出来事から求める（式は `enemyStock.js` の `stockAfterBattle`） |
| 同 `BattleInput` の `heal` | 「修理のゲージ（画面の「修理」。識別子 `heal`）の値」 |
| 同 `BattleResult` の `minions` | 倒した攻防・生まれない敵は 0。敵の攻撃で城が落ちた攻防も 0（先制で `minionSpawn` が並んでいても 0）。兵器の一撃（`siegeFire`）で城が落ちた攻防は、生まれた数と亡者の人数がそのまま入る |
| `js/rules/debugRules.js` の `ruleTiming` の `@returns` | 'onAppear' は、今の敵でない敵の組の項目と、今の敵でも項目の `timing` が 'onAppear' のもの（戦闘の最初のターンの値など） |
| `js/rules/debugRuleItems.js` の `RuleItem` の「効く時期 `timing` の意味」 | 'onAppear' の意味（今の戦闘の並びは変えず、次にその敵が出てきた戦闘から効く）と例外を足す。例外: 行動の決まりの最初のターンの項目（`behavior` の `first…Turn`）は、DEBUG で並びの続きの途中に「ふつう」（`multihead` は「噛みつき」、`lure` は「ふつう＋魅了（小）」も）を指定すると数え方が始め直しになり（`debugIntents.js` の `INTENT_TABLE`）、今の戦闘でも効く。項目の名前・敵は並べない（理由は5章） |
| `js/rules/enemyStock.js` の `stockAfterBattle` | 「剣が溜めより少ない → 防御 − 剣…」の「剣」を「当たった量（剣の兵と城の弓兵の矢の合計）」にする。`enemyBlock` = min(当たった量, 防御)。「剣で削られた後」も「攻防で削られた後」にする |
| `js/rules/release.js` の `reshapeRelease` | 「（狂戦士）」を「（混ぜて放つ型 `mix` の付け替え）」にする |
| `js/rules/Game.js` の `releaseColumn` の中の `//` のコメント | 同じく「付け替え（混ぜて放つ型 `mix`）」にする |
| `js/rules/Game.js` の先頭の責務定義（2行目の括弧） | 問い合わせに `peekCards` を足す。`heroIncome`・`castleArcher`・`castleBarrier`・`castleMend` と、山札の番号を受け取る `peekCards` は、ジョーカーの場所を渡して聞くだけ、と分けて書く。山札の見える枚数も `heroes.js` の並びに入れる |
| `js/rules/joker.js` の `jokerPlaceOf` | 「常駐の英雄の問い合わせ（`Game`）が使う」とし、関数を並べない |
| `js/rules/heroes.js` の「その回の英雄」（先頭の責務定義・`HeroState`・`@param hero`・`createHeroState`・`isHeroState` の説明の全部） | 「選んでいる英雄」 |
| 同 `HeroState.appearances`、`js/rules/config.js` の `HeroPowerSpec` の「その回に出た回数」 | 「このプレイで出た回数」 |
| `js/scenes/boardSelection.js` の `heroTipFor` の「その回のジョーカーのレベル」 | 「選んでいる英雄のレベル」 |
| `js/rules/heroes.js` の `heroLinkSuitOf`、`js/rules/config.js` の `HeroSpec` の `linkSuit` | 区切りの組み立ては `release.js` の `runsOf`（`computeRelease`・`columnCardTotals` が使う） |
| `js/rules/config.js` の先頭「足すときに書き足す所（3択の表の種類）」 | 「どの場面でどの表を出すかは…」の1文を、英雄の枠の項目から切り出し、すぐ後ろの独立した項目（` * - `）にする。文の中身は変えない |
| `js/rules/config.js` の先頭の `minion` の項目（「待つ場所は絵の矩形と当たる高さから…」） | 「体の枠」（下の「体の枠」の行と同じ直し。このファイルはタスク1で直す） |
| `js/rules/behaviors/steady.js`・`assault.js` の先頭 | 敵の名前を消し、使う敵は `js/master/enemies.js` の `behavior` の列で決まる、と書く |
| `js/rules/bagOrder.js` の `bagTypeIdOf` の `if (candidates.length === 0)` の前 | `//` の1行を足す: 今の袋で出た敵（`slot` 個）は袋の大きさより必ず少ないので、候補が空になることはなく、ここは通らない。分岐は消さない |
| `js/master/enemyPoolMembers.js` の先頭「敵を外すとき」の次 | 下の「1つの ACT からだけ外すとき」を足す。表の行は変えない |
| `tools/checkIds.mjs` の先頭の2行目 | 「マスターの値の正しさは確かめず、識別子のつながりだけを見る。読むのは `js/master/`・`js/looks/`・`js/view/` だけ（ほかは `node:*`）」 |
| `tools/listStages.mjs` の `possibleStars` | 1ステージで確率が 100% に届く抽選（`rise_percent` が 100 以上）があると、ACT の2ステージ目はその★（か、より前の抽選の★）に決まるが、ここでは後ろの抽選の★・外れたときの★も入る、と足す。処理と、表に出す文字列は変えない |

* **1つの ACT からだけ外すとき**（`enemyPoolMembers.js` に書く中身。`buildEnemyPools.js`・`stageOrder.js` で確かめた）
    * 外す ACT の排出テーブルの行だけを消すか `flag` を 0 にする（敵の基本データの表・ほかのテーブルの行は変えない）。
    * そのテーブルの★の抽選で出る★の敵が1体もいなくなると、起動で Error になる。
    * ★ごとの最初の1体（定数の表の `star_order_first_star_<★>`）を、ゲームで最初にその★が出る ACT で外すとき、その ACT に同じ★の敵がほかに残っていれば、Error にはならず、その顔ぶれから選ばれる（残っていなければ上の項目のとおり Error）。後の ACT の顔ぶれにいても、改めて優先はされない。
* **直さない「その回」**: `Game.js` の「その回の攻防だけ」と `js/master/jokerReturns.js` の「その回に」。
* `js/rules/heroAfter.js` の「その回の英雄」は、要件3の 4 で書き換わる `sendReleasedCards` のコメントの中なので、タスク3で直す。

**見え方・描き方・動き・音（タスク2）**

| ファイル・所 | 直す形 |
| --- | --- |
| `js/view/troopView.js` の先頭の責務定義・`OVER_FIGURE_KINDS`・`drawTroopSwarm` の説明と `depthY` | 境目を「地面の下端の y（`BattleLayout` の `groundY`）」にする（`battleStageView.js` が `battleLayout.groundY` を渡している） |
| 同 `TROOP_LOOKS` の説明の `shield` | 「シールドを張る絵の敵のシールド（盾の絵）」 |
| `js/view/enemyPortrait.js` の `drawYoung` の「（持ち物は描かない）」 | 消す |
| 同 `drawEnemyPortrait` の `horde` | 群れだけの敵の兵の並び。絵（`figure`）と群れを両方持つ敵は `BROOD_PORTRAIT` の並びで描くので使わない。絵だけの敵も使わない |
| `js/view/spriteView.js` の `SPRITE_IDS` の説明 | 「（今は…の写し）」の形の括弧を全部消す（自動兵士・精鋭・群れの攻撃と守り・英雄・`cardFrontJoker`）。識別子の説明は残す |
| `js/view/actBackdrop.js` の `backdropFitScale` の説明と `@throws` | 比べるのは `spriteView.js` の `SPRITE_TABLE` に書いた範囲（`minX` など）で、絵そのものは見ない。Error の文字列は変えない |
| `js/view/layout.js` の「標準の群れの敵（ゴブリン・骸骨）」 | 「標準の群れの敵（見え方の `horde.place` が `null` の敵）」 |
| 同 `TROOP_COUNTER_W` の説明 | 画面の幅 720 では押せる範囲 `turnHit` は x 300〜420・y 0〜88 で、人数の表示（右端 x 298）とは重ならない。「一部重なるが…押せない部品」は消す |
| `js/view/debugLayout.js` の `enemyMinionButtonsY` | 「「子・亡者 +5」「子・亡者を 0 にする」のボタンの y（…）」 |
| `js/view/battleText.js` の首ごとの数字の部品 | 「首の絵の上端の上に出す「受け止め N」「城 -N」」 |
| `js/anim/enemyBody.js` の `EnemyFigureLook` の `dy`、`sampleEnemyFigure` の説明 | 倒れる動きに、駆け寄りの跳ねの持ち上がりと飛び方の上下の高さ（`figureDash.js` の `lift`）を合わせたもの |
| `js/anim/battleCues.js` の `BattleCue` の `type` | `'petrify'`（石化の視線の段の始め）・`'regrow'`（全回復の段の始め）・`'guardRepair'`（守りの修理の段の始め）を足す（時間割が `cueTimes` を足す段と照らした抜けはこの3つ） |
| `js/looks/enemies/emperor.js` の先頭と `emperorLook` の説明 | 「帝国兵」を「軍勢の兵」にし、敵の種類 `imperialSoldiers`（帝国兵）とは別、と1度書く |
| `js/scenes/soundCues.js` の `ENEMY_ATTACK_SE` の説明 | 「ふだんの剣の軍勢の兵の攻撃（default）」。敵の種類 `imperialSoldiers` とは別だと分かるようにする |
| `js/anim/battleTimeline.js` の先頭の「きっかけの時刻の式はここだけにある（…）」 | 括弧の中に「全回復の段は `headShow.js` の `addRegrow`」を足す（要件1の分） |

敵の `EnemyFigure.rect` を指す「絵の矩形」「絵の左端」は、次の所で「体の枠」「体の枠の左端」にする。

| ファイル | 所 |
| --- | --- |
| `js/looks/battleStageLooks.js` | `minion` の `hatchRise`（「絵の足元（絵の矩形の下端）」→「体の枠の下端」）、`beguile` の `textX`・`textY` |
| `js/view/beguileView.js` | `drawBeguileCall` |
| `js/view/charmLayout.js` | `charmAbsorbSpot`、魅了の放つ演出の配置の説明 |
| `js/view/minionPlaces.js` | `MinionPlace` の `bands`（「親の絵と同じ横の範囲」）・`front`・`hatch`、`FigureBands` の `front`、`createFigureBands` の説明と `params.rect`、`createMinionPlaces` の説明 |
| `js/view/layout.js` | `figureBands` の説明 |
| `js/view/troopView.js` | `drawTroopSwarm` の「絵の左端」2か所 |
| `js/view/enemyView.js`（**REQ に名前のないファイル**） | `applyFootPose` の説明と `@param rect`（渡すのは2か所とも `fig.rect`） |

* **直さない所**: `layout.js` の `castleArcher` の「弓兵の絵の矩形」、`enemyPortrait.js`・英雄の絵・結果の画面・`castleArcherView.js`・`siegeShow.js` の「絵の矩形」、Error の文字列。

### 要件3: 使われない名前・重なった処理を片付ける

| 番号 | 設計 | 確かめ |
| --- | --- | --- |
| 1（タスク3） | `js/view/troopView.js` の `AUTO_FILL_RATIO` を `WOUNDED_STONE_FILL_RATIO` に変える（定数・`drawWoundedFigure` の説明と本体の3か所）。値 0.84 は変えない | 語で探して残りがない |
| 2（タスク3） | `js/rules/starDraw.js` の `PERCENT` の `export` を外す | `js/`・`tools/` に import がない（計画の時点で確かめた） |
| 3（タスク3） | `js/rules/upgradeOffer.js` の `drawUpgradeChoices` の `count` を必須にし、`n = count ?? choiceCount` をなくす。説明の「`choiceCount` 個」は「`count` 個」に、「省くと…」は消し、枠の数は呼ぶ側の `drawUpgradeOffer` が決めると書く | 表の種類・ACT の位置・強化の状態・英雄の上げ方・乱数の種を変え、`drawUpgradeOffer` の答えと乱数の回数が前と同じ |
| 4（タスク3） | `js/rules/heroAfter.js` の `sendReleasedCards` の `hand.indexOf(null)` を `hand.findIndex((_, s) => isEmptySlot(hand, s))` にし、`isEmptySlot` を import に足す（なければどちらも -1）。説明の「その回の英雄」は「選んでいる英雄」 | 空き枠 0・1・2 以上 × ジョーカーの有無 × 行き先 × 魅了 × 乱数の当たり外れで、答え・控え・捨て札・乱数の回数が前と同じ |
| 5（タスク4） | `js/rules/enemyRaise.js` に `splitCampTroops(gauge, elite, heroes = [])` を足し、`{ plain, elites }`（ふつうの兵の数（ポイント 1 の精鋭を含む）と、2 ポイント以上の精鋭の昇順の並び）を返す。中で `troopPointsOf`・`campElitePointsOf` を呼ぶ。`enemyStone.js` の `campTroops` と `enemyBeguile.js` の `beguileTakenOf` はこれを呼び、使わなくなる import を外す。「変えるときは両方をそろえる」は消し、分け方はこの関数を指す。`enemyRaise.js` の先頭は3行以内のまま、この分け方を足す | 人数・精鋭の数・上振れ・英雄（0〜2体）を総当たりで変え、`stoneAfterBattle`（石化の攻防）と `beguileTakenOf`（奪う人数も変える）の答えが前と同じ |
| 6（タスク5） | 新しい `js/view/lineupTextView.js` に `drawLineupText(ctx, text, x, y, style, align, strokeWidth, maxWidth)` を置く（中身は今の `drawHeroText`）。import は `lineupIntroLayout.js` の `LINEUP_INTRO_LOOK` だけで、循環しない。`drawOutlinedText` の呼び出しは `{ font, color: lk.textFill }`・`'center'`・縁の太さ（今の3つは 14・10・12 で 0 でない）に、`drawPlainText` の呼び出しは縁の太さ 0 に置き換え、3つの関数を消す | `drawLineupIntro` を記録するだけの `ctx` で前後とも描き、`strokeText`・`fillText` を呼んだ順と、そのときのフォント・そろえ・基準線・縁の太さと色と角・塗りの色・濃さ・位置・最大の幅が同じ。モデルは、ボスまでの数あり／今がボス、ボタンのあり／なし、休みの文字のあり／なし、案内のあり／なし、題の場面を含める |
| 7（タスク3） | `js/rules/Game.js` の `cardBonus` を消し、使わなくなる `cardBonusOf` を import から外す。`release.js` の `boost.cardBonus` と `upgradeEffects.js`・`upgradeBoosts.js` の `cardBonus`・`cardBonusOf` は消さない | `.cardBonus`・`['cardBonus']`・`"cardBonus"` を `js/`・`tools/` で探し、`Game` のものを呼ぶ所がない（計画の時点で確かめた） |

* 比べた組の数と結果を4章に書く。動きが変わらないと確かめられなかった片付けは、それだけをやめて元に戻し、5章に書く。

### 要件4: 行わない片付け
* REQ の4つ（ACT のボスの識別子を引く1行の重なり、マスターの値の読み方の重なり、オーガの大きさ 24 の焼き付け、`enemyRage.js` の例の数字）は、コードもコメントも直さない。

### 要件5: 最後の確かめとテストプレイ
* 最後のタスクで次を確かめ、結果を4章に書く。
    * `node tools/checkIds.mjs` と `node tools/listStages.mjs --check` が `OK`。`node tools/listStages.mjs` の出力が変える前と同じ（上の sha1）。
    * `RULES` の JSON が変える前と同じ（上の sha1）。`git diff ca6c3ea -- js/rules/saveVersion.js` が空。
    * 開発資料の本文の字数（全体と章ごと）。
* 発注者のテストプレイ（動き・見た目が今までと同じことの確かめ。DEBUG で敵を替えてよい）
    1. 始まりの場面の文字（ACT の題・敵の名前・英雄の★・名前・レベル・ボタン）が今までと同じに見える。
    2. 敵を倒した後の3択が、いつもどおり出て選べる。
    3. 武道家を放ち、控えに戻ることがある。
    4. バジリスクの石化の視線で兵が石になり、セイレーンの魅了（小）で兵が奪われる。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/rules/`（ルール層）、`./js/master/`（`enemyPoolMembers.js` の先頭のコメントだけ）、`./js/looks/`、`./js/view/`、`./js/anim/`、`./js/scenes/`（コメントだけ）、`./tools/`（コメントだけ）、`./PROJECT_ARCHITECTURE.md`
*   **関連する論理クラス**: `Game`、`enemyRaise.js`・`enemyStone.js`・`enemyBeguile.js`、`heroAfter.js`・`hand.js`、`upgradeOffer.js`、`lineupIntroView.js`・`lineupHeroView.js`・`lineupTextView.js`（新規）

### 参照する責務
*   `js/rules/`: ルール層。import は中だけ（`config.js` は `js/master/` も）。画面・エンジン・音に触れない。乱数は渡された関数だけを使う。
*   `js/view/`: 描き方・画面の配置・当たり判定。import は中と `js/looks/` だけ（`spriteView.js`・`troopBakes.js` に例外あり）。状態を変えない。
*   `js/looks/`: 見え方の値。`js/anim/`: 時間で進む見た目の動き。`js/master/`: マスターの表（何も import しない）。
*   `enemyRaise.js`: 死んだ兵を亡者にする計算と、精鋭1体ずつのポイントの割り振り（`elitePointsOf`・`campElitePointsOf`）の持ち主。何も import しない。
*   `enemyStone.js`: 兵を石像にする計算。`enemyBeguile.js`: 魅了（小）で奪う兵と足す量。どちらも割り振りは `enemyRaise.js` を使う。
*   `heroAfter.js`: 放ったジョーカーの行き先・控えに戻る抽選・ロック。`hand.js`: 控えの枠の生成と、空いているか・札が入っているかの判定（`isEmptySlot`）。
*   `upgradeOffer.js`: 3択の候補の抽選と札の並び。`starDraw.js`: ステージの★の抽選。
*   `enemyTurn.js`: 予告の組み立てと仕組みごとの付け足し（`enemyIntentOf`・`INTENT_ADDITIONS`）。`enemyBattle.js`: 攻防の入力と後の状態（`BATTLE_INPUTS`・`AFTER_BATTLE`）。`release.js`: 区切りの組み立て（`runsOf`）・束の補正・付け替え。
*   `lineupIntroView.js`: 始まりの場面の描画。`lineupHeroView.js`: その英雄の枠の内容と描画。`lineupIntroLayout.js`: 配置と見た目の値（`LINEUP_INTRO_LOOK`）。
*   `troopView.js`: 兵を1体ずつ描き、奥・手前に分ける。`battleTimeline.js`: 演出のきっかけの時刻（例外は `addSiegeHit`・`addLegionHit`・`addRegrow`）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   要件1の「縮めた後の本文」への置き換え（タスク6）。ほかのタスクからの追加は特になし（`lineupTextView.js` は `js/view/` の中のファイルの追加、`splitCampTroops` は持ち主 `enemyRaise.js` の中の追加なので、層の地図・責務の持ち主は変わらない）。

## 3. タスクリスト
*   [x] タスク1: 要件2のルール層・マスター・道具のコメント
    *   **監査** : なし（コメントだけ。`git diff` で確かめる）
    *   **対象ファイル** :
        *   `./js/rules/combatants.js`・`battle.js`・`debugRules.js`・`debugRuleItems.js`・`enemyStock.js`・`release.js`・`Game.js`・`joker.js`・`heroes.js`・`config.js`・`bagOrder.js` :（更新。コメントだけ）
        *   `./js/rules/behaviors/steady.js`・`assault.js` :（更新。コメントだけ）
        *   `./js/master/enemyPoolMembers.js` :（更新。先頭のコメントだけ）
        *   `./js/scenes/boardSelection.js` :（更新。コメントだけ）
        *   `./tools/checkIds.mjs`・`./tools/listStages.mjs` :（更新。コメントだけ）
    *   **作業内容** :
        *   2章の要件2の表「ルール層・マスター・道具（タスク1）」の全行を直す。`heroAfter.js` は触らない（タスク3）。
        *   `その回の英雄`・`狂戦士` を対象ファイルで語で探し、残りがないことを確かめる。
        *   変わった行がコメントだけであること、`RULES` の JSON の sha1 と `node tools/listStages.mjs` の出力の sha1 が変わらないこと、`node tools/checkIds.mjs` の `OK` を確かめる。
        *   JSDoc コメントの記載漏れがないことを確かめ、本 RES の4章に記入する。要件1の本文に影響が出る場合は、資料は直さず『開発資料の更新予定』に追記する。
*   [x] タスク2: 要件2の見え方・描き方・動き・音のコメント
    *   **監査** : なし（コメントだけ。`git diff` で確かめる）
    *   **対象ファイル** :
        *   `./js/view/troopView.js`・`enemyPortrait.js`・`spriteView.js`・`actBackdrop.js`・`layout.js`・`debugLayout.js`・`battleText.js`・`beguileView.js`・`charmLayout.js`・`minionPlaces.js`・`enemyView.js` :（更新。コメントだけ）
        *   `./js/looks/battleStageLooks.js`・`./js/looks/enemies/emperor.js` :（更新。コメントだけ）
        *   `./js/anim/enemyBody.js`・`battleCues.js`・`battleTimeline.js` :（更新。コメントだけ）
        *   `./js/scenes/soundCues.js` :（更新。コメントだけ）
    *   **作業内容** :
        *   2章の要件2の表「見え方・描き方・動き・音（タスク2）」と「体の枠」の表の全行を直す。`AUTO_FILL_RATIO` の名前と説明は触らない（タスク3）。
        *   `絵の矩形`・`絵の左端` を `js/` で語で探し、残ったものが「直さない所」と、渡された矩形に絵を収めて描く所だけであることを確かめる。
        *   変わった行がコメントだけであることを確かめる。
        *   JSDoc コメントの記載漏れがないことを確かめ、本 RES の4章に記入する。要件1の本文に影響が出る場合は、資料は直さず『開発資料の更新予定』に追記する。
*   [x] タスク3: 要件3の 1〜4・7（名前・`export`・引数・空き枠の探し方・`cardBonus`）
    *   **監査** : あり（実行される行が変わる）
    *   **対象ファイル** :
        *   `./js/view/troopView.js` :（更新。定数の名前）
        *   `./js/rules/starDraw.js`・`upgradeOffer.js`・`heroAfter.js`・`Game.js` :（更新）
    *   **作業内容** :
        *   2章の要件3の表の 1・2・3・4・7 を行う。書き換わる関数の JSDoc も今の形に直す。
        *   3 と 4 は、`ca6c3ea` のコードと今のコードを同じ入力・同じ乱数の並びで比べ、答えと乱数を呼んだ回数が同じことを確かめる。1・2・7 は語で探して確かめる。
        *   JSDoc コメントの記載漏れがないことを確かめ、比べた組の数と結果を含めて本 RES の4章に記入する。要件1の本文に影響が出る場合は、資料は直さず『開発資料の更新予定』に追記する。
*   [x] タスク4: 要件3の 5（陣地の兵の分け方を `enemyRaise.js` の1つにまとめる）
    *   **監査** : あり（ルール層の計算の置き場が変わる）
    *   **対象ファイル** :
        *   `./js/rules/enemyRaise.js`・`enemyStone.js`・`enemyBeguile.js` :（更新）
    *   **作業内容** :
        *   2章の要件3の表の 5 を行う。`splitCampTroops` に JSDoc（引数・戻り値・例）を書く。
        *   `ca6c3ea` のコードと総当たりで比べ、`stoneAfterBattle`・`beguileTakenOf` の答えが同じことを確かめる。
        *   JSDoc コメントの記載漏れがないことを確かめ、比べた組の数と結果を含めて本 RES の4章に記入する。要件1の本文に影響が出る場合は、資料は直さず『開発資料の更新予定』に追記する。
*   [x] タスク5: 要件3の 6（始まりの場面の文字を描く処理を1つにまとめる）
    *   **監査** : あり（描く処理の置き場が変わる・新しいファイル）
    *   **対象ファイル** :
        *   `./js/view/lineupTextView.js` :（新規。責務は「始まりの場面の文字を1つ描く」だけ）
        *   `./js/view/lineupIntroView.js`・`lineupHeroView.js` :（更新）
    *   **作業内容** :
        *   2章の要件3の表の 6 を行う。新しいファイルの先頭に責務定義（3行以内）、関数に JSDoc を書く。
        *   `ca6c3ea` のコードと、記録するだけの `ctx` で比べて同じことを確かめる。
        *   JSDoc コメントの記載漏れがないことを確かめ、比べた組の数と結果を含めて本 RES の4章に記入する。要件1の本文に影響が出る場合は、資料は直さず『開発資料の更新予定』に追記する。
*   [x] タスク6: 要件1の開発資料の本文の置き換えと、最後の確かめ（固定タスク。このタスクだけ `PROJECT_ARCHITECTURE.md` を書き換えてよい）
    *   **監査** : あり（責務の持ち主・例外が落ちていないかを見る）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新。`## 1.` の行から終わりまで）
    *   **作業内容** :
        *   REQ（`./_log/req/261217_1047_Interrupt_開発資料を縮め古いコメントを直す.md`）の要件1の「縮めた後の本文」の囲みの中を、そのまま本文にする。`## 1.` より前は変えない。
        *   『開発資料の更新予定』にタスク1〜5の追記があれば合わせて反映する（4,400 字を超えないこと。直した行は理由を書く）。
        *   責務の持ち主と例外・`tools/check.mjs` の3つの表との一致・外した事実の置き場（2章の要件1の表。タスク1・2で書き足した2つを含む）を、もう一度確かめる。
        *   2章の要件5の「最後の確かめ」を行う。字数の数え方は `tools/check.mjs` と同じ（`## 1.` の行から終わりまでの各行のコードポイントの数の合計。改行は数えない）。
        *   本 RES の4章に、確かめの結果と字数を記入する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 要件2のルール層・マスター・道具のコメント
*   **作業内容** :
    *   要件2の表「ルール層・マスター・道具（タスク1）」の全行を直した（`combatants.js`・`battle.js`・`debugRules.js`・`debugRuleItems.js`・`enemyStock.js`・`release.js`・`Game.js`（先頭の責務定義と `releaseColumn` の `//`）・`joker.js`・`heroes.js`・`config.js`（`HeroPowerSpec`・`HeroSpec.linkSuit`・先頭の3択の項目の切り出しと `minion` の「体の枠」）・`bagOrder.js`（`//` を1行足しただけ）・`behaviors/steady.js`・`assault.js`・`master/enemyPoolMembers.js`・`scenes/boardSelection.js`・`tools/checkIds.mjs`・`tools/listStages.mjs`）。`heroAfter.js` は触っていない。
    *   `その回の英雄` は `heroAfter.js` 以外で残りなし。`狂戦士` はコメントには残らない（残りはマスターの表の名前・memo のデータ）。
    *   確かめ: `git diff -U0` の足した行・消した行はすべてコメントの行。変えた `.js`・`.mjs` の構文チェックは通った。`node tools/check.mjs`・`checkIds.mjs`・`listStages.mjs --check` は `OK`。`listStages.mjs` の出力の sha1 は `0661ae4c…` のまま。`RULES` の JSON の sha1 は `09da81dd…` のまま（変える前の `ca6c3ea` を取り出したものとも一致）。
    *   通しの監査の指摘で、`enemyPoolMembers.js` の「1つの ACT からだけ外すとき」の3つ目（同じ★の敵がほかに残っていればその顔ぶれから選ばれ、残っていなければ Error）と、`debugRuleItems.js` の 'onAppear' の例外（`lure` の「ふつう＋魅了（小）」も数え方が始め直し）のコメントを直した。
    *   JSDoc の記載漏れ: なし（新しい関数・型は足していない）。

### タスク2: 要件2の見え方・描き方・動き・音のコメント
*   **作業内容** :
    *   要件2の表「見え方・描き方・動き・音（タスク2）」の全行と「体の枠」の表の全行を直した（`troopView.js`・`enemyPortrait.js`・`spriteView.js`・`actBackdrop.js`・`layout.js`・`debugLayout.js`・`battleText.js`・`beguileView.js`・`charmLayout.js`・`minionPlaces.js`・`enemyView.js`・`battleStageLooks.js`・`enemies/emperor.js`・`enemyBody.js`・`battleCues.js`・`battleTimeline.js`・`soundCues.js`）。`AUTO_FILL_RATIO` は触っていない。
    *   `絵の矩形`・`絵の左端` を `js/` で探した結果、残りは「直さない所」（`castleArcher`・`castleArcherView.js`・`siegeShow.js`・`enemyPortrait.js` の `rect`・英雄の絵・結果の画面）と、渡された矩形に絵を収めて描く所（英雄の絵の焼き付け・`spriteView.js` の左端合わせなど）だけ。
    *   確かめ: `git diff -U0` の足した行・消した行はすべてコメントの行。変えた `.js` の構文チェックは通り、`node tools/check.mjs` は `OK`。
    *   JSDoc の記載漏れ: なし（新しい関数・型は足していない）。
    *   開発資料への影響: なし。`battleTimeline.js` の先頭に `addRegrow` を書き足した（要件1の外した事実の置き場）。

### タスク3: 要件3の 1〜4・7
*   **作業内容** :
    *   1: `troopView.js` の `AUTO_FILL_RATIO` を `WOUNDED_STONE_FILL_RATIO` に変えた（定数・`drawWoundedFigure` の説明と本体の3か所）。値 0.84 はそのまま。`js/`・`tools/` で `AUTO_FILL_RATIO` を探して残りなし。
    *   2: `starDraw.js` の `PERCENT` の `export` を外した。`js/`・`tools/` に import なし。
    *   3: `upgradeOffer.js` の `drawUpgradeChoices` の `count` を必須にし、`n = count ?? choiceCount` と `choiceCount` の取り出しをなくした（`n` は `count` に置き換え）。説明の「`choiceCount` 個」は「`count` 個」に、「省くと…」は「呼ぶ側の `drawUpgradeOffer` が決める」に直し、`@param` の `[count]` を `count` にした。呼ぶ所は `drawUpgradeOffer` だけ。
    *   4: `heroAfter.js` の `sendReleasedCards` の `hand.indexOf(null)` を `hand.findIndex((_, s) => isEmptySlot(hand, s))` にし、`isEmptySlot` を import に足した。`@param hero` の「その回の英雄」は「選んでいる英雄」。
    *   7: `Game.js` の `cardBonus` を消し、`cardBonusOf` を import から外した。`release.js`・`upgradeEffects.js`・`upgradeBoosts.js` は触っていない。`.cardBonus(` の呼び出しで `Game` のものを呼ぶ所は `js/` に残っていない（残りは `boost.cardBonus`・効き方の `cardBonus` だけ）。
    *   確かめ: 変えた5つの `.js` の構文チェックは通り、`node tools/check.mjs` は `OK（334 ファイル）`。
    *   3 の比べ: `ca6c3ea` を `git archive` で作業用の場所に取り出し、今のコードと同じ入力・同じ種の乱数（呼んだ回数を数える）で比べた。`drawUpgradeOffer` を 4000 組（表の種類・ACT の位置・強化の状態・英雄の上げ方・乱数の種を変えた）と、`drawUpgradeChoices` を同じ4000組 × `count` 0〜4 の 20000 組、合わせて 24000 組。答え（JSON）・例外・乱数の呼んだ回数がすべて同じ（違い 0）。`RULES` の JSON も同じ。
    *   4 の比べ: 20000 組（控えの大きさ 0〜5 と空き枠の位置・ジョーカーの有無・英雄とレベル・魅了・乱数の種を変えた）。答え・控え・捨て札・例外・乱数の呼んだ回数がすべて同じ（違い 0）。別に、控えに空きがありジョーカーを放つ場合 3000 回のうち 886 回が戻る当たりで、当たり・外れの両方を通っている。控えの空きが 0 の組も含む。
    *   JSDoc の記載漏れ: なし（新しい関数・型は足していない。`drawUpgradeChoices` の `@param` を直した）。
    *   開発資料への影響: なし。

### タスク4: 要件3の 5
*   **作業内容** :
    *   `enemyRaise.js` に `splitCampTroops(gauge, elite, heroes = [])` を足した（`{ plain, elites }` を返す。中で `troopPointsOf`・`campElitePointsOf` を呼ぶ。JSDoc に引数・戻り値・例を書いた）。先頭の責務定義は3行のまま、責務の行に「陣地の兵の分け方（石像・魅了（小）が使う）」を足した。
    *   `enemyStone.js` の `campTroops` と `enemyBeguile.js` の `beguileTakenOf` はこれを呼ぶ形にし、使わなくなった `campElitePointsOf`・`troopPointsOf` の import を外した。「変えるときは両方をそろえる」は消し、`splitCampTroops` を指す書き方にした。
    *   確かめ: 3つの `.js` の構文チェックは通り、`node tools/check.mjs` は `OK（334 ファイル）`。
    *   比べ: `ca6c3ea` を `git archive` で作業用の場所に取り出し、今のコードと総当たりで比べた。英雄 5 通り（0〜2体・同じゲージに2体・強さ 1 を含む）× 攻ゲージ 0〜8 × 防ゲージ 0〜8 × 攻の精鋭の数（なし・0〜4）× 防の精鋭の数（なし・0〜3）× 攻の上振れ 7 通り × 防の上振れ 4 通り × 奪う人数 6 通りで、合わせて 2,041,200 組。`stoneAfterBattle`（石化の予告）と `beguileTakenOf` の答え（JSON。例外も含む）がすべて同じ（違い 0）。
    *   JSDoc の記載漏れ: なし（新しい関数 `splitCampTroops` に JSDoc を書いた）。
    *   開発資料への影響: なし。
    *   `enemyRaise.js` の例の値（ゲージ 6・精鋭 2 体・上振れ 0 → `{ plain: 6, elites: [] }`、上振れ 4 → `{ plain: 0, elites: [3, 3] }`）は式から手で確かめた。

### タスク5: 要件3の 6
*   **作業内容** :
    *   新しい `js/view/lineupTextView.js` に `drawLineupText(ctx, text, x, y, style, align, strokeWidth, maxWidth)` を置いた（中身は元の `drawHeroText`。先頭の責務定義は3行以内、関数に JSDoc あり。import は `lineupIntroLayout.js` の `LINEUP_INTRO_LOOK` だけ）。
    *   `lineupHeroView.js` の `drawHeroText` と `lineupIntroView.js` の `drawOutlinedText`・`drawPlainText` を消し、呼ぶ所を `drawLineupText` に置き換えた（縁取りの3つは `{ font, color: lk.textFill }`・`'center'`・縁の太さ、縁なしは縁の太さ 0）。
    *   確かめ: 3つの `.js` の構文チェックは通り、`node tools/check.mjs` は `OK（335 ファイル）`。`drawHeroText`・`drawOutlinedText`・`drawPlainText` は `lineup*.js` に残りなし。
    *   比べ: `ca6c3ea` を `git archive` で作業用の場所に取り出し、呼んだ順・引数・状態を記録するだけの `ctx`（`silhouette` は `null`）で `drawLineupIntro` を前後とも描いて比べた。敵のアイコンの列の長さ 3・5・8 × 今のステージの位置（ボスの回を含む。ボスまでの数あり／今がボス）× 英雄の枠（ボタンあり・休みの文字あり／ボタンなし・休みなし）× 見た目3通り（題の場面・案内なし／中身と✗・案内あり／案内なし）で 96 組、全 64,148 回の呼び出し。`strokeText`・`fillText` は呼んだ順・引数（位置・最大の幅）・そのときのフォント・そろえ・基準線・縁の太さと色と角・塗りの色・濃さが同じ。そのほかのメソッドの呼び出しと `save`・`restore` の並びも同じ（違い 0）。
    *   差が出るのは `strokeText` を呼ぶ時点の `fillStyle` の値だけ（前は縁の前に塗りの色を入れ、今は縁の後に入れる）。`strokeText` の描き方は `strokeStyle` で決まるので、見た目は変わらない。
    *   JSDoc の記載漏れ: なし（新しい関数 `drawLineupText` に JSDoc を書いた）。
    *   開発資料への影響: なし。

### タスク6: 要件1の開発資料の本文の置き換えと、最後の確かめ
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` の `## 1. 層の地図` の行から終わりまでを、REQ の「縮めた後の本文」の囲みの中にそのまま置き換えた（`## 1.` より前は変えていない。改行は元のまま CRLF）。『開発資料の更新予定』にタスク1〜5からの追記はなく、本文の直しはない。
    *   確かめ: 本文の字数は 4,257（1章 1,417・2章 2,350・3章 490）、いちばん長い1行は 154 字。`node tools/check.mjs` は `OK（335 ファイル）`。`checkIds.mjs` と `listStages.mjs --check` は `OK`。`listStages.mjs` の出力の sha1 は `0661ae4c…` のまま。`RULES` の JSON は 15,387 字・sha1 `09da81dd…` のまま。`git diff ca6c3ea -- js/rules/saveVersion.js` は空。
    *   責務の持ち主と例外・外した事実の置き場: 置き換えた本文は計画の時点の照合のとおり。タスク1・2で書き足した `checkIds.mjs`・`battleTimeline.js` の先頭の記述は、前のタスクの報告のとおりである。

## 5. 懸念事項・要確認ポイント

### REQ の表と実際のソースが違った所
* **`debugRuleItems.js` の 'onAppear' の例外**: REQ は `firstTakeoff`・`firstGlint`・`firstBrace`（`soar`・`glare`・`multihead`）の3つを挙げているが、セイレーンの `firstSing`（`lure`）も同じ動きをする。3つだけを書くと今の形と合わないので、名前を並べず4つ全部に当てはまる書き方にする計画にした。
* **`spriteView.js` の `cardFrontJoker`**: REQ は「自動兵士のほかは実際と違う」とするが、`card_front_joker.js` は今も `card_front_sword.js` と同じ中身である。直す形が「写しかどうかを書くのをやめる」なので、自動兵士と同じくこの括弧も消す計画にした。
* **`siegeShow.js` の `SiegeBody.rect` の「絵の矩形」**: REQ は正しいとするが、実際に入るのは `siegePlaces.js` の `rect`（体の枠）である。REQ に従い直さない。

### 表にない古いコメント（直さない）
* `js/rules/Game.js` の `releaseColumn` の説明の「区切りの扱いは `computeRelease`」: 組み立ては `release.js` の `runsOf`（`heroLinkSuitOf` の行と同じ食い違い）。
* `js/view/enemyPortrait.js` の `BroodPortrait`・`BROOD_PORTRAIT` の説明と、`js/rules/config.js` の先頭の `enemyPortrait.js` の文: 絵と群れを両方持つ敵を「親子の敵」と呼ぶが、軍勢を持つ敵（皇帝）も同じ並びで描く。
* `js/rules/enemyStock.js` の `stockAfterBattle` の「城が落ちた攻防は `enemyBlock` がない（剣が当たる前に終わる）」: 先制の攻防と、兵器の一撃（`siegeFire`）で城が落ちた攻防では合わない。`battle.js` では先に `strikeEnemy` が `enemyBlock` を入れてから城が落ちる（先制では `lostBattle` に `strike.enemyBlockEvent` を渡す。兵器の一撃は `strikeEnemy` の後の `siegeFire` で落ちる）。

### 判断したこと・知っておくとよいこと
* **REQ に名前のないファイル**: 「ほかにもあれば同じ」に当たるのは `js/view/enemyView.js` の `applyFootPose` だけだった。
* **`cardBonusOf` の `export`**: 要件3の 7 の後は `upgradeBoosts.js` の中だけで使われる。`export` を外すことは REQ にないので行わない。
* **1つの ACT からだけ敵を外す手順**: 今の表では、ACT1 の★2 は巨人だけ、ACT3 の★3 はグリフォンだけなので、★ごとの最初の1体をその ACT で外すだけだと起動で Error になる（同じ★の敵をほかに入れれば Error にならない）。顔ぶれを変えたときに型の番号の `ZZ` を上げる決まりは `config.js` の先頭にあり、REQ にないのでここには書き足さない。
* **`BattleResult.minions`**: 兵器と、子か亡者の両方を持つ敵は今いないので、兵器の一撃で城が落ちた攻防の `minions` は、今の敵では 0 になる。

### 【関係する範囲】の挙げた所の外で読んだもの
* `js/rules/` の `enemyTurn.js`・`enemyBattle.js`・`debugIntents.js`・`behaviors/` の `soar.js`・`glare.js`・`multihead.js`・`lure.js`・`enemySiege.js`・`debugControls.js` の一部: 付け足しの持ち主と、'onAppear' の項目がいつ効くかの確かめ。
* `js/rules/` の `hand.js`・`buildEnemyPools.js`・`stageOrder.js`、`js/master/` の `enemies.js`・`constants.js`・`enemyPoolDraws.js` の一部: 空き枠の判定、顔ぶれから外したときの動き、`behavior` の列の確かめ。
* `js/view/` の `battleStageView.js`・`enemyFigures.js`・`siegePlaces.js`・`hordePlaces.js`・`lineupIntroLayout.js`、`js/anim/` の `figureDash.js`・`siegeShow.js`・`headShow.js` の一部: 境目の y・体の枠・縁の太さ・きっかけの時刻の確かめ。
* `assets/sprites/` の一部（中身が同じかを比べただけ）: 「写し」の説明が今の形と合うかの確かめ。

### 目視で確かめてほしい所
* 2章の要件5のテストプレイの4つ。特に始まりの場面の文字（タスク5で描く処理をまとめるため）。
* **テストプレイの結果**: 発注者が「OK」と答えた（4項目を依頼し、違う所の指摘はなかった）。
