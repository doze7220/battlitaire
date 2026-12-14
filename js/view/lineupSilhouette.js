/**
 * 始まりの場面のボスのアイコンのシルエット（どのアイコンをシルエットにするかの判断と、その敵の絵を1色で塗りつぶした焼き付けを作る・描く・手放すこと）。
 * 焼き付けは描き方の資源でゲームの状態ではない。状態は変えず、ルール層・anim は実行時に import しない（型の参照だけ）。
 */
import { drawEnemyPortrait } from './enemyPortrait.js';
import { createPictureBake } from './troopBakes.js';
import { LINEUP_INTRO_LOOK } from './lineupIntroLayout.js';

/**
 * ボスのアイコンのシルエット。
 * @typedef {Object} LineupSilhouette
 * @property {number} index シルエットで出すアイコンの添字
 * @property {{ draw: function(CanvasRenderingContext2D): void, dispose: function(): void }} bake 焼き付け（原点は枠の内側の矩形の左上）
 */

/**
 * シルエットにするアイコンの添字を返す。シルエットにするかはここだけで決める。
 * アイコンの `boss`・`current` だけを読み、敵の種類の識別子・ACT の番号では分岐しない。今のステージがボスなら当たらない。
 * @param {ReadonlyArray<import('../rules/actLineup.js').ActLineupIcon>} icons アイコンの列
 * @returns {number} `boss` が真で `current` が偽の最初の添字。無ければ -1
 */
export function silhouetteIndexOf(icons) {
  for (let i = 0; i < icons.length; i++) {
    if (icons[i].boss && !icons[i].current) return i;
  }
  return -1;
}

/**
 * シルエットの焼き付けを作る。シーンの `init` で1回だけ呼び、`draw` の中で呼ばない。
 * シルエットの形は `drawEnemyPortrait` が描いたものだけから作る。
 * 合成は焼き付けのキャンバスの中だけで行い、`ctx.filter` は使わない（端末によって効かないため）。
 * @param {import('./lineupIntroLayout.js').LineupIntroLayout} layout 始まりの場面の配置（`inner`・`iconHorde` を読む）
 * @param {import('./layout.js').BattleLayout} battleLayout 盤面の攻防の配置
 * @param {ReadonlyArray<import('../rules/actLineup.js').ActLineupIcon>} icons アイコンの列
 * @returns {LineupSilhouette|null} シルエット。当たるアイコンが無ければ null
 */
export function openLineupSilhouette(layout, battleLayout, icons) {
  const index = silhouetteIndexOf(icons);
  if (index < 0) return null;
  const typeId = icons[index].typeId;
  const inner = layout.inner;
  const { color, margin: m } = LINEUP_INTRO_LOOK.silhouette;
  const source = (ctx) => {
    ctx.save();
    drawEnemyPortrait(ctx, battleLayout, typeId, { x: 0, y: 0, w: inner, h: inner }, layout.iconHorde);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(-2 * m, -2 * m, inner + 4 * m, inner + 4 * m);
    ctx.restore();
  };
  const bake = createPictureBake(source, { minX: -m, minY: -m, maxX: inner + m, maxY: inner + m });
  return { index, bake };
}

/**
 * シルエットを描く。状態は変えない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {LineupSilhouette} silhouette シルエット
 * @param {number} x 枠の内側の矩形の左上の x
 * @param {number} y 枠の内側の矩形の左上の y
 * @returns {void}
 */
export function drawLineupSilhouette(ctx, silhouette, x, y) {
  ctx.save();
  ctx.translate(x, y);
  silhouette.bake.draw(ctx);
  ctx.restore();
}

/**
 * シルエットの焼き付けを手放す。シーンの `destroy` から呼ぶ。
 * @param {LineupSilhouette|null} silhouette シルエット（null なら何もしない）
 * @returns {void}
 */
export function closeLineupSilhouette(silhouette) {
  if (silhouette !== null) silhouette.bake.dispose();
}
