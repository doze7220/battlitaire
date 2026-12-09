/**
 * 責務: 予告の札の部品（札の列を測って合計の幅で中央にそろえて並べ、札ごとの塗り・縁・絵・数字・文字と札の下の文字を描く）と、敵の頭の上に出す入口（札の上端の位置を求め、札の列の組み立てを呼んで部品に渡す）。
 * 札の大きさ・色・文字の値は js/looks/intentLooks.js から読み、札の列は js/view/intentCards.js が組み立てる。状態は変えず、ルール層・anim は実行時に import しない。
 */

import { roundRectPath } from './cardView.js';
import { unknownIntentText } from './battleText.js';
import { intentCardsOf } from './intentCards.js';
import { drawIntentIcon, drawSpriteCentered, isUnitSprite, drawUnitFit } from './spriteView.js';
import { drawMarkIcon } from './markLooks.js';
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
 * 予告の札の部品。札の列（intentCardsOf の結果）を受けて、全部の札を並べて描く。
 * 札の列全体を合計の幅で中央にそろえ、右端からはみ出すときは左へ寄せる（札の間は badge.minionGap＝INTENT_LOOKS.badge.cardGapX。「+」は battleText.js の intentMinionJoinText）。
 * 印の絵は markLooks.js の drawMarkIcon（表にない印は「？」）、スプライトの絵のうちユニットの絵（子・兵器・城）は絵の実際の範囲を iconW の正方形に収め（縦は下端そろえ）、絵の部品の side が敵の側なら反転して描く（drawUnitFit）、札の色は札の列が持つ。cards が空なら何もしない。引数は書き換えない。ctx の設定は内部で save／restore に囲む。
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
            if (isUnitSprite(piece.id)) {
              drawUnitFit(ctx, piece.id, { x: cx - badge.iconW / 2, y: cy - badge.iconW / 2, w: badge.iconW, h: badge.iconW }, piece.side);
            } else {
              drawSpriteCentered(ctx, piece.id, cx, cy, badge.iconW);
            }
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
 * 敵の頭の上の予告の札と、その下の数え下ろしを描く。札の上端の高さは scaledIntentY（体の縮みで下がるのは intentFollowsBody の敵だけ。数え下ろしも同じ高さ）、兵器の敵は siegePlaces の intentDy だけ下げる。
 * 敵ごとの札の並びは見え方の intent で決まり、札の列は intentCardsOf が組み立てて drawIntentCards で描く。引数は読むだけで書き換えない。
 * enemy.intent が null、または enemy.hp が 0 以下なら何も描かない（数え下ろしも）。
 * entrance が null でなく visible が偽なら何も描かず、dx が 0 でなければ右へずらして描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（enemyFigures[typeId].intent・enemyIntent・siegePlaces・intentBadge・area を読む）
 * @param {{ typeId: string, hp: number, maxHp: number, intent: import('../rules/combatants.js').EnemyIntent|null }} enemy 表示する敵（札と数え下ろしの高さは HP と最大 HP と表の `minScale` の体の縮みに合わせて下げる。ほかの項目は読まない）
 * @param {number|null} countdown 攻撃までの残りフェーズ数。null なら数え下ろしを描かない
 * @param {import('../anim/enemyEntrance.js').EnemyEntranceLook|null} entrance 段取りの間の敵の入りの見た目。攻防の演出中は null
 * @param {import('./siegeView.js').SiegeDrawValues|null} [siege=null] 攻城兵器の値（なければ null、または兵器の体が見えない間（isSiegeBodyShown が偽の間）は、兵器の札と「発動まで」の文字を描かない）。撃つターン（turnsLeft が 0）は赤い札。「発動まで あとN」「このターン発動」は兵器の札の右端に右詰めで、数え下ろしと同じ高さに描く
 * @param {Readonly<Record<string, number>>|null} [vanish=null] 石像がある間の、ゲージごとの残りの消える数（あれば札の列に灰色の消える数の札を足す。なければ null）
 * @param {ReadonlyArray<{ head: number, target: string, amount: number }>|null} [bites=null] 首ごとの噛む先と量（`game.biteTargets()` の値。あれば首ごとの札の噛む先の絵に使う。なければ null）
 * @returns {void}
 */
export function drawEnemyIntent(ctx, battleLayout, enemy, countdown, entrance, siege = null, vanish = null, bites = null) {
  const action = enemy.intent;
  if (action === null || enemy.hp <= 0) return;
  if (entrance !== null && !entrance.visible) return;

  const hasFigure = Object.prototype.hasOwnProperty.call(battleLayout.enemyFigures, enemy.typeId);
  const fig = hasFigure ? battleLayout.enemyFigures[enemy.typeId] : null;
  const spot = fig !== null ? fig.intent : battleLayout.enemyIntent;
  const hasSiegePlace = Object.prototype.hasOwnProperty.call(battleLayout.siegePlaces, enemy.typeId);
  const siegeDy = hasSiegePlace ? battleLayout.siegePlaces[enemy.typeId].intentDy : 0;
  const spotY = (fig !== null ? scaledIntentY(fig, bodyScale(fig.minScale, enemy.hp, enemy.maxHp)) : spot.y) + siegeDy;
  const area = battleLayout.area;
  const cards = intentCardsOf(enemy.typeId, action, countdown, siege, vanish, bites);
  ctx.save();
  if (entrance !== null && entrance.dx !== 0) ctx.translate(entrance.dx, 0);
  drawIntentCards(ctx, cards, { badge: battleLayout.intentBadge, x: spot.x, y: spotY, right: area.x + area.w });
  ctx.restore();
}
