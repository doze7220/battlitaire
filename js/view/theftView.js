/**
 * 責務: 行動回数を奪われるときに、城の当たりの範囲の中心から敵の体の中心へ弧を描いて飛ぶ金貨を描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。位置は演出の進み具合と配置から求める。
 */

import { drawSpriteCentered, SPRITE_IDS } from './spriteView.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/** 着く位置を縦にずらす段の数（金貨の番号をこの数で割った余りで、上・中・下の順にずらす）。 */
const SPREAD_ROWS = 3;

/**
 * 金貨が飛んで着く先（敵の体の中心）を求める。絵の行 `enemyFigures` があればその `rect` の中心、なければ群れの行 `hordePlaces` の `area` の中心。
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {string} typeId 敵の種類の識別子
 * @returns {{x: number, y: number}} 敵の体の中心
 * @throws {Error} 絵の行も、`area` を持つ群れの行もないとき
 */
function bodyCenterOf(battleLayout, typeId) {
  if (Object.prototype.hasOwnProperty.call(battleLayout.enemyFigures, typeId)) {
    const rect = battleLayout.enemyFigures[typeId].rect;
    return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
  }
  if (Object.prototype.hasOwnProperty.call(battleLayout.hordePlaces, typeId)) {
    const area = battleLayout.hordePlaces[typeId].area;
    if (area !== null) return { x: area.x + area.w / 2, y: area.y + area.h / 2 };
  }
  throw new Error(`theftView: 敵の体の位置がありません: ${typeId}`);
}

/**
 * 飛ぶ金貨を描く。金貨ごとに、城の当たりの範囲（`battleLayout.troops.castleHitArea`）の中心から敵の体の中心へ `progress` で補間した位置に、
 * 弧（頂点の持ち上がり `arcH`）を描いて金貨の絵（`SPRITE_IDS.gold`）を描く。着く位置は番号ごとに縦へ `spreadY` ずつずらす。大きさ・弧・ずらしは `BATTLE_STAGE_LOOKS.theft`。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置（`layout.battle`）
 * @param {string} typeId 攻防をした敵の種類の識別子
 * @param {import('../anim/theftShow.js').TheftCoinLook[]|null} coins 見える金貨（`BattleLook.theftCoins`。null か空なら描かない）
 * @returns {void}
 * @throws {Error} 敵の体の位置がないとき（金貨があるときだけ）
 */
export function drawTheftCoins(ctx, battleLayout, typeId, coins) {
  if (coins === null || coins.length === 0) return;
  const look = BATTLE_STAGE_LOOKS.theft;
  const hit = battleLayout.troops.castleHitArea;
  const fromX = hit.x + hit.w / 2;
  const fromY = hit.y + hit.h / 2;
  const to = bodyCenterOf(battleLayout, typeId);
  ctx.save();
  for (const coin of coins) {
    const toY = to.y + ((coin.index % SPREAD_ROWS) - (SPREAD_ROWS - 1) / 2) * look.spreadY;
    const x = fromX + (to.x - fromX) * coin.progress;
    const y = fromY + (toY - fromY) * coin.progress - Math.sin(Math.PI * coin.progress) * look.arcH;
    drawSpriteCentered(ctx, SPRITE_IDS.gold, x, y, look.coinSize);
  }
  ctx.restore();
}
