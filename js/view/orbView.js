/**
 * 放つ演出の見た目（玉に変わる前の札・スートの色（英雄の玉・効き目の玉は英雄の色）の光の玉・弾ける玉・区切りの式（英雄の玉は「英雄 N」、効き目の玉の文字は束の精鋭の確率「精鋭 N%」か本人の金貨「金貨 +N」か追加の兵「援軍 +N」だけ、英雄の足し分は「(+N)」、上乗せは「→ N」）の文字・4スートそろいの文字・消える兵の「−N」の印）を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。
 */
import { NO_FACE, drawCardFace } from './cardView.js';
import { suitLook } from './suitStyle.js';
import { heroLook } from './heroStyle.js';
import { releaseFormulaText, heroFormulaText, eliteChanceText, mintFormulaText, recruitFormulaText, allSuitsText, vanishCountText } from './battleText.js';

/** 玉の中心の色（白に近い色）。 */
const ORB_CORE_COLOR = '#fffbe8';
/** 玉の中間の色（スートの色）を置く位置（半径に対する割合 0〜1）。試遊で決め直す。 */
const ORB_COLOR_STOP = 0.55;
/** 玉の縁の色（透明）。 */
const ORB_EDGE_COLOR = 'rgba(0, 0, 0, 0)';
/** 式の文字のフォント。試遊で決め直す。 */
const FORMULA_FONT = 'bold 24px sans-serif';
/** 式の文字と玉の縁の間の余白（px）。 */
const FORMULA_PAD = 8;
/** 式の文字の縁取りの色。 */
const FORMULA_STROKE = '#222222';
/** 式の文字の縁取りの太さ（px）。 */
const FORMULA_STROKE_W = 4;
/** 式の文字の塗りの色。 */
const FORMULA_COLOR = '#ffffff';
/** 4スートそろいの文字のフォント。試遊で決め直す。 */
const ALL_SUITS_FONT = 'bold 32px sans-serif';
/** 4スートそろいの文字の縁取りの太さ（px）。 */
const ALL_SUITS_STROKE_W = 6;
/** 4スートそろいの文字の塗りの色。 */
const ALL_SUITS_COLOR = '#ffe680';
/** 消える兵の「−N」の印のフォント。試遊で決め直す。 */
const VANISH_FONT = 'bold 22px sans-serif';
/** 消える兵の「−N」の印の縁取りの太さ（px）。 */
const VANISH_STROKE_W = 4;
/** 消える兵の「−N」の印の塗りの色（灰色。石像の灰色に合わせる）。 */
const VANISH_COLOR = '#b8b8b8';

/**
 * 式1つの文字を選ぶ。英雄の玉（`heroPower`）は「英雄 N」、束の精鋭の確率（`elitePercent`）は「精鋭 N%」、英雄本人の金貨（`mint`）は「金貨 +N」、追加の兵（`recruits`）は「援軍 +N」、ほかは区切りの式。
 * @param {{sum: number, bonus: number, amount: number, base?: number|null, heroPower?: number|null, elitePercent?: number|null, mint?: number|null, recruits?: number|null, heroBonus?: number}} formula 式の見た目
 * @returns {string} 画面に出す文字
 */
function formulaTextOf(formula) {
  if ((formula.heroPower ?? null) !== null) return heroFormulaText(formula.heroPower);
  if ((formula.elitePercent ?? null) !== null) return eliteChanceText(formula.elitePercent);
  if ((formula.mint ?? null) !== null) return mintFormulaText(formula.mint);
  if ((formula.recruits ?? null) !== null) return recruitFormulaText(formula.recruits);
  return releaseFormulaText(formula.sum, formula.bonus, formula.amount, formula.base ?? null, formula.heroBonus ?? 0);
}

/**
 * 列の位置に描く札（玉に変わる前の札と、中央へ動き始める前の玉にならない待つ札）を元の矩形のまま表で描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{card: *, x: number, y: number, w: number, h: number, hero?: import('../rules/heroes.js').JokerHero|null}[]} cards 描く札（OrbCardLook の配列。`hero` があれば `faceOf` の値の `hero` より優先する）
 * @param {(card: import('../rules/card.js').Card) => import('./cardView.js').CardFaceValues} [faceOf] 札 → 札の表に出す値（既定は NO_FACE を返す）
 * @returns {void}
 */
export function drawReleaseCards(ctx, cards, faceOf = () => NO_FACE) {
  for (const c of cards) {
    const face = faceOf(c.card);
    const hero = c.hero ?? null;
    drawCardFace(ctx, c.x, c.y, c.w, c.h, c.card, hero === null ? face : { ...face, hero });
  }
}

/**
 * 玉（スートの色の光。英雄の玉・効き目の玉は英雄の色）と、式の文字（英雄の玉は「英雄 N」。`elitePercent` があれば「精鋭 N%」、`mint` があれば「金貨 +N」、`recruits` があれば「援軍 +N」。区切りの式は、英雄の足し分があれば「(+N)」、上乗せがあれば末尾に「→ N」）を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{orbs: {suit: string|null, hero?: string|null, x: number, y: number, size: number, alpha: number}[],
 *   formulas: {sum: number, bonus: number, amount: number, base?: number|null, heroPower?: number|null, elitePercent?: number|null, mint?: number|null, recruits?: number|null, heroBonus?: number, x: number, y: number, gap: number, dir: number, maxW?: number|null}[],
 *   labels: {suitCount: number, amount: number, x: number, y: number, maxW: number, scale: number, alpha: number}[],
 *   vanishes?: {x: number, y: number, amount: number, alpha: number}[]}} look
 *   描く見た目（ReleaseLook のうち orbs と formulas と labels と vanishes。`orbs` の `hero` があればその英雄の色で描く。`formulas` の `base` は上乗せ前の量で、あれば式に「→ N」が付く。`formulas` の `elitePercent` は束の精鋭の確率で、あれば式の代わりに「精鋭 N%」を出す（null・省略なら出さない）。`formulas` の `mint` は英雄本人の金貨の量で、あれば式の代わりに「金貨 +N」を出す（null・省略なら出さない）。`formulas` の `recruits` は追加の兵の数で、あれば式の代わりに「援軍 +N」を出す（null・省略なら出さない）。`formulas` の `heroBonus` は合計に含まれる英雄の足し分で、1 以上なら「(+N)」が付く（省略は 0）。`formulas` の `dir` が 0 なら玉の中心に中央ぞろえで重ねる。`maxW` は式の最大の幅で、null・省略なら限らない。vanishes は消える兵の「−N」の印で、省く・空なら何も描かない）
 * @returns {void}
 */
export function drawReleaseOrbs(ctx, look) {
  for (const o of look.orbs) {
    const r = o.size / 2;
    ctx.save();
    ctx.globalAlpha = o.alpha;
    const grad = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, r);
    grad.addColorStop(0, ORB_CORE_COLOR);
    grad.addColorStop(ORB_COLOR_STOP, (o.hero ?? null) !== null ? heroLook(o.hero).orbColor : suitLook(o.suit).color);
    grad.addColorStop(1, ORB_EDGE_COLOR);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of look.formulas) {
    ctx.save();
    ctx.font = FORMULA_FONT;
    ctx.textAlign = f.dir > 0 ? 'left' : f.dir < 0 ? 'right' : 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = FORMULA_STROKE_W;
    ctx.strokeStyle = FORMULA_STROKE;
    ctx.fillStyle = FORMULA_COLOR;
    const text = formulaTextOf(f);
    const tx = f.x + f.dir * (f.gap + FORMULA_PAD);
    // 幅の引数に null を渡すと幅 0 とみなされて文字が消えるので、限らないときは引数を渡さない
    const widthArgs = (f.maxW ?? null) === null ? [] : [f.maxW];
    ctx.strokeText(text, tx, f.y, ...widthArgs);
    ctx.fillText(text, tx, f.y, ...widthArgs);
    ctx.restore();
  }
  for (const l of look.labels) {
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.scale(l.scale, l.scale);
    ctx.globalAlpha = l.alpha;
    ctx.font = ALL_SUITS_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = ALL_SUITS_STROKE_W;
    ctx.strokeStyle = FORMULA_STROKE;
    ctx.fillStyle = ALL_SUITS_COLOR;
    const text = allSuitsText(l.suitCount, l.amount);
    ctx.strokeText(text, 0, 0, l.maxW);
    ctx.fillText(text, 0, 0, l.maxW);
    ctx.restore();
  }
  for (const v of look.vanishes ?? []) {
    ctx.save();
    ctx.globalAlpha = v.alpha;
    ctx.font = VANISH_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = VANISH_STROKE_W;
    ctx.strokeStyle = FORMULA_STROKE;
    ctx.fillStyle = VANISH_COLOR;
    const text = vanishCountText(v.amount);
    ctx.strokeText(text, v.x, v.y);
    ctx.fillText(text, v.x, v.y);
    ctx.restore();
  }
}
