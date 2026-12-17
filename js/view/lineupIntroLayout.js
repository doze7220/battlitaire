/**
 * 始まりの場面（ACT の題・ACT N / STAGE M・敵のアイコンの列・ボスまでの数・敵の名前・英雄の枠・案内）の配置・大きさ・色と、アイコンの列の位置（右の端のボスの置き方・隠すアイコン・つなぎ）、英雄の枠の当たり判定を求める。
 * 論理座標（720×1280）の定数で決め、何も import せず、状態は変えない。
 */

/** 暗幕の色。 */
const DIM_COLOR = '#000000';
/** 暗幕の濃さ（`look.dim` が 1 のとき）。試遊で決め直す。 */
const DIM_ALPHA = 0.78;

/** ACT の題の中心。試遊で決め直す。 */
const TITLE_CENTER = Object.freeze({ x: 360, y: 600 });
/** ACT の題のフォント。試遊で決め直す。 */
const TITLE_FONT = 'bold 128px sans-serif';
/** ACT の題の縁の太さ。試遊で決め直す。 */
const TITLE_STROKE_WIDTH = 14;

/** 見出しの「ACT N」の中心。試遊で決め直す。 */
const HEADING_ACT_CENTER = Object.freeze({ x: 360, y: 380 });
/** 見出しの「ACT N」のフォント。試遊で決め直す。 */
const HEADING_ACT_FONT = 'bold 72px sans-serif';
/** 見出しの「ACT N」の縁の太さ。試遊で決め直す。 */
const HEADING_ACT_STROKE_WIDTH = 10;
/** 見出しの「STAGE」のロゴと番号を並べた組の全体の中心。試遊で決め直す。 */
const HEADING_STAGE_CENTER = Object.freeze({ x: 360, y: 470 });
/** 見出しの「STAGE」のロゴの倍率。試遊で決め直す。 */
const HEADING_STAGE_LOGO_SCALE = 0.6;
/** 見出しの ACT の中の番号（数字の絵）の倍率。試遊で決め直す。 */
const HEADING_STAGE_DIGITS_SCALE = 0.7;
/** 見出しの「STAGE」のロゴと番号の間隔（ロゴの右端から番号の左端まで）。試遊で決め直す。 */
const HEADING_STAGE_GAP = 8;

/** アイコンの列の中心の y。試遊で決め直す。 */
const ROW_Y = 680;
/** 列の中央（今のステージ）の x。試遊で決め直す。 */
const ROW_CENTER_X = 360;
/** アイコンの枠の一辺。試遊で決め直す。 */
const ICON_SIZE = 96;
/** アイコンの中心の間隔。試遊で決め直す。 */
const ICON_PITCH = 136;
/** アイコンの枠の内側の余白。試遊で決め直す。 */
const ICON_PAD = 8;
/** アイコンの枠の角の丸み。試遊で決め直す。 */
const ICON_RADIUS = 12;

/** 右の端に置いたボスの中心の x（720 − 24 − 96/2）。試遊で決め直す。 */
const BOSS_PIN_X = 648;
/** 右の端のボスの手前に出す「…」の幅。試遊で決め直す。 */
const ELLIPSIS_W = 36;

/** 枠の色と太さ（ふつう・今のステージ・ボス）。試遊で決め直す。 */
const FRAME_LOOK = Object.freeze({
  fill: 'rgba(16, 20, 28, 0.9)',
  normal: Object.freeze({ color: '#8a94a6', width: 3 }),
  current: Object.freeze({ color: '#ffe680', width: 6 }),
  boss: Object.freeze({ color: '#e0503a', width: 5 }),
});

/** ✗ の色・線の太さ・大きさ（枠の一辺に対する割合）。試遊で決め直す。 */
const CROSS_LOOK = Object.freeze({ color: '#ff4040', width: 10, ratio: 0.7 });

/** つなぎの「→」「…」のフォントと色。試遊で決め直す。 */
const LINK_LOOK = Object.freeze({ font: 'bold 32px sans-serif', color: '#c8ccd4' });

/** ボスの印「BOSS」（ボスのアイコンの上）の枠の上端からの上への距離・フォント・色。試遊で決め直す。 */
const BOSS_MARK_LOOK = Object.freeze({ gap: 18, font: 'bold 22px sans-serif', color: '#e0503a' });

/** 「ボスまで あと N」のボスのアイコンの下端からの下への距離・フォント・色。試遊で決め直す。 */
const BOSS_LEFT_LOOK = Object.freeze({ gap: 32, font: 'bold 28px sans-serif', color: '#ffffff' });

/** 今のステージがボスのときの大きい「BOSS」の中央のアイコンの下端からの下への距離・フォント・色。試遊で決め直す。 */
const BOSS_NOW_LOOK = Object.freeze({ gap: 40, font: 'bold 40px sans-serif', color: '#e0503a' });

/** ボスのアイコンのシルエットの色（不透明に塗りつぶす）と、焼き付ける範囲を枠の内側の矩形からはみ出させる幅（論理 px）。試遊で決め直す。 */
const SILHOUETTE_LOOK = Object.freeze({ color: '#000000', margin: 8 });

/** 今の敵の名前の中心（真ん中のアイコンのすぐ上）。試遊で決め直す。 */
const ENEMY_NAME_CENTER = Object.freeze({ x: 360, y: 560 });
/** 今の敵の名前のフォント。試遊で決め直す。 */
const ENEMY_NAME_FONT = 'bold 44px sans-serif';
/** 今の敵の名前の縁の太さ。試遊で決め直す。 */
const ENEMY_NAME_STROKE_WIDTH = 9;
/** 今の敵の名前の最大の幅。試遊で決め直す。 */
const ENEMY_NAME_MAX_WIDTH = 640;

/** 英雄の枠1つの左端 x・幅・高さ・角の丸み（枠の上端の y は枠の数ごとの表 `HERO_SLOT_TABLE` が持つ）。試遊で決め直す。 */
const HERO_PANEL = Object.freeze({ x: 60, w: 600, h: 170, radius: 20 });
/** 英雄の絵の枠（地を塗る矩形）の枠の左上からのずれと一辺、絵の矩形の余白。試遊で決め直す。 */
const HERO_FIGURE = Object.freeze({ dx: 20, dy: 20, size: 130, pad: 8 });
/** 英雄の ★ の左端の枠の左上からのずれ（絵の上に縁取りの文字で描く）。試遊で決め直す。 */
const HERO_STAR_OFFSET = Object.freeze({ dx: 30, dy: 40 });
/** 英雄の名前の左端・中心の枠の左上からのずれと最大の幅。試遊で決め直す。 */
const HERO_NAME_OFFSET = Object.freeze({ dx: 170, dy: 50, maxWidth: 210 });
/** 英雄のレベルの左端・中心の枠の左上からのずれ。試遊で決め直す。 */
const HERO_LEVEL_OFFSET = Object.freeze({ dx: 170, dy: 110 });
/** 「英雄を替える」ボタンの幅。 */
const HERO_BUTTON_W = 190;
/** 「英雄を替える」ボタンの文字の左右の余白の合計（文字の最大の幅 = ボタンの幅 − これ）。試遊で決め直す。 */
const HERO_BUTTON_TEXT_MARGIN = 16;
/** 英雄のボタン（英雄がいる枠は「英雄を替える」、空の枠は「英雄を選ぶ」）の矩形の枠の左上からのずれと幅・高さ・角の丸み・文字の最大の幅。試遊で決め直す。 */
const HERO_BUTTON_OFFSET = Object.freeze({
  dx: 390,
  dy: 45,
  w: HERO_BUTTON_W,
  h: 80,
  radius: 16,
  textMaxWidth: HERO_BUTTON_W - HERO_BUTTON_TEXT_MARGIN,
});
/** 「〜は休み」の中心の x と最大の幅（y は枠の数ごとの表の `benchedGap` から求める）。試遊で決め直す。 */
const HERO_BENCHED_POS = Object.freeze({ x: 360, maxWidth: 640 });

/**
 * 英雄の枠の数ごとの値の表（枠の数 → 値）。枠の数が 1 のときは今までの値のまま。どれも試遊で決め直す。
 * `panelYs` は枠ごとの枠の上端の y（絶対値。1つ目が上）、`benchedGap` は「〜は休み」の中心の y の枠の下端からのずれ（どの枠も同じ）、`hintY` は「タップで開始」の中心の y（絶対値）。
 * 枠の数が 2 のときは、枠の間が狭いので休みの知らせを 1 のときより詰め、敵の列・ボスの印・大きい「BOSS」と重ならない位置にする。
 * @type {Readonly<Record<number, Readonly<{ panelYs: ReadonlyArray<number>, benchedGap: number, hintY: number }>>>}
 */
const HERO_SLOT_TABLE = Object.freeze({
  1: Object.freeze({ panelYs: Object.freeze([890]), benchedGap: 32, hintY: 1170 }),
  2: Object.freeze({ panelYs: Object.freeze([795, 1015]), benchedGap: 26, hintY: 1252 }),
});

/** 英雄の枠の色と太さ（塗り・縁）。試遊で決め直す。 */
const HERO_PANEL_LOOK = Object.freeze({ fill: 'rgba(16, 20, 28, 0.9)', color: '#8a94a6', width: 3 });
/** 英雄の絵の地の角の丸み。試遊で決め直す。 */
const HERO_FIGURE_LOOK = Object.freeze({ radius: 12 });
/** 英雄の ★ のフォント・色・縁の太さ。試遊で決め直す。 */
const HERO_STAR_LOOK = Object.freeze({ font: 'bold 24px sans-serif', color: '#ffd84a', strokeWidth: 4 });
/** 英雄の名前のフォントと色。試遊で決め直す。 */
const HERO_NAME_LOOK = Object.freeze({ font: 'bold 40px sans-serif', color: '#ffffff' });
/** 英雄のレベルのフォントと色。試遊で決め直す。 */
const HERO_LEVEL_LOOK = Object.freeze({ font: '30px sans-serif', color: '#ffffff' });
/** 「英雄を替える」ボタンの塗り・縁・縁の太さ・フォント・文字の色。試遊で決め直す。 */
const HERO_BUTTON_LOOK = Object.freeze({
  fill: '#3a6ea5',
  color: '#bcd6f2',
  width: 3,
  font: 'bold 28px sans-serif',
  textColor: '#ffffff',
});
/** 「〜は休み」のフォントと色。試遊で決め直す。 */
const HERO_BENCHED_LOOK = Object.freeze({ font: 'bold 28px sans-serif', color: '#ffd0a0' });

/** 「タップで開始」の中心の x（y は枠の数ごとの表の `hintY`）。試遊で決め直す。 */
const HINT_X = 360;
/** 「タップで開始」のフォントと色。試遊で決め直す。 */
const HINT_LOOK = Object.freeze({ font: 'bold 32px sans-serif', color: '#ffffff' });

/** 縁取りの文字の中身の色。 */
const TEXT_FILL = '#ffffff';
/** 縁取りの文字の縁の色。 */
const TEXT_STROKE = '#111827';

/**
 * アイコンの中の群れの敵の並び（枠の内側の矩形に対する割合）。
 * 体の直径は矩形の高さに、x のずれは矩形の幅に、y のずれは矩形の高さに掛ける。奥の左・奥の右・手前の順。試遊で決め直す。
 */
const ICON_HORDE_RATIO = Object.freeze({
  size: 0.5,
  dx: Object.freeze([-0.28, 0.28, 0]),
  dy: Object.freeze([-0.16, -0.16, 0]),
});

/**
 * 始まりの場面の色・フォント・線の太さの表（凍結）。描画はこれを読むだけで、色・フォントを直書きしない。
 */
export const LINEUP_INTRO_LOOK = Object.freeze({
  dimColor: DIM_COLOR,
  dimAlpha: DIM_ALPHA,
  textFill: TEXT_FILL,
  textStroke: TEXT_STROKE,
  titleFont: TITLE_FONT,
  titleStrokeWidth: TITLE_STROKE_WIDTH,
  headingActFont: HEADING_ACT_FONT,
  headingActStrokeWidth: HEADING_ACT_STROKE_WIDTH,
  enemyNameFont: ENEMY_NAME_FONT,
  enemyNameStrokeWidth: ENEMY_NAME_STROKE_WIDTH,
  frame: FRAME_LOOK,
  cross: CROSS_LOOK,
  link: LINK_LOOK,
  bossMark: BOSS_MARK_LOOK,
  bossLeft: BOSS_LEFT_LOOK,
  bossNow: BOSS_NOW_LOOK,
  silhouette: SILHOUETTE_LOOK,
  hint: HINT_LOOK,
  heroPanel: HERO_PANEL_LOOK,
  heroFigure: HERO_FIGURE_LOOK,
  heroStar: HERO_STAR_LOOK,
  heroName: HERO_NAME_LOOK,
  heroLevel: HERO_LEVEL_LOOK,
  heroButton: HERO_BUTTON_LOOK,
  heroBenched: HERO_BENCHED_LOOK,
});

/**
 * 矩形。
 * @typedef {{ x: number, y: number, w: number, h: number }} Rect
 */

/**
 * 群れの敵の兵の並び（`enemyPortrait.js` の `HordeLayout` と同じ形）。
 * @typedef {{ size: number, dx: number[], dy: number[] }} IconHorde
 */

/**
 * 英雄の枠1つの配置。
 * @typedef {Object} HeroSlotLayout
 * @property {{ x: number, y: number, w: number, h: number, radius: number }} panel 枠の矩形と角の丸み
 * @property {{ x: number, y: number, width: number, height: number }} figureBox 英雄の絵の枠（地を塗る矩形）
 * @property {{ x: number, y: number, width: number, height: number }} figurePicture 英雄の絵の矩形（枠から余白を引いたもの）
 * @property {{ x: number, y: number }} star ★ の左端 x と中心 y
 * @property {{ x: number, y: number, maxWidth: number }} name 名前の左端 x・中心 y・最大の幅
 * @property {{ x: number, y: number }} level レベルの左端 x と中心 y
 * @property {{ x: number, y: number, w: number, h: number, radius: number, textMaxWidth: number }} button 「英雄を替える」「英雄を選ぶ」ボタンの矩形・角の丸み・文字の最大の幅
 * @property {{ x: number, y: number, maxWidth: number }} benched 「〜は休み」の中心と最大の幅
 */

/**
 * 始まりの場面の配置。
 * @typedef {Object} LineupIntroLayout
 * @property {Rect} curtain 暗幕（画面全体）
 * @property {{ x: number, y: number }} title ACT の題の中心
 * @property {{ x: number, y: number }} headingAct 見出しの「ACT N」の中心
 * @property {{ x: number, y: number, logoScale: number, digitsScale: number, gap: number }} headingStage 見出しの「STAGE」のロゴと番号を並べた組の全体の中心・ロゴの倍率・番号の倍率・ロゴと番号の間隔（ロゴと番号それぞれの中心の x は `headingStageSpots` で求める）
 * @property {number} rowY アイコンの列の中心の y
 * @property {number} centerX 列の中央の x
 * @property {number} iconSize アイコンの枠の一辺
 * @property {number} pitch アイコンの中心の間隔
 * @property {number} iconPad 枠の内側の余白
 * @property {number} iconRadius 枠の角の丸み
 * @property {number} inner 枠の内側の矩形の一辺（iconSize − iconPad × 2）
 * @property {number} bossPinX 右の端に置いたボスの中心の x
 * @property {number} ellipsisW 「…」の幅
 * @property {{ x: number, y: number }} enemyName 今の敵の名前の中心
 * @property {number} enemyNameMaxWidth 今の敵の名前の最大の幅
 * @property {{ x: number, y: number }} hint 「タップで開始」の中心
 * @property {ReadonlyArray<Readonly<HeroSlotLayout>>} heroSlots 英雄の枠ごとの配置（添字＝枠の番号。1つ目が上。長さは枠の数）
 * @property {IconHorde} iconHorde アイコンの中の群れの敵の兵の並び（px）
 */

/**
 * 英雄の枠1つの配置を、枠の上端の y から作る（枠の中の位置は枠の左上からのずれ。枠の数によらず1つ）。
 * @param {number} panelY 枠の上端の y
 * @param {number} benchedGap 「〜は休み」の中心の y の枠の下端からのずれ
 * @returns {Readonly<HeroSlotLayout>} 枠1つの配置
 */
function createHeroSlotLayout(panelY, benchedGap) {
  const px = HERO_PANEL.x;
  const fx = px + HERO_FIGURE.dx;
  const fy = panelY + HERO_FIGURE.dy;
  const b = HERO_BUTTON_OFFSET;
  return Object.freeze({
    panel: Object.freeze({ x: px, y: panelY, w: HERO_PANEL.w, h: HERO_PANEL.h, radius: HERO_PANEL.radius }),
    figureBox: Object.freeze({ x: fx, y: fy, width: HERO_FIGURE.size, height: HERO_FIGURE.size }),
    figurePicture: Object.freeze({
      x: fx + HERO_FIGURE.pad,
      y: fy + HERO_FIGURE.pad,
      width: HERO_FIGURE.size - HERO_FIGURE.pad * 2,
      height: HERO_FIGURE.size - HERO_FIGURE.pad * 2,
    }),
    star: Object.freeze({ x: px + HERO_STAR_OFFSET.dx, y: panelY + HERO_STAR_OFFSET.dy }),
    name: Object.freeze({ x: px + HERO_NAME_OFFSET.dx, y: panelY + HERO_NAME_OFFSET.dy, maxWidth: HERO_NAME_OFFSET.maxWidth }),
    level: Object.freeze({ x: px + HERO_LEVEL_OFFSET.dx, y: panelY + HERO_LEVEL_OFFSET.dy }),
    button: Object.freeze({ x: px + b.dx, y: panelY + b.dy, w: b.w, h: b.h, radius: b.radius, textMaxWidth: b.textMaxWidth }),
    benched: Object.freeze({ x: HERO_BENCHED_POS.x, y: panelY + HERO_PANEL.h + benchedGap, maxWidth: HERO_BENCHED_POS.maxWidth }),
  });
}

/**
 * 始まりの場面の配置を作る。
 * 群れの敵の体の大きさ・並びを枠の内側の矩形に合わせ（`iconHorde`）、絵の敵・親子の敵（`drawEnemyPortrait` が矩形に収める）と見た目の大きさをそろえる。
 * 英雄の枠（`heroSlots`）と「タップで開始」（`hint`）は、枠の数ごとの値の表（`HERO_SLOT_TABLE`）から作る。表にない枠の数は渡さない（1 か 2。ルール層の `heroSlotCount()` の値）。
 * @param {{ width: number, height: number }} screen 画面の大きさ
 * @param {number} slotCount 英雄の枠の数（`game.heroSlotCount()`。場面の間は変わらない）
 * @returns {Readonly<LineupIntroLayout>} 配置
 */
export function createLineupIntroLayout(screen, slotCount) {
  const inner = ICON_SIZE - ICON_PAD * 2;
  const slots = HERO_SLOT_TABLE[slotCount];
  return Object.freeze({
    curtain: Object.freeze({ x: 0, y: 0, w: screen.width, h: screen.height }),
    title: TITLE_CENTER,
    headingAct: HEADING_ACT_CENTER,
    headingStage: Object.freeze({
      ...HEADING_STAGE_CENTER,
      logoScale: HEADING_STAGE_LOGO_SCALE,
      digitsScale: HEADING_STAGE_DIGITS_SCALE,
      gap: HEADING_STAGE_GAP,
    }),
    rowY: ROW_Y,
    centerX: ROW_CENTER_X,
    iconSize: ICON_SIZE,
    pitch: ICON_PITCH,
    iconPad: ICON_PAD,
    iconRadius: ICON_RADIUS,
    inner,
    bossPinX: BOSS_PIN_X,
    ellipsisW: ELLIPSIS_W,
    enemyName: ENEMY_NAME_CENTER,
    enemyNameMaxWidth: ENEMY_NAME_MAX_WIDTH,
    hint: Object.freeze({ x: HINT_X, y: slots.hintY }),
    heroSlots: Object.freeze(slots.panelYs.map((y) => createHeroSlotLayout(y, slots.benchedGap))),
    iconHorde: Object.freeze({
      size: ICON_HORDE_RATIO.size * inner,
      dx: ICON_HORDE_RATIO.dx.map((r) => r * inner),
      dy: ICON_HORDE_RATIO.dy.map((r) => r * inner),
    }),
  });
}

/**
 * 見出しの「STAGE」のロゴと番号の、それぞれの中心の x を求める（純粋）。
 * 組の幅 = ロゴの幅 ＋ 間隔 ＋ 番号の幅。組の中心が `headingStage.x` になるよう、左からロゴ・間隔・番号の順に詰めて並べる。
 * 描く側は計算せず、この値をそのまま使う。
 * @param {Readonly<LineupIntroLayout>} layout 配置
 * @param {number} logoWidth ロゴの描く幅（`spriteView.js` の `logoWidth`）
 * @param {number} digitsWidth 番号の描く幅（`spriteView.js` の `digitsWidth`）
 * @returns {{ logoX: number, digitsX: number }} ロゴの中心の x と番号の中心の x
 */
export function headingStageSpots(layout, logoWidth, digitsWidth) {
  const g = layout.headingStage;
  const left = g.x - (logoWidth + g.gap + digitsWidth) / 2;
  return {
    logoX: left + logoWidth / 2,
    digitsX: left + logoWidth + g.gap + digitsWidth / 2,
  };
}

/**
 * 押した所の英雄の枠の番号を求める（どの枠の矩形の中でもなければ `null`。ボタンだけの判定はしない。純粋）。
 * @param {Readonly<LineupIntroLayout>} layout 配置
 * @param {number} x 論理座標の x
 * @param {number} y 論理座標の y
 * @returns {number|null} 枠の番号（`heroSlots` の添字）。どの枠の中でもなければ `null`
 */
export function lineupHeroSlotAt(layout, x, y) {
  for (let slot = 0; slot < layout.heroSlots.length; slot += 1) {
    const p = layout.heroSlots[slot].panel;
    if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) return slot;
  }
  return null;
}

/**
 * アイコンの列の位置。
 * @typedef {Object} LineupSpots
 * @property {{ x: number, shown: boolean }[]} icons 添字ごとの中心の x と、見えるか
 * @property {number[]} arrows 隣り合う2つがどちらも見えるときの、その間の「→」の x
 * @property {number|null} ellipsisX 「…」の x（隠したアイコンがないときは null）
 * @property {boolean} pinned 右の端（ボス）を `bossPinX` に置いたか
 */

/**
 * アイコンの列の位置を求める（純粋。毎回新しいオブジェクト）。
 * 右の端（添字 count − 1）は並びの約束でボス。自然な位置（`centerX + (i − centerIndex) × pitch`）が `bossPinX` より右にあれば
 * 右の端を `bossPinX` に置き、そこへ重なるアイコン（右端が `bossPinX − iconSize/2 − ellipsisW` を超えるもの）を隠して「…」の位置を返す。
 * 画面の左の外に全部出るアイコン（右端 < 0）も隠す。
 * @param {Readonly<LineupIntroLayout>} layout 配置
 * @param {number} count アイコンの数（0 以上）
 * @param {number} centerIndex 中央に置く添字（小数可）
 * @returns {LineupSpots} 列の位置
 */
export function lineupSpots(layout, count, centerIndex) {
  const half = layout.iconSize / 2;
  const last = count - 1;
  const xs = [];
  for (let i = 0; i < count; i += 1) {
    xs.push(layout.centerX + (i - centerIndex) * layout.pitch);
  }
  const pinned = count > 0 && xs[last] > layout.bossPinX;
  const limit = layout.bossPinX - half - layout.ellipsisW;
  let hiddenByBoss = false;
  const icons = xs.map((x, i) => {
    if (pinned && i === last) return { x: layout.bossPinX, shown: true };
    if (pinned && x + half > limit) {
      hiddenByBoss = true;
      return { x, shown: false };
    }
    return { x, shown: x + half >= 0 };
  });
  const arrows = [];
  for (let i = 0; i + 1 < count; i += 1) {
    if (icons[i].shown && icons[i + 1].shown) arrows.push((icons[i].x + icons[i + 1].x) / 2);
  }
  const ellipsisX = pinned && hiddenByBoss ? layout.bossPinX - half - layout.ellipsisW / 2 : null;
  return { icons, arrows, ellipsisX, pinned };
}
