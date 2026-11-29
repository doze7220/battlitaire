# RES: 作業計画・作業レポート (Interrupt) : ネクロマンサーの予告と亡者の待つ場所（子の数を攻撃の札に入れ、亡者・子スライムを敵の絵の上下に控えさせる）
* 参照元REQ: `./_log/req/261129_1806_Interrupt_ネクロマンサーの予告と亡者の待つ場所.md`

## 1. 作業目的
発注者の試遊の所見による、見せ方だけの調整を行う。ルール（攻防の計算・予告の量・亡者の数・乱数）と数値（設定・演出の時間）は変えない。
1. 子を持つ敵（`MINION_SKINS` に行のある敵。今はスライムとネクロマンサー）の予告の札で、子の数を攻撃と同じ札で読めるようにし（[攻撃 8 + 亡者 5]）、防御は別の札（[盾 4]）に分ける。子を持たない敵の札は1つも変えない。
2. 子（亡者・子スライム）が剣の通り道（当たる高さ）に控えないよう、親の絵と同じ横の範囲で、当たる高さの上と下の2つの帯に分けて控えさせる。下の帯の子は親の絵の手前、上の帯の子は奥に描く。段取りの間・攻防の始め・生まれて跳ぶ先・亡者が歩いていく先は、同じ番号で必ず同じ位置にする。

## 2. アーキテクチャ設計

### 全体の形
* 変えるのは `js/view/` と `js/anim/` の見せ方だけ。`js/rules/` は1つも変えない。設定の値・`battleAnimConfig.js` の値・スプライト・中断データ・DEBUG タブ・ターンの始まりの文字は変えない。
* 新しく足す数値は、帯の余白 `MINION_BAND_MARGIN`（初期値 10。`minionPlaces.js`。2種で共通）だけ。帯の位置はほかの値（絵の配置の矩形 `rect`・`fieldTop`・`contactTop`・`contactBottom`・`groundY`）から求める。
* 敵の種類の識別子で分岐する if は書かない。子を持つ敵かは表（予告の札は `minionSkinOf(typeId) !== null`＝`MINION_SKINS`、配置は `battleLayout.minionPlaces` に行があるか）で決める。子の兵の種類かは `troopView.js` の `TROOP_LOOKS` の列 `minion`（`minion`・`minionBorn` が真）で決める。

### 区切りの順（どのタスクの終わりでも起動とプレイが壊れない）
* タスク1（位置）だけを入れた時点では、子の位置が帯に変わり、描く順は今のまま（下の帯の子も絵の奥）。タスク2で下の帯の子が絵の手前になる。タスク3（予告の札）はタスク1・2と独立。

### 要件1: 予告の札の並び（子を持つ敵だけ。タスク3）
* **文字** (`js/view/battleText.js`): 子を足す「+」の文字を定数 `MINION_JOIN_TEXT = '+'` に置き、返す関数 `intentMinionJoinText()` を足す（JSDoc）。`enemyActionText`（ターンの始まりの文字）は変えない（中の `+${...}` もそのまま）。
* **札** (`js/view/intentView.js` の `drawEnemyIntent`):
  * 子を持つ敵か `split = minionSkinOf(enemy.typeId) !== null` を求める。偽（子を持たない敵）のときは、今の作り（攻撃の側と防御の側を1枚の札・右に子の札・印の札・兵器の札）をそのまま通す。**子を持たない敵の描画の呼び出しの並び（`save`・`restore`・`font` などの設定・`measureText`・`fill`・`stroke`・`drawIntentIcon`・`strokeText`・`fillText` の順と引数）は1つも変えない**（関数に切り出すときも、呼び出しの順と引数が同じになるように切り出す）。
  * 真（子を持つ敵）のときは、左から次の札を並べる（間は `badge.minionGap`）。
    1. **先頭の札**:
       * `parts.attack` が真: **攻撃の札**。中身は今の攻撃の側（絵・量の数字、量のない行動は今の文字（`intentBadgeLabel`）、絵が表にない種類は「？」）。`parts.minions` が真なら、その右に `badge.gap` を空けて「+」（`intentMinionJoinText()`）、`badge.gap` を空けて子の絵（`minionSkinOf(typeId).body` を `drawSpriteCentered(ctx, body, 中心x, cy, badge.iconW)`。今の `drawMinionBadge` と同じ絵と大きさ）、`badge.gap` を空けて子の数（`intentMinionText(action)`）。「+」と子の数は量の数字と同じフォント（`AMOUNT_FONT`）・色（目立たせなら `EMPHASIS_AMOUNT_COLOR`、ふつうは `AMOUNT_COLOR`）・縁取り（`AMOUNT_OUTLINE_WIDTH`）で、左詰め。札の塗り・縁は目立たせ（`EMPHASIZED_VARIANTS`）なら赤い札、ふつうはふつうの札（今の1枚目の札と同じ判定）。
         * 幅 = `padX*2 + iconW` ＋（量があれば `gap + 量の幅`、量がなく文字があれば `gap + 文字の幅`）＋（子があれば `gap + 「+」の幅 + gap + iconW + gap + 子の数の幅`）。幅は `AMOUNT_FONT`（量・「+」・子の数）・`BADGE_LABEL_FONT`（文字）で測る。
       * `parts.attack` が偽で `parts.minions` が真: **子だけの札**（今の `drawMinionBadge` をそのまま使う。「+」は付けない。ふつうの札の色）。
       * どちらも偽: 先頭の札はなく、次の防御の札が先頭になる。
    2. **防御の札**（`parts.defense` が真のときだけ）: 今の防御の側（盾の絵・量の数字、`parts.gain` なら右に「+量」（`BADGE_LABEL_FONT`・`STOCK_GAIN_COLOR`））を、別の1枚の札にする。塗り・縁・数字の色はいつもふつうの札（`BADGE_FILL`・`BADGE_STROKE`・`BADGE_STROKE_WIDTH`・`AMOUNT_COLOR`）。幅 = `padX*2 + iconW + gap + 量の幅`（＋ `gap + 「+量」の幅`）。子の数が 0 でも別の札。
    3. その右に、今と同じく列の印の札・攻城兵器の札（`extras` の印・兵器。子の札は `extras` に入れない）。
  * 合計の幅 = 札の幅の合計 + `badge.minionGap` ×（札の数 − 1）。左端 = `Math.min(spot.x − 合計/2, area.x + area.w − badge.edge − 合計)`（今の式のまま）。数え下ろしは先頭の札の下の中央（`先頭の左端 + 先頭の幅 / 2`）。兵器の「発動まで」の文字は兵器の札の右端（今のまま）。
  * 見え方の例: ネクロマンサー [攻撃 8 + 亡者 5][盾 4]、亡者 0 は [攻撃 8][盾 4]。スライム 攻撃のターン [攻撃 3 + 子スライム 2]（子 0 は [攻撃 3]）、防御だけのターン [子スライム 2][盾 3]（子 0 は [盾 3]）。
  * 幅の見積もり（数字1桁）: ネクロマンサーの攻撃の札 約 160・防御の札 約 73・合計 約 239。札の中心の基準 x 600 で、右端の寄せで左端 約 473（画面の右端からはみ出さない）。
  * `intentParts.js` は変えない（攻撃の側・防御の側・子の側の判定は今のまま使う）。

### 要件2: 子の待つ場所（親の絵の上下の帯。タスク1・タスク2）
#### 帯の位置（タスク1）
* **表と組み立て** (`js/view/minionPlaces.js`):
  * `MINION_PLACES` の行を `{ size: 24 }` だけにする（今の `area` の行は帯の作りに置き換える。2種とも `size` 24 のまま）。
  * 定数 `MINION_BAND_MARGIN = 10`（帯と当たる高さの間の余白。試遊で決め直す値。2種で共通）を足す。`HATCH_RISE`（2）は変えない。
  * `createMinionPlaces({ groundY, fieldH, contactTop, contactBottom, figures })`。子を持つ敵ごとに、絵の配置の矩形 `rect`（`figures[typeId].rect`。縮まない大きさ。スライムが HP で縮んでも動かない）から次を作る（凍結）。
    * `bands`: `[上の帯, 下の帯]`（この順）。
      * 上の帯（奥）: `{ x: rect.x, y: groundY − fieldH, w: rect.w, h: (contactTop − MINION_BAND_MARGIN) − (groundY − fieldH) }`。今の画面で足元 y 145〜200。
      * 下の帯（手前）: `{ x: rect.x, y: contactBottom + MINION_BAND_MARGIN, w: rect.w, h: groundY − (contactBottom + MINION_BAND_MARGIN) }`。今の画面で足元 y 280〜335。
      * 帯の `w` か `h` が 0 以下になるときは Error（試遊で余白を大きくしすぎたとき早く分かるように）。
    * `front`: `{ x: rect.x, y: 下の帯の y }`（絵の手前に描く子の範囲。下の「描く順」で使う）。
    * `hatch`: 今のまま（`{ x: rect.x + rect.w / 2, y: groundY − HATCH_RISE }`）。
    * 今の画面の値: ネクロマンサー x 564.85〜675.15、スライム x 544.75〜695.25（どちらも上の帯 y 145〜200・下の帯 y 280〜335、`front.y` 280）。
  * 純粋な関数 `isMinionInFront(front, homeY, x)` を足す: 家の足元の y が `front.y` 以上で、いまの足元の x が `front.x` 以上なら真（絵の手前に描く子）。段取りの間（`minionSlots`）と攻防の演出（`drawTroopSwarm`）の両方がこれ1つで決める。
  * ファイルは今のまま何も import しない（`bandSlot` は `layout.js` と `troopRoster.js` が使う）。
* **帯の家の位置** (`js/view/campSlots.js`): 純粋な関数 `bandSlot(bands, index)` を足す: 番号 i を帯 `bands[i % bands.length]` の `Math.floor(i / bands.length)` 番目の家（`campSlot(帯, Math.floor(i / bands.length))`）にする。番号だけで決まり、数によらない（帯が1つなら `campSlot(帯, i)` と同じ）。子では偶数番が上の帯・奇数番が下の帯。
* **配置** (`js/view/layout.js`):
  * 型 `TroopLayout` に `campBands`（陣地の名前 → 帯の並び `Rect[]`。帯を持つ陣地の家は `bandSlot` で決まる。帯を持つ陣地は `camps` に持たない）を足す。基準の `troops` は `campBands: {}`（群れの敵の写しは `...troops` で引き継ぐ）。
  * 子を持つ敵の写し（`troopsByType[typeId]`）は、`camps` に `minion` を足さず、`campBands: Object.freeze({ ...base.campBands, minion: place.bands })` を持つ（`kindSizes` の `minion`・`minionBorn` は今のまま）。型 `camps` の説明から `minion` を除く。
  * `createMinionPlaces` に `contactTop: troops.contactTop`・`contactBottom: troops.contactBottom` を渡す。
  * `minionSlots(typeId, count)` の i 番目 = `bandSlot(place.bands, i)` の位置。返す要素に `front`（`isMinionInFront(place.front, footY, x)`。絵の手前に描くか）を足す（`{ x, footY, size, front }`）。型 `BattleLayout` の `minionSlots`・`minionPlaces`・`troopsFor` の説明と、先頭の責務の子の待つ場所の言い方を直す（3行以内のまま）。
* **名簿の家** (`js/anim/troopRoster.js`):
  * `campSlots.js` から `bandSlot` も import する（anim → view の import 先は今と同じ `campSlots.js` だけ）。
  * 内部の関数 `homeOf(name, layout, campName, index)` を足す: `layout.campBands` に `campName` があれば `bandSlot(layout.campBands[campName], index)`、なければ `layout.camps[campName]` があれば `campSlot(...)`、どちらもなければ Error（`${name}: 陣地 ${campName} が配置にありません`）。
  * `spawnTroops` と `jumpTroops`（`landTroops`・`enterTroops` の共通部分）の家を `homeOf` で求める（ほかの処理・時刻・遅れは変えない）。`CAMP_OF` の説明を「陣地（`layout.camps` か `layout.campBands` の項目名）」に直す。
* **陣地の有無の確かめ** (`js/anim/minionShow.js` の `placeWaitingMinions`・`js/anim/raiseShow.js` の `raiseFallen`): `roster.layout.camps.minion === undefined` の確かめを、`roster.layout.campBands` に `minion` がないか（`Object.prototype.hasOwnProperty.call`）に替える。Error の文と JSDoc の `camps.minion` を `campBands.minion` に直す。ほかは変えない（`hatchMinions` の `hatch`・`minionHatchMs`、`raiseFallen` の `raiseWalkMs` もそのまま）。
* **同じ位置になること**: 段取りの間の待つ子（`minionSlots` の i 番目）、攻防の始めの待っていた子（`placeWaitingMinions` → `spawnTroops('minion')` の番号 i）、生まれて跳ぶ子スライム（`hatchMinions` → `enterTroops('minionBorn')` の番号 i）、亡者（`raiseFallen` → `enterTroops('minionBorn')` の番号 i）は、どれも `bandSlot(place.bands, i)` 1つで決まる（同じ凍結した `place.bands` を `layout.js` が `minionSlots` と `campBands.minion` の両方に渡す）ので、同じ番号で必ず同じ位置になる。

#### 描く順（タスク2）
* **決まり**: 子の兵の種類（`TROOP_LOOKS` の `minion` が真）で、家が下の帯（家の足元の y ≥ `front.y`）にあり、いまの足元の x が `front.x`（親の絵の矩形の左端）以上の子を、**絵の手前の子**として、敵の絵（と攻城兵器の絵）の後・手前の兵の前に描く。上の帯の子・絵の左にいる子は今と同じ奥の兵（足元の y の順）。
  * 家の y で決めるので、下の帯の子が帯の中で動いても層は変わらず、行進（左へ進む）で絵の左端を越えたときだけ奥の兵の層に戻る。亡者が歩いて下の帯へ入るときも、絵の左端を越えたときに手前の層に入る（層が替わるのは絵の左端なので、絵と大きく重なる所では替わらない）。
  * 城・攻城兵器・シールドマーク・炎との重なり: 奥の兵・城・攻城兵器・手前の兵（シールド・炎・足元が地面より下の兵）の層と順は変えない。絵の手前の子は、シールドマーク・炎より奥（手前の兵の層より先に描く）。段取りの間も、絵 → 下の帯の子 → シールドマークの順にそろえる（段取りから攻防の始めに移るときに重なり方が変わらない）。
  * 自軍の兵との重なり: 下の帯（足元 y 280 以上）に控える子は、絵の横の範囲で当たる高さ（y 210〜270）にいる自軍の兵より必ず下にいるので、手前に描いても足元の y の順と同じになる。
  * `draw` の中で状態を変えない（家の y・いまの x・種類を読むだけで決める）。
* **見た目の入れ物** (`js/anim/troopSwarm.js`): 兵ごとの家の足元の y `homeY`（`Float64Array`。作るときに名簿の `unit.homeY` から1回だけ書く。`sample` では書かない）を足し、型 `TroopSwarmLook` に `homeY` を足す。
* **兵の層** (`js/view/troopView.js` の `drawTroopSwarm`):
  * 末尾に引数 `minionFront`（`{ x, y }|null`。既定 null。`MinionPlace.front`）を足し、層に `'minionFront'` を足す（`'all'|'back'|'minionFront'|'front'`。未知の層は今と同じく Error）。
  * 兵 i が絵の手前の子か = `minionFront !== null` かつ 種類が `TROOP_LOOKS` にあって `minion` が真 かつ `sortY < depthY` かつ `isMinionInFront(minionFront, homeY[i], x[i])`。
  * `'back'` = 今の奥の兵（`sortY < depthY` かつ `OVER_FIGURE_KINDS` でない）のうち絵の手前の子でないもの。`'minionFront'` = 絵の手前の子。`'front'` = それ以外（今の手前の兵と同じ）。`'all'` は今のまま全員。`minionFront` が null なら `'back'`・`'front'` は今とまったく同じ。
  * `minionPlaces.js` から `isMinionInFront` を import する。先頭の責務の「奥・手前に分けて描く」に「下の帯の子は絵の手前」を足す（3行以内のまま）。
* **戦闘の段の順** (`js/view/battleStageView.js`):
  * 背景 → 奥の兵 → 城 → 敵の絵 → 攻城兵器 → **絵の手前の子** → 手前の兵 → 予告。
  * 絵の手前の子の層は、`battleLayout.minionPlaces` にその敵の行があるときだけ描く（`front` を渡す）。行のない敵（子を持たない敵）では、その層の `save`・`clip`・`restore` も呼ばない（ほかの敵の描画の呼び出しを変えない）。奥・手前の兵の層には今と同じ引数（`minionFront` は子を持つ敵では `front`、ほかは null）を渡す。
  * 先頭の責務と `drawBattleStage` の説明の順を直す。
* **段取りの間** (`js/view/enemyView.js` の `drawEnemyFigure`):
  * `drawMinions` に引数 `front`（真偽）を足し、`minionSlots` の要素の `front` が同じ子だけを足元の y の順に描く。
  * 順: 群れ → 奥の子（`front` 偽）→ 絵 → 手前の子（`front` 真）→ シールドマーク（と数字）。手前の子は絵の体の HP が 0 のときも描く（今の子の描き方と同じく、絵の有無によらない）。そのため、絵のブロックとシールドマークのブロックを2つの `if` に分ける（子を持たない敵は `drawMinions` がすぐ返るので、呼び出しの並びは今と同じ）。
  * 先頭の責務・`drawEnemyFigure` の説明の順を直す。

### 要件3: 確かめ（全タスク。まとめはタスク4）
* 一時スクリプトはスクラッチのフォルダ（リポジトリの外）に置き、終わったら消す。`oz` は代用（最小の置き物）と、`oz` と `assets/` の指定子だけを解く `module.register` のローダーで `js/` を読む（前の RES と同じ要領）。変更前のコードは `git archive c6e6448`（本 REQ のコミット）をスクラッチへ展開して比べる。リポジトリの状態を変える git 操作はしない。
* 確かめること:
  * **予告の札**: 記録する ctx（呼び出しと設定を順に記録するだけ）で `drawEnemyIntent` を変更前と比べ、子を持たない敵（巨人・ゴーレム（溜めの「+量」あり）・毒キノコ（混乱の印）・侵略軍（兵器の札・撃つターン）・ドラゴン（ブレスの赤い札）・狼・猪の親・群れの敵）の記録が同じ。ネクロマンサー（亡者 0・5・12）・スライム（攻撃のターン・防御だけのターンで子 0・2）の札の矩形と中身の並びが要件1のとおりで、札の右端が `area.x + area.w − badge.edge` 以下。
  * **位置**: ネクロマンサー・スライムの両方で、`minionSlots(typeId, n)` の i 番目、攻防の始めの `minion` の i 番目の家、攻防の後の `minionBorn`（亡者・生まれた子スライム）の i 番目の家が同じ（n = 1〜20）。偶数番が上の帯（y 145〜200）・奇数番が下の帯（y 280〜335）で、x が絵の矩形の中。`minionSlots(typeId, n)` の先頭 m 個が `minionSlots(typeId, m)` と同じ（数によらない）。
  * **描く順**: 攻防の演出中、下の帯に家のある子が絵の左端より右にいる間は `'minionFront'` の層に入り、上の帯の子・絵の左の子は `'back'` に入る。段取りの間の `drawEnemyFigure` で、手前の子が絵の後・シールドマークの前に描かれる。
  * **時間割**: 子を持たない敵の時間割（段・名簿の脚と終わり方・人数の表示値・HP の変化・当たりの記録・きっかけの時刻・終わりの時刻）が変更前と同じ。子を持つ敵の時間割も、子の家の位置（とそれを行き先・出発点とする脚の位置）のほかは同じ。家の位置が変わることで敵の側の前からの並び（`sortRanked` は家の x の小さい順）が変わり、組や遅れの番号が変わって時刻が違う所があれば、どこがどう違うかを本 RES の詳細作業内容と懸念事項に書く（コードで合わせ込まない）。
  * **起動とプレイ**: `BoardScene` の `init` → `update`（段取り → 攻防の演出 → 次のターンの段取り）→ `draw`（記録するだけの ctx）が、ネクロマンサー・スライムを含めて Error なく回り、`save`・`restore` の数がそろう。
  * ルール層（`js/rules/`）・`battleAnimConfig.js`・`config.js`・`assets/sprites/` に差分がないこと、敵の種類の識別子（`'necromancer'`・`'slime'` など）で分岐する if が増えていないことを検索で確かめる。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/view/`（画面の配置・描画）、`./js/anim/`（攻防の演出の名簿と見た目の入れ物）
*   **関連する論理クラス**:
    *   `minionPlaces.js`（子の大きさの表・帯の組み立て `createMinionPlaces`・絵の手前の決まり `isMinionInFront`）
    *   `campSlots.js`（`campSlot`・帯の家 `bandSlot`）
    *   `layout.js`（`createBattleLayout` の `minionPlaces`・`minionSlots`・`troopsFor`・`TroopLayout.campBands`）
    *   `troopRoster.js`（`spawnTroops`・`jumpTroops` の家 `homeOf`）、`minionShow.js`（`placeWaitingMinions`）、`raiseShow.js`（`raiseFallen`）
    *   `troopSwarm.js`（`TroopSwarm.homeY`）、`troopView.js`（`drawTroopSwarm` の層 `'minionFront'`）、`battleStageView.js`（`drawBattleStage` の順）、`enemyView.js`（`drawMinions`・`drawEnemyFigure` の順）
    *   `battleText.js`（`intentMinionJoinText`）、`intentView.js`（`drawEnemyIntent`）

### 参照する責務
*   `js/view/minionPlaces.js`: 子を持つ敵の種類ごとの子の大きさ・待つ場所（足元の中心が入る範囲）の表 `MINION_PLACES`（試遊で決め直す値）・生まれる動きの上がりの高さ `HATCH_RISE`・それらから待つ場所の番号ごとの位置（番号だけで決まる）と生まれる所を作る `createMinionPlaces`。`layout.js` が呼ぶ。ルール層は import しない。ネクロマンサーの行（亡者の大きさ・待つ場所）を持つ。
*   `js/view/campSlots.js`: 陣地・群れの敵の群れの矩形と何番目かから、兵・ゴブリン・オーガ1体の家の位置を求める（乱数なしの R2 列。何も import しない純粋関数 `campSlot`）。`layout.js`（群れの敵の並び）と、`anim` の `troopRoster.js`（兵の家の位置）・`enemyAttacks.js`（城のヒットマークの位置）が実行時に import して使う（anim → view の初めての実行時の import）。
*   `js/view/layout.js`: 画面の配置。戦闘の段の敵の絵の足元の y（`groundY`。兵を奥と手前に分けて描く境目）・兵の足元の範囲 `fieldTop`・`fieldBottom`・兵が城・敵に当たるときの足元の y の範囲（`contactTop`・`contactBottom`。今の画面で y 210〜270）・予告の札の大きさ（`intentBadge`。攻撃の側と防御の側の間隔・右端からの余白を含む）。子を持つ敵（スライム）の子の陣地・大きさ・待つ場所（`minionPlaces`・`minionSlots`・`troopsFor` の子の行。表と組み立ては `minionPlaces.js`）・予告の2枚目の札の間（`INTENT_MINION_GAP_X`）。
*   `js/anim/troopRoster.js`: 兵の名簿（兵1体ずつ）を作り、段ごとに兵へ脚と終わり方を割り当てる（出す・敵の側の兵を画面の外・口から家へ出す `enterTroops`・決まった位置に置く・行進と相打ちの組など）。遅れの式（`staggerDelay`）はここ1か所。子の種類（`minion`・`minionBorn`）の陣地の行を `CAMP_OF` に持つ。
*   `js/anim/minionShow.js`: 子の見せ方。出来事から子の段を作る（`minionAttackSteps`）・待っていた子の名簿を置く（`placeWaitingMinions`）・待っていた数と段の量の確かめ・襲う子の行進（`marchMinions`）・生まれた子を敵の足元から待つ場所へ跳ばす（`hatchMinions`）。配置は引数で受け、`js/view/` は import しない。
*   `js/anim/raiseShow.js`: 死んだ自軍の兵を亡者（子）に変える見せ方（`RAISE_VICTIMS`・`watchRaise`・倒れた兵を段の `raised` 人だけその場で消して待つ場所へ歩く亡者にする `raiseFallen`）。ルールの判定や数え直しはしない。
*   `js/anim/troopSwarm.js`: 名簿の全員の見た目（兵ごとの描く大きさ `size`・呼吸の伸び縮み・家で待っているか `idle`・描く順に使う地面の上の y `sortY` を含む）を型付き配列の入れ物に書き込む（`sample(clock)`。描く順は足元の y の挿入ソート）。描画は読むだけ。
*   `js/view/troopView.js`: 兵1体の描画と、名簿の見た目を奥から描くこと（`groundY`（絵の敵の足元の y）を境目に、奥の兵・手前の兵の片方だけを描ける。シールド・炎はいつも手前）。子の兵の見た目（`TROOP_LOOKS.minion`・`minionBorn`）と、子の絵の焼き付け。
*   `js/view/battleStageView.js`: 最上段（戦闘）の描画（背景のスプライト → 城・敵の絵より奥の兵 → 城のスプライト → 敵の図形（`enemyView.js`）→ 手前の兵 → 敵の頭の上の予告と数え下ろし（`intentView.js`））。敵の絵の後・手前の兵の前に兵器の絵（`siegeView.js`）を描く。
*   `js/view/enemyView.js`: 戦闘の段の敵の絵の描画。段取りの間は絵・HP の群れ・予告の防御の量の数のシールドマークを、入りの見た目に従って描く。攻防の演出中は絵だけ。段取りの間は子の群れ（待っている子）を待つ場所に描く（`drawMinions`。攻防の演出中は名簿の体が描くので描かない）。
*   `js/view/intentView.js`: 敵の頭の上の予告の札（左に攻撃の側、右に防御の側。ブレス・大攻撃は札全体が赤く数字は黄色。防御だけの予告は防御の側だけ。札が画面の右端からはみ出すときは左へ寄せる）と、その下の数え下ろしの文字の描画。子を持つ敵の予告では、攻撃の札の右に子の絵と数の札をもう1枚描く。子の札と印の札を右に足す札の並び（`extras`）にまとめる。兵器を持つ敵では右に足す札の最後に兵器の札。状態は変えず、ルール層・anim は実行時に import しない。
*   `js/view/intentParts.js`（変えない）: 予告の「攻撃の側」「防御の側」を出すかの判定（`intentParts`）。子の札を出すかの判定（`minions`）・印（`mark`）・溜め（`gain`）。札と始まりの文字が共用する。
*   `js/view/battleText.js`: 敵の行動・予告の量の数字・子の数の数字などを画面に出す文字に直す。子の名前 `MINION_LABELS`（ターンの始まりの文字）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章（画面の説明の行）: 戦闘の段の描く順に「絵の手前の子（下の帯の子）」を足す（背景 → 奥の兵 → 城 → 敵の絵 → 攻城兵器 → 絵の手前の子 → 手前の兵 → 予告）。子スライムの待つ場所の記述（「足元の中心が x 440〜510・y 205〜335。`MINION_PLACES`」・亡者の待つ場所・予告の亡者の札「[攻撃・防御][亡者] の並び」）を、親の絵の上下の帯（上 y 145〜200・下 y 280〜335、横は絵の矩形）と、新しい札の並び（[攻撃 + 亡者][盾]）に直す。
*   2章「次のターンに持ち越す攻撃のユニット（子）を持つ敵」の **見せ方**: 待つ場所は親の絵と同じ横の範囲の、当たる高さの上と下の2つの帯（偶数番が上・奇数番が下。`bandSlot`）で、下の帯の子は絵の手前に描くこと。予告の札は「攻撃の札に「+子の絵 数」を足し、防御は別の札。防御だけのときは子だけの札と防御の札」に直す。「死んだ兵を…（ネクロマンサーの亡者）」の **見せ方** の「待つ場所」も同じ帯であること。
*   2章「敵の種類を足すときに書き足す所」の子の項・亡者の項: `MINION_PLACES` は子の大きさだけ（待つ場所は絵の矩形 `rect` と当たる高さから決まる帯。余白は `MINION_BAND_MARGIN`）。
*   4章の表: `minionPlaces.js`（`MINION_PLACES` は大きさ・`MINION_BAND_MARGIN`・`createMinionPlaces` の `bands`・`front`・`hatch`・`isMinionInFront`）、`campSlots.js`（`bandSlot`）、`layout.js`（`TroopLayout.campBands`・子の陣地は `campBands.minion`・`minionSlots` の `front`）、`troopRoster.js`（家は `campBands` があれば `bandSlot`、なければ `campSlot`）、`minionShow.js`・`raiseShow.js`（陣地の確かめは `campBands.minion`）、`troopSwarm.js`（`homeY`）、`troopView.js`（層 `'minionFront'` と引数 `minionFront`）、`battleStageView.js`（描く順）、`enemyView.js`（奥の子 → 絵 → 手前の子 → シールドマーク）、`intentView.js`（子を持つ敵の札の並び）、`battleText.js`（`intentMinionJoinText`）。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）
*   タスク3: `intentView.js` に `drawSplitIntent`（子を持つ敵の札の並べ方）が増えた。資料の `intentView.js` の行は上の「4章の表」の記述で足りる（関数名まで書く場合は `drawSplitIntent` を足す）。

## 3. タスクリスト
※ 共通の作業（どのタスクでも行う）: 追加・変更した関数・型・定数・表の行の JSDoc と、ファイル先頭の責務（3行以内）の記載漏れ・古い説明の残りがないことを確かめる。変更した .js の構文チェック（`node --input-type=module --check < <ファイル>`）。本 RES の「4. 詳細作業内容」にそのタスクの作業内容（確かめの結果を含む）を記入する。開発資料に影響が出ることが分かったら、資料本体は直さず『開発資料の更新予定』欄に追記する。確かめは2章「要件3」の要領（一時スクリプトはスクラッチに置き、終わったら消す。`git archive c6e6448` を変更前として比べる）。敵の種類の識別子で分岐する if を書かない。数値は表・名前のある定数に置く。`draw` の中で状態を変えない。`ctx` の状態を変える描画は `save`・`restore` で囲む。`js/rules/`・`battleAnimConfig.js`・`assets/sprites/`・`oz/` は変えない。

*   [x] タスク1: 子の待つ場所を親の絵の上下の帯にする（位置だけ。描く順はタスク2）
    *   **対象ファイル** :
        *   `./js/view/campSlots.js` :（更新）
        *   `./js/view/minionPlaces.js` :（更新）
        *   `./js/view/layout.js` :（更新）
        *   `./js/anim/troopRoster.js` :（更新）
        *   `./js/anim/minionShow.js` :（更新）
        *   `./js/anim/raiseShow.js` :（更新）
    *   **作業内容** :
        *   `campSlots.js`: `bandSlot(bands, index)` を足す（2章 要件2「帯の家の位置」）。JSDoc（帯の並び・番号の割り振り・数によらないこと・帯が1つなら `campSlot` と同じこと）と、先頭の責務に帯の並びを足す（3行以内）。
        *   `minionPlaces.js`: `MINION_PLACES` の行を `{ size: 24 }` に、`MINION_BAND_MARGIN = 10` を足し、`createMinionPlaces` を `contactTop`・`contactBottom` を受けて `bands`（上・下）・`front`・`hatch` を作る形にする。`isMinionInFront(front, homeY, x)` を足す。型 `MinionPlaceDef`・`MinionPlace` と各 JSDoc（帯の式・Error の条件）、先頭の責務を直す。
        *   `layout.js`: `TroopLayout.campBands`（基準の `troops` は `{}`）、子を持つ敵の写しの `campBands.minion`（`camps.minion` はなくす）、`createMinionPlaces` の引数、`minionSlots` の `bandSlot` と `front`。型 `TroopLayout`・`BattleLayout` の説明・先頭の責務を直す。
        *   `troopRoster.js`: `homeOf` を足し、`spawnTroops`・`jumpTroops` の家をそれで求める。`CAMP_OF` の説明を直す。
        *   `minionShow.js`・`raiseShow.js`: 陣地の確かめを `campBands.minion` に替え、JSDoc の `@throws` と Error の文を直す。
        *   確かめ: 2章 要件3の「位置」と、「時間割」（子を持たない敵が同じ・子を持つ敵は家の位置のほかが同じか）。`BoardScene` の `init` → `update` → `draw` がネクロマンサー・スライムで Error なく回る。
*   [x] タスク2: 下の帯の子を親の絵の手前に描く（段取りの間・攻防の演出の間）
    *   **対象ファイル** :
        *   `./js/anim/troopSwarm.js` :（更新）
        *   `./js/view/troopView.js` :（更新）
        *   `./js/view/battleStageView.js` :（更新）
        *   `./js/view/enemyView.js` :（更新）
    *   **作業内容** :
        *   `troopSwarm.js`: `homeY` を足す（作るときだけ書く）。型 `TroopSwarmLook` と constructor の JSDoc。
        *   `troopView.js`: `drawTroopSwarm` に引数 `minionFront` と層 `'minionFront'` を足す（2章 要件2「描く順」の「兵の層」）。`isMinionInFront` を import。JSDoc（層ごとに入る兵・`minionFront` が null なら今と同じこと）と先頭の責務。
        *   `battleStageView.js`: 絵の手前の子の層を、攻城兵器の後・手前の兵の前に描く（子の配置を持つ敵だけ。持たない敵では呼び出しを足さない）。`drawTroopLayer` の JSDoc・`drawBattleStage` の説明・先頭の責務の順。
        *   `enemyView.js`: `drawMinions` に引数 `front`、`drawEnemyFigure` の順を「群れ → 奥の子 → 絵 → 手前の子 → シールドマーク」にする。JSDoc と先頭の責務。
        *   確かめ: 2章 要件3の「描く順」。子を持たない敵の段取りの間・攻防の演出中の描画の呼び出し（記録する ctx）が変更前と同じ。`BoardScene` の `init` → `update` → `draw` がネクロマンサー・スライムで Error なく回り、`save`・`restore` の数がそろう。
*   [x] タスク3: 予告の札の並び（子を持つ敵だけ。攻撃の札に「+子」、防御は別の札）
    *   **対象ファイル** :
        *   `./js/view/battleText.js` :（更新）
        *   `./js/view/intentView.js` :（更新）
    *   **作業内容** :
        *   `battleText.js`: `MINION_JOIN_TEXT`（'+'）と `intentMinionJoinText()` を足す（JSDoc。先頭の責務に「子を足す「+」」を足す。3行以内のまま）。`enemyActionText` は変えない。
        *   `intentView.js`: 2章 要件1の「札」のとおり、子を持つ敵（`minionSkinOf(typeId) !== null`）だけ札を [攻撃の札（+子）][防御の札] ／ [子だけの札][防御の札] の並びにする。子を持たない敵の呼び出しの並びは変えない。足した関数・型の JSDoc と、先頭の責務・`drawEnemyIntent` の説明（並びの言い方）を直す。
        *   確かめ: 2章 要件3の「予告の札」。ターンの始まりの文字（`enemyActionText`）が変更前と同じ（ネクロマンサー・スライムを含む）。
*   [ ] タスク4: 通しの確かめ（コードは変えない。結果を本 RES に書く）
    *   **対象ファイル** :
        *   （確かめのコードは変えない。確かめの結果を本 RES に書く）
    *   **作業内容** :
        *   2章 要件3の確かめを、作業ツリーの最新のコードですべて通しで行い、結果を書く（予告の札・位置・描く順・時間割・起動とプレイ・変えないファイルに差分がないこと・識別子の分岐がないこと）。帯の矩形と、ネクロマンサー・スライムの予告の札の矩形（亡者・子 0／1桁／2桁）の座標を書き出す。
        *   `js/` に `Math.random`（`playRng.js` を除く）・`requestAnimationFrame`・`addEventListener`・`getContext`・`performance.now`・`Date.now` が増えていないことを検索で確かめる。
        *   発注者に依頼するテストプレイの項目（REQ【テストプレイで確かめること】1〜8）を詳細作業内容に書き写す。
*   [ ] タスク5: 開発資料の更新（固定タスク）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   『開発資料の更新予定』欄（各タスクで追記したものを含む）を確かめ、`PROJECT_ARCHITECTURE.md` へ反映する。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、このタスクだけは明示的な例外（後続タスクがなく、資料の変更で他タスクの前提が動かないため）。
        *   反映した後、古い記述（「x 440〜510」「`camps.minion`」「[攻撃・防御][亡者]」「攻撃の札の右に子の札をもう1枚」など）が古い意味で残っていないことを検索で確かめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 子の待つ場所を親の絵の上下の帯にする（位置だけ。描く順はタスク2）
*   **作業内容** :
    *   `campSlots.js`: `bandSlot` を足し、先頭の責務に帯の並びを足した。
    *   `minionPlaces.js`: `MINION_PLACES` を `{ size: 24 }` だけにし、`MINION_BAND_MARGIN = 10`・`isMinionInFront` を足し、`createMinionPlaces` が `bands`（上・下）・`front`・`hatch` を作る形にした（帯の幅・高さが 0 以下なら Error）。型・JSDoc・責務を直した。
    *   `layout.js`: `TroopLayout.campBands`（基準は `{}`）・子を持つ敵の写しの `campBands.minion`（`camps.minion` は廃止）・`createMinionPlaces` へ `contactTop`・`contactBottom` を渡す・`minionSlots` を `bandSlot` と `front` 付きにした。型・責務の説明を直した。
    *   `troopRoster.js`: `homeOf` を足し、`spawnTroops`・`jumpTroops` の家をそれで求めた。`CAMP_OF` の説明を直した。`minionShow.js`・`raiseShow.js`: 陣地の確かめを `campBands.minion` に替え、JSDoc と Error の文を直した。
    *   確かめ: 変更した6つの .js の構文チェックは通った。一時スクリプト（`oz` 代用＋ローダー）で、帯の矩形はネクロマンサー x 564.85〜675.15・スライム x 544.75〜695.25（どちらも上の帯 y 145〜200・下の帯 y 280〜335、`front.y` 280、`hatch` は (620, 333)）。ネクロマンサー・スライムとも n=1〜20 で、`minionSlots` の i 番目と `placeWaitingMinions` の i 番目の位置が一致し、偶数番が上・奇数番が下の帯で絵の矩形の中、先頭 m 個が数によらず同じ。`landTroops`（`minionBorn`・`minion`）の全員が着く時刻は変更前（`git archive c6e6448`）と同じで、巨人（子を持たない敵）の `landTroops` は全項目が同一。違いは、子の前からの並び（`ranked` の順）だけ（家の x の順が変わるため。例: 子 3 体は 2,1,0 → 2,0,1）。この並びの違いは、行進の組・遅れの番号に影響しうる（懸念事項「時間割の違いの見込み」）。一時ファイルはスクラッチごと削除した。
    *   確かめの追加（監査の指摘への対応。タスク1の中で行った）: 一時スクリプト（`oz` 代用＋ローダー、スクラッチ）で、変更前（`git archive c6e6448`）と作業ツリーに、同じ乱数の種（11・23）・同じ操作（自動で置く・放つ・タップ）の `BoardScene` を、全12種の敵（goblins・ogres・wolf・boar・skeletons・slime・giant・mushroom・golem・necromancer・invaders・dragon）で `init`（直後に敵を指定の種類へ差し替え）→ `update`（段取り → 攻防の演出 → 次のターンの段取り、4回の攻防）→ `draw`（呼び出しを記録するだけの ctx。全レイヤーのシーン）で回した。
        *   起動とプレイ: 全24通りで Error なし。ネクロマンサー・スライムでも、`save`・`restore` の数が毎フレームそろった（深さ 0）。ネクロマンサーは行進（`minionMarch`）・亡者に変わる兵（`raised` 1〜6）を、スライムは子の行進・生まれる子（`minionSpawn`）を含む攻防が回った。
        *   子を持たない敵（上の12種のうちスライム・ネクロマンサー以外の10種）: 時間割（段・名簿の脚と終わり方・人数の表示値・HP の変化・当たりの記録・きっかけの時刻・終わりの時刻。行進を含む）の差が 0、毎フレームの描画の呼び出しの記録の差が 0（全フレームで同じ）。
        *   子を持つ敵（ネクロマンサー・スライム）の時間割: 段の中身（種類・量）は変更前と同じ。違いは次の2つだけ。(1) 子の家の位置（`homeX`・`homeY`・`x`・`y`・`legs` の `fromX/Y`・`toX/Y`・`end` の位置。生まれる子・亡者・待つ子）。(2) 行進する子（`minionMarch` の段）がある攻防で、子の遅れの番号・脚の時刻が変わり（子1体だけの攻防でも、家の位置が変わる分だけ脚の時刻が約 28 ms 変わるが、段の長さは変わらない）、行進の段の長さが変わる攻防がある（ネクロマンサー 種11 の3回目の攻防: +72 ms、スライム 種11 の2〜4回目: -24 ms。段の長さの違いは 24 ms の整数倍）。その後の段（`castleHit` 以降）は、段の開始・終了・当たりの記録・人数の落ちる時刻・HP の変化・きっかけ・終わりの時刻まで、すべてその差の分だけ一様にずれる（子でない兵・盾の兵の時刻の差はちょうどその差と同じ。ずれを引くと同じ）。子を行進させない攻防（亡者が生まれるだけ・子が待っていない攻防）は、家の位置のほかの差は 0。原因は、敵の側の子の前からの並び（`ranked`、家の x の小さい順）が変わり、遅れの番号と行進の組が変わること（例: 子 3 体は 2,1,0 → 2,0,1）。コードで合わせ込んでいない（懸念事項「時間割の違いの見込み」に実測を追記した）。

### タスク2: 下の帯の子を親の絵の手前に描く（段取りの間・攻防の演出の間）
*   **作業内容** :
    *   `troopSwarm.js`: `homeY`（`Float64Array`。constructor で名簿の `unit.homeY` から1回だけ書く。`sample` では書かない）を足し、型 `TroopSwarmLook` の JSDoc を直した。
    *   `troopView.js`: `isMinionInFront` を import。`drawTroopSwarm` に末尾の引数 `minionFront`（既定 null）と層 `'minionFront'` を足した（未知の層は今と同じく Error）。絵の手前の子 = `minionFront` が null でなく・`TROOP_LOOKS` の `minion` が真・`sortY < depthY`・`isMinionInFront(minionFront, homeY[i], x[i])`。`'back'` は今の奥の兵から絵の手前の子を除いたもの、`'front'` はそれ以外。`'all'` は今のまま。JSDoc と先頭の責務を直した。
    *   `battleStageView.js`: `drawTroopLayer` に `minionFront` を足し、順を 背景 → 奥の兵 → 城 → 敵の絵 → 攻城兵器 → 絵の手前の子 → 手前の兵 → 予告 にした。絵の手前の子の層は `battleLayout.minionPlaces` に敵の行があるときだけ描く（子を持たない敵では `save`・`clip`・`restore` も呼ばない）。責務と `drawBattleStage` の説明の順を直した。
    *   `enemyView.js`: `drawMinions` に引数 `front` を足し、`minionSlots` の `front` が同じ子だけを足元の y の順に描く。`drawEnemyFigure` の順は 群れ → 奥の子 → 絵 → 手前の子 → シールドマーク（絵のブロックとシールドのブロックを2つの `if` に分けた。手前の子は絵の HP が 0 でも描く）。責務と説明を直した。
    *   確かめ: 4つの .js の構文チェックは通った。一時スクリプト（`oz` 代用＋ローダー、スクラッチ。終了後に削除）で、実際の `createLayout`・`TroopSwarm`・`drawTroopSwarm`・`drawBattleStage`・`drawEnemyFigure` を記録する ctx で動かし、変更前（`git archive c6e6448`）と比べた。
        *   層（ネクロマンサー・スライム、子8体＝上の帯4・下の帯4＋自軍の剣・シールド）: 下の帯の子4体は `'minionFront'`、上の帯の子4体は `'back'`（`'all'` は全員）。下の帯の1体の x を `front.x` より左へ動かすと、その子は `'back'` に移り（奥の子 5・手前の子 3）、`'front'` は不変。未知の層は Error。
        *   子を持たない敵（巨人・群れの敵）: `drawBattleStage` の記録（呼び出しの数・全体の長さ）と `drawEnemyFigure` の記録（長さ・`save`／`restore` の数）が変更前と同じ。`drawTroopSwarm` の `'all'`・`'back'`・`'front'` の記録も同じ（`minionFront` を渡さない・null なら今と同じ）。
        *   `save`・`restore` の数: 全4種の敵で `drawBattleStage`・`drawEnemyFigure` ともそろった。
        *   確かめの追加（監査の指摘への対応。タスク2の中で行った。部品単位の確かめでは足りないとの指摘）: 一時スクリプト（スクラッチ。`oz` の代用（`Engine`・`Scene`・`Sound`・`Storage`・`Assets`・`Ui` の置き物と、焼き付け `CanvasCache` の代用（`draw` で `source(ctx)` を呼ぶ））と、`oz`・`assets/` の指定子だけを解く `module.register` のローダー。終了後に削除）で、変更前（`git archive c6e6448` を展開）と作業ツリーに、同じ乱数の種（11・23）・同じ操作（自動で置く・放つ・タップ。乱数は固定の式）の `BoardScene` を、全12種の敵（`init` の直後に `spawnEnemy`＋`planIntent` で指定の種類へ差し替え）で回した。`init` → `update`（段取り → 攻防の演出（`BattleShowScene`）→ 次のターンの段取り）→ `draw`（呼び出しを `名前 引数のJSON` で全部記録し、`save`・`restore` の深さを数える ctx。盤面を描いた後、攻防の演出が最前面ならその `draw` も重ねる。スプライトの `draw` と焼き付けの `draw` には目印の行を足した）を毎フレーム（16 ms）行う。全24通りで Error なし。
            *   起動とプレイ: 全24通りで Error なし。毎フレーム `save`・`restore` の数がそろった（深さ 0 で終わらないフレーム 0、深さが負になったフレーム 0）。4回の攻防まで進んだのは15通り。残りの9通り（goblins 2・ogres 種11・wolf 2・skeletons 2・slime 2。slime は3回、skeletons 種23 は2回の攻防）は、敵を倒した後の内訳の画面でタップ待ち（確かめの操作が攻防の演出のシーンへタップを送らないため）のまま 40000 フレームで打ち切り、そこまでのフレームで比べた。ネクロマンサー・スライムの4通りはすべて段取りの間・攻防の演出の間の両方を含む（ネクロマンサー 種11・23 は4回、スライム 種11・23 は3回の攻防）。
            *   子を持たない敵の描画の呼び出しが変更前と同じこと（順と引数まで）: 子を持たない10種（goblins・ogres・wolf・boar・skeletons・giant・mushroom・golem・invaders・dragon）×種2通り＝20通りで、フレームごとの記録（呼び出しの名前と引数のすべてを、順のまま連ねた文字列）の SHA-1 を変更前と照合し、一致しないフレームは 0。段取りの間のフレーム（20通り合計 29672）・攻防の演出中のフレーム（`drawBattleStage` に `troops`・`figure` を渡した状態を含む。20通り合計 287573。うち大半は内訳の画面で止まったままの同じ絵）の両方で 0。フレーム数・各フレームの呼び出しの数も一致。
            *   子を持つ敵（ネクロマンサー・スライム）: フレームごとの記録は変更前と一致しない（時間割が違う・待つ子の位置が違うため。スライム 種11 の最初のフレームで、記録の長さが 2311 → 2316）。最初のフレームの差は、`drawBattleStage` の絵の手前の子の層の `save`・`beginPath`・`rect [0,0,720,360]`・`clip`・`restore` の5呼び出しが加わっただけ（子が0体でも層は呼ばれる。設計どおり）。
            *   順の確かめ（段取りの間。記録の順で照合）: スライム 種11（段取りの間の子あり 1005 フレーム）・ネクロマンサー 種11（同 992 フレーム）の `drawEnemyFigure` の記録（目印の行と、焼き付けの直前の `translate` の足元 y で、子の奥・手前は足元 y 280 以上かで分けた）で、子が待っている全フレームが「奥の子 → 絵 → 手前の子 → シールドマーク」の順（奥の子の最後 < 絵 < 手前の子の最初、手前の子の最後 < シールドマークの最初）で、崩れたフレームは 0。順の例（盤面の通しで実際に出たもの）: ネクロマンサー 子6体＋防御は `BACK×3 FIG FRONT×3 SHIELD`、子1体は `BACK FIG SHIELD×6`（防御の量が6）、スライム 子4体（防御 0）は `BACK×2 FIG FRONT×2`、子2体は `BACK FIG FRONT`。シールドマークと子が両方ある場面が盤面の通しに少ないので、同じ `drawEnemyFigure` を、実際の `createLayout` で子 1・2・7・8 体・防御 4 の敵（スライム・ネクロマンサー）に直接かけ、記録の順が `BACK(×n) FIG FRONT(×m) SHIELD×4`（子 1 体は FRONT なし）で、`save`・`restore` の数がそろうことも確かめた。「群れ」は、群れの絵を持つ敵に子を持つ敵がないので、記録の順では確かめられない（コードの並びで群れが先。子を持たない群れの敵は上の 20 通りの照合に含まれ、変更前と同じ）。
            *   攻防の演出中（ネクロマンサー 種11・スライム 種11）: 子の絵が敵の絵より前（奥）に描かれたフレームと、後（手前）に描かれたフレームの両方がある（スライム: 子の描画ありの 1452 フレームのうち手前の子が絵の後に描かれたのが 1397、ネクロマンサー: 1660 フレームのうち 1262）。
        *   `js/rules/`・`battleAnimConfig.js`・`assets/sprites/` に差分なし（`git status` は上の4ファイルだけ）。敵の種類の識別子の if は増やしていない。

### タスク3: 予告の札の並び（子を持つ敵だけ。攻撃の札に「+子」、防御は別の札）
*   **作業内容** :
    *   `battleText.js`: `MINION_JOIN_TEXT = '+'` と `intentMinionJoinText()`（JSDoc 付き）を足し、先頭の責務に「予告の札で攻撃に子を足す「+」」を足した（3行以内のまま）。`enemyActionText` は変えていない。
    *   `intentView.js`: `drawEnemyIntent` で `split = minionSkinOf(enemy.typeId) !== null` を求めた。偽（子を持たない敵）は、今のコード（`sides`・`w` の測り・`extras`・札と文字の描画の並び）をそのまま通る（`sides` と子の札の追加に `!split &&` の条件を付けただけ。偽のときの呼び出しの並びは変わらない）。真のときは、印・兵器の札（`extras`）を作った後で、新しい関数 `drawSplitIntent`（JSDoc 付き）に渡して `ctx.restore()` して返る。`drawSplitIntent` は [攻撃の札（攻撃の側＋「+」子の絵 子の数）] か [子だけの札（`drawMinionBadge`）]、[防御の札（いつもふつうの札。「+量」付き）]、印・兵器の札の順に並べ、間 `badge.minionGap`、合計の幅で中心を揃え、右端は `Math.min(spot.x − 合計/2, area.x + area.w − badge.edge − 合計)`。数え下ろしは先頭の札の下の中央、兵器の「発動まで」は兵器の札の右端。先頭の責務と `drawEnemyIntent` の説明を直した。
    *   確かめ: 2つの .js の構文チェックは通った。一時スクリプト（`oz` 代用＋ローダー、スクラッチ。終了後に削除）で、記録する ctx（呼び出しと設定の代入を順に記録。`measureText` も記録）に `drawEnemyIntent` を、変更前（`git archive c6e6448` の展開）と作業ツリーで描き比べた。
        *   子を持たない敵の予告の札: 巨人・ゴーレム・毒キノコ・侵略軍・ドラゴン・狼・猪・ゴブリン・オーガ・スケルトン・表にない種類（11種）× 13通りの予告（攻撃＋防御・攻撃だけ・防御だけ・ブレス・怒り・溜め「+量」（数え下ろしなし）・混乱の印・兵器（2ターン後・撃つターン）・入りの見た目（ずれ・隠れ）・HP 低下・HP 0）＝143通りで、呼び出しと設定の記録（順・引数のすべて）が変更前と同じ（差 0。うち描いたもの121通り、残りは何も描かない通り）。
        *   ターンの始まりの文字（`enemyActionText`）: スライム・ネクロマンサー・巨人 × 子 0・2・5・12 × 防御 0・4 × 攻撃あり・なし＝48通りで変更前と同じ（例: 「攻撃 8 +子スライム 2」「+子スライム 2 ／ 防御 0」）。
        *   子を持つ敵（スライム・ネクロマンサー。測る文字の幅は置き物で 1 文字 17）の札の矩形（x, 幅）と中身: 攻撃＋防御4＋子 5 → [攻撃 8 + 子 5]（x 474、幅 159）[盾 4]（x 639、幅 73）。子 0 → [攻撃 8][盾 4]（幅 73・73）。子 12 → 攻撃の札の幅 176。攻撃だけ・子 2 → [攻撃 8 + 子 2] の1枚（幅 159）。防御だけ・子 2 → [子 2][盾 3]（73・73）、子 0 → [盾 3] の1枚。ブレス・大攻撃（赤い札）も攻撃の札だけ赤く、防御の札はふつうの色。混乱の印・兵器の札は右に足される（間 6）。数え下ろしは先頭の札の中央の下。2種×18通り（子 0・2・5・12 × 攻撃＋防御・攻撃だけ・防御だけ・大攻撃、印、兵器）の全部で札の右端は 712 以下（`area.x + area.w − badge.edge` = 720 − 8）で、`save`・`restore` の数がそろった。子の絵（`minionSkinOf(typeId).body`）の描画は攻撃の札の中に入る。
        *   `js/rules/`・`battleAnimConfig.js`・`assets/sprites/` に差分なし（`git status` は `battleText.js`・`intentView.js` の2つだけ）。敵の種類の識別子の if は増やしていない。
    *   監査の指摘の修正: `intentView.js` の `drawEnemyIntent` の JSDoc で、1行につながっていた2行を元の改行に戻した（文は変えていない。構文チェックは通った）。

### タスク4: 通しの確かめ（コードは変えない。結果を本 RES に書く）
*   **作業内容** :
    *   （未記入）

### タスク5: 開発資料の更新（固定タスク）
*   **作業内容** :
    *   （未記入）

## 5. 懸念事項・要確認ポイント
* **スライムの上の帯の子スライムが予告の札に隠れる（計画の時点で分かっていること）**: スライムの予告の札は絵の上端から `gap` 30 上（満タンの HP で札の y 141〜185、x 約 540〜700）にあり、上の帯（足元 y 145〜200・x 545〜695。子の体は足元から上へ 24）とほぼ全部重なる。予告の札は最後に描くので、満タンに近い HP では上の帯の子スライムの大部分が札の後ろに隠れる（HP が減って体が縮むと札は下がる（`scaledIntentY`）ので、隠れ方が HP で変わる）。REQ の帯の位置（上の帯は 145〜200）のとおりに作り、テストプレイ（項目5・6）で見てもらう。直すなら、スライムの札の高さ（`ENEMY_FIGURES.slime.intent.gap`）か上の帯の作りを決め直す別の指示が要る。ネクロマンサーの札（y 60〜104）は上の帯と重ならない。
* **層が替わる所**: 下の帯に家のある子は、絵の左端（`front.x`）を越える所で奥の層と絵の手前の層が替わる（行進で左へ出るとき・亡者が歩いて入るとき）。替わる所は絵の左端なので大きくは目立たない見込みだが、テストプレイ（項目4・6・8）で見てもらう。シールドに防がれて倒れた剣（絵の横の範囲で当たる高さにいる）から亡者に変わり、家が下の帯のときは、現れた瞬間から絵の手前に描かれる（倒れた剣は絵の奥だった）。また、下の帯へ歩く途中の亡者が絵の横の範囲で当たる高さの剣より上にいる短い間は、足元の y の順と逆に剣より手前に描かれうる。
* **子スライムの生まれ方**: 下の帯へ跳ぶ子スライムは、生まれ出る位置（絵の足元の中央）から跳ぶ間ずっと絵の手前に描かれる（上の帯へ跳ぶ子は今と同じく絵の奥から出る）。
* **シールドマークとの重なり**: 絵の手前の子は、シールドマーク（攻防の演出では手前の兵の層の `shield`）より奥に描く（段取りの間も同じ順）。スライムのシールドの並べ先（y 251〜311）は下の帯（足元 280〜335）と重なるので、下の帯の子スライムの上にシールドの印が重なって見える。
* **時間割の違いの見込み**: 敵の側の前からの並びは家の x の小さい順（`sortRanked`）なので、家の位置が変わると、子の行進の組（どの子がどの盾の兵と組むか）と前からの遅れの番号が変わり、行進の段の長さなどの時刻が変わる所が出うる。タスク1・4で変更前と比べ、違いがあれば詳細作業内容に書く（REQ「子を持つ敵の時間割も子の家の位置のほかは同じ」との差として発注者に見てもらう）。
  * **タスク1の実測**: 違いが出た。行進する子がいる攻防で、行進の段の長さが 24 ms の整数倍（ネクロマンサーで +72 ms、スライムで -24 ms の例）変わり、その後の段・当たり・人数・HP・きっかけ・終わりの時刻が一様にずれる。子でない兵・盾の兵の脚は時刻のずれだけ。子を持たない敵は差 0。コードでは合わせ込んでいない（REQ の「家の位置のほかは同じ」と合わないので、発注者の判断を仰ぐ）。
* **タスク2の確かめの範囲**: 部品単位の確かめに加え、タスク2の中で `BoardScene` の `init` → `update` → `draw` の通しを全12種×種2通りで行った（エンジンの代用＋ローダーのスクラッチ。詳細は4章タスク2）。子を持たない敵の描画の呼び出しは変更前と順・引数まで同じ（20通りで差 0）。ネクロマンサー・スライムの段取りの間は、記録の順で「奥の子 → 絵 → 手前の子 → シールドマーク」を確かめた。確かめきれていないのは、次の2点。(1) 「群れ → 奥の子」の順: 群れの絵と子を両方持つ敵がなく、記録の順では確かめられていない（コードの並びのみ）。(2) 通しの操作は攻防の演出のシーンへタップを送らないため、敵を倒した後の内訳の画面で止まる通りがある（9通り。そこまでのフレームは比べた）。タスク4の通しは、この点を含めて最新のコードで行うこと。目視はテストプレイ項目で。
* **タスク3の確かめの範囲（予告の札）**: 札の幅は、測る文字の幅を置き物（1 文字 17）にした確かめなので、実機の幅（見積もり: ネクロマンサーの攻撃の札 約 160・防御の札 約 73）とは数字が違う。右端の寄せの式は今と同じなので、実機でもはみ出さない見込みだが、テストプレイ（予告の札の項目）で目視してほしい。`drawEnemyIntent` の中の子を持たない敵の呼び出しの並びは、変更前と同一であることを記録の突き合わせで確かめた。`drawSplitIntent` の札の描き方（攻撃の札・防御の札）は、子を持たない敵の1枚の札の描き方を写したものなので、将来どちらかの見た目（色・間隔）を変えるときは両方を見ること。
* **亡者の歩く道のり**: 歩く時間 `raiseWalkMs`（700）は変えないので、上の帯・下の帯へ歩く道のりが今より長い・短い亡者が出て、速さの見え方が変わる（REQ のとおり試遊で見てもらう）。
