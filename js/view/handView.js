/**
 * 責務: 控え（コードの名前は `hand`）の空き枠・カード・動いている最中のカードを隠す描画・選択中の枠と入れられる枠の強調・効いていない札の暗さを描く。
 * 状態は変えず、ルール層は実行時に import しない。
 */

import { NO_FACE, drawCardFace, drawCardTint, drawEmptySlot, drawHighlight } from './cardView.js';

const EMPTY_LABEL = '控え';
const SELECT_COLOR = '#ffd84a';
const HOLDABLE_COLOR = '#7be07b';
/** 効いていない札に重ねる色（試遊で決め直す）。 */
const IDLE_TINT_COLOR = '#000000';
/** 効いていない札に重ねる色の濃さ（試遊で決め直す）。 */
const IDLE_TINT_ALPHA = 0.4;

/**
 * 控えの描画に使う表示用の値。
 * @typedef {Object} HandViewState
 * @property {number|null} selectedSlot 選択中の控えの枠の番号（なければ null）
 * @property {number[]} holdSlots 山札のカードを入れられる枠の番号
 * @property {Set<number>} [hiddenIds] 描かないカードの ID（動いている最中のカード。そのカードの枠は空き枠として描く。未指定なら隠さない）
 * @property {Set<number>} [idleIds] 効いていない札の ID（少し暗くする。未指定なら暗くしない）
 * @property {(card: import('../rules/card.js').Card) => import('./cardView.js').CardFaceValues} [faceOf] 札 → 札の表に出す値（未指定なら NO_FACE）
 */

/**
 * 控えを描く。枠は控えの枠の数（`hand.length`）から配置の `slotsFor` で引き、奥（番号の小さい枠）から手前の順に描く（2枠以上は縮めて斜めに重なる）。状態は変えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').HandLayout} handLayout 控えの配置
 * @param {(import('../rules/card.js').Card|null)[]} hand 控え（null は空き枠。長さが枠の数）
 * @param {HandViewState} state 表示用の値
 * @returns {void}
 */
export function drawHand(ctx, handLayout, hand, state) {
  const slots = handLayout.slotsFor(hand.length);
  for (let s = 0; s < slots.length; s++) {
    const { x, y, w, h } = slots[s];
    const held = hand[s] ?? null;
    const card = held !== null && state.hiddenIds?.has(held.id) ? null : held;
    if (card === null) {
      drawEmptySlot(ctx, x, y, w, h, EMPTY_LABEL);
      if (state.holdSlots.includes(s)) drawHighlight(ctx, x, y, w, h, HOLDABLE_COLOR);
    } else {
      drawCardFace(ctx, x, y, w, h, card, state.faceOf ? state.faceOf(card) : NO_FACE);
      if (state.idleIds?.has(card.id)) drawCardTint(ctx, x, y, w, h, IDLE_TINT_COLOR, IDLE_TINT_ALPHA);
      if (state.selectedSlot === s) drawHighlight(ctx, x, y, w, h, SELECT_COLOR);
    }
  }
}
