# RES: 作業レポート Interrupt : 始まりの場面の見出しを中央にそろえ、敵の名前をアイコンの上へ移す
* 参照元REQ: `./_log/req/261217_1253_Interrupt_始まりの場面の見出しと敵の名前の配置を直す.md`

## 1. 作業目的
始まりの場面の「ACT N」と「STAGE」＋番号の組を画面の中央にそろえ、今の敵の名前を真ん中のアイコンのすぐ上へ小さくして移す。名前の場所を空けるためアイコンの列を 40px 下げ、名前はずれが終わってから出す。

## 2. 実装内容
* 見出し: `HEADING_ACT_CENTER` の x を 360 に。「STAGE」のロゴと番号を、組の中心 (360, 470)・ロゴ倍率 0.6・番号倍率 0.7・間隔 8 の定数で持ち、`headingStageSpots(layout, logoWidth, digitsWidth)` が両者の中心 x を求める（組の幅 = ロゴ幅 + 間隔 + 番号幅、左から詰める）。幅は `spriteView.js` の `logoWidth`（ロゴの `bounds` の幅 × 倍率）・`digitsWidth`（`DIGIT_CELL.w` × 倍率 × 桁数）で測る。
* 名前: `ENEMY_NAME_CENTER` y 560、フォント bold 44px、縁 9。英雄の枠の上の名前は、この1か所の描画に置き換わった。
* 列: `ROW_Y` を 680 に。
* 名前を出すか: `LineupIntroLook.enemyName` を `sample()` で `!moving || shiftP >= 1` として書き、view は真のときだけ描く。`closing` では `shiftP` が 1 なので真のまま。

## 3. 対象ファイル
* `./js/view/lineupIntroLayout.js` : 更新
* `./js/view/lineupIntroView.js` : 更新
* `./js/anim/lineupIntroShow.js` : 更新
* `./js/view/spriteView.js` : 更新

## 4. 詳細作業内容
* **作業内容**:
  * `lineupIntroLayout.js`: 値の変更（上記）、`headingStage` を `{ x, y, logoScale, digitsScale, gap }` に変更、`headingDigits` と関連定数を削除、純粋関数 `headingStageSpots` を追加。JSDoc を更新。
  * `spriteView.js`: `logoWidth`・`digitsWidth` を追加。`LOGO_TABLE` の説明を「描く大きさには使わない（`logoWidth` が幅を測るときだけ読む）」に変更。`LOGO_TABLE` の `@type` に `bounds: {minX, minY, maxX, maxY}` を足した（型の説明のみ）。`drawLogo`・`drawDigits` は変えていない。
  * `lineupIntroView.js`: 「STAGE」の組を `headingStageSpots` の値で描く。名前は `look.enemyName` が真のときだけ描く。
  * `lineupIntroShow.js`: `LineupIntroLook` に `enemyName` を追加（型・初期値・`sample()`・先頭の責務定義の値の並び）。段・時間・`settleMs()`・`isSettled()`・`tap()` は未変更。
  * 確認:
    * 4ファイルとも `node --input-type=module --check` を通過。`node tools/check.mjs`・`node tools/checkIds.mjs` は OK・終了コード 0。
    * `headingDigits` の参照は `js/` に残っていない。改行は LF のまま。
    * `LineupIntroShow` を Node で動かした `enemyName` の値:

      | 場面 | 値 |
      | --- | --- |
      | `currentIndex` 0 の場面の初め | true |
      | `currentIndex` 2 の初め | false |
      | `currentIndex` 2 のずれの途中 | false |
      | `currentIndex` 2 のずれの終わり | true |
      | `currentIndex` 2 の途中のタップの直後 | true（段は `lineup`） |
      | `currentIndex` 2 の `closing` の途中 | true（`hint` は false） |
    * `headingStageSpots` はロゴ幅 100・番号幅 40 のとき logoX 336・digitsX 414（組は 286〜434 で中心 360）。確認用スクリプトはリポジトリに残していない。
    * 実際のロゴの `bounds` 幅による見た目の寸法と描画の目視は未確認（Canvas で描いていない）。

## 5. 開発資料の更新予定
* **該当なし**： 責務の持ち主・層の地図・import の向きに変更はない。

## 6. 懸念事項・要確認ポイント
* 【関連する責務】の記述と実コードの相違: なし。
* **発注者に見てほしい所**（ステージの移動・敵の切り替え・始まりの場面の出し直しは、URL に `?debug` を付けた DEBUG タブでできる）:
  * 見出し: 「ACT N」と、「STAGE」と番号の組が、どちらも画面の中央にそろう。番号がロゴのすぐ隣にある（間隔 8 でよいか）。
  * ふつうのステージ（2 以降）: ✗ が付いて列がずれ、今の敵が真ん中に来てから、その上に名前が出る。動きの途中でタップすると、止まった形と一緒に名前が出る。もう一度タップすると、名前もほかと一緒に薄くなって消える。
  * ACT のステージ1: 題の後、名前が初めから出ている。
  * ボスのステージ（ACT1・ACT2 の長い名前）: 名前が切れず、名前・アイコンの上の「BOSS」・下の大きい「BOSS」・英雄の枠が重ならない。
  * ボスの手前のステージ: 右の端の「BOSS」と「ボスまで あと N」が、名前・英雄の枠と重ならない。
  * 名前の大きさ・高さ、下げた列の高さ、名前のなくなった英雄の枠の上の空き具合がこれでよいか。
  * 英雄を替える操作と「タップで開始」は、今までと同じ。
* テストプレイ: 発注者が確認し、OK。
* 持ち越し（今回の対象外の古いコメント。動きに影響しない）
  * `js/view/spriteView.js` の `LOGO_TABLE` の説明の「ゲームは px をそのまま（倍率 1）描く」: 実際は `drawLogo` が倍率を受け取り、「STAGE」を 0.6 倍で描く。
