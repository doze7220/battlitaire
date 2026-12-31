/**
 * 責務: スプライトJSの import と識別子の表（ユニットでない絵は絵の範囲つき）、ユニットの絵の決まり（倍率・基準点・向き）と陣営の向き（反転の符号・絵の上の点の左右の入れ替え）、ロゴ・数字・予告の絵の表を持ち、draw(ctx) を呼ぶ。
 * ユニットの絵は決まりの倍率・原点で描き、敵の側は左右反転する。兵1体の焼き付ける範囲も求める。
 * assets/sprites/ を import するのはこのモジュールだけ。状態は変えず、ルール層・anim は import しない。
 */
/**
 * 足すときに書き足す所（スプライト）:
 * - ユニットの絵（兵・英雄・敵・子・亡者・部品・攻城兵器・城）: `assets/sprites/` に置き（ファイル名は下の「ファイル名」の項の付け方）、`js/view/spriteView.js` で import し、`SPRITE_IDS` と `SPRITE_TABLE` に `sprite` と `unit: true` だけの1行（範囲の値は書かない）。
 * - ユニットでない絵（背景・スートの絵・炎・ヒットマーク・怒りマーク・カードの枠・裏）: 同じく置いて import し、`SPRITE_IDS` と `SPRITE_TABLE` に範囲（minX〜maxY）つきの1行。範囲は `drawSpriteFit`・`drawSpriteCentered`・`drawSpriteStretched`・`spriteFitScale` が使う（ユニットの絵を渡すと Error）。
 * - 戦闘の段の背景の絵を足す・差し替えるときは、上の1行に加えて `js/looks/battleStageLooks.js` の `backdrops` に識別子をキーにした1行（どの ACT で使うかは、ACT の表 `js/master/acts.js` の `backdrop_id` からその識別子を指して決める）。背景の絵はどれも同じ範囲（今は x −360〜360・y −240〜120。原点の高さが戦闘の段の基準の線）で描き、`SPRITE_TABLE` の範囲も同じ値にする（城の位置の倍率を背景に共通の範囲から求めるため）。`js/view/actBackdrop.js` の `backdropFitScale` が比べるのは、`SPRITE_TABLE` に手で書いた範囲（から求める倍率）だけで、背景の間で違うと起動の後に Error になる。絵のファイルの実際の範囲（`bounds`）は見ないので、違う範囲で描いた絵に差し替えても止まらず、絵がはみ出したり隙間が空いたりする。
 * - ユニットの絵の決まり: 絵は右向きに描く（絵の右側が前）。向きは描くときの陣営（`SIDES`）で決まり、自軍の側はそのまま、敵の側は描く関数が原点の縦の線を軸に左右反転する。反転するのは `drawUnit`・`drawUnitFit`・`troopView.js` の `drawTroop` の3か所だけで、`headView.js` などほかの描く所は陣営を渡すだけにする。
 * - 倍率: 倍率 `UNIT_SCALE`（画面の px ＝ エディタの px × 0.5）はどの絵も同じ。基準点（エディタの座標の原点 (0, 0)）は絵の種類で2つに分かれる。
 *   - 足元が原点の絵（自軍の兵・英雄・群れの兵・子・亡者・攻城兵器・罠）: 原点はキャラの左右の中心で地面に接する点（足元）で、ゲームはこの点をフィールドの立ち位置に合わせて置く。
 *   - 基準の線が原点の絵（城・絵の敵・ヒュドラの首）: 原点は戦闘の段の基準の線（`js/view/layout.js` の `createBattleLayout` の `lineY`。線の決まりはそこに書く）の上の置き場所に置く（城は `BattleLayout.castlePlace`、絵の敵は `EnemyFigure.origin`。首の絵は体と同じ点）。体の枠の下端は原点ではなく、線から `bottomDy` 下にある。背景の絵も原点が基準の線の高さに来る範囲（x −360〜360・y −240〜120）で描く。
 * - 戦闘の段の大きさには表の範囲・`bounds` を使わず決まりの倍率で描く。城・絵の敵を置く高さも `bounds` から求めず、基準の線と見え方の `bottomDy` で決める。枠に収める所（`drawUnitFit`・`unitFitRect`）は絵の実際の範囲（`bounds`。なければ Error）で収める。
 * - 絵の上の点（絵の敵の前の縁・口・シールドの並べ先、攻城兵器の当たる位置など）は右向きの絵の座標で持つ（持つ所は `js/looks/enemyLooks.js` の型）。画面の位置にするときは `sidePointX` で陣営の向きに入れ替える。
 * - ファイル名: 戦闘の背景は `background_act<番号>.js`（ACT ごとに1枚）、ユニットの絵は `unit_<名前>.js`（城は `unit_castle.js`、金貨が換わった罠は `unit_trap.js`）、英雄は `unit_hero_<名前>.js`、自軍の兵は `unit_soldier.js`・種類ごとの絵は `unit_soldier_<種類>.js`・自動兵士は `unit_soldier_<種類>_auto.js`・精鋭は `unit_soldier_<種類>_elite.js`、放った後に行き先・元のゲージが替わった剣の兵（狼の姿）は `unit_soldier_wolf.js`・その精鋭は `unit_soldier_wolf_elite.js`、金貨が換わった弓兵は `unit_soldier_archer.js`（小さいゴーレムの `unit_soldier_golem.js` は今は使う所がない）、敵の群れの兵の種類ごとの絵は `unit_<敵>_<種類>.js`、首を持つ敵（ヒュドラ）の首の絵は `unit_<敵>_head<首の番号>.js`（首ごとに1枚。体と同じ原点で、その首の場所に描く）。種類の名前は剣 `sword`・盾 `shield`・修理 `hammer`。（`_doc/SPRITE_RULES.md` に発注者向けのメモもある。）
 * - スプライトは、向きを変えるために回さず、陣営の向きで描く（兵の揺れ（`drawTroopFigure` の `tilt`）と、絵の敵のための動き・待機の伸び縮み・スライムの体の大きさ（HP の割合）とへこみ（`enemyView.js` の `applyFootPose`）で、少し傾け・縮めるのはよい。体の倍率の軸は絵の原点（`figureScale.js` が決める）、ための傾き・待機の伸び縮み・へこみの軸は縮んだ足元）。
 * - 群れの敵は兵1体の絵を群れで並べて描く。
 * - 描き直して差し替えるときの値の合わせ方は、`SPRITE_TABLE` のコメントを参照。
 * - カードの表の枠・裏、ロゴ・数字、予告の絵を描くときの約束は、`CARD_ART_RANGE`・`LOGO_TABLE`・`DIGIT_SPRITES`・`DIGIT_CELL`・`INTENT_CELL` のコメントを参照。
 */

import backgroundAct1 from 'assets/sprites/background_act1.js';
import backgroundAct2 from 'assets/sprites/background_act2.js';
import backgroundAct3 from 'assets/sprites/background_act3.js';
import backgroundAct4 from 'assets/sprites/background_act4.js';
import backgroundAct5 from 'assets/sprites/background_act5.js';
import backgroundAct6 from 'assets/sprites/background_act6.js';
import unitCastle from 'assets/sprites/unit_castle.js';
import unitGiant from 'assets/sprites/unit_giant.js';
import unitGolem from 'assets/sprites/unit_golem.js';
import unitNecromancer from 'assets/sprites/unit_necromancer.js';
import unitUndead from 'assets/sprites/unit_undead.js';
import unitDragon from 'assets/sprites/unit_dragon.js';
import unitGoblinKing from 'assets/sprites/unit_goblin_king.js';
import unitElderLich from 'assets/sprites/unit_elder_lich.js';
import unitBasilisk from 'assets/sprites/unit_basilisk.js';
import unitHydra from 'assets/sprites/unit_hydra.js';
import unitHydraHead1 from 'assets/sprites/unit_hydra_head1.js';
import unitHydraHead2 from 'assets/sprites/unit_hydra_head2.js';
import unitHydraHead3 from 'assets/sprites/unit_hydra_head3.js';
import unitHydraHead4 from 'assets/sprites/unit_hydra_head4.js';
import unitSiren from 'assets/sprites/unit_siren.js';
import unitSalamander from 'assets/sprites/unit_salamander.js';
import unitGriffon from 'assets/sprites/unit_griffon.js';
import unitEmperor from 'assets/sprites/unit_emperor.js';
import unitBlackKnight from 'assets/sprites/unit_black_knight.js';
import unitDemonLord from 'assets/sprites/unit_demon_lord.js';
import unitDarkDragon from 'assets/sprites/unit_dark_dragon.js';
import unitSoldier from 'assets/sprites/unit_soldier.js';
import unitSoldierSword from 'assets/sprites/unit_soldier_sword.js';
import unitSoldierShield from 'assets/sprites/unit_soldier_shield.js';
import unitSoldierHammer from 'assets/sprites/unit_soldier_hammer.js';
import unitSoldierSwordAuto from 'assets/sprites/unit_soldier_sword_auto.js';
import unitSoldierShieldAuto from 'assets/sprites/unit_soldier_shield_auto.js';
import unitSoldierHammerAuto from 'assets/sprites/unit_soldier_hammer_auto.js';
import unitSoldierSwordElite from 'assets/sprites/unit_soldier_sword_elite.js';
import unitSoldierShieldElite from 'assets/sprites/unit_soldier_shield_elite.js';
import unitSoldierHammerElite from 'assets/sprites/unit_soldier_hammer_elite.js';
import unitSoldierGolem from 'assets/sprites/unit_soldier_golem.js';
import unitSoldierWolf from 'assets/sprites/unit_soldier_wolf.js';
import unitSoldierWolfElite from 'assets/sprites/unit_soldier_wolf_elite.js';
import unitSoldierArcher from 'assets/sprites/unit_soldier_archer.js';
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
import unitHeroGeneral from 'assets/sprites/unit_hero_general.js';
import unitHeroEnchanter from 'assets/sprites/unit_hero_enchanter.js';
import unitHeroAssassin from 'assets/sprites/unit_hero_assassin.js';
import unitHeroAvenger from 'assets/sprites/unit_hero_avenger.js';
import unitHeroAlchemist from 'assets/sprites/unit_hero_alchemist.js';
import unitHeroBeastTamer from 'assets/sprites/unit_hero_beast_tamer.js';
import unitHeroDwarf from 'assets/sprites/unit_hero_dwarf.js';
import unitHeroMercenary from 'assets/sprites/unit_hero_mercenary.js';
import unitHeroHunter from 'assets/sprites/unit_hero_hunter.js';
import unitHeroTrapper from 'assets/sprites/unit_hero_trapper.js';
import unitHeroBrave from 'assets/sprites/unit_hero_brave.js';
import unitTrap from 'assets/sprites/unit_trap.js';
import unitImperial from 'assets/sprites/unit_imperial.js';
import unitImperialSword from 'assets/sprites/unit_imperial_sword.js';
import unitImperialShield from 'assets/sprites/unit_imperial_shield.js';
import unitDemon from 'assets/sprites/unit_demon.js';
import unitDemonSword from 'assets/sprites/unit_demon_sword.js';
import unitDemonShield from 'assets/sprites/unit_demon_shield.js';
import unitThief from 'assets/sprites/unit_thief.js';
import unitThiefSword from 'assets/sprites/unit_thief_sword.js';
import unitThiefShield from 'assets/sprites/unit_thief_shield.js';
import unitCatapult from 'assets/sprites/unit_catapult.js';
import unitGoblin from 'assets/sprites/unit_goblin.js';
import unitGoblinSword from 'assets/sprites/unit_goblin_sword.js';
import unitGoblinDigger from 'assets/sprites/unit_goblin_digger.js';
import unitGoblinHole from 'assets/sprites/unit_goblin_hole.js';
import unitGoblinShield from 'assets/sprites/unit_goblin_shield.js';
import unitWolf from 'assets/sprites/unit_wolf.js';
import unitWolfSword from 'assets/sprites/unit_wolf_sword.js';
import unitWolfShield from 'assets/sprites/unit_wolf_shield.js';
import unitBoar from 'assets/sprites/unit_boar.js';
import unitUribo from 'assets/sprites/unit_uribo.js';
import unitUriboSword from 'assets/sprites/unit_uribo_sword.js';
import unitUriboShield from 'assets/sprites/unit_uribo_shield.js';
import unitSkeleton from 'assets/sprites/unit_skeleton.js';
import unitSkeletonSword from 'assets/sprites/unit_skeleton_sword.js';
import unitSkeletonShield from 'assets/sprites/unit_skeleton_shield.js';
import unitOgre from 'assets/sprites/unit_ogre.js';
import unitOgreSword from 'assets/sprites/unit_ogre_sword.js';
import unitOgreShield from 'assets/sprites/unit_ogre_shield.js';
import unitSlime from 'assets/sprites/unit_slime.js';
import unitSlimeChild from 'assets/sprites/unit_slime_child.js';
import unitMushroom from 'assets/sprites/unit_mushroom.js';
import suitSword from 'assets/sprites/suit_sword.js';
import suitShield from 'assets/sprites/suit_shield.js';
import suitHammer from 'assets/sprites/suit_hammer.js';
import suitGold from 'assets/sprites/suit_gold.js';
import effectFire from 'assets/sprites/effect_fire.js';
import effectHit from 'assets/sprites/effect_hit.js';
import effectAnger from 'assets/sprites/effect_anger.js';
import effectRage from 'assets/sprites/effect_rage.js';
import effectAilmentGuard from 'assets/sprites/effect_ailment_guard.js';
import cardFrontSword from 'assets/sprites/card_front_sword.js';
import cardFrontShield from 'assets/sprites/card_front_shield.js';
import cardFrontHammer from 'assets/sprites/card_front_hammer.js';
import cardFrontGold from 'assets/sprites/card_front_gold.js';
import cardFrontJoker from 'assets/sprites/card_front_joker.js';
import cardBack from 'assets/sprites/card_back.js';
import mapPaper from 'assets/sprites/map_paper.js';
import mapFort from 'assets/sprites/map_fort.js';
import mapSmoke from 'assets/sprites/map_smoke.js';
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
 * `backgroundAct1`〜`backgroundAct6` は ACT ごとの戦闘の段の背景（ACT の順に1枚ずつ）、`sword`・`shield`・`hammer`・`gold` はスートの絵（カードの真ん中・ゲージ・人数の表示・予告の札）、`fire` はブレスの炎・燃える札の炎、`hit` はヒットマーク、`anger` は猪の親子の怒りの局面の怒りマーク（金色）、`rage` は激昂の怒りマーク（暗い赤）、`ailmentGuard` は状態異常防御がまだ使える間の盤面の印（星と丸。白の仮の絵）。
 * `soldier` は自軍の兵の体。種類ごとの絵は `soldierSword`・`soldierShield`・`soldierHammer`、自動兵士の絵は `soldierSwordAuto`・`soldierShieldAuto`・`soldierHammerAuto`、精鋭の絵は `soldierSwordElite`・`soldierShieldElite`・`soldierHammerElite`、放った後に行き先・元のゲージが替わった剣の兵の絵は `soldierWolf`・その精鋭は `soldierWolfElite`、金貨が換わった弓兵の絵は `soldierArcher`（ゴーレムの兵の `soldierGolem` は今は使う所がない）。群れの敵の兵の攻撃・守りの絵は `<敵>Sword`・`<敵>Shield`。`newbie`・`saint`・`berserker`・`merchant`・`elf`・`cavalry`・`paladin`・`warder`・`foreman`・`prophet`・`martialArtist`・`general`・`enchanter`・`assassin`・`avenger`・`alchemist`・`beastTamer`・`dwarf`・`mercenary`・`hunter`・`trapper`・`brave`（勇者と真の勇者の姿の体。手で書いた仮の絵）などの英雄の体は、`js/view/heroStyle.js` の英雄の見た目の表から引かれる。`trap` は金貨が換わった罠の絵（手で書いた仮の絵）。`goblinDigger` は穴掘りの体（剣のゴブリンの写しの仮の絵）、`goblinHole` は穴掘りの足元の穴（手で書いた仮の絵で `source` を持たず、エディタは `elements` から開く）。
 * `cardFront*` はスートごとのカードの表の枠（4つ）、`cardFrontJoker` はジョーカーの札の表の枠、`cardBack` はカードの裏。カードの表の枠・裏は手で書いた仮のスプライト（`source` を持ち、OZ Vector Editor の「開く」で開ける）。
 * @type {Readonly<{backgroundAct1: string, backgroundAct2: string, backgroundAct3: string, backgroundAct4: string, backgroundAct5: string, backgroundAct6: string, castle: string, giant: string, golem: string, necromancer: string, undead: string, dragon: string, goblinKing: string, elderLich: string, basilisk: string, hydra: string, hydraHead1: string, hydraHead2: string, hydraHead3: string, hydraHead4: string, siren: string, salamander: string, griffon: string, emperor: string, blackKnight: string, demonLord: string, darkDragon: string, soldier: string, soldierSword: string, soldierShield: string, soldierHammer: string, soldierSwordAuto: string, soldierShieldAuto: string, soldierHammerAuto: string, soldierSwordElite: string, soldierShieldElite: string, soldierHammerElite: string, soldierGolem: string, soldierWolf: string, soldierWolfElite: string, soldierArcher: string, newbie: string, saint: string, berserker: string, merchant: string, elf: string, cavalry: string, paladin: string, warder: string, foreman: string, prophet: string, martialArtist: string, general: string, enchanter: string, assassin: string, avenger: string, alchemist: string, beastTamer: string, dwarf: string, mercenary: string, hunter: string, trapper: string, brave: string, trap: string, imperial: string, imperialSword: string, imperialShield: string, demon: string, demonSword: string, demonShield: string, thief: string, thiefSword: string, thiefShield: string, catapult: string, goblin: string, goblinSword: string, goblinShield: string, goblinDigger: string, goblinHole: string, ogre: string, ogreSword: string, ogreShield: string, skeleton: string, skeletonSword: string, skeletonShield: string, wolf: string, wolfSword: string, wolfShield: string, boar: string, uribo: string, uriboSword: string, uriboShield: string, slime: string, slimeChild: string, mushroom: string, sword: string, shield: string, hammer: string, gold: string, fire: string, hit: string, anger: string, rage: string, ailmentGuard: string, cardFrontSword: string, cardFrontShield: string, cardFrontHammer: string, cardFrontGold: string, cardFrontJoker: string, cardBack: string, mapPaper: string, mapFort: string, mapSmoke: string}>}
 */
export const SPRITE_IDS = Object.freeze({
  backgroundAct1: 'backgroundAct1',
  backgroundAct2: 'backgroundAct2',
  backgroundAct3: 'backgroundAct3',
  backgroundAct4: 'backgroundAct4',
  backgroundAct5: 'backgroundAct5',
  backgroundAct6: 'backgroundAct6',
  castle: 'castle',
  giant: 'giant',
  golem: 'golem',
  necromancer: 'necromancer',
  undead: 'undead',
  dragon: 'dragon',
  goblinKing: 'goblinKing',
  elderLich: 'elderLich',
  basilisk: 'basilisk',
  hydra: 'hydra',
  hydraHead1: 'hydraHead1',
  hydraHead2: 'hydraHead2',
  hydraHead3: 'hydraHead3',
  hydraHead4: 'hydraHead4',
  siren: 'siren',
  salamander: 'salamander',
  griffon: 'griffon',
  emperor: 'emperor',
  blackKnight: 'blackKnight',
  demonLord: 'demonLord',
  darkDragon: 'darkDragon',
  soldier: 'soldier',
  soldierSword: 'soldierSword',
  soldierShield: 'soldierShield',
  soldierHammer: 'soldierHammer',
  soldierSwordAuto: 'soldierSwordAuto',
  soldierShieldAuto: 'soldierShieldAuto',
  soldierHammerAuto: 'soldierHammerAuto',
  soldierSwordElite: 'soldierSwordElite',
  soldierShieldElite: 'soldierShieldElite',
  soldierHammerElite: 'soldierHammerElite',
  soldierGolem: 'soldierGolem',
  soldierWolf: 'soldierWolf',
  soldierWolfElite: 'soldierWolfElite',
  soldierArcher: 'soldierArcher',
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
  general: 'general',
  enchanter: 'enchanter',
  assassin: 'assassin',
  avenger: 'avenger',
  alchemist: 'alchemist',
  beastTamer: 'beastTamer',
  dwarf: 'dwarf',
  mercenary: 'mercenary',
  hunter: 'hunter',
  trapper: 'trapper',
  brave: 'brave',
  trap: 'trap',
  imperial: 'imperial',
  imperialSword: 'imperialSword',
  imperialShield: 'imperialShield',
  demon: 'demon',
  demonSword: 'demonSword',
  demonShield: 'demonShield',
  thief: 'thief',
  thiefSword: 'thiefSword',
  thiefShield: 'thiefShield',
  catapult: 'catapult',
  goblin: 'goblin',
  goblinSword: 'goblinSword',
  goblinShield: 'goblinShield',
  goblinDigger: 'goblinDigger',
  goblinHole: 'goblinHole',
  ogre: 'ogre',
  ogreSword: 'ogreSword',
  ogreShield: 'ogreShield',
  skeleton: 'skeleton',
  skeletonSword: 'skeletonSword',
  skeletonShield: 'skeletonShield',
  wolf: 'wolf',
  wolfSword: 'wolfSword',
  wolfShield: 'wolfShield',
  boar: 'boar',
  uribo: 'uribo',
  uriboSword: 'uriboSword',
  uriboShield: 'uriboShield',
  slime: 'slime',
  slimeChild: 'slimeChild',
  mushroom: 'mushroom',
  sword: 'sword',
  shield: 'shield',
  hammer: 'hammer',
  gold: 'gold',
  fire: 'fire',
  hit: 'hit',
  anger: 'anger',
  rage: 'rage',
  ailmentGuard: 'ailmentGuard',
  cardFrontSword: 'cardFrontSword',
  cardFrontShield: 'cardFrontShield',
  cardFrontHammer: 'cardFrontHammer',
  cardFrontGold: 'cardFrontGold',
  cardFrontJoker: 'cardFrontJoker',
  cardBack: 'cardBack',
  mapPaper: 'mapPaper',
  mapFort: 'mapFort',
  mapSmoke: 'mapSmoke',
});

/**
 * 表の1行。ユニットの絵の行は `unit: true` だけを持ち範囲を持たない（戦闘の段では決まりの倍率で描き、描く位置・大きさに範囲を使わない。枠に収める所と焼き付ける範囲では絵の実際の範囲（bounds）を読む）。
 * ユニットでない絵の行は範囲（minX〜maxY）だけを持ち、範囲で描く関数（drawSpriteFit など）が使う。範囲で描く関数にユニットの絵を渡すと Error。
 * @typedef {object} SpriteEntry
 * @property {{draw: function(CanvasRenderingContext2D): void, bounds?: {minX: number, minY: number, maxX: number, maxY: number}}} sprite import したスプライト
 * @property {boolean} [unit] ユニットの絵のときだけ持つ印（`true`）。持つ行が「ユニットの絵」（識別子で分岐しない）
 * @property {number} [minX] ユニットでない絵のときだけ持つ x の最小（基準点 (0, 0) から見た範囲。単位 px、y は下向き）
 * @property {number} [maxX] ユニットでない絵のときだけ持つ x の最大
 * @property {number} [minY] ユニットでない絵のときだけ持つ y の最小
 * @property {number} [maxY] ユニットでない絵のときだけ持つ y の最大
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
 * 識別子 → 絵の行の凍結した表。
 * ユニットの絵の行は `sprite` と `unit: true` だけで、範囲の値を持たない。戦闘の段では決まりの倍率（UNIT_SCALE）・原点で描き、大きさに範囲を使わない。枠に収める所と焼き付ける範囲では、絵の実際の範囲（bounds。ないときは Error）を読む。
 * ユニットでない絵（背景・スートの絵・炎・ヒットマーク・盤面の印・カードの枠・裏）の行は範囲（minX〜maxY）つきで、範囲で描く関数が表の範囲を使う。スプライトの bounds は大きさに使わない（ただし兵1体の焼き付けに入るユニットでない絵（シールド・炎）は、焼き付ける範囲を求めるときだけ表の範囲と bounds を合わせて使う）。
 * スプライトを描き直して差し替えるときは、ユニットの絵なら行はそのまま（先頭の決まりの2種類（足元が原点の絵・基準の線が原点の絵）のどちらかに合わせて原点を置いて描く）、ユニットでない絵なら表の範囲を新しい絵に合わせ直す。
 * @type {Readonly<Record<string, Readonly<SpriteEntry>>>}
 */
const SPRITE_TABLE = Object.freeze({
  [SPRITE_IDS.backgroundAct1]: Object.freeze({ sprite: backgroundAct1, minX: -360, maxX: 360, minY: -240, maxY: 120 }),
  [SPRITE_IDS.backgroundAct2]: Object.freeze({ sprite: backgroundAct2, minX: -360, maxX: 360, minY: -240, maxY: 120 }),
  [SPRITE_IDS.backgroundAct3]: Object.freeze({ sprite: backgroundAct3, minX: -360, maxX: 360, minY: -240, maxY: 120 }),
  [SPRITE_IDS.backgroundAct4]: Object.freeze({ sprite: backgroundAct4, minX: -360, maxX: 360, minY: -240, maxY: 120 }),
  [SPRITE_IDS.backgroundAct5]: Object.freeze({ sprite: backgroundAct5, minX: -360, maxX: 360, minY: -240, maxY: 120 }),
  [SPRITE_IDS.backgroundAct6]: Object.freeze({ sprite: backgroundAct6, minX: -360, maxX: 360, minY: -240, maxY: 120 }),
  [SPRITE_IDS.castle]: Object.freeze({ sprite: unitCastle, unit: true }),
  [SPRITE_IDS.giant]: Object.freeze({ sprite: unitGiant, unit: true }),
  [SPRITE_IDS.golem]: Object.freeze({ sprite: unitGolem, unit: true }),
  [SPRITE_IDS.necromancer]: Object.freeze({ sprite: unitNecromancer, unit: true }),
  [SPRITE_IDS.undead]: Object.freeze({ sprite: unitUndead, unit: true }),
  [SPRITE_IDS.dragon]: Object.freeze({ sprite: unitDragon, unit: true }),
  [SPRITE_IDS.goblinKing]: Object.freeze({ sprite: unitGoblinKing, unit: true }),
  [SPRITE_IDS.elderLich]: Object.freeze({ sprite: unitElderLich, unit: true }),
  [SPRITE_IDS.basilisk]: Object.freeze({ sprite: unitBasilisk, unit: true }),
  [SPRITE_IDS.hydra]: Object.freeze({ sprite: unitHydra, unit: true }),
  [SPRITE_IDS.hydraHead1]: Object.freeze({ sprite: unitHydraHead1, unit: true }),
  [SPRITE_IDS.hydraHead2]: Object.freeze({ sprite: unitHydraHead2, unit: true }),
  [SPRITE_IDS.hydraHead3]: Object.freeze({ sprite: unitHydraHead3, unit: true }),
  [SPRITE_IDS.hydraHead4]: Object.freeze({ sprite: unitHydraHead4, unit: true }),
  [SPRITE_IDS.siren]: Object.freeze({ sprite: unitSiren, unit: true }),
  [SPRITE_IDS.salamander]: Object.freeze({ sprite: unitSalamander, unit: true }),
  [SPRITE_IDS.griffon]: Object.freeze({ sprite: unitGriffon, unit: true }),
  [SPRITE_IDS.emperor]: Object.freeze({ sprite: unitEmperor, unit: true }),
  [SPRITE_IDS.blackKnight]: Object.freeze({ sprite: unitBlackKnight, unit: true }),
  [SPRITE_IDS.demonLord]: Object.freeze({ sprite: unitDemonLord, unit: true }),
  [SPRITE_IDS.darkDragon]: Object.freeze({ sprite: unitDarkDragon, unit: true }),
  [SPRITE_IDS.soldier]: Object.freeze({ sprite: unitSoldier, unit: true }),
  [SPRITE_IDS.soldierSword]: Object.freeze({ sprite: unitSoldierSword, unit: true }),
  [SPRITE_IDS.soldierShield]: Object.freeze({ sprite: unitSoldierShield, unit: true }),
  [SPRITE_IDS.soldierHammer]: Object.freeze({ sprite: unitSoldierHammer, unit: true }),
  [SPRITE_IDS.soldierSwordAuto]: Object.freeze({ sprite: unitSoldierSwordAuto, unit: true }),
  [SPRITE_IDS.soldierShieldAuto]: Object.freeze({ sprite: unitSoldierShieldAuto, unit: true }),
  [SPRITE_IDS.soldierHammerAuto]: Object.freeze({ sprite: unitSoldierHammerAuto, unit: true }),
  [SPRITE_IDS.soldierSwordElite]: Object.freeze({ sprite: unitSoldierSwordElite, unit: true }),
  [SPRITE_IDS.soldierShieldElite]: Object.freeze({ sprite: unitSoldierShieldElite, unit: true }),
  [SPRITE_IDS.soldierHammerElite]: Object.freeze({ sprite: unitSoldierHammerElite, unit: true }),
  [SPRITE_IDS.soldierGolem]: Object.freeze({ sprite: unitSoldierGolem, unit: true }),
  [SPRITE_IDS.soldierWolf]: Object.freeze({ sprite: unitSoldierWolf, unit: true }),
  [SPRITE_IDS.soldierWolfElite]: Object.freeze({ sprite: unitSoldierWolfElite, unit: true }),
  [SPRITE_IDS.soldierArcher]: Object.freeze({ sprite: unitSoldierArcher, unit: true }),
  [SPRITE_IDS.newbie]: Object.freeze({ sprite: unitHeroNewbie, unit: true }),
  [SPRITE_IDS.saint]: Object.freeze({ sprite: unitHeroSaint, unit: true }),
  [SPRITE_IDS.berserker]: Object.freeze({ sprite: unitHeroBerserker, unit: true }),
  [SPRITE_IDS.merchant]: Object.freeze({ sprite: unitHeroMerchant, unit: true }),
  [SPRITE_IDS.elf]: Object.freeze({ sprite: unitHeroElf, unit: true }),
  [SPRITE_IDS.cavalry]: Object.freeze({ sprite: unitHeroCavalry, unit: true }),
  [SPRITE_IDS.paladin]: Object.freeze({ sprite: unitHeroPaladin, unit: true }),
  [SPRITE_IDS.warder]: Object.freeze({ sprite: unitHeroWarder, unit: true }),
  [SPRITE_IDS.foreman]: Object.freeze({ sprite: unitHeroForeman, unit: true }),
  [SPRITE_IDS.prophet]: Object.freeze({ sprite: unitHeroProphet, unit: true }),
  [SPRITE_IDS.martialArtist]: Object.freeze({ sprite: unitHeroMartialArtist, unit: true }),
  [SPRITE_IDS.general]: Object.freeze({ sprite: unitHeroGeneral, unit: true }),
  [SPRITE_IDS.enchanter]: Object.freeze({ sprite: unitHeroEnchanter, unit: true }),
  [SPRITE_IDS.assassin]: Object.freeze({ sprite: unitHeroAssassin, unit: true }),
  [SPRITE_IDS.avenger]: Object.freeze({ sprite: unitHeroAvenger, unit: true }),
  [SPRITE_IDS.alchemist]: Object.freeze({ sprite: unitHeroAlchemist, unit: true }),
  [SPRITE_IDS.beastTamer]: Object.freeze({ sprite: unitHeroBeastTamer, unit: true }),
  [SPRITE_IDS.dwarf]: Object.freeze({ sprite: unitHeroDwarf, unit: true }),
  [SPRITE_IDS.mercenary]: Object.freeze({ sprite: unitHeroMercenary, unit: true }),
  [SPRITE_IDS.hunter]: Object.freeze({ sprite: unitHeroHunter, unit: true }),
  [SPRITE_IDS.trapper]: Object.freeze({ sprite: unitHeroTrapper, unit: true }),
  [SPRITE_IDS.brave]: Object.freeze({ sprite: unitHeroBrave, unit: true }),
  [SPRITE_IDS.trap]: Object.freeze({ sprite: unitTrap, unit: true }),
  [SPRITE_IDS.imperial]: Object.freeze({ sprite: unitImperial, unit: true }),
  [SPRITE_IDS.imperialSword]: Object.freeze({ sprite: unitImperialSword, unit: true }),
  [SPRITE_IDS.imperialShield]: Object.freeze({ sprite: unitImperialShield, unit: true }),
  [SPRITE_IDS.demon]: Object.freeze({ sprite: unitDemon, unit: true }),
  [SPRITE_IDS.demonSword]: Object.freeze({ sprite: unitDemonSword, unit: true }),
  [SPRITE_IDS.demonShield]: Object.freeze({ sprite: unitDemonShield, unit: true }),
  [SPRITE_IDS.thief]: Object.freeze({ sprite: unitThief, unit: true }),
  [SPRITE_IDS.thiefSword]: Object.freeze({ sprite: unitThiefSword, unit: true }),
  [SPRITE_IDS.thiefShield]: Object.freeze({ sprite: unitThiefShield, unit: true }),
  [SPRITE_IDS.catapult]: Object.freeze({ sprite: unitCatapult, unit: true }),
  [SPRITE_IDS.goblin]: Object.freeze({ sprite: unitGoblin, unit: true }),
  [SPRITE_IDS.goblinSword]: Object.freeze({ sprite: unitGoblinSword, unit: true }),
  [SPRITE_IDS.goblinShield]: Object.freeze({ sprite: unitGoblinShield, unit: true }),
  [SPRITE_IDS.goblinDigger]: Object.freeze({ sprite: unitGoblinDigger, unit: true }),
  [SPRITE_IDS.goblinHole]: Object.freeze({ sprite: unitGoblinHole, unit: true }),
  [SPRITE_IDS.skeleton]: Object.freeze({ sprite: unitSkeleton, unit: true }),
  [SPRITE_IDS.skeletonSword]: Object.freeze({ sprite: unitSkeletonSword, unit: true }),
  [SPRITE_IDS.skeletonShield]: Object.freeze({ sprite: unitSkeletonShield, unit: true }),
  [SPRITE_IDS.ogre]: Object.freeze({ sprite: unitOgre, unit: true }),
  [SPRITE_IDS.ogreSword]: Object.freeze({ sprite: unitOgreSword, unit: true }),
  [SPRITE_IDS.ogreShield]: Object.freeze({ sprite: unitOgreShield, unit: true }),
  [SPRITE_IDS.wolf]: Object.freeze({ sprite: unitWolf, unit: true }),
  [SPRITE_IDS.wolfSword]: Object.freeze({ sprite: unitWolfSword, unit: true }),
  [SPRITE_IDS.wolfShield]: Object.freeze({ sprite: unitWolfShield, unit: true }),
  [SPRITE_IDS.boar]: Object.freeze({ sprite: unitBoar, unit: true }),
  [SPRITE_IDS.uribo]: Object.freeze({ sprite: unitUribo, unit: true }),
  [SPRITE_IDS.uriboSword]: Object.freeze({ sprite: unitUriboSword, unit: true }),
  [SPRITE_IDS.uriboShield]: Object.freeze({ sprite: unitUriboShield, unit: true }),
  [SPRITE_IDS.slime]: Object.freeze({ sprite: unitSlime, unit: true }),
  [SPRITE_IDS.slimeChild]: Object.freeze({ sprite: unitSlimeChild, unit: true }),
  [SPRITE_IDS.mushroom]: Object.freeze({ sprite: unitMushroom, unit: true }),
  [SPRITE_IDS.sword]: Object.freeze({ sprite: suitSword, minX: -39.5, maxX: 40.5, minY: -100.5, maxY: 99.5 }),
  [SPRITE_IDS.shield]: Object.freeze({ sprite: suitShield, minX: -80.5, maxX: 80.5, minY: -100.5, maxY: 100.5 }),
  [SPRITE_IDS.hammer]: Object.freeze({ sprite: suitHammer, minX: -60.5, maxX: 60.5, minY: -90.5, maxY: 90.5 }),
  [SPRITE_IDS.gold]: Object.freeze({ sprite: suitGold, minX: -70.5, maxX: 70.5, minY: -89.5, maxY: 85.5 }),
  [SPRITE_IDS.fire]: Object.freeze({ sprite: effectFire, minX: -84, maxX: 85, minY: -99, maxY: 92 }),
  [SPRITE_IDS.hit]: Object.freeze({ sprite: effectHit, minX: -99, maxX: 99, minY: -99, maxY: 99 }),
  [SPRITE_IDS.anger]: Object.freeze({ sprite: effectAnger, minX: -30, maxX: 30, minY: -30, maxY: 30 }),
  [SPRITE_IDS.rage]: Object.freeze({ sprite: effectRage, minX: -30, maxX: 30, minY: -30, maxY: 30 }),
  [SPRITE_IDS.ailmentGuard]: Object.freeze({ sprite: effectAilmentGuard, minX: -200, maxX: 200, minY: -200, maxY: 200 }),
  [SPRITE_IDS.cardFrontSword]: Object.freeze({ sprite: cardFrontSword, ...CARD_ART_RANGE }),
  [SPRITE_IDS.cardFrontShield]: Object.freeze({ sprite: cardFrontShield, ...CARD_ART_RANGE }),
  [SPRITE_IDS.cardFrontHammer]: Object.freeze({ sprite: cardFrontHammer, ...CARD_ART_RANGE }),
  [SPRITE_IDS.cardFrontGold]: Object.freeze({ sprite: cardFrontGold, ...CARD_ART_RANGE }),
  [SPRITE_IDS.cardFrontJoker]: Object.freeze({ sprite: cardFrontJoker, ...CARD_ART_RANGE }),
  [SPRITE_IDS.cardBack]: Object.freeze({ sprite: cardBack, ...CARD_ART_RANGE }),
  [SPRITE_IDS.mapPaper]: Object.freeze({ sprite: mapPaper, minX: -360, maxX: 360, minY: -640, maxY: 640 }),
  [SPRITE_IDS.mapFort]: Object.freeze({ sprite: mapFort, minX: -40, maxX: 40, minY: -92, maxY: 6 }),
  [SPRITE_IDS.mapSmoke]: Object.freeze({ sprite: mapSmoke, minX: -32, maxX: 32, minY: -28, maxY: 28 }),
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
 * エディタで描くときの約束: 原点 (0, 0) を絵の中心にして描き、ゲームは `drawLogo` が受け取る倍率をかけて描く（1 で等倍）。bounds は描く大きさには使わない（`logoWidth` が幅を測るときだけ読む）。
 * 大きさの目安（板を含む）は、準備終了・BATTLE! が幅 640 以内・高さ 120 以内、TURN・STAGE が幅 480 以内・高さ 80 以内。
 * @type {Readonly<Record<string, {draw: function(CanvasRenderingContext2D): void, bounds: {minX: number, minY: number, maxX: number, maxY: number}}>>}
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
 * 既定ではエディタの px をそのまま（倍率 1）描く（`drawIntentIcon` の size の既定、遊び方の絵 howToArt.js）。bounds は読まない。
 * 大きさを変えて描くときは `drawIntentIcon` の size を渡す（倍率は size / w）。
 * 味方の兵の剣・盾の絵と見分けやすい色と形にする。
 * @type {Readonly<{w: number, h: number}>}
 */
export const INTENT_CELL = Object.freeze({ w: 40, h: 40 });

/**
 * ユニットの絵の倍率（画面の px ＝ エディタの px × この値）。どの絵も同じ。
 * 一時的な大きさの変化（HP で縮む・呼吸・駆け寄り・へこみなど）はこの倍率の上にかける。
 * @type {number}
 */
export const UNIT_SCALE = 0.5;

/**
 * 陣営（描くときの向きを決める）。`own` は自軍の側（絵をそのまま描く）、`enemy` は敵の側（原点の縦の線を軸に左右反転して描く）。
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
 * 識別子から、範囲（minX〜maxY）を持つ絵（ユニットでない絵）の行を引く。範囲で描く関数・範囲を使う関数はここで引く。
 * ユニットの絵（範囲を持たない行）を渡すと Error（決まりの描き方を通らない描き方をデータで防ぐ）。
 * @param {string} id SPRITE_IDS の値（ユニットでない絵）
 * @returns {Readonly<SpriteEntry>} 範囲つきの表の項目
 * @throws {Error} 未知の識別子、またはユニットの絵（範囲を持たない）のとき
 */
function lookupRanged(id) {
  const e = lookupSprite(id);
  if (e.unit !== undefined || !Number.isFinite(e.minX) || !Number.isFinite(e.maxX)
    || !Number.isFinite(e.minY) || !Number.isFinite(e.maxY)) {
    throw new Error(`spriteView: ユニットの絵は範囲で描けません（drawUnit・drawUnitFit を使う）: ${id}`);
  }
  return e;
}

/**
 * drawSpriteFit が rect に絵を描くときの倍率（絵の範囲の幅・高さに対する rect の幅・高さの比の小さい方）を求める。
 * @param {string} id SPRITE_IDS の値
 * @param {Rect} rect 絵を収める矩形
 * @returns {number} 倍率
 */
export function spriteFitScale(id, rect) {
  const e = lookupRanged(id);
  return Math.min(rect.w / (e.maxX - e.minX), rect.h / (e.maxY - e.minY));
}

/**
 * 縦横比を保ったまま絵の範囲が rect に収まる最大の倍率で、横は中央・縦は下端をそろえて描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} id SPRITE_IDS の値
 * @param {Rect} rect 絵を収める矩形
 * @returns {void}
 */
export function drawSpriteFit(ctx, id, rect) {
  const e = lookupRanged(id);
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
  const e = lookupRanged(id);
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
  const e = lookupRanged(id);
  const sx = w / (e.maxX - e.minX);
  const sy = h / (e.maxY - e.minY);
  ctx.save();
  ctx.translate(x - e.minX * sx, y - e.minY * sy);
  ctx.scale(sx, sy);
  e.sprite.draw(ctx);
  ctx.restore();
}

/**
 * ユニットの絵かどうか（`unit` の印を持つか）を返す。識別子で分岐せず、表の列で決める。未知の識別子は Error。
 * @param {string} id SPRITE_IDS の値
 * @returns {boolean} ユニットの絵なら true
 * @throws {Error} 未知の識別子のとき
 */
export function isUnitSprite(id) {
  return lookupSprite(id).unit === true;
}

/**
 * ユニットの絵の行を引く（`unit` の印を持つ行）。ユニットの絵でなければ Error。
 * @param {string} id SPRITE_IDS の値
 * @returns {Readonly<SpriteEntry>} 表の項目
 * @throws {Error} 未知の識別子、またはユニットの絵でないとき
 */
function lookupUnit(id) {
  const e = lookupSprite(id);
  if (e.unit !== true) {
    throw new Error(`spriteView: ユニットの絵ではありません: ${id}`);
  }
  return e;
}

/**
 * ユニットの絵を描く倍率（画面の px ＝ エディタの px × 倍率）を返す。ユニットの絵かどうかを確かめたうえで、どの絵も UNIT_SCALE。
 * @param {string} id SPRITE_IDS の値（ユニットの絵）
 * @returns {number} 倍率
 * @throws {Error} 未知の識別子、またはユニットの絵でないとき
 */
export function unitScaleOf(id) {
  lookupUnit(id);
  return UNIT_SCALE;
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
 * dx は原点（足元・置き場所）の縦の線から前（右向きの絵の右）へ測ったずれ。自軍は右へ、敵の側は左へ置かれる。
 * @param {number} baseX 原点の x
 * @param {string} side SIDES の値
 * @param {number} dx 右向きの絵の座標での横のずれ（前が正）
 * @returns {number} 画面の x
 * @throws {Error} 陣営が SIDES の値でないとき
 */
export function sidePointX(baseX, side, dx) {
  return baseX + facingSign(side) * dx;
}

/**
 * ユニットの絵の範囲（エディタの座標。原点が基準点）を返す。スプライトの bounds が4つの有限の数を持てばそれ、なければ識別子つきの Error。
 * @param {string} id SPRITE_IDS の値（ユニットの絵。Error の識別子の表示に使う）
 * @param {Readonly<SpriteEntry>} e ユニットの絵の項目（unit: true を持つ）
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}} 範囲
 * @throws {Error} bounds が4つの有限の数を持たないとき
 */
function unitRange(id, e) {
  const b = e.sprite.bounds;
  const ok = b !== null && typeof b === 'object'
    && Number.isFinite(b.minX) && Number.isFinite(b.minY)
    && Number.isFinite(b.maxX) && Number.isFinite(b.maxY);
  if (!ok) throw new Error(`spriteView: ユニットの絵が bounds を持ちません: ${id}`);
  return { minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY };
}

/**
 * ユニットの絵の範囲（エディタの座標。原点が基準点。y は下向き）の写しを返す。呼ぶ所は `enemyFigures.js` が首の絵の上端の位置を求めるときと、`transformView.js` が影を焼き付ける範囲を求めるとき。呼ぶ側が書き換えても表には響かない。
 * @param {string} id SPRITE_IDS の値（ユニットの絵）
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}} 範囲
 * @throws {Error} 未知の識別子、ユニットの絵でない、または bounds が4つの有限の数を持たないとき
 */
export function unitBoundsOf(id) {
  return unitRange(id, lookupUnit(id));
}

/**
 * ユニットの絵を、基準点（エディタの座標の原点）を (originX, originY) に置き、決まりの倍率で描く（戦闘の段で描く入口）。
 * 原点は、足元が原点の絵（自軍の兵・英雄・群れの兵・子・亡者・攻城兵器・罠）では足元（キャラの左右の中心で地面に接する点。フィールドの立ち位置）、基準の線が原点の絵（城・絵の敵・ヒュドラの首）では基準の線の上の置き場所（城 `BattleLayout.castlePlace`・絵の敵と首 `EnemyFigure.origin`）。
 * 敵の側なら原点の縦の線を軸に左右反転する。表の範囲・bounds は大きさに使わない。
 * 左右反転して描くのは `drawUnit`・`drawUnitFit`・`troopView.js` の `drawTroop` の3か所だけで、`headView.js` などほかの描く所は陣営を渡すだけにする（`drawTroop` は陣営から `unitFacing` で向きを引き、足元へ移して傾き・伸び縮みをかけた後に反転する）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} id SPRITE_IDS の値（ユニットの絵）
 * @param {number} originX 原点の x
 * @param {number} originY 原点の y
 * @param {string} side SIDES の値
 * @returns {void}
 * @throws {Error} 未知の識別子・ユニットの絵でない・陣営が SIDES の値でないとき
 */
export function drawUnit(ctx, id, originX, originY, side) {
  const e = lookupUnit(id);
  const sign = facingSign(side);
  const s = unitScaleOf(id);
  ctx.save();
  ctx.translate(originX, originY);
  ctx.scale(sign * s, s);
  e.sprite.draw(ctx);
  ctx.restore();
}

/**
 * ユニットの絵（実際の範囲）を rect に縦横比を保って収め、横は中央・縦は下端そろえにしたときの、原点（基準点）の位置と倍率を求める。
 * 自軍は絵の左端、敵の側は絵の右端（反転後の左端）を収める位置の左端に合わせる。drawUnitFit と、首の肖像の重ね合わせが使う。
 * @param {string} id SPRITE_IDS の値（ユニットの絵）
 * @param {Rect} rect 絵を収める矩形
 * @param {string} side SIDES の値
 * @returns {{originX: number, originY: number, scale: number}} 原点の画面の位置と、エディタの px に対する倍率
 * @throws {Error} 未知の識別子・ユニットの絵でない・陣営が SIDES の値でないとき
 */
export function unitFitPlacement(id, rect, side) {
  const e = lookupUnit(id);
  const sign = facingSign(side);
  const r = unitRange(id, e);
  const bw = r.maxX - r.minX;
  const bh = r.maxY - r.minY;
  const scale = Math.min(rect.w / bw, rect.h / bh);
  const left = rect.x + (rect.w - bw * scale) / 2;
  const originX = sign === 1 ? left - r.minX * scale : left + r.maxX * scale;
  const originY = rect.y + rect.h - r.maxY * scale;
  return { originX, originY, scale };
}

/**
 * ユニットの絵を、絵の実際の範囲（bounds。なければ Error）で rect に収めて描く（戦闘の段以外の枠に収める入口）。
 * 縦横比を保ち、横は中央・縦は下端そろえ。敵の側なら原点の縦の線を軸に左右反転する。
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
  ctx.translate(p.originX, p.originY);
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
  const r = unitRange(id, lookupUnit(id));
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
 * ロゴを倍率 scale で描いたときの幅を求める（ロゴの絵の bounds の幅 × 倍率。並べる位置を求める側が使う）。
 * @param {string} id LOGO_IDS の値
 * @param {number} scale 倍率（1 で等倍）
 * @returns {number} 描く幅（px）
 * @throws {Error} 未知の識別子のとき
 */
export function logoWidth(id, scale) {
  if (!Object.prototype.hasOwnProperty.call(LOGO_TABLE, id)) {
    throw new Error(`spriteView: 未知のロゴの識別子です: ${id}`);
  }
  const b = LOGO_TABLE[id].bounds;
  return (b.maxX - b.minX) * scale;
}

/**
 * 予告の絵を、原点を中心 (cx, cy) に置き、1辺 size の枠に収まる倍率（size / INTENT_CELL.w）で描く。
 * size を省くと INTENT_CELL.w（倍率 1）で描く。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} id INTENT_IDS の値
 * @param {number} cx 絵の中心の x
 * @param {number} cy 絵の中心の y
 * @param {number} [size] 描く枠の1辺の px（省くと INTENT_CELL.w）
 * @returns {void}
 * @throws {Error} 未知の識別子のとき
 */
export function drawIntentIcon(ctx, id, cx, cy, size = INTENT_CELL.w) {
  if (!Object.prototype.hasOwnProperty.call(INTENT_TABLE, id)) {
    throw new Error(`spriteView: 未知の予告の絵の識別子です: ${id}`);
  }
  const k = size / INTENT_CELL.w;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  INTENT_TABLE[id].draw(ctx);
  ctx.restore();
}

/**
 * 数字を倍率 scale で描いたときの幅を求める（枠の幅 × 倍率 × 桁数。`drawDigits` が並べる幅と同じ。数字の絵の bounds は読まない）。
 * value が 0 以上の整数でないときは 0。
 * @param {number} value 描く数（0 以上の整数）
 * @param {number} scale 倍率（1 で等倍）
 * @returns {number} 描く幅（px）
 */
export function digitsWidth(value, scale) {
  if (!Number.isInteger(value) || value < 0) return 0;
  return DIGIT_CELL.w * scale * String(value).length;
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
 * 右向きの兵1体（体の絵）を組み立て、足元を (x, footY) にそろえて描く。tilt が 0 でなければ足元を軸に傾ける。
 * 体がユニットの絵（isUnitSprite）なら、足元を原点に決まりの倍率（unitScaleOf）で描き、size は使わない。ユニットの絵でない体（シールド・炎）は size に合わせて描く。
 * 陣営の反転はしない（`troopView.js` の `drawTroop` が足元で反転してから、x・footY を 0 にして呼ぶ）。
 * 兵1体ごとにオブジェクトを作らないよう、引数は位置で受ける。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {string} bodyId 体の絵の識別子（SPRITE_IDS の値）
 * @param {number} x 足元の x
 * @param {number} footY 足元の y
 * @param {number} size 体の直径（長い方の辺）
 * @param {number} tilt 傾き（rad。足元を軸）
 * @param {number} scaleX 横の伸び縮み（1 で元の大きさ。足元が軸）
 * @param {number} scaleY 縦の伸び縮み（1 で元の大きさ。足元が軸）
 * @returns {void}
 */
export function drawTroopFigure(ctx, bodyId, x, footY, size, tilt, scaleX, scaleY) {
  ctx.save();
  ctx.translate(x, footY);
  if (tilt !== 0) ctx.rotate(tilt);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
  if (isUnitSprite(bodyId)) {
    drawUnit(ctx, bodyId, 0, 0, SIDES.own);
  } else {
    drawSpriteCentered(ctx, bodyId, 0, -size / 2, size);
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
  const e = lookupRanged(id);
  const s = size / Math.max(e.maxX - e.minX, e.maxY - e.minY);
  const ox = cx - ((e.minX + e.maxX) / 2) * s;
  const oy = cy - ((e.minY + e.maxY) / 2) * s;
  const r = bakeSourceRange(e);
  return { minX: ox + r.minX * s, minY: oy + r.minY * s, maxX: ox + r.maxX * s, maxY: oy + r.maxY * s };
}

/**
 * 兵1体（体の絵）を drawTroopFigure(ctx, bodyId, 0, 0, size, 0, 1, 1) で描いたときの、
 * 焼き付ける範囲（線の太さを含む。足元が原点の論理 px）を求める。四方に BAKE_EDGE_PAD の余白を足す。
 * 体がユニットの絵なら、体の範囲は「ユニットの絵の範囲（bounds。なければ Error）× unitScaleOf」（足元が原点）。
 * ユニットの絵でない体（シールド・炎）は、描く位置・大きさは表の範囲のまま、スプライトの bounds は焼き付ける範囲にだけ使う。
 * @param {string} bodyId 体の絵の識別子（SPRITE_IDS の値）
 * @param {number} size 体の直径（長い方の辺）
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}} 焼き付ける範囲
 */
export function troopFigureBakeBounds(bodyId, size) {
  let r;
  if (isUnitSprite(bodyId)) {
    const u = unitRange(bodyId, lookupUnit(bodyId));
    const s = unitScaleOf(bodyId);
    r = { minX: u.minX * s, minY: u.minY * s, maxX: u.maxX * s, maxY: u.maxY * s };
  } else {
    r = bakePartRange(bodyId, 0, -size / 2, size);
  }
  return {
    minX: r.minX - BAKE_EDGE_PAD,
    minY: r.minY - BAKE_EDGE_PAD,
    maxX: r.maxX + BAKE_EDGE_PAD,
    maxY: r.maxY + BAKE_EDGE_PAD,
  };
}
