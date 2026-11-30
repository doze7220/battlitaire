/**
 * 責務: 群れで描く敵の種類ごとの、体の大きさと並ぶ場所（群れの範囲・攻撃と守りの陣地）の表を持ち、そこから配置を組み立てる。
 * 標準の行（null）は layout.js が渡す標準の大きさと範囲のまま。帯の行は親の絵の上下の帯に並べる。状態は持たず、何も import しない純粋な表と関数。
 */

/**
 * 群れの敵の種類ごとの大きさと並ぶ場所の表の行（標準と違う敵だけが持つ）。x・w は段の左端からの絶対値（足元の中心が入る範囲）。
 * @typedef {Object} HordePlaceDef
 * @property {number} size 体の大きさ（直径）
 * @property {boolean} bands 真なら群れを親の絵の上下の帯に並べる（`area` は null）
 * @property {{ x: number, w: number, h?: number }|null} area 群れの足元の中心が入る範囲の x と幅、高さ（任意。あれば足元の範囲の高さ − 削る量を上限に縮める。y は足元の範囲の上端のまま。`bands` が真の行は null）
 * @property {{ x: number, w: number }} enemy 攻撃の兵の陣地の x と幅
 * @property {{ x: number, w: number }} enemyGuard 守りの兵の陣地の x と幅
 */

/**
 * 群れの敵の種類ごとの配置。
 * @typedef {Object} HordePlace
 * @property {number} size 体の大きさ（直径）
 * @property {{ x: number, y: number, w: number, h: number }|null} area 群れの足元の中心が入る範囲（帯の行は null）
 * @property {Array<{ x: number, y: number, w: number, h: number }>|null} bands 親の絵の上下の帯 `[上（奥）, 下（手前）]`（帯の行だけ。番号 i の家は `bandSlot(bands, i)`。ほかは null）
 * @property {{ x: number, y: number }|null} front 絵の手前に描く範囲（帯の行だけ。ほかは null）
 * @property {{ enemy: { x: number, y: number, w: number, h: number }, enemyGuard: { x: number, y: number, w: number, h: number } }} camps 攻撃の兵・守りの兵の陣地
 */

/**
 * 敵の種類の識別子 → 大きさと並ぶ場所の行（群れで描く敵だけが持つ。`HORDE_SKINS` と同じ識別子をそろえる）。
 * null は標準（`layout.js` の `TROOP_SIZE`・`HORDE_AREA_X`・`TROOP_CAMPS_X` の `enemy`・`enemyGuard` のまま）。試遊で決め直す値。
 * 今の表: ゴブリン（goblins）・骸骨（skeletons）は標準（null）、猪の親子の子（うり坊。boar。`bands: true` で親の絵の上下の帯に並べる）・狼の群れ（wolf。初期値は標準と同じ値。試遊で決め直す）・オーガ（ogres）・侵略軍（invaders。兵器の場所を空けて群れを右へ寄せる）は個別の行。
 * @type {Readonly<Record<string, Readonly<HordePlaceDef>|null>>}
 */
export const HORDE_PLACES = Object.freeze({
  goblins: null,
  skeletons: null,
  boar: Object.freeze({
    size: 24,
    bands: true,
    area: null,
    enemy: Object.freeze({ x: 455, w: 45 }),
    enemyGuard: Object.freeze({ x: 525, w: 35 }),
  }),
  ogres: Object.freeze({
    size: 48,
    bands: false,
    area: Object.freeze({ x: 605, w: 75 }),
    enemy: Object.freeze({ x: 435, w: 30 }),
    enemyGuard: Object.freeze({ x: 525, w: 25 }),
  }),
  wolf: Object.freeze({
    size: 24,
    bands: false,
    area: Object.freeze({ x: 580, w: 110 }),
    enemy: Object.freeze({ x: 455, w: 45 }),
    enemyGuard: Object.freeze({ x: 525, w: 35 }),
  }),
  invaders: Object.freeze({
    size: 24,
    bands: false,
    area: Object.freeze({ x: 618, w: 80 }),
    enemy: Object.freeze({ x: 420, w: 36 }),
    enemyGuard: Object.freeze({ x: 466, w: 28 }),
  }),
});

/**
 * 群れの敵の種類ごとの配置を作る。標準の行（null）は `standard` そのもの（同じオブジェクト）を返す。
 * 標準でない行は、縦を兵の足元の範囲から上を `size − 標準の大きさ` だけ削る（体の上端が標準の兵と同じ高さになる）。
 * 群れの範囲だけ、行に `area.h` があれば高さを `min(area.h, 削った後の高さ)` にする（攻撃・守りの陣地は削った後の高さのまま）。
 * 帯の行（`bands` が真）は、群れの範囲 `area` は null で、帯と絵の手前の範囲は `figureBands` から受け取る（陣地は同じ式）。
 * @param {Object} params 引数
 * @param {number} params.groundY 地面の下端の y（足元の範囲の下端）
 * @param {number} params.fieldH 兵の足元の範囲の高さ
 * @param {HordePlace} params.standard 標準の大きさと3つの範囲（凍結して渡す。標準の行はこのオブジェクトをそのまま返す）
 * @param {function(string): { bands: ReadonlyArray<{ x: number, y: number, w: number, h: number }>, front: { x: number, y: number } }} params.figureBands 帯の行の識別子から、親の絵の上下の帯と絵の手前の範囲を返す関数（`layout.js` が渡す）
 * @returns {Readonly<Record<string, HordePlace>>} 識別子 → 配置（凍結）
 * @throws {Error} 帯でない行の `area` が null のとき
 */
export function createHordePlaces({ groundY, fieldH, standard, figureBands }) {
  /** @type {Record<string, HordePlace>} */
  const places = {};
  for (const typeId of Object.keys(HORDE_PLACES)) {
    const def = HORDE_PLACES[typeId];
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
      const { bands, front } = figureBands(typeId);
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
