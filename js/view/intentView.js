/**
 * 責務: 敵の頭の上の予告の札（攻撃の側・防御の側の絵と量の数字・防御の側に添える溜めの「+量」・ブレス・大攻撃・大突進・体当たりの目立たせ、量のない行動の「怒り」「身をかがめる」の文字。右端からはみ出さない。子を持つ敵は攻撃の札に「+子の絵 数」を足し、防御は別の札）と、右に並べる子だけの札・列の印の札（「混乱」。渦巻きの絵と文字）・攻城兵器の札（投石機の絵と威力。撃つターンは赤い札）、その下の数え下ろしと「発動まで あとN」の文字の描画。
 * 予告の種類 → 絵の表を持つ。状態は変えず、ルール層・anim は実行時に import しない。
 */

import { roundRectPath } from './cardView.js';
import { intentAmountText, intentBadgeLabel, intentDefenseText, intentStockGainText, intentMinionText, intentMinionJoinText, markLabelText, unknownIntentText, countdownText, siegePowerText, siegeFuseText } from './battleText.js';
import { intentParts } from './intentParts.js';
import { INTENT_IDS, SPRITE_IDS, drawIntentIcon, drawSpriteCentered } from './spriteView.js';
import { minionSkinOf } from './minionSkins.js';
import { markLookOf, drawMarkIcon } from './markLooks.js';
import { bodyScale, scaledIntentY } from './figureScale.js';

/**
 * 予告の攻撃の側の種類（variant があれば variant、なければ kind）→ 予告の絵の識別子の表。
 * @type {Readonly<Record<string, string>>}
 */
const INTENT_ICONS = Object.freeze({
  attack: INTENT_IDS.attack,
  windup: INTENT_IDS.windup,
  claw: INTENT_IDS.claw,
  inhale: INTENT_IDS.inhale,
  breath: INTENT_IDS.breath,
  charge: INTENT_IDS.windup,
  heavy: INTENT_IDS.attack,
  rush: INTENT_IDS.attack,
  rage: INTENT_IDS.windup,
  bigRush: INTENT_IDS.attack,
  crouch: INTENT_IDS.windup,
  tackle: INTENT_IDS.attack,
});

/** 予告の札の防御の側の絵の識別子。 */
const DEFENSE_ICON = INTENT_IDS.defend;

/**
 * 札を目立たせる行動の中の種類（variant）の集合。
 * @type {Set<string>}
 */
const EMPHASIZED_VARIANTS = new Set(['breath', 'heavy', 'bigRush', 'tackle']);

/** 防御の側の数字の右に添える、溜めに足した量（「+5」）の芯の色（水色）。 */
const STOCK_GAIN_COLOR = '#8fd3ff';

/** 量のない行動の札に量の代わりに出す文字（「怒り」「身をかがめる」）と、防御の側の「+5」のフォント。 */
const BADGE_LABEL_FONT = 'bold 22px sans-serif';
/** 量のない行動の札に量の代わりに出す文字（「怒り」）の芯の色（橙）。 */
const BADGE_LABEL_COLOR = '#ffb347';

/** 札の角の半径。 */
const BADGE_CORNER = 10;
/** ふつうの札の塗りの色。 */
const BADGE_FILL = 'rgba(20, 24, 36, 0.75)';
/** ふつうの札の縁の色。 */
const BADGE_STROKE = 'rgba(255, 255, 255, 0.7)';
/** ふつうの札の縁の太さ。 */
const BADGE_STROKE_WIDTH = 2;
/** `EMPHASIZED_VARIANTS` の札（ブレス・大攻撃・大突進・体当たり）の塗りの色。 */
const EMPHASIS_FILL = 'rgba(170, 20, 20, 0.92)';
/** `EMPHASIZED_VARIANTS` の札（ブレス・大攻撃・大突進・体当たり）の縁の色。 */
const EMPHASIS_STROKE = '#ffe45c';
/** `EMPHASIZED_VARIANTS` の札（ブレス・大攻撃・大突進・体当たり）の縁の太さ。 */
const EMPHASIS_STROKE_WIDTH = 3;
/** 量の数字の芯の色（ふつう）。 */
const AMOUNT_COLOR = '#ffffff';
/** 量の数字の芯の色（`EMPHASIZED_VARIANTS` の札（ブレス・大攻撃・大突進・体当たり））。 */
const EMPHASIS_AMOUNT_COLOR = '#ffe45c';
/** 量の数字・「？」のフォント。 */
const AMOUNT_FONT = 'bold 30px sans-serif';
/** 量の数字・数え下ろしの文字の縁取りの色。 */
const OUTLINE_COLOR = '#111827';
/** 量の数字の縁取りの太さ。 */
const AMOUNT_OUTLINE_WIDTH = 6;
/** 数え下ろしの文字の芯の色。 */
const COUNTDOWN_COLOR = '#ffffff';
/**
 * 数え下ろしの文字のフォント。文字の大きさ（20px）は layout.js の INTENT_COUNTDOWN_LINE_H と合わせること
 * （片方だけ変えると文字の位置がずれる）。
 */
const COUNTDOWN_FONT = 'bold 20px sans-serif';
/** 数え下ろしの文字の縁取りの太さ。 */
const COUNTDOWN_OUTLINE_WIDTH = 5;

/**
 * 縁取りつきの文字を1つ描く（縁取りを先に描き、芯を重ねる）。ctx の設定は呼ぶ側の save／restore の中で行うこと。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} text 出す文字
 * @param {number} x 文字の基準の x（textAlign による）
 * @param {number} y 文字の中央の y
 * @param {{ font: string, align: CanvasTextAlign, color: string, outlineWidth: number, maxW?: number }} style 見た目（maxW: 最大の幅。省くと制限なし）
 * @returns {void}
 */
function drawOutlinedText(ctx, text, x, y, style) {
  ctx.font = style.font;
  ctx.textAlign = style.align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = style.outlineWidth;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.fillStyle = style.color;
  if (style.maxW === undefined) {
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  } else {
    ctx.strokeText(text, x, y, style.maxW);
    ctx.fillText(text, x, y, style.maxW);
  }
}

/**
 * 子の札（子の絵と数の札。ふつうの札の塗り・縁）を1枚描く。絵は敵の種類の子の絵（minionSkinOf）の体で、表にない種類は「？」。
 * ctx の設定は内部で save／restore に囲む。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').IntentBadgeLayout} badge 予告の札の大きさ
 * @param {string} typeId 敵の種類の識別子（子の絵を選ぶ）
 * @param {string} amount 子の数の文字
 * @param {number} left 札の左端の x
 * @param {number} top 札の上端の y
 * @param {number} w 札の幅
 * @returns {void}
 */
function drawMinionBadge(ctx, badge, typeId, amount, left, top, w) {
  const cy = top + badge.h / 2;
  const iconCx = left + badge.padX + badge.iconW / 2;
  ctx.save();
  roundRectPath(ctx, left, top, w, badge.h, BADGE_CORNER);
  ctx.fillStyle = BADGE_FILL;
  ctx.fill();
  ctx.lineWidth = BADGE_STROKE_WIDTH;
  ctx.strokeStyle = BADGE_STROKE;
  ctx.stroke();
  ctx.restore();
  const skin = minionSkinOf(typeId);
  ctx.save();
  if (skin !== null) {
    drawSpriteCentered(ctx, skin.body, iconCx, cy, badge.iconW);
  } else {
    drawOutlinedText(ctx, unknownIntentText(), iconCx, cy, {
      font: AMOUNT_FONT, align: 'center', color: AMOUNT_COLOR, outlineWidth: AMOUNT_OUTLINE_WIDTH,
    });
  }
  ctx.restore();
  ctx.save();
  drawOutlinedText(ctx, amount, left + badge.padX + badge.iconW + badge.gap, cy, {
    font: AMOUNT_FONT, align: 'left', color: AMOUNT_COLOR, outlineWidth: AMOUNT_OUTLINE_WIDTH,
  });
  ctx.restore();
}

/**
 * 列の印の札（印の種類の札の色・渦巻きの絵・印の名前の文字）を1枚描く。表にない印の種類は、ふつうの札の色で絵は「？」。
 * ctx の設定は内部で save／restore に囲む。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').IntentBadgeLayout} badge 予告の札の大きさ
 * @param {string} kind 印の種類
 * @param {string} label 印の名前の文字
 * @param {number} left 札の左端の x
 * @param {number} top 札の上端の y
 * @param {number} w 札の幅
 * @returns {void}
 */
function drawMarkBadge(ctx, badge, kind, label, left, top, w) {
  const look = markLookOf(kind);
  const cy = top + badge.h / 2;
  ctx.save();
  roundRectPath(ctx, left, top, w, badge.h, BADGE_CORNER);
  ctx.fillStyle = look !== null ? look.badgeFill : BADGE_FILL;
  ctx.fill();
  ctx.lineWidth = BADGE_STROKE_WIDTH;
  ctx.strokeStyle = look !== null ? look.badgeStroke : BADGE_STROKE;
  ctx.stroke();
  ctx.restore();
  drawMarkIcon(ctx, kind, left + badge.padX + badge.iconW / 2, cy, badge.iconW);
  ctx.save();
  drawOutlinedText(ctx, label, left + badge.padX + badge.iconW + badge.gap, cy, {
    font: BADGE_LABEL_FONT, align: 'left', color: AMOUNT_COLOR, outlineWidth: AMOUNT_OUTLINE_WIDTH,
  });
  ctx.restore();
}

/**
 * 攻城兵器の札（投石機の絵と威力の数字）を1枚描く。撃つターンは赤い札（今のブレス・大攻撃と同じ塗り・縁・数字の色）。
 * ctx の設定は内部で save／restore に囲む。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').IntentBadgeLayout} badge 予告の札の大きさ
 * @param {string} amount 威力の文字
 * @param {boolean} fires 撃つターン（赤い札にする）か
 * @param {number} left 札の左端の x
 * @param {number} top 札の上端の y
 * @param {number} w 札の幅
 * @returns {void}
 */
function drawSiegeBadge(ctx, badge, amount, fires, left, top, w) {
  const cy = top + badge.h / 2;
  ctx.save();
  roundRectPath(ctx, left, top, w, badge.h, BADGE_CORNER);
  ctx.fillStyle = fires ? EMPHASIS_FILL : BADGE_FILL;
  ctx.fill();
  ctx.lineWidth = fires ? EMPHASIS_STROKE_WIDTH : BADGE_STROKE_WIDTH;
  ctx.strokeStyle = fires ? EMPHASIS_STROKE : BADGE_STROKE;
  ctx.stroke();
  ctx.restore();
  ctx.save();
  drawSpriteCentered(ctx, SPRITE_IDS.catapult, left + badge.padX + badge.iconW / 2, cy, badge.iconW);
  ctx.restore();
  ctx.save();
  drawOutlinedText(ctx, amount, left + badge.padX + badge.iconW + badge.gap, cy, {
    font: AMOUNT_FONT, align: 'left', color: fires ? EMPHASIS_AMOUNT_COLOR : AMOUNT_COLOR, outlineWidth: AMOUNT_OUTLINE_WIDTH,
  });
  ctx.restore();
}

/**
 * 子を持つ敵の予告の札を並べて描く。左から [攻撃の札（攻撃の側＋「+」子の絵 子の数）] か [子だけの札]、[防御の札]、右に extras（印の札・兵器の札）。
 * 間は badge.minionGap。合計の幅で中心を揃え、右端を越えるときは左へ寄せる。数え下ろしは先頭の札の下の中央、兵器の「発動まで」は兵器の札の右端。
 * 呼ぶ側の save／restore の中で呼ぶ（ctx の設定は札ごとに内部で save／restore に囲む）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{
 *   badge: import('./layout.js').IntentBadgeLayout, area: import('./layout.js').Rect, spot: { x: number }, spotY: number,
 *   action: import('../rules/combatants.js').EnemyIntent, parts: ReturnType<typeof intentParts>, typeId: string,
 *   iconId: string|null, emphasized: boolean, amountColor: string,
 *   extras: Array<{ w: number, draw: function(number): void, fuse?: string }>,
 *   countdown: number|null, siege: { power: number, turnsLeft: number }|null,
 * }} p 札の大きさ・描く範囲・札の位置・予告・出す側・敵の種類・攻撃の絵（null は「？」）・目立たせか・数字の色・右に足す札・数え下ろし・兵器
 * @returns {void}
 */
function drawSplitIntent(ctx, p) {
  const { badge, spotY, action, parts, extras } = p;
  const cy = spotY + badge.h / 2;
  /** 並べる札（左から）。w は幅、draw は左端の x を受けて描く、fuse は兵器の札の下の文字。 */
  const cards = [];
  if (parts.attack) {
    const amount = intentAmountText(action);
    const label = amount === null ? intentBadgeLabel(action) : null;
    const joinText = intentMinionJoinText();
    const minionAmount = parts.minions ? intentMinionText(action) : null;
    let w = badge.padX * 2 + badge.iconW;
    ctx.font = AMOUNT_FONT;
    const amountW = amount === null ? 0 : ctx.measureText(amount).width;
    if (amount !== null) w += badge.gap + amountW;
    let labelW = 0;
    if (label !== null) {
      ctx.font = BADGE_LABEL_FONT;
      labelW = ctx.measureText(label).width;
      w += badge.gap + labelW;
    }
    let joinW = 0;
    let minionW = 0;
    if (minionAmount !== null) {
      ctx.font = AMOUNT_FONT;
      joinW = ctx.measureText(joinText).width;
      minionW = ctx.measureText(minionAmount).width;
      w += badge.gap + joinW + badge.gap + badge.iconW + badge.gap + minionW;
    }
    const cardW = w;
    cards.push({
      w: cardW,
      draw: (left) => {
        ctx.save();
        roundRectPath(ctx, left, spotY, cardW, badge.h, BADGE_CORNER);
        ctx.fillStyle = p.emphasized ? EMPHASIS_FILL : BADGE_FILL;
        ctx.fill();
        ctx.lineWidth = p.emphasized ? EMPHASIS_STROKE_WIDTH : BADGE_STROKE_WIDTH;
        ctx.strokeStyle = p.emphasized ? EMPHASIS_STROKE : BADGE_STROKE;
        ctx.stroke();
        ctx.restore();
        let cursor = left + badge.padX;
        const iconCx = cursor + badge.iconW / 2;
        if (p.iconId !== null) {
          drawIntentIcon(ctx, p.iconId, iconCx, cy);
        } else {
          ctx.save();
          drawOutlinedText(ctx, unknownIntentText(), iconCx, cy, {
            font: AMOUNT_FONT, align: 'center', color: p.amountColor, outlineWidth: AMOUNT_OUTLINE_WIDTH,
          });
          ctx.restore();
        }
        cursor += badge.iconW;
        if (amount !== null) {
          ctx.save();
          drawOutlinedText(ctx, amount, cursor + badge.gap, cy, {
            font: AMOUNT_FONT, align: 'left', color: p.amountColor, outlineWidth: AMOUNT_OUTLINE_WIDTH,
          });
          ctx.restore();
          cursor += badge.gap + amountW;
        } else if (label !== null) {
          ctx.save();
          drawOutlinedText(ctx, label, cursor + badge.gap, cy, {
            font: BADGE_LABEL_FONT, align: 'left', color: BADGE_LABEL_COLOR, outlineWidth: AMOUNT_OUTLINE_WIDTH,
          });
          ctx.restore();
          cursor += badge.gap + labelW;
        }
        if (minionAmount !== null) {
          ctx.save();
          drawOutlinedText(ctx, joinText, cursor + badge.gap, cy, {
            font: AMOUNT_FONT, align: 'left', color: p.amountColor, outlineWidth: AMOUNT_OUTLINE_WIDTH,
          });
          ctx.restore();
          cursor += badge.gap + joinW;
          ctx.save();
          drawSpriteCentered(ctx, minionSkinOf(p.typeId).body, cursor + badge.gap + badge.iconW / 2, cy, badge.iconW);
          ctx.restore();
          cursor += badge.gap + badge.iconW;
          ctx.save();
          drawOutlinedText(ctx, minionAmount, cursor + badge.gap, cy, {
            font: AMOUNT_FONT, align: 'left', color: p.amountColor, outlineWidth: AMOUNT_OUTLINE_WIDTH,
          });
          ctx.restore();
        }
      },
    });
  } else if (parts.minions) {
    const minionAmount = intentMinionText(action);
    ctx.font = AMOUNT_FONT;
    const minionW = badge.padX * 2 + badge.iconW + badge.gap + ctx.measureText(minionAmount).width;
    cards.push({ w: minionW, draw: (left) => drawMinionBadge(ctx, badge, p.typeId, minionAmount, left, spotY, minionW) });
  }
  if (parts.defense) {
    const amount = intentDefenseText(action);
    const gain = parts.gain ? intentStockGainText(action) : null;
    ctx.font = AMOUNT_FONT;
    const amountW = ctx.measureText(amount).width;
    let w = badge.padX * 2 + badge.iconW + badge.gap + amountW;
    let gainW = 0;
    if (gain !== null) {
      ctx.font = BADGE_LABEL_FONT;
      gainW = ctx.measureText(gain).width;
      w += badge.gap + gainW;
    }
    const cardW = w;
    cards.push({
      w: cardW,
      draw: (left) => {
        ctx.save();
        roundRectPath(ctx, left, spotY, cardW, badge.h, BADGE_CORNER);
        ctx.fillStyle = BADGE_FILL;
        ctx.fill();
        ctx.lineWidth = BADGE_STROKE_WIDTH;
        ctx.strokeStyle = BADGE_STROKE;
        ctx.stroke();
        ctx.restore();
        let cursor = left + badge.padX;
        drawIntentIcon(ctx, DEFENSE_ICON, cursor + badge.iconW / 2, cy);
        cursor += badge.iconW;
        ctx.save();
        drawOutlinedText(ctx, amount, cursor + badge.gap, cy, {
          font: AMOUNT_FONT, align: 'left', color: AMOUNT_COLOR, outlineWidth: AMOUNT_OUTLINE_WIDTH,
        });
        ctx.restore();
        cursor += badge.gap + amountW;
        if (gain !== null) {
          ctx.save();
          drawOutlinedText(ctx, gain, cursor + badge.gap, cy, {
            font: BADGE_LABEL_FONT, align: 'left', color: STOCK_GAIN_COLOR, outlineWidth: AMOUNT_OUTLINE_WIDTH,
          });
          ctx.restore();
        }
      },
    });
  }
  for (const extra of extras) cards.push(extra);

  let totalW = badge.minionGap * Math.max(0, cards.length - 1);
  for (const card of cards) totalW += card.w;
  const left = Math.min(p.spot.x - totalW / 2, p.area.x + p.area.w - badge.edge - totalW);
  let cardLeft = left;
  for (const card of cards) {
    card.draw(cardLeft);
    cardLeft += card.w;
    if (card.fuse !== undefined) {
      ctx.save();
      drawOutlinedText(ctx, card.fuse, cardLeft, spotY + badge.countdownDy, {
        font: COUNTDOWN_FONT, align: 'right', color: p.siege.turnsLeft === 0 ? EMPHASIS_AMOUNT_COLOR : COUNTDOWN_COLOR,
        outlineWidth: COUNTDOWN_OUTLINE_WIDTH, maxW: badge.countdownMaxW,
      });
      ctx.restore();
    }
    cardLeft += badge.minionGap;
  }
  if (p.countdown !== null && cards.length > 0) {
    ctx.save();
    drawOutlinedText(ctx, countdownText(p.countdown), left + cards[0].w / 2, spotY + badge.countdownDy, {
      font: COUNTDOWN_FONT, align: 'center', color: COUNTDOWN_COLOR,
      outlineWidth: COUNTDOWN_OUTLINE_WIDTH, maxW: badge.countdownMaxW,
    });
    ctx.restore();
  }
}

/**
 * 敵の頭の上の予告の札と、その下の数え下ろしを描く。子を持たない敵（minionSkinOf が null）は、攻撃の側と防御の側を1枚の札にして右に足す札（列の印の札、その右に攻城兵器の札）を間 badge.minionGap で並べる。子を持つ敵は、攻撃の札（攻撃の側＋「+」子の絵 子の数。攻撃の側がなければ子だけの札）と防御の札を別の札にして、右に印・兵器の札を並べる（drawSplitIntent）。どちらも全部の合計の幅で中心を揃える（右端を越えるときは左へ寄せる。数え下ろしは先頭の札の下）。引数は読むだけで書き換えない。
 * enemy.intent が null、または enemy.hp が 0 以下なら何も描かない（数え下ろしも）。
 * entrance が null でなく visible が偽なら何も描かず、dx が 0 でなければ右へずらして描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（enemyFigures[typeId].intent・enemyIntent・intentBadge・area を読む）
 * @param {{ typeId: string, hp: number, maxHp: number, intent: import('../rules/combatants.js').EnemyIntent|null }} enemy 表示する敵（札と数え下ろしの高さは HP と最大 HP と表の `minScale` の体の縮みに合わせて下げる。ほかの項目は読まない）
 * @param {number|null} countdown 攻撃までの残りフェーズ数。null なら数え下ろしを描かない
 * @param {import('../anim/enemyEntrance.js').EnemyEntranceLook|null} entrance 段取りの間の敵の入りの見た目。攻防の演出中は null
 * @param {{ power: number, turnsLeft: number }|null} [siege=null] 攻城兵器の値（なければ null で兵器の札と「発動まで」の文字を描かない）。撃つターン（turnsLeft が 0）は赤い札。「発動まで あとN」「このターン発動」は兵器の札の右端に右詰めで、数え下ろしと同じ高さに描く
 * @returns {void}
 */
export function drawEnemyIntent(ctx, battleLayout, enemy, countdown, entrance, siege = null) {
  const action = enemy.intent;
  if (action === null || enemy.hp <= 0) return;
  if (entrance !== null && !entrance.visible) return;

  const hasFigure = Object.prototype.hasOwnProperty.call(battleLayout.enemyFigures, enemy.typeId);
  const fig = hasFigure ? battleLayout.enemyFigures[enemy.typeId] : null;
  const spot = fig !== null ? fig.intent : battleLayout.enemyIntent;
  const hasSiegePlace = Object.prototype.hasOwnProperty.call(battleLayout.siegePlaces, enemy.typeId);
  const siegeDy = hasSiegePlace ? battleLayout.siegePlaces[enemy.typeId].intentDy : 0;
  const spotY = (fig !== null ? scaledIntentY(fig, bodyScale(fig.minScale, enemy.hp, enemy.maxHp)) : spot.y) + siegeDy;
  const badge = battleLayout.intentBadge;
  const area = battleLayout.area;
  const parts = intentParts(action);
  const iconKey = typeof action.variant === 'string' ? action.variant : action.kind;
  const hasIcon = Object.prototype.hasOwnProperty.call(INTENT_ICONS, iconKey);
  const emphasized = typeof action.variant === 'string' && EMPHASIZED_VARIANTS.has(action.variant);
  const amountColor = emphasized ? EMPHASIS_AMOUNT_COLOR : AMOUNT_COLOR;
  /** 子を持つ敵か（真なら攻撃の札（+子）と防御の札を別々に並べる）。 */
  const split = minionSkinOf(enemy.typeId) !== null;

  /** 札に並べる側（左から攻撃の側、防御の側）。iconId が null なら「？」を出す。gain は防御の側の数字の右に添える「+量」の文字（なければ省く）。 */
  const sides = [];
  if (!split && parts.attack) {
    const amount = intentAmountText(action);
    sides.push({
      iconId: hasIcon ? INTENT_ICONS[iconKey] : null,
      amount,
      label: amount === null ? intentBadgeLabel(action) : null,
    });
  }
  if (!split && parts.defense) {
    sides.push({
      iconId: DEFENSE_ICON,
      amount: intentDefenseText(action),
      label: null,
      gain: parts.gain ? intentStockGainText(action) : null,
    });
  }

  ctx.save();
  if (entrance !== null && entrance.dx !== 0) ctx.translate(entrance.dx, 0);

  let w = badge.padX * 2 + badge.sideGap * Math.max(0, sides.length - 1);
  ctx.font = AMOUNT_FONT;
  for (const side of sides) {
    side.amountW = side.amount === null ? 0 : ctx.measureText(side.amount).width;
    w += badge.iconW + (side.amount === null ? 0 : badge.gap + side.amountW);
  }
  for (const side of sides) {
    if (side.label === null) continue;
    ctx.font = BADGE_LABEL_FONT;
    side.labelW = ctx.measureText(side.label).width;
    w += badge.gap + side.labelW;
  }
  for (const side of sides) {
    if (side.gain === undefined || side.gain === null) continue;
    ctx.font = BADGE_LABEL_FONT;
    side.gainW = ctx.measureText(side.gain).width;
    w += badge.gap + side.gainW;
  }
  /** 攻撃・防御の札の右に足す札（左から子の札（子を持たない敵では空）、印の札、兵器の札）。子を持つ敵の子の札は drawSplitIntent が並べる。w は札の幅、draw は左端の x を受けて描く、fuse は札の右端に右詰めで札の下に出す文字（兵器の札だけ）。 */
  const extras = [];
  if (!split && parts.minions) {
    const minionAmount = intentMinionText(action);
    ctx.font = AMOUNT_FONT;
    const minionW = badge.padX * 2 + badge.iconW + badge.gap + ctx.measureText(minionAmount).width;
    extras.push({ w: minionW, draw: (x) => drawMinionBadge(ctx, badge, enemy.typeId, minionAmount, x, spotY, minionW) });
  }
  if (parts.mark) {
    const markKind = action.mark.kind;
    const markLabel = markLabelText(markKind);
    ctx.font = BADGE_LABEL_FONT;
    const markW = badge.padX * 2 + badge.iconW + badge.gap + ctx.measureText(markLabel).width;
    extras.push({ w: markW, draw: (x) => drawMarkBadge(ctx, badge, markKind, markLabel, x, spotY, markW) });
  }
  if (siege !== null) {
    const siegeAmount = siegePowerText(siege.power);
    ctx.font = AMOUNT_FONT;
    const siegeW = badge.padX * 2 + badge.iconW + badge.gap + ctx.measureText(siegeAmount).width;
    extras.push({
      w: siegeW,
      draw: (x) => drawSiegeBadge(ctx, badge, siegeAmount, siege.turnsLeft === 0, x, spotY, siegeW),
      fuse: siegeFuseText(siege.turnsLeft),
    });
  }
  if (split) {
    drawSplitIntent(ctx, {
      badge, area, spot, spotY, action, parts, typeId: enemy.typeId,
      iconId: hasIcon ? INTENT_ICONS[iconKey] : null, emphasized, amountColor, extras, countdown, siege,
    });
    ctx.restore();
    return;
  }
  let totalW = w;
  for (const extra of extras) totalW += badge.minionGap + extra.w;
  const left = Math.min(spot.x - totalW / 2, area.x + area.w - badge.edge - totalW);
  const cy = spotY + badge.h / 2;

  ctx.save();
  roundRectPath(ctx, left, spotY, w, badge.h, BADGE_CORNER);
  ctx.fillStyle = emphasized ? EMPHASIS_FILL : BADGE_FILL;
  ctx.fill();
  ctx.lineWidth = emphasized ? EMPHASIS_STROKE_WIDTH : BADGE_STROKE_WIDTH;
  ctx.strokeStyle = emphasized ? EMPHASIS_STROKE : BADGE_STROKE;
  ctx.stroke();
  ctx.restore();

  let cursor = left + badge.padX;
  for (const side of sides) {
    const iconCx = cursor + badge.iconW / 2;
    if (side.iconId !== null) {
      drawIntentIcon(ctx, side.iconId, iconCx, cy);
    } else {
      ctx.save();
      drawOutlinedText(ctx, unknownIntentText(), iconCx, cy, {
        font: AMOUNT_FONT, align: 'center', color: amountColor, outlineWidth: AMOUNT_OUTLINE_WIDTH,
      });
      ctx.restore();
    }
    cursor += badge.iconW;
    if (side.amount !== null) {
      ctx.save();
      drawOutlinedText(ctx, side.amount, cursor + badge.gap, cy, {
        font: AMOUNT_FONT, align: 'left', color: amountColor, outlineWidth: AMOUNT_OUTLINE_WIDTH,
      });
      ctx.restore();
      cursor += badge.gap + side.amountW;
    } else if (side.label !== null) {
      ctx.save();
      drawOutlinedText(ctx, side.label, cursor + badge.gap, cy, {
        font: BADGE_LABEL_FONT, align: 'left', color: BADGE_LABEL_COLOR, outlineWidth: AMOUNT_OUTLINE_WIDTH,
      });
      ctx.restore();
      cursor += badge.gap + side.labelW;
    }
    if (side.gain !== undefined && side.gain !== null) {
      ctx.save();
      drawOutlinedText(ctx, side.gain, cursor + badge.gap, cy, {
        font: BADGE_LABEL_FONT, align: 'left', color: STOCK_GAIN_COLOR, outlineWidth: AMOUNT_OUTLINE_WIDTH,
      });
      ctx.restore();
      cursor += badge.gap + side.gainW;
    }
    cursor += badge.sideGap;
  }

  let extraLeft = left + w;
  for (const extra of extras) {
    extra.draw(extraLeft + badge.minionGap);
    extraLeft += badge.minionGap + extra.w;
    if (extra.fuse !== undefined) {
      ctx.save();
      drawOutlinedText(ctx, extra.fuse, extraLeft, spotY + badge.countdownDy, {
        font: COUNTDOWN_FONT, align: 'right', color: siege.turnsLeft === 0 ? EMPHASIS_AMOUNT_COLOR : COUNTDOWN_COLOR,
        outlineWidth: COUNTDOWN_OUTLINE_WIDTH, maxW: badge.countdownMaxW,
      });
      ctx.restore();
    }
  }

  if (countdown !== null) {
    ctx.save();
    drawOutlinedText(ctx, countdownText(countdown), left + w / 2, spotY + badge.countdownDy, {
      font: COUNTDOWN_FONT, align: 'center', color: COUNTDOWN_COLOR,
      outlineWidth: COUNTDOWN_OUTLINE_WIDTH, maxW: badge.countdownMaxW,
    });
    ctx.restore();
  }

  ctx.restore();
}
