/**
 * 責務: 状態は変えず、兵（攻撃・防御・修理の兵と石像、敵兵・敵の守り・HP の群れの兵・子（子スライム）・シールド・炎）を1体ずつ描き、城・敵の絵の足元の y で奥・手前に分けて描く（下の帯の子と、帯で並ぶ群れの手前の範囲の兵は絵の手前の層）こと。
 * 見た目と大きさごとの焼き付けの一覧を作り、焼き付けがあればそれで描く（描き分けは drawTroop の1か所。自動兵士は薄いオレンジの体・精鋭は青い体・英雄は英雄ごとの体（drawTroop の引数 hero）と頭の上の強さの数字）。ルール層・anim は実行時に import しない。
 */

import { SPRITE_IDS, SIDES, unitFacing, drawTroopFigure, drawSpriteCentered, troopFigureBakeBounds } from './spriteView.js';
import { gaugeSprite } from './suitStyle.js';
import { openTroopBakes, findTroopBake } from './troopBakes.js';
import { ELITE_BODY_COLOR } from './eliteStyle.js';
import { HORDE_SKINS, hordeSkinOf } from './hordeSkins.js';
import { MINION_SKINS, minionSkinOf } from './minionSkins.js';
import { isMinionInFront } from './minionPlaces.js';
import { heroLook, HERO_POWER_LABEL } from './heroStyle.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/** 持ち物の大きさの、体の直径に対する割合。 */
const ITEM_SIZE_RATIO = 0.7;
/** 持ち物の横のずれ（前＝右へ）の、体の直径に対する割合。 */
const ITEM_DX_RATIO = 0.35;
/** 持ち物の縦のずれ（下へ）の、体の直径に対する割合。 */
const ITEM_DY_RATIO = 0.1;
/** 傷ついた体の、足元を軸にした傾き（rad）。試遊で決め直す値（ルールの値ではない）。 */
const WOUND_TILT = 0.25;
/** 傷ついた体の円に重ねる暗い色。試遊で決め直す値（ルールの値ではない）。 */
const WOUND_SHADE = 'rgba(0, 0, 0, 0.35)';
/** 自動兵士の体の円の内側を塗る薄いオレンジ。試遊で決め直す値（ルールの値ではない）。 */
const AUTO_BODY_COLOR = '#ffc98a';
/** 自動兵士の塗りの半径の、体の半径に対する割合（1 未満で体の黒い線を残す）。試遊で決め直す値（ルールの値ではない）。 */
const AUTO_FILL_RATIO = 0.84;
/** 石像の体の円に重ねる灰色（体と持ち物の上に半透明で重ねる）。試遊で決め直す値（ルールの値ではない）。 */
const STONE_TINT = 'rgba(128, 128, 128, 0.72)';
/** 精鋭の石像の体の円の内側を塗る青みの灰色。試遊で決め直す値（ルールの値ではない）。 */
const STONE_ELITE_TINT = '#7f8da3';

/**
 * 兵の見た目（体の絵と持ち物の絵。スプライトの識別子。持ち物なしは null）。
 * @typedef {Object} TroopLook
 * @property {string} body 体の絵
 * @property {string|null} item 持ち物の絵
 * @property {string} [side] 陣営（`SIDES` の値。drawTroop が体がユニットの絵のときだけ、敵の側なら足元で左右反転する。群れ・子の絵の表の行は持たず、兵の種類の行の値を使う）
 * @property {string} bake 焼き付けの識別子（同じ見た目の種類は1枚を共有する）
 * @property {boolean} [horde] 群れの敵の兵の種類か（真なら drawTroop の enemyTypeId の群れの絵で描く。この項目の体・持ち物は絵を引けないときの既定）
 * @property {boolean} [minion] 子（次のターンに持ち越す攻撃のユニット）の兵の種類か（真なら drawTroop の enemyTypeId の子の絵で描く。この項目の体は絵を引けないときの既定）
 * @property {boolean} [eliteTint] 精鋭の青い姿を持つか（真の見た目だけ、drawTroop の elite が効く。自軍の兵）
 * @property {boolean} [autoTint] 自動兵士の薄いオレンジの姿を持つか（真の見た目だけ、drawTroop の auto が効く。自軍の兵）
 * @property {boolean} [stone] 石像の兵の種類か（真なら体と持ち物の上に灰色 `STONE_TINT` を重ねて描く。`eliteTint` も真で、精鋭は体の円の内側を `STONE_ELITE_TINT` で塗る。自軍の同じゲージの兵と同じ体・持ち物）
 */

/**
 * 兵の種類 → 見た目の表。自軍は白い丸に剣・盾・ハンマー、敵の側（enemy・enemyGuard・goblin＝HP の群れ）は群れの敵の絵（持ち物なし。既定はゴブリンの緑の丸。敵の種類ごとの絵は見え方の `horde.skin` から作る hordeSkins.js）、
 * minion・minionBorn は子を持つ敵の子（待っている・襲う子と、その攻防で生まれた子。敵の種類ごとの絵は見え方の `minion.skin` から作る minionSkins.js）、
 * shield はシールドを張る絵の敵（巨人・ファイアドレイク・スライム）のシールド（盾の絵）、flame はブレスの炎（炎の絵）、
 * attackStone・defenseStone・healStone は陣地に残る石像（体と持ち物は自軍の同じゲージの兵と同じで、灰色を重ねる。精鋭は青みの灰色）。
 * @type {Readonly<Object<string, TroopLook>>}
 */
const TROOP_LOOKS = Object.freeze({
  attack: Object.freeze({ body: SPRITE_IDS.soldier, item: gaugeSprite('attack'), bake: 'attack', autoTint: true, eliteTint: true, side: SIDES.own }),
  defense: Object.freeze({ body: SPRITE_IDS.soldier, item: gaugeSprite('defense'), bake: 'defense', autoTint: true, eliteTint: true, side: SIDES.own }),
  heal: Object.freeze({ body: SPRITE_IDS.soldier, item: gaugeSprite('heal'), bake: 'heal', autoTint: true, eliteTint: true, side: SIDES.own }),
  enemy: Object.freeze({ body: SPRITE_IDS.goblin, item: null, bake: 'goblin', horde: true, side: SIDES.enemy }),
  enemyGuard: Object.freeze({ body: SPRITE_IDS.goblin, item: null, bake: 'goblin', horde: true, side: SIDES.enemy }),
  goblin: Object.freeze({ body: SPRITE_IDS.goblin, item: null, bake: 'goblin', horde: true, side: SIDES.enemy }),
  minion: Object.freeze({ body: SPRITE_IDS.slimeChild, item: null, bake: 'slimeChild', minion: true, side: SIDES.enemy }),
  minionBorn: Object.freeze({ body: SPRITE_IDS.slimeChild, item: null, bake: 'slimeChild', minion: true, side: SIDES.enemy }),
  shield: Object.freeze({ body: SPRITE_IDS.shield, item: null, bake: 'shield', side: SIDES.enemy }),
  flame: Object.freeze({ body: SPRITE_IDS.fire, item: null, bake: 'flame', side: SIDES.enemy }),
  attackStone: Object.freeze({ body: SPRITE_IDS.soldier, item: gaugeSprite('attack'), bake: 'attackStone', stone: true, eliteTint: true, side: SIDES.own }),
  defenseStone: Object.freeze({ body: SPRITE_IDS.soldier, item: gaugeSprite('defense'), bake: 'defenseStone', stone: true, eliteTint: true, side: SIDES.own }),
  healStone: Object.freeze({ body: SPRITE_IDS.soldier, item: gaugeSprite('heal'), bake: 'healStone', stone: true, eliteTint: true, side: SIDES.own }),
});

/**
 * 精鋭の姿の体の円の内側を塗る色（石像は青みの灰色、ほかは青）。
 * @param {Readonly<TroopLook>} look 見た目
 * @returns {string} 塗る色
 */
function eliteColorOf(look) {
  return look.stone === true ? STONE_ELITE_TINT : ELITE_BODY_COLOR;
}

/**
 * 石像（精鋭でない）の絵を、足元を原点に描く（焼き付けと直接描くときの両方がこの1つを呼ぶ）。
 * 体と持ち物（ふつうの兵と同じ大きさ・ずれ）を描いた上に、体の円（中心 (0, −size/2)・半径 size/2）へ STONE_TINT を重ねる。ctx の状態は戻す。
 * @param {CanvasRenderingContext2D} ctx 描画先（足元が原点）
 * @param {Readonly<TroopLook>} look 見た目
 * @param {number} size 体の直径
 * @returns {void}
 */
function drawStoneFigure(ctx, look, size) {
  drawTroopFigure(ctx, look.body, look.item, 0, 0, size, 0, size * ITEM_SIZE_RATIO, size * ITEM_DX_RATIO, size * ITEM_DY_RATIO, 1, 1);
  ctx.save();
  ctx.fillStyle = STONE_TINT;
  ctx.beginPath();
  ctx.arc(0, -size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * 傷ついた絵の焼き付けの識別子を返す。
 * @param {string} bake 焼き付けの識別子
 * @returns {string} 傷ついた絵の焼き付けの識別子（`${bake}:wounded`）
 */
function woundedBake(bake) {
  return `${bake}:wounded`;
}

/**
 * 傷ついた体の絵を、足元を原点に描く（焼き付けと直接描くときの両方がこの1つを呼ぶ）。
 * 体と持ち物を足元を軸に WOUND_TILT だけ傾けて描き、同じ傾きで体の円（中心 (0, −size/2)・半径 size/2）に WOUND_SHADE を重ねる。ctx の状態は戻す。
 * tint が色のとき（傷ついた精鋭）は、体 → 同じ傾きで体の円の内側（半径 size/2 × AUTO_FILL_RATIO）の tint の塗り → 持ち物 → WOUND_SHADE の順に描く。
 * @param {CanvasRenderingContext2D} ctx 描画先（足元が原点）
 * @param {Readonly<TroopLook>} look 見た目
 * @param {number} size 体の直径
 * @param {string|null} [tint=null] 体の円の内側に重ねる色（null なら塗らない＝ふつうの傷ついた姿）
 * @returns {void}
 */
function drawWoundedFigure(ctx, look, size, tint = null) {
  if (tint === null) {
    drawTroopFigure(ctx, look.body, look.item, 0, 0, size, WOUND_TILT, size * ITEM_SIZE_RATIO, size * ITEM_DX_RATIO, size * ITEM_DY_RATIO, 1, 1);
  } else {
    drawTroopFigure(ctx, look.body, null, 0, 0, size, WOUND_TILT, size * ITEM_SIZE_RATIO, size * ITEM_DX_RATIO, size * ITEM_DY_RATIO, 1, 1);
    ctx.save();
    ctx.rotate(WOUND_TILT);
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(0, -size / 2, (size / 2) * AUTO_FILL_RATIO, 0, Math.PI * 2);
    ctx.fill();
    if (look.item !== null) {
      drawSpriteCentered(ctx, look.item, size * ITEM_DX_RATIO, -size / 2 + size * ITEM_DY_RATIO, size * ITEM_SIZE_RATIO);
    }
    ctx.restore();
  }
  ctx.save();
  ctx.rotate(WOUND_TILT);
  ctx.fillStyle = WOUND_SHADE;
  ctx.beginPath();
  ctx.arc(0, -size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * 自動兵士の焼き付けの識別子を返す。
 * @param {string} bake 焼き付けの識別子
 * @returns {string} 自動兵士の絵の焼き付けの識別子（`${bake}:auto`）
 */
function autoBake(bake) {
  return `${bake}:auto`;
}

/**
 * 精鋭の絵の焼き付けの識別子を返す。
 * @param {string} bake 焼き付けの識別子
 * @returns {string} 精鋭の絵の焼き付けの識別子（`${bake}:elite`）
 */
function eliteBake(bake) {
  return `${bake}:elite`;
}

/**
 * 体の円の内側を色で塗った自軍の兵の絵を、足元を原点に描く（自動兵士と精鋭で共用。焼き付けと直接描くときの両方がこの1つを呼ぶ）。
 * 体の絵 → 体の円（中心 (0, −size/2)・半径 size/2 × AUTO_FILL_RATIO）の color の塗り → 持ち物の絵（ふつうの兵と同じ大きさ・ずれ）の順。ctx の状態は戻す。
 * @param {CanvasRenderingContext2D} ctx 描画先（足元が原点）
 * @param {Readonly<TroopLook>} look 見た目
 * @param {number} size 体の直径
 * @param {string} color 体の円の内側を塗る色（自動兵士は AUTO_BODY_COLOR・精鋭は ELITE_BODY_COLOR）
 * @returns {void}
 */
function drawTintedFigure(ctx, look, size, color) {
  drawTroopFigure(ctx, look.body, null, 0, 0, size, 0, size * ITEM_SIZE_RATIO, size * ITEM_DX_RATIO, size * ITEM_DY_RATIO, 1, 1);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, -size / 2, (size / 2) * AUTO_FILL_RATIO, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (look.item !== null) {
    drawSpriteCentered(ctx, look.item, size * ITEM_DX_RATIO, -size / 2 + size * ITEM_DY_RATIO, size * ITEM_SIZE_RATIO);
  }
}

/**
 * 焼き付ける範囲を、足元を原点に WOUND_TILT 回した外接の矩形にする。
 * @param {{minX: number, minY: number, maxX: number, maxY: number}} b 傾けない範囲
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}} 傾けた範囲
 */
function tiltedBounds(b) {
  const c = Math.cos(WOUND_TILT);
  const s = Math.sin(WOUND_TILT);
  const xs = [];
  const ys = [];
  for (const [x, y] of [[b.minX, b.minY], [b.maxX, b.minY], [b.minX, b.maxY], [b.maxX, b.maxY]]) {
    xs.push(x * c - y * s);
    ys.push(x * s + y * c);
  }
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

/**
 * シールドの焼き付けを用意する数の上限。防御の量はステージの加算で増え、ステージ 50 ほどまでは 30 以内。
 * 超えた数は直接描く（見た目は同じ）。変えたら手で見直す。ルールの値ではない。
 * @type {number}
 */
const SHIELD_BAKE_MAX_COUNT = 30;

/**
 * 焼き付ける大きさの並びを求める。シールド以外は配置の兵の大きさ1つ、シールドは絵を持つ敵のシールドの並べ先（シールドを張らない敵は飛ばす）ごとの数 1〜SHIELD_BAKE_MAX_COUNT の1マスの大きさ（重ねない）。
 * @param {string} bake 焼き付けの識別子
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @returns {number[]} 大きさの並び
 */
function bakeSizes(bake, battleLayout) {
  if (bake !== 'shield') return [battleLayout.troops.size];
  const bodies = [];
  for (const typeId of Object.keys(battleLayout.enemyFigures)) {
    const area = battleLayout.enemyFigures[typeId].shieldArea;
    if (area !== null) bodies.push(area);
  }
  const sizes = [];
  for (const body of bodies) {
    for (let n = 1; n <= SHIELD_BAKE_MAX_COUNT; n++) {
      for (const rect of battleLayout.shieldRects(n, body)) {
        if (!sizes.some((v) => Math.abs(v - rect.w) <= 1e-6)) sizes.push(rect.w);
      }
    }
  }
  return sizes;
}

/**
 * 兵の焼き付けの入れ物を作る。見た目（兵の種類の表と群れの敵の絵の表。焼き付けの識別子）ごとに、大きさごとに1枚、足元を原点に今の大きさ・傾き 0・伸び縮み 1 で描いた絵を焼き付ける。
 * 群れの敵の絵は、その敵の種類の体の大きさ（hordePlaces）でも焼き付け、傷ついた絵（`:wounded`。傷の傾きを含む）も1枚ずつ焼き付ける。
 * 子の絵（minionSkins）は、その敵の種類の子の大きさ（minionPlaces）で1枚焼き付ける（子は傷つかないので傷ついた絵はなし）。
 * 自軍の兵（autoTint の見た目）は、自動兵士の薄いオレンジの絵（`:auto`）も配置の兵の大きさで1枚ずつ焼き付ける。
 * 自軍の兵（eliteTint の見た目）は、精鋭の青い絵（`:elite`）も同じく1枚ずつ焼き付ける（傷ついた精鋭は直接描く）。
 * 石像（stone の見た目）の絵（灰色を重ねたもの）と精鋭の絵（青みの灰色）も、同じ識別子の決まりで1枚ずつ焼き付ける（傷ついた石像は直接描く）。
 * 盤面のシーンの init から呼び、戻り値を destroy で dispose() する（Engine.start の後に呼ぶ）。
 * @param {import('./layout.js').BattleLayout} battleLayout 戦闘の段の配置
 * @returns {import('./troopBakes.js').TroopBakeSet} 焼き付けの入れ物
 */
export function createTroopBakes(battleLayout) {
  const entries = [];
  const done = new Set();
  /**
   * 同じ識別子・大きさは1枚だけ足す。
   * @param {Readonly<TroopLook>} look 見た目
   * @param {number} size 体の直径
   * @param {boolean} wounded 傷ついた絵か
   * @param {boolean} [auto=false] 自動兵士（薄いオレンジ）の絵か（wounded が偽のときだけ）
   * @param {boolean} [elite=false] 精鋭（青）の絵か（wounded・auto が偽のときだけ）
   */
  const add = (look, size, wounded, auto = false, elite = false) => {
    const id = wounded ? woundedBake(look.bake) : auto ? autoBake(look.bake) : elite ? eliteBake(look.bake) : look.bake;
    const key = `${id}@${size}`;
    if (done.has(key)) return;
    done.add(key);
    const itemSize = size * ITEM_SIZE_RATIO;
    const itemDX = size * ITEM_DX_RATIO;
    const itemDY = size * ITEM_DY_RATIO;
    const bounds = troopFigureBakeBounds(look.body, look.item, size, itemSize, itemDX, itemDY);
    entries.push({
      look: id,
      size,
      source: wounded
        ? (ctx) => drawWoundedFigure(ctx, look, size)
        : auto
          ? (ctx) => drawTintedFigure(ctx, look, size, AUTO_BODY_COLOR)
          : elite
            ? (ctx) => drawTintedFigure(ctx, look, size, eliteColorOf(look))
            : look.stone === true
              ? (ctx) => drawStoneFigure(ctx, look, size)
              : (ctx) => drawTroopFigure(ctx, look.body, look.item, 0, 0, size, 0, itemSize, itemDX, itemDY, 1, 1),
      bounds: wounded ? tiltedBounds(bounds) : bounds,
    });
  };
  const looks = [...Object.values(TROOP_LOOKS), ...Object.values(HORDE_SKINS)];
  const seen = new Set();
  for (const look of looks) {
    if (seen.has(look.bake)) continue;
    seen.add(look.bake);
    for (const size of bakeSizes(look.bake, battleLayout)) add(look, size, false);
  }
  for (const typeId of Object.keys(HORDE_SKINS)) {
    const place = battleLayout.hordePlaces[typeId];
    if (place === undefined) throw new Error(`群れの敵の大きさと並ぶ場所の行がありません: ${typeId}`);
    add(HORDE_SKINS[typeId], place.size, false);
    add(HORDE_SKINS[typeId], place.size, true);
  }
  for (const typeId of Object.keys(MINION_SKINS)) {
    const place = battleLayout.minionPlaces[typeId];
    if (place === undefined) throw new Error(`子の大きさと待つ場所の行がありません: ${typeId}`);
    add(MINION_SKINS[typeId], place.size, false);
  }
  for (const look of Object.values(TROOP_LOOKS)) {
    if (look.autoTint !== true) continue;
    for (const size of bakeSizes(look.bake, battleLayout)) add(look, size, false, true);
  }
  for (const look of Object.values(TROOP_LOOKS)) {
    if (look.eliteTint !== true) continue;
    for (const size of bakeSizes(look.bake, battleLayout)) add(look, size, false, false, true);
  }
  return openTroopBakes(entries);
}

/**
 * 兵1体を描く。位置・大きさは引数で受ける（兵1体ごとにオブジェクトを作らないため）。
 * 焼き付けがあれば（findTroopBake）その画像を足元を軸に傾け・伸ばして貼り、なければスプライトを直接描く（描き分けはここ1か所。見た目は同じ）。
 * 敵の側の兵の左右反転はここ1か所（`spriteView.js` の `drawUnit`・`drawUnitFit` と並ぶ、反転する3か所の1つ）。陣営は群れ・子・英雄の絵に差し替える前の `TROOP_LOOKS[kind].side`、向きは `unitFacing(look.body, side)`（体がユニットの絵でないシールド・炎は反転しない）。
 * どの描き方でも「足元へ移す → 傾き → 伸び縮み → 向きが −1 なら `ctx.scale(-1, 1)`」の後に絵を描くので、反転は傾き・伸び縮みの後。焼き付けの中の傷の傾き・持ち物のずれ・色の円は絵と一緒に反転する（焼き付けは陣営で分けない）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} kind 兵の種類（'attack'・'defense'・'heal'・'enemy'・'enemyGuard'・'goblin'・'minion'・'minionBorn'・'shield'・'flame'・'attackStone'・'defenseStone'・'healStone'）
 * @param {number} x 足元の中心 x
 * @param {number} footY 足元の y
 * @param {number} size 体の直径
 * @param {number} tilt 足元を軸にした傾き（ラジアン）
 * @param {number} alpha 濃さ（0〜1）
 * @param {number} scaleX 横の伸び縮み（1 で元の大きさ。足元が軸）
 * @param {number} scaleY 縦の伸び縮み（1 で元の大きさ。足元が軸）
 * @param {string|null} [enemyTypeId=null] 敵の種類の識別子（群れの敵の兵の種類 enemy・enemyGuard・goblin と子の種類 minion・minionBorn だけが見る。null・表にない種類は、群れの敵の兵なら既定のゴブリンの絵、子の種類なら既定の `slimeChild` の体。ほかの種類は見ない）
 * @param {boolean} [wounded=false] 傷ついた姿で描くか（傾いて暗い。焼き付けがあればそれを貼る。傾き tilt は傷の傾きに重ねる）
 * @param {boolean} [auto=false] 自動兵士の薄いオレンジの姿で描くか（autoTint の見た目で、wounded が偽のときだけ効く。焼き付けがあればそれを貼る）
 * @param {boolean} [elite=false] 精鋭の青い姿で描くか（eliteTint の見た目で効く。auto が立てば自動兵士が先。焼き付けがあれば貼る。wounded が真のときは傷ついた姿に青い塗りを重ねて直接描く。石像は青みの灰色）
 * @param {string|null} [hero=null] 英雄の識別子（英雄の兵だけ。null でなければ体を英雄ごとの絵（`heroLook(hero).body`）に差し替え、持ち物は種類のまま。英雄ごとの体の絵の焼き付けはない（焼き付けは兵の種類ごと）ので焼き付けは使わず直接描く。自動兵士・精鋭の塗りはかからない）
 * @returns {void}
 * @throws {Error} 未知の種類のとき
 */
export function drawTroop(ctx, kind, x, footY, size, tilt, alpha, scaleX, scaleY, enemyTypeId = null, wounded = false, auto = false, elite = false, hero = null) {
  let look = Object.prototype.hasOwnProperty.call(TROOP_LOOKS, kind) ? TROOP_LOOKS[kind] : undefined;
  if (look === undefined) throw new Error(`未知の兵の種類: ${kind}`);
  const side = look.side;
  if (look.horde === true) {
    const skin = hordeSkinOf(enemyTypeId);
    if (skin !== null) look = skin;
  } else if (look.minion === true) {
    const skin = minionSkinOf(enemyTypeId);
    if (skin !== null) look = skin;
  }
  if (hero !== null) look = { body: heroLook(hero).body, item: look.item, bake: look.bake };
  const tinted = auto && !wounded && look.autoTint === true;
  const eliteTinted = elite && !auto && !wounded && look.eliteTint === true;
  const woundedElite = elite && wounded && look.eliteTint === true;
  const bakeId = wounded ? woundedBake(look.bake) : tinted ? autoBake(look.bake) : eliteTinted ? eliteBake(look.bake) : look.bake;
  const bake = woundedElite || hero !== null ? null : findTroopBake(bakeId, size);
  const facing = unitFacing(look.body, side);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, footY);
  if (tilt !== 0) ctx.rotate(tilt);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
  if (facing === -1) ctx.scale(-1, 1);
  if (bake !== null) {
    bake.draw(ctx);
  } else if (wounded) {
    drawWoundedFigure(ctx, look, size, woundedElite ? eliteColorOf(look) : look.stone === true ? STONE_TINT : null);
  } else if (tinted) {
    drawTintedFigure(ctx, look, size, AUTO_BODY_COLOR);
  } else if (eliteTinted) {
    drawTintedFigure(ctx, look, size, eliteColorOf(look));
  } else if (look.stone === true) {
    drawStoneFigure(ctx, look, size);
  } else {
    drawTroopFigure(ctx, look.body, look.item, 0, 0, size, 0, size * ITEM_SIZE_RATIO, size * ITEM_DX_RATIO, size * ITEM_DY_RATIO, 1, 1);
  }
  ctx.restore();
}

/**
 * 城・敵の絵の足元の y によらず、絵の手前に描く兵の種類（体に並ぶシールド・口から出る炎）。
 * @type {ReadonlySet<string>}
 */
const OVER_FIGURE_KINDS = Object.freeze(new Set(['shield', 'flame']));

/**
 * 兵の名簿の見た目を、order の順（奥から手前）に、見えている兵だけ描く。読むだけで書き換えない。
 * layer で、城・敵の絵の足元の y（depthY）を境目に奥の兵・手前の兵の片方だけを描ける。
 * 絵の手前の子は、`minionFront` が null でなく、子の兵の種類（`TROOP_LOOKS` の `minion` が真）で、sortY が depthY より小さく、`isMinionInFront(minionFront, homeY, x)` が真の兵（下の帯に家があり、絵の左端より右にいる子）。
 * 帯で並ぶ群れの手前の兵は、`hordeFront` が null でなく、sortY が depthY より小さく、絵の手前に描く種類でなく、`isMinionInFront(hordeFront, sortY[i], x[i])` が真の兵（いま地面の上の足元の y が手前の範囲の上端以上で、x が絵の左端以上に立っている兵。種類によらない）。これも層 `'minionFront'`。
 * 奥の兵は sortY が depthY より小さく、絵の手前に描く種類でなく、絵の手前の子でも帯の群れの手前の兵でもない兵。手前の兵は奥の兵でも絵の手前の層の兵でもない兵（`minionFront`・`hordeFront` が null なら今と同じ奥・手前）。
 * 名簿の自動兵士・精鋭の印（`auto`・`elite`）は、`drawTroop` の引数 `auto`・`elite` へ渡す。
 * 名簿の英雄の識別子（`hero`。なければ null）は `drawTroop` の引数 `hero` へ渡し、英雄の兵には続けて頭の上に強さの数字（名簿の `heroPower`）を描く（文字だけ `drawHeroPower`）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('../anim/troopSwarm.js').TroopSwarmLook} troops 名簿の見た目
 * @param {number} size 兵の大きさ（直径。兵ごとの大きさが 0 のときに使う）
 * @param {'all'|'back'|'minionFront'|'front'} [layer='all'] 描く層（'all' 全員・'back' 奥の兵だけ・'minionFront' 絵の手前の子だけ・'front' 手前の兵だけ）
 * @param {number} [depthY=0] 奥と手前の境目の y（城・敵の絵の足元の y。'all' では使わない）
 * @param {string|null} [enemyTypeId=null] 敵の種類の識別子（群れの敵の兵の絵を選ぶ。null は既定のゴブリンの絵。子（`minion`・`minionBorn`）の兵では子の絵（`minionSkins.js`）も選ぶ）
 * @param {{ x: number, y: number }|null} [minionFront=null] 絵の手前に描く子の範囲（`MinionPlace.front`。null なら絵の手前の子はいない）
 * @param {{ x: number, y: number }|null} [hordeFront=null] 帯で並ぶ群れの絵の手前に描く範囲（`HordePlace.front`。null なら帯の群れの手前の兵はいない）
 * @returns {void}
 * @throws {Error} 未知の layer のとき
 */
export function drawTroopSwarm(ctx, troops, size, layer = 'all', depthY = 0, enemyTypeId = null, minionFront = null, hordeFront = null) {
  if (layer !== 'all' && layer !== 'back' && layer !== 'minionFront' && layer !== 'front') throw new Error(`未知の層: ${layer}`);
  const { count, kinds, order, visible, sortY, homeY, x, footY, tilt, alpha, size: sizes, scaleX, scaleY, wounded, auto, elite } = troops;
  const heroes = troops.hero ?? null;
  const heroPowers = troops.heroPower ?? null;
  for (let n = 0; n < count; n++) {
    const i = order[n];
    if (visible[i] === 0) continue;
    if (layer !== 'all') {
      const behind = sortY[i] < depthY;
      const inFront =
        (minionFront !== null &&
          behind &&
          TROOP_LOOKS[kinds[i]] !== undefined &&
          TROOP_LOOKS[kinds[i]].minion === true &&
          isMinionInFront(minionFront, homeY[i], x[i])) ||
        (hordeFront !== null && behind && !OVER_FIGURE_KINDS.has(kinds[i]) && isMinionInFront(hordeFront, sortY[i], x[i]));
      const isBack = behind && !OVER_FIGURE_KINDS.has(kinds[i]) && !inFront;
      const own = inFront ? 'minionFront' : isBack ? 'back' : 'front';
      if (own !== layer) continue;
    }
    const drawSize = sizes[i] > 0 ? sizes[i] : size;
    const heroId = heroes === null ? null : (heroes[i] ?? null);
    drawTroop(ctx, kinds[i], x[i], footY[i], drawSize, tilt[i], alpha[i], scaleX[i], scaleY[i], enemyTypeId, wounded[i] === 1, auto[i] === 1, elite[i] === 1, heroId);
    if (heroId !== null) drawHeroPower(ctx, heroPowers === null ? 0 : heroPowers[i], x[i], footY[i] - drawSize * scaleY[i] - BATTLE_STAGE_LOOKS.heroPowerLabel.gap, alpha[i]);
  }
}

/**
 * 英雄の頭の上に強さの数字の文字だけを描く（体は `drawTroop`。配置と文字の大きさは `BATTLE_STAGE_LOOKS.heroPowerLabel`、色・縁取りは `HERO_POWER_LABEL`）。
 * 名簿の英雄（`drawTroopSwarm`）と城の弓兵（`castleArcherView.js` の `drawCastleArcher`）が呼ぶ。英雄の強さの数字の描き方はここだけ。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} power 強さ（数字に出す値）
 * @param {number} x 文字の中心 x
 * @param {number} topY 頭の上の y（文字の下端）
 * @param {number} alpha 濃さ（0〜1。兵と同じ）
 * @returns {void}
 */
export function drawHeroPower(ctx, power, x, topY, alpha) {
  const label = BATTLE_STAGE_LOOKS.heroPowerLabel;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `bold ${label.size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = HERO_POWER_LABEL.strokeWidth;
  ctx.strokeStyle = HERO_POWER_LABEL.stroke;
  ctx.fillStyle = HERO_POWER_LABEL.color;
  const text = String(power);
  ctx.strokeText(text, x, topY);
  ctx.fillText(text, x, topY);
  ctx.restore();
}
