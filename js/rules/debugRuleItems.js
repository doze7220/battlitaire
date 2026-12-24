/**
 * 責務: DEBUG タブで変えられるルールの値の項目の表（RULE_ITEMS）を、`RULES` の形から城・★の抽選・激昂と敵の種類・行動の決まりの種類・分裂（子を持つ敵）・攻城兵器（兵器を持つ敵）・軍勢（軍勢を持つ敵）・盗み（盗みを持つ敵）・行動の積み上げ（数える敵）・残り火（持つ敵）・受け継ぐ強さ（持つ敵）ごとに組み立てて持つ。
 * 状態を持たない純粋な表と引く関数（ルール層）。
 */

import { RULES } from './config.js';
import { enemyTypeIds } from './enemyTypes.js';
import { hasSiege } from './enemySiege.js';
import { hasLegion } from './enemyLegion.js';
import { hasEmbers } from './enemyEmbers.js';
import { unitPointsOf } from './unitPoints.js';

/**
 * DEBUG タブで変えられるルールの値の項目。
 * 効く時期 `timing` の意味: 'nextChant'（今の準備のターンの予告・状態は変えず、次のデス詠唱の準備から効く）、'nextChantEnd'（今の間を空ける残りは変えず、次のスタン・デスから効く）、'nextRevenge'（今の残りのターンは変えず、次に復讐の剣の来るターンを決め直すときから効く）、'nextMeteor'（今の残りのターンと量は変えず、次にふだん・チャージの長さと量を決め直すときから効く）、'nextCharge'（今の溜めの残りは変えない）、'nextFortify'（今の数え下ろしは変えない）、'nextTackle'（今の並びは変えない）、'nextLanded'（今の並びは変えず、次の隙の数え直しから効く）、'nextGaze'（今の並びは変えず、次の石化の視線で引く間隔から効く）、'nextVolley'（今の並びは変えず、次の一斉攻撃で引く間隔から効く）、'nextCharm'（今の並びは変えず、次の魅了で引く間隔から効く）、'nextStage'（今の敵は変わらず、先の並び（一覧・始まりの場面のアイコン・次のステージ以降・ステージ移動の先）が変わる）、'nextSiege'（今出ている兵器は変えない）、'onAppear'（今の戦闘の並びは変えず、次にその敵が出てきた戦闘から効く。例外: 行動の決まりの最初のターンの項目（`behavior` の `first…Turn`）は、DEBUG で並びの続きの途中に「ふつう」（`multihead` は「噛みつき」、`lure` は「ふつう＋魅了（小）」も）を指定すると数え方が始め直しになり（`debugIntents.js` の `INTENT_TABLE`）、今の戦闘でも効く）。
 * @typedef {Object} RuleItem
 * @property {string} id 識別子（例 'castle.maxHp'、'goblins.attack.min'）。
 * @property {string} group 組（'castle'・'stageStars'（★の抽選）・'rage'（激昂）か敵の種類の識別子）。
 * @property {string} kind 値の種類（'castleMaxHp'|'enemyMaxHp'|'defense'|'amount'|'chance'|'percent'|'risePercent'|'rageTurn'|'rageStep'|'windupTurns'|'windupPercent'|'burn'|'chargeTurns'|'confuseTurns'|'fortifyTurns'|'fortifyCount'|'takeoffTurns'|'glintTurns'|'braceTurns'|'singTurns'|'beguileCount'|'burrowCount'|'burrowPower'|'siegeHp'|'siegePower'|'siegeTurns'|'theftDamagePer'|'theftMax'|'chantRestTurns'|'deathPercent'|'revengeLastTurn'|'meteorTurns'|'meteorPower'|'studyMax'|'emberCount'|'emberMax'|'learnedPer'。'learnedPer' は受け継ぐ強さの弾1つにつきの量（0 以上の整数）、'emberCount' は残り火の1回に付く数、'emberMax' は残り火の1か所の上限（どちらも 1 以上の整数。最小と最大の組ではなく、付く数は上限で止まる）、'studyMax' は行動の積み上げの種類ごとの上限（1 以上の整数）、'meteorTurns' はふだん・チャージの長さのターン数（1 以上の整数）、'meteorPower' はチャージ1ターンあたりのメテオの量（1 以上の整数）、'chantRestTurns' はスタン・デスの後に詠唱の準備に入らないターン数と、復讐の剣が来ないターン数（0 以上の整数）、'revengeLastTurn' は復讐の剣が必ず来るターン（1 以上の整数）、'deathPercent' はデスの倍率（ふだんの攻撃に対する 1 以上の整数の百分率）、'theftDamagePer' は次のターンの行動回数が 1 減るごとに要る城のダメージ（1 以上の整数）、'theftMax' は1ターンに減る行動回数の最大（0 以上の整数）、'beguileCount' は魅了（小）で奪う人数（1 以上の整数）、'burrowCount' は穴掘りの数（1 以上の整数）、'burrowPower' は穴掘り1体の城へのダメージ（1 以上の整数）、'siegeHp'・'siegePower' は攻城兵器の HP・威力（1 以上の整数）、'glintTurns' は目が光るまでのターン数・視線の後のふつうのターン数（1 以上の整数）、'singTurns' は最初の歌い出しのターン・魅了の後のふつうのターン数（1 以上の整数）、'braceTurns' は最初の構えのターン・一斉攻撃の後の噛みつきのターン数（1 以上の整数）、'siegeTurns' は兵器のターン数（1 以上の整数）、'takeoffTurns' は飛び立つまでのターン数（1 以上の整数）、'fortifyTurns' は防御を取る間隔のターン数（1 以上の整数）、'fortifyCount' は身をかがめるまでに防御を取る回数（1 以上の整数）、'percent' は 0〜100 の整数の百分率、'risePercent' は★の抽選の1ステージごとに上がる確率の量（0〜100 の整数の百分率）、'rageTurn' は激昂の始まる戦闘のターン（1 以上の整数）、'rageStep' は激昂の1ターンごとに上がる倍率の量（0 以上の整数の百分率）、'windupTurns' は振りかぶりの長さのターン数（1 以上の整数）、'windupPercent' は振りかぶりの長さごとの攻撃の量の割合（1 以上の整数の百分率））。
 * @property {string} name 項目の名前の識別子（DEBUG タブが文字を引く）。
 * @property {string} timing 今の敵（城・★の抽選）のときに効く時期（'now'|'nextIntent'|'nextWindup'（次の振りかぶりから）|'nextCharge'|'nextConfuse'|'nextFortify'|'nextTackle'|'nextLanded'（次の隙から）|'nextGaze'（次の石化の視線から）|'nextVolley'（次の一斉攻撃から）|'nextCharm'（次の魅了から）|'nextChant'（次のデス詠唱から）|'nextChantEnd'（次のスタン・デスから）|'nextRevenge'（次に決め直すときから）|'nextMeteor'（次に決め直すときから）|'nextBattle'|'nextStage'|'nextSiege'（次の兵器から）|'siegeGone'（兵器がなくなってから）|'onAppear'）。
 * @property {string|null} pairId 最小と最大の組の相手の id（組でなければ null）。
 * @property {'min'|'max'|null} side 組の中で自分が最小か最大か（組でなければ null）。
 * @property {(config: any) => number} get 設定から値を読む。
 * @property {(config: any, value: number) => void} set 設定の値を書く（写しにだけ使う）。
 * @property {number|null} unit 1体のポイントの刻み（HP・攻撃・防御の量の項目だけ、その敵の `unitPointsOf(spec)`。ほか（城・確率・振りかぶりの長さ・割合・溜めのターン数・燃やす札）は null）。
 * @property {number|null} act ACT の番号（画面の ACT N の N。1 から。ACT ごとの★の上がる量の項目だけ。ほかは null）。
 */

/**
 * 項目を作る（凍結して返す）。
 * @param {string} id 識別子
 * @param {string} group 組
 * @param {string} kind 値の種類
 * @param {string} name 項目の名前の識別子
 * @param {string} timing 効く時期
 * @param {string|null} pairId 組の相手の id
 * @param {'min'|'max'|null} side 組の中の側
 * @param {(config: any) => number} get 読む関数
 * @param {(config: any, value: number) => void} set 書く関数
 * @param {number|null} [unit] 1体のポイントの刻み（量の項目だけ。既定 null）
 * @param {number|null} [act] ACT の番号（ACT ごとの項目だけ。既定 null）
 * @returns {Readonly<RuleItem>} 項目
 */
function item(id, group, kind, name, timing, pairId, side, get, set, unit = null, act = null) {
  return Object.freeze({ id, group, kind, name, timing, pairId, side, get, set, unit, act });
}

/**
 * 最小と最大の組の2項目を作る。
 * @param {string} baseId 'T.xxx' の部分（'.min'・'.max' を足して id にする）
 * @param {string} group 組
 * @param {string} baseName 項目の名前の前半（'attack' なら 'attackMin'・'attackMax'）
 * @param {string} kind 値の種類
 * @param {(config: any) => { min: number, max: number }} rangeOf 設定から範囲のオブジェクトを引く
 * @param {number|null} [unit] 1体のポイントの刻み（量の幅だけ。既定 null）
 * @param {string} [timing] 効く時期（既定 'nextIntent'。混乱の間隔は 'nextConfuse'、防御を取る間隔は 'nextFortify'、防御を取る回数は 'nextTackle'、飛び立つまでのターン数は 'nextLanded'、視線の後のふつうのターン数は 'nextGaze'、一斉攻撃の後の噛みつきのターン数は 'nextVolley'、魅了の後のふつうのターン数は 'nextCharm'、振りかぶりの長さ・振りかぶりの始まりに抽選する攻撃の量の幅は 'nextWindup'、ふだん・チャージの長さは 'nextMeteor'）
 * @returns {Readonly<RuleItem>[]} [最小, 最大]
 */
function rangeItems(baseId, group, baseName, kind, rangeOf, unit = null, timing = 'nextIntent') {
  const minId = `${baseId}.min`;
  const maxId = `${baseId}.max`;
  return [
    item(minId, group, kind, `${baseName}Min`, timing, maxId, 'min',
      (c) => rangeOf(c).min, (c, v) => { rangeOf(c).min = v; }, unit),
    item(maxId, group, kind, `${baseName}Max`, timing, minId, 'max',
      (c) => rangeOf(c).max, (c, v) => { rangeOf(c).max = v; }, unit),
  ];
}

/**
 * 魅了（小）の項目（起きる確率と、奪う人数の幅）を作る。`behavior.beguile` を持つ敵（`lure`）だけ。どちらも次の予告の抽選から効く。
 * @param {string} typeId 敵の種類の識別子
 * @param {any} behavior 行動の決まりの設定
 * @returns {Readonly<RuleItem>[]} [確率, 人数 最小, 人数 最大]。`beguile` を持たなければ空
 */
function beguileItems(typeId, behavior) {
  if (!behavior.beguile) return [];
  return [
    item(`${typeId}.beguileChance`, typeId, 'chance', 'beguileChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.beguile.chance,
      (c, v) => { c.enemies[typeId].behavior.beguile.chance = v; }),
    ...rangeItems(`${typeId}.beguileCount`, typeId, 'beguileCount', 'beguileCount',
      (c) => c.enemies[typeId].behavior.beguile.count),
  ];
}

/**
 * 穴掘りの項目（穴を掘る確率・穴掘りの数の幅・1体の城へのダメージ）を作る。`behavior.burrow` を持つ敵（`reign`）だけ。確率と数の幅は次の予告の抽選から、ダメージは次の攻防から効く。
 * @param {string} typeId 敵の種類の識別子
 * @param {any} behavior 行動の決まりの設定
 * @returns {Readonly<RuleItem>[]} [確率, 数 最小, 数 最大, 1体のダメージ]。`burrow` を持たなければ空
 */
function burrowItems(typeId, behavior) {
  if (!behavior.burrow) return [];
  return [
    item(`${typeId}.burrowChance`, typeId, 'chance', 'burrowChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.burrow.chance,
      (c, v) => { c.enemies[typeId].behavior.burrow.chance = v; }),
    ...rangeItems(`${typeId}.burrowCount`, typeId, 'burrowCount', 'burrowCount',
      (c) => c.enemies[typeId].behavior.burrow.count),
    item(`${typeId}.burrowPower`, typeId, 'burrowPower', 'burrowPower', 'nextBattle', null, null,
      (c) => c.enemies[typeId].behavior.burrow.power,
      (c, v) => { c.enemies[typeId].behavior.burrow.power = v; }),
  ];
}

/**
 * 行動の決まりの種類ごとの、敵の行動の項目（最大 HP より後）の組み立ての表。
 * @type {Readonly<Object<string, (typeId: string, behavior: any, unit: number) => Readonly<RuleItem>[]>>}
 */
const BEHAVIOR_ITEMS = Object.freeze({
  steady: (typeId, behavior, unit) => rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount',
    (c) => c.enemies[typeId].behavior.attackRange, unit),
  assault: (typeId, behavior, unit) => rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount',
    (c) => c.enemies[typeId].behavior.attackRange, unit),
  // 振りかぶってから攻撃。長さの幅・長さごとの攻撃の量の割合・割合をかける前の攻撃の量の幅は、どれも振りかぶりの始まりに使うので、次の振りかぶりから効く
  cycle: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.windup`, typeId, 'windup', 'windupTurns',
      (c) => c.enemies[typeId].behavior.windupTurns, null, 'nextWindup'),
    ...Object.keys(behavior.windupPercents).map((t) =>
      item(`${typeId}.windupPercent.${t}`, typeId, 'windupPercent', `windupPercent${t}`, 'nextWindup', null, null,
        (c) => c.enemies[typeId].behavior.windupPercents[t],
        (c, v) => { c.enemies[typeId].behavior.windupPercents[t] = v; })),
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount',
      (c) => c.enemies[typeId].behavior.attackRange, unit, 'nextWindup'),
  ],
  inhale: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.claw`, typeId, 'claw', 'amount', (c) => c.enemies[typeId].behavior.claw.range, unit),
    ...rangeItems(`${typeId}.breath`, typeId, 'breath', 'amount', (c) => c.enemies[typeId].behavior.breath.range, unit),
    // 燃やす札の枚数は、幅を持つ敵だけに出す（全部燃やす `{ all: true }` には変える数がない）
    ...(behavior.breath.burn.all === true
      ? []
      : rangeItems(`${typeId}.burn`, typeId, 'burn', 'burn', (c) => c.enemies[typeId].behavior.breath.burn)),
    item(`${typeId}.inhaleChance`, typeId, 'chance', 'inhaleChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.inhaleChance,
      (c, v) => { c.enemies[typeId].behavior.inhaleChance = v; }),
  ],
  // 咆哮から始まる。ブレスは札を燃やさないので、燃やす札の項目はない
  awaken: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.claw`, typeId, 'claw', 'amount', (c) => c.enemies[typeId].behavior.claw.range, unit),
    ...rangeItems(`${typeId}.breath`, typeId, 'breath', 'amount', (c) => c.enemies[typeId].behavior.breath.range, unit),
    item(`${typeId}.inhaleChance`, typeId, 'chance', 'inhaleChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.inhaleChance,
      (c, v) => { c.enemies[typeId].behavior.inhaleChance = v; }),
  ],
  buildup: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    ...rangeItems(`${typeId}.heavy`, typeId, 'heavy', 'amount', (c) => c.enemies[typeId].behavior.heavyRange, unit),
    item(`${typeId}.chargeChance`, typeId, 'chance', 'chargeChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.chargeChance,
      (c, v) => { c.enemies[typeId].behavior.chargeChance = v; }),
    item(`${typeId}.chargeTurns`, typeId, 'chargeTurns', 'chargeTurns', 'nextCharge', null, null,
      (c) => c.enemies[typeId].behavior.chargeTurns,
      (c, v) => { c.enemies[typeId].behavior.chargeTurns = v; }),
  ],
  brood: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.attack`, typeId, 'youngAttack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    item(`${typeId}.protectChance`, typeId, 'chance', 'protectChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.protectChance,
      (c, v) => { c.enemies[typeId].behavior.protectChance = v; }),
    ...rangeItems(`${typeId}.protect`, typeId, 'protect', 'defense', (c) => c.enemies[typeId].behavior.protectRange, unit),
    ...rangeItems(`${typeId}.rush`, typeId, 'rush', 'amount', (c) => c.enemies[typeId].behavior.rushRange, unit),
    item(`${typeId}.rageChance`, typeId, 'chance', 'rageChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.rageChance,
      (c, v) => { c.enemies[typeId].behavior.rageChance = v; }),
    ...rangeItems(`${typeId}.bigRush`, typeId, 'bigRush', 'amount', (c) => c.enemies[typeId].behavior.bigRushRange, unit),
  ],
  either: (typeId, behavior, unit) => [
    item(`${typeId}.attackChance`, typeId, 'chance', 'attackChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.attackChance,
      (c, v) => { c.enemies[typeId].behavior.attackChance = v; }),
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    ...rangeItems(`${typeId}.guard`, typeId, 'defense', 'defense', (c) => c.enemies[typeId].behavior.guardRange, unit),
    item(`${typeId}.bigGuardChance`, typeId, 'chance', 'bigGuardChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.bigGuardChance,
      (c, v) => { c.enemies[typeId].behavior.bigGuardChance = v; }),
    ...rangeItems(`${typeId}.bigGuard`, typeId, 'bigGuard', 'defense', (c) => c.enemies[typeId].behavior.bigGuardRange, unit),
  ],
  // ゴブリンキング。攻撃の幅・防御の幅・攻撃 0 の確率は、どれも次の予告の抽選から効く
  reign: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    ...rangeItems(`${typeId}.guard`, typeId, 'defense', 'defense', (c) => c.enemies[typeId].behavior.guardRange, unit),
    item(`${typeId}.hunkerChance`, typeId, 'chance', 'hunkerChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.hunkerChance,
      (c, v) => { c.enemies[typeId].behavior.hunkerChance = v; }),
    ...burrowItems(typeId, behavior),
  ],
  // 混乱の周期。最初の混乱のターン（firstConfuseTurn）はスライダーに出さない（今の敵には効かず「出てきたときから」しか効かないため）
  confuse: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    item(`${typeId}.heavyChance`, typeId, 'chance', 'strongAttackChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.heavyChance,
      (c, v) => { c.enemies[typeId].behavior.heavyChance = v; }),
    ...rangeItems(`${typeId}.heavy`, typeId, 'strongAttack', 'amount', (c) => c.enemies[typeId].behavior.heavyRange, unit),
    ...rangeItems(`${typeId}.bigGuard`, typeId, 'thickGuard', 'defense', (c) => c.enemies[typeId].behavior.bigGuardRange, unit),
    ...rangeItems(`${typeId}.confuseInterval`, typeId, 'confuseInterval', 'confuseTurns',
      (c) => c.enemies[typeId].behavior.confuseInterval, null, 'nextConfuse'),
  ],
  // 防御を溜めて体当たり。最初の防御を取るのターン（firstFortifyTurn）はスライダーに出さない（今の敵には「次の体当たりの後から」しか効かないため）
  hoard: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    ...rangeItems(`${typeId}.fortify`, typeId, 'fortify', 'defense', (c) => c.enemies[typeId].behavior.fortifyRange, unit),
    ...rangeItems(`${typeId}.fortifyInterval`, typeId, 'fortifyInterval', 'fortifyTurns',
      (c) => c.enemies[typeId].behavior.fortifyInterval, null, 'nextFortify'),
    ...rangeItems(`${typeId}.fortifyCount`, typeId, 'fortifyCount', 'fortifyCount',
      (c) => c.enemies[typeId].behavior.fortifyCount, null, 'nextTackle'),
  ],
  // 飛び立ってから強襲。最初の飛び立つのターンは「出てきたときから」（DEBUG の「ふつう」の指定で数え直すときにも効く）、次の飛び立つまでは「次の隙から」
  soar: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    ...rangeItems(`${typeId}.swoop`, typeId, 'swoop', 'amount', (c) => c.enemies[typeId].behavior.swoop.range, unit),
    ...rangeItems(`${typeId}.firstTakeoff`, typeId, 'firstTakeoff', 'takeoffTurns',
      (c) => c.enemies[typeId].behavior.firstTakeoffTurn, null, 'onAppear'),
    ...rangeItems(`${typeId}.takeoffInterval`, typeId, 'takeoffInterval', 'takeoffTurns',
      (c) => c.enemies[typeId].behavior.takeoffInterval, null, 'nextLanded'),
  ],
  // 目が光ってから石化の視線。最初の目が光るのターンは「出てきたときから」（DEBUG の「ふつう」の指定で数え直すときにも効く）、視線の後のふつうのターン数は「次の石化の視線から」。
  // 石化の値（石像が続く攻防の回数・砕けるゲージ）はスライダーに出さない
  glare: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    ...rangeItems(`${typeId}.firstGlint`, typeId, 'firstGlint', 'glintTurns',
      (c) => c.enemies[typeId].behavior.firstGlintTurn, null, 'onAppear'),
    ...rangeItems(`${typeId}.glintInterval`, typeId, 'glintInterval', 'glintTurns',
      (c) => c.enemies[typeId].behavior.glintInterval, null, 'nextGaze'),
  ],
  // 噛みつき・構え・一斉攻撃・全回復の準備。最初の構えのターンは「出てきたときから」（DEBUG の「噛みつき」の指定で数え直すときにも効く）、
  // 一斉攻撃の後の噛みつきのターン数は「次の一斉攻撃から」。準備のターン数（regenTurns）はスライダーに出さない
  multihead: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.bite`, typeId, 'bite', 'amount', (c) => c.enemies[typeId].behavior.biteRange, unit),
    item(`${typeId}.volleyPercent`, typeId, 'percent', 'volleyPercent', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.volleyPercent,
      (c, v) => { c.enemies[typeId].behavior.volleyPercent = v; }),
    ...rangeItems(`${typeId}.prepGuard`, typeId, 'prepGuard', 'defense', (c) => c.enemies[typeId].behavior.prepGuardRange, unit),
    ...rangeItems(`${typeId}.firstBrace`, typeId, 'firstBrace', 'braceTurns',
      (c) => c.enemies[typeId].behavior.firstBraceTurn, null, 'onAppear'),
    ...rangeItems(`${typeId}.braceInterval`, typeId, 'braceInterval', 'braceTurns',
      (c) => c.enemies[typeId].behavior.braceInterval, null, 'nextVolley'),
  ],
  // 歌い出してから魅了。最初の歌い出しのターンは「出てきたときから」（DEBUG の「ふつう」の指定で数え直すときにも効く）、魅了の後のふつうのターン数は「次の魅了から」
  lure: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    ...rangeItems(`${typeId}.firstSing`, typeId, 'firstSing', 'singTurns',
      (c) => c.enemies[typeId].behavior.firstSingTurn, null, 'onAppear'),
    ...rangeItems(`${typeId}.singInterval`, typeId, 'singInterval', 'singTurns',
      (c) => c.enemies[typeId].behavior.singInterval, null, 'nextCharm'),
    ...beguileItems(typeId, behavior),
  ],
  // 軍勢を盾にして総攻撃。ふつうの攻撃の幅・構えの確率・攻めてくる割合の幅はどれも次の予告の抽選から効く
  muster: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    item(`${typeId}.rallyChance`, typeId, 'chance', 'rallyChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.rallyChance,
      (c, v) => { c.enemies[typeId].behavior.rallyChance = v; }),
    ...rangeItems(`${typeId}.rallyPercent`, typeId, 'rallyPercent', 'percent',
      (c) => c.enemies[typeId].behavior.rallyPercent),
  ],
  // デス詠唱。ふだんの攻撃の幅・準備に入る確率は次の予告の抽選から、休みのターン数はスタン・デスのターンに状態へ写すので次のスタン・デスから、
  // 中断の線の割合・デスの倍率は準備のターンの予告と状態に写すので次のデス詠唱から効く。防御の確率と幅は `defenseItems`（設定の `defense`）が出す
  chant: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    item(`${typeId}.chantChance`, typeId, 'chance', 'chantChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].behavior.chant.chance,
      (c, v) => { c.enemies[typeId].behavior.chant.chance = v; }),
    item(`${typeId}.chantRestTurns`, typeId, 'chantRestTurns', 'chantRestTurns', 'nextChantEnd', null, null,
      (c) => c.enemies[typeId].behavior.chant.restTurns,
      (c, v) => { c.enemies[typeId].behavior.chant.restTurns = v; }),
    item(`${typeId}.chantBreakPercent`, typeId, 'percent', 'chantBreakPercent', 'nextChant', null, null,
      (c) => c.enemies[typeId].behavior.chant.breakPercent,
      (c, v) => { c.enemies[typeId].behavior.chant.breakPercent = v; }),
    item(`${typeId}.chantDeathPercent`, typeId, 'deathPercent', 'chantDeathPercent', 'nextChant', null, null,
      (c) => c.enemies[typeId].behavior.chant.deathPercent,
      (c, v) => { c.enemies[typeId].behavior.chant.deathPercent = v; }),
  ],
  // 復讐の剣。斬るの攻撃の幅は次の予告の抽選から、復讐の剣の来るターンの4つは次に決め直すときから効く
  avenge: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    item(`${typeId}.revengeChance`, typeId, 'chance', 'revengeChance', 'nextRevenge', null, null,
      (c) => c.enemies[typeId].behavior.revenge.chance,
      (c, v) => { c.enemies[typeId].behavior.revenge.chance = v; }),
    item(`${typeId}.revengeChanceRise`, typeId, 'chance', 'revengeChanceRise', 'nextRevenge', null, null,
      (c) => c.enemies[typeId].behavior.revenge.chanceRise,
      (c, v) => { c.enemies[typeId].behavior.revenge.chanceRise = v; }),
    item(`${typeId}.revengeWaitTurns`, typeId, 'chantRestTurns', 'revengeWaitTurns', 'nextRevenge', null, null,
      (c) => c.enemies[typeId].behavior.revenge.waitTurns,
      (c, v) => { c.enemies[typeId].behavior.revenge.waitTurns = v; }),
    item(`${typeId}.revengeLastTurn`, typeId, 'revengeLastTurn', 'revengeLastTurn', 'nextRevenge', null, null,
      (c) => c.enemies[typeId].behavior.revenge.lastTurn,
      (c, v) => { c.enemies[typeId].behavior.revenge.lastTurn = v; }),
  ],
  // メテオ。ふだんの攻撃の幅は次の予告の抽選から、2つの長さと1ターンあたりの量は次に決め直すときから効く。防御の確率と幅は `defenseItems` が出す
  starfall: (typeId, behavior, unit) => [
    ...rangeItems(`${typeId}.attack`, typeId, 'attack', 'amount', (c) => c.enemies[typeId].behavior.attackRange, unit),
    ...rangeItems(`${typeId}.meteorCalmTurns`, typeId, 'meteorCalmTurns', 'meteorTurns',
      (c) => c.enemies[typeId].behavior.meteor.calmTurns, null, 'nextMeteor'),
    ...rangeItems(`${typeId}.meteorGatherTurns`, typeId, 'meteorGatherTurns', 'meteorTurns',
      (c) => c.enemies[typeId].behavior.meteor.gatherTurns, null, 'nextMeteor'),
    item(`${typeId}.meteorPerTurn`, typeId, 'meteorPower', 'meteorPerTurn', 'nextMeteor', null, null,
      (c) => c.enemies[typeId].behavior.meteor.perTurn,
      (c, v) => { c.enemies[typeId].behavior.meteor.perTurn = v; }),
  ],
});

/**
 * 敵の防御の項目（張る確率と量の幅）を作る。行動と別に防御を抽選する敵（`defense` を持つ敵）だけ。
 * @param {string} typeId 敵の種類の識別子
 * @param {any} spec 敵の設定
 * @param {number} unit 1体のポイント
 * @returns {Readonly<RuleItem>[]} [確率, 最小, 最大]。`defense` を持たない敵は空
 */
function defenseItems(typeId, spec, unit) {
  if (!spec.defense) return [];
  return [
    item(`${typeId}.defense.chance`, typeId, 'chance', 'defenseChance', 'nextIntent', null, null,
      (c) => c.enemies[typeId].defense.chance,
      (c, v) => { c.enemies[typeId].defense.chance = v; }),
    ...rangeItems(`${typeId}.defense`, typeId, 'defense', 'defense', (c) => c.enemies[typeId].defense.range, unit),
  ];
}

/**
 * 敵の攻城兵器の項目（兵器の HP・威力・最初の兵器のターン・次の兵器までのターン・出てから撃つまでのターン）を作る。攻城兵器を持つ敵（`hasSiege(spec)`）だけ。
 * @param {string} typeId 敵の種類の識別子
 * @param {any} spec 敵の設定
 * @returns {Readonly<RuleItem>[]} [HP, 威力, 最初の兵器のターン 最小・最大, 次の兵器まで 最小・最大, 撃つまで 最小・最大] の 8 本。持たない敵は空
 */
function siegeItems(typeId, spec) {
  if (!hasSiege(spec)) return [];
  return [
    item(`${typeId}.siege.hp`, typeId, 'siegeHp', 'siegeHp', 'nextSiege', null, null,
      (c) => c.enemies[typeId].siege.hp, (c, v) => { c.enemies[typeId].siege.hp = v; }),
    item(`${typeId}.siege.power`, typeId, 'siegePower', 'siegePower', 'nextSiege', null, null,
      (c) => c.enemies[typeId].siege.power, (c, v) => { c.enemies[typeId].siege.power = v; }),
    ...rangeItems(`${typeId}.siege.firstTurn`, typeId, 'siegeFirstTurn', 'siegeTurns',
      (c) => c.enemies[typeId].siege.firstTurn, null, 'onAppear'),
    ...rangeItems(`${typeId}.siege.interval`, typeId, 'siegeInterval', 'siegeTurns',
      (c) => c.enemies[typeId].siege.interval, null, 'siegeGone'),
    ...rangeItems(`${typeId}.siege.fuse`, typeId, 'siegeFuse', 'siegeTurns',
      (c) => c.enemies[typeId].siege.fuse, null, 'nextSiege'),
  ];
}

/**
 * 敵の軍勢の項目（駆けつける数の幅）を作る。軍勢を持つ敵（`hasLegion(spec)`）だけ。次のターンの始まりから効く。
 * @param {string} typeId 敵の種類の識別子
 * @param {any} spec 敵の設定
 * @returns {Readonly<RuleItem>[]} [駆けつける数 最小・最大] の 2 本。持たない敵は空
 */
function legionItems(typeId, spec) {
  if (!hasLegion(spec)) return [];
  return rangeItems(`${typeId}.legion.arrive`, typeId, 'legionArrive', 'amount',
    (c) => c.enemies[typeId].legion.arriveRange);
}

/**
 * 敵の分裂の項目（子が生まれる割合）を作る。分裂を持つ敵（`split` を持つ敵）だけ。
 * @param {string} typeId 敵の種類の識別子
 * @param {any} spec 敵の設定
 * @returns {Readonly<RuleItem>[]} [割合]（0〜100 の整数。次の攻防から効く）。`split` を持たない敵は空
 */
function splitItems(typeId, spec) {
  if (!spec.split) return [];
  return [
    item(`${typeId}.split.percent`, typeId, 'percent', 'splitPercent', 'nextBattle', null, null,
      (c) => c.enemies[typeId].split.percent,
      (c, v) => { c.enemies[typeId].split.percent = v; }),
  ];
}

/**
 * 敵の盗みの項目（減り始めるダメージ・減る数の最大）を作る。盗みを持つ敵（`spec.theft` を持つ敵）だけ。どちらも次の攻防から効く。
 * @param {string} typeId 敵の種類の識別子
 * @param {any} spec 敵の設定
 * @returns {Readonly<RuleItem>[]} [減り始めるダメージ, 減る数の最大]。`theft` を持たない敵は空
 */
function theftItems(typeId, spec) {
  if (!spec.theft) return [];
  return [
    item(`${typeId}.theft.damagePer`, typeId, 'theftDamagePer', 'theftDamagePer', 'nextBattle', null, null,
      (c) => c.enemies[typeId].theft.damagePer,
      (c, v) => { c.enemies[typeId].theft.damagePer = v; }),
    item(`${typeId}.theft.max`, typeId, 'theftMax', 'theftMax', 'nextBattle', null, null,
      (c) => c.enemies[typeId].theft.max,
      (c, v) => { c.enemies[typeId].theft.max = v; }),
  ];
}

/**
 * 敵の行動の積み上げの項目（種類ごとの上限）を作る。行動を数える敵（`spec.study` を持つ敵）だけ。次の攻防から効く。
 * @param {string} typeId 敵の種類の識別子
 * @param {any} spec 敵の設定
 * @returns {Readonly<RuleItem>[]} [上限]。`study` を持たない敵は空
 */
function studyItems(typeId, spec) {
  if (!spec.study) return [];
  return [
    item(`${typeId}.study.max`, typeId, 'studyMax', 'studyMax', 'nextBattle', null, null,
      (c) => c.enemies[typeId].study.max,
      (c, v) => { c.enemies[typeId].study.max = v; }),
  ];
}

/**
 * 敵の残り火の項目（1回に付く数・1か所の上限）を作る。残り火を持つ敵（`hasEmbers(spec)`）だけ。どちらも次の攻防から効く。
 * @param {string} typeId 敵の種類の識別子
 * @param {any} spec 敵の設定
 * @returns {Readonly<RuleItem>[]} [1回の数, 上限]。持たない敵は空
 */
function embersItems(typeId, spec) {
  if (!hasEmbers(spec)) return [];
  return [
    item(`${typeId}.embers.count`, typeId, 'emberCount', 'emberCount', 'nextBattle', null, null,
      (c) => c.enemies[typeId].embers.count,
      (c, v) => { c.enemies[typeId].embers.count = v; }),
    item(`${typeId}.embers.max`, typeId, 'emberMax', 'emberMax', 'nextBattle', null, null,
      (c) => c.enemies[typeId].embers.max,
      (c, v) => { c.enemies[typeId].embers.max = v; }),
  ];
}

/**
 * 敵の受け継ぐ強さの項目（盾・剣・修理の弾1つにつきの量）を作る。受け継ぐ強さを持つ敵（`spec.learned` を持つ敵）だけ。量は変身の時に決まるので、どれも出てきたときから効く。
 * @param {string} typeId 敵の種類の識別子
 * @param {any} spec 敵の設定
 * @returns {Readonly<RuleItem>[]} [盾, 剣, 修理]。`learned` を持たない敵は空
 */
function learnedItems(typeId, spec) {
  if (!spec.learned) return [];
  return [
    item(`${typeId}.learned.shield`, typeId, 'learnedPer', 'learnedShield', 'onAppear', null, null,
      (c) => c.enemies[typeId].learned.shield,
      (c, v) => { c.enemies[typeId].learned.shield = v; }),
    item(`${typeId}.learned.sword`, typeId, 'learnedPer', 'learnedSword', 'onAppear', null, null,
      (c) => c.enemies[typeId].learned.sword,
      (c, v) => { c.enemies[typeId].learned.sword = v; }),
    item(`${typeId}.learned.potion`, typeId, 'learnedPer', 'learnedPotion', 'onAppear', null, null,
      (c) => c.enemies[typeId].learned.potion,
      (c, v) => { c.enemies[typeId].learned.potion = v; }),
  ];
}

/**
 * ★の抽選の項目（ACT ごと・抽選の行ごとの、1ステージごとに上がる確率の量）を作る。
 * @param {any} rules ルールの調整値
 * @returns {Readonly<RuleItem>[]} ACT の表の順・抽選の行の並びごとに1つ（id `acts.{i}.star{★}.rise`・項目名 `riseStar{★}`・`act` は ACT の番号 i + 1。次のステージから効く）
 */
function stageStarItems(rules) {
  return rules.acts.flatMap((a, actIndex) => a.stars.draws.map((d, i) =>
    item(`acts.${actIndex}.star${d.star}.rise`, 'stageStars', 'risePercent', `riseStar${d.star}`, 'nextStage', null, null,
      (c) => c.acts[actIndex].stars.draws[i].risePercent,
      (c, v) => { c.acts[actIndex].stars.draws[i].risePercent = v; }, null, actIndex + 1)));
}

/**
 * 激昂の項目（始まるターンと、1ターンごとに上がる倍率の量）を作る。どちらもすぐ効く（今の予告の攻撃の量を数え直す）。
 * @returns {Readonly<RuleItem>[]} [始まるターン, 上がる量]
 */
function rageItems() {
  return [
    item('rage.fromTurn', 'rage', 'rageTurn', 'rageFromTurn', 'now', null, null,
      (c) => c.rage.fromTurn, (c, v) => { c.rage.fromTurn = v; }),
    item('rage.stepPercent', 'rage', 'rageStep', 'rageStepPercent', 'now', null, null,
      (c) => c.rage.stepPercent, (c, v) => { c.rage.stepPercent = v; }),
  ];
}

/**
 * 設定から項目の表を組み立てる（城 → ★の抽選 → 激昂 → 設定に書いた順の敵）。
 * @param {any} rules ルールの調整値
 * @returns {readonly Readonly<RuleItem>[]} 項目の並び
 * @throws {Error} 知らない行動の決まりの種類のとき
 */
function buildItems(rules) {
  const items = [
    item('castle.maxHp', 'castle', 'castleMaxHp', 'maxHp', 'now', null, null,
      (c) => c.castleMaxHp, (c, v) => { c.castleMaxHp = v; }),
    ...stageStarItems(rules),
    ...rageItems(),
  ];
  for (const typeId of enemyTypeIds(rules)) {
    const behavior = rules.enemies[typeId].behavior;
    const unit = unitPointsOf(rules.enemies[typeId]);
    const build = BEHAVIOR_ITEMS[behavior.type];
    if (!build) throw new Error(`unknown enemy behavior type: ${behavior.type}`);
    items.push(
      item(`${typeId}.maxHp`, typeId, 'enemyMaxHp', rules.enemies[typeId].brood ? 'maxHpTotal' : 'maxHp', 'now', null, null,
        (c) => c.enemies[typeId].maxHp, (c, v) => { c.enemies[typeId].maxHp = v; }, unit),
      ...build(typeId, behavior, unit),
      ...splitItems(typeId, rules.enemies[typeId]),
      ...defenseItems(typeId, rules.enemies[typeId], unit),
      ...siegeItems(typeId, rules.enemies[typeId]),
      ...legionItems(typeId, rules.enemies[typeId]),
      ...theftItems(typeId, rules.enemies[typeId]),
      ...studyItems(typeId, rules.enemies[typeId]),
      ...embersItems(typeId, rules.enemies[typeId]),
      ...learnedItems(typeId, rules.enemies[typeId]),
    );
  }
  return items;
}

/**
 * 変えられるルールの値の項目の並び（凍結。城 → ★の抽選 → 激昂 → 敵の順）。
 * @type {readonly Readonly<RuleItem>[]}
 */
export const RULE_ITEMS = Object.freeze(buildItems(RULES));

/**
 * 識別子から項目を引く。
 * @param {string} id 項目の識別子
 * @returns {Readonly<RuleItem>|null} 項目。なければ null
 */
export function ruleItemById(id) {
  return RULE_ITEMS.find((it) => it.id === id) ?? null;
}
