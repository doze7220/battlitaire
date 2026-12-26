/**
 * 責務: 敵の予告の枠（右上の決まった場所の1段目にメイン予告の札を右から並べ、その下のサブ行動予告エリアに札に付く文字とメイン以外の札を右詰めで並べて描く）。
 * 置き場所と大きさは layout.js の intentPanel、枠の見た目は js/looks/hudBoxLooks.js、予告だけの値は js/looks/intentLooks.js から読み、札の列は js/view/intentCards.js が組み立てる。状態は変えず、ルール層・anim は実行時に import しない。
 */

import { roundRectPath } from './cardView.js';
import { unknownIntentText } from './battleText.js';
import { intentCardsOf } from './intentCards.js';
import { drawIntentIcon, drawSpriteCentered, isUnitSprite, drawUnitFit, unitFitRect } from './spriteView.js';
import { drawMarkIcon } from './markLooks.js';
import { HUD_BOX_LOOKS } from '../looks/hudBoxLooks.js';
import { INTENT_LOOKS } from '../looks/intentLooks.js';

/**
 * 枠の中の文字の色（style → 色）。amount・name は人数の表示と同じ色、label・gain・now は予告だけの色。
 * @param {'amount'|'name'|'label'|'gain'|'now'} style 文字の見た目
 * @returns {string} 文字の色
 */
function pieceTextColor(style) {
  if (style === 'label') return INTENT_LOOKS.text.labelColor;
  if (style === 'gain') return INTENT_LOOKS.text.gainColor;
  if (style === 'now') return INTENT_LOOKS.text.nowColor;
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
 * 「罠が効かない」印を描く。罠の絵を一辺 size の正方形に収めて中心 (cx, cy) に置き、その上に×（縁の線の上に色の線）を重ねる。
 * ctx の設定は呼ぶ側の save／restore の中で変える。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} id 罠の絵の SPRITE_IDS の値
 * @param {number} cx 印の中心の x
 * @param {number} cy 印の中心の y
 * @param {number} size 印の一辺
 * @param {string} side 絵の陣営（`SIDES` の値）
 * @returns {void}
 */
function drawTrapPassIcon(ctx, id, cx, cy, size, side) {
  const aspect = unitFitRect(id, cx, cy, 1).w;
  const h = Math.min(size, size / aspect);
  drawUnitFit(ctx, id, unitFitRect(id, cx, cy + h / 2, h), side);
  const { color, width, edgeColor, edgeWidth, half } = INTENT_LOOKS.trapPass;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - half, cy - half);
  ctx.lineTo(cx + half, cy + half);
  ctx.moveTo(cx + half, cy - half);
  ctx.lineTo(cx - half, cy + half);
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = edgeWidth;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

/**
 * 札1枚を、左端 left・上端 y の枠として描く（枠の塗り・中身）。
 * 印の絵は markLooks.js の drawMarkIcon、予告の絵は drawIntentIcon、ユニットの絵（子・兵器・城）は iconW の正方形に収め、絵の部品の side が敵の側なら反転して描く（drawUnitFit）。絵の id が null は「？」の文字。「罠が効かない」印は drawTrapPassIcon。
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
        } else if (piece.draw === 'trapPass') {
          drawTrapPassIcon(ctx, piece.id, cx, cy, panel.iconW, piece.side);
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
}

/**
 * サブ行動予告エリアに出す文字の板の幅を測る（板の幅 = min(文字の幅, noteMaxW) + notePadX × 2）。
 * @param {CanvasRenderingContext2D} ctx 描画先（フォントを設定して測る。呼ぶ側の save／restore の中で呼ぶこと）
 * @param {import('./intentCards.js').IntentNote} note 文字
 * @param {import('./layout.js').IntentPanelLayout} panel 予告の枠の置き場所と大きさ
 * @returns {number} 板の幅
 */
function measureNote(ctx, note, panel) {
  ctx.font = HUD_BOX_LOOKS.font;
  return Math.min(ctx.measureText(note.text).width, panel.noteMaxW) + panel.notePadX * 2;
}

/**
 * サブ行動予告エリアに出す文字の板（塗りと文字）を、左端 left・上端 y・幅 plateW で描く。now が真なら「このターン発動」の色で出す。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./intentCards.js').IntentNote} note 文字
 * @param {import('./layout.js').IntentPanelLayout} panel 予告の枠の置き場所と大きさ
 * @param {number} plateW measureNote の結果
 * @param {number} left 板の左端の x
 * @param {number} y 板の上端の y
 * @returns {void}
 */
function drawNotePlate(ctx, note, panel, plateW, left, y) {
  ctx.save();
  ctx.font = HUD_BOX_LOOKS.font;
  roundRectPath(ctx, left, y, plateW, panel.noteH, HUD_BOX_LOOKS.radius);
  ctx.fillStyle = HUD_BOX_LOOKS.fill;
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = note.now ? INTENT_LOOKS.text.nowColor : HUD_BOX_LOOKS.color;
  ctx.fillText(note.text, left + plateW / 2, y + panel.noteH / 2, panel.noteMaxW);
  ctx.restore();
}

/**
 * 予告の札（intentCardsOf の結果）を、1段目とサブ行動予告エリアに描く。
 * 1段目: rows.main の1枚目の右端を panel.right、上端を panel.top に置き、2枚目からはその左へ panel.cardGap をあけて並べる。折り返さず、広い札は左へはみ出してよい（縮めない）。
 * サブ行動予告エリア: rows.sub の1つ目の右端を panel.sub.x + panel.sub.w にそろえ、2つ目からはその左へ panel.sub.itemGap をあけて1段に並べる。入りきらなければ左へはみ出してよい（縮めない）。札・文字の板はエリアの高さ（panel.sub.h）の中で上下の真ん中に置く。
 * rows.main・rows.sub が空ならその分は何も描かない。引数は書き換えない。ctx の設定は内部で save／restore に囲む。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').IntentPanelLayout} panel 予告の枠の置き場所と大きさ
 * @param {import('./intentCards.js').IntentRows} rows 1段目の札とサブ行動予告エリアの物（どちらも先頭が右端）
 * @returns {void}
 */
function drawIntentRows(ctx, panel, rows) {
  ctx.save();
  let cursorRight = panel.right;
  for (const card of rows.main) {
    const m = measureCard(ctx, card, panel);
    drawCard(ctx, card, m, panel, cursorRight - m.w, panel.top);
    cursorRight -= m.w + panel.cardGap;
  }
  const area = panel.sub;
  const cardY = area.y + (area.h - panel.h) / 2;
  const noteY = area.y + (area.h - panel.noteH) / 2;
  cursorRight = area.x + area.w;
  for (const item of rows.sub) {
    if (item.type === 'card') {
      const m = measureCard(ctx, item.card, panel);
      drawCard(ctx, item.card, m, panel, cursorRight - m.w, cardY);
      cursorRight -= m.w + area.itemGap;
    } else {
      const plateW = measureNote(ctx, item.note, panel);
      drawNotePlate(ctx, item.note, panel, plateW, cursorRight - plateW, noteY);
      cursorRight -= plateW + area.itemGap;
    }
  }
  ctx.restore();
}

/**
 * 敵の予告を、右上の決まった場所に枠として描く（人数の表示と同じ枠・数字のフォント。敵の位置・絵の動きによらない）。
 * 札の列（1段目の札とサブ行動予告エリアの物）は intentCardsOf が組み立て、並べ方は drawIntentRows が決める。引数は読むだけで書き換えない。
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
 * @param {{ count: number, now: boolean }|null} [burrow=null] 穴掘りの値（数と、このターン城を攻撃するか。なければ null。null なら穴掘りの札は描かない）
 * @param {number|null} [chantLeft=null] 「中断まで」の残り（攻防の演出の間の値。null なら予告の breakLine を出す）
 * @param {number|null} [revengeStock=null] 復讐の剣の溜まった量（攻防の演出の間の値。null なら予告の revenge.stock を出す）
 * @param {number|null} [meteorPower=null] チャージのメテオの量（攻防の演出の間の値。null なら予告の meteor.power を出す）
 * @param {import('../rules/trapGuard.js').TrapPassMarks|null} [trapPass=null] 「罠が効かない」印の答え（`game.trapPassMarks()` の値か、攻防の前の写し。null なら印を出さない）
 * @returns {void}
 */
export function drawEnemyIntent(ctx, panel, enemy, countdown, entrance, siege = null, vanish = null, bites = null, theft = 0, burrow = null, chantLeft = null, revengeStock = null, meteorPower = null, trapPass = null) {
  const action = enemy.intent;
  if (action === null || enemy.hp <= 0) return;
  if (entrance !== null && !entrance.visible) return;
  drawIntentRows(ctx, panel, intentCardsOf(enemy.typeId, action, countdown, siege, vanish, bites, theft, burrow, chantLeft, revengeStock, meteorPower, trapPass));
}
