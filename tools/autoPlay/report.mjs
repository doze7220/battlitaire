/** 責務: 回の条件・集計の数字・通しの行から、標準出力に出す Markdown の全文を作ること（数字は求め直さない）。 */

import { totalStagesOf } from '../../js/rules/actPlace.js';
import { RULES } from '../../js/rules/config.js';

/** 値がない所に出す文字 */
const NONE = '—';

/** 3人の比べの呼び名（攻守の傾向ごと） */
const COMPARE_NAMES = Object.freeze({ 0: '攻め手', 50: '通常', 100: '守り手' });

/** 比べの表の下に添える読み方 */
const COMPARE_NOTE = '読み方: 守り手は激昂と時間を払っているので、少し先まで行くだけなら守りが強すぎるとは見ない。';

/**
 * Markdown の表。
 * @param {readonly string[]} headers 見出し
 * @param {readonly (readonly (string|number)[])[]} rows 行（見出しと同じ数のセル）
 * @returns {string} 表
 */
function tableText(headers, rows) {
  /** 表の1行。 @param {readonly (string|number)[]} cells セル @returns {string} 行 */
  const line = (cells) => `| ${cells.join(' | ')} |`;
  return [line(headers), line(headers.map(() => '---')), ...rows.map(line)].join('\n');
}

/**
 * 小数の文字。
 * @param {number|null} value 値
 * @param {number} [digits] 小数の桁
 * @returns {string} 文字（null は「—」）
 */
function numberText(value, digits = 1) {
  return value === null ? NONE : value.toFixed(digits);
}

/**
 * 割合（0〜1）の文字。
 * @param {number|null} ratio 割合
 * @returns {string} 小数1桁の%（null は「—」）
 */
function percentText(ratio) {
  return ratio === null ? NONE : `${(ratio * 100).toFixed(1)}%`;
}

/**
 * 割合の元の数の文字。
 * @param {import('./totals.mjs').Share} share 元の数
 * @returns {string} 小数1桁の%（全部が0件なら「—」）
 */
function shareText({ count, total }) {
  return percentText(total === 0 ? null : count / total);
}

/**
 * 遊び手の呼び名。
 * @param {import('./player.mjs').PlayStyle} style 性格
 * @param {boolean} compare 3人の比べか
 * @returns {string} 「攻め手（0）」または「攻守 N」
 */
function styleName({ bias }, compare) {
  return compare ? `${COMPARE_NAMES[bias]}（${bias}）` : `攻守 ${bias}`;
}

/**
 * 出力の先頭の条件。
 * @param {import('./args.mjs').Conditions} conditions 条件
 * @returns {string} 文
 */
function conditionsText({ runs, seed, heroes, prefer, styles }) {
  return [
    '## 条件',
    '',
    `- 回数: 1人あたり ${runs} 回`,
    `- 種: ${seed}〜${seed + runs - 1}`,
    `- 始めの英雄: ${heroes.map(({ id, level }) => `${RULES.heroes[id].name} Lv${level}`).join('、')}`,
    `- 優先: ${prefer.length === 0 ? 'なし' : prefer.map((id) => RULES.heroes[id].name).join('、')}`,
    `- 攻守: ${styles.map((style) => style.bias).join('・')}`,
    `- 読み: ${styles[0].depth}`,
  ].join('\n');
}

/**
 * 比べの表。
 * @param {import('./totals.mjs').CompareTotals[]} compare 性格ごとの数字
 * @returns {string} 見出しと表と読み方
 */
function compareText(compare) {
  const isCompare = compare.length > 1;
  const clearReach = totalStagesOf(RULES.acts) + 1;
  /** 項目の名前と、性格ごとのセル。 @param {string} label 項目 @param {(t: import('./totals.mjs').CompareTotals) => string} cellOf セルの作り方 @returns {string[]} 1行 */
  const row = (label, cellOf) => [label, ...compare.map(cellOf)];
  const rows = [
    row('クリアの割合', (t) => shareText(t.clear)),
    row('到達ステージ（平均）', (t) => numberText(t.reachMean)),
    row('到達ステージ（中央値）', (t) => numberText(t.reachMedian)),
    row('到達ステージ（一番先）', (t) => (t.reachMax === null ? NONE : t.reachMax === clearReach ? 'クリア' : `${t.reachMax}`)),
    row('クリアターン', (t) => numberText(t.clearTurns, 2)),
    row('クリアターン（3人とも勝ったステージ）', (t) => (t.shared === null ? NONE : `${numberText(t.shared.turns, 2)}（${t.shared.stages} ステージ）`)),
    row('激昂に入った割合', (t) => shareText(t.rage)),
    row('1回の通しの長さ（ターン）', (t) => numberText(t.turnsToFall)),
    row('1回の通しの長さ（操作）', (t) => numberText(t.opsToFall)),
  ];
  return [
    isCompare ? '## 3人の比べ' : '## 結果',
    '',
    tableText(['項目', ...compare.map((t) => styleName(t.style, isCompare))], rows),
    '',
    COMPARE_NOTE,
  ].join('\n');
}

/**
 * 遊び手ごとの「全体」。
 * @param {import('./totals.mjs').StyleTotals} totals 数字
 * @returns {string} 文と表
 */
function overallText({ counts, falls, enemies }) {
  const counted = counts.clear + counts.fell;
  const parts = [
    '### 全体',
    '',
    `クリアの割合: ${shareText({ count: counts.clear, total: counted })}（${counts.clear} / ${counted} 回）`,
    '',
    '初めて落ちたステージの分布:',
    '',
  ];
  parts.push(falls.length === 0 ? NONE : tableText(
    ['通し', 'ACT-ステージ', '回数', '割合'],
    falls.map((f) => [f.stage, `${f.act}-${f.actStage}`, f.count, shareText({ count: f.count, total: counted })]),
  ));
  parts.push('', '落ちたときの敵の種類と回数:', '');
  parts.push(enemies.length === 0 ? NONE : tableText(
    ['敵', '初めて落ちたとき', '落ちた後'],
    enemies.map((e) => [RULES.enemies[e.id].name, e.first || NONE, e.after || NONE]),
  ));
  return parts.join('\n');
}

/**
 * ステージの行の一組のセル。
 * @param {import('./totals.mjs').StageGroup} group 数字
 * @returns {string[]} 回数・落ちた割合・減った城の HP・ターン数・激昂（回数が0なら全部「—」）
 */
function groupCells(group) {
  if (group.count === 0) return [NONE, NONE, NONE, NONE, NONE];
  return [`${group.count}`, percentText(group.fell), percentText(group.lost), numberText(group.turns), percentText(group.rage)];
}

/**
 * 遊び手ごとの「ステージごと」。
 * @param {import('./totals.mjs').StyleTotals} totals 数字
 * @returns {string} 文と表
 */
function stagesText({ stages, skippedContinued }) {
  const headers = ['戦った回数', '落ちた割合', '減った城の HP', 'ターン数', '激昂'];
  const parts = [
    '### ステージごと',
    '',
    '前＝初めて落ちるまで（落ちたステージを含む）、後＝落ちた後。',
    '',
    tableText(
      ['通し', 'ACT-ステージ', ...headers.map((h) => `前: ${h}`), ...headers.map((h) => `後: ${h}`)],
      stages.map((s) => [s.stage, `${s.act}-${s.actStage}`, ...groupCells(s.before), ...groupCells(s.after)]),
    ),
  ];
  if (skippedContinued > 0) parts.push('', `変身の後だけの戦い ${skippedContinued} 行は、「後」に数えていない。`);
  return parts.join('\n');
}

/**
 * 遊び手ごとの「英雄」。
 * @param {import('./totals.mjs').StyleTotals} totals 数字
 * @returns {string} 表と、始めの英雄（見習い勇者）の文
 */
function heroesText({ heroes, newbie }) {
  const spec = RULES.heroes[RULES.startHero.id];
  const forms = Object.values(spec.forms);
  return [
    '### 英雄（落ちた後を含む）',
    '',
    tableText(
      ['英雄', '連れたステージの数', '放った回数'],
      heroes.map((h) => [RULES.heroes[h.id].name, h.stages || NONE, h.releases || NONE]),
    ),
    '',
    `- ${spec.name}の最後の強さ: 平均 ${numberText(newbie.powerMean)}、最大 ${newbie.powerMax ?? NONE}`,
    `- ${forms[0].name}になった回の割合: ${shareText(newbie.brave)}`,
    `- 強さが ${forms.at(-1).power.max} に届いた回の割合: ${shareText(newbie.maxed)}`,
  ].join('\n');
}

/**
 * 終わりの、回数の合計と、打ち切り・Error の一覧と、順の一覧にない効き方。
 * @param {import('./totals.mjs').StyleTotals[]} details 性格ごとの数字
 * @param {readonly import('./run.mjs').RunRow[]} runRows 通しの行
 * @param {readonly string[]} unknownEffects 順の一覧にない効き方の名前
 * @returns {string} 文
 */
function endText(details, runRows, unknownEffects) {
  const isCompare = details.length > 1;
  const parts = ['## 回数の合計', ''];
  for (const { style, counts } of details) {
    parts.push(`- ${styleName(style, isCompare)}: クリア ${counts.clear} ＋ 落ちた ${counts.fell} ＋ 打ち切り ${counts.cutoff} ＋ Error ${counts.error} ＝ ${counts.runs} 回`);
  }
  const failures = runRows.filter((run) => run.status === 'cutoff' || run.status === 'error');
  if (failures.length > 0) {
    parts.push('', '## 打ち切り・Error（上のほかの数字には入れていない）', '');
    for (const run of failures) {
      const kind = run.status === 'cutoff' ? '打ち切り' : `Error: ${run.errorMessage.replace(/\s+/g, ' ')}`;
      parts.push(`- 攻守 ${run.bias}・種 ${run.seed}・ステージ ${run.errorStage ?? NONE}・ターン ${run.errorTurn ?? NONE}・${kind}`);
    }
  }
  if (unknownEffects.length > 0) {
    parts.push('', `3択の順の一覧にない効き方（一番後ろとして扱った）: ${unknownEffects.join('、')}`);
  }
  return parts.join('\n');
}

/**
 * 標準出力に出す全文。
 * @param {Object} result 出す物
 * @param {import('./args.mjs').Conditions} result.conditions 条件
 * @param {import('./totals.mjs').CompareTotals[]} result.compare 比べの表の数字
 * @param {import('./totals.mjs').StyleTotals[]} result.details 遊び手ごとの数字（`compare` と同じ順）
 * @param {readonly import('./run.mjs').RunRow[]} result.runRows 通しの行（打ち切り・Error の一覧に使う）
 * @param {readonly string[]} result.unknownEffects 順の一覧にない効き方の名前
 * @returns {string} Markdown の全文（終わりは改行）
 */
export function reportText({ conditions, compare, details, runRows, unknownEffects }) {
  const isCompare = details.length > 1;
  const blocks = [conditionsText(conditions), compareText(compare)];
  for (const totals of details) {
    blocks.push(`## ${styleName(totals.style, isCompare)}`, overallText(totals), stagesText(totals), heroesText(totals));
  }
  blocks.push(endText(details, runRows, unknownEffects));
  return `${blocks.join('\n\n')}\n`;
}
