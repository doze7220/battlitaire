/** 責務: 通しの行（`RunRow`）とステージの行（`StageRow`）の並びから、表に出す数字を求めること（文字にはしない）。 */

import { actPlaceOf, totalStagesOf } from '../../js/rules/actPlace.js';
import { RULES } from '../../js/rules/config.js';

/*
 * 数え方の決まり（ここの数字は、CSV の2つの表だけから同じように計算し直せる）:
 * - 打ち切り・Error の回は、通しの行もステージの行も、回数のほかのどの数字にも入れない。
 * - 「初めて落ちるまで」（`part` が `before`）と「落ちた後」（`after`）は混ぜない。混ぜて数えるのは、英雄と見習い勇者の欄だけ。
 * - 数える元が0件の値は null。
 */

/**
 * 割合の元の数。
 * @typedef {Object} Share
 * @property {number} count 当てはまった数
 * @property {number} total 全部の数（0 のこともある）
 */

/**
 * 結果ごとの回数。
 * @typedef {Object} Counts
 * @property {number} runs 全部の回数（下の4つの和）
 * @property {number} clear クリア
 * @property {number} fell 落ちた
 * @property {number} cutoff 打ち切り
 * @property {number} error Error
 */

/**
 * 比べの表の、遊び手1人分。
 * @typedef {Object} CompareTotals
 * @property {import('./player.mjs').PlayStyle} style 性格
 * @property {Share} clear クリアの割合
 * @property {number|null} reachMean 到達ステージの平均
 * @property {number|null} reachMedian 到達ステージの中央値
 * @property {number|null} reachMax 一番先の到達ステージ（クリアはステージの数 + 1）
 * @property {number|null} clearTurns 落ちる前に勝った1ステージあたりのターン数の平均
 * @property {{ turns: number|null, stages: number }|null} shared 全員が落ちる前に勝った同じ種・同じステージだけの平均ターン数と、その数（1人のときは null）
 * @property {Share} rage 落ちる前に戦ったステージのうち、激昂まで続いた割合
 * @property {number|null} turnsToFall 1回の通しのターン数の平均（初めて落ちるまで）
 * @property {number|null} opsToFall 1回の通しの操作の数の平均（初めて落ちるまで）
 */

/**
 * ステージの行の一組の数字。
 * @typedef {Object} StageGroup
 * @property {number} count 戦った回数
 * @property {number|null} fell 落ちた割合（0〜1）
 * @property {number|null} lost 減った城の HP の割合（行ごとの `castleLost / castleMax` の平均）
 * @property {number|null} turns ターン数の平均
 * @property {number|null} rage 激昂に入った割合（0〜1）
 */

/**
 * 遊び手ごとの表の、1人分。
 * @typedef {Object} StyleTotals
 * @property {import('./player.mjs').PlayStyle} style 性格
 * @property {Counts} counts 結果ごとの回数
 * @property {{ stage: number, act: number, actStage: number, count: number }[]} falls 初めて落ちたステージの分布（通しの順。0回のステージは入れない）
 * @property {{ id: string, first: number, after: number }[]} enemies 落ちた敵の種類と、初めて落ちた回数・落ちた後に落ちた回数（敵の表の順。0回の敵は入れない）
 * @property {{ stage: number, act: number, actStage: number, before: StageGroup, after: StageGroup }[]} stages ステージごと（全部のステージ）
 * @property {number} skippedContinued 「落ちた後」の組に数えなかった、変身の後だけの行の数
 * @property {{ id: string, stages: number, releases: number }[]} heroes 英雄ごとの、連れたステージの数と放った回数（英雄の表の順。落ちた後を含む）
 * @property {{ powerMean: number|null, powerMax: number|null, brave: Share, maxed: Share }} newbie 見習い勇者の最後の強さ（落ちた後を含む）
 */

/**
 * その結果の回の数字を、表の計算に入れるか。
 * @param {'clear'|'fell'|'cutoff'|'error'} status 回の結果
 * @returns {boolean} 打ち切り・Error でなければ真
 */
function isCounted(status) {
  return status === 'clear' || status === 'fell';
}

/**
 * その性格の行か。
 * @param {import('./run.mjs').RunRow|import('./run.mjs').StageRow} row 行
 * @param {import('./player.mjs').PlayStyle} style 性格
 * @returns {boolean} 同じ攻守と読みなら真
 */
function isOfStyle(row, style) {
  return row.bias === style.bias && row.depth === style.depth;
}

/**
 * 平均。
 * @param {number[]} values 値の並び
 * @returns {number|null} 平均（空なら null）
 */
function meanOf(values) {
  return values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * 中央値（偶数個なら真ん中の2つの平均）。
 * @param {number[]} values 値の並び（書き換えない）
 * @returns {number|null} 中央値（空なら null）
 */
function medianOf(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
}

/**
 * 当てはまる行の数と全部の数。
 * @template T
 * @param {T[]} rows 行の並び
 * @param {(row: T) => boolean} test 当てはまるか
 * @returns {Share} 割合の元の数
 */
function shareOf(rows, test) {
  return { count: rows.filter(test).length, total: rows.length };
}

/**
 * 割合の元の数を割合にする。
 * @param {Share} share 元の数
 * @returns {number|null} 割合（全部が0件なら null）
 */
function ratioOf({ count, total }) {
  return total === 0 ? null : count / total;
}

/**
 * 結果ごとの回数を数える。
 * @param {import('./run.mjs').RunRow[]} runs その性格の通しの行
 * @returns {Counts} 回数
 */
function countsOf(runs) {
  /** その結果の回数。 @param {string} status 結果 @returns {number} 回数 */
  const of = (status) => runs.filter((run) => run.status === status).length;
  return { runs: runs.length, clear: of('clear'), fell: of('fell'), cutoff: of('cutoff'), error: of('error') };
}

/**
 * 同じ種・同じステージを見分ける文字。
 * @param {import('./run.mjs').StageRow} row ステージの行
 * @returns {string} 文字
 */
function stageKeyOf(row) {
  return `${row.seed}:${row.stage}`;
}

/**
 * 比べの表の数字を、性格ごとに求める。
 * @param {readonly import('./player.mjs').PlayStyle[]} styles 性格の並び
 * @param {readonly import('./run.mjs').RunRow[]} runRows 通しの行
 * @param {readonly import('./run.mjs').StageRow[]} stageRows ステージの行
 * @returns {CompareTotals[]} 性格の順の数字
 */
export function compareTotalsOf(styles, runRows, stageRows) {
  const data = styles.map((style) => {
    const runs = runRows.filter((run) => isOfStyle(run, style) && isCounted(run.status));
    const before = stageRows.filter((row) => isOfStyle(row, style) && isCounted(row.status) && row.part === 'before');
    return { style, runs, before, won: before.filter((row) => row.won) };
  });
  // 全員が落ちる前に勝った、同じ種・同じステージ
  const shared = data
    .map(({ won }) => new Set(won.map(stageKeyOf)))
    .reduce((all, keys) => new Set([...all].filter((key) => keys.has(key))));

  return data.map(({ style, runs, before, won }) => {
    const reaches = runs.map((run) => run.reach);
    const sharedRows = won.filter((row) => shared.has(stageKeyOf(row)));
    return {
      style,
      clear: shareOf(runs, (run) => run.status === 'clear'),
      reachMean: meanOf(reaches),
      reachMedian: medianOf(reaches),
      reachMax: reaches.length === 0 ? null : Math.max(...reaches),
      clearTurns: meanOf(won.map((row) => row.turns)),
      shared: styles.length === 1 ? null : { turns: meanOf(sharedRows.map((row) => row.turns)), stages: shared.size },
      rage: shareOf(before, (row) => row.rage),
      turnsToFall: meanOf(runs.map((run) => run.turnsToFall)),
      opsToFall: meanOf(runs.map((run) => run.opsToFall)),
    };
  });
}

/**
 * ステージの行の一組の数字を求める。
 * @param {import('./run.mjs').StageRow[]} rows 同じステージ・同じ区分の行
 * @returns {StageGroup} 数字
 */
function stageGroupOf(rows) {
  return {
    count: rows.length,
    fell: ratioOf(shareOf(rows, (row) => row.fellEnemies.length > 0)),
    lost: meanOf(rows.map((row) => row.castleLost / row.castleMax)),
    turns: meanOf(rows.map((row) => row.turns)),
    rage: ratioOf(shareOf(rows, (row) => row.rage)),
  };
}

/**
 * 遊び手ごとの表の数字を求める。
 * 「落ちた後」のステージの組には、`continued`（変身の後だけの戦い）の行を入れない。落ちた敵と放った回数には入れる。
 * @param {import('./player.mjs').PlayStyle} style 性格
 * @param {readonly import('./run.mjs').RunRow[]} runRows 通しの行
 * @param {readonly import('./run.mjs').StageRow[]} stageRows ステージの行
 * @returns {StyleTotals} 数字
 */
export function styleTotalsOf(style, runRows, stageRows) {
  const all = runRows.filter((run) => isOfStyle(run, style));
  const runs = all.filter((run) => isCounted(run.status));
  const rows = stageRows.filter((row) => isOfStyle(row, style) && isCounted(row.status));
  const before = rows.filter((row) => row.part === 'before');
  const after = rows.filter((row) => row.part === 'after');
  const places = Array.from({ length: totalStagesOf(RULES.acts) }, (_, i) => {
    const { act, actStage } = actPlaceOf(RULES.acts, i + 1);
    return { stage: i + 1, act, actStage };
  });
  /** 行の並びで、その敵に落ちた回数。 @param {import('./run.mjs').StageRow[]} list 行 @param {string} id 敵の種類の識別子 @returns {number} 回数 */
  const fallCountOf = (list, id) => list.reduce((sum, row) => sum + row.fellEnemies.filter((enemy) => enemy === id).length, 0);
  const powers = runs.map((run) => run.newbiePower);

  return {
    style,
    counts: countsOf(all),
    falls: places
      .map((place) => ({ ...place, count: runs.filter((run) => run.fallStage === place.stage).length }))
      .filter((fall) => fall.count > 0),
    enemies: Object.keys(RULES.enemies)
      .map((id) => ({ id, first: fallCountOf(before, id), after: fallCountOf(after, id) }))
      .filter((enemy) => enemy.first + enemy.after > 0),
    stages: places.map((place) => ({
      ...place,
      before: stageGroupOf(before.filter((row) => row.stage === place.stage)),
      after: stageGroupOf(after.filter((row) => row.stage === place.stage && !row.continued)),
    })),
    skippedContinued: after.filter((row) => row.continued).length,
    heroes: Object.keys(RULES.heroes).map((id) => ({
      id,
      stages: rows.filter((row) => !row.continued && row.heroes.includes(id)).length,
      releases: rows.reduce(
        (sum, row) => sum + row.heroes.reduce((n, hero, slot) => (hero === id ? n + row.heroReleases[slot] : n), 0),
        0,
      ),
    })),
    newbie: {
      powerMean: meanOf(powers),
      powerMax: powers.length === 0 ? null : Math.max(...powers),
      brave: shareOf(runs, (run) => run.newbieBrave),
      maxed: shareOf(runs, (run) => run.newbieMaxed),
    },
  };
}
