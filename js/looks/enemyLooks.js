/**
 * 責務: 敵の種類ごとの見え方（絵・群れ・子・兵器・攻防の見せ方・速さ・駆け寄り・飛び方・予告の札の並び）の一覧 `ENEMY_LOOKS`（識別子 → `enemies/` の1種分）と、その形の型を持つ。
 * `js/looks/enemies/` のファイルだけを import する。1種を足すには `enemies/` に1ファイルを作り、ここに1行足す（ほかに書き足す所は `js/rules/config.js` の先頭の「足すときに書き足す所（敵の種類）」）。
 */

import { goblinsLook } from './enemies/goblins.js';
import { ogresLook } from './enemies/ogres.js';
import { wolfLook } from './enemies/wolf.js';
import { boarLook } from './enemies/boar.js';
import { slimeLook } from './enemies/slime.js';
import { skeletonsLook } from './enemies/skeletons.js';
import { imperialSoldiersLook } from './enemies/imperialSoldiers.js';
import { demonSoldiersLook } from './enemies/demonSoldiers.js';
import { thievesLook } from './enemies/thieves.js';
import { imperialsLook } from './enemies/imperials.js';
import { mushroomLook } from './enemies/mushroom.js';
import { giantLook } from './enemies/giant.js';
import { golemLook } from './enemies/golem.js';
import { necromancerLook } from './enemies/necromancer.js';
import { salamanderLook } from './enemies/salamander.js';
import { griffonLook } from './enemies/griffon.js';
import { basiliskLook } from './enemies/basilisk.js';
import { hydraLook } from './enemies/hydra.js';
import { sirenLook } from './enemies/siren.js';
import { goblinKingLook } from './enemies/goblinKing.js';
import { elderLichLook } from './enemies/elderLich.js';
import { emperorLook } from './enemies/emperor.js';
import { dragonLook } from './enemies/dragon.js';
import { blackKnightLook } from './enemies/blackKnight.js';
import { demonLordLook } from './enemies/demonLord.js';
import { darkDragonLook } from './enemies/darkDragon.js';

/**
 * 絵で描く敵の絵の設定（絵・体の枠・シールド・絵の前の縁の位置・口・シールドの印・縮み・首 `heads`）。
 * 体の枠は、足元を下端の中央に置いた幅 `width`・高さ `height` の矩形で、中央の x は置き場所の x（絵の原点の x。`BATTLE_STAGE_LOOKS.enemy.cx`）から `centerDx` だけ前後にずれた所（画面の px。絵の大きさには使わない。絵の大きさは決まりの倍率で決まる）。
 * 点（`shield`・`hit`・`mouth`・`shieldCount`）は、右向きに描いた絵の座標で、体の枠に対する割合（x は左端から、y は上端から）で持つ。
 * 敵の側で描くと `enemyFigures.js` が左右を入れ替える。下端の高さは基準の線（`layout.js` の `lineY`）からの距離 `bottomDy` で持つ（絵の範囲からは計算しない）。
 * 全部の絵の敵で `width`・`centerDx`・`bottomDy`・`shieldMax`・`shieldCount` を必ず書く。
 * @typedef {Object} FigureLook
 * @property {string} sprite スプライトの識別子（`SPRITE_IDS` の値の文字）
 * @property {number} width 体の枠の幅（画面の px）
 * @property {number} height 体の枠の高さ（画面の px。絵の大きさには使わない）
 * @property {number} centerDx 体の枠の中央の x の、置き場所の x からの前向きのずれ（右向きの絵の座標で前が正、後ろが負。敵の側で描くと前は画面の左。画面の px。`width` と同じ原寸）。絵の範囲から計算しない値で、絵の原点・大きさ・形を大きく変えたら手で直す
 * @property {number} bottomDy 体の枠の下端の、基準の線（`layout.js` の `lineY`）からの下向きの距離（画面の px。`width`・`height` と同じ原寸）。絵の範囲から計算しない値で、絵の原点・大きさ・形を大きく変えたら手で直す
 * @property {{ cx: number, cy: number, w: number, h: number }|null} shield シールドマークを並べる矩形（右向きの絵の座標で、体の枠に対する割合。cx・cy は中心、w・h は幅・高さ。シールドを張らない敵は null）
 * @property {number} hit 絵の前の縁の x の、右向きの絵の座標での体の枠の幅に対する割合（左端から。体ごと突進する敵が、途中の兵・守りのドームの手前で止まる所。剣・城へは絵の置き場所まで走り込むので、これは使わない（体の見せ方 `retinue` の敵は、剣もここで止まる）。試遊で決め直す）
 * @property {{ x: number, y: number }|null} mouth 炎が出る位置の、右向きの絵の座標での体の枠に対する割合（口のない敵は null。試遊で決め直す）
 * @property {number|null} shieldMax シールドの印の上限（null は上限なし。防御がこれを越えても印はこの数で止まる）
 * @property {{ x: number, y: number }|null} shieldCount シールドの残りの数の数字の位置の、右向きの絵の座標での体の枠に対する割合（x は数字の左端、y は中心。敵の側では右揃えで、揃えの端は左右が入れ替わる。null は数字を出さない。試遊で決め直す）
 * @property {{ x: number, y: number }} [legionCount] 軍勢の数の数字の位置の、右向きの絵の座標での体の枠に対する割合（x は数字の中央、y は中心。任意。軍勢を持つ敵だけが書く。試遊で決め直す）
 * @property {number} minScale HP が 0 に近いときの体の倍率（1 なら縮まない。縮む軸は絵の原点）
 * @property {ReadonlyArray<string>} [heads] 首の番号の順の絵の識別子（`SPRITE_IDS` の値の文字。任意。書かない敵は首を持たない。持つ敵（ヒュドラ）だけが書く。首の絵は体と同じ原点で、その首の場所に描いた絵。本数と見える数はルール層の値（`enemyHeads()`）で決まり、ここは見た目だけを持つ。値は試遊で決め直す）
 */

/**
 * 群れ・子の兵1体の絵。
 * @typedef {Object} SkinLook
 * @property {string} body 体の絵（`SPRITE_IDS` の値の文字）
 * @property {string} bake 焼き付けの識別子（同じ絵の種類は1枚を共有する）
 */

/**
 * 群れの敵の種類ごとの大きさと並ぶ場所（標準と違う敵だけが持つ）。x・w は段の左端からの絶対値（足元の中心が入る範囲）。試遊で決め直す。
 * @typedef {Object} HordePlaceLook
 * @property {number} size 体の大きさ（直径。群れの体は長い方の辺を `size` にして描くので、縦横比が変わっても大きさの決め方は同じ）
 * @property {boolean} bands 真なら群れを親の絵の上下の帯に並べる（`area` は null）
 * @property {{ x: number, w: number, h?: number }|null} area 群れの足元の中心が入る範囲の x と幅、高さ（任意。あれば足元の範囲の高さ − 削る量を上限に縮める。y は足元の範囲の上端のまま。`bands` が真の敵は null）
 * @property {{ x: number, w: number }} [bandSpan] 帯の横の範囲（足元の中心が入る x と幅。`bands` が真の敵だけ。書かなければ親の体の枠の横の範囲。試遊で決め直す）
 * @property {{ x: number, w: number }} enemy 攻撃の兵の陣地の x と幅
 * @property {{ x: number, w: number }} enemyGuard 守りの兵の陣地の x と幅
 */

/**
 * 群れで描く敵の見え方。3つの絵（HP の群れ `skin`・攻撃の兵 `attackSkin`・守りの兵 `guardSkin`）と大きさ・並ぶ場所 `place` は同じ区切りに持つ。
 * @typedef {Object} HordeLook
 * @property {SkinLook} skin HP の群れ（兵の種類 goblin。敵の本体として並ぶ兵）の絵
 * @property {SkinLook} attackSkin 攻撃の兵（兵の種類 enemy）の絵
 * @property {SkinLook} guardSkin 守りの兵（兵の種類 enemyGuard）の絵
 * @property {HordePlaceLook|null} place 大きさと並ぶ場所（null は標準の大きさと範囲）
 */

/**
 * 子（次のターンに持ち越す攻撃のユニット）を持つ敵の、子の見え方。子の絵は `horde` とは別に持つ（子を持つ敵の `horde` に書くと群れの敵として描かれる）。
 * @typedef {Object} MinionLook
 * @property {SkinLook} skin 子の絵
 * @property {number} size 子の体の大きさ（直径。試遊で決め直す）
 */

/**
 * 攻城兵器の絵の配置（兵器を持つ敵だけが持つ。null なのに兵器を持つ敵を描くと Error（`siegeView.js`））。試遊で決め直す。
 * @typedef {Object} SiegeLook
 * @property {string} sprite スプライトの識別子（`SPRITE_IDS` の値の文字）
 * @property {number} cx 足元（基準点）の x（体の枠の中央）
 * @property {number} width 体の枠の幅（足元を下端の中央に置いた矩形の幅。絵の大きさには使わない）
 * @property {number} height 体の枠の高さ（絵の大きさには使わない）
 * @property {number} hit 剣が当たって止まる x の、体の枠の幅に対する割合（右向きの絵の座標で、左端から。敵の側で左右が入れ替わる）
 * @property {{ x: number, y: number }} shot 石が出る位置の、体の枠に対する割合（右向きの絵の座標。x は左端から、y は上端から。x は敵の側で左右が入れ替わる）
 */

/**
 * 穴掘り（穴を掘る敵の、待機・城への直接攻撃の穴掘りと穴）の見え方。穴掘りを持つ敵だけが `EnemyLook.burrow` に書く。座標は論理座標（画面の px）。値は試遊で決め直す。
 * @typedef {Object} BurrowLook
 * @property {string} sprite 穴掘りの絵（`SPRITE_IDS` の値の文字。足元が原点のユニットの絵）
 * @property {string} holeSprite 穴の絵（`SPRITE_IDS` の値の文字。穴の中心が足元の絵）
 * @property {number} size 穴掘りの体の大きさ（直径。並べ方の段の間・剣が当たって止まる x・もぐるときの切り抜きの高さに使う）
 * @property {{ x: number, y: number, w: number, h: number, rows: number }} wait 穴を掘ったターンに穴掘りが待つ足元の範囲（x・y は左上、w・h は幅・高さ）と縦の段の数
 * @property {{ x: number, y: number, w: number, h: number, rows: number, jitterX: number, jitterY: number }} raid 次のターンに穴掘りが出てくる城の前の穴の足元の範囲・縦の段の数・番号から決まる散らしの幅（x・y 方向）
 */

/**
 * 敵の動きの速さと止めの長さ（敵の側の兵の動きの長さとヒットストップの長さの倍率。`enemyShows.js` の `enemyPace` で引く）。
 * 音の高さは `js/audio/soundConfig.js` の `ENEMY_HIT_RATE` を敵の種類で引く。値は試遊で決め直す。
 * @typedef {Object} PaceLook
 * @property {number} moveScale 敵の側の兵が出る・進む・城に当たるまで進む動きの長さの倍率（1 で基準。大きいほど遅い）
 * @property {number} stopScale ヒットストップの1回の長さと段の合計の上限の倍率（1 で基準）
 */

/**
 * 絵の敵の駆け寄りの値（行き・戻りの長さ・跳ね・進み方。`enemyShows.js` の `enemyDash` で引き、`battleTimeline.js` が `figureDash.js` に渡す）。時間の単位はミリ秒。
 * @typedef {Object} DashLook
 * @property {number} goMs 最初の行き（絵が元の位置から行き先まで動く）の時間（ms）
 * @property {number} backMs 戻り（絵が元の位置へ戻る）の時間（ms）
 * @property {number} advanceMs 2本目からの行き（次の的（修理の兵・剣の兵・盾の兵・城）の前へ詰める）の時間（ms）
 * @property {number} hops 最初の行きの跳ねの回数（0 なら跳ねない）
 * @property {number} backHops 戻りの跳ねの回数
 * @property {number} advanceHops 2本目の行きの跳ねの回数
 * @property {number} hopHeight 跳ねの高さ（px）
 * @property {number} power 行きの進み具合の累乗（1 で等速。大きいほど終わりに加速する。戻りは easeInOutQuad）
 */

/**
 * 飛ぶ敵の飛び方の値（`show.flight`。上がる高さ・時間。時間の単位はミリ秒。試遊で決め直す）。
 * @typedef {Object} FlightLook
 * @property {number} riseHeight 強襲の前に飛び上がる高さ（px）
 * @property {number} riseMs 強襲の前に飛び上がる時間（ms）
 * @property {number} leaveHeight 飛び立つで段の上へ消えるまで上がる高さ（px。足元から段の上端までより大きくする。足元はどの敵も y 340 より上）
 * @property {number} leaveMs 段の上へ消えるまでの時間（ms）
 * @property {number} landMs 飛び立つの終わりに元の位置へ舞い戻る時間（ms）
 */

/**
 * 敵の攻防の見せ方。`attacks` の値は `js/anim/enemyShows.js` の `ATTACK_SHOWS` の名前（`march`・`flames`・`strike`・`dash`・`swoop`・`sortie`・`meteor`）。
 * 駆け寄る見せ方（`ATTACK_SHOWS` で `dashes` が真の見せ方。今は `dash`・`swoop`）を使う敵は `dash` に駆け寄りの値を持つ。
 * @typedef {Object} ShowLook
 * @property {'horde'|'figure'|'brood'|'retinue'|'legion'} body 体の見せ方（`horde`＝HP の群れ／`figure`＝絵／`brood`＝絵と群れの両方／`retinue`＝絵と群れの両方で、守りは群れの `guardSkin` の兵が守りの陣地に並び、王に当たる剣は絵の前の縁で止まる（親子の敵で使う）／`legion`＝絵と、敵の HP と別に数える軍勢の群れの両方）
 * @property {Readonly<Record<string, string>>} attacks 行動の中の種類（`variant`）→ 攻撃の見せ方の名前（`default` は既定）
 * @property {readonly string[]} heavy 大きな一撃とみなす攻撃の中の種類の並び（中の種類のない行動は `default`）
 * @property {readonly string[]} charge ための動きを見せる振りかぶりの中の種類の並び（中の種類のない行動は `default`）
 * @property {boolean} dents 体に当たるとへこむか（スライムだけ真）
 * @property {boolean} hordeCharge 群れの体が、ための段の間にための姿勢（反って膨らむ）を見せるか（並んでいる群れの体の全員が見せる。`troopSwarm.js` の `applyChargePose` を参照。狼の群れだけ真）
 * @property {PaceLook} pace 動きの速さと止めの長さ
 * @property {DashLook|null} dash 駆け寄りの値（駆け寄る見せ方（`ATTACK_SHOWS` で `dashes` が真の見せ方。今は `dash`・`swoop`）を使う敵だけ。ほかは null）
 * @property {FlightLook|null} flight 飛び方の値（必須。飛ぶ見せ方（強襲 `swoop`・空振りの行動）を使う敵だけ値、ほかは null）
 */

/**
 * 予告の札の部分の名前。`attack`＝攻撃の側（絵と量。量のない行動は量の代わりの文字）、`defense`＝防御の側（防御の絵と量。溜めの「+量」はここに添える）、
 * `strikeOrder`＝攻撃が城より前に受け止められる当たる順（修理・剣などの小さな絵。予告の `strikeOrder` がある行動だけ）、
 * `minions`＝子の数（子の絵と数）、`mark`＝列の印、`siege`＝攻城兵器（兵器の絵と威力。サブ行動予告エリアで札のすぐ左に「発動まで」の文字）、
 * `omen`＝攻撃の札に添える中の種類の文字（「目が光る」など。`battleText.js` の `OMEN_LABELS` の表で引き、敵の種類ごとに違う文字は `ENEMY_VARIANT_TEXTS` の `omen`。どちらにもない中の種類では出ない）、
 * `vanish`＝石像がある間の、放つと消える兵の数の札（種類ごとのスートの絵と「−N」。全部 0 なら札を作らない）、
 * `bites`＝首ごとの噛む先の絵と量（予告の `bites` を持つ行動だけ。噛む先は `game.biteTargets()` の値）、
 * `regen`＝全回復の準備の文字（サブ行動予告エリアに「全回復まで あとN」。予告の `regenIn` を持つ行動だけ）、
 * `rally`＝総攻撃の構えで攻めてくる人数（軍勢の兵の絵と数。予告の `rally` を持つ行動だけ）、
 * `theft`＝攻撃が全部城に通ったときに次のターンの行動回数から引かれる数の文字「（AP −N）」（`game.theftForecast()` の値が 1 以上のときだけ。盗む敵の `attack` の次に置く）、
 * `upcoming`＝来る攻撃の量（攻撃の絵と量。予告の `upcoming` を持つ行動だけ。サブ行動予告エリアで札のすぐ左に数え下ろし「攻撃まで あとN」が付く）、
 * `burrow`＝穴掘り（穴掘りの絵と数。渡された穴掘りの値があり、見え方に `burrow` があるときだけ。サブ行動予告エリアで札のすぐ左に「次のターン城へ」／「このターン城へ」）、
 * `chant`＝デス詠唱の準備のターンのデスの量（行動の絵・「デス」・量。予告の `chant` を持つ行動だけ。サブ行動予告エリアに「中断まで N」）、
 * `revenge`＝復讐の剣（「復讐の剣」と溜まった量・残りのターン「あとNターン」／「このターン」。予告の `revenge` を持つ行動だけ。絵は持たない）、
 * `meteor`＝メテオ（ふだんは「チャージまで」、チャージは「メテオ」と量、どちらも残りのターン「あとNターン」。メテオのターンは「メテオ」と「このターン」。予告の `meteor` を持つ行動だけ。絵は持たない）。
 * @typedef {'attack'|'defense'|'strikeOrder'|'minions'|'mark'|'siege'|'omen'|'vanish'|'bites'|'regen'|'rally'|'theft'|'upcoming'|'burrow'|'chant'|'revenge'|'meteor'} IntentPartName
 */

/**
 * 敵の予告の札の並び。どの部分を、どの札に、どの並びで出すかの定義だけを持つ（読み方は `js/view/intentCards.js` の `intentCardsOf` を参照）。
 * @typedef {Object} IntentLook
 * @property {ReadonlyArray<ReadonlyArray<IntentPartName>>} main 1段目（メイン予告。攻撃と防御の札）に右から並べる札。各札は左からの部分の名前の並び
 * @property {ReadonlyArray<ReadonlyArray<IntentPartName>>} sub サブ行動予告エリアに右から並べる札。各札は左からの部分の名前の並び
 */

/**
 * 敵1種の見え方。6つの項目を必ず全部書き（`show`・`intent` は必須）、持たない項目は null にそろえる。
 * @typedef {Object} EnemyLook
 * @property {FigureLook|null} figure 絵で描く敵の絵（絵で描かない敵は null）
 * @property {HordeLook|null} horde 群れで描く敵の群れの絵と大きさ・並ぶ場所（群れで描かない敵は null）
 * @property {MinionLook|null} minion 子を持つ敵の子の絵と大きさ（子を持たない敵は null。`horde` とは別）
 * @property {SiegeLook|null} siege 攻城兵器の絵の配置（兵器を持たない敵は null）
 * @property {BurrowLook} [burrow] 穴掘りの見え方（任意。穴掘りを持つ敵だけが書く。書かない敵は穴掘りを描かない）
 * @property {ShowLook} show 攻防の見せ方・速さ・駆け寄り（必須）
 * @property {IntentLook} intent 予告の札の並び（必須）
 */

/**
 * 敵の種類の識別子 → 見え方の一覧（凍結）。識別子はルール層の敵の識別子と同じ。
 * @type {Readonly<Record<string, Readonly<EnemyLook>>>}
 */
export const ENEMY_LOOKS = Object.freeze({
  goblins: goblinsLook,
  ogres: ogresLook,
  wolf: wolfLook,
  boar: boarLook,
  slime: slimeLook,
  skeletons: skeletonsLook,
  imperialSoldiers: imperialSoldiersLook,
  demonSoldiers: demonSoldiersLook,
  thieves: thievesLook,
  imperials: imperialsLook,
  mushroom: mushroomLook,
  giant: giantLook,
  golem: golemLook,
  necromancer: necromancerLook,
  salamander: salamanderLook,
  griffon: griffonLook,
  basilisk: basiliskLook,
  hydra: hydraLook,
  siren: sirenLook,
  goblinKing: goblinKingLook,
  elderLich: elderLichLook,
  emperor: emperorLook,
  dragon: dragonLook,
  blackKnight: blackKnightLook,
  demonLord: demonLordLook,
  darkDragon: darkDragonLook,
});
