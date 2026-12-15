/**
 * ACT の表と種から、ステージ 1 から順に★だけを抽選して答える（敵は選ばない）。乱数は呼ばず日付も読まない。
 * 求めた並びを1つだけ覚えて先へ伸ばすが、これは計算結果の写し（キャッシュ）でゲームの状態ではない。
 * 答えは引数（ACT の表・種・番号）だけで決まり、覚え方（呼ぶ順・回数）で変わらない（描く中から呼ばれて写しが伸びてもよい）。
 */
import { seededIndex, STREAM } from './seededIndex.js';
import { actPlaceOf } from './actPlace.js';

/**
 * 百分率の分母（100% で頭打ち。ルールの調整値ではない単位の定数）。
 * 確率も抽選の値も整数どうしで比べ、浮動小数の誤差で並びが変わらないようにする。
 * @type {number}
 */
export const PERCENT = 100;

/**
 * 覚えた並び（計算結果の写し）。外へは渡さない。
 * @typedef {Object} StarMemo
 * @property {string} key 種と ACT の表の値（stages・base・draws の star・risePercent・resetBy）をつないだ鍵。
 * @property {number} seed 求めた種。
 * @property {(number|null)[]} stars 添字 n − 1 にステージ n の★（ボスのステージは null）。
 * @property {number[]} steps 今の ACT の抽選ごとの「戻ってからのステージ数」（次に求めるステージの分。ACT の始まりで全部 0 に戻る）。
 */

/**
 * 覚えておく並び（1つだけ）。更新しても答えは引数だけで決まり変わらないので、ゲームの状態ではない。
 * @type {StarMemo | null}
 */
let memo = null;

/**
 * 種と ACT の表の値（★の抽選に効く値）から、覚えた並びの鍵を作る。呼ぶたびに今の値から作る。
 * `stageOrder.js` の鍵もこの文字をそのまま含む（★の並びが変わると敵の並びも求め直すため）。
 * @param {readonly Readonly<import('./config.js').ActSpec>[]} acts ACT の表。
 * @param {number} seed 種（整数）。
 * @returns {string} 鍵（ボスの識別子は答えに関わらないので含めない）。
 */
export function starDrawKey(acts, seed) {
  const rows = acts.map((a) => {
    const draws = a.stars.draws.map((d) => `${d.star}:${d.risePercent}:${d.resetBy.join('.')}`).join('|');
    return `${a.stages}:${a.stars.base}:${draws}`;
  });
  return `${seed}/${rows.join('/')}`;
}

/**
 * 抽選1行の、戻ってからのステージ数 steps のときの当たる確率（百分率の整数）を求める。式は `min(PERCENT, risePercent × steps)`。
 * 抽選（`extend`）と開発用のスクリプト（`tools/listStages.mjs`）の両方が呼び、式を2か所に書かない。
 * @param {{risePercent: number}} draw 抽選1行（`StarDrawSpec`）。
 * @param {number} steps 戻ってからのステージ数（0 以上の整数）。
 * @returns {number} 0 以上 PERCENT 以下の確率（%）。
 */
export function drawChanceOf(draw, steps) {
  return Math.min(PERCENT, draw.risePercent * steps);
}

/**
 * 覚えた並びを、ステージ upTo まで伸ばす。
 * 各ステージの ACT は `actPlaceOf` で引く（区切りを数え直さない）。ACT の中のステージ1（`actStage === 1`）で、その ACT の抽選の数えを全部 0 にする。
 * ボスのステージは抽選しない（★なし・数えも進めない）。
 * ほかのステージ n は、その ACT の draws を書いた順に確率 min(PERCENT, risePercent × 戻ってからのステージ数) で抽選し、
 * 最初に当たった★にする（`seededIndex(seed, STREAM.star, (n − 1) × D + i, PERCENT) < 確率`。D は全 ACT の draws の数の最大で、番号が ACT の間で重ならない）。
 * どれも外れたら base。抽選の後、出た★が resetBy に入っている抽選は戻り、ほかは 1 増える。
 * @param {StarMemo} m 伸ばす並び（この関数が写しを更新する）。
 * @param {readonly Readonly<import('./config.js').ActSpec>[]} acts ACT の表。
 * @param {number} upTo 求めるステージの番号（1 以上の整数）。
 * @returns {void}
 */
function extend(m, acts, upTo) {
  const width = Math.max(...acts.map((a) => a.stars.draws.length));
  while (m.stars.length < upTo) {
    const n = m.stars.length + 1;
    const place = actPlaceOf(acts, n);
    const { base, draws } = acts[place.actIndex].stars;
    if (place.actStage === 1) {
      m.steps = draws.map(() => 0);
    }
    if (place.boss) {
      m.stars.push(null);
      continue;
    }
    let star = base;
    for (let i = 0; i < draws.length; i += 1) {
      const chance = drawChanceOf(draws[i], m.steps[i]);
      if (seededIndex(m.seed, STREAM.star, (n - 1) * width + i, PERCENT) < chance) {
        star = draws[i].star;
        break;
      }
    }
    for (let i = 0; i < draws.length; i += 1) {
      m.steps[i] = draws[i].resetBy.includes(star) ? 0 : m.steps[i] + 1;
    }
    m.stars.push(star);
  }
}

/**
 * ステージの★を答える。ボスのステージは null。
 * 同じ種・ACT の表の値・番号には、いつ・どの順で呼んでも同じ答えを返す（覚えた並びは計算結果の写しで、外へ渡さない）。
 * 同じ日付なら誰が何度始めても・DEBUG でステージを移っても・中断から再開しても同じ並び。
 * 前のステージの結果で確率が変わるので、ステージ 1 から順に求める。★の識別子で分岐する if は書かない。
 * 鍵（種と ACT の表の値）が覚えた並びと違えばステージ 1 から求め直し、足りなければ続きから伸ばす。
 * 鍵が変わる例: 別の種、DEBUG で上がる量を変えたとき。
 * @param {readonly Readonly<import('./config.js').ActSpec>[]} acts ACT の表。
 * @param {number} seed 種（整数。日付から作った値）。
 * @param {number} stageNumber 通しのステージの番号（1 以上の整数）。
 * @returns {number|null} ステージの★。ボスのステージは null。
 * @throws {Error} stageNumber が 1 以上の整数でないとき、ACT の表の外のとき。
 */
export function starDrawAt(acts, seed, stageNumber) {
  if (!Number.isInteger(stageNumber) || stageNumber < 1) {
    throw new Error(`ステージの番号は 1 以上の整数: ${stageNumber}`);
  }
  actPlaceOf(acts, stageNumber);
  const key = starDrawKey(acts, seed);
  if (memo === null || memo.key !== key) {
    memo = {
      key,
      seed,
      stars: [],
      steps: [],
    };
  }
  extend(memo, acts, stageNumber);
  return memo.stars[stageNumber - 1];
}
