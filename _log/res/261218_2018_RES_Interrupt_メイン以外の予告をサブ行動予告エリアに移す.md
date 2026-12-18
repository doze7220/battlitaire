# RES: 作業計画・作業レポート (Interrupt) : メイン以外の予告をサブ行動予告エリアに移す（右上の予告の札の1段目を攻撃と防御の札だけにし、その下に名前の付いた枠「サブ行動予告エリア」を決めて、札の下の文字と、攻撃と防御以外の札を右詰めで並べる）
* 参照元REQ: `./_log/req/261218_2018_Interrupt_メイン以外の予告をサブ行動予告エリアに移す.md`

## 1. 作業目的
右上の敵の予告の札の並べ方を、次の2段に分ける。
* 1段目（メイン予告）: 攻撃と防御の札だけ。2段目へ折り返さない（広い札は今と同じく左へはみ出してよい）。
* 2段目（サブ行動予告エリア）: 1段目の下に、画面に決まった名前の付いた枠を置き、札の下に出ていた文字3種（巨人の数え下ろし・ヒュドラの「全回復まで」・攻城兵器の「発動まで」）と、攻撃と防御以外の札3種（列の印・石像の消える数・攻城兵器）を、右詰めで1段に並べる。

これで巨人の「攻撃まで あとN」が画面の右端で切れなくなり、予告の下端（`BattleLayout.intentBottom`）がサブ行動予告エリアの下端（初期値 y 150。今より 56px 上）になる。札の下に文字を置く出し方と、1段目から2段目へ折り返す決まりは片付ける。遊びの値・演出の時間・音・保存・セーブデータの型の番号は変えない。

## 2. アーキテクチャ設計
### 要件1: 1段目をメイン予告にする（札の定義の形）
* 敵の見え方の札の定義 `EnemyLook.intent` の形を `{ cards: [...] }` から `{ main: [...], sub: [...] }` に変える。
  * `main`: 1段目（メイン予告）に右から並べる札。各札は左からの部分の名前の並び（今の `cards` の1枚と同じ形）。
  * `sub`: サブ行動予告エリアに右から並べる札（同じ形）。
  * どの札がメイン予告かは、この定義のどちらに書いたかだけで決まる。`intentCardsOf` は敵の種類の識別子・子を持つ敵かで分岐しない（識別子は `ENEMY_LOOKS` を引くためだけに使う。今と同じ）。
* 25種の定義（各 `js/looks/enemies/<敵>.js` の `intent`）:
  * 子・亡者を持たない敵（下の3種以外の22種）: `main` は今の1枚目（例 `[['attack', 'defense']]`。グリフォン `['attack', 'strikeOrder', 'defense']`・ヒュドラ `['attack', 'bites', 'omen', 'regen', 'defense']`・セイレーン `['attack', 'omen', 'defense']`・盗賊団 `['attack', 'theft', 'defense']`・皇帝 `['attack', 'defense', 'rally']` は今の並びのまま）、`sub` は `[['mark'], ['siege']]`。
  * スライム・ネクロマンサー: `main` は `[['attack', 'minions'], ['defense']]`（右から攻撃の札・防御の札。今と同じ）、`sub` は `[['mark'], ['siege']]`。
  * バジリスク: `main` は `[['attack', 'omen', 'defense']]`、`sub` は `[['vanish'], ['mark'], ['siege']]`。
* 札の中身（どの部分をどの札に入れるか）は変えない（溜めの「+量」・（AP −N）・添え文字・子の数・「全回復の準備」の文字は1段目の札の中のまま）。

### 要件2: サブ行動予告エリアの置き場所（名前の付いた値と、求める所）
* 値の置き場所は `js/looks/intentLooks.js` の `INTENT_LOOKS.subArea`（予告の札の敵ごとでない値の表。今の段と段の間 `badge.rowGapY`・札と札の間 `badge.cardGapX` と同じ表）。項目と初期値（すべて試遊で決め直す）:
  * `gapY: 6` … 1段目の札の下端とエリアの上端の間
  * `h: 40` … エリアの高さ
  * `w: 278` … エリアの幅
  * `rightInset: 0` … エリアの右端の余白（予告の枠の右端 `intentPanel.right` から内側へ）
  * `itemGapX: 6` … エリアの中の物と物の間
* `js/view/layout.js` の `createBattleLayout` だけが、この値から画面の座標を求め、`intentPanel.sub`（新しい型 `IntentSubAreaLayout`: `x`・`y`・`w`・`h`・`itemGap`）として持たせる。
  * `x = intentPanel.right − subArea.rightInset − subArea.w`（初期値 700 − 0 − 278 = 422）
  * `y = intentPanel.top + BOX_H + subArea.gapY`（64 + 40 + 6 = 110）
  * `w = subArea.w`（278）、`h = subArea.h`（40）、`itemGap = subArea.itemGapX`（6）
  * 描く側（`intentView.js`）は `panel.sub` を読むだけで、`INTENT_LOOKS.subArea` を読まない・数え直さない（エリアの右端は `sub.x + sub.w`）。
* 予告の下端 `intentBottom = intentPanel.sub.y + intentPanel.sub.h`（初期値 y 150）。求めるのは今と同じく `createBattleLayout` の1か所だけ。攻城兵器の HP ゲージ（`createTopGaugeLayout` に `intentBottom + SIEGE_GAUGE_GAP_Y` を渡す）と「魅了！」の文字（`beguileView.js` が `intentBottom + intentGapY` を読む）は、この値を読んだまま上がる（位置の合わせ直しはしない）。
* 重ならないことの確かめ（画面 720×1280。初期値）:
  | 表示 | x | y | エリア（x 422〜700・y 110〜150）と |
  |---|---|---|---|
  | 兵の数の札（`troopCounter.box`） | 20〜298 | 64〜104 | x も y も離れている。重ならない |
  | 1段目の予告の札 | 右端 700 から左へ | 64〜104 | y が 6px 離れている（104 < 110）。広い札が左へはみ出しても y が違うので重ならない |
  | TURN の押せる範囲（`turnHit`） | 300〜420 | 0〜88 | x も y も離れている |
  | 攻城兵器の HP ゲージ（後） | 410〜580（文字の右端 700） | 158〜168 | 150 < 158。重ならない |
* 前と後の y:
  | 値 | 前 | 後 |
  |---|---|---|
  | 予告の下端 `intentBottom` | 206（2段目の札の下の文字の板の下端: 64 + 74 + 42 + 26） | 150（サブ行動予告エリアの下端: 110 + 40） |
  | 攻城兵器の HP ゲージの上端（`intentBottom + 8`） | 214 | 158 |
  | 「魅了！」の文字の中心の y の下限（`intentBottom + beguile.intentGapY 40`） | 246 | 190 |

### 要件3・4: サブ行動予告エリアに出すものと並べ方
* 組み立て（`js/view/intentCards.js` の `intentCardsOf`）の戻り値を、札の列 `IntentCard[]` から `IntentRows`（`{ main: IntentCard[], sub: IntentSubItem[] }`）に変える。描かず文字の幅も測らない（今と同じ）。
  * `IntentCard` は `{ groups }` だけにする（`notes` を消す）。
  * `IntentNote` は `{ text, now }`（`align` を消す。`now` が真なら「このターン発動」の色）。
  * `IntentSubItem` は `{ type: 'card', card: IntentCard } | { type: 'note', note: IntentNote }`（サブ行動予告エリアに右から並べる物1つ）。
  * 部分の組み立ての結果 `IntentPartResult.note` は残す（その部分の札に付く文字。説明を「サブ行動予告エリアに出す文字」に直す）。
* `intentCardsOf` の並べ方（右から）:
  1. `look.intent.main` の札を定義の順に組み立てて `main` にする（出ない部分は抜け、部分が1つも出ない札は並べない。今と同じ）。
  2. `main` の札に付く文字（部分の `note`。今は `regen` の「全回復まで あとN」）を定義の順に、続けて数え下ろし（`countdown` が null でなく `main` が空でないとき。「攻撃まで あとN」「攻撃！」）を、`sub` の先頭から `{ type: 'note' }` で入れる。
  3. `look.intent.sub` の札を定義の順に組み立て、出た札ごとに `{ type: 'card' }` を入れ、その札に付く文字（`siege` の「発動まで あとN」「このターン発動」）をそのすぐ後（画面ではすぐ左）に `{ type: 'note' }` で入れる。
  * 札を1枚組み立てる処理（今の `for (const names of look.intent.cards)` の中身）は、`main`・`sub` で共用する内部の関数（例 `buildCard(names, source)` → `{ card: IntentCard|null, notes: IntentNote[] }`）に分ける。
* 描き方（`js/view/intentView.js`）:
  * `drawIntentRows(ctx, panel, rows)`: 1段目とエリアを描く。
    * 1段目: `rows.main` の1枚目の右端を `panel.right`、上端を `panel.top` に置き、2枚目からはその左へ `panel.cardGap` をあけて並べる。折り返さない（`panel.left` での段送りを消す）。広い札は左へはみ出してよい。
    * エリア: `rows.sub` の1つ目の右端を `panel.sub.x + panel.sub.w` にそろえ、2つ目からはその左へ `panel.sub.itemGap` をあけて並べる。1段だけで折り返さない。入りきらなければ左へはみ出してよい（縮めない）。`rows.sub` が空なら何も描かない。
    * エリアの札は今の札の見た目のまま（高さ `panel.h`）、上端は `panel.sub.y + (panel.sub.h − panel.h) / 2`（初期値 110）。文字の板は今の見た目のまま（板の塗り `HUD_BOX_LOOKS.fill`・角の丸み `HUD_BOX_LOOKS.radius`・`HUD_BOX_LOOKS.font`・最大の幅 `panel.noteMaxW`・左右の余白 `panel.notePadX`・高さ `panel.noteH`・`now` の色 `INTENT_LOOKS.text.nowColor`）で、上端は `panel.sub.y + (panel.sub.h − panel.noteH) / 2`（初期値 117。下端 143）。板の幅は `min(文字の幅, noteMaxW) + notePadX × 2`（今と同じ式）。
  * `drawCard` から札の下の文字を描く所を消す（札の枠・中身だけを描く）。文字の板は新しい内部の関数（例 `measureNote`・`drawNotePlate`）で測って描く。
  * `drawEnemyIntent` の引数は変えない（`boardView.js`・`battleShowView.js` は直さない）。
* 各敵の、1段目に出る札とエリアに出る物（出うるものすべて）:
  | 敵（識別子） | 1段目（メイン予告）に出る札 | サブ行動予告エリアに出る物（右から） |
  |---|---|---|
  | ゴブリンの軍勢（goblins） | 攻撃・防御の札 | なし |
  | オーガの軍勢（ogres） | 攻撃・防御の札 | なし |
  | 狼の群れ（wolf） | 攻撃・防御の札（溜めの行動も） | 数え下ろし（`buildup` の溜めのターン数が 2 以上のときだけ。今の値 `wolf_charge_turns` = 1 では出ない） |
  | 猪の親子（boar） | 攻撃・防御の札 | なし |
  | 骸骨の軍勢（skeletons） | 攻撃・防御の札 | なし |
  | スライム（slime） | 子の数の付いた攻撃の札・防御の札（右から） | なし |
  | 帝国兵（imperialSoldiers） | 攻撃・防御の札 | なし |
  | 魔族の兵（demonSoldiers） | 攻撃・防御の札 | なし |
  | 盗賊団（thieves） | 攻撃・（AP −N）・防御の札 | なし |
  | 巨人（giant） | 攻撃（振りかぶり）・防御の札 | 「攻撃まで あとN」または「攻撃！」 |
  | 毒キノコ（mushroom） | 攻撃・防御の札 | 列の印の札（混乱。混乱のターン） |
  | ネクロマンサー（necromancer） | 亡者の数の付いた攻撃の札・防御の札（右から） | なし |
  | ゴーレム（golem） | 攻撃・防御（溜めの「+量」）の札 | なし |
  | 帝国軍（imperials） | 攻撃・防御の札 | 攻城兵器の札、そのすぐ左に「発動まで あとN」または「このターン発動」（兵器が見えている間） |
  | サラマンダー（salamander） | 攻撃・防御の札 | なし |
  | グリフォン（griffon） | 攻撃・当たる順・防御の札 | なし |
  | バジリスク（basilisk） | 攻撃・添え文字・防御の札 | 石像の消える数の札（石像がある間） |
  | ヒュドラ（hydra） | 攻撃／首ごとの噛む先・添え文字・「全回復の準備」・防御の札 | 「全回復まで あとN」（全回復の準備のターン） |
  | セイレーン（siren） | 攻撃・添え文字・防御の札 | 列の印の札（♫。歌い出すターン） |
  | ゴブリンキング（goblinKing） | 攻撃・防御の札 | なし |
  | エルダーリッチ（elderLich） | 攻撃・防御の札 | なし |
  | 皇帝（emperor） | 攻撃・防御・攻めてくる人数の札 | なし |
  | ドラゴン（dragon） | 攻撃・防御の札 | なし |
  | 黒騎士（blackKnight） | 攻撃・防御の札 | なし |
  | 魔王（demonLord） | 攻撃・防御の札 | なし |
  * 「なし」の敵も定義の `sub` には `['mark']`・`['siege']` があるが、今の行動・見え方では出ない（出ない部分は場所を取らない）。どの敵がどれを出すかの見立ては REQ の「今の作り」と、`js/rules/behaviors/` の `countdown`・`js/rules/enemyActions.js` の `mark` を作る所・`js/looks/enemies/` の `siege` を見て確かめた（5章）。
* エリアの中の物の画面の x の範囲（見積もり。`bold 20px sans-serif` で全角 約20・数字 約11.1・半角スペース 約5.6・「−」約11.7 として。札の幅 = 左右の余白 6×2 + 群れの間 10 + 物の幅 + 物の間 4。板の幅 = 文字の幅 + 6×2。実の幅はテストプレイで見る）:
  | 敵 | 物（右から） | x の範囲 | エリアの左端 x 422 より左に出るか |
  |---|---|---|---|
  | 巨人 | 「攻撃まで あとN」（板 約149） | 約551〜700 | 出ない |
  | 巨人 | 「攻撃！」（板 約72） | 約628〜700 | 出ない |
  | ヒュドラ | 「全回復まで あとN」（板 約169） | 約531〜700 | 出ない |
  | 帝国軍（威力2桁） | 兵器の札（約62）／「発動まで あとN」（板 約149） | 約638〜700／約483〜632 | 出ない |
  | 帝国軍（威力2桁） | 兵器の札（約62）／「このターン発動」（板 約152） | 約638〜700／約480〜632 | 出ない |
  | 帝国軍（威力3桁） | 兵器の札（約73）／「発動まで あとN」・「このターン発動」 | 約627〜700／約472〜621・約469〜621 | 出ない |
  | 毒キノコ | 印の札「混乱」（約80） | 約620〜700 | 出ない |
  | セイレーン | 印の札「♫」（約60。♫ の幅は字体による） | 約640〜700 | 出ない |
  | バジリスク | 石像の札 1種（約63）／2種（約125）／3種（約187） | 約637〜700／約575〜700／約513〜700 | 出ない |
  | スライム・ネクロマンサー | なし（エリアは描かない） | — | — |
  * どの場合も右端は x 700（エリアの右端）にそろう。今の敵では入りきらない組み合わせはない。
  * 1段目: 今2段目を使っていたのはバジリスクの石像の札だけで、それはエリアに移る。2枚を1段目に並べるスライム・ネクロマンサーは、攻撃の札（約121〜132）+ 6 + 防御の札（約62）で約200 と見積もり、左端 約500 で予告の枠の幅（278）に収まる。1枚で広い札（ヒュドラの一斉攻撃など）は今と同じく左へはみ出してよい（直さない）。

### 要件5: 使われなくなるものを片付ける
* 消すもの:
  * `intentView.js`: `drawIntentRows` の段送り（`row`・`countInRow`・`panel.left` との比べ・`panel.rowStep`）、`drawCard` の札の下の文字の描き方（`card.notes`・`note.align`・`panel.noteDy`）。
  * `intentCards.js`: `IntentNote.align`、`IntentCard.notes`、`cards[0].notes.push(...)`。
  * `layout.js`: `IntentPanelLayout` の `left`・`noteDy`・`rowStep` と、`createBattleLayout` の同じ項目・前の `intentBottom` の式とコメント。`TROOP_COUNTER_W` の説明の「右上の敵の予告の枠の並べてよい左端（intentPanel.left）もこの値から求める」。
  * `intentLooks.js`: `badge.rowGapY`（エリアの `subArea.gapY` に替わる）、`countdown.gapY`。
* 残す値と説明の直し: `badge.sideGapX`（札の中の側と側の間）・`badge.cardGapX`（1段目の札と札の間）、`countdown.maxW`・`plateH`・`platePadX`（サブ行動予告エリアに出す文字の板。項目名 `countdown` は変えない）、`text.nowColor`（「このターン発動」の文字の色）、`IntentPanelLayout` の `noteH`・`notePadX`・`noteMaxW`（エリアの文字の板）。
* 遊び方の画面の `js/view/howToArt.js` の `gapAboveHead` は残す（触らない）。ゲームの画面に敵の頭の上の位置を求めるコードはない。

### 要件6: ソースのコメントを今の形に直す
* 責務定義・JSDoc を「1段目はメイン予告、2段目はサブ行動予告エリア」に直し、「札の下の文字」「2段目の札の下の文字の板の下端」と読める言葉を残さない。対象: `intentView.js`・`intentCards.js`（先頭の「足すときに書き足す所」の `regen` の行を含む）・`intentLooks.js`・`enemyLooks.js`（`IntentPartName` の `siege`・`regen`、`IntentLook`）・`layout.js`（`IntentPanelLayout`・`IntentSubAreaLayout`・`intentBottom`・`siegeBar`・`TROOP_COUNTER_W`）・`beguileView.js`（`drawBeguileCall`）・`battleStageLooks.js`（`beguile` の `intentGapY`）・`config.js`（先頭の「足すときに書き足す所（敵の種類）」の `intent` の行と、各仕組みの段の「予告の札は見え方の `intent.cards` に部分 X」の行（`rally`・`strikeOrder`・`vanish`・`theft`・`bites`・`regen` の5か所）。`rally`・`strikeOrder`・`theft`・`bites`・`regen` は `intent.main`、`vanish` は `intent.sub` と書き分ける）・`battleText.js`（`REGEN_COUNT_PREFIX`・`SIEGE_LABELS`・`siegeFuseText`・`regenCountText` の「札の下」。REQ の挙げた項目の外。5章）。`_doc/` は直さない。
* 「左から並べる札」と書かれている所（`IntentLook.cards`・`intentCardsOf` の戻り値の説明）は、今の描き方（先頭が右端）に合わせて「右から」に直す。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/view/`（予告の札の組み立て・描き方・画面の配置）、`./js/looks/`（予告の札の値・敵の見え方の札の定義）、`./js/rules/config.js`（先頭のコメントの「足すときに書き足す所（敵の種類）」の `intent` の行と、各仕組みの段の「予告の札は見え方の `intent.cards` に部分 X」の行だけ。`rally`・`strikeOrder`・`theft`・`bites`・`regen` は `intent.main`、`vanish` は `intent.sub`）
*   **関連する論理クラス**:
    *   `intentCardsOf`（`js/view/intentCards.js`。型 `IntentRows`（新）・`IntentSubItem`（新）・`IntentCard`・`IntentNote`・`IntentPartResult`）
    *   `drawIntentRows`・`drawCard`・`drawEnemyIntent`（`js/view/intentView.js`）
    *   `createBattleLayout`（`js/view/layout.js`。型 `IntentPanelLayout`・`IntentSubAreaLayout`（新）・`BattleLayout.intentBottom`）
    *   `INTENT_LOOKS`（`js/looks/intentLooks.js`。`subArea`（新）・`badge`・`countdown`）
    *   `IntentLook`（`js/looks/enemyLooks.js`。`main`・`sub`）と `js/looks/enemies/` の25ファイルの `intent`

### 参照する責務
*   層の地図（`PROJECT_ARCHITECTURE.md` 1章）:
    *   `js/looks/`: 敵・城・自軍の兵の見え方と予告の札の値（表示の設定）。import は中だけ。import してよいのは `js/view/`・`js/anim/`（と `tools/`）。
    *   `js/view/`: 描き方・画面の配置・当たり判定。import は中と `js/looks/` だけ。`js/rules/`・`js/anim/` は JSDoc の型の参照だけ。
*   責務の持ち主（2章）: 戦闘の段の基準の線（y）と、城・絵の敵の置き場所: `js/view/layout.js` の `createBattleLayout`。
*   `js/view/intentCards.js`: 予告・敵の見え方の札の定義（`EnemyLook.intent`）・兵器の値・数え下ろし・石像の消える数・次のターンの行動回数から引かれる数・首ごとの噛む先から、並べる札の列を組み立てる。描かず文字の幅も測らない。状態は変えず、ルール層・anim は import しない。
*   `js/view/intentView.js`: 敵の予告の枠を右上の決まった場所に描く。置き場所と大きさは `layout.js` の `intentPanel`、枠の見た目は `js/looks/hudBoxLooks.js`、予告だけの値は `js/looks/intentLooks.js` から読み、札の列は `intentCards.js` が組み立てる。状態は変えず、ルール層・anim は実行時に import しない。
*   `js/view/layout.js`: 盤面とタイトル画面・遊び方の画面の画面配置を一手に持つ。見え方と予告の札の値は `js/looks/` から読む。ルール層は import せず、状態は変えない。
*   `js/looks/intentLooks.js`: 予告の札の、敵ごとでない見え方の値を凍結して持つ。何も import しない値の表だけで、組み立てる・描く関数は持たない。
*   `js/looks/hudBoxLooks.js`: 人数の表示・右上の敵の予告が共有する枠の見た目の値（塗り・角の丸み・フォントと色）。配置の値は `layout.js` が持つ（読むだけ。変えない）。
*   `js/looks/enemyLooks.js`: 敵の種類ごとの見え方の一覧 `ENEMY_LOOKS` と、その形の型。`js/looks/enemies/` のファイルだけを import する。
*   `js/looks/enemies/<敵>.js`: その敵1種の見え方の値（予告の札の並びを含む）を凍結して持つ。何も import しない。
*   `js/view/beguileView.js`: 魅了（小）の光の弾と「魅了！」の文字を描く（予告の下端を読むだけ。コメントだけ直す）。
*   `js/looks/battleStageLooks.js`: 戦闘の段の敵ごとでない見え方の値（`beguile` の説明だけ直す）。
*   `js/view/battleText.js`: 画面に出す文字に直す（コメントだけ直す）。
*   `js/rules/config.js`: ルールの調整値（先頭の「足すときに書き足す所（敵の種類）」の `intent` の行と、各仕組みの段の「予告の札は見え方の `intent.cards` に部分 X」の行だけ直す）。
*   憲法の決まり: `js/looks/` は値だけで何も import しない。`intentCards.js` は描かず文字の幅も測らない。敵の種類の識別子で分岐する if を書かない。描画の中で状態を変えない。`ctx` の設定は `save`／`restore` で囲む。すべての関数・型に JSDoc。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（フォルダ・import の向き・責務の持ち主は変わらない。予告の下端を `createBattleLayout` だけで求める決まりは、今と同じくソースのコメントに書く）。

## 3. タスクリスト
*   [x] タスク1: サブ行動予告エリアの値と置き場所を足し、予告の下端をエリアの下端にする
    *   **監査** : あり（置き場所の求め方と予告の下端の式を変える）
    *   **対象ファイル** :
        *   `./js/looks/intentLooks.js` :（更新）
        *   `./js/view/layout.js` :（更新）
    *   **作業内容** :
        *   `intentLooks.js`: `INTENT_LOOKS` に `subArea: Object.freeze({ gapY: 6, h: 40, w: 278, rightInset: 0, itemGapX: 6 })` を足す。型 `IntentLooks` に `subArea` の JSDoc（「サブ行動予告エリア（1段目の下の、札の下に出していた文字とメイン以外の札を右詰めで並べる枠）の位置と大きさ」、各項目の意味は 2章の要件2）を足し、先頭の責務定義にサブ行動予告エリアの位置と大きさを足す。`badge.rowGapY`・`countdown.gapY` はこのタスクでは消さない（`intentView.js` がまだ読むため。タスク3で消す）。
        *   `layout.js`: 型 `IntentSubAreaLayout`（`x`・`y`・`w`・`h`・`itemGap`。JSDoc に「サブ行動予告エリア」と書く）を足し、`IntentPanelLayout` に `sub`（`IntentSubAreaLayout`）を足す。`createBattleLayout` で 2章の要件2の式どおり `intentPanel.sub` を作り（`Object.freeze`）、`intentBottom` を `intentPanel.sub.y + intentPanel.sub.h` に変える。式の上のコメントを「予告の下端はサブ行動予告エリアの下端。予告の下に置く表示はこの値を読み、この式をほかで書かない」に直す。`BattleLayout.intentBottom` の JSDoc を「右上の敵の予告のサブ行動予告エリアの下端の y（`intentPanel.sub` の `y + h`。求めるのは `createBattleLayout` だけ）…」に、`TopGaugeLayout.siegeBar` の「右上の敵の予告の下」を「右上の敵の予告（サブ行動予告エリア）の下」に直す。
        *   途中の状態: このタスクの後、予告の下端は y 150 になり攻城兵器の HP ゲージ・「魅了！」の文字が上がるが、札の描き方はまだ前のまま（`left`・`noteDy`・`rowStep` を読む）。起動で Error にはならない（2段目を使うのはバジリスクの石像の札だけで、バジリスクは兵器も魅了も持たないので重なりも出ない）。
        *   変えた `.js` の構文チェックを通す。

*   [x] タスク2: 札の定義を `main`・`sub` に分け、組み立てと描き方をサブ行動予告エリアに合わせる
    *   **監査** : あり（札の組み立て・並べ方を変える。ファイルをまたぐ）
    *   **対象ファイル** :
        *   `./js/looks/enemyLooks.js` :（更新。型 `IntentLook`・`IntentPartName` の説明だけ）
        *   `./js/looks/enemies/` の25ファイル（`basilisk.js`・`blackKnight.js`・`boar.js`・`demonLord.js`・`demonSoldiers.js`・`dragon.js`・`elderLich.js`・`emperor.js`・`giant.js`・`goblinKing.js`・`goblins.js`・`golem.js`・`griffon.js`・`hydra.js`・`imperialSoldiers.js`・`imperials.js`・`mushroom.js`・`necromancer.js`・`ogres.js`・`salamander.js`・`siren.js`・`skeletons.js`・`slime.js`・`thieves.js`・`wolf.js`） :（更新。`intent` だけ）
        *   `./js/view/intentCards.js` :（更新）
        *   `./js/view/intentView.js` :（更新）
    *   **作業内容** :
        *   定義の形を変えるタスクと組み立て・描き方を変えるタスクを分けると起動で Error になるので、同じタスクで行う。
        *   `enemyLooks.js`: `IntentLook` を `{ main, sub }`（どちらも `ReadonlyArray<ReadonlyArray<IntentPartName>>`）にし、`main` は「1段目（メイン予告。攻撃と防御の札）に右から並べる札」、`sub` は「サブ行動予告エリアに右から並べる札」と書く（各札は左からの部分の名前の並び）。`IntentPartName` の説明の `siege`（「札の下の右端に「発動まで」の文字」→「サブ行動予告エリアで札のすぐ左に「発動まで」の文字」）・`regen`（「札の下に…」→「サブ行動予告エリアに「全回復まで あとN」」）を直す。
        *   25ファイル: `intent: Object.freeze({ cards: Object.freeze([...]) })` を `intent: Object.freeze({ main: Object.freeze([...]), sub: Object.freeze([...]) })` に書き換える（中の並びは 2章の要件1のとおり。札の中の部分の並びは変えない）。ほかの項目は触らない。
        *   `intentCards.js`: 2章の要件3・4のとおり、`IntentCard`（`groups` だけ）・`IntentNote`（`text`・`now`）・新しい型 `IntentSubItem`・`IntentRows` を JSDoc で定め、`intentCardsOf` の戻り値を `IntentRows` にする。札1枚の組み立てを内部の関数（JSDoc 付き）に分け、`look.intent.main`・`look.intent.sub` の両方に使う。`siege` の部分の `note` から `align` を消し、`regen` の `note` から `align` を消す。数え下ろしは `main` が空でないときに `main` の札に付く文字の後に入れる。敵の種類の識別子で分岐しない。`PART_BUILDERS` の `regen`・`siege`・`vanish`・`theft` の説明、`IntentPartResult` の `note` の説明、`intentCardsOf` の JSDoc（定義の読み方・並びの順・戻り値）、先頭の責務定義（「並べる札の列（中身の並び・札の下の文字）」→「1段目（メイン予告）の札の列と、サブ行動予告エリアに並べる物の列」）、先頭の「足すときに書き足す所」の `regen` の行（「`regen` の札の下の文字」→「`regen` のサブ行動予告エリアの文字」）を直す。
        *   `intentView.js`: 2章の要件3・4のとおり、`drawIntentRows(ctx, panel, rows)` を1段目（折り返さない）とサブ行動予告エリア（`panel.sub` の右端から右詰め・`panel.sub.itemGap`）を描く形にし、`drawCard` から文字の板を描く所を消し、文字の板を測る関数・描く関数を足す（JSDoc 付き。`ctx` の設定は `save`／`restore` で囲む）。エリアの札・板は `panel.sub` の高さの中で上下の真ん中に置く。`INTENT_LOOKS.subArea` は読まない（`panel.sub` だけを読む）。`panel.left`・`panel.rowStep`・`panel.noteDy` を読まなくなる。先頭の責務定義（「収まらない枠は次の段へ送り、枠・絵・文字と枠の下の文字を描く」→「1段目にメイン予告の札を右から並べ、その下のサブ行動予告エリアに札に付く文字とメイン以外の札を右詰めで並べて描く」）・`drawCard`・`drawIntentRows`・`drawEnemyIntent` の JSDoc を直す。
        *   変えた `.js` の構文チェックを通し、`node tools/checkIds.mjs` を走らせる（`ENEMY_LOOKS` が読み込めること）。

*   [x] タスク3: 使われなくなった値を片付ける
    *   **監査** : あり（`layout.js` の `createBattleLayout` が読んでいる `INTENT_LOOKS.badge.rowGapY`・`countdown.gapY` を `intentLooks.js` から消し、同時に `createBattleLayout` の `intentPanel` の項目と使わなくなる変数を消す。ファイルをまたぎ、置き場所を求めるコードを変える）
    *   **対象ファイル** :
        *   `./js/view/layout.js` :（更新）
        *   `./js/looks/intentLooks.js` :（更新）
    *   **作業内容** :
        *   `layout.js`: `IntentPanelLayout` の `left`・`noteDy`・`rowStep` の JSDoc と、`createBattleLayout` の `intentPanel` の同じ項目を消す。`noteH`・`notePadX`・`noteMaxW` の説明を「サブ行動予告エリアに出す文字の板の…」に、`cardGap` を「1段目の札と札の間」に、`right` を「1段目の1枚目の札の右端の x（予告の枠の右端。サブ行動予告エリアの右端の余白もここから内側へ取る）」に、`top` を「1段目の札の上端の y」に直す。`IntentPanelLayout` の型の説明に「1段目はメイン予告、その下の `sub` はサブ行動予告エリア」を書く。`TROOP_COUNTER_W` の説明から「右上の敵の予告の枠の並べてよい左端（intentPanel.left）もこの値から求める。」を消す。`intentLook`・`intentCountdown` の変数の使われ方に合わせて残す（使わなくなる変数があれば消す）。
        *   `intentLooks.js`: `badge.rowGapY` と `countdown.gapY` を値と JSDoc から消す。`badge` の説明（`sideGapX`: 札の中の攻撃の側と防御の側の間、`cardGapX`: 1段目の札と札の間）、`countdown` の説明（サブ行動予告エリアに出す文字の板（数え下ろし・「全回復まで」・「発動まで」）の最大の幅・板の高さ・左右の余白）、`text.nowColor`（「このターン発動」の文字の色）、先頭の責務定義（「段と段の間・枠の下の文字の板の大きさ」→「サブ行動予告エリアの位置と大きさ・その文字の板の大きさ」）を直す。
        *   git grep で、消した・変えた値を読む所が残っていないことを確かめ、結果を 4章に書く。例: `git grep -nE "rowStep|noteDy|rowGapY|countdown\.gapY|intentCountdown\.gapY|panel\.left|intentPanel\.left|\.notes\b|align: '(center|right)'" -- 'js/*.js' 'tools/*'`、`git grep -n "cards: Object.freeze" -- js/looks/enemies/`（どちらも予告の札に関わる行が0件であること。関係しない行が出たら理由を書く）。`intent\.cards` は `config.js` のコメントに残っていて直すのはタスク4なので、このタスクの式には入れない（0件の確かめはタスク5で行う）。
        *   変えた `.js` の構文チェックを通す。

*   [x] タスク4: 予告の下端・札の定義を読む所のコメントを今の形に直す
    *   **監査** : なし（コメントだけ）
    *   **対象ファイル** :
        *   `./js/view/beguileView.js` :（更新。`drawBeguileCall` の JSDoc だけ）
        *   `./js/looks/battleStageLooks.js` :（更新。`beguile` の JSDoc だけ）
        *   `./js/rules/config.js` :（更新。先頭の「足すときに書き足す所（敵の種類）」の `intent` の行と、各仕組みの段の「予告の札は見え方の `intent.cards` に部分 X」の行だけ）
        *   `./js/view/battleText.js` :（更新。`REGEN_COUNT_PREFIX`・`SIEGE_LABELS`・`siegeFuseText`・`regenCountText` のコメントだけ）
    *   **作業内容** :
        *   `beguileView.js`: 「予告の下端（`battleLayout.intentBottom`）」に「サブ行動予告エリアの下端」を添え、「予告の枠・札の下の文字の板に重ならないため」を「予告の枠・サブ行動予告エリアに重ならないため」に直す。
        *   `battleStageLooks.js`: `beguile` の `intentGapY` の「予告の下端（`BattleLayout.intentBottom`）」に「サブ行動予告エリアの下端」を添える。値は変えない。
        *   `config.js`: `intent` の行を、`{ main: [...], sub: [...] }`（`main` は1段目（メイン予告。攻撃と防御の札）、`sub` はサブ行動予告エリアに並べる札）、子を持たない敵は `{ main: [['attack', 'defense']], sub: [['mark'], ['siege']] }`、子・亡者を持つ敵は `{ main: [['attack', 'minions'], ['defense']], sub: [['mark'], ['siege']] }`（例は `goblins.js`・`slime.js`）に直す。各仕組みの段の「予告の札は見え方の `intent.cards` に部分 X」の5か所（皇帝の `rally`、グリフォンの `strikeOrder`、バジリスクの `vanish`、盗賊団の `theft`、ヒュドラの `bites`・`regen`）を、`rally`・`strikeOrder`・`theft`・`bites`・`regen` は `intent.main`、`vanish` は `intent.sub` に書き分けて直す。コードは触らない。
        *   `battleText.js`: 「札の下の「全回復まで あとN」」「札の下の「発動まで あと」」「予告の札の下に出す文字にする」を「予告のサブ行動予告エリアに出す…」に直す。コードは触らない。
        *   変えた `.js` の構文チェックを通す。

*   [x] タスク5: 通しの確かめと作業レポートの仕上げ
    *   **監査** : なし（確かめと記録だけ）
    *   **対象ファイル** :
        *   本RES `./_log/res/261218_2018_RES_Interrupt_メイン以外の予告をサブ行動予告エリアに移す.md` :（更新）
    *   **作業内容** :
        *   タスク1〜4で変えたファイルに、JSDoc の書き漏れ（新しい関数・型・値）がないことを確かめる。
        *   `git grep -n "札の下\|2段目の札" -- 'js/*.js'` で、予告に関わる古い言い回しが残っていないことを確かめる（`js/view/debugLayout.js` のデバッグのボタンの「2段目」は関係しない）。
        *   `git grep -n "intent\.cards" -- 'js/*.js' 'tools/*'` が0件であることを確かめる（タスク4で `config.js` のコメントを直した後）。
        *   `node tools/check.mjs` と `node tools/checkIds.mjs` が OK で終わること、変えた `.js` がすべて構文チェックを通ることを確かめる。
        *   2章の各敵の表・x の範囲・前と後の y を実のコードの値と見比べ、違いがあれば直して 4章に書く。開発資料の更新予定を見直す（影響がなければ「特になし」のまま。開発資料の反映のタスクは置かない）。
        *   4章の各タスクの詳細作業内容を仕上げる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: サブ行動予告エリアの値と置き場所を足し、予告の下端をエリアの下端にする
*   **作業内容** :
    *   `intentLooks.js`: `INTENT_LOOKS.subArea`（gapY 6・h 40・w 278・rightInset 0・itemGapX 6）と型・先頭の責務定義の JSDoc を足した（`badge.rowGapY`・`countdown.gapY` は残した）。
    *   `layout.js`: 型 `IntentSubAreaLayout` を足し、`IntentPanelLayout.sub` を足した。`createBattleLayout` で `intentPanel.sub`（x = right − rightInset − w、y = top(counterBox.y) + BOX_H + gapY、w・h・itemGap）を作り、`intentBottom = intentPanel.sub.y + intentPanel.sub.h` に変え、式のコメントと `BattleLayout.intentBottom`・`TopGaugeLayout.siegeBar` の JSDoc を直した。
    *   2変更ファイルの構文チェックは通った。

### タスク2: 札の定義を `main`・`sub` に分け、組み立てと描き方をサブ行動予告エリアに合わせる
*   **作業内容** :
    *   `enemyLooks.js`: `IntentLook` を `{ main, sub }` にし、`IntentPartName` の `siege`・`regen` の説明を直した。
    *   25ファイルの `intent` を `{ main, sub }` に書き換えた（`mark`・`siege`・`vanish` の札が `sub`、ほかは `main`。バジリスクの `sub` は `vanish`・`mark`・`siege`）。スライム・ネクロマンサーの定義の上のコメントも main/sub に合わせて直した。
    *   `intentCards.js`: `IntentCard`（`groups` だけ）・`IntentNote`（`text`・`now`）・`IntentSubItem`・`IntentRows` を定め、札1枚の組み立てを内部関数 `buildCard` に分け、`intentCardsOf` が `{ main, sub }` を返すようにした（`sub` は main の札の文字 → 数え下ろし → `look.intent.sub` の札と札に付く文字の順）。`align` を消し、責務・コメントを直した。
    *   `intentView.js`: `drawIntentRows(ctx, panel, rows)` を1段目（折り返さない）とサブ行動予告エリア（`panel.sub` の右端から右詰め・`itemGap`・上下の真ん中）に描く形にし、`drawCard` から文字の板を消して `measureNote`・`drawNotePlate` を足した。`INTENT_LOOKS.subArea` は読まず `panel.sub` だけを読む。
    *   変えた `.js`（27ファイル）の構文チェックと `node tools/checkIds.mjs`（OK）を通した。

### タスク3: 使われなくなった値を片付ける
*   **作業内容** :
    *   `layout.js`: `IntentPanelLayout` の `left`・`noteDy`・`rowStep` と、`createBattleLayout` の `intentPanel` の同じ項目を消した。`right`・`top`・`cardGap`・`noteH`・`notePadX`・`noteMaxW` の説明と型の説明（1段目はメイン予告、`sub` はサブ行動予告エリア）を直し、`TROOP_COUNTER_W` の説明から `intentPanel.left` の言及を消した。`intentLook`・`intentCountdown` は `sideGap`・`cardGap`・`noteH` などでまだ使うので残した。
    *   `intentLooks.js`: `badge.rowGapY`・`countdown.gapY` を値と JSDoc から消し、`badge`・`countdown`・`text.nowColor`・先頭の責務定義の説明を直した。
    *   git grep の確かめ: 1つ目の式は `js/anim/battleTimeline.js`・`js/anim/headShow.js` の `regrowStep`／`addRegrowStep`（`rowStep` を部分文字列に含むだけで無関係）と、`js/view/intentCards.js` 265・274行の `built.notes`（`buildCard` の戻り値の局所変数。`IntentCard.notes` ではない）だけで、予告の札に関わる残りは0件。2つ目（`cards: Object.freeze`）は0件。
    *   変えた2ファイルの構文チェックは通った。

### タスク4: 予告の下端・札の定義を読む所のコメントを今の形に直す
*   **作業内容** :
    *   `beguileView.js`: `drawBeguileCall` の JSDoc の予告の下端に「サブ行動予告エリアの下端」を添え、「予告の枠・サブ行動予告エリアに重ならないため」に直した。
    *   `battleStageLooks.js`: `beguile` の `intentGapY` の説明に「サブ行動予告エリアの下端」を添えた（値は変えない）。
    *   `config.js`: 先頭の `intent` の行を `{ main, sub }` の形と例に直し、各仕組みの段の5か所を `intent.main`（`rally`・`strikeOrder`・`theft`・`bites`・`regen`）・`intent.sub`（`vanish`）に書き分けた。コードは触らない。
    *   `battleText.js`: `REGEN_COUNT_PREFIX`・`SIEGE_LABELS`・`siegeFuseText`・`regenCountText` の「札の下」を「サブ行動予告エリア」に直した。コードは触らない。
    *   4ファイルの構文チェックは通った。`config.js` に `intent.cards` は残っていない。

### タスク5: 通しの確かめと作業レポートの仕上げ
*   **作業内容** :
    *   JSDoc: タスク1〜4で足した型（`IntentSubAreaLayout`・`IntentRows`・`IntentSubItem`）・`INTENT_LOOKS.subArea`・内部関数（`buildCard`・`measureNote`・`drawNotePlate`）にJSDocがあることを見た。書き漏れなし。
    *   `git grep -n "札の下\|2段目の札" -- 'js/*.js'` は3行: `intentLooks.js` 12行と `layout.js` 134行（どちらもタスク1で足した `subArea`・`sub` の説明の「札の下に出していた文字とメイン以外の札を右詰めで並べる枠」。移す前の出し方を指す説明）と、`intentLooks.js` 13行（「1段目の札の下端」で別の意味）。`debugLayout.js` は出なかった。12行・134行は、通しの監査の指摘で直した（下の「通しの監査の指摘による修正」）。
    *   `git grep -n "intent\.cards" -- 'js/*.js' 'tools/*'` は0件。
    *   `node tools/check.mjs`（OK・339ファイル）と `node tools/checkIds.mjs`（OK）が通った。変えた `.js`（`layout.js`・`intentLooks.js`・`enemyLooks.js`・`intentCards.js`・`intentView.js`・`beguileView.js`・`battleStageLooks.js`・`config.js`・`battleText.js`・`js/looks/enemies/` の25ファイル）はすべて構文チェックを通った。
    *   2章の値を実のコードと見比べた: `subArea`（gapY 6・h 40・w 278・rightInset 0・itemGapX 6）、`intentBottom = intentPanel.sub.y + intentPanel.sub.h`（`createBattleLayout` 577行の1か所）、攻城兵器ゲージ `intentBottom + SIEGE_GAUGE_GAP_Y(8)`、`beguile.intentGapY` 40、`BOX_H` 40。2章の表と食い違いなし。直しなし。
    *   開発資料の更新予定は「特になし」のまま。

#### 通しの監査の指摘による修正
*   `js/looks/intentLooks.js` 12行と `js/view/layout.js` 134行のコメントの「札の下に出していた文字」を「数え下ろし・「全回復まで」・「発動まで」の文字」（`intentCards.js` 29行・`intentLooks.js` 19行の「サブ行動予告エリアに出す文字（数え下ろし・「全回復まで」・「発動まで」）」と同じ呼び方。サブ行動予告エリアの説明の中なので「サブ行動予告エリアに出す」は重ねない）に直した（コメントのみ、コードは変えない）。
*   一度は「札に付く文字（数え下ろし・…）」と書いたが、diff 監査で「`intentCards.js` では「札に付く文字」は部分の note だけを指し、数え下ろしは別の物なので意味が食い違う」と指摘され、上の言い方に直した。
*   `git grep -n "札の下" -- 'js/*.js'` は `intentLooks.js` 13行（「1段目の札の下端」で別の意味）の1行だけ。移す前の出し方を指す言い回しは残っていない。2ファイルの構文チェックは通った。

## 5. 懸念事項・要確認ポイント
* REQ の【関係する範囲】の外で読んだもの（計画のため。変えない）:
  * `js/view/battleText.js` の `countdownText`・`regenCountText`・`siegeFuseText`・`markLabelText`・`vanishCountText`・`SIEGE_LABELS`・`MARK_LABELS` ほか（サブ行動予告エリアに出す文字の幅を見積もるため）。そこで、`REGEN_COUNT_PREFIX`・`SIEGE_LABELS`・`siegeFuseText`・`regenCountText` のコメントに「札の下」の言い回しがあると分かったので、タスク4でコメントだけ直す計画にした（REQ の要件6の挙げた項目の外。外すなら、タスク4から `battleText.js` を抜き、タスク5の古い言い回しの確かめで残りを書くだけにする）。
  * `js/rules/behaviors/*.js` の `countdown`、`js/rules/behaviors/buildup.js`（狼の群れの数え下ろし）、`js/rules/enemyActions.js` の `mark` を作る所、`js/master/enemies.js`（敵の名前と行動の決まり）・`js/master/enemySkills.js` の狼の群れの行（どの敵がサブ行動予告エリアに何を出しうるかを確かめるため）。狼の群れは、溜めのターン数が 2 以上のときだけ数え下ろしを出す作りで、今の値（1）では出ない。値を 2 以上にすれば、巨人と同じくエリアの右端に「攻撃まで あとN」が出る。
* 文字の幅は、字体の幅を見積もった値（全角 約20px など）で計算した。実の幅は端末の字体で変わるので、テストプレイで右端が x 700 にそろい、エリアの左端（x 422）より左に出ないことを見てほしい（特にセイレーンの「♫」）。
* 数え下ろしと「全回復まで」が同じターンに出る敵は今はいない。両方出るときは、右から「全回復まで」→ 数え下ろしの順になる（`main` の札に付く文字を定義の順に並べた後に数え下ろし）。
* 予告の下端が 56px 上がるので、攻城兵器の HP ゲージ（y 158）と「魅了！」の文字の中心の下限（y 190）も上がる（発注者の決定どおり、合わせ直さない。後で見直す）。
* タスク5で `intentLooks.js` 12行・`layout.js` 134行に残っていた「札の下に出していた文字」は、通しの監査の指摘で「数え下ろし・「全回復まで」・「発動まで」の文字」に直した（残りは無し）。
