/**
 * 強化の「効き方の種類」ごとの表（出せるか・上限・値の抽選・DEBUG の値・取る・外す・足し分・札の +◯・発動率・控えの枠・控えに置く行動の減り・列の数・英雄の枠の数・ジョーカーの枚数・ジョーカーが控えに戻る回数と残りの回数・総攻撃の回数・敵の妨害を防ぐ回数と残りの回数・精鋭の確率と能力・城のシールド・勝利後の回復・常時の行動・倒れないの百分率・使い切りの印・取る前と後の値・「強化」タブの値）。
 * 強化の種類の識別子では分岐せず、設定の `effect` でこの表を引く（ルール層。渡された乱数だけを使う）。
 */
/**
 * 足すときに書き足す所（強化の効き方の種類）:
 * - 効き方が既存の種類（`UPGRADE_EFFECTS` にある種類）ならここは要らない。新しい効き方のときだけ、`js/rules/upgradeEffects.js` の `UPGRADE_EFFECTS` に1行 `Object.freeze({ ...EFFECT_DEFAULTS, …その行の口 })`。
 * - 口は `UpgradeEffect` の各口。`roll`・`fixedValue`・`preview` は各行が必ず書き、ほかの口は既定（`EFFECT_DEFAULTS`）のままでよい。
 * - 合計は種類ごとに書き足さず、表から引く: 城の最大 HP（`castleMaxHpBonus`）・ターンの頭のゲージ（`turnGains`）の足し分は `upgrades.js`（`castleMaxHpBonus`・`turnGainsOf`）が合計し、札の +◯（`cardBoosts`）・束の補正の段・4スートそろいの足し分・発動率・控えの枠の数・控えに置く行動の数（`holdActionsOf`）・列の数（`columnCountOf`）・英雄の枠の数（`heroSlotCountOf`）・ジョーカーの枚数（`jokerCountsOf`・`jokerCountOf`）・1戦闘にジョーカーが控えに戻る回数（`jokerReturnLimitOf`）・1ターンに総攻撃できる回数（`releaseAllLimitOf`）・1戦闘に敵の妨害を防ぐ回数（`ailmentGuardLimitOf`）・精鋭の確率と能力（`eliteStatusOf`）・城のシールド・勝利後の回復・常時の行動の足し分（`steadyActionsOf`）・城が一度だけ倒れないの百分率（`castleEndureOf`）は `upgradeBoosts.js` が合計する（`Game`・`release.js` は書き足さない）。
 * - 道中と ACT バフを合わせた値（確率・発動率の頭打ちなど）が要る口（`canOffer`・`roll`・`fixedValue`）は、引数 `totals`（`upgradeBoosts.js` の `UpgradeTotals`）で受け取る。この表のファイルは `upgradeBoosts.js` を import できない（逆向きの import がある）ので、呼ぶ側が `upgradeTotalsOf` で求めて渡す。`preview` はゲームの問い合わせ `game.upgradeTotals()` を読む。
 * - `status`・`preview` はゲームの問い合わせ（`eliteStatus()`・`upgradeTotals()`。型 `UpgradeTarget`）を読んでよい。
 */

import { rollAmount } from './amountRoll.js';
import { fitCastle } from './castleHp.js';
import { scaledReleaseBonus, bundleBonus } from './release.js';
import { growHand, shrinkHand } from './hand.js';
import { growColumns, shrinkColumns } from './columns.js';
import { markWithinColumns } from './columnMarks.js';
import { columnFiresWithin } from './columnFire.js';
import { jokerAfterLeaving, jokerPlacesOf } from './joker.js';
import { LEAD_HERO_SLOT } from './card.js';
import { jokerCardOf } from './piles.js';
import { addJokerCards, removeJokerCards } from './jokerDeck.js';
import { returnsLeftOf, dropWaiting } from './jokerReturn.js';
import { ailmentGuardsLeftOf } from './ailmentGuard.js';
import { heroSpecOf } from './heroes.js';

/**
 * 取った強化の1種類ぶんの記録。
 * @typedef {Object} UpgradeTaken
 * @property {number} count 取った回数（取っていなければ 0）。
 * @property {number} amount 効いた量の合計（最大 HP は増えた量、自動兵士は1ターンに足す兵の数）。
 */

/**
 * 選択肢の文字に出す、取る前と後の値。
 * @typedef {Object} UpgradePreview
 * @property {number} before 取る前の値。
 * @property {number} after 取った後の値。
 * @property {number} [left] 取った後にあと何回取れるか（回数の上限がある強化だけ）。
 * @property {number} [cards] コンボの説明に出す束の枚数。
 * @property {number} [actions] アクションポイントの発動で増える行動の数。
 * @property {string} [heroName] 札の文字に出す英雄の名前（ジョーカーを足す強化だけ）。
 */

/**
 * 「強化」タブの行に出すか・出す値。
 * @typedef {Object} UpgradeStatus
 * @property {boolean} shown 行を出すか。
 * @property {number} value 出す値。
 * @property {number} limit 2つ目の値（コンボの上限。使わなければ 0）。
 */

/**
 * ターンの始まりの行動の発動率と、発動で増える行動の数。
 * @typedef {Object} ChanceActions
 * @property {number} percent 発動率の百分率（整数）。
 * @property {number} actions 発動で増える行動の数。
 */

/**
 * ゲームのうち、効き方の表が触る部分。
 * @typedef {Object} UpgradeTarget
 * @property {{ hp: number, maxHp: number, lostMaxHp: number }} castle 城（`maxHp` は本来の最大、`lostMaxHp` は減った最大 HP）。
 * @property {Object} config ルールの設定（`steadyActions` の `preview` は `baseActions` を読む）。
 * @property {Object} upgrades 取った強化の状態。
 * @property {Array} hand 控え（枠の並び）。
 * @property {Array} discard 捨て札。
 * @property {Object|null} waitingJoker 攻防の後に控えへ戻るのを待っている札（`Game.waitingJoker`。`null` に戻すのは `Game.settleWaitingJoker`・`jokerDeck.js` の `removeJokerCards`・効き方 `jokerReturn` の `untake`）。
 * @property {number} jokerReturnsUsed この戦闘でジョーカーが控えに戻った回数（状態は `Game` が持つ）。
 * @property {number} releaseAllUsed このターンに総攻撃した回数（状態は `Game` が持つ）。
 * @property {number} ailmentGuardsUsed この戦闘で敵の妨害を防いだ回数（状態は `Game` が持つ）。
 * @property {Array} columns 列（長さは `upgradeBoosts.js` の `columnCountOf` と等しい。足す・減らすのは効き方 `columnSlot`）。
 * @property {Array} decks 山札（効き方 `extraJoker` が札を入れる・取り除く）。
 * @property {() => number} random プレイ用の乱数の関数（`Game.random`。効き方 `extraJoker` の取るが入れる山札と位置を決める）。
 * @property {(slot: number) => Object} heroOfSlot 枠の英雄を引く口（`Game.heroOfSlot`。効き方 `extraJoker` の `preview` が読む）。
 * @property {Array} jokerState ジョーカーの状態（`joker.js`。札ごとの行。2人目の札も含む。長さは `upgradeBoosts.js` の `jokerCountOf` に等しい。足す・取り除くのは効き方 `extraJoker`・`heroSlot` の外す・2つ目の枠の札の出し入れ `Game.fitExtraHeroJokers`）。
 * @property {() => number} heroSlotCount 使える英雄の枠の数の問い合わせ（`Game.heroSlotCount`。効き方 `heroSlot` の `preview` が読む）。
 * @property {() => void} clearExtraHeroes 1つ目の枠のほかの英雄を外し、2人目の札を取り除く（`Game.clearExtraHeroes`。効き方 `heroSlot` の外すだけが呼ぶ）。
 * @property {{ intent: Object|null, columnFires: number[] }} enemy 敵（予告 `intent` と、列に残る火 `columnFires` だけ触る。火を触るのは効き方 `columnSlot` の外す）。
 * @property {number} battleActionBonus この戦闘の間の行動の足し分。
 * @property {boolean} endureUsed 城が一度だけ倒れないを使ったか（状態は `Game` が持つ）。
 * @property {() => Object<string, import('./upgradeBoosts.js').EliteStatus>} eliteStatus ゲージごとの精鋭の確率・能力・ポイントの問い合わせ（状態は変えない）。
 * @property {() => import('./upgradeBoosts.js').UpgradeTotals} upgradeTotals 道中と ACT バフを合わせた値の問い合わせ（状態は変えない）。
 */

/**
 * 札の +◯ の足し分（`cardBoosts` の答え。使わない項目は省く）。
 * @typedef {Object} CardBoosts
 * @property {Object<string, number>} [suits] スート → 量。
 * @property {Object<number, number>} [ranks] 数字 → 量。
 * @property {number} [all] 全部の札の量。
 */

/**
 * 効き方の種類1つぶんの行。
 * @typedef {Object} UpgradeEffect
 * @property {(spec: Object, taken: UpgradeTaken, totals: import('./upgradeBoosts.js').UpgradeTotals) => boolean} canOffer 3択に出せるか（`totals` は道中と ACT バフを合わせた値）。
 * @property {(spec: Object, taken: UpgradeTaken) => boolean} isCapped 上限に着いたか。
 * @property {(spec: Object, random: () => number, taken: UpgradeTaken, totals: import('./upgradeBoosts.js').UpgradeTotals) => number} roll 3択が出たときに決める値（乱数の呼び出しは行ごとに決まっている）。
 * @property {(spec: Object, taken: UpgradeTaken, totals: import('./upgradeBoosts.js').UpgradeTotals) => number} fixedValue DEBUG の「取る」ボタンの値（乱数なし）。
 * @property {(game: UpgradeTarget, spec: Object, value: number) => void} take 取ったときにすぐ効くこと。
 * @property {(game: UpgradeTarget, spec: Object, taken: UpgradeTaken) => void} untake DEBUG で外すときに戻すこと。
 * @property {(spec: Object, taken: UpgradeTaken) => number} castleMaxHpBonus 城の最大 HP に足している量。
 * @property {(spec: Object, taken: UpgradeTaken) => Object<string, number>} turnGains ターンの頭にゲージへ足す量（ゲージ → 量）。
 * @property {(spec: Object, taken: UpgradeTaken) => CardBoosts} cardBoosts 札の +◯ に足す量（スート・数字・全部の札ごと）。
 * @property {(spec: Object, taken: UpgradeTaken) => number} castleShield 城のシールドの量。
 * @property {(spec: Object, taken: UpgradeTaken) => number} victoryHeal 勝利後の城の回復の量（頭打ちする前）。
 * @property {(spec: Object, taken: UpgradeTaken) => number} steadyActions 毎ターンの基本の行動回数に足す数。
 * @property {(spec: Object, taken: UpgradeTaken) => number} endurePercent 城が一度だけ倒れないで残る HP の、最大 HP に対する百分率（0 は効き目なし）。
 * @property {(game: UpgradeTarget, spec: Object, taken: UpgradeTaken) => boolean|null} oneShotUsed 使い切りの効き目を使ったか（使い切りの効き目を持たない種類は null）。
 * @property {(spec: Object, taken: UpgradeTaken) => number} comboSteps 束の補正の段。
 * @property {(spec: Object, taken: UpgradeTaken) => number} allSuitsExtra 4スートそろいの足し分。
 * @property {(spec: Object, taken: UpgradeTaken) => ChanceActions} actionChance ターンの始まりの行動の発動率と増える数。
 * @property {(spec: Object, taken: UpgradeTaken) => number} handSlots 控えの枠の足し分。
 * @property {(spec: Object, taken: UpgradeTaken) => number} holdDiscount 控えに置くときに減る行動の数。
 * @property {(spec: Object, taken: UpgradeTaken) => number} columnSlots 列の数の足し分。
 * @property {(spec: Object, taken: UpgradeTaken) => number} heroSlots 英雄の枠の数の足し分。
 * @property {(spec: Object, taken: UpgradeTaken) => number} jokerCards ジョーカーの札の枚数の足し分（1つ目の枠の分）。
 * @property {(spec: Object, taken: UpgradeTaken) => number} jokerReturns 1戦闘に、放ったジョーカーが控えに戻る回数。
 * @property {(spec: Object, taken: UpgradeTaken) => number} releaseAlls 1ターンに総攻撃できる回数。
 * @property {(spec: Object, taken: UpgradeTaken) => number} ailmentGuards 1戦闘に敵の妨害を防ぐ回数。
 * @property {(game: UpgradeTarget, spec: Object, taken: UpgradeTaken) => number|null} usesLeft この戦闘で残っている回数（回数を持たない種類は null）。
 * @property {(spec: Object, taken: UpgradeTaken) => Object<string, number>} eliteChance 精鋭になる確率の百分率（ゲージ → 百分率）。
 * @property {(spec: Object, taken: UpgradeTaken) => Object<string, number>} elitePower 精鋭の能力の足し分（ゲージ → 量）。
 * @property {(game: UpgradeTarget, spec: Object, taken: UpgradeTaken) => UpgradeStatus} status 「強化」タブの行に出すか・値。
 * @property {(game: UpgradeTarget, spec: Object, taken: UpgradeTaken, value: number) => UpgradePreview} preview 取る前と後の値（状態は変えない）。
 */

/**
 * 効き方の既定の口（各行に広げる。行は自分に要る口だけ上書きする）。何もしない・0・いつも出せる。`status` は効いた量の合計を出す。
 * @type {Readonly<Partial<UpgradeEffect>>}
 */
export const EFFECT_DEFAULTS = Object.freeze({
  canOffer: () => true,
  isCapped: () => false,
  take: () => {},
  untake: () => {},
  castleMaxHpBonus: () => 0,
  turnGains: () => ({}),
  cardBoosts: () => ({}),
  castleShield: () => 0,
  victoryHeal: () => 0,
  steadyActions: () => 0,
  endurePercent: () => 0,
  oneShotUsed: () => null,
  comboSteps: () => 0,
  allSuitsExtra: () => 0,
  actionChance: () => ({ percent: 0, actions: 0 }),
  handSlots: () => 0,
  holdDiscount: () => 0,
  columnSlots: () => 0,
  heroSlots: () => 0,
  jokerCards: () => 0,
  jokerReturns: () => 0,
  releaseAlls: () => 0,
  ailmentGuards: () => 0,
  usesLeft: () => null,
  eliteChance: () => ({}),
  elitePower: () => ({}),
  status: (game, spec, taken) => ({ shown: true, value: taken.amount, limit: 0 }),
});

/**
 * 効き方の種類 → 行。
 * @type {Readonly<Object<string, Readonly<UpgradeEffect>>>}
 */
export const UPGRADE_EFFECTS = Object.freeze({
  castleMaxHp: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec, random) => rollAmount(spec.range, random),
    fixedValue: (spec) => spec.range.min,
    take: (game, spec, value) => {
      game.castle.maxHp += value;
      game.castle.hp += value;
    },
    untake: (game, spec, taken) => {
      game.castle.maxHp -= taken.amount;
      const fitted = fitCastle(game.castle);
      game.castle.hp = fitted.hp;
      game.castle.lostMaxHp = fitted.lostMaxHp;
    },
    castleMaxHpBonus: (spec, taken) => taken.amount,
    preview: (game, spec, taken, value) => ({
      before: game.castle.maxHp,
      after: game.castle.maxHp + value,
    }),
  }),
  autoTroop: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    turnGains: (spec, taken) => ({ [spec.gauge]: taken.amount }),
    preview: (game, spec, taken, value) => {
      const before = game.upgradeTotals().turnGains[spec.gauge] ?? 0;
      return { before, after: before + value };
    },
  }),
  cardSuit: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    cardBoosts: (spec, taken) => ({ suits: { [spec.suit]: taken.amount } }),
    preview: (game, spec, taken, value) => {
      const cards = game.upgradeTotals().cards;
      const before = (cards.suits[spec.suit] ?? 0) + cards.all;
      return { before, after: before + value };
    },
  }),
  cardRank: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    cardBoosts: (spec, taken) => ({ ranks: { [spec.rank]: taken.amount } }),
    preview: (game, spec, taken, value) => {
      const before = game.upgradeTotals().cards.ranks[spec.rank] ?? 0;
      return { before, after: before + value };
    },
  }),
  /** 全部の札の +◯（スート・数字によらず、ジョーカーを除くすべての札）。前後は合わせた全部の札の量。 */
  cardAll: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    cardBoosts: (spec, taken) => ({ all: taken.amount }),
    preview: (game, spec, taken, value) => {
      const before = game.upgradeTotals().cards.all;
      return { before, after: before + value };
    },
  }),
  /** 城のシールド（攻防1回ごとに城の手前で受け止める量。英雄の結界と合わせる）。前後は合わせたシールドの量。 */
  castleShield: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    castleShield: (spec, taken) => taken.amount,
    preview: (game, spec, taken, value) => {
      const before = game.upgradeTotals().castleShield;
      return { before, after: before + value };
    },
  }),
  /** 勝利後の回復（敵を倒した後、3択を引く前に城の HP を戻す量）。前後は合わせた回復の量。 */
  victoryHeal: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    victoryHeal: (spec, taken) => taken.amount,
    preview: (game, spec, taken, value) => {
      const before = game.upgradeTotals().victoryHeal;
      return { before, after: before + value };
    },
  }),
  /** 常時の行動（毎ターンの基本の行動回数に足す。取ると次のターンの頭から効き、外すと次のターンの頭から戻る）。前後は合わせた基本の行動回数。 */
  steadyActions: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    steadyActions: (spec, taken) => taken.amount,
    preview: (game, spec, taken, value) => {
      const before = game.config.baseActions + game.upgradeTotals().steadyActions;
      return { before, after: before + value };
    },
  }),
  /** 城が一度だけ倒れない（残る HP の百分率）。外すと使ったか（`game.endureUsed`。状態は `Game` が持つ）も偽に戻る。前後は形だけ。 */
  castleEndure: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    untake: (game) => {
      game.endureUsed = false;
    },
    endurePercent: (spec, taken) => taken.amount,
    oneShotUsed: (game) => game.endureUsed,
    preview: (game, spec, taken, value) => ({ before: 0, after: value }),
  }),
  /** 4スートそろいの強化。`preview`・`status` は自分の行の取った記録だけから求める（この効き方の行は道中の1行だけ。ACT バフには作らない前提）。 */
  allSuitsBoost: Object.freeze({
    ...EFFECT_DEFAULTS,
    canOffer: (spec, taken) => taken.count < spec.maxCount,
    isCapped: (spec, taken) => taken.count >= spec.maxCount,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    allSuitsExtra: (spec, taken) => taken.amount,
    preview: (game, spec, taken, value) => {
      const before = game.config.allSuitsBonus + taken.amount;
      return { before, after: before + value, left: spec.maxCount - taken.count - 1 };
    },
    status: (game, spec, taken) => ({ shown: true, value: game.config.allSuitsBonus + taken.amount, limit: 0 }),
  }),
  /** コンボ（束の補正）の強化。`preview` は合わせた段（`upgradeTotals().comboSteps`）、`status` は自分の行の取った記録から求める。束の補正の式のため `release.js` を import する（ルール層どうし）。 */
  comboBoost: Object.freeze({
    ...EFFECT_DEFAULTS,
    canOffer: (spec, taken) => taken.count < spec.maxCount,
    isCapped: (spec, taken) => taken.count >= spec.maxCount,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    comboSteps: (spec, taken) => taken.amount,
    preview: (game, spec, taken, value) => {
      const cards = spec.previewCards;
      const bonusAt = (steps) => bundleBonus(cards, scaledReleaseBonus(game.config.releaseBonus, steps));
      const steps = game.upgradeTotals().comboSteps;
      return {
        before: bonusAt(steps),
        after: bonusAt(steps + value),
        cards,
        left: spec.maxCount - taken.count - 1,
      };
    },
    status: (game, spec, taken) => {
      const bonus = scaledReleaseBonus(game.config.releaseBonus, taken.amount);
      return { shown: true, value: bonus.perCard, limit: bonus.max };
    },
  }),
  /**
   * アクションポイント（ターンの始まりに発動率で行動が増える）。取った記録の `amount` が自分の行の発動率の百分率で、道中と ACT バフの行を合わせた率は合計（頭打ちは `actionChanceOf`）。
   * 出せるのは自分の行の上限と合わせた上限の手前。3択の値は `min(抽選（決まった値）, 自分の上限 − 自分の量, 合わせた上限 − 合わせた率)`。前後は合わせた率。
   */
  actionChance: Object.freeze({
    ...EFFECT_DEFAULTS,
    canOffer: (spec, taken, totals) => taken.amount < spec.maxPercent && totals.actionPercent < totals.actionMaxPercent,
    isCapped: (spec, taken) => taken.amount >= spec.maxPercent,
    roll: (spec, random, taken, totals) =>
      Math.min(rollAmount(spec.range, random), spec.maxPercent - taken.amount, totals.actionMaxPercent - totals.actionPercent),
    fixedValue: (spec, taken, totals) =>
      Math.min(spec.range.min, spec.maxPercent - taken.amount, totals.actionMaxPercent - totals.actionPercent),
    actionChance: (spec, taken) => ({ percent: taken.amount, actions: spec.actions }),
    preview: (game, spec, taken, value) => {
      const before = game.upgradeTotals().actionPercent;
      return { before, after: before + value, actions: spec.actions };
    },
  }),
  /**
   * 精鋭の確率（放った兵が精鋭になる確率。ゲージごと）。取った記録の `amount` が自分の行の確率の百分率で、道中と ACT バフの行を合わせた確率は合計（頭打ちは `eliteStatusOf`）。
   * 出せるのは自分の行の上限と合わせた上限の手前。3択の値は `min(抽選（決まった値）, 自分の上限 − 自分の量, 合わせた上限 − 合わせた確率)`。前後は合わせた確率（`upgradeTotals().elitePercent`）。
   * `status` は自分の行の取った記録と、ゲームの合計（`eliteStatus()`）を読む。
   */
  eliteChance: Object.freeze({
    ...EFFECT_DEFAULTS,
    canOffer: (spec, taken, totals) =>
      taken.amount < spec.maxPercent && totals.elitePercent[spec.gauge] < totals.eliteMaxPercent,
    isCapped: (spec, taken) => taken.amount >= spec.maxPercent,
    roll: (spec, random, taken, totals) =>
      Math.min(rollAmount(spec.range, random), spec.maxPercent - taken.amount, totals.eliteMaxPercent - totals.elitePercent[spec.gauge]),
    fixedValue: (spec, taken, totals) =>
      Math.min(spec.range.min, spec.maxPercent - taken.amount, totals.eliteMaxPercent - totals.elitePercent[spec.gauge]),
    eliteChance: (spec, taken) => ({ [spec.gauge]: taken.amount }),
    preview: (game, spec, taken, value) => {
      const before = game.upgradeTotals().elitePercent[spec.gauge];
      return { before, after: before + value };
    },
    status: (game, spec, taken) => ({
      shown: true,
      value: taken.amount,
      limit: game.eliteStatus()[spec.gauge].power,
    }),
  }),
  /**
   * 精鋭の能力（精鋭1体のポイントに足す量。ゲージごと。上限なし）。乱数は呼ばない。DEBUG の「取る」は確率を取らなくても取れる。
   * 出せるのは、そのゲージの合わせた確率（道中と ACT バフ）が 0 より大きいとき。道中の行は加えて `requires`（道中の確率を1回以上）の条件で出し方が決まる。
   * `preview` はゲームの合計（`eliteStatus()`）から精鋭1体のポイントの前後を求める。
   * 「強化」タブの行は確率の行に能力を並べるので、この行は出さない。
   */
  elitePower: Object.freeze({
    ...EFFECT_DEFAULTS,
    canOffer: (spec, taken, totals) => totals.elitePercent[spec.gauge] > 0,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    elitePower: (spec, taken) => ({ [spec.gauge]: taken.amount }),
    preview: (game, spec, taken, value) => {
      const before = game.eliteStatus()[spec.gauge].points;
      return { before, after: before + value };
    },
    status: () => ({ shown: false, value: 0, limit: 0 }),
  }),
  /** 次の戦闘の間の行動（敵を倒すまで毎ターン行動が増える。重ねて取っても足し分は増えない）。 */
  battleActions: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    take: (game, spec, value) => {
      game.battleActionBonus = Math.max(game.battleActionBonus, value);
    },
    untake: (game) => {
      game.battleActionBonus = 0;
    },
    preview: (game, spec, taken, value) => ({
      before: game.battleActionBonus,
      after: Math.max(game.battleActionBonus, value),
    }),
    status: (game) => ({ shown: game.battleActionBonus > 0, value: game.battleActionBonus, limit: 0 }),
  }),
  /** 控えの枠の強化（取るとその場で枠が増える。外すと元の枠の数に戻り、外した枠の札は捨て札の後ろへ移る）。 */
  handSlot: Object.freeze({
    ...EFFECT_DEFAULTS,
    canOffer: (spec, taken) => taken.count < spec.maxCount,
    isCapped: (spec, taken) => taken.count >= spec.maxCount,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    take: (game, spec, value) => {
      game.hand = growHand(game.hand, value);
    },
    untake: (game, spec, taken) => {
      const shrunk = shrinkHand(game.hand, game.hand.length - taken.amount);
      game.hand = shrunk.hand;
      game.discard.push(...shrunk.removed);
    },
    handSlots: (spec, taken) => taken.amount,
    preview: (game, spec, taken, value) => ({
      before: game.hand.length,
      after: game.hand.length + value,
    }),
    status: (game) => ({ shown: true, value: game.hand.length, limit: 0 }),
  }),
  /**
   * 列の数の強化（取るとその場で右端に空の列が増え、外すと右端から元の数に戻り、外した列の札は捨て札の後ろへ移る。
   * 外した列にあったジョーカーの数字だけ未定に、外した列を指す印は `markWithinColumns` で収め、外した列の火は `columnFiresWithin` で除く）。`status` は書かない（★の行は「強化」タブで `amount` を出す）。
   */
  columnSlot: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    take: (game, spec, value) => {
      game.columns = growColumns(game.columns, value);
    },
    untake: (game, spec, taken) => {
      const shrunk = shrinkColumns(game.columns, game.columns.length - taken.amount);
      game.columns = shrunk.columns;
      game.discard.push(...shrunk.removed);
      game.jokerState = jokerAfterLeaving(game.jokerState, shrunk.removed);
      game.enemy.intent = markWithinColumns(game.enemy.intent, game.columns.length);
      game.enemy.columnFires = columnFiresWithin(game.enemy.columnFires, game.columns.length);
    },
    columnSlots: (spec, taken) => taken.amount,
    preview: (game, spec, taken, value) => ({
      before: game.columns.length,
      after: game.columns.length + value,
    }),
  }),
  /**
   * ジョーカーを足す強化（取るとその場で、ゲームの乱数 `game.random` で決まる山札のどれか（一番上以外）に1つ目の枠の英雄のジョーカーの札が入る。
   * 外すと足した札を、山札・捨て札・列・控えのどこにあっても取り除く）。ジョーカーの枚数の合計は `jokerCards` を `upgradeBoosts.js` の `jokerCountsOf`・`jokerCountOf` が足す。
   * 札の枚数は1つ目の枠の札だけを `jokerPlacesOf(game, LEAD_HERO_SLOT)` で数える（`game.jokerState.length` は2人目の札を含むので使わない）。
   * 外す札は1つ目の枠の札の後ろの `taken.amount` 件（1つ目の枠の札は `index` が 0 から続くので、`index` の大きい札＝この効き方が足した札。2人目の札は取り違えない）。
   * 強化の表ではこの行を「列」の行より後ろに置く（「すべて外す」は表の順に外すので、先に列を戻して5本目の札を捨て札へ移してから、足した札を取り除くため）。
   * 前後は1つ目の枠の札の枚数。英雄の名前は足す札の枠 `LEAD_HERO_SLOT` の英雄を `heroOfSlot` で引く（文字の側で足し算しない）。`status` は書かない（★の行は「強化」タブで `amount` を出す）。
   */
  extraJoker: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    take: (game, spec, value) => {
      const lead = jokerPlacesOf(game, LEAD_HERO_SLOT).length;
      const cards = Array.from({ length: value }, (_, k) => jokerCardOf(game.config, LEAD_HERO_SLOT, lead + k));
      game.jokerState = addJokerCards(game.decks, game.jokerState, cards, game.random);
    },
    untake: (game, spec, taken) => {
      if (taken.amount < 1) return;
      const lead = jokerPlacesOf(game, LEAD_HERO_SLOT).length;
      const ids = Array.from({ length: taken.amount }, (_, k) => jokerCardOf(game.config, LEAD_HERO_SLOT, lead - 1 - k).id);
      game.jokerState = removeJokerCards(game, game.jokerState, ids, game.config);
    },
    jokerCards: (spec, taken) => taken.amount,
    preview: (game, spec, taken, value) => {
      const lead = jokerPlacesOf(game, LEAD_HERO_SLOT).length;
      return {
        before: lead,
        after: lead + value,
        heroName: heroSpecOf(game.config, game.heroOfSlot(LEAD_HERO_SLOT).id).name,
      };
    },
  }),
  /**
   * 英雄の枠を足す強化（英雄を2種類同時に選べる）。取るとすぐ枠の数（`heroSlotCountOf`）は増えるが、替えてよいのは始まりの場面の間だけなので、使えるのは次のステージから。
   * 外すと2つ目の枠と2人目の札がなくなる（`Game.clearExtraHeroes`）。前後は使える枠の数。`status` は書かない（★の行は「強化」タブで `amount` を出す）。
   */
  heroSlot: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    heroSlots: (spec, taken) => taken.amount,
    untake: (game) => game.clearExtraHeroes(),
    preview: (game, spec, taken, value) => ({
      before: game.heroSlotCount(),
      after: game.heroSlotCount() + value,
    }),
  }),
  /**
   * 控えに置くが無料（山札の札を控えに置く操作の行動が、取った量だけ減る。減らした後の数は `upgradeBoosts.js` の `holdActionsOf`）。
   * 取った記録から求めるので、`take`・`untake` は既定のまま（取る・外すとその場で変わる）。前後は形だけ。
   */
  freeHold: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    holdDiscount: (spec, taken) => taken.amount,
    preview: (game, spec, taken, value) => ({ before: 0, after: value }),
  }),
  /**
   * ジョーカーがすぐ戻る（1戦闘に取った量の回数まで、放ったジョーカーが攻防の後に控えへ戻る。決まりは `jokerReturn.js`、回数の合計は `upgradeBoosts.js` の `jokerReturnLimitOf`）。
   * 外すと、待っている札を捨て札へ移し（`dropWaiting`）、`game.waitingJoker` を `null`、使った回数 `game.jokerReturnsUsed` を 0 に戻す。前後は形だけ。
   * 強化の表ではこの行を「ジョーカーを足す」の行より前に置く（「すべて外す」で待っている札を先に捨て札へ移してから、足した札を取り除くため）。
   */
  jokerReturn: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    untake: (game) => {
      dropWaiting(game.waitingJoker, game.discard);
      game.waitingJoker = null;
      game.jokerReturnsUsed = 0;
    },
    jokerReturns: (spec, taken) => taken.amount,
    usesLeft: (game, spec, taken) => returnsLeftOf(taken.amount, game.jokerReturnsUsed),
    preview: (game, spec, taken, value) => ({ before: 0, after: value }),
  }),
  /**
   * 総攻撃（1ターンに取った量の回数まで、放てる列を全部一度に放てる。放つ列の決まりは `releaseAll.js`、回数の合計は `upgradeBoosts.js` の `releaseAllLimitOf`）。
   * 外すと、このターンに使った回数 `game.releaseAllUsed` を 0 に戻す。`usesLeft` は「この戦闘で残っている回数」の口なので使わない。前後は形だけ。
   */
  releaseAll: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    untake: (game) => {
      game.releaseAllUsed = 0;
    },
    releaseAlls: (spec, taken) => taken.amount,
    preview: (game, spec, taken, value) => ({ before: 0, after: value }),
  }),
  /**
   * 状態異常防御（1戦闘に取った量の回数まで、敵の妨害を自動で防ぐ。決まりは `ailmentGuard.js`、回数の合計は `upgradeBoosts.js` の `ailmentGuardLimitOf`）。
   * 取った記録から求めるので、取るとすぐ効く。外すと、使った回数 `game.ailmentGuardsUsed` を 0 に戻す。前後は形だけ。
   */
  ailmentGuard: Object.freeze({
    ...EFFECT_DEFAULTS,
    roll: (spec) => spec.amount,
    fixedValue: (spec) => spec.amount,
    untake: (game) => {
      game.ailmentGuardsUsed = 0;
    },
    ailmentGuards: (spec, taken) => taken.amount,
    usesLeft: (game, spec, taken) => ailmentGuardsLeftOf(taken.amount, game.ailmentGuardsUsed),
    preview: (game, spec, taken, value) => ({ before: 0, after: value }),
  }),
});

/**
 * 強化の設定から効き方の行を引く。
 * @param {{ effect: string }} spec 強化の設定
 * @returns {Readonly<UpgradeEffect>} 効き方の行
 * @throws {Error} 表にない効き方の種類のとき
 */
export function effectOf(spec) {
  const effect = Object.hasOwn(UPGRADE_EFFECTS, spec.effect) ? UPGRADE_EFFECTS[spec.effect] : undefined;
  if (effect === undefined) throw new Error(`unknown upgrade effect: ${spec.effect}`);
  return effect;
}
