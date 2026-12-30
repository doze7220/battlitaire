/** 責務: 写しを見て次の1手を選ぶこと（読み 0・読み 1）と、遊び手の性格の型を持つこと。 */

import { repairCastle } from '../../js/rules/castleHp.js';
import { movesOf, viewAfter } from './moves.mjs';
import { columnGainsOf, estimate } from './estimate.mjs';
import { weightsOf } from './playerValues.mjs';

/**
 * 遊び手の性格。性格の種類を足すときはこの型に足す。
 * @typedef {Object} PlayStyle
 * @property {number} bias 攻守の傾向（0 が攻め手、100 が守り手の整数）
 * @property {0|1} depth 読みの深さ（0: 放つ束だけを決め、ほかは適当に置く。1: 2手の組を比べる）
 */

/**
 * 手の操作ごとの「新しい札の見えなさ」（`reveal` にかける倍率。山札の上を使う手は新しい札が見えるので 0）。
 * @type {Readonly<Record<import('./moves.mjs').Move['op'], number>>}
 */
const BLINDNESS = Object.freeze({
  place: 0,
  hold: 0,
  discardTop: 0,
  placeFromHand: 1,
  moveRun: 1,
  release: 2,
  releaseAll: 2,
});

/**
 * 順を入れ替えても同じ盤面になりうる操作と、その手が使う物（山札・列・控えの枠）。
 * `release`・`moveRun`・`releaseAll` は列を空にして手の並びが変わるので、ここに入れない。
 * @type {Readonly<Record<string, (args: number[]) => string[]>>}
 */
const SWAPPABLE_USES = Object.freeze({
  place: ([d, c]) => [`deck${d}`, `column${c}`],
  hold: ([d, s]) => [`deck${d}`, `slot${s}`],
  placeFromHand: ([s, c]) => [`slot${s}`, `column${c}`],
  discardTop: ([d]) => [`deck${d}`],
});

/**
 * 手を見分ける文字。
 * @param {import('./moves.mjs').Move} move 手
 * @returns {string} 文字
 */
function moveKeyOf(move) {
  return `${move.op}(${move.args.join()})`;
}

/**
 * 順を入れ替えても同じになる2手の組を見分ける文字。
 * @param {import('./moves.mjs').Move} first 1手目
 * @param {import('./moves.mjs').Move} second 2手目
 * @returns {string|null} 順によらない文字。順を入れ替えられない組（列を空にする手がある、使う物が重なる）なら null
 */
function swapKeyOf(first, second) {
  if (!Object.hasOwn(SWAPPABLE_USES, first.op) || !Object.hasOwn(SWAPPABLE_USES, second.op)) return null;
  const used = SWAPPABLE_USES[first.op](first.args);
  if (SWAPPABLE_USES[second.op](second.args).some((thing) => used.includes(thing))) return null;
  return [moveKeyOf(first), moveKeyOf(second)].sort().join('+');
}

/**
 * 読み 0: 放つ束だけを攻守の傾向で決め、放たないときは、放つ・総攻撃を除いた手から適当に選ぶ。
 * @param {import('./playView.mjs').PlayView} view 写し（書き換えない）
 * @param {import('./moves.mjs').Move[]} moves できる手（1つ以上）
 * @param {import('./playerValues.mjs').Weights} weights 重み
 * @param {() => number} random 遊び手の乱数
 * @param {import('./estimate.mjs').Memo} memo 控え
 * @returns {import('./moves.mjs').Move} 選んだ手
 */
function chooseWithoutReading(view, moves, weights, random, memo) {
  const { intent } = view.enemy;
  const incoming = intent.kind === 'attack' ? intent.amount : 0;
  const uncovered = Math.max(0, incoming - view.gauges.defense);
  let release = null;
  let best = -Infinity;
  for (const move of moves) {
    if (move.op !== 'release') continue;
    const gains = columnGainsOf(view, move.args[0], memo);
    const repaired = repairCastle(view.castle, gains.heal);
    const value = gains.attack * weights.attack
      + Math.min(uncovered, gains.defense) * weights.castle
      + (repaired.healed + repaired.restored) * weights.castle * weights.healNow
      + gains.muscle * weights.coinStock;
    if (value > best) {
      release = move;
      best = value;
    }
  }
  const others = moves.filter((move) => move.op !== 'release' && move.op !== 'releaseAll');
  if (release !== null && (best >= weights.releaseAt || (view.actionsLeft === 1 && best >= weights.lastReleaseAt) || others.length === 0)) {
    return release;
  }
  return others.length > 0 ? others[Math.floor(random() * others.length)] : moves[0];
}

/**
 * 読み 1: 残りの行動の中の2手の組を比べ、組の点が一番よい1手目を選ぶ（1手行うたびに、呼ぶ側がまた呼んで考え直す）。
 * 1手目は点の上位 `firsts` 個だけを続けて読む。新しい札が見えない手ほど、点から `reveal` を引く。
 * 順を入れ替えても同じになる組は1回だけ点を求め、札を見る手を1手目にする。
 * @param {import('./playView.mjs').PlayView} view 写し（書き換えない）
 * @param {import('./moves.mjs').Move[]} moves できる手（1つ以上）
 * @param {import('./playerValues.mjs').Weights} weights 重み
 * @param {import('./estimate.mjs').Memo} memo 控え
 * @returns {import('./moves.mjs').Move} 選んだ手
 */
function chooseByReading(view, moves, weights, memo) {
  /** 新しい札が見えない手ほど大きい、点から引く量。 @param {import('./moves.mjs').Move} move 手 @returns {number} 引く量 */
  const penaltyOf = (move) => weights.reveal * BLINDNESS[move.op];
  const firsts = moves.map((move) => {
    const after = viewAfter(view, move);
    const score = estimate(after, weights, memo);
    return { move, after, score };
  });
  // 並べ替えは安定なので、同点は手の並びの順のまま
  firsts.sort((a, b) => (b.score - penaltyOf(b.move)) - (a.score - penaltyOf(a.move)));
  if (view.actionsLeft <= 1) return firsts[0].move;

  let chosen = firsts[0].move;
  let best = -Infinity;
  /** 1手目の候補を比べ、今の一番よい手より良ければ入れ替える。 @param {import('./moves.mjs').Move} move 1手目 @param {number} score 引く前の点 */
  const offer = (move, score) => {
    if (score - penaltyOf(move) > best) {
      chosen = move;
      best = score - penaltyOf(move);
    }
  };
  /** @type {Map<string, number>} 順を入れ替えられる組の点（ペナルティを引く前） */
  const pairScores = new Map();
  for (const { move, after, score } of firsts.slice(0, weights.firsts)) {
    const seconds = after.isOutOfActions() ? [] : movesOf(after);
    if (seconds.length === 0) {
      offer(move, score);
      continue;
    }
    for (const second of seconds) {
      const key = swapKeyOf(move, second);
      let pairScore = key === null ? undefined : pairScores.get(key);
      if (pairScore === undefined) {
        pairScore = estimate(viewAfter(after, second), weights, memo);
        if (key !== null) pairScores.set(key, pairScore);
      }
      offer(move, pairScore);
    }
  }
  return chosen;
}

/**
 * 次の1手を選ぶ。
 * @param {import('./playView.mjs').PlayView} view 写し（`viewOf` の値。書き換えない。本物の `Game` は渡さない）
 * @param {PlayStyle} style 性格
 * @param {() => number} random 遊び手の乱数（ゲームの乱数とは別。読み 0 だけが呼ぶ）
 * @param {import('./estimate.mjs').Memo} memo 控え（同じターンの中では同じ物を渡し、ターンが替わったら新しい `Map` にする）
 * @returns {import('./moves.mjs').Move|null} 選んだ手。できる手がなければ null
 */
export function chooseMove(view, style, random, memo) {
  const moves = movesOf(view);
  if (moves.length === 0) return null;
  const weights = weightsOf(style.bias);
  if (style.depth === 0) return chooseWithoutReading(view, moves, weights, random, memo);
  return chooseByReading(view, moves, weights, memo);
}
