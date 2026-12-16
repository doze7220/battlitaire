# RES: 作業レポート Interrupt : ヒュドラの一斉攻撃を割合にする
* 参照元REQ: `./_log/req/261216_1845_Interrupt_ヒュドラの一斉攻撃を割合にする.md`

## 1. 作業目的
ヒュドラの一斉攻撃の量を「首1本につき、ふつうの攻撃の 40%」に変える。保存データの型の番号を `01.03.00` から `01.04.00` に上げる。

## 2. 実装内容
* 原因: 一斉攻撃が首ごとに攻撃の伸びを足していたので、伸びが首の数だけ重なっていた（ACT5 で 52〜60、ACT6 で 60〜68）。
* 修正方針:
  * 一斉攻撃は、噛みつきの幅から量を1回だけ抽選し、首の数だけ同じ値を並べる。行動は割合 `bitePercent`（設定 `volleyPercent` の写し）を持つ。
  * 予告にするとき、「伸びを足す → 激昂をかけて切り捨て → 割合をかけて首ごとに切り上げ」の順で首1本の量を求める。この式は `enemyHeads.js` の `biteShareOf` にだけ書き、`createIntent`・`refreshIntent` の両方が呼ぶ。
  * 割合はマスターの表の `hydra_volley_percent`（40）に置く。DEBUG タブのスライダーは1本にする。

## 3. 対象ファイル
* `./js/master/enemySkills.js` : 更新（`hydra_volley_min`・`hydra_volley_max` を消し、`hydra_volley_percent` を追加）
* `./js/rules/buildEnemies.js` : 更新（`SKILL_VALUES` の `volley` の行、`BEHAVIOR_NEEDS` の `multihead`）
* `./js/rules/config.js` : 更新（`EnemyBehaviorSpec` の `volleyRange` を `volleyPercent` の説明に替えた）
* `./js/rules/enemyActions.js` : 更新（`volleyAction`、先頭の行動の形の並び）
* `./js/rules/enemyHeads.js` : 更新（`biteShareOf` を追加、`isIntentHeadsShape` に `bitePercent`、先頭の責務定義）
* `./js/rules/enemyIntent.js` : 更新（`createIntent`・`refreshIntent`）
* `./js/rules/combatants.js` : 更新（コメントだけ。`EnemyAction` に `bitePercent`、`bites` の説明、`EnemyIntent` の説明）
* `./js/rules/behaviors/multihead.js` : 更新（コメントだけ）
* `./js/rules/debugIntents.js` : 更新（コメントだけ）
* `./js/rules/debugControls.js` : 更新（コメントだけ）
* `./js/rules/debugRuleItems.js` : 更新（`multihead` の項目を `volleyPercent` の1本に）
* `./js/rules/saveVersion.js` : 更新（`SAVE_VERSION` を `'01.04.00'` に）
* `./js/view/debugText.js` : 更新（`volleyMin`・`volleyMax` を消し `volleyPercent` を追加）
* `./js/view/enemyInfoText.js` : 更新（`ENEMY_GUIDES.hydra` の2行、行の数は 6 のまま）
* `./js/view/battleText.js` : 更新（コメントだけ。「一斉攻撃 6・6・6」の例）

## 4. 詳細作業内容
* **作業内容**:
  * `volleyAction`: `rollAmount(behavior.biteRange, random, unit)` を1回だけ呼び、`bites` に同じ値を首の数だけ並べ、`bitePercent: behavior.volleyPercent` を持たせた（`amount` は並べた値の合計）。噛みつきの行動は `bitePercent` を持たない。乱数は「量1回 → 間隔1回」の順（`multihead.js`・`debugIntents.js` の呼び方は変えずにこの順になる）。
  * `biteShareOf(amount, bitePercent)`: `bitePercent` が無ければ量をそのまま返し、あれば `Math.floor((amount * bitePercent + 99) / 100)` を返す。
  * `createIntent`: `bites[i]` を `{ baseAmount: 量+伸び, amount: biteShareOf(ragedAmount(量+伸び), action.bitePercent) }` にした。`bitePercent` は `...rest` で予告に写る。
  * `refreshIntent`: 同じ式で、割合は予告の `bitePercent` を読む。
  * `isIntentHeadsShape`: `bitePercent` は無いか、`bites` があるときの 0 以上の整数。首を持たない敵は無いときだけ通す。
  * DEBUG: `${typeId}.volleyPercent`（種類 `percent`、名前 `volleyPercent`、効く時期 `nextIntent`）。`js/scenes/debugRuleSliders.js` の `percent` の範囲と「%」は既存のものを使った。
  * 敵情報のヒュドラは `'構えたあと一斉攻撃。'`・`'首が減るほど弱まる。'` に替えた（行の数 6）。
* **確かめた結果**:
  * `node tools/check.mjs`: OK（327 ファイル）、`node tools/checkIds.mjs`: OK、`node tools/listStages.mjs --check`: OK。いずれも終了コード 0。
  * 変更した `.js` 全部が `node --input-type=module --check` を通る。
  * `js/`・`tools/` に `volleyRange`・`volley_min`・`volley_max`・`volleyMin`・`volleyMax` は残っていない。
  * `node tools/listStages.mjs` の変更前後の差分は、ACT5・ACT6 のヒュドラの「一斉攻撃」の幅だけ（ACT5: `52〜60` → `24`、ACT6: `60〜68` → `24〜28`）。噛みつき・防御の幅は同じ。
  * ルール層の関数の確かめ（一時フォルダのスクリプトで `volleyAction`・`createIntent` を呼んだ。抽選 5・6・7。どの行も、1ターン目で作った予告を `refreshIntent` でそのターンに数え直した値と一致した）:

    | ACT（伸び） | 戦闘のターン | 首1本（実際） | 首4本の合計（実際） | 首3本の合計（実際） | 首2本の合計（実際） | 表と一致 |
    | --- | --- | --- | --- | --- | --- | --- |
    | ACT5（+8） | 1 | 6・6・6 | 24・24・24 | 18・18・18 | 12・12・12 | はい |
    | ACT5（+8） | 16 | 6・7・8 | 24・28・32 | 18・21・24 | 12・14・16 | はい |
    | ACT5（+8） | 20 | 11・12・12 | 44・48・48 | 33・36・36 | 22・24・24 | はい |
    | ACT6（+10） | 1 | 6・7・7 | 24・28・28 | 18・21・21 | 12・14・14 | はい |
    | ACT6（+10） | 16 | 8・8・8 | 32・32・32 | 24・24・24 | 16・16・16 | はい |
    | ACT6（+10） | 20 | 12・13・14 | 48・52・56 | 36・39・42 | 24・26・28 | はい |

    要件1の例（伸び 8・激昂 120%・首4本・抽選 7）は、首1本 8・合計 32・`baseAmount` 15（予告の合計は 60）になった。
  * 改行コード: 各ファイルの元の改行を保った（変更は変えた行だけ）。

## 5. 開発資料の更新予定
* **`PROJECT_ARCHITECTURE.md` 2章**： 一斉攻撃の首1本の量の式の持ち主が `enemyHeads.js` に決まったので、「首ごとの噛む先と受け止めの割り振り・全回復の量: `enemyHeads.js`。」を「首ごとの噛む先と受け止めの割り振り・一斉攻撃の首1本の量・全回復の量: `enemyHeads.js`。」に更新する（反映済み）。層の地図・import の向きは変わらない。

## 6. 懸念事項・要確認ポイント
* 【関連する責務】の記述と実コードの相違は見つからなかった。
* **発注者に見てほしい所**:
  * ゲームを静的サーバで開き、コンソールにエラーが出ない。
  * デバッグを付けずに開くと、最高記録と中断データ（タイトルの「再開」）が消え、英雄の記録（解放とレベル）と設定（音量・演出の速さ）は残っている。もう一度開いても、その後の最高記録・中断データは消えない。
  * DEBUG タブで ACT5 のヒュドラを出し、次の行動に「一斉攻撃」を指定すると、予告の札に首4本ぶんの 6 が並ぶ（激昂の前）。HP を減らして首を3本・2本にしてから指定し直すと、6 が3つ・2つになる。ACT6 では1本 6 か 7 になる。
  * 攻防で首ごとに出る数字（「受け止め N」「城 -N」）の合計が、予告の数字の合計と合う。首ごとの狙う先は今までと同じ。
  * DEBUG タブに「一斉攻撃の首1本の割合」のスライダーが 40% で出て、動かすと次の一斉攻撃の予告から量が変わる。
  * 敵情報のヒュドラの説明に「首が減るほど弱まる。」が出て、窓からはみ出さない。
  * 試遊で釣り合いを見る所：構えのターンに備えれば一斉攻撃を受けきれるか。逆に軽すぎて、構えを気にしなくてよくなっていないか。首を減らすと楽になったと感じるか。
* 画面（実際の描画）と中断データの読み戻しは、ここでは動かして確かめていない。
