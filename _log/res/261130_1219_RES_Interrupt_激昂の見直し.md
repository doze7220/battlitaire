# RES: 作業計画・作業レポート (Interrupt) : 激昂の見直し（ゴーレムの体当たりの威力全体に激昂の倍率を掛け、激昂と猪の親の怒りを敵の左上の怒りマークで見せる）
* 参照元REQ: `./_log/req/261130_1219_Interrupt_激昂の見直し.md`

## 1. 作業目的
発注者の所見による激昂の見直し。次の2つを行う。
1. **ルールの変更**: ゴーレムの体当たりで、激昂の倍率を溜めた防御を含む威力全体に掛ける（`ragedAmount(攻撃 ＋ ステージの加算（攻撃） ＋ 溜め, 倍率, 1体のポイント)`）。今の「攻撃の分にだけ掛けて、溜めを後から足す」形をやめる。DEBUG のどの操作を行き来しても威力がずれない形のままにする。
2. **見せ方の追加**: 激昂している間（赤）と、猪の親子の怒りの局面の間（オレンジ）、敵の左上に、Canvas のパスで描いた怒りマーク（漫符）を1つ出し、ゆっくり脈打たせる。猪の親の「怒りを溜める」の予告の札の「怒り」の文字はやめる。

変えないもの: 激昂の設定の値（`rage.fromTurn` 16・`stepPercent` 20）と倍率の式（`enemyRage.js` の1か所）、ゴーレムの体当たりのほかの予告の量・防御・攻防、乱数の呼び出しの回数と順、`config.js`・`battleAnimConfig.js` の値、スプライト、最上部の「激昂 ⚔×1.2」の文字・位置、BGM の切り替え、中断データの形と版（12 のまま）。

## 2. アーキテクチャ設計

### 全体の形
* ルール層（`js/rules/`）は要件1だけを変える。威力の求め方を「予告の `baseAmount`（加算の後・倍率の前の攻撃）＋ `stock.spent`（攻撃に移した溜め。倍率の前）に倍率を掛ける」の1つの式にまとめ、`enemyIntent.js` の `refreshIntent` の1か所に置く。溜めの付け方（`enemyStock.js`）は攻撃の量を触らないようにし、付けた後の数え直しは `enemyIntent.js` の新しい関数 `stockedIntent` が `refreshIntent` を通して行う。
* 怒りマークは、出すかと色（激昂・怒りの局面）をシーンの補助（新規 `js/scenes/rageMarkPick.js`。ルール層の `enemySituationOf` と `game.enemyRage()` を読むだけ）で選び、位置と大きさは配置（`layout.js`）、脈打ちの倍率は anim（新規 `js/anim/rageMarkPulse.js` の式を `EnemyIdle` と `BattleDirector` が時計から求める）、形と色の描画は view（新規 `js/view/rageMarkView.js`）に置く。ルール層には怒りマークのための問い合わせを足さない。
* 敵の種類の識別子で分岐しない。マークを付ける体は「`enemyFigures` に行があり絵の体の HP が 0 より大きい → 絵、`hordePlaces` に行があり群れの体の HP が 0 より大きい → 群れ」という表の有無と HP（`bodyHp.js`）で決める。怒りの局面は `enemySituationOf(parts) === 'enraged'`（`parts` を持つのは設定の `brood` を持つ敵だけ）で決める。

### 区切りの順（どのタスクの終わりでも起動とプレイが壊れない）
タスク1（ルール）→ タスク2（マークの配置・形・脈打ちの部品。まだどこからも呼ばれない）→ タスク3（段取りの間に出す）→ タスク4（攻防の演出の間に出す）→ タスク5（「怒り」の文字をやめる）→ タスク6（通しの確かめ）→ タスク7（開発資料）。どのタスクの後でも、足した引数は既定値（`null`）で今と同じ描画になる。

### 要件1: ゴーレムの体当たりと激昂（タスク1）
* **威力の式（1か所）**: `refreshIntent(spec, intent, battleTurn, rage)` の `amount` を次に変える。
  `amount = ragedAmount(intent.baseAmount + stockSpentOf(intent), rageStatusOf(rage, battleTurn).percent, unitPointsOf(spec))`
  * `stockSpentOf` は `stock` のない予告で 0 なので、防御を溜めない敵・体当たりでない予告は今の `ragedAmount(baseAmount, …)` と同じ値（1つも変わらない）。
  * 体当たりは `baseAmount`（攻撃 3〜5 ＋ ステージの加算（攻撃））と `stock.spent`（溜め）を足してから倍率を掛け、1体のポイントの倍数に切り捨てる（式は `enemyRage.js` の `ragedAmount` を呼ぶだけで、同じ式を書き写さない）。
  * 例（攻撃 4・溜め 5・ゴーレムの1体のポイント 1）: 15 ターン目まで 9、16 ターン目 `floor(9×120/100)` = 10、17 ターン目 `floor(9×140/100)` = 12。15 に戻すと 9。
  * `refreshIntent` は `baseAmount`・`stock.spent`・ターン・`rage` だけから `amount` を決めるので、同じ予告に何度通しても同じ結果（ずれが溜まらない）。
* **溜めの付け方（`enemyStock.js` の `intentWithStock`）**: 攻撃の量 `amount` を触らない形にする（今は `amount − stock.spent` から素の攻撃を戻して溜めを足しているが、倍率を威力全体に掛けると `amount` から素の攻撃を戻せなくなるため）。
  * 体当たり（`spendStock: true`）: `defense` ＝ 素の防御、`stock: { gain: 素の防御, spent: 溜め }`（今と同じ）。`amount` はそのまま（数え直しは呼ぶ側の `stockedIntent` が行う）。
  * それ以外: `defense` ＝ 溜め ＋ 素の防御、`stock: { gain: 素の防御, spent: 0 }`（今と同じ）。`amount` はそのまま（今も `spent` 0 の予告では `amount − 0` で同じ値）。
  * 素の防御の求め方（`stock` があれば `stock.gain`、なければ `defense`）と、持ち越さない敵は予告そのものを返すことは今のまま。何も import しないのも今のまま。
  * JSDoc に「攻撃の量は付け直さない。威力は `enemyIntent.js` の `stockedIntent`／`refreshIntent` が `baseAmount + stock.spent` から求める。予告に溜めを付けるときは `stockedIntent` を通す」と書く。
* **溜めを付けて数え直す口（`enemyIntent.js` に新規 `stockedIntent(spec, intent, stock, battleTurn, rage)`）**:
  * 持ち越さない敵（`!carriesDefense(spec)`）は `intent` そのもの（同じオブジェクト。キーも増えない）を返す。
  * 持ち越す敵は `refreshIntent(spec, intentWithStock(spec, intent, stock), battleTurn, rage)` を返す（乱数は呼ばない）。
  * `enemyIntent.js` は `enemyStock.js` から `carriesDefense`・`intentWithStock` を追加で import する（`stockSpentOf` は今も import 済み。循環しない）。
* **呼ぶ所の付け替え**:
  * `Game.intentOf`: `intentWithStock(spec, intent, this.enemy.defenseStock ?? 0)` を `stockedIntent(spec, intent, this.enemy.defenseStock ?? 0, this.battleTurn, this.config.rage)` にする（`intentWithMinions`・`withMarkColumn` で包む順は今のまま）。`intentWithStock` の import を外し、`stockedIntent` を `enemyIntent.js` から import する（`stockAfterBattle` の import は残す）。DEBUG の「次の行動の指定」（`chooseEnemyIntent`）は `game.intentOf` を通るので、これで体当たりを指定したときも新しい威力になる。
  * `debugControls.js` の `setEnemyStock`（`addEnemyStock`・`clearEnemyStock` の共通の処理）: `intentWithStock(spec, enemy.intent, stock)` を `stockedIntent(spec, enemy.intent, stock, game.battleTurn, game.config.rage)` にする。import を付け替える（`carriesDefense` は残す）。
  * `setBattleTurn`（`debugControls.js`）と激昂の値を変えたときの数え直し（`debugRules.js` の `applyNow`）は今も `refreshIntent` を呼んでいるので、コードは変えない（式が変わるだけ）。
* **変わらないもの**: `createIntent`（予告を作るときの量・乱数）・`stockAfterBattle`（体当たりの予告の `defense` は 0 のまま）・防御を取るの量・溜まり方・剣で削られる量・`stock` の `gain`／`spent`（`spent` は倍率の前の溜め）・攻防の計算（城へ与えるのは予告の `amount`＝倍率の後の威力）・中断データの形と版（読み戻した予告は `amount` をそのまま使い、数え直さない。前の版で保存された体当たりの予告は古い威力のまま読まれ、DEBUG の操作をしたときだけ新しい式で数え直る）。
* **JSDoc の直し**: `combatants.js` の `EnemyIntent` の「体当たりの `amount` は溜めを足した後の量（倍率はかけない）」と `EnemyAction.spendStock` の「移し方は `intentWithStock`」、`Game.intentOf` の JSDoc、`debugControls.js` の `setEnemyStock`・`addEnemyStock` の JSDoc、`enemyIntent.js`・`enemyStock.js` の先頭の責務・関数の JSDoc を新しい形に合わせる（コードの動きは変えない）。

### 要件2: 怒りマーク（タスク2〜5）

#### 出すかと色（シーンの補助・新規 `js/scenes/rageMarkPick.js`）
* `rageMarkPickOf(battleLayout, typeId, rage, enemy)` → `RageMarkPick|null`（`{ kind: 'rage'|'enraged', body: 'figure'|'horde' }`）。乱数を呼ばず、状態を変えない。
  * `kind`: `rage.enraged` が真なら `'rage'`（激昂・赤。重なっても赤の1つだけ）、そうでなく `enemySituationOf(enemy.parts) === 'enraged'` なら `'enraged'`（怒りの局面・オレンジ）、どちらでもなければ `null` を返す。
  * `body`: `rageMarkBodyOf(battleLayout, typeId, enemy)`（`rageMarkView.js`）。`null` なら `null` を返す（倒れた敵など）。
  * 引数 `rage` は `{ enraged: boolean }`（`game.enemyRage()`）、`enemy` は `{ hp: number, parts?: EnemyParts|null }`。
  * import は `../rules/enemyParts.js` の `enemySituationOf` と `../view/rageMarkView.js` の `rageMarkBodyOf` だけ（シーンの補助はルール層と view を import してよい。`BoardScene.js` と同じ）。
* 段取りの間（`BoardScene.draw`）: 毎回 `rageMarkPickOf(this.layout.battle, game.enemy.typeId, game.enemyRage(), game.enemy)` を求めて `drawBoard` の新しい末尾の引数へ渡す。DEBUG でターンの番号・激昂の値・HP を変えると、次の描画からすぐ出る・消える。ターンの番号が 16 に上がるのは `startNextPhase`（ターンの始まり）なので、激昂に入ったターンの始まりに現れる。
* 攻防の演出の間（`BattleShowScene`）: `init` で1回だけ、攻防の前の写しから `rageMarkPickOf(this.layout.battle, this.before.enemyTypeId, this.game.enemyRage(), { hp: this.before.enemyHp, parts: this.before.enemyParts })` を求めて `this.rageMark` に持ち（コンストラクタで `null` に初期化）、`draw` で `drawBattleShow` の新しい末尾の引数へ渡す。攻防の演出の間は戦闘のターンが進まない（`startNextPhase` は演出の後）ので `game.enemyRage()` は攻防のターンのもの。これで、攻防の途中で最後のうり坊が倒れてもオレンジのマークは出ず、次の段取りから出る。

#### マークを付ける体（`js/view/rageMarkView.js` の `rageMarkBodyOf`）
* `rageMarkBodyOf(battleLayout, typeId, enemy)` → `'figure'|'horde'|null`:
  * `battleLayout.enemyFigures` に `typeId` の行があり、`figureHpOf(enemy) > 0` なら `'figure'`（巨人・ドラゴン・ゴーレム・毒キノコ・スライム・ネクロマンサー・親が生きている猪の親子）。
  * そうでなく `battleLayout.hordePlaces` に行があり、`hordeHpOf(enemy) > 0` なら `'horde'`（ゴブリン・骸骨・オーガ・侵略軍・狼の群れ・親が倒れてうり坊だけ残った猪の親子）。
  * どちらでもなければ `null`。
  * 識別子で分岐せず、表の有無と `bodyHp.js` の HP で決める（`enemyView.js` が絵・群れを描くかを決めるのと同じ考え）。

#### 位置と大きさ（`layout.js`・`figureScale.js`）
* `layout.js` に名前のある定数を足す（試遊で決め直す値。P10 で磨く）:
  * `RAGE_MARK_SIZE = 32`（マークの大きさ。四方 px）
  * `RAGE_MARK_INSET = Object.freeze({ x: 12, y: 12 })`（マークの中心の、体の左上の角から内側（右・下）へのずらし量 px。絵の矩形にも群れの範囲にも同じ値を使う）
* `createBattleLayout` で、群れの敵ごとの「群れの体が入る範囲の左上の角」を1回だけ求めて持つ（`hordeCorners`。識別子 → `{ x, y }`。凍結）:
  * 足元の範囲の並び `feet` ＝ 帯の行は `place.bands`（上下の帯）、ほかは `[place.area]`。
  * 左上 ＝ `{ x: min(feet の x) − place.size / 2, y: min(feet の y) − place.size }`（足元の範囲を体の大きさで広げた矩形の左上。標準の行では今の `enemy` の矩形の左上と同じ値）。体の数によらないので、体が減ってもマークは動かない。
  * 例（今の値）: 標準（ゴブリン・骸骨・狼の群れ。足元の範囲 x 580・y 145）→ 左上 (568, 121)・中心 (580, 133)。猪の親子のうり坊（上の帯 x 552・y 145・大きさ 24）→ 左上 (540, 121)・中心 (552, 133)。
* `BattleLayout` に次を足す（型の JSDoc も）:
  * `rageMarkSize: number`（＝ `RAGE_MARK_SIZE`）
  * `rageMarkCenter(typeId, body, scale)` → `{ x, y }|null`: `body` が `'figure'` なら `enemyFigures[typeId]` の縮んだ体の左上（`figureScale.js` の新規 `scaledTopLeft(figure, scale)`）＋ `RAGE_MARK_INSET`、`'horde'` なら `hordeCorners[typeId]` ＋ `RAGE_MARK_INSET`。行がなければ `null`。毎回新しいオブジェクト（状態は持たない）。
* `figureScale.js` に `scaledTopLeft(figure, scale)` を足す: 足元（矩形の下端の中央）を軸に体の倍率で縮めた絵の矩形の左上 `{ x: scaledX(figure, rect.x, scale), y: footY + (rect.y − footY) × scale }`（`footY = rect.y + rect.h`。倍率 1 なら `rect.x`・`rect.y`）。`lift` で持ち上げた敵は持ち上げた矩形（`enemyFigures` の `rect`）が元になる。
* 描画でのずれ（`rageMarkView.js` の `drawRageMark`）:
  * 段取りの間（`figure` が null）: `entrance` があり `visible` が偽なら描かない。`entrance.dx` だけ右へずらす（絵・群れと一緒）。待機の伸び縮みにはつけない。
  * 攻防の演出の間（`figure` が null でない）: `body` が `'figure'` なら `figure.visible` が偽のとき描かず、`figure.dx`・`figure.dy`（駆け寄り・倒れる動きのずれ）だけずらす（倒れる動きと一緒に動き、絵が消えると消える。ための傾き・へこみにはつけない）。`body` が `'horde'` なら `enemy.hp`（演出の HP の表示値）が 0 以下のとき描かない（ずらさない）。
  * 体の倍率は `bodyScale(enemyFigures[typeId].minScale, enemy.hp, enemy.maxHp)`（`enemyView.js` が絵に使う倍率と同じ。`'horde'` では 1）。スライムが縮むとマークも縮んだ体の左上へ動く。

#### 形と色（`js/view/rageMarkView.js` の `drawRageMarkShape`）
* 形: 中心を原点に、4つの象限に1つずつ角ばった「く」の字の折れ線（3点）を、十字のすき間を挟んで中心へ向けて描く。象限の向き `(sx, sy) ∈ {±1}²` ごとに、点は `(sx·flare, sy·reach)` → `(sx·gap, sy·gap)` → `(sx·reach, sy·flare)`（どれも大きさ × 割合。頂点が中心に近く、腕が外へ開く形）。割合は名前のある定数 `RAGE_MARK_SHAPE = Object.freeze({ gap: 0.08, flare: 0.2, reach: 0.46 })`（初期値。試遊で決め直す）。
* 線: 芯の太さ `RAGE_MARK_LINE_WIDTH`（大きさに対する割合。初期値 0.14）、縁取りは同じ折れ線を先に暗い色 `RAGE_MARK_OUTLINE_COLOR`（初期値 `'#2b0a0a'`）で、芯の太さ ＋ `RAGE_MARK_OUTLINE_WIDTH` × 2（片側の縁取りの幅 px。初期値 3）の太さで引き、その上に芯の色で引く。角は `lineJoin = 'miter'`、端は `lineCap = 'round'`（角ばった「く」の字で、端だけ丸める）。
* 色（`RAGE_MARK_COLORS` の表。名前のある定数）: `rage: '#e53935'`（赤）、`enraged: '#ffb347'`（オレンジ。`intentView.js` の `BADGE_LABEL_COLOR` と同じ値を初期値にする。import はしない）。
* 脈打ち: 渡された倍率 `pulse` で、中心を軸に `ctx.translate(cx, cy)` → `ctx.scale(pulse, pulse)` で大きさを変える（線の太さも一緒に変わる）。`ctx.save()`／`ctx.restore()` で囲む。描画は状態を持たず、時刻を読まない。
* 型（JSDoc の `@typedef`）: `RageMarkKind`（`'rage'|'enraged'`）・`RageMarkBody`（`'figure'|'horde'`）・`RageMarkPick`（`{ kind, body }`）・`RageMarkLook`（`{ kind, body, scale }`。`scale` は脈打ちの倍率）。

#### 脈打ち（anim・新規 `js/anim/rageMarkPulse.js`）
* `RAGE_MARK_PULSE = Object.freeze({ periodMs: 1200, depth: 0.12 })`（周期・大きさの幅 ±12%。試遊で決め直す値）と、`rageMarkScale(clock)` ＝ `1 + depth × sin(2π × clock / periodMs)`（`periodMs` が 0 以下なら 1）。描画も状態の変更もしない。何も import しない。
* 段取りの間の時計: `EnemyIdle`（`js/anim/enemyIdle.js`）に `markScale`（初期値 1）を足し、`update` で `this.markScale = rageMarkScale(this.clock)` を書く。型 `EnemyIdleLook` に `markScale` を足す。
* 攻防の演出の時計: `BattleDirector.view()` の戻り値（型 `BattleLook`）に `markScale: rageMarkScale(this.clock)` を足す（ヒットストップの間は演出の時計と一緒に止まる）。

#### 描く順と受け渡し
* `battleStageView.js` の `drawBattleStage` の `state` に `rageMark`（`RageMarkLook|null`。既定 `null`）を足し、手前の兵（`'front'` の層）の後・予告（`drawEnemyIntent`）の前に `drawRageMark(ctx, battleLayout, enemy, rageMark, figure, entrance)` を呼ぶ（敵の絵・群れ・子・兵より手前、予告の札より奥）。先頭の責務の描く順を直す。
* `boardView.js` の `drawBoard` に末尾の引数 `rageMark = null`（`RageMarkPick|null`）を足し、`drawBattleStage` へ `rageMark: rageMark === null ? null : { kind: rageMark.kind, body: rageMark.body, scale: idle === null ? 1 : idle.markScale }` を渡す。
* `battleShowView.js` の `drawBattleShow` に末尾の引数 `rageMark = null`（`RageMarkPick|null`）を足し、`drawBattleStage` へ `{ kind, body, scale: look.markScale }`（`rageMark` が null なら null）を渡す。戦闘の段の揺れ（`translate`）と切り抜きの中で描かれる。
* `BoardScene.js`・`BattleShowScene.js` は上の「出すかと色」のとおりに求めて渡すだけ。

#### 「怒り」の文字をやめる（タスク5）
* `battleText.js` の `BADGE_LABELS` から `rage: '怒り'` の行を外す（`crouch: '身をかがめる'` は残す）。`intentBadgeLabel` は `null` を返すようになり、`intentView.js` の今の分岐（`label === null` のときは幅に足さず描かない）で札は溜めの絵だけになる（札の幅・並び・目立たせは、文字がない分のほかは今と同じ）。
* `battleText.js`（先頭の責務・表の説明・`intentBadgeLabel` の JSDoc）と `intentView.js`（先頭の責務・`BADGE_LABEL_FONT`・`BADGE_LABEL_COLOR` の説明）から「怒り」の文字の説明を外す（コメントだけ。値は変えない）。予告の名前「怒りを溜める」（`VARIANT_LABELS`。合図の文字に使う）は変えない。

### 要件3: 確かめ（全タスク。まとめはタスク6）
* 一時スクリプトはスクラッチのフォルダ（リポジトリの外）に置き、終わったら消す。変更前は本 REQ のコミット `3eab3c1` を `git archive 3eab3c1 js | tar -x -C <スクラッチ>/old` で取り出して比べる（リポジトリの状態を変える git 操作はしない）。`BoardScene` を回す確かめは、`oz` を記録するだけの代用（`oz/ENGINE_API.md` の口の形だけを真似る。`oz/src/` は読まない）へ、`assets/` の指定子をリポジトリの `assets/` へ解く `module.register` のローダーをスクラッチに置いて行う。
* **ルール（タスク1）**:
  * 全敵種 × 種（4 つ以上）× 戦闘のターン 1〜20 で、変更前と作業ツリーの `Game`（同じ乱数の種）の予告を作り比べる（`battleTurn` を入れて `planIntent` を続けて呼ぶ。ゴーレムは `defenseStock` を 0・5・18 などにして溜めを持った体当たりも出す）。体当たり（`spendStock: true`）のほかの予告は、`amount`・`baseAmount`・`defense`・`stock`・ほかのキー（JSON）と乱数の呼び出しの回数が変更前と同じ。体当たりは `amount` が `ragedAmount(baseAmount + stock.spent, 倍率, 1体のポイント)` で、`defense`・`stock`・乱数の呼び出しは変更前と同じ。
  * 例の数字: 攻撃 4（加算 0）・溜め 5 の体当たりで、ターン 15・16・17・15 と `setBattleTurn` すると `amount` が 9・10・12・9。
  * 行き来してずれない: 体当たり・防御を取る・攻撃・身をかがめるの予告それぞれで、`setBattleTurn`（15 → 16 → 17 → 20 → 15 など）・`setRuleValue` の `rage.fromTurn`／`rage.stepPercent`（変えて戻す）・`addEnemyStock`（何回か）／`clearEnemyStock`・`chooseEnemyIntent`（体当たりを指定）を混ぜて何度通しても、毎回 `amount` が「そのときのターンと激昂の値の `ragedAmount(baseAmount + 溜め)`」に等しく、元に戻すと元の予告と同じ（JSON が一致）。防御を取るの `defense`・`stock.gain` は激昂の間も倍率で増えない。
  * 攻防: 激昂の間の体当たりの攻防で、城へ与える量（出来事）が予告の `amount` と同じ。`stockAfterBattle` の結果が変更前と同じ。
  * 中断データ: 体当たりの予告を持つ段取り・3択の段階で `toSuspendData` → `JSON` → `readSuspendData` → `restoreGame` が通り、読み戻した予告の `amount`・`stock` が書き出す前と同じ。版は 12 のまま。
* **怒りマーク（タスク2〜5）**:
  * 配置: `rageMarkCenter` の値を全敵種で書き出す（絵の敵は `scale` 1 と縮んだ値、群れの敵は体の数によらない値）。標準の群れの左上が今の `enemy` の矩形の左上と同じ。
  * `BoardScene` の `init` → `update` → `draw`（記録するだけの ctx）を、激昂の前後（ターン 15→16。DEBUG の `setBattleTurn`・激昂の値の変更を含む）・猪の親子の怒りの局面（うり坊を 0 にした・攻防でうり坊が全部倒れた・親が倒れてうり坊だけ残った）・攻防の演出（敵を倒した攻防を含む）を含めて回し、Error がなく `save`／`restore` の数がそろうこと。怒りマークの線（`RAGE_MARK_COLORS` の色の `stroke`）が、激昂・怒りの局面のフレームだけで、1フレームに1つだけ描かれること（重なったときは赤だけ）。激昂していない・怒りの局面でない間は描かれないこと。攻防の途中でうり坊が全部倒れた攻防では、その演出の間はオレンジが出ず、次の段取りから出ること。敵を倒した攻防では、絵の敵は `figure.visible` が偽になると、群れの敵は演出の HP が 0 になると描かれないこと。
  * 変わらないこと: マークを描かないフレームの描画の呼び出し（記録する ctx の列）が、変更前と同じ（違うのは猪の親の「怒りを溜める」の札の「怒り」の文字が無くなった所だけ）。
* **検索**: `js/` に `Math.random`（`playRng.js` を除く）・`requestAnimationFrame`・`addEventListener`・`getContext`・`performance.now`・`Date.now` が増えていない。足したコードに敵の種類の識別子（`'boar'`・`'golem'` など）で分岐する if がない。`js/rules/config.js`・`js/anim/battleAnimConfig.js`・`assets/sprites/`・`oz/`・`js/rules/suspendData.js`・`js/rules/enemyRage.js`・`js/rules/debugRules.js` に差分がない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/rules/`（予告の威力の求め方）・`./js/view/`（怒りマークの配置・形・描く順、予告の札の文字）・`./js/anim/`（脈打ちの倍率）・`./js/scenes/`（マークを出すかと色の選び方・受け渡し）
*   **関連する論理クラス**:
    *   ルール: `enemyIntent.js`（`refreshIntent` の式・新規 `stockedIntent`）、`enemyStock.js`（`intentWithStock`）、`Game.js`（`intentOf`）、`debugControls.js`（`setEnemyStock`）、`combatants.js`（JSDoc だけ）。読むだけ: `enemyRage.js`（`rageStatusOf`・`ragedAmount`）、`debugRules.js`、`enemyParts.js`（`enemySituationOf`）、`suspendData.js`。
    *   新規: `js/view/rageMarkView.js`（怒りマークの形・色・付ける体・描く）、`js/anim/rageMarkPulse.js`（脈打ちの式）、`js/scenes/rageMarkPick.js`（出すかと色と体の選び方）。
    *   更新: `layout.js`（`rageMarkSize`・`rageMarkCenter`）、`figureScale.js`（`scaledTopLeft`）、`battleStageView.js`（描く順）、`boardView.js`・`battleShowView.js`（受け渡し）、`enemyIdle.js`（`markScale`）、`battleDirector.js`（`BattleLook.markScale`）、`BoardScene.js`・`BattleShowScene.js`（選んで渡す）、`battleText.js`（`BADGE_LABELS`）、`intentView.js`（コメントだけ）。

### 参照する責務
*   `js/rules/` : ルールとその設定。`oz` や `js/` のほかのフォルダの import、Canvas・DOM・音・時間（`dt` を含む）を扱うこと、`Math.random` の直接の呼び出し、画面の座標や色は責務違反。
*   `js/rules/enemyRage.js` : 戦闘のターンと設定の `rage` から激昂しているかと倍率を求め（`rageStatusOf`）、倍率をかけた攻撃の量を求める（`ragedAmount`。整数だけで `floor(量 × 倍率 ÷ 100)` を求め、1体のポイントの倍数に切り捨てる）。激昂の式はここ1か所。純粋関数。`unitPoints.js` だけを import し、敵の識別子を読まない。（今回は変えない）
*   `js/rules/enemyIntent.js` : 敵の行動にステージの加算（攻撃の量・防御の量）と防御の量を付け、攻撃の量に激昂の倍率をかけて予告を作り（`createIntent`）、戦闘のターンを変えたときに攻撃の量を数え直す（`refreshIntent`。`baseAmount` から `amount` を求め直す。乱数は呼ばない）。予告にステージの加算を足し激昂の倍率をかけるのはここ1か所。純粋関数（乱数は渡されたものだけ）。
*   `js/rules/enemyStock.js` : ターンをまたいで防御を持ち越す敵（ゴーレム）の純粋な計算（何も import しない）。持ち越すかの判定 `carriesDefense(spec)`・予告への溜めの付け方 `intentWithStock(spec, intent, stock)`（何度通しても同じ。持ち越さない敵は予告そのもの）・攻撃に移した溜め `stockSpentOf`・攻防の後の溜め `stockAfterBattle`・中断データの形の確かめ `isEnemyStockShape`。敵の種類の識別子で分岐しない。
*   `js/rules/Game.js` : ゲーム全体の状態の保持と問い合わせ・操作。予告を作るとき、持ち越した溜め `enemy.defenseStock` を付ける。`enemyRage()`（`{ enraged, percent }`）が激昂を答え、画面・BGM はこれを読むだけ。
*   `js/rules/debugControls.js` : DEBUG タブから呼ばれる、ゲームの状態を書き換えるデバッグ用の操作（戦闘のターンの番号 `setBattleTurn`（予告を `refreshIntent` で数え直す）・持ち越した溜めの操作（`enemy.defenseStock` を書き換えて予告を付け直す）・次の行動の指定など）。段取り中だけ効き、行動の回数は使わない。
*   `js/rules/enemyParts.js` : 親と子を持つ敵の純粋な計算（何も import しない）。局面（`ENEMY_SITUATIONS`・`enemySituationOf`）など。
*   `js/scenes/` : シーンとシーンの補助モジュール（`Scene` を継承しない）。入力を受けてルール層の操作を呼ぶこと、`anim` の時間を進めること、`view` を呼んで描くこと。ルールの判定や計算を書くこと（ルール層を呼ぶ）、細かい描画の処理（`view` に置く）は責務違反。
*   `js/view/` : 描き方と画面の配置（座標と大きさ。絵の敵の体の大きさ `figureScale.js` を含む。時間で進まない純粋関数で、`anim` からも使う）。ゲームの状態を変えること、ルールの判定、時間で進む動き（`anim` に置く）、`Sound` の import は責務違反。
*   `js/anim/` : 時間で進む見た目の動き。ルール層の操作の結果を受けて、見た目の値を作る（描画しない、ゲームの状態に触れない）。
*   `js/view/layout.js` : 画面の配置を一手に持つ（戦闘の段の敵の絵（`enemyFigures.js` に組み立てを任せる）・群れの敵の並び（`hordePlaces.js` の表）・子の待つ場所（`minionPlaces.js`）など）。ルール層は import せず、数の情報は引数で受け取る。状態は変えない。
*   `js/view/figureScale.js` : 絵の敵の体の大きさ（`bodyScale`。足元＝矩形の下端の中央を軸に縮む）と、倍率に合わせた当たる x（`scaledX`）・シールドの範囲（`scaledShieldArea`）・予告の札の高さ（`scaledIntentY`）を求める純粋関数。何も import しない。
*   `js/view/hordePlaces.js` : 群れの敵の種類ごとの兵の大きさと群れ・陣地の範囲の表（猪の親子のうり坊は `bands`。帯は `figureBands` から）。（今回は読むだけ）
*   `js/view/bodyHp.js` : 敵の状態から、群れの体（子）と絵の体（親）が受け持つ HP を読む純粋関数（`hordeHpOf`・`figureHpOf`）。（今回は読むだけ）
*   `js/view/battleStageView.js` : 最上段（戦闘）の描画（背景 → 奥の兵 → 城 → 敵の図形（`enemyView.js`）→ 攻城兵器 → 絵の手前の子・帯で並ぶ群れの手前の兵 → 手前の兵 → 予告と数え下ろし（`intentView.js`））。段取りの間の待機の見た目・入りの見た目、攻防の演出中の絵の見た目（倒れる動き）を受け取って渡す。
*   `js/view/enemyView.js` : 戦闘の段の敵の絵・群れ・子・シールドマークの描画（段取りの間は入りのずれ、攻防の演出中は絵だけを倒れる動き・駆け寄りのずれで描く）。（今回は変えない。マークの位置の考えをそろえる相手）
*   `js/view/boardView.js` : 盤面全体の描画の取りまとめ。`anim` の見た目の値（段取りの間の敵の待機の見た目と入りの見た目を戦闘の段へ渡すことを含む）を各部品に渡す。状態は読むだけで変えず、ルールの判定は行わない。
*   `js/view/battleShowView.js` : 攻防の演出中の最上段の描画の取りまとめ（戦闘の段・最上部のゲージ（激昂を含む）など）。状態は変えず、ルール層・anim は実行時に import しない。
*   `js/view/battleText.js` : 画面に出す文字（予告の札に量の代わりに出す文字の表 `BADGE_LABELS` と `intentBadgeLabel`、激昂の倍率の文字など）。計算はせず、ルール層は実行時に import しない。
*   `js/view/intentView.js` : 敵の頭の上の予告の札の描画（量のない行動の札に量の代わりの文字を出す。`BADGE_LABEL_FONT`・`BADGE_LABEL_COLOR`）。状態は変えない。
*   `js/view/topGaugeView.js` : 最上部のゲージ（「激昂 ⚔×1.2」を含む）。（今回は変えない）
*   `js/anim/enemyIdle.js` : 敵の待機の伸び縮み。段取りの間の見た目の入れ物（`EnemyIdle`。自分の時計）と、攻防の間の絵の姿勢（`sampleFigurePose`）。描画も状態の変更もしない。
*   `js/anim/battleDirector.js` : 攻防の演出全体の管理（演出の時計・描画用の見た目の値 `BattleLook` を作る）。描画せず、ゲームの状態に触れない。
*   `js/scenes/BoardScene.js` : 盤面のシーン。ルール層の問い合わせと anim の見た目の値から盤面を描く（状態は変えない）。
*   `js/scenes/BattleShowScene.js` : 攻防の演出のシーン。結果を anim に渡して時間を進め、見た目の値を view に渡して描く。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   2章「敵」の **激昂**: 「持ち越す敵（ゴーレム）の体当たりの溜めの分（`refreshIntent` が溜めを足し直す）にはかけない」を、「体当たりは溜めを足した威力全体にかける（`ragedAmount(baseAmount + stock.spent, 倍率, 1体のポイント)`。`refreshIntent` の1か所。溜めそのもの（防御・溜まり方・攻防の後の溜め・`stock.spent`）にはかけない）」に直す。「かけるのは `createIntent` の1か所」を「かけるのは `enemyIntent.js`（`createIntent`・`refreshIntent`）だけ」に直す。激昂の画面の見せ方に、敵の左上の赤い怒りマーク（下記）を足す。
*   2章 **ターンをまたいで防御を溜める敵（ゴーレム）**: 「予告への付け方」を、`intentWithStock` は `defense`・`stock` だけを付け直し（攻撃の量は触らない）、予告に溜めを付けるのは `enemyIntent.js` の `stockedIntent`（`intentWithStock` の後に `refreshIntent` で威力を数え直す。持ち越さない敵は予告そのもの）で、付けるのは `Game.intentOf` と DEBUG の溜めの操作、と直す。「体当たりの威力の決まる時」の「激昂が重なると攻撃の分だけ倍率がかかる」を「激昂が重なると溜めを含む威力全体に倍率がかかる」に直す。中断データは形・版を変えず、読み戻した予告の量はそのまま使う、を足す。
*   2章 **親と子を持つ敵（猪の親子）**: 怒りの局面の間、親の左上にオレンジの怒りマークが出続ける（激昂と重なれば赤だけ）、怒りを溜めるの札に「怒り」の文字は出さない（溜めの絵だけ）、と直す（「怒り」の文字を書いている所（53 行目付近の画面の説明を含む）を検索して直す）。
*   2章 画面の説明（戦闘の段）: **怒りマーク**の項を足す（出す間と色・重なり・位置（絵の敵は縮んだ絵の矩形の左上・群れの敵は群れの体が入る範囲の左上・親が倒れたうり坊は帯の範囲の左上。`RAGE_MARK_INSET` だけ内側）・大きさ・脈打ち・描く順（手前の兵の後・予告の前）・攻防の演出の間は攻防の前の状態のまま・倒れたら消える・初期値）。
*   4章の表:
    *   `js/rules/enemyIntent.js`: `refreshIntent` の式（`baseAmount + stockSpentOf` に倍率）と新規 `stockedIntent`。末尾の「激昂の倍率を素の攻撃の量にだけかけて溜めの分を足し直す（体当たりの溜めの分に倍率はかからない）」を直す。
    *   `js/rules/enemyStock.js`: `intentWithStock` は `defense`・`stock` だけを付け直す（攻撃の量は触らない。呼ぶのは `stockedIntent`）。
    *   `js/rules/Game.js`・`js/rules/debugControls.js`: 溜めを付けるのは `stockedIntent`（`intentWithStock` の記述を直す）。2章 212 行目付近（DEBUG の溜めの操作の説明）の「予告を `intentWithStock` で付け直す」も直す。
    *   新規 `js/view/rageMarkView.js`・`js/anim/rageMarkPulse.js`・`js/scenes/rageMarkPick.js` の行を足す。
    *   `js/view/layout.js`（`RAGE_MARK_SIZE`・`RAGE_MARK_INSET`・`BattleLayout.rageMarkSize`・`rageMarkCenter`・群れの左上 `hordeCorners`）・`js/view/figureScale.js`（`scaledTopLeft`）・`js/view/battleStageView.js`（描く順に怒りマーク）・`js/view/boardView.js`・`js/view/battleShowView.js`（怒りマークの受け渡し）・`js/anim/enemyIdle.js`（`markScale`）・`js/anim/battleDirector.js`（`BattleLook.markScale`）・`js/scenes/BoardScene.js`・`js/scenes/BattleShowScene.js`（`rageMarkPickOf` で選んで渡す）・`js/view/battleText.js`（`BADGE_LABELS` は身をかがめるだけ）・`js/view/intentView.js`（「怒り」の文字の記述を外す）の行を直す。
    *   `js/view/` の行の「時間で進まない純粋関数で、`anim` からも使う」の例、`js/scenes/` の行の補助モジュールの例に、必要なら新規ファイルを足す。

## 3. タスクリスト
※ 共通の作業（どのタスクでも行う）: 追加・変更した関数・型・定数・表の行の JSDoc と、ファイル先頭の責務（3行以内）の記載漏れ・古い説明の残りがないことを確かめる。変更した .js の構文チェック（`node --input-type=module --check < <ファイル>`）。本 RES の「4. 詳細作業内容」にそのタスクの作業内容（確かめの結果を含む）を記入し、タスクを [x] にする。開発資料に影響が出ることが分かったら、資料本体は直さず『開発資料の更新予定』欄に追記する。確かめは2章「要件3」の要領（一時スクリプトはスクラッチに置き、終わったら消す。`git archive 3eab3c1` を変更前として比べる）。敵の種類の識別子で分岐する if を書かない。数値は表・名前のある定数に置く。`draw` の中で状態を変えない。描画は時計を持たない。`ctx` の状態を変える描画は `save`・`restore` で囲む。`js/rules/config.js`・`js/anim/battleAnimConfig.js`・`assets/sprites/`・`oz/`・`js/rules/enemyRage.js`・`js/rules/suspendData.js`・`js/rules/debugRules.js` は変えない。

*   [x] タスク1: ゴーレムの体当たりの威力全体に激昂の倍率を掛ける（ルール）
    *   **対象ファイル** :
        *   `./js/rules/enemyIntent.js` :（更新）
        *   `./js/rules/enemyStock.js` :（更新）
        *   `./js/rules/Game.js` :（更新。`intentOf` と import と JSDoc だけ）
        *   `./js/rules/debugControls.js` :（更新。`setEnemyStock` と import と JSDoc だけ）
        *   `./js/rules/combatants.js` :（更新。JSDoc だけ）
    *   **作業内容** :
        *   `enemyIntent.js`: `refreshIntent` の `amount` を `ragedAmount(intent.baseAmount + stockSpentOf(intent), 倍率, 1体のポイント)` にする。新規 `stockedIntent(spec, intent, stock, battleTurn, rage)`（持ち越さない敵は `intent` そのもの、持ち越す敵は `refreshIntent(spec, intentWithStock(spec, intent, stock), battleTurn, rage)`）を足し、`carriesDefense`・`intentWithStock` を import する。先頭の責務・`refreshIntent` の JSDoc・新しい関数の JSDoc を書く（2章 要件1「威力の式」「溜めを付けて数え直す口」）。
        *   `enemyStock.js`: `intentWithStock` が `amount` を触らない形にする（`defense`・`stock` の付け方・持ち越さない敵の扱い・何も import しないのは今のまま）。先頭の責務と JSDoc（例の数字を含む）を直す（2章 要件1「溜めの付け方」）。
        *   `Game.js`: `intentOf` を `stockedIntent` で付ける形にし、import を付け替える。`intentOf` の JSDoc を直す（2章 要件1「呼ぶ所の付け替え」）。
        *   `debugControls.js`: `setEnemyStock` を `stockedIntent` で付ける形にし、import を付け替える。`setEnemyStock`・`addEnemyStock` の JSDoc を直す（体当たりは溜めを足した威力にそのときの倍率がかかる）。
        *   `combatants.js`: `EnemyIntent` の「体当たりの `amount` は溜めを足した後の量（倍率はかけない）」を「溜めを足した後の量に激昂の倍率をかけた量（`enemyIntent.js` の `refreshIntent`）」に、`EnemyAction.spendStock` の「移し方は `intentWithStock`」を「移し方は `enemyStock.js` の `intentWithStock`、威力は `enemyIntent.js` の `stockedIntent`」に直す（JSDoc だけ）。
        *   確かめ: 2章 要件3の「ルール」すべて（変更前との予告の比べ・例の数字・行き来してずれない・攻防・中断データ）。
*   [x] タスク2: 怒りマークの配置・形・脈打ちの部品を足す（まだ呼ばない）
    *   **対象ファイル** :
        *   `./js/view/figureScale.js` :（更新）
        *   `./js/view/layout.js` :（更新）
        *   `./js/view/rageMarkView.js` :（新規）
        *   `./js/anim/rageMarkPulse.js` :（新規）
    *   **作業内容** :
        *   `figureScale.js`: `scaledTopLeft(figure, scale)` を足す。先頭の責務に「縮んだ体の左上」を足す（2章 要件2「位置と大きさ」）。
        *   `layout.js`: `RAGE_MARK_SIZE`・`RAGE_MARK_INSET`（JSDoc に「試遊で決め直す値」）、`createBattleLayout` の `hordeCorners`、`BattleLayout` の `rageMarkSize`・`rageMarkCenter` を足す（型 `BattleLayout` の JSDoc・`createBattleLayout` の JSDoc・先頭の責務に怒りマークの位置と大きさ）。`figureScale.js` の `scaledTopLeft` を import する（2章 要件2「位置と大きさ」）。
        *   `rageMarkView.js`（新規）: 先頭の責務（怒りマークの形・色・付ける体の選び方・描画。状態は変えず、ルール層・anim は実行時に import しない）、型 `RageMarkKind`・`RageMarkBody`・`RageMarkPick`・`RageMarkLook`、定数 `RAGE_MARK_COLORS`・`RAGE_MARK_OUTLINE_COLOR`・`RAGE_MARK_OUTLINE_WIDTH`・`RAGE_MARK_LINE_WIDTH`・`RAGE_MARK_SHAPE`、関数 `rageMarkBodyOf`・`drawRageMark`（ずれと見えるかの決まり）・`drawRageMarkShape`（形・縁取り・脈打ち）を書く（2章 要件2「マークを付ける体」「位置と大きさ」の描画でのずれ・「形と色」）。import は `bodyHp.js`（`figureHpOf`・`hordeHpOf`）と `figureScale.js`（`bodyScale`）だけ。
        *   `rageMarkPulse.js`（新規）: 先頭の責務、`RAGE_MARK_PULSE`・`rageMarkScale(clock)` を書く（2章 要件2「脈打ち」）。
        *   確かめ: 2章 要件3の「配置」（全敵種の `rageMarkCenter`。標準の群れの左上が今の `enemy` の矩形の左上と同じ・体の数によらない・スライムの縮み）。`rageMarkScale` が 0・300・600・900・1200 ms で 1・1.12・1・0.88・1（誤差の範囲）。`drawRageMarkShape` を記録する ctx で呼び、`save`／`restore` がそろい、線が 4 本の折れ線 × 2 回（縁取りと芯）であること。既存の描画の呼び出しが変更前と同じ（まだ呼ばれない）。
*   [x] タスク3: 段取りの間に怒りマークを出す
    *   **対象ファイル** :
        *   `./js/scenes/rageMarkPick.js` :（新規）
        *   `./js/anim/enemyIdle.js` :（更新）
        *   `./js/view/battleStageView.js` :（更新）
        *   `./js/view/boardView.js` :（更新）
        *   `./js/scenes/BoardScene.js` :（更新。`draw` と import と JSDoc だけ）
    *   **作業内容** :
        *   `rageMarkPick.js`（新規）: 先頭の責務（怒りマークを出すか・色・付ける体を、ルール層の激昂の状態と親と子の局面から選ぶシーンの補助。状態を持たない）と `rageMarkPickOf(battleLayout, typeId, rage, enemy)` を書く（2章 要件2「出すかと色」）。
        *   `enemyIdle.js`: `EnemyIdle` に `markScale` を足し、`update` で `rageMarkScale(this.clock)` を書く。型 `EnemyIdleLook`・先頭の責務に足す（2章 要件2「脈打ち」）。
        *   `battleStageView.js`: `drawBattleStage` の `state` に `rageMark`（既定 null）を足し、手前の兵の後・予告の前に `drawRageMark` を呼ぶ。`state` の JSDoc と先頭の責務の描く順を直す（2章 要件2「描く順と受け渡し」）。
        *   `boardView.js`: `drawBoard` に末尾の引数 `rageMark = null` を足し、`idle.markScale` と合わせて戦闘の段へ渡す。JSDoc と先頭の責務に足す。
        *   `BoardScene.js`: `draw` で `rageMarkPickOf(...)` を求めて `drawBoard` の末尾へ渡す。`draw` の JSDoc に足す。
        *   確かめ: 2章 要件3の「怒りマーク」のうち段取りの間（激昂の前後・DEBUG のターンの番号と激昂の値の変更ですぐ出る／消える・猪の親子の怒りの局面・親が倒れてうり坊だけ残った状態・重なりは赤の1つだけ・入りのずれ・スライムの縮み・倒れた敵には出ない）。マークを描かないフレームの描画の呼び出しが変更前と同じ。`BoardScene` の `init` → `update` → `draw` が Error なく回り、`save`／`restore` がそろう。
*   [x] タスク4: 攻防の演出の間に怒りマークを出す
    *   **対象ファイル** :
        *   `./js/anim/battleDirector.js` :（更新）
        *   `./js/view/battleShowView.js` :（更新）
        *   `./js/scenes/BattleShowScene.js` :（更新。コンストラクタ・`init`・`draw` と import と JSDoc だけ）
    *   **作業内容** :
        *   `battleDirector.js`: 型 `BattleLook` に `markScale` を足し、`view()` で `rageMarkScale(this.clock)` を入れる。先頭の責務の見た目の値に足す（2章 要件2「脈打ち」）。
        *   `battleShowView.js`: `drawBattleShow` に末尾の引数 `rageMark = null` を足し、`look.markScale` と合わせて戦闘の段へ渡す。JSDoc と先頭の責務に足す（2章 要件2「描く順と受け渡し」）。
        *   `BattleShowScene.js`: コンストラクタで `this.rageMark = null`、`init` で攻防の前の写しから `rageMarkPickOf(...)` を1回求め、`draw` で `drawBattleShow` の末尾へ渡す。JSDoc（フィールド・`init`・`draw`）と先頭の責務に足す（2章 要件2「出すかと色」の攻防の演出の間）。
        *   確かめ: 2章 要件3の「怒りマーク」のうち攻防の演出の間（絵の敵は駆け寄り・倒れる動きのずれについて動き、倒れて見えなくなると消える・群れの敵は演出の HP が 0 で消える・攻防の途中でうり坊が全部倒れてもその演出ではオレンジが出ず次の段取りから出る・激昂の攻防では赤・揺れの中で描かれる）。マークを描かない攻防のフレームの描画の呼び出しと時間割が変更前と同じ。`BoardScene` の `init` → `update` → `draw` が攻防の演出を含めて Error なく回る。
*   [x] タスク5: 猪の親の「怒りを溜める」の札の「怒り」の文字をやめる
    *   **対象ファイル** :
        *   `./js/view/battleText.js` :（更新）
        *   `./js/view/intentView.js` :（更新。コメントだけ）
    *   **作業内容** :
        *   `battleText.js`: `BADGE_LABELS` から `rage` の行を外す。先頭の責務・表の説明・`intentBadgeLabel` の JSDoc から「怒り」を外す（2章 要件2「「怒り」の文字をやめる」）。
        *   `intentView.js`: 先頭の責務・`BADGE_LABEL_FONT`・`BADGE_LABEL_COLOR` の説明から「怒り」を外す（値・処理は変えない）。
        *   確かめ: 怒りを溜めるの予告の札が溜めの絵だけになり、札の幅が「絵だけの札」の幅（`padX × 2 + iconW`）になる。身をかがめるの札は「身をかがめる」の文字が今のまま。ほかの予告の札の描画の呼び出しが変更前と同じ。合図の文字（`enemyActionText`）の「怒りを溜める」は今のまま。
*   [x] タスク6: 通しの確かめ（コードは変えない。結果を本 RES に書く）
    *   **対象ファイル** :
        *   （確かめのコードは変えない。確かめの結果を本 RES に書く）
    *   **作業内容** :
        *   2章 要件3の確かめを、作業ツリーの最新のコードですべて通しで行い、結果を書く（ルール・怒りマーク・変わらないこと・検索・変えないファイルに差分がないこと・識別子の分岐がないこと）。例の数字（9 → 10 → 12 → 9）と、全敵種の `rageMarkCenter` の値を書き出す。
        *   追加・変更した関数・型・定数・表の行の JSDoc の記載漏れと、変更・新規のファイルの先頭の責務（3行以内）を通しで確かめる。
        *   発注者に依頼するテストプレイの項目（REQ【テストプレイで確かめること】1〜7）を詳細作業内容に書き写す。
*   [x] タスク7: 開発資料の更新（固定タスク）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   『開発資料の更新予定』欄（各タスクで追記したものを含む）を確かめ、`PROJECT_ARCHITECTURE.md` へ反映する。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、このタスクだけは明示的な例外（後続タスクがなく、資料の変更で他タスクの前提が動かないため）。
        *   反映した後、古い記述（「溜めの分には倍率をかけない」「攻撃の分だけ倍率がかかる」「かけるのは `createIntent` の1か所」・「怒り」の文字・`intentWithStock` で付け直す）が古い意味で残っていないことを検索（`倍率`・`溜めの分`・`怒り`・`intentWithStock`・`BADGE_LABELS`）で確かめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: ゴーレムの体当たりの威力全体に激昂の倍率を掛ける（ルール）
*   **作業内容** :
    *   `enemyIntent.js`: `refreshIntent` の `amount` を `ragedAmount(baseAmount + stockSpentOf(intent), 倍率, 1体のポイント)` に変更。新規 `stockedIntent(spec, intent, stock, battleTurn, rage)` を追加（持ち越さない敵は `intent` そのもの、持ち越す敵は `intentWithStock` → `refreshIntent`）。`carriesDefense`・`intentWithStock` を import に追加。先頭の責務・JSDoc を更新。
    *   `enemyStock.js`: `intentWithStock` から `amount` の付け直しを外した（`defense`・`stock` のみ）。先頭の責務・JSDoc（例の数字）を更新。
    *   `Game.js`: `intentOf` を `stockedIntent(spec, intent, defenseStock ?? 0, battleTurn, config.rage)` に付け替え、import を付け替え、JSDoc を更新。
    *   `debugControls.js`: `setEnemyStock` を `stockedIntent` に付け替え、import 付け替え（`carriesDefense` は残す）、JSDoc を更新。
    *   `combatants.js`: `EnemyIntent`（`baseAmount` の説明を `stockedIntent` でも使う形に、体当たりの `amount` の説明）と `spendStock` の JSDoc を更新。
    *   確かめ: 全 .js の構文チェック OK。一時スクリプト（削除済み）で、攻撃 4・溜め 5 の体当たりをターン 15→16→17→15 と `refreshIntent` して `amount` 9・10・12・9、`stockedIntent` を通し直しても同じ予告（JSON 一致）、持ち越さない敵は同じオブジェクトを返すことを確認。
    *   確かめ（要件3「ルール」の5項目。一時スクリプトはスクラッチに置いて実行し、終わって削除済み。変更前は `git archive 3eab3c1 js | tar -x -C <スクラッチ>/old` で取り出した）:
        *   変更前との予告の比べ: 全 12 敵種 × 種 5 × ステージ（加算）3 通り（1・4・9）× 持ち越した溜め 0・5・18 × 戦闘のターン 1〜20 の 10800 通りで、変更前と作業ツリーの `Game`（同じ乱数の種・`battleTurn` と `defenseStock` を入れて `planIntent` を続けて呼ぶ）の予告を比べた。乱数の呼び出しの回数・乱数の状態・`behaviorState`・`siege` は全件で同じ。体当たり以外の予告は JSON が全件一致。体当たり 81 件（うち溜めあり 54 件）は `amount` 以外のキー（`defense`・`stock`・`baseAmount` ほか）が変更前と一致し、`amount` が `ragedAmount(baseAmount + stock.spent, 倍率, 1)` に等しく、`stock.spent` は溜め・`defense`／`stock.gain` は 0。食い違い 0 件。
        *   例の数字: 攻撃 4（加算 0）・溜め 5 の体当たりで `setBattleTurn` を 15・16・17・15 と行うと `amount` は 9・10・12・9。
        *   行き来してずれない: ゴーレムで、体当たり・防御を取る・攻撃・身をかがめるそれぞれ（溜め 0・7 から開始、種 3 × ステージ 2 通り）に、`setBattleTurn`・`setRuleValue`（`rage.fromTurn`・`rage.stepPercent`）・`addEnemyStock`・`clearEnemyStock` を乱数で 400 回ずつ混ぜ、毎回 `amount` が「そのときのターンと激昂の値の `ragedAmount(baseAmount + 溜め)`」に等しいこと（体当たりは `stock.spent` ＝溜め、それ以外は `defense` ＝溜め＋`stock.gain`・`spent` 0）を確かめた（計 20592 回で食い違い 0）。最後に溜め・激昂の値・ターンを開始時に戻すと、予告の JSON が開始時と一致。15→16→17→20→15 でも 15 に戻すと一致。4 種それぞれで `chooseEnemyIntent`（体当たりを含む 4 種の指定）を `addEnemyStock`・`setBattleTurn` と混ぜた場合も毎回上の式に一致。防御を取るの `defense`・`stock.gain` はターン 15 と 20 で同じ（激昂の倍率で増えない）。
        *   攻防: 激昂前後（ターン 10・15・16・17・20）× 溜め 0・5・18 × 剣 0・4・30 × 種 5 の 225 件で、体当たりの `resolveBattle` の `enemyAttack` と `castleDamage` の量・城の HP の減りが予告の `amount` に等しい。`stockAfterBattle` の結果（攻防の後の溜め）・敵の HP・ほかの出来事は変更前と同じ（予告の `amount` が変更前と違うのは 90 件で、それはルールの変更どおり）。
        *   中断データ: 体当たりの予告（溜め 6・ターン 17・激昂中）を持つ段取りと、敵を倒した後の 3択の段階（`choosing`）で `toSuspendData` → `JSON` → `readSuspendData` → `restoreGame` が通り、読み戻した予告の JSON（`amount` 15・`stock` `{gain:0, spent:6}`）が書き出す前と同じ。版は 12 のまま。

### タスク2: 怒りマークの配置・形・脈打ちの部品を足す（まだ呼ばない）
*   **作業内容** :
    *   `figureScale.js`: `scaledTopLeft(figure, scale)` を追加（足元を軸に縮めた矩形の左上）。先頭の責務に追記。
    *   `layout.js`: `RAGE_MARK_SIZE`（32）・`RAGE_MARK_INSET`（12, 12）、`createBattleLayout` の `hordeCorners`（凍結。足元の範囲の並び `feet`（帯の行は `bands`、ほかは `[area]`）の最小の x・y から体の大きさ分広げた左上）、`BattleLayout.rageMarkSize`・`rageMarkCenter(typeId, body, scale)` を追加。型・`createBattleLayout` の JSDoc・先頭の責務に追記。`figureScale.js` を import。
    *   `rageMarkView.js`（新規）: 型 4 つ、`RAGE_MARK_COLORS`・`RAGE_MARK_OUTLINE_COLOR`・`RAGE_MARK_OUTLINE_WIDTH`・`RAGE_MARK_LINE_WIDTH`・`RAGE_MARK_SHAPE`、`rageMarkBodyOf`・`drawRageMark`・`drawRageMarkShape`。import は `bodyHp.js`・`figureScale.js` だけ。
    *   `rageMarkPulse.js`（新規）: `RAGE_MARK_PULSE`・`rageMarkScale(clock)`。
    *   まだどこからも呼ばれない（既存の描画の呼び出しは変わらない）。変更した .js すべて構文チェック OK。
    *   確かめ（一時スクリプトをスクラッチに置いて実行し、削除済み）:
        *   `rageMarkCenter`（`scale` 1／0.5。絵の敵）: boar (564,202)／(598,252)、slime (556.75,157)／(594.375,217)、mushroom (556.75,227)／(594.375,287)、giant・golem (563.06,147)／(597.53,247)、necromancer (576.85,187)／(604.42,267)、dragon (551.70,147)／(591.85,247)。縮むと足元の中央へ寄って下がる。
        *   群れの敵（体の数によらない中心。`scale` は使わない）: goblins・skeletons・wolf (580,133)、ogres (593,133)、invaders (618,133)、boar のうり坊 (552,133)。標準の群れの左上は (568,121) で `battle.enemy` の矩形の左上と同じ。行のない識別子は null。
        *   `rageMarkScale`: 0・300・600・900・1200 ms で 1・1.12・1・0.88・1。
        *   `drawRageMarkShape`（記録する ctx）: `save`／`restore` が 1／1、`stroke` 8 回（4 本の折れ線 × 縁取りと芯の 2 回。`moveTo` 8・`lineTo` 16）。
        *   `drawRageMark`: `rageMark` が null で呼び出し 0、群れの体は演出の HP 0 で描かず、絵の体は `figure.visible` 偽・入りの `visible` 偽で描かない、見えるときは 8 回の `stroke`。`rageMarkBodyOf` は表の有無と HP で 'figure'／'horde'／null を返す（親が倒れた猪の親子は 'horde'）。

### タスク3: 段取りの間に怒りマークを出す
*   **作業内容** :
    *   `rageMarkPick.js`（新規）: `rageMarkPickOf(battleLayout, typeId, rage, enemy)`。激昂なら 'rage'、そうでなく `enemySituationOf(enemy.parts) === 'enraged'` なら 'enraged'、どちらでもなければ null。体は `rageMarkBodyOf` で決め、null なら null。import は `enemyParts.js` と `rageMarkView.js` だけ。
    *   `enemyIdle.js`: `markScale`（初期 1）を足し、`update` で `rageMarkScale(this.clock)` を書く。型・先頭の責務に追記。
    *   `battleStageView.js`: `state.rageMark`（既定 null）を足し、手前の兵の後・予告の前に `drawRageMark(ctx, battleLayout, enemy, rageMark, figure, entrance)` を呼ぶ。JSDoc・先頭の責務に追記。
    *   `boardView.js`: `drawBoard` の末尾に `rageMark = null` を足し、`{ kind, body, scale: idle === null ? 1 : idle.markScale }` を戦闘の段へ渡す。JSDoc・先頭の責務に追記。
    *   `BoardScene.js`: `draw` で `rageMarkPickOf(this.layout.battle, game.enemy.typeId, game.enemyRage(), game.enemy)` を求めて `drawBoard` の末尾へ渡す。import・`draw` の JSDoc・先頭の責務に追記。
    *   変更・新規の .js すべて構文チェック OK。
    *   確かめ（一時スクリプト・ローダー・変更前の取り出し（`git archive 3eab3c1 js`）はスクラッチに置いて実行し、削除済み。`oz` は何もしない代用、`assets/` はリポジトリへ解く `module.register` のローダー。記録する ctx で `BoardScene` の `init` → `update` → `draw` を回した）:
        *   全 12 敵種 × 戦闘のターン 1・15・16・17 × （始まりの 2 フレーム・400 フレーム後）、HP 1 にした敵（ターン 16）、倒れた敵（HP 0・親子も 0）、猪の親子の局面（子を 0 にした＝怒りの局面・親を 0 にした＝うり坊だけ）を含む 125 通りで、Error なし、`save`／`restore` の数が全件そろう。
        *   マークの線（赤 `#e53935`・オレンジ `#ffb347`、`lineJoin = 'miter'` の `stroke`）は、出たフレームでちょうど 4 本（芯の 1 つ分）、全 39 フレームで 1 つだけ。ターン 1・15 では出ず、ターン 16・17 の全敵種で赤が出る。猪の親子の怒りの局面（ターン 1）はオレンジ、同じ状態でターン 16 にすると赤だけ（重なりは赤の 1 つ）。親が倒れてうり坊だけ残った状態はターン 1 で出ず、ターン 16 で赤がうり坊の左上（552,133）に出る。倒れた敵（HP 0）には出ない。
        *   位置（中心）: 標準の群れ (580,133)・オーガ (593,133)・侵略軍 (618,133)・猪の親（絵）(564,202)・巨人／ゴーレム (563.06,147)・ドラゴン (551.70,147)・毒キノコ (556.75,227)・ネクロマンサー (576.85,187)・スライム (556.75,157)。スライムは HP 1 で縮んだ体の左上へ動いた (593.43,215.5)。脈打ちの倍率は `idle.markScale`（1.07〜1.10 付近の値を確認）。始まりの 2 フレームは入りの見た目が見えない間なので描かれない。
        *   DEBUG: 猪の親子でターンの番号を 15 → 16 → 15 → 17 と変えると、次の描画のマークの線が 0・4・0・4 本と、すぐ出る・消える。
        *   マークを描かないフレームの描画の呼び出し（記録した ctx の列の全体）は、変更前と同じ（上の 125 通りのうち、マークが出ない 86 件で全文一致。マークが出る 39 件は、マークの部分（`save → translate → scale → lineJoin 設定 → … → restore`）だけを除いた列が変更前の列と一致）。変更前にはマークの線はない。
    *   検索: 足した行に `Math.random`・`requestAnimationFrame`・`addEventListener`・`getContext`・`performance.now`・`Date.now`・敵の識別子（`'boar'`・`'golem'`）の分岐はない。

### タスク4: 攻防の演出の間に怒りマークを出す
*   **作業内容** :
    *   `battleDirector.js`: `rageMarkScale` を import。型 `BattleLook` に `markScale` を足し、`view()` で `markScale: rageMarkScale(this.clock)`（演出の時計。ヒットストップの間は止まる）を返す。先頭の責務に追記。
    *   `battleShowView.js`: `drawBattleShow` に末尾の引数 `rageMark = null` を足し、`drawBattleStage` へ `{ kind, body, scale: look.markScale }`（null なら null）を渡す。揺れ（`translate`）と切り抜きの中で描かれる。JSDoc・先頭の責務に追記。
    *   `BattleShowScene.js`: `rageMarkPickOf` を import。コンストラクタで `this.rageMark = null`、`init` の最後で攻防の前の写し（`before.enemyTypeId`・`enemyHp`・`enemyParts`）と `game.enemyRage()` から1回だけ選ぶ。`draw` で `drawBattleShow` の末尾へ渡す。JSDoc（フィールド・`init`・`draw`）と先頭の責務に追記。
    *   変更した .js 3 つとも構文チェック OK。
    *   確かめ（一時スクリプト・ローダー・`oz` の代用・変更前の取り出し（`git archive 3eab3c1 js`）はスクラッチに置いて実行し、削除済み。`BattleShowScene` を `init` → `update(16)` 繰り返し → `draw`（記録する ctx）で、演出が終わるまで全フレーム回した。変更前も同じスクリプトで回して比べた）:
        *   全 12 敵種 × ターン 1・16 × 剣 0・6・400（400 は敵を倒す攻防）と、猪の親子（通常・子 0・親 0）× ターン 1・16 × 剣 0・3・6・10・15・400 の計 102 通り（各 60〜509 フレーム）で、Error なし、`save`／`restore` の数が全フレームでそろう。マークの線（赤 `#e53935`・オレンジ `#ffb347` の `strokeStyle`）は 1 フレームに高々 1 つ（重なりは赤だけ）。
        *   出る・出ない: ターン 1・15 以前の通常の攻防では出ず、ターン 16 では全敵種の攻防の全フレームで赤が出る。猪の親子の怒りの局面（子 0・ターン 1）はオレンジが全フレームで出、同じ状態でターン 16 は赤だけ。親が倒れてうり坊だけ残った状態（親 0）はターン 1 で出ず、ターン 16 で赤（群れの体 `'horde'`）が出る。
        *   倒れて消える: 敵を倒す攻防（剣 400）で、絵の敵・群れの敵ともに演出の終わりより前のフレームからマークが消える（例: ゴブリン 456 フレーム中 386 フレーム、巨人 321 中 286、猪の親子 507 中 468）。群れの敵は演出の HP が 0 以下のフレームでマークが出ているものは 0。
        *   攻防の途中でうり坊が全部倒れる攻防（猪の親子・剣 22・26・30。攻防の後は親 22・18・14／うり坊 0＝怒りの局面になる）: ターン 1 では選ばれたマークは null で、演出の間（365・423・444 フレーム）オレンジは 1 フレームも出ない（次の段取りからの表示はタスク3の `BoardScene` で確認済み）。ターン 16 は赤が全フレームで出る（体は攻防の前の親の絵 `'figure'`）。
        *   マークを描かないフレームの描画の呼び出し（記録した ctx の列の全体のハッシュ）は変更前と同じ（13883 フレームで全件一致・不一致 0）。時間割（フレーム数・演出の長さ）も全 102 通りで変更前と同じ。マークが出るフレームは、マークの描画が足されるぶんだけ変更前と違う（16166 フレーム。変更前にはマークの線はない）。
    *   検索: 足した行に `Math.random`・`requestAnimationFrame`・`addEventListener`・`getContext`・`performance.now`・`Date.now`・敵の識別子（`'boar'`・`'golem'`）の分岐はない。

### タスク5: 猪の親の「怒りを溜める」の札の「怒り」の文字をやめる
*   **作業内容** :
    *   `battleText.js`: `BADGE_LABELS` から `rage: '怒り'` の行を外した（`crouch` は残す）。先頭の責務の「量の代わりの文字（怒り・身をかがめる）」を「（身をかがめる）」に、`intentBadgeLabel` の JSDoc の戻り値の例を「身をかがめる」に直した。予告の名前「怒りを溜める」（`VARIANT_LABELS`）は変えていない。
    *   `intentView.js`: 先頭の責務・`BADGE_LABEL_FONT` の説明・`BADGE_LABEL_COLOR` の説明から「怒り」を外した（コメントだけ。値・処理は変えていない。`label === null` の分岐は既存のまま）。
    *   変更した .js 2 つとも構文チェック OK。
    *   確かめ（一時スクリプト・ローダー・変更前の取り出し（`git archive 3eab3c1 js`）はスクラッチに置いて実行し、削除済み。記録する ctx で `drawEnemyIntent` を、猪（子を持つ）・ゴーレム・ゴブリンの群れ × 怒りを溜める・身をかがめる・爪・突進の予告で変更前と比べた）:
        *   怒りを溜める: 描画の呼び出しが 78 → 66 に減り（文字の描画の分だけ）、札の幅は 76 → 52（記録する ctx の `measureText` が 1 文字 10 の代用で、変更前は絵＋余白＋「怒り」の文字分、今は `padX × 2 + iconW` の絵だけの幅）。`intentBadgeLabel` は null を返す。3 種の敵とも同じ。
        *   身をかがめる・爪・突進の札の描画の呼び出しは、3 種の敵とも変更前と全件一致（`intentBadgeLabel` も「身をかがめる」のまま）。
        *   合図の文字 `enemyActionText`（怒りを溜める）は「怒りを溜める」で変更前と同じ。
    *   検索: 足した行に `Math.random`・`requestAnimationFrame`・`addEventListener`・`getContext`・`performance.now`・`Date.now`・敵の識別子の分岐はない（コメントと表の行の削除だけ）。

### タスク6: 通しの確かめ（コードは変えない。結果を本 RES に書く）
*   **作業内容** :
    *   コードは変えていない（`git status` はきれいなまま）。一時スクリプト・ローダー・`oz` の代用・記録する ctx・変更前の取り出し（`git archive 3eab3c1 js`）はスクラッチに置いて実行し、削除済み。`oz` の代用は `Engine`（`pushScene`／`popScene`）・`Scene`・`Storage`・`Sound`・`CanvasCache` などを記録するだけにし、`assets/` はリポジトリへ解く `module.register` のローダーで行った。
    *   **ルール（要件3「ルール」）**:
        *   変更前との予告の比べ: 全 12 敵種 × 種 5 × ステージの加算 3 通り（1・4・9）× 持ち越した溜め 0・5・18 × 戦闘のターン 1〜20 を、同じ `Game` に `planIntent` を 10 回続けて呼ぶ形で 108000 通り比べた。乱数の呼び出しの回数と状態・`behaviorState`・`siege` は全件で同じ。体当たり以外の予告は JSON が全件一致。体当たり 720 件（うち溜めありの予告 480 件）は `amount` 以外のキー（`defense`・`stock`・`baseAmount` ほか）が変更前と同じで、`amount` が `ragedAmount(baseAmount + stock.spent, 倍率, 1)` に等しい。食い違い 0 件。
        *   例の数字: 攻撃 4（加算 0）・溜め 5 の体当たりに `setBattleTurn` を 15・16・17・15 と行うと `amount` は 9・10・12・9。
        *   行き来してずれない: ゴーレムの 4 つの予告（防御を取る・攻撃・身をかがめる・体当たり）それぞれ × 溜め 0・7 から開始 × 種 3 × ステージ 2 通りで、`setBattleTurn`・`setRuleValue`（`rage.fromTurn`・`rage.stepPercent`）・`addEnemyStock`・`clearEnemyStock`・`chooseEnemyIntent` を乱数で 400 回ずつ混ぜ、毎回 `amount` が「そのときのターンと激昂の値の `ragedAmount(baseAmount + 溜め)`」に等しい（計 19200 回で食い違い 0）。体当たりは `stock.spent` ＝溜め・`defense` 0、ほかは `defense` ＝溜め＋`stock.gain`・`spent` 0。ターン・激昂の値・溜めを元に戻すと 4 つの予告とも JSON が元と一致。防御を取るの `defense`・`stock.gain` はターン 15 と 20 で同じ（12／5）。
        *   攻防: 激昂の前後（ターン 10・15・16・17・20）× 溜め 0・5・18 × 剣 0・4・30 × 種 5 の体当たり 225 件で、攻防の出来事 `enemyAttack` の量が予告の `amount` と同じ。`stockAfterBattle` の結果（攻防の後の溜め）と敵の HP は変更前と同じ（予告の `amount` が変更前と違うのは 90 件で、ルールの変更どおり）。
        *   中断データ: 体当たりの予告（溜め 6・ターン 17）を持つ段取りと、敵を倒した後の 3択の段階（`choosing`）で `toSuspendData` → `JSON` → `readSuspendData` → `restoreGame` が通り、読み戻した予告の JSON（`amount`・`stock`）が書き出す前と同じ。版は 12 のまま（`SUSPEND_VERSION` 12）。
    *   **怒りマーク（配置）**: `rageMarkCenter`（`scale` 1／0.5。絵の敵）: boar (564,202)／(598,252)、slime (556.75,157)／(594.38,217)、mushroom (556.75,227)／(594.38,287)、giant・golem (563.06,147)／(597.53,247)、necromancer (576.85,187)／(604.42,267)、dragon (551.70,147)／(591.85,247)。群れの敵（体の数によらない）: goblins・skeletons・wolf (580,133)、ogres (593,133)、invaders (618,133)、boar のうり坊 (552,133)。標準の群れの左上 (568,121) は `battle.enemy` の矩形の左上 (568,121) と同じ。行のない識別子は null。大きさ `rageMarkSize` 32。
    *   **怒りマーク（`BoardScene` の通し・攻防の演出を挟む）**: 記録する ctx（呼び出しの列に加え、変換行列・クリップ・塗りと線の範囲を追う）で、`BoardScene` の `init` → `update(16)`（段取りの始まりまで）→ DEBUG の操作（`switchEnemy`・`zeroEnemyChild`／`zeroEnemyParent`・`setBattleTurn`）→ 30 フレーム → `startBattle`（本物の `BattleShowScene` を積む）→ 演出が終わるまで（敵を倒した攻防は終わってから 20 フレームまで。倒さない攻防は演出のシーンが外れるまで）→ 外れた後の段取り 40 フレーム、をエンジンの描く順（背面の `BoardScene.draw` → 前面の `BattleShowScene.draw`。`oz/ENGINE_API.md` 16章「`layers` の順に奥から手前へ。各レイヤーでスタックの下のシーンから順に `draw`」）で回した。変更前の `js` でも同じスクリプトを回して比べた。
        *   シナリオ 144 通り（全 12 敵種 × ターン 1・15・16 × 剣 0・6・400（400 は敵を倒す攻防）の 108 通り、猪の親子の追加 36 通り: 子 0・親 0・満タン × ターン 1・16 × 剣 3・15・22・26・30・400）、比べたフレーム 55854。Error なし。`save`／`restore` の数は全フレームでそろう（不足・取りこぼし 0）。
        *   マークの線（赤 `#e53935`・オレンジ `#ffb347`、`lineJoin = 'miter'` の `stroke`）は、どのフレームでも 1 つのシーンの描画に高々 4 本（芯の 1 つ分）で、赤とオレンジが同時に出たフレームは 0。ターン 1・15 の段取り・攻防には出ず、ターン 16 では全敵種の段取り・攻防の全フレームに赤が出る（ターン 15 で始めた攻防の後の段取りはターン 16 なので赤が出る）。猪の親子は、子 0（怒りの局面）・ターン 1 でオレンジ（体は親の絵）、同じ状態でターン 16 は赤だけ。親 0（うり坊だけ残った）はターン 1 で出ず、ターン 16 で赤（体は群れ `'horde'`）。親子が満タンのターン 1 は出ない。
        *   敵を倒した攻防（剣 400）: 絵の敵・群れの敵ともに、演出の終わりより前のフレームからマークが消える（例: ゴブリン ターン 16 は 473 フレーム中 386 フレーム、巨人 429 中 376、猪の親子 524 中 468）。
        *   **攻防の途中で最後のうり坊が倒れる攻防**（猪の親子・満タン・ターン 1・剣 22・26・30。攻防の後は親 22・18・14／うり坊 0＝怒りの局面になる）: 前面の `BattleShowScene` が選んだマークは null で、演出の間（392・450・472 フレーム）前面のオレンジは 1 フレームも出ない。次の段取りからは背面の `BoardScene` の描画にオレンジが 40 フレーム中 40 フレーム出る（親の絵の左上）。
        *   **背面の `BoardScene.draw` が描く攻防の後の状態のマークが、前面に覆われているか**: 攻防の間、背面の `BoardScene.draw` は攻防の後の状態（`game.enemy`）で毎フレーム `rageMarkPickOf` を求めて描く。その結果、上の「攻防の途中でうり坊が全部倒れる攻防」（剣 22・26・30）では背面にオレンジのマークが演出の全フレーム（392・450・472 フレーム）で描かれる。背面がマークを描いた攻防のフレームは全シナリオで 11430 フレームあり、そのすべてで、前面の `BattleShowScene.draw` が、クリップ（戦闘の段の矩形）の内側で、マークの範囲（線の太さ分の余白 6px を足した範囲）を含む不透明（`globalAlpha` 1・`#rrggbb` の色）な背景の塗り（`drawBattleStage` の先頭の `drawBackground`。揺れの `translate` 後も含む）を、背面の描画より後に描いていた。覆われていないフレームは 0。背面のマークの位置は段の矩形の端から 7px（揺れの強さ `shakeAmp`）より十分内側（y 115 以上・x 530 以上）なので、揺れでずれても覆われる。したがって、攻防の演出の間は、攻防の後の状態で選ばれたマーク（途中で最後のうり坊が倒れたときのオレンジ、敵が倒れて消えるはずのマークなど）は見えない。**覆われていない場合はなかった**ので、コードの変更・懸念事項への追加はない。
        *   マークを描かないフレームの描画の呼び出し（記録した ctx の列の全体）: マークが出ない 31014 フレームすべてで変更前と全文一致。マークが出るフレームは、マークの部分（`save → translate → scale → lineJoin・lineCap・strokeStyle の設定 → … → restore`）だけを除いた列が変更前と一致。一致しなかったのは 400 フレームで、すべて猪の親の予告が「怒りを溜める」のフレーム（札の「怒り」の文字が無くなった分。フレームごとの予告の種類で分類）。ほかの敵・予告の違いは 0。フレーム数（時間割）は全シナリオで変更前と同じ（フレーム数の違い 0）。
    *   **検索**: `git diff 3eab3c1 HEAD` の足した行（`js/`）に `Math.random`・`requestAnimationFrame`・`addEventListener`・`getContext`・`performance.now`・`Date.now` はない。敵の識別子（`'boar'`・`'golem'` など）の文字列・`typeId ===`／`!==` の比べもない。`js/rules/config.js`・`js/anim/battleAnimConfig.js`・`assets/sprites/`・`oz/`・`js/rules/suspendData.js`・`js/rules/enemyRage.js`・`js/rules/debugRules.js` は `3eab3c1` から差分なし。変更・新規の .js 19 ファイルすべて構文チェック OK。
    *   **JSDoc・責務**: 変更・新規の .js 19 ファイルの先頭の責務はどれも 3 行以内。新規 3 ファイル（`rageMarkView.js`・`rageMarkPulse.js`・`rageMarkPick.js`）と `figureScale.js` の関数・定数、`enemyIntent.js`・`enemyStock.js` の関数に JSDoc の欠けはない。`layout.js` の `RAGE_MARK_SIZE`・`RAGE_MARK_INSET`・`hordeCornerTable`・`rageMarkCenter`、`BattleLayout` の型の `rageMarkSize`・`rageMarkCenter` にも JSDoc がある。古い説明（体当たりの溜めに倍率はかからない・`intentWithStock` で `amount` を付け直す・「怒り」の文字）の残りは見つからなかった。
    *   **発注者に依頼するテストプレイの項目（REQ【テストプレイで確かめること】1〜7）**:
        1. DEBUG でゴーレムを出し、溜めを持った状態で体当たりの予告を出す。ターンの番号を 15・16・17 と変えると、予告の威力が「（攻撃＋溜め）× 倍率」の切り捨てに変わり、15 に戻すと元の威力に戻る（例: 攻撃 4・溜め 5 なら 9 → 10 → 12 → 9）。攻防で城に与える量も予告と同じ。
        2. 溜めを足す・0 にする DEBUG の操作をしても、予告の威力がそのときの倍率で正しく出る（何度操作してもずれない）。防御を取るの予告の防御の量・溜まり方は、激昂の間も倍率で増えない。
        3. 16 ターン目に入ると、敵の左上に赤い怒りマークが現れ、ゆっくり脈打つ。最上部の「激昂 ⚔×1.2」も今のまま出る。
        4. 絵の敵（巨人・ドラゴン・ゴーレムなど）は絵の左上、群れの敵（ゴブリン・骸骨・オーガ・侵略軍・狼の群れ）は群れ全体の左上、スライム・ネクロマンサーは親の絵の左上に1つだけ出る。スライムが縮んでもマークは体の左上についていく。
        5. 攻防の演出で、絵の敵が駆け寄るとマークも一緒に動き、敵が倒れるとマークも消える。
        6. 猪の親子でうり坊が全部倒れると、次の段取りから親の左上にオレンジのマークが出続ける。怒りを溜めるの予告の札に「怒り」の文字が出ない。16 ターン目以降に怒りの局面になると、赤のマーク1つだけになる。親が倒れてうり坊だけ残った状態で激昂すると、赤のマークはうり坊の群れの左上に出る。
        7. 激昂していない敵・怒りの局面でない猪の親子にはマークが出ない。ゴーレムの「身をかがめる」の札、ほかの敵の予告・攻防は今と同じ。

### タスク7: 開発資料の更新（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` を「開発資料の更新予定」のとおりに更新した（このファイルだけ。コードは変えていない）。
        *   2章 敵: 予告の `amount` の説明に体当たりは溜め（`stock.spent`）を足した威力全体に倍率をかけることを足した。**激昂**: 冒頭に「以下は予告の量について。攻城兵器の威力は `enemySiege.js` が同じ `ragedAmount` を別に呼ぶ」と範囲を明記（監査の指摘への対応）。「かけるのは `createIntent` の1か所」を「予告の量にかけるのは `enemyIntent.js`（`createIntent`・`refreshIntent`）だけ」に、「溜めの分にはかけない」を体当たりは `ragedAmount(baseAmount + stock.spent, 倍率, 1体のポイント)`（例 9・10・12・9）・溜めそのもの（溜まり方・攻防の後の溜め・`stock.spent`）・防御にはかけない、に直した。画面の読み手に赤い怒りマークを足した。
        *   2章 ゴーレム: 「予告への付け方」を `intentWithStock`（`defense`・`stock` だけ。攻撃の量は触らない）と `stockedIntent`（`Game.intentOf`・DEBUG の溜めの操作が呼ぶ）に書き換え、「体当たりの威力の決まる時」を「溜めを含む威力全体に倍率」「中断データは形・版を変えず、読み戻した量はそのまま」に直した。DEBUG の溜めの操作（2章の説明）・4章 `Game.js`／`debugControls.js` の行の `intentWithStock` を `stockedIntent` に直した。`EnemyIntent` の説明に体当たりの `amount` を足した。
        *   2章 猪の親子: 怒りの局面のオレンジの怒りマーク（激昂と重なれば赤だけ）・「怒りを溜める」の札に「怒り」の文字を出さないことを足した。画面の説明の「怒り」の文字の記述（札の説明）を直し、描く順に「怒りマーク」を足し、新しい項「怒りマーク（戦闘の段）」（出す間と色・重なり・位置・大きさ・脈打ち・描く順・攻防の演出の間は攻防の前の状態・倒れたら消える・初期値）を足した。
        *   4章の表: `enemyIntent.js`（`refreshIntent` の式・`stockedIntent`・「ここ1か所」を範囲つきに）・`enemyStock.js`・`battleText.js`（`BADGE_LABELS` は身をかがめるだけ）・`intentView.js`（「怒り」の文字の記述を外した）の行を直し、`layout.js`・`figureScale.js`・`battleStageView.js`・`boardView.js`・`battleShowView.js`・`enemyIdle.js`・`battleDirector.js`・`BoardScene.js`・`BattleShowScene.js` の行に怒りマークの記述を足し、新規 `rageMarkView.js`・`rageMarkPulse.js`・`rageMarkPick.js` の行を足した。
    *   検索で古い記述の残りを確かめた: 「溜めの分には倍率をかけない」「攻撃の分だけ倍率がかかる」「かけるのは `createIntent` の1か所」「怒り」の文字を出す記述・`intentWithStock` で予告を付け直す記述は残っていない（`intentWithStock` は `defense`・`stock` を付け直す部品として、`stockedIntent` との関係つきで残る）。`BADGE_LABELS` は「身をかがめるだけ」。「怒り」は予告の名前「怒りを溜める」と猪の親子の局面名「怒り」だけが残る。攻城兵器の威力（`siegePowerOf`）の記述は変えていない。
* テストプレイ（実装統括が完了処理で記録）: 発注者のテストプレイで OK（2026-11-30）。開発資料への反映はタスク7で済み（実装統括が監査の軽微な指摘2点（4章 `Game.js` の行の `refreshIntent` の所属の言い回し・`js/scenes/` の行の例への `rageMarkPick.js` の追加）を直した）。

## 5. 懸念事項・要確認ポイント
* **前の版の中断データの体当たりの威力**: 形・版を変えないので、この変更の前に保存された体当たりの予告は、古い威力（攻撃の分にだけ倍率をかけて溜めを足した値）のまま読み戻されて使われる（REQ の「そのまま読んで使う」のとおり）。差が出るのは、激昂の間に体当たりの予告で中断したデータだけで、DEBUG の操作（ターンの番号・激昂の値・溜め）をすると新しい式で数え直る。
* **攻防の途中で猪の親が倒れたとき（親子がいる攻防）**: マークの体は攻防の前の状態（親の絵）で決めるので、激昂の攻防で親だけが倒れてうり坊が残ると、赤のマークは親の絵が倒れて見えなくなるのと一緒に消え、次の段取りからうり坊の群れの左上に出る（攻防の途中で体を付け替える見せ方は足さない）。見え方を目視で確かめてほしい。
* **位置と形の初期値**: ずらし量（12px・12px。絵の矩形にも群れの範囲にも同じ値）、形の割合（`gap` 0.08・`flare` 0.2・`reach` 0.46）・線の太さ（大きさの 14%）・縁取り（片側 3px・`#2b0a0a`）は仮の値。スプライトの矩形の左上は絵の外の透明な所のこともあるので、絵ごとの見え方（巨人・ドラゴン・持ち上げた猪の親・スライム・毒キノコ）、予告の札との重なり（札が上）、侵略軍の攻城兵器の絵との重なり（マークは兵器の絵より手前に描く）を目視で確かめてほしい（P10 で磨く）。
* **脈打ちの時計**: 段取りの間は `EnemyIdle` の時計、攻防の演出の間は演出の時計（ヒットストップの間は止まる）を使うので、段取りと攻防の切り替わりで脈打ちの位相が飛ぶ。マークの出入りの動きは足さない（REQ の「今回やらないこと」）。
* **（タスク3）ステージの始まりの入りの間**: ステージの始まりを出す前・入りの間は、敵の絵・群れと同じく怒りマークも描かれず（入りの見た目が見えない間）、入りが済むと現れる（激昂のターンの始まりのマークの出方を目視で確かめてほしい）。猪の親子の怒りの局面（オレンジ）は親が生きていてうり坊が 0 のとき、親が倒れてうり坊だけ残ったときはオレンジは出ない（激昂なら赤）。
* **（タスク6）攻防の演出の間の背面の `BoardScene.draw`**: 攻防の間も背面の `BoardScene.draw` は攻防の後の状態で怒りマークを選んで描く（途中で最後のうり坊が倒れると背面にオレンジが出る）が、前面の `BattleShowScene.draw` の背景の塗りが戦闘の段を不透明に覆うので見えないことを、描画の呼び出しの記録（背面のマークがあった 11430 フレームすべてで覆われた）で確かめた。将来、戦闘の段の背景を透かす・戦闘の段の一部だけを前面で描く変更をするときは、背面のマークが透けないか注意すること（背面の選び方を変える必要は今はない）。
* **（タスク7）開発資料の記述**: 怒りマークの形・色・大きさ・ずらし量・脈打ちの周期と幅は初期値（試遊で決め直す値）として書いた。値を直したら 2章「怒りマーク（戦闘の段）」の項と 4章の `layout.js`・`rageMarkView.js`・`rageMarkPulse.js` の行の数字も合わせて直すこと。激昂の倍率をかける所は「予告の量」では `enemyIntent.js` だけだが、攻城兵器の威力は `enemySiege.js` の `siegePowerOf` が別にかける（資料にはその範囲を書いた）ので、将来倍率の掛け方を変えるときは両方を見ること。
* **（タスク4）攻防の演出の間のマークの体の固定**: 体（絵・群れ）は `init` で攻防の前の状態から1回だけ決めるので、敵を倒す攻防では絵の敵は絵が消えたとき、群れの敵は演出の HP が 0 になったときにマークが消える（確認済み）。倒れる動きと一緒にマークが動く・消える見え方（`figure.dx`・`dy`）、揺れの中での見え方、段取りから攻防へ切り替わる瞬間の脈打ちの位相の飛びを目視で確かめてほしい。開発資料の更新予定に追加の項目はない（2章の「怒りマーク」の項に「攻防の演出の間は攻防の前の状態のまま・倒れたら消える」は記載済み）。
