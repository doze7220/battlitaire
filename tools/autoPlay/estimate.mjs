/** 責務: 写し1つの「攻防の後の見込み」の点（攻防の分・列に残る分・盤面の分）を求めること。攻防と放つ量の計算は写しの上でルール層を呼ぶ。 */

import { createCard, isJoker } from '../../js/rules/card.js';
import { placeableColumnIndices } from '../../js/rules/columns.js';
import { marksCharm, marksRelease } from '../../js/rules/columnMarks.js';
import { repairCastle } from '../../js/rules/castleHp.js';
import { handInOrder } from '../../js/rules/hand.js';
import { bodyDamageOf } from '../../js/rules/bodyDamage.js';
import { resolveEnemyBattle } from '../../js/rules/enemyBattle.js';
import { enemySpecOf } from '../../js/rules/enemyTypes.js';
import { strikeOrderOf } from '../../js/rules/enemyStrike.js';
import { revengeStockAfter } from '../../js/rules/enemyRevenge.js';
import { meteorPowerAfter } from '../../js/rules/enemyMeteor.js';
import { computePhaseStart } from '../../js/rules/phase.js';
import {
  heavyAction,
  breathAction,
  bigRushAction,
  tackleAction,
  swoopAction,
  volleyAction,
} from '../../js/rules/enemyActions.js';
import { copyView } from './playView.mjs';

/**
 * 同じ計算を繰り返さないための控え。呼ぶ側が `new Map()` で作り、同じターン（同じ予告・城・敵）の同じ重みの中だけで使い、
 * 次のターンには新しく作る。控えがあってもなくても答えは同じ（計算はいつも写した直後の写しで行い、渡された写しの乱数の列を進めない）。
 * @typedef {Map<string, any>} Memo
 */

/**
 * 攻防の見込み。
 * @typedef {Object} BattleOutlook
 * @property {number} score 攻防の分の点
 * @property {number[]} burned 列ごとの燃える見込みの札の枚数
 * @property {number} need 先の大きい攻撃に備える量（なければ 0）
 * @property {string|null} needGauge 備えるゲージ（`need` が 0 なら null）
 */

/** 城が落ちる見込みのときに、足りない量を求めるために城の HP と最大 HP へ足す量（どんな攻撃より大きい数） */
const PADDED_HP = 1e6;

/** 盤面の分で、置けるかを数字だけで調べる札の id（実際の札と重ならない値） */
const PROBE_CARD_ID = -1000;

/**
 * 量が予告に出ない溜めの `variant` → 次の攻撃の行動を作る `enemyActions.js` の関数。
 * 溜めの次に何が来るかは、「敵情報」の説明と経験で人が知っていることで、遊び手の知識として持つ。
 * 載せない溜め: `roar`（次はふつうの爪）・`stun`（隙）・`gaze`（次はふつうの攻撃）・`sing`（次の量は敵につく束で決まる）。
 * `gather`・`rally` と `variant` のない巨人の振りかぶりは、量が予告に出ている。
 * 敵の新しい溜め（量が予告に出ないもの）が増えたら、ここに1行足す。
 * @type {Readonly<Record<string, (behavior: any, random: () => number, unit: number, heads?: number) => import('../../js/rules/combatants.js').EnemyAction>>}
 */
const WINDUP_ACTIONS = Object.freeze({
  charge: heavyAction,
  inhale: breathAction,
  rage: bigRushAction,
  crouch: tackleAction,
  takeoff: swoopAction,
  brace: volleyAction,
});

/**
 * 量が予告に出ない溜めの、次の攻撃の量の目安と備えるゲージ。設定の決まった幅と画面に出ている状態だけから求め、
 * 本物の乱数・`behaviorState` は使わない（次の抽選の結果は分からないまま）。幅・加算・激昂・溜めはルール層がかける。
 * ヒュドラ（`brace`）は、盾を狙う首の分だけを、陣地に剣・盾・修理がそろっているとして `biteTargets()` で読む
 * （首ごとの攻撃はほかのゲージへ回らない。修理を狙う首の分は列のハンマーの重みで数えている）。
 * @param {import('./playView.mjs').PlayView} view 写し（書き換えない）
 * @param {import('./playerValues.mjs').Weights} weights 重み
 * @param {import('../../js/rules/enemyBattle.js').EnemyBattleOutcome} outcome この攻防の結果
 * @returns {{ amount: number, gauge: string }} 目安の量と備えるゲージ
 */
function windupThreatOf(view, weights, outcome) {
  const { variant } = view.enemy.intent;
  const probe = copyView(view);
  probe.random = () => weights.threatRoll;
  probe.enemy = { ...probe.enemy, hp: outcome.enemy.hp, defenseStock: outcome.enemy.defenseStock };
  const { behavior } = enemySpecOf(probe.config, probe.enemy.typeId);
  const action = WINDUP_ACTIONS[variant];
  if (action !== volleyAction) {
    const next = probe.intentOf(action(behavior, probe.random, probe.enemyUnitPoints()));
    return { amount: next.amount, gauge: strikeOrderOf(next, probe.config)[0] };
  }
  // 首が1本なら、次は一斉攻撃ではなく全回復の準備になる
  const heads = probe.enemyHeads().count;
  if (heads <= 1) return { amount: 0, gauge: 'defense' };
  const next = probe.intentOf(volleyAction(behavior, probe.random, probe.enemyUnitPoints(), heads));
  probe.enemy = { ...probe.enemy, intent: next };
  probe.gauges = { ...probe.gauges, attack: 1, defense: 1, heal: 1 };
  probe.heroTroops = [];
  const amount = probe.biteTargets().reduce((sum, bite) => (bite.target === 'defense' ? sum + bite.amount : sum), 0);
  return { amount, gauge: 'defense' };
}

/**
 * 先の大きい攻撃のうち、盾かハンマーで受け止められるものの一番大きい量と、備えるゲージ。この攻防で敵を倒す見込みなら 0。
 * 数えない攻撃（人には見えているが、盾を残しても受け止められない）: デス（`chant` の予告の `upcoming`。デスの攻防は自軍の剣・盾・修理を
 * 0 として計算し、場の兵は寝返るので、盾を育てて放つと敵が増えるだけ。中断の線への近さは攻防の分で見る）、
 * 攻城兵器と穴掘り（盾・修理の受け止めを通らず城へ当たる。剣で先に倒すことを `side` で見る）。
 * @param {import('./playView.mjs').PlayView} view 写し（書き換えない）
 * @param {import('./playerValues.mjs').Weights} weights 重み
 * @param {import('../../js/rules/enemyBattle.js').EnemyBattleOutcome} outcome この攻防の結果
 * @returns {{ need: number, needGauge: string|null }} 備える量と備えるゲージ
 */
function threatOf(view, weights, outcome) {
  const { calc } = outcome;
  let need = 0;
  let needGauge = null;
  if (calc.enemyDefeated) return { need, needGauge };
  const { intent } = view.enemy;
  const announcedGauge = view.config.strikeOrder[0];
  /** 量が今の一番大きい量を超えたら、備える量と備えるゲージを入れ替える。 @param {number} amount 量 @param {string} [gauge] 受け止めるゲージ */
  const consider = (amount, gauge = announcedGauge) => {
    if (amount > need) {
      need = amount;
      needGauge = gauge;
    }
  };
  if (intent.upcoming !== undefined && intent.chant !== true) consider(intent.upcoming.amount);
  if (intent.revenge !== undefined && intent.revenge.turnsLeft >= 1 && intent.revenge.turnsLeft <= weights.revengeWithin) {
    consider(revengeStockAfter(intent.revenge, calc.events));
  }
  if (intent.meteor !== undefined && intent.meteor.power !== null && intent.meteor.turnsLeft >= 1) {
    consider(meteorPowerAfter(intent.meteor.power, calc.events));
  }
  consider(outcome.enemy.legion?.rally ?? 0);
  if (intent.kind === 'windup' && Object.hasOwn(WINDUP_ACTIONS, intent.variant)) {
    const windup = windupThreatOf(view, weights, outcome);
    consider(windup.amount, windup.gauge);
  }
  return { need, needGauge };
}

/**
 * 写しを写し、ひとりでに放つ印があれば放ってから、攻防を計算する（攻防の計算は写しの乱数の列を進めるので、いつも写した直後に行う）。
 * @param {import('./playView.mjs').PlayView} view 写し（書き換えない）
 * @param {number} padding 城の HP と最大 HP に足す量
 * @returns {{ game: import('./playView.mjs').PlayView, outcome: import('../../js/rules/enemyBattle.js').EnemyBattleOutcome }} 攻防の前の写しと結果
 */
function fightOn(view, padding) {
  const game = copyView(view);
  game.castle = { ...game.castle, hp: game.castle.hp + padding, maxHp: game.castle.maxHp + padding };
  const mark = game.columnMark();
  if (mark !== null && marksRelease(mark.kind)) {
    game.actionsLeft = 0;
    game.releaseMarked();
  }
  return { game, outcome: resolveEnemyBattle(game) };
}

/**
 * 今の盤面で攻防を行ったときの見込み。城が落ちる見込みで城を気にする遊び手は、落ちる重さと足りない量だけを引く
 * （与えたダメージは数えない）。`castle` が 0 の遊び手は、落ちなかったときの計算を使う。
 * @param {import('./playView.mjs').PlayView} view 写し（書き換えない）
 * @param {import('./playerValues.mjs').Weights} weights 重み
 * @returns {BattleOutlook} 見込み
 */
function battleOutlookOf(view, weights) {
  let fight = fightOn(view, 0);
  const fell = fight.outcome.calc.outcome === 'lose';
  if (fell) fight = fightOn(view, PADDED_HP);
  const { game, outcome } = fight;
  const { calc } = outcome;
  const before = game.castle.hp;
  const burned = view.columns.map(() => 0);
  for (const burn of calc.burned) burned[burn.columnIndex] += 1;
  const threat = threatOf(view, weights, outcome);
  if (fell && weights.castle > 0) {
    return { score: -(weights.fall + weights.castle * (before - calc.castleHp)), burned, ...threat };
  }
  const low = 1 - Math.min(before, calc.castleHp) / game.castle.maxHp;
  let score = weights.castle * (calc.castleHp - before) * (1 + weights.lowCastle * low);
  score += weights.attack * (view.enemy.hp - calc.enemyHp);
  score += weights.side * ((calc.legion?.hit ?? 0) + (calc.burrow?.hit ?? 0));
  const engine = view.enemy.siege?.engine ?? null;
  if (engine !== null && calc.siege !== null) score += weights.side * (engine.hp - calc.siege.hp);
  if (calc.enemyDefeated) {
    score += weights.kill;
  } else {
    const { intent } = view.enemy;
    if (intent.meteor !== undefined && intent.meteor.power !== null && intent.meteor.turnsLeft >= 1) {
      score += weights.castle * weights.meteorCut * (intent.meteor.power - meteorPowerAfter(intent.meteor.power, calc.events));
    }
    if (intent.chant === true && intent.breakLine !== undefined) {
      score += weights.castle * weights.chantNear * Math.min(1, bodyDamageOf(calc.events) / intent.breakLine);
    }
    score -= weights.castle * weights.nextMinions * calc.minions;
  }
  const start = computePhaseStart(game.gauges, game.config);
  score += weights.action * start.bonusActions + weights.coin * start.gauges[game.config.muscleConversion.gauge];
  score += weights.goods * (calc.bowmen + calc.traps);
  return { score, burned, ...threat };
}

/**
 * 控えのキーのうち、英雄とジョーカーの部分（枠ごとの英雄の出た回数・列にあるジョーカー・控えにあるジョーカー（置いた順））。
 * @param {import('./playView.mjs').PlayView} view 写し
 * @returns {string} キーの部分
 */
function heroKeyOf(view) {
  const heroes = view.heroes.map((hero) => (hero === null ? '-' : `${hero.id}:${hero.appearances}:${hero.changing}`));
  const inColumns = view.columns.flatMap((column) => column.filter(isJoker).map((card) => card.id)).sort((a, b) => a - b);
  const inHand = handInOrder(view.handOrder, view.hand).filter(isJoker).map((card) => card.id);
  return `${heroes.join()}/${inColumns.join()}/${inHand.join()}`;
}

/**
 * 攻防の見込みの控えのキー。同じターンの中で、攻防の見込みを変えうる物を並べる。
 * 攻防の結果を変える状態が段取りの間に変わる仕組みが増えたら、ここに足す（漏れると `memo` の有無で手が変わる）。ジョーカー・英雄の側は `heroKeyOf` に足す。
 * @param {import('./playView.mjs').PlayView} view 写し
 * @returns {string} キー
 */
function battleKeyOf(view) {
  const mark = view.columnMark();
  return JSON.stringify([
    'battle',
    view.config.gauges.map((gauge) => [view.gauges[gauge], view.elites[gauge]]),
    view.heroTroops,
    view.heroGuard,
    view.heroFirstStrike,
    view.heroRiposte,
    view.bowmen,
    view.traps,
    heroKeyOf(view),
    view.enemy.stone,
    view.enemy.embers,
    mark !== null && marksRelease(mark.kind) ? view.columns[mark.column].map((card) => card.id) : null,
    view.enemy.intent.burn === undefined ? null : view.columns.map((column) => column.length),
  ]);
}

/**
 * 今その列だけを放ったら増えるゲージ。写しのゲージを 0・行動を 1 にし、予告の印・石像・残り火を外して放つ。
 * @param {import('./playView.mjs').PlayView} view 写し（書き換えない）
 * @param {number} c 空でない列の番号
 * @param {Memo} memo 控え
 * @returns {Readonly<Record<string, number>>} ゲージごとの増える量（書き換えない）
 */
export function columnGainsOf(view, c, memo) {
  const key = `column|${view.columns[c].map((card) => card.id).join()}|${heroKeyOf(view)}`;
  const cached = memo.get(key);
  if (cached !== undefined) return cached;
  const game = copyView(view);
  game.gauges = Object.fromEntries(game.config.gauges.map((gauge) => [gauge, 0]));
  game.actionsLeft = 1;
  const intent = { ...game.enemy.intent };
  delete intent.mark;
  game.enemy = { ...game.enemy, intent, stone: null, embers: null };
  if (game.release(c) === null) throw new Error(`columnGainsOf: 列 ${c} を放てません`);
  memo.set(key, game.gauges);
  return game.gauges;
}

/**
 * 列に残る分の点。ひとりでに放つ列は数えず、魅了の印の列は剣と盾を敵に渡す損として数える。
 * 先の大きい攻撃があるときは、備えるゲージの列の合計のうち「備える量 × `threatCap`」までを重くする。
 * 盾は合計が備える上限を超えた分を軽くする（どちらも合計に対して求め、列には同じ割合で分ける）。
 * @param {import('./playView.mjs').PlayView} view 写し（書き換えない）
 * @param {import('./playerValues.mjs').Weights} weights 重み
 * @param {BattleOutlook} outlook 攻防の見込み
 * @param {Memo} memo 控え
 * @returns {number} 点
 */
function stockScoreOf(view, weights, outlook, memo) {
  const mark = view.columnMark();
  const stocks = [];
  let total = 0;
  view.columns.forEach((column, c) => {
    if (column.length === 0) return;
    const marked = mark !== null && mark.column === c;
    if (marked && marksRelease(mark.kind)) return;
    const gains = columnGainsOf(view, c, memo);
    if (marked && marksCharm(mark.kind)) {
      total -= weights.castle * weights.charmLoss * (gains.attack + gains.defense);
      return;
    }
    stocks.push({ gains, left: 1 - outlook.burned[c] / column.length });
  });
  const within = outlook.need * weights.threatCap;
  /** 備えるゲージなら、列の合計のうち備える分に足す量を返す。 @param {string} gauge ゲージ @param {number} amount 列の合計 @returns {number} 足す量 */
  const boosted = (gauge, amount) => (outlook.needGauge === gauge ? Math.min(amount, within) * (weights.threatStock - 1) : 0);
  const shield = stocks.reduce((sum, stock) => sum + stock.gains.defense * stock.left, 0);
  const cap = Math.max(weights.shieldCap, outlook.needGauge === 'defense' ? within : 0);
  const shieldValue = Math.min(shield, cap) + Math.max(0, shield - cap) * weights.overShield + boosted('defense', shield);
  const shieldRate = shield > 0 ? shieldValue / shield : 1;
  const heal = stocks.reduce((sum, stock) => sum + stock.gains.heal * stock.left, 0);
  const healRate = heal > 0 ? (heal + boosted('heal', heal)) / heal : 1;
  for (const { gains, left } of stocks) {
    const value = gains.attack * weights.attack
      + gains.defense * shieldRate * weights.shieldStock
      + gains.heal * healRate * weights.healStock
      + gains.muscle * weights.coinStock;
    total += Math.max(value * weights.smallStock, value - weights.action) * left;
  }
  return total * weights.keep;
}

/**
 * 盤面の分の点（次に置ける数字の広さと、控えの札の枚数）。
 * @param {import('./playView.mjs').PlayView} view 写し（書き換えない）
 * @param {import('./playerValues.mjs').Weights} weights 重み
 * @returns {number} 点
 */
function boardScoreOf(view, weights) {
  const columns = view.rankedColumns();
  let open = 0;
  for (let rank = view.config.minRank; rank <= view.config.maxRank; rank += 1) {
    const card = createCard(PROBE_CARD_ID, view.config.suits[0], rank);
    open += Math.min(weights.openCap, placeableColumnIndices(columns, card, view.config).length);
  }
  const held = view.hand.filter((card) => card !== null).length;
  return weights.open * open + weights.hand * held;
}

/**
 * 写し1つの「攻防の後の見込み」の点（攻防の分 + 列に残る分 + 盤面の分）。大きいほど良い。
 * @param {import('./playView.mjs').PlayView} view 写し（書き換えない。乱数の列も進めない）
 * @param {import('./playerValues.mjs').Weights} weights 重み
 * @param {Memo} memo 控え
 * @returns {number} 点
 */
export function estimate(view, weights, memo) {
  const key = battleKeyOf(view);
  let outlook = /** @type {BattleOutlook|undefined} */ (memo.get(key));
  if (outlook === undefined) {
    outlook = battleOutlookOf(view, weights);
    memo.set(key, outlook);
  }
  return outlook.score + stockScoreOf(view, weights, outlook, memo) + boardScoreOf(view, weights);
}
