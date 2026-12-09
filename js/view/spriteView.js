/**
 * 責務: スプライトJSの import と識別子・絵の範囲の表、ユニットの絵の決まり（大きさの種類・倍率・基準点の余白・例外）の表と陣営の向き（反転の符号・絵の上の点の左右の入れ替え）、ロゴ・数字・予告の絵の表を持ち、draw(ctx) を呼ぶ。
 * ユニットの絵は決まりの倍率・足元で描き、敵の側は左右反転する。兵1体の焼き付ける範囲も求める。
 * assets/sprites/ を import するのはこのモジュールだけ。状態は変えず、ルール層・anim は import しない。
 */
/**
 * 足すときに書き足す所（スプライト）:
 * - `assets/sprites/` に置き、`js/view/spriteView.js` で import し、`js/view/spriteView.js` の `SPRITE_IDS` と `SPRITE_TABLE`（絵の範囲）に1行。
 * - 戦闘の段の背景の絵を足す・差し替えるときは、上の1行に加えて `js/looks/battleStageLooks.js` の `backdrops` に1行（どの ACT で使うかは行の順）。背景の絵はどれも同じ範囲（今は x −360〜360・y −260〜100）で描く（城の位置の倍率を背景に共通の範囲から求めるため。違うと `js/view/actBackdrop.js` の `backdropFitScale` が Error）。
 * - スプライトは、向きを変えるために回さず、描いた向きのまま描く（兵の揺れ（`drawTroopFigure` の `tilt`）と、絵の敵のための動き・待機の伸び縮み・スライムの体の大きさ（HP の割合）とへこみ（`enemyView.js` の `applyFootPose`）で、足元を軸に少し傾け・縮めるのはよい。首の落ちる傾き・生える大きさ（`headView.js`）も例外）。
 * - 絵の敵の絵は左（城の方）を向いて描く。群れの敵は兵1体の絵を群れで並べて描く。
 * - 基準点（原点）は絵の足元ではなく体の中ほどにあり、地面に立たせるときは絵の範囲の下端（`maxY`）を足元にそろえる。
 * - 描き直して差し替えるときの表の値の合わせ方は、`SPRITE_TABLE` のコメントを参照。
 * - カードの表の枠・裏、ロゴ・数字、予告の絵を描くときの約束は、`CARD_ART_RANGE`・`LOGO_TABLE`・`DIGIT_SPRITES`・`DIGIT_CELL`・`INTENT_CELL` のコメントを参照。
 * - `assets/sprites/` にあるが、まだゲームで使っていない（ここで import していない）もの: `unit_goblin_sword.js`・`unit_goblin_shield.js`・`unit_soldier_hammer.js`・`unit_soldier_shield.js`・`unit_soldier_sword.js`（構えの絵）。
 */

import backgroundAft from 'assets/sprites/background_aft.js';
import backgroundEvg from 'assets/sprites/background_evg.js';
import backgroundNgt from 'assets/sprites/background_ngt.js';
import unitCastle from 'assets/sprites/unit_castle.js';
import unitGiant from 'assets/sprites/unit_giant.js';
import unitGolem from 'assets/sprites/unit_golem.js';
import unitNecromancer from 'assets/sprites/unit_necromancer.js';
import unitUndead from 'assets/sprites/unit_undead.js';
import unitDragon from 'assets/sprites/unit_dragon.js';
import unitBasilisk from 'assets/sprites/unit_basilisk.js';
import unitHydra from 'assets/sprites/unit_hydra.js';
import unitHydraHead from 'assets/sprites/unit_hydra_head.js';
import unitSiren from 'assets/sprites/unit_siren.js';
import unitFiredrake from 'assets/sprites/unit_firedrake.js';
import unitGriffon from 'assets/sprites/unit_griffon.js';
import unitEmperor from 'assets/sprites/unit_emperor.js';
import unitBlackKnight from 'assets/sprites/unit_black_knight.js';
import unitDemonLord from 'assets/sprites/unit_demon_lord.js';
import unitSoldier from 'assets/sprites/unit_soldier.js';
import unitHeroNewbie from 'assets/sprites/unit_hero_newbie.js';
import unitHeroSaint from 'assets/sprites/unit_hero_saint.js';
import unitHeroBerserker from 'assets/sprites/unit_hero_berserker.js';
import unitHeroMerchant from 'assets/sprites/unit_hero_merchant.js';
import unitHeroElf from 'assets/sprites/unit_hero_elf.js';
import unitHeroCavalry from 'assets/sprites/unit_hero_cavalry.js';
import unitHeroPaladin from 'assets/sprites/unit_hero_paladin.js';
import unitHeroWarder from 'assets/sprites/unit_hero_warder.js';
import unitHeroForeman from 'assets/sprites/unit_hero_foreman.js';
import unitHeroProphet from 'assets/sprites/unit_hero_prophet.js';
import unitHeroMartialArtist from 'assets/sprites/unit_hero_martial_artist.js';
import unitInvader from 'assets/sprites/unit_invader.js';
import unitCatapult from 'assets/sprites/unit_catapult.js';
import unitGoblin from 'assets/sprites/unit_goblin.js';
import unitWolf from 'assets/sprites/unit_wolf.js';
import unitBoar from 'assets/sprites/unit_boar.js';
import unitUribo from 'assets/sprites/unit_uribo.js';
import unitSkeleton from 'assets/sprites/unit_skeleton.js';
import unitOgre from 'assets/sprites/unit_ogre.js';
import unitSlime from 'assets/sprites/unit_slime.js';
import unitSlimeChild from 'assets/sprites/unit_slime_child.js';
import unitMushroom from 'assets/sprites/unit_mushroom.js';
import suitSword from 'assets/sprites/suit_sword.js';
import suitShield from 'assets/sprites/suit_shield.js';
import suitHammer from 'assets/sprites/suit_hammer.js';
import suitGold from 'assets/sprites/suit_gold.js';
import effectFire from 'assets/sprites/effect_fire.js';
import effectHit from 'assets/sprites/effect_hit.js';
import cardFrontSword from 'assets/sprites/card_front_sword.js';
import cardFrontShield from 'assets/sprites/card_front_shield.js';
import cardFrontHammer from 'assets/sprites/card_front_hammer.js';
import cardFrontGold from 'assets/sprites/card_front_gold.js';
import cardFrontJoker from 'assets/sprites/card_front_joker.js';
import cardBack from 'assets/sprites/card_back.js';
import logoReady from 'assets/sprites/logo_ready.js';
import logoBattle from 'assets/sprites/logo_battle.js';
import logoTurn from 'assets/sprites/logo_turn.js';
import logoStage from 'assets/sprites/logo_stage.js';
import digit0 from 'assets/sprites/digit_0.js';
import digit1 from 'assets/sprites/digit_1.js';
import digit2 from 'assets/sprites/digit_2.js';
import digit3 from 'assets/sprites/digit_3.js';
import digit4 from 'assets/sprites/digit_4.js';
import digit5 from 'assets/sprites/digit_5.js';
import digit6 from 'assets/sprites/digit_6.js';
import digit7 from 'assets/sprites/digit_7.js';
import digit8 from 'assets/sprites/digit_8.js';
import digit9 from 'assets/sprites/digit_9.js';
import intentAttack from 'assets/sprites/intent_attack.js';
import intentDefend from 'assets/sprites/intent_defend.js';
import intentWindup from 'assets/sprites/intent_windup.js';
import intentClaw from 'assets/sprites/intent_claw.js';
import intentInhale from 'assets/sprites/intent_inhale.js';
import intentBreath from 'assets/sprites/intent_breath.js';

/**
 * 矩形。
 * @typedef {object} Rect
 * @property {number} x 左端
 * @property {number} y 上端
 * @property {number} w 幅
 * @property {number} h 高さ
 */

/**
 * スプライトの識別子（呼ぶ側はこの定数で絵を指す）。
 * `backgroundAft`・`backgroundEvg`・`backgroundNgt` は ACT ごとの戦闘の段の背景（昼・夕方・夜）、`sword`・`shield`・`hammer`・`gold` はスートの絵（カードの真ん中・兵の持ち物・ゲージ）、`fire` はブレスの炎・燃える札の炎、`hit` はヒットマーク。
 * `soldier` は自軍の兵の体。`newbie`・`saint`・`berserker`・`merchant`・`elf`・`cavalry`・`paladin`・`warder`・`foreman`・`prophet`・`martialArtist` などの英雄の体は、`js/view/heroStyle.js` の英雄の見た目の表から引かれる（今は `unit_soldier.js` の写し）。
 * `cardFront*` はスートごとのカードの表の枠（4つ）、`cardFrontJoker` はジョーカーの札の表の枠（今は `card_front_sword.js` の写しで、ファイルの先頭のコメントは写しの元のまま）、`cardBack` はカードの裏。カードの表の枠・裏は手で書いた仮のスプライト（`source` を持ち、OZ Vector Editor の「開く」で開ける）。
 * @type {Readonly<{backgroundAft: string, backgroundEvg: string, backgroundNgt: string, castle: string, giant: string, golem: string, necromancer: string, undead: string, dragon: string, basilisk: string, hydra: string, hydraHead: string, siren: string, firedrake: string, griffon: string, emperor: string, blackKnight: string, demonLord: string, soldier: string, newbie: string, saint: string, berserker: string, merchant: string, elf: string, cavalry: string, paladin: string, warder: string, foreman: string, prophet: string, martialArtist: string, invader: string, catapult: string, goblin: string, ogre: string, skeleton: string, wolf: string, boar: string, uribo: string, slime: string, slimeChild: string, mushroom: string, sword: string, shield: string, hammer: string, gold: string, fire: string, hit: string, cardFrontSword: string, cardFrontShield: string, cardFrontHammer: string, cardFrontGold: string, cardFrontJoker: string, cardBack: string}>}
 */
export const SPRITE_IDS = Object.freeze({
  backgroundAft: 'backgroundAft',
  backgroundEvg: 'backgroundEvg',
  backgroundNgt: 'backgroundNgt',
  castle: 'castle',
  giant: 'giant',
  golem: 'golem',
  necromancer: 'necromancer',
  undead: 'undead',
  dragon: 'dragon',
  basilisk: 'basilisk',
  hydra: 'hydra',
  hydraHead: 'hydraHead',
  siren: 'siren',
  firedrake: 'firedrake',
  griffon: 'griffon',
  emperor: 'emperor',
  blackKnight: 'blackKnight',
  demonLord: 'demonLord',
  soldier: 'soldier',
  newbie: 'newbie',
  saint: 'saint',
  berserker: 'berserker',
  merchant: 'merchant',
  elf: 'elf',
  cavalry: 'cavalry',
  paladin: 'paladin',
  warder: 'warder',
  foreman: 'foreman',
  prophet: 'prophet',
  martialArtist: 'martialArtist',
  invader: 'invader',
  catapult: 'catapult',
  goblin: 'goblin',
  ogre: 'ogre',
  skeleton: 'skeleton',
  wolf: 'wolf',
  boar: 'boar',
  uribo: 'uribo',
  slime: 'slime',
  slimeChild: 'slimeChild',
  mushroom: 'mushroom',
  sword: 'sword',
  shield: 'shield',
  hammer: 'hammer',
  gold: 'gold',
  fire: 'fire',
  hit: 'hit',
  cardFrontSword: 'cardFrontSword',
  cardFrontShield: 'cardFrontShield',
  cardFrontHammer: 'cardFrontHammer',
  cardFrontGold: 'cardFrontGold',
  cardFrontJoker: 'cardFrontJoker',
  cardBack: 'cardBack',
});

/**
 * 絵の範囲（基準点 (0, 0) から見た範囲。単位 px、y は下向き）。描く位置・大きさにはスプライトの bounds を読まない。焼き付ける範囲（troopFigureBakeBounds）にだけ読む。
 * @typedef {object} SpriteEntry
 * @property {{draw: function(CanvasRenderingContext2D): void, bounds?: {minX: number, minY: number, maxX: number, maxY: number}}} sprite import したスプライト
 * @property {string} [unitSize] ユニットの絵のときだけ持つ大きさの種類（UNIT_SIZE_TABLE の鍵。`small`・`medium`・`large`・`castle`）。持つ行が「ユニットの絵」（識別子で分岐しない）
 * @property {number} minX x の最小
 * @property {number} maxX x の最大
 * @property {number} minY y の最小
 * @property {number} maxY y の最大（足元）
 */

/**
 * ユニットの絵の大きさの種類ごとの決まり（エディタの px）。
 * @typedef {object} UnitSizeSpec
 * @property {number} canvasW キャンバスの幅
 * @property {number} canvasH キャンバスの高さ
 * @property {number} footPad 基準点 (0, 0)（足元）の下の余白
 */

/**
 * カードのスプライトを OZ Vector Editor で描くときの約束の範囲（倍率の元）。
 * 原点 (0, 0) がカードの中心で、カードの外形を幅100×高さ140（x -50〜50、y -70〜70）の実寸で描く。
 * ゲームはこの範囲をカードの矩形に縦横別々の倍率で合わせ、範囲の外にはみ出した部分も同じ倍率で描く。
 * スプライトの bounds は読まない。
 * @type {Readonly<{minX: number, maxX: number, minY: number, maxY: number}>}
 */
const CARD_ART_RANGE = Object.freeze({ minX: -50, maxX: 50, minY: -70, maxY: 70 });

/**
 * 識別子 → 絵と絵の範囲の凍結した表。
 * 兵（soldier）・ゴブリン（goblin）・オーガ（ogre）・骸骨（skeleton）・亡者（undead）の範囲（x ±99・y ±98）はスプライトの bounds（x ±106・y ±105。太さ 16 の線を含む）と違う。
 * 表は兵の描く大きさ（drawSpriteCentered の size）の基準で、bounds に合わせると約 7% 小さく描かれるため、見た目を変えないよう今の値を残す。
 * 描く位置・大きさには bounds を使わない。焼き付ける範囲を求めるときだけ、表の範囲と bounds を合わせて使う（troopFigureBakeBounds）。
 * スプライトを描き直して差し替えるときに、表を新しい bounds に合わせ直し、`js/looks/battleStageLooks.js` の `troops.size` も一緒に見直す。
 * 侵略軍の兵（invader）の範囲も兵と同じ値で、bounds と違う。
 * @type {Readonly<Record<string, Readonly<SpriteEntry>>>}
 */
const SPRITE_TABLE = Object.freeze({
  [SPRITE_IDS.backgroundAft]: Object.freeze({ sprite: backgroundAft, minX: -360, maxX: 360, minY: -260, maxY: 100 }),
  [SPRITE_IDS.backgroundEvg]: Object.freeze({ sprite: backgroundEvg, minX: -360, maxX: 360, minY: -260, maxY: 100 }),
  [SPRITE_IDS.backgroundNgt]: Object.freeze({ sprite: backgroundNgt, minX: -360, maxX: 360, minY: -260, maxY: 100 }),
  [SPRITE_IDS.castle]: Object.freeze({ sprite: unitCastle, unitSize: 'castle', minX: -72, maxX: 73, minY: -192, maxY: 110 }),
  [SPRITE_IDS.giant]: Object.freeze({ sprite: unitGiant, unitSize: 'large', minX: -113, maxX: 160, minY: -153, maxY: 243 }),
  [SPRITE_IDS.golem]: Object.freeze({ sprite: unitGolem, unitSize: 'large', minX: -113, maxX: 160, minY: -153, maxY: 243 }),
  [SPRITE_IDS.necromancer]: Object.freeze({ sprite: unitNecromancer, unitSize: 'large', minX: -113, maxX: 160, minY: -153, maxY: 243 }),
  [SPRITE_IDS.undead]: Object.freeze({ sprite: unitUndead, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.dragon]: Object.freeze({ sprite: unitDragon, unitSize: 'large', minX: -150, maxX: 168, minY: -196, maxY: 200 }),
  [SPRITE_IDS.basilisk]: Object.freeze({ sprite: unitBasilisk, unitSize: 'large', minX: -150, maxX: 168, minY: -196, maxY: 200 }),
  [SPRITE_IDS.hydra]: Object.freeze({ sprite: unitHydra, unitSize: 'large', minX: -150, maxX: 168, minY: -196, maxY: 200 }),
  [SPRITE_IDS.hydraHead]: Object.freeze({ sprite: unitHydraHead, unitSize: 'medium', minX: -36, maxX: 36, minY: -102, maxY: 2 }),
  [SPRITE_IDS.siren]: Object.freeze({ sprite: unitSiren, unitSize: 'large', minX: -150, maxX: 168, minY: -196, maxY: 200 }),
  [SPRITE_IDS.firedrake]: Object.freeze({ sprite: unitFiredrake, unitSize: 'large', minX: -150, maxX: 168, minY: -196, maxY: 200 }),
  [SPRITE_IDS.griffon]: Object.freeze({ sprite: unitGriffon, unitSize: 'large', minX: -150, maxX: 168, minY: -196, maxY: 200 }),
  [SPRITE_IDS.emperor]: Object.freeze({ sprite: unitEmperor, unitSize: 'large', minX: -113, maxX: 160, minY: -153, maxY: 243 }),
  [SPRITE_IDS.blackKnight]: Object.freeze({ sprite: unitBlackKnight, unitSize: 'large', minX: -113, maxX: 160, minY: -153, maxY: 243 }),
  [SPRITE_IDS.demonLord]: Object.freeze({ sprite: unitDemonLord, unitSize: 'large', minX: -150, maxX: 168, minY: -196, maxY: 200 }),
  [SPRITE_IDS.soldier]: Object.freeze({ sprite: unitSoldier, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.newbie]: Object.freeze({ sprite: unitHeroNewbie, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.saint]: Object.freeze({ sprite: unitHeroSaint, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.berserker]: Object.freeze({ sprite: unitHeroBerserker, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.merchant]: Object.freeze({ sprite: unitHeroMerchant, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.elf]: Object.freeze({ sprite: unitHeroElf, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.cavalry]: Object.freeze({ sprite: unitHeroCavalry, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.paladin]: Object.freeze({ sprite: unitHeroPaladin, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.warder]: Object.freeze({ sprite: unitHeroWarder, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.foreman]: Object.freeze({ sprite: unitHeroForeman, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.prophet]: Object.freeze({ sprite: unitHeroProphet, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.martialArtist]: Object.freeze({ sprite: unitHeroMartialArtist, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.invader]: Object.freeze({ sprite: unitInvader, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.catapult]: Object.freeze({ sprite: unitCatapult, unitSize: 'medium', minX: -78, maxX: 70, minY: -74, maxY: 68 }),
  [SPRITE_IDS.goblin]: Object.freeze({ sprite: unitGoblin, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.skeleton]: Object.freeze({ sprite: unitSkeleton, unitSize: 'small', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.ogre]: Object.freeze({ sprite: unitOgre, unitSize: 'medium', minX: -99, maxX: 99, minY: -98, maxY: 98 }),
  [SPRITE_IDS.wolf]: Object.freeze({ sprite: unitWolf, unitSize: 'small', minX: -155, maxX: 150, minY: -105, maxY: 108 }),
  [SPRITE_IDS.boar]: Object.freeze({ sprite: unitBoar, unitSize: 'medium', minX: -172, maxX: 168, minY: -122, maxY: 128 }),
  [SPRITE_IDS.uribo]: Object.freeze({ sprite: unitUribo, unitSize: 'small', minX: -172, maxX: 168, minY: -122, maxY: 128 }),
  [SPRITE_IDS.slime]: Object.freeze({ sprite: unitSlime, unitSize: 'large', minX: -156, maxX: 145, minY: -120, maxY: 120 }),
  [SPRITE_IDS.slimeChild]: Object.freeze({ sprite: unitSlimeChild, unitSize: 'small', minX: -156, maxX: 145, minY: -120, maxY: 120 }),
  [SPRITE_IDS.mushroom]: Object.freeze({ sprite: unitMushroom, unitSize: 'large', minX: -156, maxX: 145, minY: -120, maxY: 120 }),
  [SPRITE_IDS.sword]: Object.freeze({ sprite: suitSword, minX: -39.5, maxX: 40.5, minY: -100.5, maxY: 99.5 }),
  [SPRITE_IDS.shield]: Object.freeze({ sprite: suitShield, minX: -80.5, maxX: 80.5, minY: -100.5, maxY: 100.5 }),
  [SPRITE_IDS.hammer]: Object.freeze({ sprite: suitHammer, minX: -60.5, maxX: 60.5, minY: -90.5, maxY: 90.5 }),
  [SPRITE_IDS.gold]: Object.freeze({ sprite: suitGold, minX: -70.5, maxX: 70.5, minY: -89.5, maxY: 85.5 }),
  [SPRITE_IDS.fire]: Object.freeze({ sprite: effectFire, minX: -84, maxX: 85, minY: -99, maxY: 92 }),
  [SPRITE_IDS.hit]: Object.freeze({ sprite: effectHit, minX: -99, maxX: 99, minY: -99, maxY: 99 }),
  [SPRITE_IDS.cardFrontSword]: Object.freeze({ sprite: cardFrontSword, ...CARD_ART_RANGE }),
  [SPRITE_IDS.cardFrontShield]: Object.freeze({ sprite: cardFrontShield, ...CARD_ART_RANGE }),
  [SPRITE_IDS.cardFrontHammer]: Object.freeze({ sprite: cardFrontHammer, ...CARD_ART_RANGE }),
  [SPRITE_IDS.cardFrontGold]: Object.freeze({ sprite: cardFrontGold, ...CARD_ART_RANGE }),
  [SPRITE_IDS.cardFrontJoker]: Object.freeze({ sprite: cardFrontJoker, ...CARD_ART_RANGE }),
  [SPRITE_IDS.cardBack]: Object.freeze({ sprite: cardBack, ...CARD_ART_RANGE }),
});

/**
 * ロゴのスプライトの識別子（SPRITE_IDS とは別。呼ぶ側はこの定数でロゴを指す）。
 * `ready` は準備終了、`battle` は BATTLE!、`phase` は TURN、`stage` は STAGE のロゴ。
 * @type {Readonly<{ready: string, battle: string, phase: string, stage: string}>}
 */
export const LOGO_IDS = Object.freeze({
  ready: 'ready',
  battle: 'battle',
  phase: 'phase',
  stage: 'stage',
});

/**
 * ロゴの識別子 → スプライトの凍結した表。
 * エディタで描くときの約束: 原点 (0, 0) を絵の中心にして描き、ゲームは px をそのまま（倍率 1）描く。bounds は読まない。
 * 大きさの目安（板を含む）は、準備終了・BATTLE! が幅 640 以内・高さ 120 以内、TURN・STAGE が幅 480 以内・高さ 80 以内。
 * @type {Readonly<Record<string, {draw: function(CanvasRenderingContext2D): void}>>}
 */
const LOGO_TABLE = Object.freeze({
  [LOGO_IDS.ready]: logoReady,
  [LOGO_IDS.battle]: logoBattle,
  [LOGO_IDS.phase]: logoTurn,
  [LOGO_IDS.stage]: logoStage,
});

/**
 * 数字 0〜9 のスプライト（添字が数字）。
 * エディタで数字を描くときの約束: 原点 (0, 0) が枠の中心で、幅56×高さ76（x -28〜28、y -38〜38）の枠の中に描く。
 * 並べる間隔は枠の幅（DIGIT_CELL.w）。bounds は読まない。
 * @type {ReadonlyArray<{draw: function(CanvasRenderingContext2D): void}>}
 */
const DIGIT_SPRITES = Object.freeze([digit0, digit1, digit2, digit3, digit4, digit5, digit6, digit7, digit8, digit9]);

/**
 * 数字を描くときの約束の枠（エディタで数字を描く大きさ。並べる間隔は w）。export しない。
 * @type {Readonly<{w: number, h: number}>}
 */
const DIGIT_CELL = Object.freeze({ w: 56, h: 76 });

/**
 * 予告の絵の識別子（SPRITE_IDS・LOGO_IDS とは別。呼ぶ側はこの定数で予告の絵を指す）。
 * `attack` は攻撃、`defend` は防御、`windup` は振りかぶり、`claw` は爪、`inhale` は吸い込む、`breath` はブレスの絵。手で書いた仮のスプライト（`source` を持ち、OZ Vector Editor の「開く」で開ける）。
 * @type {Readonly<{attack: string, defend: string, windup: string, claw: string, inhale: string, breath: string}>}
 */
export const INTENT_IDS = Object.freeze({
  attack: 'attack',
  defend: 'defend',
  windup: 'windup',
  claw: 'claw',
  inhale: 'inhale',
  breath: 'breath',
});

/**
 * 予告の絵の識別子 → スプライトの凍結した表（範囲の数値は持たない）。
 * @type {Readonly<Record<string, {draw: function(CanvasRenderingContext2D): void}>>}
 */
const INTENT_TABLE = Object.freeze({
  [INTENT_IDS.attack]: intentAttack,
  [INTENT_IDS.defend]: intentDefend,
  [INTENT_IDS.windup]: intentWindup,
  [INTENT_IDS.claw]: intentClaw,
  [INTENT_IDS.inhale]: intentInhale,
  [INTENT_IDS.breath]: intentBreath,
});

/**
 * 予告の絵を描くときの約束の枠（エディタで予告の絵を描く大きさ）。
 * 原点 (0, 0) が枠の中心で、幅40×高さ40（x -20〜20、y -20〜20）の枠の中に描く。
 * ゲームはエディタの px をそのまま（倍率 1）描く。bounds は読まない。layout.js が札の大きさを求めるのに使う。
 * 味方の兵の剣・盾の絵と見分けやすい色と形にする。
 * @type {Readonly<{w: number, h: number}>}
 */
export const INTENT_CELL = Object.freeze({ w: 40, h: 40 });

/**
 * ユニットの絵の倍率（画面の px ＝ エディタの px × この値）。大きさの種類によらず同じ。
 * 一時的な大きさの変化（HP で縮む・呼吸・駆け寄り・へこみなど）はこの倍率の上にかける。
 * @type {number}
 */
export const UNIT_SCALE = 0.5;

/**
 * ユニットの絵の大きさの種類（`small`・`medium`・`large`・`castle`）→ キャンバスの大きさと基準点の下の余白（エディタの px）の凍結した表。
 * 基準点 (0, 0)（足元）はキャンバスの横の中央に置き、下に footPad の余白を持つ（キャンバスは x −canvasW/2〜canvasW/2・y −(canvasH − footPad)〜footPad）。
 * コードでは、`bounds` のない（手で書いたつなぎの）スプライトの、枠に収める範囲と焼き付ける範囲の代わりにだけ使う。値は後で変えられる。
 * @type {Readonly<Record<string, Readonly<UnitSizeSpec>>>}
 */
export const UNIT_SIZE_TABLE = Object.freeze({
  small: Object.freeze({ canvasW: 100, canvasH: 100, footPad: 10 }),
  medium: Object.freeze({ canvasW: 300, canvasH: 300, footPad: 20 }),
  large: Object.freeze({ canvasW: 600, canvasH: 600, footPad: 30 }),
  castle: Object.freeze({ canvasW: 400, canvasH: 700, footPad: 30 }),
});

/**
 * 絵の識別子 → 倍率の例外の凍結した表。今は空。
 * 例外は「種類の倍率（UNIT_SCALE）と違う大きさで描く絵」だけを書く。HP で縮む・呼吸などの一時的な大きさの変化は例外ではない（描く側がかける）。
 * @type {Readonly<Record<string, number>>}
 */
export const UNIT_SCALE_EXCEPTIONS = Object.freeze({});

/**
 * 陣営（描くときの向きを決める）。`own` は自軍の側（絵をそのまま描く）、`enemy` は敵の側（足元の縦の線を軸に左右反転して描く）。
 * @type {Readonly<{own: string, enemy: string}>}
 */
export const SIDES = Object.freeze({ own: 'own', enemy: 'enemy' });

/**
 * 陣営 → 向きの符号（自軍 1・敵 −1）を求める。陣営から符号を求めるのはここだけ。
 * 左右反転して描くのは `drawUnit`・`drawUnitFit`・`troopView.js` の `drawTroop` の3か所だけで、`headView.js` などほかの描く所は陣営を渡すだけにする（`drawTroop` は陣営から `unitFacing` で向きを引き、足元へ移して傾き・伸び縮みをかけた後に反転する）。
 * @param {string} side SIDES の値
 * @returns {number} 自軍 1・敵 −1
 * @throws {Error} 陣営が SIDES の値でないとき
 */
export function facingSign(side) {
  if (side === SIDES.own) return 1;
  if (side === SIDES.enemy) return -1;
  throw new Error(`spriteView: 未知の陣営です: ${side}`);
}

/**
 * 識別子から絵と絵の範囲を引く。未知の識別子は Error。
 * @param {string} id SPRITE_IDS の値
 * @returns {Readonly<SpriteEntry>} 絵と絵の範囲
 * @throws {Error} 未知の識別子のとき
 */
function lookupSprite(id) {
  if (!Object.prototype.hasOwnProperty.call(SPRITE_TABLE, id)) {
    throw new Error(`spriteView: 未知のスプライトの識別子です: ${id}`);
  }
  return SPRITE_TABLE[id];
}

/**
 * 絵の高さを height にしたときの、絵の範囲の矩形を求める（縦横比は絵の範囲から）。
 * 横は絵の範囲の中央を centerX に、下端を footY にそろえる。
 * @param {string} id SPRITE_IDS の値
 * @param {number} centerX 絵の中心の x
 * @param {number} footY 絵の下端（足元）の y
 * @param {number} height 絵の高さ
 * @returns {Rect} 絵の範囲の矩形
 */
export function spriteFitRect(id, centerX, footY, height) {
  const e = lookupSprite(id);
  const w = height * (e.maxX - e.minX) / (e.maxY - e.minY);
  return { x: centerX - w / 2, y: footY - height, w, h: height };
}

/**
 * drawSpriteFit が rect に絵を描くときの倍率（絵の範囲の幅・高さに対する rect の幅・高さの比の小さい方）を求める。
 * @param {string} id SPRITE_IDS の値
 * @param {Rect} rect 絵を収める矩形
 * @returns {number} 倍率
 */
export function spriteFitScale(id, rect) {
  const e = lookupSprite(id);
  return Math.min(rect.w / (e.maxX - e.minX), rect.h / (e.maxY - e.minY));
}

/**
 * 絵の範囲を倍率 scale で拡縮した矩形を求める。横は絵の範囲の中央を centerX に、下端を footY にそろえる。
 * @param {string} id SPRITE_IDS の値
 * @param {number} centerX 絵の中心の x
 * @param {number} footY 絵の下端の y
 * @param {number} scale 倍率
 * @returns {Rect} 絵の範囲の矩形
 */
export function spriteScaledRect(id, centerX, footY, scale) {
  const e = lookupSprite(id);
  const w = (e.maxX - e.minX) * scale;
  const h = (e.maxY - e.minY) * scale;
  return { x: centerX - w / 2, y: footY - h, w, h };
}

/**
 * 縦横比を保ったまま絵の範囲が rect に収まる最大の倍率で、横は中央・縦は下端をそろえて描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} id SPRITE_IDS の値
 * @param {Rect} rect 絵を収める矩形
 * @returns {void}
 */
export function drawSpriteFit(ctx, id, rect) {
  const e = lookupSprite(id);
  const bw = e.maxX - e.minX;
  const bh = e.maxY - e.minY;
  const s = Math.min(rect.w / bw, rect.h / bh);
  const left = rect.x + (rect.w - bw * s) / 2;
  ctx.save();
  ctx.translate(left - e.minX * s, rect.y + rect.h - e.maxY * s);
  ctx.scale(s, s);
  e.sprite.draw(ctx);
  ctx.restore();
}

/**
 * 絵の範囲の長い方の辺が size になる倍率で、絵の範囲の中心を (cx, cy) にそろえて描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} id SPRITE_IDS の値
 * @param {number} cx 絵の中心の x
 * @param {number} cy 絵の中心の y
 * @param {number} size 絵の範囲の長い方の辺の長さ
 * @returns {void}
 */
export function drawSpriteCentered(ctx, id, cx, cy, size) {
  const e = lookupSprite(id);
  const bw = e.maxX - e.minX;
  const bh = e.maxY - e.minY;
  const s = size / Math.max(bw, bh);
  ctx.save();
  ctx.translate(cx - ((e.minX + e.maxX) / 2) * s, cy - ((e.minY + e.maxY) / 2) * s);
  ctx.scale(s, s);
  e.sprite.draw(ctx);
  ctx.restore();
}

/**
 * 絵の範囲を矩形 (x, y, w, h) にぴったり合わせて描く（横の倍率 w/範囲の幅、縦の倍率 h/範囲の高さ。別々）。
 * 範囲の外にはみ出した部分も同じ変換のまま描かれる。カード1枚ごとにオブジェクトを作らないよう、矩形は位置で受ける。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} id SPRITE_IDS の値
 * @param {number} x 矩形の左端
 * @param {number} y 矩形の上端
 * @param {number} w 矩形の幅
 * @param {number} h 矩形の高さ
 * @returns {void}
 */
export function drawSpriteStretched(ctx, id, x, y, w, h) {
  const e = lookupSprite(id);
  const sx = w / (e.maxX - e.minX);
  const sy = h / (e.maxY - e.minY);
  ctx.save();
  ctx.translate(x - e.minX * sx, y - e.minY * sy);
  ctx.scale(sx, sy);
  e.sprite.draw(ctx);
  ctx.restore();
}

/**
 * ユニットの絵かどうか（`unitSize` を持つか）を返す。識別子で分岐せず、表の列で決める。未知の識別子は Error。
 * @param {string} id SPRITE_IDS の値
 * @returns {boolean} ユニットの絵なら true
 * @throws {Error} 未知の識別子のとき
 */
export function isUnitSprite(id) {
  return lookupSprite(id).unitSize !== undefined;
}

/**
 * ユニットの絵の行を引く（`unitSize` を持つ行）。ユニットの絵でなければ Error。
 * @param {string} id SPRITE_IDS の値
 * @returns {Readonly<SpriteEntry>} 表の項目
 * @throws {Error} 未知の識別子、またはユニットの絵でないとき
 */
function lookupUnit(id) {
  const e = lookupSprite(id);
  if (e.unitSize === undefined || !Object.prototype.hasOwnProperty.call(UNIT_SIZE_TABLE, e.unitSize)) {
    throw new Error(`spriteView: ユニットの絵ではありません: ${id}`);
  }
  return e;
}

/**
 * ユニットの絵を描く倍率（画面の px ＝ エディタの px × 倍率）を返す。例外の表にあればその値、なければ UNIT_SCALE。
 * @param {string} id SPRITE_IDS の値（ユニットの絵）
 * @returns {number} 倍率
 * @throws {Error} 未知の識別子、またはユニットの絵でないとき
 */
export function unitScaleOf(id) {
  lookupUnit(id);
  return Object.prototype.hasOwnProperty.call(UNIT_SCALE_EXCEPTIONS, id) ? UNIT_SCALE_EXCEPTIONS[id] : UNIT_SCALE;
}

/**
 * ユニットの絵を陣営の側で描くときの横の向きの符号を返す。ユニットの絵を敵の側で描くときだけ −1、それ以外（自軍の側・ユニットの絵でない）は 1。
 * 陣営の確かめ（facingSign）は絵の種類によらず行う。
 * @param {string} id SPRITE_IDS の値
 * @param {string} side SIDES の値
 * @returns {number} 1 または −1
 * @throws {Error} 未知の識別子、または陣営が SIDES の値でないとき
 */
export function unitFacing(id, side) {
  const sign = facingSign(side);
  return isUnitSprite(id) ? sign : 1;
}

/**
 * 右向きの絵の上の点の横のずれを、陣営の向きで画面の x にする。右向きの絵の上の点を画面の位置にする式はここだけ（baseX + 向きの符号 × dx）。
 * dx は足元の縦の線から前（右向きの絵の右）へ測ったずれ。自軍は右へ、敵の側は左へ置かれる。
 * @param {number} baseX 足元の x
 * @param {string} side SIDES の値
 * @param {number} dx 右向きの絵の座標での横のずれ（前が正）
 * @returns {number} 画面の x
 * @throws {Error} 陣営が SIDES の値でないとき
 */
export function sidePointX(baseX, side, dx) {
  return baseX + facingSign(side) * dx;
}

/**
 * ユニットの絵の範囲（足元が原点のエディタの座標）を返す。スプライトの bounds が4つの有限の数を持てばそれ、なければ種類のキャンバスの範囲。
 * @param {Readonly<SpriteEntry>} e ユニットの絵の項目（unitSize を持つ）
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}} 範囲
 */
function unitRange(e) {
  const b = e.sprite.bounds;
  const ok = b !== null && typeof b === 'object'
    && Number.isFinite(b.minX) && Number.isFinite(b.minY)
    && Number.isFinite(b.maxX) && Number.isFinite(b.maxY);
  if (ok) return { minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY };
  const u = UNIT_SIZE_TABLE[e.unitSize];
  return { minX: -u.canvasW / 2, minY: -(u.canvasH - u.footPad), maxX: u.canvasW / 2, maxY: u.footPad };
}

/**
 * ユニットの絵を、基準点（足元）を (footX, footY) に置き、決まりの倍率で描く（戦闘の段で描く入口）。
 * 敵の側なら足元の縦の線を軸に左右反転する。表の範囲・bounds は大きさに使わない。
 * 左右反転して描くのは `drawUnit`・`drawUnitFit`・`troopView.js` の `drawTroop` の3か所だけで、`headView.js` などほかの描く所は陣営を渡すだけにする（`drawTroop` は陣営から `unitFacing` で向きを引き、足元へ移して傾き・伸び縮みをかけた後に反転する）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} id SPRITE_IDS の値（ユニットの絵）
 * @param {number} footX 足元の x
 * @param {number} footY 足元の y
 * @param {string} side SIDES の値
 * @returns {void}
 * @throws {Error} 未知の識別子・ユニットの絵でない・陣営が SIDES の値でないとき
 */
export function drawUnit(ctx, id, footX, footY, side) {
  const e = lookupUnit(id);
  const sign = facingSign(side);
  const s = unitScaleOf(id);
  ctx.save();
  ctx.translate(footX, footY);
  ctx.scale(sign * s, s);
  e.sprite.draw(ctx);
  ctx.restore();
}

/**
 * ユニットの絵（実際の範囲）を rect に縦横比を保って収め、横は中央・縦は下端そろえにしたときの、足元の位置と倍率を求める。
 * 自軍は絵の左端、敵の側は絵の右端（反転後の左端）を収める位置の左端に合わせる。drawUnitFit と、首の肖像の重ね合わせが使う。
 * @param {string} id SPRITE_IDS の値（ユニットの絵）
 * @param {Rect} rect 絵を収める矩形
 * @param {string} side SIDES の値
 * @returns {{footX: number, footY: number, scale: number}} 足元の画面の位置と、エディタの px に対する倍率
 * @throws {Error} 未知の識別子・ユニットの絵でない・陣営が SIDES の値でないとき
 */
export function unitFitPlacement(id, rect, side) {
  const e = lookupUnit(id);
  const sign = facingSign(side);
  const r = unitRange(e);
  const bw = r.maxX - r.minX;
  const bh = r.maxY - r.minY;
  const scale = Math.min(rect.w / bw, rect.h / bh);
  const left = rect.x + (rect.w - bw * scale) / 2;
  const footX = sign === 1 ? left - r.minX * scale : left + r.maxX * scale;
  const footY = rect.y + rect.h - r.maxY * scale;
  return { footX, footY, scale };
}

/**
 * ユニットの絵を、絵の実際の範囲（bounds。なければ種類のキャンバスの範囲）で rect に収めて描く（戦闘の段以外の枠に収める入口）。
 * 縦横比を保ち、横は中央・縦は下端そろえ。敵の側なら足元の縦の線を軸に左右反転する。
 * 左右反転して描くのは `drawUnit`・`drawUnitFit`・`troopView.js` の `drawTroop` の3か所だけで、ほかの描く所は陣営を渡すだけにする（`drawTroop` は陣営から `unitFacing` で向きを引き、足元へ移して傾き・伸び縮みをかけた後に反転する）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} id SPRITE_IDS の値（ユニットの絵）
 * @param {Rect} rect 絵を収める矩形
 * @param {string} side SIDES の値
 * @returns {void}
 * @throws {Error} 未知の識別子・ユニットの絵でない・陣営が SIDES の値でないとき
 */
export function drawUnitFit(ctx, id, rect, side) {
  const e = lookupUnit(id);
  const sign = facingSign(side);
  const p = unitFitPlacement(id, rect, side);
  ctx.save();
  ctx.translate(p.footX, p.footY);
  ctx.scale(sign * p.scale, p.scale);
  e.sprite.draw(ctx);
  ctx.restore();
}

/**
 * ユニットの絵の実際の範囲を高さ height にしたときの矩形を求める（幅は範囲の縦横比。横は centerX が中央、下端が bottomY）。
 * @param {string} id SPRITE_IDS の値（ユニットの絵）
 * @param {number} centerX 矩形の中央の x
 * @param {number} bottomY 矩形の下端の y
 * @param {number} height 矩形の高さ
 * @returns {Rect} 矩形
 * @throws {Error} 未知の識別子、またはユニットの絵でないとき
 */
export function unitFitRect(id, centerX, bottomY, height) {
  const r = unitRange(lookupUnit(id));
  const w = height * (r.maxX - r.minX) / (r.maxY - r.minY);
  return { x: centerX - w / 2, y: bottomY - height, w, h: height };
}

/**
 * ロゴを、原点を中心 (cx, cy) に置き、倍率 scale をかけて描く。scale が 0 以下なら何もしない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} id LOGO_IDS の値
 * @param {number} cx 絵の中心の x
 * @param {number} cy 絵の中心の y
 * @param {number} scale 倍率（1 で等倍）
 * @returns {void}
 * @throws {Error} 未知の識別子のとき
 */
export function drawLogo(ctx, id, cx, cy, scale) {
  if (!Object.prototype.hasOwnProperty.call(LOGO_TABLE, id)) {
    throw new Error(`spriteView: 未知のロゴの識別子です: ${id}`);
  }
  if (scale <= 0) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  LOGO_TABLE[id].draw(ctx);
  ctx.restore();
}

/**
 * 予告の絵を、原点を中心 (cx, cy) に置き、倍率 1 で描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} id INTENT_IDS の値
 * @param {number} cx 絵の中心の x
 * @param {number} cy 絵の中心の y
 * @returns {void}
 * @throws {Error} 未知の識別子のとき
 */
export function drawIntentIcon(ctx, id, cx, cy) {
  if (!Object.prototype.hasOwnProperty.call(INTENT_TABLE, id)) {
    throw new Error(`spriteView: 未知の予告の絵の識別子です: ${id}`);
  }
  ctx.save();
  ctx.translate(cx, cy);
  INTENT_TABLE[id].draw(ctx);
  ctx.restore();
}

/**
 * 数字を、各桁を枠の幅の間隔で左から並べ、全体の中心の x を cx、各桁の中心の y を cy にそろえて描く。
 * value が 0 以上の整数でないとき、または scale が 0 以下のときは何もしない（エラーにしない）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} value 描く数（0 以上の整数）
 * @param {number} cx 並べた全体の中心の x
 * @param {number} cy 各桁の中心の y
 * @param {number} scale 倍率（1 で等倍）
 * @returns {void}
 */
export function drawDigits(ctx, value, cx, cy, scale) {
  if (!Number.isInteger(value) || value < 0 || scale <= 0) return;
  const text = String(value);
  const pitch = DIGIT_CELL.w * scale;
  const left = cx - (pitch * text.length) / 2;
  for (let i = 0; i < text.length; i++) {
    ctx.save();
    ctx.translate(left + (i + 0.5) * pitch, cy);
    ctx.scale(scale, scale);
    DIGIT_SPRITES[text.charCodeAt(i) - 48].draw(ctx);
    ctx.restore();
  }
}

/**
 * 右向きの兵1体（体の絵＋持ち物の絵）を組み立て、足元を (x, footY) にそろえて描く。tilt が 0 でなければ足元を軸に傾ける。
 * 体がユニットの絵（isUnitSprite）なら、足元を原点に決まりの倍率（unitScaleOf）で描き、size は使わない。ユニットの絵でない体（シールド・炎）は size に合わせて描く。持ち物は体の直径の割合（itemSize など）で描く。
 * 陣営の反転はしない（`troopView.js` の `drawTroop` が足元で反転してから、x・footY を 0 にして呼ぶ）。
 * 兵1体ごとにオブジェクトを作らないよう、引数は位置で受ける。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} bodyId 体の絵の識別子（SPRITE_IDS の値）
 * @param {string|null} itemId 持ち物の絵の識別子（null なら描かない）
 * @param {number} x 足元の x
 * @param {number} footY 足元の y
 * @param {number} size 体の直径（長い方の辺）
 * @param {number} tilt 傾き（rad。足元を軸）
 * @param {number} itemSize 持ち物の大きさ（長い方の辺）
 * @param {number} itemDX 持ち物の中心の x のずれ（体の中心から。前＝右が正）
 * @param {number} itemDY 持ち物の中心の y のずれ（体の中心から。下が正）
 * @param {number} scaleX 横の伸び縮み（1 で元の大きさ。足元が軸）
 * @param {number} scaleY 縦の伸び縮み（1 で元の大きさ。足元が軸）
 * @returns {void}
 */
export function drawTroopFigure(ctx, bodyId, itemId, x, footY, size, tilt, itemSize, itemDX, itemDY, scaleX, scaleY) {
  ctx.save();
  ctx.translate(x, footY);
  if (tilt !== 0) ctx.rotate(tilt);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
  if (isUnitSprite(bodyId)) {
    drawUnit(ctx, bodyId, 0, 0, SIDES.own);
  } else {
    drawSpriteCentered(ctx, bodyId, 0, -size / 2, size);
  }
  if (itemId !== null) {
    drawSpriteCentered(ctx, itemId, itemDX, -size / 2 + itemDY, itemSize);
  }
  ctx.restore();
}

/**
 * 焼き付ける範囲の四方に足す余白（論理 px）。尖った角の線が bounds から少しはみ出す分を収める。
 * @type {number}
 */
const BAKE_EDGE_PAD = 1;

/**
 * 表の範囲とスプライトの bounds を合わせた「焼き付けの元の範囲」を返す。
 * bounds が minX・minY・maxX・maxY の有限の数を持たなければ表の範囲だけを返す。
 * @param {Readonly<SpriteEntry>} e 表の項目
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}} 元の範囲（スプライトの座標）
 */
function bakeSourceRange(e) {
  const b = e.sprite.bounds;
  const ok = b !== null && typeof b === 'object'
    && Number.isFinite(b.minX) && Number.isFinite(b.minY)
    && Number.isFinite(b.maxX) && Number.isFinite(b.maxY);
  if (!ok) return { minX: e.minX, minY: e.minY, maxX: e.maxX, maxY: e.maxY };
  return {
    minX: Math.min(e.minX, b.minX),
    minY: Math.min(e.minY, b.minY),
    maxX: Math.max(e.maxX, b.maxX),
    maxY: Math.max(e.maxY, b.maxY),
  };
}

/**
 * 1つの絵を drawSpriteCentered(ctx, id, cx, cy, size) で描いたときの、焼き付けの元の範囲を移した矩形を求める。
 * 倍率・中心は表の範囲から求める（drawSpriteCentered と同じ変換）。
 * @param {string} id SPRITE_IDS の値
 * @param {number} cx 絵の中心の x
 * @param {number} cy 絵の中心の y
 * @param {number} size 表の範囲の長い方の辺の長さ
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}} 描く座標での範囲
 */
function bakePartRange(id, cx, cy, size) {
  const e = lookupSprite(id);
  const s = size / Math.max(e.maxX - e.minX, e.maxY - e.minY);
  const ox = cx - ((e.minX + e.maxX) / 2) * s;
  const oy = cy - ((e.minY + e.maxY) / 2) * s;
  const r = bakeSourceRange(e);
  return { minX: ox + r.minX * s, minY: oy + r.minY * s, maxX: ox + r.maxX * s, maxY: oy + r.maxY * s };
}

/**
 * 兵1体（体＋持ち物）を drawTroopFigure(ctx, bodyId, itemId, 0, 0, size, 0, itemSize, itemDX, itemDY, 1, 1) で描いたときの、
 * 焼き付ける範囲（線の太さを含む。足元が原点の論理 px）を求める。四方に BAKE_EDGE_PAD の余白を足す。
 * 体がユニットの絵なら、体の範囲は「ユニットの絵の範囲（bounds。なければ種類のキャンバスの範囲）× unitScaleOf」（足元が原点）。
 * ユニットの絵でない体と持ち物は、描く位置・大きさは表の範囲のまま、スプライトの bounds は焼き付ける範囲にだけ使う。
 * @param {string} bodyId 体の絵の識別子（SPRITE_IDS の値）
 * @param {string|null} itemId 持ち物の絵の識別子（null なら体だけ）
 * @param {number} size 体の直径（長い方の辺）
 * @param {number} itemSize 持ち物の大きさ（長い方の辺）
 * @param {number} itemDX 持ち物の中心の x のずれ
 * @param {number} itemDY 持ち物の中心の y のずれ（下が正）
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}} 焼き付ける範囲
 */
export function troopFigureBakeBounds(bodyId, itemId, size, itemSize, itemDX, itemDY) {
  let r;
  if (isUnitSprite(bodyId)) {
    const u = unitRange(lookupUnit(bodyId));
    const s = unitScaleOf(bodyId);
    r = { minX: u.minX * s, minY: u.minY * s, maxX: u.maxX * s, maxY: u.maxY * s };
  } else {
    r = bakePartRange(bodyId, 0, -size / 2, size);
  }
  if (itemId !== null) {
    const t = bakePartRange(itemId, itemDX, -size / 2 + itemDY, itemSize);
    r.minX = Math.min(r.minX, t.minX);
    r.minY = Math.min(r.minY, t.minY);
    r.maxX = Math.max(r.maxX, t.maxX);
    r.maxY = Math.max(r.maxY, t.maxY);
  }
  return {
    minX: r.minX - BAKE_EDGE_PAD,
    minY: r.minY - BAKE_EDGE_PAD,
    maxX: r.maxX + BAKE_EDGE_PAD,
    maxY: r.maxY + BAKE_EDGE_PAD,
  };
}
