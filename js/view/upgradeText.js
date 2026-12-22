/**
 * 3択の画面・「強化」タブの文字（表の種類ごとの見出し・枠の名前（★付きを含む）・強化の種類ごとの文字の表（ACT バフを含む）・修理・英雄の枠の札の文字・英雄をもらう画面の文字・取った強化の行の文字）を持つ。
 * 何も import せず、値を並べるだけで前後の値の計算はしない（前後の値はルール層の preview が返す）。
 */

/**
 * 3択の表の種類（`upgradeOffers` のキー）→ 3択の画面の見出し（タイトルの「再開」の下の文字にも使う）。
 * @type {Readonly<Record<string, string>>}
 */
export const UPGRADE_HEADING_TEXTS = Object.freeze({ normal: '強化を選ぶ', actBuff: 'ACT バフを選ぶ' });

/**
 * 枠の識別子 → 枠の名前。
 * @type {Readonly<Record<string, string>>}
 */
export const UPGRADE_SLOT_TEXT = Object.freeze({ castle: '城', troop: '兵士', card: 'カード', special: '特別' });

/**
 * ★の付いた札（ACT バフ）の枠の名前（「★★ ACT バフ」）。
 * @param {number} star ★の数（1 以上）
 * @returns {string} 枠の名前
 */
export function actBuffSlotText(star) {
  return `${'★'.repeat(star)} ACT バフ`;
}

/**
 * 強化の名前（DEBUG の「取る」ボタンなど）。★があれば先頭に「★1 」を付ける。
 * @param {string} id 強化の種類の識別子
 * @param {number|null} star 強化の設定の `star`（道中の強化は `null`）
 * @returns {string} 名前
 * @throws {Error} 表にない識別子のとき
 */
export function upgradeNameText(id, star) {
  const name = upgradeTextOf(id).name;
  return star === null ? name : `★${star} ${name}`;
}

/** 「強化」タブ・結果の画面で、★の付いた行（ACT バフ）の前に入れる見出しの行。 */
export const ACT_BUFF_GROUP_TEXT = '― ACT バフ ―';

/** 取った強化がないときの「強化」タブの文字。 */
export const UPGRADE_NONE_TEXT = 'まだ強化を取っていません';

/**
 * 選択肢の取る前と後（ルール層の UpgradePreview と同じ形）。
 * @typedef {{ before: number, after: number, left?: number, cards?: number, actions?: number, heroName?: string }} UpgradePreviewLike
 */

/**
 * 「強化」タブの行の値（ルール層の UpgradeRow と同じ形）。
 * @typedef {{ count: number, amount: number, value: number, limit: number, star: number|null, oneShotUsed: boolean|null, usesLeft: number|null }} UpgradeRowLike
 */

/**
 * 選択肢の文字。
 * @typedef {Object} ChoiceText
 * @property {string} title 見出しの文字
 * @property {string} [titleAccent] 見出しの後ろに続けて金色で描く文字（なければ金色の部分なし）
 * @property {string} detail 説明の文字
 */

/** 精鋭の確率の見出しを金色の部分にする、実際に増える分（%）の下限。試遊で決め直す。 */
export const CHANCE_ACCENT_FROM = 9;

/**
 * 強化の種類の文字。
 * @typedef {Object} UpgradeTextSpec
 * @property {string} name 強化の名前
 * @property {(value: number, preview: UpgradePreviewLike) => ChoiceText} choice 選択肢の文字（value は取ったときの値）
 * @property {(row: UpgradeRowLike) => string} taken 取った強化の行の文字
 */

/**
 * 自動兵士の強化の文字を作る。
 * @param {string} name 強化の名前
 * @returns {Readonly<UpgradeTextSpec>} 文字の定義
 */
function autoTroopText(name) {
  return Object.freeze({
    name,
    choice: (value, preview) => ({
      title: `${name} +${value}`,
      detail: `毎ターン ${preview.before}人 → ${preview.after}人`,
    }),
    taken: (row) => `${name} +${row.value}`,
  });
}

/**
 * スートの札の強化の文字を作る。
 * @param {string} suitName スートの名前（「剣」など）
 * @returns {Readonly<UpgradeTextSpec>} 文字の定義
 */
function suitCardsText(suitName) {
  const name = `${suitName}の札`;
  return Object.freeze({
    name,
    choice: (value, preview) => ({
      title: `${name} +${value}`,
      detail: `${name}すべて +${preview.before} → +${preview.after}`,
    }),
    taken: (row) => `${name} +${row.value}`,
  });
}

/**
 * 精鋭の確率の強化の文字を作る。
 * @param {string} suitName スートの名前（「剣」など）
 * @returns {Readonly<UpgradeTextSpec>} 文字の定義
 */
function eliteChanceText(suitName) {
  const name = `${suitName}の精鋭`;
  return Object.freeze({
    name: `${name}の確率`,
    choice: (value, preview) => {
      const detail = `${suitName}の兵が精鋭になる確率 ${preview.before}% → ${preview.after}%`;
      if (value >= CHANCE_ACCENT_FROM) return { title: `${name} `, titleAccent: `+${value}%`, detail };
      return { title: `${name} +${value}%`, detail };
    },
    taken: (row) => `${name} ${row.value}%・能力 +${row.limit}`,
  });
}

/**
 * 精鋭の能力の強化の文字を作る。
 * @param {string} suitName スートの名前（「剣」など）
 * @returns {Readonly<UpgradeTextSpec>} 文字の定義
 */
function elitePowerText(suitName) {
  const name = `${suitName}の精鋭`;
  return Object.freeze({
    name: `${name}の能力`,
    choice: (value, preview) => ({
      title: `${name}の能力 +${value}`,
      detail: `${name} ${preview.before}ポイント → ${preview.after}ポイント`,
    }),
    taken: (row) => `${name}の能力 +${row.value}`,
  });
}

/**
 * 数字の札の強化の文字を作る。
 * @param {number} rank 数字
 * @returns {Readonly<UpgradeTextSpec>} 文字の定義
 */
function rankCardsText(rank) {
  const name = `数字 ${rank} の札`;
  return Object.freeze({
    name,
    choice: (value, preview) => ({
      title: `${name} +${value}`,
      detail: `${rank} の札すべて +${preview.before} → +${preview.after}`,
    }),
    taken: (row) => `${name} +${row.value}`,
  });
}

/**
 * ACT バフの精鋭の確率の強化の文字を作る（選択肢は道中と同じ。取った行は★を付けない文字で、★は `takenUpgradeLines` が付ける）。
 * @param {string} suitName スートの名前（「剣」など）
 * @returns {Readonly<UpgradeTextSpec>} 文字の定義
 */
function eliteChanceStarText(suitName) {
  const base = eliteChanceText(suitName);
  return Object.freeze({
    name: base.name,
    choice: base.choice,
    taken: (row) => `${suitName}の精鋭の確率 +${row.value}%`,
  });
}

/**
 * 強化の種類の識別子 → 文字の表。
 * @type {Readonly<Record<string, Readonly<UpgradeTextSpec>>>}
 */
export const UPGRADE_TEXTS = Object.freeze({
  castleMaxHp: Object.freeze({
    name: '城の最大 HP',
    choice: (value, preview) => ({
      title: `城の最大 HP +${value}`,
      detail: `最大 HP ${preview.before} → ${preview.after}`,
    }),
    taken: (row) => `城の最大 HP +${row.value}（${row.count}回）`,
  }),
  autoSword: autoTroopText('毎ターン 剣の兵'),
  autoShield: autoTroopText('毎ターン 盾の兵'),
  autoHammer: autoTroopText('毎ターン ハンマーの兵'),
  eliteSword: eliteChanceText('剣'),
  eliteSwordPower: elitePowerText('剣'),
  eliteShield: eliteChanceText('盾'),
  eliteShieldPower: elitePowerText('盾'),
  eliteHammer: eliteChanceText('ハンマー'),
  eliteHammerPower: elitePowerText('ハンマー'),
  swordCards: suitCardsText('剣'),
  shieldCards: suitCardsText('盾'),
  hammerCards: suitCardsText('ハンマー'),
  goldCards: suitCardsText('金貨'),
  rank1Cards: rankCardsText(1),
  rank2Cards: rankCardsText(2),
  rank3Cards: rankCardsText(3),
  rank4Cards: rankCardsText(4),
  rank5Cards: rankCardsText(5),
  rank6Cards: rankCardsText(6),
  rank7Cards: rankCardsText(7),
  allSuits: Object.freeze({
    name: '4スートそろい',
    choice: (value, preview) => ({
      title: '4スートそろいを強化',
      detail: `4スート +${preview.before} → +${preview.after}（あと ${preview.left} 回）`,
    }),
    taken: (row) => `4スートそろい +${row.value}（${row.count}回）`,
  }),
  combo: Object.freeze({
    name: 'コンボ',
    choice: (value, preview) => ({
      title: 'コンボを強化',
      detail: `${preview.cards}枚の束 +${preview.before} → +${preview.after}（あと ${preview.left} 回）`,
    }),
    taken: (row) => `コンボ 1枚ごと +${row.value}・上限 +${row.limit}（${row.count}回）`,
  }),
  actionChance: Object.freeze({
    name: 'アクションポイント',
    choice: (value, preview) => ({
      title: `アクションポイント +${value}%`,
      detail: `行動 +${preview.actions} の発動率 ${preview.before}% → ${preview.after}%`,
    }),
    taken: (row) => `アクションポイント ${row.value}%`,
  }),
  battleAction: Object.freeze({
    name: '次の戦闘の間の行動',
    choice: (value) => ({
      title: `次の戦闘の間 行動 +${value}`,
      detail: `次の敵を倒すまで、毎ターン行動 +${value}`,
    }),
    taken: (row) => `この戦闘の間 行動 +${row.value}`,
  }),
  handSlot: Object.freeze({
    name: '控えの枠',
    choice: (value, preview) => ({
      title: `控えの枠 +${value}`,
      detail: `控え ${preview.before}枠 → ${preview.after}枠`,
    }),
    taken: (row) => `控えの枠 ${row.value}枠`,
  }),
  // ---- ACT バフ（★の付いた行。取った行は★を付けない文字で、★は takenUpgradeLines が付ける）----
  castleMaxHpStar1: Object.freeze({
    name: '城の最大 HP',
    choice: (value, preview) => ({
      title: `城の最大 HP +${value}`,
      detail: `最大 HP ${preview.before} → ${preview.after}`,
    }),
    taken: (row) => `城の最大 HP +${row.value}`,
  }),
  autoSwordStar1: autoTroopText('毎ターン 剣の兵'),
  autoShieldStar1: autoTroopText('毎ターン 盾の兵'),
  autoHammerStar1: autoTroopText('毎ターン ハンマーの兵'),
  rank1CardsStar1: rankCardsText(1),
  rank2CardsStar1: rankCardsText(2),
  rank3CardsStar1: rankCardsText(3),
  rank4CardsStar1: rankCardsText(4),
  rank5CardsStar1: rankCardsText(5),
  rank6CardsStar1: rankCardsText(6),
  rank7CardsStar1: rankCardsText(7),
  eliteSwordStar1: eliteChanceStarText('剣'),
  eliteShieldStar1: eliteChanceStarText('盾'),
  eliteHammerStar1: eliteChanceStarText('ハンマー'),
  eliteSwordPowerStar1: elitePowerText('剣'),
  eliteShieldPowerStar1: elitePowerText('盾'),
  eliteHammerPowerStar1: elitePowerText('ハンマー'),
  handSlotStar1: Object.freeze({
    name: '控えの枠',
    choice: (value, preview) => ({
      title: `控えの枠 +${value}`,
      detail: `控え ${preview.before}枠 → ${preview.after}枠`,
    }),
    taken: (row) => `控えの枠 +${row.value}`,
  }),
  swordCardsStar2: suitCardsText('剣'),
  shieldCardsStar2: suitCardsText('盾'),
  hammerCardsStar2: suitCardsText('ハンマー'),
  goldCardsStar2: suitCardsText('金貨'),
  actionChanceStar2: Object.freeze({
    name: 'アクションポイント',
    choice: (value, preview) => ({
      title: `アクションポイント +${value}%`,
      detail: `行動 +${preview.actions} の発動率 ${preview.before}% → ${preview.after}%`,
    }),
    taken: (row) => `アクションポイント +${row.value}%`,
  }),
  comboStar2: Object.freeze({
    name: 'コンボ',
    choice: (value, preview) => ({
      title: `コンボ +${value}段`,
      detail: `${preview.cards}枚の束 +${preview.before} → +${preview.after}`,
    }),
    taken: (row) => `コンボ +${row.value}段`,
  }),
  allTroopsStar2: Object.freeze({
    name: '全ての兵',
    choice: (value, preview) => ({
      title: `全ての兵 +${value}`,
      detail: `4スートの札すべて +${preview.before} → +${preview.after}`,
    }),
    taken: (row) => `全ての兵 +${row.value}`,
  }),
  eliteSwordStar2: eliteChanceStarText('剣'),
  eliteShieldStar2: eliteChanceStarText('盾'),
  eliteHammerStar2: eliteChanceStarText('ハンマー'),
  castleShieldStar2: Object.freeze({
    name: '城のシールド',
    choice: (value, preview) => ({
      title: `城のシールド +${value}`,
      detail: `毎ターン 城のシールド ${preview.before} → ${preview.after}`,
    }),
    taken: (row) => `城のシールド +${row.value}`,
  }),
  victoryHealStar2: Object.freeze({
    name: '勝利後の回復',
    choice: (value, preview) => ({
      title: `勝利後の回復 +${value}`,
      detail: `戦闘に勝つと城の HP +${preview.before} → +${preview.after}`,
    }),
    taken: (row) => `勝利後の回復 +${row.value}`,
  }),
  steadyActionsStar3: Object.freeze({
    name: '常時 行動',
    choice: (value, preview) => ({
      title: `常時 行動 +${value}`,
      detail: `毎ターン 行動 ${preview.before} → ${preview.after}`,
    }),
    taken: (row) => `常時 行動 +${row.value}`,
  }),
  castleEndureStar3: Object.freeze({
    name: '城が一度だけ倒れない',
    choice: (value) => ({
      title: '城が一度だけ倒れない',
      detail: `HP が 0 になっても1度だけ最大 HP の ${value}% で残る`,
    }),
    taken: (row) => (row.oneShotUsed ? '城が一度だけ倒れない（使った）' : '城が一度だけ倒れない（残り 1 回）'),
  }),
  freeHoldStar3: Object.freeze({
    name: '控えに置くが無料',
    choice: () => ({
      title: '控えに置くが無料',
      detail: '山札から控えに置いても行動を使わない',
    }),
    taken: () => '控えに置くが無料',
  }),
  jokerReturnStar3: Object.freeze({
    name: 'ジョーカーがすぐ戻る',
    choice: (value) => ({
      title: 'ジョーカーがすぐ戻る',
      detail: `1戦闘${value}回、放ったジョーカーが控えに戻る`,
    }),
    taken: (row) => (row.usesLeft > 0 ? `ジョーカーがすぐ戻る（残り ${row.usesLeft} 回）` : 'ジョーカーがすぐ戻る（使った）'),
  }),
  releaseAllStar3: Object.freeze({
    name: '総攻撃',
    choice: (value) => ({
      title: '総攻撃',
      detail: `1ターンに${value}回、行動1で全ての列を放つ`,
    }),
    taken: () => '総攻撃',
  }),
  ailmentGuardStar3: Object.freeze({
    name: '状態異常防御',
    choice: (value) => ({
      title: '状態異常防御',
      detail: `1戦闘に${value}回、石化・魅了・混乱などを防ぐ`,
    }),
    taken: (row) => (row.usesLeft > 0 ? `状態異常防御（残り ${row.usesLeft} 回）` : '状態異常防御（使った）'),
  }),
  columnSlotStar3: Object.freeze({
    name: '列',
    choice: (value, preview) => ({
      title: `列 +${value}`,
      detail: `列 ${preview.before}本 → ${preview.after}本`,
    }),
    taken: (row) => `列 +${row.value}`,
  }),
  extraJokerStar3: Object.freeze({
    name: 'ジョーカーを1枚追加',
    choice: (value, preview) => ({
      title: `ジョーカーを${value}枚追加`,
      detail: `${preview.heroName}の札が山札に ${preview.before}枚 → ${preview.after}枚`,
    }),
    taken: (row) => `ジョーカー +${row.value}枚`,
  }),
  heroSlotStar3: Object.freeze({
    name: '英雄を2種類同時に選べる',
    choice: () => ({
      title: '英雄を2人連れていく',
      detail: '次のステージから、始まりの場面で英雄を2人選べる',
    }),
    taken: () => '英雄を2人連れていく',
  }),
});

/**
 * 強化の種類の文字を引く。
 * @param {string} id 強化の種類の識別子
 * @returns {Readonly<UpgradeTextSpec>} 文字の定義
 * @throws {Error} 表にない識別子のとき
 */
export function upgradeTextOf(id) {
  if (!Object.prototype.hasOwnProperty.call(UPGRADE_TEXTS, id)) {
    throw new Error(`upgradeText: 未知の強化の識別子です: ${id}`);
  }
  return UPGRADE_TEXTS[id];
}

/**
 * 城の修理の選択肢の文字。
 * @param {{ amount: number, before: number, after: number }} preview 修理の回復量と前後の HP（game.repairPreview() の値）
 * @returns {ChoiceText} 見出しと説明
 */
export function repairChoiceText(preview) {
  return { title: `城を修理 +${preview.amount}`, detail: `HP ${preview.before} → ${preview.after}` };
}

/** 英雄の枠の札の枠の名前（強化の枠 `UPGRADE_SLOT_TEXT` と同じ位置に描く）。 */
export const HERO_SLOT_TEXT = '英雄';

/**
 * 英雄の枠の札の `raise`（解放・レベル上げ）→ 見出しを作る関数。
 * キー `unlock`・`level` は `rules/heroRecord.js` の `HERO_RAISE_STEPS` のキーと一致させる（足すときは両方に足す）。
 * @type {Readonly<Record<string, (name: string, level: number, nextLevel: number) => string>>}
 */
export const HERO_RAISE_TITLES = Object.freeze({
  unlock: (name) => `${name}を解放`,
  level: (name, level, nextLevel) => `${name} Lv${level} → Lv${nextLevel}`,
});

/**
 * 英雄の枠の札の文字。上限・次のレベルは数え直さず、札（`heroCard`）の値を並べるだけ。
 * @param {{ raise: string, level: number, nextLevel: number }} card 英雄の枠の札（ルール層の HeroCard）
 * @param {string} name 英雄の名前
 * @param {string} guide 英雄の説明（1行）
 * @returns {ChoiceText} 見出しと説明
 */
export function heroChoiceText(card, name, guide) {
  return { title: HERO_RAISE_TITLES[card.raise](name, card.level, card.nextLevel), detail: guide };
}

/** 英雄をもらう画面の見出しと、タップで進む案内の文字。試遊で決め直す。 */
export const HERO_GIFT_TEXT = Object.freeze({ heading: '英雄を手に入れた', hint: 'タップで次へ' });

/**
 * 英雄をもらう画面の `raise`（解放・レベル上げ）→ 結果の文字を作る関数。
 * キー `unlock`・`level` は `rules/heroRecord.js` の `HERO_RAISE_STEPS` のキーと一致させる（足すときは両方に足す）。
 * @type {Readonly<Record<string, (level: number, nextLevel: number) => string>>}
 */
export const HERO_GIFT_RESULTS = Object.freeze({
  unlock: () => '仲間になった！',
  level: (level, nextLevel) => `Lv ${level} → Lv ${nextLevel}`,
});

/**
 * 英雄をもらう画面の結果の文字。上限・次のレベルは数え直さず、もらう英雄（`heroGift`）の値を並べるだけ。
 * @param {{ raise: string, level: number, nextLevel: number }} gift もらう英雄（ルール層の HeroGift）
 * @returns {string} 結果の文字
 */
export function heroGiftResultText(gift) {
  return HERO_GIFT_RESULTS[gift.raise](gift.level, gift.nextLevel);
}

/**
 * 次の敵の名前と Lv の文字（最上部のゲージと同じ書き方）。
 * @param {string} name 敵の名前
 * @param {number} stageNumber ステージの番号
 * @returns {string} 「名前 Lv番号」
 */
export function nextEnemyText(name, stageNumber) {
  return `${name} Lv${stageNumber}`;
}

/**
 * 「強化」タブの行の文字にする。
 * @param {Array<UpgradeRowLike & { id: string }>} rows 表示する行（game.takenUpgradeRows() の結果）
 * @param {boolean} anyTaken 強化を1つでも取っているか（取った回数で判定した結果）
 * @returns {string[]} 行の文字の並び（取っていなければ取っていないときの文字1行。取っていて表示する行が無ければ空）。
 *   道中の行（`star` が `null`）を先に、★の付いた行があれば見出しの行 `ACT_BUFF_GROUP_TEXT` を1行入れて `★<★> <文字>` の行を続ける
 *   （最大の行の数は強化の種類の数 + 1。`upgradeTab.js` の行の数と結びつく）
 */
export function takenUpgradeLines(rows, anyTaken) {
  if (!anyTaken) return [UPGRADE_NONE_TEXT];
  const plain = rows.filter((row) => row.star === null).map((row) => upgradeTextOf(row.id).taken(row));
  const starred = rows.filter((row) => row.star !== null).map((row) => `★${row.star} ${upgradeTextOf(row.id).taken(row)}`);
  return starred.length === 0 ? plain : plain.concat([ACT_BUFF_GROUP_TEXT], starred);
}
