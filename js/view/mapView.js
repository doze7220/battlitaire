/**
 * 責務: 地図の画面（羊皮紙・道・地点・砦・見出し・英雄の枠）を描くことと、ゲームからの描く内容の組み立て、動かない絵の焼き付け。
 * 状態は変えず、ルール層・anim は実行時に import しない（型の参照だけ）。
 */
import { roundRectPath } from './cardView.js';
import { drawEnemyPortrait } from './enemyPortrait.js';
import { MAP_LOOK, fortPlace, marchPath, roadCurve, startSpot } from './mapLayout.js';
import { drawMapHeroes } from './mapHeroView.js';
import { MAP_TEXT, actTitleText, bossLeftText, mapCastleText } from './mapText.js';
import { drawMapText } from './mapTextView.js';
import { SIDES, SPRITE_IDS, drawSpriteCentered, drawSpriteFit, drawSpriteStretched, drawUnitFit } from './spriteView.js';
import { createPictureBake } from './troopBakes.js';

/**
 * 地図の画面の描く内容（ゲームの写し。道を選ぶまで変わらない）。
 * @typedef {Object} MapModel
 * @property {import('../rules/actMap.js').ActMap} map 地図
 * @property {number[]} route 選んだ道（段ごとの地点の添字）
 * @property {number[]} choices 今選べる地点の添字（段は `route.length`）
 * @property {boolean[][]} reach 段ごと・地点ごとの、選んだ道の上にあるか、まだ行けるか
 * @property {string[][]} names 段ごと・地点ごとの敵の名前
 * @property {number} bossLeft ボスまでの戦いの数（次がボスなら 0）
 * @property {{ hp: number, maxHp: number }} castle 城の HP
 */

/**
 * 地図の画面の焼き付け。
 * @typedef {Object} MapBake
 * @property {function(CanvasRenderingContext2D): void} draw 動かない絵の全体を描く
 * @property {function(CanvasRenderingContext2D): void} drawSoldier 修理の兵1人を描く（右向き。原点は足元の中央）
 * @property {function(): void} dispose 手放す
 */

/**
 * 地点を指す番号。
 * @typedef {{ row: number, index: number }} MapNodeRef
 */

/**
 * ゲームを写して、地図の画面の内容を作る。
 * @param {import('../rules/Game.js').Game} game ゲーム（読むだけ）
 * @param {boolean[][]} reach `actMap.js` の `mapReachOf` の答え
 * @returns {MapModel} 描く内容
 */
export function mapModel(game, reach) {
  const map = game.actMap();
  return {
    map,
    route: [...game.route],
    choices: game.routeChoices(),
    reach,
    names: map.rows.map((row) => row.nodes.map((node) => game.config.enemies[node.typeId].name)),
    bossLeft: map.rows.length - 1 - game.route.length,
    castle: { hp: game.castle.hp, maxHp: game.castle.maxHp },
  };
}

/**
 * 道の曲線を1本なぞって線を引く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, r: number }} from 手前の丸
 * @param {{ x: number, y: number, r: number }} to 先の丸
 * @param {{ color: string, width: number, dash?: ReadonlyArray<number> }} look 線の見え方
 * @param {number} [dashOffset] 破線のずれ
 * @returns {void}
 */
function strokeRoad(ctx, from, to, look, dashOffset = 0) {
  const curve = roadCurve(from, to);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = look.width;
  ctx.strokeStyle = look.color;
  ctx.setLineDash(look.dash ?? []);
  ctx.lineDashOffset = -dashOffset;
  ctx.beginPath();
  ctx.moveTo(curve.from.x, curve.from.y);
  ctx.quadraticCurveTo(curve.bend.x, curve.bend.y, curve.to.x, curve.to.y);
  ctx.stroke();
  ctx.restore();
}

/**
 * 段 row へ来る道の、手前の丸（最初の段なら出発点の砦）。
 * @param {import('./mapLayout.js').MapLayout} layout 配置
 * @param {ReadonlyArray<number>} route 選んだ道
 * @param {number} row 段の添字
 * @returns {{ x: number, y: number, r: number }} 丸
 */
function spotBefore(layout, route, row) {
  return row === 0 ? startSpot(layout) : layout.spots[row - 1][route[row - 1]];
}

/**
 * 選んだ道の row 段目の地点の手前に立つ砦の配置。
 * @param {import('./mapLayout.js').MapLayout} layout 配置
 * @param {ReadonlyArray<number>} route 選んだ道（row 段目を含む）
 * @param {number} row 段の添字
 * @returns {{ x: number, y: number, height: number }} 砦の足元の中央と高さ
 */
function fortOf(layout, route, row) {
  return fortPlace(layout.spots[row][route[row]], spotBefore(layout, route, row));
}

/**
 * 今の砦から index の地点へ進む兵の点の列。
 * @param {import('./mapLayout.js').MapLayout} layout 配置
 * @param {ReadonlyArray<number>} route 選ぶ前の道
 * @param {number} index 選んだ地点の添字
 * @returns {import('./mapLayout.js').MapPoint[]} 点の列
 */
export function marchPathOf(layout, route, index) {
  const row = route.length;
  const to = [...route, index];
  const from = row === 0 ? layout.start : fortOf(layout, route, row - 1);
  return marchPath(from, roadCurve(spotBefore(layout, route, row), layout.spots[row][index]), fortOf(layout, to, row));
}

/**
 * 砦を1つ描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, height: number }} place 足元の中央と高さ
 * @returns {void}
 */
function drawFort(ctx, place) {
  drawSpriteFit(ctx, SPRITE_IDS.mapFort, { x: place.x - place.height / 2, y: place.y - place.height, w: place.height, h: place.height });
}

/**
 * 動かない絵（羊皮紙・全部の道・全部の地点と敵の絵）を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./mapLayout.js').MapLayout} layout 配置
 * @param {import('./layout.js').BattleLayout} battleLayout 盤面の攻防の配置（敵の絵の配置を読む）
 * @param {import('../rules/actMap.js').ActMap} map 地図
 * @returns {void}
 */
function drawStill(ctx, layout, battleLayout, map) {
  drawSpriteStretched(ctx, SPRITE_IDS.mapPaper, 0, 0, layout.screen.width, layout.screen.height);
  for (const to of map.start) strokeRoad(ctx, startSpot(layout), layout.spots[0][to], MAP_LOOK.road);
  map.rows.forEach((row, at) => row.nodes.forEach((node, i) => {
    for (const to of node.next) strokeRoad(ctx, layout.spots[at][i], layout.spots[at + 1][to], MAP_LOOK.road);
  }));
  map.rows.forEach((row, at) => row.nodes.forEach((node, i) => {
    const spot = layout.spots[at][i];
    const look = row.star === null ? MAP_LOOK.bossNode : MAP_LOOK.node;
    ctx.save();
    ctx.fillStyle = MAP_LOOK.node.shadow;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y + MAP_LOOK.node.shadowDy, spot.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = look.fill;
    ctx.strokeStyle = look.color;
    ctx.lineWidth = look.width;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    drawEnemyPortrait(ctx, battleLayout, node.typeId, spot.inner, spot.horde);
    if (row.star === null) drawMapText(ctx, MAP_TEXT.boss, spot.x, spot.y - spot.r - MAP_LOOK.bossMark.gap, MAP_LOOK.bossMark);
  }));
}

/**
 * 動かない絵の全体と、修理の兵の絵を、1枚ずつ焼き付ける。シーンの `init` で1回だけ呼び、使い終えたら `dispose()` で手放す。
 * @param {import('./mapLayout.js').MapLayout} layout 配置
 * @param {import('./layout.js').BattleLayout} battleLayout 盤面の攻防の配置
 * @param {import('../rules/actMap.js').ActMap} map 地図
 * @returns {MapBake} 焼き付け
 */
export function createMapBake(layout, battleLayout, map) {
  const { width, height } = layout.screen;
  const still = createPictureBake((ctx) => drawStill(ctx, layout, battleLayout, map), { minX: 0, minY: 0, maxX: width, maxY: height });
  const h = MAP_LOOK.soldierHeight;
  const soldier = createPictureBake((ctx) => drawUnitFit(ctx, SPRITE_IDS.soldierHammer, { x: -h / 2, y: -h, w: h, h }, SIDES.own), { minX: -h / 2 - 1, minY: -h - 1, maxX: h / 2 + 1, maxY: 1 });
  return {
    draw: (ctx) => still.draw(ctx),
    drawSoldier: (ctx) => soldier.draw(ctx),
    dispose: () => {
      still.dispose();
      soldier.dispose();
    },
  };
}

/**
 * 地点の下に、敵の名前の札を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./mapLayout.js').MapSpot} spot 地点
 * @param {string} name 敵の名前
 * @returns {void}
 */
function drawNameLabel(ctx, spot, name) {
  const look = MAP_LOOK.label;
  ctx.save();
  ctx.font = look.font;
  const w = Math.min(look.maxWidth, ctx.measureText(name).width) + look.padX * 2;
  const y = spot.y + spot.r + look.dy;
  roundRectPath(ctx, spot.x - w / 2, y - look.h / 2, w, look.h, look.radius);
  ctx.fillStyle = look.fill;
  ctx.fill();
  ctx.restore();
  drawMapText(ctx, name, spot.x, y, look, 'center', look.maxWidth);
}

/**
 * 倒した敵の ✗ を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./mapLayout.js').MapSpot} spot 地点
 * @param {number} scale 倍率
 * @param {number} alpha 濃さ
 * @returns {void}
 */
function drawCross(ctx, spot, scale, alpha) {
  const look = MAP_LOOK.cross;
  const r = spot.r * look.ratio * scale;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = 'round';
  ctx.lineWidth = look.width;
  ctx.strokeStyle = look.color;
  ctx.beginPath();
  ctx.moveTo(spot.x - r, spot.y - r);
  ctx.lineTo(spot.x + r, spot.y + r);
  ctx.moveTo(spot.x + r, spot.y - r);
  ctx.lineTo(spot.x - r, spot.y + r);
  ctx.stroke();
  ctx.restore();
}

/**
 * 道の進み具合（歩いた道・選べる道・もう行けない地点・倒した敵・砦）を、動かない絵の上に描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./mapLayout.js').MapLayout} layout 配置
 * @param {MapModel} model 描く内容
 * @param {import('../anim/mapShow.js').MapLook} look 見た目
 * @param {number|null} picked 選んだ地点の添字（選ぶ前は null）
 * @returns {void}
 */
function drawProgress(ctx, layout, model, look, picked) {
  const { route, choices, reach } = model;
  const now = route.length;
  route.forEach((index, row) => strokeRoad(ctx, spotBefore(layout, route, row), layout.spots[row][index], MAP_LOOK.walkedRoad));
  layout.spots.forEach((spots, row) => spots.forEach((spot, i) => {
    if (reach[row][i] && row >= now) return;
    ctx.save();
    ctx.globalAlpha *= MAP_LOOK.faded.alpha * (row === now - 1 && reach[row][i] ? look.crossAlpha : 1);
    ctx.fillStyle = MAP_LOOK.faded.color;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.r + MAP_LOOK.node.width, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }));
  route.forEach((index, row) => {
    const last = row === now - 1;
    drawCross(ctx, layout.spots[row][index], last ? look.crossScale : 1, last ? look.crossAlpha : 1);
  });
  const from = spotBefore(layout, route, now);
  for (const index of picked === null ? choices : [picked]) strokeRoad(ctx, from, layout.spots[now][index], MAP_LOOK.choiceRoad, look.dashOffset);
  drawForts(ctx, layout, route, look.march !== null && look.march.fort !== null);
}

/**
 * 出発点の砦と、選んだ道の地点ごとの砦を描く（今の砦のほかは薄く描く）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./mapLayout.js').MapLayout} layout 配置
 * @param {ReadonlyArray<number>} route 選んだ道
 * @param {boolean} left 次の砦が建ち始めたか（真なら、今の砦も薄く描く）
 * @returns {void}
 */
function drawForts(ctx, layout, route, left) {
  const places = [layout.start, ...route.map((_, row) => fortOf(layout, route, row))];
  places.forEach((place, i) => {
    ctx.save();
    if (left || i < places.length - 1) ctx.globalAlpha *= MAP_LOOK.oldFortAlpha;
    drawFort(ctx, place);
    ctx.restore();
  });
}

/**
 * 修理の兵・建つ途中の砦・煙を描く（兵は、砦の足元より奥なら砦の後ろ、手前なら前）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ x: number, y: number, height: number }} place 新しい砦の配置
 * @param {import('../anim/fortMarch.js').MarchLook} march 見た目
 * @param {function(CanvasRenderingContext2D): void} drawSoldier 兵1人を描く関数（右向き。原点は足元の中央）
 * @returns {void}
 */
function drawMarch(ctx, place, march, drawSoldier) {
  const paint = (s) => {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.tilt);
    if (s.left) ctx.scale(-1, 1);
    drawSoldier(ctx);
    ctx.restore();
  };
  march.soldiers.filter((s) => s.y < place.y).forEach(paint);
  if (march.fort !== null) {
    ctx.save();
    ctx.translate(place.x, place.y);
    ctx.scale(march.fort.bounce, march.fort.grow);
    drawFort(ctx, { x: 0, y: 0, height: place.height });
    ctx.restore();
  }
  march.soldiers.filter((s) => s.y >= place.y).forEach(paint);
  for (const puff of march.smoke) {
    ctx.save();
    ctx.globalAlpha *= puff.alpha;
    drawSpriteCentered(ctx, SPRITE_IDS.mapSmoke, puff.x, puff.y, puff.scale * MAP_LOOK.smokeSize);
    ctx.restore();
  }
}

/**
 * 選べる地点の輪と名前を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./mapLayout.js').MapLayout} layout 配置
 * @param {MapModel} model 描く内容
 * @param {import('../anim/mapShow.js').MapLook} look 見た目
 * @param {MapNodeRef|null} pressed 押している地点
 * @param {number|null} picked 選んだ地点の添字（選ぶ前は null。選んだ後はその地点だけ描く）
 * @returns {void}
 */
function drawChoices(ctx, layout, model, look, pressed, picked) {
  const row = model.route.length;
  const ring = MAP_LOOK.choice;
  for (const index of picked === null ? model.choices : [picked]) {
    const spot = layout.spots[row][index];
    ctx.save();
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.r + ring.gap + ring.swell * look.pulse, 0, Math.PI * 2);
    if (pressed !== null && pressed.row === row && pressed.index === index) {
      ctx.fillStyle = ring.pressedFill;
      ctx.fill();
    }
    ctx.lineWidth = ring.width;
    ctx.strokeStyle = ring.color;
    ctx.stroke();
    ctx.restore();
    drawNameLabel(ctx, spot, model.names[row][index]);
  }
}

/**
 * 見出し（ACT N・ボスまでの数・城の HP・案内）を描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {MapModel} model 描く内容
 * @param {boolean} guided 案内を出すか（道を選ぶ前だけ）
 * @returns {void}
 */
function drawHeading(ctx, model, guided) {
  const { act, bossLeft, castle, guide } = MAP_LOOK;
  drawMapText(ctx, actTitleText(model.map.act), act.x, act.y, act);
  drawMapText(ctx, model.bossLeft > 0 ? bossLeftText(model.bossLeft) : MAP_TEXT.bossNow, bossLeft.x, bossLeft.y, bossLeft, 'left');
  drawMapText(ctx, mapCastleText(model.castle.hp, model.castle.maxHp), castle.x, castle.y, castle, 'right');
  if (guided) drawMapText(ctx, MAP_TEXT.guide, guide.x, guide.y, guide);
}

/**
 * 地図の後ろの色で画面を塗る（道を選ぶ前の盤面の代わり）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {{ width: number, height: number }} screen 画面の大きさ
 * @returns {void}
 */
export function drawMapBack(ctx, screen) {
  ctx.save();
  ctx.fillStyle = MAP_LOOK.backColor;
  ctx.fillRect(0, 0, screen.width, screen.height);
  ctx.restore();
}

/**
 * 地図の画面を描く。道を選んだ後は、修理の兵の移動と工事を一番上に描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./mapLayout.js').MapLayout} layout 配置
 * @param {MapBake} bake 焼き付け（`createMapBake`）
 * @param {MapModel} model 描く内容
 * @param {import('../anim/mapShow.js').MapLook} look 見た目（`MapShow.look()`）
 * @param {import('./mapHeroView.js').MapHeroModel[]} heroModels 英雄の枠ごとの内容
 * @param {{ pressed: MapNodeRef|null, pressedSlot: number|null, named: MapNodeRef|null, picked: number|null }} touch 押している地点・英雄の枠と、名前を見せる地点と、選んだ地点の添字
 * @returns {void}
 */
export function drawMap(ctx, layout, bake, model, look, heroModels, touch) {
  ctx.save();
  ctx.globalAlpha = look.alpha;
  bake.draw(ctx);
  ctx.save();
  ctx.globalAlpha *= look.contentAlpha;
  drawProgress(ctx, layout, model, look, touch.picked);
  drawChoices(ctx, layout, model, look, touch.pressed, touch.picked);
  if (touch.named !== null) drawNameLabel(ctx, layout.spots[touch.named.row][touch.named.index], model.names[touch.named.row][touch.named.index]);
  drawHeading(ctx, model, touch.picked === null);
  drawMapHeroes(ctx, layout, heroModels, touch.pressedSlot);
  if (look.march !== null) drawMarch(ctx, fortOf(layout, [...model.route, touch.picked], model.route.length), look.march, bake.drawSoldier);
  ctx.restore();
  if (look.titleAlpha > 0) {
    const title = MAP_LOOK.title;
    ctx.globalAlpha *= look.titleAlpha;
    ctx.fillStyle = title.band;
    ctx.fillRect(0, title.y - title.bandH / 2, layout.screen.width, title.bandH);
    ctx.fillStyle = title.bandLine;
    for (const side of [-1, 1]) ctx.fillRect(0, title.y + (side * title.bandH - title.bandLineWidth) / 2, layout.screen.width, title.bandLineWidth);
    ctx.translate(title.x, title.y);
    ctx.scale(look.titleScale, look.titleScale);
    drawMapText(ctx, actTitleText(model.map.act), 0, 0, title);
  }
  ctx.restore();
}
