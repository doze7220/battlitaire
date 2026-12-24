/**
 * 責務: 戦闘の段の左上に、攻撃・防御・修理の兵の人数（スートの絵と数の文字。精鋭の上振れがあれば数をオレンジにして右下に「+◯」。石像がいれば右上に灰色の「石N」、残り火があれば同じ場所に「火N」）を枠つきで描く。
 * 状態は変えず、数は渡された値をそのまま文字にする。ルール層・演出の記録は実行時に import しない。
 */

import { roundRectPath } from './cardView.js';
import { drawSpriteCentered } from './spriteView.js';
import { gaugeSprite } from './suitStyle.js';
import { ELITE_ACCENT_COLOR } from './eliteStyle.js';
import { stoneCountText, emberCountText } from './battleText.js';
import { HUD_BOX_LOOKS } from '../looks/hudBoxLooks.js';
import { EMBER_LOOKS } from '../looks/emberLooks.js';

/**
 * 人数を表示する役割の順（攻撃・防御・修理）。
 * @type {ReadonlyArray<string>}
 */
export const ROLE_ORDER = Object.freeze(['attack', 'defense', 'heal']);

/** 上振れ「+◯」のフォント（数の約半分の大きさ） */
const EXTRA_FONT = 'bold 11px sans-serif';
/** 数の右端と「+◯」の左端の間隔 */
const EXTRA_GAP_X = 2;
/** 「+◯」の中心 y の、数の中心 y からの下へのずれ（右下に置く） */
const EXTRA_DY = 6;
/** 石像の人数「石N」と残り火の数「火N」のフォント（上振れの文字と同じ大きさ） */
const STONE_FONT = 'bold 11px sans-serif';
/** 石像の人数「石N」の色（灰色） */
const STONE_COLOR = '#b4b9c4';
/** 「石N」「火N」の中心 y の、数の中心 y からの上へのずれ（右上に置く。上振れの「+◯」の上） */
const STONE_DY = -6;
/** 上振れがないときの上振れの値 */
const NO_EXTRAS = Object.freeze({ attack: 0, defense: 0, heal: 0 });

/**
 * 人数の表示（枠・役割ごとの絵と文字）を描く。
 * 人数の表示は押せない部品。
 * 枠の右側をタップすると TURN のメニューが開く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout['troopCounter']} counterLayout 配置（枠・絵の大きさ・項目ごとの位置。項目は ROLE_ORDER の順）
 * @param {{ attack: number, defense: number, heal: number }} counts 役割ごとの数（人数 + 精鋭の上振れ）
 * @param {{ attack: number, defense: number, heal: number }} [extras] 役割ごとの上振れ（0 より大きいと数をオレンジにして右下に「+◯」を出す。省略は 0）
 * @param {Readonly<Record<string, number>>|null} [stones] 役割ごとの石像の人数（1 以上の役割は、数の右上に灰色の小さな「石N」を出す。石像は生きた兵の数に混ぜない。省略・null は出さない）
 * @param {import('../anim/emberShow.js').EmberLook|null} [embers] 残り火の見た目（`counts` が 1 以上の役割は、「石N」と同じ場所・大きさで「火N」を出す。石像と残り火を両方持つ敵はいないので重ならない。省略・null は出さない）
 * @returns {void}
 */
export function drawTroopCounter(ctx, counterLayout, counts, extras = NO_EXTRAS, stones = null, embers = null) {
  const { box, iconSize, items } = counterLayout;
  ctx.save();
  roundRectPath(ctx, box.x, box.y, box.w, box.h, HUD_BOX_LOOKS.radius);
  ctx.fillStyle = HUD_BOX_LOOKS.fill;
  ctx.fill();
  ctx.font = HUD_BOX_LOOKS.font;
  ctx.fillStyle = HUD_BOX_LOOKS.color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < ROLE_ORDER.length; i += 1) {
    const role = ROLE_ORDER[i];
    const item = items[i];
    const spriteId = gaugeSprite(role);
    if (spriteId !== null) drawSpriteCentered(ctx, spriteId, item.iconX, item.iconY, iconSize);
    const extra = extras[role] ?? 0;
    const text = String(counts[role]);
    if (extra > 0) {
      ctx.font = HUD_BOX_LOOKS.font;
      ctx.fillStyle = ELITE_ACCENT_COLOR;
      ctx.fillText(text, item.textX, item.textY);
      const textW = ctx.measureText(text).width;
      ctx.font = EXTRA_FONT;
      ctx.fillText(`+${extra}`, item.textX + textW + EXTRA_GAP_X, item.textY + EXTRA_DY);
      ctx.font = HUD_BOX_LOOKS.font;
      ctx.fillStyle = HUD_BOX_LOOKS.color;
    } else {
      ctx.fillText(text, item.textX, item.textY);
    }
    const stone = stones === null ? 0 : (stones[role] ?? 0);
    if (stone > 0) {
      ctx.font = HUD_BOX_LOOKS.font;
      const textW = ctx.measureText(text).width;
      ctx.font = STONE_FONT;
      ctx.fillStyle = STONE_COLOR;
      ctx.fillText(stoneCountText(stone), item.textX + textW + EXTRA_GAP_X, item.textY + STONE_DY);
      ctx.font = HUD_BOX_LOOKS.font;
      ctx.fillStyle = HUD_BOX_LOOKS.color;
    }
    const ember = embers === null ? 0 : (embers.counts[role] ?? 0);
    if (ember > 0) {
      ctx.font = HUD_BOX_LOOKS.font;
      const textW = ctx.measureText(text).width;
      ctx.font = STONE_FONT;
      ctx.fillStyle = EMBER_LOOKS.countColor;
      ctx.fillText(emberCountText(ember), item.textX + textW + EXTRA_GAP_X, item.textY + STONE_DY);
      ctx.font = HUD_BOX_LOOKS.font;
      ctx.fillStyle = HUD_BOX_LOOKS.color;
    }
  }
  ctx.restore();
}
