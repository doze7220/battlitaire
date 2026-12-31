/**
 * 責務: 地図の画面（見出し・地点・道・砦・英雄の枠）の配置・大きさ・色と、押した所の当たり判定を求める。
 * 論理座標（720×1280）の定数で決め、何も import せず、状態は変えない。
 */

/** 地図の下の端（出発点の砦の中心の y）と上の端（ボスの中心の y）、左右の真ん中の x。試遊で決め直す。 */
const MAP_SPAN = Object.freeze({ startY: 1032, bossY: 220, centerX: 360 });
/** 1つの段の地点の数ごとの、左から順の x の真ん中からのずれ。試遊で決め直す。 */
const ROW_DX = Object.freeze({ 1: Object.freeze([0]), 2: Object.freeze([-118, 118]), 3: Object.freeze([-205, 0, 205]) });
/** 地点が一直線に並ばないように、段と地点の番号から決めるずれの幅。試遊で決め直す。 */
const JITTER = Object.freeze({ x: 16, y: 7 });
/** 地点の丸の半径（段の間隔に掛ける割合・最小・最大、ボス）と、中の敵の絵の矩形の一辺の、直径に対する割合。試遊で決め直す。 */
const NODE_SIZE = Object.freeze({ radiusRatio: 0.32, radiusMin: 40, radiusMax: 50, bossRadius: 57, inner: 0.78 });
/** 地点の当たり判定の、丸の縁からの広がり（上下・左右）。試遊で決め直す。 */
const NODE_HIT_PAD = Object.freeze({ x: 34, y: 9 });
/** 道の端を地点の丸の縁から離す量と、道の曲がりの大きさ。試遊で決め直す。 */
const ROAD_SHAPE = Object.freeze({ gap: 5, bend: 0.12 });
/** 砦の高さ（出発点・新しい砦）、出発点から道が出る丸の中心（足元からの高さ）と半径、地点の丸の縁からの横の距離・中心からの下へのずれ。試遊で決め直す。 */
const FORT_SIZE = Object.freeze({ startHeight: 108, startRoadDy: 26, startRoadR: 66, height: 70, gapX: 36, footDy: 40 });

/** 英雄の枠の数ごとの、枠の左端 x と幅。 */
const HERO_PANELS = Object.freeze({
  1: Object.freeze([Object.freeze({ x: 150, w: 420 })]),
  2: Object.freeze([Object.freeze({ x: 24, w: 330 }), Object.freeze({ x: 366, w: 330 })]),
});
/** 英雄の枠の上端 y・高さ・角の丸み。 */
const HERO_PANEL = Object.freeze({ y: 1136, h: 118, radius: 18 });
/** 英雄の枠の中の、枠の左上からのずれ（絵の枠・★・名前・レベル・「替える」）。「替える」の `right`・`bottom` は枠の右端・下端からの距離。 */
const HERO_PARTS = Object.freeze({
  figure: Object.freeze({ dx: 10, dy: 10, size: 98, pad: 6 }),
  star: Object.freeze({ dx: 16, dy: 26 }),
  name: Object.freeze({ dx: 120, dy: 36, right: 12 }),
  level: Object.freeze({ dx: 120, dy: 84 }),
  button: Object.freeze({ right: 12, bottom: 12, w: 96, h: 44, radius: 12 }),
  benched: Object.freeze({ dy: -16 }),
});

/**
 * 地図の画面の色・フォント・線の太さの表（凍結）。描画はこれを読むだけで、色・フォントを直書きしない。
 */
export const MAP_LOOK = Object.freeze({
  backColor: '#2b1c10',
  title: Object.freeze({ font: 'bold 128px sans-serif', color: '#5a3416', stroke: '#fff4d6', strokeWidth: 14, x: 360, y: 600, band: 'rgba(238, 217, 168, 0.92)', bandH: 190, bandLine: '#8a5a2b', bandLineWidth: 5 }),
  act: Object.freeze({ font: 'bold 50px sans-serif', color: '#5a3416', stroke: '#fff4d6', strokeWidth: 8, x: 360, y: 58 }),
  bossLeft: Object.freeze({ font: 'bold 24px sans-serif', color: '#6d4320', x: 40, y: 58 }),
  castle: Object.freeze({ font: 'bold 24px sans-serif', color: '#6d4320', x: 680, y: 58 }),
  guide: Object.freeze({ font: 'bold 24px sans-serif', color: '#6d4320', x: 360, y: 104 }),
  bossMark: Object.freeze({ font: 'bold 24px sans-serif', color: '#b3271b', stroke: '#fff4d6', strokeWidth: 6, gap: 27 }),
  node: Object.freeze({ fill: '#fff7e0', color: '#8a5a2b', width: 4, shadow: 'rgba(90, 52, 20, 0.28)', shadowDy: 5 }),
  bossNode: Object.freeze({ fill: '#ffe9d2', color: '#b3271b', width: 7 }),
  faded: Object.freeze({ color: '#e6cf9d', alpha: 0.68 }),
  choice: Object.freeze({ color: '#f08a24', width: 7, gap: 7, swell: 5, pressedFill: 'rgba(240, 138, 36, 0.35)' }),
  road: Object.freeze({ color: 'rgba(138, 90, 43, 0.62)', width: 7, dash: Object.freeze([4, 13]) }),
  walkedRoad: Object.freeze({ color: '#8a4a1c', width: 8 }),
  choiceRoad: Object.freeze({ color: '#f08a24', width: 9, dash: Object.freeze([12, 14]) }),
  cross: Object.freeze({ color: '#c8321f', width: 10, ratio: 0.62 }),
  label: Object.freeze({ font: 'bold 23px sans-serif', color: '#ffffff', fill: 'rgba(74, 42, 16, 0.92)', h: 34, padX: 12, radius: 12, dy: 10, maxWidth: 200 }),
  oldFortAlpha: 0.5,
  soldierHeight: 27,
  smokeSize: 60,
  heroPanel: Object.freeze({ fill: '#fff4d6', color: '#8a5a2b', width: 4, pressedFill: '#ffe0a8' }),
  heroFigureRadius: 12,
  heroStar: Object.freeze({ font: 'bold 22px sans-serif', color: '#ffd84a', stroke: '#3a2410', strokeWidth: 5 }),
  heroName: Object.freeze({ font: 'bold 30px sans-serif', color: '#4a2a10' }),
  heroLevel: Object.freeze({ font: 'bold 24px sans-serif', color: '#6d4320' }),
  heroButton: Object.freeze({ fill: '#c8732a', color: '#8a4a1c', width: 3, font: 'bold 24px sans-serif', textColor: '#ffffff' }),
  heroBenched: Object.freeze({ font: 'bold 22px sans-serif', color: '#b3271b', stroke: '#fff4d6', strokeWidth: 6 }),
});

/**
 * 地図の上の点。
 * @typedef {{ x: number, y: number }} MapPoint
 */

/**
 * 地点1つの配置。
 * @typedef {Object} MapSpot
 * @property {number} x 丸の中心の x
 * @property {number} y 丸の中心の y
 * @property {number} r 丸の半径
 * @property {{ x: number, y: number, w: number, h: number }} inner 敵の絵の矩形
 * @property {import('./enemyPortrait.js').HordeLayout} horde 群れだけの敵の兵の並び（px）
 */

/**
 * 英雄の枠1つの配置。
 * @typedef {Object} MapHeroSlotLayout
 * @property {{ x: number, y: number, w: number, h: number, radius: number }} panel 枠（どこを押しても英雄画面を開く）
 * @property {{ x: number, y: number, width: number, height: number }} figureBox 英雄の絵の枠
 * @property {{ x: number, y: number, width: number, height: number }} figurePicture 英雄の絵の矩形
 * @property {MapPoint} star ★の左端 x と中心 y
 * @property {{ x: number, y: number, maxWidth: number }} name 名前の左端 x・中心 y・最大の幅
 * @property {MapPoint} level レベルの左端 x と中心 y
 * @property {{ x: number, y: number, w: number, h: number, radius: number }} button 「替える」の印
 * @property {{ x: number, y: number, maxWidth: number }} benched 「〜は休み」の中心と最大の幅
 */

/**
 * 地図の画面の配置。
 * @typedef {Object} MapLayout
 * @property {{ width: number, height: number }} screen 画面の大きさ
 * @property {MapPoint & { height: number }} start 出発点の砦（足元の中央と高さ）
 * @property {MapSpot[][]} spots 段ごとの地点（左から右）
 * @property {MapHeroSlotLayout[]} heroSlots 英雄の枠ごとの配置
 */

/** 群れだけの敵の兵の並び（敵の絵の矩形の一辺に対する割合。奥の左・奥の右・手前の順）。 */
const HORDE_RATIO = Object.freeze({ size: 0.52, dx: Object.freeze([-0.27, 0.27, 0]), dy: Object.freeze([-0.18, -0.18, 0]) });

/**
 * 地点1つの配置を作る。
 * @param {number} x 丸の中心の x
 * @param {number} y 丸の中心の y
 * @param {number} r 丸の半径
 * @returns {MapSpot} 地点の配置
 */
function createSpot(x, y, r) {
  const side = r * 2 * NODE_SIZE.inner;
  return {
    x,
    y,
    r,
    inner: { x: x - side / 2, y: y - side / 2, w: side, h: side },
    horde: { size: HORDE_RATIO.size * side, dx: HORDE_RATIO.dx.map((v) => v * side), dy: HORDE_RATIO.dy.map((v) => v * side) },
  };
}

/**
 * 英雄の枠1つの配置を作る。
 * @param {{ x: number, w: number }} place 枠の左端 x と幅
 * @returns {MapHeroSlotLayout} 枠の配置
 */
function createHeroSlot({ x, w }) {
  const { y, h, radius } = HERO_PANEL;
  const p = HERO_PARTS;
  const fx = x + p.figure.dx;
  const fy = y + p.figure.dy;
  const inner = p.figure.size - p.figure.pad * 2;
  return {
    panel: { x, y, w, h, radius },
    figureBox: { x: fx, y: fy, width: p.figure.size, height: p.figure.size },
    figurePicture: { x: fx + p.figure.pad, y: fy + p.figure.pad, width: inner, height: inner },
    star: { x: x + p.star.dx, y: y + p.star.dy },
    name: { x: x + p.name.dx, y: y + p.name.dy, maxWidth: w - p.name.dx - p.name.right },
    level: { x: x + p.level.dx, y: y + p.level.dy },
    button: { x: x + w - p.button.right - p.button.w, y: y + h - p.button.bottom - p.button.h, w: p.button.w, h: p.button.h, radius: p.button.radius },
    benched: { x: x + w / 2, y: y + p.benched.dy, maxWidth: w },
  };
}

/**
 * 地図の画面の配置を作る。段は下から上へ同じ間隔で並べ、最後の段（ボス）を上の端に置く。
 * @param {{ width: number, height: number }} screen 画面の大きさ
 * @param {ReadonlyArray<number>} widths 段ごとの地点の数（最初の戦いから順。最後はボスの 1）
 * @param {number} slotCount 英雄の枠の数
 * @returns {MapLayout} 配置
 */
export function createMapLayout(screen, widths, slotCount) {
  const { startY, bossY, centerX } = MAP_SPAN;
  const pitch = (startY - bossY) / widths.length;
  const radius = Math.min(NODE_SIZE.radiusMax, Math.max(NODE_SIZE.radiusMin, pitch * NODE_SIZE.radiusRatio));
  const spots = widths.map((width, at) => {
    if (at === widths.length - 1) return [createSpot(centerX, bossY, NODE_SIZE.bossRadius)];
    return ROW_DX[width].map((dx, i) => {
      const sway = Math.sin(at * 2.4 + i * 1.7);
      return createSpot(centerX + dx + sway * JITTER.x, startY - pitch * (at + 1) + Math.cos(at * 1.9 + i * 2.6) * JITTER.y, radius);
    });
  });
  return {
    screen,
    start: { x: centerX, y: startY + FORT_SIZE.startHeight / 2, height: FORT_SIZE.startHeight },
    spots,
    heroSlots: HERO_PANELS[slotCount].map(createHeroSlot),
  };
}

/**
 * 2つの所をつなぐ道の曲線（2次ベジェ）。端は、それぞれの丸の縁から少し離す。
 * @param {{ x: number, y: number, r: number }} from 手前の丸
 * @param {{ x: number, y: number, r: number }} to 先の丸
 * @returns {{ from: MapPoint, bend: MapPoint, to: MapPoint }} 始まり・曲げる点・終わり
 */
export function roadCurve(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const ux = dx / length;
  const uy = dy / length;
  const a = { x: from.x + ux * (from.r + ROAD_SHAPE.gap), y: from.y + uy * (from.r + ROAD_SHAPE.gap) };
  const b = { x: to.x - ux * (to.r + ROAD_SHAPE.gap), y: to.y - uy * (to.r + ROAD_SHAPE.gap) };
  const lean = dx === 0 ? 1 : Math.sign(dx);
  return { from: a, bend: { x: (a.x + b.x) / 2 - uy * length * ROAD_SHAPE.bend * lean, y: (a.y + b.y) / 2 + ux * length * ROAD_SHAPE.bend * lean }, to: b };
}

/**
 * 出発点の砦を、道の端として読む丸。
 * @param {MapLayout} layout 配置
 * @returns {{ x: number, y: number, r: number }} 丸
 */
export function startSpot({ start }) {
  return { x: start.x, y: start.y - FORT_SIZE.startRoadDy, r: FORT_SIZE.startRoadR };
}

/**
 * 地点の手前に立つ砦の足元の中央と高さ。道が来る側の横に置く（まっすぐ来る道なら左）。
 * @param {MapSpot} spot 地点
 * @param {{ x: number }} from 道が来る所
 * @returns {MapPoint & { height: number }} 砦の配置
 */
export function fortPlace(spot, from) {
  const side = from.x > spot.x + JITTER.x * 2 ? 1 : -1;
  return { x: spot.x + side * (spot.r + FORT_SIZE.gapX), y: spot.y + FORT_SIZE.footDy, height: FORT_SIZE.height };
}

/** 兵が進む道の曲線を分ける数と、道を外れて砦の場所へ向かう所（曲線の割合）。 */
const MARCH_ROAD = Object.freeze({ steps: 10, until: 0.72 });

/**
 * 兵が進む点の列（前の砦の足元 → 道 → 新しい砦の足元）。
 * @param {MapPoint} from 前の砦の足元
 * @param {{ from: MapPoint, bend: MapPoint, to: MapPoint }} curve 間の道の曲線（`roadCurve`）
 * @param {MapPoint} to 新しい砦の足元
 * @returns {MapPoint[]} 点の列
 */
export function marchPath(from, curve, to) {
  const points = [{ x: from.x, y: from.y }];
  for (let i = 0; i <= MARCH_ROAD.steps; i += 1) {
    const t = (i / MARCH_ROAD.steps) * MARCH_ROAD.until;
    const u = 1 - t;
    points.push({
      x: u * u * curve.from.x + 2 * u * t * curve.bend.x + t * t * curve.to.x,
      y: u * u * curve.from.y + 2 * u * t * curve.bend.y + t * t * curve.to.y,
    });
  }
  points.push({ x: to.x, y: to.y });
  return points;
}

/**
 * 押した所に一番近い、当たり判定の中の地点を求める。
 * @param {MapLayout} layout 配置
 * @param {number} x 論理座標の x
 * @param {number} y 論理座標の y
 * @returns {{ row: number, index: number }|null} 段と地点の添字。なければ null
 */
export function mapNodeAt(layout, x, y) {
  let best = null;
  let least = Infinity;
  layout.spots.forEach((row, at) => row.forEach((spot, index) => {
    const dx = Math.abs(x - spot.x);
    const dy = Math.abs(y - spot.y);
    if (dx > spot.r + NODE_HIT_PAD.x || dy > spot.r + NODE_HIT_PAD.y) return;
    const distance = Math.hypot(dx, dy);
    if (distance < least) {
      least = distance;
      best = { row: at, index };
    }
  }));
  return best;
}

/**
 * 押した所の英雄の枠の番号を求める。
 * @param {MapLayout} layout 配置
 * @param {number} x 論理座標の x
 * @param {number} y 論理座標の y
 * @returns {number|null} 枠の番号。どの枠の中でもなければ null
 */
export function mapHeroSlotAt(layout, x, y) {
  const slot = layout.heroSlots.findIndex(({ panel: p }) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);
  return slot < 0 ? null : slot;
}
