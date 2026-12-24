/**
 * 責務: ルールのカテゴリ（敵の組ごとに重ねた領域。元に戻すボタン・城・★の抽選・激昂の組と、その敵の組）を DEBUG タブに足し、
 * 盤面のデバッグの口につなぐ。スライダーの範囲の表を持つ。ルール層は import せず、値の変更は debug の操作の口でだけ行う。
 */
import { debugRuleLayout } from '../view/debugLayout.js';
import { DEBUG_TEXT, ruleItemText, ruleGroupText, percentText, wholePercentText } from '../view/debugText.js';

/**
 * ルールの値の種類ごとのスライダーの範囲と刻み。
 * DEBUG タブのスライダーの範囲で、ルールの値ではない。試遊で決め直す値。
 * 定数の表（`js/master/constants.js`）・敵の基本データの表（`js/master/enemies.js`）・敵のスキルデータの表（`js/master/enemySkills.js`）・★の抽選の表（`js/master/enemyPoolDraws.js`）の値を範囲の外にしたら見直す（敵の最大 HP は刻み 1 で、奇数の値も選べる。激昂の上がる量は刻み 10 で、表示の倍率が小数第1位に収まる）。
 * @type {Readonly<Record<string, Readonly<{ min: number, max: number, step: number }>>>}
 */
export const RULE_SLIDERS = Object.freeze({
  castleMaxHp: Object.freeze({ min: 5, max: 200, step: 5 }),
  enemyMaxHp: Object.freeze({ min: 2, max: 300, step: 1 }),
  defense: Object.freeze({ min: 0, max: 20, step: 1 }),
  amount: Object.freeze({ min: 0, max: 50, step: 1 }),
  chance: Object.freeze({ min: 0, max: 1, step: 0.05 }),
  percent: Object.freeze({ min: 0, max: 100, step: 5 }),
  risePercent: Object.freeze({ min: 0, max: 50, step: 1 }),
  rageTurn: Object.freeze({ min: 1, max: 30, step: 1 }),
  rageStep: Object.freeze({ min: 0, max: 100, step: 10 }),
  windupTurns: Object.freeze({ min: 1, max: 3, step: 1 }),
  windupPercent: Object.freeze({ min: 5, max: 200, step: 5 }),
  chargeTurns: Object.freeze({ min: 1, max: 5, step: 1 }),
  confuseTurns: Object.freeze({ min: 1, max: 6, step: 1 }),
  fortifyTurns: Object.freeze({ min: 1, max: 6, step: 1 }),
  fortifyCount: Object.freeze({ min: 1, max: 5, step: 1 }),
  takeoffTurns: Object.freeze({ min: 1, max: 6, step: 1 }),
  glintTurns: Object.freeze({ min: 1, max: 6, step: 1 }),
  braceTurns: Object.freeze({ min: 1, max: 6, step: 1 }),
  singTurns: Object.freeze({ min: 1, max: 6, step: 1 }),
  beguileCount: Object.freeze({ min: 1, max: 6, step: 1 }),
  burrowCount: Object.freeze({ min: 1, max: 30, step: 1 }),
  burrowPower: Object.freeze({ min: 1, max: 10, step: 1 }),
  burn: Object.freeze({ min: 0, max: 10, step: 1 }),
  siegeHp: Object.freeze({ min: 1, max: 60, step: 1 }),
  siegePower: Object.freeze({ min: 1, max: 60, step: 1 }),
  siegeTurns: Object.freeze({ min: 1, max: 6, step: 1 }),
  theftDamagePer: Object.freeze({ min: 1, max: 20, step: 1 }),
  theftMax: Object.freeze({ min: 0, max: 5, step: 1 }),
  chantRestTurns: Object.freeze({ min: 0, max: 6, step: 1 }),
  deathPercent: Object.freeze({ min: 50, max: 400, step: 10 }),
  revengeLastTurn: Object.freeze({ min: 1, max: 12, step: 1 }),
  meteorTurns: Object.freeze({ min: 1, max: 6, step: 1 }),
  meteorPower: Object.freeze({ min: 5, max: 100, step: 5 }),
  studyMax: Object.freeze({ min: 1, max: 10, step: 1 }),
  emberCount: Object.freeze({ min: 1, max: 20, step: 1 }),
  emberMax: Object.freeze({ min: 1, max: 40, step: 1 }),
  learnedPer: Object.freeze({ min: 0, max: 5, step: 1 }),
});

/**
 * ルールの値の種類ごとの、スライダーの値の文字の付け方（表にない種類は `Ui` の既定の文字）。
 * @type {Readonly<Record<string, (v: number) => string>>}
 */
const RULE_FORMATS = Object.freeze({
  chance: percentText,
  percent: wholePercentText,
  risePercent: wholePercentText,
  rageStep: wholePercentText,
  windupPercent: wholePercentText,
  deathPercent: wholePercentText,
});

/**
 * 1体のポイントの刻みに合わせたスライダーの範囲を求める。unit が null か 1 なら範囲のまま。
 * 2 以上なら刻みは `unit × ceil(step / unit)`、最小・最大はその刻みの倍数に寄せる（奇数を選べない）。
 * @param {{ min: number, max: number, step: number }} range 種類ごとの範囲
 * @param {number|null} unit 1体のポイントの刻み
 * @returns {{ min: number, max: number, step: number }} 範囲と刻み
 */
function unitRange(range, unit) {
  if (unit === null || unit <= 1) return range;
  const step = unit * Math.ceil(range.step / unit);
  return {
    min: Math.ceil(range.min / step) * step,
    max: Math.floor(range.max / step) * step,
    step,
  };
}

/**
 * ルールの値のスライダーを1本足す。項目名の横に効く時期の文字を出す。
 * @param {object} area スクロールする領域のオブジェクト
 * @param {object} debug 盤面のデバッグの口（BoardDebug）
 * @param {string} id 項目の識別子
 * @param {object} rect スライダーの矩形
 * @returns {void}
 */
function addRuleSlider(area, debug, id, rect) {
  const info = debug.ruleItemInfo(id);
  const base = RULE_SLIDERS[info.kind];
  if (!base) throw new Error(`unknown rule kind: ${info.kind}`);
  const range = unitRange(base, info.unit);
  const spec = {
    ...rect,
    label: () => ruleItemText(info.name, debug.ruleTiming(id), info.act),
    min: range.min,
    max: range.max,
    step: range.step,
    read: () => debug.ruleValue(id),
    write: (v) => debug.setRuleValue(id, v),
  };
  const format = RULE_FORMATS[info.kind];
  if (format) spec.format = format;
  area.addSlider(spec);
}

/**
 * 領域1つに、ルールの値の並び（元に戻すボタン、渡された組の並びの見出しとスライダー）を足す。
 * 組の見出しは、敵の組は敵の名前、城・★の抽選・激昂は `ruleGroupText` の文字。
 * @param {object} area スクロールする領域のオブジェクト
 * @param {object} debug 盤面のデバッグの口（BoardDebug）
 * @param {{ group: string, enemyName: string|null, itemIds: string[] }[]} groups 足す組の並び（`debug.ruleGroups()` の一部）
 * @returns {void}
 */
function addRuleGroups(area, debug, groups) {
  const layout = debugRuleLayout(groups.map((g) => g.itemIds.length));

  area.addButton({
    ...layout.resetButton,
    label: DEBUG_TEXT.rulesReset,
    onPress: () => debug.resetRuleValues(),
  });
  groups.forEach((group, i) => {
    const placed = layout.groups[i];
    area.addValue({
      ...placed.heading,
      label: group.enemyName ?? ruleGroupText(group.group),
      read: () => '',
    });
    group.itemIds.forEach((id, j) => addRuleSlider(area, debug, id, placed.sliders[j]));
  });
}

/**
 * ルールのカテゴリを DEBUG タブに足す。敵の組ごとに領域を1つずつ作って同じ矩形に重ね、
 * 各領域は「敵でない組（城・★の抽選・激昂）+ その敵の組」を持つ。
 * 1本の領域の中で部品ごとに `visible` を切り替えると、隠した組も中身の高さに数えられて
 * 空いた余白をスクロールすることになる（敵の組の項目の数は差が大きい）ので、領域ごと切り替える。
 * 敵の組の `group` は `debug.enemyTypeId()` と同じ値。どの敵の組にも当たらない敵のために、
 * 敵でない組だけの領域も1つ足す。敵でない組のスライダーは領域ごとに作られるが、
 * どれも同じ `debug.ruleValue`・`setRuleValue` につなぐので値は1つ。
 * 各領域の `visible` は `draw` から呼ばれるので、読むだけで状態を変えない。
 * @param {object} tab DEBUG タブのオブジェクト
 * @param {object} debug 盤面のデバッグの口（BoardDebug）
 * @param {object} areaRect カテゴリの領域の矩形（`createDebugLayout` の `area`）
 * @param {() => boolean} shown ルールのカテゴリが選ばれているかを返す関数（読むだけ）
 * @returns {void}
 */
export function addRuleCategory(tab, debug, areaRect, shown) {
  const all = debug.ruleGroups();
  const common = all.filter((g) => g.enemyName === null);
  const enemies = all.filter((g) => g.enemyName !== null);
  enemies.forEach((enemy) => {
    const area = tab.addScroll({
      ...areaRect,
      visible: () => shown() && debug.enemyTypeId() === enemy.group,
    });
    addRuleGroups(area, debug, [...common, enemy]);
  });
  const rest = tab.addScroll({
    ...areaRect,
    visible: () => shown() && !enemies.some((g) => g.group === debug.enemyTypeId()),
  });
  addRuleGroups(rest, debug, common);
}
