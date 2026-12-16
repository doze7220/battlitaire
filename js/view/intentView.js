/**
 * 責務: 敵の予告の枠（右上の決まった場所に、札の列の1枚を枠1つにして右から左へ並べ、収まらない枠は次の段へ送り、枠・絵・文字と枠の下の文字を描く）。
 * 置き場所と大きさは layout.js の intentPanel、枠の見た目は js/looks/hudBoxLooks.js、予告だけの値は js/looks/intentLooks.js から読み、札の列は js/view/intentCards.js が組み立てる。状態は変えず、ルール層・anim は実行時に import しない。
 */

import { roundRectPath } from './cardView.js';
import { unknownIntentText } from './battleText.js';
import { intentCardsOf } from './intentCards.js';
import { drawIntentIcon, drawSpriteCentered, isUnitSprite, drawUnitFit } from './spriteView.js';
import { drawMarkIcon } from './markLooks.js';
import { HUD_BOX_LOOKS } from '../looks/hudBoxLooks.js';
import { INTENT_LOOKS } from '../looks/intentLooks.js';

/**
 * 枠の中の文字の色（style → 色）。amount・name は人数の表示と同じ色、label・gain は予告だけの色。
 * @param {'amount'|'name'|'label'|'gain'} style 文字の見た目
 * @returns {string} 文字の色
 */
function pieceTextColor(style) {
  if (style === 'label') return INTENT_LOOKS.text.labelColor;
  if (style === 'gain') return INTENT_LOOKS.text.gainColor;
  return HUD_BOX_LOOKS.color;
}

/**
 * 札1枚の枠の幅と、群れごと・物ごとの幅を測る（枠の幅 = 左右の余白 + 群れの間 + 群れごとの（物の幅の合計 + 物の間））。絵は iconW、文字は HUD_BOX_LOOKS.font で測る。
 * @param {CanvasRenderingContext2D} ctx 描画先（フォントを設定して測る。呼ぶ側の save／restore の中で呼ぶこと）
 * @param {import('./intentCards.js').IntentCard} card 札
 * @param {import('./layout.js').IntentPanelLayout} panel 予告の枠の置き場所と大きさ
 * @returns {{ w: number, groups: number[][] }} w: 枠の幅、groups: 群れごと・物ごとの幅
 */
function measureCard(ctx, card, panel) {
  ctx.font = HUD_BOX_LOOKS.font;
  let w = panel.padX * 2 + panel.sideGap * (card.groups.length - 1);
  const groups = card.groups.map((group) => {
    let gw = panel.gap * (group.length - 1);
    const widths = group.map((piece) => (piece.type === 'icon' ? panel.iconW : ctx.measureText(piece.text).width));
    for (const pw of widths) gw += pw;
    w += gw;
    return widths;
  });
  return { w, groups };
}

/**
 * 札1枚を、左端 left・上端 y の枠として描く（枠の塗り・中身・枠の下の文字）。
 * 印の絵は markLooks.js の drawMarkIcon、予告の絵は drawIntentIcon、ユニットの絵（子・兵器・城）は iconW の正方形に収め、絵の部品の side が敵の側なら反転して描く（drawUnitFit）。絵の id が null は「？」の文字。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./intentCards.js').IntentCard} card 札
 * @param {{ w: number, groups: number[][] }} m measureCard の結果
 * @param {import('./layout.js').IntentPanelLayout} panel 予告の枠の置き場所と大きさ
 * @param {number} left 枠の左端の x
 * @param {number} y 枠の上端の y
 * @returns {void}
 */
function drawCard(ctx, card, m, panel, left, y) {
  ctx.save();
  roundRectPath(ctx, left, y, m.w, panel.h, HUD_BOX_LOOKS.radius);
  ctx.fillStyle = HUD_BOX_LOOKS.fill;
  ctx.fill();
  ctx.restore();
  const cy = y + panel.h / 2;
  let cursor = left + panel.padX;
  card.groups.forEach((group, gi) => {
    group.forEach((piece, pi) => {
      const pw = m.groups[gi][pi];
      if (piece.type === 'icon') {
        const cx = cursor + panel.iconW / 2;
        ctx.save();
        if (piece.draw === 'mark') {
          drawMarkIcon(ctx, piece.id, cx, cy, panel.iconW);
        } else if (piece.id === null) {
          ctx.font = HUD_BOX_LOOKS.font;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = HUD_BOX_LOOKS.color;
          ctx.fillText(unknownIntentText(), cx, cy);
        } else if (piece.draw === 'intent') {
          drawIntentIcon(ctx, piece.id, cx, cy, panel.iconW);
        } else if (isUnitSprite(piece.id)) {
          drawUnitFit(ctx, piece.id, { x: cx - panel.iconW / 2, y: cy - panel.iconW / 2, w: panel.iconW, h: panel.iconW }, piece.side);
        } else {
          drawSpriteCentered(ctx, piece.id, cx, cy, panel.iconW);
        }
        ctx.restore();
      } else {
        ctx.save();
        ctx.font = HUD_BOX_LOOKS.font;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = pieceTextColor(piece.style);
        ctx.fillText(piece.text, cursor, cy);
        ctx.restore();
      }
      cursor += pw + panel.gap;
    });
    cursor += panel.sideGap - panel.gap;
  });
  for (const note of card.notes) {
    ctx.save();
    ctx.font = HUD_BOX_LOOKS.font;
    const textW = Math.min(ctx.measureText(note.text).width, panel.noteMaxW);
    const plateW = textW + panel.notePadX * 2;
    const plateX = note.align === 'right' ? left + m.w - plateW : left + m.w / 2 - plateW / 2;
    const plateY = y + panel.noteDy;
    roundRectPath(ctx, plateX, plateY, plateW, panel.noteH, HUD_BOX_LOOKS.radius);
    ctx.fillStyle = HUD_BOX_LOOKS.fill;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = note.now ? INTENT_LOOKS.text.nowColor : HUD_BOX_LOOKS.color;
    ctx.fillText(note.text, plateX + plateW / 2, plateY + panel.noteH / 2, panel.noteMaxW);
    ctx.restore();
  }
}

/**
 * 札の列（intentCardsOf の結果）を、右上の決まった場所に枠として並べて描く。
 * 1枚目を1段目の右端（panel.right）に置き、2枚目からはその左へ panel.cardGap をあけて並べる。次の枠の左端が panel.left より左に出て、その段にすでに枠があれば、次の段（panel.top + panel.rowStep × 段）の右端から並べ直す。1枚で広い枠はその段に1枚で置き、左へはみ出してよい（縮めない）。cards が空なら何もしない。引数は書き換えない。ctx の設定は内部で save／restore に囲む。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').IntentPanelLayout} panel 予告の枠の置き場所と大きさ
 * @param {import('./intentCards.js').IntentCard[]} cards 右から並べる札（先頭が右端）
 * @returns {void}
 */
function drawIntentRows(ctx, panel, cards) {
  if (cards.length === 0) return;
  ctx.save();
  const measured = cards.map((card) => measureCard(ctx, card, panel));
  let row = 0;
  let cursorRight = panel.right;
  let countInRow = 0;
  cards.forEach((card, i) => {
    const m = measured[i];
    if (countInRow > 0 && cursorRight - m.w < panel.left) {
      row += 1;
      cursorRight = panel.right;
      countInRow = 0;
    }
    drawCard(ctx, card, m, panel, cursorRight - m.w, panel.top + panel.rowStep * row);
    cursorRight -= m.w + panel.cardGap;
    countInRow += 1;
  });
  ctx.restore();
}

/**
 * 敵の予告を、右上の決まった場所に枠として描く（人数の表示と同じ枠・数字のフォント。敵の位置・絵の動きによらない）。
 * 札の列は intentCardsOf が組み立て、並べ方は drawIntentRows が決める。引数は読むだけで書き換えない。
 * enemy.intent が null、または enemy.hp が 0 以下なら何も描かない。entrance が null でなく visible が偽なら何も描かない（entrance.dx は使わない）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').IntentPanelLayout} panel 予告の枠の置き場所と大きさ（`BattleLayout.intentPanel`）
 * @param {{ typeId: string, hp: number, intent: import('../rules/combatants.js').EnemyIntent|null }} enemy 表示する敵（ほかの項目は読まない）
 * @param {number|null} countdown 攻撃までの残りフェーズ数。null なら数え下ろしを描かない
 * @param {import('../anim/enemyEntrance.js').EnemyEntranceLook|null} entrance 段取りの間の敵の入りの見た目（見えるかだけを読む）。攻防の演出中は null
 * @param {import('./siegeView.js').SiegeDrawValues|null} [siege=null] 攻城兵器の値（なければ null、または兵器の体が見えない間は兵器の札を描かない）
 * @param {Readonly<Record<string, number>>|null} [vanish=null] 石像がある間の、ゲージごとの残りの消える数（なければ null）
 * @param {ReadonlyArray<{ head: number, target: string, amount: number }>|null} [bites=null] 首ごとの噛む先と量（`game.biteTargets()` の値。なければ null）
 * @param {number} [theft=0] 攻撃が全部城に通ったときに次のターンの行動回数から引かれる数（`game.theftForecast()` の値。0 なら札に出さない）
 * @returns {void}
 */
export function drawEnemyIntent(ctx, panel, enemy, countdown, entrance, siege = null, vanish = null, bites = null, theft = 0) {
  const action = enemy.intent;
  if (action === null || enemy.hp <= 0) return;
  if (entrance !== null && !entrance.visible) return;
  drawIntentRows(ctx, panel, intentCardsOf(enemy.typeId, action, countdown, siege, vanish, bites, theft));
}
