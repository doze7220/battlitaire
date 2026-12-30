/**
 * 敵の攻撃の段の並びに、打撃の段の前の駆け寄りの段と、最後の打撃の後の戻りの段を差し込む。
 * 段の並びを組み替えるだけで、時刻・見た目は求めない。打撃の段の的の決め方の表も持つ（メテオの岩も使う）。描画も状態の変更もしない。
 */

/**
 * 打撃の段の種類 → その段の駆け寄りの行き先を返す関数。`strikeIntercept` は打たれる兵の種類（段の `gauge`）。守りで防いだ `strikeCastle`（段の `guarded`）は城の置き場所ではなく守りのドームの縁 `'guard'`。`strikeBulwark` は先頭で受け止める勇者の前 `'bulwark'`。
 * 駆け寄り（`insertDashSteps`）とメテオの岩（`meteorFallShow.js`）が同じ決め方を使う。表にある種類が打撃の段。
 * @type {Readonly<Record<string, function(import('./battleSteps.js').BattleStep): string>>}
 */
export const STRIKE_TARGETS = Object.freeze({
  strikeBulwark: () => 'bulwark',
  strikeBlock: () => 'defense',
  strikeCastle: (step) => (step.guarded === true ? 'guard' : 'castle'),
  strikeIntercept: (step) => step.gauge,
});

/**
 * 打撃の段（`strikeBulwark`・`strikeBlock`・`strikeCastle`・`strikeIntercept`）の前に駆け寄りの段、最後の打撃の後に戻りの段を差し込んだ新しい並びを返す。
 * 打撃の段ごとに、その的の前へ駆け寄りを1つ入れる（`strikeIntercept` は打たれる兵の種類の前、`strikeBulwark` は受け止める勇者の前、`strikeBlock` は防御の兵の前、`strikeCastle` は城の置き場所（守りで防いだ打撃は守りのドームの縁）まで詰める。例: 強襲は 修理の兵 → 剣の兵 → 城 の順）。直前の打撃の段と同じ的の打撃には、駆け寄りを足さない（もうその的の前にいる。罠が受ける段・弓兵が受ける段・結界の段は、どれも縁になる）。
 * 城が落ちたとき（`lost`）は戻りの段を入れない。打撃がなければ並びをそのまま返す。
 * 打撃・自軍の突撃・修理は、駆け寄り・戻りが終わった後に始まる。
 * @param {import('./battleSteps.js').BattleStep[]} steps 段の並び（書き換えない）
 * @param {boolean} lost 城が落ちるか
 * @returns {import('./battleSteps.js').BattleStep[]} 差し込んだ後の新しい並び（打撃がないときは渡された並びをそのまま返す）
 */
export function insertDashSteps(steps, lost) {
  let lastStrike = -1;
  steps.forEach((step, index) => {
    if (Object.prototype.hasOwnProperty.call(STRIKE_TARGETS, step.type)) lastStrike = index;
  });
  if (lastStrike < 0) return steps;
  /** @type {import('./battleSteps.js').BattleStep[]} */
  const out = [];
  /** @type {string|null} 直前の打撃の段の的（まだ打撃がなければ null） */
  let target = null;
  steps.forEach((step, index) => {
    if (Object.prototype.hasOwnProperty.call(STRIKE_TARGETS, step.type)) {
      const to = STRIKE_TARGETS[step.type](step);
      if (to !== target) out.push({ type: 'dash', amount: 0, to });
      target = to;
    }
    out.push(step);
    if (index === lastStrike && !lost) out.push({ type: 'dashBack', amount: 0 });
  });
  return out;
}
