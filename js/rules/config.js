/**
 * 責務: ルールの調整値 `RULES` を組み立てて凍結して持つ設定ファイル（ルール層）。1つずつの値（札と盤面・放つ計算・城・金貨のゲージ・精鋭・激昂・★ごとの最初の1体・点の内訳の数）はマスターの定数の表（`js/master/constants.js`）から `masterRows.js` で読み、マスターを import するのはこのファイルだけ（ほかは `RULES` かその写しを読む）。
 * まだマスターへ移していない値（敵の種類・ACT の表・★ごとの並び・ステージの加算・3択の表・城の修理の割合・強化の種類・英雄の種類・英雄の記録の初め・ジョーカー）と、ゲームの形を決める識別子の並びと対応（スート・ゲージ・スートとゲージの対応・当たる順の既定・残すゲージ・金貨のゲージ）はここに書く。
 */
/**
 * 足すときに書き足す所（敵の種類）:
 * 敵の種類は識別子で引く表に1行ずつ足す（敵の種類の識別子で分岐する if は書かない）。
 * - ルール層:
 *   - `js/rules/config.js` の `enemies` に1行（識別子・名前・★・最大 HP・行動の決まり `behavior`）。書いた順の意味は `Rules` の `enemies` を参照。
 *   - 防御を持つ敵のときは、その行に `defense` を書く（どの敵が持つかは `EnemySpec` の `defense` を参照）。
 *   - 1体が複数のポイントを受け持つ群れの敵のときは、その行に `unitPoints` を書く（値と HP・攻撃・防御の幅の書き方は `EnemySpec` の `unitPoints` を参照）。
 *   - 行動の決まりが新しいとき・行動の形が新しいときは、`js/rules/enemyBehaviors.js` の先頭の「足すときに書き足す所（行動の決まりの種類）」を参照。
 *   - 行動の決まりが新しいときは、さらに次の表に書き足す（既にある行動の決まりで敵を足すときは書き足さない）:
 *     - `js/rules/debugIntents.js` の `INTENT_TABLE` に1行（`behavior.type` で引く）。
 *     - `js/rules/debugRuleItems.js` の組み立てに項目（`BEHAVIOR_ITEMS` は `behavior.type` で引く）。必要なときは `js/rules/debugRules.js` の `VALIDATORS`・`js/scenes/debugRuleSliders.js` の `RULE_SLIDERS`・`js/view/debugText.js` の項目名・時期。
 *     - `js/view/debugText.js` の `INTENT_CHOICE_TEXT` に新しい行動の識別子ごとに1行（キーは行動の識別子）。
 *   - 新しい行動の中の種類（`variant`）を使うときは、`js/looks/intentLooks.js` の `actions` に1行（予告の札の絵）と `js/view/battleText.js` の `VARIANT_LABELS` に1行（量の代わりの文字を札に出すなら `BADGE_LABELS` にも）。予告の出す側の分け方を変えるときは `js/view/intentParts.js`。
 *   - 行動の `kind` が新しいときは、`js/rules/battle.js`（`kind` ごとの出来事・攻撃の量の分岐）と、`js/rules/suspendData.js` の `INTENT_KINDS` と `SUSPEND_VERSION`。画面側は `js/looks/intentLooks.js` の `actions`（`kind` で引く行）・`js/view/battleText.js` の `ACTION_LABELS`（量を出さない `kind` なら `AMOUNTLESS_KINDS` にも）、出す側の分け方を変えるときは `js/view/intentParts.js`。
 *   - ターンをまたいで持つ新しい敵の状態・予告への付け足し・攻防への新しい入力（行動の属性＝予告の行動ごとに決まる値（`kind`・`amount`・`defense`・`strikeOrder`・`evade` のようなもの）は `js/rules/enemyBattle.js` の `resolveEnemyBattle` の `enemyAction` と `js/rules/battle.js` の `BattleInput.enemyAction` に足し、敵の状態・設定から作る仕組みごとの入力は後ろの `BATTLE_INPUTS` に1行）（当たる順に盾以外を持つ行動を子・亡者を持つ敵に使うときは、`battle.js` の子の分・亡者の数え（盾の受け止めだけで数える）を見直す）・攻防の後の敵の状態のときは、`js/rules/combatants.js` の `createEnemy`（初期値）・`js/rules/enemyTurn.js` の `TURN_ADVANCES`（ターンの始まりに進める状態。行は `{ key, advance }`）・`INTENT_ADDITIONS`（予告への付け足し。行は `{ add }`）・`js/rules/enemyBattle.js` の `BATTLE_INPUTS`（攻防の計算への入力。行は `{ key, input }`）・`AFTER_BATTLE`（攻防の後の敵の状態。行は `{ key, after }`）・`js/rules/enemyCamp.js` の `RELEASE_ADJUSTS`（陣地の兵（ゲージ・精鋭）へ及ぼす放つ結果の補正。行は `{ key, adjust }`）・`TURN_START_TROOPS`（ターンの頭に陣地へ戻す兵。行は `{ key, back }`）に1行ずつ（と仕組みのモジュール・`battle.js`・`suspendData.js` の確かめ）。`Game.js` は `Object.assign` で返った項目をそのまま `enemy` に入れるので、書き足さない。
 * - 魅了（小）（攻防の頭に陣地の兵を奪う仕組み）を持つ敵を足すとき（上の各行に加えて）:
 *   - 設定は行動の決まりの `beguile`（確率・人数・奪うゲージの順 `order`。今は `lure` だけが読む）。攻防・中断データ・演出は書き足さない（`SUSPEND_VERSION` は上げない）。
 *   - `lure` 以外の行動の決まりに付けるときは、その決まりの `planNext` で `rollBeguile`・`beguiledAction` を呼び、`js/rules/debugIntents.js` の `INTENT_TABLE`・`js/rules/debugRuleItems.js` の `BEHAVIOR_ITEMS`（`beguileItems`）にも足す（設定だけ足しても何も起きない）。
 * - ★の種類:
 *   - ★2・★3の敵を足すときは、`enemies` に1行（★ `star: 2` / `3`）足すだけでその★の袋に入る（袋の大きさが増え、同じ日付でも★2・★3の並びが変わる）。
 *   - 最初に出る敵を変えるときは、`starOrders` のその★の行の `first` を変える（`enemies` にあり、★が同じ敵であること。違えば Error）。
 *   - ★の種類（★4 など）を足すときは、`starOrders` にその★の1行（項目は `StarOrderSpec` を参照）と、使う ACT の `acts[i].stars.draws` に1行（項目は `StarDrawSpec` を参照）と、`js/view/debugText.js` の `RULE_ITEM_TEXT` に項目名 `riseStar{★}` の1行（DEBUG の上がる量の項目は設定から組み立てる）と、`js/master/constants.js` の定数の表に `score_strong_star_{★}` の1行と、`js/rules/config.js` の `scoreItems.strong.byStar` の組み立てにその★の1つ（表にない★の点は `ScoreItemsSpec` の `strong` を参照）。どの★の敵もいない設定は、その★が当たったステージで Error。
 * - ボスを足すとき:
 *   - `enemies` に `boss: true`・★なしの1行（★の抽選・袋には入らない）と、ACT の表 `acts[i].boss` にその識別子。ACT バフの英雄の枠に英雄を出すなら、その行に `offerHeroes`（`heroes` の識別子の並び。意味は `EnemySpec` の `offerHeroes`）。
 *   - 絵・見え方・音はほかの敵と同じ行（スプライト・`ENEMY_LOOKS`・`ENEMY_ATTACK_SE`）。強敵の点は定数の表の `score_strong_boss`（`scoreItems.strong.boss`）。行動の決まりを差し替えるときは、その行の `behavior` だけ（新しい行動の決まりなら上のルール層の行に従う）。
 * - 絵:
 *   - 絵の敵・群れの敵とも、`js/view/spriteView.js` の `SPRITE_IDS` と `SPRITE_TABLE`（ユニットの絵の行は範囲を持たず `sprite` と `unit: true` だけ）と `assets/sprites/` のスプライトが要る（`js/view/spriteView.js` の先頭の「足すときに書き足す所（スプライト）」を参照）。
 * - 見え方:
 *   - `js/looks/enemies/` に敵の種類のファイルを1つ（形は `js/looks/enemyLooks.js` の `EnemyLook`）と、`js/looks/enemyLooks.js` の `ENEMY_LOOKS` に1行。`figure`・`horde`・`minion`・`siege`・`show`・`intent` を全部書き、持たない項目は `null`（`intent` は必須）。
 *   - `intent` は予告の札の並び（`{ cards: [...] }`。形は `js/looks/enemyLooks.js` の `IntentLook`、読み方は `js/view/intentCards.js` の `intentCardsOf`）。子を持たない敵の `cards` は `[['attack', 'defense'], ['mark'], ['siege']]`、子・亡者を持つ敵の `cards` は `[['attack', 'minions'], ['defense'], ['mark'], ['siege']]`（例は `js/looks/enemies/goblins.js`・`slime.js`）。
 *   - `show` は必須（`body`・`attacks`（`js/anim/enemyShows.js` の `ATTACK_SHOWS` の名前）・`heavy`・`charge`・`hordeCharge`・`dents`・`swordsReturn`・`pace`・`dash`（駆け寄る見せ方（`js/anim/enemyShows.js` の `ATTACK_SHOWS` で `dashes` が真の見せ方。今は `dash`・`swoop`）を使う敵だけ値、ほかは `null`）・`flight`（飛ぶ見せ方を使う敵だけ値、ほかは `null`））。
 *   - 絵の敵は `figure`（項目は `js/looks/enemyLooks.js` の `FigureLook`。体の枠の `width`・`height` と、`shieldMax`・`shieldCount` も書く。溜める敵でなければ `shieldMax`・`shieldCount` は `null`）、群れの敵は `horde`（`skin` と `place`。標準の大きさと範囲なら `place: null`。`place.bands` が真なら親の絵の上下の帯に並べ `area: null`）。
 * - 音:
 *   - `js/scenes/soundCues.js` の `ENEMY_ATTACK_SE` に1行（任意。戦闘の曲は敵によらない `js/audio/soundConfig.js` の `BATTLE_BGM` なので敵ごとには足さない）。
 *   - `js/audio/soundConfig.js` の `ENEMY_HIT_RATE` に1行（任意。当たりの音の高さ。表になければ 1）。
 * - 敵情報（プレイ中のメニューの「敵情報」タブ）:
 *   - `js/view/enemyInfoText.js` の `ENEMY_GUIDES` に1行（必須。キーは `enemies` と一致させる。行動の説明の行で、設定の数値は書かない）。強さの行・絵は設定と見え方から決まるので書き足さない。
 * - 親と子を持つ敵（猪の親子のように、1体の敵が親の絵と子の群れを持つ敵）を足すとき（上の各行に加えて。親子かどうかは設定の `brood` があるか、状態では `enemy.parts` が `null` かで決まる）:
 *   - `enemies` の行に `brood`（`childPercent`・`hitOrder`。意味は `EnemyBroodSpec` を参照）を書く。並びの組を既存の敵と同じにするなら `motion`（意味は `EnemySpec` の `motion` を参照）を書く。
 *   - 見え方は `show.body: 'brood'`、親は `figure`、子は `horde`（`place.area.h` は任意）。
 *   - 親と子の HP から `enemySituationOf(parts)`（`js/rules/enemyParts.js`）が決める局面（`together`＝子がいる間・`enraged`＝怒り（親だけ）・`young`＝子だけ）を局面ごとの行動の決め方に使うときは、`js/rules/behaviors/brood.js` の `planNext(behavior, state, random, unit, situation)` で同じファイルの局面ごとの表（`BROOD_PLANS`）を引く（局面は `enemyTurn.js` の `planEnemyTurn` が渡す）。`js/rules/debugIntents.js` の `ids(behavior, situation)` で局面ごとの選択肢を返す（枠の数は `debugControls.js` が局面ごとの最大で数える）。局面の数・識別子を変えるときは `ENEMY_SITUATIONS`。
 *   - 体の準備・当たりは `js/anim/enemyBody.js` の `BODY_SETUPS`・`BODY_HITS` の `brood` の行（子の当たりは群れ、親の当たりは絵）で、攻防の出来事 `enemyDamage.parts` の順に当たる先（`part`）ごとの段 `enemyHit` にする（`js/anim/battleSteps.js`）。演出は量を計算し直さない。
 *   - 画面が敵の HP を読むときは `js/view/bodyHp.js` の `hordeHpOf`（子）・`figureHpOf`（親）を使う（親子でない敵は `hp`）。始まりの場面のアイコン・結果の画面・メニューの敵情報タブの敵の絵（`js/view/enemyPortrait.js`）は、見え方の `figure` と `horde` の両方があれば、親の絵の前に子を数体描く。
 *   - 中断データ: 親と子を持つ敵は `parts` を保存する（`js/rules/suspendData.js`。形の確かめは `isEnemyPartsShape`）。`brood` を足す・外すだけでは `SUSPEND_VERSION` は上げない。
 * - 次のターンに持ち越す攻撃のユニット（子。スライムの子スライムのように）を持つ敵を足すとき（上の各行に加えて。子を持つかは設定の `split` があるか（`js/rules/enemySplit.js` の `hasMinions`。亡者の敵は `raise`）で決まる）:
 *   - `enemies` の行に `split`（`percent`。意味は `EnemySplitSpec` を参照）を書く。子を足す行動の決まりは要らない（ふつうの攻撃の行動に上乗せされる。例は `enemies` の `slime` の行）。
 *   - DEBUG の項目（分裂の割合。`js/rules/debugRuleItems.js` の `splitItems`）・子の数のボタン・攻防・中断データは設定から組み立てるので書き足さない。
 *   - 子の名前は `js/view/battleText.js` の `MINION_LABELS` に1行（始まりの文字の「+子スライム 8」）。
 *   - 見え方は `figure` と `minion`（`intent` は子を持つ敵の並び。子の絵と大きさ。待つ場所は絵の矩形と当たる高さから決まる上下の帯で、余白は `js/looks/battleStageLooks.js` の `minion.bandMargin`）。`horde` は `null`（書くと群れの敵として描かれる）。`show.swordsReturn` は `false`。
 *   - 子のスプライトは `js/view/spriteView.js` の `SPRITE_IDS`・`SPRITE_TABLE` と `assets/sprites/`（手順は `js/view/spriteView.js` の先頭の「足すときに書き足す所（スプライト）」を参照）。
 *   - 中断データ: 子の数 `minions` の形の確かめは `enemySplit.js` の `isEnemyMinionsShape`。子を持つ敵を足すだけでは `SUSPEND_VERSION` は上げない。
 * - 死んだ兵を次のターンの攻撃に足す敵（ネクロマンサーの亡者）を足すとき（子を持つ敵の手順と同じく、持つかは設定の `raise: true` があるか（`hasMinions`）で決まる。子を持つ敵との違いは次のとおり）:
 *   - `enemies` の行に、`split` ではなく `raise: true` を書く（子の割合の `percent` は要らない。亡者の意味は `EnemySpec` の `raise`、数え方は `js/rules/enemyRaise.js` を参照）。子を足す行動の決まりは要らない（例は `enemies` の `necromancer` の行。`defense` は上のルール層の行のとおり）。
 *   - DEBUG の子の数のボタン（「子・亡者 +5」「子・亡者を 0 にする」）・攻防・中断データは設定から決まる（`hasMinions`）ので書き足さない。DEBUG の項目（分裂の割合）は `split` を持つ敵だけで、亡者の敵にはない。
 *   - 亡者の名前は `js/view/battleText.js` の `MINION_LABELS` に1行（始まりの文字の「+亡者 8」）。
 *   - 見え方は子と同じく `figure`・`minion`（`horde` は `null`。`intent` は子を持つ敵の並び）。本体に当たった剣を城へ帰すなら `show.swordsReturn: true`。
 *   - 亡者のスプライトは `js/view/spriteView.js` の `SPRITE_IDS`・`SPRITE_TABLE` と `assets/sprites/`（手順は `js/view/spriteView.js` の先頭の「足すときに書き足す所（スプライト）」を参照）。
 *   - 死んだ兵が亡者に変わる見せ方（`js/anim/raiseShow.js`）は、段の出来事の `raised`・`raisedByMinions` があれば自動で働くので、敵ごとの行は要らない。子スライムの「敵の足元から生まれる」見せ方（生まれ出る位置 `hatch`）は使わない。
 *   - 中断データ: 亡者の数も子の数 `minions` に入るので、亡者の敵を足すだけでは `SUSPEND_VERSION` は上げない（形の確かめは `isEnemyMinionsShape` が `hasMinions` で行う）。
 * - ターンをまたいで防御を溜める敵（ゴーレムのように）を足すとき（上の各行に加えて。ふつうの敵（防御は予告の `defense` だけで、攻防の後に余りは消える）との違いは、攻防の後に余った防御を溜めとして次のターンへ持ち越すことだけ。持ち越すかは設定の `carryDefense: true`（`js/rules/enemyStock.js` の `carriesDefense`）で決まる）:
 *   - `enemies` の行に `carryDefense: true` を書く（意味は `EnemySpec` の `carryDefense` を参照）。溜めを攻撃に移す行動（体当たり）は、行動を作る関数（`js/rules/enemyActions.js`）が `spendStock: true` を付ける（`tackleAction` の要領）。
 *   - 溜めを予告に付ける所は `js/rules/enemyTurn.js` の `INTENT_ADDITIONS` の1行目（`stockedIntent`）、攻防の後の溜めを `enemy.defenseStock` に入れる所は `js/rules/enemyBattle.js` の `AFTER_BATTLE` の `defenseStock` の行（`stockAfterBattle`）で、どちらも `Game.js` には書き足さない。攻防・中断データ・DEBUG の溜めのボタンは設定から決まる（`carriesDefense`）ので書き足さない。
 *   - 行動の決まりが新しいときは、`js/rules/enemyBehaviors.js` の先頭の「足すときに書き足す所（行動の決まりの種類）」に従う（防御は行動が持つ量と溜めから決まるので、`defense` は書かない）。
 *   - 見え方は `figure.shieldMax`（印の上限）・`figure.shieldCount`（数字の位置）に値を書く。`show` に体当たりの駆け寄り（`attacks` の `dash` と `show.dash` の値）・大きな一撃 `heavy`・ための動き `charge` を書く。
 *   - 音は体当たりだけ鳴らす例がある（`js/scenes/soundCues.js` の `ENEMY_ATTACK_SE.golem`）。
 *   - 中断データ: 敵の `defenseStock`・予告の `stock`・`spendStock` の形の確かめは `enemyStock.js` の `isEnemyStockShape`。持ち越す敵を足すだけでは `SUSPEND_VERSION` は上げない。
 * - 攻城兵器（敵の HP と別の HP を持つもの）を持つ敵を足すとき（上の各行に加えて。ふつうの敵との違いは、剣の当たる順が「敵の防御 → 兵器 → 本体」になることと、兵器が攻防の最後（修理の後）に撃つ（ふつうの「敵の攻撃が先」の例外）ことだけ。持つかは設定の `siege`（`js/rules/enemySiege.js` の `hasSiege`）で決まる）:
 *   - `enemies` の行に `siege`（`hp`・`power`・`firstTurn`・`interval`・`fuse`）を書く。行動の決まりは要らない（どの行動の決まりの敵にも付けられる。例は `enemies` の `imperials` の行）。
 *   - 攻防・中断データ・DEBUG の項目とボタンは設定から決まる（`hasSiege`）ので、`battle.js`・`Game.js`・`suspendData.js` は書き足さない（兵器の行は `enemyTurn.js` の `TURN_ADVANCES`・`enemyBattle.js` の `BATTLE_INPUTS`／`AFTER_BATTLE` の `siege` の行にあり、設定から決まる）。DEBUG のルールの値の項目（兵器の項目）は `debugRuleItems.js` の `siegeItems` が設定から組み立てる。
 *   - 兵器の絵が新しいときは、`js/view/spriteView.js` の `SPRITE_IDS`・`SPRITE_TABLE` と `assets/sprites/`（手順は `js/view/spriteView.js` の先頭の「足すときに書き足す所（スプライト）」を参照）。
 *   - 見え方は `siege`（絵・中心 x・高さ・当たる位置・石の出る位置。`null` なのに兵器を持つ敵を描くと Error）。群れの敵なら `horde.place` で兵器の場所を空けるように群れの範囲と陣地を決める。`show` はふつうの敵と同じ（兵器の撃つ段は `js/anim/enemyShows.js` の `SIEGE_SHOW` で全敵共通）。
 *   - 音: `js/scenes/soundCues.js` の `BATTLE_CUE_SE`（`siegeHit`・`siegeFire`）は全敵共通で、敵ごとの行は要らない。
 *   - 中断データ: 兵器の状態 `siege` の形の確かめは `enemySiege.js` の `isSiegeShape`。兵器を持つ敵を足すだけでは `SUSPEND_VERSION` は上げない。
 * - 毎ターン駆けつけて溜まる軍勢（敵の HP と別の兵）を盾にする敵を足すとき（上の各行に加えて。例は `enemies` の `emperor` の行。ふつうの敵との違いは、剣の当たる順が「敵の防御 → 軍勢 → 兵器 → 本体」になることと、駆けつける軍勢が毎ターン溜まることだけ。持つかは設定の `legion`（`js/rules/enemyLegion.js` の `hasLegion`）があるかで決まる）:
 *   - `enemies` の行に `legion`（`arriveRange`・`capPercent`・`linePercent`。意味は `EnemyLegionSpec` を参照）を書く。行動の決まり `muster`（ふつうの攻撃・総攻撃の構え・総攻撃。`js/rules/behaviors/muster.js`）の設定は `behavior`（`attackRange`・`rallyChance`・`rallyPercent`）。軍勢を持つ敵の行動の決まりは `planNext` の7番目の引数 `legion`（駆けつけた後の `LegionView`）を読める。防御（`defense`）・`brood` は持たない。
 *   - 軍勢の数え（駆けつける数・上限と線・攻めてくる人数・剣が軍勢に当たる量・攻防の後の人数）は `js/rules/enemyLegion.js` だけ。攻防（`js/rules/enemyBattle.js` の `BATTLE_INPUTS`／`AFTER_BATTLE` の行 `legion`。当たる順「敵の防御 → 軍勢 → 兵器 → 本体」は `js/rules/battle.js`）・ターンの始まり（`js/rules/enemyTurn.js` の `TURN_PREPARES`）・`js/rules/Game.js`（`legionView`）・中断データ（版 23 で足したので、使う敵を足すだけでは `SUSPEND_VERSION` を上げない。形の確かめは `js/rules/enemyLegion.js` の `isLegionShape` で、`js/rules/suspendData.js` の `FIELDS.enemy.check` から呼ばれる）・DEBUG の軍勢のボタンと項目（設定から決まる）は書き足さない。
 *   - 見え方は `figure`（皇帝の絵。`legionCount` に「軍勢 N」の位置）と `horde`（`skin`＝軍勢の兵の絵・`attackSkin`＝剣の兵の絵・`place.bands: true`）、`show.body: 'legion'`・`show.attacks.onslaught: 'sortie'`・`show.heavy`・`show.charge`（総攻撃・構え）。予告の札の `intent.cards` に部分 `rally`（構えの人数）。
 *   - 総攻撃の見せ方・軍勢に当たる段・軍勢の数字の演出は `js/anim/legionShow.js`・`js/anim/legionArrival.js`・`js/view/legionCountView.js` が全敵共通で受け持つので、敵ごとの行は要らない。音は `js/scenes/soundCues.js` の `ENEMY_ATTACK_SE`（任意）。
 * - 敵の攻撃が当たる順（城より前に受け止める自軍のゲージの並び）・空振りを持つ行動を足すとき（例は `enemies` の `griffon` の行。行動の決まりが新しいときは上のルール層の行に従う）:
 *   - 当たる順は行動の形の `strikeOrder`（行動を作る関数が設定から写す。`js/rules/enemyActions.js` の `swoopAction` の要領）。持たない行動は `RULES.strikeOrder` の並びで当たる。空振り（このターンは自軍の剣が当たらない）は行動の形の `evade: true`（`takeoffAction` の要領）。
 *   - 攻防の計算（`js/rules/battle.js`）・入力（`js/rules/enemyBattle.js`）・中断データ（`js/rules/suspendData.js`）は書き足さない（使う行動を足すだけでは `SUSPEND_VERSION` は上げない）。並び [盾] 以外で子・亡者を持つ敵に使うときの見直しは、上のルール層の「攻防への新しい入力」の行の括弧書きを参照。
 *   - 予告の札は見え方の `intent.cards` に部分 `strikeOrder` を書く（始まりの文字の当たる順・空振りの文字は予告の項目から自動で付く）。
 *   - 演出は、盾以外の受け止めは段 `strikeIntercept`（打撃）、空振りの行動のターンは飛び去る・舞い戻る（見え方の `show.flight` が要る）、急降下は見せ方 `swoop`（`show.dash` と `show.flight`）。
 * - 陣地の兵を石にする（ターンをまたいで陣地に残る兵を持つ）敵を足すとき（上の各行に加えて。例は `enemies` の `basilisk` の行。持つかは設定の `petrify` があるかで決まる）:
 *   - `enemies` の行に `petrify`（`stoneTurns`・`crackGauge`。意味は `EnemyPetrifySpec` を参照）を書く。石化の行動は行動の形の `petrify: true`（`js/rules/enemyActions.js` の `gazeAction` の要領）。
 *   - 石像の計算（`js/rules/enemyStone.js`）・攻防（`js/rules/battle.js`・`js/rules/enemyBattle.js` の行 `stone`）・陣地の兵の呼び合わせ（`js/rules/enemyCamp.js` の行 `stone`）・`js/rules/Game.js`・演出（`js/anim/stoneShow.js`）は書き足さない（表の行 `stone` は全敵共通）。
 *   - 音: `js/scenes/soundCues.js` の `BATTLE_CUE_SE.petrify` は全敵共通で、敵ごとの行は要らない。
 *   - 中断データ: 石像の状態 `stone` の形の確かめは `enemyStone.js` の `isStoneShape`。石化を持つ敵を足すだけでは `SUSPEND_VERSION` は上げない。
 *   - 予告の札は見え方の `intent.cards` に部分 `vanish`（石像の消える数）、添え文字は `omen` と `js/view/battleText.js` の `OMEN_LABELS`・`VARIANT_NOTES`。視線の前のための動きは、見え方の `show.charge` に中の種類を書く。
 * - 首ごとに噛む先を持つ（首の数が HP から決まり、敵の HP を戻す）敵を足すとき（上の各行に加えて。例は `enemies` の `hydra` の行。持つかは設定の `heads` があるかで決まる）:
 *   - `enemies` の行に `heads`（`EnemyHeadsSpec`。首ごとの狙いの並び）を書く。首ごとの量の行動は行動の形の `bites`（`js/rules/enemyActions.js` の `volleyAction` の要領）、全回復の準備は `regenIn`（`regrowAction` の要領）。
 *   - 次は書き足さない（首を持つかは設定の `heads` で決まる）: 首の計算・噛む先・受け止めた量の首ごとへの割り振り・全回復（`js/rules/enemyHeads.js`。ゲージごとの受け止めの量は `js/rules/enemyStrike.js` の `absorbStrike`）、攻防（`js/rules/battle.js`・`js/rules/enemyBattle.js`）、`js/rules/Game.js`（`enemyHeads`・`biteTargets`）、中断データ（版 15 で足したので、使う敵を足すだけでは `SUSPEND_VERSION` を上げない）、演出（`js/anim/headShow.js`・首ごとの数字の段の写し `js/anim/battleSteps.js`）。
 *   - 見え方は `figure.heads`（首の絵・高さ・伸びる量・首ごとの付け根）。予告の札は `intent.cards` に部分 `bites`（首ごとの噛む先と量）・`regen`（準備の文字と「全回復まで」）。
 *   - 首ごとの量の行動は、子・亡者・石化と組み合わせない。
 * - 列に印を付ける敵を足すときは、`js/rules/columnMarks.js` の先頭の「足すときに書き足す所（列の印の種類）」を参照。
 */
/**
 * 足すときに書き足す所（ACT）:
 * ACT の区切りは `acts` の行だけで決まる（ACT の数・番号で分岐する if は書かない。区切りを求めるのは `js/rules/actPlace.js` だけ）。
 * - ACT を足す・ステージ数を変える・ACT ごとの道中の★を変える・ボスを変えるのは、`js/rules/config.js` の `acts` の行を足す・直すだけ（ルール層ではそれだけ。画面の側の背景の表は次の行。項目は `ActSpec`・`ActStarsSpec` を参照）。
 * - ACT を足すときは、戦闘の段の背景の表 `js/looks/battleStageLooks.js` の `backdrops` にも同じ順で1行（書き足さないと、表より先の ACT は最後の行の背景で描く。背景の絵を足すときは `js/view/spriteView.js` の先頭の「足すときに書き足す所（スプライト）」）。
 * - DEBUG の上がる量の項目は設定から組み立て、ACT のボタンの行き先は表から求めるので、どちらも書き足さない。
 * - 中断データは表の外のステージの番号を読み捨てる。表の中の番号のまま表（ステージ数・★）を変えると保存した敵と並びが食い違うので、表を変えたら `js/rules/suspendData.js` の `SUSPEND_VERSION` を上げるか確かめる。
 */
/**
 * 足すときに書き足す所（強化の種類）:
 * 強化の種類は識別子で引く表に1行ずつ足す（強化の識別子で分岐する if は書かない）。DEBUG タブの「{名前} を取る（今 N 回）」のボタン・メニューの「強化」タブ（行は `status` から）・3択の抽選・中断データの強化の回数の確かめは、設定の一覧（`upgrades`）から組み立てるので書き足さない。
 * - ルール層の設定:
 *   - `js/rules/config.js` の `upgrades` に1行（`slot`・`weight`・`effect` と、効き方が使う値。項目の意味と、どの効き方がどの値を使うかは `UpgradeSpec` を参照）。
 *   - 出す条件をほかの強化に結びつけるときは、`after` か `requires` にその識別子を書く（意味は `UpgradeSpec` の `after`・`requires`、例は `upgrades` の精鋭の能力の行を参照）。
 *   - 新しい枠に入れるときは、出したい表（`upgradeOffers` の行）の `slots` に枠と重みを足し（書かない表には出ない）、`js/view/upgradeText.js` の `UPGRADE_SLOT_TEXT` に枠の名前を足す。
 *   - 兵士の枠（`slot: 'troop'`）は `upgradeOffers` の表の `slots`（重み 1）と `UPGRADE_SLOT_TEXT`（「兵士」）にすでにあるので枠の足しは要らない。精鋭の確率・能力の行（効き方 `eliteChance`・`elitePower`）は、同じ兵のゲージ（`attack`・`defense`・`heal`）の確率の行・能力の行を1つずつにする前提（`preview`・`status` が自分の行の取った記録とゲームの合計を読む）で、3つのゲージはすでに使われているので、同じゲージに行を足してはならない。足せるのは新しい兵のゲージ（新しい種類の自軍の兵）を足すときだけで、そのときは `upgrades` に確率の行と能力の行の2行（`gauge` は新しいゲージ。能力の行は `requires` に確率の行）と、`js/view/upgradeText.js` の `UPGRADE_TEXTS` に2行（`eliteChanceText(名前)`・`elitePowerText(名前)`）に加え、`OWN_KINDS`・`TROOP_LOOKS`・`waitingElites` の形などの手直しと、見直し先（下の「新しい効き方が見た目や攻防に関わるときは」の行）が要る。
 * - 文字:
 *   - `js/view/upgradeText.js` の `UPGRADE_TEXTS` に1行（`name`・`choice(value, preview)`＝選択肢の見出しと説明・`taken(row)`＝「強化」タブの行。引数 `row` は `{ count, amount, value, limit }`（ルール層の `UpgradeRow` と同じ形。`value`・`limit` は効き方の `status` の値）。取っていない行・出さない行は `takenUpgradeLines` が作る）。キーは `upgrades` と一致させる。前後の値は `preview` が返した値（任意の `left`・`cards`・`actions` も）を並べるだけにする。
 * - 効き方:
 *   - 効き方が既存の種類（`js/rules/upgradeEffects.js` の `UPGRADE_EFFECTS` にある種類）ならここは要らない。新しい効き方のときは、`js/rules/upgradeEffects.js` の先頭の「足すときに書き足す所（強化の効き方の種類）」を参照。
 * - ゲームの状態:
 *   - 効き方の `take` が `game.upgrades` 以外のゲームの状態を持つとき（例: `battleActions` が `game.battleActionBonus` を持つ）は、その状態を `Game` に足し、`js/rules/suspendData.js` の `FIELDS` にその1行（`save`・`check`・`load`）と `SUSPEND_VERSION` の更新も足す。消す時点（`battleActionBonus` は `beginUpgradeChoice` で 0）と、`untake` での戻しも書く。
 * - 新しい効き方が見た目や攻防に関わるときは（自動兵士のように陣地・兵に出す、札の +◯・行動のゲージの右の表示・控えの枠の配置のように盤面に出すなど）:
 *   - その見せ方を別に足す（強化の一覧だけでは足りない）。兵士の枠の強化（精鋭）は、陣地の青い兵（`troopView.js`・`campTroops.js`・`releaseShow.js`）・人数の表示の「+◯」（`troopCountView.js`・`boardView.js`）・山札の角（`deckView.js`）・攻防のポイントでの消し合い（`troopRoster.js`・`enemyBody.js`・`enemyAttacks.js`・`impactLog.js`・`battleTimeline.js`・`troopCounter.js`）・中断データの `elites` まで関わるので、精鋭と同じ見せ方で新しい種類の兵を足すときは、これらも見直す。
 */
/**
 * 足すときに書き足す所（3択の表の種類）:
 * - 3択の候補の表は `upgradeOffers` の行（`normal`・`actBuff`）で、表の種類で分岐する if は書かない。抽選の入口は `js/rules/upgradeOffer.js` の `drawUpgradeOffer` で、強化は `drawUpgradeChoices` が表だけを替えて同じ手続きで引く。
 * - 英雄の枠を出す表は `heroSlot: true`（枠の抽選・札の並びは `js/rules/upgradeOffer.js` の `drawHeroCard`・`offerCardsOf`。出す英雄はボスの行の `offerHeroes`）。`choiceCount` は英雄の枠を含む札の数。どの場面でどの表を出すかは `defeatOfferKind`（敵を倒した後）と DEBUG の操作（`js/rules/debugControls.js`）。
 * - ACT バフの中身を差し替えるとき: `upgradeOffers.actBuff` の `slots`・`choiceCount`・`repair` を直す。ACT バフだけの強化は、新しい枠を `upgradeOffers.actBuff.slots` にだけ書き（ほかの表に書かなければ通常の3択に出ない）、その枠に `upgrades` の行を足す（行の足し方は「強化の種類」の段）。ACT バフから通常の枠を外すときは `actBuff.slots` からその枠を消す。
 * - 表の種類を足すとき: `upgradeOffers` に1行、`js/view/upgradeText.js` の `UPGRADE_HEADING_TEXTS`（見出しとタイトルの「再開」の下の文字）と `js/view/upgradeChoiceView.js` の `CHOICE_LOOKS`（暗幕・札の縁・見出しの色）に同じ識別子で1行、出す場面を `defeatOfferKind` か DEBUG の操作に書く。候補の一式に種類を保存するので、識別子を変える・消すときは `js/rules/suspendData.js` の `SUSPEND_VERSION` を上げる。
 */
/**
 * 足すときに書き足す所（点の項目）:
 * 点の項目は識別子で引く表に1行ずつ足す（項目の識別子で分岐する if は書かない）。
 * - 項目の数を `js/master/constants.js` の定数の表に、1つの数につき1行（`id` は `score_<項目>_<値の名前>` の小文字と `_`。表の決まりは `js/rules/masterRows.js` の先頭）と、`js/rules/config.js` の `scoreItems` の組み立てに、その行を `id` で読む1行（書いた順の意味は `Rules` の `scoreItems` を参照）。
 * - `js/rules/score.js` の `SCORE_RULES` に同じ識別子で1行（`points(spec, { stageNumber, boss, star, record })`）。
 * - `js/view/scoreText.js` の `SCORE_ITEM_TEXTS` に1行（`name`・`signed`＝符号を付けるか・`counted`＝結果の画面の行に取った回数を出すか）。
 * - 戦闘の記録にない事実が要るときは、`js/rules/battleRecord.js`（生成・足し・`isBattleRecord`）と `Game` の足す所（`release`・`resolveBattle`）を直す。
 * - 結果の記録の `items`・内訳・結果の画面の行は設定の一覧から組み立てるので書き足さない。
 * - 結果の記録の形（`items` のキー）か戦闘の記録の形が変わるので、`js/rules/suspendData.js` の `SUSPEND_VERSION` は上げる（`isGameStats`・`isBattleRecord` が形を確かめるため）。
 */
/**
 * 足すときに書き足す所（英雄の種類）:
 * 英雄の種類は識別子で引く表に1行ずつ足す（英雄の識別子で分岐する if は書かない）。
 * - `js/rules/config.js` の `heroes` に1行（名前・型 `type`・効き目 `effect`・行き先 `after`・レベルの上限 `maxLevel` と、効き目が使う値（`troop`: `unit`・`power`、`guard`: `repairPercents`、`berserk`: `unit`・`bonusPercents`、`income`: `gauge`・`incomeAmounts`、`archer`: `archerPowers`、`vanguard`: `unit`・`vanguardPowers`、`barrier`: `barrierAmounts`、`mend`: `unit`・`mendAmounts`・`troopPowers`、`peek`: `peekCounts`）と、行き先が使う値（`hand`: `handReturnChances`）。意味は `HeroSpec`）。
 * - 放つ計算でジョーカーを区切りにつなぐときは、行に `linkSuit`（意味は `HeroSpec`）。
 * - ACT バフの英雄の枠に出すときは、ボスの行（`enemies` の `boss: true` の行）の `offerHeroes` に識別子を書く。
 * - 型が新しいときは `js/rules/heroes.js` の `HERO_TYPES` に1行（その型が引く効き目の口の名前と、効く間ジョーカーがある場所 `resides`）と、使う効き目の行（`HERO_EFFECTS`）にその口。効き目が新しいときは `HERO_EFFECTS` に1行（放つ型の口は `HeroEffectResult` を返す。兵・守り・付け替え・先制のほかの結果を返すときは `Game.releaseColumn`・攻防・演出の見直しが要る。常駐の型（`HERO_TYPES` の `resides` が `null` でない型）の口 `reside` は `HeroResidence` を返す。金貨・弓兵・結界・城を直す量・見える枚数のほかの結果を返すときは `Game` の常駐の問い合わせ（`heroIncome`・`castleArcher`・`castleBarrier`・`castleMend`・`peekCards`）・攻防・演出の見直しが要る。常駐の型の効き目が口 `release` を持つと、放ったときにその口を引く（`heroes.js` の `releaseHookOf`））。今ある型・効き目の英雄なら `heroes.js` は要らない。
 * - 兵を出さない効き目の玉の飛ぶ先は効き目の結果の `gauge`（`null` は城）。
 * - 行き先は `js/rules/heroAfter.js` の `HERO_AFTERS` のキー（今ある行き先なら書き足さない）。行き先が新しいときは `HERO_AFTERS` に1行と、`heroAfter.js` の `sendReleasedCards`（放った札を捨て札・控えへ送る所）・`js/rules/Game.js` の `releaseColumn`・放つ動き（`js/anim/planningMotion.js` の控えに戻る札の移動）の見直しが要る。
 * - 絵: `assets/sprites/` に英雄の体の絵、`js/view/spriteView.js` の `SPRITE_IDS`・`SPRITE_TABLE`（先頭の「足すときに書き足す所（スプライト）」）、`js/view/heroStyle.js` の `HERO_LOOKS` に1行（体の絵・玉の色）。
 * - 中断データ: 英雄を足すだけでは `SUSPEND_VERSION` は上げない（`hero`・`heroTroops` の確かめは `heroes` の表から引く。守り `Game.heroGuard`・先制 `Game.heroFirstStrike` は攻防までの値で保存しない。常駐の結界・城を直す量はジョーカーの場所から求める問い合わせで保存しない。控えのロック `Game.handLock` は保存の時点でいつも `null` で保存しない。山札の見える枚数はジョーカーの場所から求める問い合わせで保存しない）。
 * - 英雄の記録: 英雄を足すだけでは `js/rules/heroRecord.js` の `HERO_RECORD_VERSION` は上げない（足した英雄は未解放・レベル 1 で読まれる）。どの英雄がジョーカーとして入るかは記録の選んでいる英雄（初めは `startHero`）。
 * - 一覧の説明の文: `js/view/heroText.js` の `HERO_GUIDE_TEXTS` に1行（キーは英雄の識別子。1〜2行）。タイトルの英雄の一覧と DEBUG の英雄の段は表から並べるので書き足さない。
 */

import { CONSTANTS } from '../master/constants.js';
import { rowById } from './masterRows.js';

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
 * 激昂の設定（戦闘のターンが fromTurn 以上のとき、予告の攻撃の量に倍率をかける）。
 * 倍率（百分率）= 100 + stepPercent × (戦闘のターン − fromTurn + 1)。
 * @typedef {Object} RageSpec
 * @property {number} fromTurn 激昂が始まる戦闘のターン数（1 以上の整数）。
 * @property {number} stepPercent 激昂の1ターンごとに上がる倍率の量（百分率の整数。0 以上）。
 */

/**
 * 燃やす札の枚数の範囲。
 * @typedef {Object} BurnSpec
 * @property {number} min 燃やす札の最小の枚数。
 * @property {number} max 燃やす札の最大の枚数（min 以上の整数）。
 */

/**
 * サラマンダーの爪の攻撃の設定。
 * @typedef {Object} ClawSpec
 * @property {Readonly<AmountRangeSpec>} range 爪の攻撃力の幅。
 */

/**
 * サラマンダーのブレスの攻撃の設定。
 * @typedef {Object} BreathSpec
 * @property {Readonly<AmountRangeSpec>} range ブレスの攻撃力の幅。
 * @property {Readonly<BurnSpec>} burn ブレスで燃やす札の枚数の範囲。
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
 * 敵の行動の決まりの設定。
 * @typedef {Object} EnemyBehaviorSpec
 * @property {'steady'|'assault'|'cycle'|'inhale'|'buildup'|'either'|'brood'|'confuse'|'hoard'|'soar'|'glare'|'lure'|'multihead'|'muster'} type 行動の決まりの種類（'steady'＝毎ターン攻撃、'assault'＝毎ターン攻撃だけ（防御しない）、'cycle'＝周期の攻撃、'inhale'＝吸い込んでからブレス、'buildup'＝溜めて大攻撃、'either'＝攻撃か防御のどちらか、'brood'＝親と子の局面ごとの行動、'confuse'＝混乱の周期（ふつうのターンは攻撃と防御、混乱のターンは強い攻撃か厚い守りに列の印を付ける）、'hoard'＝防御を溜めて体当たり（防御を取る・攻撃・身をかがめる・体当たりの並び）、'soar'＝飛び立ってから強襲（ふつう・飛び立つ・強襲・隙の並び）、'glare'＝目が光ってから石化の視線（ふつう・目が光る・石化の視線の並び）、'lure'＝歌い出してから魅了（ふつう・歌い出す・魅了の並び）、'multihead'＝噛みつき・構え・一斉攻撃・全回復の準備の並び、'muster'＝軍勢を盾にし、溜まると総攻撃の構え → 総攻撃（ふつうのターンは剣の兵の攻撃））。
 * @property {Readonly<ClawSpec>} [claw] 爪の攻撃（'inhale' のみ）。
 * @property {Readonly<BreathSpec>} [breath] ブレスの攻撃と燃やす札（'inhale' のみ）。
 * @property {number} [inhaleChance] 直前の予告が吸い込む・ブレスでないとき、フェーズごとに吸い込むを予告する確率（0〜1。'inhale' のみ）。
 * @property {number} [cycleLength] 1周期のフェーズ数。最後のフェーズで攻撃、ほかは振りかぶり（'cycle' のみ。1以上の整数）。
 * @property {Readonly<AmountRangeSpec>} [attackRange] 周期の最後のフェーズの攻撃の量の幅（'cycle'）、または毎ターンの・ふつうの攻撃の量の幅（'steady'・'assault'・'buildup'・'either'）、子の攻撃の量の幅（'brood'）、ふつうのターンの攻撃の量の幅（'confuse'）、攻撃と体当たりの攻撃の分の量の幅（'hoard'）、ふつう・隙のターンの攻撃の量の幅（'soar'）、ふつう・目が光るのターンの攻撃の量の幅（'glare'）、ふつう・魅了のターンの攻撃の量の幅（'lure'。魅了のターンは空振りしたときの量）、ふつうのターンの攻撃の量の幅（'muster'）。
 * @property {Readonly<AmountRangeSpec>} [heavyRange] 大攻撃の量の幅（'buildup'）、混乱のターンの強い攻撃の量の幅（'confuse'）。
 * @property {number} [chargeChance] 溜めていないターンに溜めるを予告する確率（0〜1。'buildup' のみ）。
 * @property {number} [chargeTurns] 溜めのターン数（1以上の整数。溜めてから大攻撃までのターン数。'buildup' のみ）。
 * @property {number} [attackChance] 攻撃を予告する確率（0〜1。外れたら防御だけ。'either' のみ）。
 * @property {Readonly<AmountRangeSpec>} [guardRange] 防御だけの行動の防御の量の幅（加算の前。'either' のみ）。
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
 * @property {Readonly<AmountRangeSpec>} [biteRange] 噛みつきの量の幅（加算の前。'multihead' のみ）。
 * @property {Readonly<AmountRangeSpec>} [volleyRange] 一斉攻撃の首1本の量の幅（加算の前。'multihead' のみ）。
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
 * 首の設定（首を持つ敵が持つ。計算は `enemyHeads.js`）。
 * @typedef {Object} EnemyHeadsSpec
 * @property {readonly string[]} aims 首ごとの狙い。並びの順が首の番号（0 から）で、首の最大の数はこの長さ。値は `STRIKE_GAUGES`（`attack`・`defense`・`heal`）か `'castle'`。首は後ろから落ちる。噛みつき（首1本）は首 0 の狙いから噛む先を決める。
 */

/**
 * 敵の種類の設定。
 * @typedef {Object} EnemySpec
 * @property {string} name 敵の名前（表示用）。
 * @property {number} [star] 敵の★（`starOrders` に書いた★のどれか。ステージの★と同じ敵の中から選ばれる）。ボスの行（`boss: true`）は書かない。ほかの行は必須。
 * @property {boolean} [boss] 真の行はボスの敵（任意）。★の候補に入らず、ACT の表の `boss` だけが指せる。
 * @property {number} maxHp 敵の元の最大 HP（ステージの加算の前）。
 * @property {number} [unitPoints] 1体が受け持つポイント（1 以上の整数。書かなければ 1。HP・攻撃・防御の量はポイントで書き、この倍数にする）。
 * @property {Readonly<EnemyDefenseSpec>} [defense] 防御（ターンごとの張る確率と量の幅）。行動と別に防御を抽選する敵だけが持つ。
 * @property {boolean} [carryDefense] 真の敵だけ、攻防の後に残った防御を次のターンへ持ち越す（任意。書かなければ防御はそのターンの終わりに消える。計算は `enemyStock.js`）。
 * @property {Readonly<EnemyBehaviorSpec>} behavior 行動の決まり。
 * @property {string} [motion] 並びの組の鍵（任意。書かなければ behavior.type）。
 * @property {Readonly<EnemyBroodSpec>} [brood] 親と子を持つ敵の設定（任意。書かなければ親子でない）。
 * @property {Readonly<EnemySplitSpec>} [split] 分裂の設定（任意。書かなければ子を持たない。ダメージを受けると次のターンに襲う子が生まれる）。
 * @property {Readonly<EnemySiegeSpec>} [siege] 攻城兵器の設定（任意。書かなければ兵器を持たない）。
 * @property {boolean} [raise] 亡者の設定（任意。`true` の敵だけ、敵の攻撃で死んだ盾の兵・敵の防御で死んだ剣の兵が、死んだ人数だけ次のターンに襲う子（亡者）になる）。
 * @property {Readonly<EnemyPetrifySpec>} [petrify] 石化の設定（任意。書かなければ石化しない）。
 * @property {Readonly<EnemyHeadsSpec>} [heads] 首の設定（任意。書かなければ首を持たない）。
 * @property {Readonly<EnemyLegionSpec>} [legion] 軍勢の設定（任意。書かなければ軍勢を持たない。皇帝の盾になる兵）。
 * @property {readonly string[]} [offerHeroes] ボスの行だけ。ACT バフの英雄の枠に出る英雄の表（`heroes` の識別子の並び。書かなければ英雄の枠は出ない）。引くのは `upgradeOffer.js` の `offerHeroIdsOf` だけ。
 */

/**
 * ACT（ステージの区切り）1つ分の設定。
 * @typedef {Object} ActSpec
 * @property {number} stages ボスのステージを含むステージ数（1 以上の整数）。
 * @property {string} boss その ACT の最後のステージに出るボスの敵の識別子（`enemies` の `boss: true` の行）。
 * @property {Readonly<ActStarsSpec>} stars その ACT の道中の★の抽選の決まり（ボスのステージは抽選しない。数えは ACT の始まりで戻る）。
 */

/**
 * ★の抽選1行分の決まり。ステージごとの当たる確率は、戻ってからのステージ数 × risePercent（百分率の整数。100 で頭打ち）。
 * @typedef {Object} StarDrawSpec
 * @property {number} star 当たったときのステージの★。
 * @property {number} risePercent 1ステージごとに上がる確率の量（百分率の整数）。
 * @property {readonly number[]} resetBy この抽選の確率を 0% に戻す★の並び（その★が出たステージの次が 0%）。
 */

/**
 * ACT ごとの★の抽選の決まり（draws を書いた順に抽選し、最初に当たった★にする。どれも外れたら base）。
 * @typedef {Object} ActStarsSpec
 * @property {number} base どの抽選にも外れたステージの★。
 * @property {readonly Readonly<StarDrawSpec>[]} draws ★の抽選の並び（書いた順に抽選する）。
 */

/**
 * ★ごと（ゲーム全体で1つ）の敵の並びの決まり。同じ★の中の何番目かは ACT をまたいで続くので、ACT によらず★で決める。
 * @typedef {Object} StarOrderSpec
 * @property {string} order その★の敵の並びの決まりの名前（'motion'＝動きの組・'bag'＝くじ袋。stageOrder.js の表で引く）。
 * @property {string} [first] その★でゲームで最初に出る敵の種類の識別子（任意。★が同じ敵であること。くじ袋では最初の袋の先頭）。種類が増えても最初に出る敵は守られる。
 */

/**
 * 章ごとの、1ステージ進むごとの加算量（形は章ごとに書ける。HP・防御は今は全章で同じ値、攻撃だけ章で違う）。
 * @typedef {Object} ChapterGrowth
 * @property {number} hpPercent 敵の最大 HP に足す百分率（整数。1ステージあたり）。
 * @property {number} attack 攻撃の値に足す量（0.01 刻み。1ステージあたり）。
 * @property {number} defense 防御の量に足す量（0.01 刻み。1ステージあたり）。
 */

/**
 * ステージが進むごとの敵の加算の設定。
 * @typedef {Object} StageGrowthSpec
 * @property {number} stagesPerChapter 1章のステージ数。
 * @property {readonly Readonly<ChapterGrowth>[]} chapters 章ごとの加算量（先頭が第1章。最後の要素をそれより先の章でも使う）。
 */

/**
 * 3択の表1つ（種類ごとの行）。
 * @typedef {Object} UpgradeOfferSpec
 * @property {Readonly<Object<string, number>>} slots 枠の識別子から枠の重みへの対応（書いた順が枠の並び。書いていない枠の強化はその表には出ない）。
 * @property {number} choiceCount 札の数（英雄の枠を含む。修理の札は含まない）。
 * @property {boolean} repair 城の修理の札を出すか。
 * @property {boolean} heroSlot 英雄の枠を一番上に1枚出すか（出すときは強化の数が `choiceCount - 1`）。
 */

/**
 * 強化の種類の設定。
 * @typedef {Object} UpgradeSpec
 * @property {string} slot 属する枠の識別子（`upgradeOffers` の表の `slots` のキー）。
 * @property {number} weight 枠の中で選ばれる重み（0 以上。0 なら出ない）。
 * @property {string} effect 効き方の種類（`upgradeEffects.js` の `UPGRADE_EFFECTS` のキー）。
 * @property {Readonly<AmountRangeSpec>} [range] 3択が出たときに抽選する量の幅（'castleMaxHp'・'actionChance'・'eliteChance'。後ろ2つは確率の百分率の幅）。
 * @property {string} [gauge] 効くゲージの識別子（'autoTroop'＝ターンの頭に足すゲージ、'eliteChance'・'elitePower'＝精鋭になるゲージ）。
 * @property {number} [amount] 取った1回あたりの量（'autoTroop'・'cardSuit'・'cardRank'・'allSuitsBoost'・'comboBoost'・'battleActions'・'handSlot'・'elitePower' が使う）。
 * @property {string} [after] この強化の種類が上限に着いた後だけ出す（`upgrades` のキー）。
 * @property {string} [requires] この強化の種類を1回以上取っているときだけ出す（`upgrades` のキー）。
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
 * 英雄の強さの決まり。強さ = start + min(step × その回に出た回数, 伸びの上限)。
 * @typedef {Object} HeroPowerSpec
 * @property {number} start 1回目の強さ。
 * @property {number} step 出るたびの伸び。
 * @property {readonly number[]} caps レベルごとの伸びの上限の並び（添字 0 がレベル 1。レベルが並びより大きければ最後の値）。
 */

/**
 * 英雄の種類の設定。
 * @typedef {Object} HeroSpec
 * @property {string} name 英雄の名前。
 * @property {string} type 型（`js/rules/heroes.js` の `HERO_TYPES` のキー。`'release'`＝放つと効く、`'mix'`＝束に混ぜて放つと効く、`'hand'`＝控えに常駐する、`'column'`＝列に常駐する）。
 * @property {string} effect 効き目（`js/rules/heroes.js` の `HERO_EFFECTS` のキー。`'troop'`＝兵が1体出る、`'guard'`＝そのターンの敵の攻撃を全て防ぐ、`'berserk'`＝束の兵を付け替えて上乗せする、`'income'`＝控えにある間ターンの頭にゲージへ足す、`'archer'`＝列にある間城の弓兵が攻防で剣として攻撃する、`'vanguard'`＝兵が1体出て（強さはレベルで決まる）そのターンの攻防が先制になる、`'barrier'`＝列にある間攻防で城の結界が敵の攻撃を受け止める、`'mend'`＝列にある間攻防で城を直し放つと兵が1体出る、`'peek'`＝控えにある間、段取りの間に山札の2枚目以降が見える）。
 * @property {string} after 放った後の行き先（`js/rules/heroAfter.js` の `HERO_AFTERS` のキー。`'discard'`＝ほかの札と一緒に捨て札へ、`'hand'`＝放った瞬間に控えに空いた枠があれば `handReturnChances` の確率で控えに戻り、攻防の後の段階を抜けるまでロックされる）。
 * @property {number} maxLevel レベルの上限。
 * @property {string} [unit] 出る・付け替えるゲージの識別子（`troop`・`berserk`・`vanguard`・`mend` が使う。`'attack'`＝剣の兵、`'defense'`＝盾の兵、`'heal'`＝修理の兵）。
 * @property {Readonly<HeroPowerSpec>} [power] 強さの決まり（`troop` だけ）。
 * @property {readonly number[]} [repairPercents] 防いだ量のうち城を修理する百分率のレベルごとの並び（`guard` だけ。添字 0 がレベル 1、並びより大きいレベルは最後の値）。
 * @property {readonly number[]} [bonusPercents] 区切りごとの量に上乗せする百分率のレベルごとの並び（`berserk` だけ。引き方は `repairPercents` と同じ）。
 * @property {string} [gauge] ターンの頭に足すゲージの識別子（`income` だけ。今は `'muscle'`＝力こぶ（金貨））。
 * @property {readonly number[]} [incomeAmounts] ターンの頭に足す量のレベルごとの並び（`income` だけ。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [archerPowers] 城の弓兵の剣のレベルごとの並び（`archer` だけ。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [vanguardPowers] 出る兵の強さ（騎兵の剣）のレベルごとの並び（`vanguard` だけ。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [barrierAmounts] 結界の量のレベルごとの並び（`barrier` だけ。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [mendAmounts] 攻防で城を直す量のレベルごとの並び（`mend` だけ）。
 * @property {readonly number[]} [troopPowers] 放ったときに出る兵の強さのレベルごとの並び（`mend` だけ）。
 * @property {readonly number[]} [peekCounts] 控えにある間、山札の一番上に足して見える枚数のレベルごとの並び（`peek` だけ。引き方は `repairPercents` と同じ）。
 * @property {readonly number[]} [handReturnChances] 放った瞬間に控えに戻る確率（0〜1）のレベルごとの並び（行き先 `'hand'` だけ。引き方は `repairPercents` と同じ）。
 * @property {string} [linkSuit] 放つ計算でジョーカーをつなぐスート（`suits` のどれか。書いた英雄のジョーカーはそのスートの札1枚として区切りに数え、数字の合計・札の +◯・4スートそろいには入らない。区切りの扱いは `release.js` の `computeRelease`。書かなければ今のとおり区切りを切る）。
 */

/**
 * ジョーカーの設定。
 * @typedef {Object} JokerSpec
 * @property {readonly number[]} returnChances 捨て札に行ってから山札を作り直した1回目・2回目…の、ジョーカーが山札に混ざる確率の並び（0〜1。回数が並びより多ければ最後の値）。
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
 * @property {number} visibleCount 山札で表向きに見える枚数。
 * @property {number} baseActions 1フェーズの基本の行動回数。
 * @property {readonly string[]} gauges ゲージの識別子。ゲージの並び順でもある。
 * @property {Readonly<Object<string, string>>} suitGauge スートの識別子から、加算先のゲージの識別子への対応。
 * @property {Readonly<{perCard: number, max: number}>} releaseBonus 放ったときの束の補正の係数。足す量 = min(max, perCard × (同じスートの区切りの枚数 − 1))、加算量 = 合計 + 足す量。
 * @property {number} allSuitsBonus 放った列に suits のすべてのスートが1枚以上あるとき、それぞれのゲージに足す量（0 で効果なし）。
 * @property {number} castleMaxHp 城の最大 HP（ゲーム開始時の HP でもある）。
 * @property {readonly string[]} strikeOrder 敵の攻撃が城より前に当たる自軍のゲージの並びの既定（行動が `strikeOrder` を持たないとき。今は盾だけ＝盾 → 城）。
 * @property {Readonly<Object<string, Readonly<EnemySpec>>>} enemies 敵の種類の識別子から、敵の種類の設定への対応（書いた順が DEBUG タブの並びと、同じ動きの中の敵の番号になる。ゲーム全体の並びの設定は持たない。足す手順は先頭の「足すときに書き足す所（敵の種類）」を参照）。
 * @property {readonly Readonly<ActSpec>[]} acts ACT の表（書いた順が ACT1, ACT2, …。行の数が ACT の数で、最後の行が最後の ACT。ACT の数・番号で分岐する if は書かない。区切りを求めるのは `actPlace.js` だけ。ACT ごとの背景は画面の側の表（`js/looks/battleStageLooks.js` の `backdrops`）で、同じ順）。
 * @property {Readonly<Object<number, Readonly<StarOrderSpec>>>} starOrders ★ごとの敵の並びの決まり（キーは★。★の小さい順が袋の列の番号。★の数が袋の列の数。ACT の `stars` に書く★は全部ここに書く）。
 * @property {Readonly<StageGrowthSpec>} stageGrowth ステージが進むごとの敵の HP・攻撃・防御の加算量（章ごと）。
 * @property {readonly string[]} keptGauges フェーズをまたいで値を残すゲージの識別子。
 * @property {Readonly<{gauge: string, per: number, maxBonus: number}>} muscleConversion 力こぶの換算。gauge のゲージが per ごとに行動回数 +1、最大 maxBonus。
 * @property {Readonly<RageSpec>} rage 激昂（長引いた戦闘で敵の攻撃の量に倍率がかかる決まり）。
 * @property {Readonly<Object<string, Readonly<UpgradeOfferSpec>>>} upgradeOffers 3択の表の種類の識別子から表への対応（`'normal'`＝通常の3択、`'actBuff'`＝ACT バフ。足す手順は先頭の「足すときに書き足す所（3択の表の種類）」を参照）。
 * @property {number} castleRepairPercent 城の修理で戻す、最大 HP に対する百分率（整数。量は切り捨て）。
 * @property {number} eliteBasePower 精鋭の能力の初めの値（精鋭1体のポイント = 1 + 能力）。
 * @property {Readonly<ScoreItemsSpec>} scoreItems 点の項目の設定の表（キーは点の項目の識別子。書いた順が内訳の並び。足す手順は先頭の「足すときに書き足す所（点の項目）」を参照）。
 * @property {Readonly<Object<string, Readonly<UpgradeSpec>>>} upgrades 強化の種類の識別子から設定への対応（書いた順が一覧の並び。足す手順は先頭の「足すときに書き足す所（強化の種類）」を参照）。
 * @property {Readonly<Object<string, Readonly<HeroSpec>>>} heroes 英雄の種類の識別子から設定への対応（足す手順は先頭の「足すときに書き足す所（英雄の種類）」を参照）。
 * @property {Readonly<{id: string, level: number}>} startHero 英雄の記録の初め（保存がないとき、この英雄がこのレベルで解放済み・選ばれている。読み方は `js/rules/heroRecord.js`）。新しいゲームの英雄は記録の選んでいる英雄（`js/scenes/heroStore.js` の `recordedHeroPick`）で、`Game` に英雄を渡さないとき（中断データから戻すときの仮の初め）だけこれを使う。
 * @property {Readonly<JokerSpec>} joker ジョーカーの設定。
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
 * ゲームのルールの調整値（凍結済み）。
 * 1つずつの値（札と盤面・放つ計算・城・金貨のゲージ・精鋭・激昂・★ごとの最初の1体・点の内訳の数）はマスターの定数の表から `id` で読む（各キーの `numberConstant`・`booleanConstant`・`textConstant` の呼び出しが、どの行かを示す）。
 * 移さない値: `suits`・`gauges`・`suitGauge`・`strikeOrder`・`keptGauges`・`muscleConversion.gauge` は、ゲームの形を決める識別子の並びと対応で、遊びの釣り合いの数ではないのでここに書く。
 * 移さない値: `enemies`・`acts`・`starOrders`（並び方の名前 `order`。最初の1体 `first` だけ表から読む）・`stageGrowth`・`upgradeOffers`・`castleRepairPercent`・`upgrades`・`heroes`・`startHero`・`joker` は、敵・ACT・強化・英雄などの表と一緒に後の作業でマスターへ移す値なので、それまではここに書く。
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
  enemies: Object.freeze({
    goblins: Object.freeze({
      name: 'ゴブリンの軍勢',
      star: 1,
      maxHp: 30,
      defense: Object.freeze({ chance: 1, range: Object.freeze({ min: 1, max: 2 }) }),
      behavior: Object.freeze({
        type: 'steady',
        attackRange: Object.freeze({ min: 1, max: 3 }),
      }),
    }),
    ogres: Object.freeze({
      name: 'オーガの軍勢',
      star: 1,
      maxHp: 32,
      unitPoints: 2,
      defense: Object.freeze({ chance: 1, range: Object.freeze({ min: 2, max: 2 }) }),
      behavior: Object.freeze({
        type: 'steady',
        attackRange: Object.freeze({ min: 2, max: 4 }),
      }),
    }),
    wolf: Object.freeze({
      name: '狼の群れ',
      star: 1,
      maxHp: 36,
      behavior: Object.freeze({
        type: 'buildup',
        attackRange: Object.freeze({ min: 1, max: 3 }),
        heavyRange: Object.freeze({ min: 7, max: 9 }),
        chargeChance: 0.3,
        chargeTurns: 1,
      }),
    }),
    /** 猪の親子: 行動の決まりは `brood` だが、`motion: 'buildup'` で並びの組を狼の群れと同じにする。 */
    boar: Object.freeze({
      name: '猪の親子',
      star: 1,
      maxHp: 44,
      motion: 'buildup',
      brood: Object.freeze({
        childPercent: 50,
        hitOrder: Object.freeze({
          guard: Object.freeze(['parent', 'child']),
          default: Object.freeze(['child', 'parent']),
        }),
      }),
      behavior: Object.freeze({
        type: 'brood',
        attackRange: Object.freeze({ min: 1, max: 2 }),
        protectChance: 0.3,
        protectRange: Object.freeze({ min: 4, max: 8 }),
        rushRange: Object.freeze({ min: 4, max: 6 }),
        rageChance: 0.3,
        bigRushRange: Object.freeze({ min: 13, max: 16 }),
      }),
    }),
    skeletons: Object.freeze({
      name: '骸骨の軍勢',
      star: 1,
      maxHp: 24,
      behavior: Object.freeze({
        type: 'either',
        attackChance: 0.4,
        attackRange: Object.freeze({ min: 4, max: 6 }),
        guardRange: Object.freeze({ min: 3, max: 5 }),
        bigGuardChance: 0.2,
        bigGuardRange: Object.freeze({ min: 7, max: 9 }),
      }),
    }),
    /** スライム: 行動の決まりは `assault`（毎ターン攻撃だけ）だが、`motion: 'either'` で並びの組を骸骨と同じにする。`split` で子（子スライム）を持つ。 */
    slime: Object.freeze({
      name: 'スライム',
      star: 1,
      maxHp: 40,
      motion: 'either',
      split: Object.freeze({ percent: 30 }),
      behavior: Object.freeze({
        type: 'assault',
        attackRange: Object.freeze({ min: 2, max: 3 }),
      }),
    }),
    giant: Object.freeze({
      name: '巨人',
      star: 2,
      maxHp: 60,
      defense: Object.freeze({ chance: 0.75, range: Object.freeze({ min: 2, max: 6 }) }),
      behavior: Object.freeze({
        type: 'cycle',
        cycleLength: 4,
        attackRange: Object.freeze({ min: 18, max: 22 }),
      }),
    }),
    mushroom: Object.freeze({
      name: '毒キノコ',
      star: 2,
      maxHp: 56,
      defense: Object.freeze({ chance: 0.75, range: Object.freeze({ min: 2, max: 4 }) }),
      behavior: Object.freeze({
        type: 'confuse',
        attackRange: Object.freeze({ min: 3, max: 5 }),
        heavyChance: 0.5,
        heavyRange: Object.freeze({ min: 8, max: 10 }),
        bigGuardRange: Object.freeze({ min: 8, max: 10 }),
        firstConfuseTurn: Object.freeze({ min: 2, max: 3 }),
        confuseInterval: Object.freeze({ min: 2, max: 3 }),
      }),
    }),
    /** ネクロマンサー: `raise: true` で、死んだ自軍の兵が次のターンの攻撃に足される亡者になる。行動の決まりは `steady`＋`defense`。 */
    necromancer: Object.freeze({
      name: 'ネクロマンサー',
      star: 2,
      maxHp: 52,
      raise: true,
      defense: Object.freeze({ chance: 1, range: Object.freeze({ min: 1, max: 8 }) }),
      behavior: Object.freeze({
        type: 'steady',
        attackRange: Object.freeze({ min: 3, max: 6 }),
      }),
    }),
    /** ゴーレム: `carryDefense` で攻防の後に残った防御を次のターンへ持ち越す。`defense` は持たない（理由は先頭の「足すときに書き足す所（敵の種類）」の「ターンをまたいで防御を溜める敵」の段を参照）。 */
    golem: Object.freeze({
      name: 'ゴーレム',
      star: 2,
      maxHp: 48,
      carryDefense: true,
      behavior: Object.freeze({
        type: 'hoard',
        attackRange: Object.freeze({ min: 3, max: 5 }),
        fortifyRange: Object.freeze({ min: 4, max: 6 }),
        firstFortifyTurn: Object.freeze({ min: 1, max: 2 }),
        fortifyInterval: Object.freeze({ min: 2, max: 3 }),
        fortifyCount: Object.freeze({ min: 2, max: 3 }),
      }),
    }),
    /** 帝国軍: `siege` で攻城兵器を持つ。行動の決まりは `steady`＋`defense`。 */
    imperials: Object.freeze({
      name: '帝国軍',
      star: 2,
      maxHp: 56,
      defense: Object.freeze({ chance: 1, range: Object.freeze({ min: 2, max: 4 }) }),
      behavior: Object.freeze({
        type: 'steady',
        attackRange: Object.freeze({ min: 3, max: 5 }),
      }),
      siege: Object.freeze({
        hp: 15,
        power: 20,
        firstTurn: Object.freeze({ min: 2, max: 3 }),
        interval: Object.freeze({ min: 2, max: 4 }),
        fuse: Object.freeze({ min: 2, max: 3 }),
      }),
    }),
    salamander: Object.freeze({
      name: 'サラマンダー',
      star: 2,
      maxHp: 60,
      defense: Object.freeze({ chance: 0.75, range: Object.freeze({ min: 2, max: 5 }) }),
      behavior: Object.freeze({
        type: 'inhale',
        claw: Object.freeze({ range: Object.freeze({ min: 3, max: 5 }) }),
        breath: Object.freeze({
          range: Object.freeze({ min: 8, max: 10 }),
          burn: Object.freeze({ min: 3, max: 5 }),
        }),
        inhaleChance: 0.3,
      }),
    }),
    /** グリフォン: 行動の決まり `soar`（飛び立つ → 強襲 → 隙）。強襲は `swoop.strikeOrder` の並びで自軍の修理 → 剣 → 城 の順に当たる。ふつうのターンの防御は `defense`。 */
    griffon: Object.freeze({
      name: 'グリフォン',
      star: 3,
      maxHp: 84,
      defense: Object.freeze({ chance: 0.75, range: Object.freeze({ min: 2, max: 5 }) }),
      behavior: Object.freeze({
        type: 'soar',
        attackRange: Object.freeze({ min: 5, max: 7 }),
        swoop: Object.freeze({
          range: Object.freeze({ min: 16, max: 18 }),
          strikeOrder: Object.freeze(['heal', 'attack']),
        }),
        firstTakeoffTurn: Object.freeze({ min: 2, max: 3 }),
        takeoffInterval: Object.freeze({ min: 2, max: 4 }),
      }),
    }),
    /** バジリスク: 行動の決まり `glare`（ふつう → 目が光る → 石化の視線）。石化の視線の攻防の頭に陣地の兵が石像になる（`petrify`）。ふつうのターンの防御は `defense`。 */
    basilisk: Object.freeze({
      name: 'バジリスク',
      star: 3,
      maxHp: 84,
      defense: Object.freeze({ chance: 0.75, range: Object.freeze({ min: 2, max: 5 }) }),
      behavior: Object.freeze({
        type: 'glare',
        attackRange: Object.freeze({ min: 5, max: 7 }),
        firstGlintTurn: Object.freeze({ min: 2, max: 3 }),
        glintInterval: Object.freeze({ min: 2, max: 3 }),
      }),
      petrify: Object.freeze({ stoneTurns: 2, crackGauge: 'defense' }),
    }),
    /** ヒュドラ: 行動の決まり `multihead`（噛みつき・構え・一斉攻撃・全回復の準備）。首の数は HP から決まり（`heads`）、首ごとに狙う先が決まっている。ふつうのターンの防御は `defense`、準備の防御は `prepGuardRange`。 */
    hydra: Object.freeze({
      name: 'ヒュドラ',
      star: 3,
      maxHp: 84,
      defense: Object.freeze({ chance: 0.75, range: Object.freeze({ min: 2, max: 5 }) }),
      heads: Object.freeze({ aims: Object.freeze(['defense', 'attack', 'heal', 'castle']) }),
      behavior: Object.freeze({
        type: 'multihead',
        biteRange: Object.freeze({ min: 5, max: 7 }),
        volleyRange: Object.freeze({ min: 5, max: 7 }),
        prepGuardRange: Object.freeze({ min: 2, max: 5 }),
        firstBraceTurn: Object.freeze({ min: 2, max: 3 }),
        braceInterval: Object.freeze({ min: 2, max: 4 }),
        regenTurns: 2,
      }),
    }),
    /** セイレーン: 行動の決まり `lure`（ふつう → 歌い出す（いちばん長い束の列に ♫） → 魅了（♫ の列の束が敵につく））。ふつうのターンの防御は `defense`。ふつうのターンにときどき魅了（小）（予告なしに攻防の頭に陣地の兵を奪う）。 */
    siren: Object.freeze({
      name: 'セイレーン',
      star: 3,
      maxHp: 84,
      defense: Object.freeze({ chance: 0.75, range: Object.freeze({ min: 2, max: 5 }) }),
      behavior: Object.freeze({
        type: 'lure',
        attackRange: Object.freeze({ min: 5, max: 7 }),
        firstSingTurn: Object.freeze({ min: 2, max: 3 }),
        singInterval: Object.freeze({ min: 2, max: 3 }),
        beguile: Object.freeze({
          chance: 0.3,
          count: Object.freeze({ min: 2, max: 3 }),
          order: Object.freeze(['defense', 'attack', 'heal']),
        }),
      }),
    }),
    /** ボス: `boss: true` で★を持たず、★の抽選・袋に入らない。ACT の表の `boss` から出る。皇帝は自分では守らず、毎ターン駆けつける軍勢（`legion`）を盾にし、溜まると総攻撃（行動 `muster`）。黒騎士・魔王はハリボテで、行動 `assault`・防御なし（次の Phase で `behavior` を差し替える）。`offerHeroes` は倒した後の ACT バフの英雄の枠に出る英雄の表。 */
    emperor: Object.freeze({
      name: '皇帝',
      boss: true,
      offerHeroes: Object.freeze(['newbie', 'saint', 'berserker', 'paladin', 'foreman', 'martialArtist']),
      maxHp: 100,
      legion: Object.freeze({
        arriveRange: Object.freeze({ min: 4, max: 6 }),
        capPercent: 50,
        linePercent: 25,
      }),
      behavior: Object.freeze({
        type: 'muster',
        attackRange: Object.freeze({ min: 4, max: 6 }),
        rallyChance: 0.4,
        rallyPercent: Object.freeze({ min: 50, max: 100 }),
      }),
    }),
    blackKnight: Object.freeze({
      name: '黒騎士（ハリボテ）',
      boss: true,
      offerHeroes: Object.freeze(['merchant', 'elf', 'cavalry', 'warder', 'prophet']),
      maxHp: 150,
      behavior: Object.freeze({
        type: 'assault',
        attackRange: Object.freeze({ min: 6, max: 8 }),
      }),
    }),
    demonLord: Object.freeze({
      name: '魔王（ハリボテ）',
      boss: true,
      offerHeroes: Object.freeze(['merchant', 'elf', 'cavalry', 'warder', 'prophet']),
      maxHp: 200,
      behavior: Object.freeze({
        type: 'assault',
        attackRange: Object.freeze({ min: 8, max: 10 }),
      }),
    }),
  }),
  acts: Object.freeze([
    Object.freeze({
      stages: 10,
      boss: 'emperor',
      stars: Object.freeze({
        base: 1,
        draws: Object.freeze([
          Object.freeze({ star: 2, risePercent: 30, resetBy: Object.freeze([2]) }),
        ]),
      }),
    }),
    Object.freeze({
      stages: 15,
      boss: 'blackKnight',
      stars: Object.freeze({
        base: 1,
        draws: Object.freeze([
          Object.freeze({ star: 3, risePercent: 8, resetBy: Object.freeze([3]) }),
          Object.freeze({ star: 2, risePercent: 30, resetBy: Object.freeze([3, 2]) }),
        ]),
      }),
    }),
    Object.freeze({
      stages: 20,
      boss: 'demonLord',
      stars: Object.freeze({
        base: 2,
        draws: Object.freeze([
          Object.freeze({ star: 3, risePercent: 8, resetBy: Object.freeze([3]) }),
        ]),
      }),
    }),
  ]),
  starOrders: Object.freeze({
    1: Object.freeze({ order: 'motion' }),
    2: Object.freeze({ order: 'bag', first: textConstant('star_order_first_star_2') }),
    3: Object.freeze({ order: 'bag', first: textConstant('star_order_first_star_3') }),
  }),
  stageGrowth: Object.freeze({
    stagesPerChapter: 5,
    chapters: Object.freeze([
      Object.freeze({ hpPercent: 2, attack: 0.5, defense: 0.25 }),
      Object.freeze({ hpPercent: 2, attack: 0.75, defense: 0.25 }),
      Object.freeze({ hpPercent: 2, attack: 1, defense: 0.25 }),
      Object.freeze({ hpPercent: 2, attack: 1.25, defense: 0.25 }),
    ]),
  }),
  keptGauges: Object.freeze(['muscle']),
  muscleConversion: Object.freeze({
    gauge: 'muscle',
    per: numberConstant('muscle_conversion_per'),
    maxBonus: numberConstant('muscle_conversion_max_bonus'),
  }),
  rage: Object.freeze({ fromTurn: numberConstant('rage_from_turn'), stepPercent: numberConstant('rage_step_percent') }),
  upgradeOffers: Object.freeze({
    normal: Object.freeze({
      slots: Object.freeze({ castle: 1, troop: 1, card: 1, special: 0.5 }),
      choiceCount: 3,
      repair: true,
      heroSlot: false,
    }),
    actBuff: Object.freeze({
      slots: Object.freeze({ castle: 1, troop: 1, card: 1, special: 0.5 }),
      choiceCount: 3,
      repair: false,
      heroSlot: true,
    }),
  }),
  castleRepairPercent: 30,
  eliteBasePower: numberConstant('elite_base_power'),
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
  upgrades: Object.freeze({
    /** 城の枠: 城の最大 HP が増える（range の幅から抽選した量。取ると最大・今の HP とも増える）。 */
    castleMaxHp: Object.freeze({
      slot: 'castle',
      weight: 3,
      effect: 'castleMaxHp',
      range: Object.freeze({ min: 5, max: 10 }),
    }),
    /** 城の枠の自動兵士（autoSword・autoShield・autoHammer）: 次のターンの頭から毎ターン、gauge（攻撃・防御・修理）のゲージに amount を足す（取った回数ぶん）。 */
    autoSword: Object.freeze({ slot: 'castle', weight: 2, effect: 'autoTroop', gauge: 'attack', amount: 1 }),
    autoShield: Object.freeze({ slot: 'castle', weight: 2, effect: 'autoTroop', gauge: 'defense', amount: 1 }),
    autoHammer: Object.freeze({ slot: 'castle', weight: 2, effect: 'autoTroop', gauge: 'heal', amount: 1 }),
    /**
     * 兵士の枠の精鋭の確率（eliteSword・eliteShield・eliteHammer。効き方 eliteChance）: gauge（攻撃・防御・修理）のゲージの兵が放たれたとき、確率で精鋭になる。1回に range の百分率ぶん上がり、合計は maxPercent まで。上限に着くと3択に出ない。
     * 兵士の枠の精鋭の能力（eliteSwordPower・eliteShieldPower・eliteHammerPower。効き方 elitePower）: 精鋭1体のポイントに amount を足す（上限なし）。requires の確率を1回以上取った後だけ3択に出る。確率 0 のゲージの能力は出ない。
     */
    eliteSword: Object.freeze({
      slot: 'troop',
      weight: 2,
      effect: 'eliteChance',
      gauge: 'attack',
      range: Object.freeze({ min: 5, max: 10 }),
      maxPercent: 50,
    }),
    eliteSwordPower: Object.freeze({
      slot: 'troop',
      weight: 1,
      effect: 'elitePower',
      gauge: 'attack',
      amount: 1,
      requires: 'eliteSword',
    }),
    eliteShield: Object.freeze({
      slot: 'troop',
      weight: 2,
      effect: 'eliteChance',
      gauge: 'defense',
      range: Object.freeze({ min: 5, max: 10 }),
      maxPercent: 50,
    }),
    eliteShieldPower: Object.freeze({
      slot: 'troop',
      weight: 1,
      effect: 'elitePower',
      gauge: 'defense',
      amount: 1,
      requires: 'eliteShield',
    }),
    eliteHammer: Object.freeze({
      slot: 'troop',
      weight: 2,
      effect: 'eliteChance',
      gauge: 'heal',
      range: Object.freeze({ min: 5, max: 10 }),
      maxPercent: 50,
    }),
    eliteHammerPower: Object.freeze({
      slot: 'troop',
      weight: 1,
      effect: 'elitePower',
      gauge: 'heal',
      amount: 1,
      requires: 'eliteHammer',
    }),
    /** カードの枠のスートの札（swordCards・shieldCards・hammerCards（スート識別子 potion）・goldCards（muscle）。効き方 cardSuit）: そのスートの札すべての +◯ が amount 増える。 */
    swordCards: Object.freeze({ slot: 'card', weight: 0.5, effect: 'cardSuit', suit: 'sword', amount: 1 }),
    shieldCards: Object.freeze({ slot: 'card', weight: 0.5, effect: 'cardSuit', suit: 'shield', amount: 1 }),
    hammerCards: Object.freeze({ slot: 'card', weight: 0.5, effect: 'cardSuit', suit: 'potion', amount: 1 }),
    goldCards: Object.freeze({ slot: 'card', weight: 0.5, effect: 'cardSuit', suit: 'muscle', amount: 1 }),
    /** カードの枠の数字の札（rank1Cards〜rank7Cards。効き方 cardRank）: その数字の札すべての +◯ が amount 増える。 */
    rank1Cards: Object.freeze({ slot: 'card', weight: 1, effect: 'cardRank', rank: 1, amount: 1 }),
    rank2Cards: Object.freeze({ slot: 'card', weight: 1, effect: 'cardRank', rank: 2, amount: 1 }),
    rank3Cards: Object.freeze({ slot: 'card', weight: 1, effect: 'cardRank', rank: 3, amount: 1 }),
    rank4Cards: Object.freeze({ slot: 'card', weight: 1, effect: 'cardRank', rank: 4, amount: 1 }),
    rank5Cards: Object.freeze({ slot: 'card', weight: 1, effect: 'cardRank', rank: 5, amount: 1 }),
    rank6Cards: Object.freeze({ slot: 'card', weight: 1, effect: 'cardRank', rank: 6, amount: 1 }),
    rank7Cards: Object.freeze({ slot: 'card', weight: 1, effect: 'cardRank', rank: 7, amount: 1 }),
    /** カードの枠の allSuits: 4スートそろいの足し分が amount 増える（maxCount 回まで）。 */
    allSuits: Object.freeze({ slot: 'card', weight: 0.5, effect: 'allSuitsBoost', amount: 1, maxCount: 3 }),
    /** カードの枠の combo: 束の補正の1枚ごとの量と上限が伸びる（maxCount 回まで）。選択肢の説明は previewCards 枚の束の補正の前後を出す。 */
    combo: Object.freeze({
      slot: 'card',
      weight: 1,
      effect: 'comboBoost',
      amount: 1,
      maxCount: 3,
      previewCards: 5,
    }),
    /** 特別の枠の actionChance（アクションポイント）: ターンの始まりに発動率で行動が actions 増える。1回に range の百分率ぶん上がり、合計は maxPercent まで。 */
    actionChance: Object.freeze({
      slot: 'special',
      weight: 2,
      effect: 'actionChance',
      range: Object.freeze({ min: 5, max: 10 }),
      maxPercent: 50,
      actions: 1,
    }),
    /** 特別の枠の battleAction: 次の戦闘の間、行動が amount 増える。after のアクションポイントが上限に着いた後だけ出る。 */
    battleAction: Object.freeze({
      slot: 'special',
      weight: 2,
      effect: 'battleActions',
      amount: 1,
      after: 'actionChance',
    }),
    /** 特別の枠の handSlot: 控えの枠が amount 増える（maxCount 回まで）。 */
    handSlot: Object.freeze({ slot: 'special', weight: 1, effect: 'handSlot', amount: 1, maxCount: 1 }),
  }),
  heroes: Object.freeze({
    newbie: Object.freeze({
      name: 'ニュービー',
      type: 'release',
      effect: 'troop',
      unit: 'attack',
      after: 'discard',
      power: Object.freeze({ start: 1, step: 1, caps: Object.freeze([10, 15, 20, 25, 30]) }),
      maxLevel: 5,
    }),
    /** 聖女: 放ったターンの攻防で敵の攻撃を全て防ぎ、防いだ量の一部を城の修理に回す（修理の割合の並びは試遊で決め直す値）。 */
    saint: Object.freeze({
      name: '聖女',
      type: 'release',
      effect: 'guard',
      after: 'discard',
      repairPercents: Object.freeze([0, 25, 50, 75, 100]),
      maxLevel: 5,
    }),
    /** 狂戦士: 混ぜて放った束から出る兵をすべて剣にし、区切りごとの量に上乗せする（上乗せの割合の並びは試遊で決め直す値）。 */
    berserker: Object.freeze({
      name: '狂戦士',
      type: 'mix',
      effect: 'berserk',
      after: 'discard',
      unit: 'attack',
      bonusPercents: Object.freeze([0, 10, 20, 30, 40]),
      maxLevel: 5,
    }),
    /** 商人: 控えに置いている間、ターンの頭に金貨（力こぶ）が増える（増える量の並びは試遊で決め直す値）。 */
    merchant: Object.freeze({
      name: '商人',
      type: 'hand',
      effect: 'income',
      after: 'discard',
      gauge: 'muscle',
      incomeAmounts: Object.freeze([1, 2, 3, 4, 5]),
      maxLevel: 5,
    }),
    /** エルフ: 列に置いている間、城の弓兵が攻防で剣として攻撃する（弓兵の剣の並びは試遊で決め直す値）。 */
    elf: Object.freeze({
      name: 'エルフ',
      type: 'column',
      effect: 'archer',
      after: 'discard',
      archerPowers: Object.freeze([2, 3, 4, 5, 6]),
      maxLevel: 5,
    }),
    /** 騎兵: 放つと剣の兵として出て（強さはレベルで決まり、出るたびに伸びない）、そのターンの攻防ではこちらの攻撃が先に当たる（剣の強さの並びは試遊で決め直す値）。 */
    cavalry: Object.freeze({
      name: '騎兵',
      type: 'release',
      effect: 'vanguard',
      unit: 'attack',
      after: 'discard',
      vanguardPowers: Object.freeze([7, 8, 9, 10, 11]),
      maxLevel: 5,
    }),
    /** 聖騎士: 混ぜて放った束から出る兵をすべて盾にし、区切りごとの量に上乗せする（上乗せの割合の並びは試遊で決め直す値）。 */
    paladin: Object.freeze({
      name: '聖騎士',
      type: 'mix',
      effect: 'berserk',
      after: 'discard',
      unit: 'defense',
      bonusPercents: Object.freeze([0, 10, 20, 30, 40]),
      maxLevel: 5,
    }),
    /** 結界師: 列に置いている間、攻防で城に結界が張られ、敵の攻撃を城の手前で受け止める（結界の量の並びは試遊で決め直す値）。 */
    warder: Object.freeze({
      name: '結界師',
      type: 'column',
      effect: 'barrier',
      after: 'discard',
      barrierAmounts: Object.freeze([2, 3, 4, 5, 6]),
      maxLevel: 5,
    }),
    /** 親方: 列に置いている間、攻防の修理の段で城が直り、放つと修理の兵として出る（強さはレベルで決まり、出るたびに伸びない）。札は放つ計算で修理の札1枚として数える（直す量・兵の強さの並びは試遊で決め直す値）。 */
    foreman: Object.freeze({
      name: '親方',
      type: 'column',
      effect: 'mend',
      after: 'discard',
      unit: 'heal',
      mendAmounts: Object.freeze([2, 3, 4, 5, 6]),
      troopPowers: Object.freeze([7, 8, 9, 10, 11]),
      linkSuit: 'potion',
      maxLevel: 5,
    }),
    /** 予言者: 控えに置いている間、段取りの間に山札の2枚目以降が見える（一番上に足して見える枚数の並びは試遊で決め直す値）。放っても何も出ない。 */
    prophet: Object.freeze({
      name: '予言者',
      type: 'hand',
      effect: 'peek',
      after: 'discard',
      peekCounts: Object.freeze([1, 1, 2, 2, 3]),
      maxLevel: 5,
    }),
    /** 武道家: 放つと剣の兵として出て（強さはいつも 6）、放った瞬間に控えに空いた枠があれば一定の確率で控えに戻る（戻る確率の並びは試遊で決め直す値）。 */
    martialArtist: Object.freeze({
      name: '武道家',
      type: 'release',
      effect: 'troop',
      unit: 'attack',
      after: 'hand',
      power: Object.freeze({ start: 6, step: 0, caps: Object.freeze([0]) }),
      handReturnChances: Object.freeze([0.3, 0.4, 0.5, 0.6, 0.8]),
      maxLevel: 5,
    }),
  }),
  startHero: Object.freeze({ id: 'newbie', level: 1 }),
  joker: Object.freeze({ returnChances: Object.freeze([0.25, 0.5, 0.75, 1]) }),
});
