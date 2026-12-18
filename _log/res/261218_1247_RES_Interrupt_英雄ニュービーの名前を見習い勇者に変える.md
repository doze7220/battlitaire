# RES: 作業レポート Interrupt : 英雄「ニュービー」の名前を「見習い勇者」に変える
* 参照元REQ: `./_log/req/261218_1247_Interrupt_英雄ニュービーの名前を見習い勇者に変える.md`

## 1. 作業目的
英雄「ニュービー」の画面に出る名前・マスターの表のメモの列・コードのコメント・今の状態を書いた資料を「見習い勇者」に改める。識別子 `newbie`・効き目・値・★・休み・絵・保存データの型の番号は変えない。

## 2. 実装内容
* 名前の正本は `js/master/heroes.js` の `newbie` 行の `name`。これを変えると、`RULES.heroes` の `name` と英雄の記録の行の `name`（`heroRecord.js` の `heroRecordRows` が表から取る）を通じて、画面の名前が出る所はすべて追従する。
* 作業の始めに `js/`・`tools/`・`assets/`・`index.html` を「ニュービー」で検索した。ヒットは REQ 要件2の表と完全に一致（`heroes.js` 2、`heroSkills.js` 8、`bossHeroes.js` 3、`constants.js` 1、`heroRoster.js` 3、`debugText.js` 1）。画面に出る書き写しはなかった。`heroText.js` の `HERO_GUIDE_TEXTS` の `newbie` にも名前はなく、変えていない。
* 名前の長さ: 「ニュービー」「見習い勇者」はどちらも全角 5 字。名前を前に付ける文字を作る所は、名前を表から読んで連結するだけで、字数に依存する幅の計算は無く、折り返しも変わらない。
* 保存データ: `heroRecord.js` の記録は識別子とレベル・解放を持ち、名前は `heroRecordRows` で表から求めるだけ（保存しない）。`suspendData.js` の `heroes` は `{ ...hero }`（識別子・レベル・出た回数）で名前を持たない（`name` は敵の表示用に `enemySpecOf` から求める箇所のみ）。よって `SAVE_VERSION` は上げていない。

## 3. 対象ファイル
* `./js/master/heroes.js` : 更新（`name`・`memo`）
* `./js/master/heroSkills.js` : 更新（`memo` 8行）
* `./js/master/bossHeroes.js` : 更新（`memo` 3行）
* `./js/master/constants.js` : 更新（`start_hero_id` の `memo`）
* `./js/rules/heroRoster.js` : 更新（ドキュメントコメント 3か所）
* `./js/view/debugText.js` : 更新（`@returns` の例）
* `./_doc/PROJECT_MILESTONE.md` : 更新（3か所）
* `./_doc/バトリティア_アイデアメモ_成長.md` : 更新（261218 注の1行を、261216 注の行のすぐ後に追加）

## 4. 詳細作業内容
* **作業内容**:
  * 上記のファイルの「ニュービー」を「見習い勇者」に置換（言い回しは変えず名前のみ）。
  * 検証: 変更した 6 つの .js に `node --input-type=module --check` を実行し、すべて通過。`node tools/check.mjs` は OK（339 ファイル、終了コード 0）、`node tools/checkIds.mjs` は OK。
  * Node で `RULES.heroes.newbie` を出力: `name` は `見習い勇者`。ほかの列（star 1・type release・effect troop・after discard・unit attack・power start 1 / step 1 / caps [10,15,20,25,30]・maxLevel 5）は変更なし。
  * 検索: `js/`・`tools/`・`assets/`・`index.html`・`_doc/PROJECT_MILESTONE.md` に「ニュービー」は残っていない。
  * `_log/`・`_doc/COWORK_STATUS.md`・`COWORK_STATUS_CLOSED.md`・ほかのアイデアメモは変更していない。

## 5. 開発資料の更新予定
* 該当なし（`PROJECT_ARCHITECTURE.md` に「ニュービー」はなく、影響なし。未読・未変更）。

## 6. 懸念事項・要確認ポイント
* 特になし。画面で英雄画面・ジョーカーの札・休みの知らせの名前が「見習い勇者」と出ることの目視確認をお願いする。
