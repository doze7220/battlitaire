/**
 * 3択の画面・「強化」タブの文字（表の種類ごとの見出し・枠の名前・強化の種類ごとの文字の表・修理の文字・英雄の枠の札の文字・取っていないときの文字）を持つ。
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

/** 取った強化がないときの「強化」タブの文字。 */
export const UPGRADE_NONE_TEXT = 'まだ強化を取っていません';

/**
 * 選択肢の取る前と後（ルール層の UpgradePreview と同じ形）。
 * @typedef {{ before: number, after: number, left?: number, cards?: number, actions?: number }} UpgradePreviewLike
 */

/**
 * 「強化」タブの行の値（ルール層の UpgradeRow と同じ形）。
 * @typedef {{ count: number, amount: number, value: number, limit: number }} UpgradeRowLike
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
 * @returns {string[]} 行の文字の並び（取っていなければ取っていないときの文字1行。取っていて表示する行が無ければ空）
 */
export function takenUpgradeLines(rows, anyTaken) {
  if (!anyTaken) return [UPGRADE_NONE_TEXT];
  return rows.map((row) => upgradeTextOf(row.id).taken(row));
}
