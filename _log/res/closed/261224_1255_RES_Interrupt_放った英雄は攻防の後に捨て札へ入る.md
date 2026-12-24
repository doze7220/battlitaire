# RES: 作業計画・作業レポート (Interrupt) : 放った英雄は、攻防が終わってから捨て札に入る（待つ間は中央に並べる・武道家の抽選も攻防の後・控えのロックをなくす）
* 参照元REQ: `./_log/req/261224_1255_Interrupt_放った英雄は攻防の後に捨て札へ入る.md`

## 1. 作業目的
放った英雄（ジョーカー）の札を、枚数を問わず、そのターンの攻防の演出が終わるまで「待ち」にする。待つ間は山札・捨て札・列・控えのどこにも入れず、画面の中央に並べて「今使っていて、まだ捨て札にない」ことを見せる。攻防の後に、武道家の控えに戻る抽選 → 「ジョーカーがすぐ戻る」 → 捨て札、の順で行き先を決め、札を中央からその行き先へ動かす。放った瞬間に控えへ戻る道と控えのロックはなくす。

同じターンに山札が作り直されると、放った英雄が山札へ戻ってもう一度放てることがある今の動きを、これで直す。

## 2. アーキテクチャ設計
### 要件1: 放った英雄は、全部が待つ
* 状態 `Game.waitingJoker`（1枚か null）を `Game.waitingJokers`（`Card[]`。放った順。いつも配列）に変える。待つ札の並びはこの1つだけで、別の並びは作らない。枚数の上限は付けない。
* `heroAfter.js` の `sendReleasedCards` を `sendReleasedCards(cards, discard, toEnemy)` に縮める。魅了（`toEnemy`）なら全部を捨て札へ入れる。そうでなければジョーカー（`isJoker`）を待たせ、ほかの札を束の下から順に捨て札へ入れる。戻り値は待つ札の位置の並び（束の下から順）。控えには触れず、乱数も呼ばない。
* `Game.releaseColumn` は、返った位置の札を `waitingJokers` の後ろへ足す。総攻撃は左の列から `releaseColumn` を呼ぶので、並びは自然に放った順になる。ひとりでに放つ道（`releaseMarked`）も同じ関数を通る。`refillDecks` はその後に呼ばれるので、待つ札は作り直しにも `refills` にも入らない。
* `ReleaseResult` の `returned` を消し、`waiting: { cardIndex: number, hero: JokerHero|null }[]`（束の下から順。魅了では空）を足す。`hero` は放った時の札の値で、`releaseSlotHeroes` の結果で `this.heroes` を更新する**前**に `jokerHero(card)` で取る（後で取ると、見習い勇者の次の強さになる）。
* `Game.discardCount()` は待つ札を足さない。画面用に、除く札の id の並びを受け取る形 `discardCount(exceptIds = [])` にし、**捨て札に実際にある札のうち**その id でないものを数える。id の数を引き算しないので、札がすぐ山札へ戻っても、負にも過少にもならない。

### 要件2: 攻防の後に、待っている札の行き先を決める
* 行き先の決まりは `jokerReturn.js` の1か所に置く。`settleWaiting(waiting, hand, discard, heroes, config, returnsLeft, random)` が、控えと捨て札を書き換えて `{ moves, usedReturn }` を返す。`moves` は `{ card, slotIndex: number|null }[]`（待っていた札全部を放った順に。`null` は捨て札）、`usedReturn` は「ジョーカーがすぐ戻る」を使ったか。
  1. 放った順に全部の札を見て、控えに空き枠があるときだけ、`heroAfter.js` の `drawsBackToHand` で自分の抽選をする。当たれば空いた左の枠へ入れる。空きがなければ関数を呼ばない（乱数を呼ばない）。
  2. 残った札のうち放った順で最初の1枚だけ、`returnsLeft > 0` で空き枠があれば、空いた左の枠へ入れて `usedReturn` を真にする。
  3. 残りを放った順に捨て札の後ろへ入れる。
* 札の英雄は、行き先を決める時点の枠の英雄 `heroes[heroSlotOf(card)] ?? null` で引く。`null` なら抽選しない。
* `heroAfter.js` には行き先の表 `HERO_AFTERS` と `afterOf` を残し、`drawsBackToHand(hero, config, random)`（行が `backToHand` のときだけ乱数を1回呼び、`heroReturnChanceOf` より小さければ真）を足す。英雄の識別子では分岐しない。
* import の向きは `jokerReturn.js` → `heroAfter.js` にする。今の逆向きの import（`waitingIndexOf`）は消し、循環を作らない。
* `returnsLeftOf` は残す。`canWait`・`waitingIndexOf`・`dropWaiting` は使わなくなるので消す。
* `Game.settleWaitingJoker` を `settleWaitingJokers()` に変える。`settleWaiting` を呼び、`waitingJokers` を空にし、`usedReturn` なら `jokerReturnsUsed` に1を足して、`moves` を返す。呼ぶ所は今と同じ `advancePhase` の先頭と `beginUpgradeChoice` の2つで、順の位置も変えない。決着した攻防の後は、今と同じく呼ばれない。
* `NextPhaseResult.returnedJoker` を `settledJokers`（`moves` と同じ形）に変える。

### 要件3: 控えのロックをなくす
* ルール層: `Game.handLocks`・`lockedHandSlots`、`isLockedSlot`・`lockedSlotsOf`、`canSelectHandSlot` のロックの判定、`sendReleasedCards` の `lock`・`returned`、`ReleaseResult.returned` を消す。
* 画面: `BoardUi.lockedHandSlots`、`handView.js` の `lockedSlots` と暗く描く処理・`LOCK_TINT_*`、`planningMotion.js` の `addReturn`、`animConfig.js` の `heroReturnDelayMs` を消す。
* 混乱の列のロック（`columnMarks.js` の `locks`）には触らない。`cardView.js` の `drawCardTint` は、`boardView.js` の燃える札の色でも使っているので残す。

### 要件4: 待っている英雄の札を、画面の中央に並べる
**動き始める時刻**（`orbTrack.js`・`releaseShow.js`）
* `createReleaseOrbs` が、`release.waiting` の札ごとに中央へ動き始める時刻 `departAt` を記録する。
  * 玉になる札: 今の `convertAt`。
  * 玉にならない札（同じ枠の2枚目、兵も効き目も出ない英雄。今は `cards` に入らず、放った瞬間に消える）: 束の1つ下の札が動き始める（玉に変わる）時刻。1つ下も玉にならない札なら、さらに下へたどり、最初に見つかった玉になる札の `convertAt` にする。下へたどっても玉になる札がなければ `t0 + orbStartDelayMs`。それまで列の位置に描くため、`segment: null` で `cards` に束の順に入れる。
* `chainTimes` と `holdUntil`（最後に玉になる札の `convertAt`）は今の値のままにし、操作を止める時間を延ばさない。`endTime` には `departAt` を含める。
* `OrbCard` と見た目の値に、放った時の `hero` を持たせる。`drawReleaseCards` は、札が `hero` を持てばそれを `faceOf` の値より優先する。
* `ReleaseShow` に、直前の `update` で動き始めた待つ札を返す口 `departuresInLastUpdate()` を足す（札・元の矩形・`hero`）。列の札を描き終える tick と、中央の札を描き始める tick は同じになる。
  * 動き始めを待つ札は、`releases` とは別の並びに持つ（`add` で足す）。`update` では、時計を進めた後にその並びから `departAt <= clock` のものを取り出し（並びからは外す）、その回の答えとして入れ替える。1枚につきちょうど1回だけ返る。
  * `releases` の `cards` からは取り出さない。`update` は同じ回に `endTime <= clock` の記録を `releases` から外すので、玉にならない英雄だけの束（`sequence` が空で、`endTime` と `departAt` が同じ値になる）では、動き始める回に記録がもう無く、札が中央に出ないまま消える。別の並びなら、記録が外れても失わない。

**中央の札の管理**（新規 `js/anim/waitingCards.js` の `WaitingCards`）
* `BoardScene` が `init` で1つ作り、攻防をまたいで持ち続ける。ルール層は import しない。どの札が待つか・どこへ行くかは決めず、渡された値だけを使う。

| 口 | 役目 |
| --- | --- |
| `join(departures, ids, placesFor)` | 動き始めた札を加え、全部の札を `ids` の順に並べ直して、今の位置から新しい位置へ寄せる。`ids` にない札は加えない |
| `sync(ids, placesFor)` | `ids` にない札を外し（DEBUG で取り除いた札）、残りを `ids` の順に並べ直す。並びも枚数も変わらなければ何もしない（動きをやり直さない）。去る途中の札は対象外 |
| `leave(moves)` | 全部の札を同時に行き先の矩形へ動かす。留まる札は空になる |
| `clear()` | 全部をすぐ消す |
| `update(dt)`・`isBusy()` | 時計を進める・動いている札があるか |
| `look(gameTime)` | `{ rest, moving, pendingIds }`。`rest` は中央に着いた札（留まって揺れている札・寄る途中の札）、`moving` は列から中央へ向かう途中の札と、行き先へ去る途中の札。どちらも放った順。`pendingIds` は去る途中でまだ着いていない札の id |

* **並びと重なりの順は、動き始めた順ではなく、ルール層の `waitingJokers` の並び（放った順）で決める。** `ids` は `waitingJokers` の id をその並びのまま渡したもので、`WaitingCards` は順を自分で決めない。
  * 動き始める順は、放った順と同じとは限らない。総攻撃の全列は同じ時計で始まり、`convertAt` は列ごとに数えるので、左の列の5枚目の英雄（280ms）より、右の列の一番下の英雄（120ms）が先に動き始める。
  * 途中に入る札は、`ids` の順の間へ差し込む。先に着いていた札は、新しい位置へ寄る。`ids` にあってもまだ動き始めていない札は飛ばし、場所も空けない（`placesFor` に渡す枚数は、向かう途中と中央の札の数）。
  * 向かう途中の札の位置が変わったら、向かう途中のまま、今の位置から新しい位置へ行き先だけを替える（`moving` に残る）。中央に着いた札が寄るときは `rest` のまま動かす。
* 札ごとの値は `{ card, hero, x, y, w, h, scale, glow }`。`scale` は文字の倍率で、列 1 → 中央 0.8 → 行き先 1 と、矩形とは別に補間する（2枠以上の控えは札が 65×91 でも文字は縮まないため、矩形から求めると着いた時に文字が跳ぶ）。
* 揺れは `gameTime` の sin で ±3px まで。演出の速さの設定に左右されない。揺れの割合と光の濃さは、中央へ着くまでに 0→1、去る時に 1→0 と続けて変え、跳ばないようにする。

**配置・見え方・時間の設定**
* 新規 `js/view/waitingCardLayout.js`: `createWaitingCardLayout(layout)` が `placesFor(count)` を返す。倍率 0.8（80×112）、上端は行動のゲージの帯の上端 − 28（= 332）、ずらしは x 68・y 4、全体を画面の中央にそろえる。1枚 320、2枚 286・354、3枚 252・320・388。`bannerLayout.js` と同じく `BoardScene.init` で作り、`layout.js` は変えない。
* 新規 `js/looks/waitingCardLooks.js`: 光の色・広がり・濃さ・段数、揺れの幅。3枚目の下端は 452、揺れを含めて 455 で、山札の表（y 466）まで 11px なので、光の広がりは 10px 以内にする。
* `js/anim/animConfig.js`: 中央へ動く時間・寄る時間・行き先へ動く時間・揺れの周期。

**描く処理**（新規 `js/view/waitingCardView.js`。盤面と攻防の演出の両方がこの関数を呼ぶ）
* 受け取った並び（放った順。`rest` と `moving` を別々に渡す）を後ろから描き、先に放った札を手前にする。`ctx.translate` と `ctx.scale(scale)` の中で `drawCardFace(0, 0, w / scale, h / scale)` を呼び、枠・絵・文字を同じ割合で縮める。
* 光は、少しずつ広げた角丸を薄く重ねて描く。`shadowBlur` は広がりの端が決めにくいので使わない。

**描く順**（`boardView.js`）
* 戦闘の段 → 軍勢の数 → 行動のゲージ → ラベル → 持ち上がっていない山札・捨て札 → **中央の札（`rest`）** → 敵の吹き出し → 人数 → 予告 → 最上部のゲージ → **持ち上がっている山札**（`ui.peekCards[d].length > 0`。その山札を丸ごと） → 列 → 以下は今のまま。
* 列から中央へ向かう途中の札と、行き先へ去る途中の札（`moving`）は、`anim.flying` と同じ所（英雄の説明の窓の後・玉と式の前）で描く。中央の札の層で描くと、後から描く列や控えに隠れるため。
* 寄る途中の札と揺れている札（`rest`）は、中央の札の層で描く。`moving` の所で描くと、敵の吹き出しや持ち上がった山札より手前に出るため。
* 札は、中央に着いた時に `moving` から `rest` へ、`leave` で動き始めた時に `rest` から `moving` へ移る。同じ札が両方に入ることはない。

**攻防の演出の間**（`BattleShowScene.js`・`battleShowView.js`）
* 演出のシーンが戦闘の段（y 0〜360）を描き直すので、この間は演出のシーンだけが中央の札（`rest`）を描き、盤面は `rest` を描かない（二重に描くと光が濃くなる）。
* 演出の間は `moving` が空なので、演出のシーンは `moving` を描かない。向かう途中の札は、`boardIdle`（要件5）が待つので攻防の前に着き終わり、去る途中の札は、演出のシーンが描くのをやめた後の盤面だけに出る。`moving` を描くのは、いつも盤面だけである。
* `drawBattleShow` の中で、`drawStageOverlay` の直後、呼びの文字・敵の吹き出し・人数・予告より前に描く。揺れ・切り抜き・暗さの外なので、どれも札に掛からない。
* 行動のゲージのラベルは、中央の札より奥になるよう、札より前に描く。倒した敵の暗幕が出ている間だけは、今と同じ見え方になるよう、最後に描く。
* どちらが `rest` を描くかは、`BattleShowScene` に「まだ描いているか」を聞く口で決める（`popScene` を呼ぶ前に偽にする）。`BoardScene.battleShow` が null に戻るのは次の `update` で、シーンを外したフレームは残りのティックが回らずに `draw` が来るので、`battleShow === null` だけで決めると1フレーム消える。

### 要件5: 攻防の後に、中央から捨て札か控えへ動く
* `BoardScene.onNextPhase` が `next.settledJokers` を読み、`slotIndex` が `null` なら `layout.discard`、そうでなければ `layout.hand.slotsFor(game.hand.length)[slotIndex]` を行き先の矩形として `waitingCards.leave` へ渡す。
* `buildJokerReturnMotion`（捨て札の所から控えへ動く）は消す。REQ の「中央から動く形に変える」は、`WaitingCards.leave` が全部の札を一緒に動かす形で満たす。`BoardAnimator` は動きを1つしか持たず、位置・倍率・光を中央から続けて変えられないため。
* 動いている間は、`pendingIds` を控えの `hiddenIds` と `discardCount(exceptIds)` へ渡す。捨て札へ飛ぶ途中の札が、補充で山札の一番上に戻っていたら、着くまでその山札を裏で描く（同じ札が2か所に見えないようにする）。
* `boardIdle` に `!waitingCards.isBusy()` を足す。TURN・READY・魅了・ひとりでに放つは、動きが終わってから始まる。`onPointer` の操作を止める条件には足さない。
* 敵を倒した・クリアした・城が落ちたときは、`director.isFinished()` になった `update` で `waitingCards.clear()` を呼ぶ。暗幕と案内も同じ `isFinished()` で出るので、同じフレームで入れ替わる。

### 要件6: 札が増えも消えもしない
待っている札を読む・書く所を、次のとおり全部、並びで扱う形に直す。

| 所 | 直し方 |
| --- | --- |
| `joker.js` `jokerLocationsOf`・`jokerPlacesOf` | `piles.waitingJokers ?? []` を1枚ごとに場所 `'waiting'` として数える（省けるのは今と同じ） |
| `jokerDeck.js` `removeJokerCards` | 取り除く札を `waitingJokers` から除く |
| `jokerDeck.js` `fitSlotJokers` | 場にある札の数えに `waitingJokers` を全部入れる |
| `suspendData.js` `discard` の保存 | `[...discard, ...waitingJokers]` の写し |
| `upgradeEffects.js` `jokerReturn.untake` | 待つ札には触れず、`jokerReturnsUsed = 0` だけにする |
| `Game.discardCount` | 待つ札を足さない |

* `moveJokerToDeckTop` は待つ札を見ないので、動きは今のまま。
* 画面側は、`BoardScene.update` の先頭（3択・報酬の画面を積んで戻る前）で `waitingCards.sync(ids, placesFor)` を呼ぶ。`join` にも同じ `ids`（`game.waitingJokers` の id の並び）を渡すので、`join` の後の `sync` は要らない。取り除いた札は中央から消え、`settledJokers` にも出てこない。

### 要件7: 中断データ
* 保存の形は変えず、`SAVE_VERSION` も上げない。上げないと困る事実は見つからなかった。
* ターンの始まりと3択の保存は `settleWaitingJokers` の後なので、待つ札はいつも空。クリアの報酬の段階だけ、待つ札を放った順に捨て札の後ろへ足した写しを保存する。

### 要件8: コメントと資料の文
* 「放った瞬間に控えへ戻る」「待てるのは1枚」「ロック」を前提にしたコメントは、そのコードを変えるタスクで一緒に直す。コードを変えないファイル（`config.js`・`boardFlow.js`・`deckView.js`・`js/master/`）はタスク8で直し、最後に grep で残りがないことを確かめる。画面の文は変えない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/rules/`（ルール層）、`./js/anim/`（演出の時間と動き）、`./js/looks/`（見え方の値）、`./js/view/`（配置と描画）、`./js/scenes/`（シーン）、`./js/master/`（`memo` の文だけ）
*   **関連する論理クラス**: `Game`、`WaitingCards`（新規）、`ReleaseShow`、`BoardAnimator`（変えない）、`BoardScene`、`BattleShowScene`、`BattleDirector`（変えない）
*   **新規ファイル**: `js/anim/waitingCards.js`・`js/looks/waitingCardLooks.js`・`js/view/waitingCardLayout.js`・`js/view/waitingCardView.js`

### 参照する責務
**層の決まり**
*   `js/rules/`: ルール層。画面・エンジンを import しない。乱数は渡された関数だけを使い、`Math.random` は使わない。
*   `js/anim/`: 時間と動き。描画せず、ゲームの状態に触れない。import は `js/anim/` の中と `js/looks/` だけ。
*   `js/view/`: 配置と描画。状態を変えない。import は `js/view/` の中と `js/looks/` だけ（型の参照は JSDoc の `import()` で行う）。
*   `js/looks/`: 見え方の値だけ。何も import しない。
*   `js/scenes/`: 入力を受け、ルール層・anim・view をつなぐ。`draw` で状態を変えず、`update` で描かない。時間は `update(dt)` の `dt` と `draw` の `time.gameTime` だけを使う。
*   全ファイルの先頭に責務定義（3行以内）、全関数・型に JSDoc を書く。`oz/` は編集せず、`oz/src/` は読まない。

**ファイル**
*   `Game.js`: ゲーム全体の状態と、各ファイルの決まりの呼び出し。待つ札については状態と呼び出しだけを持ち、行き先の決まりは書かない。
*   `jokerReturn.js`: 攻防の後まで待つ札の行き先（どの順で・どこへ・残りの回数）を決める。ここだけ。
*   `heroAfter.js`: 放った後の行き先の表、放った札のうちどれを待たせるか、控えに戻る抽選。英雄の識別子で分岐しない。
*   `heroes.js`: 英雄の表と効き目。戻る確率は `heroReturnChanceOf`。同じ枠のジョーカーが何枚あっても、**効き目**は1回分（`heroCardIndexOf`）。
*   `card.js`: `isJoker`・`heroSlotOf`。`hand.js`: 控えの枠（`isEmptySlot`・`hasCardInSlot`）。
*   `joker.js`: ジョーカーの数字と場所の数え。`jokerDeck.js`: 山札に入れる位置・戻る抽選・取り除く。
*   `upgradeEffects.js`: 強化の効き方の表。種類の識別子で分岐しない。`upgradeBoosts.js`: 足し分（戻れる回数は `jokerReturnLimitOf`）。
*   `suspendData.js`: 中断データの形・確かめ・復元。`planningResults.js`: 段取りの操作の結果の型だけ。`debugControls.js`: DEBUG の操作。
*   `planningMotion.js`: 操作の前後の写しから、札の移動・めくれを組み立てる。放った札は扱わない。
*   `orbTrack.js`: 放つ1回分の玉の記録と時刻の式。`CharmShow` も使う。`releaseShow.js`: 放つ演出全体の管理。`startBattle` で攻防のたびに作り直される。
*   `boardAnimator.js`: 盤面の動きを1つだけ持つ。`animConfig.js`: 演出の時間の設定。
*   `boardView.js`・`battleShowView.js`: 盤面・攻防の演出の最上段を描く順の取りまとめ。`orbView.js`・`handView.js`・`cardView.js`・`deckView.js`: それぞれの見た目。
*   `BoardScene.js`: 盤面のシーン。`BattleShowScene.js`: 攻防の演出のシーン（次のフェーズ・3択へ進め、保存する）。`boardSelection.js`: 選択と `BoardUi`。`boardFlow.js`: 段階の管理（`boardIdle` が真になるまで TURN・READY・攻防へ進まない）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   2章「ジョーカー」の行: `jokerReturn.js` の説明「攻防の後に控えへ戻る札（残りの回数・どれが待つか・どこへ戻るか）」を、「攻防の後まで待つ札の行き先（どの順で・どこへ・残りの回数）」に直す。
*   2章「英雄」の行: `heroAfter.js` の説明「放った後の行き先と控えに戻る抽選」を、「放った後の行き先の表・待たせる札・控えに戻る抽選」に直す。
*   フォルダの追加・import の向きの変更はなし。
*   待つ札の見せ方の新しいファイル（動き `js/anim/waitingCards.js`、配置 `js/view/waitingCardLayout.js`、描画 `js/view/waitingCardView.js`、見え方の値 `js/looks/waitingCardLooks.js`）を2章に載せる必要があるかを、タスク9で資料の記載方針に照らして確かめる。

## 3. タスクリスト
*   [x] タスク1: 待つ札を並びに広げ、行き先を攻防の後に決める（ルール層と、それを読む所）
    *   **監査** : あり（ルール層のロジックと状態の変更、ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/rules/jokerReturn.js` :（更新）
        *   `./js/rules/heroAfter.js` :（更新）
        *   `./js/rules/Game.js` :（更新）
        *   `./js/rules/joker.js` :（更新）
        *   `./js/rules/jokerDeck.js` :（更新）
        *   `./js/rules/upgradeEffects.js` :（更新）
        *   `./js/rules/upgrades.js` :（更新。`clearUpgrades` などのコメントだけ）
        *   `./js/rules/suspendData.js` :（更新）
        *   `./js/rules/planningResults.js` :（更新）
        *   `./js/rules/debugControls.js` :（更新。コメントだけ）
        *   `./js/rules/heroes.js` :（更新。コメントだけ）
        *   `./js/anim/planningMotion.js` :（更新）
        *   `./js/anim/animConfig.js` :（更新）
        *   `./js/scenes/BoardScene.js` :（更新）
    *   **作業内容** :
        *   要件1・2・6・7 の設計のとおり、`waitingJokers`・`sendReleasedCards`・`drawsBackToHand`・`settleWaiting`・`settleWaitingJokers`・`settledJokers`・`ReleaseResult.waiting`・`discardCount(exceptIds)` を作り、要件6の表の所を全部直す。
        *   `releaseColumn` では、`ReleaseResult.waiting` の `hero` を、`this.heroes` を更新する前に取る。
        *   `sendReleasedCards` が `returned`・`lock` を返さなくなるので、`planningMotion.js` の `addReturn`・`buildJokerReturnMotion`、`animConfig.js` の `heroReturnDelayMs`、`BoardScene.onNextPhase` の `returnedJoker` を読む所も、このタスクで消す。`handLocks` は空の配列のまま残し、タスク2で消す。
        *   タスク1の後からタスク6までは、中央の札も控えへ戻る動きも出ない（戻った札は控えに直接現れる）。Error は出ない。
        *   変えたファイルの責務定義とコメントを今の形に直す。`heroes.js` は 229 行付近の行き先の説明、`heroReturnChanceOf`、`heroCardIndexOf`（「控えに戻る札はこの1枚だけ」は成り立たなくなる）。`upgradeEffects.js` は「ジョーカーを足すの行より前に置く」の理由がなくなるので消す（表の並びは変えない）。
        *   `node --input-type=module --check`・`node tools/check.mjs`・`node tools/checkIds.mjs` を通す。
        *   JSDoc コメントの記載漏れがないことを確認する。4章のタスク1を記載する。開発資料に影響があれば『開発資料の更新予定』へ追記する（資料本体は直さない）。
*   [x] タスク2: 控えのロックを消す
    *   **監査** : あり（状態と操作の判定の変更、ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/rules/Game.js` :（更新）
        *   `./js/rules/heroAfter.js` :（更新）
        *   `./js/rules/jokerDeck.js` :（更新。コメントだけ）
        *   `./js/rules/suspendData.js` :（更新。コメントだけ）
        *   `./js/scenes/boardSelection.js` :（更新）
        *   `./js/view/boardView.js` :（更新）
        *   `./js/view/handView.js` :（更新）
    *   **作業内容** :
        *   要件3の設計のとおり、`handLocks`・`lockedHandSlots`・`isLockedSlot`・`lockedSlotsOf`・`lockedSlots`・`LOCK_TINT_*` と、使わなくなった import を消す。`canSelectHandSlot` はロック以外の条件を変えない。
        *   ロックの説明のコメントを消す。`columnMarks.js` の `locks` には触らない。
        *   `js/` を `handLocks|lockedHandSlots|isLockedSlot|lockedSlots|LOCK_TINT|heroReturnDelayMs|returnedJoker|waitingJoker\b` で grep し、残りがないことを確かめる（`config.js` のコメントはタスク8で直す）。`drawCardTint` は残す。
        *   検証コマンド3つを通す。
        *   JSDoc コメントの記載漏れがないことを確認する。4章のタスク2を記載する。開発資料に影響があれば『開発資料の更新予定』へ追記する。
*   [x] タスク3: ルール層を Node で確かめる
    *   **監査** : なし（リポジトリのコードを変えない確かめだけ。不具合が見つかって直したときは「あり」に変え、直したファイルを対象ファイルに足す）
    *   **対象ファイル** :
        *   なし（スクリプトはリポジトリの外の一時フォルダに置き、リポジトリに残さない）
    *   **作業内容** :
        *   REQ「実装の後に Node で確かめること」の5項目を、種を決めた乱数で確かめる。
            1. 英雄の札が1・2・3枚の形で、放つ・捨てる・総攻撃・攻防・3択を多く進め、どの操作の後でも、山札・捨て札・列・控え・待つ札を合わせた id が重なりなく全部そろう。
            2. 待つ札がある間に、DEBUG の「ジョーカーを1枚追加」・「すべて外す」・2人目の英雄の入れ替えをしても、1 が通り、その後の攻防の後の処理で Error にならない。
            3. 放ったターンに山札が作り直されても、その英雄は山札に入らず、作り直しの回数も 0 のまま。
            4. ターンの始まり・3択・クリアの報酬の保存を書き出して読み戻し、読み捨てにならない。クリアの報酬は待つ札が2枚以上の形でも見る。
            5. 武道家の戻る割合が、控えが空いているとき表の値（Lv1 で 30%、Lv5 で 80%）に近い。控えが埋まっていれば戻らず、乱数を呼ばない。
        *   加えて、行き先の順（武道家より先に別の英雄を放っても武道家の抽選が先・自分の抽選で戻っても回数を使わない・1ターンに「すぐ戻る」は1枚まで・空きがなければ回数を使わない）と、魅了の束が待たずに捨て札へ入ることを確かめる。
        *   試した回数・種・結果の数字を4章に書く。確かめられなかった項目があれば、できなかったと書く。
        *   JSDoc コメントの記載漏れがないことを確認する（コードを直したときだけ）。4章のタスク3を記載する。開発資料に影響があれば『開発資料の更新予定』へ追記する。
*   [x] タスク4: 中央の札の配置・見え方・時間の設定と、描く関数を作る
    *   **監査** : あり（新しい描画の仕組み。盤面と攻防の演出の両方が使う）
    *   **対象ファイル** :
        *   `./js/looks/waitingCardLooks.js` :（新規）
        *   `./js/view/waitingCardLayout.js` :（新規）
        *   `./js/view/waitingCardView.js` :（新規）
        *   `./js/anim/animConfig.js` :（更新）
    *   **作業内容** :
        *   要件4の「配置・見え方・時間の設定」「描く処理」のとおりに作る。描く処理の中に寸法・色・時間を直書きしない。まだどこからも呼ばない。
        *   `placesFor(1)`〜`placesFor(3)` が REQ の表の値になること、3枚目の下端に揺れと光を足しても y 466 に届かないこと、行動のゲージの左端のブロック（4〜6個のとき）に掛からないことを Node で確かめ、4章に書く。
        *   検証コマンド3つを通す。
        *   JSDoc コメントの記載漏れがないことを確認する。4章のタスク4を記載する。開発資料に影響があれば『開発資料の更新予定』へ追記する。
*   [x] タスク5: 中央の札の動きと、動き始めの時刻を作る
    *   **監査** : あり（新しい仕組み。`CharmShow` も使う `orbTrack.js` を変える）
    *   **対象ファイル** :
        *   `./js/anim/waitingCards.js` :（新規）
        *   `./js/anim/orbTrack.js` :（更新）
        *   `./js/anim/releaseShow.js` :（更新）
        *   `./js/view/orbView.js` :（更新）
    *   **作業内容** :
        *   要件4の「動き始める時刻」「中央の札の管理」のとおりに作る。
        *   `holdUntil` は「`cards` の最後」ではなく「最後に**玉になる**札」の `convertAt` で求める（玉にならない札を `cards` に入れるため）。`segment: null` の札を、玉・式・連鎖の音の計算に入れない。
        *   魅了の放つ結果は `waiting` が空なので、`CharmShow` の見え方が変わらないことを確かめる。
        *   このタスクの終わりでは `WaitingCards` をまだ盤面につながない。玉にならない英雄の札だけは、放った瞬間ではなく `departAt` まで列に残るようになる。
        *   Node で、右の列の札が先に動き始める総攻撃（例: 左の列は5枚目が英雄、右の列は一番下が英雄）を `ReleaseShow` から `WaitingCards` まで通して進め、右の列の札が先に中央へ入っても、左の列の札が左・手前へ差し込まれ、並びが `ids` の順になることを確かめ、4章に書く。3枚で、間へ差し込まれる形も見る。
        *   Node で、玉にならない札の `departAt` を、1つ下が玉になる札・1つ下も玉にならない札・下に玉になる札がない、の3つの形で確かめ、4章に書く。
        *   Node で、玉にならない英雄だけの束（1枚・2枚）を `ReleaseShow` の `start` → `update` で細かく進め、`departuresInLastUpdate()` がその札を1枚につきちょうど1回返すこと、列の札が `view` の `cards` から消える `update` と同じ回に、`join` で `WaitingCards` へ入ること（どちらにも無い回・両方にある回がない）を確かめ、4章に書く。
        *   Node で、1枚・2枚・3枚の `join`、途中の `join`、`sync`、`leave`、`clear` を進め、位置・倍率・光が跳ばないこと、`pendingIds` が着いた時に空になること、`rest` と `moving` の中身が要件4のとおり（向かう・去る途中は `moving`、寄る途中と揺れは `rest`。同じ札が両方に入らない）であることを確かめ、4章に書く。検証コマンド3つを通す。
        *   JSDoc コメントの記載漏れがないことを確認する。4章のタスク5を記載する。開発資料に影響があれば『開発資料の更新予定』へ追記する。
*   [x] タスク6: 盤面につなぐ
    *   **監査** : あり（描く順の変更、ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/scenes/BoardScene.js` :（更新）
        *   `./js/view/boardView.js` :（更新）
    *   **作業内容** :
        *   `BoardScene`: `init` で `WaitingCards` と配置を作る。`update` の先頭で `sync`、`releaseShow.update` の直後に `departuresInLastUpdate()` を `join` へ渡し（どちらにも `game.waitingJokers` の id の並びを渡す）、続けて `waitingCards.update` を呼び、その後に `boardIdle` を求める（`!waitingCards.isBusy()` を足す）。`onNextPhase` の、魅了がないときの早い戻りより前で `leave` を呼ぶ。`draw` で `look(time.gameTime)` を `drawBoard` へ渡す。`onPointer` の条件は変えない。
        *   `boardView.js`: 要件4の「描く順」に入れ替え、`rest` は中央の札の層、`moving` は `anim.flying` と同じ所で描く。`pendingIds` を控えの `hiddenIds` と `discardCount(exceptIds)` に渡す。捨て札へ飛ぶ途中の札が一番上にある山札は裏で描く。
        *   吹き出し・人数・予告・最上部のゲージどうしの前後と、山札・捨て札の当たる範囲は変えない。
        *   このタスクの終わりでは、攻防の演出の間だけ中央の札の上の部分（y 360 より上）が隠れ、敵を倒した後も札が残る。どちらもタスク7で直す（Error は出ない）。
        *   検証コマンド3つを通す。
        *   JSDoc コメントの記載漏れがないことを確認する。4章のタスク6を記載する。開発資料に影響があれば『開発資料の更新予定』へ追記する。
*   [x] タスク7: 攻防の演出につなぐ
    *   **監査** : あり（2つのシーンの描き分け、ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/scenes/BattleShowScene.js` :（更新）
        *   `./js/view/battleShowView.js` :（更新）
        *   `./js/scenes/BoardScene.js` :（更新）
    *   **作業内容** :
        *   要件4の「攻防の演出の間」のとおりに、`BoardScene.startBattle` から `WaitingCards` を渡し、演出のシーンが `rest` を描く。描いているかを答える口を作り、`goToNextPhase`・`goToUpgradeChoice` で `popScene` を呼ぶ前に偽にする。`BoardScene.draw` は、演出のシーンがなければ、または描いていなければ、`rest` を描く（`moving` は条件なしで描く）。
        *   `update` で `director.isFinished()` になり、`result.defeat` か `result.outcome` が null でなければ `waitingCards.clear()` を呼ぶ。結果・報酬・3択の画面を積む前に消えることを確かめる。
        *   行動のゲージのラベルを、暗幕が出ていない間は中央の札より前に、出ている間は今どおり最後に描く。
        *   段取り → 攻防の演出 → 次のターン、の各フレームで、札を描くシーンがちょうど1つであることを、呼ばれる順をたどって確かめ、4章に書く。検証コマンド3つを通す。
        *   JSDoc コメントの記載漏れがないことを確認する。4章のタスク7を記載する。開発資料に影響があれば『開発資料の更新予定』へ追記する。
*   [x] タスク8: 残りのコメントと `memo` を今の形に直す
    *   **監査** : なし（コメントと `memo` の文だけ。値と画面の文は変えない）
    *   **対象ファイル** :
        *   `./js/rules/config.js` :（更新。172・213・215・563・581 行付近のコメント。172 は「控えに戻ったら `settleWaitingJoker` で 1 足し」を、改名した `settleWaitingJokers` で「ジョーカーがすぐ戻る」を使ったときだけ 1 足す形にする）
        *   `./js/scenes/boardFlow.js` :（更新。`update` のコメントの段階4「控えに戻るジョーカーが着いてから」を、待っていた英雄の札が捨て札・控えに着いてから、の形にする。コメントだけ）
        *   `./js/view/deckView.js` :（更新。`drawDiscard` の `count`「ルール層の値。放った時点で増える」を、待っている英雄と、捨て札へ去る途中の札を数えない値、の形にする。コメントだけ）
        *   `./js/master/heroes.js` :（更新。武道家の行の `memo`）
        *   `./js/master/heroSkills.js` :（更新。`hand_return_chance` の5行の `memo`）
        *   `./js/anim/orbTrack.js`・`./js/anim/releaseShow.js`・`./js/view/orbView.js` :（更新。タスク5の監査の指摘。コメントと JSDoc だけ）
    *   **作業内容** :
        *   「放った瞬間に控えへ戻る」「ロック」を、「攻防の後に、控えに空きがあれば確率で控えに戻る」の形に直す。
        *   `js/` を `放った瞬間|放った時点|ロック|待っている札|すぐ戻る|控えに戻る|settleWaitingJoker\b` で grep し、前の形を前提にした文と、改名前の関数名が残っていないことを確かめる（今の形に合う文・画面の文・混乱の列のロックはそのまま残す）。残っていれば、そのファイルを対象ファイルに足して直し、4章に書く。
        *   検証コマンド3つを通す。
        *   JSDoc コメントの記載漏れがないことを確認する。4章のタスク8を記載する。開発資料に影響があれば『開発資料の更新予定』へ追記する。
*   [x] タスク9: 開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する（固定タスク）
    *   **監査** : なし（資料の反映だけ）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新。このタスクだけの例外）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、資料の冒頭の記載方針に従って反映する。Phase の番号・経緯は書かない。
        *   2章の「ジョーカー」の行（`jokerReturn.js`）と「英雄」の行（`heroAfter.js`）が、変えた後の持ち主と合うかを、実コードの責務定義と見比べて必ず確かめる。
        *   4章のタスク9を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 待つ札を並びに広げ、行き先を攻防の後に決める（ルール層と、それを読む所）
*   **作業内容** :
    *   `heroAfter.js`: `sendReleasedCards(cards, discard, toEnemy)` に縮め、待つ札の位置の並びを返す形にした。`drawsBackToHand(hero, config, random)` を追加。`jokerReturn.js` への import を削除。`isLockedSlot`・`lockedSlotsOf` はタスク2まで残した。
    *   `jokerReturn.js`: `settleWaiting(waiting, hand, discard, heroes, config, returnsLeft, random)` を設計の順（抽選・すぐ戻る・捨て札）で作り直し、型 `WaitingMove` を定義した。`canWait`・`waitingIndexOf`・`dropWaiting` を削除。
    *   `Game.js`: `waitingJokers`・`settleWaitingJokers()`・`discardCount(exceptIds = [])`・`ReleaseResult.waiting`（`hero` は `this.heroes` の更新前に取る）・`NextPhaseResult.settledJokers`。`handLocks` は足す所がなくなり、空のまま残している。
    *   `joker.js`・`jokerDeck.js`・`suspendData.js`・`upgradeEffects.js`: 要件6の表のとおり並びで扱う形にした。`planningResults.js`: `returned` を `waiting` に置き換えた。
    *   `upgrades.js`・`debugControls.js`・`heroes.js`: コメントだけ直した。
    *   `planningMotion.js`: `addReturn`・`buildJokerReturnMotion` と、`addReturn` だけが使っていた `addTween` の `delay` 引数を削除。`animConfig.js`: `heroReturnDelayMs` を削除。`BoardScene.js`: `returnedJoker` を読む所と import を削除。
    *   検証: 変えた `.js` の構文チェック、`node tools/check.mjs`、`node tools/checkIds.mjs` はいずれも合格。Node で、ジョーカー1枚を放つと `waiting` に入り捨て札の枚数に数えないこと、`settleWaitingJokers` の後に捨て札へ入ることを1通りだけ確かめた（詳しい確認はタスク3）。
    *   diff監査の指摘でコメントだけを修正（処理は変えない）: `animConfig.js` の責務定義から消した設定「控えに戻る札の動き始め」を削除。`heroAfter.js` の `HERO_AFTERS` と `heroes.js` の型の表のコメントに、魅了で敵についた束は待たずに捨て札へ入ることを追記。構文チェックと `node tools/check.mjs` は合格。

### タスク2: 控えのロックを消す
*   **作業内容** :
    *   `Game.js`: `handLocks`・`lockedHandSlots()` と、`beginUpgradeChoice`・`advancePhase` の空に戻す行を削除。`canSelectHandSlot` はロックの判定だけを外した。
    *   `heroAfter.js`: `isLockedSlot`・`lockedSlotsOf` と、使わなくなった `hasCardInSlot` の import を削除。
    *   `boardSelection.js`・`boardView.js`: `BoardUi.lockedHandSlots` と控えへの受け渡しを削除。
    *   `handView.js`: `lockedSlots`・`LOCK_TINT_*`・暗く描く処理・`drawCardTint` の import を削除（`cardView.js` の `drawCardTint` は残る）。
    *   `jokerDeck.js`・`suspendData.js`: ロックの説明のコメントの行を削除。ほかの上記ファイルの責務定義・コメントからもロックの記述を消した。
    *   検証: 変えた `.js` の構文チェック、`node tools/check.mjs`、`node tools/checkIds.mjs` はいずれも合格。指定の grep で残るのは `config.js` の 215 行（`Game.handLocks`。タスク8で直す）だけ。

### タスク3: ルール層を Node で確かめる
*   **作業内容** :
    *   リポジトリの外の一時フォルダのスクリプト（`verify_task3.mjs`）で、ルール層だけを Node（v24）で動かした。全部の確かめを通り、不具合は見つからなかった。コードは変えていないので、監査は「なし」のまま。
    *   1（札がそろう）・2（DEBUG の操作）: ゲームの種 1〜150（テスト側の乱数の種は 1000000＋ゲームの種）で 1500 手ずつ。英雄の札が1枚の形から始め、「ジョーカーを1枚追加」・「英雄を2種類同時に選べる」の有無の4つの形と、総攻撃・控えの枠の強化を混ぜた。
        *   毎回の確かめ 490,887 回で、山札・捨て札・列・控え・待つ札の id が重なりなく全部そろい、`jokerState` と場所が合い、待つ札は作り直しの回数 0・数字は未定だった。
        *   操作の数: 放った列 46,214（待つ札1枚 14,956・2枚 1,103・3枚 53）、総攻撃 4,493、捨てる 7,977、攻防 29,229、3択 4,237。
        *   待つ札がある間の DEBUG: ジョーカーを1枚追加 291、すべて外す 564、2人目の入れ替え 466（待っている2人目の札が取り除かれたのは 30）。その後の攻防の後の処理で Error なし。
        *   2人目の入れ替えは、始まりの場面の外なので `heroRoster.open` を一時的に立てて呼んだ（画面の流れでは、待つ札がある間に入れ替えは開かない）。
        *   多く放つために、ジョーカーを列へ直接移す準備（15,908 回）と、DEBUG の城の HP・敵の HP・兵のゲージ・ACT 移動を混ぜた。
    *   3（作り直し）: 2000 回放ち（種 1〜2000）、同じターンのうちに山札を捨て札へ空けて作り直す操作を6回ずつ（作り直し計 12,000 回）。待つ札は山札に入らず、回数は 0 のままだった。上のランダムの中でも、待つ札がある放ちで作り直しが起きたのは 138 回。
    *   4（中断データ）: 書き出して JSON を通して読み戻し、読み捨てがなく、戻したゲームを書き出し直すと同じになった。
        *   ランダムの中: ターンの始まり（新規 447・始まりの場面 4,683・次のターン 24,664）、3択 4,237、クリアの報酬 211（待つ札 0枚 100・1枚 85・2枚 22・3枚 4）。
        *   追加（種 1〜400）: 最後のボスをクリアする攻防から報酬を保存（待つ札 0枚 100・1枚 100・2枚 136・3枚 64）。英雄を選んだ後の保存も読めた。
    *   5（武道家の割合。テスト側の乱数の種 4000000、各 100,000 回）: Lv1 29.95%（表 30%）・Lv2 40.09%（40%）・Lv3 49.97%（50%）・Lv4 60.18%（60%）・Lv5 80.12%（80%）。控えが埋まっていると、戻った回数 0・乱数の呼び出し 0。放つ→攻防→次のフェーズの道でも各 4,000 回で Lv1 30.7%・Lv5 80.1%。
    *   行き先の順（放った順と、結果の枠。`null` は捨て札。すべて期待どおり）:
        *   見習い→武道家・空き1・抽選当たり: `[null, 0]`、回数 0（後に放った武道家の抽選が先）。
        *   見習い→武道家・空き1・抽選外れ: `[0, null]`、回数 1（放った順で最初の1枚が「すぐ戻る」）。
        *   見習い→武道家・空き2・当たり: `[1, 0]`、回数 1（武道家は自分の抽選、見習いが「すぐ戻る」）。
        *   武道家→見習い・空き2・当たり: `[0, 1]`、回数 1。
        *   「すぐ戻る」の強化なし・空き2・当たり: `[null, 0]`、回数 0（自分の抽選は回数を使わない）。
        *   武道家でない2人・空き2: `[0, null]`、回数 1（1ターンに1枚まで）。
        *   空き0: `[null, null]`、回数 0、乱数の呼び出し 0。
    *   魅了の束（`releaseColumn(c, false, true)`）: `waiting` は空で、ジョーカーは捨て札へ入った。

### タスク4: 中央の札の配置・見え方・時間の設定と、描く関数を作る
*   **作業内容** :
    *   `js/view/waitingCardLayout.js`（新規）: `createWaitingCardLayout(layout)` が `placesFor(count)` を返す。1枚の値は `{ x, y, w, h, scale }`（`y` は揺れを含まない。`scale` は 0.8）。大きさは `layout.card`、上端は `layout.actionGauge.band.y - 28`、中央は `layout.screen.width / 2` から求める。`count` が 0 以下なら空。倍率・上への距離・ずらしはこのファイルの定数。
    *   `js/looks/waitingCardLooks.js`（新規）: `WAITING_CARD_LOOKS`（光の色 `#fff3a0`・広がり 9px・1段の濃さ 0.14・4段・角の半径 7、揺れ ±3px）。
    *   `js/view/waitingCardView.js`（新規）: `drawWaitingCards(ctx, cards, faceOf)`。`cards` は放った順の `{ card, hero, x, y, w, h, scale, glow }` で、後ろから描く。1枚ごとに光（`glow` は濃さの割合 0〜1）→ 札の順。札は `translate` と `scale` の中で `drawCardFace(0, 0, w / scale, h / scale)`。`hero` があれば `faceOf` の値の `hero` より優先する。揺れは描く側では足さない（渡された `y` のまま）。
    *   `js/anim/animConfig.js`: `waitingCardMoveMs` 300・`waitingCardShiftMs` 180・`waitingCardLeaveMs` 300・`waitingCardSwayMs` 1800 を足し、型と先頭の責務定義も直した。
    *   まだどこからも呼んでいない。
*   **Node で確かめたこと**（`createLayout` を 720×1280・列4本と5本で呼んだ。結果は同じ）
    *   `placesFor(1)` = (320, 332)、`placesFor(2)` = (286, 332)・(354, 336)、`placesFor(3)` = (252, 332)・(320, 336)・(388, 340)。どれも 80×112。REQ の表と一致。
    *   3枚目の下端は 340 + 112 = 452。揺れ 3 と光 9 を足して 464 で、山札の表の上端 466 に届かない。
    *   行動のゲージの左端のブロックの右端は、4個 184・5個 149.6・6個 126.7。3枚のときの光の左端 243 より左で、掛からない。
    *   検証コマンド: 4ファイルの構文チェック・`node tools/check.mjs`・`node tools/checkIds.mjs` は合格。

### タスク5: 中央の札の動きと、動き始めの時刻を作る
*   **作業内容** :
    *   `orbTrack.js`: `OrbCard` に `departAt`・`hero` を足し、内部の関数 `addWaitingCards` で待つ札の時刻を記録した。玉にならない待つ札は `segment: null`（`convertAt` は `departAt` と同じ値）で、`cards` の束の順の位置へ差し込む（もとからある札の並びは変えない）。`holdUntil` は玉になる札の最後の `convertAt`（玉になる札がなければ放った時刻）で、値は今までと同じ。`endTime` には `departAt` を含める。`OrbCardLook` に `hero`（待たない札は null）を足した。
    *   `releaseShow.js`: 別の並び `departing` と、`departuresInLastUpdate()`（`{ card, rect, hero }` の並び）を足した。
    *   `orbView.js`: `drawReleaseCards` は、札が `hero` を持てば `faceOf` の値より優先する。
    *   `waitingCards.js`（新規）: `WaitingCards`（`join`・`sync`・`leave`・`clear`・`update`・`isBusy`・`look`）。`leave` に渡す `moves` は `{ card, rect }` の並び（行き先の矩形はシーンが求める）。`ids` は待つ札の id（数値）の配列、`pendingIds` も id の配列。
        *   向かう・寄る動きは `easeOutCubic`、去る動きは `easeInOutQuad`。向かう途中で位置が変わったら、残りの時間（`waitingCardShiftMs` より短ければ `waitingCardShiftMs`）で新しい位置へ向かう。
        *   揺れは全部の札が同じ位相で、割合は光の濃さ `glow` と同じ値。
        *   `join` は、同じ id の札が去る途中で残っていれば、新しい札で置き換える（去る途中の 300ms の間に同じ札をまた放った場合）。
    *   まだ盤面につないでいない。
*   **Node で確かめたこと**（リポジトリの外のスクリプト `t5/v.mjs`。放つ結果は手で組み、配置は実物の `releaseGeometry`・`createWaitingCardLayout`。全部通った）
    *   総攻撃で右の列が先に動き始める形: 左の列の5枚目が英雄・右の列の一番下が英雄では、中央の並び（`ids` の番号）が `1` → `01`。3枚では `0` → `02` → `012`（後から着く右端の前ではなく、間へ差し込まれる）。`rest`・`moving` の中も、それぞれ `ids` の順。
    *   玉にならない札の `departAt`（放った時刻からの ms）: 1つ下が玉になる札は 160（下の札の `convertAt`）、1つ下も玉にならない札は 160（2つ下の札の値）、下に玉になる札がない・玉にならない札だけの束は 120（`orbStartDelayMs`）。玉にならない札だけの束の `holdUntil` は 0、`endTime` は 120。どの形も `chainTimes` の数は玉になる札の数。
    *   玉にならない英雄だけの束（1枚・2枚）を、`dt` 1・16.666・50・120・500ms で `start` → `update` → `join` と進めた。`departuresInLastUpdate()` は1枚につきちょうど1回で、どの回も札は `view` の `cards` と `WaitingCards` の片方だけにあった。
    *   待つ札がない束（魅了）: 変える前の `orbTrack.js` と、`holdUntil`・`endTime`・`chainTimes`・7ms ごとの見た目が同じ（増えた `hero: null` を除く）。`CharmShow` の見え方は変わらない。
    *   `WaitingCards`: 1・2・3枚の `join`、向かう途中の `join`（`moving` のまま行き先が変わる）、変化のない `sync`（何もしない）、札を減らす `sync`、`leave`（全部が `moving`、`pendingIds` が入り、着くと空になる）、`leave` 中の `sync`・`join`、`clear` を進めた。4ms ごとの変化の最大は x 10.5px・y 20.2px（動き出しの速さ）・倍率 0.008・光 0.04 で、跳びはない。`rest` と `moving` に同じ札が入ることはない。
    *   検証コマンド: 4ファイルの構文チェック・`node tools/check.mjs`・`node tools/checkIds.mjs` は合格。

### タスク6: 盤面につなぐ
*   **作業内容** :
    *   `BoardScene.js`: `init` で `WaitingCards` と `createWaitingCardLayout(this.layout)` を作る。`update` の先頭（3択・報酬の画面を積んで戻る前）で `sync`、`releaseShow.update` の直後に `departuresInLastUpdate()` を `join`、続けて `update`。`boardIdle` に `!waitingCards.isBusy()` を足した。`onNextPhase` は `stolenActions` を入れた直後（歌の魅了を防いだ・魅了がないときの早い戻りより前）に、`next.settledJokers` を行き先の矩形（捨て札か控えの枠）にして `leave` へ渡す。`draw` は `look(time.gameTime)` を `drawBoard` の最後の引数へ渡す。`onPointer` の条件は変えていない。
    *   `boardView.js`: `drawBoard` に引数 `waiting` を足し、描く順を要件4のとおりに入れ替えた（行動のゲージ → 持ち上がっていない山札・捨て札 → `rest` → 吹き出し → 人数 → 予告 → 最上部のゲージ → 持ち上がっている山札 → 列）。`moving` は燃えて飛ぶ札の後・玉と式の前。`pendingIds` は控えの `hiddenIds` と `discardCount` に渡し、山札の一番上がその札なら裏で描く（`drawDeck` の `flip` に裏向き・横幅1を渡す。持ち上げた札も出さない）。`deckView.js` は変えていない。
*   **`leave` と `sync([])` の順（タスク5の監査の指摘）**
    1.  `waitingJokers` を空にするのは `Game.settleWaitingJokers` だけで、呼ぶのは `advancePhase` の先頭と `beginUpgradeChoice`。
    2.  ふつうの道: `BattleShowScene.update` → `goToNextPhase` → `game.startNextPhase()`（ここで空になる）→ `saveSuspend` → `onNextPhase(next)`（`BoardScene.onNextPhase` → `leave`）→ `Engine.popScene()`。全部が1回の同期の呼び出しの中で、この順に並ぶ。
    3.  `update` は最前面のシーンだけに呼ばれ（`oz/ENGINE_API.md` 7章）、演出のシーンが載っている間は `BoardScene.update`（`sync`）は呼ばれない。シーンを外したフレームは残りのティックが回らない（同8章）。最初の `sync([])` は `leave` の後になり、去る途中の札は `sync` の対象外なので、札は動いて着く。
    4.  敵を倒した道: `goToUpgradeChoice` は `beginUpgradeChoice`（空になる）→ `popScene` → `pushScene(3択)` を同じ入力の中で続けて呼ぶ。`leave` は呼ばれず、3択を選んで盤面へ戻った最初の `sync([])` で札が動かずに消える。タスク7の `clear()`（敵を倒した時点で消す）が先になるので、完成後は問題にならない。
    *   この順の決まりは `onNextPhase` のドキュメントコメントにも書いた。
*   **検証**: 変えた2ファイルの構文チェック、`node tools/check.mjs`、`node tools/checkIds.mjs` はいずれも合格。画面は動かしていない（目視は未確認）。

### タスク7: 攻防の演出につなぐ
*   **作業内容** :
    *   `BoardScene.js`: `startBattle` で `BattleShowScene` に `waitingCards` を渡す。`draw` は、`this.battleShow?.drawsWaitingCards()` が真の間だけ `rest` を空にして `drawBoard` へ渡す（`moving` と `pendingIds` はいつも渡す）。
    *   `BattleShowScene.js`: 受け取りの `waitingCards`、描いているかの印 `waitingCardsShown`、答える口 `drawsWaitingCards()` を足した。`goToNextPhase`・`goToUpgradeChoice` は `popScene` の直前に印を偽にする。`update` の演出が終わった1回だけの区画で、`result.outcome` か `result.defeat` が null でなければ `waitingCards.clear()`（結果の画面を積むより前。報酬・3択の画面は、その後のタップで積む）。`draw` は `rest` と行動のゲージのラベルの値を `drawBattleShow` へ渡す。
    *   `battleShowView.js`: `drawBattleShow` に引数 `waitingCards`・`gaugeLabel` を足した。`drawStageOverlay` の直後にラベル → 札の順で描き、敵を倒した暗幕が出る間だけラベルを暗幕の後に描く。札の表の値は盤面の山札・控えと同じ（`cardTotal`・`jokerHero`）。
    *   コメント: `onNextPhase` の説明に待つ札を行き先へ動かす役目を足し、`BoardScene.draw` の「drawBoard の最後の引数へ渡し」（穴掘り）を「drawBoard の引数へ渡し」に直した。
*   **札を描くシーン（呼ばれる順をたどった結果）**: `pushScene` は積んだ時に `init`、`popScene` はすぐ外し、操作のあったフレームは残りのティックが回らずに `draw` が来る（`oz/ENGINE_API.md` 7・8章）。
    1.  段取り: `battleShow` は null → 盤面が描く。
    2.  攻防に入るフレーム（`BoardScene.update` → `startBattle` → `pushScene`）と演出の間: 印は真 → 演出のシーンだけが描く（盤面は `rest` が空）。
    3.  敵を倒した・決着: 演出のシーンの `update` で `clear()` → 同じフレームから、どちらにも札がない（暗幕・案内と同時）。
    4.  次のターンへ進むフレーム: `startNextPhase` → `onNextPhase`（`leave` で全部が `moving` になる）→ 印が偽 → `popScene`。`draw` は盤面だけで、`this.battleShow` は残っているが印が偽なので盤面が描く。`leave` した直後の位置と揺れは、留まっていた値と同じ。
    5.  次の `update` 以後: `battleShow` は null → 盤面が描く。
    *   札があるフレームは、どれも描くシーンがちょうど1つ。
*   **検証**: 変えた3ファイルの構文チェック、`node tools/check.mjs`、`node tools/checkIds.mjs` はいずれも合格。画面は動かしていない（目視は未確認）。

### タスク8: 残りのコメントと `memo` を今の形に直す
*   **作業内容** :
    *   `config.js`: `jokerReturnsUsed` を足す時点を「ジョーカーがすぐ戻る」を使ったときの `settleWaitingJokers` に直した。行き先を足すときに見直す所を今の関数（`sendReleasedCards`・`settleWaiting`・`releaseColumn`・`settleWaitingJokers`・`BoardScene.onNextPhase`）にした。中断データの説明の控えのロックを、待つ札の保存の扱いに置き換えた。`after` と `handReturnChances` の説明を攻防の後の形にした。
    *   `boardFlow.js`・`deckView.js`: コメントを作業内容の形に直した。
    *   `heroes.js`・`heroSkills.js`: 武道家の `memo`（1行と5行）を攻防の後の形にした。値は変えていない。
    *   `orbTrack.js`・`releaseShow.js`・`orbView.js`: `OrbCardLook`・`ReleaseOrbsLook.cards`・`ReleaseLook.cards`・`drawReleaseCards` の説明に、中央へ動き始める前の玉にならない待つ札も入ることを足した。`ReleaseShow.add` の `@param result` に `waiting` を足し、待つ札を `departing` に足すことを1行書いた。
    *   指定の語の grep で残るのは、今の形に合う文・画面の文・強化の名前と、「ブロック」などの別の語だけ。改名前の `settleWaitingJoker` と控えのロックの記述は残っていない。
    *   検証: 変えた8ファイルの構文チェック、`node tools/check.mjs`、`node tools/checkIds.mjs` はいずれも合格。

### タスク9: 開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` を3か所直した。
        *   2章「ジョーカー」の行: `jokerReturn.js` の説明を「攻防の後まで待つ札の行き先（どの順で・どこへ・残りの回数）」にした。`jokerReturn.js` の責務定義と一致する。
        *   2章「英雄」の行: `heroAfter.js` の説明を「放った後の行き先の表・待たせる札・控えに戻る抽選」にした。`heroAfter.js` の責務定義と一致する（待たせる札を決めるのは `sendReleasedCards`、行き先は `jokerReturn.js`）。
        *   1章 `js/looks/` の行: 「待つ札」を足した（タスク4の監査の指摘）。理由: 記載方針の1章はフォルダごとの責務を書く所で、この行は括弧の中に見え方の対象を並べている。待つ札の見え方（`waitingCardLooks.js`）は、敵・城・兵・予告の札・盤面の印・列の火のどれにも当たらないので、足さないと行がフォルダの中身と合わなくなる。ファイル名は書かず、対象の語を1つ足すだけにした。
    *   新しい4ファイル（`waitingCards.js`・`waitingCardLayout.js`・`waitingCardView.js`・`waitingCardLooks.js`）は2章に載せなかった。どれも1つのファイルだけで決めるもので、記載方針ではそれは2章に挙げない。持ち主はソースの責務定義にある。
    *   1章の import の向きは変えていない。新しい4ファイルの import は今の行の範囲内。
    *   本文（1章から）は約4,100字で、目安の5,000字以内。

## 5. 懸念事項・要確認ポイント
**実コードで分かったこと**
* REQ の【今の作り】は「放った札は玉に変わる時刻まで列に描かれる（ジョーカーも同じ）」とするが、玉にならない札（同じ枠の2枚目のジョーカー、兵も効き目も出ない商人・予言者・エルフ・結界師など）は、今は放った瞬間に消える。計画を止めるほどの食い違いではないと判断し、動き始める時刻を要件4のように決めた。
* 乱数を呼ぶ時点が変わる（武道家の抽選が、放った時から攻防の後になる）。同じ種・同じ操作でも、更新の前と後では以後の展開が変わる。中断データの読み戻しは食い違わない。

**タスク1の実装で分かったこと・注意点**
* ロックを前提にしたコメントのうち、`jokerDeck.js` の `removeJokerCards`、`Game.beginUpgradeChoice`・`advancePhase`、`heroAfter.js` のロックの判定は、タスク2で消す前提でそのまま残した。`config.js` の `settleWaitingJoker` の記述はタスク8で直す。
* `settleWaiting` は控えに戻る抽選の英雄を、行き先を決める時点の `heroes[heroSlotOf(card)]` で引く。抽選の乱数は、空き枠がある札の分だけ放った順に呼ばれる。この順や条件を変えると、同じ種の展開が変わる。
* `Game.waitingJokers` は `jokerDeck.js` の `removeJokerCards` が同じ配列を書き換える（`discard` と同じ扱い）。

**タスク2の実装で分かったこと・注意点**
* `config.js` に控えのロックの記述が残っている（215 行の `Game.handLocks` の中断データの説明と、`after` の `'hand'` の「放った瞬間に…ロックされる」の説明）。後者は指定の grep の語に当たらないので、タスク8では「ロック」でも grep する。

**タスク3の確かめで分かったこと・注意点**
* 控えの初めの枠は1なので、「空きが2つ以上」の形（1ターンに2枚が控えへ戻る）は、控えの枠の強化を取ったときだけ起きる。テストプレイで確かめるときは先に枠を足す。
* 確かめたのはルール層だけ。シーンが呼ぶ順（保存の時点など）は、`Game` の公開の操作を同じ順で呼んで真似た。画面の動きはタスク4〜7の後に目で確かめる。

**タスク4の実装で分かったこと・注意点**
* `drawWaitingCards` は画面ではまだ動かしていない。光の濃さと色、縮めた札の文字の読みやすさは、タスク6・7の後に目で確かめる。
* 光の広がり（`glowSpread`）か揺れ（`swayPx`）を大きくすると、3枚目の下端が山札の表（y 466）に届く。余りは 2px。
* 後から放った札の光は、先に放った札より奥に描く（1枚ごとに光 → 札を後ろから描くため）。手前の札の光は、奥の札の上に薄く掛かる。
* `placesFor` の `scale` は、中央の札の倍率を `js/anim/` へ渡すための値（`js/anim/` は `js/view/` を import しない）。

**計画の時点で決めたこと（違っていれば直す）**
* 捨て札へ飛ぶ途中の札が、補充で山札の一番上に戻ったときは、着くまでその山札を裏で見せる。
* 中央へ向かう途中と去る途中の札は、REQ の「動いている札」に当たるとみなし、敵の吹き出し・持ち上がった山札・英雄の説明の窓より手前に描く（動いている短い間だけ）。
* DEBUG で段取り中に3択を出したときは、行き先を決める処理を通らないので、待つ札は待ったままにする。
* 光の色・広がり・濃さ、揺れの周期、動く時間は初期値で、試遊で決め直す。

**目視で確認してほしい所**
* 3枚並んだときに、3人の絵・予告・攻防が見やすいか。残りの行動1つが見えるか（常時の行動の強化を取った形でも）。
* 中央へ向かう途中の札は、中央の札より手前に描く。先に放った札が中央にあると、後から放った札は着く瞬間に奥へ入り、重なり（約12px）の前後が切り替わる。気になるか。
* 総攻撃で右の列の英雄が先に中央へ着き、後から左の列の英雄が左・手前へ差し込まれるとき、先に着いた札が右へ寄る動きが見づらくないか。
* 予言者で3つ目・4つ目の山札が持ち上がったとき（上がる途中・戻る途中を含む）、中央の札より手前に出るか。
* 魔王の吹き出しが中央の札より手前に出るか。
* 敵を倒したとき、暗幕と同時に札が消え、「タップで次へ」が読めるか。
* 攻防の演出に入る時と、盤面へ戻る時に、札が跳んだり消えたりしないか。
* 控えが2枠以上のとき、戻った札が着く瞬間に文字の大きさが跳ばないか。

**【関係する範囲】の外で読んだファイルと理由**
* `oz/README.md`・`oz/ENGINE_API.md`: シーンを積む・外す操作の後の `update` と `draw` の順を確かめるため。
* `js/scenes/UpgradeChoiceScene.js`・`js/scenes/clearRewardFlow.js`: 3択・報酬の画面に札が残らないかを確かめるため。
* `js/anim/charmShow.js`・`js/anim/deckPeek.js`・`js/anim/columnSettle.js`・`js/anim/battleDirector.js`・`js/anim/easing.js`: `orbTrack.js` のほかの使い手、山札の持ち上がり、演出の終わりの時刻、動きの前例を確かめるため。
* `js/view/` の `actionGaugeView.js`・`enemyLineLayout.js`・`enemyLineView.js`・`heroTipLayout.js`・`handLayout.js`・`bannerLayout.js`・`troopCountView.js`・`endureView.js`・`chantView.js`: 描く順と重なり、配置の作り方の前例を確かめるため。
* `js/rules/upgradeOffer.js`・`js/master/upgrades.js`・`tools/checkIds.mjs`: 3択の抽選と強化の表の並びの決まり、検査の中身を確かめるため。

**タスク6の注意点**
* `goToNextPhase` の順（次のフェーズへ進める → `onNextPhase` → `popScene`）を変える、または `advancePhase` を呼ぶ道を足すときは、`waitingCards.leave` が盤面の次の `update` より先になることを保つ。
* 捨て札へ飛ぶ途中の札が、山札の一番上ではなく予言者の持ち上げた札（2枚目以降）に入った場合は隠していないが、去る途中は盤面を操作できないので起きない。
* 目視の確認を勧める所: 持ち上がっていない山札の重なりは、吹き出し・人数・予告より奥に描く順に変わった。予言者の常駐で山札を選んだ瞬間と閉じた瞬間に、その山札の描く層が切り替わるので、ちらつきがないか。

**タスク7の注意点**
* 列から捨て札へ飛ぶ札と火の絵は y 466 より上を通らないので、中央の札（下端は揺れを含めて 455）とは重ならない。
* 行動のゲージのラベルは、演出の間も盤面と同じく、敵の吹き出し・人数の表示・予告などより奥になった（前は最後に描いていた）。敵を倒した暗幕が出る間だけは最後に描く。
* 演出のシーンを外す道を足すときは、`popScene` の前に `waitingCardsShown` を偽にする（偽にしないと、外したフレームだけ札が消える）。
* クリアの報酬の道は、`clear()` の後も `waitingJokers` が残るが、行き先は結果の画面だけなので盤面には出ない。DEBUG で段取り中に出した報酬は `clear()` を通らず、戻った後も待つ札は中央に残る（まだ待っているので正しい）。

**タスク9の注意点**
* `js/looks/` に、1章の行の括弧のどれにも当たらない見え方の値を足すときは、その行に対象の語を足す。

**タスク5の注意点**
* 玉にならない英雄の札だけの束は、`holdUntil` を延ばさないので、放ってから列の札が中央へ動き始めるまでの 120ms は操作を止めない。その間に同じ列へ札を置くと、残って描かれている英雄の札が上に重なって見える（120ms だけ）。
* タスク6では、`departuresInLastUpdate()` は `update` のたびに入れ替わるので、`releaseShow.update` の直後に毎回読む。`startBattle` で `releaseShow` は作り直されるが、`isBusy()` が真の間は `departAt` を過ぎていないため、`boardIdle` を待つ限り取りこぼさない。
* 目視の確認を勧める所（タスク6の後）: 列から中央への動きの速さ、向かう途中で別の札が加わった時の寄り方、総攻撃で後から左の札が差し込まれる見え方。

**タスク8の注意点**
* `orbTrack.js`・`orbView.js` の先頭の責務定義の「玉に変わる前の札」は、指定の4か所の外なので変えていない（玉にならない待つ札も含めて読む）。

**テストプレイの結果**
* 2026-12-24、発注者にテストプレイを依頼し、「OK」の返答を受けた。不具合の報告と、値の変更の依頼はない。

**持ち越し（通しの監査の観点外メモ。この作業では直していない）**
* DEBUG で段取り中に3択を出して強化を選ぶと、`onNextPhase` を通らないので、待っている札は動く演出なしで中央から消える（行き先はルール層で正しく決まる。ふつうの遊びでは起きない）。
* `js/rules/Game.js` の242行付近の「ジョーカーが控えに戻った回数」は `jokerReturnsUsed` のことで、武道家の抽選で戻った分は数えない。212行付近の「すぐ戻るジョーカーで控えに戻った回数」にそろえると誤解が減る。
