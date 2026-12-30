/**
 * 責務: 攻防（デスの即死と寝返り・敵の攻撃・防御・振りかぶり、当たる順の受け止め・城の被害・札が燃える（火が残るを含む）・空振り・敵への攻撃・回復・決着。首ごとの噛みつきの受け止めと敵の全回復も）の出来事の並びと結果を求める純粋な計算。
 * 親子の敵では、敵へのダメージを親と子に分けて出し、攻防の後の親と子の HP を返す。攻城兵器の敵では、剣を敵の防御 → 兵器 → 本体の順に当て、修理の後に兵器が撃つ。穴掘りを持つ敵では、頭で城を直接攻撃し、剣を敵の防御 → 穴掘り → 軍勢 → 兵器 → 本体の順に当てる。敵の守りを抜ける兵の分（入力 `pierce`）は敵の防御・穴掘り・軍勢・兵器を通らず本体に当てる。軍勢を持つ敵では、剣を敵の防御 → （穴掘り →）軍勢 → 兵器 → 本体の順に当て、総攻撃で攻めてくる人数（先制で先に倒した分を引く）と攻防の後の軍勢を返す（人数の式は `enemyLegion.js`）。
 * 敵の妨害を防ぐ回数があれば、石化・魅了（小）・札が燃えるを起こさずに出来事 `ailmentGuard` を入れる（防ぐかの判定は `ailmentGuard.js`）。子（次のターンに持ち越す攻撃のユニット）を持つ敵では、襲う子をふつうの攻撃に上乗せ（子が先）し、生まれる子の数（亡者の敵は敵の攻撃で死んだ盾の兵の人数を足す）を返す。英雄の守り（敵の攻撃・穴掘りの直接攻撃・兵器の一撃を防ぎ、防いだ量の一部で修理）・先頭で受け止める勇者（敵の攻撃と兵器の一撃を何よりも先に受け、倒れず剣も減らない。入力 `bulwark`）・城の弓兵（剣の兵の後に剣として当たる）・弓兵（金貨を換えた分。城の弓兵の次に剣として当たり、盾などの受け止めを越えた敵の攻撃と兵器の一撃を結界より先に受けて落ちる）・罠（金貨を換えた分。弓兵より先に受けて消える。当たる順は `enemyStrike.js`）・英雄の先制（自軍の剣を敵の攻撃より先に当てる順）・城の結界（穴掘りの直接攻撃・受け止めの後の残り・兵器の一撃を城の手前で受け止める）・親方の直し・城が一度だけ倒れない（城の HP が 0 になる攻撃を受けても最大 HP の百分率で残る。判定と残る HP はここだけ）・英雄の返し（盾の兵が受けた量の割合を敵の本体に返す。入力 `riposte`）も扱う。城の減った最大 HP（印 `deepWound` の攻撃で減る・余った修理で戻す・倒れないで残る所まで戻る・敵を倒すと戻る。城を直す式は `castleHp.js`）も扱う。
 */

import { guardsAilment } from './ailmentGuard.js';
import { guardRepairOf, riposteAmountOf } from './heroes.js';
import { repairCastle, lostWithin } from './castleHp.js';
import { splitPartDamage } from './enemyParts.js';
import { minionBirths, minionShares } from './enemySplit.js';
import { troopDeaths } from './enemyRaise.js';
import { siegeHitOf, siegeFireOf } from './enemySiege.js';
import { absorbStrike, absorbBulwark, absorbFront, frontOrderOf } from './enemyStrike.js';
import { absorbBites, regenAmountOf } from './enemyHeads.js';
import { diggerHitOf, burrowRaidAmountOf } from './enemyBurrow.js';
import { legionFrontOf, legionHitOf, legionAttackersOf, legionResultOf } from './enemyLegion.js';

/**
 * 城の手前の受け止め（`enemyStrike.js` の `frontOrderOf` の識別子）ごとの、受けた量を入れる出来事の種類。
 * @type {Readonly<Record<string, 'trapHit'|'bowmenHit'|'barrier'>>}
 */
const FRONT_EVENTS = Object.freeze({ traps: 'trapHit', bowmen: 'bowmenHit', barrier: 'barrier' });

/**
 * 攻防の計算の入力（すべて0以上の整数）。
 * @typedef {Object} BattleInput
 * @property {number} attack 攻撃ゲージの値
 * @property {number} defense 防御ゲージの値
 * @property {number} heal 修理のゲージ（画面の「修理」。識別子 `heal`）の値
 * @property {{ kind: 'attack'|'windup'|'guard', amount: number, defense: number, strikeOrder: readonly string[], evade: boolean, petrify?: boolean, bites?: import('./enemyHeads.js').BiteTarget[]|null, regen?: boolean, death?: boolean, deepWound?: boolean, frontOrder?: readonly string[] }} enemyAction 敵の行動（予告の写し。amount は攻撃の量（振りかぶり・防御だけは 0）、defense はそのターンの防御の量（加算の後）、strikeOrder は攻撃が城より前に当たる自軍のゲージの並び（`attack`・`defense`・`heal` の重ならない並び。既定は [盾]＝今の 盾 → 城）、evade は真ならこのターンは自軍の剣が敵に当たらない（空振り）、petrify は真ならこの攻防の頭に陣地の兵が石像になる（石化。省く・偽は石化でない。真のとき自軍の剣・盾・修理は 0 として計算する）。bites は首ごとの噛む先（`biteTargetsOf` の値。省く・null は首ごとの量を持たない行動。あれば受け止めは `strikeOrder` でなく `absorbBites` で行い、噛む先がゲージの首はそのゲージだけで受け止め、受けきれない分と城を噛む首の量は城に当たる。量の合計は amount と同じ。首ごとの量を持つ行動は、子・亡者・石化・石の盾と組み合わせない）、regen は真ならこの攻防の終わりに敵が全回復する（省く・偽は全回復しない）。death は真ならデスの行動（`enemyDeath.js` の `isDeathStrike`）。英雄の守りがなければ攻防の頭に場の兵が全員即死して寝返り（剣・盾・修理は 0 として計算し、攻撃の合計は兵に受け止められず城へ来る）、守りがあればデスは起きない。真のとき入力 `death` が要り、石化・首ごとの量・魅了（小）とは組み合わせない。deepWound は真なら、この行動の敵自身の攻撃で城に通った量（子の分を除く）だけ城の最大 HP も減る（省く・偽は減らない）。frontOrder は敵の攻撃の側の城の手前の受け止めの順（`frontOrderOf('strike', variant)` の値。省くとふだんの攻撃の並び）。行動の属性は予告の行動ごとに決まる値で、仕組みごとの入力（`enemyParts` など）とは別にここへ入れる）
 * @property {number} castleHp 攻防の前の城の HP
 * @property {number} [enemyMaxHp] 敵の最大 HP（`enemyAction.regen` のときの全回復の量に使う。省くと全回復しない）
 * @property {number} castleMaxHp 城の本来の最大 HP（強化を含む。攻防で変わらない。今の最大は `castleMaxHp - castleLostMaxHp`）
 * @property {number} [castleLostMaxHp] 攻防の前の城の減った最大 HP（省くと 0。`castleHp + castleLostMaxHp <= castleMaxHp`）
 * @property {number} enemyHp 攻防の前の敵の HP
 * @property {import('./cardBurn.js').BurnedCard[]} [burns] 行動で燃やす札の並び（省くと空。城が落ちたときは燃えない）
 * @property {number[]} [columnFires] この攻防で火が残る列の番号の並び（省くと空。`columnFire.js` の `planColumnFires` の値。札が燃えるときに一緒に残り、防げば残らない。城が落ちて札が燃えないときは残らない）
 * @property {import('./enemyParts.js').BattleParts|null} [enemyParts] 親子の敵の攻防の前の親と子の HP と当たる順（省く・null は親子でない敵。合計は enemyHp と同じ）
 * @property {number} [minions] この攻防でふつうの攻撃に上乗せして襲う子の数（省くと 0）
 * @property {{ percent: number }|null} [split] 分裂の設定（省く・null は子が生まれない）
 * @property {import('./enemySiege.js').SiegeBattleInput|null} [siege] 攻城兵器の入力（省く・null は兵器がない。あれば剣は敵の防御 → 兵器 → 本体の順に当たり、`fires` なら修理の後に威力の全部が城の被害になる）
 * 例（敵の防御 3・兵器の HP 15）: 剣 10 → 防御 3・兵器 7（残り 8）、剣 25 → 防御 3・兵器 15（壊れる `siegeBreak`）・本体 7。
 * @property {{ gauge: string, points: number }|null} [stone] 石の盾のポイント（省く・null は石像がない。あれば敵の攻撃の合計（敵の攻撃 + 子）から先頭で受け止める勇者が受けた分を引いた残りのうち、そのポイントまでが石の盾に当たって砕け、出来事 `stoneCrack` になる。石の盾は受け止めに入らず、城の被害は生きた盾だけで決まる）
 * @property {import('./enemyRaise.js').RaiseTroops|null} [raise] 盾の兵のポイントの形（省く・null は亡者を作らない敵。あれば敵の攻撃と亡者との相打ちで死んだ盾の兵の人数を数えて出来事 `block` に出す。剣の兵は亡者にならない）
 * @property {import('./enemyBeguile.js').BeguileTaken|null} [beguile] 魅了（小）で攻防の頭に奪われる兵と敵に足す量（省く・null は魅了（小）なし。あれば自軍の各ゲージの量から奪われたゲージのポイントを引き、敵の攻撃・防御に `added` を足す（加算・激昂の倍率はかけない）。`enemyAction.kind` が攻撃のときだけ。石化・首ごとの量・子・亡者・石の盾とは組み合わせない）
 * @property {import('./enemyDeath.js').DeathTroops|null} [death] デスで即死する兵の人数（`deathBattleInput` の値。省く・null はデスでない。`enemyAction.death` が真で英雄の守りがないとき、出来事 `death` に写し、`count` を攻防の後の子の数（寝返った骸骨）に足す。数えるのは `enemyDeath.js`）
 * @property {import('./heroes.js').HeroGuard|null} [heroGuard] 英雄の守り（省く・null は守りなし。あれば敵の攻撃・襲う子・穴掘りの直接攻撃・兵器の一撃を受け止めずに防ぎ（盾・剣・修理の兵は減らず、石の盾は砕けず、城の被害もない）、防いだ量の一部で城を修理する。毒・魅了・札が燃えること・石化は今のまま）
 * @property {import('./heroes.js').HeroArcher|null} [archer] 城の弓兵（省く・null は弓兵なし。あれば剣の兵の受け止めの後に、その剣 `power` を剣として足して敵へ当てる。剣のゲージの兵ではないので、魅了（小）で奪われず・石化で 0 にならず・当たる順の受け止めに入らず・英雄の守りがあってもそのまま攻撃する。当たる順は剣の兵が先・弓兵が後。空振りの行動では剣の兵と同じく空振りする）
 * @property {{ count: number, power: number }|null} [bowmen] 弓兵（金貨を換えた分。`Game.castleBowmen()` の値。省く・null は弓兵なし。城の弓兵 `archer` とは別。人数 `count` × 1人の量 `power` を、城の弓兵の矢の次に剣として敵へ当てる（扱いは `archer` の矢と同じ）。当たる順の受け止め・守りを越えた敵の攻撃と兵器の一撃を、罠の後・結界より先に1人が量 1 を受けて落ちる（穴掘りの直接攻撃は受けない。順は `frontOrderOf`）。先制でない道は落ちた人を除いた人数、先制の道は落ちる前の人数で攻撃する。石化・魅了（小）・デスの影響を受けず、即死した人数・亡者にも入らない）
 * @property {{ count: number }|null} [traps] 罠（金貨を換えた分。`Game.castleTraps()` の値。省く・null は罠なし。当たる順の受け止め・守りを越えた量を、弓兵と結界より先に1つが量 1 を受けて消える。敵の攻撃は `enemyAction.frontOrder`、兵器の一撃と穴掘りの直接攻撃は `frontOrderOf` の並びで、罠で防げない攻撃では減らない。敵にダメージは与えない）
 * @property {import('./heroes.js').HeroFirstStrike|null} [firstStrike] 英雄の先制（省く・null は先制でない。あれば自軍の剣（剣の兵・城の弓兵の矢）を敵の攻撃より先に敵へ当て、倒せば敵の攻撃の側（襲う子・受け止め・石の盾・城の被害・札が燃える・兵器が撃つ・全回復）は起きない。倒せなければ敵の攻撃の側が続く。受け止めの量は先制の前の剣の兵の値。魅了（小）・石化は攻防の頭のまま）
 * @property {import('./upgradeBoosts.js').CastleBarrier|null} [barrier] 城の結界（英雄の結界と城のシールドを合わせた量。省く・null は結界なし。あれば、まず穴掘りの直接攻撃（攻防の頭）を城に当たる直前に量まで受け止め、残った結界で、当たる順の受け止めの後の残り（敵の攻撃 + 襲う子。子が先）と、その攻防の兵器の一撃を順に受け止める。敵の攻撃と兵器の一撃は、罠 `traps`・弓兵 `bowmen` があればその後に受ける（穴掘りの直接攻撃は、罠で防げる指定なら罠の後）。兵ではないので、魅了（小）で奪われず・石化で 0 にならず・石の盾の砕け方に効かない。余りは持ち越さない。城のシールドは守り・先制と同時にありうる。守りがあると守りが先に防ぐので、結界は敵の攻撃も穴掘りの直接攻撃も兵器の一撃も受け止めない。先制で倒せなかったときは、敵の攻撃の側で受け止める）
 * @property {import('./enemyLegion.js').LegionBattleInput|null} [legion] 軍勢の入力（省く・null は軍勢がない。あれば剣は敵の防御 →（穴掘りがいればその後）軍勢 → 兵器 → 本体の順に当たり、総攻撃のターンは `enemyAttack` の量が攻めてくる人数（`legionAttackersOf`。先制では先に倒した分を引く。先に倒した軍勢の兵は攻めてこない）になる）
 * @property {import('./enemyBurrow.js').BurrowBattleInput|null} [burrow] 穴掘りの入力（省く・null は穴掘りなし。あれば攻防の一番頭で `raid` が 1 以上なら城を直接攻撃し（量は `raid × power`。守り → 結界 → 城の被害 → 倒れない → 0 なら負け。自軍の盾・剣・修理は受け止めない）、剣は敵の防御の後・軍勢の前で `waiting` まで穴掘りに当たる（`diggerHit`））
 * @property {import('./heroes.js').HeroMend|null} [mend] 城を直す量（省く・null は直さない。あれば回復の直後に量まで城を直す（直し方は回復と同じ `repairCastle`）。兵ではないので受け止め・魅了（小）・石化に入らない。敵の攻撃・穴掘りの直接攻撃で城が落ちた攻防では直らない（兵器の一撃で落ちる攻防では、直した後に撃たれる））
 * @property {{ percent: number }|null} [endure] 城が一度だけ倒れない（省く・null は効き目なし、または使った後。あれば城の HP が 0 になる被害の直後（穴掘りの直接攻撃・敵の攻撃の側（先制の道を含む）・兵器の一撃の4か所のどれでも）に1回だけ、最大 HP の `percent`%（切り捨て。最低 1。最大 HP まで）で残り、出来事 `endure` を入れる。残った攻防は早く返らず、今までどおりの順で続く。入力を作るのは `upgradeBoosts.js` の `castleEndureOf`）
 * @property {import('./ailmentGuard.js').AilmentGuard} [ailmentGuard] 敵の妨害を防ぐ判定の元の値（省くと `{ left: 0, boss: false }`。`Game.ailmentGuard()` の値）。どの種類を防ぐかは `guardsAilment` が決める（ボスの技は防げる種類が限られる）。防ぐ順は起きる順（石化・魅了（小）は攻防の頭、札が燃えるは城の被害の後。札が燃えると火が残るは合わせて1回の判定で、大きさは燃える札の枚数 + 火が残る列の数）で、防ぐたびに残りが 1 減り、出来事 `ailmentGuard` を本来の出来事の位置に入れる。石化を防ぐと石化の行動でないもの、魅了（小）を防ぐと入力 `beguile` が null のものとして計算し、札が燃えるを防ぐと札は燃えず火も残らない（デス・魅了（小）の組み合わせの確かめは防ぐ前の値で行う）
 * @property {number} [petrifyCount] 石化で石になる兵の人数（省くと 0。`enemyStone.js` の `petrifyCountOf` の値。0 の石化は防がず、回数を使わない）
 * @property {import('./heroes.js').HeroRiposte|null} [riposte] 英雄の返し（省く・null は返さない。盾の兵が受けた量（`absorb.taken.defense`。子の分を含み、守りがあるときは 0。結界・石の盾・城の被害・剣や修理の受け止めは入らない）から `riposteAmountOf` で求めた量を、敵の残りの HP まで、城の被害と札が燃えるの後に敵の本体へ返す。0 なら何も起きない。敵の守り・穴掘り・軍勢・兵器を通らない）
 * @property {{ total: number, beguiled: number }|null} [pierce] 敵の守りを抜ける兵（省く・null は抜ける兵なし）。`total` は抜ける兵の強さの合計（`heroes.js` の `heroPierceOf`。入力 `attack` に含まれる）、`beguiled` はそのうち入力 `beguile` が奪う分（`enemyBeguile.js` の `beguiledPierceOf`。引くかは `computeBattle` が決める＝魅了（小）を防いだときは引かない）
 * @property {{ total: number, beguiled: number }|null} [bulwark] 先頭で受け止める勇者（省く・null は勇者なし）。`total` は勇者の強さの合計（`heroes.js` の `heroBulwarkOf`。入力 `attack` に含まれる）、`beguiled` はそのうち入力 `beguile` が奪う分（`enemyBeguile.js` の `beguiledBulwarkOf`。引くかは `computeBattle` が決める）。敵の攻撃の側と兵器の一撃で、合わせてこの強さまで受ける（石化・デスの攻防と守りがあるときは受けない。穴掘りの直接攻撃は受けない）
 */

/**
 * 攻防で起きた出来事。量は実際に変わった値。
 * `ailmentGuard`（防いだ妨害。項目 `ailment`。量 0）は、防いだ妨害の出来事（`beguile`・`petrify`・`cardBurn` と `columnFire`）の代わりに同じ位置に入る。
 * `columnFire`（列に火が残る。量は列の数。項目 `columns`）は入力 `columnFires` が 1 列以上で札が燃えるを防がなかったとき、`cardBurn` の直後（`cardBurn` がないときは同じ位置）に入る。以下の説明で `cardBurn` の後とあるものは、`columnFire` があればその後になる。
 * `block`・`castleDamage`・`cardBurn`・`enemyDefend`・`enemyBlock`・`enemyDamage`・`heal` は量が0のとき並びに入らない（`heal` は減った最大 HP を戻すときだけ量 0 でも入る。敵の行動 `enemyAttack`／`enemyWindup`／`enemyGuard` は必ず1つ入る。ただし穴掘りの直接攻撃で城が落ちた攻防は例外で、敵の行動の出来事が入らず、穴掘りの出来事と `lose` だけの並びになる）。
 * `bulwarkBlock`（先頭で受け止める勇者が受けた量。量 1 以上のときだけ。勇者がいて守りがないとき）は、敵の攻撃の分は `minionAttack` の直後（子がなければ同じ位置）で `block`・`intercept` より前（子がいる攻防は `minions` に子の分）に、兵器の一撃の分は `siege: true` で `bowmenHit`（`siege`）・`barrier`（`siege`）より前に入る。1回の攻防の合計は勇者の強さの合計（魅了（小）で奪われた分を除く）を超えない。穴掘りの直接攻撃では入らない。勇者の受けた量は `block`・城の被害に入らず、以下の当たる順の受け止め以後は残りの量で行う。
 * `trapHit`（消えた罠の数。量 1 以上のときだけ）は、敵の攻撃の分は `stoneCrack` の後・`bowmenHit` の前（`minions` は子の分）に入る。兵器の一撃・穴掘りの直接攻撃の分は、罠で防げる指定のときだけ（今は入らない。入るときは `siege: true`・`burrow: true`）。
 * `bowmenHit`（落ちた弓兵の人数。量 1 以上のときだけ）は、敵の攻撃の分は `trapHit` の後・`barrier` の前（`minions` は子の分）、兵器の一撃の分は `siege: true` で `barrier`（`siege`）の前に入る。穴掘りの直接攻撃では入らない。
 * `bowmenShot`（弓兵の矢の量）は、剣が当たりに行く所で弓兵の量が 1 以上なら `archerShot` の直後（`archerShot` がなければ同じ位置）に入る（空振りの行動でも入る。先制の道は `archerShot` と同じ扱い）。
 * 穴掘りの直接攻撃（入力 `burrow` の `raid` が 1 以上）の出来事は並びの先頭（`beguile` より前）に入る。守りがあるとき `guarded`（`burrow: true`。量は直接攻撃の量）→ `burrowRaid`（量 0）、守りがないとき `barrier`（`burrow: true`。結界が受け止めたとき）→ `burrowRaid`（量は城の被害。結界で全部受け止めれば 0）→ `endure`（城が倒れずに残ったとき）／`lose`（城が落ちたとき。ここで攻防は終わる）。`burrowRaid` の項目 `count` は直接攻撃した穴掘りの数。
 * `diggerHit`（剣が穴掘りに当たった量。1 ポイントで 1 体）は `enemyBlock` の後・`legionHit` の前に、量が 1 以上のとき入る（先制の攻防でも同じ位置。空振りの行動では当たらない）。
 * `minionAttack`（襲う子の数）は子が 1 以上のとき敵の攻撃の側（と敵の防御）の直後に、`minionSpawn`（生まれた子の数）は 1 以上のとき `enemyDamage` の直後に入る（倒した攻防では入らない。例外は返し（`riposte`）で、先制でない攻防は返した分も合わせた数が剣の後に1回入り、剣が本体に当たらなければ直前は `enemyDamage` でない。先制の攻防は剣の後の分に加えて、返しの `enemyDamage` の直後に足りない分がもう1回入りうる。先制で生まれた後に返しで倒した攻防は、並びには残るが結果の `minions` は 0）。
 * 返し（入力 `riposte`）が本体に返した量は `by: 'riposte'` の `enemyDamage`（親子の敵は `parts` を持つ）として `castleDamage`・`cardBurn` の後に入り、返して倒せば直後に `enemyDefeat` が入る。先制でない攻防では剣の側の出来事の前で、返しで倒した攻防は剣の側の出来事（`archerShot`・`swordMiss`・`enemyBlock`〜`enemyDamage`）が入らない。
 * `legionHit`（軍勢に当たった剣の量。1 ポイントで 1 人）は `enemyBlock` の後・`siegeHit` の前に、量が 1 以上のとき入る（先制の攻防でも同じ位置）。
 * `siegeHit`（兵器に当たった剣の量）は `enemyBlock` の後（軍勢がいれば `legionHit` の後）に、`siegeBreak`（兵器が壊れた。量 0）は兵器の HP が当たりで 0 になったときだけ `siegeHit` の直後に入る。
 * `siegeFire`（兵器が城に与えた被害の量。罠・弓兵・結界が残っていれば、受け止めた後の城の被害で、0 のこともある）は修理の後に撃つとき必ず入り、城の HP が 0 になれば続けて `lose` が入る（本体を倒した・兵器を壊した攻防では撃たない）。
 * `enemyWindup`（敵の振りかぶり）・`enemyGuard`（敵の防御だけの行動）は量 0 で必ず入る（防御の量は続く `enemyDefend`）。`enemyDefeat` は敵の HP が 0 になったとき（量 0）に入る。
 * `enemyBlock` の量は自軍の攻撃の量（城の弓兵の矢と弓兵の矢を含み、敵の守りを抜ける分は除く）と敵の防御の量の小さい方。`siegeHit`・`enemyDamage`（印なし）・`swordMiss` の量も2つの矢を含む。
 * 敵の守りを抜ける兵が本体に当てた量は、`by: 'pierce'` の `enemyDamage` として、ほかの剣の `enemyDamage`（印なし）の直前に別に入る（量が 0 の方は入らない。親子の敵はそれぞれが `parts` を持つ）。本体に通った量を数える所は、`enemyDamage` を全部足す。
 * `archerShot`（城の弓兵の矢の量）は入力 `archer` の剣が 1 以上で城が落ちなかったとき、`cardBurn` の後・`swordMiss` の前に入る（空振りの行動でも入る）。先制の攻防では `firstStrike` の直後に入り、敵の攻撃で城が落ちた攻防でも入る（`lose` の前に並ぶ）。
 * `petrify`（石化。項目 `amounts`）は石化の行動のとき敵の行動・敵の防御の直後に必ず1つ入る（兵が 0 でも入る）。石化の攻防では自軍の剣・盾・修理を 0 として計算するので、`block`・`heal` は入らず、城の弓兵も弓兵もいなければ `enemyBlock`・`enemyDamage` も入らない（城の弓兵・弓兵は石にならない）。
 * `death`（デスの即死。項目 `amount`（即死した人数＝寝返る人数）・`amounts`・`dead`）はデスの行動で英雄の守りがないとき、敵の行動・敵の防御の直後（石化と同じ位置。両者は組み合わせない）に必ず1つ入る（兵が 0 でも入る）。デスの攻防では自軍の剣・盾・修理を 0 として計算するので、`block`・`intercept`・`heal` は入らず、城の弓兵も弓兵もいなければ `enemyBlock`・`enemyDamage` も入らない。攻撃の合計（敵の攻撃 + 襲う子）は罠 → 弓兵 → 結界 → 城の順に受ける（勇者は受けない）。守りがあるときは `death` は入らず、兵はふつうに働き、攻撃の合計は `guarded` で防がれる。
 * `stoneCrack`（砕けた石の盾のポイント。`gauge`・量）は入力 `stone` があり、攻撃の合計から勇者が受けた分を引いた残りが 1 以上のとき、受け止め（`block`・`intercept`）の後・城の被害の前に入る（量は min(その残り, 石の盾のポイント)）。
 * `enemyAttack` は、首ごとの量を持つ行動のときだけ項目 `bites`（`absorbBites` の `heads` の写し。首ごとの噛む先・量・受け止めた量・城へ行った量）を持つ。
 * `enemyRegen`（全回復で増えた敵の HP）は、全回復の行動で城が落ちず敵も倒れなかったとき、並びの最後に入る（城が落ちた攻防・倒した攻防では入らない）。
 * `intercept`（盾以外のゲージによる受け止め。`gauge` と量）は、当たる順に盾以外を持つ行動だけが並びの順に `block` と同じ位置に入る。`swordMiss`（空振りした剣の量）は空振りの行動で剣が残るとき `cardBurn` の後に入る（先制の攻防では `archerShot` の後に入り、`cardBurn` の前）。
 * `beguile`（魅了（小）。項目 `troops`・`added`。量 0）は入力 `beguile` があるとき、穴掘りの出来事の次の並びの先頭に1つ入る（入力の写し）。続く `enemyAttack`・`enemyDefend` の量は `added` を足した後の量。
 * `guarded`（防いだ量。`minions` は子の分）は守りがあり攻撃の合計が 1 以上のとき受け止めの位置に入る（`block`・`intercept`・`stoneCrack`・`castleDamage` は入らない）。量は盾などで受け止める前の量（兵器は威力。城の HP で頭打ちにしない）。
 * 兵器が撃つ攻防では `siegeFire` の代わりに `siege: true` の `guarded` が入る（量 1 以上のとき）。`guardRepair`（修理した量）は 1 以上のとき（減った最大 HP を戻すときは量 0 でも）兵器の後・`enemyRegen` の前に入る。
 * `firstStrike`（先制。量 0）は入力 `firstStrike` があるとき、敵の行動・敵の防御・石化の直後に1つだけ入る（演出が先制の順を見分ける印）。先制の攻防では続けて `archerShot`・`swordMiss`・`enemyBlock`・`diggerHit`・`legionHit`・`siegeHit`・`siegeBreak`・`enemyDamage`・`minionSpawn`・`enemyDefeat` が並び、倒せなかったときだけ `minionAttack`・`block`・`intercept`・`guarded`・`stoneCrack`・`castleDamage`・`cardBurn` が続く（倒した攻防では入らない）。`enemyAttack`・`enemyDefend` は倒した攻防でも頭に入る（予告の量。当たらない）。城が落ちた先制の攻防では `cardBurn` は並ばず、`minionAttack`・`block`・`intercept`・`guarded`・`stoneCrack`・`castleDamage` までの後に `lose` が入る。
 * `barrier`（結界が受け止めた量。量 1 以上のときだけ入る）は、穴掘りの直接攻撃の分は `burrow: true` で並びの先頭の `burrowRaid` の直前に入り、敵の攻撃の分は `stoneCrack`（`trapHit`・`bowmenHit` があればその後）の後・`castleDamage` の前に入り（`minions` は子の分）、兵器の一撃の分は `siege: true` で `siegeFire` の直前に入る。
 * `mend`（親方が城を直した量。1 以上のときだけ。減った最大 HP を戻すときは量 0 でも入る）は `heal` の直後・兵器が撃つ前に入る。
 * 修理の出来事（`heal`・`mend`・`guardRepair`）の量は HP に効いた量で、減った最大 HP を戻した量が 1 以上のときだけ項目 `maxHpBack` を持つ（HP が今の最大なら量 0 で並びに入る。HP も最大も増えなければ入らない）。
 * 印 `deepWound` の行動の `castleDamage` は、敵自身の分（量 − 子の分）が 1 以上なら、その量の項目 `maxHpLost` を持つ。
 * 減った最大 HP は、倒れないで残った HP が今の最大を超えるときは `endure` の項目 `maxHpBack` の量だけ、敵を倒したときは `enemyDefeat` の項目 `maxHpBack` の量（減った分の全部）だけ戻る（どちらも 1 以上のときだけ持つ）。
 * `endure`（城が一度だけ倒れないで残った HP。量は残った HP）は、城の HP が 0 になった被害（`burrowRaid`・`castleDamage`・`siegeFire`）の直後に1回だけ入る（`lose` は入らず、攻防は続く）。
 * @typedef {Object} BattleEvent
 * @property {'barrier'|'mend'|'guarded'|'guardRepair'|'beguile'|'enemyAttack'|'enemyDefend'|'enemyWindup'|'enemyGuard'|'block'|'intercept'|'swordMiss'|'archerShot'|'bowmenShot'|'trapHit'|'bowmenHit'|'castleDamage'|'cardBurn'|'columnFire'|'enemyBlock'|'enemyDamage'|'enemyDefeat'|'heal'|'lose'|'minionAttack'|'minionSpawn'|'legionHit'|'siegeHit'|'siegeBreak'|'siegeFire'|'petrify'|'death'|'stoneCrack'|'enemyRegen'|'firstStrike'|'endure'|'diggerHit'|'burrowRaid'|'ailmentGuard'|'bulwarkBlock'} type 出来事の種類
 * @property {'pierce'|'riposte'} [by] 本体に当てたものの印（`enemyDamage` のときだけ。`pierce` は敵の守りを抜ける兵、`riposte` は英雄の返し。ほかの剣は付かない）
 * @property {string} [ailment] 防いだ妨害の種類（`ailmentGuard` のときだけ。`ailmentGuard.js` の `AILMENTS` の `petrify`・`beguile`・`burn`）
 * @property {Object<string, import('./enemyBeguile.js').BeguileTroop>} [troops] 奪われた兵（`beguile` のときだけ。入力の値）
 * @property {{ amount: number, defense: number }} [added] 敵の攻撃・防御に足した量（`beguile` のときだけ。入力の値）
 * @property {number} amount 量（`enemyWindup`・`enemyGuard`・`lose`・`enemyDefeat`・`petrify`・`ailmentGuard` は 0。`death` は即死した人数。`enemyRegen` は増えた HP。`endure` は残った HP。`trapHit` は消えた罠の数。`bowmenHit` は落ちた弓兵の人数。`cardBurn` は燃えた枚数。`columnFire` は火が残る列の数。`stoneCrack` は砕けたポイント）
 * @property {{ attack: number, defense: number, heal: number }} [amounts] 石になった（`death` では即死した）自軍の剣・盾・修理の量（`petrify`・`death` のときだけ。入力の値。0 もそのまま）
 * @property {{ attack: number, defense: number, heal: number }} [dead] ゲージごとの即死した兵の人数（`death` のときだけ。入力 `death.dead` の写し）
 * @property {Array<{ head: number, aim: string, target: string, amount: number, bulwark?: number, taken: number, castle: number }>} [bites] 首ごとの結果（`enemyAttack` で首ごとの量を持つ行動のときだけ。`bulwark + taken + castle = amount`。`bulwark` は先頭で受け止める勇者が受けた量で、1 以上の首だけが持つ）
 * @property {string} [gauge] 受け止めたゲージの識別子（`intercept` のときは `attack`・`heal`。`stoneCrack` は砕けた石の盾のゲージ）
 * @property {import('./cardBurn.js').BurnedCard[]} [burns] 燃えた札の並び（`cardBurn` のときだけ）
 * @property {number[]} [columns] 火が残る列の番号の並び（`columnFire` のときだけ。入力 `columnFires` の写し）
 * @property {import('./enemyParts.js').PartDamage[]} [parts] 親と子に当たった量（当たる順。`enemyDamage` で親子の敵のときだけ。量の合計は amount）
 * @property {boolean} [siege] 兵器の一撃を防いだ・受け止めた（`guarded`・`barrier`・`bowmenHit`・`trapHit`・`bulwarkBlock` のとき。真のとき）
 * @property {boolean} [burrow] 穴掘りの直接攻撃を防いだ・受け止めた（`guarded`・`barrier`・`trapHit` のとき。真のとき）
 * @property {number} [count] 直接攻撃した穴掘りの数（`burrowRaid` のときだけ）
 * @property {number} [maxHpLost] 城の最大 HP が減った量（印 `deepWound` の行動の `castleDamage` で 1 以上のときだけ）
 * @property {number} [maxHpBack] 城の減った最大 HP を戻した量（`heal`・`mend`・`guardRepair`・`endure`・`enemyDefeat` で 1 以上のときだけ）
 * @property {number} [minions] `bulwarkBlock`・`block`・`castleDamage`・`guarded`・`barrier`・`bowmenHit`・`trapHit` のうち子の分（`minionAttack` がある攻防だけ。0 のこともある。子が先）
 * @property {number} [raisedByMinions] `block` のうち、亡者との相打ちで死んで亡者になる盾の兵の人数（入力の `raise` があるときだけ。倒した・城が落ちた攻防では 0）
 * @property {number} [raised] `block` のうち、敵自身の攻撃で死んで亡者になる盾の兵の人数（入力の `raise` があるときだけ。亡者との相打ちの分（`raisedByMinions`）を含まない。倒した・城が落ちた攻防では 0）
 */

/**
 * 攻防の計算結果。
 * @typedef {Object} BattleCalc
 * @property {BattleEvent[]} events 出来事の並び（起きた順）
 * @property {number} castleHp 攻防の後の城の HP
 * @property {number} castleLostMaxHp 攻防の後の城の減った最大 HP（敵を倒した攻防は 0。城が落ちた攻防は落ちた時点の値）
 * @property {number} enemyHp 攻防の後の敵の HP（敵の攻撃で城が落ちた攻防は入力のまま。先制の攻防では先に当たった後の値。穴掘りの直接攻撃で城が落ちた攻防は、剣が当たる前に負けるので先制でも入力のまま）
 * @property {boolean} enemyDefeated このフェーズで敵の HP が 0 になったか（負けでは false）
 * @property {'lose'|null} outcome 決着（城が落ちたら 'lose'、そうでなければ null。敵を倒しただけなら null）
 * @property {import('./cardBurn.js').BurnedCard[]} burned 実際に燃えた札の並び（城が落ちて負けで終わったときと、札が燃えるのを防いだときは空）
 * @property {number[]} columnFires この攻防で残った火の列の番号の並び（城が落ちて負けで札が燃えなかったとき・防いだとき・先制で倒して敵の攻撃の側が起きなかったときは空。札が燃えた後に倒した・兵器の一撃で城が落ちた攻防では残った並びのまま。攻防の後の敵の状態は `columnFire.js` の `columnFiresAfterBattle` が決める）
 * @property {string[]} ailmentGuarded この攻防の計算で防いだ妨害の種類の並び（防いだ順。`ailmentGuard.js` の `AILMENTS` の値。防いでいなければ空。盗むは入らない（`resolveEnemyBattle` が足す））
 * @property {import('./enemyParts.js').EnemyParts|null} enemyParts 攻防の後の親と子の HP（敵の攻撃で城が落ちた攻防は入力のまま。先制の攻防では先に当たった後の値。穴掘りの直接攻撃で城が落ちた攻防は、剣が当たる前に負けるので先制でも入力のまま。親子でない敵は null）
 * @property {number} minions 攻防の後の子の数（その攻防で生まれた数と、亡者の敵では亡者になった盾の兵の人数。倒した攻防・生まれない敵は 0。デスの行動で守りがなく敵を倒していない攻防では、即死して寝返った人数（入力 `death.count`）も足す。敵の攻撃で城が落ちた攻防も 0（先制で `minionSpawn` が並んでいても 0）。穴掘りの直接攻撃で城が落ちた攻防も 0。兵器の一撃（`siegeFire`）で城が落ちた攻防は、生まれた数と亡者の人数がそのまま入る）
 * @property {import('./enemySiege.js').SiegeBattleResult|null} siege 攻防の後の兵器の HP と撃ったか（入力の `siege` がなければ null。敵の攻撃で城が落ちた攻防は入力のまま・撃っていない。先制の攻防では先に当たった後の HP。穴掘りの直接攻撃で城が落ちた攻防は、先制でも入力のまま・撃っていない）
 * @property {import('./enemyLegion.js').LegionBattleResult|null} legion 攻防の後の軍勢の人数と剣が当たった量（入力の `legion` がなければ null。人数の式は `legionResultOf`）
 * @property {import('./enemyBurrow.js').BurrowBattleResult|null} burrow 剣が穴掘りに当たった量（入力の `burrow` がなければ null。`burrowAfterBattle` が生き残りを数える元。城が落ちなかった攻防と兵器の一撃で城が落ちた攻防は剣が当たった量。負けた攻防のうち、穴掘りの直接攻撃で城が落ちた攻防と、先制でない道で敵の攻撃で城が落ちた攻防は剣が当たる前に負けるので 0、先制の道で敵の攻撃で城が落ちた攻防は先に当たった量。返しで倒した先制でない攻防は剣が当たりに行かないので 0）
 * @property {number} bowmen 攻防の後の弓兵の人数（入力の `bowmen` がなければ 0。城が落ちた攻防は落ちた時点の値）
 * @property {number} traps 攻防の後の罠の数（入力の `traps` がなければ 0。城が落ちた攻防は落ちた時点の値）
 * @property {boolean} endured この攻防で城が倒れずに残ったか（`endureFall` が働いた。残った後に同じ攻防で倒れても真）
 * @property {number} strikingAttack 敵に当たりに行けた剣の量（入力の攻撃から、当たる順の受け止めで倒れた剣と、空振りの剣を除いた量（先頭で受け止める勇者の剣は受けても倒れないので含む）に、城の弓兵の矢（入力の `archer` の剣。空振りでは 0）と弓兵の矢（入力の `bowmen`。先制でない道は落ちた人を除く）を足した量。石化・デスの攻防では2つの矢だけ。城の弓兵も弓兵もいないふつうの敵では入力の攻撃と同じ。城が落ちた攻防も同じ式の値（穴掘りの直接攻撃で城が落ちた攻防は 0）。先制の攻防では受け止めの前の剣の量 + 矢。先制でない攻防で返しが倒したときは、剣が当たりに行かないので 0）
 */

/**
 * 攻防を計算する。引数は書き換えない。余った防御は消える。
 * 敵の防御の余りも消える（防御を持ち越す敵の余りは、`enemyBattle.js` の `AFTER_BATTLE` の行 `defenseStock` が出来事から求める。式は `enemyStock.js` の `stockAfterBattle`。この計算は変えない）。未知の敵の行動の種類は Error を投げる。親子の敵（入力の `enemyParts`）の親と子の合計が敵の HP と違うときも Error を投げる。
 * 子は自軍の剣では消せない（剣は敵にだけ当たる）。
 * 入力の `raise` があるときは、盾の兵が前から使ったポイントで使い切られた人数を数え（`troopDeaths`）、出来事 `block`（`raisedByMinions`・`raised`）に付ける。
 * 倒した・城が落ちた攻防では 0 にする。量 0 で並びに入らない出来事には付かない。合計の量の式は変えない。
 * 剣の兵（敵の防御に当たった剣・本体に当たった剣・使われなかった剣。城の弓兵の矢も）・使われなかった兵・修理・金貨は亡者にならない（剣の数え・出来事はほかの敵と同じ）。
 * 敵の種類や識別子では分岐しない（設定を渡すだけ）。1体のポイントを知らない（量はポイントのまま）。
 * 倒したのは親と子の合計が 0 のときの1回だけで、親だけ・子だけが 0 になっても `enemyDefeat`・倒した数・点は数えない。
 * 先頭で受け止める勇者（入力の `bulwark`）: 受けられる量は `total −（魅了（小）で奪われるときの beguiled）`（石化・デスでは 0。妨害を防いで起きないときは引かずに働く）。敵の攻撃の側（合計は敵の攻撃 + 襲う子。子が先）と兵器の一撃で、当たる順の受け止め・石の盾・城の手前よりも先に `absorbBulwark` が受け、残りを同じ順で後ろへ渡すので、1ターンの合計は勇者の強さを超えない。勇者は倒れず剣も減らないので、剣で受け止める量（当たる順・首ごとの噛みつき）は勇者の分を除いた剣だけで、敵に当たりに行く剣には勇者の分が必ず残る。守りがあるときと穴掘りの直接攻撃では受けない。
 * 攻撃（と襲う子）は、勇者が受けた残りを、行動の当たる順 `strikeOrder` の並びに沿って自軍のゲージが順に受け止め（`absorbStrike`）、残りだけが城に当たる。盾の受け止めは `block`、盾以外は `intercept`。
 * 受け止められた剣・修理はその分だけ減り、残りだけがあとの敵への攻撃・回復に使われる。盾が並びになければ使われない。子の分・亡者は盾の受け止めで数える（当たる順に盾以外を持つ行動との組み合わせは今はない）。
 * 首ごとの量を持つ行動（入力の `enemyAction.bites`）は、`absorbStrike` の代わりに `absorbBites` で受け止め、出来事 `enemyAttack` に `bites` を付ける（受け止めた後の `block`・`intercept`・城の被害・残りの剣と修理の求め方は同じ）。
 * 全回復（入力の `enemyAction.regen`）は、修理・兵器の後に城が落ちず敵が倒れていないとき、敵の HP を最大 HP まで戻し、出来事 `enemyRegen` を最後に入れる。
 * 空振りの行動（入力の `evade`）では、受け止めの後に残った剣（先制の攻防では受け止めの前の剣）が 1 以上なら `swordMiss` を入れ、敵の防御での相殺・兵器への攻撃・敵への攻撃・撃破は起きない（修理と兵器の砲撃は今のとおり）。
 * 魅了（小）（入力の `beguile`）は攻防の頭に陣地の兵を奪う。奪われたゲージのポイントを自軍の剣・盾・修理から引き、`added` を敵の攻撃・防御に足す（足した後の量で以降の計算に乗る。加算・激昂の倍率はかけない）。`enemyAction.kind` が攻撃でなければ Error。
 * 軍勢（入力の `legion`）は敵の防御の次（穴掘りがいればその後）に剣を受ける（`legionHit`。前にいる人数は `legionFrontOf`、先制でない攻防は総攻撃で出た兵を除く）。総攻撃で攻めてくる人数 `legionAttackers` は `legionAttackersOf` の2か所の呼び出しだけから取り（頭は先に当たった量 0、先制の道は `strike.legionHit`）、攻防の後の軍勢は `legionResultOf` を呼ぶだけで、ここで人数を引き算しない・出来事の量から読み直さない。
 * 穴掘り（入力の `burrow`）は、一番頭（魅了（小）・敵の行動の出来事より前）で `raid` が 1 以上なら城を直接攻撃する（量は `burrowRaidAmountOf`）。守りがあれば `guarded`（防いだ量は守りの修理の元に足す）、なければ結界 → 城の被害（`burrowRaid`）→ 倒れない（`fallOnce`）の順で、城の HP が 0 のままならその場で負けを返す（敵の行動の出来事は入らない）。使った分の結界を引いた残りが、以後のふつうの攻撃・兵器の一撃の結界になる。剣は敵の防御の後・軍勢の前で `diggerHitOf` の量だけ穴掘りに当たる（先制の攻防でも同じ位置）。入力が null なら何もしない。
 * 敵の妨害を防ぐ（入力の `ailmentGuard`）: 石化（石になる兵 `petrifyCount`）・魅了（小）（奪われる兵の人数の合計）・札が燃える（燃える枚数 + 火が残る列の数。判定は1回で、防げば札も燃えず火も残らない）のそれぞれを、種類と先に使った回数と一緒に `guardsAilment` に渡し、防ぐなら起こさずに出来事 `ailmentGuard` を本来の位置に入れ、種類を `ailmentGuarded` に足す（下の順の説明の `beguile`・`petrify`・`cardBurn`・`columnFire` の位置）。燃やす札の抽選は呼ぶ側で先に済んでいて、防いでも乱数は変わらない。
 * 敵の守りを抜ける兵（入力の `pierce`）: 抜ける量は `min(total − (魅了（小）で奪われるときの beguiled), 受け止めの後の剣の兵の残り)`（剣が受け止める行動では並びの一番後ろとして残る。先頭で受け止める勇者の分は、抜ける量の上限（剣の兵の残り）に数えない。先制の道は受け止めの前の剣の量。石化・デスでは剣が 0 なので 0。空振りでは当てず `swordMiss` に含める）。抜ける分は敵の防御・穴掘り・軍勢・兵器に当たらず、本体へ先に当て、次にほかの剣の残りを当てる（式は `strikeEnemy`）。分裂の子の数は本体に通った量の合計から1回だけ求め、`strikingAttack` は抜ける分も含む。
 * 城の手前の受け止め（罠・弓兵・結界）は、残っている量を1つの組 `front` で持ち、穴掘り（`raid`）→ 敵の攻撃（`strike`）→ 兵器（`siege`）の順に受け止めた分を引く（順と量は `absorbFront` と `frontOrderOf`。以下の順の説明の「結界」の位置では、敵の攻撃と兵器の一撃は罠・弓兵が先に受ける）。敵の攻撃の並びは入力の `enemyAction.frontOrder`。子の分は子が先に盾を抜け、同じ並びの順 → 城の順に割る。守りがあるときは罠も弓兵も受けない。
 * 順序: 穴掘りの直接攻撃（あれば。守り → 結界 → 城の被害 → 倒れない → 0 なら負け）→ 魅了（小）（あれば）→ 敵の行動（攻撃か振りかぶりか防御だけ）→ 敵の防御（量があれば）→ 石化（石化の行動のとき）→ 襲う子（あれば。ふつうの攻撃に上乗せし、勇者・盾の兵・城には子が先）→ 勇者の受け止め（勇者がいるとき）→ 当たる順の受け止め → 石の盾が砕ける（石像があるとき）→ 結界の受け止め（あれば）→ 城の被害（0なら負け。城が一度だけ倒れないで残れば続ける）→ 札が燃える（火が残る）→ 返し（あれば。先制でない道はここ。先制の道は敵の攻撃の側の札が燃えるの後） → 城の弓兵の矢（あれば） → 弓兵の矢（あれば） → （空振りなら空振り。でなければ）敵の防御での相殺 → 穴掘り（あれば）→ 軍勢（あれば）→ 兵器への攻撃（あれば。壊れたら壊れた出来事）→ 敵への攻撃（敵の守りを抜ける分 → 防御・穴掘り・軍勢・兵器に当たった残り）
 * （0になったら撃破の出来事を入れて続ける。倒さず子を持つ敵なら生まれた子の出来事が続く）→ 回復 → 親方の直し（あれば）→ 兵器が撃つ（撃つときだけ。勇者の残りが一番先に、続いて結界の残りが受け止める。城の HP が 0 になれば負け）→ 守りの修理（守りがあるとき）→ 全回復。
 * 城が一度だけ倒れない（入力の `endure`）は、穴掘りの直接攻撃・城の被害（先制の道を含む）・兵器の一撃で城の HP が 0 になった直後に `endureFall` を通し、残れば出来事 `endure` を入れて負けにせず、上の順のまま続ける（残る HP を求めるのも使ったかを決めるのも `endureFall` だけ。一度残ると同じ攻防の後の被害では倒れる）。
 * 結界・直しがないときの道・式・出来事は今のまま。
 * 英雄の返し（入力の `riposte`）: 量は `min(riposteAmountOf(riposte, 盾が受けた量), 敵の残りの HP)`。先制でない道は 受け止め → 城の被害（落ちたら負けで返さない。倒れないで残れば返る）→ 札が燃える → 返し → 倒していなければ剣（`strikeEnemy`）。先制の道は 剣 → 倒していなければ 受け止め → 城の被害 → 札が燃える → 返し。先制でない道で返しが倒したら剣は当たりに行かない（矢・空振り・敵の防御との相殺も起きず、穴掘り・軍勢に当たる量と `strikingAttack` は 0、兵器の HP はそのまま）。先制の道で返しが倒したら `strikingAttack` は先に当たった剣の量のまま。どちらも倒した攻防として、生まれた子は 0、兵器は撃たず、全回復・亡者もない（修理・直しは行う）。
 * 分裂の子の数は、その攻防で本体に通った量の合計（返した分・抜ける分・ほかの剣）から求める。先制でない道は剣の後に合計から1回、先制の道は剣の後に生まれた後、返した後に「合計から求めた数 − 生まれた数」を足すので、総数は道で変わらない。
 * 英雄の守り（入力の `heroGuard`）があるときは、勇者の受け止めも当たる順の受け止めも呼ばず（盾・剣・修理の兵は減らない）、石の盾も砕けず、城の被害も起きない。攻撃の合計（敵の攻撃 + 襲う子）が 1 以上なら `guarded` を入れる。
 * 兵器が撃つ攻防では城の HP を減らさず、威力を防いだ量として `siege: true` の `guarded` を入れる（`siege.fired` は真）。防いだ量の合計（頭打ちにしない）から `guardRepairOf` で修理の量（本来の最大 − 今の HP まで＝HP に直せる分 + 最大に戻せる分に収める）を求め、回復と同じ `pushRepair` で城に入れて `guardRepair` を入れる。
 * 守りがないときの道・式・出来事は今のまま。
 * 城の最大 HP（入力の `castleLostMaxHp`）: 印 `deepWound` の行動は、城の被害のうち敵自身の分を減った分に足す（子の分・盾や結界などで止めた分・穴掘りの直接攻撃・兵器の一撃は足さない）。
 * 回復・親方の直し・守りの修理は、この順に `pushRepair`（式は `repairCastle`）を通し、今の最大まで HP を直した余りで減った分を戻す。
 * 倒れないで残れば、残った HP が入る所まで減った分を小さくする（`lostWithin`）。敵を倒したら、剣の側と返しの直後（回復の前）に減った分を 0 にする。
 * 減った分が 0 で印のない攻防の式・出来事は、減った最大 HP がないときと同じ。
 * デスの道（デスの行動で守りがない）: 穴掘りの直接攻撃（あれば）→ 敵の行動 → 敵の防御 → 即死（`death`。剣・盾・修理を 0 とする）→ 襲う子 → （勇者も当たる順も受け止めなし）→ 罠・弓兵・結界 → 城の被害（0 なら負け。倒れないで残れば続ける）→ 札が燃える → 城の弓兵の矢 → 敵の防御での相殺 → 敵への攻撃（矢だけ）→ （修理なし）→ 親方の直し → 兵器（組み合わせない）。先制があれば 即死 の後に `firstStrike` → 矢 → … → 倒せなければ 襲う子 → 罠・弓兵・結界 → 城の被害。結果の子の数に即死した人数を足す（倒した・城が落ちた攻防では足さない。上限は付けない）。
 * 守りの道（デスの行動で英雄の守りがある）: デスは起きない（出来事 `death` なし）。上の守りの道のとおり、攻撃の合計を `guarded` で防ぎ、剣・盾・修理はふつうに働く。
 * 先制（入力の `firstStrike`）の順: 頭（穴掘りの直接攻撃（あれば）→ 魅了（小）→ 敵の行動 → 敵の防御 → 石化）→ `firstStrike` → 自軍の剣が敵へ当たる（矢 → 空振り → 相殺 → 穴掘り（あれば）→ 軍勢（あれば）→ 兵器 → 本体 → 生まれた子 → 撃破。`swordRemain = attack`）→ 倒したら敵の攻撃の側・札が燃えるは起きない。倒せなければ襲う子 → 勇者の受け止め → 受け止め（先制の前の剣の兵の値。先に当たった剣も受け止めに入る）→ 石の盾 → 城の被害（0なら負け。`lose` の前に自軍の側の出来事が並び、結果の `minions` は 0）→ 札が燃える。続く回復・兵器・守りの修理・全回復は同じ。先制でないときの道・式・出来事は今のまま。
 * 城の弓兵（入力の `archer`）は剣の兵の受け止めの後に剣として足す（`swordAttack = 空振りでなければ 剣の兵の残り + 矢`）。敵の防御での相殺・兵器・本体は剣の兵と矢を合わせた量で求める（出来事の量も合わせた量。当たる順は剣の兵が先・矢が後）。
 * 弓兵（入力の `bowmen`）の矢は城の弓兵の矢の後に同じ扱いで剣に足す（敵の守りを抜ける分には入れない）。先制でない道は受け止めで落ちた後の人数、先制の道は落ちる前の人数で打つ（兵器の一撃で落ちる人は、攻撃を済ませている）。
 * 城の弓兵も弓兵もいない（矢が 0 で受ける人もいない）ときの道・式・出来事は、この2つがないときと同じ。
 * @param {BattleInput} input 攻防の入力
 * @returns {BattleCalc} 計算結果
 */
export function computeBattle(input) {
  const { enemyAction, castleMaxHp } = input;
  const petrifyAction = enemyAction.petrify === true;
  const dying = enemyAction.death === true && (input.heroGuard ?? null) === null;
  if (enemyAction.death === true) {
    if (!input.death) throw new Error('デスの行動に即死する兵の入力 death がない');
    if (petrifyAction || enemyAction.bites || input.beguile) {
      throw new Error('デスは石化・首ごとの量・魅了（小）と組み合わせない');
    }
  }
  const beguileAction = input.beguile ?? null;
  if (beguileAction !== null && enemyAction.kind !== 'attack') {
    throw new Error(`魅了（小）はふつうの攻撃のときだけ: ${enemyAction.kind}`);
  }
  if (enemyAction.kind !== 'attack' && enemyAction.kind !== 'windup' && enemyAction.kind !== 'guard') {
    throw new Error(`未知の敵の行動の種類: ${enemyAction.kind}`);
  }
  const ailmentGuard = input.ailmentGuard ?? { left: 0, boss: false };
  let guardsSpent = 0;
  const petrifyGuarded = petrifyAction && guardsAilment(ailmentGuard, 'petrify', input.petrifyCount ?? 0, guardsSpent);
  if (petrifyGuarded) guardsSpent += 1;
  const beguileGuarded = beguileAction !== null && guardsAilment(ailmentGuard, 'beguile', beguiledPeopleOf(beguileAction), guardsSpent);
  if (beguileGuarded) guardsSpent += 1;
  const petrifying = petrifyAction && !petrifyGuarded;
  const beguile = beguileGuarded ? null : beguileAction;
  const attack = petrifying || dying ? 0 : input.attack - (beguile?.troops.attack?.points ?? 0);
  const defense = petrifying || dying ? 0 : input.defense - (beguile?.troops.defense?.points ?? 0);
  const heal = petrifying || dying ? 0 : input.heal - (beguile?.troops.heal?.points ?? 0);
  const pierceInput = input.pierce ?? null;
  const pierce = pierceInput === null ? 0 : pierceInput.total - (beguile === null ? 0 : pierceInput.beguiled);
  const bulwarkInput = input.bulwark ?? null;
  const bulwarkPower = bulwarkInput === null || petrifying || dying ? 0 : bulwarkInput.total - (beguile === null ? 0 : bulwarkInput.beguiled);
  /** このターンに勇者があと受けられる量（敵の攻撃の側で受けた分を引き、兵器の一撃は残りで受ける） */
  let bulwarkLeft = bulwarkPower;
  const burns = input.burns ?? [];
  const columnFires = input.columnFires ?? [];
  /** @type {number[]} この攻防で残った火の列 */
  let litColumns = [];
  const battleParts = input.enemyParts ?? null;
  if (battleParts) {
    if (battleParts.hp.parent + battleParts.hp.child !== input.enemyHp) {
      throw new Error('親と子の HP の合計が敵の HP と違う');
    }
  }
  const siegeInput = input.siege ?? null;
  const partsBefore = battleParts ? { parent: battleParts.hp.parent, child: battleParts.hp.child } : null;
  let castleHp = input.castleHp;
  let castleLost = input.castleLostMaxHp ?? 0;
  let enemyHp = input.enemyHp;
  let endure = input.endure ?? null;
  let endured = false;

  const legionInput = input.legion ?? null;
  let legionAttackers = legionAttackersOf(legionInput, 0);
  const enemyDefense = enemyAction.defense + (beguile?.added.defense ?? 0);
  /** @type {BattleEvent|null} */
  let attackEvent = null;
  /** @type {BattleEvent[]} */
  const events = [];
  /** @type {string[]} */
  const ailmentGuarded = [];
  /**
   * 妨害を防いだことを、並び `ailmentGuarded` と出来事 `ailmentGuard`（本来の出来事の位置）に記録する。
   * @param {string} ailment 防いだ妨害の種類
   * @returns {void}
   */
  const pushGuarded = (/** @type {string} */ ailment) => {
    ailmentGuarded.push(ailment);
    events.push({ type: 'ailmentGuard', amount: 0, ailment });
  };
  /**
   * 札が燃える（敵の攻撃の側の2か所で同じ扱い）。燃える札と残る火を合わせて1回だけ判定し、防げるなら防いで記録する。
   * 防がなければ出来事 `cardBurn`（札があれば）と `columnFire`（火があれば）を入れ、残った火を `litColumns` に入れる。
   * @returns {import('./cardBurn.js').BurnedCard[]} 燃えた札の並び（防いだら空）
   */
  const burnCards = () => {
    if (guardsAilment(ailmentGuard, 'burn', burns.length + columnFires.length, guardsSpent)) {
      guardsSpent += 1;
      pushGuarded('burn');
      return [];
    }
    const cards = burns.slice();
    if (cards.length > 0) events.push({ type: 'cardBurn', amount: cards.length, burns: cards.slice() });
    if (columnFires.length > 0) {
      litColumns = columnFires.slice();
      events.push({ type: 'columnFire', amount: litColumns.length, columns: litColumns.slice() });
    }
    return cards;
  };
  const heroGuard = input.heroGuard ?? null;
  /** @type {Readonly<Record<string, number>>} 城の手前の受け止めの残っている量 */
  let front = { traps: input.traps?.count ?? 0, bowmen: input.bowmen?.count ?? 0, barrier: input.barrier?.amount ?? 0 };
  const strikeFrontOrder = enemyAction.frontOrder ?? frontOrderOf('strike');
  const siegeFrontOrder = frontOrderOf('siege');
  const raidFrontOrder = frontOrderOf('raid');
  const bowmanPower = input.bowmen?.power ?? 0;
  const burrowInput = input.burrow ?? null;
  const raidAmount = burrowRaidAmountOf(burrowInput);
  let burrowGuarded = 0;
  if (raidAmount > 0) {
    if (heroGuard !== null) {
      burrowGuarded = raidAmount;
      events.push({ type: 'guarded', amount: raidAmount, burrow: true });
      events.push({ type: 'burrowRaid', amount: 0, count: burrowInput.raid });
    } else {
      const ahead = absorbFront(raidFrontOrder, front, raidAmount);
      pushFront(events, raidFrontOrder, ahead.taken, { burrow: true });
      front = frontAfter(front, ahead.taken);
      const raidDamage = Math.min(ahead.rest, castleHp);
      events.push({ type: 'burrowRaid', amount: raidDamage, count: burrowInput.raid });
      castleHp -= raidDamage;
      ({ castleHp, castleLost, endure, endured } = fallOnce(endure, endured, { events, castleHp, castleMaxHp, castleLost }));
      if (castleHp === 0) {
        return lostBattle({
          events, raise: input.raise ?? null, blockEvent: null, castleHp, castleLost, enemyHp, endured,
          enemyParts: partsBefore, siege: siegeInput === null ? null : { hp: siegeInput.hp, fired: false },
          strikingAttack: 0, bowmen: front.bowmen, traps: front.traps,
          legion: legionResultOf(legionInput, legionAttackers, 0, false),
          burrow: { hit: 0 }, ailmentGuarded,
        });
      }
    }
  }
  if (beguileGuarded) pushGuarded('beguile');
  if (beguile !== null) events.push({ type: 'beguile', amount: 0, troops: beguile.troops, added: beguile.added });
  if (enemyAction.kind === 'attack') {
    const enemyAttack = (legionInput !== null && legionInput.onslaught ? legionAttackers : enemyAction.amount) + (beguile?.added.amount ?? 0);
    attackEvent = { type: 'enemyAttack', amount: enemyAttack };
    events.push(attackEvent);
  } else if (enemyAction.kind === 'windup') {
    events.push({ type: 'enemyWindup', amount: 0 });
  } else {
    events.push({ type: 'enemyGuard', amount: 0 });
  }
  if (enemyDefense > 0) events.push({ type: 'enemyDefend', amount: enemyDefense });
  if (petrifyGuarded) pushGuarded('petrify');
  if (petrifying) events.push({ type: 'petrify', amount: 0, amounts: { attack: input.attack, defense: input.defense, heal: input.heal } });
  if (dying) {
    events.push({
      type: 'death', amount: input.death.count,
      amounts: { attack: input.attack, defense: input.defense, heal: input.heal },
      dead: { ...input.death.dead },
    });
  }

  const minions = input.minions ?? 0;
  // 当たる順で受け止める剣は、勇者を除いた分（勇者の剣は受け止めに使わない）。
  const pools = { attack: attack - bulwarkPower, defense, heal };
  const archerPower = input.archer?.power ?? 0;
  const raise = input.raise ?? null;

  const firstStrike = input.firstStrike ?? null;
  const strikeBase = { archerPower, pierce, evade: enemyAction.evade, enemyDefense, siegeInput, burrowInput, enemyHp, battleParts, partsBefore, split: input.split };
  const riposte = input.riposte ?? null;
  const strikeTaken = (/** @type {number} */ hp) => takeEnemyStrike({
    events, enemyAction, attackEvent, pools, total: (attackEvent === null ? 0 : attackEvent.amount) + minions, minions, heroGuard, bulwarkLeft, stone: input.stone ?? null, front, frontOrder: strikeFrontOrder, castleHp: hp,
  });
  let absorb, blocked, share, blockEvent, guardedTotal, strike, burned;

  if (firstStrike === null) {
    const taken = strikeTaken(castleHp);
    ({ absorb, blocked, share, blockEvent, guardedTotal } = taken);
    front = frontAfter(front, taken.frontTaken);
    ({ bulwarkLeft } = taken);
    const remainAttack = attack - absorb.taken.attack;
    const bowmenPower = front.bowmen * bowmanPower;
    castleHp -= taken.damage;
    castleLost += taken.maxHpLost;
    ({ castleHp, castleLost, endure, endured } = fallOnce(endure, endured, { events, castleHp, castleMaxHp, castleLost }));
    if (castleHp === 0) {
      return lostBattle({
        events, raise, blockEvent, castleHp, castleLost, enemyHp, endured,
        enemyParts: partsBefore, siege: siegeInput === null ? null : { hp: siegeInput.hp, fired: false },
        strikingAttack: enemyAction.evade ? 0 : remainAttack + archerPower + bowmenPower, bowmen: front.bowmen, traps: front.traps,
        legion: legionResultOf(legionInput, legionAttackers, 0, false),
        burrow: burrowInput === null ? null : { hit: 0 }, ailmentGuarded,
      });
    }
    burned = burnCards();
    const back = riposteBack({ events, riposte, blocked, enemyHp, battleParts, parts: partsBefore });
    strike = back.defeated
      ? { swordAttack: 0, diggerHit: 0, legionHit: 0, siegeHit: 0, siegeHp: siegeInput === null ? 0 : siegeInput.hp, dealt: 0, enemyHp: back.enemyHp, partsAfter: back.parts, born: 0, enemyDefeated: true }
      // 受け止めの後は、抜ける量の上限に勇者の分を数えない（勇者の剣は敵の守りに止められる）。
      : strikeEnemy({ events, swordRemain: remainAttack, legionFront: legionFrontOf(legionInput, false), ...strikeBase, pierce: Math.min(pierce, pools.attack - absorb.taken.attack), bowmenPower, enemyHp: back.enemyHp, partsBefore: back.parts, returned: back.returned });
  } else {
    events.push({ type: 'firstStrike', amount: 0 });
    strike = strikeEnemy({ events, swordRemain: attack, legionFront: legionFrontOf(legionInput, true), ...strikeBase, bowmenPower: front.bowmen * bowmanPower });
    legionAttackers = legionAttackersOf(legionInput, strike.legionHit);
    if (strike.enemyDefeated) {
      absorb = { taken: { attack: 0, defense: 0, heal: 0 }, rest: 0, steps: [] };
      blocked = 0;
      share = { blocked: 0, damage: 0 };
      blockEvent = null;
      guardedTotal = 0;
      burned = [];
    } else {
      // 先に倒した軍勢の兵は攻めてこない（総攻撃の `enemyAttack` の量を、先に倒した後の人数に書き換える）。
      if (attackEvent !== null && legionInput !== null && legionInput.onslaught) {
        attackEvent.amount = legionAttackers + (beguile?.added.amount ?? 0);
      }
      const taken = strikeTaken(castleHp);
      ({ absorb, blocked, share, blockEvent, guardedTotal } = taken);
      front = frontAfter(front, taken.frontTaken);
      ({ bulwarkLeft } = taken);
      castleHp -= taken.damage;
      castleLost += taken.maxHpLost;
      ({ castleHp, castleLost, endure, endured } = fallOnce(endure, endured, { events, castleHp, castleMaxHp, castleLost }));
      if (castleHp === 0) {
        return lostBattle({
          events, raise, blockEvent, castleHp, castleLost, enemyHp: strike.enemyHp, endured,
          enemyParts: strike.partsAfter, siege: siegeInput === null ? null : { hp: strike.siegeHp, fired: false },
          strikingAttack: strike.swordAttack, bowmen: front.bowmen, traps: front.traps,
          legion: legionResultOf(legionInput, legionAttackers, strike.legionHit, false),
          burrow: burrowInput === null ? null : { hit: strike.diggerHit }, ailmentGuarded,
        });
      }
      burned = burnCards();
      const back = riposteBack({ events, riposte, blocked, enemyHp: strike.enemyHp, battleParts, parts: strike.partsAfter });
      const born = back.defeated ? 0 : minionBirths(input.split, strike.dealt + back.returned);
      if (born > strike.born) events.push({ type: 'minionSpawn', amount: born - strike.born });
      strike = { ...strike, enemyHp: back.enemyHp, partsAfter: back.parts, born, enemyDefeated: back.defeated };
    }
  }
  const remainHeal = heal - absorb.taken.heal;
  const { siegeHp, born, enemyDefeated, partsAfter } = strike;
  enemyHp = strike.enemyHp;
  // 敵を倒したら減った最大 HP は戻る（この後の修理は本来の最大まで直せる）。
  if (enemyDefeated && castleLost > 0) {
    events.find((event) => event.type === 'enemyDefeat').maxHpBack = castleLost;
    castleLost = 0;
  }

  let raisedTotal = 0;
  if (raise) {
    const byMinions = enemyDefeated ? 0 : troopDeaths(raise.shield, share.blocked);
    const byStrike = enemyDefeated ? 0 : troopDeaths(raise.shield, blocked) - byMinions;
    if (blockEvent) {
      blockEvent.raisedByMinions = byMinions;
      blockEvent.raised = byStrike;
    }
    raisedTotal = byMinions + byStrike;
  }

  /**
   * 今の城を `amount` だけ直す（回復・親方の直し・守りの修理の3つがここを通る）。
   * @param {'heal'|'mend'|'guardRepair'} type 出来事の種類
   * @param {number} amount 直す量
   * @returns {void}
   */
  const repair = (type, amount) => {
    ({ castleHp, castleLost } = pushRepair(events, type, { hp: castleHp, maxHp: castleMaxHp, lostMaxHp: castleLost }, amount));
  };

  repair('heal', remainHeal);

  const mend = input.mend ?? null;
  if (mend !== null) repair('mend', mend.amount);

  const siegeFire = siegeFireOf(siegeInput, siegeHp, enemyDefeated, castleHp);
  let outcome = /** @type {'lose'|null} */ (null);
  if (siegeFire !== null && heroGuard !== null) {
    guardedTotal += siegeInput.power;
    if (siegeInput.power > 0) events.push({ type: 'guarded', amount: siegeInput.power, siege: true });
  } else if (siegeFire !== null) {
    const bulwark = absorbBulwark(bulwarkLeft, siegeInput.power);
    if (bulwark.taken > 0) events.push({ type: 'bulwarkBlock', amount: bulwark.taken, siege: true });
    const ahead = absorbFront(siegeFrontOrder, front, bulwark.rest);
    pushFront(events, siegeFrontOrder, ahead.taken, { siege: true });
    front = frontAfter(front, ahead.taken);
    const fired = Math.min(siegeFire, ahead.rest);
    castleHp -= fired;
    events.push({ type: 'siegeFire', amount: fired });
    ({ castleHp, castleLost, endure, endured } = fallOnce(endure, endured, { events, castleHp, castleMaxHp, castleLost }));
    if (castleHp === 0) {
      events.push({ type: 'lose', amount: 0 });
      outcome = 'lose';
    }
  }
  if (heroGuard !== null) {
    repair('guardRepair', guardRepairOf(heroGuard, guardedTotal + burrowGuarded, castleMaxHp - castleHp));
  }

  if (outcome === null && !enemyDefeated) {
    const regen = regenAmountOf(enemyAction.regen === true, enemyHp, input.enemyMaxHp);
    if (regen > 0) {
      enemyHp += regen;
      events.push({ type: 'enemyRegen', amount: regen });
    }
  }

  const turncoats = dying && !enemyDefeated ? input.death.count : 0;
  return {
    events, castleHp, castleLostMaxHp: castleLost, enemyHp, enemyDefeated, outcome, endured, burned, columnFires: litColumns, ailmentGuarded, enemyParts: partsAfter, minions: born + raisedTotal + turncoats,
    siege: siegeInput === null ? null : { hp: siegeHp, fired: siegeFire !== null },
    legion: legionResultOf(legionInput, legionAttackers, strike.legionHit, enemyDefeated),
    burrow: burrowInput === null ? null : { hit: strike.diggerHit },
    strikingAttack: strike.swordAttack,
    bowmen: front.bowmen,
    traps: front.traps,
  };
}

/**
 * 城の手前の受け止めの残っている量から、受けた量を引いた組を返す内部の関数（引数は書き換えない）。
 * @param {Readonly<Record<string, number>>} front 残っている量
 * @param {Readonly<Record<string, number>>} taken 受けた量（`absorbFront` の `taken`）
 * @returns {Record<string, number>} 受けた後の残っている量
 */
function frontAfter(front, taken) {
  return Object.fromEntries(Object.entries(front).map(([name, amount]) => [name, amount - taken[name]]));
}

/**
 * 城の手前で受けた量の出来事を、受ける順に `events` へ足す内部の関数（量が 1 以上のものだけ。種類は `FRONT_EVENTS`）。
 * @param {BattleEvent[]} events 出来事の並び（書き足す）
 * @param {readonly string[]} order 受ける順（`frontOrderOf` の値）
 * @param {Readonly<Record<string, number>>} taken 受けた量
 * @param {{ siege?: boolean, burrow?: boolean }} mark 出来事に付ける印
 * @param {Readonly<Record<string, number>>|null} [minions] 受けた量のうち子の分（null・省くと項目 `minions` を付けない）
 * @returns {void}
 */
function pushFront(events, order, taken, mark, minions = null) {
  for (const name of order) {
    if (taken[name] <= 0) continue;
    events.push({ type: FRONT_EVENTS[name], amount: taken[name], ...mark, ...(minions === null ? {} : { minions: minions[name] }) });
  }
}

/**
 * 魅了（小）で奪われる兵の人数の合計（全ゲージのふつうの兵 + 精鋭の数）を返す内部の関数（敵の妨害を防ぐ判定の大きさ）。
 * @param {import('./enemyBeguile.js').BeguileTaken} taken 魅了（小）で奪う兵
 * @returns {number} 人数
 */
function beguiledPeopleOf(taken) {
  return Object.values(taken.troops).reduce((sum, troop) => sum + troop.plain + troop.elites.length, 0);
}

/**
 * 敵の攻撃の側（襲う子 → 勇者の受け止め → 当たる順の受け止め → 守り → 石の盾 → 罠・弓兵・結界 → 城の被害）の出来事を `events` へ足し、受け止めの結果を返す内部の関数。
 * 城の HP は減らさない（受け取った城の HP で頭打ちにした被害 `damage` を返し、減らすのは呼ぶ側）。
 * 出来事の順: `minionAttack`（子が 1 以上）→ `bulwarkBlock`（勇者が受けたとき）→ `block`・`intercept`（受け止めの順）→ `guarded`（守りがあり攻撃の合計が 1 以上）→ `stoneCrack` → `trapHit`（罠が受けたとき）→ `bowmenHit`（弓兵が受けたとき）→ `barrier`（結界が受け止めたとき）→ `castleDamage`。
 * 勇者（残り `bulwarkLeft`）は守りがなければ一番先に受け、当たる順の受け止め・石の盾・子の分の内訳には、残りの量 `rest` と残りの子の数 `restMinions` を使う（`minions` を出来事に付けるかは受ける前の子の数で決める）。
 * 罠・弓兵・結界（`front`。どれも 0 ならなし）は、当たる順の受け止めの残りを城に当たる直前に `frontOrder` の順に量まで受け止める。子の分は子が先に盾を抜け、受ける順（`frontOrder`）→ 城の順に割る（`trapHit`・`bowmenHit`・`barrier`・`castleDamage` の `minions`）。`front` は書き換えない（受けた量 `frontTaken` を引くのは呼ぶ側）。
 * 首ごとの量を持つ行動で守りがないときは `attackEvent.bites` に首ごとの結果を付ける。
 * 勇者が受けた後の残り（`absorbBulwark` の `left`。守りがあるときは受け取った `bulwarkLeft` のまま）は戻り値 `bulwarkLeft` で返し、呼ぶ側は引き算せずにそのまま次に使う。
 * 印 `enemyAction.deepWound` が真で、城の被害のうち敵自身の分（被害 − 子の分）が 1 以上なら、その量を `castleDamage` の `maxHpLost` と戻り値の `maxHpLost` にする（減った分に足すのは呼ぶ側）。
 * @param {{ events: BattleEvent[], enemyAction: BattleInput['enemyAction'], attackEvent: BattleEvent|null, pools: { attack: number, defense: number, heal: number }, total: number, minions: number, heroGuard: import('./heroes.js').HeroGuard|null, bulwarkLeft: number, stone: BattleInput['stone']|null, front: Readonly<Record<string, number>>, frontOrder: readonly string[], castleHp: number }} args 出来事の並び（書き足す）・敵の行動・敵の行動の出来事・受け止める自軍のゲージ・攻撃の合計（敵の攻撃 + 子）・襲う子の数・英雄の守り・勇者があと受けられる量・石の盾・城の手前の受け止めの残っている量・その受ける順・その時点の城の HP
 * @returns {{ absorb: any, blocked: number, damage: number, share: { blocked: number, damage: number }, blockEvent: BattleEvent|null, guardedTotal: number, frontTaken: Record<string, number>, maxHpLost: number, bulwarkLeft: number }} 受け止めの結果・盾が受け止めた量・城の被害・子の分の内訳（城の被害の分）・`block` の出来事（なければ null）・守りが防いだ量・罠と弓兵と結界が受けた量・城の最大 HP が減る量（なければ 0）・勇者がこのターンにあと受けられる量
 */
function takeEnemyStrike({ events, enemyAction, attackEvent, pools, total, minions, heroGuard, bulwarkLeft, stone, front, frontOrder, castleHp }) {
  if (minions > 0) events.push({ type: 'minionAttack', amount: minions });
  const bulwark = heroGuard !== null ? { taken: 0, minions: 0, rest: total, restMinions: minions, left: bulwarkLeft } : absorbBulwark(bulwarkLeft, total, minions);
  if (bulwark.taken > 0) events.push({ type: 'bulwarkBlock', amount: bulwark.taken, ...(minions > 0 ? { minions: bulwark.minions } : {}) });
  const absorb = heroGuard !== null
    ? { taken: { attack: 0, defense: 0, heal: 0 }, rest: 0, steps: [] }
    : enemyAction.bites ? absorbBites(enemyAction.bites, pools, bulwark.taken) : absorbStrike(enemyAction.strikeOrder, pools, bulwark.rest);
  if (enemyAction.bites && heroGuard === null) attackEvent.bites = absorb.heads;
  const blocked = absorb.taken.defense;
  const ahead = absorbFront(frontOrder, front, absorb.rest);
  const damage = Math.min(ahead.rest, castleHp);
  const passed = minionShares(bulwark.restMinions, blocked, damage + (absorb.rest - ahead.rest));
  // 盾を抜けた子の分は、受ける順の前から割り、残りが城の分。
  let minionRest = passed.damage;
  const frontMinions = {};
  for (const name of frontOrder) {
    frontMinions[name] = Math.min(minionRest, ahead.taken[name]);
    minionRest -= frontMinions[name];
  }
  const share = { blocked: passed.blocked, damage: minionRest };
  /** @type {BattleEvent|null} */
  let blockEvent = null;
  for (const step of absorb.steps) {
    if (step.gauge === 'defense') {
      blockEvent = { type: 'block', amount: step.amount, ...(minions > 0 ? { minions: share.blocked } : {}) };
      events.push(blockEvent);
    } else {
      events.push({ type: 'intercept', gauge: step.gauge, amount: step.amount });
    }
  }
  let guardedTotal = 0;
  if (heroGuard !== null && total > 0) {
    guardedTotal = total;
    events.push({ type: 'guarded', amount: total, ...(minions > 0 ? { minions } : {}) });
  }
  const cracked = stone === null || heroGuard !== null ? 0 : Math.min(bulwark.rest, stone.points);
  if (cracked > 0) events.push({ type: 'stoneCrack', gauge: stone.gauge, amount: cracked });
  pushFront(events, frontOrder, ahead.taken, {}, minions > 0 ? frontMinions : null);
  const maxHpLost = enemyAction.deepWound === true ? damage - share.damage : 0;
  if (damage > 0) events.push({ type: 'castleDamage', amount: damage, ...(minions > 0 ? { minions: share.damage } : {}), ...(maxHpLost > 0 ? { maxHpLost } : {}) });
  return { absorb, blocked, damage, share, blockEvent, guardedTotal, frontTaken: ahead.taken, maxHpLost, bulwarkLeft: bulwark.left };
}

/**
 * 自軍の剣が敵へ当たる側（城の弓兵の矢 → 弓兵の矢 → 空振り → 敵の防御での相殺 → 穴掘り（あれば）→ 軍勢（あれば）→ 兵器 → 本体 → 子が生まれる → 撃破）の出来事を `events` へ足し、結果を返す内部の関数。
 * 敵の守りを抜ける量 `pierceAttack = min(pierce, swordRemain)`（空振りは 0。矢は含めない。`swordRemain` は先頭で受け止める勇者の分を含むので、受け止めの後に呼ぶ側は、勇者の分を上限に数えないように `pierce` を勇者を除いた剣の残りで頭打ちにして渡す）は敵の防御・穴掘り・軍勢・兵器に当てず、残り `swordAttack − pierceAttack` だけをこの順に当てる。本体へは `min(pierceAttack, enemyHp)` を先に当て、次にほかの剣の残りを残りの HP まで当てる。親子の敵の分け方は2回通し、2回目は1回目の後の HP で当てる。
 * 空振りの行動では剣の兵と2つの矢を 0 にして当てない（`swordMiss` だけ入る）。
 * 子の数は、先に返した量 `returned`（先制でない道の返し。省くと 0）と本体に当てた量 `dealt` の合計から1回で求める（倒したら 0）。`dealt` は剣が当てた量だけで、返した量を含まない。
 * 出来事の順: `archerShot` → `bowmenShot` → `swordMiss` → `enemyBlock` → `diggerHit`（穴掘りがいるとき）→ `legionHit`（軍勢がいるとき）→ `siegeHit` → `siegeBreak` → `enemyDamage`（`by: 'pierce'`）→ `enemyDamage`（印なし。親子ならどちらも `parts`）→ `minionSpawn` → `enemyDefeat`。
 * @param {{ events: BattleEvent[], swordRemain: number, legionFront: number, archerPower: number, bowmenPower: number, pierce: number, evade: boolean, enemyDefense: number, siegeInput: import('./enemySiege.js').SiegeBattleInput|null, burrowInput: import('./enemyBurrow.js').BurrowBattleInput|null, enemyHp: number, battleParts: import('./enemyParts.js').BattleParts|null, partsBefore: { parent: number, child: number }|null, split: { percent: number }|null|undefined, returned?: number }} args 出来事の並び（書き足す）・前にいる軍勢の人数（`legionFrontOf`。軍勢がなければ 0）・空振りで 0 にする前の剣の兵の残り（先制の順では `swordRemain = attack`、そうでなければ `attack − absorb.taken.attack`）・城の弓兵の矢の量・弓兵の矢の量（呼ぶ時点の人数 × 1人の量）・敵の守りを抜ける兵の強さ（魅了（小）で奪われた分は引いた値）・空振りか・敵の防御・兵器の入力・穴掘りの入力（null で穴掘りなし）・敵の HP・親子の入力・剣が当たる前の親と子の HP・分裂の設定・先に返した量
 * @returns {{ swordAttack: number, diggerHit: number, legionHit: number, siegeHit: number, siegeHp: number, dealt: number, enemyHp: number, partsAfter: any, born: number, enemyDefeated: boolean }} 矢を足した量・穴掘りに当たった量・軍勢に当たった量・兵器に当たった量・兵器の HP・敵に当たった量（抜ける分とほかの剣の合計）・攻防の後の敵の HP・攻防の後の親と子の HP・生まれた子の数・倒したか
 */
function strikeEnemy({ events, swordRemain, legionFront, archerPower, bowmenPower, pierce, evade, enemyDefense, siegeInput, burrowInput, enemyHp, battleParts, partsBefore, split, returned = 0 }) {
  const allSword = swordRemain + archerPower + bowmenPower;
  const swordAttack = evade ? 0 : allSword;
  if (archerPower > 0) events.push({ type: 'archerShot', amount: archerPower });
  if (bowmenPower > 0) events.push({ type: 'bowmenShot', amount: bowmenPower });

  if (evade && allSword > 0) events.push({ type: 'swordMiss', amount: allSword });

  const pierceAttack = evade ? 0 : Math.min(pierce, swordRemain);
  const front = swordAttack - pierceAttack;

  const enemyBlocked = Math.min(front, enemyDefense);
  if (enemyBlocked > 0) events.push({ type: 'enemyBlock', amount: enemyBlocked });

  const diggerHit = diggerHitOf(burrowInput, front - enemyBlocked);
  if (diggerHit > 0) events.push({ type: 'diggerHit', amount: diggerHit });

  const legionHit = legionHitOf(legionFront, front - enemyBlocked - diggerHit);
  if (legionHit > 0) events.push({ type: 'legionHit', amount: legionHit });

  const siegeHit = siegeHitOf(siegeInput, front - enemyBlocked - diggerHit - legionHit);
  const siegeHp = siegeInput === null ? 0 : siegeInput.hp - siegeHit;
  if (siegeHit > 0) events.push({ type: 'siegeHit', amount: siegeHit });
  if (siegeHit > 0 && siegeHp === 0) events.push({ type: 'siegeBreak', amount: 0 });

  const dealtPierce = Math.min(pierceAttack, enemyHp);
  const dealtFront = Math.min(front - enemyBlocked - diggerHit - legionHit - siegeHit, enemyHp - dealtPierce);
  const dealt = dealtPierce + dealtFront;
  const enemyHpAfter = enemyHp - dealt;
  let partsAfter = pushEnemyDamage({ events, battleParts, parts: partsBefore }, dealtPierce, { by: 'pierce' });
  partsAfter = pushEnemyDamage({ events, battleParts, parts: partsAfter }, dealtFront, {});

  const born = enemyHpAfter > 0 ? minionBirths(split, returned + dealt) : 0;
  if (born > 0) events.push({ type: 'minionSpawn', amount: born });

  const enemyDefeated = enemyHpAfter === 0;
  if (enemyDefeated) events.push({ type: 'enemyDefeat', amount: 0 });

  return { swordAttack, diggerHit, legionHit, siegeHit, siegeHp, dealt, enemyHp: enemyHpAfter, partsAfter, born, enemyDefeated };
}

/**
 * 本体に当たった1回分の出来事 `enemyDamage` を `events` へ足し、当たった後の親と子の HP を返す内部の関数（量が 0 以下なら何もしない）。
 * 親子の敵では、渡した（直前の当たりの後の）親と子の HP で分けて、出来事に `parts` を付ける。
 * @param {{ events: BattleEvent[], battleParts: import('./enemyParts.js').BattleParts|null, parts: { parent: number, child: number }|null }} args 出来事の並び（書き足す）・親子の入力・当たる前の親と子の HP
 * @param {number} amount 当たった量
 * @param {{ by?: 'pierce'|'riposte' }} mark 出来事に付ける印
 * @returns {{ parent: number, child: number }|null} 当たった後の親と子の HP
 */
function pushEnemyDamage({ events, battleParts, parts }, amount, mark) {
  if (amount <= 0) return parts;
  if (!battleParts) {
    events.push({ type: 'enemyDamage', amount, ...mark });
    return parts;
  }
  const splitDamage = splitPartDamage({ ...battleParts, hp: parts }, amount);
  events.push({ type: 'enemyDamage', amount, ...mark, parts: splitDamage.damages });
  return splitDamage.after;
}

/**
 * 英雄の返しを敵の本体に当てる内部の関数（返しの出来事を出すのはここだけ。先制の道と先制でない道の両方から呼ぶ）。
 * 量は `min(riposteAmountOf(riposte, blocked), enemyHp)`。0 なら何もしない。`enemyDamage`（`by: 'riposte'`）を足し、敵の HP が 0 になれば続けて `enemyDefeat` を足す。子の数は呼ぶ側が求める。
 * @param {{ events: BattleEvent[], riposte: import('./heroes.js').HeroRiposte|null, blocked: number, enemyHp: number, battleParts: import('./enemyParts.js').BattleParts|null, parts: { parent: number, child: number }|null }} args 出来事の並び（書き足す）・英雄の返し（null で返さない）・盾の兵が受けた量・返す前の敵の HP・親子の入力・返す前の親と子の HP
 * @returns {{ returned: number, enemyHp: number, parts: { parent: number, child: number }|null, defeated: boolean }} 返した量・返した後の敵の HP・返した後の親と子の HP・返しで倒したか
 */
function riposteBack({ events, riposte, blocked, enemyHp, battleParts, parts }) {
  const returned = riposte === null ? 0 : Math.min(riposteAmountOf(riposte, blocked), enemyHp);
  if (returned <= 0) return { returned: 0, enemyHp, parts, defeated: false };
  const partsAfter = pushEnemyDamage({ events, battleParts, parts }, returned, { by: 'riposte' });
  const defeated = enemyHp - returned === 0;
  if (defeated) events.push({ type: 'enemyDefeat', amount: 0 });
  return { returned, enemyHp: enemyHp - returned, parts: partsAfter, defeated };
}

/**
 * 城が落ちたときの結果を作る内部の関数。亡者の入力があれば `block` の亡者の数を 0 にし、出来事 `lose` を足す。
 * 亡者の数えの 0 埋め・`lose` の出来事・結果の値だけを持ち、敵の HP・親子・兵器の HP・`strikingAttack` は渡された「その時点の値」をそのまま結果にする。
 * @param {{ events: BattleEvent[], ailmentGuarded: string[], raise: BattleInput['raise']|null, blockEvent: BattleEvent|null, castleHp: number, castleLost: number, endured: boolean, enemyHp: number, enemyParts: import('./enemyParts.js').EnemyParts|{ parent: number, child: number }|null, siege: import('./enemySiege.js').SiegeBattleResult|null, legion: import('./enemyLegion.js').LegionBattleResult|null, burrow: import('./enemyBurrow.js').BurrowBattleResult|null, strikingAttack: number, bowmen: number, traps: number }} args 出来事の並び（書き足す）・亡者の入力・`block` の出来事（なければ null）・城の HP・城の減った最大 HP・倒れずに残ったか（その時点まで）・敵の HP・親と子の HP・兵器の結果・攻防の後の軍勢・穴掘りの結果（入力がなければ null）・敵に当たりに行けた剣の量・防いだ妨害の並び・その時点の弓兵の人数・その時点の罠の数
 * @returns {BattleCalc} 城が落ちた攻防の結果
 */
function lostBattle({ events, ailmentGuarded, raise, blockEvent, castleHp, castleLost, endured, enemyHp, enemyParts, siege, legion, burrow, strikingAttack, bowmen, traps }) {
  if (raise && blockEvent) {
    blockEvent.raisedByMinions = 0;
    blockEvent.raised = 0;
  }
  events.push({ type: 'lose', amount: 0 });
  return { events, castleHp, castleLostMaxHp: castleLost, enemyHp, enemyDefeated: false, outcome: 'lose', endured, burned: [], columnFires: [], ailmentGuarded, enemyParts, minions: 0, siege, legion, burrow, strikingAttack, bowmen, traps };
}

/**
 * 城を直し、出来事を `events` へ足して、直した後の城の HP と減った最大 HP を返す内部の関数（式は `repairCastle`）。
 * 出来事の量は HP に効いた量で、最大に戻した量が 1 以上なら項目 `maxHpBack` を付ける。どちらも 0 なら足さない。
 * @param {BattleEvent[]} events 出来事の並び（書き足す）
 * @param {'heal'|'mend'|'guardRepair'} type 出来事の種類
 * @param {import('./castleHp.js').Castle} castle その時点の城（書き換えない）
 * @param {number} amount 直す量
 * @returns {{ castleHp: number, castleLost: number }} 直した後の城の HP と減った最大 HP
 */
function pushRepair(events, type, castle, amount) {
  const { hp, lostMaxHp, healed, restored } = repairCastle(castle, amount);
  if (healed > 0 || restored > 0) events.push({ type, amount: healed, ...(restored > 0 ? { maxHpBack: restored } : {}) });
  return { castleHp: hp, castleLost: lostMaxHp };
}

/**
 * 城が一度だけ倒れないの判定と残る HP を決める内部の関数（倒れないの判定と残る HP はここだけで決める）。
 * 城の HP が 0 で `endure` が null でなければ、残る HP `min(castleMaxHp, max(1, floor(castleMaxHp × percent / 100)))` を求め、出来事 `endure`（量は残る HP）を `events` へ足して、残った城の HP・減った最大 HP・使い切った入力（null）・残ったことを返す。残ったときは、残る HP が入る所まで減った分を小さくし（`lostWithin`）、小さくなった量が 1 以上なら `endure` に `maxHpBack` を付ける。そうでなければ受け取った値のまま返す（出来事は足さない）。
 * @param {{ events: BattleEvent[], castleHp: number, castleMaxHp: number, castleLost: number, endure: { percent: number }|null }} args 出来事の並び（書き足す）・被害の後の城の HP・城の本来の最大 HP・城の減った最大 HP・倒れないの入力（なければ null）
 * @returns {{ castleHp: number, castleLost: number, endure: { percent: number }|null, endured: boolean }} 城の HP・減った最大 HP・残りの入力（残ったら null）・この呼び出しで残ったか
 */
function endureFall({ events, castleHp, castleMaxHp, castleLost, endure }) {
  if (castleHp !== 0 || endure === null) return { castleHp, castleLost, endure, endured: false };
  const hp = Math.min(castleMaxHp, Math.max(1, Math.floor((castleMaxHp * endure.percent) / 100)));
  const lost = lostWithin(castleMaxHp, hp, castleLost);
  events.push({ type: 'endure', amount: hp, ...(lost < castleLost ? { maxHpBack: castleLost - lost } : {}) });
  return { castleHp: hp, castleLost: lost, endure: null, endured: true };
}

/**
 * `endureFall` を通し、この攻防でこれまでに残ったかの印（`endured`）に今回の結果を重ねて返す内部の関数（`computeBattle` の4か所の呼び出しを揃えるため。判定は `endureFall` のまま）。
 * @param {{ percent: number }|null} endure 倒れないの入力（残った後・なければ null）
 * @param {boolean} endured これまでに残ったか
 * @param {{ events: BattleEvent[], castleHp: number, castleMaxHp: number, castleLost: number }} args 出来事の並び（書き足す）・被害の後の城の HP・城の本来の最大 HP・城の減った最大 HP
 * @returns {{ castleHp: number, castleLost: number, endure: { percent: number }|null, endured: boolean }} 城の HP・減った最大 HP・残りの入力・これまでに残ったか
 */
function fallOnce(endure, endured, { events, castleHp, castleMaxHp, castleLost }) {
  const fall = endureFall({ events, castleHp, castleMaxHp, castleLost, endure });
  return { castleHp: fall.castleHp, castleLost: fall.castleLost, endure: fall.endure, endured: endured || fall.endured };
}
