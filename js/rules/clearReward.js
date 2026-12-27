/**
 * 責務: クリアの報酬の決まりの持ち主（選べる英雄と上げる中身・受け取り済みか・画面の行・中断データの形の確かめ）。
 * 渡された値だけを使う純粋な計算（ルール層）。乱数・保存・画面に触れない。上限・次のレベルは `heroRecord.js` の値を使い、経験値で育つ英雄かの見分けは `heroExp.js` に任せ、数え直さない。選べる英雄と上げる中身を決めるのはここだけ。
 */

import { expNeedsOf } from './heroExp.js';
import { isHeroGift } from './heroGift.js';

/**
 * クリアの報酬の状態。
 * @typedef {Object} ClearReward
 * @property {'over'|'planning'} next 受け取った後の段階（'over' はクリアの結果へ、'planning' は DEBUG で今の段取りへ戻る）
 * @property {{ today: { score: number, isNew: boolean }, best: { score: number, isNew: boolean } }|null} bests 記録したベスト（再開した後の結果の画面へ渡す控え。形は `recordBestScores` の戻り値。DEBUG は null）
 * @property {import('./heroGift.js').HeroGift|null} pick 選んだ英雄（`raise` は 'level'。選ぶ前は null で、null でなければ受け取り済み）
 */

/**
 * 報酬の画面の行（英雄の記録の行に、報酬の値を足した形）。
 * @typedef {import('./heroRecord.js').HeroRecordRow & { pickable: boolean, raised: import('./heroGift.js').HeroGift|null }} ClearRewardRow
 */

/**
 * その英雄を報酬に選んだら上がる中身。レベル上げになる英雄（仲間で、上限でない）のうち、経験値で育つ英雄を除いた英雄だけが選べる。
 * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} heroRaises `heroRecord.js` の `heroRaisesOf` の値
 * @param {string} id 英雄の識別子
 * @param {import('./heroExp.js').HeroExpConfig} config ルールの設定
 * @returns {import('./heroRecord.js').HeroRaise|null} 選べるならその中身（写し）、選べなければ null
 */
export function rewardRaiseOf(heroRaises, id, config) {
  if (expNeedsOf(config, id) !== null) return null;
  const raise = Object.hasOwn(heroRaises, id) ? heroRaises[id] : null;
  return raise !== null && raise.raise === 'level' ? { ...raise } : null;
}

/**
 * 報酬に選べる英雄が1人でもいるか。
 * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} heroRaises `heroRecord.js` の `heroRaisesOf` の値
 * @param {import('./heroExp.js').HeroExpConfig} config ルールの設定
 * @returns {boolean} いれば true
 */
export function hasRewardPick(heroRaises, config) {
  return Object.keys(heroRaises).some((id) => rewardRaiseOf(heroRaises, id, config) !== null);
}

/**
 * 英雄を選んだ後の報酬を作る。まだ選んでいなくて、選べる英雄のときだけ作る（2人目は選べない）。引数は書き換えない。
 * @param {ClearReward} reward 今の報酬
 * @param {string} id 選ぶ英雄の識別子
 * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} heroRaises `heroRecord.js` の `heroRaisesOf` の値
 * @param {import('./heroExp.js').HeroExpConfig} config ルールの設定
 * @returns {ClearReward|null} `pick` を入れた新しい報酬。選べなければ null
 */
export function pickReward(reward, id, heroRaises, config) {
  if (reward.pick !== null) return null;
  const raise = rewardRaiseOf(heroRaises, id, config);
  if (raise === null) return null;
  return { ...reward, pick: { id, ...raise } };
}

/**
 * 報酬の画面の行を作る（英雄の記録の行の写し。引数は書き換えない）。
 * `selected` はいつも false（「選択中」の行を作らない）で、休み（`rest`）は付けない。`pickable` は選ぶ前で選べる英雄だけ真。
 * 選んだ英雄は `raised` に上がる中身が入り、`level` は上げた後のレベルになる（ほかの行の `raised` は null）。
 * @param {readonly import('./heroRecord.js').HeroRecordRow[]} recordRows 英雄の記録の行
 * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} heroRaises `heroRecord.js` の `heroRaisesOf` の値
 * @param {ClearReward} reward 今の報酬
 * @param {import('./heroExp.js').HeroExpConfig} config ルールの設定
 * @returns {ClearRewardRow[]} 行（新しい配列）
 */
export function rewardRows(recordRows, heroRaises, reward, config) {
  const { pick } = reward;
  return recordRows.map((row) => {
    const raised = pick !== null && pick.id === row.id ? { ...pick } : null;
    return {
      ...row,
      level: raised === null ? row.level : raised.nextLevel,
      selected: false,
      pickable: pick === null && rewardRaiseOf(heroRaises, row.id, config) !== null,
      raised,
    };
  });
}

/**
 * 値がベスト1つ分の形（点と更新したか）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} 形が合えば true
 */
function isBestMark(value) {
  return typeof value === 'object' && value !== null
    && Number.isInteger(value.score) && value.score >= 0
    && typeof value.isNew === 'boolean';
}

/**
 * 値がクリアの報酬の形か確かめる（中断データ用。例外を投げない）。経験値で育つ英雄の `pick` は形が違うものとする。
 * @param {unknown} value 確かめる値
 * @param {{ heroes: Object<string, {maxLevel: number, expNeeds?: readonly number[]}> }} config ルールの設定
 * @returns {boolean} 形が合えば true
 */
export function isClearReward(value, config) {
  if (typeof value !== 'object' || value === null) return false;
  const { next, bests, pick } = value;
  if (next !== 'over' && next !== 'planning') return false;
  if (bests !== null && !(typeof bests === 'object' && isBestMark(bests.today) && isBestMark(bests.best))) return false;
  return pick === null || (isHeroGift(pick, config) && pick.raise === 'level' && expNeedsOf(config, pick.id) === null);
}
