/**
 * 責務: 英雄の一覧の窓の文字（窓のタイトル・選択中・外す・枠の名前・未解放の名前と文・クリアの報酬の題とボタン）と、英雄と姿ごとの短い説明の行（英雄の識別子か姿の識別子がキー）を凍結した定数で持ち、
 * 星・レベル（短い形・名前を前に付けた形も）・休み・経験値・姿が変わったことの文字を持つ・作る。英雄の名前は `RULES.heroes` の `name` を使い、ここに書かない。何も import しない。
 */

/**
 * 英雄の一覧の窓に出す文字。
 * `clear` は「外す」ボタン（開く側が渡したときだけ出る）の文字。
 * @type {Readonly<{ title: string, selected: string, lockedName: string, lockedGuide: string, clear: string }>}
 */
export const HERO_LIST_TEXT = Object.freeze({
  title: '英雄',
  selected: '選択中',
  lockedName: '？？？',
  lockedGuide: 'まだ仲間になっていない英雄',
  clear: '外す',
});

/**
 * クリアの報酬の文字。`title` は題、`pick` は選ぶ前のボタン、`done` は選んだ後のボタンの文字。
 * @type {Readonly<{ title: string, pick: string, done: string }>}
 */
export const CLEAR_REWARD_TEXT = Object.freeze({
  title: 'クリアの報酬',
  pick: 'レベルアップ',
  done: '結果へ',
});

/**
 * 選ばれている行の、アイコンの印とボタンの文字の既定（両方「選択中」）。一覧の窓の既定と、開いた枠で選ばれている行の両方が使う。
 * @type {Readonly<{ badge: string, button: string }>}
 */
export const HERO_SELECTED_LABEL = Object.freeze({
  badge: HERO_LIST_TEXT.selected,
  button: HERO_LIST_TEXT.selected,
});

/**
 * 英雄の枠の名前（添字＝枠の番号。1つ目の枠が先）。
 * @type {ReadonlyArray<string>}
 */
export const HERO_SLOT_NAMES = Object.freeze(['1人目', '2人目']);

/**
 * 開いた枠とは別の枠で選ばれている英雄の、アイコンの印とボタンの文字を作る（例 `{ badge: '2人目', button: '2人目で選択中' }`）。
 * 枠の名前は `HERO_SLOT_NAMES`。表にない枠の番号は空の名前になる（呼ぶ側は `row.slot` が数のときだけ呼ぶ）。
 * @param {number} slot 選ばれている枠の番号
 * @returns {{ badge: string, button: string }} アイコンの印と選ぶボタンの文字
 */
export function heroOtherSlotLabel(slot) {
  const name = HERO_SLOT_NAMES[slot] ?? '';
  return { badge: name, button: `${name}で選択中` };
}

/**
 * 英雄と姿ごとの短い説明の行（英雄の識別子か姿の識別子 → 行の配列）。
 * キーは `RULES.heroes` のキーと、その姿（`HeroSpec.forms`）の識別子を合わせた集まりと一致させる（`js/rules/config.js` の先頭の「足すときに書き足す所（英雄の種類）」）。1〜2行。
 * 1行目だけをもらう画面（heroGiftView.js）が使う。英雄画面は1要素を1段落として幅に合わせて折り返す。
 * 折り返しの印（`|`・`{`）は書かない（ジョーカーの説明の窓にそのまま出るため）。
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
export const HERO_GUIDE_TEXTS = Object.freeze({
  newbie: Object.freeze(['剣の兵として出る。出るたびに強くなる（伸びの上限はレベルで決まる）。', '連れてボスを倒すと経験値が入り、レベルが上がる。']),
  saint: Object.freeze(['放ったターン、敵の攻撃を全て防ぐ。', 'レベルが上がると、防いだ量の一部で城を修理する。']),
  berserker: Object.freeze(['混ぜた束の兵がすべて剣になる。', 'レベルが上がると、剣の量が増える。']),
  merchant: Object.freeze(['列に置いている間、毎ターン金貨が増える。放つと金貨の札になる。', 'レベルが上がると、増える金貨が多くなる。']),
  elf: Object.freeze(['列に置いている間、城の弓兵が毎ターン剣で攻撃する（倒されない）。', 'レベルが上がると、攻撃が強くなる。']),
  cavalry: Object.freeze(['剣の兵として出る。放ったターン、こちらの攻撃が先に当たる。', 'レベルが上がると、騎兵の剣が強くなる。']),
  paladin: Object.freeze(['混ぜた束の兵がすべて盾になる。', 'レベルが上がると、盾の量が増える。']),
  warder: Object.freeze(['列に置いている間、毎ターン城に結界が張られ、敵の攻撃を受け止める。', 'レベルが上がると、結界が厚くなる。']),
  foreman: Object.freeze(['列に置いている間、毎ターン城を直す。放つと修理の兵として出る。', 'レベルが上がると、直す量と兵の強さが増える。']),
  prophet: Object.freeze(['控えに置いている間、山札を選ぶと2枚目が見える。', 'レベルが上がると、6枚目まで見えるようになる。']),
  martialArtist: Object.freeze(['剣の兵として出る。ときどき、次のターンに控えへ戻る。', 'レベルが上がると、戻りやすくなる。']),
  general: Object.freeze(['放った束の剣が、精鋭になりやすくなる。', 'レベルが上がると、もっとなりやすくなる。']),
  enchanter: Object.freeze(['混ぜて放つと、束の札1枚ごとに兵が増える。', 'レベルが上がると、増える数が多くなる。']),
  assassin: Object.freeze(['敵の守りをすり抜けて、本体を攻撃する。', 'レベルが上がると、攻撃が強くなる。']),
  avenger: Object.freeze(['そのターン、盾が受けたダメージを敵に返す。', 'レベルが上がると、返す割合が増える。']),
  alchemist: Object.freeze(['混ぜた束がすべて金貨になる。本人も金貨を生む。', 'レベルが上がると、どちらの金貨も多くなる。']),
  beastTamer: Object.freeze(['混ぜた束の金貨が、狼の兵になる。', 'レベルが上がると、狼が増える。']),
  dwarf: Object.freeze(['混ぜた束の金貨が、盾の兵になる。', 'レベルが上がると、盾の兵が増える。']),
  mercenary: Object.freeze(['控えに置いている間、放った金貨が剣と盾の兵になる。', 'レベルが上がると、放つたびに追加の兵が増える。']),
  hunter: Object.freeze(['控えに置いている間、金貨が5枚貯まるごとに弓兵が増える。', 'レベルが上がると、金貨を放つたびに足される金貨が増える。']),
  trapper: Object.freeze(['控えに置いている間、金貨が5枚貯まるごとに罠が増える。', '罠は盾を越えた攻撃を防ぐ。レベルが上がると、金貨を放つたびに足される金貨が増える。']),
  brave: Object.freeze(['敵の攻撃を、強さの分だけ一番先に受け止める。倒れずに、同じ強さで攻撃する。', '放つたびに強さが 2 上がる（最大 100）。']),
  true_brave: Object.freeze(['敵の攻撃を、強さの分だけ一番先に受け止める。倒れずに、同じ強さで攻撃する。']),
});

/**
 * 英雄の説明の行を返す。表にない識別子は空の配列。
 * @param {string} id 英雄の識別子か姿の識別子
 * @returns {ReadonlyArray<string>} 説明の行
 */
export function heroGuideLines(id) {
  return Object.hasOwn(HERO_GUIDE_TEXTS, id) ? HERO_GUIDE_TEXTS[id] : [];
}

/**
 * 姿が変わったことの文字（例 `勇者になった！`）を作る。名前は呼ぶ側が姿の名前を渡す。
 * @param {string} name 変わった後の姿の名前
 * @returns {string} 姿が変わったことの文字
 */
export function heroFormText(name) {
  return `${name}になった！`;
}

/**
 * レベルの文字（例 `Lv 1 / 5`）を作る。
 * @param {number} level 今のレベル
 * @param {number} maxLevel レベルの上限
 * @returns {string} レベルの文字
 */
export function heroLevelText(level, maxLevel) {
  return `Lv ${level} / ${maxLevel}`;
}

/**
 * ★の文字（★を星の数だけ並べる。例 `★★★`）を作る。
 * @param {number} star ★の数（1〜3）
 * @returns {string} ★の文字
 */
export function heroStarText(star) {
  return '★'.repeat(star);
}

/**
 * 短いレベルの文字（例 `Lv3`）を作る。
 * @param {number} level 今のレベル
 * @returns {string} 短いレベルの文字
 */
export function heroShortLevelText(level) {
  return `Lv${level}`;
}

/**
 * アイコンに出す短い休みの文字（例 `あと 2`）を作る。
 * @param {number} n 休みの残りのステージ数（1 以上）
 * @returns {string} 短い休みの文字
 */
export function heroShortRestText(n) {
  return `あと ${n}`;
}

/**
 * 説明に出す休みの文字（例 `休み（あと 2 ステージ）`）を作る。
 * @param {number} n 休みの残りのステージ数（1 以上）
 * @returns {string} 休みの文字
 */
export function heroRestText(n) {
  return `休み（あと ${n} ステージ）`;
}

/**
 * 休みに入って替わった英雄の文字（例 `エルフは休み（あと 1 ステージ）`）を作る。名前は呼ぶ側が渡す。
 * @param {string} name 英雄の名前
 * @param {number} n 休みの残りのステージ数（1 以上）
 * @returns {string} 休みで替わった英雄の文字
 */
export function heroBenchedText(name, n) {
  return `${name}は${heroRestText(n)}`;
}

/**
 * 名前を前に付けたレベルの文字（例 `エルフ Lv 2 / 5`）を作る。名前は `RULES.heroes` の `name` を呼ぶ側が渡す。
 * @param {string} name 英雄の名前
 * @param {number} level 今のレベル
 * @param {number} maxLevel レベルの上限
 * @returns {string} 名前とレベルの文字
 */
export function heroNameLevelText(name, level, maxLevel) {
  return `${name} ${heroLevelText(level, maxLevel)}`;
}

/**
 * 経験値の画面の文字。`heading` は見出し、`maxLevel` はレベルが上限になったときに棒の右に出す文字。
 * @type {Readonly<{ heading: string, maxLevel: string }>}
 */
export const HERO_EXP_TEXT = Object.freeze({ heading: '経験値', maxLevel: 'レベル最大' });

/**
 * 今のレベルだけの文字（例 `Lv 2`）を作る。
 * @param {number} level 今のレベル
 * @returns {string} レベルの文字
 */
export function heroNowLevelText(level) {
  return `Lv ${level}`;
}

/**
 * 次のレベルまでの経験値の文字（倒したボスの数の累計。例 `ボス 5 / 9`）を作る。
 * @param {number} exp 今の経験値（累計）
 * @param {number} need 次のレベルに必要な累計
 * @returns {string} 経験値の文字
 */
export function heroBossCountText(exp, need) {
  return `ボス ${exp} / ${need}`;
}

/**
 * ボスを倒して経験値が入ったことの文字（例 `ボスを倒した！ 経験値 +1`）を作る。
 * @param {number} amount 入った量
 * @returns {string} 入った量の文字
 */
export function heroExpGainText(amount) {
  return `ボスを倒した！ 経験値 +${amount}`;
}
