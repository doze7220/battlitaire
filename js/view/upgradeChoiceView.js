/**
 * 責務: 3択の画面（暗幕・表の種類ごとの見出しと色・候補（英雄の枠を含む）と、出すときは修理の札）を描く。ゲームを読んで描く文字の組み立て（model）も持つ。
 * 暗幕と見出し・板の描画と縁の色は、英雄をもらう画面（heroGiftView.js）にも貸す。状態は変えず、ルール層・anim は実行時に import しない（型の参照だけ）。
 */

import { roundRectPath } from './cardView.js';
import { UPGRADE_HEADING_TEXTS, UPGRADE_SLOT_TEXT, HERO_SLOT_TEXT, actBuffSlotText, upgradeTextOf, repairChoiceText, heroChoiceText } from './upgradeText.js';
import { heroGuideLines } from './heroText.js';

/**
 * 3択の画面の見え方（暗幕・札の縁・見出しの色）。
 * @typedef {Object} ChoiceLook
 * @property {string} backdropFill 暗幕の色（濃さは backdrop を掛ける）
 * @property {string} panelStroke 札の縁の色
 * @property {string} headingColor 見出しの文字の色
 */

/**
 * 3択の表の種類（`upgradeOffers` のキー）→ 見え方。ACT バフは金色系で通常の3択と見分ける。色は試遊で決め直す。
 * @type {Readonly<Record<string, Readonly<ChoiceLook>>>}
 */
const CHOICE_LOOKS = Object.freeze({
  normal: Object.freeze({ backdropFill: 'rgba(0, 0, 0, 0.72)', panelStroke: '#8a94a6', headingColor: '#f0f0f0' }),
  actBuff: Object.freeze({ backdropFill: 'rgba(28, 18, 0, 0.78)', panelStroke: '#e8b84a', headingColor: '#ffd24a' }),
});
/**
 * ★の付いた札（ACT バフ）の縁の色（★ → `panelStroke`）。色は試遊で決め直す。★を足すときはここに1行足す。
 * @type {Readonly<Record<number, string>>}
 */
const STAR_LOOKS = Object.freeze({ 1: '#a8c8e8', 2: '#ffd24a', 3: '#ff7ae0' });
/** 板・札の塗りの色。 */
const PANEL_FILL = 'rgba(16, 20, 28, 0.94)';
/** 板・札の縁の太さ。 */
const PANEL_LINE_WIDTH = 4;
/** 板・札の角の丸み。 */
const PANEL_RADIUS = 20;
/** 見出しのフォント。 */
const HEADING_FONT = 'bold 44px sans-serif';
/** 名前・札の見出しのフォント。 */
const TITLE_FONT = 'bold 34px sans-serif';
/** 説明のフォント。 */
const DETAIL_FONT = '28px sans-serif';
/** 枠の名前のフォント。 */
const SMALL_FONT = '24px sans-serif';
/** 文字の色。 */
const TEXT_COLOR = '#f0f0f0';
/** 枠の名前・説明の文字の色。 */
const SUB_COLOR = '#c8ccd4';
/** 札の見出しの後ろの金色の部分の色。 */
const ACCENT_COLOR = '#ffd24a';
/** 光の色（flash の濃さを掛ける）。 */
const FLASH_COLOR = '255, 255, 255';

/**
 * 3択の画面の描く内容（文字だけ。ゲームを読んで作る）。
 * @typedef {Object} UpgradeChoiceModel
 * @property {string} kind 3択の表の種類（`'normal'`・`'actBuff'`。見出しと色を引くキー）
 * @property {Array<{ slot: string, star: number|null, title: string, titleAccent: string, detail: string }>} cards 候補の札（slot は枠の名前の文字（★があれば「★★ ACT バフ」）、star は強化の設定の★（英雄の枠・道中の強化は null）、titleAccent は見出しの後ろの金色の文字で無ければ空）
 * @property {{ title: string, detail: string }|null} repair 修理の札（出さないときは null）
 */

/**
 * ゲームを読んで 3択の画面の描く内容を作る（状態は変えない。前後の値は game の preview を並べるだけ）。
 * 札の並びは `game.offerCards()` の順（`'hero'` は英雄の枠、番号は強化、`'repair'` は修理の札で `repair` に入れる）。
 * 英雄の枠の札は上限・次のレベルを数え直さず、`heroCard` の値を並べるだけ。
 * @param {{
 *   config: { upgrades: Object<string, { slot: string, star: number|null }>, heroes: Object<string, { name: string }> },
 *   upgradeOffer: {
 *     kind: string,
 *     choices: Array<{ id: string, value: number }>,
 *     heroCard: { id: string, raise: string, level: number, nextLevel: number }|null,
 *   },
 *   offerCards: () => Array<'hero'|'repair'|number>,
 *   upgradePreview: (id: string, value: number) => import('./upgradeText.js').UpgradePreviewLike,
 *   offersRepair: () => boolean,
 *   repairPreview: () => { amount: number, before: number, after: number },
 * }} game ゲーム
 * @returns {UpgradeChoiceModel} 描く内容
 */
export function upgradeChoiceModel(game) {
  const cards = game.offerCards()
    .filter((entry) => entry !== 'repair')
    .map((entry) => {
      if (entry === 'hero') {
        const hero = game.upgradeOffer.heroCard;
        const name = game.config.heroes[hero.id].name;
        const text = heroChoiceText(hero, name, heroGuideLines(hero.id)[0] ?? '');
        return { slot: HERO_SLOT_TEXT, star: null, title: text.title, titleAccent: '', detail: text.detail };
      }
      const c = game.upgradeOffer.choices[entry];
      const text = upgradeTextOf(c.id).choice(c.value, game.upgradePreview(c.id, c.value));
      const { slot, star } = game.config.upgrades[c.id];
      const slotText = star !== null ? actBuffSlotText(star) : (UPGRADE_SLOT_TEXT[slot] ?? slot);
      return { slot: slotText, star, title: text.title, titleAccent: text.titleAccent ?? '', detail: text.detail };
    });
  return {
    kind: game.upgradeOffer.kind,
    cards,
    repair: game.offersRepair() ? repairChoiceText(game.repairPreview()) : null,
  };
}

/**
 * 表の種類の板の縁の色を引く。
 * @param {string} kind 3択の表の種類（`'normal'`・`'actBuff'`）
 * @returns {string} 縁の色
 */
export function choicePanelStroke(kind) {
  return CHOICE_LOOKS[kind].panelStroke;
}

/**
 * 角の丸い板を塗って縁取る。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} r 矩形
 * @param {string} stroke 縁の色
 * @returns {void}
 */
export function drawPanel(ctx, r, stroke) {
  roundRectPath(ctx, r.x, r.y, r.w, r.h, PANEL_RADIUS);
  ctx.fillStyle = PANEL_FILL;
  ctx.fill();
  ctx.lineWidth = PANEL_LINE_WIDTH;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

/**
 * 札1枚（スライドのずれ・倍率・濃さ・光つき）を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, w: number, h: number }} rect 札の矩形
 * @param {import('./upgradeChoiceLayout.js').CardTextSpots} spots 札の中の文字の位置
 * @param {{ slot: string|null, title: string, titleAccent?: string, detail: string }} card 文字（titleAccent は見出しの後ろに続く金色の文字）
 * @param {{ enter: number, scale: number, flash: number, alpha: number }} item 見た目（UpgradeItemLook）
 * @param {number} slideDistance 札が入るときの右への最初のずれ
 * @param {string} stroke 札の縁の色
 * @returns {void}
 */
function drawCard(ctx, rect, spots, card, item, slideDistance, stroke) {
  const dx = (1 - item.enter) * slideDistance;
  ctx.save();
  ctx.globalAlpha = ctx.globalAlpha * item.alpha;
  ctx.translate(rect.x + rect.w / 2 + dx, rect.y + rect.h / 2);
  ctx.scale(item.scale, item.scale);
  ctx.translate(-rect.w / 2, -rect.h / 2);
  const local = { x: 0, y: 0, w: rect.w, h: rect.h };
  drawPanel(ctx, local, stroke);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  if (card.slot !== null) {
    ctx.font = SMALL_FONT;
    ctx.fillStyle = SUB_COLOR;
    ctx.fillText(card.slot, spots.slotX, spots.slotY, rect.w - spots.slotX * 2);
  }
  ctx.font = TITLE_FONT;
  ctx.fillStyle = TEXT_COLOR;
  const titleMax = rect.w - spots.slotX * 2;
  const accent = card.titleAccent ?? '';
  if (accent === '') {
    ctx.fillText(card.title, spots.slotX, spots.titleY, titleMax);
  } else {
    const w1 = ctx.measureText(card.title).width;
    const w2 = ctx.measureText(accent).width;
    const k = w1 + w2 > titleMax ? titleMax / (w1 + w2) : 1;
    ctx.fillText(card.title, spots.slotX, spots.titleY, w1 * k);
    ctx.fillStyle = ACCENT_COLOR;
    ctx.fillText(accent, spots.slotX + w1 * k, spots.titleY, w2 * k);
  }
  ctx.font = DETAIL_FONT;
  ctx.fillStyle = SUB_COLOR;
  ctx.fillText(card.detail, spots.slotX, spots.detailY, rect.w - spots.slotX * 2);
  if (item.flash > 0) {
    roundRectPath(ctx, local.x, local.y, local.w, local.h, PANEL_RADIUS);
    ctx.fillStyle = `rgba(${FLASH_COLOR}, ${item.flash})`;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * 暗幕と見出しを描く。暗幕の色と見出しの色は `kind` で `CHOICE_LOOKS` から引く。状態は変えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ curtain: { x: number, y: number, w: number, h: number }, heading: { x: number, y: number } }} layout 暗幕の矩形と見出しの中心
 * @param {string} kind 3択の表の種類（`'normal'`・`'actBuff'`）
 * @param {string} heading 見出しの文字
 * @param {number} alpha 暗幕と見出しの濃さ（0〜1）
 * @returns {void}
 */
export function drawChoiceBackdrop(ctx, layout, kind, heading, alpha) {
  const looks = CHOICE_LOOKS[kind];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = looks.backdropFill;
  ctx.fillRect(layout.curtain.x, layout.curtain.y, layout.curtain.w, layout.curtain.h);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = HEADING_FONT;
  ctx.fillStyle = looks.headingColor;
  ctx.fillText(heading, layout.heading.x, layout.heading.y);
  ctx.restore();
}

/**
 * 3択の画面（暗幕・見出し・候補と、あれば修理の札）を描く。状態は変えない。
 * 暗幕・見出しの文字と色・札の縁は `model.kind` で表（`UPGRADE_HEADING_TEXTS`・`CHOICE_LOOKS`）から引く。
 * ★の付いた札（`card.star` が null でない）の縁は `STAR_LOOKS`（★が表に無ければ `CHOICE_LOOKS`）から引く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./upgradeChoiceLayout.js').UpgradeChoiceLayout} layout 3択の配置
 * @param {UpgradeChoiceModel} model 描く内容
 * @param {{ backdrop: number, items: Array<{ enter: number, scale: number, flash: number, alpha: number }> }} look 見た目（UpgradeChoiceLook）
 * @returns {void}
 */
export function drawUpgradeChoice(ctx, layout, model, look) {
  const looks = CHOICE_LOOKS[model.kind];
  drawChoiceBackdrop(ctx, layout, model.kind, UPGRADE_HEADING_TEXTS[model.kind], look.backdrop);

  ctx.save();
  ctx.globalAlpha = look.backdrop;
  model.cards.forEach((card, i) => {
    const stroke = card.star !== null && card.star !== undefined ? (STAR_LOOKS[card.star] ?? looks.panelStroke) : looks.panelStroke;
    drawCard(ctx, layout.cards[i], layout.cardText, card, look.items[i], layout.slideDistance, stroke);
  });
  if (model.repair !== null) {
    drawCard(
      ctx,
      layout.repair,
      layout.repairText,
      { slot: null, title: model.repair.title, detail: model.repair.detail },
      look.items[model.cards.length],
      layout.slideDistance,
      looks.panelStroke,
    );
  }
  ctx.restore();
}
