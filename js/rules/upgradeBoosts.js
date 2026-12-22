/**
 * 責務: 取った強化（と、ジョーカーの枚数では枠に英雄がいるか）から、札の +◯・放つ計算の足し分・ターンの始まりの行動の足し分（発動の抽選を含む）・控えの枠の数・控えに置く行動の数・列の数・英雄の枠の数・ジョーカーの枚数（枠ごと）・1戦闘にジョーカーが控えに戻る回数・1ターンに総攻撃できる回数・1戦闘に敵の妨害を防ぐ回数・精鋭の確率と能力（放つ束だけの英雄の効き目もここで合わせる）・城の結界（英雄の結界と城のシールドを合わせた量）・勝利後の回復の量・常時の行動の足し分・城が一度だけ倒れないの百分率・合わせた値（`upgradeTotalsOf`）を求める（ルール層）。
 * 種類ごとの分岐は効き方の表に任せ、ここは表の口を引いて足し、頭打ちするだけ（枠ごとのジョーカーの枚数では、英雄のいる枠に設定の初めの枚数を足す）。乱数は渡されたものだけを使う。
 */

import { isJoker, LEAD_HERO_SLOT, HERO_SLOT_COUNT } from './card.js';
import { effectOf } from './upgradeEffects.js';
import { upgradeIds, upgradeSpecOf, upgradeTakenOf, turnGainsOf } from './upgrades.js';

/** 控えに置く操作が、強化の減りがないときに使う行動の数（1回の操作の行動）。 */
const HOLD_ACTIONS = 1;

/**
 * 札の +◯ の合計（全種類の `cardBoosts` の合計）。
 * @typedef {Object} CardBoostTotals
 * @property {Object<string, number>} suits スート → 量。
 * @property {Object<number, number>} ranks 数字 → 量。
 * @property {number} all 全部の札の量。
 */

/**
 * 札の +◯ の足し分の合計（全種類の `cardBoosts` の合計。道中と ACT バフを合わせる）。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {CardBoostTotals} スートごと・数字ごと・全部の札の量
 */
export function cardBoostTotalsOf(config, state) {
  /** @type {CardBoostTotals} */
  const totals = { suits: {}, ranks: {}, all: 0 };
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    const boosts = effectOf(spec).cardBoosts(spec, upgradeTakenOf(state, id));
    for (const [suit, amount] of Object.entries(boosts.suits ?? {})) totals.suits[suit] = (totals.suits[suit] ?? 0) + amount;
    for (const [rank, amount] of Object.entries(boosts.ranks ?? {})) totals.ranks[rank] = (totals.ranks[rank] ?? 0) + amount;
    totals.all += boosts.all ?? 0;
  }
  return totals;
}

/**
 * 札の +◯（`cardBoostTotalsOf` の合計から「そのスートの量 + その数字の量 + 全部の札の量」）。札そのものは書き換えない。
 * 並べるための数字（置けるか）と束の補正の枚数の数え方は変えない。
 * ジョーカーには +◯ が乗らない（0 を返す）。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {{ suit: string|null, rank: number|null }} card 札
 * @returns {number} 札の +◯
 */
function cardBonusOf(config, state, card) {
  if (isJoker(card)) return 0;
  const totals = cardBoostTotalsOf(config, state);
  return (totals.suits[card.suit] ?? 0) + (totals.ranks[card.rank] ?? 0) + totals.all;
}

/**
 * 束の補正の段（全種類の `comboSteps` の合計）。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {number} 段
 */
export function comboStepsOf(config, state) {
  let total = 0;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    total += effectOf(spec).comboSteps(spec, upgradeTakenOf(state, id));
  }
  return total;
}

/**
 * 4スートそろいの足し分（全種類の `allSuitsExtra` の合計）。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {number} 足し分
 */
export function allSuitsExtraOf(config, state) {
  let total = 0;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    total += effectOf(spec).allSuitsExtra(spec, upgradeTakenOf(state, id));
  }
  return total;
}

/**
 * 放つ計算に渡す足し分（強化と、放つ束だけに効く英雄の札1枚ごとの足し分）を作る。
 * `enhance` を渡すのは `Game.releaseColumn` だけ（待っている間の札の数字・列の印には英雄の足し分を入れない）。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {import('./heroes.js').HeroEnhance|null} [enhance] 放つ束の札ごとの兵を増やす英雄の効き目（省くと足し分なし）
 * @returns {import('./release.js').ReleaseBoost} 足し分（`cardBonus` は `cardBonusOf` を呼ぶ関数。`heroCardBonus` は `enhance.amount`、なければ 0）
 */
export function releaseBoostOf(config, state, enhance = null) {
  return {
    cardBonus: (card) => cardBonusOf(config, state, card),
    comboSteps: comboStepsOf(config, state),
    allSuitsExtra: allSuitsExtraOf(config, state),
    heroCardBonus: enhance?.amount ?? 0,
  };
}

/**
 * ターンの始まりの行動の発動率（全種類の `actionChance` の合計。道中と ACT バフを合わせる）。
 * 率は合計を `config.actionChanceTotalMaxPercent` で頭打ちにする。増える行動の数は、率が 0 より大きい行の大きい方（足さない）。
 * 上限の印 `capped` は★の無い行（道中の強化）だけで決める（道中の率が 0 より大きく、道中の率のある行がすべて上限）。
 * @param {{ upgrades: Object, actionChanceTotalMaxPercent: number }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {{ percent: number, actions: number, capped: boolean }} 発動率の百分率（頭打ち後）・増える行動の数（大きい方）・道中の行が上限に着いているか
 */
export function actionChanceOf(config, state) {
  let percent = 0;
  let roadPercent = 0;
  let actions = 0;
  let capped = true;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    const effect = effectOf(spec);
    const taken = upgradeTakenOf(state, id);
    const chance = effect.actionChance(spec, taken);
    if (chance.percent > 0) {
      percent += chance.percent;
      actions = Math.max(actions, chance.actions);
      if (spec.star === null) {
        roadPercent += chance.percent;
        if (!effect.isCapped(spec, taken)) capped = false;
      }
    }
  }
  return {
    percent: Math.min(percent, config.actionChanceTotalMaxPercent),
    actions,
    capped: roadPercent > 0 && capped,
  };
}

/**
 * ターンの始まりに足す行動を求める（「この戦闘の間」の足し分と、発動の抽選）。
 * 発動率が 0 より大きいときだけ乱数を1回呼び、率 0 では呼ばない。
 * @param {{ upgrades: Object, actionChanceTotalMaxPercent: number }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {number} battleActionBonus この戦闘の間の行動の足し分
 * @param {() => number} random 乱数の関数（`[0, 1)`）
 * @returns {{ battleActions: number, chanceActions: number, steadyActions: number }} この戦闘の間の足し分・発動で増えた行動の数・常時の行動の足し分（`steadyActionsOf`）
 */
export function turnUpgradeActions(config, state, battleActionBonus, random) {
  const { percent, actions } = actionChanceOf(config, state);
  let chanceActions = 0;
  if (percent > 0 && random() < percent / 100) chanceActions = actions;
  return { battleActions: battleActionBonus, chanceActions, steadyActions: steadyActionsOf(config, state) };
}

/**
 * 毎ターンの基本の行動回数に足す数（全種類の `steadyActions` の合計）。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {number} 足し分
 */
export function steadyActionsOf(config, state) {
  let total = 0;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    total += effectOf(spec).steadyActions(spec, upgradeTakenOf(state, id));
  }
  return total;
}

/**
 * 城が一度だけ倒れないの、攻防の入力（`battle.js` の `BattleInput.endure`）を作る。攻防の入力を作るのはここだけ。
 * 全種類の `endurePercent` の大きい方（足さない。行が2つ以上になっても重ねない）。使った後・効き目がないときは null。状態は変えない。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {boolean} used 使ったか（`Game.endureUsed`）
 * @returns {{ percent: number }|null} 残る HP の百分率。使った後・百分率が 0 以下なら null
 */
export function castleEndureOf(config, state, used) {
  let percent = 0;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    percent = Math.max(percent, effectOf(spec).endurePercent(spec, upgradeTakenOf(state, id)));
  }
  if (used || percent <= 0) return null;
  return { percent };
}

/**
 * ゲージ1つぶんの精鋭の状態。
 * @typedef {Object} EliteStatus
 * @property {number} percent 精鋭になる確率の百分率（全種類の `eliteChance` のそのゲージの合計。`config.eliteChanceTotalMaxPercent` で頭打ち。英雄の効き目を渡したときはそのゲージだけ上がった後の値）。
 * @property {number} power 精鋭の能力（`config.eliteBasePower` + 全種類の `elitePower` のそのゲージの合計）。
 * @property {number} points 精鋭1体のポイント（兵1人 = 1 ポイントに能力を足した 1 + power）。
 * @property {boolean} capped ★の無い行（道中の強化）だけで決める。道中の確率が 0 より大きく、そのゲージの道中の確率の行がすべて上限に着いているか。
 * @property {boolean} raised 能力が初めの値より大きいか（能力の強化を取っているか）。
 */

/**
 * ゲージごとの精鋭の確率・能力・1体のポイント（全種類の `eliteChance`・`elitePower` の合計）。
 * `rally` を渡すと、同じゲージの確率だけを、頭打ちした値から `(確率 + addPercent) × factor` にして同じ上限で頭打ちする（`power`・`points`・`capped`・`raised` は変えない）。
 * `rally` を渡すのは `Game.releaseColumn` だけ（待っている間の精鋭の確率の表示には英雄の効き目を入れない）。
 * @param {{ gauges: readonly string[], eliteBasePower: number, eliteChanceTotalMaxPercent: number, upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {import('./heroes.js').HeroRally|null} [rally] 放つ束の精鋭の確率を上げる英雄の効き目（省くと上げない）
 * @returns {Object<string, EliteStatus>} ゲージ → 精鋭の状態（`config.gauges` の全キー）
 */
export function eliteStatusOf(config, state, rally = null) {
  const percent = {};
  const roadPercent = {};
  const power = {};
  const capped = {};
  for (const gauge of config.gauges) {
    percent[gauge] = 0;
    roadPercent[gauge] = 0;
    power[gauge] = config.eliteBasePower;
    capped[gauge] = true;
  }
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    const effect = effectOf(spec);
    const taken = upgradeTakenOf(state, id);
    const chances = effect.eliteChance(spec, taken);
    for (const gauge of Object.keys(chances)) {
      if (chances[gauge] > 0) {
        percent[gauge] += chances[gauge];
        if (spec.star === null) {
          roadPercent[gauge] += chances[gauge];
          if (!effect.isCapped(spec, taken)) capped[gauge] = false;
        }
      }
    }
    const powers = effect.elitePower(spec, taken);
    for (const gauge of Object.keys(powers)) power[gauge] += powers[gauge];
  }
  const result = {};
  for (const gauge of config.gauges) {
    let total = Math.min(percent[gauge], config.eliteChanceTotalMaxPercent);
    if (rally !== null && rally.gauge === gauge) {
      total = Math.min((total + rally.addPercent) * rally.factor, config.eliteChanceTotalMaxPercent);
    }
    result[gauge] = {
      percent: total,
      power: power[gauge],
      points: 1 + power[gauge],
      capped: roadPercent[gauge] > 0 && capped[gauge],
      raised: power[gauge] > config.eliteBasePower,
    };
  }
  return result;
}

/**
 * 控えの枠の数（設定の初めの枠の数 + 全種類の `handSlots` の合計）。中断データの控えの長さの確かめが使う。
 * @param {{ handSize: number, upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {number} 控えの枠の数
 */
export function handSizeOf(config, state) {
  let total = config.handSize;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    total += effectOf(spec).handSlots(spec, upgradeTakenOf(state, id));
  }
  return total;
}

/**
 * 控えに置く行動の数（`max(0, HOLD_ACTIONS − 全種類の holdDiscount の合計)`）。控えに置く行動の数を求めるのはここだけ。状態は変えない。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {number} 行動の数（0 以上）
 */
export function holdActionsOf(config, state) {
  let discount = 0;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    discount += effectOf(spec).holdDiscount(spec, upgradeTakenOf(state, id));
  }
  return Math.max(0, HOLD_ACTIONS - discount);
}

/**
 * 列の数（設定の初めの列の数 + 全種類の `columnSlots` の合計）。列の数を求めるのはここだけ。
 * ゲームの列の長さ `game.columns.length` はいつもこの値に等しい（足す・減らすのは効き方 `columnSlot` の `take`・`untake` だけ）。
 * 画面は `game.columns.length` を読み、中断データの確かめはこれと比べる（設定の `columnCount` とだけ比べない）。
 * @param {{ columnCount: number, upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {number} 列の数
 */
export function columnCountOf(config, state) {
  let total = config.columnCount;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    total += effectOf(spec).columnSlots(spec, upgradeTakenOf(state, id));
  }
  return total;
}

/**
 * 使える英雄の枠の数（`min(HERO_SLOT_COUNT, 1 + 全種類の heroSlots の合計)`）。英雄の枠の数を求めるのはここだけ。
 * 取るとすぐ増えるが、2つ目の枠を替えてよいのは始まりの場面が開いている間（`heroRoster.open`）だけなので、遊び手が使えるのは次のステージから。
 * 画面・効き方 `heroSlot` の `preview` は `Game.heroSlotCount()` を読み、中断データの確かめはこれと比べる。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {number} 使える英雄の枠の数（1 以上 `HERO_SLOT_COUNT` 以下）
 */
export function heroSlotCountOf(config, state) {
  let total = 1;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    total += effectOf(spec).heroSlots(spec, upgradeTakenOf(state, id));
  }
  return Math.min(HERO_SLOT_COUNT, total);
}

/**
 * 枠ごとのジョーカーの枚数（長さ `HERO_SLOT_COUNT`。添字＝枠の番号）。枠ごとのジョーカーの枚数を求めるのはここだけ。
 * 1つ目の枠 = 設定の初めの枚数 + 全種類の `jokerCards` の合計。ほかの枠 = その枠に英雄がいれば設定の初めの枚数、いなければ 0。
 * ゲームのジョーカーの状態（`game.jokerState`）の枠ごとの札の数はいつもこの値に等しい（足す・取り除くのは効き方 `extraJoker`・`heroSlot` と 2つ目の枠の札の出し入れ `Game.fitExtraHeroJokers`）。
 * 山札を作るとき（`createDecks`）と中断データの確かめがこれを使う。
 * @param {{ jokerCount: number, upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {ReadonlyArray<object|null>} heroes 枠ごとの英雄（`Game.heroes`。空の枠は `null`）
 * @returns {number[]} 枠ごとのジョーカーの枚数
 */
export function jokerCountsOf(config, state, heroes) {
  let lead = config.jokerCount;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    lead += effectOf(spec).jokerCards(spec, upgradeTakenOf(state, id));
  }
  return Array.from({ length: HERO_SLOT_COUNT }, (_, slot) => {
    if (slot === LEAD_HERO_SLOT) return lead;
    return (heroes[slot] ?? null) === null ? 0 : config.jokerCount;
  });
}

/**
 * ジョーカーの枚数の合計（`jokerCountsOf` の和）。
 * ゲームのジョーカーの状態の長さ `game.jokerState.length` はいつもこの値に等しい（足す・取り除くのは効き方 `extraJoker` の `take`・`untake`、効き方 `heroSlot` の `untake`、2つ目の枠の札の出し入れ `Game.fitExtraHeroJokers`）。
 * @param {{ jokerCount: number, upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {ReadonlyArray<object|null>} heroes 枠ごとの英雄（`Game.heroes`。空の枠は `null`）
 * @returns {number} ジョーカーの枚数の合計
 */
export function jokerCountOf(config, state, heroes) {
  return jokerCountsOf(config, state, heroes).reduce((sum, count) => sum + count, 0);
}

/**
 * 1戦闘に、放ったジョーカーが控えに戻る回数（全種類の `jokerReturns` の合計）。この回数を求めるのはここだけ。状態は変えない。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {number} 回数（0 以上）
 */
export function jokerReturnLimitOf(config, state) {
  let total = 0;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    total += effectOf(spec).jokerReturns(spec, upgradeTakenOf(state, id));
  }
  return total;
}

/**
 * 1ターンに総攻撃できる回数（全種類の `releaseAlls` の合計）。この回数を求めるのはここだけ。状態は変えない。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {number} 回数（0 以上）
 */
export function releaseAllLimitOf(config, state) {
  let total = 0;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    total += effectOf(spec).releaseAlls(spec, upgradeTakenOf(state, id));
  }
  return total;
}

/**
 * 1戦闘に敵の妨害を防ぐ回数（全種類の `ailmentGuards` の合計）。この回数を求めるのはここだけ。状態は変えない。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {number} 回数（0 以上）
 */
export function ailmentGuardLimitOf(config, state) {
  let total = 0;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    total += effectOf(spec).ailmentGuards(spec, upgradeTakenOf(state, id));
  }
  return total;
}

/**
 * 城のシールドの合計（全種類の `castleShield` の合計）。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {number} 合計
 */
function castleShieldTotalOf(config, state) {
  let total = 0;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    total += effectOf(spec).castleShield(spec, upgradeTakenOf(state, id));
  }
  return total;
}

/**
 * 勝利後の回復の合計（全種類の `victoryHeal` の合計。城の HP での頭打ちはしない）。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {number} 合計
 */
function victoryHealTotalOf(config, state) {
  let total = 0;
  for (const id of upgradeIds(config)) {
    const spec = upgradeSpecOf(config, id);
    total += effectOf(spec).victoryHeal(spec, upgradeTakenOf(state, id));
  }
  return total;
}

/**
 * 城の結界（英雄の結界と城のシールドを合わせた1つの結界）。
 * @typedef {Object} CastleBarrier
 * @property {string|null} heroId 結界師がいればその英雄の識別子、いなければ `null`（印の色を決める）。
 * @property {number} amount 結界の量（1 以上）。
 */

/**
 * 城の結界の量を合わせる（英雄の結界の量 + 城のシールドの合計）。城の結界の量を合わせるのはここだけ。
 * 攻防・画面・演出は `Game.castleBarrier()` を読むだけで、攻防の計算（`battle.js`）に2つ目の受け止めは作らない。状態は変えない。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {import('./heroes.js').HeroBarrier|null} heroBarrier 英雄の結界（`heroes.js` の `heroBarrierOf` の答え。なければ `null`）
 * @returns {CastleBarrier|null} 合わせた結界。量が 1 未満なら `null`
 */
export function castleBarrierOf(config, state, heroBarrier) {
  const amount = (heroBarrier?.amount ?? 0) + castleShieldTotalOf(config, state);
  if (amount < 1) return null;
  return { heroId: heroBarrier?.heroId ?? null, amount };
}

/**
 * 勝利後の回復の量（回復の合計を、城の最大 HP を超えない分に頭打ちにする）。状態は変えない（城の HP を足すのは呼ぶ側 `Game.beginUpgradeChoice`）。
 * @param {{ upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @param {{ hp: number, maxHp: number }} castle 城（今の HP と最大 HP）
 * @returns {number} 足す HP（0 以上）
 */
export function victoryHealOf(config, state, castle) {
  return Math.max(0, Math.min(victoryHealTotalOf(config, state), castle.maxHp - castle.hp));
}

/**
 * 道中と ACT バフを合わせた値（効き方の表の `canOffer`・`roll`・`fixedValue` が引数で受け取り、`preview` が `Game.upgradeTotals()` で読む）。
 * @typedef {Object} UpgradeTotals
 * @property {Object<string, number>} elitePercent ゲージ → 頭打ちした精鋭の確率の百分率（`eliteStatusOf` の `percent`）。
 * @property {number} eliteMaxPercent 精鋭の確率の合わせた上限の百分率。
 * @property {number} actionPercent 頭打ちした発動率の百分率（`actionChanceOf` の `percent`）。
 * @property {number} actionMaxPercent 発動率の合わせた上限の百分率。
 * @property {number} comboSteps 束の補正の段の合計。
 * @property {Object<string, number>} turnGains ターンの頭にゲージへ足す量（ゲージ → 量。0 のゲージは入らない）。
 * @property {CardBoostTotals} cards 札の +◯ の合計。
 * @property {number} castleShield 城のシールドの合計。
 * @property {number} victoryHeal 勝利後の回復の合計（頭打ちの前）。
 * @property {number} steadyActions 毎ターンの基本の行動回数に足す数の合計（`steadyActionsOf`）。
 */

/**
 * 道中と ACT バフを合わせた値を求める（状態は変えない）。効き方の表が合わせた上限・量を見るための問い合わせで、合計の持ち主はここ。
 * `upgrades.js` は `upgradeBoosts.js` を import できないので、効き方の口（`canOffer`・`roll`・`fixedValue`）を呼ぶ側がこれで求めて渡す。
 * @param {{ gauges: readonly string[], eliteBasePower: number, eliteChanceTotalMaxPercent: number, actionChanceTotalMaxPercent: number, upgrades: Object }} config ルールの設定
 * @param {import('./upgrades.js').UpgradeState} state 取った強化の状態
 * @returns {UpgradeTotals} 合わせた値
 */
export function upgradeTotalsOf(config, state) {
  const elite = eliteStatusOf(config, state);
  const elitePercent = {};
  for (const gauge of config.gauges) elitePercent[gauge] = elite[gauge].percent;
  return {
    elitePercent,
    eliteMaxPercent: config.eliteChanceTotalMaxPercent,
    actionPercent: actionChanceOf(config, state).percent,
    actionMaxPercent: config.actionChanceTotalMaxPercent,
    comboSteps: comboStepsOf(config, state),
    turnGains: turnGainsOf(config, state),
    cards: cardBoostTotalsOf(config, state),
    castleShield: castleShieldTotalOf(config, state),
    victoryHeal: victoryHealTotalOf(config, state),
    steadyActions: steadyActionsOf(config, state),
  };
}
