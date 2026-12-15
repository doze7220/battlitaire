/**
 * このゲームの決まりの表 RULES を持ち、oz/tools/ の検査に渡す入口（node tools/check.mjs で実行する開発用のスクリプト）。
 * 検査の処理とエンジンの標準の決まりは oz/tools/ に任せ、ここには表だけを書く。
 * ゲームの実行時には読まない（index.html・js/ から import しない）。
 */
/*
 * 表と開発資料:
 *   DEPENDENCIES は開発資料 PROJECT_ARCHITECTURE.md の1章「層の地図」、FORBIDDEN_TOKENS と
 *   DEPENDENCIES の assets/sprites/** の行は2章「責務の持ち主」と同じ中身である。
 *   表を変えるときは開発資料の1章・2章も合わせて直し、開発資料を変えるときは表も合わせて直す。
 *
 * 表を変えるときの書き足す手順:
 *   - js/ の下にフォルダ（層）を足したら DEPENDENCIES に行を足し（最後の js/** の行より前。ファイルを限った行は
 *     そのフォルダの行より前。上から最初に合った行が使われる）、HEAD・DOC_COMMENTS の範囲に入っているかを見直す。
 *   - 層の import してよい向きを変えたら、その行の allow を直す。
 *   - 責務の持ち主（2章の、語で探せる概念）を足したら FORBIDDEN_TOKENS に行を足す（rule は '責務の持ち主'、
 *     scope は ['js/**']、allowedIn は持ち主のファイル、patterns は語の前後に (?<![\w$]) と (?![\w$]) を付けた
 *     g 付きの式、message は持ち主が分かる短い文）。標準の決まりと同じ語（localStorage・AudioContext など）の行は
 *     書かない（二重に出る）。import で守る持ち主（assets/sprites/ など）は DEPENDENCIES の allow で守る
 *     （持ち主の行だけが許す）。
 *   - index.html の import map を変えたら IMPORT_MAP を同じ置き換えに直す。
 *   - js/ の外に検査するソースのフォルダを足したら SOURCE_ROOTS・GAME_SCOPE・HEAD・DOC_COMMENTS を見直し、
 *     .js・.mjs 以外の拡張子のソースを置くなら SOURCE_EXTENSIONS を直す。
 *   - 開発資料の大きさの目安を変えたら DOC_FILES を直す（開発資料の冒頭の記載方針と合わせる）。
 *
 * 表で書けない決まり（開発資料と憲法の文面、または読むときの確かめで守る）:
 *   (1) 層の地図に無い場所のファイルは、最後の js/** の行で import をしているものだけが違反になり、
 *       import をしていないファイルは見逃す。
 *   (2) 数値・文字列などの定数（例 export const X = 3;）と、名前の一覧の export { a, b }; ・ export default 式; には、
 *       ドキュメントコメントを求めない（oz/tools/checkSource.mjs の checkDocComments の「対象にしないもの」。
 *       憲法3章「ドキュメントコメントの義務付け」で守る）。
 *   (3) js/master/ の表の形（列の並び・flag・id の重なり・値の型・凍結）は、表で書けないので
 *       js/rules/masterRows.js が読むときに確かめる。
 */
import { defineRules, runGameCheckIfDirect } from '../oz/tools/checkGame.mjs';

/** このゲームの決まりの表（凍結）。項目の意味は oz/tools/checkRunner.mjs の型 Rules */
export const RULES = defineRules({
  SOURCE_ROOTS: ['js'],
  SOURCE_EXTENSIONS: ['.js', '.mjs'],
  GAME_SCOPE: ['js/**'],
  HTML_FILES: ['index.html'],
  IMPORT_MAP: { 'oz': 'oz/index.js', 'assets/': 'assets/' },
  DEPENDENCIES: [
    { from: 'js/main.js', allow: ['oz/index.js', 'js/scenes/**', 'js/rules/**', 'js/audio/**'] },
    { from: 'js/rules/config.js', allow: ['js/rules/**', 'js/master/**'] },
    { from: 'js/rules/**', allow: ['js/rules/**'] },
    { from: 'js/master/**', allow: [] },
    { from: 'js/scenes/**', allow: ['js/scenes/**', 'oz/index.js', 'js/rules/**', 'js/view/**', 'js/anim/**', 'js/audio/**'] },
    { from: 'js/looks/**', allow: ['js/looks/**'] },
    { from: 'js/view/spriteView.js', allow: ['js/view/**', 'js/looks/**', 'assets/sprites/**'] },
    { from: 'js/view/troopBakes.js', allow: ['js/view/**', 'js/looks/**', 'oz/index.js'] },
    { from: 'js/view/**', allow: ['js/view/**', 'js/looks/**'] },
    { from: 'js/anim/**', allow: ['js/anim/**', 'js/looks/**', 'js/view/campSlots.js', 'js/view/bodyPoints.js', 'js/view/figureScale.js'] },
    { from: 'js/audio/**', allow: [] },
    { from: 'js/ui/**', allow: ['js/ui/**', 'oz/index.js'] },
    // 層の地図に無い場所のファイルの import を違反にする
    { from: 'js/**', allow: [] },
  ],
  FORBIDDEN_TOKENS: [
    {
      rule: '責務の持ち主',
      scope: ['js/**'],
      allowedIn: ['js/scenes/playRng.js'],
      patterns: [/(?<![\w$])Math\s*\.\s*random(?![\w$])/g],
      message: 'Math.random を呼ぶのは js/scenes/playRng.js だけです',
    },
    {
      rule: '責務の持ち主',
      scope: ['js/**'],
      allowedIn: ['js/scenes/dateSeed.js'],
      patterns: [/(?<![\w$.])Date(?![\w$])/g, /(?<![\w$])Engine\s*\.\s*today(?![\w$])/g],
      message: '端末の日付（Engine.today・Date）を読むのは js/scenes/dateSeed.js だけです',
    },
    {
      rule: '責務の持ち主',
      scope: ['js/**'],
      allowedIn: ['js/main.js'],
      patterns: [/(?<![\w$])location(?![\w$])/g, /(?<![\w$])URLSearchParams(?![\w$])/g],
      message: 'URL を読むのは js/main.js だけです',
    },
    {
      rule: '責務の持ち主',
      scope: ['js/**'],
      allowedIn: ['js/main.js', 'js/scenes/settingsStore.js', 'js/scenes/suspendStore.js', 'js/scenes/bestStore.js', 'js/scenes/heroStore.js', 'js/scenes/saveVersionStore.js'],
      patterns: [/(?<![\w$])Storage(?![\w$])/g],
      message: 'Storage を呼ぶのは js/main.js と js/scenes/ の settingsStore.js・suspendStore.js・bestStore.js・heroStore.js・saveVersionStore.js だけです',
    },
    {
      rule: '責務の持ち主',
      scope: ['js/**'],
      allowedIn: ['js/scenes/soundCues.js', 'js/scenes/bgmCues.js'],
      patterns: [/(?<![\w$])Sound(?![\w$])/g],
      message: 'Sound を呼ぶのは js/scenes/soundCues.js・bgmCues.js だけです',
    },
    {
      rule: '責務の持ち主',
      scope: ['js/**'],
      allowedIn: ['js/view/troopBakes.js'],
      patterns: [/(?<![\w$])CanvasCache(?![\w$])/g],
      message: 'CanvasCache を使うのは js/view/troopBakes.js だけです',
    },
    {
      rule: '責務の持ち主',
      scope: ['js/**'],
      allowedIn: [],
      patterns: [/(?<![\w$])Engine\s*\.\s*addButton(?![\w$])/g],
      message: 'Engine.addButton は使いません（当たり判定は js/view/ の hitTest など）',
    },
  ],
  HEAD: { scope: ['js/**', '*.html'], marker: '', maxLines: 3 },
  DOC_COMMENTS: { scope: ['js/**'], consts: ['js/**'] },
  DOC_FILES: { pattern: /^PROJECT_ARCHITECTURE(_.+)?\.md$/, maxChars: 5000, maxItemChars: 300, bodyStart: /^## 1\./ },
});

runGameCheckIfDirect(import.meta.url, RULES);
