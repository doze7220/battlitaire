/**
 * 責務: 攻防の後まで待つ札（画面の中央に並べる札）の置き場所と大きさを、`layout.js` の配置の矩形から求める。
 * 状態は変えず、ルール層は import しない。
 */

/** 中央の札の、今の札に対する大きさの倍率（枠・絵・文字に同じく掛ける）。 */
export const WAITING_CARD_SCALE = 0.8;

/** 1枚目の上端の、行動のゲージの帯の上端からの上への距離（px）。札の下端（光と揺れを含む）が山札の表の札にかからない値。試遊で決め直す。 */
export const WAITING_CARD_RAISE_Y = 40;

/** 次の札を右へずらす幅（px）。試遊で決め直す。 */
export const WAITING_CARD_STEP_X = 68;

/** 次の札を下へずらす幅（px）。試遊で決め直す。 */
export const WAITING_CARD_STEP_Y = 4;

/**
 * 中央の札1枚の置き場所。
 * @typedef {Object} WaitingCardPlace
 * @property {number} x 左端
 * @property {number} y 上端（揺れを含まない）
 * @property {number} w 幅
 * @property {number} h 高さ
 * @property {number} scale 札の中身の倍率（`drawCardFace` の文字に掛ける倍率）
 */

/**
 * 中央の札の配置。
 * @typedef {Object} WaitingCardLayout
 * @property {(count: number) => WaitingCardPlace[]} placesFor 枚数から、放った順の置き場所を返す（左から右へずらし、全体を画面の中央にそろえる。0 以下なら空）
 */

/**
 * 中央の札の配置を作る。
 * @param {import('./layout.js').Layout} layout 画面の配置
 * @returns {WaitingCardLayout} 中央の札の配置
 */
export function createWaitingCardLayout(layout) {
  const w = layout.card.w * WAITING_CARD_SCALE;
  const h = layout.card.h * WAITING_CARD_SCALE;
  const centerX = layout.screen.width / 2;
  const top = layout.actionGauge.band.y - WAITING_CARD_RAISE_Y;
  return {
    placesFor: (count) => {
      const left = centerX - (w + WAITING_CARD_STEP_X * (count - 1)) / 2;
      const places = [];
      for (let i = 0; i < count; i++) {
        places.push({
          x: left + WAITING_CARD_STEP_X * i,
          y: top + WAITING_CARD_STEP_Y * i,
          w,
          h,
          scale: WAITING_CARD_SCALE,
        });
      }
      return places;
    },
  };
}
