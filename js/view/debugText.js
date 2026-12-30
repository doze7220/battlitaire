/**
 * 責務: DEBUG タブの文字を凍結した定数で持ち、カテゴリの名前・ステージの表示・ACT とステージを移るボタン・始まりの場面を出すボタン・次の行動の選択肢・HP・FPS・
 * 強化のボタン・ジョーカーのボタン・英雄の段の行・英雄の経験値の表示・英雄の休みのボタン・子・亡者のボタン・溜めのボタン・兵器のボタン・軍勢のボタン・復讐の溜まりのボタン・メテオの量のボタン・行動の数のボタン・持ち場の火のボタン・クリアの報酬を出すボタン・今の遊びの英雄の強さのボタン・先の並びの一覧の1行・ルールの値の項目名・組の見出し・効く時期・百分率を文字にする。何も import しない。
 */

/**
 * DEBUG タブの文字（凍結）。敵の名前は敵の基本データの表（js/master/enemies.js）の name（`RULES.enemies` の name）を使うのでここには書かない。
 * @type {Readonly<{
 *   tab: string, troopsHeading: string, troopsLocked: string,
 *   troops: Readonly<{ attack: string, defense: string, heal: string }>,
 *   stage: string, lineupIntro: string, actPrev: string, actNext: string, toBoss: string, enemy: string, intent: string, noChoice: string, battleTurn: string,
 *   castleHp: string, enemyHp: string, hpToOne: string, hpToFull: string,
 *   childToZero: string, parentToZero: string, minionClear: string, stockClear: string,
 *   legionClear: string, revengeClear: string, meteorClear: string, studyClear: string, emberClear: string, siegeSpawn: string, siegeFire: string, siegeHpOne: string,
 *   upgrades: string, upgradeOffer: string, actBuffOffer: string, upgradeClear: string, joker: string,
 *   heroes: string, heroUnlockAll: string, clearRewardOffer: string, heroPower: string, heroLock: string, heroUnlock: string, heroLevelDown: string, heroLevelUp: string, heroExpAdd: string,
 *   fpsVisible: string, fps: string, bakedDrawing: string,
 *   rulesReset: string, lineup: string, lineupCurrent: string, lineupOther: string, lineupBoss: string,
 *   categoryPrev: string, categoryNext: string
 * }>}
 */
export const DEBUG_TEXT = Object.freeze({
  tab: 'DEBUG',
  troopsHeading: '兵の数',
  troopsLocked: '兵が動いている間は変えられません',
  troops: Object.freeze({ attack: '攻撃の兵', defense: '防御の兵', heal: '修理の兵' }),
  stage: 'ステージ',
  lineupIntro: '始まりの場面を出す',
  actPrev: 'ACT −1',
  actNext: 'ACT +1',
  toBoss: 'ボスへ',
  enemy: '敵',
  intent: '敵の次の行動',
  noChoice: '－',
  battleTurn: 'この戦闘のターン',
  castleHp: '城の HP',
  enemyHp: '敵の HP',
  hpToOne: '1 にする',
  hpToFull: '満タンにする',
  childToZero: '子を 0 にする',
  parentToZero: '親を 0 にする',
  minionClear: '子・亡者を 0 にする',
  stockClear: '溜めを 0 にする',
  legionClear: '軍勢を 0 にする',
  revengeClear: '復讐の溜まりを 0 にする',
  meteorClear: 'メテオの量を 0 にする',
  studyClear: '行動の数を全部 0 にする',
  emberClear: '火を全部消す',
  siegeSpawn: '兵器を出す',
  siegeFire: 'このターン発動にする',
  siegeHpOne: '兵器の HP を 1 にする',
  upgrades: '強化',
  upgradeOffer: '3択を出す',
  actBuffOffer: 'ACT バフを出す',
  upgradeClear: '強化をすべて外す',
  joker: 'ジョーカー（山札・捨て札にあるとき、選んだ山札の一番上へ。2枚以上なら押すたびに入れ替わる）',
  heroes: '英雄の記録（次のステージから効く・保存しない）',
  heroUnlockAll: '全部解放',
  clearRewardOffer: 'クリアの報酬を出す',
  heroPower: '今の遊びの見習い勇者の強さ',
  heroLock: '未解放にする',
  heroUnlock: '解放する',
  heroLevelDown: 'Lv −',
  heroLevelUp: 'Lv ＋',
  heroExpAdd: '経験値 ＋1',
  fpsVisible: 'FPS を表示',
  fps: 'FPS',
  bakedDrawing: '焼き付けで描く',
  rulesReset: 'ルールの値を元に戻す',
  lineup: 'この先の並び',
  lineupCurrent: '▶',
  lineupOther: '　',
  lineupBoss: 'BOSS',
  categoryPrev: '←',
  categoryNext: '→',
});

/**
 * カテゴリの識別子から名前を引く表（凍結）。識別子は js/scenes/debugCategory.js の DEBUG_CATEGORIES と同じ。
 * @type {Readonly<Record<string, string>>}
 */
export const DEBUG_CATEGORY_TEXT = Object.freeze({
  progress: '進行',
  enemy: '敵',
  own: '自軍',
  upgrades: '強化',
  heroes: '英雄',
  rules: 'ルール',
  display: '表示',
});

/**
 * 切り替えの行に出すカテゴリ名の文字にする。
 * @param {string} id カテゴリの識別子
 * @param {number} index 今のカテゴリの番号（0 始まり）
 * @param {number} count カテゴリの数
 * @returns {string} 例「進行 1/7」。表にない識別子は識別子そのもの
 */
export function debugCategoryText(id, index, count) {
  return `${DEBUG_CATEGORY_TEXT[id] ?? id} ${index + 1}/${count}`;
}

/**
 * 先の並びの一覧の1行を文字にする。今のステージの行は先頭に印「▶」を付ける。ほかの行の先頭は全角の空白。
 * ★が null の行（ボス）は★の代わりに「BOSS」。くじ袋の決まりの★の行は末尾に袋の位置を足す（袋の番号は ACT の中で数える）。行が null（表の外）なら空の文字。
 * @param {{ stageNumber: number, act: number, actStage: number, star: number|null, name: string, current: boolean, bag: { number: number, slot: number } | null } | null} row 1行の中身
 * @returns {string} 例「▶ ACT2-1（6）　★1　ゴブリンの軍勢」「　 ACT3-6（17）　BOSS　皇帝」「▶ ACT1-4（4）　★2　巨人　袋1の1番目」
 */
export function lineupRowText(row) {
  if (row === null) {
    return '';
  }
  const starText = row.star === null ? DEBUG_TEXT.lineupBoss : `★${row.star}`;
  const base = `${row.current ? DEBUG_TEXT.lineupCurrent : DEBUG_TEXT.lineupOther} ACT${row.act}-${row.actStage}（${row.stageNumber}）　${starText}　${row.name}`;
  return row.bag ? `${base}　袋${row.bag.number}の${row.bag.slot}番目` : base;
}

/**
 * 英雄の段の状態の行を文字にする。
 * @param {string} name 英雄の名前
 * @param {boolean} unlocked 解放されているか
 * @param {string} levelText レベルの文字（例「Lv 1 / 5」）
 * @returns {string} 例「見習い勇者　解放・Lv 1 / 5」
 */
export function debugHeroRowText(name, unlocked, levelText) {
  return `${name}　${unlocked ? '解放' : '未解放'}・${levelText}`;
}

/**
 * 英雄の段の経験値の表示の文字にする。
 * @param {number} now 今の経験値（累計）
 * @param {number|null} need 次のレベルに必要な累計。上限のレベルなら null
 * @returns {string} 例「経験値 3 / 5」。上限は「経験値 14（最大）」
 */
export function debugHeroExpText(now, need) {
  return need === null ? `経験値 ${now}（最大）` : `経験値 ${now} / ${need}`;
}

/**
 * 英雄の休みの有無のボタンの文字にする。
 * @param {boolean} on 休みを効かせているか
 * @returns {string} 「英雄の休み: あり」「英雄の休み: なし」
 */
export function debugHeroRestText(on) {
  return `英雄の休み: ${on ? 'あり' : 'なし'}`;
}

/**
 * 今の遊びの英雄の強さを選ぶボタンの文字にする。
 * @param {number} power 強さ
 * @returns {string} 例「強さ 30」
 */
export function debugHeroPowerText(power) {
  return `強さ ${power}`;
}

/**
 * ジョーカーを山札の一番上へ移すボタンの文字を、山札のスートの識別子から引く表（凍結）。
 * @type {Readonly<Record<string, string>>}
 */
export const JOKER_DECK_TEXT = Object.freeze({
  sword: '剣へ',
  shield: '盾へ',
  potion: 'ハンマーへ',
  muscle: '金貨へ',
});

/**
 * ジョーカーを山札の一番上へ移すボタンの文字にする。
 * @param {string} suit 山札のスートの識別子
 * @returns {string} 表にあればその文字、なければ識別子そのもの
 */
export function jokerDeckText(suit) {
  return JOKER_DECK_TEXT[suit] ?? suit;
}

/**
 * ルールの値の項目名の識別子（RuleItem.name）から文字を引く表（凍結）。
 * @type {Readonly<Record<string, string>>}
 */
export const RULE_ITEM_TEXT = Object.freeze({
  maxHp: '最大 HP',
  attackMin: '攻撃の量 最小',
  attackMax: '攻撃の量 最大',
  windupMin: '振りかぶりの長さ 最小',
  windupMax: '振りかぶりの長さ 最大',
  windupPercent1: '1ターンの攻撃の割合',
  windupPercent2: '2ターンの攻撃の割合',
  windupPercent3: '3ターンの攻撃の割合',
  clawMin: '爪の量 最小',
  clawMax: '爪の量 最大',
  breathMin: 'ブレスの量 最小',
  breathMax: 'ブレスの量 最大',
  burnMin: '燃やす札 最小',
  burnMax: '燃やす札 最大',
  inhaleChance: '吸い込む確率',
  defenseChance: '防御を張る確率',
  defenseMin: '防御の量 最小',
  defenseMax: '防御の量 最大',
  heavyMin: '大攻撃の量 最小',
  heavyMax: '大攻撃の量 最大',
  chargeChance: '溜める確率',
  chargeTurns: '溜めのターン数',
  attackChance: '攻撃する確率',
  bigGuardChance: '大防御の確率',
  bigGuardMin: '大防御の量 最小',
  bigGuardMax: '大防御の量 最大',
  maxHpTotal: '最大 HP（合計）',
  youngAttackMin: '子の攻撃の量 最小',
  youngAttackMax: '子の攻撃の量 最大',
  protectChance: '守る確率',
  protectMin: '守るの防御 最小',
  protectMax: '守るの防御 最大',
  rushMin: '突進の量 最小',
  rushMax: '突進の量 最大',
  rageChance: '怒りを溜める確率',
  hunkerChance: '守りを固める確率（攻撃 0）',
  rallyChance: '総攻撃の構えの確率',
  rallyPercentMin: '攻めてくる割合 最小',
  rallyPercentMax: '攻めてくる割合 最大',
  legionArriveMin: '駆けつける数 最小',
  legionArriveMax: '駆けつける数 最大',
  bigRushMin: '大突進の量 最小',
  bigRushMax: '大突進の量 最大',
  strongAttackChance: '強い攻撃にする確率',
  strongAttackMin: '強い攻撃の量 最小',
  strongAttackMax: '強い攻撃の量 最大',
  thickGuardMin: '厚い守りの量 最小',
  thickGuardMax: '厚い守りの量 最大',
  confuseIntervalMin: '混乱の間隔 最小',
  confuseIntervalMax: '混乱の間隔 最大',
  fortifyMin: '防御を取る量 最小',
  fortifyMax: '防御を取る量 最大',
  fortifyIntervalMin: '防御を取る間隔 最小',
  fortifyIntervalMax: '防御を取る間隔 最大',
  fortifyCountMin: '身をかがめるまでの回数 最小',
  fortifyCountMax: '身をかがめるまでの回数 最大',
  swoopMin: '強襲の量 最小',
  swoopMax: '強襲の量 最大',
  firstTakeoffMin: '最初の飛び立つ 最小',
  firstTakeoffMax: '最初の飛び立つ 最大',
  takeoffIntervalMin: '次の飛び立つまで 最小',
  takeoffIntervalMax: '次の飛び立つまで 最大',
  firstGlintMin: '最初の目が光る 最小',
  firstGlintMax: '最初の目が光る 最大',
  glintIntervalMin: '視線の後のふつう 最小',
  glintIntervalMax: '視線の後のふつう 最大',
  biteMin: '噛みつきの量 最小',
  biteMax: '噛みつきの量 最大',
  volleyPercent: '一斉攻撃の首1本の割合',
  prepGuardMin: '準備の防御 最小',
  prepGuardMax: '準備の防御 最大',
  firstBraceMin: '最初の構え 最小',
  firstBraceMax: '最初の構え 最大',
  braceIntervalMin: '一斉攻撃の後の噛みつき 最小',
  braceIntervalMax: '一斉攻撃の後の噛みつき 最大',
  firstSingMin: '最初の歌い出し 最小',
  firstSingMax: '最初の歌い出し 最大',
  singIntervalMin: '魅了の後のふつう 最小',
  singIntervalMax: '魅了の後のふつう 最大',
  beguileChance: '魅了（小）の確率',
  beguileCountMin: '魅了（小）の人数 最小',
  beguileCountMax: '魅了（小）の人数 最大',
  burrowChance: '穴を掘る確率',
  burrowCountMin: '穴掘りの数 最小',
  burrowCountMax: '穴掘りの数 最大',
  burrowPower: '穴掘り1体の城へのダメージ',
  chantChance: 'デス詠唱の確率',
  chantRestTurns: 'スタン・デスの後に詠唱しないターン',
  chantBreakPercent: '中断の線（最大 HP の割合）',
  chantDeathPercent: 'デスの倍率（ふだんの攻撃の割合）',
  splitPercent: '子スライムが生まれる割合',
  riseStar3: '★3 の上がる量',
  riseStar2: '★2 の上がる量',
  rageFromTurn: '激昂の始まるターン',
  rageStepPercent: '激昂の上がる量',
  siegeHp: '兵器の HP',
  siegePower: '兵器の威力',
  siegeFirstTurnMin: '最初の兵器のターン 最小',
  siegeFirstTurnMax: '最初の兵器のターン 最大',
  siegeIntervalMin: '次の兵器までのターン 最小',
  siegeIntervalMax: '次の兵器までのターン 最大',
  siegeFuseMin: '出てから撃つまで 最小',
  siegeFuseMax: '出てから撃つまで 最大',
  theftDamagePer: '減り始めるダメージ',
  theftMax: '減る数の最大',
  revengeChance: '復讐の剣の確率',
  revengeChanceRise: '復讐の剣の確率の上がり幅',
  revengeWaitTurns: '復讐の剣が来ないターン',
  revengeLastTurn: '復讐の剣が必ず来るターン',
  meteorCalmTurnsMin: 'ふだんの長さ 最小',
  meteorCalmTurnsMax: 'ふだんの長さ 最大',
  meteorGatherTurnsMin: 'チャージの長さ 最小',
  meteorGatherTurnsMax: 'チャージの長さ 最大',
  meteorPerTurn: 'チャージ1ターンあたりの量',
  studyMax: '行動の数の上限（種類ごと）',
  emberCount: '1回に付く火の数',
  emberMax: '1か所の火の上限',
  learnedShield: '盾の弾1つの防御',
  learnedSword: '剣の弾1つの爪',
  learnedPotion: '修理の弾1つのブレス',
});

/**
 * ルールの値の組（敵でない組）の見出しの識別子から文字を引く表（凍結）。敵の組は敵の名前を使う。
 * @type {Readonly<Record<string, string>>}
 */
export const RULE_GROUP_TEXT = Object.freeze({
  castle: '城',
  stageStars: '★の抽選',
  rage: '激昂',
});

/**
 * 敵でない組の見出しの文字にする。
 * @param {string} group 組の識別子
 * @returns {string} 表にあればその文字、なければ識別子そのもの
 */
export function ruleGroupText(group) {
  return RULE_GROUP_TEXT[group] ?? group;
}

/**
 * ルールの値が効く時期の識別子から文字を引く表（凍結）。
 * @type {Readonly<Record<string, string>>}
 */
export const RULE_TIMING_TEXT = Object.freeze({
  now: 'すぐ',
  nextIntent: '次の予告から',
  nextWindup: '次の振りかぶりから',
  nextCharge: '次の溜めから',
  nextConfuse: '次の混乱から',
  nextFortify: '次の防御を取るから',
  nextTackle: '次の体当たりの後から',
  nextLanded: '次の隙から',
  nextGaze: '次の石化の視線から',
  nextVolley: '次の一斉攻撃から',
  nextCharm: '次の魅了から',
  nextChant: '次のデス詠唱から',
  nextChantEnd: '次のスタン・デスから',
  nextRevenge: '次に決め直すときから',
  nextMeteor: '次に決め直すときから',
  nextBattle: '次の攻防から',
  nextStage: '次のステージから',
  onAppear: '出てきたときから',
  nextSiege: '次の兵器から',
  siegeGone: '兵器がなくなってから',
});

/**
 * 項目名と効く時期を「項目名（時期）」の文字にする。
 * @param {string} name 項目名の識別子
 * @param {string} timing 効く時期の識別子
 * @param {number|null} [act] ACT の番号（ACT ごとの項目だけ。あれば頭に「ACT{n} 」を付ける。既定 null）
 * @returns {string} 例「最大 HP（すぐ）」「ACT3 ★3 の上がる量（次のステージから）」。表にない名前・時期は識別子そのもの
 */
export function ruleItemText(name, timing, act = null) {
  const prefix = act === null ? '' : `ACT${act} `;
  return `${prefix}${RULE_ITEM_TEXT[name] ?? name}（${RULE_TIMING_TEXT[timing] ?? timing}）`;
}

/**
 * 0〜1 の値を百分率の文字にする。
 * @param {number} v 値（0〜1）
 * @returns {string} 例「25%」
 */
export function percentText(v) {
  return `${Math.round(v * 100)}%`;
}

/**
 * 0〜100 の整数の値を百分率の文字にする。
 * @param {number} v 値（0〜100 の整数）
 * @returns {string} 例「30%」
 */
export function wholePercentText(v) {
  return `${v}%`;
}

/**
 * 次の行動の識別子から選択肢の文字を引く表（凍結）。
 * @type {Readonly<Record<string, string>>}
 */
export const INTENT_CHOICE_TEXT = Object.freeze({
  attack: '攻撃',
  attackDefend: '攻撃と防御',
  windup1: '振りかぶり（1ターン）',
  windup2: '振りかぶり（2ターン）',
  windup3: '振りかぶり（3ターン）',
  attack1: '攻撃（1ターン）',
  attack2: '攻撃（2ターン）',
  attack3: '攻撃（3ターン）',
  roar: '咆哮',
  claw: '爪',
  inhale: '吸い込む',
  breath: 'ブレス',
  charge: '溜める',
  heavy: '大攻撃',
  guard: '防御',
  bigGuard: '大防御',
  youngAttack: '子の攻撃',
  protect: '子どもたちを守る',
  rush: '突進',
  rage: '怒りを溜める',
  bigRush: '大突進',
  confuseGuard: '混乱＋厚い守り',
  confuseHeavy: '混乱＋強い攻撃',
  fortify: '防御を取る',
  crouch: '身をかがめる',
  tackle: '体当たり',
  normal: 'ふつう',
  hunker: '守りを固める（攻撃 0）',
  dig: '穴を掘る（攻撃 0）',
  allOut: '攻撃最高（防御 0）',
  takeoff: '飛び立つ',
  swoop: '強襲',
  landed: '隙',
  glint: '目が光る',
  gaze: '石化の視線',
  bite: '噛みつき',
  brace: '構え',
  volley: '一斉攻撃',
  regrow: '全回復の準備',
  sing: '歌い出す',
  charm: '魅了',
  beguile: 'ふつう＋魅了（小）',
  rally: '総攻撃の構え',
  onslaught: '総攻撃',
  chant: 'デス詠唱（準備）',
  stun: 'スタン',
  death: 'デス',
  slash: '斬る',
  revenge: '復讐の剣',
  calm: 'ふだん',
  gather: 'チャージ',
  meteor: 'メテオ',
});

/**
 * 次の行動の識別子を選択肢の文字にする。
 * @param {string} id 行動の識別子
 * @returns {string} 表にあればその文字、なければ識別子そのもの
 */
export function intentChoiceText(id) {
  return INTENT_CHOICE_TEXT[id] ?? id;
}

/**
 * HP を「今 / 最大」の文字にする。
 * @param {number} hp 今の HP
 * @param {number} maxHp 最大 HP
 * @returns {string} 例「32 / 50」
 */
export function hpText(hp, maxHp) {
  return `${hp} / ${maxHp}`;
}

/**
 * ステージの表示を文字にする。
 * @param {{ act: number, actStage: number, stageNumber: number }} place 今の ACT の番号・ACT の中のステージの番号・通しの番号
 * @returns {string} 例「ACT 2 / STAGE 1（通し 6）」
 */
export function debugStageText({ act, actStage, stageNumber }) {
  return `ACT ${act} / STAGE ${actStage}（通し ${stageNumber}）`;
}

/**
 * ステージを移るボタンの文字にする。
 * @param {number} delta 移る数（負なら戻る）
 * @returns {string} 例「−5」「+1」
 */
export function stageStepText(delta) {
  return delta < 0 ? `−${-delta}` : `+${delta}`;
}

/**
 * FPS の値を文字にする。
 * @param {number|null} v FPS（まだ測れていなければ null）
 * @returns {string} null なら「--」、そうでなければ数の文字
 */
export function fpsText(v) {
  return v === null ? '--' : String(v);
}

/**
 * 「子・亡者 +n」ボタンの文字にする。
 * @param {number} n 1回で足す子の数
 * @returns {string} 例「子・亡者 +5」
 */
export function minionAddText(n) {
  return `子・亡者 +${n}`;
}

/**
 * 「溜め +n」ボタンの文字にする。
 * @param {number} n 1回で足す溜めの量
 * @returns {string} 例「溜め +5」
 */
export function stockAddText(n) {
  return `溜め +${n}`;
}

/**
 * 「軍勢 +n」ボタンの文字にする。
 * @param {number} n 1回で足す軍勢の数
 * @returns {string} 例「軍勢 +10」
 */
export function legionAddText(n) {
  return `軍勢 +${n}`;
}

/**
 * 「復讐の溜まり +n」ボタンの文字にする。
 * @param {number} n 1回で足す復讐の剣の溜まった量
 * @returns {string} 例「復讐の溜まり +5」
 */
export function revengeAddText(n) {
  return `復讐の溜まり +${n}`;
}

/**
 * 「メテオの量 −n」ボタンの文字にする。
 * @param {number} n 1回で減らすメテオの量
 * @returns {string} 例「メテオの量 −10」
 */
export function meteorReduceText(n) {
  return `メテオの量 −${n}`;
}

/**
 * 行動の数を足すボタンの文字を、行動の積み上げの種類の識別子から引く表（凍結）。
 * @type {Readonly<Record<string, string>>}
 */
export const STUDY_ADD_TEXT = Object.freeze({
  shield: '盾の数 +1',
  sword: '剣の数 +1',
  potion: '修理の数 +1',
});

/**
 * 行動の数を足すボタンの文字にする。
 * @param {string} kind 行動の積み上げの種類の識別子
 * @returns {string} 表にあればその文字、なければ識別子そのもの
 */
export function studyAddText(kind) {
  return STUDY_ADD_TEXT[kind] ?? kind;
}

/**
 * 火を足すボタンの文字を、持ち場（ゲージ）の識別子から引く表（凍結）。
 * @type {Readonly<Record<string, string>>}
 */
export const EMBER_ADD_TEXT = Object.freeze({
  attack: '剣の火を足す',
  defense: '盾の火を足す',
  heal: '修理の火を足す',
});

/**
 * 火を足すボタンの文字にする。
 * @param {string} gauge 持ち場（ゲージ）の識別子
 * @returns {string} 表にあればその文字、なければ識別子そのもの
 */
export function emberAddText(gauge) {
  return EMBER_ADD_TEXT[gauge] ?? gauge;
}

/**
 * 強化の「取る」ボタンの文字にする。
 * @param {string} name 強化の名前
 * @param {number} count 今取っている回数
 * @returns {string} 例「城の最大 HP を取る（今 0 回）」「数字 3 の札 を取る（今 1 回）」
 */
export function upgradeAddText(name, count) {
  return `${name} を取る（今 ${count} 回）`;
}
