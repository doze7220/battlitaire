# RES: 作業計画・作業レポート (Interrupt) : 錬金術師の作り直し
* 参照元REQ: `./_log/req/261223_1318_Interrupt_錬金術師の作り直し.md`

## 1. 作業目的
錬金術師を、控えに置く型（`hand`・`convert`）から、束に混ぜて放つ型（`mix`）に変える。束から出るものがすべて金貨になり（区切りごとの上乗せ 0・20・40%）、本人も金貨（5・10・15）を生む。あわせて、金貨のゲージの赤い丸が 11 個以上のときの見せ方を「丸1つ＋×N」に直す。

## 2. アーキテクチャ設計
※ 名前はこの計画で決めた。効き目 `transmute`、本人の金貨の結果の項目 `mint`、表の値の名前 `mint_amount`、設定の項目 `mintAmounts`。

### 要件1・2: 効き方と作り方（ルール層）
*   **`HeroMint`（新しい型。`heroes.js`）**: `{ heroId: string, gauge: string, amount: number }`。英雄本人がゲージへ足す量。兵ではないので `troop`・`heroTroops`・`elites`・`heroPowersByGauge` に入れない。上乗せ・束の補正・強化はかからない。
*   **`HeroEffectResult` に `[mint]`（`HeroMint|null`。省略は `null`）を足す**: 持つのは新しい効き目の行だけにし、今ある行（`berserk` を含む）は書き換えない。`troop` とは一緒に返さない（玉が兵の玉になり、量を見せる玉がなくなるため）ことをコメントに書く。
*   **`HERO_EFFECTS.transmute`（口 `mix`）**: `reshape` は `berserk` と同じ形（`gauge: spec.unit`・`percent: levelValueOf(spec.bonusPercents, …)`）、`mint` は `{ heroId, gauge: spec.unit, amount: levelValueOf(spec.mintAmounts, …) }`、`gauge: spec.unit`、ほかは `null`。束の計算は `reshapeRelease` のまま（`release.js` は変えない）。
*   **`releaseHeroes`**: `minted = toEnemy ? null : result.mint ?? null`。`dropReshape` では捨てない。玉を出す条件と、出た回数を数える条件の両方に `minted` を足す。玉（`effects` の項目）には、`minted` があるときだけ `mint: minted.amount` を付ける（ないときはキーごと付けない。ほかの英雄の結果を今と全く同じに保つため）。戻り値に `mint: HeroMint|null` を足す（早い `return` にも）。
*   **`releaseSlotHeroes`**: 戻り値に `mintGains: Object<string, number>`（ゲージ → 足す量。なければ `{}`）を足す。枠ごとの `mint` をゲージごとに足し合わせる（どちらも捨てない）。付け替えで負けた枠は、今の `dropReshape` の引き直しで `mint` だけが残る。
*   **`releaseEffectsOf`・`releaseSequenceOf`**: 処理は変えない（写しが `mint` をそのまま運び、`gauge` は `muscle` になる）。
*   **`Game.releaseColumn`**: `if (!toEnemy)` の中の `camp.gains` を足すループの次に、`appeared.mintGains` を同じ形で `this.gauges` へ足すループを1つ足すだけ。石像の補正（`adjustRelease`）は通さない。結果の `gains` には入れない。

### 要件3: 表
*   `buildHeroes.js`: `HERO_VALUE_DEFS` の `bonus_percent` の次に `['mint_amount', ['mintAmounts'], 'levels']`、`HERO_EFFECT_NEEDS` の `berserk` の次に `transmute: ['unit', 'bonus_percent', 'mint_amount']`。
*   表の行は、効き目・演出がそろった後（タスク3）に切り替える。それまでは使う英雄のいない効き目が増えるだけで、ゲームの動きは変わらない。

### 要件4: 放つ演出（結果の `effects[].mint` を読むだけ）
*   `orbTrack.js`: `OrbSegment`・`FormulaLook` に `mint: number|null`（効き目の玉の `p.effect.mint ?? null`。区切り・英雄の玉は `null`）。式を飛ばす条件を「効き目の玉で `elitePercent` も `mint` も `null`」にする。`amount` は 0 のまま。
*   `releaseShow.js` の `add`: 効き目の玉で `seg.mint` が `null` でなければ、`this.addArrival(seg.gauge, seg.mint, seg.target, seg.arriveAt)` を呼び、戻り値で `end` を延ばす。金貨のゲージなので `coinCountMs` の数え上げになる。表示値は今の `view` が「ルール層の値 − まだ数えていない分」で求めるので、着く前に増えず、数え終わるとルール層の値とちょうど同じになる。
*   `battleText.js`: `mintFormulaText(amount)` → `金貨 +5`。`orbView.js` の `formulaTextOf` で、`mint` があればこれを返す。
*   `releaseLayout.js`・`charmShow.js`・`BoardScene.js` は変えない（飛ぶ先は `sequence` の `gauge` = `muscle` で金貨の棒になる。魅了では玉が出ない）。

### 要件5: 金貨のゲージの丸
*   `layout.js`: `TopGaugeLayout` に `coinBadgeCount: { x, y }`（まとめたときの数字の右端 x・中心 y）を足す。x は `coinBadge(0).x − COIN_BADGE_COUNT_GAP_X`（新しい定数 4）、y は `coinBadge(0)` の中心。
*   `topGaugeView.js` の `drawCoinGauge`: 定数 `COIN_BADGE_MAX = 10`・`COIN_BADGE_COUNT_FONT = 'bold 16px sans-serif'` を足す。`count <= COIN_BADGE_MAX` なら今のまま、超えたら `coinBadge(0)` の丸1つと `×${count}` を `drawOutlinedText`（右寄せ・`COIN_BASE_COLOR`・`COIN_LABEL_STROKE_WIDTH`。「GOLD」と同じ縁取り）で描く。丸1つを描く部分は内部の関数に分けて両方で使う。
*   置き場所の計算（幅 720）: 丸の行は y 46〜58、右端の丸は x 298〜310。数字は右端 x 294・中心 y 52 で、縁取り込みでおよそ y 44〜60。金貨の棒（下端 42）・兵の人数の枠（上端 64）・「GOLD」（右端 66）・TURN の区画（左端 318）のどれとも重ならない。3桁でも左端はおよそ x 255。

### 要件6〜8
*   `heroText.js` の `alchemist` の2行を REQ のとおりに替える。
*   `releaseConvert.js` は先頭のコメントに1文を足すだけ（責務の JSDoc は3行以内に収める）。`convert` の効き目・`convert_*`・`converted`・`convertedLook` は残す。
*   `SAVE_VERSION` は変えない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/rules/`（ルール層）、`./js/master/`（表）、`./js/anim/`（放つ演出）、`./js/view/`（描き方・文字・配置）
*   **関連する論理クラス**: `heroes.js`（`HERO_EFFECTS`・`releaseHeroes`・`releaseSlotHeroes`）、`Game`（`releaseColumn`）、`ReleaseShow`、`orbTrack.js` の `OrbSegment`・`FormulaLook`、`TopGaugeLayout`

### 参照する責務
*   `js/rules/`: ルール層。import は中だけ（`config.js` だけ `js/master/` も）。Canvas・画面・`Math.random` に触れない。
*   `js/master/`: 値の表。何も import しない。遊びの釣り合いの値はここだけに書く。
*   `js/anim/`: 時間で進む見た目の動き。ルール層の結果を読むだけで、量を数え直さない。描画しない。`js/view/` は型の参照だけ（例外を除く）。
*   `js/view/`: 描き方・配置。状態を変えない。`js/rules/`・`js/anim/` は型の参照だけ。
*   `js/rules/heroes.js`: 英雄の効き目の量と、枠ごとの合わせ方を求めるのはここだけ。英雄の識別子で分岐しない。乱数を呼ばない。
*   `js/rules/release.js`: 束の兵の付け替えと上乗せは `reshapeRelease` の1か所（変えない）。
*   `js/rules/buildHeroes.js`: 値の名前と設定の置き場の対応・効き目ごとに要る値・レベルの上限の決め方はここだけ。
*   `js/rules/Game.js`: 計算はほかのファイルに任せ、返った値を状態に入れる。
*   `js/rules/planningResults.js`: 段取りの操作の結果の型だけを持つ。
*   `js/anim/orbTrack.js`: 玉の記録と時刻の式。`js/anim/releaseShow.js`: 放つ演出全体の管理とゲージの表示値。
*   `js/view/battleText.js`: 戦闘の画面の文字。`js/view/orbView.js`: 玉と式の描画。
*   `js/view/topGaugeView.js`: 最上部のゲージの描画。`js/view/layout.js`: 盤面の配置。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（本人の金貨の量は「英雄: 効き目…の判定・量」の持ち主 `heroes.js` に含まれ、層の地図・責務の持ち主・ソースの引き方は変わらない）。このため、開発資料へ反映する固定タスクは置かない。タスクの実行中に影響が見つかったら、資料は直さずこの欄に追記し、最終報告で知らせる。

## 3. タスクリスト
※ どのタスクも、REQ の【今回やらないこと】と `_doc/`・`oz/` に触れない。確かめ用のスクリプトはリポジトリの外（スクラッチ）に置き、残さない。変更前との比較には、コミット `c590b73` の `js/`・`tools/` を `git archive` でリポジトリの外に取り出して使う（`git checkout` は使わない）。

*   [x] タスク1: 新しい効き目 `transmute` と本人の金貨（ルール層）
    *   **監査** : あり（ルール層の新しい計算・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/rules/heroes.js` : 更新
        *   `./js/rules/buildHeroes.js` : 更新
        *   `./js/rules/config.js` : 更新（コメントだけ）
        *   `./js/rules/Game.js` : 更新（`releaseColumn` だけ）
        *   `./js/rules/planningResults.js` : 更新（型の説明だけ）
    *   **作業内容** :
        *   `heroes.js`: 「要件1・2」のとおり `HeroMint` の型、`HeroEffectResult` の `[mint]`、`HeroEffectRelease` の `[mint]`（足す量。あるときだけ）、`HERO_EFFECTS` の `transmute`、`releaseHeroes`・`releaseSlotHeroes` を足す・直す。関数と `HERO_EFFECTS` の JSDoc（魅了で捨てるもの・負けた枠に残るもの・足し合わせ・戻り値）と、`releaseSlotHeroes` の「負けた枠の英雄は玉も出ず、出た回数も数えない」の文を、`mint` が残る場合に合わせて直す。先頭の責務定義は3行のまま、放った札から出る効き目に「本人が足す金貨」を加える。
        *   `heroes.js` の JSDoc で、同じ名前 `mint` の形の違いを書き分ける: `HeroEffectResult.mint` と `releaseHeroes` の戻り値の `mint` はオブジェクト（`HeroMint`。足す先のゲージと量）、`HeroEffectRelease.mint`（玉の `effects[].mint`）は数（足す量だけ。足す先は玉の `gauge`）。
        *   `buildHeroes.js`: `HERO_VALUE_DEFS`・`HERO_EFFECT_NEEDS` に1行ずつ。
        *   `config.js`: `HeroSpec` の `effect`（`'transmute'` の説明）・`unit`・`bonusPercents` の説明を直し、`[mintAmounts]` を足す。先頭の「足すときに書き足す所（英雄の種類）」の、`HeroEffectResult` の結果の並びと効き目の玉の行に `mint` を足す。
        *   `Game.js`: `releaseColumn` に `appeared.mintGains` を足すループを1つと、JSDoc の順の説明に本人の金貨（石像の補正・`gains`・精鋭・陣地の英雄に入らず、魅了では出ない）を足す。
        *   `planningResults.js`: `ReleaseResult` の `gains`（本人の金貨を含まない。`effects` の `mint` から数える）と `effects`（`mint`）の説明を直す。
        *   確かめ: 構文チェック、`node tools/check.mjs`、`node tools/checkIds.mjs`、`node tools/listHeroes.mjs` が変更前と全く同じ。錬金術師がいない放つ（狂戦士・聖騎士・将軍・強化術師・聖女・英雄なし。乱数の種を固定）で、結果の JSON・ゲージ・乱数を呼んだ回数が変更前と同じ。
        *   確かめ（足した `transmute`・`mint` の道）: 表は変えず、錬金術師の行を `mix`・`transmute`（値は要件1の表のとおり）に差し替えた設定をスクラッチで組み立てて `Game` に渡し（`options.config`。`js/rules/Game.js:126`・`130`）、例の束で金貨のゲージの増え方が 28・36・45、札1枚だけの列で 5・10・15、狂戦士・聖騎士と同じ束の上下の両方（束の行き先は上の札で決まり、本人の金貨はどちらでも入る）、魅了（金貨が増えず、錬金術師の玉が出ない）を見る。
        *   変更した所の JSDoc の漏れを確かめ、本RESの詳細作業内容を書く。
*   [x] タスク2: 放つ演出（「金貨 +N」の文字と数え上げ）
    *   **監査** : あり（ファイルをまたぐ変更・ゲージの表示値に関わる）
    *   **対象ファイル** :
        *   `./js/anim/orbTrack.js` : 更新
        *   `./js/anim/releaseShow.js` : 更新
        *   `./js/view/battleText.js` : 更新
        *   `./js/view/orbView.js` : 更新
    *   **作業内容** :
        *   「要件4」のとおりに直す。`createReleaseOrbs`・`ReleaseShow.add`・`drawReleaseOrbs`・`formulaTextOf` の JSDoc（引数の型の `effects` に `mint?: number`、`formulas` に `mint?: number|null` を含む）と、「効き目の玉は兵を着かせない」「式は `elitePercent` があるときだけ」の文、`orbView.js` の先頭の責務定義を合わせて直す。
        *   `battleText.js` の先頭の責務定義の列挙に、英雄本人の金貨の文字（「金貨 +5」）を加える（3行のまま）。
        *   確かめ: 構文チェック、`node tools/check.mjs`。手で作った結果（`effects` に `mint: 5`・`gauge: 'muscle'`）を `ReleaseShow` に渡し、時計を細かく進めて、着く前は増えない・着いてから減らずに増える・終わりにルール層の値と同じになることを Node で見る。`mint` のない効き目の玉（狂戦士・聖女・復讐者・将軍・強化術師）の `view` の出力が変更前と同じ（式の `mint: null` が増えることを除く）。
        *   変更した所の JSDoc の漏れを確かめ、本RESの詳細作業内容を書く。
*   [x] タスク3: 表の切り替えと説明の文、REQ の「Node で確かめること」
    *   **監査** : あり（表の値だけだが、ここで錬金術師の働きが切り替わり、全体の確かめを行う）
    *   **対象ファイル** :
        *   `./js/master/heroes.js` : 更新（`alchemist` の行だけ）
        *   `./js/master/heroSkills.js` : 更新（`alchemist` の行だけ）
        *   `./js/view/heroText.js` : 更新（`alchemist` の行だけ）
        *   `./js/rules/releaseConvert.js` : 更新（先頭のコメントに1文だけ）
    *   **作業内容** :
        *   `heroes.js`: `type: 'mix'`・`effect: 'transmute'`・`memo: '錬金術師: 混ぜて放った束から出る兵をすべて金貨にし、区切りごとの量に上乗せする。本人も金貨を生む'`。`star`・`after`・行の位置は変えない。
        *   `heroSkills.js`: `alchemist_convert_*` の5行を消し、次の7行を足す。
            *   `alchemist_unit`（`level: null`・`unit`・`'muscle'`・memo `錬金術師: 束の兵を付け替え、本人の金貨も足すゲージ（muscle＝力こぶ）`）
            *   `alchemist_bonus_percent_1`〜`_3`（`bonus_percent`・0・20・40・memo `錬金術師: 区切りごとの量への上乗せの割合（百分率）（Lv N）`）
            *   `alchemist_mint_amount_1`〜`_3`（`mint_amount`・5・10・15・memo `錬金術師: 本人が生む金貨の量（ポイント）（Lv N）`）
        *   `heroText.js`: 1行目「混ぜた束がすべて金貨になる。本人も金貨を生む。」、2行目「レベルが上がると、どちらの金貨も多くなる。」。
        *   `releaseConvert.js`: 「今の英雄の表に使う英雄はいない（控えで行き先を変える英雄を足すときに使う）」の趣旨を1文。
        *   REQ の「Node で確かめること」をすべて行い、結果の数を詳細作業内容に書く（例の束 28・36・45、札1枚 5・10・15、狂戦士・聖騎士と上下の両方、魅了、石像、錬金術師のいない放つの前後の比較、控えに札がある途中のゲームの読み直し、`listHeroes.mjs` の差分が錬金術師だけ）。あわせて、例の束の本物の結果を `ReleaseShow` に渡し、金貨の表示値が終わりにゲージの値と同じになることを見る。
        *   `SAVE_VERSION` を上げないと崩れることが見つかったら、上げずに止まって報告する。
        *   変更した所のコメントの漏れを確かめ、本RESの詳細作業内容を書く。
*   [x] タスク4: 金貨のゲージの丸をまとめる
    *   **監査** : あり（配置の型と描き方の2ファイルにまたがる）
    *   **対象ファイル** :
        *   `./js/view/layout.js` : 更新（`TopGaugeLayout` の型・`createTopGaugeLayout`・定数1つだけ）
        *   `./js/view/topGaugeView.js` : 更新（`drawCoinGauge` と定数・内部の関数だけ）
    *   **作業内容** :
        *   「要件5」のとおりに直す。ブロックの描き方と 10 個以下の見え方は変えない。`drawCoinGauge` の JSDoc（バッジの決まり）を直し、新しい定数・関数・型の項目に JSDoc を付ける。
        *   確かめ: 構文チェック、`node tools/check.mjs`。描画の呼び出しを記録する偽の `ctx` で、金貨 50・54 は丸 10 個で数字なし、55 は丸1つと「×11」、82 は「×16」、500 は「×100」になり、0〜54 の呼び出しの並びが変更前と同じことを見る。
        *   変更した所の JSDoc の漏れを確かめ、本RESの詳細作業内容を書く。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 新しい効き目 `transmute` と本人の金貨（ルール層）
*   **作業内容** :
    *   `heroes.js`: 型 `HeroMint`、`HeroEffectResult` の `[mint]`（オブジェクト）、`HeroEffectRelease` の `[mint]`（数）、`HERO_EFFECTS.transmute`（口 `mix`）を足した。`releaseHeroes` は魅了で `mint` を捨て、`dropReshape` では残す（玉を出し回数を数える条件に含める）。戻り値に `mint`（早い `return` にも）。`releaseSlotHeroes` は戻り値に `mintGains`（ゲージごとの足し合わせ）。先頭の責務定義と関係する JSDoc を直した。
    *   `buildHeroes.js`: `mint_amount`（`mintAmounts`）と `HERO_EFFECT_NEEDS.transmute`。`config.js`: `HeroSpec` と「足すときに書き足す所」（コメントだけ。`unit` の説明に `'muscle'`＝金貨も足した）。
    *   `Game.js`: `releaseColumn` に `appeared.mintGains` を足すループと JSDoc。`planningResults.js`: `gains`・`effects` の説明。
    *   確かめ: 変更した .js の構文チェック、`node tools/check.mjs`、`node tools/checkIds.mjs` は合格。`node tools/listHeroes.mjs` の出力は変更前（`c590b73`）と全く同じ。
    *   錬金術師がいない放つ（狂戦士・聖騎士・将軍・強化術師・聖女・英雄の札なし × Lv × 乱数の種 100 × 魅了の有無、3600 件）で、結果の JSON・ゲージ・乱数を呼んだ回数・英雄・精鋭・陣地の英雄・守りが変更前と同じ。
    *   スクラッチで `buildHeroes` に錬金術師の行を差し替えた表を渡して `Game` を動かした。例の束の金貨の増え方 28・36・45（`gains.muscle` は 23・26・30）、1枚だけの列 5・10・15、同じ札2枚は1回分。狂戦士・聖騎士が上なら束は剣・盾で金貨 +5、錬金術師が上なら束は金貨（相手は回数を数えない）。`heroTroops` は空、精鋭の数は 0 のまま。魅了は金貨が増えず、玉（`effects`）が出ず、回数も数えない。

### タスク2: 放つ演出（「金貨 +N」の文字と数え上げ）
*   **作業内容** :
    *   `orbTrack.js`: `OrbSegment`・`FormulaLook` に `mint`（効き目の玉は `effect.mint ?? null`、区切り・英雄の玉は `null`）。式を飛ばすのは、効き目の玉で `elitePercent` も `mint` も `null` のときだけ。`amount` は 0 のまま。
    *   `releaseShow.js`: `add` で、`mint` のある効き目の玉は `addArrival(seg.gauge, seg.mint, seg.target, seg.arriveAt)` を呼んで `end` を延ばす。
    *   `battleText.js`: `mintFormulaText(amount)`（「金貨 +N」）を足した。`orbView.js`: `formulaTextOf` が `mint` を見る。関係する JSDoc と先頭の責務定義を直した。
    *   確かめ: 変更した4ファイルの構文チェック、`node tools/check.mjs` は合格。
    *   手で作った結果（`mint` 5、15、5 と 10 の2つ）を `ReleaseShow` に渡して時計を 1ms ずつ進め、金貨の表示値が着く前は増えず、着いた後は減らずに増え、終わりにルール層の値と同じになることを Node で見た（陣地の兵は使わないので差し替えた）。
    *   `mint` のない玉（区切り・英雄・効き目の玉の 城へ飛ぶ／束に効く／金貨の棒へ飛ぶ形を手で作った結果）の `view` の出力は、式の `mint: null` が増えるほかは変更前（`c590b73`）と同じ。`drawReleaseOrbs` を偽の `ctx` で動かし、「金貨 +5」「精鋭 50%」「英雄 5」「18 +2 = 20」が出ることを見た。

### タスク3: 表の切り替えと説明の文、REQ の「Node で確かめること」
*   **作業内容** :
    *   `js/master/heroes.js`: `alchemist` の行を `mix`・`transmute` にし、`memo` を直した。`js/master/heroSkills.js`: `alchemist_convert_*` の5行を消し、`unit`（`muscle`）・`bonus_percent_1`〜`_3`（0・20・40）・`mint_amount_1`〜`_3`（5・10・15）の7行を足した。`js/view/heroText.js`: `alchemist` の2行を替えた。`js/rules/releaseConvert.js`: 先頭のコメントに1文を足した（3行）。
    *   変更した4ファイルの構文チェック、`node tools/check.mjs`、`node tools/checkIds.mjs` は合格。
    *   `node tools/listHeroes.mjs` の変更前（`c590b73`）との違いは錬金術師の行だけ（`convert_percent` 100・125・150 が、`bonus_percent` 0・20・40 と `mint_amount` 5・10・15 になった。★3・上限 3 は同じ）。
    *   例の束（強化なし）の金貨のゲージの増え方は Lv1〜3 で 28・36・45（`gains.muscle` は 23・26・30、本人は 5・10・15）。剣・盾・修理は 0、`heroTroops` は空、`elites` は全部 0。
    *   錬金術師の札1枚だけの列は 5・10・15（回数は1つ数える）。
    *   狂戦士と同じ束（例の束に2人）: 狂戦士が上なら剣 23・26・30 と金貨 5・10・15、錬金術師が上なら剣 0 と金貨 28・36・45（狂戦士は回数を数えない）。聖騎士でも盾で同じ。
    *   魅了（`toEnemy`）: 金貨は増えず、玉（`effects`）も回数もなし。束は剣 13・盾 4・修理 6 のまま敵につく。
    *   石像（剣・盾・修理の消える数 50）がある間: 金貨 28・36・45 のまま、`vanished` は `null`。対照の錬金術師のいない同じ束は剣 13・盾 4・修理 6 が全部消えた。
    *   錬金術師のいない放つ（狂戦士・聖騎士・将軍・強化術師・聖女・見習い勇者 × Lv × 乱数の種 60 × 魅了の有無 × 英雄の札の有無、5280 件）で、結果の JSON・ゲージ・乱数を呼んだ回数・英雄・精鋭・陣地の英雄・守り・敵が変更前と同じ。
    *   控えに錬金術師の札がある途中のゲーム（変更前のコードと変更後のコードの両方で保存の形にしたもの、Lv1〜3）は、型の番号 `01.09.05` のまま読み直せて、列に置いて放つと金貨が 5・10・15 増える。`SAVE_VERSION` は変えていない。
    *   本物の結果（例の束と札1枚、Lv1〜3）を `ReleaseShow` に渡して時計を 1ms ずつ進めると、金貨の表示値は減らずに増え、終わりにゲージの値（28・36・45、5・10・15）と同じになる。
    *   確かめのスクリプトはリポジトリの外（スクラッチ）に置いた。

### タスク4: 金貨のゲージの丸をまとめる
*   **作業内容** :
    *   `layout.js`: 定数 `COIN_BADGE_COUNT_GAP_X`（4）と、`TopGaugeLayout` の項目 `coinBadgeCount`（`coinBadge(0)` の左端から 4 左・丸の中心 y）を足した。
    *   `topGaugeView.js`: 定数 `COIN_BADGE_MAX`（10）・`COIN_BADGE_COUNT_FONT`、丸1つを描く内部の関数 `drawCoinBadge` を足した。`drawCoinGauge` はバッジの数が 10 以下なら今のとおり並べ、超えたら根元の丸1つと「×N」を描く。関係する JSDoc を直した。
    *   確かめ: 変更した2ファイルの構文チェック、`node tools/check.mjs` は合格。
    *   呼び出しを記録する偽の `ctx` で `drawTopGauges` を動かした（`per` = 5、画面の幅 720）。金貨 50・54 は丸 10 個で数字なし、55 は丸1つと「×11」、82 は「×16」、500 は「×100」（数字の右端 x 294・中心 y 52）。金貨 0〜54 の呼び出しの並びは変更前（`c590b73`）と全く同じ。

## 5. 懸念事項・要確認ポイント
* 【今の作り】と実コードの矛盾は見つからなかった。計画の時点ではコードを動かして確かめておらず、読んで確かめただけである（`node tools/check.mjs`・`node tools/checkIds.mjs` が今は合格することだけ実行した）。
* 【関係する範囲】の外で読んだもの: `js/anim/gaugeCount.js`（金貨の表示値が着いた後に跳ばないかを見るため）、`js/view/boardView.js`・`js/view/battleShowView.js` の一部（金貨の表示値の渡し方と、段取り・攻防で同じ `drawTopGauges` を使うことを見るため）、`tools/listHeroes.mjs`・`tools/checkIds.mjs`（新しい値の名前がそのまま出るかを見るため）。どれも変更は要らない。
* `mint` は新しい効き目の行だけが持ち、ほかの行には `mint: null` を書かない（REQ の「`berserk` は変えない」に合わせた）。`HeroEffectResult` のほかの項目は全部の行が `null` を書いているので、書き方はそろわない。
* `mint` は `troop` と同時に返さない前提（`HeroEffectResult` の JSDoc に書いた）。両方返す効き目を足すと、金貨はゲージに足されるが玉が兵の玉になり、量が結果の `effects` に出ない。
* `mintGains` は石像の補正（`adjustRelease`）を通さずに足す。金貨以外のゲージに本人の量を足す英雄を作るときは、石像・精鋭・記録の扱いを決め直す必要がある。
* （タスク1）石像がある間に放つ確かめは、タスク1では実行していない（タスク3の REQ の確かめで確かめ済み）。
* テストプレイで見てほしい所: まとめた数字「×N」の大きさと位置、錬金術師の玉の「金貨 +N」が区切りの式と重ならないか、説明の文がはみ出さないか。
* （タスク2）表の切り替え（タスク3）までは `mint` を持つ玉が出ないので、ブラウザでの目視はタスク3の後になる。「金貨 +N」の文字の位置（ほかの式との重なり）と、金貨の数字が玉の着いた後に数え上がることの目視を推奨する。
* （タスク3）コンストラクタや型を変えず表の行だけで切り替えたので、ブラウザでは未確認である。テストプレイで、玉が金貨の棒へ飛ぶこと、「金貨 +5」の位置、説明の2行がはみ出さないことを見てほしい。
* （タスク3）効き目 `convert`・`releaseConvert.js` は今の表では使われないので、今回の確かめでは通っていない。後で控えの英雄を足すときは、改めて確かめる。
* （タスク2）`ReleaseShow.add` は効き目の玉の `gauge` をそのまま数え上げの先にする。`mint` の足す先を自軍の兵のゲージにする英雄を作ると、`addArrival` が陣地に兵を着かせるので、そのときは分け方を決め直す。
* （タスク4）ブラウザでは未確認である。金貨が 55 以上（`per` = 5 のとき）の「×N」の大きさ・位置と、丸との並びの目視を推奨する。バッジをまとめる境は `topGaugeView.js` の `COIN_BADGE_MAX`、数字の位置は `layout.js` の `coinBadgeCount` で決めている。
