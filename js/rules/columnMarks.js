/**
 * 責務: 列の印（敵が予告で列に付ける印。予告の任意の項目 `mark`）の種類の表・印を付ける列の選び方・今出ている印（選び直しを含む）・印を済みにすること・
 * 印の種類ごとの効き目の判定（ひとりでに放つ・列を選び直す・放てなくする・魅了する）・列が減ったときに印を範囲に収めること・中断データの印の形の確かめ（純粋関数。ルール層）。乱数は呼ばない。放つ計算は release.js の computeRelease をそのまま使う。
 */
/**
 * 足すときに書き足す所（列の印の種類）:
 * - 列に印を付ける敵を足すときは、行動の決まりで、行動に印の求め（`mark: { kind }`）を付ける（`js/rules/enemyActions.js` の `confusedAction` の要領）。
 * - 印の列を付けるのは `js/rules/enemyTurn.js` の `INTENT_ADDITIONS` の3行目（印の列。`withMarkColumn`）。
 * - 新しい印の種類は、`js/rules/columnMarks.js` の `MARK_KINDS` に1行（ルール上の効き目。効き目は `releases`・`follows`・`locks`・`charms`）。
 *   - ひとりでに放つ操作の本体は `js/rules/Game.js` の `releaseMarked`・`canReleaseMarked`（`marksRelease` で表から引く）、盤面の流れ `js/scenes/boardFlow.js` の `'mark'`、`js/scenes/BoardScene.js` の `releaseMarked`。ひとりでに放つ印の種類を足すだけなら、これらへの書き足しは要らない。
 *   - 別の効き目の操作を足すなら、`Game` に問い合わせ・操作を足し、`canResolveBattle` の条件を見直すほか、`js/scenes/boardFlow.js` と `js/scenes/BoardScene.js` も見直す。
 * - `js/view/markLooks.js` の `MARK_LOOKS` に1行（色・印の絵）。
 * - `js/view/battleText.js` の `MARK_LABELS`（予告の札・始まりの文字の印の名前）と `MARK_CALL_LABELS`（ひとりでに放つときの呼び）に1行ずつ。
 * - 中断データ: 印の種類を足すだけでは型の番号の `ZZ` は上げない（形の確かめは `isColumnMarkShape`）。
 * - 印の列の選び方を変えるときは `pickMarkColumn`。
 * - 列の数が減ったときに印を範囲に収めるのは `markWithinColumns`（新しい印の種類は `follows` の有無で扱いが決まる）。
 * - 動く印（`follows`。♫）: 列は予告に保存した値を使わず `activeMark` が毎回選び直すので、印の列を読む所は `Game.columnMark()` を通す（`mark.column` を直に読まない）。
 * - 放てない印（`locks`。♫）: `Game.canRelease` が `marksLock` で表から引いて、印の列を自分で放てなくする。
 * - ターンの始めに放って兵を敵につける印（`charms`。♫）: 放つ操作は `Game.charmMarked`（`releaseColumn` の `toEnemy`）、敵についた兵の数え方・予告の付け足し・形の確かめは `js/rules/enemyCharm.js`、
 *   予告への付け足しは `js/rules/enemyTurn.js` の `INTENT_ADDITIONS` の4行目、盤面の流れは `js/scenes/boardFlow.js` の `'charm'`・`js/scenes/BoardScene.js`、攻防の後の次のフェーズは `BattleShowScene` の `onNextPhase`。
 */

import { computeRelease } from './release.js';

/** 混乱の印の種類の識別子（印の列の束が、攻防の前に行動を使わずにひとりでに放たれる） */
export const CONFUSE_MARK = 'confuse';

/** ♫ の印の種類の識別子（段取りの間、いちばん長い束の列に合わせて動き、その列は自分で放てない。次のターンの始めに束が敵側へ放たれる） */
export const SONG_MARK = 'song';

/**
 * 印の種類 → ルール上の効き目の表。`releases` は、行動を使い切った後・攻防の前に、印の列の束をひとりでに放つか。
 * `follows` は、段取りの間、今の列で印の列を選び直すか（偽なら予告に保存した列のまま）。`locks` は、印の列を自分で放てないか。
 * `charms` は、次のターンの始めに印の列の束を放ち、放った兵を敵につけるか。
 * 別の印はここへ1行足す。表にない種類は、ルール層は印として扱わない（`isColumnMarkShape` が偽）。見た目は `js/view/markLooks.js` の `MARK_LOOKS`。
 * @type {Readonly<Object<string, Readonly<{ releases: boolean, follows: boolean, locks: boolean, charms: boolean }>>>}
 */
export const MARK_KINDS = Object.freeze({
  [CONFUSE_MARK]: Object.freeze({ releases: true, follows: false, locks: false, charms: false }),
  [SONG_MARK]: Object.freeze({ releases: false, follows: true, locks: true, charms: true }),
});

/**
 * 行動が持つ印の求め（列はまだ決まっていない）。
 * @typedef {Object} MarkRequest
 * @property {string} kind 印の種類（`MARK_KINDS` のキー）
 */

/**
 * 予告の列の印。予告はターンの始めに1回決まり、`follows` でない印の列はターンの間も変わらない（置く・捨てる・束を移す・別の列を放つ・印の列を自分で放つ、のどれをしても同じ）。
 * `follows` の印（♫）は `column` を使わず、`activeMark` が今の列で選び直す。
 * @typedef {Object} ColumnMark
 * @property {string} kind 印の種類（`MARK_KINDS` のキー）
 * @property {number} column 印の列の番号（0 から）。`follows` の印では使わない（予告を作ったときの列）
 * @property {boolean} settled その印の効き目が済んだか。ひとりでに放つ印（混乱）は、放った・空振りした・防いだ後に `settleMark` で真になる。♫ は `charmMarked` が印を済みにせず（予告が次のターンで入れ替わる）、いつも偽のまま
 */

/**
 * 印を付ける列を選ぶ（乱数は呼ばない）。束の枚数が多い列 → 束の数値の合計（放つ計算の区切りの `sum` の合計。札の数字 + 札の +◯。束の補正は入らない）が高い列 → 左の列 の順。全部空なら 0。
 * @param {import('./card.js').Card[][]} columns 列（`[0]` が一番下）
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @param {import('./release.js').ReleaseBoost} boost 放つ計算の足し分（`releaseBoostOf` の値）
 * @returns {number} 印を付ける列の番号
 */
export function pickMarkColumn(columns, config, boost) {
  let best = 0;
  let bestCount = -1;
  let bestSum = -1;
  for (let c = 0; c < columns.length; c += 1) {
    const count = columns[c].length;
    const sum = computeRelease(columns[c], config, boost).segments.reduce((total, seg) => total + seg.sum, 0);
    if (count > bestCount || (count === bestCount && sum > bestSum)) {
      best = c;
      bestCount = count;
      bestSum = sum;
    }
  }
  return best;
}

/**
 * 予告が印の求めを持てば、列を選んで列の印（`ColumnMark`）にした新しい予告を返す。持たなければ同じ予告を返す（元の予告は書き換えない。印の求めがなければ `mark` のキー自体を持たない）。
 * @param {Object} intent 印の求め `MarkRequest` を持ちうる途中の予告（`createIntent` の戻り値。`mark` は求めのまま）
 * @param {import('./card.js').Card[][]} columns 列
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @param {import('./release.js').ReleaseBoost} boost 放つ計算の足し分
 * @returns {Object} 印を持つなら `mark` を `{ kind, column, settled: false }` にした新しい予告。持たなければ引数のまま
 */
export function withMarkColumn(intent, columns, config, boost) {
  if (!intent || !intent.mark) return intent;
  return {
    ...intent,
    mark: { kind: intent.mark.kind, column: pickMarkColumn(columns, config, boost), settled: false },
  };
}

/**
 * 今出ている（まだ済んでいない）印を返す。`follows` の印（♫）の列は、保存した列（`mark.column`）を使わず、渡された今の列で `pickMarkColumn` を呼び直して選ぶ
 * （列の染め・印・予告の札・放てない列・魅了で放つ列は、すべてここで求めた列を読む）。`follows` でない印（混乱）は予告の `column` のまま。乱数は呼ばず、状態も変えない。
 * @param {{ mark?: ColumnMark }|null} intent 予告
 * @param {import('./card.js').Card[][]} columns 今の列（`[0]` が一番下）
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @param {import('./release.js').ReleaseBoost} boost 放つ計算の足し分（`releaseBoostOf` の値）
 * @returns {{ kind: string, column: number }|null} 印の種類と列。予告が null・印なし・済みなら null
 */
export function activeMark(intent, columns, config, boost) {
  if (!intent || !intent.mark || intent.mark.settled) return null;
  const { kind } = intent.mark;
  if (marksFollow(kind)) return { kind, column: pickMarkColumn(columns, config, boost) };
  return { kind, column: intent.mark.column };
}

/**
 * 予告の列の印が列の範囲（0 以上 `columnCount` 未満）の外を指すときだけ直した新しい予告を返す（乱数なし。元の予告は書き換えない）。
 * 列が減ったとき（DEBUG の「すべて外す」で列の強化を外したとき）に呼ぶ。
 * 動く印（`follows`。♫）は印を外さず、保存した列だけを `columnCount - 1` にする（列は読むたびに `activeMark` が今の列から選び直すので外した列を指すことはなく、
 * 保存した列は中断データの形の確かめ `isColumnMarkShape` を通すためだけに範囲へ収める）。動かない印（混乱。済みの印も同じ）は `mark` を取り除く（印を外す）。
 * @param {Object|null} intent 予告
 * @param {number} columnCount 今の列の数
 * @returns {Object|null} 印がない・範囲の中なら引数の予告そのもの。範囲の外なら直した新しい予告
 */
export function markWithinColumns(intent, columnCount) {
  if (!intent || !intent.mark || intent.mark.column < columnCount) return intent;
  if (marksFollow(intent.mark.kind)) return { ...intent, mark: { ...intent.mark, column: columnCount - 1 } };
  const rest = { ...intent };
  delete rest.mark;
  return rest;
}

/**
 * 印を済みにした新しい予告を返す（印の入れ物も写す。元の予告は書き換えない）。
 * @param {Object} intent 印を持つ予告
 * @returns {Object} `mark.settled` を真にした新しい予告。印がなければ予告の写し
 */
export function settleMark(intent) {
  if (!intent.mark) return { ...intent };
  return { ...intent, mark: { ...intent.mark, settled: true } };
}

/**
 * その印の種類が、ひとりでに放つ印か。
 * @param {string} kind 印の種類
 * @returns {boolean} ひとりでに放つなら true（表にない種類は false）
 */
export function marksRelease(kind) {
  return Object.hasOwn(MARK_KINDS, kind) && MARK_KINDS[kind].releases === true;
}

/**
 * その印の種類が、段取りの間、今の列に合わせて印の列を選び直す印か。
 * @param {string} kind 印の種類
 * @returns {boolean} 選び直すなら true（表にない種類は false）
 */
export function marksFollow(kind) {
  return Object.hasOwn(MARK_KINDS, kind) && MARK_KINDS[kind].follows === true;
}

/**
 * その印の種類が、印の列を自分で放てなくする印か。
 * @param {string} kind 印の種類
 * @returns {boolean} 放てなくするなら true（表にない種類は false）
 */
export function marksLock(kind) {
  return Object.hasOwn(MARK_KINDS, kind) && MARK_KINDS[kind].locks === true;
}

/**
 * その印の種類が、次のターンの始めに印の列の束を放って兵を敵につける印か。
 * @param {string} kind 印の種類
 * @returns {boolean} 魅了する印なら true（表にない種類は false）
 */
export function marksCharm(kind) {
  return Object.hasOwn(MARK_KINDS, kind) && MARK_KINDS[kind].charms === true;
}

/**
 * 中断データの予告の `mark` の形が正しいか（どんな値でも例外を投げない）。
 * @param {unknown} value 調べる値
 * @param {number} columnCount 列の数
 * @returns {boolean} プレーンなオブジェクトで、`kind` が `MARK_KINDS` のキー、`column` が 0 以上 columnCount 未満の整数、`settled` が真偽値なら true
 */
export function isColumnMarkShape(value, columnCount) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return false;
  const mark = /** @type {Record<string, unknown>} */ (value);
  return (
    typeof mark.kind === 'string' &&
    Object.hasOwn(MARK_KINDS, mark.kind) &&
    Number.isInteger(mark.column) &&
    /** @type {number} */ (mark.column) >= 0 &&
    /** @type {number} */ (mark.column) < columnCount &&
    typeof mark.settled === 'boolean'
  );
}
