/**
 * 責務: 群れで描く敵の種類ごとの見え方（ENEMY_LOOKS の horde.place）から、体の大きさと並ぶ場所（群れの範囲・攻撃と守りの陣地）の配置を組み立てる。
 * 標準（place が null）は layout.js が渡す標準の配置のまま。帯の敵は親の絵の上下の帯（横の範囲 bandSpan）に並べる。状態は持たず、js/looks/enemyLooks.js だけを import する。
 */

import { ENEMY_LOOKS } from '../looks/enemyLooks.js';

/**
 * 群れの敵の種類ごとの配置。
 * @typedef {Object} HordePlace
 * @property {number} size 体の大きさ（直径）
 * @property {{ x: number, y: number, w: number, h: number }|null} area 群れの足元の中心が入る範囲（帯の行は null）
 * @property {Array<{ x: number, y: number, w: number, h: number }>|null} bands 親の絵の上下の帯 `[上（奥）, 下（手前）]`（横の範囲は、見え方に `bandSpan` があればそれに替わる。帯の行だけ。番号 i の家は `bandSlot(bands, i)`。ほかは null）
 * @property {{ x: number, y: number }|null} front 絵の手前に描く範囲（帯の行だけ。ほかは null）
 * @property {{ enemy: { x: number, y: number, w: number, h: number }, enemyGuard: { x: number, y: number, w: number, h: number } }} camps 攻撃の兵・守りの兵の陣地
 */

/**
 * 群れの敵（見え方の `horde` が null でない敵）の種類ごとの配置を作る。`horde.place` が null（標準）の敵は `standard` そのもの（同じオブジェクト）を返す。
 * 群れの敵の絵 `horde.skin` と大きさ・並ぶ場所 `horde.place` は同じ区切りに持つ（`hordeSkins.js` の `HORDE_SKINS` と同じ識別子）。
 * 標準でない敵は、縦を兵の足元の範囲から上を `size − 標準の大きさ` だけ削る（体の上端が標準の兵と同じ高さになる）。
 * 群れの範囲だけ、`area.h` があれば高さを `min(area.h, 削った後の高さ)` にする（攻撃・守りの陣地は削った後の高さのまま）。
 * 帯の敵（`bands` が真）は、群れの範囲 `area` は null で、帯と絵の手前の範囲は `figureBands` から受け取る（陣地は同じ式）。
 * 見え方に `bandSpan` があれば、受け取った2つの帯の `x`・`w` だけをそれに置き換える（y・h と `front` はそのまま。書かなければ親の体の枠の横の範囲のまま）。
 * @param {Object} params 引数
 * @param {number} params.groundY 地面の下端の y（足元の範囲の下端）
 * @param {number} params.fieldH 兵の足元の範囲の高さ
 * @param {HordePlace} params.standard 標準の大きさと3つの範囲（凍結して渡す。標準の行はこのオブジェクトをそのまま返す）
 * @param {function(string): { bands: ReadonlyArray<{ x: number, y: number, w: number, h: number }>, front: { x: number, y: number } }} params.figureBands 帯の行の識別子から、親の絵の上下の帯と絵の手前の範囲を返す関数（`layout.js` が `minionPlaces.js` の `createFigureBands` で作って渡す。親の絵は見え方の `figure`、群れは `horde` の別々の項目で描く）
 * @returns {Readonly<Record<string, HordePlace>>} 識別子 → 配置（凍結）
 * @throws {Error} 帯でない行の `area` が null のとき
 */
export function createHordePlaces({ groundY, fieldH, standard, figureBands }) {
  /** @type {Record<string, HordePlace>} */
  const places = {};
  for (const [typeId, look] of Object.entries(ENEMY_LOOKS)) {
    if (look.horde === null) continue;
    const def = look.horde.place;
    if (def === null) {
      places[typeId] = standard;
      continue;
    }
    const cut = Math.max(0, def.size - standard.size);
    const y = groundY - fieldH + cut;
    const h = fieldH - cut;
    const camps = Object.freeze({
      enemy: Object.freeze({ x: def.enemy.x, y, w: def.enemy.w, h }),
      enemyGuard: Object.freeze({ x: def.enemyGuard.x, y, w: def.enemyGuard.w, h }),
    });
    if (def.bands) {
      const { bands: figureBandList, front } = figureBands(typeId);
      const span = def.bandSpan;
      const bands = span === undefined
        ? figureBandList
        : Object.freeze(figureBandList.map((band) => Object.freeze({ ...band, x: span.x, w: span.w })));
      places[typeId] = Object.freeze({ size: def.size, area: null, bands, front, camps });
      continue;
    }
    if (def.area === null) {
      throw new Error(`群れの範囲 area がありません（bands が偽）: ${typeId}`);
    }
    const areaH = def.area.h === undefined ? h : Math.min(def.area.h, h);
    places[typeId] = Object.freeze({
      size: def.size,
      area: Object.freeze({ x: def.area.x, y, w: def.area.w, h: areaH }),
      bands: null,
      front: null,
      camps,
    });
  }
  return Object.freeze(places);
}
