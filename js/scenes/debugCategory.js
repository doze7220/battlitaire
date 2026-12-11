/**
 * DEBUG タブのカテゴリの並びと、選んでいるカテゴリを持つ（ページを読み込み直すまでモジュールの中に持つ。保存しない）。
 * 前後へ回り込んで移す。何も import しない。
 */

/**
 * DEBUG タブのカテゴリの識別子の並び（この順に切り替える）。
 * 画面の名前は `js/view/debugText.js` の `DEBUG_CATEGORY_TEXT`、配置は `js/view/debugLayout.js` の
 * カテゴリごとの項目と同じ識別子（`rules` は敵の組ごとに求めるので配置の項目を持たない）。
 * @type {readonly string[]}
 */
export const DEBUG_CATEGORIES = Object.freeze(['progress', 'enemy', 'own', 'upgrades', 'heroes', 'rules', 'display']);

/**
 * 選んでいるカテゴリの番号（`DEBUG_CATEGORIES` の添字。初めは 0＝進行）。
 * ページの間だけ持ち、保存しない（読み込み直すと進行に戻る）。窓を開き直しても、新しいゲーム
 * （「もう一度」・タイトルから）でも戻さない。`BoardDebug` は窓を開くたびに作り直されるので、ここに持つ。
 * @type {number}
 */
let categoryIndex = 0;

/**
 * 選んでいるカテゴリの番号を返す（読むだけ）。
 * @returns {number} `DEBUG_CATEGORIES` の添字
 */
export function debugCategoryIndex() {
  return categoryIndex;
}

/**
 * 選んでいるカテゴリが `id` かを返す。部品の `visible` から呼ばれる（`draw` から呼ばれる）ので、状態を変えない。
 * @param {string} id カテゴリの識別子
 * @returns {boolean} 今のカテゴリなら true
 */
export function isDebugCategory(id) {
  return DEBUG_CATEGORIES[categoryIndex] === id;
}

/**
 * 選んでいるカテゴリを前後へ移す（端では反対の端へ回り込む。負の値でも 0 以上で並びの数未満に収める）。
 * 状態を変えるのはここだけで、「←」「→」ボタンの `onPress` の中だけで呼ぶ（`draw` の中から呼ばない）。
 * @param {number} delta 動かす数（+1 で次、-1 で前）
 * @returns {void}
 */
export function stepDebugCategory(delta) {
  const count = DEBUG_CATEGORIES.length;
  categoryIndex = (((categoryIndex + delta) % count) + count) % count;
}
