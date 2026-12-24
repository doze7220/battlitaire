/**
 * 責務: 城・敵の状態の生成（敵は種類の設定とステージの加算から作る。ルール層。画面・エンジンには触れない）。
 */

import { createBehaviorState } from './enemyBehaviors.js';
import { createEnemyParts } from './enemyParts.js';
import { createBurrowState } from './enemyBurrow.js';
import { createLegionState } from './enemyLegion.js';
import { createSiegeState } from './enemySiege.js';
import { createLineState } from './enemyLines.js';
import { createStudyState } from './enemyStudy.js';
import { createEmbersState } from './enemyEmbers.js';
import { learnedPowersOf } from './enemyLearned.js';
import { grownMaxHp } from './stageBonus.js';
import { unitPointsOf } from './unitPoints.js';

/**
 * 敵の行動（予告にも使う）。
 * @typedef {Object} EnemyAction
 * @property {'attack'|'windup'|'guard'} kind 行動の種類（攻撃・振りかぶり（行動しない。量は 0）・防御だけ（攻撃しない。量は 0。防御の量は `guard`））
 * @property {number} amount 行動の量（攻撃なら攻撃の値、振りかぶり・防御だけなら 0。防御の量・ステージの加算は含まない＝加算の前）。行動の決まりが設定の幅から抽選した値
 * @property {number} [guard] 防御だけの行動、およびゴブリンキングの攻撃の行動（攻撃と防御を同時に出す）が持つ、加算の前の防御の量（任意。予告にするとき `createIntent` が `kind` を問わず防御に変えて取り除くので、予告には残らない）
 * @property {'claw'|'breath'|'inhale'|'charge'|'heavy'|'bigGuard'|'protect'|'rush'|'rage'|'bigRush'|'fortify'|'crouch'|'tackle'|'takeoff'|'swoop'|'landed'|'glint'|'gaze'|'bite'|'brace'|'volley'|'regrow'|'sing'|'charm'|'rally'|'onslaught'|'hunker'|'dig'|'chant'|'stun'|'death'|'revenge'|'gather'|'meteor'|'roar'} [variant] 行動の中の種類（任意。攻撃の爪・ブレス・大攻撃、振りかぶりの吸い込む・溜める、防御だけの大防御、親子の敵の守る（防御だけ）・突進・怒りを溜める（振りかぶり）・大突進（攻撃）、ゴーレムの防御を取る（防御だけ）・身をかがめる（振りかぶり）・体当たり（攻撃）、グリフォンの飛び立つ（振りかぶり）・強襲（攻撃）・隙（攻撃）、バジリスクの目が光る（攻撃）・石化の視線（振りかぶり）、ヒュドラの噛みつき（攻撃）・構え（振りかぶり）・一斉攻撃（攻撃）・全回復の準備（防御だけ）、セイレーンの歌い出す（振りかぶり）・魅了（攻撃）、ゴブリンキングの守りを固める・穴を掘る（どちらも防御だけ）、エルダーリッチのデス詠唱の準備（防御だけ）・スタン（振りかぶり）・デス（攻撃）、黒騎士の復讐の剣（攻撃）、魔王のチャージ（振りかぶり）・メテオ（攻撃）、ダークドラゴンの咆哮（振りかぶり）・吸い込む・ブレス・爪。表示の違いだけで、城へのダメージ・行動の扱いは種類で変わらない）
 * @property {import('./config.js').BurnSpec} [burn] 行動に付く列の札を燃やす効果（任意）。枚数の幅 `{ min, max }` か全部 `{ all: true }`。任意の `fire: true` は火を残すブレスの印
 * @property {boolean} [spendStock] 真の行動（体当たり）の予告は、持ち越した溜めの全部を攻撃に移す（任意。持つのはこの行動だけ。移し方は `enemyStock.js` の `intentWithStock`、威力は `enemyIntent.js` の `stockedIntent`）
 * @property {readonly string[]} [strikeOrder] 当たる順（任意）。持つ行動の攻撃は、この並び（`attack`・`defense`・`heal` の重ならない並び）の順に自軍のゲージが受け止めてから城に当たる。持たない行動は設定の既定 `RULES.strikeOrder`。引き方は `enemyStrike.js` の `strikeOrderOf`
 * @property {true} [evade] 真の行動（空振り）のターンの攻防では自軍の剣が敵に当たらない（任意。判定は `enemyStrike.js` の `isEvading`）
 * @property {true} [petrify] 真の行動（石化の視線）のターンの攻防の頭に、陣地にいる兵が石像になる（任意。判定は `enemyStone.js` の `isPetrifying`、攻防の入力は `enemyBattle.js`）
 * @property {readonly number[]} [bites] 首ごとの加算前の量の配列（任意。首の番号の順で、長さが噛む首の数。一斉攻撃は同じ値を首の数だけ並べる。持つのは噛みつき・一斉攻撃だけで、`kind: 'attack'` のものだけが持つ。予告では `{ baseAmount, amount }` の配列になる）
 * @property {number} [bitePercent] 一斉攻撃が持つ、首1本の量の割合（任意。0〜100 の整数。ふつうの攻撃の量（加算・激昂をかけた後）に対する百分率で、首ごとに切り上げる。噛みつきは持たない。予告にそのまま写る）
 * @property {number} [regenIn] 全回復の準備が持つ、この準備の攻防の後に全回復するまでの攻防の回数（任意。1 以上の整数。1 ならこの攻防の終わりに全回復。予告にそのまま写る）
 * @property {true} [charms] 真の行動（魅了）の予告は、ターンの始めに魅了で敵についた兵で量を決める（任意。予告にするとき `enemyCharm.js` の `charmedIntent` が取り除くので `enemy.intent` には残らない）
 * @property {number} [beguile] 魅了（小）で攻防の頭に奪う人数（任意。1 以上の整数。`kind: 'attack'` のふつうの攻撃だけが持つ。予告にそのまま写り、予告の札・文字は読まない。奪う兵・足す量は `enemyBeguile.js` が攻防の頭に決める）
 * @property {number} [rally] 総攻撃の構えが持つ、次のターンに攻めてくる人数（任意。0 以上の整数。予告にそのまま写る）
 * @property {true} [fromLegion] 真の行動（総攻撃）は量が軍勢の人数で、ステージの加算も激昂の倍率もかけない（任意。`createIntent`・`refreshIntent` が読む。予告にそのまま写る）
 * @property {true} [flatAmount] 真の行動（復讐の剣＝`variant: 'revenge'`、メテオ＝`variant: 'meteor'`）は量が溜まった量・残った量で、ステージの加算も激昂の倍率もかけない（任意。省くか `true`。`createIntent`・`refreshIntent` が読む。予告にそのまま写る）
 * @property {true} [deepWound] 真の行動（復讐の剣。`variant: 'revenge'` と組）は、城に通った分だけ、その戦闘の間、城の最大 HP も減る（任意。省くか `true`。予告にそのまま写る。仕組みが読むのはこの印で、`variant` の文字は読まない。判定は `enemyRevenge.js` の `isDeepWound`）
 * @property {{ stock: number, turnsLeft: number }} [revenge] 復讐の剣を持つ敵の行動（斬る・復讐の剣）が持つ、予告に見せる値（任意。`stock`＝予告するときに溜まっている量、`turnsLeft`＝復讐の剣までの残りターンで 0 はこのターン。予告にそのまま写る。数えは `enemyRevenge.js`）
 * @property {{ power: number|null, turnsLeft: number }} [meteor] メテオを持つ敵の行動（ふだん・チャージ・メテオ）が持つ、予告に見せる値（任意。`power`＝メテオの量で、ふだんは `null`。`turnsLeft`＝ふだんはチャージまで、チャージはメテオまでの残りターン（このターンを含む）で、メテオのターンは 0。予告にそのまま写る。数えは `enemyMeteor.js`）
 * @property {true} [dig] 真の行動（穴を掘る。`variant: 'dig'` と組）は、穴掘りを出して次のターンに城を直接攻撃させる（任意。省くか `true`。予告にそのまま写る。仕組みが読むのはこの印で、`variant` の文字は読まない。数えは `enemyBurrow.js`）
 * @property {true} [chant] 真の行動（デス詠唱の準備。`variant: 'chant'` と組）は、準備のターンの攻防で本体に通ったダメージが中断の線に届くと詠唱が止まる（任意。省くか `true`。予告にそのまま写る。仕組みが読むのはこの印で、`variant` の文字は読まない。数えは `enemyChant.js`）
 * @property {true} [death] 真の行動（デス。`variant: 'death'` と組）のターンの攻防の頭に、場の自軍の兵が全員即死して寝返る（任意。省くか `true`。予告にそのまま写る。仕組みが読むのはこの印で、`variant` の文字は読まない。数えは `enemyDeath.js`）
 * @property {number} [upcoming] 振りかぶりの行動（`cycle`）・デス詠唱の準備（`chant`）が持つ、次の攻撃・デスの量（任意。加算の前・割合の前＝振りかぶり・準備の始まりに抽選した量。0 以上の整数。予告にするとき `createIntent` が `{ baseAmount, amount }` に変える）
 * @property {number} [windupPercent] `cycle` の振りかぶり・攻撃、`chant` の準備・デス（`variant: 'death'`）の行動が持つ、長さの割合・デスの倍率（任意。1 以上の整数の百分率。予告にするとき `createIntent` が量にかけて取り除くので、予告には残らない）
 * @property {import('./columnMarks.js').MarkRequest} [mark] 行動が持つ印の求め（任意。種類だけで列はまだない）。行動の決まりが付け、`createIntent` が予告へ写し、`enemyTurn.js` の `enemyIntentOf` が `withMarkColumn` で列の印（`ColumnMark`）に置き換える（`Game.intentOf` はそれを呼ぶだけ）
 */

/**
 * 敵の予告（行動にステージの加算と防御の量を足したもの）。
 * amount は攻撃の値にステージの加算を足した後の量に激昂の倍率をかけた最後の量（振りかぶり・吸い込む・防御だけは 0。予告・攻防が読むのはこれだけ）、
 * baseAmount は加算の後・倍率の前の量（溜めは含まない。DEBUG でターンの番号・激昂の値を変えたときと、溜めを付けるとき（`enemyTurn.js` の `enemyIntentOf` が通す `stockedIntent`）に、
 * `baseAmount + stock.spent` に倍率をかけて amount を数え直す元になるだけ）、
 * defense は抽選した（防御だけの行動では行動が持つ）防御の量にステージの加算を足した後の防御の量（激昂の倍率はかけない。張らない・隙のターンは 0。予告・シールド・攻防が読むのはこれだけ）。
 * 予告は「攻撃の側」（種類と量 `amount`）と「防御の側」（そのターンだけの防御の量 `defense`）を同時に持ち、防御は毎ターンの予告で決まる。
 * 子を持つ敵（設定に `split` か `raise`（亡者）がある）の予告だけ、このターンのふつうの攻撃に上乗せして襲う子の数 `minions` を持つ（任意）。
 * 防御を持ち越す敵（設定に `carryDefense`）の予告だけ、`stock`（`{ gain, spent }`。`gain`＝このターンに溜めに足した量、`spent`＝攻撃に移した溜め）を持つ（任意）。
 * その敵の `defense` は持ち越した溜めを足した後のそのターンの防御（体当たりのターンは 0）、体当たりの `amount` は溜めを足した後の量に激昂の倍率をかけた量（`enemyIntent.js` の `refreshIntent`）。
 * `EnemyAction` の `strikeOrder`・`evade`・`petrify`（石化の行動の印）はそのまま予告に写る（`EnemyIntent` の項目になる。`burn`・`spendStock` など、ほかの項目は上の各行を参照）。
 * 予告の `mark` は列の印（種類・列・済んだか）。行動の `mark`（印の求め）とは形が違い、`enemy.intent` に入る予告（`enemyIntentOf` の戻り値）は必ずこちら。印を求めない行動・ほかの敵の予告は持たない。
 * 首ごとの量を持つ行動（ヒュドラの噛みつき・一斉攻撃）の予告は、`bites`（`{ baseAmount, amount }` の配列。`enemyIntent.js` が首ごとに加算・激昂・割合をかけて作る。`baseAmount` は加算の後・激昂と割合の前、`amount` は激昂をかけて割合で切り上げた最後の量）を持ち、
 * 予告の `baseAmount`・`amount` はその合計になる。一斉攻撃の予告は行動の `bitePercent` もそのまま持つ。全回復の準備の予告は `regenIn` を持つ。
 * 魅了（小）が起きるターンの予告は、行動の `beguile`（奪う人数）をそのまま持つ（予告の札・文字・攻防の前の画面は読まない）。
 * 魅了の予告（`variant: 'charm'`）は `charmed: true` を持つ。量 `amount`・`baseAmount` は魅了で敵についた剣、`defense` は敵についた盾で、加算も激昂の倍率もかけず、`refreshIntent` も数え直さない。攻防の後も `charmed: true` は残る。
 * 総攻撃の予告（`variant: 'onslaught'`）は `fromLegion: true` を持つ。量 `amount`・`baseAmount` は攻めてくる軍勢の人数で、加算も激昂の倍率もかけず、`refreshIntent` も数え直さない。総攻撃の構えの予告（`variant: 'rally'`）は `rally`（次に攻めてくる人数）を持つ。
 * 振りかぶりの行動の予告（`cycle`）と、デス詠唱の準備のターンの予告（`chant`。割合はデスの倍率）だけ、来る攻撃の量 `upcoming`（`baseAmount` は加算と長さの割合をかけて切り上げた後・激昂の前、`amount` はそのターンの激昂の倍率をかけた量。予告の札が読むだけで、攻防には使わない）を持つ。攻撃の予告の `baseAmount` も長さの割合（デスのターンはデスの倍率）をかけて切り上げた後の量。
 * 復讐の剣を持つ敵の予告は、行動の `revenge`（`{ stock, turnsLeft }`）をそのまま持つ。復讐の剣のターンの予告（`variant: 'revenge'`）は `flatAmount: true` と `deepWound: true` も持つ。量 `amount`・`baseAmount` は溜まった量そのままで、加算も激昂の倍率もかけず、`refreshIntent` も数え直さない。
 * メテオを持つ敵のふだん・チャージ（`variant: 'gather'`）・メテオ（`variant: 'meteor'`）の予告は、行動の `meteor`（`{ power, turnsLeft }`）をそのまま持つ。メテオの予告は `flatAmount: true` も持ち、量 `amount`・`baseAmount` は残った量そのままで、加算も激昂の倍率もかけない。
 * デスのターンの予告だけ、行動の印 `death`（`true`。デスの行動。そのままの写しで、数えは `enemyDeath.js`）を持つ。
 * 準備のターンの予告だけ、中断の線 `breakLine`（準備のターンの攻防で本体に通すべきダメージ。`enemyChant.js` の `chantedIntent` が付ける。1 以上の整数）を持つ。
 * @typedef {Omit<EnemyAction, 'mark'|'bites'|'upcoming'|'windupPercent'> & { baseAmount: number, defense: number, breakLine?: number, upcoming?: { baseAmount: number, amount: number }, bites?: ReadonlyArray<{ baseAmount: number, amount: number }>, minions?: number, stock?: { gain: number, spent: number }, mark?: import('./columnMarks.js').ColumnMark, charmed?: true }} EnemyIntent
 */

/**
 * 城の状態。いつも `0 <= lostMaxHp` かつ `hp + lostMaxHp <= maxHp`（今の最大・城を直す式の持ち主は `castleHp.js`）。
 * @typedef {Object} Castle
 * @property {number} hp 現在の HP
 * @property {number} maxHp 本来の最大 HP（強化を含む。戦闘で変わらない）
 * @property {number} lostMaxHp その戦闘の間だけ減っている最大 HP（0 以上の整数。今の最大は `maxHp - lostMaxHp`）
 */

/**
 * 敵の状態。
 * @typedef {Object} Enemy
 * @property {string} typeId 敵の種類の識別子
 * @property {string} name 敵の名前
 * @property {number} hp 現在の HP
 * @property {number} maxHp 最大 HP
 * @property {EnemyIntent|null} intent 次の行動の予告（未決定なら null）
 * @property {import('./enemyParts.js').EnemyParts|null} parts 親と子の HP（親子でない敵は null。親子の敵は hp === parts.parent + parts.child を保つ）
 * @property {number} minions 次のターンに襲う待っている子・亡者の数（0 以上の整数。子を持たない敵はいつも 0）
 * @property {number} defenseStock 攻防の後に残り、次のターンへ持ち越した防御の溜め（0 以上の整数。今のターンの予告を作る前の溜め。持ち越さない敵（設定に `carryDefense` がない）はいつも 0）
 * @property {import('./enemySiege.js').SiegeState|null} siege 攻城兵器の状態（兵器を持たない敵（設定に `siege` がない）はいつも null。持つ敵は `{ engine, untilNext }`）
 * @property {import('./enemyStone.js').StoneState|null} stone 石像（石化の設定 `petrify` を持たない敵はいつも null。中断データの読み戻しは `createEnemy` を通らないので、読む所は `game.enemy.stone ?? null` で受ける（ほかの仕組みの項目と同じ形））
 * @property {import('./enemyCharm.js').CharmTroops|null} charm 魅了で敵についた兵（ゲージごとの人数＋精鋭の上振れ。魅了のターンの予告を作った後から攻防の後まで。ほかのときはいつも null。中断データの読み戻しは `createEnemy` を通らないので、読む所は `game.enemy.charm ?? null` で受ける）
 * @property {import('./enemyLegion.js').LegionState|null} legion 軍勢（皇帝の前に溜まる軍勢の兵。敵の種類 `imperialSoldiers`（帝国兵）とは別。設定に `legion` がない敵はいつも null。中断データの読み戻しは `createEnemy` を通らないので、読む所は `game.enemy.legion ?? null` で受ける）
 * @property {import('./enemyBurrow.js').BurrowState|null} burrow 穴掘りの状態（`{ waiting, raid }`。設定に `behavior.burrow` がない敵はいつも null。中断データの読み戻しは `suspendData.js` が入れる。画面・仕組みは `game.enemy.burrow ?? null` で受ける）
 * @property {number} stolenActions 次のターンの始まりに行動回数から引く数（0 以上の整数。ターンの始まりに使うと 0 に戻る。盗まない敵はいつも 0。中断データの読み戻しは `createEnemy` を通らないので、読む所は `game.enemy.stolenActions ?? 0` で受ける）
 * @property {number[]} columnFires 火のある列の番号の並び（小さい順・重なりなし。火がなければ `[]`。決まりは `columnFire.js`）
 * @property {import('./enemyLines.js').EnemyLineState|null} lines せりふの数えと、直前のきっかけで言うせりふ（せりふの行がない敵はいつも null。中断データの読み戻しは `suspendData.js` が入れる。読む所は `game.enemy.lines ?? null` で受ける）
 * @property {import('./enemyStudy.js').EnemyStudyState|null} study 行動の積み上げの数（設定に `study` がない敵はいつも null。中断データの読み戻しは `suspendData.js` が入れる。読む所は `game.enemy.study ?? null` で受ける。決まりは `enemyStudy.js`）
 * @property {import('./enemyEmbers.js').EmbersState|null} embers 持ち場の残り火（設定に `embers` がない敵はいつも null。中断データの読み戻しは `createEnemy` を通らないので、読む所は `game.enemy.embers ?? null` で受ける。決まりは `enemyEmbers.js`）
 * @property {import('./enemyLearned.js').EnemyLearnedState|null} learned 変身の時に受け継いだ強さ（設定に `learned` がない敵はいつも null。その戦闘の間は変わらない。中断データの読み戻しは `createEnemy` を通らないので、読む所は `game.enemy.learned ?? null` で受ける。換算は `enemyLearned.js`）
 * @property {object} behaviorState 行動の決まりの状態（steady・either では {}、cycle では { countdown, windupTurns, amount, percent }、inhale・awaken では { lastVariant }、buildup では { turnsToHeavy, chargeTurns }、confuse では { untilConfuse }、hoard では { untilFortify, fortifiesLeft, tackleNext }、soar では { untilTakeoff, follow }、glare では { untilGlint, follow }、multihead では { untilBrace, follow, regenLeft }、lure では { untilSing, follow }、chant では { step, rest, amount, percent, broken }、avenge では { turnsLeft, stock }、starfall では { step, turnsLeft, power }）
 */

/**
 * 城の初期状態を作る。
 * @param {{ castleMaxHp: number }} config ルールの設定
 * @returns {Castle} HP が最大で、最大 HP が減っていない城
 */
export function createCastle(config) {
  return { hp: config.castleMaxHp, maxHp: config.castleMaxHp, lostMaxHp: 0 };
}

/**
 * 敵の初期状態を種類の設定とステージの加算から作る（予告はまだ決めない）。
 * @param {string} typeId 敵の種類の識別子
 * @param {import('./config.js').EnemySpec} spec 敵の種類の設定
 * @param {import('./stageBonus.js').StageBonus} bonus ステージの加算量（最大 HP に効く。最大 HP は敵の1体のポイントの倍数に切り捨てる）
 * @param {ReadonlyArray<Readonly<import('./enemyLines.js').EnemyLineRow>>|null} [lineRows] その敵のせりふの行の並び（`enemyLineRowsOf` の値。せりふの行がない敵は null）
 * @param {readonly string[]} [campGauges] 陣地の兵が立つ持ち場の並び（`releaseVanish.js` の `campGaugesOf`）。残り火を持つ敵では必須（空は Error）
 * @param {import('./enemyStudy.js').EnemyStudyState|null} [study] 受け継ぐ元の弾の数（変身で替わる前の敵の数。渡すのは `enemyForm.js` の `takeNextForm` だけで、ふつうに出る敵では省く）
 * @returns {Enemy} HP が加算後の最大で、予告が null、決まりの状態が初期値、`parts` が親と子の最大 HP（親子でない敵は null）、`minions` と `defenseStock` が 0 の敵（`siege` は兵器を持つ敵だけ `{ engine: null, untilNext: null }`、持たない敵は null。`stone`・`charm` はどの敵も null、`legion` は軍勢を持つ敵だけ `{ count: 0, rally: null, arrived: 0 }`、持たない敵は null。`burrow` は穴掘りを持つ敵だけ `{ waiting: 0, raid: 0 }`、持たない敵は null。`stolenActions` はどの敵も 0、`columnFires` はどの敵も `[]`、`lines` は行の並びがある敵だけ何も数えていない状態、ない敵は null。`study` は設定に `study` がある敵だけ全部の数が 0、ない敵は null。`embers` は設定に `embers` がある敵だけ持ち場の火が全部 0、ない敵は null。`learned` は設定に `learned` がある敵だけ `study` から換算した量（`study` が null なら全部 0）、ない敵は null）
 */
export function createEnemy(typeId, spec, bonus, lineRows = null, campGauges = [], study = null) {
  const maxHp = grownMaxHp(spec.maxHp, bonus, unitPointsOf(spec));
  return {
    typeId,
    name: spec.name,
    hp: maxHp,
    maxHp,
    intent: null,
    behaviorState: createBehaviorState(spec.behavior),
    parts: createEnemyParts(spec, maxHp),
    minions: 0,
    defenseStock: 0,
    siege: createSiegeState(spec),
    stone: null,
    charm: null,
    legion: createLegionState(spec),
    burrow: createBurrowState(spec),
    stolenActions: 0,
    columnFires: [],
    lines: createLineState(lineRows),
    study: createStudyState(spec),
    embers: createEmbersState(spec, campGauges),
    learned: learnedPowersOf(spec, study),
  };
}
