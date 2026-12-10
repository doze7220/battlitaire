# RES: 作業レポート Interrupt : 自動兵士の専用の絵
* 参照元REQ: `./_log/req/261210_2207_Interrupt_自動兵士の専用の絵.md`

## 1. 作業目的
自動兵士を、体の円の薄いオレンジの塗りではなく、種類ごとの専用のスプライトで描く。絵のファイルは今は構えの絵の写しで、後で発注者が描き直して同じ名前で差し替える。

## 2. 実装内容
* 原因: 兵の絵が描き直されて丸い体の位置がずれ、体の円への塗りが合わなくなった。
* 修正方針: 自動兵士の見た目を塗りではなく専用の絵（`TroopLook.autoLook`）にした。`drawTroop` は、auto が真で傷ついていない自軍の兵の行（`autoLook` を持つ attack・defense・heal）では `autoLook` を使う。精鋭の印も付いていれば自動兵士の絵が優先（`autoLook` を先に判定し、なければ `eliteLook`）。傷ついた自動兵士は今までどおりふつうの傷ついた姿。英雄は英雄の絵（後で上書き）。
* 焼き付けは `attackAuto`・`defenseAuto`・`healAuto` の3つ（配置の兵の大きさ）。今までの `:auto` の3枚はなくなった。

## 3. 対象ファイル
* `./assets/sprites/unit_soldier_sword_auto.js`・`unit_soldier_shield_auto.js`・`unit_soldier_hammer_auto.js` : 新規（構えの絵のバイト単位の複製）
* `./js/view/spriteView.js` : 更新（import・`SPRITE_IDS`（JSDoc 含む）・`SPRITE_TABLE`・ファイル名の項・識別子の説明）
* `./js/view/troopView.js` : 更新
* `./_doc/SPRITE_RULES.md` : 更新（6・8・9章）

## 4. 詳細作業内容
* **作業内容**:
  * 3枚の写しを `cp` で作り `cmp` で一致を確認。
  * `troopView.js`: `AUTO_BODY_COLOR`・`drawTintedFigure`・`autoBake`・行の `autoTint`・`add` の `auto` 引数・`:auto` の焼き付けの段を削除。`AUTO_FILL_RATIO`（値 0.84・名前そのまま）は残し、説明を傷ついた石像の塗りの割合に直した。ファイル先頭の責務・`TroopLook` の型・`TROOP_LOOKS`・`createTroopBakes`・`drawTroop` の JSDoc を直した。
  * `SPRITE_RULES.md`: 8章に `_auto`、9章に小の一覧3枚（32→35枚）と写しの一覧3枚（13→16枚）、6章を自動兵士は色の円を使わない書き方に直した。
  * 検証: 変更した2つの .js の構文チェック OK、`node tools/check.mjs` は `OK`。

## 5. 開発資料の更新予定
* 該当なし

## 6. 懸念事項・要確認ポイント
* 【関連する責務】と実コードの相違は特になし。
* **発注者に見てほしい所**
  * 強化で「毎ターン 剣の兵」「毎ターン 盾の兵」「毎ターン ハンマーの兵」を取ると、ターンの始まりに陣地に現れる自動兵士に薄いオレンジの円が出ず、それぞれの種類の兵の絵（今は写しなので、ふつうの兵と同じ見た目）で出る。
  * 精鋭の確率を取っていても、自動兵士は自動兵士の絵で出る。
  * ふつうの兵・精鋭・石像・英雄の兵の見え方と、進み方・結果は今と同じ。
  * 写しのファイル（`assets/sprites/unit_soldier_<種類>_auto.js`）を描き直して同じ名前で差し替えれば、自動兵士だけが新しい絵で出る。
