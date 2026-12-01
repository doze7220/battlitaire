# RES: 作業計画・作業レポート (Interrupt) : 巨人の回復の撤去とブート画面の音量注意（巨人の攻撃の直後の回復を仕組みごとなくし、ブート画面に「＊＊ 音量注意 ＊＊」を出す）
* 参照元REQ: `./_log/req/261201_2130_Interrupt_巨人の回復の撤去とブート画面の音量注意.md`

## 1. 作業目的
発注者の所見による2つの小さな変更を行う。
1. **ルールの変更**: 巨人の攻撃の直後の回復（25% で 20 回復）をなくす。回復の仕組みを使う敵は巨人だけなので、設定・抽選・計算の入力と出来事・予告の `sureHeal`・回復の段と浮き出し・音のきっかけ・DEBUG の項目まで、仕組みごと消す。消した結果だけ使われなくなる部品（`popTrack.js`、`layout.js` の `enemy` の矩形など）も消す。
2. **見せ方の追加**: ブート画面の「TAP SCREEN」の2行下に、小さい字で「＊＊ 音量注意 ＊＊」を出したままにする。

変えないもの: 自軍の修理（`heal`）の仕組み・ゲージ・出来事・段・兵・音（`heal` の音そのもの）、巨人の周期（`cycleLength` 4）・攻撃の量（18〜22）・防御（75% で 2〜6）、巨人のほかの敵の予告・攻防・乱数の呼び出しの回数と順、`js/rules/config.js` のほかの値、`js/anim/battleAnimConfig.js` のほかの値（`hpMs` など）、中断データの形と版、遊び方の文章・絵、結果の画面、`soundConfig.js`・`assets/`、ブート画面の「TAP SCREEN」の文字・大きさ・位置・色・背景・進み方・「DEBUG MODE」の表示、`oz/`。

## 2. アーキテクチャ設計

### 全体の形と区切りの順
* 消す向きは「ルール層（出来事を出さなくする）→ view（読む所を消す）→ anim と音（作る所を消す）」の順にする。どのタスクの終わりでも起動とプレイが壊れない。
  * タスク1の後: ルール層が出来事 `enemyHeal` を出さなくなる。演出の側の `enemyHeal` の段・浮き出しはまだ残るが、出来事が来ないので使われないだけ。
  * タスク2の後: view が `look.enemyHealPop` と `battleLayout.enemyHealText`・`enemyFigures[...].healText` を読まなくなる（anim はまだ `enemyHealPop` を作るが、誰も読まない）。
  * タスク3の後: anim が浮き出しを作らなくなり、`popTrack.js` を消す。音のきっかけの表から `enemyHeal` の行を消す。
  * タスク4: ブート画面（独立）。タスク5: 通しの確かめ。
* 敵の種類の識別子で分岐する if を書かない。数値は名前のある定数に置く。`draw` の中で状態を変えない。`ctx` の状態を変える描画は `save`・`restore` で囲む。
* ソースのコメントは今の形だけを書く（「回復をなくした」のような経緯は書かない）。

### 要件1: 巨人から回復をなくす

#### ルール層（タスク1）
* **設定（`js/rules/config.js`）**:
  * 型 `AttackHealSpec`（JSDoc の typedef ブロックごと）を消す。
  * 型 `EnemyBehaviorSpec` の `@property {Readonly<AttackHealSpec>} [attackHeal] …` の行を消す。
  * `enemies.giant.behavior` の `attackHeal: Object.freeze({ chance: 0.25, amount: 20 }),` の行を消す（`type`・`cycleLength`・`attackRange`・`defense` ほか巨人の値は変えない）。
  * 先頭の責務定義（1行目）の行動の決まりの並びの「周期の攻撃と攻撃の直後の回復」を「周期の攻撃」にする（ほかの文言は変えない）。
* **抽選（`js/rules/enemyBehaviors.js`）**:
  * `rollAttackHeal` を JSDoc ごと消す。
  * 先頭の責務定義の「、決まりの設定の攻撃の直後の回復の抽選」を消す（「（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）。渡された乱数だけを使う純粋な関数（ルール層）。」の形にする。3行以内のまま）。
* **攻防の組み立て（`js/rules/enemyBattle.js`）**:
  * `import { rollAttackHeal } from './enemyBehaviors.js';` を消す。
  * `resolveEnemyBattle` の `const enemyHeal = rollAttackHeal(...)` を消し、入力の `enemyMaxHp: game.enemy.maxHp,` と `enemyHeal,` を消す（`enemyMaxHp` は `computeBattle` の中で回復の頭打ちにだけ使われていたため、入力から外す）。ほかの入力・表（`BATTLE_INPUTS`・`AFTER_BATTLE`）・呼ぶ順は変えない。
  * 先頭の責務定義の「攻防の前の敵の抽選（攻撃の直後の回復・札の燃やし）」を「攻防の前の札の燃やしの抽選」にする。
  * `resolveEnemyBattle` の JSDoc の乱数の順を「乱数は 燃やす枚数 → 燃やす列 → （計算の後）兵器の次の抽選 の順に呼ぶ。」にする。
* **計算（`js/rules/battle.js`）**:
  * `computeBattle` の分割代入から `enemyMaxHp`・`enemyHeal` を外す（`attack, defense, heal, enemyAction, castleMaxHp` は残す）。
  * 親子の敵の確かめの `if (enemyHeal > 0) throw new Error('親子の敵の回復は扱わない');` を消す（親と子の合計の確かめは残す）。
  * 札が燃えた後の `enemyHealed` の3行（頭打ち・HP に足す・出来事 `enemyHeal` を入れる）を消す。ほかの処理と順は変えない。
  * コメントの直し:
    * 先頭の責務定義の「城の被害・札が燃える・敵の回復・敵への攻撃・回復・決着」から「敵の回復・」を消す（後ろの「回復」は自軍の `heal` なので残す）。
    * 型 `BattleInput` の `enemyMaxHp`・`enemyHeal` の `@property` の行を消し、`enemyParts` の説明の「（…合計は enemyHp と同じ・enemyHeal は 0）」を「（…合計は enemyHp と同じ）」にする。`heal`（回復ゲージ）の行は変えない。
    * 型 `BattleEvent` の「量が0のとき並びに入らない」の並びと `type` の種類の並びから `enemyHeal` を消す。
    * `computeBattle` の JSDoc の「親と子の合計が敵の HP と違うとき、敵の回復があるときも Error を投げる」を「親と子の合計が敵の HP と違うときも Error を投げる」にし、「順序:」の「→ 札が燃える → 敵の回復（最大 HP で頭打ち）→ 敵の防御での相殺」を「→ 札が燃える → 敵の防御での相殺」にする（後段の「→ 回復 →」は自軍の修理なので残す）。
* **予告（`js/rules/combatants.js`）**: 型 `EnemyAction` の `@property {boolean} [sureHeal] …` の行を消す（JSDoc だけ。コードは変えない）。
* **激昂（`js/rules/enemyRage.js`）**: `ragedAmount` の JSDoc の「倍率をかけないもの」の並びから「・攻撃の直後の回復」を消す（コメントだけ）。
* **DEBUG の次の行動の指定（`js/rules/debugIntents.js`）**: `INTENT_TABLE.cycle` を次にする。
  * `ids: () => ['windup', 'attack']`（`attackHeal` を足す分岐を消す）。
  * `plan`: `windup`・`attack` の分岐は今のまま、`attackHeal` の分岐（`sureHeal: true` を付けた攻撃）を消す。表にない識別子は今のとおり Error。
  * `chosen: (behavior, intent) => (intent.kind === 'windup' ? 'windup' : 'attack')`（`sureHeal` を見ない）。前の版の中断データから読んだ予告に `sureHeal` が付いていても `'attack'` に当たる。
* **DEBUG のルールの値（`js/rules/debugRuleItems.js`）**:
  * `BEHAVIOR_ITEMS.cycle` を、周期の長さの項目と攻撃の量の幅の2項目だけを返す形にする（`if (behavior.attackHeal) { … }` と `healChance`・`healAmount` の項目を消す。並びと各項目は今のまま）。
  * 型 `RuleItem` の `unit` の説明の「ほか（城・確率・周期・溜めのターン数・燃やす札・巨人の回復の量）は null」から「・巨人の回復の量」を消す。
  * `kind` の 'chance'・'amount'、`timing` の 'nextBattle' はほかの項目（吸い込む確率など・分裂の割合）が使うので残す（コメントの並びも変えない）。
* **乱数**: 巨人の攻撃の攻防で `random()` を1回呼ばなくなる（巨人との戦闘ではそれより後の並びが変わる。ルールの変更として受け入れる）。巨人のほかの敵では、今も `rollAttackHeal` は乱数を呼ばず 0 を返していたので、乱数の呼び出しの回数と順は変わらない。
* **中断データ**: `suspendData.js` は変えない（予告の形の確かめ `isIntentShape` は `sureHeal` を見ていない。版も上げない）。前の版で保存された予告に `sureHeal: true` が付いていても、読み戻せて、誰も `sureHeal` を読まないので回復は起きない。

#### view（タスク2）
* **`js/view/battleShowView.js`**:
  * import から `healAmountText` を外す（`defeatText`・`defeatHintText` は残す）。
  * 定数 `ENEMY_HEAL_FONT`・`ENEMY_HEAL_COLOR`（とそのコメント）を消す。
  * `drawEnemyHealPop` を JSDoc ごと消し、`drawBattleShow` の `if (look.enemyHealPop !== null) drawEnemyHealPop(...)` の行を消す（ほかの描く順は変えない）。
  * 先頭の責務定義の「人数の表示・敵の回復の量・最上部の HP」から「敵の回復の量・」を消す。
  * `drawBattleShow` の JSDoc の「（敵の回復では増える）」を「（城の HP は修理で増える）」にする（城の HP の表示は修理の段で増えるのが今の形）。
* **`js/view/battleText.js`**: `healAmountText` を JSDoc ごと消す（呼ぶのは `battleShowView.js` だけ）。先頭の責務定義の「数え下ろし・回復の量・当たりのダメージの数字」から「回復の量・」を消す。
* **`js/view/enemyFigures.js`**:
  * 型 `EnemyFigure` の `healText` の `@property` の行を消す。
  * `createEnemyFigures` の引数から `healTextRatio` を外し（分割代入と `@param {number} params.healTextRatio` の行）、組み立ての `healText: { … },` の行を消す。
  * 先頭の責務定義の「当たる位置・口・回復の文字・予告の札の置き場所」から「回復の文字・」を、`createEnemyFigures` の JSDoc の「シールドの並べ先・回復の文字・予告の札の置き場所」から「回復の文字・」を消す。
* **`js/view/layout.js`**:
  * 定数 `ENEMY_HEAL_TEXT_RATIO`（とそのコメント）を消す。
  * `createBattleLayout` の `enemy` の矩形（`const enemy = { … };` とその直前の `/** 標準の群れの敵（ゴブリン・骸骨）の群れの兵の体が入る矩形 */` のコメント）を消す。`enemy` は `enemyHealText` と戻り値でだけ読まれている。
  * `hordeArea` とその直前の `/** 標準の群れの敵（ゴブリン・骸骨）の群れの足元の中心が入る範囲 */` のコメントは**消さずに残す**（群れの敵の標準の範囲 `standardPlace` の `area: hordeArea` が読んでいるため。消すと `createBattleLayout` が ReferenceError になる）。`HORDE_AREA_X`・`FIELD_H`・`TROOP_SIZE` もほかで使うので残す。
  * `createEnemyFigures({ … })` の呼び出しから `healTextRatio: ENEMY_HEAL_TEXT_RATIO,` を外し、`const enemyHealText = …` を消し、戻り値の `enemy,`・`enemyHealText,` を消す。
  * 型 `BattleLayout` の `enemy`・`enemyHealText` の `@property` の行を消す。
  * 消す前に `git grep` で、`BattleLayout` の `enemy`・`enemyHealText` を layout.js の外で読む所がないことを確かめる（`upgradeChoiceView.js` の `layout.enemy` は3択の配置の別の値で、関係しない）。
* **`js/view/debugText.js`**: `RULE_ITEM_TEXT` の `healChance`・`healAmount` の行と、`INTENT_CHOICE_TEXT` の `attackHeal` の行を消す（ほかの行は変えない）。

#### anim と音（タスク3）
* **`js/anim/battleSteps.js`**: `EVENT_TO_STEP` の `enemyHeal: 'enemyHeal',` の行を消し、型 `BattleStep` の `type` の種類の並びから `'enemyHeal'` を消す。型 `BattleSnapshot` の `enemyMaxHp`（絵の体の縮みに使う）と `snapshotBattle` の `enemyMaxHp` は別のものなので残す。
* **`js/anim/battleTimeline.js`**:
  * `import { createPopTrack, popTrackEnd } from './popTrack.js';` を消す。
  * `addEnemyHeal` を JSDoc ごと消し、`STEP_BUILDERS` の `enemyHeal: addEnemyHeal,` の行を消す。
  * 型 `BattleTimeline`・`BuildState` の `enemyHealPops` の `@property` の行、`buildBattleTimeline` の状態の `enemyHealPops: [],`、終わりの時刻の `for (const track of state.enemyHealPops) …` の行、戻り値の `enemyHealPops: state.enemyHealPops,` を消す。
  * `createHpChange`（`hpTrack.js`）は修理・敵への当たりなどほかの段が使うので import ごと残す。
  * 先頭の責務定義の「HP の変化・浮き出し・燃える札」から「浮き出し・」を消す。
* **`js/anim/popTrack.js`**: ファイルを削除する（使うのは `battleTimeline.js`・`battleDirector.js` の敵の回復の浮き出しだけ）。`easing.js` の `clamp01`・`lerp` はほかのファイルも使うので触らない。
* **`js/anim/battleDirector.js`**: `import { samplePopTrack } from './popTrack.js';` を消し、型 `BattleLook` の `enemyHealPop` の `@property` の行、`view()` の `let enemyHealPop = null;` と `if (!finished) { for … }` のブロック、戻り値の `enemyHealPop,` を消す（`finished`・`tl` はほかでも使うので残す）。
* **`js/anim/battleAnimConfig.js`**: 型 `BattleAnimConfig` の `formMs`・`fadeMs` の `@property` の行と、`BATTLE_ANIM` の `formMs: 500,`・`fadeMs: 250,` の行を消す（ほかの値は変えない。`defeatTallyConfig.js` の `fadeMs`・`bgmCues.js` の `fadeMs` は別のもので触らない）。
* **`js/anim/battleCues.js`**: 型 `BattleCue` の `type` の段の種類の並びから `'enemyHeal'` を消す（コメントだけ）。
* **`js/scenes/soundCues.js`**: `BATTLE_CUE_SE` の `enemyHeal: 'heal',` の行を消す（`heal: 'heal'` は残す）。`HIT_CUE_TYPES` の JSDoc の「（修理・回復・燃える札・敵の攻撃の始まりは含まない）」を「（修理・燃える札・敵の攻撃の始まりは含まない）」にする（コメントだけ。集合の中身は変えない）。

### 要件2: ブート画面の音量の注意（タスク4）
* **`js/scenes/BootScene.js`** に名前のある定数を3つ足す（JSDoc 付き。P11 で磨く初期値）:
  * `VOLUME_NOTICE_TEXT = '＊＊ 音量注意 ＊＊'`（全角の「＊」U+FF0A を2つ、半角スペース1つ、「音量注意」、半角スペース1つ、全角の「＊」を2つ）。
  * `VOLUME_NOTICE_FONT = '28px sans-serif'`（「TAP SCREEN」の `BOOT_FONT` の 48px より小さく）。
  * `VOLUME_NOTICE_OFFSET_Y = 96`（「TAP SCREEN」の中心から音量注意の中心までの縦の距離。「TAP SCREEN」の1行（字の大きさ 48px を1行とする）の2行分。論理座標）。
* `draw` で「TAP SCREEN」を描いた後、同じ `save`／`restore` の中で `ctx.font = VOLUME_NOTICE_FONT` にし、`ctx.fillText(VOLUME_NOTICE_TEXT, this.screen.width / 2, this.screen.height / 2 + VOLUME_NOTICE_OFFSET_Y)` を描く。色は「TAP SCREEN」と同じ `BOOT_TEXT_COLOR`（直前に入れた `fillStyle` のまま。別の色の値は書かない）、`textAlign` は `'center'`・`textBaseline` は `'middle'` のまま。画面 720×1280 では「TAP SCREEN」が (360, 640)、音量注意が (360, 736)。
* 点滅の仕組みは足さない（出したまま）。進み方（`onPointer`・`onKeyDown`）・背景・「TAP SCREEN」の定数と描き方・「DEBUG MODE」のレイヤーは変えない。
* 先頭の責務定義の「最初の入力を受ける画面（黒い背景と「TAP SCREEN」の表示）」を「最初の入力を受ける画面（黒い背景と「TAP SCREEN」・その2行下の「＊＊ 音量注意 ＊＊」の表示）」にする（3行以内のまま）。`draw` の JSDoc に音量注意を足す。

### 確かめの要領（タスク1〜5で使う）
* 一時スクリプトはスクラッチのフォルダ（リポジトリの外）に置き、終わったら消す。変更前は本 REQ のコミット `c9ab97e` を `git archive c9ab97e js | tar -x -C <スクラッチ>/old` で取り出して比べる（リポジトリの状態を変える git 操作はしない）。シーンを回す確かめは、`oz` を記録するだけの代用（`oz/ENGINE_API.md` の口の形だけを真似る。`oz/src/` は読まない）へ、`assets/` の指定子をリポジトリの `assets/` へ解く `module.register` のローダーをスクラッチに置いて行う。描画は呼び出しを記録するだけの ctx で行う。
* **ルール**:
  * 計算: 乱数で作った攻防の入力（親子・兵器・亡者・子・燃やす札を含む）を多数（例 2000 件）用意し、変更前の `computeBattle`（`enemyHeal: 0`・`enemyMaxHp` を入れる）と変更後の `computeBattle`（その2つを入れない）の結果（JSON）が全件で同じこと。
  * 巨人のほかの敵: 全敵種のうち巨人のほか × いくつかの種（例 5）× 戦闘のターン 1〜20 で、変更前と変更後の `Game`（同じ乱数の種。乱数の関数を呼び出しを数える包みで渡す）の予告（`amount`・`defense` を含む JSON）・攻防の出来事（`resolveBattle` の結果の JSON）・攻防の後の敵の状態・乱数の呼び出しの回数と乱数の状態が、全件で同じこと（城が落ちる・敵が倒れるときは、そこで止めるか DEBUG の操作で HP を戻して続ける。止め方は変更前と変更後で同じにする）。
  * 巨人: 攻撃のターンを何度迎えても、攻防の出来事に `enemyHeal` が出ず、敵の HP が攻防で増えないこと。予告に `sureHeal: true` を付けて攻防をしても `enemyHeal` が出ず、乱数の呼び出しが付けないときと同じこと。最初の攻撃の攻防までの予告（振りかぶり → 攻撃の周期・数え下ろし・攻撃の量 18〜22・防御）が変更前と同じこと、攻撃の攻防で乱数の呼び出しが変更前より1回少ないこと。
  * 中断データ: 書き出し → 読み戻しで同じ状態に戻ること（巨人とほかの敵）。前の版の形で保存された予告に `sureHeal: true` を付けたデータも読み戻せ、その攻防で `enemyHeal` が出ないこと。`SUSPEND_VERSION` が変わっていないこと。
  * DEBUG: 巨人の `intentChoiceIds` が `['windup', 'attack']` で、`attackHeal` を `plan` に渡すと Error。今の予告に `sureHeal: true` が付いていても `chosen` が `'attack'`。巨人のルールの値の項目に `healChance`・`healAmount` がない（周期の長さと攻撃の量の幅だけ）。ほかの敵の選択肢・ルールの値の項目（id・名前・時期・刻み）と `intentChoiceSlotCount` が変更前と同じこと。
* **配置**: 変更後の `createLayout(…)` の `battle` に `enemy`・`enemyHealText` がなく、`enemyFigures` の各行に `healText` がないこと。それらを除いた配置の値（JSON。関数は除く）が変更前と同じこと。
* **演出**: `BattleShowScene` を `init` → `update(16)` 繰り返し → `draw`（記録する ctx）で演出が終わるまで回し、Error がなく `save`／`restore` の数がそろうこと。巨人の攻撃のターン（変更前に回復が当たる種を含む）・修理のある攻防・ほかの敵の攻防を含める。変更前に回復が起きない攻防では、時間割の `endTime`・段の並び・きっかけ・描画の呼び出しの列が変更前と同じこと。緑の「+量」（`#6ee07a` の `fillText`）が一度も描かれないこと。修理の段のきっかけの音の名前が `'heal'` のままであること。
* **ブート画面**: `BootScene` を 720×1280 で作り、`draw(ctx, 'main')`（記録する ctx）で、「TAP SCREEN」が `48px sans-serif`・`#ffffff`・(360, 640)、「＊＊ 音量注意 ＊＊」が `28px sans-serif`・`#ffffff`・(360, 736)、どちらも `textAlign` `'center'`・`textBaseline` `'middle'` で描かれ、`save`／`restore` が 1／1 であること。文字が U+FF0A U+FF0A U+0020 U+97F3 U+91CF U+6CE8 U+610F U+0020 U+FF0A U+FF0A であること。`draw` を何度呼んでも同じ呼び出しの列であること（点滅しない・状態を変えない）。`onPointer` の down → up と、Escape 以外の `onKeyDown` で次の画面へ進み、Escape・前の画面からの up だけでは進まないこと（変更前と同じ）。
* **検索**: `git grep` で `attackHeal`・`AttackHeal`・`enemyHeal`・`EnemyHeal`・`sureHeal`・`healChance`・`healAmount`・`rollAttackHeal`・`popTrack`・`PopTrack`・`formMs`・`ENEMY_HEAL`・`healText`・`healAmountText`・`drawEnemyHealPop` が `js/`・`index.html`・`tools/` に残っていないこと。`fadeMs` は `battleAnimConfig.js`・`battleTimeline.js` に残っていないこと（`defeatTally*`・`bgmCues.js` の別のものは残る）。`enemyMaxHp` は `battle.js`・`enemyBattle.js` に残っていないこと（`battleSteps.js`・`battleTimeline.js`・DEBUG の別のものは残る）。自軍の `heal`（`addHeal`・`EVENT_TO_STEP.heal`・`BATTLE_CUE_SE.heal`・ゲージ・出来事の `heal`）が変更前のまま残っていること。
* **変えないファイル**: `js/rules/suspendData.js`・`js/audio/soundConfig.js`・`js/view/howToText.js`・`assets/`・`oz/` に差分がないこと。`js/rules/config.js` と `js/anim/battleAnimConfig.js` の差分が、消す行と責務定義の直しだけであること。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/rules/`（ルール層）、`./js/view/`（描き方・配置・文字）、`./js/anim/`（攻防の演出）、`./js/scenes/`（音のきっかけ・ブート画面）
*   **関連する論理クラス**:
    *   更新（ルール層）: `config.js`（`AttackHealSpec`・`EnemyBehaviorSpec.attackHeal`・巨人の `attackHeal`）、`enemyBehaviors.js`（`rollAttackHeal`）、`enemyBattle.js`（`resolveEnemyBattle`）、`battle.js`（`BattleInput`・`BattleEvent`・`computeBattle`）、`combatants.js`（`EnemyAction.sureHeal`。JSDoc だけ）、`enemyRage.js`（コメントだけ）、`debugIntents.js`（`INTENT_TABLE.cycle`）、`debugRuleItems.js`（`BEHAVIOR_ITEMS.cycle`・`RuleItem.unit` の説明）
    *   更新（view）: `battleShowView.js`（`drawEnemyHealPop`）、`battleText.js`（`healAmountText`）、`enemyFigures.js`（`EnemyFigure.healText`・`createEnemyFigures`）、`layout.js`（`ENEMY_HEAL_TEXT_RATIO`・`BattleLayout.enemy`・`enemyHealText`）、`debugText.js`（`RULE_ITEM_TEXT`・`INTENT_CHOICE_TEXT`）
    *   更新（anim・音）: `battleSteps.js`（`EVENT_TO_STEP`・`BattleStep`）、`battleTimeline.js`（`addEnemyHeal`・`enemyHealPops`）、`battleDirector.js`（`BattleLook.enemyHealPop`）、`battleAnimConfig.js`（`formMs`・`fadeMs`）、`battleCues.js`（コメントだけ）、`soundCues.js`（`BATTLE_CUE_SE.enemyHeal`・コメント）
    *   削除: `js/anim/popTrack.js`（`PopKey`・`PopTrack`・`createPopTrack`・`popTrackEnd`・`samplePopTrack`）
    *   更新（ブート画面）: `BootScene.js`（`VOLUME_NOTICE_TEXT`・`VOLUME_NOTICE_FONT`・`VOLUME_NOTICE_OFFSET_Y`・`draw`）

### 参照する責務
*   `js/rules/`: ルール層（状態・操作・計算・設定）。import は `js/rules/` の中だけ。`oz`・画面・入力・演出のモジュールの import、Canvas・DOM・音に触れること、`Math.random` の直接の呼び出しは責務違反。ルールの数値は `config.js` の `RULES` の1か所。
*   `js/rules/config.js`: ルールの調整値（敵の種類ごとの数値と行動の決まりの設定を含む）を1か所に集める設定ファイル。敵の種類は識別子で引く表に1行ずつ足す（識別子で分岐する if は書かない）。
*   `js/rules/enemyBehaviors.js`: 敵の行動の決まりの種類の一覧（種類 → 実装）と、一覧から引いて呼び分ける口（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）。渡された乱数だけを使う純粋な関数。
*   `js/rules/enemyBattle.js`: 1回の攻防の計算の組み立て（攻防の前の抽選、計算の入力（ゲージ・城・敵と、仕組みごとの入力の表 `BATTLE_INPUTS`）、`computeBattle` の呼び出し、攻防の後の敵の状態（`AFTER_BATTLE`））。ゲームの状態は読むだけ。乱数は `game.random` だけ。
*   `js/rules/battle.js`: 攻防の出来事の並びと結果を求める純粋な計算（攻防の結果の持ち主。呼ぶのは `enemyBattle.js` の `resolveEnemyBattle`）。敵の種類や識別子では分岐しない。
*   `js/rules/combatants.js`: 城・敵の状態の生成と、敵の行動・予告の型（`EnemyAction`・`EnemyIntent`）。
*   `js/rules/enemyRage.js`: 激昂の判定と倍率をかけた攻撃の量（激昂の式はここだけ）。（コメントだけ直す）
*   `js/rules/debugIntents.js`: 行動の決まりの種類ごとに、指定できる次の行動の識別子と、指定した行動からの行動・状態の作り方、今の予告がどれに当たるか（デバッグ用。純粋な関数）。
*   `js/rules/debugRuleItems.js`: DEBUG タブで変えられるルールの値の項目の表を `RULES` の形から組み立てて持つ（純粋な表と引く関数）。
*   `js/rules/suspendData.js`: 中断データの形・変換・確かめ・復元。（今回は変えない。確かめで読むだけ）
*   `js/view/`: 描き方・画面の配置・当たり判定。import は `js/view/` の中だけ（例外は `spriteView.js`・`troopBakes.js`）。`js/rules/`・`js/anim/` は JSDoc の型の参照だけ。状態を変えること・ルールの判定は責務違反。
*   `js/view/battleShowView.js`: 攻防の演出中の最上段の描画の取りまとめ。状態は変えず、ルール層・anim は実行時に import しない。
*   `js/view/battleText.js`: 敵の行動・予告の量などを画面に出す文字に直す。
*   `js/view/enemyFigures.js`: 絵で描く敵ごとの配置の表 `ENEMY_FIGURES` を持ち、絵の矩形・シールドの並べ先・当たる位置・口・予告の札の置き場所を組み立てる。基準の値は引数で受け取る。
*   `js/view/layout.js`: 盤面の画面配置を一手に持つ（画面の配置の値の持ち主）。ルール層は import せず、状態は変えない。
*   `js/view/debugText.js`: DEBUG タブの文字を凍結した定数で持つ。何も import しない。
*   `js/anim/`: 時間で進む見た目の動き。import は `js/anim/` の中だけ（例外: `js/view/campSlots.js`・`bodyPoints.js`・`figureScale.js`）。描画もゲームの状態の変更もしない。
*   `js/anim/battleSteps.js`: 攻防の前の値の写しと、出来事の並びから演出の段の並びを組み立てる（ルールの判定・計算はしない）。
*   `js/anim/battleTimeline.js`: 段の並びから時間割を組み立てる。演出のきっかけの時刻の持ち主（式はここだけ）。
*   `js/anim/battleDirector.js`: 攻防の演出全体の管理（時計・きっかけ・描画用の見た目の値 `BattleLook`）。描画せず、ゲームの状態に触れない。
*   `js/anim/battleAnimConfig.js`: 攻防の演出の時間・値を1か所に凍結して持つ（演出の時間の調整値の持ち主）。
*   `js/anim/battleCues.js`: 時間割が記録したきっかけの時刻を、音を合わせるきっかけの並びにするだけの純粋関数。
*   `js/scenes/soundCues.js`: 効果音を決めて `Sound.playSe` で鳴らす（音の持ち主。`BATTLE_CUE_SE` は段の種類 → 音の名前）。ルールの判定はしない。
*   `js/scenes/BootScene.js`: 最初の入力を受ける画面（黒い背景と文字の表示）と、入力で次の画面へ進むこと。「DEBUG MODE」のレイヤーを描くこと。BOOT では音を鳴らさない。
*   `js/audio/soundConfig.js`: 音の名前・音量・曲の表。（今回は変えない。`heal` の音は修理が使う）

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（層の地図・責務の持ち主・ソースの引き方は変わらない。開発資料に敵の回復・`popTrack.js`・ブート画面の記述はない）。このため、開発資料の更新の固定タスクは置かない（REQ の「開発資料に影響を与えない場合は、このタスクは不要」に従う）。
*   各タスクの実行時に影響が判明した場合は、資料本体は直さずこの欄へ追記し、最終報告で知らせる。

## 3. タスクリスト
※ 共通の作業（どのタスクでも行う）: 変更した関数・型・定数・表の行の JSDoc と、ファイル先頭の責務定義（3行以内）の記載漏れ・消した仕組みに触れる古い説明の残りがないことを確かめる。変更した .js の構文チェック（`node --input-type=module --check < <ファイル>`）。本 RES の「4. 詳細作業内容」にそのタスクの作業内容（確かめの結果を含む）を記入し、タスクを [x] にする。開発資料に影響が出ることが分かったら、資料本体は直さず『開発資料の更新予定』欄に追記する。確かめは2章「確かめの要領」に従う（一時スクリプトはスクラッチに置き、終わったら消す。変更前は `git archive c9ab97e js`）。自軍の修理（`heal`）に関わる型・関数・段・音・表の行は消さない・変えない。敵の種類の識別子で分岐する if を書かない。数値は名前のある定数に置く。`draw` の中で状態を変えない。`js/rules/suspendData.js`・`js/audio/soundConfig.js`・`js/view/howToText.js`・`assets/`・`oz/`・`PROJECT_ARCHITECTURE.md` は変えない。

*   [x] タスク1: ルール層から敵の回復の設定・抽選・計算・予告の印・DEBUG の項目を消す
    *   **対象ファイル** :
        *   `./js/rules/config.js` :（更新。`AttackHealSpec`・`EnemyBehaviorSpec.attackHeal`・巨人の `attackHeal` の行・責務定義の文言だけ）
        *   `./js/rules/enemyBehaviors.js` :（更新）
        *   `./js/rules/enemyBattle.js` :（更新）
        *   `./js/rules/battle.js` :（更新）
        *   `./js/rules/combatants.js` :（更新。JSDoc だけ）
        *   `./js/rules/enemyRage.js` :（更新。コメントだけ）
        *   `./js/rules/debugIntents.js` :（更新）
        *   `./js/rules/debugRuleItems.js` :（更新）
    *   **作業内容** :
        *   2章 要件1「ルール層（タスク1）」のとおりに、設定（`AttackHealSpec`・`attackHeal`）・抽選（`rollAttackHeal`）・計算の入力と出来事（`enemyHeal`・`enemyMaxHp`）・予告の `sureHeal`（JSDoc）・DEBUG の「攻撃して回復」と `healChance`・`healAmount` の項目を消す。
        *   コメントの直し（`config.js`・`enemyBehaviors.js`・`enemyBattle.js`・`battle.js` の責務定義、`enemyBattle.js` の乱数の順、`battle.js` の型・順序・Error の説明、`combatants.js` の `sureHeal`、`enemyRage.js` の並び、`debugRuleItems.js` の `unit` の説明）を2章のとおりに行う（今の形だけを書く）。
        *   確かめ: 2章「確かめの要領」の「ルール」すべて（計算の比べ・巨人のほかの敵の比べ・巨人・中断データ・DEBUG）。`git grep` で `attackHeal`・`AttackHeal`・`rollAttackHeal`・`sureHeal`・`healChance`・`healAmount` が `js/rules/` に、`enemyHeal`・`enemyMaxHp` が `battle.js`・`enemyBattle.js` に残っていないこと。BoardScene を回して、巨人の攻撃のターンの攻防の演出が Error なく回ること（演出の側はまだ消していない）。
*   [x] タスク2: view から敵の回復の量の描画・文字・位置と DEBUG の文字を消す
    *   **対象ファイル** :
        *   `./js/view/battleShowView.js` :（更新）
        *   `./js/view/battleText.js` :（更新）
        *   `./js/view/enemyFigures.js` :（更新）
        *   `./js/view/layout.js` :（更新）
        *   `./js/view/debugText.js` :（更新）
    *   **作業内容** :
        *   2章 要件1「view（タスク2）」のとおりに、`drawEnemyHealPop` とその定数・呼び出し、`healAmountText`、`EnemyFigure.healText` と `healTextRatio`、`ENEMY_HEAL_TEXT_RATIO`・`enemy` の矩形（型・戻り値の `enemy` を含む）・`enemyHealText`、DEBUG の文字（`healChance`・`healAmount`・`attackHeal`）を消す。`layout.js` の `hordeArea` とそのコメントは、群れの敵の標準の範囲 `standardPlace` が使うので残す。`layout.js` の `enemy`・`enemyHealText` は、消す前に layout.js の外から読む所がないことを `git grep` で確かめる。
        *   コメントの直し（`battleShowView.js`・`battleText.js`・`enemyFigures.js` の責務定義、`drawBattleShow` の「（城の HP は修理で増える）」、`createEnemyFigures` の JSDoc、`BattleLayout` の型）を2章のとおりに行う。
        *   確かめ: 2章「確かめの要領」の「配置」。`BattleShowScene` を巨人の攻撃のターン・修理のある攻防・ほかの敵の攻防で回し、Error がなく、緑の「+量」が描かれないこと（anim はまだ `enemyHealPop` を作るが、誰も読まない）。`git grep` で `healAmountText`・`drawEnemyHealPop`・`ENEMY_HEAL`・`healText`・`enemyHealText`・`healChance`・`healAmount`・`attackHeal` が `js/view/` に残っていないこと。
*   [x] タスク3: anim と音のきっかけから敵の回復の段・浮き出しを消す（`popTrack.js` を削除）
    *   **対象ファイル** :
        *   `./js/anim/battleSteps.js` :（更新）
        *   `./js/anim/battleTimeline.js` :（更新）
        *   `./js/anim/popTrack.js` :（削除）
        *   `./js/anim/battleDirector.js` :（更新）
        *   `./js/anim/battleAnimConfig.js` :（更新。`formMs`・`fadeMs` の行だけ）
        *   `./js/anim/battleCues.js` :（更新。コメントだけ）
        *   `./js/scenes/soundCues.js` :（更新）
    *   **作業内容** :
        *   2章 要件1「anim と音（タスク3）」のとおりに、段 `enemyHeal`（`EVENT_TO_STEP` の行・型の並び）、`addEnemyHeal` と `STEP_BUILDERS` の行、`enemyHealPops`（型・状態・終わりの時刻・戻り値）、`popTrack.js`（ファイルごと）、`BattleLook.enemyHealPop` と `view()` の求め方、`formMs`・`fadeMs`、`BATTLE_CUE_SE` の `enemyHeal` の行を消す。
        *   コメントの直し（`battleTimeline.js` の責務定義の「浮き出し・」、`battleCues.js` の段の種類の並び、`soundCues.js` の `HIT_CUE_TYPES` の説明）を2章のとおりに行う。
        *   確かめ: 2章「確かめの要領」の「演出」（変更前に回復が起きない攻防の時間割・段・きっかけ・描画の呼び出しが同じ・修理の音が `'heal'` のまま・Error がない）。`popTrack.js` を import する所が残っていないこと（全 .js の構文チェックと、`BoardScene`・`BattleShowScene` を import して回せること）。`git grep` で `enemyHeal`・`EnemyHeal`・`popTrack`・`PopTrack`・`formMs` が `js/` に、`fadeMs` が `battleAnimConfig.js`・`battleTimeline.js` に残っていないこと。
*   [x] タスク4: ブート画面に「＊＊ 音量注意 ＊＊」を出す
    *   **対象ファイル** :
        *   `./js/scenes/BootScene.js` :（更新）
    *   **作業内容** :
        *   2章 要件2のとおりに、定数 `VOLUME_NOTICE_TEXT`・`VOLUME_NOTICE_FONT`・`VOLUME_NOTICE_OFFSET_Y`（JSDoc 付き）を足し、`draw` の「TAP SCREEN」の後に同じ `save`／`restore` の中で音量注意を描く（色は `BOOT_TEXT_COLOR` のまま。別の値を書かない）。
        *   先頭の責務定義（3行以内のまま）と `draw` の JSDoc に音量注意の表示を足す。
        *   確かめ: 2章「確かめの要領」の「ブート画面」（位置・字の大きさ・色・文字のコード・`save`／`restore`・点滅しない・進み方が変更前と同じ）。
*   [x] タスク5: 通しの確かめ（コードは変えない。結果を本 RES に書く）
    *   **対象ファイル** :
        *   （コードは変えない。確かめの結果を本 RES に書く）
    *   **作業内容** :
        *   2章「確かめの要領」のすべて（ルール・配置・演出・ブート画面・検索・変えないファイル）を、作業ツリーの最新のコードで通しで行い、結果を書く。
        *   変更したファイルの関数・型・定数・表の行の JSDoc の記載漏れと、変更したファイルの先頭の責務定義（3行以内・消した仕組みに触れていない）を通しで確かめる。全 .js の構文チェック。
        *   『開発資料の更新予定』欄を見直し、影響がないままであることを確かめる（影響が見つかったら欄に追記し、最終報告で知らせる）。
        *   発注者に依頼するテストプレイの項目（REQ【テストプレイで確かめること】1〜5）を詳細作業内容に書き写す。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: ルール層から敵の回復の設定・抽選・計算・予告の印・DEBUG の項目を消す
*   **作業内容** :
    *   2章のとおりに消した: `config.js`（`AttackHealSpec`・`EnemyBehaviorSpec.attackHeal`・巨人の `attackHeal`・責務定義の文言）、`enemyBehaviors.js`（`rollAttackHeal`・責務定義）、`enemyBattle.js`（import・抽選・入力の `enemyMaxHp`/`enemyHeal`・責務定義・乱数の順の説明）、`battle.js`（分割代入・親子の確かめの Error・`enemyHealed` の3行・各 JSDoc）、`combatants.js`（`sureHeal` の JSDoc）、`enemyRage.js`（コメント）、`debugIntents.js`（`INTENT_TABLE.cycle` の `ids`・`plan`・`chosen`）、`debugRuleItems.js`（`BEHAVIOR_ITEMS.cycle` の回復の2項目・`unit` の説明）。
    *   確かめ（スクラッチの一時スクリプト。終了後に削除済み）: `computeBattle` 変更前（`enemyHeal: 0`・`enemyMaxHp` 付き）と変更後を乱数入力 2000 件で比べ差 0。巨人のほか全11種 × 3 種 × 20 ターンで、予告・攻防の結果・敵の状態・乱数の呼び出し回数・乱数の状態が変更前と同じ。巨人は 40 種 × 20 ターンで変更前は回復の出来事が 47 回出たが変更後は 0 回、乱数の呼び出しは変更前より攻撃の攻防ごとに1回少ない（合計 156 回少）。中断データ: 書き出し→読み戻しが巨人・ゴブリンで一致、`SUSPEND_VERSION` は 12 のまま、`sureHeal: true` 付きの予告を読み戻して攻防しても出来事は `enemyAttack`・`castleDamage` だけ。DEBUG: 巨人の `intentChoiceIds` が `['windup','attack']`、`attackHeal` を `plan` に渡すと Error、`sureHeal` 付きの予告の `chosen` は `'attack'`、巨人のルールの値の項目は maxHp・cycleLength・attack.min/max・defense.chance/min/max だけ。
    *   `git grep` で `attackHeal`・`AttackHeal`・`rollAttackHeal`・`sureHeal`・`healChance`・`healAmount` が `js/rules/` に、`enemyHeal`・`enemyMaxHp` が `battle.js`・`enemyBattle.js` に残っていないこと。全対象 .js の構文チェックは通った。
    *   BoardScene を回しての演出の確かめは行っていない（ルール層の出来事から `enemyHeal` が出なくなったことは上記で確認。演出側の確かめはタスク2〜5）。

### タスク2: view から敵の回復の量の描画・文字・位置と DEBUG の文字を消す
*   **作業内容** :
    *   2章のとおりに消した: `battleShowView.js`（`healAmountText` の import・`ENEMY_HEAL_FONT`/`ENEMY_HEAL_COLOR`・`drawEnemyHealPop` と呼び出し・責務定義・「（城の HP は修理で増える）」）、`battleText.js`（`healAmountText`・責務定義）、`enemyFigures.js`（`healText` の型と組み立て・`healTextRatio`・責務定義と JSDoc）、`layout.js`（`ENEMY_HEAL_TEXT_RATIO`・`enemy` の矩形と型・戻り値・`enemyHealText` と型・呼び出しの `healTextRatio`。`hordeArea` とコメント・`TROOP_SIZE` などは残した）、`debugText.js`（`healChance`・`healAmount`・`attackHeal` の行）。
    *   消す前に `git grep` 等で `BattleLayout` の `enemy`・`enemyHealText` を layout.js の外から読む所がないことを確かめた（なし）。
    *   確かめ（スクラッチの一時スクリプト。終了後に削除済み。`oz` を記録するだけの代用・`assets/` を解くローダー・記録する ctx、変更前は `git archive c9ab97e js`）: `BattleShowScene` を `init` → `update(16)` 繰り返し → 毎フレーム `draw` で演出が終わるまで、全12敵種 × 最大9ターン（修理のゲージあり・なしを交互。巨人の攻撃のターンを含む）で回し、Error 0・`save`／`restore` の数が全ターンでそろう。変更前に回復が起きない攻防（全12敵種の各ターン）は、段の並び・きっかけ・フレーム数・描画の呼び出しの列のハッシュが変更前と全件同じ。巨人は攻撃のターンまで生き残る条件で 25 種 × 最大9ターン（攻撃のターン 50 回）を回し、変更前は回復の出来事が出て緑の「+量」（`#6ee07a`）が 11 ターンで描かれたが、変更後は回復の出来事 0・緑の描画 0・Error 0。修理の段のきっかけに `heal` が出ること（音は `BATTLE_CUE_SE.heal` のまま）を確認。
    *   `git grep` で `healAmountText`・`drawEnemyHealPop`・`ENEMY_HEAL`・`healText`・`enemyHealText`・`healChance`・`healAmount`・`attackHeal`・`HealTextRatio` が `js/`・`index.html`・`tools/` に残っていないこと。変更した5ファイルの構文チェックは通った。配置の値の全体の比べ（JSON）は行っていない（消した値以外は触っていない。上の演出の比べで描画の呼び出しの列が同じことで代える）。

### タスク3: anim と音のきっかけから敵の回復の段・浮き出しを消す（`popTrack.js` を削除）
*   **作業内容** :
    *   2章のとおりに消した: `battleSteps.js`（`EVENT_TO_STEP` の `enemyHeal` の行・型の並び）、`battleTimeline.js`（`popTrack.js` の import・`addEnemyHeal`・`STEP_BUILDERS` の行・`enemyHealPops` の型2か所・状態・終わりの時刻・戻り値・責務定義の「浮き出し・」）、`popTrack.js`（ファイルごと削除）、`battleDirector.js`（import・`BattleLook.enemyHealPop`・`view()` の求めと戻り値）、`battleAnimConfig.js`（`formMs`・`fadeMs` の型と値）、`battleCues.js`（段の種類の並びのコメント）、`soundCues.js`（`BATTLE_CUE_SE.enemyHeal` の行・`HIT_CUE_TYPES` の説明の「回復」）。
    *   確かめ: `git grep` で `enemyHeal`・`EnemyHeal`・`popTrack`・`PopTrack`・`formMs`・`浮き出し` が `js/` に残っていないこと、`fadeMs` が `battleAnimConfig.js`・`battleTimeline.js` に残っていないこと（`defeatTally*`・`bgmCues.js` の `fadeMs` は別物で残した）。`git ls-files` の全 .js の構文チェックは通った。`battleTimeline.js`・`battleDirector.js`・`battleSteps.js`・`battleCues.js` は単体で import できた（`soundCues.js` は `oz` の import map が要るため単体では不可）。
    *   監査（要修正）を受けた演出の回帰の確かめ（スクラッチの一時スクリプト。終了後に削除済み。`oz` を記録するだけの代用・`assets/` を解くローダー・記録する ctx。変更前は `git archive c9ab97e js`、変更後は作業ツリーの `js/` の写し）:
        *   `BattleShowScene` を `init` → `update(16)` 繰り返し → 毎フレーム `draw` で演出が終わるまで回した。全12敵種 × 2 種 × 9 ターン（合計 216 攻防。修理のゲージあり・なしを交互。巨人の攻撃のターンを含む）。変更前・変更後とも Error 0、`save`／`restore` の数は全攻防でそろう。緑の「+量」（`#6ee07a` の `fillText`）は変更後で 0 回。修理のある攻防 58 回すべてで、修理のきっかけの音は `heal` のまま鳴った（`BATTLE_CUE_SE.heal` = `'heal'`、`enemyHeal` の行だけが消えた）。
        *   変更前に回復が起きない攻防（乱数の状態が変更前と同じで比べられた 205 攻防。全12敵種を含む）は、時間割（`endTime`・段の並び・きっかけの時刻・時間割全体の JSON のハッシュ）・フレーム数・描画の呼び出しの列のハッシュ・鳴った音の列が、全件で変更前と同じ（差 0）。時間割の JSON から比べる前に除いたのは、消した `enemyHealPops` の空の配列と、タスク2で消した配置の `healText` だけ。巨人は変更前に回復が出た 1 攻防（ターン4）があり、変更後はそこでも `enemyHeal` が出ず、Error なし・緑の描画なし。巨人の最初の攻撃のターンまでの攻防は上の比べに入っている。巨人の最初の攻撃のターンより後（乱数の呼び出しが変更前より1回少なく、乱数の状態が離れる）の 10 攻防は、比べずに Error・`save`／`restore`・緑の描画だけを確かめた。
        *   `BoardScene` を `init` し、バトルへ入る → `BattleShowScene` が積まれる → 次のフェーズへ戻る、を 3 種の乱数の種 × 3 攻防で回した。変更前・変更後とも Error 0、`save`／`restore` の数がそろい、描画の呼び出しの列のハッシュ・フレーム数・鳴った音が全種で同じ。
        *   不具合は見つからず、コードは直していない。`git grep` で `enemyHeal`・`EnemyHeal`・`popTrack`・`PopTrack`・`formMs` が `js/` に、`fadeMs` が `battleAnimConfig.js`・`battleTimeline.js` に残っていないことを再確認した。

### タスク4: ブート画面に「＊＊ 音量注意 ＊＊」を出す
*   **作業内容** :
    *   `BootScene.js` に `VOLUME_NOTICE_TEXT`・`VOLUME_NOTICE_FONT`（28px sans-serif）・`VOLUME_NOTICE_OFFSET_Y`（96）を JSDoc 付きで足し、`draw` の「TAP SCREEN」の後に同じ `save`／`restore` の中で `fillText` を足した（色・`textAlign`・`textBaseline` は直前のまま。点滅なし）。責務定義（3行のまま）と `draw` の JSDoc に音量注意を足した。
    *   確かめ（スクラッチの一時スクリプト。`oz` と `debugModeLayer.js` を代用に差し替え、終了後に削除済み。720×1280）: 「TAP SCREEN」は `48px sans-serif`・`#ffffff`・(360, 640)、音量注意は `28px sans-serif`・`#ffffff`・(360, 736)、どちらも center／middle、`save`／`restore` は 1／1。文字のコードは ff0a ff0a 20 97f3 91cf 6ce8 610f 20 ff0a ff0a。`draw` を2回呼んだ描画の呼び出しの列は同じ（記録の ctx が最初の `save` 時の状態を覚えているため、1回目の `save` 行の font だけ初期状態と違って見えたが、fillText 等は同じ）。進み方: down なしの up・Escape では進まず、down → up で進み、Escape 以外のキーで進む（変更前と同じ）。構文チェックは通った。変更前との diff 比べは行っていない（コードの差が足した行だけであるため）。

### タスク5: 通しの確かめ（コードは変えない。結果を本 RES に書く）
*   **作業内容** :
    *   コードは変えていない（作業ツリーは確かめの前後とも clean）。確かめはスクラッチの一時スクリプト（`oz` を記録するだけの代用・`assets/` を解く `module.register` のローダー・記録する ctx）で、変更前は `git archive c9ab97e js` で取り出したものと比べた。スクリプトと変更前の写しは終了後に削除した。
    *   **ルール**:
        *   計算: 乱数の攻防の入力 2000 件（親子 639・攻城兵器 626・亡者 592・子 607・燃やす札 993 件を含む）で、変更前の `computeBattle`（`enemyHeal: 0`・`enemyMaxHp` 付き）と変更後（その2つなし）の結果（JSON）が全件同じ（差 0・Error 0）。
        *   巨人のほかの敵: 全11種 × 5 種 × 戦闘のターン最大 20（城を満タンに戻し、敵が倒れるか進めなくなったら両方そこで止める。合計 1033 攻防）で、予告・攻防の結果（`resolveBattle` の JSON）・攻防の後の敵の状態・乱数の呼び出しの回数と乱数の状態が全件同じ（差 0）。
        *   巨人: 40 種 × 最大 20 ターン（攻撃のターン 200 回）で、変更前は回復の出来事が 38 回出たが変更後は 0 回、敵の HP が攻防で増えた回数 0。最初の攻撃の攻防までの予告（160 ターン分。周期 振りかぶり3回 → 攻撃、数え下ろし、攻撃の量 18・21・22、防御 0・5・6）は変更前と全件同じ。最初の攻撃の攻防の乱数の呼び出しは、40 種すべてで変更前より1回少ない。予告に `sureHeal: true` を付けて敵の HP を減らして攻防すると、変更前は `enemyHeal` が出たが、変更後は付けないときと出来事・乱数の呼び出し・敵の HP が 20 種で全件同じ。
        *   中断データ: 書き出し → 読み戻し → 書き出しが巨人・ゴブリン・ドラゴン・猪で一致。`SUSPEND_VERSION` は変更前後とも 12。`sureHeal: true` を付けた巨人の攻撃の予告のデータも `readSuspendData` を通り、復元して攻防しても出来事は `enemyAttack`・`castleDamage` だけ。
        *   DEBUG: 巨人の `intentChoiceIds` は `['windup','attack']`（変更前は `attackHeal` を含む3つ）。`attackHeal` を `planChosenIntent` に渡すと Error（`unknown intent id: attackHeal`）。`sureHeal` 付きの予告の `chosen` は `'attack'`（振りかぶりは `'windup'`）。巨人のルールの値の項目は `maxHp`・`cycleLength`・`attack.min/max`・`defense.chance/min/max` の7つだけ（変更前は `heal.chance`・`heal.amount` を含む9つ）。巨人のほかの敵の項目（id・名前・時期・刻みなど）は全件同じ、各敵の選択肢（親子の局面ごとを含む）・`intentChoiceIdsOf` も同じ、`intentChoiceSlotCount` は 4 のまま。
    *   **配置**（タスク2の監査で未実施とされた分）: `createLayout`（画面 720×1280・720×1440・600×1000 の3つ）で、変更後の `battle` に `enemy`・`enemyHealText` がなく、`enemyFigures` の7行すべてに `healText` がないこと（変更前はどちらもあった）。変更前から `enemy`・`enemyHealText`・各行の `healText` を除いた配置の値（JSON。関数は除く）が、3つの画面とも変更後と完全に同じ。`battle` の鍵の違いは `enemy`・`enemyHealText` の消えただけ。関数の値の数は変更前後とも 11。
    *   **演出**: `BattleShowScene` を `init` → `update(16)` 繰り返し → 毎フレーム `draw` で、全12敵種 × 2 種 × 9 ターン（216 攻防。修理のゲージありとなしを交互、巨人の攻撃のターンを含む）、変更前・変更後とも Error 0・`save`／`restore` の数が全攻防でそろう。緑の「+量」（`#6ee07a` の `fillText`）は変更後で 0 回。変更前に回復が起きない攻防のうち、乱数の状態と予告が変更前と同じで比べられた 206 攻防（全12敵種を含む）は、段の並び・時間割（`endTime`・JSON のハッシュ）・フレーム数・描画の呼び出しの列のハッシュ・きっかけ・鳴った音・シーンの積み降ろしが全件同じ。比べた 206 攻防の差は、巨人の最初の攻撃のターン（ターン4）2 攻防の「攻防の後の乱数の状態」だけ（変更前はこの攻防で回復の抽選に乱数を1回使うため。ルールの変更として想定どおり）。巨人の最初の攻撃より後の 10 攻防は乱数が離れるので比べず、Error・`save`／`restore` だけ確かめた。修理のある 96 攻防すべてで、修理の音 `heal` がきっかけに出て鳴った（`BATTLE_CUE_SE.heal` のまま）。
        *   変更前に回復が起きる攻防の確かめ: 巨人の攻撃の予告に `sureHeal: true` を付け敵の HP を最大 − 40 にして 5 種 × 最大9ターン（45 攻防）を回した。変更前は回復の出来事が 10 攻防で出て緑の「+量」が 657 回描かれ、修理の音の `heal` に加えて回復の `heal` が鳴った（`heal` が2回）。変更後は同じ入力で回復の出来事 0・緑の描画 0・Error 0・`save`／`restore` がそろい、`heal` の音は1回だけ（修理の分）になった。
    *   **ブート画面**: `BootScene` を 720×1280 で作り `draw(ctx, 'main')`（記録する ctx）。「TAP SCREEN」は `48px sans-serif`・`#ffffff`・(360, 640)、「＊＊ 音量注意 ＊＊」は `28px sans-serif`・`#ffffff`・(360, 736)、どちらも `center`／`middle`。`save`／`restore` は 1／1。文字のコードは ff0a ff0a 20 97f3 91cf 6ce8 610f 20 ff0a ff0a。`draw` を3回続けて呼んだ呼び出しの列が同じ（点滅しない・状態を変えない）。レイヤーが違うときは何も描かない。進み方は変更前と同じ（押していない up・Escape では進まず、down → up で進み、Escape 以外のキーで進む）。変更前は「TAP SCREEN」の `fillText` だけだった。
    *   **検索**: `git grep` で `attackHeal`・`AttackHeal`・`enemyHeal`・`EnemyHeal`・`sureHeal`・`healChance`・`healAmount`・`rollAttackHeal`・`popTrack`・`PopTrack`・`formMs`・`ENEMY_HEAL`・`healText`・`healAmountText`・`drawEnemyHealPop` が `js/`・`index.html`・`tools/` に 0 件。`敵の回復`・`攻撃の直後`・`浮き出`・`回復の量`・`巨人の回復`・`攻撃して回復` も 0 件。`fadeMs` は `defeatTally*.js`・`bgmCues.js` の別のものだけで、`battleAnimConfig.js`・`battleTimeline.js` に 0 件。`enemyMaxHp` は `battleSteps.js`（絵の体の縮み）・`battleTimeline.js`・`debugRuleItems.js`・`debugRules.js`・`debugRuleSliders.js`（最大 HP の項目）だけで、`battle.js`・`enemyBattle.js` に 0 件。自軍の修理（`heal`）は、出来事・段・音・ゲージとも変更前のまま動くことを上の演出の確かめで確認した。
    *   **変えないファイル**: `git diff c9ab97e` で `js/rules/suspendData.js`・`js/audio/soundConfig.js`・`js/view/howToText.js`・`assets/`・`oz/` に差分なし。`js/rules/config.js` の差分は、`AttackHealSpec` の型・`attackHeal` の型の行・巨人の `attackHeal` の行と責務定義の文言（「周期の攻撃と攻撃の直後の回復」→「周期の攻撃」）だけ。`js/anim/battleAnimConfig.js` の差分は `formMs`・`fadeMs` の型の行と値の行だけ。`git ls-files 'js/*.js'`（全 .js）の構文チェックは通った。
    *   **JSDoc・責務定義**: 変更した 20 ファイルの先頭の責務定義は、変更前より行数が増えたものがない（`BootScene.js` は音量注意を足しても 3 行以内のまま）。消した仕組み（敵の回復・浮き出し・攻撃の直後の回復）に触れる文言は残っていない（上の検索）。変更・追加した定数・型の行・関数の JSDoc（`VOLUME_NOTICE_*`、`draw`、`resolveEnemyBattle`、`computeBattle`、`BattleInput`・`BattleEvent`、`createEnemyFigures`、`BattleLayout` ほか）に記載漏れなし。
    *   **開発資料の更新予定**: `PROJECT_ARCHITECTURE.md` を `grep` で見て（`popTrack`・`enemyHeal`・`attackHeal`・`敵の回復`・`音量注意`・`BootScene` が 0 件）、影響がないままであることを確かめた。更新予定欄は「特になし」のまま。
    *   **発注者に依頼するテストプレイの項目（REQ【テストプレイで確かめること】1〜5）**:
        1. 巨人と戦い、攻撃のターンを何度迎えても、攻撃の直後に緑の「+20」が出ず、敵の HP が増えない（修理の音とは別に鳴っていた回復の音も鳴らない）。
        2. 巨人の振りかぶり → 攻撃の周期、予告の札（数え下ろし・攻撃の量 18〜22）、防御は今と同じ。
        3. 自軍の修理（修理の兵が城へ入って城の HP が増える段と音）は今と同じ。
        4. DEBUG で巨人を出すと、次の行動の指定に「攻撃して回復」がなく、ルールの値の項目に「攻撃後に回復する確率」「回復の量」がない。ほかの敵の DEBUG の項目は今と同じ。
        5. ブート画面で、「TAP SCREEN」の2行下に、小さい白い字で「＊＊ 音量注意 ＊＊」が出たまま（点滅しない）になる。タップ・キーで今と同じくタイトルへ進む。
    *   行えなかった確かめ: なし（`BoardScene` を通した確かめは2章の要領に含まれないため行っていない。バトルの演出は `BattleShowScene` を直接回して確かめた。実機のブラウザでの目視は行えない（発注者の試遊に依頼））。

## 5. 懸念事項・要確認ポイント
* 計画立案で、REQ【関係する範囲】の外を次のとおり読んだ（どれも中身の確認だけで、変更対象ではない）。
  * `js/rules/suspendData.js`（`grep` で予告の扱いの行だけ）: 予告の形の確かめ `isIntentShape` が `sureHeal` を見ず、読み戻した予告をそのまま `enemy.intent` に入れることを確かめるため。
  * `js/rules/debugControls.js`（`grep` で `intentChoiceSlotCount` の行だけ）: 巨人の選択肢が3つから2つに減っても、DEBUG の枠の数（全敵種の最大）が変わらないことを確かめるため（吸い込むの敵などが3つ持つ）。
  * `js/rules/Game.js`・`js/rules/debugRules.js`・`js/scenes/debugRuleSliders.js`（`grep` で「回復」「heal」「enemyMaxHp」の行だけ）: 敵の回復に触れる所がほかにないこと、DEBUG の `enemyMaxHp`（最大 HP の項目）が消す対象と別のものであることを確かめるため。
  * `js/view/upgradeChoiceView.js`・`js/view/upgradeChoiceLayout.js`（`grep` で `layout.enemy` の行だけ）: REQ のとおり 3択の配置の別の値で、`BattleLayout.enemy` と関係しないことを確かめるため。
  * `js/main.js`（`grep` で画面の大きさと `BootScene` の行だけ）: ブート画面の大きさ（720×1280）を確かめるため。
  * `js/anim/easing.js` を使うファイル（`grep` でファイル名だけ）: `popTrack.js` を消しても `clamp01`・`lerp` がほかで使われることを確かめるため。
* `js/rules/config.js` の先頭の責務定義（1行目）は REQ の直しの並びに挙がっていないが、「周期の攻撃と攻撃の直後の回復」と消す仕組みに触れているので直す計画にした（文言だけ）。同じく `js/scenes/soundCues.js` の `HIT_CUE_TYPES` の説明の「回復」、`js/view/enemyFigures.js` の `createEnemyFigures` の JSDoc、`js/anim/battleTimeline.js` の責務定義の「浮き出し」も直す。
* `battleShowView.js` の「（敵の回復では増える）」の言い換えは「（城の HP は修理で増える）」とした（演出の HP の表示値で増えるのは今は修理の城の HP だけのため）。
* 巨人との戦闘では、最初の攻撃の攻防より後の乱数の並びが変わるので、同じ日付の種でも巨人の戦闘の展開（予告の量・防御・燃やす札など）は変更前と変わる（REQ のとおりルールの変更として受け入れる）。
* 目視の確認をお願いしたい所: ブート画面の「＊＊ 音量注意 ＊＊」の大きさ・位置（初期値。P11 で磨く）。
* タスク5（通しの確かめ）: 巨人は最初の攻撃の攻防の乱数の呼び出しが変更前より1回少ないため、同じ種でもその後の展開が変わる（想定どおり。上の比べで確認済み）。実機のブラウザでの演出・音の目視と、巨人の回復の音が鳴らないことの聴き取りは発注者のテストプレイに依頼する。
