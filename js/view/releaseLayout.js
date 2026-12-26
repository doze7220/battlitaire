/**
 * 責務: 放つ演出の配置（放った札の矩形・区切りごとの合体する位置と飛ぶ先・玉の大きさ・弧の持ち上がり・式の向きと幅・4スートそろいの文字と玉）を、`layout.js` の配置の矩形から求める。
 * 分かれる玉の2つ目の飛ぶ先に引く、陣地ごとの中心も持つ。状態は変えず、ルール層は import しない。
 */

/** 小さい玉の直径の、カードの幅に対する割合。試遊で決め直す。 */
export const ORB_SMALL_RATIO = 0.35;

/** 大きい玉の直径の、カードの幅に対する割合。試遊で決め直す。 */
export const ORB_BIG_RATIO = 0.6;

/** 弾けて広がり切ったときの直径の、大きい玉に対する割合。試遊で決め直す。 */
export const ORB_BURST_RATIO = 1.6;

/** 列の画面上の上端（[0] の札の上端）と、一番下の区切りの大きい玉の下端の間（px）。試遊で決め直す。 */
export const ORB_MERGE_GAP = 12;

/** 区切りの合体する位置どうしの縦の間隔の上限（px）。試遊で決め直す。 */
export const ORB_SEGMENT_STEP = 56;

/** 飛ぶ弧の持ち上がり（px）。試遊で決め直す。 */
export const ORB_ARC_RISE = 80;

/** 4スートそろいの玉どうしの横の間隔（px）。試遊で決め直す。 */
export const ALL_SUITS_ORB_STEP = 40;

/** 4スートそろいの文字の中心が、玉の列の中心（一番下の合体位置）より上にある量（px）。試遊で決め直す。 */
export const ALL_SUITS_LABEL_DY = 44;

/** 4スートそろいの文字の最大の幅（px）。 */
export const ALL_SUITS_LABEL_MAX_W = 180;

/** 4スートそろいの文字・玉の列が、画面の左右の端から空ける間（px）。 */
export const ALL_SUITS_EDGE = 8;

/** 2列以上を同時に放つとき、列の受け持つ幅から引いて式と4スートそろいの幅の上限にする間（px）。 */
export const SIDE_BY_SIDE_GAP = 8;

/**
 * 放つ演出の配置。
 * @typedef {Object} ReleaseGeometry
 * @property {Array<{x: number, y: number, w: number, h: number}>} cardRects 放った札の矩形（下から順）
 * @property {Array<{x: number, y: number}>} mergePoints 区切りごとの合体する位置（玉の中心。下の区切りから順）
 * @property {Array<{x: number, y: number}>} targets 区切りごとの飛ぶ先（玉の中心。下の区切りから順）
 * @property {Object<string, {x: number, y: number}>} campTargets 陣地のゲージ → 玉の中心（分かれる玉の2つ目の飛ぶ先。`targets` にないゲージも引ける）
 * @property {number} smallSize 小さい玉の直径
 * @property {number} bigSize 大きい玉の直径
 * @property {number} burstSize 弾けて広がり切ったときの直径
 * @property {number} smallBurstSize 小さい玉（4スートそろいの玉・束に効く英雄の光）が弾けて広がり切ったときの直径
 * @property {number} arcRise 飛ぶ弧の持ち上がり
 * @property {(1|-1|0)} labelDir 式を出す向き（1 は玉の右、-1 は左、0 は玉の中央に重ねる）
 * @property {number|null} labelMaxW 式の最大の幅（2列以上を同時に放つときだけ。それ以外は null で幅を限らない）
 * @property {{label: {x: number, y: number, maxW: number}, starts: Array<{x: number, y: number}>, targets: Array<{x: number, y: number}>}|null} allSuits 4スートそろいの配置（文字の中心と最大の幅・玉の現れる位置と飛ぶ先。玉は `bonusGauges` の順。そろわないときは null）
 */

/**
 * 矩形の中心を返す。
 * @param {{x: number, y: number, w: number, h: number}} r 矩形
 * @returns {{x: number, y: number}} 中心
 */
function centerOf(r) {
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/**
 * 放つ演出の配置を求める。
 * `sideBySide` は、同じ瞬間に2列以上を放つ（放つ結果が2件以上の）ときだけ真にする。玉の横に式を出すと隣の列の式と重なるので、
 * 式を玉の中央に重ね、式・4スートそろいの文字・4スートそろいの玉の間隔を列の受け持つ幅に収める。
 * @param {import('./layout.js').Layout} layout 画面の配置
 * @param {number} columnIndex 放った列の番号
 * @param {number} cardCount 放った札の枚数
 * @param {(string|null)[]} segmentGauges 玉ごとのゲージ（放った札の順の区切り・英雄・効き目の玉。`ReleaseResult.sequence` の `gauge`。`null` は城へ飛ぶ効き目の玉。ただし束に効く玉（`toBundle` が真）は `null` でも城へ飛ばず、求めた `targets` は使わない）
 * @param {string} coinGauge 金貨のゲージの識別子（陣地のない区切りのうち、最上部の金貨のゲージへ飛ぶもの）
 * @param {string[]} [bonusGauges] 4スートそろいの玉ごとのゲージ名（そろわないときは空。省くと空）
 * @param {boolean} [sideBySide] 列の受け持つ幅に収めるか（省くと false）
 * @returns {ReleaseGeometry} 放つ演出の配置
 * @throws {Error} 陣地（`layout.battle.troops.camps`）になく、金貨のゲージ（coinGauge）でもない区切り・玉があるとき
 */
export function releaseGeometry(layout, columnIndex, cardCount, segmentGauges, coinGauge, bonusGauges = [], sideBySide = false) {
  const cardRects = layout.columnCardRects(columnIndex, cardCount);
  const col = layout.columns[columnIndex];
  const cardW = layout.card.w;
  const smallSize = cardW * ORB_SMALL_RATIO;
  const bigSize = cardW * ORB_BIG_RATIO;
  const burstSize = bigSize * ORB_BURST_RATIO;

  const centerX = col.x + cardW / 2;
  const minY = layout.sections.solitaire.y + bigSize / 2;
  const baseY = Math.max(minY, col.y - ORB_MERGE_GAP - bigSize / 2);
  const n = segmentGauges.length;
  const step = n <= 1 ? 0 : Math.min(ORB_SEGMENT_STEP, Math.max(0, (baseY - minY) / (n - 1)));

  const mergePoints = [];
  const targets = [];
  for (let s = 0; s < n; s++) {
    mergePoints.push({ x: centerX, y: baseY - s * step });
    targets.push(flyTarget(layout, segmentGauges[s], coinGauge));
  }

  const labelMaxW = sideBySide ? col.slotW - SIDE_BY_SIDE_GAP : null;
  const sideDir = centerX < layout.screen.width / 2 ? 1 : -1;
  const labelDir = sideBySide ? 0 : sideDir;
  return {
    cardRects,
    mergePoints,
    targets,
    campTargets: Object.fromEntries(Object.entries(layout.battle.troops.camps).map(([gauge, rect]) => [gauge, centerOf(rect)])),
    smallSize,
    bigSize,
    burstSize,
    smallBurstSize: smallSize * ORB_BURST_RATIO,
    arcRise: ORB_ARC_RISE,
    labelDir,
    labelMaxW,
    allSuits: allSuitsGeometry(layout, centerX, baseY, smallSize, bonusGauges, coinGauge, labelMaxW),
  };
}

/**
 * 4スートそろいの文字と玉の配置を求める。そろわないとき（`bonusGauges` が空）は null。
 * @param {import('./layout.js').Layout} layout 画面の配置
 * @param {number} centerX 放った列の中心 x
 * @param {number} baseY 一番下の合体位置の y（玉の列の中心 y）
 * @param {number} smallSize 小さい玉の直径
 * @param {string[]} bonusGauges 玉ごとのゲージ名
 * @param {string} coinGauge 金貨のゲージの識別子
 * @param {number|null} fitW 文字と玉の列を収める幅（null は限らない）
 * @returns {{label: {x: number, y: number, maxW: number}, starts: Array<{x: number, y: number}>, targets: Array<{x: number, y: number}>}|null} 配置
 */
function allSuitsGeometry(layout, centerX, baseY, smallSize, bonusGauges, coinGauge, fitW) {
  const n = bonusGauges.length;
  if (n === 0) return null;
  const maxW = fitW === null ? ALL_SUITS_LABEL_MAX_W : Math.min(ALL_SUITS_LABEL_MAX_W, fitW);
  const orbStep = fitW === null || n === 1 ? ALL_SUITS_ORB_STEP : Math.min(ALL_SUITS_ORB_STEP, (fitW - smallSize) / (n - 1));
  const rowHalf = ((n - 1) * orbStep) / 2 + smallSize / 2;
  const half = Math.max(maxW / 2, rowHalf);
  const lo = ALL_SUITS_EDGE + half;
  const x = Math.min(Math.max(centerX, lo), layout.screen.width - lo);
  return {
    label: { x, y: baseY - ALL_SUITS_LABEL_DY, maxW },
    starts: bonusGauges.map((_, k) => ({ x: x + (k - (n - 1) / 2) * orbStep, y: baseY })),
    targets: bonusGauges.map((gauge) => flyTarget(layout, gauge, coinGauge)),
  };
}

/**
 * ゲージごとの飛ぶ先（玉の中心）を求める。`null` なら城の絵の中心、陣地があればその中心、金貨のゲージなら金貨の棒の中心。
 * @param {import('./layout.js').Layout} layout 画面の配置
 * @param {string|null} gauge ゲージの識別子（`null` は城）
 * @param {string} coinGauge 金貨のゲージの識別子
 * @returns {{x: number, y: number}} 飛ぶ先
 * @throws {Error} 陣地になく、金貨のゲージでもないとき
 */
function flyTarget(layout, gauge, coinGauge) {
  if (gauge === null) return centerOf(layout.battle.castle);
  const camps = layout.battle.troops.camps;
  if (Object.prototype.hasOwnProperty.call(camps, gauge)) return centerOf(camps[gauge]);
  if (gauge !== coinGauge) throw new Error(`releaseGeometry: 飛ぶ先のないゲージ ${gauge}`);
  return centerOf(layout.battle.topGauges.coinBar);
}
