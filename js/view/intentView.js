/**
 * 責務: 敵の頭の上の予告の札（攻撃の側・防御の側の絵と量の数字・防御の側に添える溜めの「+量」・ブレス・大攻撃・大突進・体当たりの目立たせ、量のない行動の「身をかがめる」の文字。右端からはみ出さない。子を持つ敵は攻撃の札に「+子の絵 数」を足し、防御は別の札）と、右に並べる子だけの札・列の印の札（「混乱」。渦巻きの絵と文字）・攻城兵器の札（投石機の絵と威力。撃つターンは赤い札）、その下の数え下ろしと「発動まで あとN」の文字の描画。
 * 札の大きさ・色・文字・行動の種類ごとの絵の値は js/looks/intentLooks.js から読む。状態は変えず、ルール層・anim は実行時に import しない。
 */

import { roundRectPath } from './cardView.js';
import { intentAmountText, intentBadgeLabel, intentDefenseText, intentStockGainText, intentMinionText, intentMinionJoinText, markLabelText, unknownIntentText, countdownText, siegePowerText, siegeFuseText } from './battleText.js';
import { intentParts } from './intentParts.js';
import { intentCardsOf } from './intentCards.js';
import { SPRITE_IDS, drawIntentIcon, drawSpriteCentered } from './spriteView.js';
import { minionSkinOf } from './minionSkins.js';
import { markLookOf, drawMarkIcon } from './markLooks.js';
import { bodyScale, scaledIntentY } from './figureScale.js';
import { INTENT_LOOKS } from '../looks/intentLooks.js';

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
  ctx.strokeStyle = INTENT_LOOKS.text.outlineColor;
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
  roundRectPath(ctx, left, top, w, badge.h, INTENT_LOOKS.badge.corner);
  ctx.fillStyle = INTENT_LOOKS.tones.plain.fill;
  ctx.fill();
  ctx.lineWidth = INTENT_LOOKS.tones.plain.strokeWidth;
  ctx.strokeStyle = INTENT_LOOKS.tones.plain.stroke;
  ctx.stroke();
  ctx.restore();
  const skin = minionSkinOf(typeId);
  ctx.save();
  if (skin !== null) {
    drawSpriteCentered(ctx, skin.body, iconCx, cy, badge.iconW);
  } else {
    drawOutlinedText(ctx, unknownIntentText(), iconCx, cy, {
      font: INTENT_LOOKS.text.amountFont, align: 'center', color: INTENT_LOOKS.tones.plain.textColor, outlineWidth: INTENT_LOOKS.text.outlineWidth,
    });
  }
  ctx.restore();
  ctx.save();
  drawOutlinedText(ctx, amount, left + badge.padX + badge.iconW + badge.gap, cy, {
    font: INTENT_LOOKS.text.amountFont, align: 'left', color: INTENT_LOOKS.tones.plain.textColor, outlineWidth: INTENT_LOOKS.text.outlineWidth,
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
  roundRectPath(ctx, left, top, w, badge.h, INTENT_LOOKS.badge.corner);
  ctx.fillStyle = look !== null ? look.badgeFill : INTENT_LOOKS.tones.plain.fill;
  ctx.fill();
  ctx.lineWidth = INTENT_LOOKS.tones.plain.strokeWidth;
  ctx.strokeStyle = look !== null ? look.badgeStroke : INTENT_LOOKS.tones.plain.stroke;
  ctx.stroke();
  ctx.restore();
  drawMarkIcon(ctx, kind, left + badge.padX + badge.iconW / 2, cy, badge.iconW);
  ctx.save();
  drawOutlinedText(ctx, label, left + badge.padX + badge.iconW + badge.gap, cy, {
    font: INTENT_LOOKS.text.labelFont, align: 'left', color: INTENT_LOOKS.tones.plain.textColor, outlineWidth: INTENT_LOOKS.text.outlineWidth,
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
  roundRectPath(ctx, left, top, w, badge.h, INTENT_LOOKS.badge.corner);
  ctx.fillStyle = fires ? INTENT_LOOKS.tones.emphasis.fill : INTENT_LOOKS.tones.plain.fill;
  ctx.fill();
  ctx.lineWidth = fires ? INTENT_LOOKS.tones.emphasis.strokeWidth : INTENT_LOOKS.tones.plain.strokeWidth;
  ctx.strokeStyle = fires ? INTENT_LOOKS.tones.emphasis.stroke : INTENT_LOOKS.tones.plain.stroke;
  ctx.stroke();
  ctx.restore();
  ctx.save();
  drawSpriteCentered(ctx, SPRITE_IDS.catapult, left + badge.padX + badge.iconW / 2, cy, badge.iconW);
  ctx.restore();
  ctx.save();
  drawOutlinedText(ctx, amount, left + badge.padX + badge.iconW + badge.gap, cy, {
    font: INTENT_LOOKS.text.amountFont, align: 'left', color: fires ? INTENT_LOOKS.tones.emphasis.textColor : INTENT_LOOKS.tones.plain.textColor, outlineWidth: INTENT_LOOKS.text.outlineWidth,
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
    ctx.font = INTENT_LOOKS.text.amountFont;
    const amountW = amount === null ? 0 : ctx.measureText(amount).width;
    if (amount !== null) w += badge.gap + amountW;
    let labelW = 0;
    if (label !== null) {
      ctx.font = INTENT_LOOKS.text.labelFont;
      labelW = ctx.measureText(label).width;
      w += badge.gap + labelW;
    }
    let joinW = 0;
    let minionW = 0;
    if (minionAmount !== null) {
      ctx.font = INTENT_LOOKS.text.amountFont;
      joinW = ctx.measureText(joinText).width;
      minionW = ctx.measureText(minionAmount).width;
      w += badge.gap + joinW + badge.gap + badge.iconW + badge.gap + minionW;
    }
    const cardW = w;
    cards.push({
      w: cardW,
      draw: (left) => {
        ctx.save();
        roundRectPath(ctx, left, spotY, cardW, badge.h, INTENT_LOOKS.badge.corner);
        ctx.fillStyle = p.emphasized ? INTENT_LOOKS.tones.emphasis.fill : INTENT_LOOKS.tones.plain.fill;
        ctx.fill();
        ctx.lineWidth = p.emphasized ? INTENT_LOOKS.tones.emphasis.strokeWidth : INTENT_LOOKS.tones.plain.strokeWidth;
        ctx.strokeStyle = p.emphasized ? INTENT_LOOKS.tones.emphasis.stroke : INTENT_LOOKS.tones.plain.stroke;
        ctx.stroke();
        ctx.restore();
        let cursor = left + badge.padX;
        const iconCx = cursor + badge.iconW / 2;
        if (p.iconId !== null) {
          drawIntentIcon(ctx, p.iconId, iconCx, cy);
        } else {
          ctx.save();
          drawOutlinedText(ctx, unknownIntentText(), iconCx, cy, {
            font: INTENT_LOOKS.text.amountFont, align: 'center', color: p.amountColor, outlineWidth: INTENT_LOOKS.text.outlineWidth,
          });
          ctx.restore();
        }
        cursor += badge.iconW;
        if (amount !== null) {
          ctx.save();
          drawOutlinedText(ctx, amount, cursor + badge.gap, cy, {
            font: INTENT_LOOKS.text.amountFont, align: 'left', color: p.amountColor, outlineWidth: INTENT_LOOKS.text.outlineWidth,
          });
          ctx.restore();
          cursor += badge.gap + amountW;
        } else if (label !== null) {
          ctx.save();
          drawOutlinedText(ctx, label, cursor + badge.gap, cy, {
            font: INTENT_LOOKS.text.labelFont, align: 'left', color: INTENT_LOOKS.text.labelColor, outlineWidth: INTENT_LOOKS.text.outlineWidth,
          });
          ctx.restore();
          cursor += badge.gap + labelW;
        }
        if (minionAmount !== null) {
          ctx.save();
          drawOutlinedText(ctx, joinText, cursor + badge.gap, cy, {
            font: INTENT_LOOKS.text.amountFont, align: 'left', color: p.amountColor, outlineWidth: INTENT_LOOKS.text.outlineWidth,
          });
          ctx.restore();
          cursor += badge.gap + joinW;
          ctx.save();
          drawSpriteCentered(ctx, minionSkinOf(p.typeId).body, cursor + badge.gap + badge.iconW / 2, cy, badge.iconW);
          ctx.restore();
          cursor += badge.gap + badge.iconW;
          ctx.save();
          drawOutlinedText(ctx, minionAmount, cursor + badge.gap, cy, {
            font: INTENT_LOOKS.text.amountFont, align: 'left', color: p.amountColor, outlineWidth: INTENT_LOOKS.text.outlineWidth,
          });
          ctx.restore();
        }
      },
    });
  } else if (parts.minions) {
    const minionAmount = intentMinionText(action);
    ctx.font = INTENT_LOOKS.text.amountFont;
    const minionW = badge.padX * 2 + badge.iconW + badge.gap + ctx.measureText(minionAmount).width;
    cards.push({ w: minionW, draw: (left) => drawMinionBadge(ctx, badge, p.typeId, minionAmount, left, spotY, minionW) });
  }
  if (parts.defense) {
    const amount = intentDefenseText(action);
    const gain = parts.gain ? intentStockGainText(action) : null;
    ctx.font = INTENT_LOOKS.text.amountFont;
    const amountW = ctx.measureText(amount).width;
    let w = badge.padX * 2 + badge.iconW + badge.gap + amountW;
    let gainW = 0;
    if (gain !== null) {
      ctx.font = INTENT_LOOKS.text.labelFont;
      gainW = ctx.measureText(gain).width;
      w += badge.gap + gainW;
    }
    const cardW = w;
    cards.push({
      w: cardW,
      draw: (left) => {
        ctx.save();
        roundRectPath(ctx, left, spotY, cardW, badge.h, INTENT_LOOKS.badge.corner);
        ctx.fillStyle = INTENT_LOOKS.tones.plain.fill;
        ctx.fill();
        ctx.lineWidth = INTENT_LOOKS.tones.plain.strokeWidth;
        ctx.strokeStyle = INTENT_LOOKS.tones.plain.stroke;
        ctx.stroke();
        ctx.restore();
        let cursor = left + badge.padX;
        drawIntentIcon(ctx, INTENT_LOOKS.defenseIcon, cursor + badge.iconW / 2, cy);
        cursor += badge.iconW;
        ctx.save();
        drawOutlinedText(ctx, amount, cursor + badge.gap, cy, {
          font: INTENT_LOOKS.text.amountFont, align: 'left', color: INTENT_LOOKS.tones.plain.textColor, outlineWidth: INTENT_LOOKS.text.outlineWidth,
        });
        ctx.restore();
        cursor += badge.gap + amountW;
        if (gain !== null) {
          ctx.save();
          drawOutlinedText(ctx, gain, cursor + badge.gap, cy, {
            font: INTENT_LOOKS.text.labelFont, align: 'left', color: INTENT_LOOKS.text.gainColor, outlineWidth: INTENT_LOOKS.text.outlineWidth,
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
        font: INTENT_LOOKS.countdown.font, align: 'right', color: p.siege.turnsLeft === 0 ? INTENT_LOOKS.tones.emphasis.textColor : INTENT_LOOKS.countdown.color,
        outlineWidth: INTENT_LOOKS.countdown.outlineWidth, maxW: badge.countdownMaxW,
      });
      ctx.restore();
    }
    cardLeft += badge.minionGap;
  }
  if (p.countdown !== null && cards.length > 0) {
    ctx.save();
    drawOutlinedText(ctx, countdownText(p.countdown), left + cards[0].w / 2, spotY + badge.countdownDy, {
      font: INTENT_LOOKS.countdown.font, align: 'center', color: INTENT_LOOKS.countdown.color,
      outlineWidth: INTENT_LOOKS.countdown.outlineWidth, maxW: badge.countdownMaxW,
    });
    ctx.restore();
  }
}

/**
 * 札の中身の文字の見た目（style → フォント・色）。amount・name は札の色（tone.textColor）に従う。
 * @param {'amount'|'name'|'label'|'gain'} style 文字の見た目
 * @param {import('../looks/intentLooks.js').IntentTone} tone 札の色
 * @returns {{ font: string, color: string }} フォントと芯の色
 */
function pieceTextStyle(style, tone) {
  const t = INTENT_LOOKS.text;
  if (style === 'amount') return { font: t.amountFont, color: tone.textColor };
  if (style === 'name') return { font: t.labelFont, color: tone.textColor };
  if (style === 'label') return { font: t.labelFont, color: t.labelColor };
  return { font: t.labelFont, color: t.gainColor };
}

/**
 * 予告の札の部品。札の列（intentCardsOf の結果）を受けて、全部の札を合計の幅で中央にそろえて並べて描く。
 * 札の列全体を合計の幅で中央にそろえ、右端からはみ出すときは左へ寄せる（札の間は badge.minionGap＝INTENT_LOOKS.badge.cardGapX。「+」は battleText.js の intentMinionJoinText）。
 * 印の絵は markLooks.js の drawMarkIcon（表にない印は「？」）、札の色は札の列が持つ。cards が空なら何もしない。引数は書き換えない。ctx の設定は内部で save／restore に囲む。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./intentCards.js').IntentCard[]} cards 左から並べる札
 * @param {{ badge: import('./layout.js').IntentBadgeLayout, x: number, y: number, right: number }} place badge: 札の大きさ、x: 札の列の中心の基準の x、y: 札の上端の y、right: 段の右端の x
 * @returns {void}
 */
export function drawIntentCards(ctx, cards, place) {
  if (cards.length === 0) return;
  const { badge, x, y, right } = place;
  ctx.save();
  /** 札ごとの群れの物の幅（絵は iconW、文字は測った幅）と札の幅。 */
  const measured = cards.map((card) => {
    let w = badge.padX * 2 + badge.sideGap * (card.groups.length - 1);
    const groups = card.groups.map((group) => {
      let gw = badge.gap * (group.length - 1);
      const widths = group.map((piece) => {
        if (piece.type === 'icon') return badge.iconW;
        ctx.font = pieceTextStyle(piece.style, card.tone).font;
        return ctx.measureText(piece.text).width;
      });
      for (const pw of widths) gw += pw;
      w += gw;
      return widths;
    });
    return { w, groups };
  });
  let totalW = badge.minionGap * (cards.length - 1);
  for (const m of measured) totalW += m.w;
  let left = Math.min(x - totalW / 2, right - badge.edge - totalW);
  const cy = y + badge.h / 2;
  const outline = INTENT_LOOKS.text.outlineWidth;
  cards.forEach((card, i) => {
    const m = measured[i];
    const tone = card.tone;
    ctx.save();
    roundRectPath(ctx, left, y, m.w, badge.h, INTENT_LOOKS.badge.corner);
    ctx.fillStyle = tone.fill;
    ctx.fill();
    ctx.lineWidth = tone.strokeWidth;
    ctx.strokeStyle = tone.stroke;
    ctx.stroke();
    ctx.restore();
    let cursor = left + badge.padX;
    card.groups.forEach((group, gi) => {
      group.forEach((piece, pi) => {
        const pw = m.groups[gi][pi];
        if (piece.type === 'icon') {
          const cx = cursor + badge.iconW / 2;
          if (piece.draw === 'mark') {
            ctx.save();
            drawMarkIcon(ctx, piece.id, cx, cy, badge.iconW);
            ctx.restore();
          } else if (piece.id === null) {
            ctx.save();
            drawOutlinedText(ctx, unknownIntentText(), cx, cy, {
              font: INTENT_LOOKS.text.amountFont, align: 'center', color: tone.textColor, outlineWidth: outline,
            });
            ctx.restore();
          } else if (piece.draw === 'intent') {
            ctx.save();
            drawIntentIcon(ctx, piece.id, cx, cy);
            ctx.restore();
          } else {
            ctx.save();
            drawSpriteCentered(ctx, piece.id, cx, cy, badge.iconW);
            ctx.restore();
          }
        } else {
          const st = pieceTextStyle(piece.style, tone);
          ctx.save();
          drawOutlinedText(ctx, piece.text, cursor, cy, { font: st.font, align: 'left', color: st.color, outlineWidth: outline });
          ctx.restore();
        }
        cursor += pw + badge.gap;
      });
      cursor += badge.sideGap - badge.gap;
    });
    for (const note of card.notes) {
      ctx.save();
      drawOutlinedText(ctx, note.text, note.align === 'right' ? left + m.w : left + m.w / 2, y + badge.countdownDy, {
        font: INTENT_LOOKS.countdown.font, align: note.align, color: note.now ? INTENT_LOOKS.tones.emphasis.textColor : INTENT_LOOKS.countdown.color,
        outlineWidth: INTENT_LOOKS.countdown.outlineWidth, maxW: badge.countdownMaxW,
      });
      ctx.restore();
    }
    left += m.w + badge.minionGap;
  });
  ctx.restore();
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
  const actionLook = Object.prototype.hasOwnProperty.call(INTENT_LOOKS.actions, iconKey) ? INTENT_LOOKS.actions[iconKey] : null;
  const iconId = actionLook !== null ? actionLook.icon : null;
  const emphasized = actionLook !== null && actionLook.emphasis;
  const amountColor = emphasized ? INTENT_LOOKS.tones.emphasis.textColor : INTENT_LOOKS.tones.plain.textColor;
  /** 子を持つ敵か（真なら攻撃の札（+子）と防御の札を別々に並べる）。 */
  const split = minionSkinOf(enemy.typeId) !== null;

  if (!split) {
    const cards = intentCardsOf(enemy.typeId, action, countdown, siege);
    ctx.save();
    if (entrance !== null && entrance.dx !== 0) ctx.translate(entrance.dx, 0);
    drawIntentCards(ctx, cards, { badge, x: spot.x, y: spotY, right: area.x + area.w });
    ctx.restore();
    return;
  }

  ctx.save();
  if (entrance !== null && entrance.dx !== 0) ctx.translate(entrance.dx, 0);

  /** 攻撃・防御の札の右に足す札（左から印の札、兵器の札）。w は札の幅、draw は左端の x を受けて描く、fuse は札の右端に右詰めで札の下に出す文字（兵器の札だけ）。 */
  const extras = [];
  if (parts.mark) {
    const markKind = action.mark.kind;
    const markLabel = markLabelText(markKind);
    ctx.font = INTENT_LOOKS.text.labelFont;
    const markW = badge.padX * 2 + badge.iconW + badge.gap + ctx.measureText(markLabel).width;
    extras.push({ w: markW, draw: (x) => drawMarkBadge(ctx, badge, markKind, markLabel, x, spotY, markW) });
  }
  if (siege !== null) {
    const siegeAmount = siegePowerText(siege.power);
    ctx.font = INTENT_LOOKS.text.amountFont;
    const siegeW = badge.padX * 2 + badge.iconW + badge.gap + ctx.measureText(siegeAmount).width;
    extras.push({
      w: siegeW,
      draw: (x) => drawSiegeBadge(ctx, badge, siegeAmount, siege.turnsLeft === 0, x, spotY, siegeW),
      fuse: siegeFuseText(siege.turnsLeft),
    });
  }
  drawSplitIntent(ctx, {
    badge, area, spot, spotY, action, parts, typeId: enemy.typeId,
    iconId, emphasized, amountColor, extras, countdown, siege,
  });
  ctx.restore();
}
