/**
 * 責務: 状態は変えず、兵（攻撃・防御・修理の兵と石像、敵兵・敵の守り・HP の群れの兵・子（子スライム）・シールド・炎）を1体ずつ描き、地面の下端の y（`BattleLayout` の `groundY`）で奥・手前に分けて描く（下の帯の子と、帯で並ぶ群れの手前の範囲の兵は絵の手前の層）こと。
 * 見た目と大きさごとの焼き付けの一覧を作り、焼き付けがあればそれで描く（描き分けは drawTroop の1か所。行き先・元のゲージが替わった剣の兵は狼の絵（精鋭は鎧の狼）・自動兵士は自動兵士の絵・精鋭は精鋭の絵・金貨が換わった弓兵は弓兵の絵（drawTroop の引数 bowman）・英雄は英雄ごとの体（drawTroop の引数 hero）と頭の上の強さの数字）。ルール層・anim は実行時に import しない。
 */

import { SPRITE_IDS, SIDES, unitFacing, drawTroopFigure, troopFigureBakeBounds } from './spriteView.js';
import { openTroopBakes, findTroopBake } from './troopBakes.js';
import { HORDE_SKINS, HORDE_SKIN_ROLES, hordeSkinOf } from './hordeSkins.js';
import { MINION_SKINS, minionSkinOf } from './minionSkins.js';
import { isMinionInFront } from './minionPlaces.js';
import { heroLook, HERO_POWER_LABEL } from './heroStyle.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/** 傷ついた体の、足元を軸にした傾き（rad）。試遊で決め直す値（ルールの値ではない）。 */
const WOUND_TILT = 0.25;
/** 傷ついた体の円に重ねる暗い色。試遊で決め直す値（ルールの値ではない）。 */
const WOUND_SHADE = 'rgba(0, 0, 0, 0.35)';
/** 傷ついた石像の塗りの半径の、体の半径に対する割合（1 未満で体の黒い線を残す）。試遊で決め直す値（ルールの値ではない）。 */
const WOUNDED_STONE_FILL_RATIO = 0.84;
/** 石像の体の円に重ねる灰色（体の上に半透明で重ねる）。試遊で決め直す値（ルールの値ではない）。 */
const STONE_TINT = 'rgba(128, 128, 128, 0.72)';

/**
 * 兵の見た目（体の絵。スプライトの識別子）。
 * @typedef {Object} TroopLook
 * @property {string} body 体の絵
 * @property {string} [side] 陣営（`SIDES` の値。drawTroop が体がユニットの絵のときだけ、敵の側なら足元で左右反転する。群れ・子の絵の表の行は持たず、兵の種類の行の値を使う）
 * @property {string} bake 焼き付けの識別子（同じ見た目の種類は1枚を共有する）
 * @property {string} [horde] 群れの敵の兵の種類か（`HORDE_SKIN_ROLES` の値を持つ行だけ。群れの絵のどの項目（skin・attackSkin・guardSkin）で描くか。drawTroop の enemyTypeId の群れの絵を引く。この項目の体は絵を引けないときの既定）
 * @property {boolean} [minion] 子（次のターンに持ち越す攻撃のユニット）の兵の種類か（真なら drawTroop の enemyTypeId の子の絵で描く。この項目の体は絵を引けないときの既定）
 * @property {Readonly<TroopLook>} [eliteLook] 精鋭の見た目（持つ行だけ、drawTroop の elite が効く。自軍の兵・石像・`convertedLook`。`side` は持たず元の行の値を使う。体は精鋭の絵）
 * @property {Readonly<TroopLook>} [autoLook] 自動兵士の見た目（持つ行だけ、drawTroop の auto が効く。自軍の兵。`side` は持たず元の行の値を使う。体は自動兵士の絵。精鋭の印が付いていても自動兵士の絵で描く）
 * @property {Readonly<TroopLook>} [convertedLook] 放った後に行き先が変わった兵・束の付け替えで元のゲージから替わった兵の見た目（持つ行だけ、drawTroop の converted が効く。行き先のゲージの兵の行が持つ。`side` は持たず元の行の値を使う。体は狼の兵の絵。自動兵士の印より優先し、精鋭の印が付いていればその `eliteLook`（鎧の狼）で描き、傷ついた姿も同じ体で描く）
 * @property {Readonly<TroopLook>} [bowLook] 金貨が換わった弓兵の見た目（持つ行だけ、drawTroop の bowman が効く。`side` は持たず元の行の値を使う。体は弓兵の絵。精鋭・自動兵士・`converted` の印より優先する）
 * @property {boolean} [stone] 石像の兵の種類か（真なら体の上に灰色 `STONE_TINT` を重ねて描く。自軍の同じゲージの兵と同じ体。精鋭の石像も同じ灰色で、精鋭の絵に重ねる）
 */

/**
 * 兵の種類 → 見た目の表。自軍は剣・盾・修理の構えの絵、敵の側は群れの敵の絵（enemy＝攻撃の兵は `attackSkin`・enemyGuard＝守りの兵は `guardSkin`・goblin＝HP の群れは `skin`。行の `horde` がどの項目かを持つ。
 * 敵の種類ごとの絵は見え方の `horde` から作る hordeSkins.js。行の体は絵を引けないときの既定で、攻撃の兵・守りの兵はゴブリンの構えの絵、HP の群れは今のゴブリンの体）、
 * minion・minionBorn は子を持つ敵の子（待っている・襲う子と、その攻防で生まれた子。敵の種類ごとの絵は見え方の `minion.skin` から作る minionSkins.js）、
 * shield はシールドを張る絵の敵のシールド（盾の絵）、flame はブレスの炎（炎の絵）、
 * attackStone・defenseStone・healStone は陣地に残る石像（体は自軍の同じゲージの兵と同じ構えの絵で、灰色を重ねる）。
 * 自軍の兵と石像の行は `eliteLook`（精鋭の見た目。体は精鋭の絵。焼き付けの識別子は `attackElite` など）を持つ（石像の精鋭は精鋭の絵に同じ灰色）。
 * 自軍の兵の行（attack・defense・heal）は `autoLook`（自動兵士の見た目。体は自動兵士の絵。焼き付けの識別子は `attackAuto` など）も持つ。
 * attack の行は `convertedLook`（行き先・元のゲージが替わって攻撃になった兵の見た目。体は狼の兵の絵。焼き付けの識別子は `attackConverted`。精鋭の `eliteLook` は鎧の狼で `attackConvertedElite`）も持つ。
 * attack の行は `bowLook`（金貨が換わった弓兵の見た目。体は弓兵の絵。焼き付けの識別子は `attackBowman`）も持つ。
 * @type {Readonly<Object<string, TroopLook>>}
 */
const TROOP_LOOKS = Object.freeze({
  attack: Object.freeze({ body: SPRITE_IDS.soldierSword, bake: 'attack', autoLook: Object.freeze({ body: SPRITE_IDS.soldierSwordAuto, bake: 'attackAuto' }), eliteLook: Object.freeze({ body: SPRITE_IDS.soldierSwordElite, bake: 'attackElite' }), convertedLook: Object.freeze({ body: SPRITE_IDS.soldierWolf, bake: 'attackConverted', eliteLook: Object.freeze({ body: SPRITE_IDS.soldierWolfElite, bake: 'attackConvertedElite' }) }), bowLook: Object.freeze({ body: SPRITE_IDS.soldierArcher, bake: 'attackBowman' }), side: SIDES.own }),
  defense: Object.freeze({ body: SPRITE_IDS.soldierShield, bake: 'defense', autoLook: Object.freeze({ body: SPRITE_IDS.soldierShieldAuto, bake: 'defenseAuto' }), eliteLook: Object.freeze({ body: SPRITE_IDS.soldierShieldElite, bake: 'defenseElite' }), side: SIDES.own }),
  heal: Object.freeze({ body: SPRITE_IDS.soldierHammer, bake: 'heal', autoLook: Object.freeze({ body: SPRITE_IDS.soldierHammerAuto, bake: 'healAuto' }), eliteLook: Object.freeze({ body: SPRITE_IDS.soldierHammerElite, bake: 'healElite' }), side: SIDES.own }),
  enemy: Object.freeze({ body: SPRITE_IDS.goblinSword, bake: 'goblinSword', horde: 'attackSkin', side: SIDES.enemy }),
  enemyGuard: Object.freeze({ body: SPRITE_IDS.goblinShield, bake: 'goblinShield', horde: 'guardSkin', side: SIDES.enemy }),
  goblin: Object.freeze({ body: SPRITE_IDS.goblin, bake: 'goblin', horde: 'skin', side: SIDES.enemy }),
  minion: Object.freeze({ body: SPRITE_IDS.slimeChild, bake: 'slimeChild', minion: true, side: SIDES.enemy }),
  minionBorn: Object.freeze({ body: SPRITE_IDS.slimeChild, bake: 'slimeChild', minion: true, side: SIDES.enemy }),
  shield: Object.freeze({ body: SPRITE_IDS.shield, bake: 'shield', side: SIDES.enemy }),
  flame: Object.freeze({ body: SPRITE_IDS.fire, bake: 'flame', side: SIDES.enemy }),
  attackStone: Object.freeze({ body: SPRITE_IDS.soldierSword, bake: 'attackStone', stone: true, eliteLook: Object.freeze({ body: SPRITE_IDS.soldierSwordElite, bake: 'attackStoneElite', stone: true }), side: SIDES.own }),
  defenseStone: Object.freeze({ body: SPRITE_IDS.soldierShield, bake: 'defenseStone', stone: true, eliteLook: Object.freeze({ body: SPRITE_IDS.soldierShieldElite, bake: 'defenseStoneElite', stone: true }), side: SIDES.own }),
  healStone: Object.freeze({ body: SPRITE_IDS.soldierHammer, bake: 'healStone', stone: true, eliteLook: Object.freeze({ body: SPRITE_IDS.soldierHammerElite, bake: 'healStoneElite', stone: true }), side: SIDES.own }),
});

/**
 * 石像の絵を、足元を原点に描く（焼き付けと直接描くときの両方がこの1つを呼ぶ）。
 * 体を描いた上に、体の円（中心 (0, −size/2)・半径 size/2）へ STONE_TINT を重ねる。ctx の状態は戻す。
 * @param {CanvasRenderingContext2D} ctx 描画先（足元が原点）
 * @param {Readonly<TroopLook>} look 見た目
 * @param {number} size 体の直径
 * @returns {void}
 */
function drawStoneFigure(ctx, look, size) {
  drawTroopFigure(ctx, look.body, 0, 0, size, 0, 1, 1);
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
 * 体を足元を軸に WOUND_TILT だけ傾けて描き、同じ傾きで体の円（中心 (0, −size/2)・半径 size/2）に WOUND_SHADE を重ねる。ctx の状態は戻す。
 * tint が色のとき（傷ついた石像。drawTroop は STONE_TINT を渡す）は、体 → 同じ傾きで体の円の内側（半径 size/2 × WOUNDED_STONE_FILL_RATIO）の tint の塗り → WOUND_SHADE の順に描く。
 * @param {CanvasRenderingContext2D} ctx 描画先（足元が原点）
 * @param {Readonly<TroopLook>} look 見た目
 * @param {number} size 体の直径
 * @param {string|null} [tint=null] 体の円の内側に重ねる色（null なら塗らない＝ふつうの傷ついた姿）
 * @returns {void}
 */
function drawWoundedFigure(ctx, look, size, tint = null) {
  drawTroopFigure(ctx, look.body, 0, 0, size, WOUND_TILT, 1, 1);
  if (tint !== null) {
    ctx.save();
    ctx.rotate(WOUND_TILT);
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(0, -size / 2, (size / 2) * WOUNDED_STONE_FILL_RATIO, 0, Math.PI * 2);
    ctx.fill();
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
 * 群れの敵の絵（HP の群れ・攻撃の兵・守りの兵の3つ）は、その敵の種類の体の大きさ（hordePlaces）でも焼き付け、傷ついた絵（`:wounded`。傷の傾きを含む）も1枚ずつ焼き付ける。
 * 子の絵（minionSkins）は、その敵の種類の子の大きさ（minionPlaces）で1枚焼き付ける（子は傷つかないので傷ついた絵はなし）。
 * 精鋭の見た目（`TROOP_LOOKS` の行の `eliteLook`）は、自分の焼き付けの識別子（`attackElite` など）で1段目に一緒に焼き付ける。
 * 自動兵士の見た目（`TROOP_LOOKS` の行の `autoLook`）も、自分の焼き付けの識別子（`attackAuto` など）で1段目に一緒に焼き付ける（配置の兵の大きさで種類ごとに1枚）。
 * 行き先・元のゲージが替わった兵の見た目（`TROOP_LOOKS` の行の `convertedLook` とその `eliteLook`）も、自分の焼き付けの識別子（`attackConverted`・`attackConvertedElite`）で1段目に一緒に焼き付ける。
 * 金貨が換わった弓兵の見た目（`TROOP_LOOKS` の行の `bowLook`）も、自分の焼き付けの識別子（`attackBowman`）で1段目に一緒に焼き付ける。
 * 石像（stone の見た目。精鋭を含む）の絵（灰色を重ねたもの）も、同じ識別子の決まりで1枚ずつ焼き付ける（傷ついた兵・石像は直接描く）。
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
   */
  const add = (look, size, wounded) => {
    const id = wounded ? woundedBake(look.bake) : look.bake;
    const key = `${id}@${size}`;
    if (done.has(key)) return;
    done.add(key);
    const bounds = troopFigureBakeBounds(look.body, size);
    entries.push({
      look: id,
      size,
      source: wounded
        ? (ctx) => drawWoundedFigure(ctx, look, size)
        : look.stone === true
          ? (ctx) => drawStoneFigure(ctx, look, size)
          : (ctx) => drawTroopFigure(ctx, look.body, 0, 0, size, 0, 1, 1),
      bounds: wounded ? tiltedBounds(bounds) : bounds,
    });
  };
  const troopLooks = [];
  for (const look of Object.values(TROOP_LOOKS)) {
    troopLooks.push(look);
    if (look.eliteLook !== undefined) troopLooks.push(look.eliteLook);
    if (look.autoLook !== undefined) troopLooks.push(look.autoLook);
    if (look.bowLook !== undefined) troopLooks.push(look.bowLook);
    if (look.convertedLook !== undefined) {
      troopLooks.push(look.convertedLook);
      if (look.convertedLook.eliteLook !== undefined) troopLooks.push(look.convertedLook.eliteLook);
    }
  }
  const hordeLooks = [];
  for (const set of Object.values(HORDE_SKINS)) {
    for (const role of HORDE_SKIN_ROLES) hordeLooks.push(set[role]);
  }
  const looks = [...troopLooks, ...hordeLooks];
  const seen = new Set();
  for (const look of looks) {
    if (seen.has(look.bake)) continue;
    seen.add(look.bake);
    for (const size of bakeSizes(look.bake, battleLayout)) add(look, size, false);
  }
  for (const typeId of Object.keys(HORDE_SKINS)) {
    const place = battleLayout.hordePlaces[typeId];
    if (place === undefined) throw new Error(`群れの敵の大きさと並ぶ場所の行がありません: ${typeId}`);
    for (const role of HORDE_SKIN_ROLES) {
      add(HORDE_SKINS[typeId][role], place.size, false);
      add(HORDE_SKINS[typeId][role], place.size, true);
    }
  }
  for (const typeId of Object.keys(MINION_SKINS)) {
    const place = battleLayout.minionPlaces[typeId];
    if (place === undefined) throw new Error(`子の大きさと待つ場所の行がありません: ${typeId}`);
    add(MINION_SKINS[typeId], place.size, false);
  }
  return openTroopBakes(entries);
}

/**
 * 兵1体を描く。位置・大きさは引数で受ける（兵1体ごとにオブジェクトを作らないため）。
 * 焼き付けがあれば（findTroopBake）その画像を足元を軸に傾け・伸ばして貼り、なければスプライトを直接描く（描き分けはここ1か所。見た目は同じ）。
 * 敵の側の兵の左右反転はここ1か所（`spriteView.js` の `drawUnit`・`drawUnitFit` と並ぶ、反転する3か所の1つ）。陣営は群れ・子・英雄の絵に差し替える前の `TROOP_LOOKS[kind].side`、向きは `unitFacing(look.body, side)`（体がユニットの絵でないシールド・炎は反転しない）。
 * どの描き方でも「足元へ移す → 傾き → 伸び縮み → 向きが −1 なら `ctx.scale(-1, 1)`」の後に絵を描くので、反転は傾き・伸び縮みの後。焼き付けの中の傷の傾き・色の円は絵と一緒に反転する（焼き付けは陣営で分けない）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} kind 兵の種類（'attack'・'defense'・'heal'・'enemy'・'enemyGuard'・'goblin'・'minion'・'minionBorn'・'shield'・'flame'・'attackStone'・'defenseStone'・'healStone'）
 * @param {number} x 足元の中心 x
 * @param {number} footY 足元の y
 * @param {number} size 体の直径
 * @param {number} tilt 足元を軸にした傾き（ラジアン）
 * @param {number} alpha 濃さ（0〜1）
 * @param {number} scaleX 横の伸び縮み（1 で元の大きさ。足元が軸）
 * @param {number} scaleY 縦の伸び縮み（1 で元の大きさ。足元が軸）
 * @param {string|null} [enemyTypeId=null] 敵の種類の識別子（群れの敵の兵の種類 enemy・enemyGuard・goblin と子の種類 minion・minionBorn だけが見る。群れの兵の種類ごとに、攻撃の兵・守りの兵・HP の群れの絵を引く。null・表にない種類は、群れの敵の兵なら行の既定のゴブリンの絵（攻撃の兵・守りの兵はゴブリンの構えの絵）、子の種類なら既定の `slimeChild` の体。ほかの種類は見ない）
 * @param {boolean} [wounded=false] 傷ついた姿で描くか（傾いて暗い。焼き付けがあればそれを貼る。傾き tilt は傷の傾きに重ねる）
 * @param {boolean} [auto=false] 自動兵士の絵で描くか（autoLook を持つ行で、wounded が偽のときだけ効く。精鋭の印も付いていれば自動兵士の絵が優先。`converted` で描くときは使わない。焼き付けがあればそれを貼る。傷ついた自動兵士はふつうの傷ついた姿）
 * @param {boolean} [elite=false] 精鋭の絵で描くか（eliteLook を持つ行だけ精鋭の絵にする。石像の灰色・傷ついた姿はその上にかかる。自動兵士の絵で描くときは使わない。`converted` で描く兵は `convertedLook.eliteLook` があればそれを使う）
 * @param {string|null} [hero=null] 英雄の姿の識別子（姿の表を持たない英雄は英雄の識別子と同じ値。英雄の兵だけ。null でなければ体を姿ごとの絵（`heroLook(hero).body`）に差し替える。英雄ごとの体の絵の焼き付けはない（焼き付けは兵の種類ごと）ので焼き付けは使わず直接描く。英雄の絵には自動兵士の絵は使わない）
 * @param {boolean} [converted=false] 行き先・元のゲージが替わった兵の絵で描くか（convertedLook を持つ行だけ。自動兵士の印より優先し、精鋭の印が付いていれば `convertedLook.eliteLook`、なければ `convertedLook` で描く。傷ついた姿もその体で描く（直接描く）。英雄の兵は英雄の体が優先）
 * @param {boolean} [bowman=false] 金貨が換わった弓兵の絵で描くか（bowLook を持つ行だけ。精鋭・自動兵士・`converted` の印より優先する。傷ついた姿もその体で描く。英雄の兵は英雄の体が優先）
 * @returns {void}
 * @throws {Error} 未知の種類のとき
 */
export function drawTroop(ctx, kind, x, footY, size, tilt, alpha, scaleX, scaleY, enemyTypeId = null, wounded = false, auto = false, elite = false, hero = null, converted = false, bowman = false) {
  let look = Object.prototype.hasOwnProperty.call(TROOP_LOOKS, kind) ? TROOP_LOOKS[kind] : undefined;
  if (look === undefined) throw new Error(`未知の兵の種類: ${kind}`);
  const side = look.side;
  if (look.horde !== undefined) {
    const skin = hordeSkinOf(enemyTypeId, look.horde);
    if (skin !== null) look = skin;
  } else if (look.minion === true) {
    const skin = minionSkinOf(enemyTypeId);
    if (skin !== null) look = skin;
  }
  const autoLook = auto && !wounded ? look.autoLook : undefined;
  if (bowman && look.bowLook !== undefined) look = look.bowLook;
  else if (converted && look.convertedLook !== undefined) {
    look = elite && look.convertedLook.eliteLook !== undefined ? look.convertedLook.eliteLook : look.convertedLook;
  }
  else if (autoLook !== undefined) look = autoLook;
  else if (elite && look.eliteLook !== undefined) look = look.eliteLook;
  if (hero !== null) look = { body: heroLook(hero).body, bake: look.bake };
  const bakeId = wounded ? woundedBake(look.bake) : look.bake;
  const bake = hero !== null ? null : findTroopBake(bakeId, size);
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
    drawWoundedFigure(ctx, look, size, look.stone === true ? STONE_TINT : null);
  } else if (look.stone === true) {
    drawStoneFigure(ctx, look, size);
  } else {
    drawTroopFigure(ctx, look.body, 0, 0, size, 0, 1, 1);
  }
  ctx.restore();
}

/**
 * 地面の下端の y（`BattleLayout` の `groundY`）によらず、絵の手前に描く兵の種類（体に並ぶシールド・口から出る炎）。
 * @type {ReadonlySet<string>}
 */
const OVER_FIGURE_KINDS = Object.freeze(new Set(['shield', 'flame']));

/**
 * 兵の名簿の見た目を、order の順（奥から手前）に、見えている兵だけ描く。読むだけで書き換えない。
 * layer で、地面の下端の y（`BattleLayout` の `groundY`。depthY）を境目に奥の兵・手前の兵の片方だけを描ける。
 * 絵の手前の子は、`minionFront` が null でなく、子の兵の種類（`TROOP_LOOKS` の `minion` が真）で、sortY が depthY より小さく、`isMinionInFront(minionFront, homeY, x)` が真の兵（下の帯に家があり、体の枠の左端より右にいる子）。
 * 帯で並ぶ群れの手前の兵は、`hordeFront` が null でなく、sortY が depthY より小さく、絵の手前に描く種類でなく、`isMinionInFront(hordeFront, sortY[i], x[i])` が真の兵（いま地面の上の足元の y が手前の範囲の上端以上で、x が体の枠の左端以上に立っている兵。種類によらない）。これも層 `'minionFront'`。
 * 奥の兵は sortY が depthY より小さく、絵の手前に描く種類でなく、絵の手前の子でも帯の群れの手前の兵でもない兵。手前の兵は奥の兵でも絵の手前の層の兵でもない兵（`minionFront`・`hordeFront` が null なら今と同じ奥・手前）。
 * 名簿の自動兵士・精鋭・行き先・元のゲージが替わった兵・金貨が換わった弓兵の印（`auto`・`elite`・`converted`・`bowman`）は、`drawTroop` の引数 `auto`・`elite`・`converted`・`bowman` へ渡す。
 * 名簿の英雄の姿の識別子（`hero`。なければ null）は `drawTroop` の引数 `hero` へ渡し、英雄の兵には続けて頭の上に強さの数字（名簿の `heroPower`）を描く（文字だけ `drawHeroPower`）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('../anim/troopSwarm.js').TroopSwarmLook} troops 名簿の見た目
 * @param {number} size 兵の大きさ（直径。兵ごとの大きさが 0 のときに使う）
 * @param {'all'|'back'|'minionFront'|'front'} [layer='all'] 描く層（'all' 全員・'back' 奥の兵だけ・'minionFront' 絵の手前の子だけ・'front' 手前の兵だけ）
 * @param {number} [depthY=0] 奥と手前の境目の y（地面の下端の y。`BattleLayout` の `groundY`。'all' では使わない）
 * @param {string|null} [enemyTypeId=null] 敵の種類の識別子（群れの敵の兵の絵を選ぶ。null は既定のゴブリンの絵。子（`minion`・`minionBorn`）の兵では子の絵（`minionSkins.js`）も選ぶ）
 * @param {{ x: number, y: number }|null} [minionFront=null] 絵の手前に描く子の範囲（`MinionPlace.front`。null なら絵の手前の子はいない）
 * @param {{ x: number, y: number }|null} [hordeFront=null] 帯で並ぶ群れの絵の手前に描く範囲（`HordePlace.front`。null なら帯の群れの手前の兵はいない）
 * @returns {void}
 * @throws {Error} 未知の layer のとき
 */
export function drawTroopSwarm(ctx, troops, size, layer = 'all', depthY = 0, enemyTypeId = null, minionFront = null, hordeFront = null) {
  if (layer !== 'all' && layer !== 'back' && layer !== 'minionFront' && layer !== 'front') throw new Error(`未知の層: ${layer}`);
  const { count, kinds, order, visible, sortY, homeY, x, footY, tilt, alpha, size: sizes, scaleX, scaleY, wounded, auto, elite, converted, bowman } = troops;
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
    drawTroop(ctx, kinds[i], x[i], footY[i], drawSize, tilt[i], alpha[i], scaleX[i], scaleY[i], enemyTypeId, wounded[i] === 1, auto[i] === 1, elite[i] === 1, heroId, converted[i] === 1, bowman[i] === 1);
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
