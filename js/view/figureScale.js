/**
 * 絵の敵の体の大きさ（HP → 倍率）と、大きさに合わせた絵の前の縁の位置・シールドの範囲・縮んだ体の左上を求める純粋関数を持つ。
 * 何も import せず、状態は変えない（縮む軸は絵の原点 `origin` の x・y。軸はこのファイルだけが決める）。
 * 時間で進まず、`enemyBody.js`（anim）・`enemyView.js`・`rageMarkView.js`・`layout.js` が使う。
 */

/**
 * 絵の配置のうち、倍率の計算に読む項目。
 * @typedef {Object} ScaleFigure
 * @property {{ x: number, y: number, w: number, h: number }} rect 体の枠（足元が下端の中央）
 * @property {{ x: number, y: number }} origin 絵の原点の画面の位置（縮む軸。置き場所の x・基準の線の y）
 * @property {{ x: number, y: number, w: number, h: number }|null} shieldArea シールドマークを並べる矩形（なければ null）
 */

/**
 * HP から体の倍率を求める。`minScale + (1 − minScale) × (hp / maxHp を 0〜1 に収めた値)`（`minScale` が 1 ならちょうど 1）。
 * @param {number} minScale HP が 0 に近いときの体の倍率
 * @param {number} hp 表示する HP
 * @param {number} maxHp 最大 HP（0 以下なら縮まない扱いで 1）
 * @returns {number} 体の倍率
 */
export function bodyScale(minScale, hp, maxHp) {
  if (minScale === 1 || !(maxHp > 0)) return 1;
  const ratio = Math.min(1, Math.max(0, hp / maxHp));
  return minScale + (1 - minScale) * ratio;
}

/**
 * 縮む軸（絵の原点）の画面の位置を返す。縮む軸を求めるのはここだけで、描く側は体の倍率をこの点を軸にかける。
 * @param {ScaleFigure} figure 絵の配置
 * @returns {{ x: number, y: number }} 軸の位置
 */
export function scaleAxisOf(figure) {
  return figure.origin;
}

/**
 * 縮む軸（絵の原点）から倍率をかけた x を返す（倍率 1 なら x のまま）。
 * @param {ScaleFigure} figure 絵の配置
 * @param {number} x 倍率をかける前の x
 * @param {number} scale 体の倍率
 * @returns {number} 倍率をかけた後の x
 */
export function scaledX(figure, x, scale) {
  if (scale === 1) return x;
  const ax = scaleAxisOf(figure).x;
  return ax + (x - ax) * scale;
}

/**
 * 縮む軸（絵の原点）から倍率をかけた y を返す（倍率 1 なら y のまま）。
 * @param {ScaleFigure} figure 絵の配置
 * @param {number} y 倍率をかける前の y
 * @param {number} scale 体の倍率
 * @returns {number} 倍率をかけた後の y
 */
export function scaledY(figure, y, scale) {
  if (scale === 1) return y;
  const ay = scaleAxisOf(figure).y;
  return ay + (y - ay) * scale;
}

/**
 * シールドを並べる矩形を、中心だけ縮む軸（絵の原点）から倍率をかけて動かして返す（幅・高さは変えない。マークは小さくならない）。
 * @param {ScaleFigure} figure 絵の配置
 * @param {number} scale 体の倍率
 * @returns {{ x: number, y: number, w: number, h: number }|null} 動かした矩形（シールドを張らない敵は null）
 */
export function scaledShieldArea(figure, scale) {
  const area = figure.shieldArea;
  if (area === null) return null;
  const cx = scaledX(figure, area.x + area.w / 2, scale);
  const cy = scaledY(figure, area.y + area.h / 2, scale);
  return { x: cx - area.w / 2, y: cy - area.h / 2, w: area.w, h: area.h };
}

/**
 * 縮む軸（絵の原点）から体の倍率で縮めた体の枠の、左上の角を返す（倍率 1 なら `rect.x`・`rect.y`。怒りマークの位置の基準）。
 * @param {ScaleFigure} figure 絵の配置
 * @param {number} scale 体の倍率
 * @returns {{ x: number, y: number }} 縮めた矩形の左上
 */
export function scaledTopLeft(figure, scale) {
  return { x: scaledX(figure, figure.rect.x, scale), y: scaledY(figure, figure.rect.y, scale) };
}
