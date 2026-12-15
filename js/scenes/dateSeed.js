/**
 * 責務: Engine.today() で読んだ今日の日付から、敵の並びを決める種（整数）を作ること。日付を読むのはこのファイルだけで、時間の経過（動き・待ち）には使わない。
 * シーンの補助（Scene を継承しない）。todaySeed を呼ぶのは js/main.js の createBoard だけ。seedOfDate は開発用の tools/listStages.mjs も呼ぶ。
 */
import { Engine } from 'oz';

/**
 * 日付から種を作る（年×10000＋月×100＋日。Engine.today() の形の日付を受ける。例: 2026年11月25日 → 20261125）。純粋。
 * @param {{year: number, month: number, day: number}} date 日付（month は 1〜12。Engine.today() の戻り値の形）
 * @returns {number} 種（整数）
 */
export function seedOfDate(date) {
  return date.year * 10000 + date.month * 100 + date.day;
}

/**
 * 今日の日付から種を作る（端末の日付を Engine.today() で読むのはここだけ。時間の経過には使わない）。
 * @returns {number} 今日の種（整数）
 */
export function todaySeed() {
  return seedOfDate(Engine.today());
}
