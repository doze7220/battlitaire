/**
 * 責務: デバッグのゲームが使うルールの値の写しを作り、その値の問い合わせと、変える・元に戻す操作（すぐ効く値は城・今の敵に効かせる）を持つ。
 * 段取り中で、写しを使うゲームだけに効く（ルール層）。
 */

import { routeFittedTo } from './actMap.js';
import { RULES } from './config.js';
import { RULE_ITEMS, ruleItemById } from './debugRuleItems.js';
import { fitPartsToMax } from './enemyParts.js';
import { fitCastle } from './castleHp.js';
import { refreshIntent } from './enemyIntent.js';
import { behaviorSpecError } from './enemyBehaviors.js';
import { enemySpecOf } from './enemyTypes.js';
import { castleMaxHpBonus } from './upgrades.js';
import { grownMaxHp } from './stageBonus.js';
import { unitPointsOf } from './unitPoints.js';
import { isStudyMax } from './enemyStudy.js';
import { isLearnedPer } from './enemyLearned.js';

/**
 * プレーンなオブジェクトと配列だけを再帰で深く写す（凍結は引き継がない）。
 * @param {any} value 写す値
 * @returns {any} 写し
 */
function copyPlain(value) {
  if (Array.isArray(value)) return value.map(copyPlain);
  if (value !== null && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value)) out[key] = copyPlain(value[key]);
    return out;
  }
  return value;
}

/**
 * `RULES` と同じ形の、凍結していない写しを作る。
 * 写しの値は、このファイルの操作でだけ変える。
 * @returns {any} ルールの値の写し
 */
export function createDebugRules() {
  return copyPlain(RULES);
}

/**
 * 値を変えてよいゲームか（写しを使うゲームで、段取り中）。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 変えてよいなら true
 */
function isTunable(game) {
  return game.config !== RULES && game.stage === 'planning';
}

/**
 * 値の種類ごとの、値の確かめ方の表。
 * @type {Readonly<Object<string, (v: number) => boolean>>}
 */
const VALIDATORS = Object.freeze({
  castleMaxHp: (v) => Number.isInteger(v) && v >= 1,
  enemyMaxHp: (v) => Number.isInteger(v) && v >= 1,
  windupTurns: (v) => Number.isInteger(v) && v >= 1,
  windupPercent: (v) => Number.isInteger(v) && v >= 1,
  chargeTurns: (v) => Number.isInteger(v) && v >= 1,
  confuseTurns: (v) => Number.isInteger(v) && v >= 1,
  fortifyTurns: (v) => Number.isInteger(v) && v >= 1,
  fortifyCount: (v) => Number.isInteger(v) && v >= 1,
  takeoffTurns: (v) => Number.isInteger(v) && v >= 1,
  glintTurns: (v) => Number.isInteger(v) && v >= 1,
  braceTurns: (v) => Number.isInteger(v) && v >= 1,
  singTurns: (v) => Number.isInteger(v) && v >= 1,
  beguileCount: (v) => Number.isInteger(v) && v >= 1,
  burrowCount: (v) => Number.isInteger(v) && v >= 1,
  burrowPower: (v) => Number.isInteger(v) && v >= 1,
  siegeHp: (v) => Number.isInteger(v) && v >= 1,
  siegePower: (v) => Number.isInteger(v) && v >= 1,
  siegeTurns: (v) => Number.isInteger(v) && v >= 1,
  theftDamagePer: (v) => Number.isInteger(v) && v >= 1,
  theftMax: (v) => Number.isInteger(v) && v >= 0,
  chantRestTurns: (v) => Number.isInteger(v) && v >= 0,
  deathPercent: (v) => Number.isInteger(v) && v >= 1,
  revengeLastTurn: (v) => Number.isInteger(v) && v >= 1,
  meteorTurns: (v) => Number.isInteger(v) && v >= 1,
  meteorPower: (v) => Number.isInteger(v) && v >= 1,
  studyMax: isStudyMax,
  learnedPer: isLearnedPer,
  emberCount: (v) => Number.isInteger(v) && v >= 1,
  emberMax: (v) => Number.isInteger(v) && v >= 1,
  defense: (v) => Number.isInteger(v) && v >= 0,
  amount: (v) => Number.isInteger(v) && v >= 0,
  burn: (v) => Number.isInteger(v) && v >= 0,
  chance: (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1,
  percent: (v) => Number.isInteger(v) && v >= 0 && v <= 100,
  risePercent: (v) => Number.isInteger(v) && v >= 0 && v <= 100,
  rageTurn: (v) => Number.isInteger(v) && v >= 1,
  rageStep: (v) => Number.isInteger(v) && v >= 0,
});

/**
 * 値が項目の種類に合うか。
 * @param {string} kind 値の種類
 * @param {any} value 値
 * @returns {boolean} 合えば true
 */
function isValidValue(kind, value) {
  const check = VALIDATORS[kind];
  return !!check && check(value);
}

/**
 * すぐ効く値を、城・今の敵の状態に効かせる（激昂の値は今の予告の攻撃の量を数え直す（乱数は呼ばない）。城の最大 HP は強化で増えた分を足し、減った最大 HP と今の HP を `fitCastle` で収める。敵の最大 HP は今のステージの加算後。今の HP は上げず、超えるときだけ下げる。親と子を持つ敵は、親と子の HP を新しい最大に合わせ、HP は合計にする）。
 * 激昂の値は、敵の識別子では分けず、項目の種類（`rageTurn`・`rageStep`）で決める。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {import('./debugRuleItems.js').RuleItem} item 項目
 * @returns {void}
 */
function applyNow(game, item) {
  if (item.timing !== 'now') return;
  const value = item.get(game.config);
  if (item.kind === 'castleMaxHp') {
    const maxHp = value + castleMaxHpBonus(game.config, game.upgrades);
    game.castle.maxHp = maxHp;
    const fitted = fitCastle(game.castle);
    game.castle.hp = fitted.hp;
    game.castle.lostMaxHp = fitted.lostMaxHp;
    return;
  }
  if (item.kind === 'rageTurn' || item.kind === 'rageStep') {
    if (game.enemy.intent) {
      game.enemy.intent = refreshIntent(
        enemySpecOf(game.config, game.enemy.typeId), game.enemy.intent, game.battleTurn, game.config.rage);
    }
    return;
  }
  if (item.group !== game.enemy.typeId) return;
  if (item.kind === 'enemyMaxHp') {
    const grown = grownMaxHp(value, game.stageBonus(), unitPointsOf(game.config.enemies[item.group]));
    game.enemy.maxHp = grown;
    const brood = game.config.enemies[item.group].brood;
    if (brood && game.enemy.parts) {
      game.enemy.parts = fitPartsToMax(brood, grown, game.enemy.parts);
      game.enemy.hp = game.enemy.parts.parent + game.enemy.parts.child;
      return;
    }
    if (game.enemy.hp > grown) game.enemy.hp = grown;
  }
}

/**
 * 組が敵の種類の組か（設定の敵の表に識別子があるか）。
 * @param {any} config ルールの設定
 * @param {string} group 組の識別子
 * @returns {boolean} 敵の組なら true（城・★の抽選・激昂は false）
 */
function isEnemyGroup(config, group) {
  return Object.prototype.hasOwnProperty.call(config.enemies, group);
}

/**
 * 組の並びを答える（城 → ★の抽選 → 激昂 → 敵の順）。
 * @param {any} config ルールの設定（写し）
 * @returns {{ group: string, enemyName: string|null, itemIds: string[] }[]} 組の並び（`enemyName` は敵の組だけ名前、城・★の抽選・激昂は null）
 */
export function ruleGroups(config) {
  const groups = [];
  for (const it of RULE_ITEMS) {
    let g = groups.find((x) => x.group === it.group);
    if (!g) {
      g = {
        group: it.group,
        enemyName: isEnemyGroup(config, it.group) ? config.enemies[it.group].name : null,
        itemIds: [],
      };
      groups.push(g);
    }
    g.itemIds.push(it.id);
  }
  return groups;
}

/**
 * 項目の種類と名前を答える。
 * @param {string} id 項目の識別子
 * @returns {{ kind: string, name: string, unit: number|null, act: number|null }|null} `unit` は1体のポイントの刻み（量の項目以外は null）。`act` は ACT の番号（画面の ACT N の N。ACT ごとの項目だけ。ほかは null）。知らない id は null
 */
export function ruleItemInfo(id) {
  const it = ruleItemById(id);
  return it ? { kind: it.kind, name: it.name, unit: it.unit, act: it.act } : null;
}

/**
 * ゲームの設定から項目の値を読む。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {string} id 項目の識別子
 * @returns {number|null} 値。知らない id は null
 */
export function ruleValue(game, id) {
  const it = ruleItemById(id);
  return it ? it.get(game.config) : null;
}

/**
 * 項目がいつから効くかを答える。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {string} id 項目の識別子
 * @returns {string|null} 'now'|'nextIntent'|'nextWindup'|'nextCharge'|'nextConfuse'|'nextFortify'|'nextTackle'|'nextLanded'|'nextGaze'|'nextVolley'|'nextCharm'|'nextChant'|'nextChantEnd'|'nextRevenge'|'nextMeteor'|'nextBattle'|'nextStage'|'nextSiege'|'siegeGone'|'onAppear'。知らない id は null（'onAppear' は、今の敵でない敵の組の項目と、今の敵でも項目の `timing` が 'onAppear' のもの（戦闘の最初のターンの値など））
 */
export function ruleTiming(game, id) {
  const it = ruleItemById(id);
  if (!it) return null;
  if (isEnemyGroup(game.config, it.group) && it.group !== game.enemy.typeId) return 'onAppear';
  return it.timing;
}

/**
 * ★の抽選の値を変えると ACT の地図も変わるので、選んだ道を今の地図に合わせ直す（長さと今の敵はそのまま）。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {void}
 */
function fitRoute(game) {
  game.route = routeFittedTo(game.actMap(), game.route, game.route.length);
}

/**
 * ルールの値を変える。組の決まり（最小 ≤ 最大）を守り、すぐ効く値は効かせる。
 * 項目に1体のポイントの刻み（`unit`）があるときは、その倍数でない値は変えない。
 * 敵の組の項目は、書いて組の決まりを合わせた後に、起動の確かめと同じ設定の確かめ（`behaviorSpecError`）を通し、外れたら項目と組の相手を元の値に戻して変えない（敵の識別子では分けない）。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {string} id 項目の識別子
 * @param {number} value 新しい値
 * @returns {boolean} 変えたら true（設定の確かめに外れて戻したときは false）
 */
export function setRuleValue(game, id, value) {
  if (!isTunable(game)) return false;
  const item = ruleItemById(id);
  if (!item) return false;
  if (!isValidValue(item.kind, value)) return false;
  if (item.unit !== null && value % item.unit !== 0) return false;
  const before = item.get(game.config);
  if (before === value) return false;
  item.set(game.config, value);
  const pair = item.pairId ? ruleItemById(item.pairId) : null;
  const pairBefore = pair ? pair.get(game.config) : null;
  if (pair) {
    if ((item.side === 'min' && value > pairBefore) || (item.side === 'max' && value < pairBefore)) {
      pair.set(game.config, value);
    }
  }
  if (isEnemyGroup(game.config, item.group)
    && behaviorSpecError(game.config.enemies[item.group].behavior) !== null) {
    item.set(game.config, before);
    if (pair) pair.set(game.config, pairBefore);
    return false;
  }
  applyNow(game, item);
  fitRoute(game);
  return true;
}

/**
 * 全部の項目を `RULES` の値に戻し、すぐ効く値を今の状態に効かせる。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 戻したら true（条件外は false）
 */
export function resetRuleValues(game) {
  if (!isTunable(game)) return false;
  for (const it of RULE_ITEMS) it.set(game.config, it.get(RULES));
  for (const it of RULE_ITEMS) applyNow(game, it);
  fitRoute(game);
  return true;
}
