# RES: 作業計画・作業レポート (Interrupt) : 狼の群れと猪の親子の並び（狼を HP の数の小さな狼の群れにし、猪の親子の親を縦の中央・うり坊を上下に分けて並べる）
* 参照元REQ: `./_log/req/261130_1019_Interrupt_狼の群れと猪の親子の並び.md`

## 1. 作業目的
発注者の所見による、2種の敵の見せ方の調整を行う。ルール（行動の決まり・予告の量・HP・親と子の HP の分け方と当たる順・★の抽選と並び・乱数）と数値（設定・演出の時間）は変えない。ルール層で変えるのは狼の名前（`RULES.enemies.wolf.name`）だけ。
1. 狼を、ゴブリン・骸骨と同じく HP の数だけ小さな狼が並ぶ群れで描き、攻撃（ふだん・大攻撃）は画面右の外から湧き出て城へ突進する見せ方（`march`）にし、溜めのターンは並んでいる狼の全員が1匹ずつ後ろへ反って膨らむようにし、名前を「狼の群れ」にする。
2. 猪の親子の親の絵を縦の中央（足元を `lift` で持ち上げる）に置き、うり坊を子の待つ場所（スライム・ネクロマンサー）と同じ決まりで親の絵の上下の帯に分けて並べ、下の帯のうり坊を親の絵の手前に描く（段取りの間も攻防の演出の間も）。

## 2. アーキテクチャ設計

### 全体の形
* 変えるのは `js/view/` と `js/anim/` の見せ方の表と描き方、`js/rules/config.js` の狼の名前の1か所だけ。`js/rules/` のほかのファイル・設定の値・`battleAnimConfig.js` の値・スプライト（`assets/sprites/`）と `spriteView.js` の絵の範囲の表・中断データ・DEBUG タブ・予告の札の並び・`soundCues.js` は変えない。
* 敵の種類の識別子で分岐する if は書かない。違いは表の行・列で持つ:
  * 狼の体の見せ方は `ENEMY_SHOWS.wolf.body`（`'horde'`）、群れの絵は `HORDE_SKINS.wolf`、大きさと並ぶ場所は `HORDE_PLACES.wolf`、群れの体がための動きを見せるかは `ENEMY_SHOWS` の新しい列 `hordeCharge`（狼だけ真）。
  * 帯で並べる群れかは `HORDE_PLACES` の新しい列 `bands`（猪の親子だけ真）。帯の位置と絵の手前の範囲は配置（`HordePlace.bands`・`HordePlace.front`）に持つ。
* 新しく足す数値は REQ が許すものだけ: 狼の群れの大きさと並ぶ場所の行（`HORDE_PLACES.wolf`。初期値は大きさ 24・群れの範囲 x 580 幅 110・攻撃の陣地 x 455 幅 45・守りの陣地 x 525 幅 35＝今の標準と同じ値）、`ENEMY_SHOWS` の列 `hordeCharge`（真偽）、`HORDE_PLACES` の列 `bands`（真偽）、`ENEMY_FIGURES.boar.lift`（0 → 45）。
* 帯の作り（親の絵の上下の帯・絵の手前の範囲）は `minionPlaces.js` の1つの関数 `createFigureBands` にまとめ、子の待つ場所（`createMinionPlaces`）とうり坊の並び（`createHordePlaces`）の両方がそれを使う。番号の振り分けは `campSlots.js` の `bandSlot`、絵の手前かの決まりは `minionPlaces.js` の `isMinionInFront` をそのまま使い回す（同じ式を2か所に書かない）。

### 区切りの順（どのタスクの終わりでも起動とプレイが壊れない）
* タスク1（狼の群れの体・攻撃・名前）を入れた時点で、狼は群れで並び `march` で攻める。溜めのターンには、ための段（暗さ・時間）はあるが、群れの体はまだ反らない（タスク2で反る）。
* タスク3（猪の親子の位置）を入れた時点で、親が持ち上がり、うり坊が上下の帯に並ぶ。描く順は今のまま（下の帯のうり坊も親の絵の奥）。タスク4で下の帯のうり坊が親の絵の手前になる。
* タスク1・2（狼）とタスク3・4（猪の親子）は独立。ただし `hordePlaces.js` の表の形はタスク3で変わる（タスク1で足す狼の行に、タスク3で `bands: false` を足す）。

### 要件1: 狼の群れ（タスク1・タスク2）
#### 体・攻撃・名前（タスク1）
* **名前** (`js/rules/config.js`): `RULES.enemies.wolf.name` を `'狼'` → `'狼の群れ'` にする。ほかの値・ほかの行は1つも変えない。中断データは名前を設定から引き直すので（`suspendData.js` は `enemySpecOf(...).name`）、形は変わらない。
* **見せ方の表** (`js/anim/enemyShows.js` の `ENEMY_SHOWS.wolf`):
  * `body: 'figure'` → `'horde'`、`attacks: { default: 'dashSwift' }` → `{ default: 'march' }`。`heavy: ['heavy']`・`charge: ['charge']`・`dents`・`pace`・`swordsReturn` は今のまま。
  * これで、ふだんの攻撃も大攻撃も `march`（`enemyMarch` の段。兵の種類 `enemy`・出る場所 `offscreen`）になり、大攻撃（中の種類 `heavy`）は `buildBattleSteps` が今と同じく `enemyMarch`・`block`・`castleHit` に `heavy` を付ける（ヒットストップ・揺れ・撃つ瞬間の光は `heavy` の段から付く）。防御の見せ方は `DEFENSE_SHOWS.horde`（狼は防御を持たないので、守りの兵は出ない）。
  * 攻撃の始まりの音は、`ENEMY_ATTACK_SE.wolf`（`default: 'dragonClaw'`）を変えずに、敵の攻撃の最初の段（今は `strikeBlock`／`strikeCastle`、変更後は `enemyMarch`）の始めで鳴る（`battleCues.js` の `'enemyAttackStart'`。コードは変えない）。
  * `ATTACK_SHOWS.dashSwift` と `battleAnimConfig.js` の `DASH_STYLES.swift` は消さない（使う敵がいなくなる。懸念事項に書く）。
* **群れの絵** (`js/view/hordeSkins.js` の `HORDE_SKINS`): 行 `wolf: { body: SPRITE_IDS.wolf, item: null, bake: 'wolf' }` を足す（今の `unit_wolf.js` をそのまま小さく使う）。表の説明・先頭の責務の敵の並びに狼の群れを足す（3行以内）。
  * これで `isHordeEnemy('wolf')` が真になり、段取りの間は `drawHorde`、攻防の間は名簿の群れの体（`BODY_SETUPS.horde`）・攻撃の兵（`enemy`）が狼の絵で描かれる。焼き付けは `createTroopBakes` が `HORDE_SKINS` と `hordePlaces.wolf.size` から作る（コードは変えない）。
  * 結果の画面・3択の次の敵の板（`enemyPortrait.js`）は、`hordeSkinOf('wolf')` があり `enemyFigures.wolf` がなくなるので、群れの敵と同じ描き方（体の絵を並べる）になる（コードは変えない）。
* **並ぶ場所** (`js/view/hordePlaces.js` の `HORDE_PLACES`): 行 `wolf: { size: 24, area: { x: 580, w: 110 }, enemy: { x: 455, w: 45 }, enemyGuard: { x: 525, w: 35 } }` を足す（試遊で決め直す値。初期値は今の標準と同じ）。表の説明（「今の表」）に狼の群れを足す。
  * 標準（null）にせず行を持つので、`layout.js` の `troopsByType.wolf` は写し（`kindSizes: { enemy: 24, enemyGuard: 24 }`・`contactGap` 20・`offscreenX` 744）になるが、値は標準と同じ（大きさ 24＝`TROOP_SIZE`、`createHordePlaces` の削る量 0 で縦は y 145〜335）。
* **絵の行を外す** (`js/view/enemyFigures.js` の `ENEMY_FIGURES`): 行 `wolf` を消す。これで狼は `enemyFigures` を持たない敵になり、段取りの間・攻防の間の絵・倒れる絵・予告の札の置き場所（`intentView.js` は `battleLayout.enemyIntent`＝標準の群れの予告の置き場所）・回復の文字（`enemyHealText`）・シールドの焼き付けの大きさ（`bakeSizes`）はどれも群れの敵の扱いになる（どのファイルもコードは変えない）。
* **変わらないことの確かめ**: 狼の名前のほかに `js/rules/` に差分がないこと、`ENEMY_ATTACK_SE` と `battleAnimConfig.js` に差分がないこと。

#### 溜めのターン（タスク2）
* **表の列** (`js/anim/enemyShows.js`):
  * `ENEMY_SHOWS` の全行に必須の列 `hordeCharge`（群れの体がための段の間にための姿勢を見せるか）を足す。`wolf` だけ `true`、ほかの11行は `false`。型の JSDoc（表の説明・`showOf` の戻り値の型）に足す。
  * 引く関数 `hasHordeChargeShow(typeId)`（`showOf(typeId, 'hasHordeChargeShow').hordeCharge` を返す。JSDoc）を足す。先頭の責務に「群れの体のための動き」を足す（3行以内のまま）。
* **群れの体の姿勢** (`js/anim/troopSwarm.js` の `TroopSwarm`): メソッド `applyChargePose(kind, charge, chargeK)` を足す（JSDoc）。
  * `chargeK` が 0 より大きくないときは何もしない（ための段の外の見た目は今と同じ、値もビット単位で同じ）。
  * 種類が `kind` で、見えていて（`visible` 1）、家で待っている（`idle` 1）兵 i ごとに、`keep = 1 − chargeK` として
    * `tilt[i] += charge.tilt`（足元を軸に後ろ＝右へ傾く。`drawTroop` は足元を軸に `tilt` で回す）
    * `scaleX[i] = charge.scaleX × (1 + (scaleX[i] − 1) × keep)`、`scaleY[i] = charge.scaleY × (1 + (scaleY[i] − 1) × keep)`（`sample` が書いた待機の伸び縮みを、ための強さで弱めて、ための膨らみをかける。絵の `sampleFigurePose` と同じ重ね方: 待機の量 s に対して横 `charge.scaleX × (1 − s(1 − k)/2)`・縦 `charge.scaleY × (1 + s(1 − k))`）
  * `sample` は毎回 `tilt`・`scaleX`・`scaleY` を書き直すので、積み重ならない。名簿は読まない（入れ物だけを書く）。先頭の責務は今のまま（見た目を入れ物へ書くこと）に「ための姿勢の重ね」を足す（3行以内）。
* **呼ぶ所** (`js/anim/battleDirector.js`):
  * モジュールの定数 `HORDE_BODY_KIND = 'goblin'`（`enemyBody.js` が群れの体を名簿へ置く兵の種類。JSDoc）を足す。
  * constructor で `this.hordeCharge = hasHordeChargeShow(before.enemyTypeId)`（JSDoc）を持つ。
  * `sampleLooks` で、`this.fx.sample(...)` の後に `const chargeK = chargeLevel(this.fx.charges, this.clock);` を1回だけ求め、`if (this.hordeCharge) this.swarm.applyChargePose(HORDE_BODY_KIND, this.fx.pose, chargeK);` を呼ぶ。`sampleFigurePose` の第2引数はその `chargeK` を渡す（今の `chargeLevel(this.fx.charges, this.clock)` と同じ値）。ほかの順と処理は変えない。
  * ための姿勢（`this.fx.pose`）は `chargeShow.js` の `sampleChargePose` がそのまま作る（`chargeLean` × 強さの傾き・`chargeSwell` × 強さの膨らみ。強さ sin(π·u)・段の長さ `chargeMs`・暗さは今のまま）。`chargeShow.js`・`enemyIdle.js`・`battleFx.js` のコードは変えない。
* **ほかの敵が変わらないこと**: `hordeCharge` が偽の敵（猪の親子の怒りを溜めるターンを含む）は `applyChargePose` を呼ばないので、うり坊は反らず、親の絵だけが今と同じく反る。ゴブリン・オーガ・骸骨・侵略軍はための段を持たない。自軍の兵・シールドマーク・炎・攻撃の兵（`enemy`）は種類が `goblin` でないので反らない。
* 段取りの間（`EnemyIdle`）には、ための動きはない（今と同じ）。

### 要件2: 猪の親子の並び（タスク3・タスク4）
#### 親の位置とうり坊の帯（タスク3）
* **親の絵** (`js/view/enemyFigures.js` の `ENEMY_FIGURES.boar`): `lift: 0` → `lift: 45`（試遊で決め直す値）。高さ 100・シールド・当たる位置・予告（`gap: null`）は変えない。
  * 絵の矩形は `spriteFitRect(boar, 620, 335 − 45, 100)` で x 552〜688・y 190〜290（縦の中心 240＝`contactTop` 210 と `contactBottom` 270 の真ん中）。シールドの並べ先・当たる位置（`hitX` は x だけなので同じ）・回復の文字・倒れる動き（`enemyBody.js` の `fall` は矩形の下端から）・駆け寄り（`figureDash.js` は x だけ）・怒りの反り（`applyFootPose` は矩形の下端の中央が軸）は、持ち上げた矩形から求まる（スライムの `lift` 70 と同じ作り。コードは変えない）。予告の札の置き場所は `gap: null` なので今のまま（`intentTop`）。
* **帯の作り** (`js/view/minionPlaces.js`):
  * 純粋な関数 `createFigureBands(typeId, { groundY, fieldH, contactTop, contactBottom, rect })` を足して export する（JSDoc。型 `FigureBands`: `bands`＝`[上の帯（奥）, 下の帯（手前）]`・`front`＝絵の手前の範囲）。中身は今の `createMinionPlaces` の帯の式をそのまま移す:
    * 上の帯: `{ x: rect.x, y: groundY − fieldH, w: rect.w, h: (contactTop − MINION_BAND_MARGIN) − (groundY − fieldH) }`
    * 下の帯: `{ x: rect.x, y: contactBottom + MINION_BAND_MARGIN, w: rect.w, h: groundY − (contactBottom + MINION_BAND_MARGIN) }`
    * 帯の `w` か `h` が 0 以下なら Error（文に `typeId` を含める）。
    * `front`: `{ x: rect.x, y: 下の帯の y }`。どれも凍結して返す。
  * `createMinionPlaces` は帯と `front` を `createFigureBands` から受け取り、`{ size, bands, front, hatch }` を今と同じ値で作る（`hatch` の式・`MINION_PLACES`・`MINION_BAND_MARGIN`・`HATCH_RISE` は変えない）。スライム・ネクロマンサーの `minionPlaces` の値は変更前と同じ（確かめる）。
  * `isMinionInFront(front, homeY, x)` の式は変えない。JSDoc の第2引数の説明を「判定に使う足元の y（子は家の足元の y、帯で並ぶ群れの手前の範囲の判定では地面の上のいまの足元の y）」に広げる。
  * 先頭の責務に「親の絵の上下の帯と絵の手前の範囲の作り（`createFigureBands`。帯で並べる群れの敵も使う）」を足す（3行以内。今のまま何も import しない）。
* **並ぶ場所の表** (`js/view/hordePlaces.js`):
  * 型 `HordePlaceDef`: 必須の列 `bands`（真偽。真なら群れを親の絵の上下の帯に並べる）を足し、`area` を `{ x, w, h? }|null`（`bands` が真の行は null）にする。全行（`boar`・`ogres`・`invaders`・`wolf`）に `bands` を書く: `boar` は `bands: true, area: null`（今の `area: { x: 565, w: 120, h: 80 }` は帯に置き換える）、ほかは `bands: false`。`size`・`enemy`・`enemyGuard` は変えない。
  * 型 `HordePlace`: `area` を `Rect|null`（帯の行は null）にし、`bands`（`Rect[]|null`。帯の行だけ。番号 i の家は `bandSlot(bands, i)`）・`front`（`{ x, y }|null`。帯の行だけ。絵の手前に描く範囲）を足す。
  * `createHordePlaces({ groundY, fieldH, standard, figureBands })`: 引数 `figureBands`（`function(string): FigureBands`。帯の行の帯と絵の手前の範囲を返す関数。`layout.js` が渡す）を足す。
    * 帯の行（`def.bands` が真）: 攻撃・守りの陣地は今と同じ式（削る量 `max(0, size − 標準の大きさ)`）、`area: null`、`{ bands, front } = figureBands(typeId)`。
    * 帯でない行: 今と同じ `area`・陣地、`bands: null`・`front: null`。`def.area` が null なら Error。
    * 標準の行（null）は今と同じく `standard` をそのまま返す（`standard` に `bands: null`・`front: null` を持たせるのは `layout.js`）。
    * JSDoc（引数・Error）と先頭の責務（帯の行は親の絵の上下の帯に並べること。今のまま何も import しない）を直す。
* **配置** (`js/view/layout.js` の `createBattleLayout`):
  * `minionPlaces.js` から `createFigureBands` も import する。
  * `standardPlace` に `bands: null`・`front: null` を足す。
  * `createHordePlaces` に `figureBands: (typeId) => createFigureBands(typeId, { groundY, fieldH: FIELD_H, contactTop: troops.contactTop, contactBottom: troops.contactBottom, rect: enemyFigures[typeId].rect })` を渡す（`enemyFigures` に行がなければ Error。JSDoc）。`enemyFigures`・`troops` はすでに先に作られている。
  * `hordeSlots(typeId, count)` の i 番目 = `place.bands !== null ? bandSlot(place.bands, i) : campSlot(place.area, i)` の位置。返す要素に `front`（`place.front !== null && isMinionInFront(place.front, p.y, p.x)`。帯でない敵は false）を足す（`{ x, footY, size, front }`）。i 番目は番号だけで決まり数によらない（今と同じ）。
  * 型 `BattleLayout` の `hordePlaces`・`hordeSlots` の説明と、`createBattleLayout`・先頭の責務の言い方（群れの並びに帯の並びがあること。3行以内）を直す。
  * 今の画面の値: 猪の親子の帯は上 `{ x 552, y 145, w 136, h 55 }`・下 `{ x 552, y 280, w 136, h 55 }`、`front` は `{ x 552, y 280 }`（親の絵の矩形の横の範囲。子の待つ場所と同じ高さ）。
* **同じ位置を使う所**: 段取りの間の群れ（`enemyView.js` の `drawHorde` → `hordeSlots`）と、攻防の名簿の群れの体（`enemyBody.js` の `BODY_SETUPS.horde` → `hordeSlots` → `placeTroops`）は、どちらも同じ `hordeSlots(typeId, n)` を引くので、同じ番号で必ず同じ位置になる（`enemyBody.js`・`enemyView.js` の位置の求め方は変えない）。名簿の群れの体は `placeTroops` の渡した順が前からの並び（番号の大きい方が前）なので、当たる順・減り方は今と同じで、残りは動かない。
* **変わらないこと**: うり坊の攻撃の兵（`enemy`）と守りの兵（`enemyGuard`）の陣地・大きさ、親の高さ、`BROOD_PORTRAIT`。ほかの群れの敵（標準の行・`ogres`・`invaders`・`wolf`）の `hordeSlots` の値は変更前と同じ（`front` が増えるだけ）。

#### 描く順（タスク4）
* **段取りの間** (`js/view/enemyView.js`):
  * `drawHorde` に末尾の引数 `front`（真偽）を足し、`hordeSlots` の要素の `front` が同じ体だけを足元の y の順に描く（待機の伸び縮み・傷ついた姿の番号 i の対応は今のまま）。
  * `drawEnemyFigure` の段取りの間の順: 群れ（`front` 偽）→ 奥の子 → 絵 → 手前の子 → 群れ（`front` 真）→ シールドマーク（と数字）。群れの2回の呼び出しは `isHordeEnemy` の真のときだけ。帯でない群れの敵では `front` 真の体がないので、2回目は ctx を何も呼ばない（呼び出しの並びは今と同じ）。手前の群れは絵の体の HP が 0 のときも描く（親が倒れた後もうり坊は同じ位置）。
  * JSDoc（`drawHorde`・`drawEnemyFigure` の順の説明）と先頭の責務（下の帯のうり坊も絵の手前）を直す。
* **兵の層** (`js/view/troopView.js` の `drawTroopSwarm`):
  * 末尾に引数 `hordeFront`（`{ x, y }|null`。既定 null。`HordePlace.front`）を足す。
  * 兵 i が絵の手前の層（`'minionFront'`）に入るのは、今の決まり（絵の手前の子）か、または `hordeFront !== null` かつ `sortY[i] < depthY` かつ `OVER_FIGURE_KINDS` の種類でなく かつ `isMinionInFront(hordeFront, sortY[i], x[i])`（いま、地面の上の足元の y が帯の手前の範囲の上端以上で、x が親の絵の左端以上に立っている兵）のとき。種類によらない（下の帯のうり坊の体のほか、そのうり坊に当たりに来た自軍の攻撃の兵・そこを通る攻撃のうり坊も入る。理由は下の「自軍の兵との重なり」）。
  * `'back'`・`'front'` は今の決まりからこの兵を除くだけ。`hordeFront` が null なら今とまったく同じ。`'all'` は今のまま。
  * JSDoc（層ごとに入る兵・`hordeFront`）と先頭の責務（帯で並ぶ群れの手前の範囲の兵も絵の手前の層）を直す（3行以内）。
* **戦闘の段の順** (`js/view/battleStageView.js` の `drawBattleStage`):
  * `hordeFront` = `battleLayout.hordePlaces` にその敵の行があればその `front`（帯でない敵は null）、なければ null。
  * `drawTroopLayer` に末尾の引数 `hordeFront` を足し、3つの層（`'back'`・`'minionFront'`・`'front'`）すべてに渡す。
  * 絵の手前の層は、`hasMinionPlace || hordeFront !== null` のときだけ描く。どちらもない敵（猪の親子のほかの今の敵で子を持たない敵）では、その層の `save`・`clip`・`restore` を呼ばない（ほかの敵の描画の呼び出しは変わらない）。
  * JSDoc（`drawTroopLayer`・`drawBattleStage` の「絵の手前の子」に「帯で並ぶ群れの手前の兵」を足す）と先頭の責務を直す。
* **城・攻城兵器・シールドマーク・炎との重なり**: 奥の兵 → 城 → 敵の絵 → 攻城兵器 → 絵の手前の層 → 手前の兵（シールド・炎・足元が地面より下の兵）の順は子の待つ場所と同じで、変えない。帯の手前の範囲（x 552 以上・y 280 以上）は城から離れていて、猪の親子は攻城兵器を持たない。シールドマークは手前の兵の層なので、下の帯のうり坊より手前（段取りの間も、`drawEnemyFigure` の順で同じ）。
* **自軍の兵との重なり**: 攻撃の兵は、うり坊に当たるときそのうり坊の足元の y へ進む（`chargePairs` の行き先は相手の x − 当たる間隔・相手の y）。下の帯のうり坊に当たりに来た攻撃の兵を奥の層に残すと、手前の層のうり坊・親の絵より奥に描かれて、足元の y の順が崩れる。そこで帯の手前の範囲に立っている兵を種類によらず同じ層に入れ、層の中は今と同じく `order`（足元の y の順）で描く。範囲の外の兵（足元の y が 280 より上、または x が 552 より左）は今と同じ奥の層。
* `draw` の中で状態を変えない（`sortY`・`x`・種類と配置の `front` を読むだけ）。

### 要件3: 確かめ（全タスク。まとめはタスク5）
* 一時スクリプトはスクラッチのフォルダ（リポジトリの外）に置き、終わったら消す。`oz` は代用（最小の置き物）と、`oz` と `assets/` の指定子だけを解く `module.register` のローダーで `js/` を読む（前の RES `261129_1806_RES_Interrupt_ネクロマンサーの予告と亡者の待つ場所.md` と同じ要領）。変更前のコードは `git archive 9f50d3c`（本 REQ のコミット）をスクラッチへ展開して比べる。リポジトリの状態を変える git 操作はしない。
* 確かめること:
  * **ほかの敵**（ゴブリン・オーガ・骸骨・侵略軍・スライム・巨人・毒キノコ・ゴーレム・ネクロマンサー・ドラゴン）: 段取りの間の描画の呼び出し（記録する ctx）と、攻防の時間割（段・名簿の脚と終わり方・人数の表示値・HP の変化・当たりの記録・きっかけの時刻・終わりの時刻）と攻防の演出中の描画の呼び出しが変更前と同じ。スライム・ネクロマンサーの `minionPlaces`・`minionSlots` の値が変更前と同じ。ゴブリン・オーガ・骸骨・侵略軍の `hordeSlots` の x・footY・size が変更前と同じ（`front` は偽）。
  * **狼の群れ**: 名前が「狼の群れ」。`hordeSlots('wolf', n)` が標準の群れの範囲（x 580〜690・y 145〜335）の R2 列で、先頭 m 個が数によらず同じ。攻防の時間割で、攻撃のターンの敵の攻撃が `enemyMarch`（`kind: 'enemy'`・`from: 'offscreen'`）→ `block`／`castleHit` の段になり、大攻撃のターンはその段に `heavy` が付く。`'enemyAttackStart'` のきっかけが `enemyMarch` の始めにあり、音の名前が `dragonClaw`。溜めのターン（`enemyWindup`）に `charge` の段があり、その窓の中で群れの体（`goblin`）の `tilt` が `chargeLean × 強さ` だけ増え、`scaleX`・`scaleY` が膨らむ。窓の外では `tilt`・`scaleX`・`scaleY` が `applyChargePose` を呼ばないときと同じ。攻撃の兵（`enemy`）・自軍の兵は反らない。
  * **猪の親子**: 親の絵の矩形が x 552〜688・y 190〜290。段取りの `hordeSlots('boar', n)` の i 番目と、攻防の名簿の群れの体（`goblin`）の i 番目に置いた体（`placeTroops` の渡した順は番号の大きい方からなので、対応を合わせて比べる）の家の位置が同じ（n = 1〜30）。偶数番が上の帯（y 145〜200）・奇数番が下の帯（y 280〜335）で、x が親の絵の矩形の中。先頭 m 個が数によらず同じ。攻防の演出中、下の帯の体が `'minionFront'` の層に、上の帯の体が `'back'` の層に入る。段取りの間の `drawEnemyFigure` で、下の帯の体が絵の後・シールドマークの前に描かれる。親の HP が 0 の状態でも、うり坊の位置が同じ。時間割は、うり坊の家の位置（とそれを行き先・出発点とする脚の位置・当たりの記録の位置）と親の絵の位置（`lift` から決まるシールド・倒れる絵の位置など）のほかは変更前と同じ（違う時刻があれば、どこがどう違うかを詳細作業内容と懸念事項に書き、コードで合わせ込まない）。
  * **起動とプレイ**: `BoardScene` の `init`（直後に敵を指定の種類へ差し替え）→ `update`（段取り → 攻防の演出 → 次のターンの段取り、数回の攻防。狼の群れは溜めのターンと大攻撃のターン、猪の親子は守るターン・怒りのターン・親が倒れた後を含める）→ `draw`（記録するだけの ctx）が、全12種の敵で Error なく回り、`save`・`restore` の数がそろう。
  * ルール層（`js/rules/`）の差分が `config.js` の狼の名前の1行だけ、`battleAnimConfig.js`・`assets/sprites/`・`spriteView.js`・`soundCues.js`・`oz/` に差分がないこと、敵の種類の識別子（`'wolf'`・`'boar'` など）で分岐する if が増えていないことを検索で確かめる。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/rules/`（狼の名前だけ）、`./js/anim/`（攻防の見せ方の表・見た目の入れ物・演出の管理）、`./js/view/`（敵の絵と群れの表・配置・描画）
*   **関連する論理クラス**:
    *   `config.js`（`RULES.enemies.wolf.name`）
    *   `enemyShows.js`（`ENEMY_SHOWS.wolf`・列 `hordeCharge`・`hasHordeChargeShow`）
    *   `troopSwarm.js`（`TroopSwarm.applyChargePose`）、`battleDirector.js`（`sampleLooks`・`HORDE_BODY_KIND`）
    *   `hordeSkins.js`（`HORDE_SKINS.wolf`）、`hordePlaces.js`（`HORDE_PLACES.wolf`・列 `bands`・`HordePlace.bands`・`front`・`createHordePlaces` の `figureBands`）、`enemyFigures.js`（`ENEMY_FIGURES.wolf` を外す・`boar.lift`）
    *   `minionPlaces.js`（`createFigureBands`・`createMinionPlaces`・`isMinionInFront`）、`layout.js`（`createBattleLayout` の `standardPlace`・`hordePlaces`・`hordeSlots`）
    *   `enemyView.js`（`drawHorde`・`drawEnemyFigure`）、`troopView.js`（`drawTroopSwarm` の `hordeFront`）、`battleStageView.js`（`drawTroopLayer`・`drawBattleStage`）
    *   変えないが挙動が変わるもの: `enemyBody.js`（狼は `BODY_SETUPS.horde`、うり坊の家は `hordeSlots` の帯）、`enemyPortrait.js`（狼は群れの描き方）、`intentView.js`（狼は `enemyIntent`）、`battleShowView.js`（回復の文字の扱い）、`soundCues.js`（鳴る時刻）、`campSlots.js`（`bandSlot` を群れでも使う）

### 参照する責務
*   `js/rules/config.js`: ルールの調整値（`RULES`。敵12種の名前・★・最大 HP・行動の決まり など）。変えるのは狼の名前だけ。
*   `js/anim/enemyShows.js`: 敵の種類ごとの攻防の見せ方の表（体の見せ方・行動の中の種類ごとの攻撃の見せ方・体の見せ方ごとの防御の見せ方（群れは守りの群れの兵、絵を持つ敵はシールド））と、攻撃の見せ方ごとの段の作り方の表を持ち、引くだけ。表に、大きな一撃とみなす攻撃の中の種類（`heavy`）と、ための動きを見せる振りかぶりの中の種類（`charge`）を持ち、引く関数（`isHeavyAttack`・`hasChargeShow`）と、攻撃の見せ方ごとの駆け寄りの見せ方の名前（`dash`）、`dents`・`pace`・`swordsReturn` の列を持つ。体の見せ方 `brood` と、群れの体を持つかの問い合わせ `enemyHasHorde` を持つ（敵の種類の識別子と行動の中の種類はルール層の値を読む）。描画も状態の変更もしない。
*   `js/anim/battleSteps.js`（変えない）: 攻防の出来事の並びから演出の段の並びを組み立てる。敵の攻撃の段は `enemyShows.js` の表で作り分け（`enemyMarch` の兵の種類と出る場所、打撃の `strikeBlock`・`strikeCastle`）、大きな一撃の敵の攻撃の段に `heavy` を付け、ための動きを見せる振りかぶりの攻防の先頭に `charge` の段を足す。
*   `js/anim/battleCues.js`（変えない）: 敵の攻撃の始まり（敵の攻撃の最初の段の始め。`'enemyAttackStart'`）のきっかけを足す。`js/scenes/soundCues.js`（変えない）: `ENEMY_ATTACK_SE`（狼は `default: 'dragonClaw'`）で攻撃の音を引く。
*   `js/anim/enemyBody.js`（変えない）: 敵の体（群れの敵の HP の群れ・シールド）を名簿へ置き、攻撃の兵が当たる・倒れる記録を作る。群れは `splitPoints(hp, unit)` の数の体を、`battleLayout.hordeSlots` の並びの番号の大きい方（前）から `placeTroops` で置く。体の見せ方 `brood`（子は群れ・親は絵）を持つ。
*   `js/anim/troopRoster.js`（変えない）: 兵の名簿を作り、段ごとに兵へ脚と終わり方を割り当てる。`placeTroops` は渡した順を前からの並びにする。`chargePairs` の兵は最初の組の相手の手前（相手の y）へ進む。
*   `js/anim/troopSwarm.js`: 名簿の全員の見た目（兵ごとの描く大きさ `size`・呼吸の伸び縮み `scaleX`・`scaleY`・家で待っているか `idle`・描く順に使う地面の上の y `sortY`・家の足元の y `homeY` を含む）を型付き配列の入れ物に書き込む（`sample(clock)`。描く順は足元の y の挿入ソート）。描画は読むだけ。
*   `js/anim/chargeShow.js`（変えない）: ための段の時刻の窓（`chargeWindows`）と、時計からのための強さ（`chargeLevel`）と、ための姿勢（後ろへ反る・膨らむ。`sampleChargePose`）を求める。
*   `js/anim/enemyIdle.js`（変えない）: 敵の待機の伸び縮み。段取りの間の見た目の入れ物（`EnemyIdle`）と、攻防の間の絵の姿勢（`sampleFigurePose`。ための姿勢に絵の伸び縮みを重ね、ための強さで弱め、倒れ始めたら重ねない）。群れの伸び縮みは `enemyHasHorde` で決める。
*   `js/anim/battleFx.js`（変えない）: 攻防のエフェクト（当たりの光・数字・粒、戦闘の段の揺れ・暗さ・光、ための姿勢）の見た目の入れ物の取りまとめ（`BattleFx`。`pose`・`charges`）。
*   `js/anim/battleDirector.js`: 攻防の演出全体の管理（時計・ヒットストップ・終わったか・きっかけ）と、兵全員・ヒットマーク・倒れる絵の見た目の入れ物を書き込み、描画用の見た目の値（絵の姿勢 `pose`。ための姿勢に待機の伸び縮みを重ね、へこむ敵はへこみを重ねる）を作る。描画せず、ゲームの状態に触れない。
*   `js/anim/battleAnimConfig.js`（変えない）: 攻防の演出の設定（ための段の長さと動きの大きさ `chargeMs`・`chargeLean`・`chargeSwell` を含む）。駆け寄りの見せ方の表 `DASH_STYLES`（`swift`・`straight`・`bounce`）。
*   `js/view/hordeSkins.js`: 群れ（HP ÷ 1体のポイントの数の体）で描く敵の種類ごとの、群れの兵の絵（体のスプライト・持ち物・焼き付けの識別子）の表 `HORDE_SKINS` と、引く関数（`hordeSkinOf`・`isHordeEnemy`）。`spriteView.js` だけを import する。大きさ・並ぶ場所は `hordePlaces.js` の `HORDE_PLACES`（同じ識別子）で決める。猪の行は猪の親子のうり坊。
*   `js/view/hordePlaces.js`: 群れの敵の種類ごとの兵の大きさと、群れ・攻撃の陣地・守りの陣地の範囲の表 `HORDE_PLACES`（`HORDE_SKINS` と同じ識別子。標準なら `null`）と、引く関数。ルール層・anim を import しない（何も import しない）。
*   `js/view/minionPlaces.js`: 子を持つ敵の種類ごとの子の大きさの表 `MINION_PLACES`・帯と当たる高さの間の余白 `MINION_BAND_MARGIN`（10）・生まれる動きの上がりの高さ `HATCH_RISE`・それらと親の絵の矩形・`groundY`・当たる高さ（`contactTop`・`contactBottom`）から、待つ場所の帯 `bands`（`[上の帯, 下の帯]`。帯の幅・高さが 0 以下なら Error）・絵の手前に描く子の範囲 `front`・生まれる所 `hatch` を作る `createMinionPlaces` と、絵の手前に描く子かの決まり `isMinionInFront(front, homeY, x)`。何も import しない。
*   `js/view/campSlots.js`（変えない）: R2 列の家 `campSlot` と、帯の並びと番号から家を求める `bandSlot(bands, index)`（番号 i は帯 `bands[i % 帯の数]` の `floor(i / 帯の数)` 番目。番号だけで決まる）。
*   `js/view/enemyFigures.js`: 絵の敵ごとの配置の表 `ENEMY_FIGURES`（高さ・足元を地面から持ち上げる量 `lift`（全行に必須）・シールドの範囲・当たる位置・口・予告の札（`intent.gap`）・回復の文字・縮みの下限・`shieldMax`・`shieldCount`）と、絵の矩形（足元は `groundY − lift`）・シールドの並べ先・当たる位置・口・回復の文字・予告の札の置き場所を組み立てること（`createEnemyFigures`）。猪の行は猪の親子の親の絵。ルール層は import しない。
*   `js/view/layout.js`: 画面の配置。戦闘の段の `groundY`・兵の足元の範囲 `fieldTop`・`fieldBottom`・当たる高さ（`contactTop`・`contactBottom`。y 210〜270）・群れの敵の群れの並び（`hordePlaces`・`hordeSlots(typeId, count)`・`troopsFor(typeId)`。HP の数によらず番号ごとに位置が決まる）・子を持つ敵の子の待つ場所（`minionPlaces`・`minionSlots`。`minionSlots` の i 番目は `bandSlot` の位置に絵の手前かの `front` を添える）・群れの敵の予告の札の置き場所 `enemyIntent`・回復の文字 `enemyHealText`。`campSlots.js`・`enemyFigures.js`・`hordePlaces.js`・`minionPlaces.js` を import する。状態は変えない。
*   `js/view/enemyView.js`: 戦闘の段の敵の絵の描画。段取りの間は絵・HP の群れ（`isHordeEnemy` で決める。足元の y の順。1体ずつの待機の伸び縮み。傷ついた体）・待っている子（`drawMinions`。`minionSlots` の `front` が同じ子だけ）・シールドマークを、入りの見た目に従って描く（順は 群れ → 奥の子 → 絵 → 手前の子 → シールドマーク）。攻防の演出中は絵だけ（群れ・シールドは名簿の1体として `troopView.js` が描く）。
*   `js/view/troopView.js`: 兵1体の描画と、名簿の見た目を奥から描くこと（`groundY` を境目に、奥の兵・手前の兵の片方だけを描ける。シールド・炎はいつも手前。末尾の引数 `minionFront` を渡すと、下の帯の子は層 `'minionFront'` になり `'back'` から除かれる。null なら今と同じ）。
*   `js/view/battleStageView.js`: 最上段（戦闘）の描画（背景 → 奥の兵 → 城 → 敵の図形（`enemyView.js`）→ 攻城兵器 → 絵の手前の子（層 `'minionFront'`。`minionPlaces` に敵の行があるときだけ描く）→ 手前の兵 → 予告と数え下ろし）。
*   `js/view/enemyPortrait.js`（変えない）: 敵の絵を矩形に描く（群れの敵は体の絵を数体、絵の敵はその絵、群れの絵と絵の両方を持つ敵は `BROOD_PORTRAIT`）。`HORDE_SKINS` と `ENEMY_FIGURES` に行があるかで選ぶ。
*   `js/view/intentView.js`・`js/view/battleShowView.js`（変えない）: 絵を持つ敵は `enemyFigures[typeId]` の予告の置き場所・回復の文字、持たない敵は `enemyIntent`・`enemyHealText`。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   全体: 見せ方の説明で「狼」を絵の敵として挙げている所（1章の絵の敵の並び・スプライトの説明の「狼は左向き」は残してよい・予告の札の「背の低い絵の敵（狼・毒キノコ）」、2章の攻防の見せ方（打撃の敵・駆け寄り「狼は素早く跳ね」・ための動きを見せる絵の敵・撃つ瞬間の光・シールドを張らない絵の敵「狼・スライムは張らない」）、4章の `battleAnimConfig.js`（`swift`＝狼）・`chargeShow.js`（ための動きを見せる絵の敵（狼・…））・`spriteView.js`・`layout.js`（敵の絵（狼・…）・「シールドを張らない狼は `null`」・「背の低い絵の敵（狼・スライム）は `intent.gap` を持ち」）・`enemyFigures.js`（絵の敵（狼・…））・`enemyView.js`（段取りの間は絵（狼・…））・`soundCues.js`（`ENEMY_ATTACK_SE`。狼の行は残る））を、狼の群れ（群れの敵。体は HP の数の小さな狼・攻撃は `march`・溜めのターンは群れの全員が反る）に直す。ルールの説明（行動の決まり `buildup`・設定の値・並びの組）の「狼」は名前の「狼の群れ」に直すだけでよい。検索 `狼` で残りを確かめる。
*   2章（群れの敵の説明）: 群れの敵に狼の群れを足す（体の絵は `unit_wolf.js` を小さく・大きさと並ぶ場所は `HORDE_PLACES.wolf`（初期値は標準と同じ）・攻撃は `march`・大攻撃は `heavy`・溜めのターンは群れの体が1匹ずつ足元を軸に反って膨らむ（`ENEMY_SHOWS` の列 `hordeCharge`。狼の群れだけ真））。`dashSwift`・`DASH_STYLES.swift` は使う敵がいない（残してある）こと。
*   2章（親と子を持つ敵・猪の親子の見せ方）: 親の絵は `lift` 45 で足元 y 290（縦の中心が当たる高さの中心 y 240）。うり坊は親の絵の上下の帯（子の待つ場所と同じ帯。偶数番が上 y 145〜200・奇数番が下 y 280〜335、横は親の絵の矩形 x 552〜688）に並び、下の帯のうり坊と、帯の手前の範囲（x 552 以上・y 280 以上）に立っている兵は親の絵の手前に描く。今の「親の絵の奥の範囲（x 565〜685・y 145〜225。行の `area.h`）」の記述を直す。
*   2章「敵の種類を足すときに書き足す所」: `ENEMY_SHOWS` の必須の列 `hordeCharge`、`HORDE_PLACES` の必須の列 `bands`（真なら `area: null`・帯は親の絵の矩形から）。
*   1章（戦闘の段の描く順の行）: 絵の手前の層に「帯で並ぶ群れ（うり坊）の手前の範囲の兵」を足す。
*   4章の表:
    *   `js/rules/config.js`: 敵の名前「狼」→「狼の群れ」。
    *   `js/anim/enemyShows.js`: 狼の行（体 `horde`・攻撃 `march`）、列 `hordeCharge` と引く関数 `hasHordeChargeShow`、`dashSwift` は使う敵がいない。
    *   `js/anim/troopSwarm.js`: ための姿勢を種類の兵に重ねる `applyChargePose`。
    *   `js/anim/battleDirector.js`: `hordeCharge` の敵は群れの体（`goblin`）にための姿勢を重ねる。
    *   `js/anim/chargeShow.js`・`js/anim/battleAnimConfig.js`: 狼を絵の敵の並び・`swift`＝狼から外す（ための姿勢は群れの体にも使われる）。
    *   `js/view/hordeSkins.js`（狼の群れの行）、`js/view/hordePlaces.js`（狼の群れの行・列 `bands`・`HordePlace.bands`／`front`・`createHordePlaces` の `figureBands`。`area.h` を持つ行はなくなった）、`js/view/enemyFigures.js`（狼の行を外した・猪の `lift` 45）、`js/view/minionPlaces.js`（`createFigureBands` を群れの帯でも使う）、`js/view/layout.js`（`hordeSlots` の帯の並びと `front`、標準の配置の `bands`・`front`）、`js/view/enemyView.js`（`drawHorde` の `front`・順 群れ（奥）→ 奥の子 → 絵 → 手前の子 → 群れ（手前）→ シールドマーク）、`js/view/troopView.js`（引数 `hordeFront`）、`js/view/battleStageView.js`（絵の手前の層は `minionPlaces` か帯で並ぶ群れの行があるとき）、`js/view/enemyPortrait.js`（狼の群れは群れの描き方）。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）

## 3. タスクリスト
※ 共通の作業（どのタスクでも行う）: 追加・変更した関数・型・定数・表の行・列の JSDoc と、ファイル先頭の責務（3行以内）の記載漏れ・古い説明の残りがないことを確かめる。変更した .js の構文チェック（`node --input-type=module --check < <ファイル>`）。本 RES の「4. 詳細作業内容」にそのタスクの作業内容（確かめの結果を含む）を記入する。開発資料に影響が出ることが分かったら、資料本体は直さず『開発資料の更新予定』欄に追記する。確かめは2章「要件3」の要領（一時スクリプトはスクラッチに置き、終わったら消す。`git archive 9f50d3c` を変更前として比べる）。敵の種類の識別子で分岐する if を書かない。数値は表・名前のある定数に置く。`draw` の中で状態を変えない。`ctx` の状態を変える描画は `save`・`restore` で囲む。`js/rules/`（狼の名前のほか）・`battleAnimConfig.js`・`assets/sprites/`・`spriteView.js`・`oz/` は変えない。

*   [x] タスク1: 狼の群れの体・攻撃・名前（群れで並べ、`march` で攻める）
    *   **対象ファイル** :
        *   `./js/rules/config.js` :（更新。`RULES.enemies.wolf.name` だけ）
        *   `./js/anim/enemyShows.js` :（更新）
        *   `./js/view/hordeSkins.js` :（更新）
        *   `./js/view/hordePlaces.js` :（更新）
        *   `./js/view/enemyFigures.js` :（更新）
    *   **作業内容** :
        *   `config.js`: 狼の名前を「狼の群れ」にする（2章 要件1「名前」）。
        *   `enemyShows.js`: `ENEMY_SHOWS.wolf` を `body: 'horde'`・`attacks: { default: 'march' }` にする（2章 要件1「見せ方の表」）。`ATTACK_SHOWS.dashSwift` は残す。
        *   `hordeSkins.js`: 狼の群れの行を足す。表の説明・先頭の責務に狼の群れを足す（JSDoc）。
        *   `hordePlaces.js`: 狼の群れの行（今の行の形。`bands` はタスク3で足す）を足し、表の説明（試遊で決め直す値・初期値は標準と同じ）を直す（JSDoc）。
        *   `enemyFigures.js`: 狼の行を外す。表・先頭の責務の説明に狼が残っていれば直す。
        *   確かめ: 2章 要件3の「狼の群れ」のうち位置・時間割の段（`enemyMarch`・`heavy`・`charge` の段がある）・きっかけと音の名前・名前。ほかの敵（猪の親子を含む11種）の段取りの間の描画の呼び出しと時間割が変更前と同じ。`BoardScene` の `init` → `update` → `draw` が狼の群れで Error なく回る。
*   [x] タスク2: 狼の群れの溜めのターン（群れの全員が1匹ずつ反って膨らむ）
    *   **対象ファイル** :
        *   `./js/anim/enemyShows.js` :（更新）
        *   `./js/anim/troopSwarm.js` :（更新）
        *   `./js/anim/battleDirector.js` :（更新）
    *   **作業内容** :
        *   `enemyShows.js`: 全行に列 `hordeCharge`（狼だけ真）を足し、`hasHordeChargeShow` を足す（2章 要件1「表の列」。型・JSDoc・先頭の責務）。
        *   `troopSwarm.js`: `applyChargePose(kind, charge, chargeK)` を足す（2章 要件1「群れの体の姿勢」。JSDoc・先頭の責務）。
        *   `battleDirector.js`: `HORDE_BODY_KIND`・`this.hordeCharge` を足し、`sampleLooks` で `chargeK` を1回求めて `applyChargePose` と `sampleFigurePose` に使う（2章 要件1「呼ぶ所」。JSDoc）。
        *   確かめ: 2章 要件3の「狼の群れ」のうち溜めのターン（窓の中で群れの体が反り膨らむ・窓の外は呼ばないときと同じ・攻撃の兵と自軍の兵は反らない）。ほかの敵（猪の親子の怒りのターン・巨人・ゴーレム・ドラゴンのための段を含む）の攻防の演出中の見た目の値（兵の `tilt`・`scaleX`・`scaleY`・絵の `pose`）と描画の呼び出しが変更前と同じ。
*   [x] タスク3: 猪の親子の親を縦の中央に置き、うり坊を上下の帯に並べる（位置だけ。描く順はタスク4）
    *   **対象ファイル** :
        *   `./js/view/enemyFigures.js` :（更新）
        *   `./js/view/minionPlaces.js` :（更新）
        *   `./js/view/hordePlaces.js` :（更新）
        *   `./js/view/layout.js` :（更新）
    *   **作業内容** :
        *   `enemyFigures.js`: `ENEMY_FIGURES.boar.lift` を 45 にする（2章 要件2「親の絵」）。
        *   `minionPlaces.js`: `createFigureBands` を足し、`createMinionPlaces` がそれを使う形にする。`isMinionInFront` の JSDoc を広げる（2章 要件2「帯の作り」。型 `FigureBands`・JSDoc・先頭の責務）。
        *   `hordePlaces.js`: 列 `bands`（全行）・`area` の null・`HordePlace.bands`／`front`・`createHordePlaces` の `figureBands` を足し、猪の親子の行を帯にする（2章 要件2「並ぶ場所の表」。型・JSDoc・先頭の責務）。
        *   `layout.js`: `createFigureBands` の import、`standardPlace` の `bands`・`front`、`figureBands` を渡す、`hordeSlots` の帯の並びと `front`（2章 要件2「配置」。型 `BattleLayout`・JSDoc・先頭の責務）。
        *   確かめ: 2章 要件3の「猪の親子」のうち親の矩形・位置（段取りと名簿の i 番目が同じ・帯・数によらない・親の HP が 0 でも同じ）・時間割。スライム・ネクロマンサーの `minionPlaces`・`minionSlots` とほかの群れの敵の `hordeSlots`（x・footY・size）が変更前と同じ。ほかの敵の時間割・描画の呼び出しが変更前と同じ。`BoardScene` の `init` → `update` → `draw` が猪の親子で Error なく回る。
*   [x] タスク4: 下の帯のうり坊を親の絵の手前に描く（段取りの間・攻防の演出の間）
    *   **対象ファイル** :
        *   `./js/view/enemyView.js` :（更新）
        *   `./js/view/troopView.js` :（更新）
        *   `./js/view/battleStageView.js` :（更新）
    *   **作業内容** :
        *   `enemyView.js`: `drawHorde` に引数 `front`、`drawEnemyFigure` の順を「群れ（奥）→ 奥の子 → 絵 → 手前の子 → 群れ（手前）→ シールドマーク」にする（2章 要件2「段取りの間」。JSDoc・先頭の責務）。
        *   `troopView.js`: `drawTroopSwarm` に引数 `hordeFront` と、その範囲の兵を `'minionFront'` の層に入れる決まりを足す（2章 要件2「兵の層」。JSDoc・先頭の責務）。
        *   `battleStageView.js`: `hordeFront` を求めて3つの層に渡し、絵の手前の層を `hasMinionPlace || hordeFront !== null` のときだけ描く（2章 要件2「戦闘の段の順」。JSDoc・先頭の責務）。
        *   確かめ: 2章 要件3の「猪の親子」のうち描く順（攻防の演出中の層・段取りの間の順・親の HP が 0 のとき）。猪の親子のほかの敵の段取りの間・攻防の演出中の描画の呼び出し（記録する ctx）が変更前と同じ。`BoardScene` の `init` → `update` → `draw` が猪の親子で Error なく回り、`save`・`restore` の数がそろう。
*   [x] タスク5: 通しの確かめ（コードは変えない。結果を本 RES に書く）
    *   **対象ファイル** :
        *   （確かめのコードは変えない。確かめの結果を本 RES に書く）
    *   **作業内容** :
        *   2章 要件3の確かめを、作業ツリーの最新のコードですべて通しで行い、結果を書く（ほかの敵・狼の群れ・猪の親子・起動とプレイ・変えないファイルに差分がないこと・識別子の分岐がないこと）。猪の親子の帯の矩形・親の絵の矩形・`front`、狼の群れの溜めの段の頂点での群れの体の `tilt`・`scaleX`・`scaleY` の値を書き出す。
        *   `js/` に `Math.random`（`playRng.js` を除く）・`requestAnimationFrame`・`addEventListener`・`getContext`・`performance.now`・`Date.now` が増えていないことを検索で確かめる。
        *   追加・変更した関数・型・定数・表の行・列の JSDoc の記載漏れと、変更したファイルの先頭の責務（3行以内）を通しで確かめる。
        *   発注者に依頼するテストプレイの項目（REQ【テストプレイで確かめること】1〜9）を詳細作業内容に書き写す。
*   [x] タスク6: 開発資料の更新（固定タスク）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   『開発資料の更新予定』欄（各タスクで追記したものを含む）を確かめ、`PROJECT_ARCHITECTURE.md` へ反映する。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、このタスクだけは明示的な例外（後続タスクがなく、資料の変更で他タスクの前提が動かないため）。
        *   反映した後、古い記述（絵の敵としての「狼」・`swift`＝狼・「x 565〜685・y 145〜225」・「シールドを張らない狼は `null`」・猪の `lift` 0 の前提など）が古い意味で残っていないことを検索（`狼`・`うり坊`・`area.h`・`lift`）で確かめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 狼の群れの体・攻撃・名前（群れで並べ、`march` で攻める）
*   **作業内容** :
    *   `config.js`: `RULES.enemies.wolf.name` を「狼の群れ」に（1か所のみ）。
    *   `enemyShows.js`: `ENEMY_SHOWS.wolf` を `body: 'horde'`・`attacks: { default: 'march' }` に。`dashSwift` は残した。
    *   `hordeSkins.js`: `wolf` 行（`SPRITE_IDS.wolf`・item null・bake 'wolf'）を足し、先頭の責務に狼の群れを足した。
    *   `hordePlaces.js`: `wolf` 行（size 24・area x580 w110・enemy x455 w45・enemyGuard x525 w35）を足し、表の説明に狼の群れを足した。
    *   `enemyFigures.js`: `wolf` 行を削除（説明に狼の記述は残っていない）。
    *   確かめ: 変更した5ファイルの構文チェックは全て通過。`enemyFigures[...]` を引く箇所は `hasFigure` 等で絵を持つ敵に限られることをコード検索で確認。変更前との比較・`BoardScene` を通す実行確認は、タスク2の中で行った（位置・時間割の段・きっかけと音の名前・名前・`init` → `update` → `draw`。結果はタスク2の詳細作業内容）。

### タスク2: 狼の群れの溜めのターン（群れの全員が1匹ずつ反って膨らむ）
*   **作業内容** :
    *   `enemyShows.js`: `ENEMY_SHOWS` の全12行に列 `hordeCharge` を足した（`wolf` だけ `true`、ほか11行 `false`）。型の JSDoc（表の説明・`showOf` の戻り値）に足し、`hasHordeChargeShow(typeId)` を末尾に足した。先頭の責務（3行以内）に「群れの体のための動き」を足した。
    *   `troopSwarm.js`: `applyChargePose(kind, charge, chargeK)` を足した（`chargeK` が 0 より大きくなければ何もしない。種類が `kind`・`visible` 1・`idle` 1 の兵に `tilt += charge.tilt`、`scaleX/Y = charge.scaleX/Y × (1 + (待機の値 − 1) × (1 − chargeK))`）。先頭の責務に「群れの体へのための姿勢の重ね」を足した。
    *   `battleDirector.js`: 定数 `HORDE_BODY_KIND = 'goblin'`（JSDoc）、`this.hordeCharge = hasHordeChargeShow(before.enemyTypeId)`（JSDoc）、`sampleLooks` で `chargeK` を1回求め、`hordeCharge` のとき `swarm.applyChargePose` を呼び、`sampleFigurePose` の第2引数へ同じ `chargeK` を渡す。
    *   確かめ（スクラッチの一時スクリプト。`oz` の代用＋`oz`・`assets/` だけを解く `module.register` のローダー。リポジトリの外。確かめの後に中身を消した。`assets/` は変更前・後とも作業ツリーのものを読ませた。変更前は `git archive 9f50d3c js` の展開）:
        *   変更した3つの .js の構文チェックは通過。
        *   ほかの敵・全12種（goblins・ogres・wolf・boar・skeletons・slime・giant・mushroom・golem・necromancer・invaders・dragon）× 種 11・23 を、`BoardScene` の `init` → `switchEnemy`（指定の種類へ差し替え）→ 自動の操作（置く・放つ・捨てる）で行動を使い切る → `startBattle` → `update` を回して攻防の演出（`BattleShowScene`）→ 次のターンの段取り、を5回の攻防ずつ、毎フレーム `draw`（呼び出しと設定の代入を順に記録する ctx。全シーン×レイヤー `main`・`debugMode`）で回した。全24通りで Error なし、`save`・`restore` の数は全フレームでそろった。
        *   狼の群れ以外の11種（goblins・ogres・boar・skeletons・slime・giant・mushroom・golem・necromancer・invaders・dragon）は、変更前と作業ツリーで、全フレームの描画の呼び出しの記録（ハッシュ）が22通りすべて一致し、時間割（段の種類と時刻・`impacts`・城と敵の HP の変化）・きっかけの時刻・`knockoutAt` も一致した（猪の親子の怒りのターン・巨人・ゴーレム・ドラゴンのための段を含む）。
        *   ため姿勢の値（狼 × 種 11・23・37・41、各6回の攻防の `update` ごと）: 名簿を共有しない別の `TroopSwarm` を同じ時計で `sample` した値を「重ねないとき」とし、実際の入れ物と全兵・全フレームで `Object.is` 比較した。ための強さが 0 より大きい224フレームで、種類 `goblin`（見えていて待機）の兵だけが `tilt = 重ねないとき + pose.tilt`・`scaleX/Y = pose.scaleX/Y × (1 + (待機 − 1) × (1 − k))` に一致し、窓の外（6041フレーム）と、攻撃の兵（`enemy`）・自軍の兵（`attack`・`defense`・`heal`）は重ねないときとビット単位で一致した。不一致 0。頂点（k = 0.99998）は `tilt` 0.11999708（`chargeLean` 0.12）・`scaleX` 1.0799974・`scaleY` 1.0799993。
        *   猪の親子は、同じ方法で怒りのターン（`rage`）の窓の56フレームを含め、群れの体（`goblin`）・シールドマークの値が重ねないときと一致した（`hordeCharge` が偽なので反らない）。
        *   狼の群れ（タスク1の確かめの分。作業ツリー）: 名前 `RULES.enemies.wolf.name` が「狼の群れ」。`hordeSlots('wolf', 30)` は x 581.07〜676.99・footY 149.8〜319.6（標準の群れの範囲 x 580〜690・y 145〜335 の中）・大きさ 24 で、n = 1〜30 のすべてで先頭 m 個が数によらず同じ。`hordePlaces.wolf` は size 24・area x 580 w 110・enemy x 455 w 45・enemyGuard x 525 w 35。攻防の時間割: ふだんの攻撃は `enemyMarch`（`kind: 'enemy'`・`from: 'offscreen'`）→ `castleHit`／`block`（変更前は `dash` → `strikeCastle`／`strikeBlock` → `dashBack`）、大攻撃のターンは `enemyMarch`・`castleHit` の両方に `heavy: true`。溜めのターンは `charge` の段1つ（900 ms）で、変更前と同じ。`'enemyAttackStart'` のきっかけは `enemyMarch` の始め（時刻 0。変更前は 430）。`playBattleCueSe('enemyAttackStart', 'wolf', …)` は `heavy`・既定・`charge` のどれでも `Sound.playSe('dragonClaw')`。`BoardScene` の `init` → `update` → `draw` は狼の群れで5回の攻防（`charge`・`heavy`・既定の攻撃を含む）を Error なく回った。
        *   狼の群れの変更前との違い（想定どおり）: 名前・段の種類と時刻・きっかけの時刻・描画の呼び出しが変わる（狼は絵から群れの描き方に変わるため）。

### タスク3: 猪の親子の親を縦の中央に置き、うり坊を上下の帯に並べる（位置だけ。描く順はタスク4）
*   **作業内容** :
    *   `enemyFigures.js`: `ENEMY_FIGURES.boar.lift` を 0 → 45。
    *   `minionPlaces.js`: 型 `FigureBands` と `createFigureBands(typeId, { groundY, fieldH, contactTop, contactBottom, rect })` を足して export（帯の式を `createMinionPlaces` から移した。帯の幅・高さが 0 以下なら `typeId` を含む Error。Error の文言は「帯の大きさが 0 以下です: <typeId>」に変わった）。`createMinionPlaces` はそれを呼ぶ形に。`isMinionInFront` の JSDoc の第2引数を広げ、先頭の責務に `createFigureBands` を足した（3行以内）。
    *   `hordePlaces.js`: `HordePlaceDef` に必須の列 `bands`、`area` を `|null` に。全行に `bands` を書き、`boar` は `bands: true, area: null`、ほかは `false`（`size`・`enemy`・`enemyGuard` は変えない）。`HordePlace` に `bands`・`front`、`area` を `|null` に。`createHordePlaces` に引数 `figureBands` を足し、帯の行は `figureBands(typeId)` から `bands`・`front` を受け取る（`area: null`）、帯でない行は `bands: null`・`front: null`、`def.area` が null なら Error。表の説明・先頭の責務を直した。
    *   `layout.js`: `createFigureBands` を import、`standardPlace` に `bands: null`・`front: null`、`createBattleLayout` の中に `figureBands(typeId)`（`enemyFigures` に行がなければ Error）を作って `createHordePlaces` へ渡す、`hordeSlots` の i 番目を `place.bands !== null ? bandSlot : campSlot` にし、要素に `front` を足した。型 `BattleLayout` の `hordePlaces`・`hordeSlots` の説明と、先頭の責務・`createBattleLayout` の説明を直した。
    *   構文チェック: 4ファイルとも通過。`js/view/` の3ファイルに敵の種類の識別子での分岐はない。
    *   確かめ（スクラッチの一時スクリプト＝oz の代用＋`oz`・`assets/` だけを解く `module.register` のローダー。リポジトリの外。確かめの後に消した。変更前は `git archive 9f50d3c js` の展開、`assets/` は両方とも作業ツリー）:
        *   全12種 × 種 11・23 を、`BoardScene` の `init` → 敵を指定の種類へ差し替え → 自動の操作（放つ・置く・捨てる）→ 攻防の演出 → 次のターンの段取り（最大5回の攻防。敵を倒したら終わり）で、毎フレーム `draw`（呼び出しと設定の代入を順に記録する ctx。レイヤー `main`・`debugMode`）を回した。全24通りで Error なし、`save`・`restore` の深さは全フレームで0に戻った。
        *   ほかの敵（ゴブリン・オーガ・骸骨・侵略軍・スライム・巨人・毒キノコ・ゴーレム・ネクロマンサー・ドラゴン。各2通り＝20通り）: 段取りの間の描画の呼び出しの記録・攻防の演出中の描画の呼び出しの記録・時間割（段・名簿・人数の表示・HP の変化・当たり・きっかけ・終わりの時刻）が変更前と一致（`createLayout` の `minionPlaces`・`minionSlots`（スライム・ネクロマンサー、n = 30）・`troopsFor`・`troops`・絵の配置も一致。ゴブリン・オーガ・骸骨・侵略軍の `hordeSlots` の x・footY・size は一致し、`front` はすべて偽）。狼の群れは 9f50d3c と違いが出る（タスク1・2で変えたため。正しい）。
        *   猪の親子の位置: 親の絵の矩形は x 552・y 190・w 136・h 100（変更前は y 235）。帯は上 `{ x 552, y 145, w 136, h 55 }`・下 `{ x 552, y 280, w 136, h 55 }`、`front` は `{ x 552, y 280 }`。`hordeSlots('boar', 30)` は偶数番が y 148.2〜195.5（上の帯）・奇数番が y 283.2〜330.5（下の帯）、x 553.3〜661.3（親の絵の矩形の中）。n = 1〜30 のすべてで先頭 m 個が数によらず同じ。下の帯の番号（奇数番）の `front` が真（n = 30 で15個）、上の帯は偽。攻防の名簿の群れの体（`goblin`）の家の位置（`homeX`・`homeY`）は、全攻防（9回）で `hordeSlots('boar', n)` の先頭 n 個の位置の集合と一致した（段取りの間と同じ関数を引くため）。親の HP が 0 でも、`hordeSlots` は番号と数だけで決まる純粋な関数なので位置は同じ（親の HP が 0 の状態の描画の確かめはタスク4）。
        *   猪の親子の時間割の違い（変更前との比較。種 11・23 の全攻防）: 段（種類と開始・終了の時刻）・きっかけ・`knockoutAt`・終わりの時刻（`endTime`）・当たりの時刻・城と敵の HP の変化・回復の表示・当たりのマーク・人数の表示・兵ごとの出現・自由・傷つく時刻・点数・脚の `start`／`end`・終わり方の種類と `time` は変更前と同じ。違うのは位置と、位置から決まる値だけ: うり坊の家の位置と脚の行き先（`toX`・`toY`）・当たりの記録の位置（`impacts` の x・y）、親の絵の位置から決まる絵の矩形・シールドの置き場所・回復の文字・倒れる動き（`fall`）の y、シールドマークと下へ落ちる兵の終わり方（`end`）の `y`（持ち上げた足元からの落ち）と、跳ねて落ちる終わり方（`fall`）だけの完了時刻 `end.doneAt`（`js/anim/troopMotion.js` の `time + fallDuration(落ち始めの y, fallOutY)`。落ち始めの y で決まる）。城へ帰る・画面外へ出る終わり方（`vanish`）は `doneAt = time` で位置によらず、変わらなかった（タスク5の通しで確認）。（監査の指摘による訂正: 初め「落ちる・帰る距離で決まる」「シールドの落ちは 2026→2078 ms、攻撃の兵の帰りは 4334→4223 ms」と書いたのは実態と合わない。`doneAt` が位置で変わるのは `fall` の兵だけで、帰り（`vanish`）は変わらない。4334→4223 はタスク5の通しでは再現せず、何の兵の値か確定できなかったので、タスク5の通しで確かめた値に置き換える。値はタスク5の詳細作業内容を参照。）見込み（「時刻は変わらない見込み」）のうち、段・当たり・きっかけの時刻は変わらなかったが、`fall` の兵の `end.doneAt`（落ち始めの y が変わるため）と、それを含んで決まる演出の終わりの時刻 `endTime` は、展開によっては変わる（タスク5）。コードで合わせ込んではいない。

### タスク4: 下の帯のうり坊を親の絵の手前に描く（段取りの間・攻防の演出の間）
*   **作業内容** :
    *   `enemyView.js`: `drawHorde` に末尾の引数 `front` を足し、`hordeSlots` の要素の `front` が同じ体だけを足元の y の順に描く（待機の伸び縮み・傷ついた姿の番号 i の対応は今のまま）。`drawEnemyFigure` の段取りの間の順を「群れ（奥）→ 奥の子 → 絵 → 手前の子 → 群れ（手前。`isHordeEnemy` のときだけ。絵の HP が 0 でも描く）→ シールドマーク」にした。JSDoc（`drawHorde`・`drawEnemyFigure`）と先頭の責務を直した。
    *   `troopView.js`: `drawTroopSwarm` に末尾の引数 `hordeFront`（既定 null）を足し、`hordeFront !== null` かつ `sortY < depthY` かつ `OVER_FIGURE_KINDS` でなく `isMinionInFront(hordeFront, sortY[i], x[i])` の兵（種類によらない）を、絵の手前の子と同じ層 `'minionFront'` に入れ、`'back'`・`'front'` からは除いた（`inFront` の式に OR で足した。`hordeFront` が null なら今と同じ）。JSDoc と先頭の責務を直した。
    *   `battleStageView.js`: `hordeFront`（`hordePlaces` にその敵の行があればその `front`、なければ null）を求め、`drawTroopLayer` の末尾の引数として3つの層に渡した。絵の手前の層は `hasMinionPlace || hordeFront !== null` のときだけ描く。JSDoc と先頭の責務を直した。
    *   構文チェック: 3ファイルとも通過。敵の種類の識別子での分岐は増やしていない（`js/view/` の3ファイルに `'boar'`・`'wolf'` などの文字列なし）。
    *   確かめ（スクラッチの一時スクリプト＝`oz` の代用＋`oz`・`assets/` だけを解く `module.register` のローダー。リポジトリの外。確かめの後にフォルダごと消した。変更前は `git archive 9f50d3c js` の展開、`assets/` は両方とも作業ツリー。自動の操作は `game` の `release`・`place`・`discardTop` と `showPlanningResult`、BATTLE! のタップ）:
        *   全12種 × 種 11・23 を、`BoardScene` の `init` → 敵を指定の種類へ差し替え → 自動の操作 → 攻防の演出 → 次のターンの段取り（5回の攻防。敵を倒したら終わり）で、毎フレーム `draw`（呼び出しと設定の代入を順に記録する ctx。レイヤー `main`・`debugMode`、焼き付けは代用）を回した。全24通りで Error なし、`save`・`restore` の深さは全フレームで0に戻った。
        *   ほかの敵（ゴブリン・オーガ・骸骨・侵略軍・スライム・巨人・毒キノコ・ゴーレム・ネクロマンサー・ドラゴン。各2通り＝20通り）: 全フレームの描画の呼び出しの記録（ハッシュ。段取りの間・攻防の演出中を含む）と、攻防の時間割（`director.timeline` 全体の JSON のハッシュ）が 9f50d3c（変更前）と一致し、フレーム数・攻防の数も一致した。狼の群れ・猪の親子は 9f50d3c と違いが出る（狼はタスク1・2、猪はタスク3・4で変えたため。正しい）。
        *   猪の親子の攻防の演出中の層（種 11・23・37 × 通常と「親が倒れた後」＝親の HP 0・子だけを残した状態、各5回の攻防まで。3673 + 2650 フレーム。毎フレーム、名簿 `director.swarm` を `drawTroopSwarm` の各層で記録 ctx に描いて、兵ごとにどの層に入ったかを調べた）: 見えている兵はすべてちょうど1つの層に入った。家が下の帯（`homeY` ≥ 280）で足元が地面の上にいる群れの体（`goblin`）は `'minionFront'`、上の帯の体は `'back'`。帯の手前の範囲（x ≥ 552・足元の y ≥ 280・地面の上）に立つ兵は種類によらず `'minionFront'`（ここに入った兵は群れの体と、当たりに来た自軍の攻撃の兵 `attack` で、攻撃のうり坊 `enemy` は今回の通しでは範囲を通らなかった）、範囲の外の `attack`・`enemy` は `'back'`、`shield` は `'front'`。範囲の中なのに `'minionFront'` でない兵・外なのに入った兵はなかった（違反 0）。
        *   猪の親子の段取りの間の順（種 11 の待機中の1ターンの `draw`。`hordeSlots('boar', n)` の位置と親の絵の `drawSpriteFit` の呼び出しの並びで照合）: 上の帯の体（偶数番）がすべて絵より前（奥）、絵が下の帯の体（奇数番）のすべてより前、下の帯の体がシールドマークのすべてより前に描かれた（n = 22。防御の量 3 でシールドマーク 3 つも確認）。親の HP 0（`parts.parent` 0・子の数 n = 22・4・9・15）でも、絵とシールドマークは描かれず、上の帯・下の帯の体は同じ `hordeSlots` の位置にすべて描かれた。親の HP 5・子 12 でも同じ順。
        *   親が倒れた後の攻防（種 11・23）: Error なし・`save`・`restore` はそろった（攻防 2〜3 回）。

### タスク5: 通しの確かめ（コードは変えない。結果を本 RES に書く）
*   **作業内容** :
    *   コードは1行も変えていない（`git status` は本 RES のほか変更なし）。確かめはすべて作業ツリー＝547a1c8（TASK4 のコミット）の時点のコードで行った。一時スクリプト（`oz` の代用と、`oz`・`assets/` の指定子だけを解く `module.register` のローダー。`assets/sprites/` の `draw` は「どのスプライトか」の目印を ctx へ残すだけに差し替え、変更前・後とも同じ作業ツリーの `assets/` を読ませた。焼き付け `CanvasCache` は目印を残す代用）はスクラッチ（リポジトリの外）に置き、確かめの後に消した。変更前は `git archive 9f50d3c js` をスクラッチへ展開して比べた。ctx は呼び出しと設定の代入を順に記録し（行列も追う）、フレームごとにハッシュにした。
    *   **確かめの回し方（起動とプレイ）**: `BoardScene` の `init`（直後に `switchEnemy` で敵を指定の種類へ差し替え）→ 自動の操作（`game` の `release`・`place`・`discardTop` と `showPlanningResult`、準備終了の合図のタップ）→ `update`（段取り → BATTLE! → `BattleShowScene` の攻防の演出 → 次のターンの段取り）→ 毎フレーム `draw`（全シーンを `main`・`debugMode` の両レイヤー）。敵を倒すか最大6〜8回の攻防で終える。
        *   全12種 × 種 11・23・37・41（48通り）＝175,597 フレーム・237 回の攻防、猪の親子 24 通り（通常・親を最初に倒した状態 `parentDown`・親の HP を 1 にして始めた状態 `parentLow` × 種 11・23・37・41・53・67・71・89）と狼の群れ 16 通り（種 50〜65）の追加＝103,595 フレーム・149 回の攻防、合計 88 通り・279,192 フレーム・386 回の攻防。**Error なし（0 件）、`save`・`restore` の深さは全フレームで 0 に戻り、負にもならなかった（違反 0）**。（`parentDown` は `zeroEnemyParent`、`parentLow` は親の HP を 1 に書き換える確かめ用の操作で、ほかは自然な展開。）
        *   攻防の数: 巨人 24（ための段あり 20 回）・ゴーレム 22（同 1）・ドラゴン 24（同 6）・猪の親子（怒りのターン）2 回を含む。
    *   **ほかの敵**（ゴブリン・オーガ・骸骨・侵略軍・スライム・巨人・毒キノコ・ゴーレム・ネクロマンサー・ドラゴンの10種 × 種 4 ＝ 40 通り、202 回の攻防、150,913 フレーム）: 段取りの間と攻防の演出中を分けた描画の呼び出しのハッシュ（フレーム単位の列も）、フレーム数、攻防の数、攻防ごとの時間割全体（`director.timeline` の JSON ハッシュ＝段・名簿の脚と終わり方・人数の表示値・HP の変化・当たりの記録・敵の体を含む）、段の並び、音のきっかけの時刻、効果音の名前と鳴った時計、`endTime`、`knockoutAt`、当たりの記録、攻防後の HP が、**40 通りすべて変更前と一致**（差 0）。スライム・ネクロマンサーの `minionPlaces`・`minionSlots`（n = 30）、ゴブリン・オーガ・骸骨・侵略軍の `hordeSlots`（n = 1〜30 の x・footY・size）も変更前と一致し、`front` はすべて偽。
    *   **狼の群れ**（名前・位置・時間割の段・きっかけと音の名前・`BoardScene` の `init` → `update` → `draw`・ための姿勢）:
        *   名前: `RULES.enemies.wolf.name` ＝「狼の群れ」。
        *   位置: `hordeSlots('wolf', 30)` は x 581.07〜676.99・footY 149.82〜319.62（標準の群れの範囲 x 580〜690・y 145〜335 の中）・大きさ 24・`front` はすべて偽。n = 1〜30 のすべてで先頭 m 個が数によらず同じ。`hordePlaces.wolf` は size 24・area x 580 w 110（y 145 h 190）・陣地 enemy x 455 w 45・enemyGuard x 525 w 35・`bands`／`front` は null。
        *   時間割の段（狼の群れ 80 回の攻防: 種 11・23・37・41 の 16 回＋種 50〜65 の 64 回。操作を変えて大攻撃・守りの兵が出る展開も含めた）: ふだんの攻撃（48 回）は `enemyMarch`（`kind: 'enemy'`・`from: 'offscreen'`）→ `castleHit`／`block`（→ 守りに当たったあと `castleHit` が続く展開あり）。大攻撃のターン（13 回、予告の `variant: 'heavy'`）は `enemyMarch`・`castleHit`（`block` が入る展開では `enemyMarch`・`block`・`castleHit` の3つ）のすべてに `heavy: true`。溜めのターン（19 回、`variant: 'charge'`）は先頭が `charge` の段（900 ms）の1つだけ。変更前（9f50d3c）は `dash` → `strikeCastle`／`strikeBlock` → `dashBack`、大攻撃は `heavy` 付きの `dash` など。
        *   きっかけと音: `'enemyAttackStart'` のきっかけは、攻撃の攻防 61 回のすべてで `enemyMarch` の始め（時刻 0。変更前は 430 ms）に 1 つだけあり、溜めのターン（19 回）にはない。効果音の名前は攻撃の攻防 61 回のすべてで `dragonClaw`（最初の更新で鳴る＝時計 17 ms）、溜めのターンでは鳴らない。`ENEMY_ATTACK_SE` は変えていない。
        *   `BoardScene` の `init` → `update` → `draw`: 32 通りすべて Error なし・`save`／`restore` 深さ違反 0（溜めのターン・大攻撃・ふだんの攻撃・`block`・回復 `heal` を含む）。
        *   ための姿勢: 溜めのターンの `charge` の段（900 ms）の窓の中、毎フレーム、実際の入れ物（`director.swarm`）を、名簿を共有しない別の `TroopSwarm` を同じ時計で `sample` した値（「重ねないとき」）と全兵で比べた。ための強さ k > 0 のフレームで、群れの体（種類 `goblin`・見えていて待機）は `tilt = 重ねないとき + pose.tilt`・`scaleX/Y = pose.scaleX/Y × (1 + (重ねないとき − 1) × (1 − k))`（誤差 1e-12 以内）、窓の外（k = 0）と、攻撃の兵（`enemy`）・自軍の兵・シールド・炎などほかの種類は重ねないときとビット単位（`Object.is`）で一致した。比べた兵×フレームは全12種×種4の48通りで 2,340,748（不一致 0）。群れの体に重ねたフレームは狼の群れで 26,190 兵フレーム、不一致 0。**頂点（窓の中央、時計 450 ms、k = 1）の群れの体の値: `tilt` 0.12（= `chargeLean` 0.12 × 1）・`scaleX` 1.08・`scaleY` 1.08**（`pose` と同じ値。k = 1 なので待機の伸び縮みは 0 倍で消える。`chargeSwell` 0.08）。重ねないときの値は `tilt` 0・`scaleX` 0.97548・`scaleY` 1.04904。溜めのターン 19 回すべてで同じ頂点。ほかの敵（猪の親子の怒りのターン・巨人・ゴーレム・ドラゴンのための段を含む）は `hordeCharge` が偽なので、全兵・全フレームで重ねないときと一致した。
    *   **猪の親子**:
        *   親の絵の矩形 x 552・y 190・w 136・h 100（縦の中心 240 ＝ 当たる高さ 210〜270 の中心。変更前は y 235）。帯は上 `{ x 552, y 145, w 136, h 55 }`・下 `{ x 552, y 280, w 136, h 55 }`、`front` は `{ x 552, y 280 }`（`contactTop` 210・`contactBottom` 270・`groundY` 335）。
        *   `hordeSlots('boar', n)`（n = 1〜30）: 偶数番が上の帯（y 148.23〜195.55）・奇数番が下の帯（y 283.23〜330.55）・x 553.33〜661.30（親の絵の矩形 552〜688 の中）、`front` は奇数番だけ真（n = 30 で 15 個）。先頭 m 個は数によらず同じ。
        *   段取りと攻防の位置の一致: 攻防の名簿の群れの体（`goblin`）の家の位置を、攻防の時間割から取り出して `hordeSlots('boar', n)` と比べた（96 回の攻防、n = 1・2・4・5・7・9・10・12・13・16・22、1,680 個）。体の集合が一致し、名簿の番号 j の体は `hordeSlots` の n−1−j 番目に置かれていた（`placeTroops` は番号の大きい方が前）。帯の振り分け（偶数番が上・奇数番が下・x が絵の矩形の中）の違反 0。
        *   段取りの間の描く順（`drawEnemyFigure` を n = 1〜30 × 親の HP 15・5・0 × 待機の伸び縮みなし・あり、計 180 通りで記録して照合）: 上の帯の体がすべて絵より前（奥）、絵が下の帯の体のすべてより前、下の帯の体がシールドマークのすべてより前に描かれ、各帯の中は足元の y の順。体の位置は `hordeSlots` と一致。親の HP が 0 のときは絵・シールドマークが描かれず、上下の帯の体は同じ `hordeSlots` の位置にすべて描かれた。違反 0。
        *   攻防の演出中の層（104 回の攻防を、2 フレームに 1 回、見えている兵 1 体ずつだけを残した名簿を `drawTroopSwarm` の `'back'`・`'minionFront'`・`'front'` に描いて、どの層に入ったか調べた。期待は 2章 要件2「兵の層」の決まり）: 見えている兵はちょうど 1 つの層に入り、**違反 0**。下の帯のうり坊（`goblin`・家の y ≥ 280）で地面の上にいる間は `'minionFront'`、上の帯のうり坊は `'back'`、シールドは `'front'`。帯の手前の範囲（x ≥ 552・足元の y ≥ 280）に立った自軍の攻撃の兵 `attack` は `'minionFront'`（上の帯のうり坊を狙う兵が通る場合を含む）、範囲の外の `attack`・うり坊の攻撃の兵 `enemy` は `'back'`。うり坊の攻撃の兵 `enemy` が範囲を通る場面は、この通しでは出なかった（目視で）。
        *   親が倒れた後の攻防（通しで確かめた）: 親の HP が 0・子が残る状態で始まった攻防が 36 回（自然な展開 11・`parentDown` 21・`parentLow` 4）、攻防の中で親が先に倒れて子が残った攻防が 8 回（守るターン `guard`＝親から当たる）。例: 種 23 の通常 3 回目（守るターンで親 8 → 0・子 22 → 16）→ 次の攻撃のターン（親 0・子 16）→ 子が 0。Error なし・深さ違反 0・層の違反 0・時間割の段・きっかけ・HP の変化は変更前と一致。
        *   時間割（変更前との比較。104 回の攻防）: 段の並び・開始と終了の時刻・きっかけ・`knockoutAt`・当たりの時刻・攻防後の HP（城・敵・親と子）・攻防の数・効果音の名前は変更前と一致。違う所は位置と、位置から決まる値だけ（時間割全体の JSON を変更前と作業ツリーで比べ、違う項目を全部数えた）: `roster.units[]` の `x`・`y`・`homeX`・`homeY`・`end.x`・`end.y`・`end.doneAt`、脚の `toX`・`toY`、当たりの記録 `impacts` の x・y、敵の体 `body.figure.rect.y`・`shieldArea.y`・`healText.y`・`body.fall`（`homeY`・`y`・`end.y`・`end.doneAt`）、2 回の攻防の `endTime`（下）。
        *   **`end.doneAt` の正しい説明（監査の指摘への訂正）**: `doneAt` が位置で変わるのは跳ねて落ちる終わり方（`fall`）のときだけで、`time + fallDuration(落ち始めの y, fallOutY)`（`js/anim/troopMotion.js`）。城へ帰る・画面外へ出る終わり方（`vanish`）は `doneAt = time` で距離によらない。確かめでも、`vanish` の兵 221 体は変更前後で `doneAt` が全部一致、`fall` の兵（落ち始めの y が変わったもの）だけが変わった。落ち始めの y が小さい（高い）ほど落ちる時間が長い。値の例（種 11 の通常の攻防）: シールドの落ち（落ち始めの y 295.98 → 250.98。持ち上げた親の足元）は 1987.7 → 2039.6 ms（132 体で +50.4〜+53.5 ms）、攻撃の兵 `attack` の落ち（落ち始めの y は狙ううり坊の家の y。例 172.05 → 195.55）は 4955.3 → 4934.7 ms、うり坊 `goblin` の落ち（例 y 182.33 → 290.91）は 4472.7 → 4361.5 ms（`attack`・`goblin` の落ちは合わせて −160.1〜+55.1 ms の範囲、各 616 体）。親の絵の倒れる動き `body.fall.end`（y 335 → 290）は 20 回の攻防ですべて +45.54 ms。前の記述の「攻撃の兵の帰り 4334 → 4223 ms」は、この通しでは同じ値の組が再現せず（操作の列が違う）、何の兵の値か確定できなかったので、上の通しの値に置き換えた（`vanish` の兵ではない）。
        *   **終わりの時刻（`endTime`）への影響**: `endTime` は `fall` の `doneAt` の最大（と親の絵の倒れる動き）を含むので、展開によって動く。104 回の攻防のうち **2 回**で動いた: 種 37 `parentLow` の 3 回目の攻防（親を倒す攻防。親の絵の倒れる動きが最後）5591.55 → 5637.10 ms（+45.54 ms。`win` の効果音の鳴る時計も 5593 → 5643 ms に連動）、種 67 `parentLow` の 2 回目の攻防（最後に落ちる兵が、攻撃の兵からシールドに替わった）2203.12 → 2208.19 ms（+5.07 ms）。ほかの 102 回は一致（最後に落ちる兵・親の絵の倒れる動きより別の時刻が長い）。数十 ms 以内で、演出の結果・段・きっかけは変わらない。コードで合わせ込んでいない。
    *   **変えないファイル・検索**: 変更前（9f50d3c）との差分のあるファイルは、`js/anim/battleDirector.js`・`enemyShows.js`・`troopSwarm.js`、`js/rules/config.js`、`js/view/battleStageView.js`・`enemyFigures.js`・`enemyView.js`・`hordePlaces.js`・`hordeSkins.js`・`layout.js`・`minionPlaces.js`・`troopView.js` の12だけ。`js/rules/` の差分は `config.js` の `name: '狼'` → `'狼の群れ'` の1行だけ。`battleAnimConfig.js`・`chargeShow.js`・`enemyIdle.js`・`battleFx.js`・`enemyBody.js`・`assets/`（`sprites/` を含む）・`js/view/spriteView.js`・`js/scenes/soundCues.js`（`ENEMY_ATTACK_SE`）・`enemyPortrait.js`・`intentView.js`・`campSlots.js`・`oz/` は差分なし。差分の追加行に、敵の種類の識別子（`'wolf'`・`'boar'` など）による分岐（`typeId ===` など）はなく、識別子は表の行（`hordeSkins.js` の `wolf` 行・`hordePlaces.js` の行・`enemyShows.js` の表）だけ。`js/` に `Math.random`（`playRng.js` を除く）・`requestAnimationFrame`・`addEventListener`・`getContext`・`performance.now`・`Date.now` はなく、増えてもいない（差分の追加行にもない）。変更した12の .js の構文チェック（`node --input-type=module --check`）は全て通過。
    *   **JSDoc・責務**: 変更した12ファイルの先頭の責務はすべて3行以内（`config.js` は元から1行）。追加・変更した関数・型・定数・表の行・列（`hasHordeChargeShow`・列 `hordeCharge`・`applyChargePose`・`HORDE_BODY_KIND`・`this.hordeCharge`・`createFigureBands`・型 `FigureBands`・`HordePlaceDef.bands`・`HordePlace.bands`／`front`・`createHordePlaces` の `figureBands`・`hordeSlots` の `front`・`drawHorde` の `front`・`drawTroopSwarm` の `hordeFront`・`drawTroopLayer` など）の JSDoc があり、新しく足した宣言で JSDoc の抜けはなかった。古い説明の検索（`狼`・`area.h`・`565`）では、絵の敵として狼を挙げる記述は `js/` に残っていない（残る `狼` は狼の群れの説明だけ。`area.h` は `hordePlaces.js` の「あれば高さを削る」任意の説明と処理として残るが、今の表に `area.h` を持つ行はない）。
    *   **発注者に依頼するテストプレイの項目**（REQ【テストプレイで確かめること】1〜9。そのまま書き写し）:
        1. 狼の群れの名前が「狼の群れ」と出る（3択の次の敵の板・結果の画面など）。
        2. 狼の群れは、HP の数だけ小さな狼が、ゴブリンと同じ場所に並ぶ。剣が当たると1匹ずつ減り、残りの狼は動かない。大きな1体の狼の絵は出ない。
        3. 狼の群れの攻撃は、画面右の外から攻撃の量の数の小さな狼が湧き出て城へ突進する。大攻撃（7〜9）も同じ見せ方で、大きな一撃の揺れ・止めが付く。攻撃の始まりの音が鳴る。
        4. 狼の群れの溜めのターンは、並んでいる狼の全員が、1匹ずつ後ろへ反って膨らみ、元に戻る。
        5. 狼の群れの予告の札が、ほかの群れの敵と同じ位置に出て、中身（攻撃の量・溜める・大攻撃の目立たせ）は今と同じ。
        6. 猪の親子の親が縦の中央に立ち、うり坊が親の上と下に分かれて並ぶ。下のうり坊は親の手前、上のうり坊は親の奥に見える。
        7. 剣がうり坊に当たって減っても、残りのうり坊は動かない。攻防が終わって次のターンの段取りに移るとき、うり坊の位置が飛ばない。親が倒れた後も、うり坊は同じ位置に並ぶ。
        8. うり坊の攻撃（画面右から湧き出て突進）、親の突進・大突進、守るターンの親のシールドの印、怒りを溜めるターン（親だけが反る）が、持ち上げた親の位置で今と同じ流れに見える。
        9. ほかの敵（ゴブリン・オーガ・骸骨・侵略軍・スライム・ネクロマンサー・巨人・ドラゴンなど）の並び・攻防の演出・ための動きが今と同じ。
    *   確かめられていないこと（目視に回す）: 絵そのものの見え方（確かめでは `draw` の呼び出しの順・位置・層だけを見た。スプライトの `draw` は目印だけにした）、小さな狼（大きさ 24・高さ約 17）の反りの見えやすさ、うり坊の攻撃の兵 `enemy` が帯の手前の範囲を通るときの見え方（この通しでは通らなかった）、予告の札の位置（`intentView.js` は変えていない）、結果の画面・3択の次の敵の板の狼の群れの描き方（`enemyPortrait.js`。通しでは `draw` していない）。

### タスク6: 開発資料の更新（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` だけを更新した（コードは変えていない。58 行の差分）。『開発資料の更新予定』欄の項目を反映:
        *   1章: 絵の敵の並びから狼を外し群れの敵に狼の群れを足した（スプライトの決まり・戦闘の段の `lift`（スライム 70・猪の親 45）・群れの矩形と `HORDE_PLACES`（狼の群れの行・猪のうり坊は親の絵の上下の帯 `bands`・`createFigureBands`）・描く順（群れ（奥）→ 奥の子 → 絵 → 手前の子 → 群れ（手前）→ シールドマーク）・絵の手前の層に帯で並ぶ群れの手前の兵・予告の札（背の低い絵の敵は毒キノコ・ブレス・大攻撃（狼の群れ））・`minionPlaces.js` の帯の説明）。
        *   2章: ルールの説明の「狼」を「狼の群れ」に（`buildup`・設定の値・並びの組・防御を持たない敵 など）。攻防の見せ方（猪の親子の親の位置とうり坊の帯・群れの敵に狼の群れ（`march`・防御なし・溜めのターン）・シールドを張らない絵の敵からの狼の削除・打撃の敵・駆け寄り（`swift`＝使う敵がいない）・撃つ瞬間・大きな一撃・ための動きを見せる敵（狼の群れは群れの体が反る）・絵の敵の倒れる動き）。「敵の種類を足すときに書き足す所」に `hordeCharge`・`bands`・`area.h` の今の扱い。
        *   4章の表: `config.js`（狼の群れ）・`enemyShows.js`（狼の行・列 `hordeCharge`・`hasHordeChargeShow`）・`troopSwarm.js`（`applyChargePose`）・`battleDirector.js`（`hordeCharge`）・`battleAnimConfig.js`（`swift` は使う敵がいない）・`chargeShow.js`・`layout.js`（敵の絵の並び・シールドの矩形は張らない行なら `null` だが今の表に該当行はない・`intent.gap`・`hordeSlots` の `front`・`bands`）・`hordePlaces.js`・`minionPlaces.js`（`createFigureBands`・`isMinionInFront` の第2引数）・`enemyFigures.js`（狼の行を外した・`lift` 猪 45）・`hordeSkins.js`（狼の行）・`battleStageView.js`（`hordeFront`）・`enemyView.js`（`drawHorde` の `front`・順）・`troopView.js`（`hordeFront`）・`soundCues.js`（`ENEMY_ATTACK_SE`）。
        *   監査指摘の修正: 4章 `layout.js` の行の「シールドを張らない絵の敵（スライムなど）は `null`」は、`ENEMY_FIGURES` の全7行がシールドの矩形を持つ実態と食い違っていたため、「シールドを張らない絵の行は `null`。今の表に該当する行はない」に直した。
        *   書き方の整え: `hordePlaces.js` の行の「ルール層・anim を import しない」を、コードの先頭の責務どおり「何も import しない」に直した（5章の相違の指摘）。
    *   確かめ（検索）: `狼`（残るのは、スプライト `unit_wolf.js` の説明・左向きの説明・`SPRITE_IDS`・「狼は群れの敵になり行を外した」・狼の行の説明だけ。絵の敵としての狼・`swift`＝狼・「シールドを張らない狼は `null`」・「背の低い絵の敵（狼・スライム）」は直した）。`area.h`（`hordePlaces.js` の任意の列としての説明だけが残り、「今の表に持つ行はない」と添えた）、`565`（残りなし）、`lift`（猪の親 45 と説明を直した。「ふつうは 0」は表の既定の説明として正しいので残した）。`うり坊`（親の絵の奥・x 565〜685 の記述は残りなし）。
* テストプレイ（実装統括が完了処理で記録）: 発注者のテストプレイで OK（2026-11-30）。開発資料への反映はタスク6で済み、漏れなし。

## 5. 懸念事項・要確認ポイント
* **使われなくなった見せ方**: 攻撃の見せ方 `ATTACK_SHOWS.dashSwift` と駆け寄りの見せ方 `DASH_STYLES.swift`（`battleAnimConfig.js`）は、狼の群れが `march` になったので使う敵がいなくなった。REQ の指示どおり消さずに残す（`battleAnimConfig.js` の値も変えない）。
* **帯の手前の範囲に立つ兵の層（猪の親子だけ）**: 下の帯のうり坊のほか、そのうり坊に当たりに来た自軍の攻撃の兵と、攻撃のうり坊（`enemy`）が画面右の外から陣地へ跳ぶ途中で帯の手前の範囲（x 552 以上・y 280 以上）を通るときも、親の絵の手前に描かれる（今は親の絵の奥）。足元の y の順を崩さないための決まり（2章 要件2「自軍の兵との重なり」）だが、攻撃のうり坊の見え方が変わる所なので、テストプレイで見てほしい（うり坊の突進の動き・時刻は変わらない）。
* **持ち上げた親より下にいる兵**: 親の足元は y 290 になるが、兵を奥と手前に分ける境目は今のまま `groundY`（335）。帯の手前の範囲の外で足元が y 290〜335 にいる兵（親が突進・大突進で防御の兵の前へ駆け寄ったときの防御の兵など）は、今と同じく親の絵の奥に描かれる（スライムの `lift` 70 と同じ作り）。気になるようなら別の REQ で扱う。
* **上の帯と親の絵の上端の重なり**: 上の帯の足元は y 145〜200、親の絵の上端は y 190 なので、足元が y 190〜200 のうり坊は体の下の方が親の絵に少し隠れる（REQ の「絵に重なる所は隠れてよい」の範囲）。
* **狼の群れの大きさ・見え方**: 狼のスプライトは横長（絵の範囲 305×213）なので、長い方の辺 24 の狼は高さ約 17。ための反り（`chargeLean` 0.12 rad・膨らみ 0.08）も小さな体では目立ちにくいかもしれない。大きさ（`HORDE_PLACES.wolf.size`）と並ぶ場所は試遊で決め直す値として表に持つ。
* **大きな一撃の `march`**: 大きな一撃（`heavy`）を `march` で見せる敵は今回が初めて。ヒットストップ・揺れは `heavy` の付いた `block`／`castleHit` の当たりに付き、撃つ瞬間の光（`fireFlashMs`）は最初の `heavy` の段（`enemyMarch`）の始め＝狼が画面右の外から湧き出る時刻に出る（今の打撃では打撃の段の始め）。テストプレイで見え方を見てほしい。
* **攻撃の始まりの音の時刻**: `dragonClaw` は敵の攻撃の最初の段の始めで鳴るので、狼の群れでは `enemyMarch` の始め（狼が湧き出る時刻）に鳴る（REQ の「鳴る時刻は見せ方に合わせて変わってよい」の範囲）。
* **時間割の違いの見込み（猪の親子）**: 群れの体（うり坊）は `placeTroops` の渡した順が前からの並びなので、家の位置が変わっても当たる順・組・遅れの番号は変わらず、脚の長さは時間で決まる（距離によらない）ので、時刻は変わらない見込み。違う時刻が出たら、どこがどう違うかをタスク3の詳細作業内容とここに書く（コードで合わせ込まない）。
* **『参照する責務』と実コードの相違**: 資料（4章 `layout.js`）は「背の低い絵の敵（狼・スライム）は `intent.gap` を持ち」とあるが、今のコードではスライムは `gap: null`（持ち上げた絵）、`gap` を持つのは狼と毒キノコ（`ENEMY_FIGURES`）。狼の行を外すと `gap` を持つのは毒キノコだけになる（タスク6で資料を直す）。資料の `hordePlaces.js` の行は「ルール層・anim を import しない」とあるが、コードの先頭の責務は「何も import しない」（今回も何も import しない形を保つ）。
* **タスク2の確かめの範囲**: 確かめの通しは種 11・23（ため姿勢の値は 11・23・37・41）の各5〜6回の攻防。猪の親子で「下の帯」「親の HP 0」の確かめは今のタスクの範囲外（タスク3・4）。ため姿勢は、待機の伸び縮み（`breathScale`）の値に依らず式どおりに重なることを `Object.is` で確かめた。群れの体の見た目（反り・膨らみの大きさ）は小さな体（大きさ 24）なので、目視はテストプレイで。
* **タスク3で判断に迷った点・目視**: (1) `createFigureBands` の Error の文言を「帯の大きさが 0 以下です: <typeId>」に変えた（子の待つ場所も共用のため。条件・投げる時機は同じ）。(2) 猪の親子の時間割で、段・当たり・きっかけ・終わりの時刻は変わらなかったが、跳ねて落ちる終わり方（`fall`）の兵の完了時刻 `end.doneAt`（落ち始めの y で決まる。帰る・画面外へ出る `vanish` は `doneAt = time` で変わらない）は変わった（詳細はタスク3・タスク5の詳細作業内容。監査の指摘で「落ちる・帰る距離で決まる」から訂正）。「見込み」の記述は「`fall` の `end.doneAt` と、それを含んで決まる `endTime` を除く」に読み替えること。(3) この時点では下の帯のうり坊も親の絵の奥に描かれる（タスク4で手前になる）ので、タスク3だけの画面ではうり坊が親の絵に隠れて見える。目視はタスク4の後に。(4) 確かめの自動の操作は、敵を倒した時点で終わらせているため、猪の親子の「親が倒れた後」の攻防は通していない（タスク4・5）。
* **タスク4で判断に迷った点・目視**: (1) 絵の手前の層の判定は、帯の手前の範囲の兵を種類によらず入れる（RES どおり）。通しの確かめでは、攻撃のうり坊（`enemy`）がその範囲を通る場面は出なかった。突進・大突進のときの見え方は目視で。(2) 「親が倒れた後」の確かめは、親の HP を 0 にした状態（`parts.parent` を 0、`hp` を子の数に）で攻防を回したもので、ルール層の通常の流れで親を先に倒す経路は通していない（猪の親子は通常は子が先に倒れるが、怒りのターンなど親だけが残る経路と、親が先に倒れる経路はルールの当たる順 `guard` のとき）。(3) 段取りの間の `drawHorde` は2回呼ぶので、`splitPoints`・`hordeSlots` を2回引く（帯でない群れの敵では2回目は `front` 真の体がなく何も描かない）。
* **開発資料の更新予定（タスク2で判明した追加）**: `enemyShows.js` に引く関数 `hasHordeChargeShow`・列 `hordeCharge` が入った（既に『開発資料の更新予定』の4章の表の項目に書いてあるとおり。追加の影響なし）。
* **タスク5で判断に迷った点・目視**: (1) 通しの確かめは、`draw` の呼び出しの記録（スプライトの `draw` は目印だけ）・位置・層・時間割で行った。絵の見え方（狼の群れの小ささ・反りの見えやすさ、下のうり坊が親の手前に見えるか）は目視で。(2) 「親が倒れた後」は、自然な展開（守るターンで親から当たって親が先に倒れ、子が残る）で 11 回、親を最初に倒した状態（`zeroEnemyParent`）で 21 回、親の HP を 1 にして始めた状態で 4 回（後ろ2つは確かめ用の操作）を通し、層・位置・時間割に問題はなかった。(3) `endTime`（演出の終わりの時刻）は、猪の親子では展開によって数 ms〜数十 ms 動く（104 回中 2 回: +45.54 ms＝親の絵が倒れる動きが最後になる攻防、+5.07 ms＝最後に落ちる兵がシールドになった攻防）。原因は親の足元を持ち上げたことで、落ちる兵・倒れる絵の落ち始めの y が小さくなる（高くなる）こと（`fall` の `doneAt` ＝ `time + fallDuration(落ち始めの y, fallOutY)`）。`vanish`（帰る・画面外）の兵の `doneAt` は変わらない。コードで合わせ込んでいない。(4) 監査の指摘（タスク3の記述の訂正）は、タスク3の詳細作業内容の最後の項目と、上の「タスク3で判断に迷った点」(2) を直した。タスク3の「4334→4223 ms」は、確かめの操作の列が違って再現せず、何の兵の値か確定できなかったので、タスク5の通しの値（`fall` の兵だけ変わる）に置き換えた。(5) うり坊の攻撃の兵（`enemy`）が帯の手前の範囲を通る場面は、この通し（猪の親子 104 回の攻防）では出なかった。層の決まり自体は、同じ範囲を通った自軍の攻撃の兵 `attack` で確かめた（種類によらない決まり）。
* **タスク6で判断に迷った点**: (1) 資料は長い1行の文が多いため、行全体を書き直さず、古い記述のある文だけを置き換えた（文面の位置は同じ）。(2) 2章・4章のルールの説明の「狼」は、更新予定のとおり名前の「狼の群れ」に機械的に直した（「今の設定の狼の群れは溜めの長さが 1」など。意味は変わらない）。(3) 5章の相違（`hordePlaces.js` の「ルール層・anim を import しない」）は、コードの責務の「何も import しない」に合わせて資料を直した。
