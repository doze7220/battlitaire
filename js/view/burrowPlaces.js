/**
 * 責務: 敵の見え方（`js/looks/enemyLooks.js`）の `burrow` から、穴掘りを持つ敵ごとの穴掘りの並び（待つ家・城の前の穴の家・剣が当たって止まる x）を組み立てる。
 * 値の表も状態も持たず、import するのは `js/looks/enemyLooks.js` だけ（ルール層・anim は import しない）。
 */

import { ENEMY_LOOKS } from '../looks/enemyLooks.js';

/**
 * 穴掘り1体の足元の位置。
 * @typedef {Object} BurrowHome
 * @property {number} x 足元の x
 * @property {number} y 足元の y
 */

/**
 * 穴掘りの配置。
 * @typedef {Object} BurrowPlace
 * @property {string} sprite 穴掘りの絵（`SPRITE_IDS` の値の文字）
 * @property {string} holeSprite 穴の絵（`SPRITE_IDS` の値の文字）
 * @property {number} size 穴掘りの体の大きさ（直径）
 * @property {function(number): BurrowHome[]} homes 待つ家の並び（count 体。番号の順。縦 rows 段の格子を左の列から詰め、列は範囲の横幅に等分。1列なら左端。呼ぶたびに新しい配列を返す純粋な関数）
 * @property {function(number): BurrowHome[]} raidHomes 城の前の穴の並び（count 体。番号の順。同じ格子に、番号から決まる散らし（乱数を使わない）を足す。呼ぶたびに新しい配列を返す純粋な関数）
 * @property {number} hitX 剣が当たって止まる足元の x（待つ範囲の左端 − 体の半径）
 */

/**
 * 範囲の中の縦 rows 段の格子の、番号 index の足元を求める。列は左から詰め、範囲の横幅に等分に置く（列が1つなら左端）。
 * @param {{ x: number, y: number, w: number, h: number, rows: number }} area 足元の範囲と段の数
 * @param {number} index 番号（0 始まり）
 * @param {number} count 体の数（列の数を決める）
 * @returns {BurrowHome} 格子の足元
 */
function gridHome(area, index, count) {
  const cols = Math.max(1, Math.ceil(count / area.rows));
  const col = Math.floor(index / area.rows);
  const row = index % area.rows;
  const x = cols <= 1 ? area.x : area.x + (area.w * col) / (cols - 1);
  const y = area.rows <= 1 ? area.y : area.y + (area.h * row) / (area.rows - 1);
  return { x, y };
}

/**
 * 番号から決まる散らし（-1 以上 1 以下）。乱数を使わない決まった式。
 * @param {number} index 番号
 * @param {number} mul 掛ける数（x と y で変えて同じ並びにならないようにする）
 * @returns {number} 散らしの割合
 */
function jitterOf(index, mul) {
  return ((index * mul) % 11) / 5 - 1;
}

/**
 * 穴掘りを持つ敵の種類ごとの穴掘りの配置を作る。`ENEMY_LOOKS` のうち `burrow` を持つ敵だけが含まれる。`layout.js` の `BattleLayout.burrowPlaces` に持たれる。
 * @returns {Readonly<Record<string, Readonly<BurrowPlace>>>} 識別子 → 配置（凍結。穴掘りを持たない敵は含まれない）
 */
export function createBurrowPlaces() {
  /** @type {Record<string, Readonly<BurrowPlace>>} */
  const places = {};
  for (const [typeId, look] of Object.entries(ENEMY_LOOKS)) {
    const def = look.burrow;
    if (def === undefined || def === null) continue;
    const wait = def.wait;
    const raid = def.raid;
    places[typeId] = Object.freeze({
      sprite: def.sprite,
      holeSprite: def.holeSprite,
      size: def.size,
      homes: (count) => Array.from({ length: count }, (_, i) => gridHome(wait, i, count)),
      raidHomes: (count) =>
        Array.from({ length: count }, (_, i) => {
          const base = gridHome(raid, i, count);
          return { x: base.x + jitterOf(i, 7) * raid.jitterX, y: base.y + jitterOf(i, 5) * raid.jitterY };
        }),
      hitX: wait.x - def.size / 2,
    });
  }
  return Object.freeze(places);
}
