# RES: 作業計画・作業レポート (Interrupt) : 計算だけで通しプレイを回す道具（攻め手・通常・守り手の3人の比べを基本に、難しさの山谷を表と CSV で出す）
* 参照元REQ: `./_log/req/261230_1802_Interrupt_自動プレイの道具.md`

## 1. 作業目的
ゲームのルール層（`js/rules/`）を画面なしの Node で動かし、決まった遊び手に何回も通しで遊ばせて、難しさの山谷を Markdown の表と CSV で出す開発用のコマンド `node tools/autoPlay.mjs` を足す。引数なしで、攻守の傾向だけが違う3人（攻め手 0・通常 50・守り手 100）を同じ種の組で比べる。ゲームの動きと値（`js/`・`assets/`・`oz/`・`index.html`）は一切変えない。

## 2. アーキテクチャ設計

### 要件0: ファイルの分け方と、全部のタスクで守ること
| ファイル | 単一の責務 | 主な公開の口 |
| --- | --- | --- |
| `tools/autoPlay.mjs` | 入口。引数を読み、回を配り、表と CSV を出す順だけを持つ。先頭のコメントに使い方を全部書く | （なし） |
| `tools/autoPlay/args.mjs` | 引数の解釈・確かめ・使い方の文・条件の型 | `parseArgs(argv)`・`USAGE` |
| `tools/autoPlay/playView.mjs` | 人に見える物だけを持つゲームの写し（見えない札・本物の乱数・種を持たない）と、その写しの写し | `viewOf(game)`・`copyView(view)` |
| `tools/autoPlay/moves.mjs` | できる手の並びと、手を写し・本物に行うこと | `movesOf(view)`・`viewAfter(view, move)`・`playMove(game, move)` |
| `tools/autoPlay/playerValues.mjs` | 遊び手の考え方の値（重み）と、攻守の傾向から重みを作ること | `PLAYER_VALUES`・`weightsOf(bias)` |
| `tools/autoPlay/estimate.mjs` | 写し1つの「攻防の後の見込み」の点 | `estimate(view, weights, memo)`・`columnGainsOf(view, c, memo)` |
| `tools/autoPlay/player.mjs` | 次の1手を選ぶ（読み 0・1）と、性格の型 `PlayStyle` | `chooseMove(view, style, random, memo)` |
| `tools/autoPlay/heroPick.mjs` | 始めの英雄の記録を作ることと、ステージの始めの英雄の選び | `startRecordOf(heroes)`・`pickHeroes(game, recordRows, prefer)` |
| `tools/autoPlay/upgradePick.mjs` | 3択の選び（順はこのファイルの1か所だけ） | `EFFECT_ORDER`・`pickUpgrade(game)` |
| `tools/autoPlay/afterFall.mjs` | 城が落ちた敵を倒した扱いにする（道具が本物の `Game` を直接書き換えるのはここだけ） | `passFallenBattle(game)` |
| `tools/autoPlay/run.mjs` | 1回の通しの進行と記録 | `playRun(task, watch)`・型 `RunTask`・`RunResult`・`RunRow`・`StageRow` |
| `tools/autoPlay/pool.mjs` | 回を分けて同時に動かし、頼んだ順に結果を並べる | `runTasks(tasks, jobs, onProgress)` |
| `tools/autoPlay/worker.mjs` | 1つのスレッドの入口（受けた `RunTask` を `playRun` に渡して返すだけ） | （なし） |
| `tools/autoPlay/totals.mjs` | `RunRow`・`StageRow` の並びから表の数字を求める | `compareTotalsOf(...)`・`styleTotalsOf(...)` |
| `tools/autoPlay/report.mjs` | 条件と集計から標準出力の Markdown の全文を作る | `reportText(...)` |
| `tools/autoPlay/csv.mjs` | 行の並びを CSV にして書き出す | `writeCsv(folder, runRows, stageRows)` |

* import してよいのは `js/rules/`・`js/master/`・`node:*`・`tools/autoPlay/` の中だけ。`oz`・`js/scenes/`・`js/view/`・`js/anim/`・`js/looks/` は import しない（型の参照も `js/rules/` だけ）。`js/master/` は読む必要がないので import しない（★・効き方は `RULES.upgrades` にある）。
* ルールの判定・計算（置けるか・放つ量・攻防・激昂・金貨の換算・ステージの区切り・英雄の休み）は必ずルール層を呼ぶ。ゲームの値（ステージの数・数字の幅・見習い勇者の識別子・強さの最大など）は `RULES` か関数から取り、直書きしない。
* `Math.random` は使わない。時間（`performance.now`）は、かかった時間を標準エラーに出すためだけに使い、結果・表・CSV に入れない。
* 全部のファイルの最先頭に責務定義（3行以内の JSDoc）、全部の関数・型・定数に JSDoc を書く。

### 要件1: コマンド
* `parseArgs(argv)` は `{ conditions }` か `{ error: 理由の文 }` を返す（例外を投げない）。`error` のとき、入口は標準エラーに理由と `USAGE` を出し、`process.exitCode = 1` で終わる。
* `conditions` の型 `Conditions`: `{ runs, seed, heroes: {id, level}[], prefer: string[], styles: PlayStyle[], jobs, csv: string|null }`。`styles` は、`--bias` があれば1人、なければ攻守 0・50・100 の3人（どれも同じ `depth`）。
* 確かめ: `--runs`・`--jobs` は 1 以上の整数、`--seed` は `/^\d{8}$/`、`--bias` は 0〜100 の整数、`--depth` は `0` か `1`、`--csv` は値が要る（`--` で始まる値は誤り）。`--heroes` は `id:レベル` の並びで、知らない id・1 未満・`RULES.heroes[id].maxLevel` を超えるレベル・同じ id が2回は誤り。`--prefer` は知らない id・同じ id が2回が誤り（まだ仲間でない英雄は書いてよい。仲間になったら使う）。知らない引数・同じ引数が2回・値の欠けも誤り。英雄の誤りでは、使える id の一覧（`id 名前 上限`）も出す。
* 既定: 種 `20260101`、`--jobs` は `Math.max(1, Math.floor(os.availableParallelism() / 2))`、`--depth` 1、回数は要件8。
* 標準出力の先頭に条件（回数・種の始めと終わり・始めの英雄・優先・攻守・読み）を出す。`--jobs`・`--csv` の場所・かかった時間・進み具合は標準エラーだけに出す（標準出力を `--jobs` で変えないため）。

### 要件2: 1回の通し（`run.mjs`）
* `RunTask` = `{ seed, style, heroes, prefer }`（`postMessage` で渡せる値だけ）。回の番号 i の種は `conditions.seed + i`。ゲームは `new Game({ rng: createRng(rngStateOfSeed(seed)), seed, hero: selectedHeroOf(record) })`。遊び手の乱数は別に `createRng(rngStateOfSeed(seed + 2 ** 40))` で作る（ずらす数は名前付きの定数にし、意味を書く）。
* 進行（この順を変えない。手本は `BoardScene`・`BattleShowScene`・`UpgradeChoiceScene` で、読むだけ）:
  1. ステージの始め: `pickHeroes(game, heroRecordRows(record, RULES), prefer)` → `watch.onTurnStart` → `game.beginStageBattle()`。
  2. 段取り: `while (!game.isOutOfActions())` の間、`viewOf(game)` → `chooseMove` → `playMove(game, move)`。手がない・本物で行えない（`null` が返る）ときは Error。
  3. `game.canReleaseMarked()` なら `game.releaseMarked()` → 攻防の前の城の HP を控える → `game.resolveBattle()`（`null` なら Error）。
  4. 落ちた（`result.outcome === 'lose'`）なら記録し、`passFallenBattle(game)`（要件6）。
  5. `game.takeBossExp(heroExpGainsOf(record, RULES))` の返り値があれば `grantHeroExp`。
  6. `game.canStartNextPhase()` なら `game.startNextPhase()` → `watch.onTurnStart` → 2 へ（変身もこの道）。
  7. `game.stage === 'over'`（クリアの決着）か、最後のステージ（`game.actPlace().finalStage`）なら終わる。
  8. `game.beginUpgradeChoice(heroRaisesOf(record, RULES))` → `game.upgradeOffer.heroGift` があれば `grantHero` → `game.chooseUpgrade(pickUpgrade(game))` → `game.settleHero(heroRecordRows(record, RULES))` → 1 へ。
* 記録（`record`）は回ごとに `startRecordOf` で新しく作り、回の外に何も持ち出さない。
* 1つのステージのターン数が `MAX_STAGE_TURNS`（100）に達しても終わらず、次のターンを始めようとしたら `status: 'cutoff'` で止める。進行の全体を `try` で包み、Error は `status: 'error'` と文・ステージ・ターンにして返す（投げない）。
* `watch`（省ける。確かめ用の口で、結果を変えない）: `onTurnStart(game)`、`beforeMove(game, think)`（`think(gameLike)` は、遊び手の乱数の今の状態の写しを使って、その回と同じ性格で `chooseMove(viewOf(gameLike), …)` を行う）。
* 記録する行:
  * `RunRow`: `bias, depth, seed, status('clear'|'fell'|'cutoff'|'error'), fallStage, fallEnemy, reach, turnsToFall, opsToFall, stagesAfterFall, turnsAfterFall, newbiePower, newbieBrave, newbieMaxed, errorStage, errorTurn, errorMessage`。`reach` は落ちたステージの通しの番号、クリアは `totalStagesOf(RULES.acts) + 1`。`turnsToFall`・`opsToFall` は落ちた攻防まで（クリアならクリアまで）。操作の数は `playMove` 1回で 1（ひとりでに放つ `releaseMarked` は数えない）。`stagesAfterFall` は、同じ回の `after` の行のうち `continued` でない行の数（変身の後だけの戦いは、1つのステージとして数えない）。`turnsAfterFall` は、同じ回の `after` の行の全部（`continued` の行を含む）の `turns` の和（落ちた後に過ごしたターンを漏らさない）。クリアの回はどちらも 0。
  * `StageRow`: `bias, depth, seed, status（その回の結果）, part('before'|'after'), stage, act, actStage, enemy（始めの姿）, won, turns, rage, castleLost, castleMax, fellEnemies（落ちたときの敵の並び）, heroes（枠ごとの id）, heroReleases（枠ごとの放った回数）, continued`。
  * 初めて落ちたのが変身の前だったときは、そこで `before` の行を閉じ、変身の後を同じステージの `after` の行（`continued: true`）に分ける（落ちる前と後を混ぜないため）。100 ターンの数えは2つの行を合わせる。
  * `castleLost` は、攻防ごとの `Math.max(0, 攻防の前の HP − 攻防の後の HP)` の和（`passFallenBattle` の前の値で数える）。`castleMax` はその行の始めの `game.castle.maxHp`。`rage` はどれかのターンで `game.enemyRage().enraged` が真。
  * 英雄の放った回数は、`release`・`releaseAll`（列ごと）・`releaseMarked` の結果の `waiting` にいる `hero.heroId` を、放つ1回につき英雄ごとに 1 と数える（同じ英雄の札が2枚あっても 1。魅了で敵につく分は数えない）。
  * 見習い勇者（`RULES.startHero.id`）の最後の値: 枠にいればその状態、いなければ `game.heroRoster.appearances[id] ?? 0` と記録のレベルで状態を作り、強さは `heroPowerOf`、勇者になったかは `game.heroRows(...)` の行の `formId !== id`、強さが最大（100）に届いたかは `lastFormNameOf(spec, appearances) !== null`。

### 要件3: 英雄の選び（`heroPick.mjs`）
* `startRecordOf(heroes)`: `initialHeroRecord(RULES)` に、`--heroes` の英雄を `setHeroUnlocked` → `setHeroLevel` で足す。
* 使える英雄は、`game.heroRows(recordRows, slot)` を使える枠（`0 … game.heroSlotCount() − 1`）ごとに作り、どれかの枠で `pickable` が真の行（`pickable` は「ほかの枠で選ばれていない」も見るので、枠ごとの答えを合わせると「解放済みで休んでいない」になる。休みを自分で数え直さない）。
* 並べ方: `--prefer` があればその順で使える最初の英雄、いなければ見習い勇者。なければ★の高い順 → レベルの高い順 → 一覧の順。2つ目の枠は1つ目の英雄を除いて同じ決まり。`--prefer` のときは、使える英雄がいなければ見習い勇者、それも1つ目で使っていれば空。
* 替え方: 今の枠と同じなら何もしない。2つ目の枠の英雄が望みと違えば先に `changeHero(1, null, rows)` で空にし、1つ目 → 2つ目の順に `changeHero` で入れる（2人が入れ替わるときも通る順）。`changeHero` が `false` なら Error。

### 要件4: 3択の選び（`upgradePick.mjs`）
* `game.offerCards()` に `'repair'` があり、`castle.hp < currentMaxHpOf(castle) / 2` なら `'repair'`。
* ほかは、強化の札を「★の高い順（`RULES.upgrades[id].star`。道中の強化は `null` で全部同じ）→ `EFFECT_ORDER` の順 → 札の上から」で選ぶ。通常の3択と ACT バフをこの1つの並べ方で扱う（表の種類で分けない）。強化の札がなければ `'repair'`。
* `EFFECT_ORDER`（REQ の順を効き方の識別子にしたもの。`UPGRADE_EFFECTS` の 23 種と過不足なし）: `steadyActions, cardAll, comboBoost, autoTroop, castleShield, cardSuit, actionChance, castleMaxHp, victoryHeal, eliteChance, elitePower, cardRank, allSuitsBoost, battleActions, handSlot, heroSlot, extraJoker, castleEndure, freeHold, columnSlot, jokerReturn, releaseAll, ailmentGuard`。
* 一覧にない効き方は一番後ろとして扱い、名前を `RunResult.unknownEffects` に入れて返す。出力の終わりに1行で出す（なければ出さない）。

### 要件5: 遊び手
**見えない物を持たせない作り（`playView.mjs`）**
* 遊び手（`player.mjs`・`estimate.mjs`・`moves.mjs` の `movesOf`）は、本物の `Game` を受け取らず `viewOf(game)` の写しだけを受け取る。写しは次のとおり。
  * 山札: 札ごとに見えている札（`game.visibleCards(d)` と、予言者が見せる `game.peekCards(d)`）だけを順に入れ、その下に「中身の分からない札」の印の札 `{ id: 負の数, suit: 山札のスート, rank: null }` を1枚だけ置く。印の札があるので写しの山札は空にならず、補充も戻る抽選も起きない。残りの見えている枚数を `known[d]` に持ち、取るたびに 1 減らす。`known[d]` が 0 の山札は手の並びに出さない。
  * 捨て札は空。`rng`・`seed` は `null`。`random` は写しごとの決まった数列（0.5 から黄金比の小数部ずつ足して 1 で割った余り。精鋭の数が確率どおりの割合に近くなり、本物の乱数にも運にも頼らない）。
  * 写し方は `{ __proto__: Game.prototype, ...source }` で浅く写し、その場で書き換わる入れ物（`decks` と各 `cards`・`discard`・`columns` の各列・`hand`・`gauges`・`waitingJokers`・`enemy`・`castle`）だけを新しくする。`structuredClone` と `Object.assign(Object.create(…))` は遅いので使わない（試作では `Object.assign` の形より約 2 倍速い）。
  * `config` は、`upgrades` を取った強化だけにした設定に替える（取っていない強化は合計が 0 なので答えは同じで、ルール層が強化の一覧を毎回たどる時間が減る。試作では1回の通しで結果が同じだった。タスク2の確かめで、替えない設定と同じ手になることをもう一度見る）。
  * 敵の予告と状態のうち、段取りの間に画面に出ない物は、`viewOf` が写しに入れない（`resolveEnemyBattle` が読む物もあるので、「遊び手が読まない」では足りない）。外す項目は次の3つで、この一覧と理由を `playView.mjs` の JSDoc に書く。

    | 外す項目 | 写しでの形 | 理由 |
    | --- | --- | --- |
    | `enemy.intent.beguile`（魅了（小）で奪う人数。セイレーンのふつうの攻撃） | 項目ごと取り除いた新しい予告にする | 抽選はターンの始めに済むが、画面は攻防の演出の「魅了！」まで見せない。攻防の計算（`BATTLE_INPUTS` の `beguile`）が読むので、残すと見込みの点に出る |
    | `enemy.behaviorState`（次に溜める・歌い出すなどまでの数え、抽選済みの量） | `createBehaviorState(敵の設定の behavior)` の初めの値に替える | 先の行動が分かる。攻防の計算の答えには使われない。この中で画面に出るのは数え下ろし（巨人などの「あとN」。`game.attackCountdown()` が `behaviorState` から求める。予告の側にはない）だけだが、遊び手は使わない。このため写しで `attackCountdown()` は呼ばない（初めの値からでは正しい答えにならない） |
    | `enemy.siege.untilNext`（次の攻城兵器が出るまでのターン） | `null` に替える（`siege` が `null` の敵はそのまま） | 抽選済みの先の出来事。今出ている兵器 `engine` は画面に出るので残す |

  * 残す項目（実コードで、画面に出ると確かめた物）: 予告の `kind`・`variant`・`amount`・`defense`・`minions`・`upcoming`・`mark`・`stock`・`strikeOrder`・`evade`・`petrify`・`bites`・`regenIn`・`rally`・`dig`・`chant`・`breakLine`・`death`・`revenge`・`meteor`（予告の札 `intentCards.js` か、始まりの文字 `battleText.js` の `enemyActionText`）。`burn` は技の名前と「敵情報」の説明で分かり、燃える枚数と列は攻防で抽選するので予告には答えが入っていない。`baseAmount`・`bitePercent`・`spendStock`・`flatAmount`・`fromLegion`・`deepWound`・`charmed` は、出ている量と技の名前から決まる計算用の値。敵の状態の `hp`・`parts`・`minions`・`siege.engine`・`stone`・`charm`・`legion`・`burrow`・`columnFires`・`study`・`embers`・`learned` は盤面か「敵情報」に出る。`defenseStock`・`stone.thawIn`・`stolenActions`・`lines` は、それまでに見えた出来事から分かる数え。
  * 予告か敵の状態に項目が増えたら、画面に出るかを見て、出ない物をこの一覧に足す（これも JSDoc に書く）。
* 魅了（小）は、起きるかもしれないことも見込みに入れない。写しで `startNextPhase` を呼ばない。

**手の並び（`moves.mjs`）**: 手は `{ op, args }`。`place`・`discardTop`・`hold`・`placeFromHand`・`moveRun`・`release`・`releaseAll`。できるかは `placeableColumns`・`canDiscard`・`canHold`・`handPlaceableColumns`・`runStart`・`runTargetColumns`・`canRelease`・`canReleaseAll` が答える。結果が同じになる手だけを1つにする。
* **空の列**: 次の3つが全部同じ空の列どうしの中だけ、一番左の1つにする（違えば別の手として出す）。
  1. 火があるか（`isColumnOnFire(enemy.columnFires, c)`）。火の列に置いた札は燃えて捨て札へ行く。
  2. ひとりでに放つ印の列か（`columnMark()` の列で、`marksRelease(kind)` が真）。印は列の番号に付いたままで、行動を使い切るとその列の束が放たれる。
  3. 列の並び順が効くとき（列を選び直す印 `marksFollow(kind)` が出ている、または `hasReleaseAll()` が真）は、その列より左にある空でない列の数。♫ の印は枚数も合計も同じなら左の列に付き、総攻撃は左の列から順に放つ（残り火などで、放つ順により残る兵が変わる）。
* **空の列への `moveRun`**: 列の番号が替わるだけで結果が同じときは出さない。次のどれかに当たれば出す（移す先は、上のとおり組ごとに1つ）。
  * 元の列か移す先が、ひとりでに放つ印の列（印の列から束を逃がせる）。
  * 移す先に火がある（束が燃える）。
  * 列の並び順が効くときで、移すと空でない列どうしの順が変わる。
  * 束が列の一部だけ（`runStart(c)` が 0 より大きい）、または束がジョーカーだけで数字が決まっている（空の列へ移すと数字が未定に戻る）。
  * ほかの手が1つもないときだけは、省いた移動のうち最初の1つを出す（修正タスク1）。
* **控えの空き枠**: 最初の1つだけ（枠の番号で変わる決まりはない。英雄の常駐は控えにあるかだけ、札の順は置いた順 `handOrder` で決まる）。
* 次のターンの始めに付く印の列も、同点なら左の列になるが、このターンの見込みの点に入らないので見分けない。

**性格の型 `PlayStyle`** = `{ bias: 0〜100 の整数, depth: 0|1 }`。種類を足すときはこの型に足す（今は2つだけ）。

**重み（`playerValues.mjs`）**: 攻守で変わる重みは「0・50・100 の3点」で持ち、間は直線で結ぶ（`weightsOf(bias)`）。始めの値は、リポジトリの外の試作で決めた次の値。

| 名前 | 0 | 50 | 100 | 意味 |
| --- | --- | --- | --- | --- |
| `castle` | 0 | 1.1 | 2.0 | 城の HP 1 の重み（0 は予告の攻撃を見ない） |
| `fall` | 0 | 120 | 200 | 城が落ちる見込みの重さ |
| `shieldStock` | 0 | 0.5 | 0.9 | 列に育てた盾 1 の重み |
| `healStock` | 0 | 0.35 | 0.65 | 列に育てたハンマー 1 の重み |

攻守で変わらない値: `attack` 1（敵に与えたダメージ 1）、`kill` 14（敵を倒す）、`side` 0.6（軍勢・兵器・穴掘りに当てた量 1）、`action` 4.5（次のターンの行動 1）、`coin` 0.7（残った金貨 1）、`coinStock` 0.8（列の金貨 1）、`goods` 1.2（弓兵・罠 1）、`keep` 0.86（列に残す量を次のターンの値に直す割合）、`smallStock` 0.25（放つ手間に見合わない小さい束の割合）、`shieldCap` 12・`threatCap` 1.1・`overShield` 0.15（備える盾の上限 = max(12, 盾で備える量 × 1.1)、超えた分の割合）、`threatStock` 1.6（先の大きい攻撃があるときの、備えるゲージのうち「備える量 × `threatCap`」までの倍率）、`threatRoll` 0.5（量が予告に出ない溜めの、次の攻撃の目安を幅のどこに見るか。0 が一番弱い・0.5 が真ん中・1 に近いほど強い。0 以上 1 未満）、`revengeWithin` 2（復讐の剣に備え始める残りのターン数。残りが 1 以上この数以下のとき備える）、`lowCastle` 0.8（城の HP が減っているほど重くする強さ）、`open` 0.5（次に置ける数字の広さ）、`hand` 1（控えの札1枚）、`reveal` 0.05（新しい札を見る手を先にする差）、`firsts` 8（1手目に残す手の数）、`releaseAt` 18・`lastReleaseAt` 9（読み 0 が束を放つ境目）、`healNow` 0.5（読み 0 が放つ列を選ぶときの、直せる HP 1 の重み。`castle` にかける割合）、`charmLoss` 0.5（魅了の印の列にある剣・盾 1 を、敵に渡す損として数える重み。`castle` にかける割合）。それぞれの意味をコメントに書く。

**見込みの点（`estimate.mjs`）** = 攻防の分 + 列に残る分 + 盤面の分
* 攻防の分（同じターンの中では `memo` に覚える。キーは、ゲージ・精鋭の数と上振れ・陣地の英雄の数・守り／先制／返しの有無・弓兵と罠の数・枠ごとの英雄の出た回数・列と控えにあるジョーカーの id（控えは置いた順）・石像と残り火の中身・ひとりでに放つ列の札の id・燃える予告のときは列ごとの枚数）:
  * ひとりでに放つ印（`marksRelease(columnMark().kind)`）があれば、写しで `actionsLeft = 0` にして `releaseMarked()` してから計算する。
  * `resolveEnemyBattle(写し).calc` を使う（攻防の計算を書き写さない）。与えたダメージ = 攻防の前の敵の HP − `calc.enemyHp`。
  * 落ちない: `castle × (攻防の後の城の HP − 前の HP) × (1 + lowCastle × (1 − 小さい方の HP / 最大 HP))` を足す。
  * 落ちる（`calc.outcome === 'lose'`）: 城の HP と最大 HP を大きく足した写しでもう一度計算し、減る量 `short` を求めて `−(fall + castle × short)`、与えたダメージは 0 とする（どうしても足りないときも、足りない量が少ない手を選べるようにする）。`castle` が 0 の遊び手は、落ちなかったときの計算をそのまま使う（予告の攻撃を見ない）。
  * 倒したら `kill`。倒していなければ、メテオを溜めている間は与えたダメージで減る分に `castle × 0.5`、デス詠唱は中断の線 `breakLine` への近さに `castle × 10`、次に襲う子（`calc.minions`）に `−castle × 0.5`（この3つの係数も `playerValues.mjs` に置く）。
  * 金貨は `computePhaseStart(写しのゲージ, config)` の `bonusActions × action + 残りの金貨 × coin`。
* 列に残る分: 列ごとに「今その列だけを放ったら増えるゲージ」（`columnGainsOf`。写しのゲージを 0・行動を 1 にし、予告の印・石像・残り火を外して `release(c)` を呼び、ゲージを読む。`memo` のキーは列の札の id と、上の英雄・ジョーカーの部分）を重みで足し、`max(値 × smallStock, 値 − action)` にする。燃える見込みの札（`calc.burned`）の割合だけ減らす。ひとりでに放つ列は数えない。魅了の印（`marksCharm`）の列は、剣と盾を敵に渡す分として `−castle × charmLoss` で数える。合計に `keep` をかける。
* 先の大きい攻撃: 次の項目のうち、**盾かハンマーで受け止められる攻撃だけ**を数え、一番大きいものを「備える量」とする。この攻防で敵を倒す見込みなら 0。どれで受け止められるかは、実コードの攻防の計算で1つずつ確かめた。

    | 項目（敵） | 備える量 | 備えるゲージ |
    | --- | --- | --- |
    | `upcoming`（巨人の振りかぶり。`chant` の印がないもの） | `upcoming.amount` | 盾 |
    | `revenge`（黒騎士。残り 1 ターン以上 `revengeWithin` ターン以下） | この攻防の後の溜まった量 `revengeStockAfter(intent.revenge, calc.events)`（この攻防で与えたダメージも溜まる） | 盾 |
    | `meteor`（魔王のチャージ。残り 1 ターン以上） | この攻防の後の量 `meteorPowerAfter(intent.meteor.power, calc.events)`（0 なら不発なので備えない） | 盾 |
    | `rally`（皇帝の構え） | 攻防の後の `enemy.legion.rally`（`resolveEnemyBattle` の返り値。この攻防で倒した軍勢は攻めてこない） | 盾 |
    | 量が予告に出ない溜め（下の表。`takeoff`・`brace` のほか） | 下の目安 | 盾 |
    | `takeoff`（グリフォンの強襲） | 下の目安 | ハンマー（修理 → 剣の順に受け、盾では止まらない） |
    | `brace`（ヒュドラの一斉攻撃） | 下の目安のうち、盾を狙う首の分だけ | 盾 |

  * **備えの対象から外す攻撃**（人には見えているが、盾を残しても受け止められない。理由を JSDoc に書く）:
    * **デス**（エルダーリッチ。`chant` の印がある予告の `upcoming`）: デスの攻防は自軍の剣・盾・修理を 0 として計算し、場の兵は全員寝返って次の子になるので、盾を育てて放つと敵が増えるだけになる。英雄の守りがあるときは攻撃の全部が守りで防がれ、やはり盾は要らない。詠唱を止めることは、中断の線 `breakLine` への近さの点（攻防の分）で別に見る。
    * **攻城兵器**（帝国軍。威力と「あとN」が札に出る）と**穴掘り**（ゴブリンキング。数と「次のターン城へ」が札に出る）: どちらも盾・修理の受け止めを通らず城へ当たる。防ぐには剣で先に壊す・倒すので、兵器・穴掘りに当てた量の点 `side` で見る。
  * **量が予告に出ない溜め**: 予告が `kind: 'windup'` で、`variant` が次の表にあるとき、次の攻撃の量の目安を求める。表は `estimate.mjs` の1か所に「`variant` → 次の攻撃の行動を作る `enemyActions.js` の関数」で持つ（敵の識別子では分けない）。溜めの次に何が来るかは、「敵情報」の説明と経験で人が知っていることで、遊び手の知識として持つ（そう JSDoc に書く）。

    | `variant` | 予告の名前（敵） | 次の攻撃を作る関数 |
    | --- | --- | --- |
    | `charge` | 溜める（狼） | `heavyAction` |
    | `inhale` | 吸い込む（サラマンダー・ドラゴン・ダークドラゴン） | `breathAction` |
    | `rage` | 怒りを溜める（猪の親） | `bigRushAction` |
    | `crouch` | 身をかがめる（ゴーレム） | `tackleAction` |
    | `takeoff` | 飛び立つ（グリフォン） | `swoopAction` |
    | `brace` | 構え（ヒュドラ） | `volleyAction`（攻防の後の首の数も渡す。下の「ヒュドラ」） |

  * 量の決め方: 写しをもう1つ作り、`random` を `() => threatRoll` に替え、敵の `hp`・`defenseStock` を `resolveEnemyBattle` の返り値の `enemy`（攻防の後の値）に替える。表の関数に、敵の設定の `behavior`・この `random`・`enemyUnitPoints()` を渡して行動を作り、`写し.intentOf(行動)` の `amount` を目安とする（ヒュドラだけは次のとおり）。幅は `RULES` の敵の設定から関数が読み、ステージの加算・激昂（`upcoming` と同じく今のターンの倍率）・ゴーレムの残った溜め・首ごとの割合はルール層がかけるので、道具に幅も式も書かない。
  * 使うのは設定の決まった幅と、画面に出ている状態だけ。本物の乱数・`behaviorState` は使わず、次の攻撃の抽選の結果は分からないままにする。もう1つの写しで求めるので、元の写しの数列も進まない。攻防の分と一緒に `memo` に覚える。
  * 対象から外す振りかぶり: `roar`（咆哮。次はふつうの爪）・`stun`（隙）・`gaze`（石化の視線。次はふつうの攻撃）・`sing`（歌い出す。次の魅了の量は敵につく束で決まり、決まった幅の強い攻撃ではない）。`gather`・`rally` と `variant` のない巨人の振りかぶりは、量が予告に出ているので上の項目で足りる。表にない `variant` は目安 0。
  * **ヒュドラ**: 首の数は、HP を攻防の後の値にした写しの `enemyHeads().count`。1本なら、次は一斉攻撃ではなく全回復の準備になるので、目安は 0（`volleyAction` も呼ばない）。2本以上なら、目安を求める「もう1つの写し」に次の3つを入れて `写し.biteTargets()` を読み、`target` が盾の首の `amount` の和を目安とする（首ごとの攻撃は `strikeOrder` を使わず、受けきれない分もほかのゲージへ回らないため。狙いの並びは道具に書かない）。入れるのは、`enemy.intent` に次の予告、`gauges` の剣・盾・修理に 1、`heroTroops` に空の並び（`biteTargets` は先頭で受け止める勇者の分を剣から引くため）。元の写しを変えないよう、`enemy` と `gauges` は新しい入れ物にする。`biteTargetsOf` は道具から直接呼ばない（呼ぶのは `Game.biteTargets()` だけ、という `enemyHeads.js` の決まり）。修理を狙う首の分は、ハンマーの倍率を足さない（列のハンマーは `healStock` で既に数えている）。
  * **備えるゲージの決め方と倍率**: ヒュドラは盾。ほかは、次の攻撃の予告の `strikeOrderOf(予告, config)` の先頭（量が予告に出ている攻撃は `config.strikeOrder` の先頭）。
    * 盾のとき: 列の盾のうち、備える量 × `threatCap` までに `threatStock` をかけ（超えた分はそのまま）、備える盾の上限を重みの表のとおり広げる。
    * ハンマーのとき: 列のハンマーのうち、備える量 × `threatCap` までに `threatStock` をかける（超えた分はそのまま）。盾には倍率をかけず、上限も `shieldCap` のままにする。
    * 備える量が 0（デスの詠唱など、外した攻撃を含む）のとき: どちらにも倍率をかけず、上限も `shieldCap` のままにする。
  * 攻守 0 は `shieldStock`・`healStock` が 0 なので、備えは点に出ない。
* 盤面の分: `RULES` の数字の幅の1つずつについて `placeableColumnIndices(写しの rankedColumns(), その数字の札, config)` の数（2 まで）を足して `open` をかける。控えの札1枚ごとに `hand`。

**読み 1（`player.mjs`）**: 残りの行動の中の**2手の組**を比べ、組の点が一番よい1手目を選ぶ。1手行うたびに（新しい札が見えるので）考え直す。
1. 1手目の全部を写しで行って点を付け、上から `firsts` 個を残す。残りの行動が 1 なら、ここで一番よい手。
2. 残した1手目ごとに、2手目の全部を写しで行って点を付ける（1手目で行動が尽きたものは、その点のまま比べる）。
3. 点から、新しい札が見えない手ほど `reveal` を引く（`place`・`hold`・`discardTop` は 0、`placeFromHand`・`moveRun` は 1 倍、`release`・`releaseAll` は 2 倍）。順だけが違う組では、札を見る手が先になる。
4. 順を入れ替えても同じになる組は片方だけ数える。**ただし省いてよいのは、両方が `place`・`hold`・`placeFromHand`・`discardTop` で、山札・列・枠が重ならないときだけ**（`release`・`moveRun` は列を空にして手の並びが変わるので省かない。試作で、放つ手まで省くと最初のボスを越える割合が 8 割から 5 割に落ちた）。順を入れ替えた組が手の並びにないとき（空の列をまとめたため）も省かない。省いた側で、もう一方の手のほうが札を見るなら、そちらを1手目にする。
* 残りの行動を全部組み合わせる形（枝を絞る幅 6）も試したが、時間が約 2.5 倍で、届き方は2手の形より伸びなかった。

**読み 0**: `release` できる列ごとに `columnGainsOf` を求め、「剣 × attack + min(予告の攻撃 − 今の盾, 盾) × castle + min(直せる HP, ハンマー) × castle × healNow + 金貨 × coinStock」が一番高い列を選ぶ。それが `releaseAt` 以上、または残りの行動が 1 で `lastReleaseAt` 以上、またはほかの手がなければ放つ。そうでなければ、放つ・総攻撃を除いた手から遊び手の乱数で1つ選ぶ。

### 要件6: 城が落ちた後（`afterFall.mjs`）
* `passFallenBattle(game)` は、決着が `'lose'` のゲームを「倒した扱い」の攻防の後に直す: `enemy.hp = 0`、`castle.hp = castle.maxHp`、`castle.lostMaxHp = 0`、`stage = 'result'`、`outcome = null`。ほかは触れない。道具が本物の `Game` を直接書き換えるのはこの関数だけで、先頭のコメントにそう書く（写しの作り方は `playView.mjs`）。
* 変身する敵は、敵の HP 0 から `Game` が次の姿を決める（`canStartNextPhase` が真になる）ので、敵の識別子で分けない。変身しない最後のステージでは、進行の 7 で終わる（クリアにしない）。
* 点・倒した数は足さない（結果に使わない）。

### 要件7: 集計と出力
* `totals.mjs` は `RunRow`・`StageRow` だけから求める（CSV と同じ行なので、CSV から同じ数字が計算し直せる）。`status` が `cutoff`・`error` の回は、両方の行ともほかの数字に入れず、回数だけ出す。
* 3人の比べの表: 列は「攻め手（0）・通常（50）・守り手（100）」、1人のときは「攻守 N」。項目は REQ の表のとおり。
  * 到達ステージの中央値は、偶数なら真ん中の2つの平均。一番先の欄は `reach` の最大で、クリアなら「クリア」。
  * クリアターンは `part = before` で `won` の行の `turns` の平均。3人とも勝ったステージは、同じ種・同じステージで3人とも `before`・`won` の行があるものだけ（1人のときは「—」）。使ったステージの数も出す。
  * 激昂に入った割合は `before` の行（落ちたステージを含む）のうち `rage` の割合。
  * 1回の通しの長さは `turnsToFall`・`opsToFall` の平均。
  * 表の下に1行: 「読み方: 守り手は激昂と時間を払っているので、少し先まで行くだけなら守りが強すぎるとは見ない。」
* 遊び手ごとの表: 全体（クリアの割合、初めて落ちたステージの分布、落ちた敵と回数。敵の回数は「初めて落ちたとき」と「落ちた後」を別の列）、ステージごと（`totalStagesOf(RULES.acts)` 行。ACT-ステージは `actPlaceOf`。「初めて落ちるまで」と「落ちた後」を別の列の組。落ちた割合は `fellEnemies` が空でない行の割合、減った城の割合は行ごとの `castleLost / castleMax` の平均）、英雄（見出しに「落ちた後を含む」。連れたステージの数は `continued` の行を数えない。放った回数は全部の行の和）。回数 0 は「—」。
  * ステージごとの表の「落ちた後」の組では、`continued` の行（変身の前で初めて落ちた回の、変身の後だけの戦い）を数えない（戦った回数・落ちた割合・減った城の割合・ターン数・激昂の全部。1ステージを通した戦いではなく、短いターン数が平均に混ざるため）。落ちた敵の種類と回数、英雄の放った回数には数える。
  * 数えなかった行の数を、その遊び手のステージごとの表の下に1行で出す（0 のときは出さない）。
* 終わりに、打ち切り・Error の回数と一覧（種・ステージ・ターン・文）、一覧にない効き方の行。回数の合計（クリア＋落ちた＋打ち切り＋Error＝回数）も出す。
* CSV は `runs.csv` と `stages.csv`。UTF-8 の BOM 付き・改行 CRLF・見出しは日本語。値にカンマ・引用符・改行があれば引用符で囲む。`runs.csv` の落ちた後のステージ数・ターン数は、要件2の決め方で `stages.csv` の行から計算し直せる。`stages.csv` の「区分」は「初めて落ちるまで」「落ちた後」。`continued` の行かが分かる列も入れる（表を CSV から計算し直せるように）。`runs.csv` には、初めて落ちるまでのターン数・操作の数と、落ちた後のステージ数・ターン数を別の列で入れる。敵・英雄は id と名前の両方、割合は計算の元の数（整数）で入れる。フォルダは `mkdirSync(folder, { recursive: true })`。

### 要件8: 速さ
* `node:worker_threads` で回ごとに分ける。`pool.mjs` は空いたスレッドに次の回を渡し、結果を頼んだ順の配列に入れる（順がスレッドに左右されない）。`resourceLimits: { maxYoungGenerationSizeMb: 64 }` を付ける。スレッド自体が壊れたら、標準エラーに出して終了コード 1。
* 試作の時間（この PC・6 スレッド・ほかのソフトが動いている状態）: 読み 1 は1回あたり約 6〜7 秒（ゲームの写し 約 10〜14 万回）、12 回 × 3 人が約 40〜55 秒。既定の回数は **12** を始めの値とし、タスク6で測って決める。100 回 × 3 人の見込みは約 5〜6 分。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./tools/`（開発用のスクリプト）、`./tools/autoPlay/`（新しいフォルダ）
*   **関連する論理クラス**: `Game`（`js/rules/Game.js`）、`resolveEnemyBattle`（`enemyBattle.js`）、`RULES`（`config.js`）、英雄の記録の純粋な関数（`heroRecord.js`）、`toSuspendData`・`readSuspendData`（`suspendData.js`。確かめのスクリプトだけが使う）

### 参照する責務
*   `tools/`: 開発用のスクリプト（実行時に読まない。役目は各ファイルの先頭）。`js/` から import されない。`tools/check.mjs` の検査は `js/` だけが対象。
*   `js/rules/`: ルール層（状態・操作・計算・設定）。import は中だけ。エンジンに触れないので Node でそのまま動く。
*   `js/rules/Game.js`: ゲーム全体の状態と操作・問い合わせ。画面と道具は、問い合わせを読み、操作を呼ぶだけで状態を変える（例外は要件6の1つの関数）。
*   `js/rules/enemyBattle.js` の `resolveEnemyBattle(game)`: 1回の攻防の計算。`game` を書き換えず、`game.random` だけを使う。
*   `js/rules/enemyActions.js`: 敵の行動の形を作る関数の持ち主。量は設定の幅と渡した乱数から決まる。`Game.intentOf(行動)`: 行動にステージの加算・激昂・溜めなどを付けて予告にする（状態は変えない）。`enemyStrike.js` の `strikeOrderOf`: 当たる順の持ち主。
*   `js/rules/enemyHeads.js`: 首の数・首ごとの噛む先の持ち主。道具は、噛む先は `Game.biteTargets()` で、首の数は `Game.enemyHeads()` で読む（`biteTargetsOf` を呼ぶのは `Game.biteTargets()` だけ）。`enemyRevenge.js` の `revengeStockAfter`・`enemyMeteor.js` の `meteorPowerAfter`: 攻防の後の溜まった量・メテオの量の持ち主。
*   `js/rules/enemyBehaviors.js` の `createBehaviorState(behavior)`: 行動の決まりの状態の初めの値。写しから `behaviorState` を外すときに使う。
*   `js/rules/columnFire.js` の `isColumnOnFire(fires, c)`: 列に残る火の決まりの持ち主。`columnMarks.js` の `marksRelease`・`marksFollow`・`marksCharm`: 列の印の種類ごとの性質の持ち主（印の列は `game.columnMark()` で読む）。
*   `js/rules/heroRecord.js`: 英雄の記録の形と書き換えの純粋な計算。`heroRoster.js`: 選べるか・休み・枠の決まりの持ち主。
*   `js/rules/upgradeOffer.js`: 3択の札の並び（`offerCards`）と修理の札を出すかの持ち主。
*   `js/rules/actPlace.js`: ACT の区切りとステージの数の持ち主。`enemyForm.js`: 変身するかの持ち主。`enemyRage.js`: 激昂の持ち主。
*   `js/rules/rng.js`: 種から作る乱数。`Math.random` は使わない。
*   ルール層に足りない口・不具合を見つけたら、直さずに 5章に書く。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（`tools/` の行は「開発用のスクリプト（役目は各ファイルの先頭）」のままで正しく、層・import の向き・責務の持ち主・ソースの引き方は変わらない。このため開発資料の反映の固定タスクは置かない。タスクの途中で影響が分かったら、ここに書き、最後に反映のタスクを足す）。

## 3. タスクリスト
どのタスクも、終わりに次の3つを行う: ①足した全部の関数・型・定数に JSDoc があり、ファイルの先頭に責務定義があることを確かめる ②4章の自分の欄に作業の中身と確かめた結果を書く ③開発資料に影響があれば「更新予定」の欄に書く（資料の本体は変えない）。構文チェックは `node --check <ファイル>`（`.mjs` なので使える）。

*   [x] タスク1: 見えない物を持たない写しと、手の並び
    *   **監査** : あり（遊び手が人に見えない札と先の乱数を使えない作りの要）
    *   **対象ファイル** :
        *   `./tools/autoPlay/playView.mjs` : 新規
        *   `./tools/autoPlay/moves.mjs` : 新規
    *   **作業内容** :
        *   要件5の「見えない物を持たせない作り」「手の並び」のとおりに作る。JSDoc に、写しに入れない物と理由、新しくする入れ物の一覧、`Game` にその場で書き換わる入れ物が増えたらここに足すことを書く。
        *   敵の予告と状態のうち、画面に出ないので写しから外す項目の一覧（要件5の表。`intent.beguile`・`behaviorState`・`siege.untilNext`）と理由、項目が増えたときの決まりも、`playView.mjs` の JSDoc に書く。作る時点の実コードで、一覧に漏れがないかをもう一度見る。
        *   `playMove(game, move)` は、本物のゲームに手を行い、できなければ Error。返り値は `Game` の操作の結果。
        *   確かめ（リポジトリの外のスクリプト）: 写しで手・攻防を行った後も、元のゲームの中身（`JSON.stringify` で比べる）が変わらない。
        *   確かめ（同じく外のスクリプト。盤面は作って与える）: ①火のある盤面（ドラゴン。一番左の空の列に火、右に火のない空の列）で、両方の列へ置く手が並び、火のない列へ置いた札は燃えない。②混乱の印のある盤面（毒キノコ）で、印の列が空なら印の列とほかの空の列へ置く手が別に並び、印の列に束があれば空の列へ移す `moveRun` が並ぶ。③火も印も総攻撃もない盤面では、空の列へ置く手は1つで、空の列への `moveRun` が出ない。
*   [x] タスク2: 遊び手（重み・見込みの点・手の選び）
    *   **監査** : あり（遊び手の考え方。ルールの計算を書き写していないか）
    *   **対象ファイル** :
        *   `./tools/autoPlay/playerValues.mjs` : 新規
        *   `./tools/autoPlay/estimate.mjs` : 新規
        *   `./tools/autoPlay/player.mjs` : 新規
    *   **作業内容** :
        *   要件5の重み・見込みの点・読み 0・読み 1 のとおりに作る。値は全部 `playerValues.mjs` に置き、意味をコメントに書く。
        *   `memo` は呼ぶ側が1ターンに1つ渡す `Map`。`memo` があってもなくても同じ手を選ぶこと（キーの漏れがないこと）と、写しの `config` を取った強化だけにしてもしなくても同じ手を選ぶことを、リポジトリの外のスクリプトで確かめる。
        *   確かめ（同じく外のスクリプト。盤面は作って与える）: ①狼の溜めるターンに、攻守 50・100 で備えが働く（先の大きい攻撃が 0 より大きく、盾の束を列に残す手の点が、目安を 0 にしたときより上がり、盾の束を残す手を選ぶ盤面がある）。攻守 0 では点が変わらない。②表の6つの `variant` の全部で目安が 0 より大きく、外した `roar`・`stun`・`gaze`・`sing` では 0。③表の関数が作る行動の `variant` が、`planBehaviorAction` がその溜めの次に出す行動と同じ（表がルールとずれていないか。ヒュドラは首2本以上で見る）。④グリフォンの飛び立つターンは、盾ではなくハンマーに倍率がかかる。⑤目安を求める前と後で、元の写しの中身と数列が変わらない。⑥エルダーリッチの詠唱のターンは、盾にもハンマーにも倍率がかからず、上限も広がらない（`upcoming` を外した予告と、列に残る分の点が同じ）。⑦ヒュドラの構えのターンは、攻防の後の首が4本のとき、目安が盾を狙う首1本分だけになり、盾 99 だけの陣地で一斉攻撃を実際に計算したときに盾が受けた量と同じ。攻防の後の首が1本なら目安 0 で、`planBehaviorAction` の次の行動も全回復の準備（`regrow`）。⑧復讐の剣・メテオ・総攻撃の備える量が、その攻防を行った後の次のターンの予告の量（`revenge.stock`・`meteor.power`・総攻撃の `amount`）と同じ。
*   [x] タスク3: 英雄と3択の選び
    *   **監査** : あり（選びの決まりと、休み・枠の判定をルール層に任せているか）
    *   **対象ファイル** :
        *   `./tools/autoPlay/heroPick.mjs` : 新規
        *   `./tools/autoPlay/upgradePick.mjs` : 新規
    *   **作業内容** :
        *   要件3・要件4のとおりに作る。`EFFECT_ORDER` が `UPGRADE_EFFECTS` のキーと過不足なく合うことを、リポジトリの外のスクリプトで確かめる。
*   [x] タスク4: 落ちた後の扱いと、1回の通しの進行
    *   **監査** : あり（通しの進行・落ちた後の扱い・記録の分け方）
    *   **対象ファイル** :
        *   `./tools/autoPlay/afterFall.mjs` : 新規
        *   `./tools/autoPlay/run.mjs` : 新規
    *   **作業内容** :
        *   要件2・要件6のとおりに作る。型 `RunTask`・`RunResult`（`{ run: RunRow, stages: StageRow[], unknownEffects: string[] }`）・`RunRow`・`StageRow` を `run.mjs` に書く。
        *   確かめ（リポジトリの外のスクリプト。`watch` を使う）: 初めて落ちるまでの各ターンの始めが `readSuspendData(JSON の写し(toSuspendData(game)))` で `null` にならない。**ステージに入ったターンは `beginStageBattle` の前に調べる**（ゲームが保存するのもこの時で、閉じた後は「英雄を替えてよい」印が偽になり、読めない形になる）。
*   [x] タスク5: 引数・同時に動かす仕組み・入口
    *   **監査** : あり（`--jobs` を変えても結果が同じになるか、誤りの扱い）
    *   **対象ファイル** :
        *   `./tools/autoPlay/args.mjs` : 新規
        *   `./tools/autoPlay/pool.mjs` : 新規
        *   `./tools/autoPlay/worker.mjs` : 新規
        *   `./tools/autoPlay.mjs` : 新規
    *   **作業内容** :
        *   要件1・要件8のとおりに作る。入口は、条件 → 回の配り → （タスク6の）集計と出力 の順だけを持つ。このタスクでは出力の代わりに、回ごとの `RunRow` を標準出力に JSON で出す仮の形でよい（タスク6で替える）。
        *   進み具合（終わった回 / 全部の回）・全体のかかった時間・遊び手ごとの1回あたりの計算の時間を標準エラーに出す。
*   [x] タスク6: 集計・表・CSV・既定の回数
    *   **監査** : あり（「初めて落ちる前」と「落ちた後」が混ざらないか、集計の決まり）
    *   **対象ファイル** :
        *   `./tools/autoPlay/totals.mjs` : 新規
        *   `./tools/autoPlay/report.mjs` : 新規
        *   `./tools/autoPlay/csv.mjs` : 新規
        *   `./tools/autoPlay.mjs` : 更新（仮の出力を、表と CSV に替える）
        *   `./tools/autoPlay/args.mjs` : 更新（既定の回数を測った値にする。変わるときだけ）
    *   **作業内容** :
        *   要件7のとおりに作る。割合は小数1桁、平均は小数1桁（クリアターンは2桁）。
        *   引数なしの時間を3回測り、1分ほどで終わる回数を既定にする。測った時間を4章に書く。
        *   入口の先頭のコメントに、使い方の表・出力の読み方・CSV の列・落ちた後の扱い・遊び手の考え方の要点・時間の目安を書く。
*   [x] タスク7: 全部の確かめ（固定タスク）
    *   **監査** : なし（確かめの実行と記録だけ。遊び手の考え方を直したときは、直した所の監査を「あり」とする）
    *   **対象ファイル** :
        *   `./tools/autoPlay/playerValues.mjs`・`./tools/autoPlay/estimate.mjs`・`./tools/autoPlay/player.mjs` : 更新（REQ の確かめ8で、直す必要があったときだけ。直して測り直すのは3回まで）
    *   **作業内容** : 全部のタスクの後の状態で、REQ の【確かめること】1〜8 を通しで行い、結果を4章に書く。確かめのスクリプトはリポジトリの外に置く。
        1. 全部の `.mjs` の構文チェックと `node tools/check.mjs`。`git status` で、`tools/autoPlay.mjs`・`tools/autoPlay/`・本 RES のほかに差分がない。
        2. 同じ引数で2回、`--jobs 1` と既定で1回ずつ回し、標準出力と2つの CSV が同じ。
        3. 敵の並びが `node tools/listStages.mjs --seed <種>` と同じ。3人とも、始めの英雄を変えても同じ。
        4. 初めて落ちるまでの各ターンの始めが中断データとして読める（タスク4の調べ方）。
        5. 山札の見えない札の順・捨て札・乱数の状態・種を入れ替えたゲームの写しでも同じ手を選ぶ（`watch.beforeMove`）。写しから外した項目（`intent.beguile`・`behaviorState`・`siege.untilNext`）を、付けた・外した・値を変えたゲームでも同じ手を選ぶ（`beguile` はセイレーンのふつうの攻撃のターンで見る）。考える前と後で `game.rng.state()` が同じ。
        6. 回数の合計が合う。CSV だけから計算し直した値が、表の全部の数字と合う。
        7. `--heroes` の回が指定した英雄とレベルで始まり、次の回に持ち越さない。間違った引数（種類ごとに1つ以上）で、使い方の文と終了コード 1。
        8. 攻守 0・50・100 × 読み 0・1 の6通りを同じ種の組（24 回以上）で回し、到達ステージ・クリアターン・激昂の割合の表を書く。選ぶ手と結果が攻守で変わることを書く。読み 1 の3人に差が見えない、または読み 1 が読み 0 より先へ進めないときだけ、遊び手を直して測り直す。
        *   100 回ずつの3人の比べの時間を1回測って書く（5 分を超えたら理由も）。
*   [x] 修正タスク1: 手の並びが空になる不具合（タスク7の確かめで見つかったもの）
    *   **監査** : あり
    *   **対象ファイル** :
        *   `./tools/autoPlay/moves.mjs` : 更新
    *   **作業内容** : `movesOf` で、ほかの手が1つもないときだけ、省いた空の列への `moveRun` のうち並びの最初の1つを出す。決まりと理由を JSDoc に書く。手が1つでもある局面の手の並びは変えない。
*   [x] 修正タスク2: 通しの監査の指摘（使っていない import・記述）
    *   **監査** : あり
    *   **対象ファイル** :
        *   `./tools/autoPlay/estimate.mjs` : 更新
    *   **作業内容** : `estimate.mjs` の使っていない import（`repairCastle`）を消す。5章の既定の回数の記述を今の 20 回に合わせ、3章の修正タスク1に監査の欄を足す。直した後のコードで、REQ の確かめを回し直す。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 見えない物を持たない写しと、手の並び
*   **作業内容** :
    *   `tools/autoPlay/playView.mjs`（新規）: `viewOf(game)`・`copyView(view)`・型 `PlayView`。要件5の「見えない物を持たせない作り」のとおり。写しに入れない物と理由、新しくする入れ物の一覧、`Game` に入れ物が増えたときの決まり、画面に出ないので外す敵の項目の表と足し方を JSDoc に書いた。取った強化だけにした設定は、強化の状態のオブジェクトごとに1回だけ作る。
    *   `tools/autoPlay/moves.mjs`（新規）: `movesOf(view)`・`viewAfter(view, move)`・`playMove(game, move)`・型 `Move`。手の並びは 山札（置く・捨てる・控えに入れる）→ 控えから置く → 束を移す → 放つ → 総攻撃。`viewAfter` は山札を使う手で `known[d]` を 1 減らす。
    *   写しの乱数の列は、`viewOf`・`copyView` のたびに 0.5 から始め直す（同じ中身の写しが、そこまでの手の順によらず同じ答えになる。`memo` の有無で手が変わらないようにするため）。
    *   外す項目の確かめ直し: `combatants.js` の敵の状態の項目と、`enemyActions.js`・`enemyIntent.js`・付け足しで予告に入る項目を見た。要件5の表の3つのほかに漏れは見つからなかった。控えの英雄の常駐は「列」「控え」だけなので、写しから山札・捨て札の中のジョーカーが消えても、常駐の答えは変わらない。
*   **確かめた結果**（スクリプトはリポジトリの外。`scratchpad/t1.mjs`）:
    *   2つの新規ファイルの `node --check` は合格。
    *   火のある盤面（ドラゴン。列4つが空、火は一番左）: 置く手は列0と列1の2つ。列0へ置くと燃え、列1へ置くと燃えない。
    *   混乱の印の盤面（毒キノコ）: 空の印の列があると、印の列とほかの空の列へ置く手が別に並ぶ。印の列に束があると、空の列へ移す `moveRun` が並ぶ。
    *   火も印も総攻撃もない盤面: 空の列へ置く手は1か所だけで、空の列への `moveRun` は出ない。
    *   `beguile` は写しの予告になく元には残る。写しの `seed`・`rng` は `null`、捨て札は空。
    *   強化をでたらめに取った150の種（敵の全部の種類を順に使う）で、写しの手を本物に行って進めた（攻防 1192 回）。写しの手は全部本物でできた。写しで全部の手（と次の手の一部）・印の放ち・攻防の計算を行っても、元のゲームと元の写しの中身（`JSON.stringify`。乱数の状態も）は変わらなかった。

### タスク2: 遊び手（重み・見込みの点・手の選び）
*   **作業内容** :
    *   `tools/autoPlay/playerValues.mjs`（新規）: `PLAYER_VALUES`（`byBias` の4つ＝0・50・100 の3点、`fixed`）・`weightsOf(bias)`・型 `Weights`。名前のなかった3つの係数は `meteorCut` 0.5（メテオを削った量の、`castle` にかける割合）・`chantNear` 10（中断の線への近さ 0〜1 の、`castle` にかける倍率）・`nextMinions` 0.5（次に襲う子1体の、`castle` にかける割合）。盤面の分の「2 まで」も `openCap` として置いた。
    *   `tools/autoPlay/estimate.mjs`（新規）: `estimate(view, weights, memo)`・`columnGainsOf(view, c, memo)`・型 `Memo`。攻防は写した直後の写しで `resolveEnemyBattle` を呼ぶので、渡された写しの数列は進まない。溜めの `variant` の表は `WINDUP_ACTIONS`。
    *   `tools/autoPlay/player.mjs`（新規）: `chooseMove(view, style, random, memo)`・型 `PlayStyle`。手がなければ `null`。読み 1 の順を入れ替えた組は、順によらない文字で点を1回だけ求め、ペナルティは組ごとに1手目の分を引く（札を見る手が1手目になる）。
    *   追加の直し: `playView.mjs` の `shallowCopy` の JSDoc（新しくする入れ物から `known` を外し、`@returns` を直した。コードは変えていない）。
    *   要件5の書き方を決めた所: 控えのキーは要件の一覧より細かい（陣地の英雄は数でなく中身）。落ちる見込みのときの「備える量」と燃える札は、城の HP を足した方の計算から取る。燃える札の割合は列ごと。盾の上限と `threatStock` は列の合計に対して求め、列には同じ割合で分ける。読み 0 の「予告の攻撃」は `kind: 'attack'` の `amount`、「直せる HP」は `repairCastle` で求める。
*   **確かめた結果**（スクリプトはリポジトリの外。`scratchpad/t2.mjs`・`t2b.mjs`・`t2c.mjs`。`t2c.mjs` は `t2b.mjs` が作る `estimate.mjs` の写しを読む）:
    *   全部の `.mjs` の `node --check` は合格。
    *   攻守 0・50・100 で4回ずつ通しで遊ばせ、7手ごと（計 546 手）で、`memo` の有無・`config` を絞る／絞らない・見えない札の順と捨て札と本物の乱数と種を入れ替えた写し、のどれでも同じ手。本物のゲームと写しの中身は変わらない。同じ所で全部の手の後の点が、`memo` の有無で同じ。
    *   落ちても先へ進める形で14の種を通し、敵の全部の種類で Error なし。
    *   作業内容の①〜⑧は全部合格。①の「盾の束を残す手を選ぶ盤面」は、でたらめな盤面 1500 個のうち、攻守 50・100 で各1個（手が変わる盤面は 61・120 個）。⑦の首1本の次は `regrow`。⑧は復讐の剣 145/145・メテオ 122/122・総攻撃 40/40 が次のターンの予告の量と同じ。
    *   始めの値の届き方（落ちるまで。読み 1、種 20260101〜3）: 攻守 0 はステージ 5・5・4、50 は 17・11・11、100 は 11・11・5。読み 1 の1回は1つの処理で 1〜2 秒ほど（落ちるまで）。

### タスク3: 英雄と3択の選び
*   **作業内容** :
    *   `tools/autoPlay/heroPick.mjs`（新規）: `startRecordOf(heroes)`・`pickHeroes(game, recordRows, prefer)`（返り値なし）。要件3のとおり。
    *   `tools/autoPlay/upgradePick.mjs`（新規）: `EFFECT_ORDER`・`pickUpgrade(game)`・`unknownEffectsOf(game)`。要件4のとおり。要件4の「一覧にない効き方の名前を返す」口は、`pickUpgrade` の返り値（`chooseUpgrade` に渡す値）を変えないように別の関数にした。
    *   追加の直し（タスク2の監査の指摘。動きは変えない）: `estimate.mjs` の `WINDUP_ACTIONS`・`battleKeyOf` の JSDoc に足し方の決まりを1文ずつ足した。`BLINDNESS` を `player.mjs` から `playerValues.mjs` へ移して import にした。
*   **確かめた結果**（スクリプトはリポジトリの外。`scratchpad/t3.mjs`・`t3base.mjs`）:
    *   全部の `.mjs` の `node --check` と `node tools/check.mjs` は合格。
    *   `EFFECT_ORDER` と `UPGRADE_EFFECTS` のキー（23）は過不足も重なりもなく合う。
    *   英雄: ★→レベル→一覧の順、`--prefer` の順、まだ仲間でない指定、休み、2つ目の枠（指定が1人なら見習い勇者、それも使用済みなら空）、枠の入れ替えを含む望みの全部の組の替え直し、場面を閉じた後の Error を確かめた。
    *   3択: 修理の境目（今の最大の半分ちょうどは強化。減った最大 HP も見る）、★→順→札の上から、札なしは修理、一覧にない効き方の名前。
    *   40 の種 × 2 通りの指定で、手は打たず敵を倒した扱いにして最後まで進め（3120 ステージ）、Error がなく、各ステージの始めが中断データとして読めた。
    *   `BLINDNESS` の移し替えの前後で、攻守 0・50・100 × 読み 0・1 の手の並び（125 手）が同じ。

### タスク4: 落ちた後の扱いと、1回の通しの進行
*   **作業内容** :
    *   `tools/autoPlay/afterFall.mjs`（新規）: `passFallenBattle(game)`。要件6のとおり。決着が `'lose'` でないゲームを渡すと Error（書き換えの口を他の場面で使わないため）。
    *   `tools/autoPlay/run.mjs`（新規）: `playRun(task, watch)`・`MAX_STAGE_TURNS`・型 `RunTask`・`RunResult`・`RunRow`・`StageRow`・`RunWatch`。要件2のとおり。
    *   要件に書かれていない所で決めたこと: 打ち切りの回も `errorStage`・`errorTurn` を入れる（`errorMessage` は null）。打ち切り・Error の回は、見習い勇者の3項目が null、落ちる前に止まれば `reach`・`turnsToFall`・`opsToFall` も null（落ちた後に止まれば落ちた時の値を残す）。`won` は、その行の中で1度も落ちずに敵（変身は最後の姿）を倒したときだけ真。変身の後だけの行の `enemy` は、ステージの始めの姿。
*   **確かめた結果**（スクリプトはリポジトリの外。`scratchpad/t4.mjs`・`t4b.mjs`・`t4c.mjs`）:
    *   2つの新規ファイルの `node --check` と `node tools/check.mjs` は合格。
    *   読み 0・1 × 6 つの種（攻守は 0・50・100 を順に）の 12 回は、全部最後まで進み（`fell`）、Error なし。初めて落ちるまでの各ターンの始めは中断データとして読め、同じ頼みの2回目も同じ行になった。行の順・通しの番号の続き・ターン数の合計が `RunRow` と合う。
    *   全部の英雄を持つ始め（2人目の枠を使う回を含む）の 12 回でも、中断データとして読めなかったターンはない。
    *   `beforeMove` の `think` を2回ずつ呼んでも（3600 手）、本物のゲームと乱数の状態は変わらず、結果も呼ばない回と同じ。
    *   確かめのスクリプトの中でゲームを作り変えて起こした場面: クリア（39 行・`reach` 40）、魔王（変身の前）で初めて落ちる（39 ステージ目が `before` と `continued` の2行）、ダークドラゴンだけで落ちる（`before` の1行）、先に落ちた後の 39 ステージ目で両方の姿に落ちる（`after` の1行に敵が2つ）、打ち切り（100 ターン目）、Error（途中の行が残り、`status` が `error`）。

### タスク5: 引数・同時に動かす仕組み・入口
*   **作業内容** :
    *   `tools/autoPlay/args.mjs`（新規）: `parseArgs(argv)`・`USAGE`・型 `Conditions`。要件1のとおり。既定の回数は `DEFAULT_RUNS` 12（タスク6で測って決める）。
    *   `tools/autoPlay/pool.mjs`（新規）: `runTasks(tasks, jobs, onProgress)`。空いたスレッドに次の回を渡し、結果を頼んだ順に入れる。スレッドが壊れたら全部止めて reject する（入口が標準エラーに出して終了コード 1）。
    *   `tools/autoPlay/worker.mjs`（新規）: 受けた `RunTask` を `playRun` に渡し、結果と、かかった時間を返す。時間は結果に入れず、`onProgress(done, index, ms)` で入口に渡す。
    *   `tools/autoPlay.mjs`（新規）: 引数 → 回の配り（性格の順、その中は種の順）→ 出力。出力は仮の形（`RunRow` の並びの JSON）で、タスク6で替える。進み具合・かかった時間・性格ごとの1回あたりの計算の時間は標準エラー。
    *   要件に書かれていない所で決めたこと: `conditions.heroes` は、`--heroes` に初めの英雄がなければ、初めのレベルで先頭に足す（始めに持っている英雄の全部を条件の表示に使うため。記録は足しても同じ）。空の文字の値は「値がありません」にする。
    *   追加の直し（タスク4の監査の指摘）: `run.mjs` で、`game.chooseUpgrade` を呼ぶ直前に `stageTurns = 0` にし（`pickUpgrade` は先に呼ぶ）、`errorTurn` の JSDoc に「ステージに入る前の Error は 0」と書いた。
*   **確かめた結果**（スクリプトはリポジトリの外。`scratchpad/t5base.mjs`・`t5args.mjs`・`t5pool.mjs`）:
    *   全部の `.mjs` の `node --check` と `node tools/check.mjs` は合格。
    *   `run.mjs` の直しの前後で、攻守 0・50・100 × 読み 0・1 × 2 つの種の 12 回の結果（`RunRow`・`StageRow`）が同じ。
    *   `--runs 3` で `--jobs 1`・既定（6）・20 の標準出力が同じ。かかった時間は `--jobs 1` が 46.4 秒、既定が 10.6 秒。
    *   誤った引数 21 通りはどれも理由の文を返す。入口では、理由と使い方の文（英雄の誤りは使える英雄の一覧も）を標準エラーに出し、終了コード 1、標準出力は空。
    *   スレッドが壊れる頼み（`style` のない頼み）で、`runTasks` が reject して終わる。

### タスク6: 集計・表・CSV・既定の回数
*   **作業内容** :
    *   `tools/autoPlay/totals.mjs`（新規）: `compareTotalsOf(styles, runRows, stageRows)`・`styleTotalsOf(style, runRows, stageRows)`・型 `CompareTotals`・`StyleTotals` ほか。`RunRow`・`StageRow` だけから数字を求め、数え方の決まりは先頭のコメントに書いた。
    *   `tools/autoPlay/report.mjs`（新規）: `reportText({ conditions, compare, details, runRows, unknownEffects })`。順は 条件 → 比べの表と読み方 → 遊び手ごと（全体・ステージごと・英雄）→ 回数の合計・打ち切りと Error の一覧・一覧にない効き方。
    *   `tools/autoPlay/csv.mjs`（新規）: `writeCsv(folder, runRows, stageRows)`。`runs.csv`・`stages.csv`。
    *   `tools/autoPlay.mjs`: 仮の出力を表と CSV に替え、先頭のコメントに出力の読み方・CSV の列・落ちた後の扱い・遊び手の考え方・時間の目安を書いた（引数の使い方は元からある並び）。
    *   `tools/autoPlay/args.mjs`: 既定の回数 `DEFAULT_RUNS` を 12 から 20 にした。
    *   追加の直し（タスク5の監査の指摘。コメントだけ）: `args.mjs` の責務定義の次に、引数を足すときに合わせて直す所を書いた。`run.mjs` の `RunResult` の JSDoc に「`postMessage` で渡せる値だけ」を足した。
    *   要件に書かれていない所で決めたこと: 表の項目のうち値が複数あるもの（到達ステージ・1回の通しの長さ）は、行を分けて項目名の後に括弧で種類を書いた。3人とも勝ったステージの数は、同じ欄に括弧で出す。英雄の表は全部の英雄を並べ、0 は「—」。見習い勇者の次の姿の名前と強さの最大（100）は `RULES.heroes` から取る。数える回が0件の値は「—」。CSV は表を標準出力に出した後に書く（書けないときは終了コード 1）。
*   **時間**（論理コア 12・`--jobs` 6。ほかのソフトが動いている状態。引数なしの3人の比べ）:
    *   1人 12 回: 63.0・33.6・34.0・44.5・35.0 秒。
    *   1人 20 回: 56.6・57.5・64.3・105.2・69.2 秒（105.2 秒の回は1回あたりの計算が約2倍に延びていて、PC の空き具合の影響と見られる）。多くは1分ほどなので、既定は 20 回にした。
*   **確かめた結果**（スクリプトと出力はリポジトリの外。`scratchpad/t6verify.py`・`t6fake.mjs`）:
    *   全部の `.mjs` の `node --check` と `node tools/check.mjs` は合格。
    *   CSV だけから計算し直した値（`t6verify.py`。Python で別に書いた）が、表の数字と全部合う。引数なし（突き合わせ 476 個）、`--bias 70 --heroes newbie:5`（151 個）、作り物の行（359 個）。
    *   作り物の行（クリア・変身の前で落ちた回・落ちた後に進む回・打ち切り・Error。打ち切りと Error の行には大きい値を入れた）で、前と後が混ざらないこと、`continued` の行が「落ちた後」のステージの組に入らず、落ちた敵と放った回数には入ること、打ち切り・Error の回がほかの数字に入らないことを確かめた。数える回が0件でも落ちない。
    *   同じ引数の2回（引数なし）と、`--jobs 1` と既定（`--runs 3`）の標準出力が同じ。後者は2つの CSV も同じ。
    *   引数なし（20 回）の結果: クリアの割合・到達ステージの平均・クリアターンは、攻め手 0%・通常 5.0%・守り手 20.0% のように3人で差が出る（全部の表はタスク7の確かめで読む）。打ち切り・Error は 0 回。

### タスク7: 全部の確かめ（固定タスク）
*   **作業内容** :
    *   REQ の【確かめること】1〜8 を、今のコードで行った（スクリプトと出力はリポジトリの外。`scratchpad/v7/` と、前のタスクの `t4.mjs`・`t6verify.py`・`t6fake.mjs`）。
    *   遊び手は直していない（確かめ8の直す条件に当たらない）。変えたのは `tools/autoPlay.mjs` の先頭のコメントの、`runs.csv` の列の説明だけ（「勇者になったか・強さが最大に届いたか」を足した）。時間の目安「100 回ずつの3人の比べは約 5 分」は、このときは測った値（297.3 秒）と合うのでそのままにした（修正タスク1で「約 5〜6 分（PC の空き具合で変わる）」に直した）。
    *   **確かめ8の 100 回の測定で、Error の回が1つ出た**（攻守 100・読み 1・種 20260165）。道具の手の並びの漏れで、タスク7では直さなかった。修正タスク1で直し、下の確かめ6・確かめ8・時間の攻守 100 に関わる値は直した後の値に書き替えた。
*   **確かめ1**: 全部の `.mjs` の `node --check` と `node tools/check.mjs` は合格。差分は `tools/autoPlay.mjs` と本 RES だけで、`js/`・`assets/`・`oz/`・`index.html` に差分はない。`Math.random` はなく、import は `js/rules/`・`node:*`・`tools/autoPlay/` の中だけ。
*   **確かめ2**: `--runs 3` を、既定の `--jobs` で2回と `--jobs 1` で1回。標準出力・`runs.csv`・`stages.csv` が全部同じ。コメントを直した後の1回も同じ。
*   **確かめ3**: 敵の並びは `listStages --seed` と同じ（ステージの行 1,521 行で不一致 0。39 ステージ全部。種 20260101〜03 と 20261230、攻守 0・50・100、始めの英雄なし・4人足し、読み 0・1 を含む）。
*   **確かめ4**: 初めて落ちるまでの各ターンの始め（計 1,034 ターン。読み 0・1、英雄あり・なし）が中断データとして読めた（読めない 0）。
*   **確かめ5**: `watch.beforeMove` で、次の7通りに変えたゲームでも同じ手を選んだ（不一致 0）: 山札の見えない札の順・捨て札の順・乱数・種をまとめて入れ替え／`intent.beguile` を外す／値を付ける・変える／`behaviorState` を初めの値に替える／全部の値を変える／`siege.untilNext` を変える。考える前と後で、乱数の状態とゲームの中身は同じ。見る口を付けても通しの結果は同じ。調べた手は、読み 0 が 67,202（全部の手。種 6 つ×3人）、読み 1 が 3,138（間引き）。うち魅了（小）の予告のターンが 548 手、攻城兵器を持つ敵が 1,019 手。
*   **確かめ6**: 回数の合計は全部の表で合う（直した後は Error 0 で 100 回）。CSV だけから計算し直した値が表と合う（100 回×3人の読み 1（直した後に回し直した）と読み 0 は各 716 個、`--runs 3` は 425 個、攻守 1・5・10・25 は各 246 個、作り物の行は 359 個。合わない数 0）。
*   **確かめ7**: `--heroes newbie:3,saint:2,prophet:4` の回は指定のレベルで始まる（`--prefer` で1人ずつ出して確かめた）。ほかの回を挟んでも結果は同じで、`--runs 2` の2回目は、その種だけを回した CSV の行と同じ（持ち越しなし）。条件の表示にも出る。間違った引数 20 通りは、全部が理由と使い方の文・終了コード 1・標準出力なし（英雄の誤りは使える英雄の一覧も出る）。
*   **確かめ8**（種 20260101〜20260200。100 回ずつ。始めの英雄は見習い勇者 Lv1）:

    | 読み | 攻守 | クリア | 到達ステージの平均 | 中央値 | 一番先 | クリアターン | 激昂の割合 |
    | --- | --- | --- | --- | --- | --- | --- | --- |
    | 0 | 0 | 0.0% | 4.5 | 5 | 5 | 12.12 | 27.8% |
    | 0 | 50 | 0.0% | 4.7 | 5 | 5 | 13.08 | 38.8% |
    | 0 | 100 | 0.0% | 4.8 | 5 | 8 | 13.23 | 39.6% |
    | 1 | 0 | 0.0% | 4.7 | 5 | 6 | 4.17 | 0.0% |
    | 1 | 50 | 3.0% | 14.5 | 11 | クリア | 6.46 | 9.5% |
    | 1 | 100（直した後） | 9.0% | 16.8 | 11 | クリア | 7.69 | 14.1% |

    *   読み 1 の3人は、届き方・速さ・激昂の割合に差が出る。読み 1 は読み 0 より先へ進む（攻守 50・100）。
    *   選ぶ手も攻守で変わる（攻守 50・読み 1 の通し3回の 1,740 の局面で、手が違う割合は 0 と 50 が 31.8%、50 と 100 が 15.5%、0 と 100 が 44.4%、0 と 1 が 3.8%）。
    *   攻守の間の値（読み 1・同じ種・各 100 回）:

        | 攻守 | 到達ステージの平均 | 中央値 | 一番先 | クリアターン | 激昂の割合 | 通しの5を越えた回 |
        | --- | --- | --- | --- | --- | --- | --- |
        | 0 | 4.7 | 5 | 6 | 4.17 | 0.0% | 2 |
        | 1 | 5.0 | 5 | 11 | 4.28 | 0.0% | 6 |
        | 5 | 5.0 | 5 | 9 | 4.35 | 0.2% | 6 |
        | 10 | 5.2 | 5 | 12 | 4.33 | 0.6% | 11 |
        | 25 | 7.6 | 5 | 31 | 5.39 | 4.6% | 38 |
        | 50 | 14.5 | 11 | クリア | 6.46 | 9.5% | 78 |
        | 100（直した後） | 16.8 | 11 | クリア | 7.69 | 14.1% | 88 |

*   **100 回ずつの3人の比べの時間**: 直した後は 352.8 秒（約 5.9 分。論理コア 12・`--jobs` 6・1回測定）。1回あたりの計算は、攻守 0 が 5.65 秒、50 が 7.20 秒、100 が 8.02 秒。直す前は 297.3 秒（4.28・5.64・7.56 秒）。5 分を超えた理由は PC の空き具合とみる（結果が直す前と全部同じ攻守 0 と 50 も遅くなっている）。`autoPlay.mjs` の先頭のコメントの「約 5 分」は、測った値（297.3 秒と 352.8 秒）に合わせて「約 5〜6 分（PC の空き具合で変わる）」に直した。

### 修正タスク1: 手の並びが空になる不具合（タスク7の確かめで見つかったもの）
*   **作業内容** :
    *   `tools/autoPlay/moves.mjs` の `movesOf`: 番号が替わるだけとして省く空の列への `moveRun` のうち最初の1つを覚えておき、ほかの手が1つもないときだけ出す。できるかの判定は今までどおり `runTargetColumns`。ルール層がどれも「できない」と答えるときは、空の並びを返す。JSDoc に決まりと理由を書いた。
*   **確かめた結果**（スクリプトと出力はリポジトリの外。`scratchpad/fix/`）:
    *   `node --check`（全部の `.mjs`）と `node tools/check.mjs` は合格。
    *   種 20260165・攻守 100・読み 1 は、Error なく終わる（落ちた。到達ステージ 17、落ちた後は 22 ステージ）。
    *   `--runs 100` の3人の比べは Error 0。直す前の出力（`scratchpad/v7/d1/`）と `runs.csv`・`stages.csv` の全部の行を比べ、違うのは攻守 100・種 20260165 の行だけ。その中でも、通しの 1〜28 の行は「結果」の列のほかは同じで、29 の行（直す前は Error の途中まで）から先が変わり、30〜39 の行が増えた。
    *   表の値は CSV だけから計算し直して合う（716 個、合わない数 0）。
    *   回し直したのは読み 1 の攻守 0・50・100 だけ。読み 0 と、攻守 1・5・10・25 は回し直していない（直す前の測定に Error はない）。
    *   `tools/autoPlay.mjs` の先頭のコメントの時間の目安「100 回ずつの3人の比べは約 5 分」を「約 5〜6 分（PC の空き具合で変わる）」に直した（測った値は 297.3 秒と 352.8 秒。動きは変えていない）。

### 修正タスク2: 通しの監査の指摘（使っていない import・記述）
*   **作業内容** :
    *   `tools/autoPlay/estimate.mjs`: 使っていない `repairCastle` の import の1行を消した。
    *   本 RES: 5章の「既定の 12 回では」を「既定の 20 回では」に直し、3章の修正タスク1に監査の欄を足した。
*   **確かめた結果**（直した後のコード。スクリプトと出力はリポジトリの外。`scratchpad/final/`）:
    *   確かめ1: 全部の `.mjs` の `node --check` と `node tools/check.mjs` は合格。`js/`・`assets/`・`oz/`・`index.html` に差分はない。
    *   確かめ2: `--runs 3` を、既定の `--jobs` で2回と `--jobs 1` で1回。標準出力・`runs.csv`・`stages.csv` が全部同じ。
    *   確かめ3: 敵の並びは `listStages --seed` と同じ（ステージの行 1,521 行で不一致 0。39 ステージ全部）。
    *   確かめ4: 読み 0・1 の3回ずつと、英雄ありの読み 0 の3回で、初めて落ちるまでの各ターンの始めが中断データとして読めた（読めない 0、Error 0）。
    *   確かめ5: 同じ手を選び、乱数の状態とゲームの中身は変わらない（不一致 0）。調べた手は、読み 0 が 23,229（全部の手）、読み 1 が 864（間引き）。魅了（小）の予告のターンと、攻城兵器を持つ敵の手を含む。
    *   確かめ7: `--heroes` の回は指定のレベルで始まり、次の回に持ち越さない。間違った引数 20 通りは、理由と使い方の文・終了コード 1・標準出力なし。
    *   確かめ6・8: `--runs 5 --csv` の3人の比べの `runs.csv`（15 行）・`stages.csv`（585 行）は、修正タスク1の後の 100 回の出力（`scratchpad/fix/d1/`）の同じ種（20260101〜05）の行と全部同じ。

### テストプレイ
*   発注者のテストプレイ: 「OK」（261230）。直しの指示はない。項目ごとの個別の返事はない（CSV を Excel で開けたかも含む）。

## 5. 懸念事項・要確認ポイント
* **タスク2の後の注意**:
  * 敵の新しい溜め（量が予告に出ないもの）を足したら `estimate.mjs` の `WINDUP_ACTIONS` に1行足す。攻防の結果を変える状態が段取りの間に変わる仕組みを足したら `battleKeyOf` に足す（漏れると `memo` の有無で手が変わる）。
  * 要件の式のままにした所で、点に出ないもの: 盗まれて減る次のターンの行動（`stolenActions`）。列に残る分は `columnGainsOf` のゲージだけを読むので、金貨を弓兵・罠に換える英雄がいるとき、放って増える弓兵・罠は列の価値に入らない（放った後の攻防の分には入る）ため、その束は早めに放つ側に寄る。
  * 控えに置くが無料の強化を取っていて残りの行動が 1 のときは、要件のとおり1手の点だけで選ぶ。
* **攻守の間の値の段差**: 攻守 0 のすぐ上（1 など）では、落ちる見込みのときに与えたダメージを数えなくなるので、選び方に段差が出る可能性がある（`estimate.mjs`。REQ 要件5「間の値もなめらかに効く」）。タスク7の確かめ8で、攻守 0・1・5・10・25 も測って見る。
* **タスク4で注意**: 一覧にない効き方は、`game.chooseUpgrade` の前に `unknownEffectsOf(game)`（`upgradePick.mjs`）で集めて `RunResult.unknownEffects` に入れる。`pickHeroes` は始まりの場面を閉じる前にだけ呼ぶ（閉じた後に替えが要ると Error）。
* **タスク2で注意**: `resolveEnemyBattle(写し)` は写しの乱数の列を進める。同じ写しを2回計算すると燃える札などが変わりうるので、見込みの点は、写した直後の写し（`copyView`）で計算するか、写し1つにつき同じ順で1回だけ計算する（`memo` の有無で手が変わらないようにするため）。
* **タスク2で注意**: 写しの山札には印の札（`rank: null`）が残るので、`known[d]` が 0 の山札の `placeableColumns`・`canDiscard` は「できる」と答える。写しの山札の手は `movesOf` から取る。写しでは `hiddenCount`・`attackCountdown` の答えは正しくない。
* **タスク4の後の注意**:
  * タスク6の集計は、打ち切り・Error の回の `RunRow`・`StageRow` を `status` で外す（行は途中までのまま返る）。`reach`・`turnsToFall`・`opsToFall` は null がありうる。
  * 読み 1 の1回（最後のステージまで）は、この PC で1つずつ回して約 6〜21 秒だった（確かめのスクリプトが一緒に動いた値）。要件8の試作の見込み（約 6〜7 秒）より長い回があるので、タスク6の既定の回数は測った値で決める。
* **タスク5の後の注意**:
  * 引数を足すときは、`args.mjs` の `NAMES`・`USAGE`・`parseArgs` と、`autoPlay.mjs` の先頭のコメントを合わせて直す（タスク6で先頭のコメントを書き足すときも同じ）。
  * `RunResult` は `postMessage` で渡るので、`run.mjs` の行には写せる値だけを入れる。
* **直した（修正タスク1）: 手の並びが空になって Error になる不具合**（`tools/autoPlay/moves.mjs`）:
  * 起きた所: 攻守 100・読み 1・種 20260165・通しの 29（セイレーンが歌い出すターン）・6ターン目。`playRun: できる手がありません`。100 回×3人の読み 1 で 300 回中1回。
  * 原因: 全部の札（29 枚）が1つの列にひと続きの束で積まれ、山札・捨て札・控えが空で、その列が ♫ の印で放てない。本物のゲームでできるのは、束を空の列へ移すことだけ（行動を1つ使う）。道具は「列の番号が替わるだけの移動」を手から省くので、手が0になっていた。
  * 直し方: `movesOf` で手が1つもないときだけ、省いた空の列への `moveRun` を1つ出す。直した後は同じ種が Error なく終わり、ほかの回の結果は変わらない（4章の修正タスク1）。
* **攻守の間の値の段差の結果**（タスク7）: 測った結果には段差は見えない（到達ステージの平均は 0・1・5・10・25 で 4.7・5.0・5.0・5.2・7.6 と下がらず、クリアターンもなめらか）。式の上の段差は残る。攻守が 0 より大きいと、落ちる見込みの局面では与えたダメージを数えず、引くのは `fall + castle × 足りない量` だけになる（攻守 1 では `fall` 2.4・`castle` 0.022 と小さい）。0 と 1 で手が違う局面は 3.8%。直していない。差が大きく開くのは 25 と 50 の間（7.6 → 14.5）。
* **確かめ8の読み方**: 通常と守り手は、到達ステージの中央値が同じ 11（エルダーリッチで落ちる回が最も多い）。差は平均・クリアの割合・クリアターン・激昂の割合に出る。
* **タスク6の後の注意**:
  * 表の項目や数え方を変えるときは、`totals.mjs`（数字）・`report.mjs`（文字）・`csv.mjs`（列）と、`autoPlay.mjs` の先頭のコメントを合わせて直す。
  * 引数なしの時間は PC の空き具合で 57〜105 秒の幅があった。タスク7の 100 回 × 3 人は、約 5 分の目安（`autoPlay.mjs` の先頭のコメント）を超えることがありうるので、測った値でコメントを直す（直した。今の目安は約 5〜6 分）。
  * `--csv` のファイルは Excel で開くことを想定して作ったが、実際に開いての確かめはしていない（発注者の確認）。
* **計画のための試作**: 読みの深さと時間を決めるため、計画の段階でリポジトリの外に試作を作って測った（リポジトリの中は本 RES のほか何も変えていない。試作は残さない前提で、必要なことは2章に書いた）。上の始めの値での結果（12 回ずつ・種 20260101 から・同じ PC でほかのソフトが動いている状態）:

  | 読み | 攻守 | 到達ステージの平均 | 中央値 | 一番先 | クリアターン | 激昂の割合 |
  | --- | --- | --- | --- | --- | --- | --- |
  | 0 | 0 | 4.5 | 5 | 5 | 12.6 | 35.2% |
  | 0 | 50 | 4.7 | 5 | 5 | 13.3 | 46.4% |
  | 0 | 100 | 4.3 | 5 | 5 | 13.1 | 36.5% |
  | 1 | 0 | 4.8 | 5 | 5 | 4.0 | 0.0% |
  | 1 | 50 | 16.6 | 16 | クリア | 6.1 | 6.1% |
  | 1 | 100 | 17.5 | 17 | クリア | 7.8 | 11.0% |

  この表は、画面に出ない魅了（小）を写しから外す前・空の列の手をまとめすぎていたのを直す前・量が予告に出ない溜め（狼の「溜める」など）への備えを足す前の作りで測った数字なので、最後の値はタスク7の確かめ8の結果で読む。要件8の試作の時間も同じ作りの数字である。

  この試作では、3人の速さ（クリアターン）と激昂の割合の差がはっきり出た。試作の敵の並びは `listStages --seed` と一致し、初めて落ちるまでのターンの始めは全部、中断データとして読めた。
* **攻め手（攻守 0）は、ほとんどの回が最初のボス（ゴブリンキング）か巨人で落ちる**。予告の攻撃を全く見ない決まりのためで、道具の誤りではない。間の 25 では平均 7.8（36 回）まで伸びる。
* **通常と守り手の到達ステージの差は小さく、ばらつきが大きい**（1回の通しの結果が、最初のボスを越えるかで大きく分かれる）。既定の 20 回では数ステージの差は偶然でも出る。山谷を見るときは 100 回ほどが要る。
* **読み 1 は「残りの行動の全部」ではなく「2手の組を、1手ごとに考え直す」形にした**（要件5）。REQ の「どこまで組み合わせるかは計画で決める」に当たる判断である。
* **100 回 × 3 人の時間は約 5〜6 分**（`autoPlay.mjs` の先頭のコメントの目安も同じ）。この PC の空き具合で大きく変わる（同じ計算で1回 3〜12 秒の幅が出た）。
* **量が予告に出ない溜めの目安**: 画面に出ない設定の幅の真ん中（`threatRoll` 0.5）を、何度も遊んだ人が経験で知っている量として使う。今回の抽選の結果は使わない。
* **備えの対象から外した攻撃**: デス・攻城兵器・穴掘りは、予告に量が出ていても盾で受け止められないので、盾の備えに数えない（要件5）。
* **数え方で決めたこと**（REQ に書かれていない所）: 英雄の放った回数に、混乱でひとりでに放った分は入れ、魅了で敵についた分は入れない。初めて落ちたのが魔王（変身の前）のときは、同じステージの行を落ちる前と後の2つに分ける。違う数え方がよければ、タスク4・6の前に知らせてほしい。
* **【関係する範囲】の外で読んだソースと理由**: `enemyBattle.js`（攻防の見込みに、ゲームを書き換えない計算が使えるかを見るため。使えた）、`phase.js`（金貨の換算）、`columnMarks.js`（ひとりでに放つ・魅了の印）、`piles.js`・`jokerDeck.js`・`card.js`（補充と戻る抽選で見えない札が写しに現れないかを見るため）、`elites.js`（写しの乱数の使われ方）、`castleHp.js`・`actPlace.js`・`gameStats.js`・`stageBonus.js`、`enemyMeteor.js`、マスターの表の見出し。監査の後の直しでは、予告と敵の状態が画面に出るかを見るために `js/view/`（`intentCards.js`・`intentParts.js`・`battleText.js`・`burrowView.js`・`enemyInfoText.js` など）・`js/looks/enemies/`・`js/scenes/BoardScene.js` を、列と枠で結果が変わる所を見るために `columnFire.js`・`hand.js`・`jokerReturn.js`・`releaseAll.js`・`releaseVanish.js`・敵の仕組みと `js/rules/behaviors/` のファイルを、溜めの次の攻撃の量の目安を求める口を見るために `enemyActions.js`・`enemyIntent.js`・`enemyTurn.js`・`enemyStrike.js`・`amountRoll.js` を、先の大きい攻撃をどのゲージで受け止められるかを見るために `battle.js`・`enemyDeath.js`・`enemyChant.js`・`enemyHeads.js`・`enemyRevenge.js`・`enemyLegion.js`・`enemySiege.js`・`enemyBurrow.js`・`enemyStock.js`・`trapGuard.js` を読んだ（道具はどれも、`js/rules/` のほかは import しない）。
* 【今の作り】と実コードの矛盾は見つからなかった。補足: 中断データとして読める形かを調べるとき、ステージに入ったターンだけは `beginStageBattle` の前でないと読めない（タスク4に書いた）。
