/**
 * 責務: 子（次のターンに持ち越す攻撃のユニット）を持つ敵の種類ごとの子の大きさの表を持ち、そこから配置（親の絵の上下の帯・絵の手前に描く範囲・生まれ出る位置）を組み立てる。
 * 親の絵の上下の帯と絵の手前の範囲の作り（createFigureBands。帯で並べる群れの敵も使う）も持つ。状態は持たず、何も import しない純粋な表と関数。
 */

/**
 * 子の大きさの表の行。
 * @typedef {Object} MinionPlaceDef
 * @property {number} size 子の体の大きさ（直径）
 */

/**
 * 子を持つ敵の種類ごとの配置。
 * @typedef {Object} MinionPlace
 * @property {number} size 子の体の大きさ（直径）
 * @property {Array<{ x: number, y: number, w: number, h: number }>} bands 待つ場所の帯 `[上の帯（奥）, 下の帯（手前）]`（子の足元の中心が入る範囲。親の絵と同じ横の範囲で、当たる高さの上と下）
 * @property {{ x: number, y: number }} front 絵の手前に描く子の範囲（家の足元の y が y 以上・いまの足元の x が x 以上。y は下の帯の上端、x は親の絵の左端）
 * @property {{ x: number, y: number }} hatch 生まれ出る足元の位置（その敵の絵の足元（矩形の下端。持ち上げた絵ではその下端）の中央から少しだけ上）
 */

/**
 * 敵の種類の識別子 → 子の大きさの行（子を持つ敵だけが持つ。`MINION_SKINS` と同じ識別子をそろえる）。試遊で決め直す値。
 * @type {Readonly<Record<string, Readonly<MinionPlaceDef>>>}
 */
export const MINION_PLACES = Object.freeze({
  slime: Object.freeze({ size: 24 }),
  necromancer: Object.freeze({ size: 24 }),
});

/**
 * 帯と当たる高さの間の余白（2種で共通）。試遊で決め直す値。
 * @type {number}
 */
export const MINION_BAND_MARGIN = 10;

/**
 * 生まれ出る足元の y の、絵の足元（絵の矩形の下端）から上への高さ（絵の奥から出るように、絵の足元より少しだけ上）。試遊で決め直す値。
 * @type {number}
 */
const HATCH_RISE = 2;

/**
 * 親の絵の上下の帯と、絵の手前に描く範囲。
 * @typedef {Object} FigureBands
 * @property {ReadonlyArray<{ x: number, y: number, w: number, h: number }>} bands 帯 `[上の帯（奥）, 下の帯（手前）]`（足元の中心が入る範囲）
 * @property {{ x: number, y: number }} front 絵の手前に描く範囲（足元の y が y 以上・いまの足元の x が x 以上。y は下の帯の上端、x は親の絵の左端）
 */

/**
 * 親の絵の矩形の上下の帯と絵の手前の範囲を作る純粋関数（子の待つ場所と、帯で並べる群れの敵が使う）。
 * 上の帯（奥）は y = groundY − fieldH から contactTop − MINION_BAND_MARGIN まで、
 * 下の帯（手前）は y = contactBottom + MINION_BAND_MARGIN から groundY まで。横は親の絵の矩形の範囲。
 * @param {string} typeId 敵の種類の識別子（Error の文に使う）
 * @param {Object} params 引数
 * @param {number} params.groundY 地面の下端の y（足元の範囲の下端）
 * @param {number} params.fieldH 兵の足元の範囲の高さ
 * @param {number} params.contactTop 兵が城・敵に当たるときの足元の y の上端
 * @param {number} params.contactBottom 兵が城・敵に当たるときの足元の y の下端
 * @param {{ x: number, y: number, w: number, h: number }} params.rect 親の絵の矩形
 * @returns {Readonly<FigureBands>} 帯と絵の手前の範囲（凍結）
 * @throws {Error} 帯の幅か高さが 0 以下になるとき
 */
export function createFigureBands(typeId, { groundY, fieldH, contactTop, contactBottom, rect }) {
  const upperTop = groundY - fieldH;
  const lowerTop = contactBottom + MINION_BAND_MARGIN;
  const upper = { x: rect.x, y: upperTop, w: rect.w, h: contactTop - MINION_BAND_MARGIN - upperTop };
  const lower = { x: rect.x, y: lowerTop, w: rect.w, h: groundY - lowerTop };
  for (const band of [upper, lower]) {
    if (band.w <= 0 || band.h <= 0) {
      throw new Error(`帯の大きさが 0 以下です: ${typeId}`);
    }
  }
  return Object.freeze({
    bands: Object.freeze([Object.freeze(upper), Object.freeze(lower)]),
    front: Object.freeze({ x: rect.x, y: lowerTop }),
  });
}

/**
 * 子を持つ敵の種類ごとの配置を作る。帯は親の絵の配置の矩形 `rect` の横の範囲で、
 * 上の帯（奥）は y = groundY − fieldH から contactTop − MINION_BAND_MARGIN まで、
 * 下の帯（手前）は y = contactBottom + MINION_BAND_MARGIN から groundY まで。`front` は下の帯の上端と `rect.x`。
 * 生まれ出る位置は、その敵の絵の矩形の下端の中央の x（体が縮んでも足元の中央は動かない）と、y = 絵の矩形の下端 − HATCH_RISE（足元を持ち上げない敵では groundY − HATCH_RISE）。
 * @param {Object} params 引数
 * @param {number} params.groundY 地面の下端の y（足元の範囲の下端）
 * @param {number} params.fieldH 兵の足元の範囲の高さ
 * @param {number} params.contactTop 兵が城・敵に当たるときの足元の y の上端
 * @param {number} params.contactBottom 兵が城・敵に当たるときの足元の y の下端
 * @param {Object<string, { rect: { x: number, y: number, w: number, h: number } }>} params.figures 敵の種類の識別子 → 敵の絵の配置（`layout.js` の `enemyFigures`）
 * @returns {Readonly<Record<string, MinionPlace>>} 識別子 → 配置（凍結）
 * @throws {Error} 子を持つ敵の絵の行がないとき、帯の幅か高さが 0 以下になるとき
 */
export function createMinionPlaces({ groundY, fieldH, contactTop, contactBottom, figures }) {
  /** @type {Record<string, MinionPlace>} */
  const places = {};
  for (const typeId of Object.keys(MINION_PLACES)) {
    const def = MINION_PLACES[typeId];
    if (!Object.prototype.hasOwnProperty.call(figures, typeId)) {
      throw new Error(`子を持つ敵の絵の行がありません: ${typeId}`);
    }
    const rect = figures[typeId].rect;
    const { bands, front } = createFigureBands(typeId, { groundY, fieldH, contactTop, contactBottom, rect });
    places[typeId] = Object.freeze({
      size: def.size,
      bands,
      front,
      hatch: Object.freeze({ x: rect.x + rect.w / 2, y: rect.y + rect.h - HATCH_RISE }),
    });
  }
  return Object.freeze(places);
}

/**
 * 子が絵の手前に描かれるかを返す純粋関数。家の足元の y が `front.y` 以上（下の帯の家）で、いまの足元の x が `front.x` 以上のとき真。
 * @param {{ x: number, y: number }} front `MinionPlace.front`
 * @param {number} homeY 判定に使う足元の y（子は家の足元の y、帯で並ぶ群れの手前の範囲の判定では地面の上のいまの足元の y）
 * @param {number} x 子のいまの足元の x
 * @returns {boolean} 絵の手前に描く子なら true
 */
export function isMinionInFront(front, homeY, x) {
  return homeY >= front.y && x >= front.x;
}
