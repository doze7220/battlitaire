# バトリティア

見た目はソリティア、結果はバトルになるターン制のパズルゲームです。スートごとの4つの山札からカードを列に積み、放った束が兵の群れになって、城を襲う敵を撃退します。

*   ブラウザの Canvas 2D と Vanilla JS（ES Modules）で動き、ビルドは不要です。
*   エンジンは `oz/` の OZ Engine です。`oz/` は外から届いたエンジン本体で、編集しません。エンジンの資料の入口は `oz/README.md` です。エンジンの使い方は、`oz/README.md` から読み始め、`oz/ENGINE_API.md` と分冊の `oz/ENGINE_API_UI.md`（UI 部品）だけを見ます（3D の層は使いません）。
*   実行には静的サーバを使います（`file://` で `index.html` を開いても動きません）。

---

## 同梱しているもの
`oz/three/vendor/` の Three.js（r187）は three.js authors の著作物で、MIT ライセンスで配布されています。ライセンスの全文は `oz/three/vendor/LICENSE` にあります。OZ Engine に同梱されているもので、バトリティアでは使っていません。

---

## 開発の進め方
本リポジトリは、Claude Code を用いた DIR/REQ/RES 駆動の AI 開発ワークフロー（OZFrameWorks AI駆動開発メソッド）で開発している。発注者（人間）向けの見取り図と操作手順は `_doc/PROJECT_README.md` を参照。
