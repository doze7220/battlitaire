# RES: 作業計画・作業レポート (Interrupt) : 開発資料を縮め、コメントの片付けの残りを直す
* 参照元REQ: `./_log/req/261217_2319_Interrupt_開発資料を縮めコメントの片付けの残りを直す.md`

## 1. 作業目的
* 開発資料 `PROJECT_ARCHITECTURE.md` の本文（`## 1. 層の地図` の行から終わり。今 4,769 字、上限 5,000 字）を、REQ 要件1の「縮めた後の本文」（4,310 字）に置き換え、上限までの余裕を作る。冒頭（記載方針と注記）は変えない。
* 今の形と合わない12か所のコメントを、今の形に合わせて直す（要件2の 1〜11 はコメントだけ。要件3の 12 は `export` の語を外すだけ）。
* 遊びの値・演出・見た目・画面の文字・音・乱数を呼ぶ順と回数・Error になる条件と文・保存データの形と `SAVE_VERSION` は、どれも変えない。

## 2. アーキテクチャ設計
### 要件1: 開発資料の本文を縮める（タスク3）
* 置き換える範囲: `PROJECT_ARCHITECTURE.md` の 14 行目 `## 1. 層の地図` から終わり（62 行目）まで。置き換える中身は REQ の 43〜91 行目（````markdown の囲みの中）を1字も変えずに写す。1〜13 行目（冒頭）は変えない。
* 計画の時点の照らし合わせの結果（食い違いなし。直す行なし）:
  * 今の本文と縮めた後の本文の差は、1章の `oz/`・`js/master/`・`tools/` の3行と、2章の `upgradeOffer.js`・`upgradeBoosts.js`・当たり判定／盤面の列の配置・`computeBattle`・ジョーカー・英雄の6行だけ。どの行も持ち主のファイルは同じで、例外（`js/view/` の「スプライト」、`js/anim/` の `campSlots.js`・`bodyPoints.js`・`figureScale.js`、`drawUnit`・`drawUnitFit`・`drawTroop`、魅了の `charmMarked`、`siegeShow.js`・`legionShow.js`・`headShow.js` の3つ）は1つも落ちていない。
  * `tools/check.mjs` との照らし: `IMPORT_MAP`（`oz` → `oz/index.js`・`assets/` → `assets/`）、`DEPENDENCIES`（`main.js`・`config.js`・`rules`・`master`・`scenes`・`looks`・`view/spriteView.js`（`assets/sprites/**`）・`view/troopBakes.js`（`oz`）・`view`・`anim`（3ファイルの例外）・`audio`・`ui`）、`FORBIDDEN_TOKENS`（`Math.random`→`playRng.js`、`Date`・`Engine.today`→`dateSeed.js`、`location`・`URLSearchParams`→`main.js`、`Storage`→`main.js` と `settingsStore.js`・`suspendStore.js`・`bestStore.js`・`heroStore.js`・`saveVersionStore.js`、`Sound`→`soundCues.js`・`bgmCues.js`、`CanvasCache`→`troopBakes.js`、`Engine.addButton`→使わない）は、縮めた後の本文と同じ中身。`Storage` の並びは縮めていない。
  * 字数（`oz/tools/checkDocs.mjs` の `checkArchitectureDoc` と同じ数え方。`## 1.` の行から終わりまでの各行のコードポイントの数の合計、改行は数えない）: 縮めた後の本文 4,310 字（1章 1,270・2章 2,550・3章 490）。今の本文 4,769 字（1章 1,417・2章 2,862・3章 490）。項目の最長は 174 字（上限 `maxItemChars` 300 字）。
* 本文から外した事実の置き場所（計画の時点で、どれも書いてあることを確かめた。書き足しは要らない）:
  * `oz/README.md` が資料の入口・`oz/tools/` が決まりの検査の部分と標準の決まり・3D の層: `PROJECT_CONSTITUTION.md` 3章（「前置き」「エンジンの内部を読むことの禁止」「決まりの検査」）。
  * マスターの表の決まり: 縮めた後の本文 2章の「マスターの表の行の読み方: `js/rules/masterRows.js`」の行と、`masterRows.js` の先頭。
  * `tools/check.mjs`・`checkIds.mjs`・`listStages.mjs`（と `makeSounds.mjs`）の役目: それぞれの先頭のコメント。
  * `defeatOfferKind`・`drawStarChoices`・`isOfferable`: `js/rules/upgradeOffer.js` の先頭（「敵を倒した後にどの表で出すか」「★で引く表（ACT バフ）。出せるかの判定 `isOfferable`」）と、各関数のドキュメントコメント。
  * 強化の合計で求める値の並びと関数: `js/rules/upgradeBoosts.js` の先頭（札の +◯ 〜 城が一度だけ倒れないの百分率・合わせた値 `upgradeTotalsOf`、頭打ち）と各関数（`castleBarrierOf`・`castleEndureOf`・`columnCountOf`・`heroSlotCountOf`・`jokerCountsOf`・`jokerCountOf` など）のドキュメントコメント。
  * 盤面の列の配置を今の列の数で引くこと: `js/scenes/BoardScene.js` の `boardLayout` のドキュメントコメント。
  * 城が一度だけ倒れないの残る HP: `js/rules/battle.js` の先頭（「判定と残る HP はここだけ」）。
  * ジョーカー: `piles.js` の先頭（札の id と枠）、`card.js` の先頭（ジョーカーの英雄の枠）と `heroSlotOf`、`joker.js` の先頭（決まった数字）、`jokerDeck.js` の先頭（後から足すときに入れる位置・2つ目の枠の札の出し入れ）。
  * 英雄: `heroes.js` の先頭（付け替えが重なったら `heroTopIndexOf` で上下を比べる）、`heroRoster.js` の先頭（枠ごとの英雄の並び・替えてよいか）。

### 要件2: 今の形と合わないコメントを直す（タスク1・タスク2）
計画の時点で、表の 1〜11 はどれも「今の形」のとおりで、直す理由も実際のソースと合っていた（すでに直っているもの・表と動きが違うものはなし）。直した後のコメントは次の文にする（`…` の所は今の文のまま）。

**ルール層（タスク1）**
1. `js/rules/Game.js` の `releaseColumn` のドキュメントコメント（1行目の段落の末尾）: 「（区切りの扱いは `computeRelease`）」→「（区切りを組み立てるのは `release.js` の `runsOf`。`computeRelease` などが使う）」。
   * 確かめた所: `release.js` の `runsOf`（区切りの扱いを決めるのはここだけ）を `computeRelease`・`columnCardTotals` が呼ぶ。
2. `js/rules/enemyStock.js` の `stockAfterBattle` のドキュメントコメント: 「城が落ちた攻防は `enemyBlock` がない（剣が当たる前に終わる）のでそのまま。」→「城が落ちた攻防でも、先に当たった剣の分の `enemyBlock`（英雄の先制・兵器の一撃で落ちた攻防）は引く。剣が当たる前に落ちた攻防は `enemyBlock` がないのでそのまま。」（同じ行の続き「体当たりのターンは防御 0 なので 0。」は残す）
   * 確かめた所: `battle.js` の `computeBattle` は、先制の道で城が落ちると `lostBattle` に `strike.enemyBlockEvent` を渡し、ふつうの道では剣が当たった後に兵器の一撃（`siegeFire`）で城が落ちうる。敵の攻撃で城が落ちるふつうの道は `enemyBlockEvent: null`。
3. `js/rules/upgrades.js` の `UpgradeState` のドキュメントコメント（「強化で変わる値（…）は、この状態から求める（…）。」の1行）→「強化で変わる値は、この状態から `upgrades.js` の `castleMaxHpBonus`・`turnGainsOf` と、`upgradeBoosts.js` の関数（並びは同じファイルの先頭）で求める。」
4. `js/rules/upgrades.js` の `clearUpgrades` の `@param` の説明の括弧: 「`decks`・`discard`・`jokerState`・`hand`・`columns` などは」→「`decks`・`discard`・`jokerState`・`hand`・`columns`・`endureUsed` などは」。型の中身（`{ config: Object, upgrades: UpgradeState, castle: … }`）は変えない。
   * 理由: 括弧が「効き方の `untake` が読む・書く所は `upgradeEffects.js` の `UpgradeTarget`」の書き方で、`UpgradeTarget` は `endureUsed` を持つので、その書き方に合わせる（REQ の「括弧の中の `UpgradeTarget` への参照で足りるなら、その書き方に合わせる」）。
5. `js/rules/enemyCamp.js` の `adjustRelease` の `@param heroes` の説明: 「（`releaseHeroes` の `troops`。なければ空）」→「（`heroes.js` の `releaseSlotHeroes` の答えの `troops`。`Game.js` の `releaseColumn` が渡す。なければ空）」。

**見え方・描き方・動き・シーン（タスク2）**
6. `js/anim/siegeShow.js` の `SiegeBody` の `@property rect` の説明: 「絵の矩形（なければ null）」→「体の枠（`js/view/siegePlaces.js` の `rect`。なければ null）」。
7. `js/view/enemyPortrait.js` の `BroodPortrait` の型の `@property young` の説明の末尾: 「手前から奥へ描く順」→「この順に描き、後の子が前の子の手前に重なる」。`BROOD_PORTRAIT` の値は変えない。
   * 確かめた所: `drawEnemyPortrait` は `BROOD_PORTRAIT.young` を前から順に `drawYoung` で描く。
8. `js/view/lineupIntroLayout.js` の `createLineupIntroLayout` のドキュメントコメント2行目: 「群れの敵の体の大きさ・並びを枠の内側の矩形に合わせ（`iconHorde`）、絵の敵・親子の敵（`drawEnemyPortrait` が矩形に収める）と見た目の大きさをそろえる。」→「群れだけの敵の体の大きさ・並びを枠の内側の矩形に合わせ（`iconHorde`）、`drawEnemyPortrait` が矩形に収める敵（絵を持つ敵）と見た目の大きさをそろえる。」
   * 確かめた所: `drawEnemyPortrait` は、絵と群れの両方を持つ敵（親子・軍勢）は `BROOD_PORTRAIT` で矩形に、群れだけの敵は `horde` の並びで、絵だけの敵は `drawUnitFit` で矩形に描く。
9. `js/view/spriteView.js` の `LOGO_TABLE` のドキュメントコメント: 「ゲームは px をそのまま（倍率 1）描く。」→「ゲームは `drawLogo` が受け取る倍率をかけて描く（1 で等倍）。」（呼ぶ所の倍率の値は書かない）
10. `js/view/resultText.js` の `resultModel` の `@param source.upgradeRows` の型: `Array<{ id: string, count: number, amount: number, value: number, limit: number, star: number|null }>` → `Array<{ id: string, count: number, amount: number, value: number, limit: number, star: number|null, oneShotUsed: boolean|null }>`（`js/rules/upgrades.js` の `UpgradeRow` と同じ形）。
11. `js/scenes/BattleShowScene.js` の `BattleShowOptions` の `@property layout` の説明: 「画面の配置（BoardScene と同じもの）」→「画面の配置（`BoardScene.js` の `boardLayout()` が返す、列の部分が今の列の数の配置。`BoardScene` の `this.layout` とは列の部分が違いうる）」。

### 要件3: export を外す（タスク1）
12. `js/rules/upgradeBoosts.js` の `export function cardBonusOf(config, state, card) {` → `function cardBonusOf(config, state, card) {`。ドキュメントコメントは残す。
   * 計画の時点の確かめ: `js/`・`tools/` で `cardBonusOf` の語が出るのは、`upgradeBoosts.js` の定義・`releaseBoostOf` の呼び出しとその `@returns` の説明、`upgrades.js` の `UpgradeState` の説明（要件2の 3 で消える）だけ。`import *` は `js/`・`tools/` に1つもない。
   * 要件2の 3 の後に、`cardBonusOf` を外のファイルの関数のように指すコメントは残らない（残るのは同じファイルの `releaseBoostOf` の `@returns` の説明だけ）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/rules/`（ルール層）、`./js/view/`（描き方・配置）、`./js/anim/`（動き）、`./js/scenes/`（シーン）、ルートの `PROJECT_ARCHITECTURE.md`（開発資料）
*   **関連する論理クラス**: `Game`（`releaseColumn`）、`BattleShowScene`（`BattleShowOptions`）、`BoardScene`（`boardLayout`）。ほかは関数と型（`stockAfterBattle`・`UpgradeState`・`clearUpgrades`・`adjustRelease`・`cardBonusOf`・`SiegeBody`・`BroodPortrait`・`createLineupIntroLayout`・`LOGO_TABLE`・`resultModel`）

### 参照する責務
*   開発資料1章: `js/rules/` はルール層（状態・操作・計算・設定）で import は中だけ。`js/view/` は描き方・画面の配置・当たり判定で、`js/rules/`・`js/anim/` は JSDoc の型の参照だけ。`js/anim/` は時間で進む見た目の動きで、import は中と `js/looks/` だけ（例外 `js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js`）、ほかは JSDoc の型の参照だけ。`js/scenes/` はシーンとその補助。
*   開発資料2章: 束の補正の式と札ごとの合計・内訳は `release.js`、ジョーカーの区切りは `release.js`。攻防の結果（城が一度だけ倒れないの判定と残る HP）は `battle.js` の `computeBattle`。強化の合計は `upgradeBoosts.js`。英雄の効き目は `heroes.js`。盤面の列の配置は `BoardScene.js` の `boardLayout`。敵の仕組みの呼び合わせは `enemyTurn.js`・`enemyBattle.js`・`enemyCamp.js` の表。
*   `js/rules/upgrades.js` の先頭: 取った強化の状態の生成・問い合わせ・取る・外す、上限・使い切り、「強化」タブの行、城の修理の量、取る前と後の値（ルール層。純粋な計算だけ）。種類ごとの分岐は `upgradeEffects.js` の表に任せる。
*   `js/rules/upgradeBoosts.js` の先頭: 取った強化から札の +◯ 〜 合わせた値（`upgradeTotalsOf`）を求める。種類ごとの分岐は効き方の表に任せ、表の口を引いて足し、頭打ちするだけ。
*   `js/view/enemyPortrait.js` の先頭: 敵1種の絵（群れの敵は体の絵を並べ、絵の敵はその絵、両方を持つ敵は親の絵と子の体）を矩形に描く。状態は変えず、ルール層・anim は import しない。
*   変更は、各ファイルの責務を変えないコメントの直しと `export` の語を外すことだけで、先頭の責務定義は触らない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   タスク3で、本文（`## 1. 層の地図` から終わり）を REQ 要件1の「縮めた後の本文」に置き換える（中身は REQ の囲みのとおり。計画の時点で直す行なし）。
*   タスク1・2で縮めた後の本文に影響が出たら、ここに追記する（計画の時点ではなし。タスク1・2は本文に出てくる持ち主・例外を変えない）。

## 3. タスクリスト
*   [x] タスク1: ルール層のコメントの直し（要件2の 1〜5）と `cardBonusOf` の `export` を外す（要件3の 12）
    *   **監査** : あり（ルール層。`export` を外す変更を含む。REQ 要件4の目安）
    *   **対象ファイル** :
        *   `./js/rules/Game.js` :更新（`releaseColumn` のドキュメントコメントだけ）
        *   `./js/rules/enemyStock.js` :更新（`stockAfterBattle` のドキュメントコメントだけ）
        *   `./js/rules/upgrades.js` :更新（`UpgradeState` と `clearUpgrades` のドキュメントコメントだけ）
        *   `./js/rules/enemyCamp.js` :更新（`adjustRelease` の `@param heroes` だけ）
        *   `./js/rules/upgradeBoosts.js` :更新（`cardBonusOf` の `export ` の語だけ）
    *   **作業内容** :
        *   作業の前に、2章「作業の前の基準」の値が今と同じことを確かめる（`node tools/listStages.mjs` の出力と `RULES` の JSON の sha256、`js/rules/saveVersion.js` の sha256）。違えば作業を止めて報告する。
        *   2章 要件2の 1〜5 の文のとおりに、ドキュメントコメント（JSDoc）だけを直す。行を足さず・消さず、今の行の中の文だけを置き換える。
        *   直す前に、`js/`・`tools/` を `cardBonusOf` の語と `import *` で探し、外から import する所がないことを確かめる。あれば外すのをやめて懸念事項に書く。なければ 2章 要件3の 12 のとおり `export ` の語だけを消す。
        *   確かめ: `git diff -U0 -- js/rules/Game.js js/rules/enemyStock.js js/rules/upgrades.js js/rules/enemyCamp.js js/rules/upgradeBoosts.js` の変わった行が、コメントの行（` * ` で始まる行）と、`export ` の語だけが消えた `cardBonusOf` の1行だけで、行の数・空行・字下げが変わっていないこと。
        *   確かめ: 変更した5ファイルそれぞれの `node --input-type=module --check < <ファイル>` と、`node tools/check.mjs` の `OK`。
        *   JSDoc の記載漏れがない（`cardBonusOf` のドキュメントコメントが残っている）ことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク1を記入し、タスク1を [x] にする。縮めた後の本文に影響が出たら『開発資料の更新予定』欄に追記する（資料本体は直さない）。
*   [x] タスク2: 見え方・描き方・動き・シーンのコメントの直し（要件2の 6〜11）
    *   **監査** : なし（コメントだけの直し。REQ 要件4の目安）
    *   **対象ファイル** :
        *   `./js/anim/siegeShow.js` :更新（`SiegeBody` の `rect` の説明だけ）
        *   `./js/view/enemyPortrait.js` :更新（`BroodPortrait` の `young` の説明だけ）
        *   `./js/view/lineupIntroLayout.js` :更新（`createLineupIntroLayout` のドキュメントコメントだけ）
        *   `./js/view/spriteView.js` :更新（`LOGO_TABLE` のドキュメントコメントだけ）
        *   `./js/view/resultText.js` :更新（`resultModel` の `@param source.upgradeRows` の型だけ）
        *   `./js/scenes/BattleShowScene.js` :更新（`BattleShowOptions` の `layout` の説明だけ）
    *   **作業内容** :
        *   2章 要件2の 6〜11 の文のとおりに、ドキュメントコメント（JSDoc）だけを直す。行を足さず・消さず、今の行の中の文だけを置き換える。`BROOD_PORTRAIT` の値・実行される行は変えない。
        *   確かめ: `git diff -U0 -- js/anim/siegeShow.js js/view/enemyPortrait.js js/view/lineupIntroLayout.js js/view/spriteView.js js/view/resultText.js js/scenes/BattleShowScene.js` の変わった行が、すべてコメントの行（` * ` で始まる行）で、行の数・空行・字下げが変わっていないこと。
        *   確かめ: 変更した6ファイルそれぞれの `node --input-type=module --check < <ファイル>` と、`node tools/check.mjs` の `OK`。
        *   JSDoc の記載漏れがないことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク2を記入し、タスク2を [x] にする。縮めた後の本文に影響が出たら『開発資料の更新予定』欄に追記する（資料本体は直さない）。
*   [x] タスク3: 開発資料の本文の置き換え（要件1。固定タスク）と最後の確かめ
    *   **監査** : あり（開発資料の本文の置き換え。責務の持ち主・例外・`tools/check.mjs` の表との一致を確かめる。REQ 要件4の目安）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :更新（14 行目 `## 1. 層の地図` から終わりまでだけ）
    *   **作業内容** :
        *   『開発資料の更新予定』欄に追記があれば、それも合わせる（なければ REQ の囲みのまま）。
        *   `PROJECT_ARCHITECTURE.md` の `## 1. 層の地図` の行から終わりまでを、REQ の 43〜91 行目（````markdown の囲みの中）と1字も違わない中身に置き換える。1〜13 行目は変えない。ファイルの改行の形（今のファイルと同じ）と、最後の行の後の改行の有無を今と同じにする。
        *   確かめ: `git diff -- PROJECT_ARCHITECTURE.md` で、変わった行が 2章 要件1に挙げた9行（1章3行・2章6行）だけであること。
        *   確かめ: 2章 要件1の「本文から外した事実の置き場所」が今も書いてあること（各ファイルの先頭・該当の関数のドキュメントコメントを語で探す）。無いものがあれば作業を止めて報告する。
        *   字数を数え、結果を詳細作業内容に書く（全体 4,310 字・1章 1,270・2章 2,550・3章 490 になるはず。4,400 字を超えないこと）。数え方は次の1行（ルートで実行）:
            `node --input-type=module -e "import {readFileSync} from 'node:fs'; const l=readFileSync('PROJECT_ARCHITECTURE.md','utf8').replace(/^﻿/,'').split(/\r\n|\r|\n/); const s=l.findIndex(x=>/^## 1\./.test(x)); let t=0,c={},h=''; for(const x of l.slice(s)){if(x.startsWith('## '))h=x; const n=[...x].length; t+=n; c[h]=(c[h]||0)+n;} console.log(t, JSON.stringify(c))"`
        *   最後の確かめ（結果を詳細作業内容に書く）:
            *   `node tools/check.mjs`・`node tools/checkIds.mjs`・`node tools/listStages.mjs --check` が `OK`。
            *   `node tools/listStages.mjs | sha256sum` と `node --input-type=module -e "import('./js/rules/config.js').then(m=>console.log(JSON.stringify(m.RULES)))" | sha256sum` が、2章「作業の前の基準」と同じ。
            *   `sha256sum js/rules/saveVersion.js` が基準と同じ（`js/rules/saveVersion.js` が変わっていない）。
        *   JSDoc の記載漏れがないこと（タスク1・2で直したファイル）を見直す。
        *   本RESの「4. 詳細作業内容」のタスク3を記入し、タスク3を [x] にする。発注者のテストプレイ（2章「発注者のテストプレイ」）を懸念事項に挙げる。

### 作業の前の基準（計画の時点で、作業の前のリポジトリで取った値）
*   `node tools/listStages.mjs | sha256sum`: `3d67691985acfc1d2d9d7f4011108d21eae3c0a606a82dc9a0c78347208a8b66`（134 行）
*   `node --input-type=module -e "import('./js/rules/config.js').then(m=>console.log(JSON.stringify(m.RULES)))" | sha256sum`: `85e10bb53ae945fa467fd13b55191b0593dc70c1929df922bbc2596938a05b02`
*   `sha256sum js/rules/saveVersion.js`: `47c039c1117a3be1e14305d8dfd4264a75a35b3a82c323e16c44b254e74ee9e0`
*   `node tools/check.mjs`: `check: OK（339 ファイル）`。`node tools/checkIds.mjs`・`node tools/listStages.mjs --check`: `OK`。

### 発注者のテストプレイ（動き・見た目が今までと同じことの確かめ）
1. ゲームが始まり、始まりの場面のロゴ・敵のアイコン（猪の親子・皇帝を DEBUG で出してよい）が今までと同じに見える。
2. 1ステージ遊び、敵を倒した後の3択が出て選べ、「強化」タブに取った強化が出る。
3. 城が落ちるまで遊び、結果の画面が出る。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: ルール層のコメントの直し（要件2の 1〜5）と `cardBonusOf` の `export` を外す（要件3の 12）
*   **作業内容** :
    *   作業前の基準（listStages・RULES・saveVersion.js の sha256）は RES 記載と一致。
    *   `cardBonusOf` は `js/`・`tools/` で外から import されておらず `import *` もなし。`export ` の語だけを消し、JSDoc は残した。
    *   要件2の 1〜5 のとおり、Game.js・enemyStock.js・upgrades.js（2か所）・enemyCamp.js のコメントだけを置き換えた（行の増減なし）。
    *   確かめ: `git diff -U0` の変更行はコメント行と `cardBonusOf` の1行のみ。5ファイルの構文チェック OK、`node tools/check.mjs` は OK（339 ファイル）。

### タスク2: 見え方・描き方・動き・シーンのコメントの直し（要件2の 6〜11）
*   **作業内容** :
    *   要件2の 6〜11 のとおり、siegeShow.js・enemyPortrait.js・lineupIntroLayout.js・spriteView.js（`LOGO_TABLE` の1行のみ。428 行目の別の「倍率 1」は対象外で未変更）・resultText.js・BattleShowScene.js のコメントだけを置き換えた（各1行、行の増減なし）。
    *   確かめ: 変更行はすべて ` * ` で始まるコメント行のみ（6ファイル各1行）。6ファイルの構文チェック OK、`node tools/check.mjs` は OK（339 ファイル）。

### タスク3: 開発資料の本文の置き換え（要件1。固定タスク）と最後の確かめ
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` の `## 1. 層の地図`（14 行目）から終わりまでを、REQ の囲みの中（43〜91 行目）の中身に置き換えた。1〜13 行目は未変更、改行は CRLF のまま、最後の行の後の改行あり（今までと同じ）。更新予定欄に追記はなく、REQ の囲みのまま。
    *   確かめ: `git diff` の変わった行は 9 行（削除 9・追加 9）で、1章3行・2章6行。
    *   確かめ: 外した事実の置き場所（`upgradeOffer.js`・`upgradeBoosts.js`・`BoardScene.js`・`battle.js`・`piles.js`・`card.js`・`joker.js`・`jokerDeck.js`・`heroes.js`・`heroRoster.js` の先頭・該当関数のコメント）を語で探し、どれも書いてあった（無いものなし）。
    *   字数: 全体 4,310 字（1章 1,270・2章 2,550・3章 490）。4,400 字以下。
    *   最後の確かめ: `node tools/check.mjs` は OK（339 ファイル）、`checkIds.mjs`・`listStages.mjs --check` は OK。listStages の sha256・RULES の sha256・`js/rules/saveVersion.js` の sha256 は基準と一致。
    *   タスク1・2で直したファイルの JSDoc の記載漏れはなし（コメントの文の置き換えと `export` の語を外すだけで、`cardBonusOf` のコメントは残っている）。

## 5. 懸念事項・要確認ポイント
* 計画の時点で【関係する範囲】の挙げた所の外に読んだ所（理由）:
  * `js/rules/release.js` の `runsOf`・`computeRelease`・`columnCardTotals` のドキュメントコメントと呼び出し（要件2の 1 の「区切りを組み立てるのは `runsOf`」を確かめるため）。
  * `js/rules/battle.js` の `computeBattle` の `lostBattle` の2つの呼び出し・兵器の一撃の所・`lostBattle`・出来事の並びの説明（要件2の 2 を確かめるため）。
  * `js/rules/upgradeEffects.js` の `UpgradeTarget` の型と、城が一度だけ倒れないの効き方の `untake`・`oneShotUsed`（要件2の 4 を確かめるため）。
  * `js/rules/heroes.js` の `releaseHeroes`・`releaseSlotHeroes` の説明と `@returns`、`js/rules/Game.js` の `appeared` の所（要件2の 5）。
  * `js/view/siegePlaces.js` の `rect` の型と作る所、`js/anim/siegeShow.js` の `createSiegeBody`（要件2の 6）。
  * `js/view/enemyPortrait.js` の `drawEnemyPortrait` の分岐（要件2の 7・8）。
  * `js/view/spriteView.js` の `drawLogo` と、`drawLogo` を呼ぶ所の語での検索（`bannerView.js`・`howToArt.js`・`lineupIntroView.js`）（要件2の 9）。
  * `js/view/upgradeText.js` の `UpgradeRowLike`（`oneShotUsed` を読む所。要件2の 10）。
  * `js/scenes/BoardScene.js` の `boardLayout` とその `new BattleShowScene` の所、`js/view/layout.js` の `forColumns` の説明（要件2の 11 と、要件1の外した事実の置き場所）。
  * `js/rules/upgradeOffer.js`・`upgradeBoosts.js`・`heroRoster.js`・`card.js` の export の並びと一部のドキュメントコメント（要件1の外した事実の置き場所）。`tools/check.mjs` の全体（要件1の `DEPENDENCIES`・`FORBIDDEN_TOKENS`・`IMPORT_MAP` との照らし）、`tools/makeSounds.mjs` の先頭（本文の「役目は各ファイルの先頭」の確かめ）、`oz/tools/checkDocs.mjs` の `checkArchitectureDoc`（字数の数え方。REQ が許す所）。
* 要件2の 4 は、型の中身に `endureUsed: boolean` を足すのではなく、説明の括弧の `UpgradeTarget` の項目の並びに `endureUsed` を足す形にした（括弧が「`untake` が読む・書く所は `UpgradeTarget`」の書き方で、`UpgradeTarget` が `endureUsed` を持つため）。型の中身に足す形がよければ、タスク1の前に指示がほしい。
* 要件1の `upgradeOffer.js` の先頭は、`isOfferable` は名前で、敵を倒した後の表の種類（`defeatOfferKind`）と★の抽選（`drawStarChoices`）は名前でなく中身（「敵を倒した後にどの表で出すか」「★で引く表（ACT バフ）」）で書いてある。関数の名前は各関数のドキュメントコメントで引けるので、書いてあると見なし、書き足さない。
* 表にない古いコメントは、計画の時点では見つけていない（直さない決まりなので、タスクの中で見つけたらここに書く）。
* 発注者のテストプレイ（2章の3点: ロゴ・敵アイコンの見え方、1ステージと3択・「強化」タブ、城が落ちた後の結果画面）は、タスク3の後に発注者が行う。
