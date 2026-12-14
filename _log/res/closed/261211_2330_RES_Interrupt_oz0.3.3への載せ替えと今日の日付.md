# RES: 作業レポート Interrupt : oz/ 0.3.3 への載せ替えと今日の日付（Engine.today）
* 参照元REQ: `./_log/req/261211_2314_Interrupt_oz0.3.3への載せ替えと今日の日付.md`

## 1. 作業目的
`oz/` を 0.3.3 に置き換えた後の仕上げ。憲法の貼った文面の「時間の受け渡し」を 5-2 に合わせ、今日の日付の読み方を `new Date()` から `Engine.today()` に置き換え、日付の持ち主の検査に `Engine.today` を足す。

## 2. 実装内容
* 憲法3章の「時間の受け渡し」の項の末尾に、`oz/README.md` 5-2 と同じ「実の日付は `Engine.today()` で取る」の文を足した。貼った部分（「前置き」から「決まりの検査」まで）が 5-2 の囲みの中と1字も違わないことを、行ごとの比較（14行）で確かめた。1章は変えていない。
* `dateSeed.js`: `todaySeed` は `Engine.today()` を読む。`seedOfDate` は `{ year, month, day }` を受け、`year * 10000 + month * 100 + day` を返す。種の値は従来と同じ。`Date` は使わない。
* `tools/check.mjs`: 端末の日付の行の `patterns` に `Engine.today` の式を足し、`message` を更新した。

## 3. 対象ファイル
* `./PROJECT_CONSTITUTION.md` : 更新（3章「時間の受け渡し」の項のみ）
* `./js/scenes/dateSeed.js` : 更新
* `./tools/check.mjs` : 更新（端末の日付の行のみ）

## 4. 詳細作業内容
* **作業内容**:
  * 上記のとおり。`node tools/check.mjs` は `check: OK（283 ファイル）`、終了コード 0。
  * `dateSeed.js`・`tools/check.mjs` は `node --input-type=module --check` を通った。
  * 関連責務の記述と実コードの相違はなかった。

## 5. 開発資料の更新予定
* **責務の持ち主「日付」（2章）**： 「端末の日付（`Engine.today`・`Date`）を読むのは `js/scenes/dateSeed.js` の `todaySeed`。」に、表（`FORBIDDEN_TOKENS`）と同じ中身へ直す。

## 6. 懸念事項・要確認ポイント
* 憲法3章のほかの項との重なり・食い違いは見つからなかった。
* 発注者に見てほしい所:
  * ゲームを静的サーバで開き、コンソールにエラーが出ない。
  * タイトルから始めて、今日の敵の並び（最初のステージ・その先の敵）が作業の前と同じ。結果の画面の「もう一度」でも同じ日の並びになる。
  * デバッグ（URL のデバッグの入口）で始めても、今までどおり盤面が開く。
  * `node tools/check.mjs` が `check: OK` を出す。
* ブラウザでの実行確認は行っていない。
