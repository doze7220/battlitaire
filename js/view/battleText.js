/**
 * 責務: 敵の行動（爪・吸い込む・ブレス・溜める・大攻撃・突進・怒りを溜める・大突進・防御を取る・身をかがめる・体当たり・飛び立つ・強襲・目が光る・石化の視線・歌い出す・総攻撃の構え・総攻撃・魅了の種類と防御と子の数を含む）・予告の量の数字・子の数の数字・量の代わりの文字（身をかがめる・飛び立つ・石化の視線・構え）・攻撃の札に添える中の種類の文字（目が光る・次は一斉攻撃）・表にない予告の印・決着・敵を倒したときの案内・敵の名前とレベル・激昂の倍率・数え下ろし・当たりのダメージの数字・放った区切りの式（英雄の足し分の「(+N)」・上乗せの「→ N」を含む）・英雄の玉の文字・英雄本人の金貨の文字（「金貨 +5」）・束の精鋭の確率の文字（「精鋭 50%」）・4スートそろいの文字・攻城兵器の文字（始まりの文字・札の威力・発動まで・ゲージ）・当たる順と空振りの文字（始まりの文字）・石像の文字（始まりの文字の「石像: 剣 −5」・消える数の「−N」・人数の表示の「石N」）・残り火の数（人数の表示の「火N」）・攻めてくる軍勢の数字（「攻めてくる軍勢 N」。総攻撃の構えで攻めてくる人数）・軍勢の数の数字（「軍勢 N」）・穴掘りの文字（始まりの文字の「穴掘り N 次のターン城を直接攻撃」・札の数と添え書き）・デス詠唱の文字（準備・スタン・デスの名前、始まりの文字の「止めないと次のターン デス 20（中断まで 13）」・札の「デス」・「中断まで N」・呼びの「中断！」）・復讐の剣の文字（札と始まりの文字の「復讐の剣 38」「あと3ターン」・札の「このターン」）・メテオの文字（チャージ・メテオの名前、札と始まりの文字の「チャージまで あと3ターン」「メテオ 90 あと3ターン」・呼びの「不発！」）を、画面に出す文字に直す。
 * 体の前のシールドの残りの数（溜めた防御の数字）と、溜めに足した量（「+5」）・予告の札で攻撃に子を足す「+」も文字にする。列の印の名前（「混乱」。予告の札と始まりの文字の頭）と、ひとりでに放つときの呼び（「混乱！」）・魅了（小）の呼び（「魅了！」）も文字に直す。計算はせず、量をそのまま文字にする。ルール層は実行時に import しない。
 * 城が倒れずに残ったときの呼び（「不屈！」）と敵の妨害を防いだときの呼び（「防いだ！」）も文字にする。首ごとの量の並び（噛みつき・一斉攻撃）・首ごとの数字（「受け止め N」「城 -N」）・先頭で受け止める勇者の量（「受け止め N」）と全回復の準備の文字（「全回復まで あとN」）も文字にする。変身で受け継いだ強さの文字（「闇のブレス +4」）も文字にする。予告の出す側の判定は `intentParts.js`。内訳・合計の文字は `scoreText.js`、結果の画面の文字は `resultText.js` が持つ。
 */

import { intentParts } from './intentParts.js';

/**
 * 激昂の表示の文字の部品（名前・印）。
 * @type {Readonly<{ name: string, mark: string }>}
 */
const RAGE_LABEL = Object.freeze({ name: '激昂', mark: '⚔' });

/** 予告の攻撃の側と防御の側をつなぐ文字 */
const SIDE_SEPARATOR = ' ／ ';

/**
 * 決着 → 表示文字の対応表。
 * @type {Readonly<Record<string, string>>}
 */
const OUTCOME_LABELS = Object.freeze({
  lose: '負け',
  clear: 'クリア！',
});

/**
 * 敵の行動の種類 → 表示名の対応表。
 * @type {Readonly<Record<string, string>>}
 */
const ACTION_LABELS = Object.freeze({
  attack: '攻撃',
  defend: '防御',
  windup: '振りかぶり',
});

/**
 * 復讐の剣の文字の部品（技の名前・残りのターンの前後の文字・このターン）。
 * @type {Readonly<{ name: string, left: string, turns: string, now: string }>}
 */
const REVENGE_LABELS = Object.freeze({
  name: '復讐の剣',
  left: 'あと',
  turns: 'ターン',
  now: 'このターン',
});

/**
 * メテオの文字の部品（技の名前・ふだんの札の頭・チャージの名前・不発の呼び）。残りのターンの文字は `REVENGE_LABELS` と共用する（`revengeTurnsText`）。
 * @type {Readonly<{ name: string, lead: string, gather: string, misfire: string }>}
 */
const METEOR_LABELS = Object.freeze({
  name: 'メテオ',
  lead: 'チャージまで',
  gather: 'チャージ',
  misfire: '不発！',
});

/**
 * 行動の中の種類（variant）→ 表示名の対応表（全部の敵に共通。敵ごとに変える分は `ENEMY_VARIANT_TEXTS`）。
 * @type {Readonly<Record<string, string>>}
 */
const VARIANT_LABELS = Object.freeze({
  claw: '爪',
  inhale: '吸い込む',
  breath: 'ブレス',
  charge: '溜める',
  heavy: '大攻撃',
  rush: '突進',
  rage: '怒りを溜める',
  bigRush: '大突進',
  fortify: '防御を取る',
  crouch: '身をかがめる',
  tackle: '体当たり',
  takeoff: '飛び立つ',
  swoop: '強襲',
  landed: '攻撃',
  glint: '攻撃',
  gaze: '石化の視線',
  bite: '噛みつき',
  brace: '構え',
  volley: '一斉攻撃',
  regrow: '全回復の準備',
  sing: '歌い出す',
  charm: '攻撃',
  rally: '総攻撃の構え',
  onslaught: '総攻撃',
  hunker: '守りを固める',
  dig: '穴を掘る',
  chant: 'デス詠唱',
  stun: 'スタン',
  death: 'デス',
  revenge: REVENGE_LABELS.name,
  gather: METEOR_LABELS.gather,
  meteor: METEOR_LABELS.name,
  roar: '咆哮',
});

/**
 * 行動の中の種類（variant）→ 始まりの文字の頭に付ける文字の対応表（魅了のように、攻撃の量が敵についた兵の分だと伝える種類用。
 * 攻撃 0 のターンの名前を防御の前に出す種類（ゴブリンキングの守りを固める）にも使う。穴を掘るは攻撃の側の文字に名前を出すので、ここには入れない）。
 * 表にない種類は頭に何も付けない。
 * @type {Readonly<Record<string, string>>}
 */
const VARIANT_PREFIXES = Object.freeze({
  charm: '魅了',
  hunker: '守りを固める',
  chant: 'デス詠唱',
});

/**
 * 行動の中の種類（variant）→ 予告の札に量の代わりに出す文字の対応表（量を出さない行動用。全部の敵に共通。敵ごとに足す分は `ENEMY_VARIANT_TEXTS` の `badge`）。
 * @type {Readonly<Record<string, string>>}
 */
const BADGE_LABELS = Object.freeze({
  crouch: '身をかがめる',
  takeoff: '飛び立つ',
  gaze: '石化の視線',
  brace: '構え',
  sing: '歌い出す',
  rally: '総攻撃の構え',
  dig: '穴を掘る',
  stun: 'スタン',
  gather: METEOR_LABELS.gather,
  roar: '咆哮',
});

/** デスの効果の文字（デスのターンの添え書きと、準備のターンの「止めないと次のターン デス N で…」が共用する） */
const DEATH_EFFECT = '場の兵が全員即死して寝返る';

/**
 * 行動の中の種類（variant）→ 始まりの文字で攻撃の側の後ろに付ける添え書きの対応表（次に何が起こるかを伝える種類用）。
 * @type {Readonly<Record<string, string>>}
 */
const VARIANT_NOTES = Object.freeze({
  death: `（${DEATH_EFFECT}）`,
  glint: '（次は石化の視線）',
  gaze: '（陣地の兵が石になる）',
  brace: '（次は一斉攻撃）',
  sing: '（次は魅了）',
  rally: '（次は総攻撃）',
  stun: '（攻撃も防御もしない）',
});

/**
 * 行動の中の種類（variant）→ 予告の札で攻撃の札の次の群れに出す文字の対応表（部分 `omen`。`js/looks/enemyLooks.js` の `IntentPartName` が指す）。
 * @type {Readonly<Record<string, string>>}
 */
const OMEN_LABELS = Object.freeze({
  glint: '目が光る',
  brace: '次は一斉攻撃',
  sing: '次は魅了',
  charm: '魅了',
  death: 'デス',
});

/** ドラゴンの技の名前の文字（ブレスの表示名と、吸い込む・ブレスの予告の札の文字と、吸い込むの添え書きが共用する） */
const DRAGON_BREATH_LABEL = 'ドラゴンブレス';

/** ダークドラゴンの技の名前の文字（`DRAGON_BREATH_LABEL` と同じ使い方） */
const DARK_BREATH_LABEL = '闇のブレス';

/**
 * 敵の種類の識別子 → 行動の中の種類（variant）→ その敵だけの文字の対応表（項目はどれも任意）。
 * `label` は表示名（`VARIANT_LABELS` の代わり）、`note` は始まりの文字の添え書き（`VARIANT_NOTES` の代わり）、`omen` は予告の札の部分 `omen` の文字（`OMEN_LABELS` の代わり）、`badge` は予告の札に量の代わりに出す文字（`BADGE_LABELS` の代わり）。
 * 表にない敵・中の種類・項目は共通の表の文字になる。引くのは `variantTextOf` だけ。
 * @type {Readonly<Record<string, Readonly<Record<string, Readonly<{ label?: string, note?: string, omen?: string, badge?: string }>>>>>}
 */
const ENEMY_VARIANT_TEXTS = Object.freeze({
  dragon: Object.freeze({
    inhale: Object.freeze({ note: `（次は${DRAGON_BREATH_LABEL}）`, omen: DRAGON_BREATH_LABEL }),
    breath: Object.freeze({ label: DRAGON_BREATH_LABEL, omen: DRAGON_BREATH_LABEL }),
  }),
  darkDragon: Object.freeze({
    inhale: Object.freeze({ note: `（次は${DARK_BREATH_LABEL}）`, badge: '吸い込む', omen: `次は${DARK_BREATH_LABEL}` }),
    breath: Object.freeze({ label: DARK_BREATH_LABEL, omen: DARK_BREATH_LABEL }),
  }),
});

/**
 * デス詠唱の文字の部品（札の「デス」・「中断まで 」・始まりの文字の「止めないと次のターン デス 」と量の後ろの「 で」・「中断！」）。
 * @type {Readonly<{ death: string, breakPrefix: string, introHead: string, deathJoin: string, call: string }>}
 */
export const CHANT_LABELS = Object.freeze({
  death: 'デス',
  breakPrefix: '中断まで ',
  introHead: '止めないと次のターン デス ',
  deathJoin: ' で',
  call: '中断！',
});

/** 石像の消える数の文字の頭（始まりの文字の「石像: 剣 −5」） */
const STONE_PREFIX = '石像: ';

/** 消える数の符号（U+2212） */
const VANISH_SIGN = '−';

/** 人数の表示の石像の人数の文字の頭 */
const STONE_COUNT_PREFIX = '石';

/** 人数の表示の残り火の数の文字の頭 */
const EMBER_COUNT_PREFIX = '火';

/**
 * 当たる順に出てくるゲージの識別子 → 始まりの文字の名前の対応表（表にないゲージは「？」）。
 * @type {Readonly<Record<string, string>>}
 */
const STRIKE_GAUGE_LABELS = Object.freeze({
  attack: '剣',
  defense: '盾',
  heal: '修理',
});

/** 首ごとの量を並べる文字（始まりの文字の「一斉攻撃 6・6・6」） */
const BITES_SEPARATOR = '・';

/** 首ごとの数字の文字の部品（首の絵の上端の上に出す「受け止め N」「城 -N」。`BITE_TAKEN_PREFIX` は勇者の受け止めた量と共用） */
const BITE_TAKEN_PREFIX = '受け止め ';
const BITE_CASTLE_PREFIX = '城 -';

/** 全回復の準備の残りの文字の部品（サブ行動予告エリアの「全回復まで あとN」） */
const REGEN_COUNT_PREFIX = '全回復まで あと';

/** 総攻撃の構えの始まりの文字・予告の札で、攻めてくる人数の頭に付ける文字 */
const RALLY_LABEL = '攻めてくる軍勢';

/** 軍勢の数の数字（皇帝の絵の近く）の頭に付ける文字 */
const LEGION_COUNT_LABEL = '軍勢';

/** 当たる順の文字の最後に付ける、攻撃が最後に当たる先の名前 */
const STRIKE_CASTLE_LABEL = '城';

/** 当たる順の文字で、名前どうしをつなぐ文字 */
const STRIKE_ARROW = ' → ';

/** 始まりの文字の石像の消える数で、種類どうしをつなぐ文字 */
const VANISH_SEPARATOR = '・';

/** 空振りの行動の始まりの文字に付ける文字 */
const EVADE_TEXT = '（攻撃が当たらない）';

/**
 * 量を出さない敵の行動の種類の集合（表示名だけを出す）。
 * @type {Set<string>}
 */
const AMOUNTLESS_KINDS = new Set(['windup']);

/**
 * 敵の種類の識別子 → 子の名前の対応表（子を持つ敵だけ。表にない種類は「？」）。
 * @type {Readonly<Record<string, string>>}
 */
export const MINION_LABELS = Object.freeze({
  slime: '子スライム',
  necromancer: '亡者',
  elderLich: '亡者',
});

/**
 * 列の印の種類 → ひとりでに放つときの呼びの文字の対応表（表にない種類は「？」）。
 * @type {Readonly<Record<string, string>>}
 */
export const MARK_CALL_LABELS = Object.freeze({
  confuse: '混乱！',
  song: '魅了！',
});

/**
 * 列の印の種類 → 予告の札・始まりの文字に出す印の名前の対応表（表にない種類は「？」）。
 * @type {Readonly<Record<string, string>>}
 */
export const MARK_LABELS = Object.freeze({
  confuse: '混乱',
  song: '♫',
});

/** 始まりの文字の頭に付ける印の名前と本体をつなぐ文字 */
const MARK_SEPARATOR = ' ＋ ';

/**
 * 攻城兵器の文字の部品（ゲージの名前・始まりの文字の名前・「あと」・サブ行動予告エリアの「発動まで あと」・このターン発動）。
 * @type {Readonly<{ full: string, short: string, left: string, fuse: string, now: string }>}
 */
export const SIEGE_LABELS = Object.freeze({
  full: '攻城兵器',
  short: '兵器',
  left: 'あと',
  fuse: '発動まで あと',
  now: 'このターン発動',
});

/**
 * 穴掘りの文字の部品（名前・札のすぐ左の添え書き（次のターン／このターン）・始まりの文字の添え書き）。
 * @type {Readonly<{ name: string, noteNext: string, noteNow: string, introNext: string, introNow: string }>}
 */
export const BURROW_LABELS = Object.freeze({
  name: '穴掘り',
  noteNext: '次のターン城へ',
  noteNow: 'このターン城へ',
  introNext: '次のターン城を直接攻撃',
  introNow: 'このターン城を直接攻撃',
});

/** 魅了（小）で兵を奪うときに敵の絵の上へ出す呼びの文字 */
const BEGUILE_CALL_LABEL = '魅了！';

/** 城が倒れずに残ったときに城の絵の上へ出す呼びの文字 */
const ENDURE_CALL_LABEL = '不屈！';

/** 敵の妨害を防いだときに城の絵の上へ出す呼びの文字 */
const AILMENT_GUARD_CALL_LABEL = '防いだ！';

/** 敵を倒したときの、タップで次へ進む案内の文字 */
const DEFEAT_HINT_TEXT = 'タップで次へ';

/** 当たり1回で減る HP の表示の文字の頭（量が後ろに付く） */
const DAMAGE_POP_PREFIX = '-';

/** 予告の札で攻撃の量の右に子を足すことを示す文字 */
const MINION_JOIN_TEXT = '+';

/** 未知の行動の種類の表示名 */
const UNKNOWN_ACTION_LABEL = '？';

/**
 * 列の印の種類を、ひとりでに放つときの呼びの文字（「混乱！」）にする。
 * @param {string} kind 印の種類
 * @returns {string} 呼びの文字。表にない種類は「？」
 */
export function markCallText(kind) {
  return Object.prototype.hasOwnProperty.call(MARK_CALL_LABELS, kind) ? MARK_CALL_LABELS[kind] : UNKNOWN_ACTION_LABEL;
}

/**
 * 魅了（小）の呼びの文字（「魅了！」）にする。
 * @returns {string} 「魅了！」
 */
export function beguileCallText() {
  return BEGUILE_CALL_LABEL;
}

/**
 * 城が倒れずに残ったときの呼びの文字（「不屈！」）にする。
 * @returns {string} 「不屈！」
 */
export function endureCallText() {
  return ENDURE_CALL_LABEL;
}

/**
 * 敵の妨害を防いだときの呼びの文字（「防いだ！」）にする。
 * @returns {string} 「防いだ！」
 */
export function ailmentGuardCallText() {
  return AILMENT_GUARD_CALL_LABEL;
}

/**
 * 列の印の種類を、予告の札・始まりの文字に出す印の名前（「混乱」）にする。
 * @param {string} kind 印の種類
 * @returns {string} 印の名前。表にない種類は「？」
 */
export function markLabelText(kind) {
  return Object.prototype.hasOwnProperty.call(MARK_LABELS, kind) ? MARK_LABELS[kind] : UNKNOWN_ACTION_LABEL;
}

/**
 * 決着を表示文字にする。
 * @param {'lose'|'clear'|null} outcome 決着
 * @returns {string} 「負け」「クリア！」。それ以外は空文字
 */
export function outcomeText(outcome) {
  return Object.prototype.hasOwnProperty.call(OUTCOME_LABELS, outcome) ? OUTCOME_LABELS[outcome] : '';
}

/**
 * 敵を倒したときの見出しの文字にする。
 * @param {string} enemyName 倒した敵の名前
 * @returns {string} 「（名前）を倒した！」
 */
export function defeatText(enemyName) {
  return `${enemyName}を倒した！`;
}

/**
 * 画面の最上部に出す敵の名前とレベル（ステージの番号）の文字にする。
 * @param {string} name 敵の名前
 * @param {number} level レベル（ステージの番号）
 * @returns {string} 「（名前） Lv（レベル）」
 */
export function enemyLabelText(name, level) {
  return `${name} Lv${level}`;
}

/**
 * 激昂の倍率（百分率の整数）を「激昂 ⚔×1.2」のような文字にする。小数第1位まで（第2位以下は切り捨て）。整数の割り算だけで作る。
 * @param {number} percent 倍率（百分率の整数。120 は 1.2 倍）
 * @returns {string} 「激昂 ⚔×倍率」（120 → 「激昂 ⚔×1.2」、200 → 「激昂 ⚔×2.0」）
 */
export function rageLabelText(percent) {
  return `${RAGE_LABEL.name} ${RAGE_LABEL.mark}×${Math.floor(percent / 100)}.${Math.floor((percent % 100) / 10)}`;
}

/**
 * 敵を倒したときの、タップで次へ進む案内の文字にする。
 * @returns {string} 「タップで次へ」
 */
export function defeatHintText() {
  return DEFEAT_HINT_TEXT;
}

/**
 * 敵の予告を「攻撃 3 ／ 防御 2」「攻撃 4 +子スライム 8」のような文字にする。出す側は intentParts で決め、片方だけならその文字だけ。
 * 量を出さない行動（振りかぶり、印 dig が true の穴を掘る）の攻撃の側は名前だけ（attackSideText。「穴を掘る ／ 防御 5」）。
 * 子の側が出るときは、攻撃の側（出さないときは空）の後ろに半角の空白をはさんで「+子の名前 数」を続ける。
 * 溜めの側（gain）が出るときは、「{名前} +{gain}」を攻撃の側と防御の側の間に入れる（「防御を取る +5 ／ 防御 9」）。
 * 当たる順（parts.strikeOrder）があるときは攻撃の側の文字の後ろに「（修理 → 剣 → 城）」、空振り（parts.evade）のときは「（攻撃が当たらない）」を続ける（予告の項目を読むだけで、並びや空振りを決め直さない）。
 * 中の種類（variant）が VARIANT_NOTES にあれば、その添え書き（「攻撃 6（次は石化の視線）」「石化の視線（陣地の兵が石になる）」）を攻撃の側の最後に続ける。
 * 表示名と添え書きは、敵の種類ごとの文字（ENEMY_VARIANT_TEXTS）があればそれを使う（「吸い込む（次はドラゴンブレス）」「ドラゴンブレス 20 ／ 防御 6」）。
 * 中の種類（variant）が VARIANT_PREFIXES にあれば、その頭の文字と空白を本体の頭に付ける（「魅了 攻撃 8 ／ 防御 4」「魅了 防御 4」。表にない種類は付けない）。
 * 列の印があるときは、全体の頭に「混乱 ＋ 」のように印の名前と「 ＋ 」を付ける（「混乱 ＋ 大攻撃 9」「混乱 ＋ 防御 9」）。
 * 総攻撃の構えの人数があるとき（parts.rally）は、攻撃の側の文字の後ろに ` 攻めてくる軍勢 N`（RALLY_LABEL と予告の rally。「総攻撃の構え（次は総攻撃） 攻めてくる軍勢 12」）を続ける（予告の rally を写すだけで足し引きしない）。
 * デス詠唱の準備のとき（parts.chant）は、頭の文字を付けた本体（兵器の文字の前）の後ろに ` ／ ` と chantIntentText（「デス詠唱 +亡者 3 ／ 防御 5 ／ 止めないと次のターン デス 20 で場の兵が全員即死して寝返る（中断まで 13）」）を続ける。
 * デスのターン（variant が death）は、VARIANT_NOTES の添え書きで「デス 20（場の兵が全員即死して寝返る） +亡者 3 ／ 防御 5」になる。
 * 攻城兵器があるとき（siege が null でない）は、` ／ ` と兵器の文字（siegeIntentText。「攻撃 4 ／ 防御 3 ／ 兵器 20 あと1」）を続ける。
 * 首ごとの量があるとき（parts.bites）は、攻撃の側を「名前 量・量・量」（首ごとの量を「・」でつなぐ。噛む先は出さない。「噛みつき 6」「一斉攻撃 6・6・6」）にする。
 * 全回復の準備のとき（parts.regen）は、防御の側を「全回復の準備 防御 4（全回復まで あと2）」にする。
 * 石像の消える数があるとき（vanish に 1 以上の種類がある）は、最後に ` ／ 石像: 剣 −5・盾 −3` を続ける（0 の種類は出さない。名前は STRIKE_GAUGE_LABELS、vanish の並びの順）。
 * 攻撃が全部城に通ったときに次のターンの行動回数から引かれる数（theft）が 1 以上のときは、攻撃の側の文字の最後に「（AP −2）」を続ける（「攻撃 12（AP −2）」。渡された数を文字にするだけで、数えない）。
 * 復讐の剣が後のターンに来るとき（parts.revenge で予告の revenge.turnsLeft が 1 以上）は、全部の文字の最後に ` ／ 復讐の剣 38 あと3ターン`（revengeIntentText）を続ける。
 * 復讐の剣のターン（turnsLeft が 0）は何も続けない（攻撃の側の「復讐の剣 38」だけになる）。
 * メテオがまだ後のターンのとき（parts.meteor で予告の meteor.turnsLeft が 1 以上）は、全部の文字の最後に ` ／ チャージまで あと3ターン`（ふだん）か ` ／ メテオ 90 あと3ターン`（チャージ）を続ける（meteorIntentText）。
 * メテオのターン（turnsLeft が 0）は何も続けない（攻撃の側の「メテオ 45」だけになる）。
 * @param {import('../rules/combatants.js').EnemyIntent} action 敵の予告
 * @param {string|null} [typeId=null] 敵の種類の識別子（子の名前を MINION_LABELS で引く。null・表にない種類は「？」。敵ごとの表示名と添え書きを ENEMY_VARIANT_TEXTS で引く）
 * @param {{ power: number, turnsLeft: number }|null} [siege=null] 攻城兵器の値（なければ null で何も足さない）
 * @param {Readonly<Record<string, number>>|null} [vanish=null] 石像がある間の、ゲージごとの残りの消える数（なければ null、または全部 0 で何も足さない）
 * @param {number} [theft=0] 引かれる数（`game.theftForecast()` の値。0 なら何も足さない）
 * @param {{ count: number, now: boolean }|null} [burrow=null] 穴掘りの値（なければ null で何も足さない。あれば最後に ` ／ 穴掘り N 次のターン城を直接攻撃`（now なら「このターン城を直接攻撃」）を続ける。`burrowIntentOf` の値を写すだけで数えない）
 * @returns {string} （列の印があれば頭に「印の名前 ＋ 」）攻撃の側（表示名と量。variant が表にあればその表示名。「爪 10」「吸い込む」「ブレス 25」「振りかぶり」。種類が未知なら「？」）に子の側（「+子スライム 8」）を空白で続けたもの（予告の rally があれば、その後ろに「攻めてくる軍勢 N」）と、溜めの側（「防御を取る +5」）と、防御の側（「防御 量」）を ` ／ ` でつないだ文字（兵器・石像の消える数・穴掘り・後のターンの復讐の剣・後のターンのメテオがあれば最後に続く）
 */
export function enemyActionText(action, typeId = null, siege = null, vanish = null, theft = 0, burrow = null) {
  const parts = intentParts(action);
  const texts = [];
  const minionText = parts.minions ? `+${minionLabelOf(typeId)} ${intentMinionText(action)}` : null;
  const rallyText = parts.rally ? ` ${rallyLabelText()} ${intentRallyText(action)}` : '';
  const theftText = theft >= 1 ? theftNoteText(theft) : '';
  const attackText = `${attackSideText(action, typeId)}${parts.strikeOrder ? strikeOrderText(action.strikeOrder) : ''}${parts.evade ? EVADE_TEXT : ''}${variantNoteOf(action, typeId)}${rallyText}${theftText}`;
  if (parts.attack || parts.bites) texts.push(minionText === null ? attackText : `${attackText} ${minionText}`);
  else if (minionText !== null) texts.push(minionText);
  if (parts.gain) texts.push(`${stockGainNameOf(action)} ${intentStockGainText(action)}`);
  if (parts.defense) {
    const defenseText = `${ACTION_LABELS.defend} ${intentDefenseText(action)}`;
    texts.push(parts.regen ? `${regenLabelText()} ${defenseText}（${regenCountText(action.regenIn)}）` : defenseText);
  }
  const joined = texts.join(SIDE_SEPARATOR);
  const body = `${variantPrefixOf(action)}${joined}`;
  const text = parts.mark ? `${markLabelText(action.mark.kind)}${MARK_SEPARATOR}${body}` : body;
  const withChant = parts.chant ? `${text}${SIDE_SEPARATOR}${chantIntentText(action)}` : text;
  const withSiege = siege === null ? withChant : `${withChant}${SIDE_SEPARATOR}${siegeIntentText(siege)}`;
  const stoneText = vanishListText(vanish);
  const withStone = stoneText === null ? withSiege : `${withSiege}${SIDE_SEPARATOR}${stoneText}`;
  const withBurrow = burrow === null ? withStone : `${withStone}${SIDE_SEPARATOR}${burrowIntentText(burrow)}`;
  const withRevenge = parts.revenge && action.revenge.turnsLeft > 0 ? `${withBurrow}${SIDE_SEPARATOR}${revengeIntentText(action.revenge)}` : withBurrow;
  return parts.meteor && action.meteor.turnsLeft > 0 ? `${withRevenge}${SIDE_SEPARATOR}${meteorIntentText(action.meteor)}` : withRevenge;
}

/**
 * 復讐の剣の技の名前の文字にする（予告の札の部分 `revenge` と始まりの文字が共用する）。
 * @returns {string} 「復讐の剣」
 */
export function revengeNameText() {
  return REVENGE_LABELS.name;
}

/**
 * 復讐の剣の溜まった量を数字の文字にする（予告の札と始まりの文字が共用する）。足し引きしない。
 * @param {number} stock 溜まった量
 * @returns {string} 量をそのまま文字にしたもの
 */
export function revengeAmountText(stock) {
  return String(stock);
}

/**
 * 復讐の剣・メテオ（とチャージ）までの残りのターンの文字にする（予告の札と始まりの文字が共用する）。
 * @param {number} turnsLeft 残りのターン（0 はこのターンに来る）
 * @returns {string} 1以上は「あとNターン」、0 は「このターン」
 */
export function revengeTurnsText(turnsLeft) {
  return turnsLeft > 0 ? `${REVENGE_LABELS.left}${turnsLeft}${REVENGE_LABELS.turns}` : REVENGE_LABELS.now;
}

/**
 * 後のターンに来る復讐の剣を始まりの文字に出す文字にする。予告の revenge を写すだけで、数えない。
 * @param {{ stock: number, turnsLeft: number }} revenge 予告の復讐の剣の値
 * @returns {string} 「復讐の剣 38 あと3ターン」
 */
export function revengeIntentText(revenge) {
  return `${revengeNameText()} ${revengeAmountText(revenge.stock)} ${revengeTurnsText(revenge.turnsLeft)}`;
}

/**
 * メテオの技の名前の文字にする（予告の札の部分 `meteor` と始まりの文字が共用する）。
 * @returns {string} 「メテオ」
 */
export function meteorNameText() {
  return METEOR_LABELS.name;
}

/**
 * ふだんのターンの、残りのターンの前に出す文字にする（予告の札の部分 `meteor` と始まりの文字が共用する）。
 * @returns {string} 「チャージまで」
 */
export function meteorChargeLeadText() {
  return METEOR_LABELS.lead;
}

/**
 * メテオの量を数字の文字にする（予告の札と始まりの文字が共用する）。足し引きしない。
 * @param {number} power メテオの量
 * @returns {string} 量をそのまま文字にしたもの
 */
export function meteorAmountText(power) {
  return String(power);
}

/**
 * 後のターンに来るメテオ（ふだんは次のチャージ）を始まりの文字に出す文字にする。予告の meteor を写すだけで、数えない。
 * @param {{ power: number|null, turnsLeft: number }} meteor 予告のメテオの値（power が null ならふだん）
 * @returns {string} 「チャージまで あと3ターン」（ふだん）／「メテオ 90 あと3ターン」（チャージ）
 */
export function meteorIntentText(meteor) {
  const head = meteor.power === null ? meteorChargeLeadText() : `${meteorNameText()} ${meteorAmountText(meteor.power)}`;
  return `${head} ${revengeTurnsText(meteor.turnsLeft)}`;
}

/**
 * デス詠唱の札に出す「デス」の文字にする（予告の札の部分 `chant`）。
 * @returns {string} 「デス」
 */
export function chantDeathLabelText() {
  return CHANT_LABELS.death;
}

/**
 * 「中断まで N」の文字にする（予告の札の添え書き）。渡された数をそのまま文字にするだけで、引き算しない。
 * @param {number} left 中断の線までの残り（段取りの間は予告の breakLine、攻防の演出の間は演出の残り）
 * @returns {string} 「中断まで N」
 */
export function chantBreakText(left) {
  return `${CHANT_LABELS.breakPrefix}${left}`;
}

/**
 * デス詠唱の準備の始まりの文字の後ろに続ける文字にする。予告の upcoming.amount と breakLine を写すだけで、計算しない。
 * @param {import('../rules/combatants.js').EnemyIntent} action 敵の予告（chant が true で、upcoming・breakLine を持つ）
 * @returns {string} 「止めないと次のターン デス 20 で場の兵が全員即死して寝返る（中断まで 13）」
 */
export function chantIntentText(action) {
  return `${CHANT_LABELS.introHead}${action.upcoming.amount}${CHANT_LABELS.deathJoin}${DEATH_EFFECT}（${chantBreakText(action.breakLine)}）`;
}

/**
 * 準備を中断したときに敵の絵の上へ出す呼びの文字にする。
 * @returns {string} 「中断！」
 */
export function chantBreakCallText() {
  return CHANT_LABELS.call;
}

/**
 * メテオが不発になったときに敵の絵の上へ出す呼びの文字にする。
 * @returns {string} 「不発！」
 */
export function meteorMisfireCallText() {
  return METEOR_LABELS.misfire;
}

/**
 * 穴掘りの数の数字の文字にする（予告の札と始まりの文字が共用する）。
 * @param {number} count 穴掘りの数
 * @returns {string} 数をそのまま文字にしたもの
 */
export function burrowCountText(count) {
  return String(count);
}

/**
 * 予告の札で穴掘りの数の札のすぐ左に出す添え書きの文字にする。
 * @param {boolean} now 真なら今のターンに城を攻撃する（掘った次のターン）
 * @returns {string} 「このターン城へ」（now）／「次のターン城へ」
 */
export function burrowNoteText(now) {
  return now ? BURROW_LABELS.noteNow : BURROW_LABELS.noteNext;
}

/**
 * 穴掘りを始まりの文字に出す文字にする。
 * @param {{ count: number, now: boolean }} burrow 穴掘りの値
 * @returns {string} 「穴掘り 10 次のターン城を直接攻撃」（now なら「このターン城を直接攻撃」）
 */
export function burrowIntentText(burrow) {
  const tail = burrow.now ? BURROW_LABELS.introNow : BURROW_LABELS.introNext;
  return `${BURROW_LABELS.name} ${burrowCountText(burrow.count)} ${tail}`;
}

/**
 * 総攻撃の構えで攻めてくる人数を数字の文字にする（予告の札と始まりの文字が共用する）。足し引きしない。
 * @param {import('../rules/combatants.js').EnemyIntent} action 敵の予告（rally が整数のとき）
 * @returns {string} 予告の rally をそのまま文字にしたもの
 */
export function intentRallyText(action) {
  return String(action.rally);
}

/**
 * 攻めてくる人数の頭に付ける「攻めてくる軍勢」の文字にする。
 * @returns {string} 「攻めてくる軍勢」
 */
export function rallyLabelText() {
  return RALLY_LABEL;
}

/**
 * 軍勢の数の数字の文字にする。
 * @param {number} count 軍勢の数（表示値）
 * @returns {string} 「軍勢 N」
 */
export function legionCountText(count) {
  return `${LEGION_COUNT_LABEL} ${count}`;
}

/**
 * 中の種類の頭の文字（「魅了 」）を引く。
 * @param {import('../rules/combatants.js').EnemyAction} action 敵の予告
 * @returns {string} VARIANT_PREFIXES にある中の種類ならその頭の文字と空白。なければ空文字
 */
function variantPrefixOf(action) {
  return typeof action.variant === 'string' && Object.prototype.hasOwnProperty.call(VARIANT_PREFIXES, action.variant) ? `${VARIANT_PREFIXES[action.variant]} ` : '';
}

/**
 * 中の種類の文字を引く。敵ごとの表（ENEMY_VARIANT_TEXTS）にその敵・中の種類・項目があればその文字、なければ共通の表の文字。
 * @param {string|null} typeId 敵の種類の識別子（null は共通の表だけを引く）
 * @param {string|undefined} variant 行動の中の種類
 * @param {'label'|'note'|'omen'|'badge'} key 敵ごとの表の項目名
 * @param {Readonly<Record<string, string>>} common 同じ項目の共通の表（VARIANT_LABELS・VARIANT_NOTES・OMEN_LABELS・BADGE_LABELS）
 * @returns {string|null} 文字。中の種類がない、またはどちらの表にもなければ null
 */
function variantTextOf(typeId, variant, key, common) {
  if (typeof variant !== 'string') return null;
  if (typeId !== null && Object.prototype.hasOwnProperty.call(ENEMY_VARIANT_TEXTS, typeId)) {
    const texts = ENEMY_VARIANT_TEXTS[typeId];
    if (Object.prototype.hasOwnProperty.call(texts, variant) && Object.prototype.hasOwnProperty.call(texts[variant], key)) return texts[variant][key];
  }
  return Object.prototype.hasOwnProperty.call(common, variant) ? common[variant] : null;
}

/**
 * 中の種類の添え書きを引く。
 * @param {import('../rules/combatants.js').EnemyAction} action 敵の予告
 * @param {string|null} [typeId=null] 敵の種類の識別子（敵ごとの添え書きを引く）
 * @returns {string} 敵ごとの表か VARIANT_NOTES にある中の種類ならその添え書き。なければ空文字
 */
function variantNoteOf(action, typeId = null) {
  return variantTextOf(typeId, action.variant, 'note', VARIANT_NOTES) ?? '';
}

/**
 * 石像の消える数を始まりの文字の「石像: 剣 −5・盾 −3」にする。
 * @param {Readonly<Record<string, number>>|null} vanish ゲージごとの残りの消える数（null・全部 0 なら文字なし）
 * @returns {string|null} 1 以上の種類を vanish の並びの順に「名前 −数」にして「・」でつなぎ、「石像: 」を頭に付けた文字。なければ null
 */
function vanishListText(vanish) {
  if (vanish === null) return null;
  const items = [];
  for (const gauge of Object.keys(vanish)) {
    if (vanish[gauge] <= 0) continue;
    const name = Object.prototype.hasOwnProperty.call(STRIKE_GAUGE_LABELS, gauge) ? STRIKE_GAUGE_LABELS[gauge] : UNKNOWN_ACTION_LABEL;
    items.push(`${name} ${vanishCountText(vanish[gauge])}`);
  }
  return items.length === 0 ? null : `${STONE_PREFIX}${items.join(VANISH_SEPARATOR)}`;
}

/**
 * 当たる順を始まりの文字に付ける「（修理 → 剣 → 城）」にする。
 * @param {readonly string[]} order 予告の当たる順（城より前に当たる自軍のゲージの識別子の並び）
 * @returns {string} 並びの順のゲージの名前（表にないゲージは「？」）と最後の「城」を「 → 」でつないだ文字を全角の括弧で囲んだもの
 */
function strikeOrderText(order) {
  const names = order.map((gauge) => (Object.prototype.hasOwnProperty.call(STRIKE_GAUGE_LABELS, gauge) ? STRIKE_GAUGE_LABELS[gauge] : UNKNOWN_ACTION_LABEL));
  return `（${[...names, STRIKE_CASTLE_LABEL].join(STRIKE_ARROW)}）`;
}

/**
 * 攻城兵器を始まりの文字に出す文字にする。
 * @param {{ power: number, turnsLeft: number }} siege 攻城兵器の値
 * @returns {string} 「兵器 20 あと1」。撃つターン（turnsLeft が 0）は「兵器 20 このターン発動」
 */
export function siegeIntentText(siege) {
  const tail = siege.turnsLeft > 0 ? `${SIEGE_LABELS.left}${siege.turnsLeft}` : SIEGE_LABELS.now;
  return `${SIEGE_LABELS.short} ${siege.power} ${tail}`;
}

/**
 * 攻城兵器の予告のサブ行動予告エリアに出す文字にする。
 * @param {number} turnsLeft 撃つまでのターン（0 はこのターンに撃つ）
 * @returns {string} 1以上は「発動まで あとN」、0 は「このターン発動」
 */
export function siegeFuseText(turnsLeft) {
  return turnsLeft > 0 ? `${SIEGE_LABELS.fuse}${turnsLeft}` : SIEGE_LABELS.now;
}

/**
 * 攻城兵器の威力を、予告の札に出す数字の文字にする。
 * @param {number} power 撃つときの威力
 * @returns {string} 威力をそのまま文字にしたもの
 */
export function siegePowerText(power) {
  return String(power);
}

/**
 * 攻城兵器の HP を、最上部のゲージの右に出す文字にする。
 * @param {number} hp 兵器の HP（表示値）
 * @returns {string} 「攻城兵器 15」
 */
export function siegeGaugeText(hp) {
  return `${SIEGE_LABELS.full} ${hp}`;
}

/**
 * 敵の種類の子の名前を引く。
 * @param {string|null} typeId 敵の種類の識別子
 * @returns {string} MINION_LABELS の名前。null・表にない種類は「？」
 */
function minionLabelOf(typeId) {
  return typeId !== null && Object.prototype.hasOwnProperty.call(MINION_LABELS, typeId) ? MINION_LABELS[typeId] : UNKNOWN_ACTION_LABEL;
}

/**
 * 溜めを足す予告の、始まりの文字に出す行動の名前を引く。
 * @param {import('../rules/combatants.js').EnemyAction} action 敵の予告（stock.gain が 0 より大きい）
 * @returns {string} 中の種類が VARIANT_LABELS にあればその名前、なければ「防御」
 */
function stockGainNameOf(action) {
  return typeof action.variant === 'string' && Object.prototype.hasOwnProperty.call(VARIANT_LABELS, action.variant)
    ? VARIANT_LABELS[action.variant]
    : ACTION_LABELS.defend;
}

/**
 * 溜めに足した量を「+5」のような文字にする（予告の札の防御の側に添える文字・始まりの文字が共用する）。
 * @param {import('../rules/combatants.js').EnemyIntent} action 敵の予告（stock が gain を持つ）
 * @returns {string} 「+足した量」
 */
export function intentStockGainText(action) {
  return `+${action.stock.gain}`;
}

/**
 * 敵の予告の子の数を、予告の札と始まりの文字に出す数字の文字にする。
 * @param {import('../rules/combatants.js').EnemyIntent} action 敵の予告（minions が数のとき）
 * @returns {string} 子の数をそのまま文字にしたもの
 */
export function intentMinionText(action) {
  return String(action.minions);
}

/**
 * 予告の札で、攻撃の量の右に子（の絵と数）を足すことを示す「+」の文字にする。
 * @returns {string} 「+」
 */
export function intentMinionJoinText() {
  return MINION_JOIN_TEXT;
}

/**
 * 敵の予告の攻撃の側を「攻撃 10」のような文字にする。
 * 量を出さないかどうかは予告の札と同じ `intentAmountText` で決める（null なら表示名だけ。振りかぶりと、印 dig が true の行動（穴を掘る。「穴を掘る」だけで「0」は付けない））。
 * @param {import('../rules/combatants.js').EnemyAction} action 敵の行動
 * @param {string|null} [typeId=null] 敵の種類の識別子（敵ごとの表示名を引く）
 * @returns {string} 表示名と量の文字（variant が敵ごとの表か共通の表にあればその表示名）。種類が未知なら表示名は「？」
 */
function attackSideText(action, typeId = null) {
  const kindName = Object.prototype.hasOwnProperty.call(ACTION_LABELS, action.kind) ? ACTION_LABELS[action.kind] : UNKNOWN_ACTION_LABEL;
  const name = variantTextOf(typeId, action.variant, 'label', VARIANT_LABELS) ?? kindName;
  if (intentAmountText(action) === null) return name;
  if (Array.isArray(action.bites) && action.bites.length > 0) return `${name} ${action.bites.map((head) => head.amount).join(BITES_SEPARATOR)}`;
  return `${name} ${action.amount}`;
}

/**
 * 全回復の準備の予告のサブ行動予告エリアに出す文字にする（始まりの文字の括弧の中も同じ）。
 * @param {number} count この準備の攻防の後に全回復するまでの攻防の回数（予告の regenIn）
 * @returns {string} 「全回復まで あとN」
 */
export function regenCountText(count) {
  return `${REGEN_COUNT_PREFIX}${count}`;
}

/**
 * 全回復の準備の予告の札に出す「全回復の準備」の文字にする（始まりの文字の頭も同じ）。
 * @returns {string} 「全回復の準備」
 */
export function regenLabelText() {
  return VARIANT_LABELS.regrow;
}

/**
 * 首ごとの数字の、首が受け止めた量の文字にする。量はそのまま文字にするだけで、足し引きしない。
 * @param {number} amount その首が受け止めた量（出来事 `enemyAttack.bites` の `taken` の写し）
 * @returns {string} 「受け止め N」
 */
export function biteTakenText(amount) {
  return `${BITE_TAKEN_PREFIX}${amount}`;
}

/**
 * 先頭で受け止める勇者の上に出す、受け止めた量の文字にする。量はそのまま文字にするだけで、足し引きしない。
 * @param {number} total その時までに受け止めた量の合計（`BattleLook.bulwark.total`）
 * @returns {string} 「受け止め N」
 */
export function bulwarkTakenText(total) {
  return `${BITE_TAKEN_PREFIX}${total}`;
}

/**
 * 首ごとの数字の、その首から城へ行った量の文字にする。量はそのまま文字にするだけで、足し引きしない。
 * @param {number} amount その首から城へ行った量（出来事 `enemyAttack.bites` の `castle` の写し）
 * @returns {string} 「城 -N」
 */
export function biteCastleText(amount) {
  return `${BITE_CASTLE_PREFIX}${amount}`;
}

/**
 * 変身で受け継いだ強さの1行を「防御 +3」「爪 +2」「闇のブレス +4」の文字にする（変身の演出と敵情報が共用する）。量はそのまま文字にするだけで、計算しない。
 * @param {import('../rules/enemyLearned.js').LearnedRow} row 強くなった量の1行
 * @param {string|null} typeId 受け継ぐ側（次の形態）の敵の種類の識別子（敵ごとの表示名を引く）
 * @returns {string} 「名前 +量」。`power` が `defense` なら名前は「防御」、ほかは敵ごとの表か共通の表の表示名（どちらにもなければ「？」）
 */
export function learnedPowerText(row, typeId) {
  const name = row.power === 'defense' ? ACTION_LABELS.defend : variantTextOf(typeId, row.power, 'label', VARIANT_LABELS) ?? UNKNOWN_ACTION_LABEL;
  return `${name} +${row.amount}`;
}

/**
 * 敵の行動の量を、予告の札に出す数字の文字にする。
 * @param {import('../rules/combatants.js').EnemyAction} action 敵の行動
 * @returns {string|null} 量をそのまま文字にしたもの。量を出さない行動（振りかぶり）と印 dig が true の行動（穴を掘る。量の代わりに BADGE_LABELS の文字を出す）は null
 */
export function intentAmountText(action) {
  if (AMOUNTLESS_KINDS.has(action.kind) || action.dig === true) return null;
  return String(action.amount);
}

/**
 * 敵の行動に、予告の札へ量の代わりに出す文字があれば返す。
 * @param {import('../rules/combatants.js').EnemyAction} action 敵の行動
 * @param {string|null} [typeId=null] 敵の種類の識別子（敵ごとの文字を ENEMY_VARIANT_TEXTS で引く）
 * @returns {string|null} 敵ごとの表か BADGE_LABELS にある中の種類ならその文字（「身をかがめる」）。なければ null
 */
export function intentBadgeLabel(action, typeId = null) {
  return variantTextOf(typeId, action.variant, 'badge', BADGE_LABELS);
}

/**
 * 敵の行動に、予告の札で攻撃の札の次の群れに出す文字（部分 `omen`）があれば返す。
 * @param {import('../rules/combatants.js').EnemyAction} action 敵の行動
 * @param {string|null} [typeId=null] 敵の種類の識別子（敵ごとの文字を ENEMY_VARIANT_TEXTS で引く）
 * @returns {string|null} 敵ごとの表か OMEN_LABELS にある中の種類ならその文字（「目が光る」）。なければ null
 */
export function intentOmenLabel(action, typeId = null) {
  return variantTextOf(typeId, action.variant, 'omen', OMEN_LABELS);
}

/**
 * 石像がある間に放つと消える兵の数を「−N」の文字にする（予告の札と、放つ演出の消える印が共用する）。
 * @param {number} count 消える数
 * @returns {string} 「−数」（符号は U+2212）
 */
export function vanishCountText(count) {
  return `${VANISH_SIGN}${count}`;
}

/**
 * 次のターンの行動回数から引かれる数を「AP −N」の文字にする（予告の札・始まりの TURN の右が共用する）。渡された数を文字にするだけで、数えない。
 * @param {number} count 引かれる数
 * @returns {string} 「AP −数」（符号は U+2212）
 */
export function stolenActionsText(count) {
  return `AP ${VANISH_SIGN}${count}`;
}

/**
 * 予告の攻撃の文字・札に添える「（AP −N）」の文字にする。渡された数を文字にするだけで、数えない。
 * @param {number} count 攻撃が全部城に通ったときに引かれる数
 * @returns {string} 「（AP −数）」
 */
export function theftNoteText(count) {
  return `（${stolenActionsText(count)}）`;
}

/**
 * 石像の人数を人数の表示の「石N」の文字にする。
 * @param {number} count 石像の人数
 * @returns {string} 「石数」
 */
export function stoneCountText(count) {
  return `${STONE_COUNT_PREFIX}${count}`;
}

/**
 * 持ち場の残り火の数を人数の表示の「火N」の文字にする。
 * @param {number} count 残り火の数
 * @returns {string} 「火数」
 */
export function emberCountText(count) {
  return `${EMBER_COUNT_PREFIX}${count}`;
}

/**
 * 敵の予告の防御の量を、予告の札に出す数字の文字にする。
 * @param {import('../rules/combatants.js').EnemyIntent} action 敵の予告
 * @returns {string} 防御の量をそのまま文字にしたもの
 */
export function intentDefenseText(action) {
  return String(action.defense);
}

/**
 * 表にない予告の種類に出す印の文字にする。
 * @returns {string} 「？」
 */
export function unknownIntentText() {
  return UNKNOWN_ACTION_LABEL;
}

/**
 * 攻撃までの数え下ろしを表示文字にする。
 * @param {number} countdown 攻撃までの残りフェーズ数（0 は攻撃するフェーズ）
 * @returns {string} 1以上は「攻撃まで あとN」、0 は「攻撃！」
 */
export function countdownText(countdown) {
  return countdown > 0 ? `攻撃まで あと${countdown}` : '攻撃！';
}

/**
 * 体の前のシールドの残りの数（溜めた防御の量）を数字の文字にする。`shieldCountView.js` が使う。
 * @param {number} count シールドの残りの数
 * @returns {string} 数をそのまま文字にしたもの（例「12」）
 */
export function stockCountText(count) {
  return `${count}`;
}

/**
 * 当たり1回で減る HP の表示を「-N」の文字にする。
 * @param {number} [amount] 減る量（既定 1）
 * @returns {string} 「-量」（既定は「-1」）
 */
export function damagePopText(amount = 1) {
  return `${DAMAGE_POP_PREFIX}${amount}`;
}

/**
 * 放った区切りの式を「18 +2 = 20」のような文字にする。足す量 0 は加算量の数字だけ（「4」）。
 * 英雄の足し分がある区切りは、合計（足す量 0 なら加算量の数字）の後ろに「(+足し分)」を付ける（「15(+3) +2 = 17」「3(+1)」）。足し分は合計に含まれた量で、ここでは足さない。
 * 上乗せ（付け替えで量が増えた区切り）は、上乗せ前の量 `base` の式の後に「 → 上乗せ後の量」を付ける（「18 +2 = 20 → 24」「4 → 5」）。
 * @param {number} sum 区切りの合計
 * @param {number} bonus 足す量
 * @param {number} amount 加算量（上乗せがあるときは上乗せ後の量）
 * @param {number|null} [base] 上乗せ前の量（なければ・省くと null）。null か `amount` と同じなら上乗せの文字は付けない
 * @param {number} [heroBonus] 合計に含まれる英雄の足し分（省くと 0。0 なら「(+N)」は付けない）
 * @returns {string} 「合計 +足す量 = 加算量」（足す量 0 は加算量の数字だけ）。英雄の足し分があるときは最初の数字の後ろに「(+足し分)」、上乗せがあるときは後ろに「 → 上乗せ後の量」
 */
export function releaseFormulaText(sum, bonus, amount, base = null, heroBonus = 0) {
  const shown = base !== null && base !== amount ? base : amount;
  const heroText = heroBonus > 0 ? `(+${heroBonus})` : '';
  const head = bonus > 0 ? `${sum}${heroText} +${bonus} = ${shown}` : `${shown}${heroText}`;
  return shown !== amount ? `${head} → ${amount}` : head;
}

/**
 * 束の精鋭の確率の文字を「精鋭 50%」のような文字にする。百分率は引数をそのまま文字にする。
 * @param {number} percent 精鋭になる確率の百分率
 * @returns {string} 「精鋭 N%」
 */
export function eliteChanceText(percent) {
  return `精鋭 ${percent}%`;
}

/**
 * 英雄の玉の式の文字を「英雄 5」のような文字にする。強さは引数をそのまま文字にする。
 * @param {number} power 英雄の強さ
 * @returns {string} 「英雄 強さ」
 */
export function heroFormulaText(power) {
  return `英雄 ${power}`;
}

/**
 * 英雄本人の金貨の玉の式の文字を「金貨 +5」のような文字にする。量は引数をそのまま文字にする。
 * @param {number} amount 本人がゲージへ足す金貨の量
 * @returns {string} 「金貨 +量」
 */
export function mintFormulaText(amount) {
  return `金貨 +${amount}`;
}

/**
 * 追加の兵の玉の式の文字を「援軍 +3」のような文字にする。数は引数をそのまま文字にする。
 * @param {number} n 追加の兵の数
 * @returns {string} 「援軍 +数」
 */
export function recruitFormulaText(n) {
  return `援軍 +${n}`;
}

/**
 * 4スートそろいの文字を「4スート +1」のような文字にする。数は引数をそのまま文字にする。
 * @param {number} suitCount そろったスートの数
 * @param {number} amount それぞれのゲージに足す量
 * @returns {string} 「Nスート +量」
 */
export function allSuitsText(suitCount, amount) {
  return `${suitCount}スート +${amount}`;
}
