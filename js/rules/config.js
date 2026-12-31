/**
 * 責務: ルールの調整値 `RULES` を組み立てて凍結して持つ設定ファイル（ルール層）。遊びの釣り合いの値（札と盤面・放つ計算・城・精鋭・激昂・点の数のような1つずつの数、敵・敵のせりふ・排出テーブル・ACT・ステージ・強化・3択の表・英雄・もらえる英雄・ジョーカー）は、どれもマスターの表（`js/master/`）から読む（1つずつの数は定数の表から `masterRows.js` で、残りは `js/rules/build*.js` の組み立てで）。マスターを import するのはこのファイルだけ。
 * ここに残すのは、ゲームの形を決める識別子の並びと対応（スート・ゲージ・スートとゲージの対応・当たる順の既定・残すゲージ・金貨のゲージ）と、★ごとの並び方の決まりの名前（`starOrders` の `order`）だけ。
 */
/**
 * 足すときに書き足す所（敵の種類）:
 * 敵の種類はマスターの表に1行ずつ足す（敵の種類の識別子で分岐する if は書かない。`RULES.enemies` は表から組み立てる）。
 * - ルール層:
 *   - 敵の基本データの表 `js/master/enemies.js` に1行（`id`・`name`・`star`・`boss`・`max_hp`・`unit_points`・`behavior`・`motion`。列の意味と行の並びの意味は表の先頭を参照）と、スキルデータの表 `js/master/enemySkills.js` に要る値の行（1行＝値1つ。値の名前と、行動の決まりごとに要る値は `js/rules/buildEnemies.js` の `SKILL_VALUES`・`BEHAVIOR_NEEDS`。同じファイルの「足すときに書き足す所（敵の値の名前）」を参照）。道中の敵（ボスでない敵）は、さらに排出テーブルの中身の表の行（下の「★の種類」の段）。
 *   - 防御を持つ敵のときは、スキルデータの表に `defense_chance`・`defense_min`・`defense_max` の3行を書く（どの敵が持つかは `EnemySpec` の `defense` を参照）。
 *   - 1体が複数のポイントを受け持つ群れの敵のときは、基本データの表の `unit_points` の列に値を書く（値と HP・攻撃・防御の幅の書き方は `EnemySpec` の `unitPoints` を参照）。
 *   - 行動の決まりが新しいとき・行動の形が新しいときは、`js/rules/enemyBehaviors.js` の先頭の「足すときに書き足す所（行動の決まりの種類）」を参照。
 *   - 行動の決まりが新しいときは、さらに次の表に書き足す（既にある行動の決まりで敵を足すときは書き足さない）:
 *     - `js/rules/buildEnemies.js` の `BEHAVIOR_NEEDS` に1行（行動の決まりの種類 → 要る値のまとまり）。新しい値の名前は `SKILL_VALUES` に1行（同じファイルの「足すときに書き足す所（敵の値の名前）」を参照）。
 *     - `js/rules/debugIntents.js` の `INTENT_TABLE` に1行（`behavior.type` で引く）。
 *     - `js/rules/debugRuleItems.js` の組み立てに項目（`BEHAVIOR_ITEMS` は `behavior.type` で引く）。必要なときは `js/rules/debugRules.js` の `VALIDATORS`・`js/scenes/debugRuleSliders.js` の `RULE_SLIDERS`・`js/view/debugText.js` の項目名・時期。
 *     - `js/view/debugText.js` の `INTENT_CHOICE_TEXT` に新しい行動の識別子ごとに1行（キーは行動の識別子）。
 *   - 新しい行動の中の種類（`variant`）を使うときは、`js/looks/intentLooks.js` の `actions` に1行（予告の札の絵）と `js/view/battleText.js` の `VARIANT_LABELS` に1行（量の代わりの文字を札に出すなら `BADGE_LABELS` にも）。共通の中の種類の文字（表示名・添え書き・予告の札の文字）を敵ごとに変えるときは `js/view/battleText.js` の `ENEMY_VARIANT_TEXTS` に書く。予告の出す側の分け方を変えるときは `js/view/intentParts.js`。罠で防げるかの指定を `js/rules/trapGuard.js` の `TRAP_STOPS.strike` に1行（書き忘れは起動で Error）。
 *   - 行動の `kind` が新しいときは、`js/rules/battle.js`（`kind` ごとの出来事・攻撃の量の分岐）と、`js/rules/suspendData.js` の `INTENT_KINDS`・型の番号（`js/rules/saveVersion.js` の `SAVE_VERSION`）の `ZZ`。画面側は `js/looks/intentLooks.js` の `actions`（`kind` で引く行）・`js/view/battleText.js` の `ACTION_LABELS`（量を出さない `kind` なら `AMOUNTLESS_KINDS` にも）、出す側の分け方を変えるときは `js/view/intentParts.js`。
 *   - 新しい敵の仕組みの数え・量・形の確かめは、`js/rules/enemy〈仕組みの名前〉.js` の1ファイルに置き、先頭の責務定義に「数えと量を求めるのはここだけ」と書く。2つ以上の仕組みが使う式は、`bodyDamage.js` のように別のファイルに分け、同じ印を書く。開発資料（`PROJECT_ARCHITECTURE.md`）には名前を足さない。
 *   - ターンをまたいで持つ新しい敵の状態・予告への付け足し・攻防への新しい入力（行動の属性＝予告の行動ごとに決まる値（`kind`・`amount`・`defense`・`strikeOrder`・`evade` のようなもの）は `js/rules/enemyBattle.js` の `resolveEnemyBattle` の `enemyAction` と `js/rules/battle.js` の `BattleInput.enemyAction` に足し、敵の状態・設定から作る仕組みごとの入力は後ろの `BATTLE_INPUTS` に1行）（当たる順に盾以外を持つ行動を子・亡者を持つ敵に使うときは、`battle.js` の子の分・亡者の数え（盾の受け止めだけで数える）を見直す）・攻防の後の敵の状態のときは、`js/rules/combatants.js` の `createEnemy`（初期値）・`js/rules/enemyTurn.js` の `TURN_ADVANCES`（ターンの始まりに進める状態。行は `{ key, advance }`）・`INTENT_ADDITIONS`（予告への付け足し。行は `{ add }`）・`js/rules/enemyBattle.js` の `BATTLE_INPUTS`（攻防の計算への入力。行は `{ key, input }`）・`AFTER_BATTLE`（攻防の後の敵の状態。行は `{ key, after }`。行動の決まりの状態を攻防の結果で変えるときは、決まりに `afterBattle` を書く）・`js/rules/enemyCamp.js` の `RELEASE_ADJUSTS`（陣地の兵（ゲージ・精鋭）へ及ぼす放つ結果の補正。行は `{ key, adjust }`）・`TURN_START_TROOPS`（ターンの頭に陣地へ戻す兵。行は `{ key, back }`）に1行ずつ（と仕組みのモジュール・`battle.js`・`suspendData.js` の確かめ）。`Game.js` は `Object.assign` で返った項目をそのまま `enemy` に入れるので、書き足さない。
 * - 魅了（小）（攻防の頭に陣地の兵を奪う仕組み）を持つ敵を足すとき（上の各行に加えて）:
 *   - 設定は行動の決まりの `beguile`（確率・人数・奪うゲージの順 `order`。今は `lure` だけが読む）で、スキルデータの表の `beguile_chance`・`beguile_count_min`／`beguile_count_max`・`beguile_order`（1ゲージ1行）の行に書く。攻防・中断データ・演出は書き足さない（型の番号の `ZZ` は上げない）。
 *   - `lure` 以外の行動の決まりに付けるときは、その決まりの `planNext` で `rollBeguile`・`beguiledAction` を呼び、`js/rules/debugIntents.js` の `INTENT_TABLE`・`js/rules/debugRuleItems.js` の `BEHAVIOR_ITEMS`（`beguileItems`）にも足す（設定だけ足しても何も起きない）。
 * - 敵に戦闘中のせりふを言わせるとき（任意。敵の種類を足さなくても足せる）: 敵のせりふの表 `js/master/enemyLines.js` に1行（列の意味と手順は表の先頭。組み立てと起動の確かめは `js/rules/buildEnemyLines.js`、きっかけと言う決まりは `js/rules/enemyLines.js`）。
 * - ★の種類:
 *   - 道中の敵を足すときは、敵の基本データの表の `star` にその★を書き、出す ACT の排出テーブルの中身（`js/master/enemyPoolMembers.js`。1行＝テーブルの中の敵1体）に1行ずつ足す（顔ぶれはテーブルごとに違ってよい）。足すと顔ぶれが変わり、前の中断データの先の並びと食い違うので、型の番号（`js/rules/saveVersion.js` の `SAVE_VERSION`）の `ZZ` を上げる。中断データの形が変わらなくても（このコメントで「`ZZ` は上げない」と書いた仕組みの敵でも）、道中に出すなら上げる。足した後に `node tools/listStages.mjs --check` で並びの決まりを確かめる。
 *   - 最初に出る敵を変えるときは、定数の表（`js/master/constants.js`）の `star_order_first_star_{★}` の行の `value` を変える（敵の基本データの表の `id`。ゲームで最初のその★のステージの ACT の顔ぶれにいなければ、その ACT の顔ぶれから選ばれる。Error にならない。敵の設定のどこにもない識別子だけは、ステージを引いたときに Error）。
 *   - ★の種類（★4 など）を足すときは、`js/rules/config.js` の `starOrders` にその★の1行（項目は `StarOrderSpec` を参照。最初の1体を決めるなら定数の表に `star_order_first_star_{★}` の行も）と、使う排出テーブルの★の抽選の表（`js/master/enemyPoolDraws.js`）にその★の行（項目は `StarDrawSpec` を参照。列の意味は表の先頭）と、そのテーブルの中身の表にその★の敵の行と、`js/view/debugText.js` の `RULE_ITEM_TEXT` に項目名 `riseStar{★}` の1行（DEBUG の上がる量の項目は設定から組み立てる）と、`js/master/constants.js` の定数の表に `score_strong_star_{★}` の1行と、`js/rules/config.js` の `scoreItems.strong.byStar` の組み立てにその★の1つ（表にない★の点は `ScoreItemsSpec` の `strong` を参照）。どの★の敵もいない設定は起動の時点で Error。
 * - ボスを足すとき:
 *   - 敵の基本データの表に `boss` が真・`star` が空の1行と、スキルデータの表のその敵の行（★の抽選・袋には入らない。排出テーブルの中身の表に入れると起動で Error）と、ステージの表（`js/master/stages.js`）のボスの行の `boss_enemy_id` にその識別子。
 *   - 絵・見え方・音はほかの敵と同じ行（スプライト・`ENEMY_LOOKS`・`ENEMY_ATTACK_SE`）。強敵の点は定数の表の `score_strong_boss`（`scoreItems.strong.boss`）。行動の決まりを差し替えるときは、基本データの表の `behavior` の列とスキルデータの表の行だけ（新しい行動の決まりなら上のルール層の行に従う）。
 * - 次の形態を持つ敵を足すとき（倒すと同じ盤面のまま別の敵に変身する。上の各行に加えて。例は `demonLord` の行（スキルデータの表）。決まりは `js/rules/enemyForm.js`）:
 *   - スキルデータの表に `next_form` の行（値は次の形態の敵の識別子。知らない敵・自分自身・輪は起動で Error）を書く。
 *   - 次の形態の敵は、敵の基本データの表・スキルデータの表・見え方・敵情報などをほかの敵と同じ手順で足す。ステージの表・排出テーブルには書かない（強敵の点は定数の表のボスの値なので、ボスとして足す）。
 *   - 城の最大 HP を減らす攻撃を持つ敵には持たせない（持たせるときは `js/rules/battle.js` を直す。`enemyForm.js` の `nextFormOf` を参照）。
 * - 絵:
 *   - 絵の敵・群れの敵とも、`js/view/spriteView.js` の `SPRITE_IDS` と `SPRITE_TABLE`（ユニットの絵の行は範囲を持たず `sprite` と `unit: true` だけ）と `assets/sprites/` のスプライトが要る（`js/view/spriteView.js` の先頭の「足すときに書き足す所（スプライト）」を参照）。
 * - 見え方:
 *   - `js/looks/enemies/` に敵の種類のファイルを1つ（形は `js/looks/enemyLooks.js` の `EnemyLook`）と、`js/looks/enemyLooks.js` の `ENEMY_LOOKS` に1行。`figure`・`horde`・`minion`・`siege`・`show`・`intent` を全部書き、持たない項目は `null`（`intent` は必須）。
 *   - `intent` は予告の札の並び（`{ main: [...], sub: [...] }`。`main` は1段目（メイン予告。攻撃と防御の札）、`sub` はサブ行動予告エリアに並べる札。形は `js/looks/enemyLooks.js` の `IntentLook`、読み方は `js/view/intentCards.js` の `intentCardsOf`）。子を持たない敵は `{ main: [['attack', 'defense']], sub: [['mark'], ['siege']] }`、子・亡者を持つ敵は `{ main: [['attack', 'minions'], ['defense']], sub: [['mark'], ['siege']] }`（例は `js/looks/enemies/goblins.js`・`slime.js`）。
 *   - 振りかぶり（`cycle`）の敵は、`sub` の先頭に `['upcoming']` を書く（札のすぐ左に数え下ろしが付く。例は `js/looks/enemies/giant.js`）。デス詠唱（`chant`）の敵も予告に `upcoming` を持つが、部分 `chant` を使い、`upcoming` は書かない（書くとデスの量の札が二重に出る）。
 *   - `show` は必須（`body`・`attacks`（`js/anim/enemyShows.js` の `ATTACK_SHOWS` の名前）・`heavy`・`charge`・`hordeCharge`・`dents`・`pace`・`dash`（駆け寄る見せ方（`js/anim/enemyShows.js` の `ATTACK_SHOWS` で `dashes` が真の見せ方。今は `dash`・`swoop`）を使う敵だけ値、ほかは `null`）・`flight`（飛ぶ見せ方を使う敵だけ値、ほかは `null`））。
 *   - 絵の敵は `figure`（項目は `js/looks/enemyLooks.js` の `FigureLook`。体の枠の `width`・`height` と、体の下端の基準の線からのずれ `bottomDy`（書き忘れると表示が崩れる）と、`shieldMax`・`shieldCount` も書く。溜める敵でなければ `shieldMax`・`shieldCount` は `null`）、群れの敵は `horde`（`skin` と `place`。標準の大きさと範囲なら `place: null`。`place.bands` が真なら親の絵の上下の帯に並べ `area: null`）。
 * - 音:
 *   - `js/scenes/soundCues.js` の `ENEMY_ATTACK_SE` に1行（任意）。
 *   - 戦闘の曲を敵ごとに変えるときは、`js/audio/soundConfig.js` の `BGM_FILES` に曲の1行と `ENEMY_BATTLE_BGM` にその敵の1行（`normal`・`enraged`）（任意。表にない敵は `BATTLE_BGM`）。
 *   - `js/audio/soundConfig.js` の `ENEMY_HIT_RATE` に1行（任意。当たりの音の高さ。表になければ 1）。
 * - 敵情報（プレイ中のメニューの「敵情報」タブ）:
 *   - `js/view/enemyInfoText.js` の `ENEMY_GUIDES` に1行（必須。キーは敵の基本データの表（`js/master/enemies.js`）の `id` と一致させる。行動の説明の行で、設定の数値は書かない）。強さの行・絵は設定と見え方から決まるので書き足さない。
 * - 親と子を持つ敵（猪の親子のように、1体の敵が親の絵と子の群れを持つ敵）を足すとき（上の各行に加えて。親子かどうかは設定の `brood` があるか、状態では `enemy.parts` が `null` かで決まる）:
 *   - スキルデータの表に `brood_child_percent` と `brood_hit_order_default`（剣の当たる順。1要素1行。予告の `kind` が `guard` のときだけ違うなら `brood_hit_order_guard` の行も）の行を書く（意味は `EnemyBroodSpec` を参照）。並びの組を既存の敵と同じにするなら、基本データの表の `motion` の列に書く（意味は `EnemySpec` の `motion` を参照）。
 *   - 見え方は `show.body: 'brood'`（守りは絵の上のシールド）か `'retinue'`（守りは盾の兵が陣地に並び、絵に当たる剣は絵の前の縁で止まる）、親は `figure`、子は `horde`（`place.area.h` は任意。帯の横の範囲を体の枠と別に決めるときは `place.bandSpan`）。
 *   - 親と子の HP から `enemySituationOf(parts)`（`js/rules/enemyParts.js`）が決める局面（`together`＝子がいる間・`enraged`＝怒り（親だけ）・`young`＝子だけ）を局面ごとの行動の決め方に使うときは、`js/rules/behaviors/brood.js` の `planNext(behavior, state, random, unit, situation)` で同じファイルの局面ごとの表（`BROOD_PLANS`）を引く（局面は `enemyTurn.js` の `planEnemyTurn` が渡す）。`js/rules/debugIntents.js` の `ids(behavior, situation)` で局面ごとの選択肢を返す（枠の数は `debugControls.js` が局面ごとの最大で数える）。局面の数・識別子を変えるときは `ENEMY_SITUATIONS`。
 *   - 体の準備・当たりは `js/anim/enemyBody.js` の `BODY_SETUPS`・`BODY_HITS` の `brood` の行（`retinue` は同じ表の `retinue` の行）（子の当たりは群れ、親の当たりは絵）で、攻防の出来事 `enemyDamage.parts` の順に当たる先（`part`）ごとの段 `enemyHit` にする（`js/anim/battleSteps.js`）。演出は量を計算し直さない。
 *   - 画面が敵の HP を読むときは `js/view/bodyHp.js` の `hordeHpOf`（子）・`figureHpOf`（親）を使う（親子でない敵は `hp`）。地図の画面のアイコン・結果の画面・メニューの敵情報タブの敵の絵（`js/view/enemyPortrait.js`）は、見え方の `figure` と `horde` の両方があれば（親子の敵に限らず、軍勢を持つ敵（皇帝）も）同じ並びで、`figure` の絵の手前に群れの体を数体描く。
 *   - `brood` の設定は行動の決まり `brood` 以外にも付けられる（例 `goblinKing` の `reign`）。局面で行動を変えない決まりなら怒りの局面・金色の怒りマークは出ない（`BehaviorImpl` の `readsSituation`）。
 *   - 中断データ: 親と子を持つ敵は `parts` を保存する（`js/rules/suspendData.js`。形の確かめは `isEnemyPartsShape`）。`brood` を足す・外すだけでは型の番号の `ZZ` は上げない。
 * - 次のターンに持ち越す攻撃のユニット（子。スライムの子スライムのように）を持つ敵を足すとき（上の各行に加えて。子を持つかは設定の `split` があるか（`js/rules/enemySplit.js` の `hasMinions`。亡者の敵は `raise`）で決まる）:
 *   - スキルデータの表に `split_percent` の行を書く（意味は `EnemySplitSpec` を参照）。子を足す行動の決まりは要らない（ふつうの攻撃の行動に上乗せされる。例は `slime` の行（スキルデータの表））。
 *   - DEBUG の項目（分裂の割合。`js/rules/debugRuleItems.js` の `splitItems`）・子の数のボタン・攻防・中断データは設定から組み立てるので書き足さない。
 *   - 子の名前は `js/view/battleText.js` の `MINION_LABELS` に1行（始まりの文字の「+子スライム 8」）。
 *   - 見え方は `figure` と `minion`（`intent` は子を持つ敵の並び。子の絵と大きさ。待つ場所は体の枠と当たる高さから決まる上下の帯で、余白は `js/looks/battleStageLooks.js` の `minion.bandMargin`）。`horde` は `null`（書くと群れの敵として描かれる）。
 *   - 子のスプライトは `js/view/spriteView.js` の `SPRITE_IDS`・`SPRITE_TABLE` と `assets/sprites/`（手順は `js/view/spriteView.js` の先頭の「足すときに書き足す所（スプライト）」を参照）。
 *   - 中断データ: 子の数 `minions` の形の確かめは `enemySplit.js` の `isEnemyMinionsShape`。子を持つ敵を足すだけでは型の番号の `ZZ` は上げない。
 * - 敵の攻撃で死んだ盾の兵を次のターンの攻撃に足す敵（ネクロマンサーの亡者）を足すとき（子を持つ敵の手順と同じく、持つかは設定の `raise: true` があるか（`hasMinions`）で決まる。剣の兵は亡者にならず、剣の数え・演出はほかの敵と同じ。子を持つ敵との違いは次のとおり）:
 *   - スキルデータの表に、`split_percent` ではなく `raise` の行（値は `true`）を書く（子の割合は要らない。亡者の意味は `EnemySpec` の `raise`、数え方は `js/rules/enemyRaise.js` を参照）。子を足す行動の決まりは要らない（例は `necromancer` の行（スキルデータの表）。`defense` は上のルール層の行のとおり）。
 *   - DEBUG の子の数のボタン（「子・亡者 +5」「子・亡者を 0 にする」）・攻防・中断データは設定から決まる（`hasMinions`）ので書き足さない。DEBUG の項目（分裂の割合）は `split` を持つ敵だけで、亡者の敵にはない。
 *   - 亡者の名前は `js/view/battleText.js` の `MINION_LABELS` に1行（始まりの文字の「+亡者 8」）。
 *   - 見え方は子と同じく `figure`・`minion`（`horde` は `null`。`intent` は子を持つ敵の並び）。
 *   - 亡者のスプライトは `js/view/spriteView.js` の `SPRITE_IDS`・`SPRITE_TABLE` と `assets/sprites/`（手順は `js/view/spriteView.js` の先頭の「足すときに書き足す所（スプライト）」を参照）。
 *   - 死んだ盾の兵が亡者に変わる見せ方（`js/anim/raiseShow.js`）は、盾の段の出来事 `block` の `raised`・`raisedByMinions` があれば自動で働くので、敵ごとの行は要らない。子スライムの「敵の足元から生まれる」見せ方（生まれ出る位置 `hatch`）は使わない。
 *   - 中断データ: 亡者の数も子の数 `minions` に入るので、亡者の敵を足すだけでは型の番号の `ZZ` は上げない（形の確かめは `isEnemyMinionsShape` が `hasMinions` で行う）。
 * - ターンをまたいで防御を溜める敵（ゴーレムのように）を足すとき（上の各行に加えて。ふつうの敵（防御は予告の `defense` だけで、攻防の後に余りは消える）との違いは、攻防の後に余った防御を溜めとして次のターンへ持ち越すことだけ。持ち越すかは設定の `carryDefense: true`（`js/rules/enemyStock.js` の `carriesDefense`）で決まる）:
 *   - スキルデータの表に `carry_defense` の行（値は `true`）を書く（意味は `EnemySpec` の `carryDefense` を参照）。溜めを攻撃に移す行動（体当たり）は、行動を作る関数（`js/rules/enemyActions.js`）が `spendStock: true` を付ける（`tackleAction` の要領）。
 *   - 溜めを予告に付ける所は `js/rules/enemyTurn.js` の `INTENT_ADDITIONS` の1行目（`stockedIntent`）、攻防の後の溜めを `enemy.defenseStock` に入れる所は `js/rules/enemyBattle.js` の `AFTER_BATTLE` の `defenseStock` の行（`stockAfterBattle`）で、どちらも `Game.js` には書き足さない。攻防・中断データ・DEBUG の溜めのボタンは設定から決まる（`carriesDefense`）ので書き足さない。
 *   - 行動の決まりが新しいときは、`js/rules/enemyBehaviors.js` の先頭の「足すときに書き足す所（行動の決まりの種類）」に従う（防御は行動が持つ量と溜めから決まるので、`defense` は書かない）。
 *   - 見え方は `figure.shieldMax`（印の上限）・`figure.shieldCount`（数字の位置）に値を書く。`show` に体当たりの駆け寄り（`attacks` の `dash` と `show.dash` の値）・大きな一撃 `heavy`・ための動き `charge` を書く。
 *   - 音は体当たりだけ鳴らす例がある（`js/scenes/soundCues.js` の `ENEMY_ATTACK_SE.golem`）。
 *   - 中断データ: 敵の `defenseStock`・予告の `stock`・`spendStock` の形の確かめは `enemyStock.js` の `isEnemyStockShape`。持ち越す敵を足すだけでは型の番号の `ZZ` は上げない。
 * - 攻城兵器（敵の HP と別の HP を持つもの）を持つ敵を足すとき（上の各行に加えて。ふつうの敵との違いは、剣の当たる順が「敵の防御 → 兵器 → 本体」になることと、兵器が攻防の最後（修理の後）に撃つ（ふつうの「敵の攻撃が先」の例外）ことだけ。持つかは設定の `siege`（`js/rules/enemySiege.js` の `hasSiege`）で決まる）:
 *   - スキルデータの表に `siege_hp`・`siege_power`・`siege_first_turn`・`siege_interval`・`siege_fuse` の行（後ろの3つは幅なので `_min`・`_max` の2行ずつ。意味は `EnemySiegeSpec` を参照）を書く。行動の決まりは要らない（どの行動の決まりの敵にも付けられる。例は `imperials` の行（スキルデータの表））。
 *   - 攻防・中断データ・DEBUG の項目とボタンは設定から決まる（`hasSiege`）ので、`battle.js`・`Game.js`・`suspendData.js` は書き足さない（兵器の行は `enemyTurn.js` の `TURN_ADVANCES`・`enemyBattle.js` の `BATTLE_INPUTS`／`AFTER_BATTLE` の `siege` の行にあり、設定から決まる）。DEBUG のルールの値の項目（兵器の項目）は `debugRuleItems.js` の `siegeItems` が設定から組み立てる。
 *   - 兵器の絵が新しいときは、`js/view/spriteView.js` の `SPRITE_IDS`・`SPRITE_TABLE` と `assets/sprites/`（手順は `js/view/spriteView.js` の先頭の「足すときに書き足す所（スプライト）」を参照）。
 *   - 見え方は `siege`（絵・中心 x・高さ・当たる位置・石の出る位置。`null` なのに兵器を持つ敵を描くと Error）。群れの敵なら `horde.place` で兵器の場所を空けるように群れの範囲と陣地を決める。`show` はふつうの敵と同じ（兵器の撃つ段は `js/anim/enemyShows.js` の `SIEGE_SHOW` で全敵共通）。
 *   - 音: `js/scenes/soundCues.js` の `BATTLE_CUE_SE`（`siegeHit`・`siegeFire`）は全敵共通で、敵ごとの行は要らない。
 *   - 中断データ: 兵器の状態 `siege` の形の確かめは `enemySiege.js` の `isSiegeShape`。兵器を持つ敵を足すだけでは型の番号の `ZZ` は上げない。
 * - 毎ターン駆けつけて溜まる軍勢（敵の HP と別の兵）を盾にする敵を足すとき（上の各行に加えて。例は `emperor` の行（スキルデータの表）。ふつうの敵との違いは、剣の当たる順が「敵の防御 → 軍勢 → 兵器 → 本体」になることと、駆けつける軍勢が毎ターン溜まることだけ。持つかは設定の `legion`（`js/rules/enemyLegion.js` の `hasLegion`）があるかで決まる）:
 *   - スキルデータの表に `legion_arrive`（幅。`_min`・`_max` の2行）・`legion_cap_percent`・`legion_line_percent` の行（意味は `EnemyLegionSpec` を参照）を書く。行動の決まり `muster`（ふつうの攻撃・総攻撃の構え・総攻撃。`js/rules/behaviors/muster.js`）の値は `attack`・`rally_chance`・`rally_percent` の行（`attack`・`rally_percent` は幅）。軍勢を持つ敵の行動の決まりは `planNext` の7番目の引数 `legion`（駆けつけた後の `LegionView`）を読める。防御（`defense`）・`brood` は持たない。
 *   - 軍勢の数え（駆けつける数・上限と線・攻めてくる人数・剣が軍勢に当たる量・攻防の後の人数）は `js/rules/enemyLegion.js` だけ。攻防（`js/rules/enemyBattle.js` の `BATTLE_INPUTS`／`AFTER_BATTLE` の行 `legion`。当たる順「敵の防御 → 軍勢 → 兵器 → 本体」は `js/rules/battle.js`）・ターンの始まり（`js/rules/enemyTurn.js` の `TURN_PREPARES`）・`js/rules/Game.js`（`legionView`）・中断データ（今の形にあるので、使う敵を足すだけでは型の番号の `ZZ` を上げない。形の確かめは `js/rules/enemyLegion.js` の `isLegionShape` で、`js/rules/suspendData.js` の `FIELDS.enemy.check` から呼ばれる）・DEBUG の軍勢のボタンと項目（設定から決まる）は書き足さない。
 *   - 見え方は `figure`（皇帝の絵。`legionCount` に「軍勢 N」の位置）と `horde`（`skin`＝軍勢の兵の絵・`attackSkin`＝剣の兵の絵・`place.bands: true`）、`show.body: 'legion'`・`show.attacks.onslaught: 'sortie'`・`show.heavy`・`show.charge`（総攻撃・構え）。予告の札の `intent.main` に部分 `rally`（構えの人数）。
 *   - 総攻撃の見せ方・軍勢に当たる段・軍勢の数字の演出は `js/anim/legionShow.js`・`js/anim/legionArrival.js`・`js/view/legionCountView.js` が全敵共通で受け持つので、敵ごとの行は要らない。音は `js/scenes/soundCues.js` の `ENEMY_ATTACK_SE`（任意）。
 * - 穴掘り（敵の HP と別に数え、剣を先に受け、生き残りが次のターンに城を直接攻撃するもの）を持つ敵を足すとき（上の各行に加えて。例は `goblinKing` の行（スキルデータの表）。ふつうの敵との違いは、剣の当たる順が「敵の防御 → 穴掘り → 取り巻き → 本体」になることと、倒しきれなかった穴掘りが次のターンの戦闘の始まりに盾をすり抜けて城を攻撃することだけ。持つかは設定の `behavior.burrow`（`js/rules/enemyBurrow.js` の `hasBurrow`）があるかで決まる）:
 *   - スキルデータの表に `burrow_chance`・`burrow_count_min`／`burrow_count_max`・`burrow_power` の4行（`burrow_count` は幅なので `_min`・`_max` の2行。意味は `EnemyBurrowSpec` を参照）を書く。値は `js/rules/buildEnemies.js` の `SKILL_VALUES` が `behavior.burrow` に組み立てる。
 *   - 持てる行動の決まりは、`js/rules/buildEnemies.js` の `BEHAVIOR_NEEDS` の任意の組に `behavior.burrow` を持つものだけ（今は `reign` だけ）。その決まりは、穴を掘る行動（`js/rules/enemyActions.js` の `digAction`。印 `dig: true`）を出し、掘った次のターンは掘らない状態（`{ dug }`）を持つこと（`js/rules/behaviors/reign.js` の要領。穴掘りの数の抽選は決まりの外の `enemyTurn.js` の `TURN_ADVANCES` の行 `burrow` で行う）。
 *   - ルール層の呼び合わせ（`js/rules/enemyTurn.js` の `TURN_ADVANCES`・`js/rules/enemyBattle.js` の `BATTLE_INPUTS`／`AFTER_BATTLE` の行 `burrow`）・中断データ・攻防の計算・演出は書き足さない（設定から決まる。足すだけでは型の番号の `ZZ` は上げない）。
 *   - 見え方は `burrow`（`js/looks/enemyLooks.js` の `BurrowLook`。穴掘りの絵・穴の絵・大きさ・待つ範囲 `wait`・城の前の穴の範囲 `raid`）と、予告の札の `intent.sub` に `['burrow']`（書かない・`burrow` を書き忘れると穴掘りも札も出ない。Error にはならない）。絵は `js/view/spriteView.js` の `SPRITE_IDS`・`SPRITE_TABLE` と `assets/sprites/`。
 *   - DEBUG の予告の識別子は `dig`（`js/rules/debugIntents.js` の `INTENT_TABLE` の `reign` の行が `behavior.burrow` があるときだけ選択肢に出す）。予告の札の絵・文字は `js/looks/intentLooks.js` の `actions.dig`・`js/view/battleText.js` の `VARIANT_LABELS.dig`。
 * - デス詠唱（ときどき準備のターンに入り、準備のターンに本体へ十分なダメージを通せば中断してスタン、通せなければデス）を持つ敵を足すとき（上の各行に加えて。例は `elderLich` の行（スキルデータの表）。持つかは設定の `behavior.chant`（`js/rules/enemyChant.js` の `hasDeathChant`）があるかで決まる）:
 *   - スキルデータの表に `chant_chance`・`chant_rest_turns`・`chant_break_percent`・`chant_death_percent` の4行（意味は `EnemyChantSpec` を参照）と、ふだんの攻撃・防御の行を書く。持てる行動の決まりは `chant`（`js/rules/behaviors/chant.js`。今は `behavior.chant` を持てる決まりはこれだけ）。
 *   - 中断の線を予告に付ける所（`js/rules/enemyTurn.js` の `INTENT_ADDITIONS` の5行目）と、中断したかを決まりの状態に入れる所（`js/rules/enemyBattle.js` の `AFTER_BATTLE` の行 `behaviorState` → `behaviorStateAfterBattle` → 決まりの `afterBattle`）は書き足さない。`js/rules/Game.js`・`js/rules/battle.js` も書き足さない。
 *   - 中断データ: 予告の中断の線などの形の確かめは `enemyChant.js` の `isIntentChantShape`。持つ敵を足すだけでは型の番号の `ZZ` は上げない。
 *   - 見え方は `intent.main` に部分 `chant`（準備のターンの「デス N」と「中断まで N」）と `omen`（デスのターンの「デス」）を書く（例は `js/looks/enemies/elderLich.js`）。「中断まで」の減りと「中断！」は `js/anim/chantShow.js`・`js/view/chantView.js` が全敵共通で受け持つので、敵ごとの行は要らない。
 *   - DEBUG の予告の識別子は `normal`・`chant`・`stun`・`death`（`js/rules/debugIntents.js` の `INTENT_TABLE` の `chant` の行。デスのターンの攻防は下の「全員の即死と寝返り」の段）。
 * - 全員の即死と寝返り（デスの行動の攻防で、場の兵が全員即死して子に寝返り、デスの量と亡者が兵を越えて城に来る。英雄の守りがあれば起きない）を持つ敵を足すとき（上の各行に加えて。例は `elderLich` の行（スキルデータの表））:
 *   - 持つかは行動の印 `death: true`（`js/rules/enemyActions.js` の `deathAction`。デスを出す行動の決まりは今は `chant` だけ。上のデス詠唱の段）で決まり、敵の種類の識別子では分けない。
 *   - 寝返った兵は子の数に入るので、亡者 `raise: true` が要る（`js/rules/buildEnemies.js` の `BEHAVIOR_NEEDS` の `chant` の行が `raise` を要る。亡者を持たない敵に `chant` を付けると起動で Error になる）。
 *   - 次は書き足さない（全敵共通）: 即死する人数・攻防の入力・予告の形の確かめ（`js/rules/enemyDeath.js` の `deathTroopsOf`・`deathBattleInput`・`isIntentDeathShape`）、攻防（`js/rules/battle.js`、`js/rules/enemyBattle.js` の `enemyAction.death` と行 `death`）、中断データ、演出（`js/anim/deathShow.js`・段 `death`）、音（`js/scenes/soundCues.js` の `BATTLE_CUE_SE.death`）。
 *   - 新しい値・DEBUG の項目はない。足すだけでは型の番号の `ZZ` は上げない。
 * - 復讐の剣（本体に通ったダメージを溜め、決まったターンに加算も激昂もかけずにそのまま返す）を持つ敵を足すとき（上の各行に加えて。例は `blackKnight` の行（スキルデータの表）。持つかは設定の `behavior.revenge`（`js/rules/enemyRevenge.js` の `hasRevenge`）があるかで決まる）:
 *   - スキルデータの表に `revenge_chance`・`revenge_chance_rise`・`revenge_wait_turns`・`revenge_last_turn` の4行（意味は `EnemyRevengeSpec` を参照）と、ふだんの攻撃の行を書く。持てる行動の決まりは `avenge`（`js/rules/behaviors/avenge.js`。今は `behavior.revenge` を持てる決まりはこれだけ）。
 *   - 溜まった量と残りのターンは決まりの状態が持ち、攻防の後の更新は決まりの `afterBattle` なので、`js/rules/enemyTurn.js`・`js/rules/enemyBattle.js`・`js/rules/Game.js`・`js/rules/battle.js` は書き足さない。
 *   - 城の最大 HP が減るのは行動の印 `deepWound: true`（`js/rules/enemyActions.js` の `revengeAction` が付ける）で決まり、攻防・中断データ・演出は全敵共通なので書き足さない。例外として、穴掘りも持つ敵を足すときは `js/anim/burrowShow.js` の `endure` の段に出来事の `maxHpBack` を写す（写さないと、穴掘りの直接攻撃で城が倒れずに残った演出の間、赤い部分が縮まない）。
 *   - 中断データ: 予告の `revenge` などの形の確かめは `enemyRevenge.js` の `isIntentRevengeShape`。持つ敵を足すだけでは型の番号の `ZZ` は上げない。
 *   - 見え方は `intent.sub` の先頭に部分 `revenge`（例は `js/looks/enemies/blackKnight.js`）。溜まった量が増える演出は `js/anim/revengeShow.js` が全敵共通で受け持つので、敵ごとの行は要らない。
 *   - DEBUG の予告の識別子は `slash`・`revenge`（`js/rules/debugIntents.js` の `INTENT_TABLE` の `avenge` の行）。
 * - メテオ（数ターンごとにチャージに入り、終わるとメテオを落とす。チャージの間に本体に通したダメージの分だけ弱くなり、0 なら不発で次のターンはスタン）を持つ敵を足すとき（上の各行に加えて。例は `demonLord` の行（スキルデータの表）。持つかは設定の `behavior.meteor`（`js/rules/enemyMeteor.js` の `hasMeteor`）があるかで決まる）:
 *   - スキルデータの表に `meteor_calm_turns_min`／`_max`・`meteor_gather_turns_min`／`_max`・`meteor_per_turn` の行（意味は `EnemyMeteorSpec` を参照）と、ふだんの攻撃・防御の行を書く。持てる行動の決まりは `starfall`（`js/rules/behaviors/starfall.js`。今は `behavior.meteor` を持てる決まりはこれだけ）。
 *   - 量と残りのターンは決まりの状態が持ち、攻防の後の更新は決まりの `afterBattle` なので、`js/rules/enemyTurn.js`・`js/rules/enemyBattle.js`・`js/rules/Game.js`・`js/rules/battle.js` は書き足さない。
 *   - メテオは行動の印 `flatAmount: true`（`js/rules/enemyActions.js` の `meteorAction`）を持つふつうの攻撃で、盾などの受け止めは全敵共通。
 *   - 中断データ: 予告の `meteor` などの形の確かめは `enemyMeteor.js` の `isIntentMeteorShape`。持つ敵を足すだけでは型の番号の `ZZ` は上げない。
 *   - 見え方は `intent.sub` の先頭に部分 `meteor`、メテオの攻撃を大きな一撃にするなら `show.heavy` に `meteor`（例は `js/looks/enemies/demonLord.js`）。チャージの量が減る演出と「不発！」は `js/anim/meteorPowerShow.js`、岩の見せ方は `js/anim/meteorFallShow.js`・`js/view/meteorView.js` が全敵共通で受け持つので、敵ごとの行は要らない。音は `js/scenes/soundCues.js` の `ENEMY_ATTACK_SE`（任意）。
 *   - DEBUG の予告の識別子は `calm`・`gather`・`meteor`・`stun`（`js/rules/debugIntents.js` の `INTENT_TABLE` の `starfall` の行）。
 * - 行動の積み上げ（プレイヤーの行動を数え、数だけ光の弾が敵の周りを回る）を持つ敵を足すとき（上の各行に加えて。例は `demonLord` の行（スキルデータの表））:
 *   - スキルデータの表に `study_max` の行（種類ごとの数の上限）を書く。
 *   - 持つかは設定の `study`（`EnemySpec` の `study`）があるかで決まる。
 *   - 弾が出るのは絵を持つ敵（見え方の `figure`）だけ。
 *   - せりふ（敵のせりふの表の `count_up` の行）は任意。
 *   - 持つ敵を足すだけでは型の番号の `ZZ` は上げない。
 * - 敵の攻撃が当たる順（城より前に受け止める自軍のゲージの並び）・空振りを持つ行動を足すとき（例は `griffon` の行（スキルデータの表）。行動の決まりが新しいときは上のルール層の行に従う）:
 *   - 当たる順は行動の形の `strikeOrder`（行動を作る関数が設定から写す。`js/rules/enemyActions.js` の `swoopAction` の要領）。持たない行動は `RULES.strikeOrder` の並びで当たる。空振り（このターンは自軍の剣が当たらない）は行動の形の `evade: true`（`takeoffAction` の要領）。
 *   - 攻防の計算（`js/rules/battle.js`）・入力（`js/rules/enemyBattle.js`）・中断データ（`js/rules/suspendData.js`）は書き足さない（使う行動を足すだけでは型の番号の `ZZ` は上げない）。並び [盾] 以外で子・亡者を持つ敵に使うときの見直しは、上のルール層の「攻防への新しい入力」の行の括弧書きを参照。
 *   - 予告の札は見え方の `intent.main` に部分 `strikeOrder` を書く（始まりの文字の当たる順・空振りの文字は予告の項目から自動で付く）。
 *   - 演出は、盾以外の受け止めは段 `strikeIntercept`（打撃）、空振りの行動のターンは飛び去る・舞い戻る（見え方の `show.flight` が要る）、急降下は見せ方 `swoop`（`show.dash` と `show.flight`）。
 * - 陣地の兵を石にする（ターンをまたいで陣地に残る兵を持つ）敵を足すとき（上の各行に加えて。例は `basilisk` の行（スキルデータの表）。持つかは設定の `petrify` があるかで決まる）:
 *   - スキルデータの表に `petrify_stone_turns`・`petrify_crack_gauge` の行（意味は `EnemyPetrifySpec` を参照）を書く。石化の行動は行動の形の `petrify: true`（`js/rules/enemyActions.js` の `gazeAction` の要領）。
 *   - 石像の計算（`js/rules/enemyStone.js`）・攻防（`js/rules/battle.js`・`js/rules/enemyBattle.js` の行 `stone`）・陣地の兵の呼び合わせ（`js/rules/enemyCamp.js` の行 `stone`）・`js/rules/Game.js`・演出（`js/anim/stoneShow.js`）は書き足さない（表の行 `stone` は全敵共通）。
 *   - 音: `js/scenes/soundCues.js` の `BATTLE_CUE_SE.petrify` は全敵共通で、敵ごとの行は要らない。
 *   - 中断データ: 石像の状態 `stone` の形の確かめは `enemyStone.js` の `isStoneShape`。石化を持つ敵を足すだけでは型の番号の `ZZ` は上げない。
 *   - 予告の札は見え方の `intent.sub` に部分 `vanish`（石像の消える数）、添え文字は `omen` と `js/view/battleText.js` の `OMEN_LABELS`・`VARIANT_NOTES`。視線の前のための動きは、見え方の `show.charge` に中の種類を書く。
 * - 攻撃が城に通ると次のターンの行動回数を減らす敵を足すとき（上の各行に加えて。例は `thieves` の行（スキルデータの表）。持つかは設定の `theft` があるかで決まる）:
 *   - スキルデータの表に `theft_damage_per`・`theft_max` の2行（意味は `EnemyTheftSpec` を参照）を書く。片方だけ書くと起動で Error になる。2行とも書き忘れると、盗まない敵になる（起動で Error にならない）。
 *   - 予告の札は見え方の `intent.main` に部分 `theft`。
 *   - 減る量の計算（`js/rules/enemyTheft.js`）・攻防（`js/rules/enemyBattle.js` の `AFTER_BATTLE` の行 `stolenActions`）・ターンの始まり（`js/rules/Game.js` の `advancePhase`）・演出・中断データ・DEBUG は設定から決まるので書き足さない。
 *   - 足すだけでは型の番号の `ZZ` は上げない（道中に出すなら上の「★の種類」の段に従う）。
 * - 持ち場に火を残す敵を足すとき（上の各行に加えて。例は `darkDragon` の行（スキルデータの表）。持つかは設定の `embers` があるかで決まる）:
 *   - スキルデータの表に `embers_count`・`embers_max` の2行（意味は `EnemyEmbersSpec` を参照）を書く。片方だけ書くと起動で Error になる。2行とも書き忘れると、火を残さない敵になる（起動で Error にならない）。
 *   - 火が付くのはブレス（中の種類 `breath`）の攻防の後なので、`breath` の行動（値 `behavior.breath`）が要る。石化（`petrify`）とは一緒に持てない（どちらも起動で Error になる）。
 *   - 火の計算（`js/rules/enemyEmbers.js`）・攻防（`js/rules/enemyBattle.js`）・陣地の兵の呼び合わせ（`js/rules/enemyCamp.js`）・`js/rules/Game.js`・演出・中断データ・DEBUG は設定から決まるので書き足さない。
 *   - 足すだけでは型の番号の `ZZ` は上げない（道中に出すなら上の「★の種類」の段に従う）。
 * - 変身の時に、前の形態の弾の数だけ強くなる敵を足すとき（上の各行に加えて。例は `darkDragon` の行（スキルデータの表）。持つかは設定の `learned` があるかで決まる）:
 *   - スキルデータの表に `learned_shield`・`learned_sword`・`learned_potion` の3行（意味は `EnemyLearnedSpec` を参照）を書く。1行でも欠けると起動で Error になる。3行とも書き忘れると、強くならない敵になる（起動で Error にならない）。
 *   - 防御（値 `defense`）と、爪とブレスの行動（値 `behavior.claw`・`behavior.breath`）が要る（無いと起動で Error になる）。
 *   - 前の形態が `study` を持たなければ、受け継ぐ量は全部 0 になる。
 *   - 換算と足す先（`js/rules/enemyLearned.js`）・変身（`js/rules/enemyForm.js`）・予告（`js/rules/enemyTurn.js`）・中断データ・演出・敵情報・DEBUG は設定から決まるので書き足さない。
 *   - 足すだけでは型の番号の `ZZ` は上げない（道中に出すなら上の「★の種類」の段に従う）。
 * - 首ごとに噛む先を持つ（首の数が HP から決まり、敵の HP を戻す）敵を足すとき（上の各行に加えて。例は `hydra` の行（スキルデータの表）。持つかは設定の `heads` があるかで決まる）:
 *   - スキルデータの表に `heads_aim` の行（首ごとの狙いの並び。1首1行。`EnemyHeadsSpec`）を書く。首ごとの量の行動は行動の形の `bites`（`js/rules/enemyActions.js` の `volleyAction` の要領）、全回復の準備は `regenIn`（`regrowAction` の要領）。
 *   - 次は書き足さない（首を持つかは設定の `heads` で決まる）: 首の計算・噛む先・受け止めた量の首ごとへの割り振り・全回復（`js/rules/enemyHeads.js`。ゲージごとの受け止めの量は `js/rules/enemyStrike.js` の `absorbStrike`）、攻防（`js/rules/battle.js`・`js/rules/enemyBattle.js`）、`js/rules/Game.js`（`enemyHeads`・`biteTargets`）、中断データ（今の形にあるので、使う敵を足すだけでは型の番号の `ZZ` を上げない）、演出（`js/anim/headShow.js`・首ごとの数字の段の写し `js/anim/battleSteps.js`）。
 *   - 見え方は `figure.heads`（首の番号の順の絵の識別子。首の絵は体と同じ原点で描いた4枚で、`assets/sprites/` に `unit_<敵>_head<首の番号>.js` として置く）。予告の札は `intent.main` に部分 `bites`（首ごとの噛む先と量）・`regen`（準備の文字と「全回復まで」）。
 *   - 首ごとの量の行動は、子・亡者・石化と組み合わせない。
 * - 列に印を付ける敵を足すときは、`js/rules/columnMarks.js` の先頭の「足すときに書き足す所（列の印の種類）」を参照。
 */
/**
 * 足すときに書き足す所（ACT）:
 * ACT の構成の正本はステージの表（`js/master/stages.js`）で、ACT のステージ数・ボスはその行から `buildStages` が決める（`RULES.acts` の元）。ACT の区切りを求めるのは `js/rules/actPlace.js` だけ（ACT の数・番号で分岐する if は書かない）。
 * - ACT を足す: ACT の表（`js/master/acts.js`）に1行と、ステージの表にその ACT の行（`stage_no` は 1 から抜けなく、最後の行がボス）。道中の★・顔ぶれの排出テーブルが新しいときは、排出テーブルの2枚の表（★の抽選の表 `js/master/enemyPoolDraws.js`・中身の表 `js/master/enemyPoolMembers.js`。項目は `ActStarsSpec` を参照）に同じ `pool_id` の行を足し、ステージの表の `pool_id` から指す。
 * - ステージ数を変える: ステージの表の行を足す・外す（`stage_no` は 1 から抜けなく。`id` は使い回さない）。ボスを変える: ボスの行の `boss_enemy_id`。強さの伸びを変える: 行の `hp_percent`・`attack_bonus`・`defense_bonus`。敵を倒した後の3択の種類を変える: 行の `offer_kind`（3択の表（`js/master/upgradeOffers.js`）の `id`。ない `id` は `buildStages` が Error にする）。
 * - 背景を足す: 絵（`js/view/spriteView.js` の先頭の「足すときに書き足す所（スプライト）」）と、戦闘の段の背景の表 `js/looks/battleStageLooks.js` の `backdrops` の行を足し、ACT の表の `backdrop_id` からその識別子を指す（表にない識別子は `node tools/checkIds.mjs` が見つける）。
 * - ACT を足すときは、ACT バフの★の割合の表（`js/master/actBuffStars.js`）にもその ACT の行を足す（★の数だけ。無いと `buildActBuffStars` が起動の時点で Error にする。`RULES.actBuffStars` は ACT の表の行の順）。
 * - ACT を足してボスを倒すと英雄がもらえるようにするときは、もらえる英雄の表（`js/master/heroGifts.js`）にその ACT の行を足す（行の無い ACT は英雄が出ない）。
 * - DEBUG の上がる量の項目は設定から組み立て、ACT のボタンの行き先は表から求めるので、どちらも書き足さない。
 * - 中断データは表の外のステージの番号を読み捨てるが、表の中の番号のままでは保存した敵と並びが食い違う。表を変えたら型の番号（`js/rules/saveVersion.js` の `SAVE_VERSION`）を上げる: ACT の数・ステージ数・強さの伸びを変えたら `YY`（前の最高記録と比べられなくなるため。中断データも消える）、★の抽選・顔ぶれだけを変えたら `ZZ`。
 */
/**
 * 足すときに書き足す所（強化の種類）:
 * 強化の種類は識別子で引く表に1行ずつ足す（強化の識別子で分岐する if は書かない）。DEBUG タブの「{名前} を取る（今 N 回）」のボタン・メニューの「強化」タブ（行は `status` から）・3択の抽選・中断データの強化の回数の確かめは、設定の一覧（`upgrades`）から組み立てるので書き足さない。
 * - ルール層の設定:
 *   - 強化の表（`js/master/upgrades.js`）に1行（`id`・`slot`・`star`（道中は `null`）・`weight`・`effect`。`RULES.upgrades` の一覧の並びは行の順）と、強化の値の表（`js/master/upgradeValues.js`）にその効き方が使う値の行（1行＝値1つ。幅は `range_min`・`range_max` の2行。値の名前と、どの効き方がどの値を使うかは `js/rules/buildUpgrades.js` の `UPGRADE_VALUE_DEFS`・`UPGRADE_EFFECT_NEEDS`。項目の意味は `UpgradeSpec`）。値の過不足は起動の時点で Error。
 *   - 出す条件をほかの強化に結びつけるときは、強化の値の表に `value_name` が `after` か `requires` の行を書く（値はその強化の識別子。意味は `UpgradeSpec` の `after`・`requires`、例は精鋭の能力の行 `elite_sword_power_requires` を参照）。
 *   - 新しい枠に入れるときは、出したい3択の表の種類（3択の表 `js/master/upgradeOffers.js` の行）の枠の行を枠の重みの表（`js/master/upgradeOfferSlots.js`）に足し（書かない表には出ない）、`js/view/upgradeText.js` の `UPGRADE_SLOT_TEXT` に枠の名前を足す。
 *   - 兵士の枠（`slot: 'troop'`）は枠の重みの表の `normal_troop`（重みは表を参照）と `UPGRADE_SLOT_TEXT`（「兵士」）にすでにあるので枠の足しは要らない（ACT バフは枠の重みの表を使わず、★で引く）。精鋭の確率・能力の道中の行（`star` が `null`。効き方 `eliteChance`・`elitePower`）は、同じ兵のゲージ（`attack`・`defense`・`heal`）に1行ずつにする前提（`status` が自分の行の取った記録を読む）で、3つのゲージはすでに使われているので、同じゲージに道中の行を足してはならない。道中の行を足せるのは新しい兵のゲージ（新しい種類の自軍の兵）を足すときだけで、そのときは強化の表に確率の行と能力の行の2行（強化の値の表の `gauge` は新しいゲージ。能力の行は値の表の `requires` に確率の行の識別子）と、`js/view/upgradeText.js` の `UPGRADE_TEXTS` に2行（`eliteChanceText(名前)`・`elitePowerText(名前)`）に加え、`OWN_KINDS`・`TROOP_LOOKS`・`waitingElites` の形などの手直しと、見直し先（下の「新しい効き方が見た目や攻防に関わるときは」の行）が要る。★の付いた行（ACT バフ）は同じゲージに足してよく、前後の値は道中と ACT バフを合わせた合計（`upgradeTotalsOf`）から出す。
 * - 文字:
 *   - `js/view/upgradeText.js` の `UPGRADE_TEXTS` に1行（`name`・`choice(value, preview)`＝選択肢の見出しと説明・`taken(row)`＝「強化」タブの行。引数 `row` は `{ count, amount, value, limit, star, oneShotUsed, usesLeft }`（ルール層の `UpgradeRow` と同じ形。`oneShotUsed` は使い切りの効き目を使ったか。持たない種類は null。`usesLeft` はこの戦闘で残っている回数。持たない種類は null。`value`・`limit` は効き方の `status` の値）。取っていない行・出さない行は `takenUpgradeLines` が作る）。キーは強化の表の `id` と一致させる（違いは `node tools/checkIds.mjs` が見つける）。前後の値は `preview` が返した値（任意の `left`・`cards`・`actions` も）を並べるだけにする。
 * - 効き方:
 *   - 効き方が既存の種類（`js/rules/upgradeEffects.js` の `UPGRADE_EFFECTS` にある種類）ならここは要らない。新しい効き方のときは、`js/rules/upgradeEffects.js` の先頭の「足すときに書き足す所（強化の効き方の種類）」に加えて、`js/rules/buildUpgrades.js` の `UPGRADE_EFFECT_NEEDS` に同じキーの1行（新しい値の名前は `UPGRADE_VALUE_DEFS` に1行と `UpgradeSpec` の項目）。
 * - ゲームの状態:
 *   - 効き方の `take` が `game.upgrades` 以外のゲームの状態を持つとき（例: `battleActions` が `game.battleActionBonus` を持つ）は、その状態を `Game` に足し、`js/rules/suspendData.js` の `FIELDS` にその1行（`save`・`check`・`load`）と型の番号（`js/rules/saveVersion.js` の `SAVE_VERSION`）の `ZZ` の更新も足す。消す時点（`battleActionBonus` は `beginUpgradeChoice` で 0）と、`untake` での戻しも書く。例: `castleEndure` は `game.endureUsed` を持つ（`resolveBattle` で真、`untake` で偽）。`jokerReturn` は `game.jokerReturnsUsed` を持つ（「ジョーカーがすぐ戻る」を使ったときだけ `settleWaitingJokers` で 1 足し、`spawnEnemy` と `untake` で 0）。`releaseAll` は `game.releaseAllUsed` を持つ（`Game.releaseAll` で 1 足し、`advancePhase` と `untake` で 0。ターンの始まりで戻るので保存しない）。`ailmentGuard` は `game.ailmentGuardsUsed` を持つ（妨害を防いだ所で 1 足し、`spawnEnemy` と `untake` で 0）。
 * - 新しい効き方が見た目や攻防に関わるときは（自動兵士のように陣地・兵に出す、札の +◯・行動のゲージの右の表示・控えの枠の配置のように盤面に出すなど）:
 *   - その見せ方を別に足す（強化の一覧だけでは足りない）。兵士の枠の強化（精鋭）は、陣地の青い兵（`troopView.js`・`campTroops.js`・`releaseShow.js`）・人数の表示の「+◯」（`troopCountView.js`・`boardView.js`）・山札の角（`deckView.js`）・攻防のポイントでの消し合い（`troopRoster.js`・`enemyBody.js`・`enemyAttacks.js`・`impactLog.js`・`battleTimeline.js`・`troopCounter.js`）・中断データの `elites` まで関わるので、精鋭と同じ見せ方で新しい種類の兵を足すときは、これらも見直す。
 */
/**
 * 足すときに書き足す所（ACT バフ）:
 * ACT バフは強化の表の1行＝1種で、道中の強化と同じ「取った強化の状態」「効き方の表」「強化の値の表」を使う。ボスの後の場面（3択の表の `star_slot` が `actBuff`）が★で引く。3択の札・「強化」タブ・結果の画面・DEBUG の「取る」は `RULES.upgrades` から並ぶので書き足さない。
 * - 強化の表（`js/master/upgrades.js`）に1行（`slot` は `'actBuff'`・`star` は 1 以上・`weight` は同じ★の中で選ばれる重み・`effect`）。強化の値の表（`js/master/upgradeValues.js`）にその効き方が使う値の行（`id` は `<強化の識別子を小文字と _ に直したもの>_<値の名前>`。上限の値はその行だけの上限）。
 * - 文字: `js/view/upgradeText.js` の `UPGRADE_TEXTS` に1行（キーは強化の表の `id`。`taken` は★を付けない文字で、★は `takenUpgradeLines` が付ける）。
 * - 新しい効き方のとき: 「足すときに書き足す所（強化の種類）」の効き方の項に従う。
 * - 取れるのはその回に1回だけ（`js/rules/upgrades.js` の `isUpgradeSpent`）。見送った ACT バフは取っていないので後でまた出る。道中の上限の外に積み、確率・発動率は定数の表の合わせた上限で頭打ちになる。
 * - ★の割合は ACT バフの★の割合の表（`js/master/actBuffStars.js`）。★を足す（★4 など）ときは、その表に行と `js/view/upgradeChoiceView.js` の `STAR_LOOKS` に1行（札の縁の色）。
 */
/**
 * 足すときに書き足す所（3択の表の種類）:
 * - 3択の候補の表は 3択の表（`js/master/upgradeOffers.js`。`id` は `normal`・`actBuff`）の行と、枠で引く表（`star_slot` が空）なら枠の重みの表（`js/master/upgradeOfferSlots.js`）のその種類の行から `buildUpgradeOffers` が組み立てる（`RULES.upgradeOffers`）。表の種類で分岐する if は書かない。抽選の入口は `js/rules/upgradeOffer.js` の `drawUpgradeOffer` で、強化は表の `starSlot` が空なら `drawUpgradeChoices`（枠 → 強化）、文字なら `drawStarChoices`（★ → 強化）が引く。
 * - 選ぶ前に英雄を1人もらう表は 3択の表の `hero_gift` が真の行（引くのは `js/rules/upgradeOffer.js` の `drawUpgradeOffer` で、だれがもらえるかは `js/rules/heroGift.js` ともらえる英雄の表（`js/master/heroGifts.js`））。`choice_count` は強化の札の数（修理の札は含まない）。
 * - どの場面でどの表を出すかは、ステージの表の `offer_kind`（敵を倒した後。`defeatOfferKind` が引く）と DEBUG の操作（`js/rules/debugControls.js`）。
 * - ★で引く表（3択の表の `star_slot` が文字の行。今は `actBuff`）: `star_slot` の値が、引く強化の表の `slot`（ACT バフの行は `'actBuff'`）。枠の重みの表（`js/master/upgradeOfferSlots.js`）には行を書かない（`act_buff_*` の4行は `flag` 0 で残している）。札の数・修理は3択の表の `choice_count`・`repair`、★の割合は ACT バフの★の割合の表（`js/master/actBuffStars.js`）。ACT バフの強化の行は強化の表（`js/master/upgrades.js`）に `slot` が `actBuff`・`star` が 1 以上の行で足す（行の足し方は「強化の種類」の段）。通常の3択の枠の重みの表には `actBuff` の枠を書かない（書くと通常の3択に ACT バフが出る）。
 * - 表の種類を足すとき: 3択の表に1行と、枠で引く表（`star_slot` が空）なら枠の重みの表にその種類の行（1行以上）、★で引く表なら `star_slot` に強化の表の `slot`（枠の重みの表には書かない）、`js/view/upgradeText.js` の `UPGRADE_HEADING_TEXTS`（見出しとタイトルの「再開」の下の文字）と `js/view/upgradeChoiceView.js` の `CHOICE_LOOKS`（暗幕・札の縁・見出しの色）に同じ識別子で1行、出す場面をステージの表の `offer_kind` か DEBUG の操作に書く。候補の一式に種類を保存するので、識別子を変える・消すときは型の番号（`js/rules/saveVersion.js` の `SAVE_VERSION`）の `ZZ` を上げる。
 */
/**
 * 足すときに書き足す所（点の項目）:
 * 点の項目は識別子で引く表に1行ずつ足す（項目の識別子で分岐する if は書かない）。
 * - 項目の数を `js/master/constants.js` の定数の表に、1つの数につき1行（`id` は `score_<項目>_<値の名前>` の小文字と `_`。表の決まりは `js/rules/masterRows.js` の先頭）と、`js/rules/config.js` の `scoreItems` の組み立てに、その行を `id` で読む1行（書いた順の意味は `Rules` の `scoreItems` を参照）。
 * - `js/rules/score.js` の `SCORE_RULES` に同じ識別子で1行（`points(spec, { stageNumber, boss, star, record })`）。
 * - `js/view/scoreText.js` の `SCORE_ITEM_TEXTS` に1行（`name`・`signed`＝符号を付けるか・`counted`＝結果の画面の行に取った回数を出すか）。
 * - 戦闘の記録にない事実が要るときは、`js/rules/battleRecord.js`（生成・足し・`isBattleRecord`）と `Game` の足す所（`release`・`resolveBattle`）を直す。
 * - 結果の記録の `items`・内訳・結果の画面の行は設定の一覧から組み立てるので書き足さない。
 * - 点の項目を足す・点の決まりを変えるときは、型の番号の `YY` を上げる（前の最高記録と比べられなくなるため。記録の形が変わって前の中断データを読めなくなること（`isGameStats`・`isBattleRecord`）も、`YY` で中断データが消えるので足りる）。
 */
/**
 * 足すときに書き足す所（英雄の種類）:
 * 英雄の種類は識別子で引く表に1行ずつ足す（英雄の識別子で分岐する if は書かない）。
 * - 英雄の表（`js/master/heroes.js`）に1行（`id`・`name`・★ `star`（1〜3 の整数。それ以外は起動で Error）・型 `type`・効き目 `effect`・行き先 `after`。`RULES.heroes` の一覧の並びは行の順）と、英雄のスキルデータの表（`js/master/heroSkills.js`）にその効き目・行き先が使う値の行（1行＝値1つ。レベルごとの値は1行＝1レベル。値の名前と、効き目・行き先ごとに要る値は `js/rules/buildHeroes.js` の `HERO_VALUE_DEFS`・`HERO_EFFECT_NEEDS`・`HERO_AFTER_NEEDS`。項目の意味は `HeroSpec`）。値の過不足は起動の時点で Error。レベルの上限は、レベルごとの値の行の数で決まる（`js/rules/buildHeroes.js`）。
 * - ACT のボスを倒してもらえる英雄の候補には、★から自動で入る（もらえる英雄の表（`js/master/heroGifts.js`）に英雄の名前は書かないので書き足さない）。
 * - 姿が変わる英雄（強さの式を使う効き目だけ）は、英雄の姿の表（`js/master/heroForms.js`）に姿ごとに1行と、姿ごとに `js/view/heroStyle.js` の `HERO_LOOKS`・`js/view/heroText.js` の `HERO_GUIDE_TEXTS`（キーは姿の識別子）の1行と絵（意味は `HeroFormSpec`。姿の行の決まりは `js/rules/buildHeroes.js` の `buildForms` が起動で確かめる）。
 * - 経験値で育つ英雄は、英雄のスキルデータの表に `exp_need` の行を足すだけ（レベルごとに1行。意味は `HeroSpec` の `expNeeds`）。
 * - 放つ計算でジョーカーを区切りにつなぐときは、スキルデータの表に `value_name` が `link_suit` の行（意味は `HeroSpec` の `linkSuit`）。つないだ札に量を持たせるときは、効き目の口 `release` が `linkGain` を返す（`heroes.js`。今は `income` だけ。その効き目では `link_suit` は要る値）。量は札が入った区切りの合計に足す（`release.js` の `computeRelease`。玉に分けて見せるのは `detachLinks`）。
 * - 新しい効き目（`js/rules/heroes.js` の `HERO_EFFECTS` に1行足すとき）は `js/rules/buildHeroes.js` の `HERO_EFFECT_NEEDS` に、新しい行き先（`js/rules/heroAfter.js` の `HERO_AFTERS` に1行足すとき）は `HERO_AFTER_NEEDS` にも同じキーの1行。新しい値の名前は `HERO_VALUE_DEFS` に1行と `HeroSpec` の項目。出る兵の攻撃が敵の守りを抜ける効き目は、`js/rules/heroes.js` の抜ける効き目の集合 `HERO_PIERCE_EFFECTS` にも名前を足す。
 * - 型が新しいときは `js/rules/heroes.js` の `HERO_TYPES` に1行（その型が引く効き目の口の名前と、効く間ジョーカーがある場所 `resides`）と、使う効き目の行（`HERO_EFFECTS`）にその口。効き目が新しいときは `HERO_EFFECTS` に1行（放つ型の口は `HeroEffectResult` を返す。兵・守り・付け替え・先制・返し（`riposte`）・束だけを強くする2つ（`rally`＝精鋭の確率を上げる、`enhance`＝札ごとの兵を増やす）・本人の金貨（`mint`）のほかの結果を返すときは `Game.releaseColumn`・攻防・演出の見直しが要る。常駐の型（`HERO_TYPES` の `resides` が `null` でない型）の口 `reside` は `HeroResidence` を返す。金貨・弓兵・結界・城を直す量・見える枚数・兵の行き先の変え方（`convert`。`heroes.js` の `heroConvertsOf` を `Game.releaseColumn` が引く）・束の金貨を兵に分ける値（`muster`）と金貨を換える値（`enlist`）（どちらも `coinHero.js` の `coinHeroOf` が効く1人を決め、`Game.coinHero` で引く）のほかの結果を返すときは `Game` の常駐の問い合わせ（`heroIncome`・`castleArcher`・`castleBarrier`・`castleMend`・`peekCards`）・攻防・演出の見直しが要る。常駐の型の効き目が口 `release` を持つと、放ったときにその口を引く（`heroes.js` の `releaseHookOf`））。今ある型・効き目の英雄なら `heroes.js` は要らない。
 * - 放った兵の行き先を変える英雄は、今ある型 `hand`・効き目 `convert` と表の値（`convert_from`・`convert_to`・`convert_percent`）だけで足せる。変わった兵の姿は、先のゲージの行の `convertedLook`（`js/view/troopView.js` の `TROOP_LOOKS`）。ただし、本人の金貨が兵になった玉（`mintSegment`）は、飛ぶ先が付け替え先のままになる。元のゲージが付け替え先になりうる英雄を足すときは、`heroes.js` の `releaseSequenceOf` の効き目の玉の `gauge` も直す。
 * - 束の金貨を2つのゲージの兵に分ける英雄は、今ある型 `hand`・効き目 `muster` と表の値（`convert_from`・`muster_first`・`muster_second`・`muster_extra`）だけで足せる。分ける量と追加の兵は `js/rules/releaseMuster.js`（`Game.releaseColumn` が `Game.coinHero` を `applyCoinHero` に渡す。精鋭の抽選の前に分けるので、分けた兵はふつうの兵になる）。行き先を変える英雄（`convert`）と同時に使えるようにするときは、`releaseConvert.js` が part ごとの量（`part.amount`）を読むように直す。
 * - 金貨を換える英雄（弓兵・罠）は、今ある型 `hand`・効き目 `enlist` と表の値（`enlist_into`・`enlist_coin`）だけで足せる。換わる先そのものを足すときに書き足す所は `js/rules/coinExchange.js` の先頭。
 * - 金貨の行き先を変える控えの英雄（今は `muster`・`enlist`）が2人控えにいるときは、後から置いたほうだけが効く（`js/rules/coinHero.js`）。こういう効き目を足すときは、効き目の行（`HERO_EFFECTS`）と、`coinHero.js` の `COIN_ROLES` にも足す。
 * - 束の元のゲージの分だけを付け替える英雄は、今ある型 `mix`・効き目 `redirect` と表の値（`unit`・`convert_from`・`card_extra`）だけで足せる。替わった兵の姿は、先のゲージの行の `convertedLook`（`js/view/troopView.js` の `TROOP_LOOKS`）。本人の金貨の行き先の決まりは、下の効き目の玉の項を参照。
 * - 兵を出さない効き目の玉の飛ぶ先は効き目の結果の `gauge`（`null` は城）。玉の `toBundle` が真（`rally`・`enhance` を出した効き目）なら飛ばず、束に効く。効き目の結果が本人の金貨（`mint`。足す先のゲージと量）を持つと、玉は量 `mint` を持ち、金貨のまま残った分（`releaseSlotHeroes` の `mints`。`musterRelease` が兵に分けた分を除き、金貨を換える英雄が足す金貨を含む）を `Game.releaseColumn` が `mintGainsOf` で足し合わせてゲージへ足す（`troop` とは一緒に返さない）。ただし、勝った付け替えが元のゲージを選ぶ形（`HeroReshape.from`）で、本人の金貨の足す先がその元のゲージなら、金貨のままにせず付け替え先の兵の区切りにする（`releaseSlotHeroes` の `turnedMints` → `release.js` の `reshapeRelease`）。
 * - 行き先は `js/rules/heroAfter.js` の `HERO_AFTERS` のキー（今ある行き先なら書き足さない）。行き先が新しいときは `HERO_AFTERS` に1行と、`heroAfter.js` の `sendReleasedCards`（放った札のうち待たせる札を決める所）・`js/rules/jokerReturn.js` の `settleWaiting`（待つ札の行き先を決める所）・`js/rules/Game.js` の `releaseColumn`・`settleWaitingJokers`・中央から行き先へ動かす所（`js/scenes/BoardScene.js` の `onNextPhase`）の見直しが要る。
 * - 絵: `assets/sprites/` に英雄の体の絵、`js/view/spriteView.js` の `SPRITE_IDS`・`SPRITE_TABLE`（先頭の「足すときに書き足す所（スプライト）」）、`js/view/heroStyle.js` の `HERO_LOOKS` に1行（体の絵・玉の色）。
 * - 中断データ: 英雄を足すだけでは型の番号の `ZZ` は上げない（`heroes`・`heroRoster`・`heroTroops` の確かめは `heroes` の表から引く。守り `Game.heroGuard`・先制 `Game.heroFirstStrike`・返し `Game.heroRiposte` は攻防までの値で保存しない。常駐の結界・城を直す量はジョーカーの場所から求める問い合わせで保存しない。攻防の後まで待つ札 `Game.waitingJokers` は項目を持たない（ターンの始まりと3択の段階の保存の時点ではいつも空。クリアの報酬の段階の保存でだけ、捨て札の後ろに足して保存する。`js/rules/suspendData.js`）。山札の見える枚数はジョーカーの場所から求める問い合わせで保存しない）。
 * - 英雄の記録: 英雄を足すだけでは `js/rules/heroRecord.js` の `HERO_RECORD_VERSION` は上げない（足した英雄は未解放・レベル 1 で読まれる）。最初のステージでジョーカーとして入る英雄は記録の選んでいる英雄（初めは `startHero`。定数の表（`js/master/constants.js`）の `start_hero_id`（英雄の表の `id`）・`start_hero_level`）。次のステージからの英雄は `js/rules/heroRoster.js` が決める。
 * - 一覧の説明の文: `js/view/heroText.js` の `HERO_GUIDE_TEXTS` に1行（キーは英雄の識別子。1〜2行）。文を使う所は、英雄画面（1要素を1段落として折り返す）・ジョーカーの説明の窓・もらう画面（英雄画面と同じく折り返して全部出す）。タイトルの英雄の一覧と DEBUG の英雄の段は表から並べるので書き足さない。
 */

import { CONSTANTS } from '../master/constants.js';
import { ENEMIES } from '../master/enemies.js';
import { ENEMY_SKILLS } from '../master/enemySkills.js';
import { ENEMY_POOL_DRAWS } from '../master/enemyPoolDraws.js';
import { ENEMY_POOL_MEMBERS } from '../master/enemyPoolMembers.js';
import { ACTS } from '../master/acts.js';
import { STAGES } from '../master/stages.js';
import { ACT_BUFF_STARS } from '../master/actBuffStars.js';
import { UPGRADES } from '../master/upgrades.js';
import { UPGRADE_VALUES } from '../master/upgradeValues.js';
import { UPGRADE_OFFERS } from '../master/upgradeOffers.js';
import { UPGRADE_OFFER_SLOTS } from '../master/upgradeOfferSlots.js';
import { HEROES } from '../master/heroes.js';
import { HERO_SKILLS } from '../master/heroSkills.js';
import { HERO_FORMS } from '../master/heroForms.js';
import { HERO_GIFTS } from '../master/heroGifts.js';
import { JOKER_RETURNS } from '../master/jokerReturns.js';
import { ENEMY_LINES } from '../master/enemyLines.js';
import { rowById, rowByRef } from './masterRows.js';
import { buildEnemies } from './buildEnemies.js';
import { buildEnemyLines } from './buildEnemyLines.js';
import { buildEnemyPools, buildPoolStars } from './buildEnemyPools.js';
import { buildStages } from './buildStages.js';
import { buildActBuffStars } from './buildActBuffStars.js';
import { buildUpgrades } from './buildUpgrades.js';
import { buildUpgradeOffers } from './buildUpgradeOffers.js';
import { buildHeroes } from './buildHeroes.js';
import { buildHeroGifts } from './buildHeroGifts.js';
import { buildJoker } from './buildJoker.js';

/**
 * 行動の量の幅（予告を決めるたびに、この中から整数を1つ抽選する）。
 * @typedef {Object} AmountRangeSpec
 * @property {number} min 量の最小（整数）。
 * @property {number} max 量の最大（min 以上の整数）。
 */

/**
 * 敵の防御（そのターンだけの防御の量）の設定。
 * @typedef {Object} EnemyDefenseSpec
 * @property {number} chance 防御を張る確率（0〜1）。
 * @property {Readonly<AmountRangeSpec>} range 防御の量の幅。
 */

/**
 * 激昂の設定（戦闘のターンが fromTurn 以上のとき、予告の攻撃の量に倍率をかける）。値は定数の表（`js/master/constants.js`）の `rage_from_turn`・`rage_step_percent` の行に書く。
 * 倍率（百分率）= 100 + stepPercent × (戦闘のターン − fromTurn + 1)。
 * @typedef {Object} RageSpec
 * @property {number} fromTurn 激昂が始まる戦闘のターン数（1 以上の整数）。
 * @property {number} stepPercent 激昂の1ターンごとに上がる倍率の量（百分率の整数。0 以上）。
 */

/**
 * 燃やす札の指定。枚数の幅 `{ min, max }`（`min` は燃やす札の最小の枚数、`max` は最大の枚数。min 以上の整数）か、
 * 全部 `{ all: true }`（全部の列の札）のどちらか片方。任意の `fire: true` は火を残すブレスの印（火の決まりは `columnFire.js`）。形の確かめは `cardBurn.js` の `isBurnShape`。
 * @typedef {({ min: number, max: number } | { all: true }) & { fire?: true }} BurnSpec
 */

/**
 * `inhale`・`awaken` の敵の爪の攻撃の設定。
 * @typedef {Object} ClawSpec
 * @property {Readonly<AmountRangeSpec>} range 爪の攻撃力の幅。
 */

/**
 * `inhale`・`awaken` の敵のブレスの攻撃の設定。
 * @typedef {Object} BreathSpec
 * @property {Readonly<AmountRangeSpec>} range ブレスの攻撃力の幅。
 * @property {Readonly<BurnSpec>} [burn] ブレスで燃やす札の指定（枚数の幅か全部。火を残すなら `fire: true` を足す）。`inhale` では必須、`awaken` では書かない。
 */

/**
 * 強襲の設定（グリフォン。'soar'）。
 * @typedef {Object} SwoopSpec
 * @property {Readonly<AmountRangeSpec>} range 強襲の量の幅。
 * @property {readonly string[]} strikeOrder 強襲が城より前に当たる自軍のゲージの並び（`enemyStrike.js` の `STRIKE_GAUGES` の識別子。先に書いたものから受け止める）。
 */

/**
 * 魅了（小）の設定（セイレーン。'lure' のふつうのターン）。攻防の頭に陣地の兵を奪い、敵の攻撃・防御に足す。
 * @typedef {Object} BeguileSpec
 * @property {number} chance ふつうのターンごとに魅了（小）を起こす確率（0〜1）。
 * @property {Readonly<AmountRangeSpec>} count 奪う人数の幅（1 以上の整数。ステージの加算・激昂の倍率はかけない）。
 * @property {readonly string[]} order 奪うゲージの順（陣地の右から。`gauges` のうち `keptGauges` にないゲージの重ならない並び。金貨は入れない）。
 */

/**
 * 穴掘りの設定（ゴブリンキングのように、ときどき穴を掘って穴掘りを出す敵が持つ。計算は `enemyBurrow.js`）。
 * @typedef {Object} EnemyBurrowSpec
 * @property {number} chance 穴を掘るターンにする確率（0〜1。前のターンに掘っていないときだけ）。
 * @property {Readonly<AmountRangeSpec>} count 穴掘りの数の幅（1 以上の整数。激昂の倍率をかける・ステージの加算は付けない）。
 * @property {number} power 生き残った穴掘り1体が城に与えるダメージ（1 以上の整数。激昂はかけない）。
 */

/**
 * デス詠唱の設定（エルダーリッチのように、ときどきデス詠唱の準備に入る敵が持つ。計算は `enemyChant.js`・行動の決まり `behaviors/chant.js`）。
 * @typedef {Object} EnemyChantSpec
 * @property {number} chance 準備に入れるターンに準備に入る確率（0〜1）。
 * @property {number} restTurns スタン・デスのターンの後に、準備に入らないターン数（0 以上の整数）。
 * @property {number} breakPercent 中断の線の、最大 HP（ステージの加算の後）に対する百分率（1〜100 の整数。切り上げ）。
 * @property {number} deathPercent デスの量の、攻撃の加算を足したふだんの攻撃に対する百分率（1 以上の整数。切り上げ）。
 */

/**
 * 復讐の剣の設定（黒騎士のように、与えたダメージを溜めて決まったターンに返す敵が持つ。計算は `enemyRevenge.js`・行動の決まり `behaviors/avenge.js`）。
 * @typedef {Object} EnemyRevengeSpec
 * @property {number} chance 復讐の剣が来る確率の元の値（0〜1。決め直すターンを1ターン目と数えた、1ターン目の確率）。n ターン目の確率は `chance + chanceRise × (n − 1)`。
 * @property {number} chanceRise ターンが1つ後ろになるごとに `chance` に足す確率（0〜1。来ないターンの間も上がる）。
 * @property {number} waitTurns 復讐の剣が来ない最初のターン数（0 以上の整数）。
 * @property {number} lastTurn 復讐の剣が必ず来るターン（`waitTurns + 1` 以上の整数）。
 */

/**
 * メテオの設定（魔王のように、チャージに入ってからメテオを落とす敵が持つ。計算は `enemyMeteor.js`・行動の決まり `behaviors/starfall.js`）。
 * @typedef {Object} EnemyMeteorSpec
 * @property {Readonly<AmountRangeSpec>} calmTurns ふだんのターン数の幅（1 以上の整数で最小 ≤ 最大）。ふだんに入るたびに整数を同じ確率で1つ選ぶ。
 * @property {Readonly<AmountRangeSpec>} gatherTurns チャージのターン数の幅（1 以上の整数で最小 ≤ 最大）。チャージに入るたびに整数を同じ確率で1つ選ぶ。
 * @property {number} perTurn チャージ1ターンあたりのメテオの量（1 以上の整数。始めの量は長さ × この値。ステージの加算も激昂の倍率もかけない）。
 */

/**
 * 敵の行動の決まりの設定。値は敵のスキルデータの表（`js/master/enemySkills.js`）の行に書き、値の名前との対応は `js/rules/buildEnemies.js` の `SKILL_VALUES`・`BEHAVIOR_NEEDS` が持つ。
 * @typedef {Object} EnemyBehaviorSpec
 * @property {'steady'|'assault'|'cycle'|'inhale'|'buildup'|'either'|'brood'|'reign'|'confuse'|'hoard'|'soar'|'glare'|'lure'|'multihead'|'muster'|'chant'|'avenge'|'starfall'|'awaken'} type 行動の決まりの種類（'steady'＝毎ターン攻撃、'assault'＝毎ターン攻撃だけ（防御しない）、'cycle'＝振りかぶってから攻撃（振りかぶりの長さは振りかぶるたびに選ぶ）、'inhale'＝吸い込んでからブレス、'buildup'＝溜めて大攻撃、'either'＝攻撃か防御のどちらか、'brood'＝親と子の局面ごとの行動、'reign'＝取り巻きを連れた王（毎ターン攻撃と防御、ときどき攻撃 0 で守りを固める）、'confuse'＝混乱の周期（ふつうのターンは攻撃と防御、混乱のターンは強い攻撃か厚い守りに列の印を付ける）、'hoard'＝防御を溜めて体当たり（防御を取る・攻撃・身をかがめる・体当たりの並び）、'soar'＝飛び立ってから強襲（ふつう・飛び立つ・強襲・隙の並び）、'glare'＝目が光ってから石化の視線（ふつう・目が光る・石化の視線の並び）、'lure'＝歌い出してから魅了（ふつう・歌い出す・魅了の並び）、'multihead'＝噛みつき・構え・一斉攻撃・全回復の準備の並び、'muster'＝軍勢を盾にし、溜まると総攻撃の構え → 総攻撃（ふつうのターンは剣の兵の攻撃）、'chant'＝ふだんは毎ターン攻撃と防御・ときどきデス詠唱の準備 → スタンかデス、'avenge'＝毎ターン斬り、決まったターンに溜まった量の復讐の剣（防御しない）、'starfall'＝ふだんは攻撃と防御 → チャージ → メテオ（不発ならスタン）、'awaken'＝咆哮から始まり、爪・吸い込む・札を燃やさないブレス）。
 * @property {Readonly<ClawSpec>} [claw] 爪の攻撃（'inhale'・'awaken' のみ）。
 * @property {Readonly<BreathSpec>} [breath] ブレスの攻撃と燃やす札（'inhale'・'awaken' のみ。燃やす札は 'inhale' だけ）。
 * @property {number} [inhaleChance] 直前の予告が吸い込む・ブレスでないとき、フェーズごとに吸い込むを予告する確率（0〜1。'inhale'・'awaken' のみ。'awaken' は咆哮の次も抽選しない）。
 * @property {Readonly<AmountRangeSpec>} [windupTurns] 振りかぶりの長さ（ターン数）の幅。振りかぶりの始まりに整数を同じ確率で1つ選ぶ。1 以上の整数で最小 ≤ 最大（'cycle' のみ）。
 * @property {Readonly<Record<number, number>>} [windupPercents] 振りかぶりの長さ → 攻撃の量の割合（攻撃の加算を足した量に対する百分率。1 以上の整数。1体のポイントの倍数に切り上げてから激昂の倍率をかける）。`windupTurns` の最小〜最大のどの長さにも要る（'cycle' のみ）。
 * @property {Readonly<AmountRangeSpec>} [attackRange] 振りかぶりの始まりに抽選する、長さの割合をかける前の攻撃の量の幅（'cycle'）、または毎ターンの・ふつうの攻撃の量の幅（'steady'・'assault'・'buildup'・'either'・'reign'）、子の攻撃の量の幅（'brood'）、ふつうのターンの攻撃の量の幅（'confuse'）、攻撃と体当たりの攻撃の分の量の幅（'hoard'）、ふつう・隙のターンの攻撃の量の幅（'soar'）、ふつう・目が光るのターンの攻撃の量の幅（'glare'）、ふつう・魅了のターンの攻撃の量の幅（'lure'。魅了のターンは空振りしたときの量）、ふつうのターンの攻撃の量の幅（'muster'）、ふだんのターンの攻撃の量の幅とデスの量の元（'chant'）、斬るの攻撃の量の幅（'avenge'）、ふだんのターンの攻撃の量の幅（'starfall'）。
 * @property {Readonly<AmountRangeSpec>} [heavyRange] 大攻撃の量の幅（'buildup'）、混乱のターンの強い攻撃の量の幅（'confuse'）。
 * @property {number} [chargeChance] 溜めていないターンに溜めるを予告する確率（0〜1。'buildup' のみ）。
 * @property {number} [chargeTurns] 溜めのターン数（1以上の整数。溜めてから大攻撃までのターン数。'buildup' のみ）。
 * @property {number} [attackChance] 攻撃を予告する確率（0〜1。外れたら防御だけ。'either' のみ）。
 * @property {Readonly<AmountRangeSpec>} [guardRange] 防御だけの行動の防御の量の幅（'either'）、攻撃と同時の防御の量の幅（攻撃 0 のターンは最大。'reign'）（加算の前）。
 * @property {number} [hunkerChance] 攻撃 0（守りを固める）のターンにする確率（0〜1。'reign' のみ）。
 * @property {number} [bigGuardChance] 防御だけの行動のうち、大防御にする確率（0〜1。'either' のみ）。
 * @property {Readonly<AmountRangeSpec>} [bigGuardRange] 大防御の防御の量の幅（加算の前。'either'）、混乱のターンの厚い守りの防御の量の幅（加算の前。'confuse'）。
 * @property {number} [heavyChance] 混乱のターンを強い攻撃にする確率（0〜1。外れれば厚い守り。'confuse' のみ）。
 * @property {Readonly<AmountRangeSpec>} [firstConfuseTurn] その戦闘で最初に混乱するターンの幅（1 以上の整数。'confuse' のみ）。
 * @property {Readonly<AmountRangeSpec>} [confuseInterval] 混乱のターンから次の混乱のターンまでのターン数の幅（1 以上の整数。'confuse' のみ）。
 * @property {number} [protectChance] 子がいる間、毎ターン「子どもたちを守る」を予告する確率（0〜1。'brood' のみ）。
 * @property {Readonly<AmountRangeSpec>} [protectRange] 守るの防御の量の幅（加算の前。'brood' のみ）。
 * @property {Readonly<AmountRangeSpec>} [rushRange] 怒った親の突進の量の幅（'brood' のみ）。
 * @property {number} [rageChance] 怒りを溜めるを予告する確率（0〜1。'brood' のみ）。
 * @property {Readonly<AmountRangeSpec>} [bigRushRange] 大突進の量の幅（'brood' のみ）。
 * @property {Readonly<AmountRangeSpec>} [fortifyRange] 防御を取るで溜めに足す量の幅（加算の前。'hoard' のみ）。
 * @property {Readonly<AmountRangeSpec>} [firstFortifyTurn] 最初（戦闘の始まり・体当たりの後）の防御を取るのターンの幅（1 以上の整数。'hoard' のみ）。
 * @property {Readonly<AmountRangeSpec>} [fortifyInterval] 防御を取るから次の防御を取る（または身をかがめる）までのターン数の幅（1 以上の整数。'hoard' のみ）。
 * @property {Readonly<AmountRangeSpec>} [fortifyCount] 身をかがめるまでに防御を取る回数の幅（1 以上の整数。'hoard' のみ）。
 * @property {Readonly<SwoopSpec>} [swoop] 強襲の量の幅と当たる順（'soar' のみ）。
 * @property {Readonly<AmountRangeSpec>} [firstTakeoffTurn] その戦闘で最初に飛び立つターンの幅（1 以上の整数。'soar' のみ）。
 * @property {Readonly<AmountRangeSpec>} [takeoffInterval] 隙のターンを 1 ターン目と数えて、次に飛び立つのが何ターン目かの幅（＝隙を含めたふつうのターン数。1 以上の整数。'soar' のみ）。
 * @property {Readonly<AmountRangeSpec>} [firstGlintTurn] その戦闘で最初に目が光るターンの幅（1 以上の整数。'glare' のみ）。
 * @property {Readonly<AmountRangeSpec>} [glintInterval] 石化の視線の後に続くふつうのターン数の幅（1 以上の整数。'glare' のみ）。
 * @property {Readonly<AmountRangeSpec>} [firstSingTurn] その戦闘で最初に歌い出すターンの幅（1 以上の整数。'lure' のみ）。
 * @property {Readonly<AmountRangeSpec>} [singInterval] 魅了の後に続くふつうのターン数の幅（1 以上の整数。'lure' のみ）。
 * @property {Readonly<BeguileSpec>} [beguile] ふつうのターンの魅了（小）の確率・人数の幅・奪うゲージの順（'lure' のみ。なければ魅了（小）は起きない）。
 * @property {Readonly<EnemyBurrowSpec>} [burrow] ときどき穴を掘る確率・穴掘りの数の幅・1体のダメージ（'reign' のみ。なければ穴は掘らない）。
 * @property {Readonly<EnemyChantSpec>} [chant] デス詠唱の確率・休みのターン数・中断の線の百分率・デスの倍率（'chant' のみ。必須）。
 * @property {Readonly<EnemyRevengeSpec>} [revenge] 復讐の剣が来るターンの確率・上がり幅・来ないターン・必ず来るターン（'avenge' のみ。必須）。
 * @property {Readonly<EnemyMeteorSpec>} [meteor] ふだん・チャージの長さの幅と、チャージ1ターンあたりの量（'starfall' のみ。必須）。
 * @property {Readonly<AmountRangeSpec>} [biteRange] 噛みつきの量の幅（加算の前。'multihead' のみ）。
 * @property {number} [volleyPercent] 一斉攻撃の首1本の量の、ふつうの攻撃（噛みつきの幅から抽選し、加算・激昂をかけた量）に対する百分率（0〜100 の整数。量は首ごとに切り上げ。'multihead' のみ）。
 * @property {Readonly<AmountRangeSpec>} [prepGuardRange] 全回復の準備の防御の量の幅（加算の前。'multihead' のみ）。
 * @property {Readonly<AmountRangeSpec>} [firstBraceTurn] その戦闘で最初に構えるターンの幅（1 以上の整数。'multihead' のみ）。
 * @property {Readonly<AmountRangeSpec>} [braceInterval] 一斉攻撃の後・全回復の後に続く噛みつきのターン数の幅（1 以上の整数。'multihead' のみ）。
 * @property {number} [regenTurns] 全回復の準備のターン数（1 以上の整数。'multihead' のみ）。
 * @property {number} [rallyChance] 軍勢が線以上のとき、総攻撃の構えを予告する確率（0〜1。'muster' のみ。ふつうの攻撃の量の幅は `attackRange`）。
 * @property {Readonly<AmountRangeSpec>} [rallyPercent] 総攻撃の構えで、そのときの軍勢の人数のうち攻めてくる割合の幅（百分率の整数。人数は切り上げ。'muster' のみ）。
 */

/**
 * 軍勢の設定（皇帝のように、毎ターン駆けつけて溜まる兵を盾にする敵が持つ。計算は `enemyLegion.js`）。
 * @typedef {Object} EnemyLegionSpec
 * @property {Readonly<AmountRangeSpec>} arriveRange 毎ターンの始まりに駆けつける人数の幅（激昂の倍率はかかる。ステージの加算は付けない）。
 * @property {number} capPercent 軍勢の上限（最大 HP（ステージの加算の後）の百分率。切り捨て）。
 * @property {number} linePercent 総攻撃の構えを取れる線（最大 HP の百分率。切り上げ）。
 */

/**
 * 親と子を持つ敵の設定。
 * @typedef {Object} EnemyBroodSpec
 * @property {number} childPercent 子の HP の割合（0〜100 の整数。子 = floor(最大 HP × childPercent / 100)、親は残り）。
 * @property {Readonly<Object<string, ReadonlyArray<'parent'|'child'>>>} hitOrder 予告の kind から、剣の当たる順への対応。`default` は必須。
 */

/**
 * 分裂（次のターンに持ち越す攻撃のユニット「子」を持つ敵）の設定。
 * @typedef {Object} EnemySplitSpec
 * @property {number} percent 与えたダメージに対する、生まれる子の数の百分率（0〜100 の整数。数は切り上げ）。
 */

/**
 * 攻城兵器の設定（敵の HP とは別の HP を持ち、発動までに壊さないと盾で防げない大ダメージを城に与える。計算は `enemySiege.js`）。
 * @typedef {Object} EnemySiegeSpec
 * @property {number} hp 兵器の元の HP（ステージの加算の前）。
 * @property {number} power 兵器の元の威力（ステージの攻撃の加算の前）。
 * @property {Readonly<AmountRangeSpec>} firstTurn その戦闘の最初の兵器が出るターンの幅（1 以上の整数）。
 * @property {Readonly<AmountRangeSpec>} interval 兵器がなくなったターンから、次の兵器が出るターンまでのターン数の幅（1 以上の整数）。
 * @property {Readonly<AmountRangeSpec>} fuse 兵器が出たターンを 1 ターン目と数えて、撃つのが何ターン目かの幅（1 以上の整数）。
 */

/**
 * 石化の設定（陣地の兵を石像にする敵が持つ。計算は `enemyStone.js`）。
 * @typedef {Object} EnemyPetrifySpec
 * @property {number} stoneTurns 石像が石のままの攻防の回数（1 以上の整数。視線のターンを 1 回目と数える）。
 * @property {string} crackGauge 敵の攻撃で砕ける石像のゲージ（石になるゲージのどれか）。
 */

/**
 * 盗みの設定（攻撃が城に通ると次のターンの行動回数を減らす敵が持つ。計算は `enemyTheft.js`）。
 * @typedef {Object} EnemyTheftSpec
 * @property {number} damagePer 減る 1 につき要る城のダメージ（1 以上の整数）。
 * @property {number} max 1ターンに減る最大（0 以上の整数）。
 */

/**
 * 残り火の設定（闇のブレスの後、持ち場の1か所に火を残す敵が持つ。計算は `enemyEmbers.js`）。
 * @typedef {Object} EnemyEmbersSpec
 * @property {number} count 1回に付く火の数（1 以上の整数。`max` 以下）。
 * @property {number} max 持ち場1か所の火の数の上限（1 以上の整数）。
 */

/**
 * 行動の積み上げの設定（プレイヤーの行動を種類ごとに数える敵が持つ。計算は `enemyStudy.js`）。
 * @typedef {Object} EnemyStudySpec
 * @property {number} max 種類ごとの数の上限（1 以上の整数）。
 */

/**
 * 受け継ぐ強さの設定（変身の時に、前の形態の弾1つにつき足す量。変身で出る敵が持つ。計算は `enemyLearned.js`）。
 * @typedef {Object} EnemyLearnedSpec
 * @property {number} shield 盾の弾1つにつき、爪・ブレスのターンの防御に足す量（0 以上の整数）。
 * @property {number} sword 剣の弾1つにつき、爪の攻撃に足す量（0 以上の整数）。
 * @property {number} potion 修理の弾1つにつき、ブレスの攻撃に足す量（0 以上の整数）。
 */

/**
 * 首の設定（首を持つ敵が持つ。計算は `enemyHeads.js`）。
 * @typedef {Object} EnemyHeadsSpec
 * @property {readonly string[]} aims 首ごとの狙い。並びの順が首の番号（0 から）で、首の最大の数はこの長さ。値は `STRIKE_GAUGES`（`attack`・`defense`・`heal`）か `'castle'`。首は後ろから落ちる。噛みつき（首1本）は首 0 の狙いから噛む先を決める。
 */

/**
 * 敵の種類の設定。名前・★・ボスの印・最大 HP・1体のポイント・行動の決まりの種類・並びの組の鍵は敵の基本データの表（`js/master/enemies.js`）、そのほかの値は敵のスキルデータの表（`js/master/enemySkills.js`）に書き、`js/rules/buildEnemies.js` が組み立てる。
 * @typedef {Object} EnemySpec
 * @property {string} name 敵の名前（表示用）。
 * @property {number} [star] 敵の★（`starOrders` に書いた★のどれか。ステージの★と同じ★の敵が、その ACT の排出テーブル（`enemyPools`）の候補から選ばれる）。ボスの行（`boss: true`）は書かない。ほかの行は必須。
 * @property {boolean} [boss] 真の行はボスの敵（任意）。★の候補に入らず、ステージの表のボスの行の `boss_enemy_id`（組み立て後は `RULES.acts` の `boss`）だけが指せる。
 * @property {number} maxHp 敵の元の最大 HP（ステージの加算の前）。
 * @property {number} [unitPoints] 1体が受け持つポイント（1 以上の整数。書かなければ 1。HP・攻撃・防御の量はポイントで書き、この倍数にする）。
 * @property {Readonly<EnemyDefenseSpec>} [defense] 防御（ターンごとの張る確率と量の幅）。行動と別に防御を抽選する敵だけが持つ。
 * @property {boolean} [carryDefense] 真の敵だけ、攻防の後に残った防御を次のターンへ持ち越す（任意。書かなければ防御はそのターンの終わりに消える。計算は `enemyStock.js`）。
 * @property {Readonly<EnemyBehaviorSpec>} behavior 行動の決まり。
 * @property {string} [motion] 並びの組の鍵（任意。書かなければ behavior.type）。
 * @property {Readonly<EnemyBroodSpec>} [brood] 親と子を持つ敵の設定（任意。書かなければ親子でない）。
 * @property {Readonly<EnemySplitSpec>} [split] 分裂の設定（任意。書かなければ子を持たない。ダメージを受けると次のターンに襲う子が生まれる）。
 * @property {Readonly<EnemySiegeSpec>} [siege] 攻城兵器の設定（任意。書かなければ兵器を持たない）。
 * @property {boolean} [raise] 亡者の設定（任意。`true` の敵だけ、敵の攻撃で死んだ盾の兵（亡者との相打ちを含む）が、死んだ人数だけ次のターンに襲う子（亡者）になる。剣の兵は亡者にならない）。
 * @property {Readonly<EnemyPetrifySpec>} [petrify] 石化の設定（任意。書かなければ石化しない）。
 * @property {Readonly<EnemyTheftSpec>} [theft] 盗みの設定（任意。書かなければ盗まない。攻撃が城に通ったダメージに応じて次のターンの行動回数が減る）。
 * @property {Readonly<EnemyHeadsSpec>} [heads] 首の設定（任意。書かなければ首を持たない）。
 * @property {Readonly<EnemyLegionSpec>} [legion] 軍勢の設定（任意。書かなければ軍勢を持たない。皇帝の盾になる兵）。
 * @property {Readonly<EnemyStudySpec>} [study] 行動の積み上げの設定（任意。書かなければ数えない）。
 * @property {Readonly<EnemyLearnedSpec>} [learned] 受け継ぐ強さの設定（任意。書かなければ受け継がない）。
 * @property {Readonly<EnemyEmbersSpec>} [embers] 残り火の設定（任意。書かなければ火を残さない）。
 * @property {string} [nextForm] 次の形態の敵の識別子（任意。書かなければ変身しない。HP が 0 になると、倒した扱いにせず同じ盤面のままこの敵になる。決まりは `enemyForm.js`）。
 */

/**
 * ACT（ステージの区切り）1つ分の設定。値は `buildStages` がステージの表（`js/master/stages.js`）の行から決める（`stages`＝その ACT の行の数、`boss`＝ボスの行の `boss_enemy_id`、`stars`＝通常の行の `pool_id` の排出テーブルの★の抽選の表の行から組み立てる）。
 * @typedef {Object} ActSpec
 * @property {number} stages ボスのステージを含むステージ数（1 以上の整数）。
 * @property {string} boss その ACT の最後のステージに出るボスの敵の識別子（`enemies` の `boss: true` の行）。
 * @property {Readonly<ActStarsSpec>} stars その ACT の道中の★の抽選の決まり（ボスのステージは抽選しない。数えは ACT の始まりで戻る）。
 */

/**
 * ★の抽選1行分の決まり。`star`・`risePercent` は排出テーブルの★の抽選の表（`js/master/enemyPoolDraws.js`）の行の値で、`resetBy` は表に書かず `js/rules/buildEnemyPools.js` の決まりから求める。ステージごとの当たる確率は、戻ってからのステージ数 × risePercent（百分率の整数。100 で頭打ち）。
 * @typedef {Object} StarDrawSpec
 * @property {number} star 当たったときのステージの★。
 * @property {number} risePercent 1ステージごとに上がる確率の量（百分率の整数）。
 * @property {readonly number[]} resetBy この抽選の確率を 0% に戻す★の並び（その★が出たステージの次が 0%）。求め方は `js/rules/buildEnemyPools.js` の `buildPoolStars` を参照。
 */

/**
 * ACT ごとの★の抽選の決まり。排出テーブルの★の抽選の表（`js/master/enemyPoolDraws.js`）の、同じ `pool_id` の行から `buildPoolStars` で組み立てる（draws は表の行の順に抽選し、base は `rise_percent` が空の行の★）。draws の順に抽選し、最初に当たった★にする。どれも外れたら base。
 * @typedef {Object} ActStarsSpec
 * @property {number} base どの抽選にも外れたステージの★。
 * @property {readonly Readonly<StarDrawSpec>[]} draws ★の抽選の並び（排出テーブルの★の抽選の表の行の順に抽選する）。
 */

/**
 * ★ごと（ゲーム全体で1つ）の敵の並びの決まり。並び方の名前 `order` はここ（`RULES` の組み立て）に書き、最初の1体 `first` だけ定数の表（`js/master/constants.js`）の `star_order_first_star_{★}` の行から読む。並びはステージ 1 から順に、前のステージの敵を見て選ぶので、ACT ごとに顔ぶれが違ってもよい。
 * @typedef {Object} StarOrderSpec
 * @property {string} order その★の敵の並びの決まりの名前（'motion'＝動きの組・'bag'＝くじ袋。stageOrder.js の表で引く）。
 * @property {string} [first] その★でゲームで最初に出る敵の種類の識別子（任意。ゲームで最初のその★のステージの ACT の顔ぶれにいれば、その敵。いなければその ACT の顔ぶれから選ばれる（Error にしない）。敵の設定のどこにもない識別子は Error）。
 */

/**
 * ステージ1つ分の設定（ステージの表（`js/master/stages.js`）の1行から `buildStages` が作る。通しの番号 − 1 の添字で `RULES.stageSpecs` に並ぶ。引くのは `stageSpecs.js` の `stageSpecOf` だけ）。
 * @typedef {Object} StageSpec
 * @property {import('./stageBonus.js').StageBonus} bonus そのステージの敵の加算量（`hpPercent`・`attack`・`defense`。前のステージからの増え幅ではなく、そのステージの合計）。
 * @property {string} offerKind そのステージの敵を倒した後の3択の表の種類（ステージの表の `offer_kind`。3択の表（`js/master/upgradeOffers.js`）の `id`＝`upgradeOffers` のキー）。
 */

/**
 * 3択の表1つ（種類ごとの行）。3択の表（`js/master/upgradeOffers.js`）の1行と、枠の重みの表（`js/master/upgradeOfferSlots.js`）のその種類の行から `buildUpgradeOffers` が組み立てる。
 * @typedef {Object} UpgradeOfferSpec
 * @property {Readonly<Object<string, number>>} slots 枠の識別子から枠の重みへの対応（枠の重みの表のその種類の行の `slot`・`weight`。行の順が枠の並び。書いていない枠の強化はその表には出ない）。
 * @property {number} choiceCount 強化の札の数（3択の表の `choice_count`。修理の札は含まない）。
 * @property {boolean} repair 城の修理の札を出すか（3択の表の `repair`）。
 * @property {boolean} heroGift この表で選ぶ前に、英雄を1人もらうか（3択の表の `hero_gift`）。
 * @property {string|null} starSlot ★で引く表か（3択の表の `star_slot`。`null` は枠の重みの表で枠 → 強化と引く表。文字は、その値の枠（強化の表の `slot`）の強化を★の割合で引く表で、そのときの `slots` は空のオブジェクト）。
 */

/**
 * 強化の種類の設定。`slot`・`star`・`weight`・`effect` は強化の表（`js/master/upgrades.js`）の行の列、ほかの項目は強化の値の表（`js/master/upgradeValues.js`）のその強化の行（`value_name` は項目名を `_` つなぎに直した名前。例 `maxPercent` → `max_percent`。幅 `range` は `range_min`・`range_max` の2行）で、`js/rules/buildUpgrades.js` が組み立てる（値の名前と置き場の対応・どの効き方がどの値を使うかも同じファイル）。
 * @typedef {Object} UpgradeSpec
 * @property {string} slot 属する枠の識別子（`upgradeOffers` の表の `slots` のキー。枠の重みの表の `slot`）。
 * @property {number|null} star ACT バフの★（1 以上の整数）。道中の強化は `null`（★の付いた強化はその回に1回だけ取れる）。
 * @property {number} weight 枠の中（ACT バフは同じ★の中）で選ばれる重み（0 以上。0 なら出ない）。
 * @property {string} effect 効き方の種類（`upgradeEffects.js` の `UPGRADE_EFFECTS` のキー）。
 * @property {Readonly<AmountRangeSpec>} [range] 3択が出たときに抽選する量の幅（'castleMaxHp'・'actionChance'・'eliteChance'。後ろ2つは確率の百分率の幅）。値の表の `range_min`・`range_max`。
 * @property {string} [gauge] 効くゲージの識別子（'autoTroop'＝ターンの頭に足すゲージ、'eliteChance'・'elitePower'＝精鋭になるゲージ）。
 * @property {number} [amount] 取った1回あたりの量（'autoTroop'・'cardSuit'・'cardRank'・'allSuitsBoost'・'comboBoost'・'battleActions'・'handSlot'・'elitePower' が使う。'steadyActions'＝毎ターンの基本の行動回数に足す数、'castleEndure'＝残る HP の最大 HP に対する百分率、'columnSlot'＝増える列の数（本）、'extraJoker'＝増えるジョーカーの札の枚数（枚）、'heroSlot'＝増える英雄の枠の数（つ）、'freeHold'＝控えに置くときに減る行動の数、'jokerReturn'＝1戦闘に控えへ戻る回数、'releaseAll'＝1ターンに総攻撃できる回数、'ailmentGuard'＝1戦闘に敵の妨害を防ぐ回数）。
 * @property {string} [after] この強化の種類が上限に着いた後だけ出す（`upgrades` のキー＝強化の表の `id`。値の表の `after` の行。行がなければ条件なし）。
 * @property {string} [requires] この強化の種類を1回以上取っているときだけ出す（`upgrades` のキー＝強化の表の `id`。値の表の `requires` の行。行がなければ条件なし。`elitePower` だけは必須）。
 * @property {string} [suit] 札の +◯ を足すスート（'cardSuit' のみ）。
 * @property {number} [rank] 札の +◯ を足す数字（'cardRank' のみ）。
 * @property {number} [maxCount] 取れる回数の上限（'allSuitsBoost'・'comboBoost'・'handSlot' のみ）。
 * @property {number} [previewCards] 選択肢の説明に出す束の枚数（'comboBoost' のみ）。
 * @property {number} [maxPercent] 発動率・精鋭の確率の上限の百分率（'actionChance'・'eliteChance'）。
 * @property {number} [actions] 発動で増える行動の数（'actionChance' のみ）。
 */

/**
 * 点の項目の設定の表（敵を倒すたびに、その戦闘から項目ごとの点を出す）。1つずつの数の値はマスターの定数の表から読む（`RULES` の組み立てを参照）。
 * @typedef {Object} ScoreItemsSpec
 * @property {Readonly<{base: number, perStage: number}>} defeat 討伐: base + (ステージの番号 − 1) × perStage。
 * @property {Readonly<{byStar: Readonly<Object<number, number>>, boss: number}>} strong 強敵: 敵の★ごとの点（表にない★は 0）。boss はボスの行の敵を倒したときの点（★の表は見ない）。
 * @property {Readonly<{base: number, perTurn: number, min: number}>} turns ターン: max(min, base − perTurn × 使ったターン数)。
 * @property {Readonly<{cards: number, points: number}>} combo コンボ: その戦闘で cards 枚以上の区切りを放っていれば points。
 * @property {Readonly<{points: number}>} noDamage 無傷: その戦闘で城が1度も被害を受けていなければ points。
 */

/**
 * 英雄の強さの決まり。強さ = start + min(step × 伸びた回数（`HeroState.appearances`）, 伸びの上限)（式は `js/rules/heroForms.js`。姿が変わる英雄はこれが初めの姿の決まりで、伸びた回数は最大で止まる）。英雄のスキルデータの表（`js/master/heroSkills.js`）の `power_start`・`power_step`・`power_cap`（レベルごとに1行）から組み立てる。
 * @typedef {Object} HeroPowerSpec
 * @property {number} start 1回目の強さ。
 * @property {number} step 出るたびの伸び。
 * @property {readonly number[]} caps レベルごとの伸びの上限の並び（添字 0 がレベル 1。レベルが並びより大きければ最後の値）。
 */

/**
 * 姿1つ分の設定（姿が変わる英雄の、初めの姿より後の姿）。英雄の姿の表（`js/master/heroForms.js`）の1行から `js/rules/buildHeroes.js` が組み立てる。
 * @typedef {Object} HeroFormSpec
 * @property {string} name その姿の名前（表の `name`）。
 * @property {number} needLevel この姿になるのに要るレベル（表の `need_level`。前の姿以上）。
 * @property {Readonly<{start: number, step: number, max: number}>} power この姿の強さの決まり（`start`＝この姿になる強さで前の姿の最大と同じ値（`power_from`）、`step`＝放つたびの伸び（`power_step`）、`max`＝この姿の最大（`power_max`））。
 * @property {boolean} bulwark この姿が敵の攻撃を一番先に受け止めるか（表の `bulwark`。`true` は `unit` が `'attack'` の英雄の姿だけ）。
 */

/**
 * 英雄の種類の設定。`name`・`star`・`type`・`effect`・`after` は英雄の表（`js/master/heroes.js`）の行の列、`maxLevel` はレベルごとの値の行の数、ほかの項目は英雄のスキルデータの表（`js/master/heroSkills.js`）のその英雄の行（`value_name` は項目名を `_` つなぎに直した名前の単数形。例 `repairPercents` → `repair_percent`、`linkSuit` → `link_suit`。レベルごとの並びは1行＝1レベル。`power` は `power_start`・`power_step`・`power_cap`）で、`js/rules/buildHeroes.js` が組み立てる（値の名前と置き場の対応・効き目と行き先ごとに要る値も同じファイル）。`forms` だけは英雄の姿の表（`js/master/heroForms.js`）から。
 * @typedef {Object} HeroSpec
 * @property {string} name 英雄の名前。
 * @property {number} star ★（1〜3）。
 * @property {string} type 型（`js/rules/heroes.js` の `HERO_TYPES` のキー。`'release'`＝放つと効く、`'mix'`＝束に混ぜて放つと効く、`'hand'`＝控えに常駐する、`'column'`＝列に常駐する）。
 * @property {string} effect 効き目（`js/rules/heroes.js` の `HERO_EFFECTS` のキー。`'troop'`＝兵が1体出る、`'guard'`＝そのターンの敵の攻撃を全て防ぐ、`'berserk'`＝束の兵を付け替えて上乗せする、`'transmute'`＝束の兵を付け替えて上乗せし、本人も `unit` のゲージへ量を足す、`'redirect'`＝束の `convertFrom` に行く分だけを `unit` に付け替え、数字の札1枚ごとに増やす、`'income'`＝常駐している間（今の型は列）ターンの頭にゲージへ足し、放つと同じ量を札がつないだ区切りに足す、`'archer'`＝列にある間城の弓兵が攻防で剣として攻撃する、`'vanguard'`＝兵が1体出て（強さはレベルで決まる）そのターンの攻防が先制になる、`'barrier'`＝列にある間攻防で城の結界が敵の攻撃を受け止める、`'mend'`＝列にある間攻防で城を直し放つと兵が1体出る、`'peek'`＝控えにある間、段取りの間に山札の2枚目以降が見える、`'rally'`＝混ぜて放つと、その束の兵が精鋭になる確率が上がる、`'enhance'`＝混ぜて放つと、その束の数字の札1枚ごとに兵が増える、`'pierce'`＝兵が1体出て（強さはレベルで決まる）その攻撃は敵の守りを抜ける、`'riposte'`＝兵は出ず、そのターンの攻防で盾の兵が受けた量の割合を敵の本体に返す、`'convert'`＝控えにある間、放った元のゲージの兵が先のゲージの兵に変わる、`'muster'`＝控えにある間、放った束の金貨が2つのゲージの兵に交互に分かれ、追加の兵が出る、`'enlist'`＝控えにある間、金貨が `enlistInto` の物（弓兵・罠）に換わり、金貨の入った束に金貨が足される）。
 * @property {string} after 放った後の行き先（`js/rules/heroAfter.js` の `HERO_AFTERS` のキー。`'discard'`＝攻防の後に捨て札へ、`'hand'`＝攻防の後に、控えに空いた枠があれば `handReturnChances` の確率で控えに戻る（外れ・空きなしは捨て札へ）。どの行き先でも放った札は攻防の後まで待ち（魅了の束は待たずに捨て札へ）、「ジョーカーがすぐ戻る」で控えに戻ることもある）。
 * @property {number} maxLevel レベルの上限（レベルごとの値の行の数。`js/rules/buildHeroes.js` が決める）。
 * @property {Readonly<Record<string, Readonly<HeroFormSpec>>>} [forms] 姿の識別子 → 姿の設定（並びは表の行の順＝変わる順。初めの姿は含まない）。姿の表に行のある英雄だけが持ち、姿が変わる英雄かはこの値を持つかだけで決める。
 * @property {string} [unit] 出る・付け替えるゲージの識別子（`troop`・`berserk`・`transmute`（本人の金貨を足すゲージも同じ）・`redirect`（付け替え先）・`vanguard`・`mend`・`pierce`・`rally`（確率を上げるゲージ）が使う。`'attack'`＝剣の兵、`'defense'`＝盾の兵、`'heal'`＝修理の兵、`'muscle'`＝金貨）。
 * @property {Readonly<HeroPowerSpec>} [power] 強さの決まり（`troop` だけ）。
 * @property {readonly number[]} [repairPercents] 防いだ量のうち城を修理する百分率のレベルごとの並び（`guard` だけ。添字 0 がレベル 1、並びより大きいレベルは最後の値）。
 * @property {readonly number[]} [bonusPercents] 区切りごとの量に上乗せする百分率のレベルごとの並び（`berserk`・`transmute` だけ。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [mintAmounts] 放ったときに本人がゲージ `unit` へ足す量のレベルごとの並び（`transmute` だけ。引き方は `repairPercents` と同じ）。
 * @property {string} [gauge] ターンの頭に足すゲージの識別子（`income` だけ。今は `'muscle'`＝力こぶ（金貨））。
 * @property {readonly number[]} [incomeAmounts] ターンの頭に足す量のレベルごとの並び（`income` だけ。放ったときに札がつないだ区切りに足す量も同じ値。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [archerPowers] 城の弓兵の剣のレベルごとの並び（`archer` だけ。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [vanguardPowers] 出る兵の強さ（騎兵の剣）のレベルごとの並び（`vanguard` だけ。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [barrierAmounts] 結界の量のレベルごとの並び（`barrier` だけ。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [mendAmounts] 攻防で城を直す量のレベルごとの並び（`mend` だけ）。
 * @property {readonly number[]} [troopPowers] 放ったときに出る兵の強さのレベルごとの並び（`mend` だけ）。
 * @property {readonly number[]} [peekCounts] 控えにある間、山札の一番上に足して見える枚数のレベルごとの並び（`peek` だけ。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [eliteAddPercents] 精鋭の確率に足す百分率のレベルごとの並び（`rally` だけ。引き方は `repairPercents` と同じ）。
 * @property {number} [eliteFactor] 足した後の精鋭の確率に掛ける倍率（`rally` だけ。全レベル同じ値）。
 * @property {readonly number[]} [cardExtras] 数字の札1枚ごとに増やす兵の量のレベルごとの並び（`enhance`・`redirect`（替える区切りの札だけに足す）。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [handReturnChances] 攻防の後に控えに戻る確率（0〜1）のレベルごとの並び（行き先 `'hand'` だけ。控えに空きがあるときだけ抽選する。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [piercePowers] 出る兵の強さ（敵の守りを抜ける剣）のレベルごとの並び（`pierce` だけ。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [ripostePercents] 盾の兵が受けた量のうち敵の本体に返す百分率のレベルごとの並び（`riposte` だけ。引き方は `repairPercents` と同じ）。
 * @property {string} [convertFrom] 行き先を変える元のゲージの識別子（`convert`・`redirect`（束の付け替えの元）・`muster`（兵に分ける金貨）。全レベル同じ値）。
 * @property {string} [convertTo] 行き先を変えた先のゲージの識別子（`convert` だけ。全レベル同じ値）。
 * @property {readonly number[]} [convertPercents] 元のポイントの合計に掛ける百分率のレベルごとの並び（`convert` だけ。100 以上が前提（下回る値を足すときは `releaseConvert.js` の玉ごとの分け方を見直す）。引き方は `repairPercents` と同じ）。
 * @property {string} [musterFirst] 束の金貨を分けるとき先に出る兵のゲージの識別子（`muster` だけ。全レベル同じ値）。
 * @property {string} [musterSecond] 次に出る兵のゲージの識別子（`muster` だけ。全レベル同じ値）。
 * @property {readonly number[]} [musterExtras] 金貨の入った束ごとに追加で出る兵の数のレベルごとの並び（`muster` だけ。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [enlistCoins] 金貨の入った束を放つたびに足す金貨のレベルごとの並び（`enlist` だけ。引き方は `repairPercents` と同じ）。
 * @property {string} [enlistInto] 金貨を換える先（`coinExchange.js` の `COIN_GOODS` の名前。`enlist` だけ。全レベル同じ値）。
 * @property {string} [linkSuit] 放つ計算でジョーカーをつなぐスート（`suits` のどれか。その英雄の枠のジョーカーの札（札ごと。枠の英雄が決める。2人の英雄がいれば札ごとに別々に引く）はそのスートの札1枚として区切りに数え、数字の合計・札の +◯・4スートそろいには入らない。枠ごとのスートの並びは `heroes.js` の `heroLinkSuitsOf`、区切りの組み立ては `release.js` の `runsOf`（`computeRelease`・`columnCardTotals` が使う）。書かない英雄の札・空の枠は今のとおり区切りを切る。効き目 `income` の英雄では要る値で、札1枚として数えたうえで、英雄の量（`incomeAmounts`）がその区切りの合計に足される）。
 * @property {readonly number[]} [expNeeds] レベルごとの必要な経験値（累計）の並び（添字 0 がレベル 1）。経験値で育つ英雄だけが持ち、経験値で育つ英雄かはこの値を持つかだけで決める。Lv1 は 0 で、レベルの順に増え、レベルの上限の数だけ全部書く。
 */

/**
 * ジョーカーの設定。ジョーカーの戻る確率の表（`js/master/jokerReturns.js`）から `buildJoker` が組み立てる。
 * @typedef {Object} JokerSpec
 * @property {readonly number[]} returnChances 捨て札に行ってから山札を作り直した1回目・2回目…の、ジョーカーが山札に混ざる確率の並び（0〜1。表の `refill_count` の順の `chance`。回数が並びより多ければ最後の値）。
 */

/**
 * ルールの調整値。1つずつの数の値はマスターの定数の表から読む（`RULES` の組み立てを参照）。
 * @typedef {Object} Rules
 * @property {readonly string[]} suits スートの識別子。山札の並び順でもある。
 * @property {number} minRank 各スートのカードの最小の数字。
 * @property {number} maxRank 各スートのカードの最大の数字。
 * @property {boolean} rankWrap 列の一番上が minRank のとき maxRank を置けるか（数字の一周）。
 * @property {number} columnCount 列の数。
 * @property {number} handSize 控えの枠の数。
 * @property {number} jokerCount 英雄の枠1つの初めのジョーカーの枚数（1つ目の枠は ACT バフで増える分を `upgradeBoosts.js` の `jokerCountsOf` が足す）。
 * @property {number} visibleCount 山札で表向きに見える枚数。
 * @property {number} baseActions 1フェーズの基本の行動回数。
 * @property {readonly string[]} gauges ゲージの識別子。ゲージの並び順でもある。
 * @property {Readonly<Object<string, string>>} suitGauge スートの識別子から、加算先のゲージの識別子への対応。
 * @property {Readonly<{perCard: number, max: number}>} releaseBonus 放ったときの束の補正の係数。足す量 = min(max, perCard × (同じスートの区切りの枚数 − 1))、加算量 = 合計 + 足す量。
 * @property {number} allSuitsBonus 放った列に suits のすべてのスートが1枚以上あるとき、それぞれのゲージに足す量（0 で効果なし）。
 * @property {number} castleMaxHp 城の最大 HP（ゲーム開始時の HP でもある）。
 * @property {readonly string[]} strikeOrder 敵の攻撃が城より前に当たる自軍のゲージの並びの既定（行動が `strikeOrder` を持たないとき。今は盾だけ＝盾 → 城）。
 * @property {Readonly<Object<string, Readonly<EnemySpec>>>} enemies 敵の種類の識別子から、敵の種類の設定への対応（敵の基本データの表（`js/master/enemies.js`）の行の順が DEBUG タブの並びになる。★の候補の並びは `enemyPools` の並びで決まり、この順ではない。ゲーム全体の並びの設定は持たない。足す手順は先頭の「足すときに書き足す所（敵の種類）」を参照）。
 * @property {Readonly<Object<string, ReadonlyArray<Readonly<import('./enemyLines.js').EnemyLineRow>>>>} enemyLines 敵の種類の識別子から、その敵のせりふの行の並び（表の順）への対応（せりふの行がない敵はキーがない。敵のせりふの表から `buildEnemyLines` で組み立てる。引くのは `enemyLines.js` の `enemyLineRowsOf`）。
 * @property {readonly Readonly<ActSpec>[]} acts ACT の表（ACT の表（`js/master/acts.js`）の行の順が ACT1, ACT2, …。行の数が ACT の数で、最後の行が最後の ACT。ACT の数・番号で分岐する if は書かない。区切りを求めるのは `actPlace.js` だけ）。
 * @property {readonly string[]} actPools ACT の行の番号（`acts` と同じ順）から、その ACT が使う敵の排出テーブルの `id`（ステージの表の通常の行の `pool_id`）への対応。★の候補は `enemyPools[actPools[ACT の番号]]` から引く。
 * @property {readonly string[]} actBackdrops ACT の行の番号（`acts` と同じ順）から、戦闘の段の背景の識別子（ACT の表の `backdrop_id`。`js/looks/battleStageLooks.js` の `backdrops` のキー）への対応。
 * @property {ReadonlyArray<ReadonlyArray<Readonly<{star: number, percent: number}>>>} actBuffStars ACT の行の番号（`acts` と同じ順）から、ACT バフの★の割合（`{ star, percent }` の並び。★の小さい順。ACT バフの★の割合の表（`js/master/actBuffStars.js`）から `buildActBuffStars` で組み立てる）への対応。
 * @property {ReadonlyArray<ReadonlyArray<ReadonlyArray<Readonly<{star: number, onlyNew: boolean}>>>>} heroGifts ACT の行の番号（`acts` と同じ順）から、もらえる英雄を引く段の並び（段ごとに `{ star, onlyNew }` の並び。英雄が出ない ACT は空。もらえる英雄の表（`js/master/heroGifts.js`）から `buildHeroGifts` で組み立てる。引くのは `heroGift.js`）への対応。
 * @property {Readonly<Object<string, readonly string[]>>} enemyPools 敵の排出テーブルの `id` から、そのテーブルの敵の識別子の並びへの対応（並びが★の候補の並び。排出テーブルの表から `buildEnemyPools` で組み立てる）。
 * @property {Readonly<Object<number, Readonly<StarOrderSpec>>>} starOrders ★ごとの敵の並びの決まり（キーは★。並び方の名前はここに書き、最初の1体は定数の表から読む。ACT の `stars` に書く★は全部ここに書く）。
 * @property {readonly Readonly<StageSpec>[]} stageSpecs 通しの番号の順のステージの行（添字 ＝ 通しの番号 − 1。ステージの表から組み立てる。引くのは `stageSpecs.js` の `stageSpecOf` だけ）。
 * @property {Readonly<{widthMax: number, exitsMax: number}>} actMap ACT の地図の形の上限（`widthMax`＝1つの段の地点の数、`exitsMax`＝1つの地点から出る道の数。決まりは `actMap.js`）。
 * @property {readonly string[]} keptGauges フェーズをまたいで値を残すゲージの識別子。
 * @property {Readonly<{gauge: string, per: number, maxBonus: number}>} muscleConversion 力こぶの換算。gauge のゲージが per ごとに行動回数 +1、最大 maxBonus。per は、金貨を換える英雄が効く間は、換わる物（弓兵・罠）1つに換える量にも使う（この間は行動回数は増えない）。
 * @property {number} bowmanPower 金貨を換えた城の弓兵（`coinExchange.js`）1人の攻撃の量。
 * @property {Readonly<RageSpec>} rage 激昂（長引いた戦闘で敵の攻撃の量に倍率がかかる決まり）。
 * @property {Readonly<Object<string, Readonly<UpgradeOfferSpec>>>} upgradeOffers 3択の表の種類の識別子から表への対応（`'normal'`＝通常の3択、`'actBuff'`＝ACT バフ。3択の表（`js/master/upgradeOffers.js`）・枠の重みの表（`js/master/upgradeOfferSlots.js`）から `buildUpgradeOffers` で組み立てる。足す手順は先頭の「足すときに書き足す所（3択の表の種類）」を参照）。
 * @property {number} castleRepairPercent 城の修理で戻す、最大 HP に対する百分率（整数。量は切り捨て。定数の表の `castle_repair_percent`）。
 * @property {number} eliteBasePower 精鋭の能力の初めの値（精鋭1体のポイント = 1 + 能力）。
 * @property {number} eliteChanceTotalMaxPercent 道中と ACT バフを合わせた精鋭の確率の上限（百分率。定数の表の `elite_chance_total_max_percent`）。
 * @property {number} actionChanceTotalMaxPercent 道中と ACT バフを合わせた行動の発動率の上限（百分率。定数の表の `action_chance_total_max_percent`）。
 * @property {Readonly<ScoreItemsSpec>} scoreItems 点の項目の設定の表（キーは点の項目の識別子。書いた順が内訳の並び。足す手順は先頭の「足すときに書き足す所（点の項目）」を参照）。
 * @property {Readonly<Object<string, Readonly<UpgradeSpec>>>} upgrades 強化の種類の識別子から設定への対応（強化の表の行の順が一覧の並び。強化の表（`js/master/upgrades.js`）・強化の値の表（`js/master/upgradeValues.js`）から `buildUpgrades` で組み立てる。足す手順は先頭の「足すときに書き足す所（強化の種類）」を参照）。
 * @property {Readonly<Object<string, Readonly<HeroSpec>>>} heroes 英雄の種類の識別子から設定への対応（英雄の表の行の順が一覧の並び。英雄の表（`js/master/heroes.js`）・英雄のスキルデータの表（`js/master/heroSkills.js`）・英雄の姿の表（`js/master/heroForms.js`）から `buildHeroes` で組み立てる。足す手順は先頭の「足すときに書き足す所（英雄の種類）」を参照）。
 * @property {Readonly<{id: string, level: number}>} startHero 英雄の記録の初め（定数の表の `start_hero_id`（英雄の表にある英雄）・`start_hero_level`。保存がないとき、この英雄がこのレベルで解放済み・選ばれている。次のステージで今の英雄が選べないときに替わる英雄でもある。読み方は `js/rules/heroRecord.js`）。新しいゲームの英雄は記録の選んでいる英雄（`js/scenes/heroStore.js` の `recordedHeroPick`）で、`Game` に英雄を渡さないとき（中断データから戻すときの仮の初め）だけこれを使う。
 * @property {Readonly<Object<number, number>>} heroRestStages ★ → その★の英雄が出撃した後に休むステージの数（定数の表の `hero_rest_stages_star_<★>`。初めの英雄の★は 0 でなければ起動で Error）。
 * @property {Readonly<JokerSpec>} joker ジョーカーの設定（ジョーカーの戻る確率の表（`js/master/jokerReturns.js`）から `buildJoker` で組み立てる）。
 */

/**
 * 定数の表（`CONSTANTS`）の行の `value` を数として読む。
 * 既定値は持たない。引けない `id`（無い・`flag` が 0）の Error は `rowById` が出す。
 * @param {string} id 定数の表の行の `id`。
 * @returns {number} その行の `value`（数）。
 * @throws {Error} `id` の行が引けないとき（`rowById`）、`value` が数でないとき。
 */
function numberConstant(id) {
  const value = rowById(CONSTANTS, 'constants', id).value;
  if (typeof value !== 'number') {
    throw new Error(`constants: ${id} の value が数ではありません`);
  }
  return value;
}

/**
 * 定数の表（`CONSTANTS`）の行の `value` を真偽として読む。
 * 既定値は持たない。引けない `id`（無い・`flag` が 0）の Error は `rowById` が出す。
 * @param {string} id 定数の表の行の `id`。
 * @returns {boolean} その行の `value`（真偽）。
 * @throws {Error} `id` の行が引けないとき（`rowById`）、`value` が真偽でないとき。
 */
function booleanConstant(id) {
  const value = rowById(CONSTANTS, 'constants', id).value;
  if (typeof value !== 'boolean') {
    throw new Error(`constants: ${id} の value が真偽ではありません`);
  }
  return value;
}

/**
 * 定数の表（`CONSTANTS`）の行の `value` を文字として読む（ほかの表の `id` を指す値など）。
 * 既定値は持たない。引けない `id`（無い・`flag` が 0）の Error は `rowById` が出す。
 * @param {string} id 定数の表の行の `id`。
 * @returns {string} その行の `value`（文字）。
 * @throws {Error} `id` の行が引けないとき（`rowById`）、`value` が文字でないとき。
 */
function textConstant(id) {
  const value = rowById(CONSTANTS, 'constants', id).value;
  if (typeof value !== 'string') {
    throw new Error(`constants: ${id} の value が文字ではありません`);
  }
  return value;
}

/**
 * 英雄の記録の初めの英雄の識別子（定数の表の `start_hero_id`。英雄の表にある英雄であることを確かめてある）。`RULES.startHero.id` になる。
 * @type {string}
 * @throws {Error} 定数の表の `start_hero_id` が引けない・文字でないとき、英雄の表に無い（または `flag` が 0 の）英雄を指すとき（文に表 constants の行 start_hero_id を含む）
 */
const START_HERO_ID = textConstant('start_hero_id');
/**
 * 初めの英雄の英雄の表の行（定数の表の `start_hero_id` が指す行。★の休みの確かめに使う）。
 * @type {{ star: number }}
 */
const START_HERO_ROW = rowByRef(HEROES, 'heroes', START_HERO_ID, '表 constants の行 start_hero_id');
// 初めの英雄は、ほかに選べる英雄がないときの受け皿なので、出撃の後に休むと遊べなくなる。
if (numberConstant(`hero_rest_stages_star_${START_HERO_ROW.star}`) !== 0) {
  throw new Error(`表 constants の行 hero_rest_stages_star_${START_HERO_ROW.star} は、初めの英雄（表 constants の行 start_hero_id の ${START_HERO_ID}）の★なので 0 にしてください`);
}

/**
 * 排出テーブルの★の抽選の表から組み立てた、テーブルの `id` → ★の抽選の決まり（`RULES.acts` の `stars` と、`enemyPools` の組み立てに使う）。
 * @type {ReturnType<typeof buildPoolStars>}
 */
const POOL_STARS = buildPoolStars(ENEMY_POOL_DRAWS);

/**
 * 3択の表・枠の重みの表から組み立てた、3択の表の種類ごとの設定（`RULES.upgradeOffers` の値。種類の識別子 → 表）。ステージの表の `offer_kind` が指せる種類をこのキーで確かめるので、`RULES` の前に出している。
 * @type {ReturnType<typeof buildUpgradeOffers>}
 */
const OFFER_TABLES = buildUpgradeOffers(UPGRADE_OFFERS, UPGRADE_OFFER_SLOTS);

/**
 * ACT の表・ステージの表から組み立てた物（`RULES.acts`・`actPools`・`actBackdrops`・`stageSpecs` の元。`buildStages` を1回だけ呼ぶ）。
 * @type {ReturnType<typeof buildStages>}
 */
const STAGE_TABLES = buildStages(ACTS, STAGES, ENEMIES, POOL_STARS, Object.keys(OFFER_TABLES));

/**
 * 敵のスキルデータの表などから組み立てた敵の種類の設定（`RULES.enemies`。せりふの表の確かめもこれを読むので、`RULES` の前に出している）。
 * @type {ReturnType<typeof buildEnemies>}
 */
const ENEMY_SPECS = buildEnemies(ENEMIES, ENEMY_SKILLS);

/**
 * ゲームのルールの調整値（凍結済み）。
 * 1つずつの値（札と盤面・放つ計算・城・城の修理の割合・金貨のゲージ・弓兵の攻撃・精鋭・激昂・★ごとの最初の1体・英雄の記録の初め・英雄の休み（`heroRestStages`）・点の内訳の数）はマスターの定数の表から `id` で読む（各キーの `numberConstant`・`booleanConstant`・`textConstant` の呼び出しが、どの行かを示す）。
 * 移さない値: `suits`・`gauges`・`suitGauge`・`strikeOrder`・`keptGauges`・`muscleConversion.gauge`・`starOrders` の `order` は、ゲームの形を決める識別子の並びと対応・選び方の決まりの名前で、遊びの釣り合いの数ではない（変えるにはコードの直しが要る）のでここに書く。
 * `enemies` は敵の基本データの表（`js/master/enemies.js`）とスキルデータの表（`js/master/enemySkills.js`）から `buildEnemies` で組み立てる。
 * `enemyLines` は敵のせりふの表（`js/master/enemyLines.js`）から `buildEnemyLines` で組み立てる（`enemies` の行動の決まりで相手を確かめる）。
 * `acts`・`actPools`・`actBackdrops`・`stageSpecs` は ACT の表（`js/master/acts.js`）とステージの表（`js/master/stages.js`）から `buildStages` で組み立てる（`acts` の `stars` は排出テーブルの★の抽選の表（`js/master/enemyPoolDraws.js`）の `buildPoolStars` の答えから）。`enemyPools` は排出テーブルの中身の表（`js/master/enemyPoolMembers.js`）から組み立てる。
 * `actBuffStars` は ACT の表と ACT バフの★の割合の表（`js/master/actBuffStars.js`）から `buildActBuffStars` で組み立てる。
 * `heroGifts` は ACT の表ともらえる英雄の表（`js/master/heroGifts.js`）から `buildHeroGifts` で組み立てる。
 * `upgradeOffers` は3択の表（`js/master/upgradeOffers.js`）と枠の重みの表（`js/master/upgradeOfferSlots.js`）から `buildUpgradeOffers` で組み立てる（答えのキーの並びを `buildStages` の `offer_kind` の確かめに渡す）。`upgrades` は強化の表（`js/master/upgrades.js`）と強化の値の表（`js/master/upgradeValues.js`）から `buildUpgrades` で組み立てる。
 * `heroes` は英雄の表（`js/master/heroes.js`）・英雄のスキルデータの表（`js/master/heroSkills.js`）・英雄の姿の表（`js/master/heroForms.js`）から `buildHeroes` で組み立てる。`startHero` は定数の表の `start_hero_id`・`start_hero_level` で、`start_hero_id` は英雄の表にあることを確かめて持つ。`joker` はジョーカーの戻る確率の表（`js/master/jokerReturns.js`）から `buildJoker` で組み立てる。
 * `starOrders` の並び方の名前 `order` は選び方の決まりの名前（`stageOrder.js` の表で引く）で、最初の1体 `first` だけ定数の表から読む。
 * DEBUG は、組み立て後の `RULES` の凍結していない写し（`createDebugRules`）を書き換える。マスターの表そのものは書き換えない。
 * @type {Readonly<Rules>}
 */
export const RULES = Object.freeze({
  suits: Object.freeze(['sword', 'shield', 'potion', 'muscle']),
  minRank: numberConstant('min_rank'),
  maxRank: numberConstant('max_rank'),
  rankWrap: booleanConstant('rank_wrap'),
  columnCount: numberConstant('column_count'),
  handSize: numberConstant('hand_size'),
  jokerCount: numberConstant('joker_count'),
  visibleCount: numberConstant('visible_count'),
  baseActions: numberConstant('base_actions'),
  gauges: Object.freeze(['attack', 'defense', 'heal', 'muscle']),
  suitGauge: Object.freeze({
    sword: 'attack',
    shield: 'defense',
    potion: 'heal',
    muscle: 'muscle',
  }),
  releaseBonus: Object.freeze({
    perCard: numberConstant('release_bonus_per_card'),
    max: numberConstant('release_bonus_max'),
  }),
  allSuitsBonus: numberConstant('all_suits_bonus'),
  castleMaxHp: numberConstant('castle_max_hp'),
  strikeOrder: Object.freeze(['defense']),
  enemies: ENEMY_SPECS,
  enemyLines: buildEnemyLines(ENEMY_LINES, ENEMIES, ENEMY_SPECS),
  acts: STAGE_TABLES.acts,
  actPools: STAGE_TABLES.actPools,
  actBackdrops: STAGE_TABLES.actBackdrops,
  actBuffStars: buildActBuffStars(ACTS, ACT_BUFF_STARS),
  heroGifts: buildHeroGifts(ACTS, HERO_GIFTS),
  enemyPools: buildEnemyPools(ENEMY_POOL_MEMBERS, ENEMIES, POOL_STARS),
  starOrders: Object.freeze({
    1: Object.freeze({ order: 'motion' }),
    2: Object.freeze({ order: 'bag', first: textConstant('star_order_first_star_2') }),
    3: Object.freeze({ order: 'bag', first: textConstant('star_order_first_star_3') }),
  }),
  stageSpecs: STAGE_TABLES.stageSpecs,
  actMap: Object.freeze({ widthMax: numberConstant('act_map_width_max'), exitsMax: numberConstant('act_map_exits_max') }),
  keptGauges: Object.freeze(['muscle']),
  muscleConversion: Object.freeze({
    gauge: 'muscle',
    per: numberConstant('muscle_conversion_per'),
    maxBonus: numberConstant('muscle_conversion_max_bonus'),
  }),
  bowmanPower: numberConstant('bowman_power'),
  rage: Object.freeze({ fromTurn: numberConstant('rage_from_turn'), stepPercent: numberConstant('rage_step_percent') }),
  upgradeOffers: OFFER_TABLES,
  castleRepairPercent: numberConstant('castle_repair_percent'),
  eliteBasePower: numberConstant('elite_base_power'),
  eliteChanceTotalMaxPercent: numberConstant('elite_chance_total_max_percent'),
  actionChanceTotalMaxPercent: numberConstant('action_chance_total_max_percent'),
  scoreItems: Object.freeze({
    defeat: Object.freeze({
      base: numberConstant('score_defeat_base'),
      perStage: numberConstant('score_defeat_per_stage'),
    }),
    strong: Object.freeze({
      byStar: Object.freeze({
        1: numberConstant('score_strong_star_1'),
        2: numberConstant('score_strong_star_2'),
        3: numberConstant('score_strong_star_3'),
      }),
      boss: numberConstant('score_strong_boss'),
    }),
    turns: Object.freeze({
      base: numberConstant('score_turns_base'),
      perTurn: numberConstant('score_turns_per_turn'),
      min: numberConstant('score_turns_min'),
    }),
    combo: Object.freeze({
      cards: numberConstant('score_combo_cards'),
      points: numberConstant('score_combo_points'),
    }),
    noDamage: Object.freeze({ points: numberConstant('score_no_damage_points') }),
  }),
  upgrades: buildUpgrades(UPGRADES, UPGRADE_VALUES),
  heroes: buildHeroes(HEROES, HERO_SKILLS, HERO_FORMS),
  startHero: Object.freeze({ id: START_HERO_ID, level: numberConstant('start_hero_level') }),
  heroRestStages: Object.freeze({
    1: numberConstant('hero_rest_stages_star_1'),
    2: numberConstant('hero_rest_stages_star_2'),
    3: numberConstant('hero_rest_stages_star_3'),
  }),
  joker: buildJoker(JOKER_RETURNS),
});
