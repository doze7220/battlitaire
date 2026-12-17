/**
 * 責務: 攻防（敵の攻撃・防御・振りかぶり、当たる順の受け止め・城の被害・札が燃える・空振り・敵への攻撃・回復・決着。首ごとの噛みつきの受け止めと敵の全回復も）の出来事の並びと結果を求める純粋な計算。
 * 親子の敵では、敵へのダメージを親と子に分けて出し、攻防の後の親と子の HP を返す。攻城兵器の敵では、剣を敵の防御 → 兵器 → 本体の順に当て、修理の後に兵器が撃つ。軍勢を持つ敵では、剣を敵の防御 → 軍勢 → 兵器 → 本体の順に当て、総攻撃で攻めてくる人数（先制で先に倒した分を引く）と攻防の後の軍勢を返す（人数の式は `enemyLegion.js`）。
 * 子（次のターンに持ち越す攻撃のユニット）を持つ敵では、襲う子をふつうの攻撃に上乗せ（子が先）し、生まれる子の数（亡者の敵は死んだ兵の人数を足す）を返す。英雄の守り（敵の攻撃と兵器の一撃を防ぎ、防いだ量の一部で修理）・城の弓兵（剣の兵の後に剣として当たる）・英雄の先制（自軍の剣を敵の攻撃より先に当てる順）・城の結界（受け止めの後の残りと兵器の一撃を城の手前で受け止める）・親方の直し・城が一度だけ倒れない（城の HP が 0 になる攻撃を受けても最大 HP の百分率で残る。判定と残る HP はここだけ）も扱う。
 */

import { guardRepairOf } from './heroes.js';
import { splitPartDamage } from './enemyParts.js';
import { minionBirths, minionShares } from './enemySplit.js';
import { troopDeaths } from './enemyRaise.js';
import { siegeHitOf, siegeFireOf } from './enemySiege.js';
import { absorbStrike } from './enemyStrike.js';
import { absorbBites, regenAmountOf } from './enemyHeads.js';
import { legionFrontOf, legionHitOf, legionAttackersOf, legionResultOf } from './enemyLegion.js';

/**
 * 攻防の計算の入力（すべて0以上の整数）。
 * @typedef {Object} BattleInput
 * @property {number} attack 攻撃ゲージの値
 * @property {number} defense 防御ゲージの値
 * @property {number} heal 修理のゲージ（画面の「修理」。識別子 `heal`）の値
 * @property {{ kind: 'attack'|'windup'|'guard', amount: number, defense: number, strikeOrder: readonly string[], evade: boolean, petrify?: boolean, bites?: import('./enemyHeads.js').BiteTarget[]|null, regen?: boolean }} enemyAction 敵の行動（予告の写し。amount は攻撃の量（振りかぶり・防御だけは 0）、defense はそのターンの防御の量（加算の後）、strikeOrder は攻撃が城より前に当たる自軍のゲージの並び（`attack`・`defense`・`heal` の重ならない並び。既定は [盾]＝今の 盾 → 城）、evade は真ならこのターンは自軍の剣が敵に当たらない（空振り）、petrify は真ならこの攻防の頭に陣地の兵が石像になる（石化。省く・偽は石化でない。真のとき自軍の剣・盾・修理は 0 として計算する）。bites は首ごとの噛む先（`biteTargetsOf` の値。省く・null は首ごとの量を持たない行動。あれば受け止めは `strikeOrder` でなく `absorbBites` で行い、噛む先がゲージの首はそのゲージだけで受け止め、受けきれない分と城を噛む首の量は城に当たる。量の合計は amount と同じ。首ごとの量を持つ行動は、子・亡者・石化・石の盾と組み合わせない）、regen は真ならこの攻防の終わりに敵が全回復する（省く・偽は全回復しない）。行動の属性は予告の行動ごとに決まる値で、仕組みごとの入力（`enemyParts` など）とは別にここへ入れる）
 * @property {number} castleHp 攻防の前の城の HP
 * @property {number} [enemyMaxHp] 敵の最大 HP（`enemyAction.regen` のときの全回復の量に使う。省くと全回復しない）
 * @property {number} castleMaxHp 城の最大 HP
 * @property {number} enemyHp 攻防の前の敵の HP
 * @property {import('./cardBurn.js').BurnedCard[]} [burns] 行動で燃やす札の並び（省くと空。城が落ちたときは燃えない）
 * @property {import('./enemyParts.js').BattleParts|null} [enemyParts] 親子の敵の攻防の前の親と子の HP と当たる順（省く・null は親子でない敵。合計は enemyHp と同じ）
 * @property {number} [minions] この攻防でふつうの攻撃に上乗せして襲う子の数（省くと 0）
 * @property {{ percent: number }|null} [split] 分裂の設定（省く・null は子が生まれない）
 * @property {import('./enemySiege.js').SiegeBattleInput|null} [siege] 攻城兵器の入力（省く・null は兵器がない。あれば剣は敵の防御 → 兵器 → 本体の順に当たり、`fires` なら修理の後に威力の全部が城の被害になる）
 * 例（敵の防御 3・兵器の HP 15）: 剣 10 → 防御 3・兵器 7（残り 8）、剣 25 → 防御 3・兵器 15（壊れる `siegeBreak`）・本体 7。
 * @property {{ gauge: string, points: number }|null} [stone] 石の盾のポイント（省く・null は石像がない。あれば敵の攻撃の合計（敵の攻撃 + 子）のうち、そのポイントまでが石の盾に当たって砕け、出来事 `stoneCrack` になる。石の盾は受け止めに入らず、城の被害は生きた盾だけで決まる）
 * @property {{ shield: import('./enemyRaise.js').TroopPoints, sword: import('./enemyRaise.js').TroopPoints }|null} [raise] 盾・剣の兵のポイントの形（省く・null は亡者を作らない敵。あれば死んだ盾の兵・剣の兵の人数を数えて出来事に出す）
 * @property {import('./enemyBeguile.js').BeguileTaken|null} [beguile] 魅了（小）で攻防の頭に奪われる兵と敵に足す量（省く・null は魅了（小）なし。あれば自軍の各ゲージの量から奪われたゲージのポイントを引き、敵の攻撃・防御に `added` を足す（加算・激昂の倍率はかけない）。`enemyAction.kind` が攻撃のときだけ。石化・首ごとの量・子・亡者・石の盾とは組み合わせない）
 * @property {import('./heroes.js').HeroGuard|null} [heroGuard] 英雄の守り（省く・null は守りなし。あれば敵の攻撃・襲う子・兵器の一撃を受け止めずに防ぎ（盾・剣・修理の兵は減らず、石の盾は砕けず、城の被害もない）、防いだ量の一部で城を修理する。毒・魅了・札が燃えること・石化は今のまま）
 * @property {import('./heroes.js').HeroArcher|null} [archer] 城の弓兵（省く・null は弓兵なし。あれば剣の兵の受け止めの後に、その剣 `power` を剣として足して敵へ当てる。剣のゲージの兵ではないので、魅了（小）で奪われず・石化で 0 にならず・当たる順の受け止めに入らず・英雄の守りがあってもそのまま攻撃する。当たる順は剣の兵が先・弓兵が後。亡者にならない。空振りの行動では剣の兵と同じく空振りする）
 * @property {import('./heroes.js').HeroFirstStrike|null} [firstStrike] 英雄の先制（省く・null は先制でない。あれば自軍の剣（剣の兵・城の弓兵の矢）を敵の攻撃より先に敵へ当て、倒せば敵の攻撃の側（襲う子・受け止め・石の盾・城の被害・札が燃える・兵器が撃つ・全回復）は起きない。倒せなければ敵の攻撃の側が続く。受け止めの量は先制の前の剣の兵の値。魅了（小）・石化は攻防の頭のまま）
 * @property {import('./upgradeBoosts.js').CastleBarrier|null} [barrier] 城の結界（英雄の結界と城のシールドを合わせた量。省く・null は結界なし。あれば当たる順の受け止めの後の残り（敵の攻撃 + 襲う子。子が先）を城に当たる直前に量まで受け止め、残った結界でその攻防の兵器の一撃も受け止める。兵ではないので、魅了（小）で奪われず・石化で 0 にならず・石の盾の砕け方に効かない。余りは持ち越さない。城のシールドは守り・先制と同時にありうる。守りがあると守りが先に防ぐので、結界は敵の攻撃も兵器の一撃も受け止めない。先制で倒せなかったときは、敵の攻撃の側で受け止める）
 * @property {import('./enemyLegion.js').LegionBattleInput|null} [legion] 軍勢の入力（省く・null は軍勢がない。あれば剣は敵の防御 → 軍勢 → 兵器 → 本体の順に当たり、総攻撃のターンは `enemyAttack` の量が攻めてくる人数（`legionAttackersOf`。先制では先に倒した分を引く。先に倒した軍勢の兵は攻めてこない）になる）
 * @property {import('./heroes.js').HeroMend|null} [mend] 城を直す量（省く・null は直さない。あれば回復の直後に量まで城を直す（城の最大 HP まで）。兵ではないので受け止め・魅了（小）・石化に入らない。敵の攻撃で城が落ちた攻防では直らない（兵器の一撃で落ちる攻防では、直した後に撃たれる））
 * @property {{ percent: number }|null} [endure] 城が一度だけ倒れない（省く・null は効き目なし、または使った後。あれば城の HP が 0 になる被害の直後（敵の攻撃の側・兵器の一撃の3か所のどれでも）に1回だけ、最大 HP の `percent`%（切り捨て。最低 1。最大 HP まで）で残り、出来事 `endure` を入れる。残った攻防は早く返らず、今までどおりの順で続く。入力を作るのは `upgradeBoosts.js` の `castleEndureOf`）
 */

/**
 * 攻防で起きた出来事。量は実際に変わった値。
 * `block`・`castleDamage`・`cardBurn`・`enemyDefend`・`enemyBlock`・`enemyDamage`・`heal` は量が0のとき並びに入らない（敵の行動 `enemyAttack`／`enemyWindup`／`enemyGuard` は必ず1つ入る）。
 * `minionAttack`（襲う子の数）は子が 1 以上のとき敵の攻撃の側（と敵の防御）の直後に、`minionSpawn`（生まれた子の数）は 1 以上のとき `enemyDamage` の直後に入る（倒した攻防では入らない）。
 * `legionHit`（軍勢に当たった剣の量。1 ポイントで 1 人）は `enemyBlock` の後・`siegeHit` の前に、量が 1 以上のとき入る（先制の攻防でも同じ位置）。
 * `siegeHit`（兵器に当たった剣の量）は `enemyBlock` の後（軍勢がいれば `legionHit` の後）に、`siegeBreak`（兵器が壊れた。量 0）は兵器の HP が当たりで 0 になったときだけ `siegeHit` の直後に入る。
 * `siegeFire`（兵器が城に与えた被害の量。結界が残っていれば結界が受け止めた後の城の被害で、0 のこともある）は修理の後に撃つとき必ず入り、城の HP が 0 になれば続けて `lose` が入る（本体を倒した・兵器を壊した攻防では撃たない）。
 * `enemyWindup`（敵の振りかぶり）・`enemyGuard`（敵の防御だけの行動）は量 0 で必ず入る（防御の量は続く `enemyDefend`）。`enemyDefeat` は敵の HP が 0 になったとき（量 0）に入る。
 * `enemyBlock` の量は自軍の攻撃の量（城の弓兵の矢を含む）と敵の防御の量の小さい方。`siegeHit`・`enemyDamage`・`swordMiss` の量も弓兵の矢を含む。
 * `archerShot`（城の弓兵の矢の量）は入力 `archer` の剣が 1 以上で城が落ちなかったとき、`cardBurn` の後・`swordMiss` の前に入る（空振りの行動でも入る）。先制の攻防では `firstStrike` の直後に入り、敵の攻撃で城が落ちた攻防でも入る（`lose` の前に並ぶ）。
 * `petrify`（石化。項目 `amounts`）は石化の行動のとき敵の行動・敵の防御の直後に必ず1つ入る（兵が 0 でも入る）。石化の攻防では自軍の剣・盾・修理を 0 として計算するので、`block`・`heal` は入らず、弓兵がいなければ `enemyBlock`・`enemyDamage` も入らない（弓兵は石にならない）。
 * `stoneCrack`（砕けた石の盾のポイント。`gauge`・量）は入力 `stone` があり攻撃の合計が 1 以上のとき、受け止め（`block`・`intercept`）の後・城の被害の前に入る（量は min(攻撃の合計, 石の盾のポイント)）。
 * `enemyAttack` は、首ごとの量を持つ行動のときだけ項目 `bites`（`absorbBites` の `heads` の写し。首ごとの噛む先・量・受け止めた量・城へ行った量）を持つ。
 * `enemyRegen`（全回復で増えた敵の HP）は、全回復の行動で城が落ちず敵も倒れなかったとき、並びの最後に入る（城が落ちた攻防・倒した攻防では入らない）。
 * `intercept`（盾以外のゲージによる受け止め。`gauge` と量）は、当たる順に盾以外を持つ行動だけが並びの順に `block` と同じ位置に入る。`swordMiss`（空振りした剣の量）は空振りの行動で剣が残るとき `cardBurn` の後に入る（先制の攻防では `archerShot` の後に入り、`cardBurn` の前）。
 * `beguile`（魅了（小）。項目 `troops`・`added`。量 0）は入力 `beguile` があるとき並びの先頭に1つ入る（入力の写し）。続く `enemyAttack`・`enemyDefend` の量は `added` を足した後の量。
 * `guarded`（防いだ量。`minions` は子の分）は守りがあり攻撃の合計が 1 以上のとき受け止めの位置に入る（`block`・`intercept`・`stoneCrack`・`castleDamage` は入らない）。量は盾などで受け止める前の量（兵器は威力。城の HP で頭打ちにしない）。
 * 兵器が撃つ攻防では `siegeFire` の代わりに `siege: true` の `guarded` が入る（量 1 以上のとき）。`guardRepair`（修理した量）は 1 以上のとき兵器の後・`enemyRegen` の前に入る。
 * `firstStrike`（先制。量 0）は入力 `firstStrike` があるとき、敵の行動・敵の防御・石化の直後に1つだけ入る（演出が先制の順を見分ける印）。先制の攻防では続けて `archerShot`・`swordMiss`・`enemyBlock`・`legionHit`・`siegeHit`・`siegeBreak`・`enemyDamage`・`minionSpawn`・`enemyDefeat` が並び、倒せなかったときだけ `minionAttack`・`block`・`intercept`・`guarded`・`stoneCrack`・`castleDamage`・`cardBurn` が続く（倒した攻防では入らない）。`enemyAttack`・`enemyDefend` は倒した攻防でも頭に入る（予告の量。当たらない）。城が落ちた先制の攻防では `cardBurn` は並ばず、`minionAttack`・`block`・`intercept`・`guarded`・`stoneCrack`・`castleDamage` までの後に `lose` が入る（`enemyBlock` の `raised` は 0）。
 * `barrier`（結界が受け止めた量。量 1 以上のときだけ入る）は、敵の攻撃の分が `stoneCrack` の後・`castleDamage` の前に入り（`minions` は子の分）、兵器の一撃の分は `siege: true` で `siegeFire` の直前に入る。
 * `mend`（親方が城を直した量。1 以上のときだけ）は `heal` の直後・兵器が撃つ前に入る。
 * `endure`（城が一度だけ倒れないで残った HP。量は残った HP）は、城の HP が 0 になった被害（`castleDamage`・`siegeFire`）の直後に1回だけ入る（`lose` は入らず、攻防は続く）。
 * @typedef {Object} BattleEvent
 * @property {'barrier'|'mend'|'guarded'|'guardRepair'|'beguile'|'enemyAttack'|'enemyDefend'|'enemyWindup'|'enemyGuard'|'block'|'intercept'|'swordMiss'|'archerShot'|'castleDamage'|'cardBurn'|'enemyBlock'|'enemyDamage'|'enemyDefeat'|'heal'|'lose'|'minionAttack'|'minionSpawn'|'legionHit'|'siegeHit'|'siegeBreak'|'siegeFire'|'petrify'|'stoneCrack'|'enemyRegen'|'firstStrike'|'endure'} type 出来事の種類
 * @property {Object<string, import('./enemyBeguile.js').BeguileTroop>} [troops] 奪われた兵（`beguile` のときだけ。入力の値）
 * @property {{ amount: number, defense: number }} [added] 敵の攻撃・防御に足した量（`beguile` のときだけ。入力の値）
 * @property {number} amount 量（`enemyWindup`・`enemyGuard`・`lose`・`enemyDefeat`・`petrify` は 0。`enemyRegen` は増えた HP。`endure` は残った HP。`cardBurn` は燃えた枚数。`stoneCrack` は砕けたポイント）
 * @property {{ attack: number, defense: number, heal: number }} [amounts] 石になった自軍の剣・盾・修理の量（`petrify` のときだけ。入力の値。0 もそのまま）
 * @property {Array<{ head: number, aim: string, target: string, amount: number, taken: number, castle: number }>} [bites] 首ごとの結果（`enemyAttack` で首ごとの量を持つ行動のときだけ。`taken + castle = amount`）
 * @property {string} [gauge] 受け止めたゲージの識別子（`intercept` のときは `attack`・`heal`。`stoneCrack` は砕けた石の盾のゲージ）
 * @property {import('./cardBurn.js').BurnedCard[]} [burns] 燃えた札の並び（`cardBurn` のときだけ）
 * @property {import('./enemyParts.js').PartDamage[]} [parts] 親と子に当たった量（当たる順。`enemyDamage` で親子の敵のときだけ。量の合計は amount）
 * @property {boolean} [siege] 兵器の一撃を防いだ・受け止めた（`guarded`・`barrier` のとき。真のとき）
 * @property {number} [minions] `block`・`castleDamage`・`guarded`・`barrier` のうち子の分（`minionAttack` がある攻防だけ。0 のこともある。子が先）
 * @property {number} [raisedByMinions] `block` のうち、亡者との相打ちで死んで亡者になる盾の兵の人数（入力の `raise` があるときだけ。倒した・城が落ちた攻防では 0）
 * @property {number} [raised] `block`・`enemyBlock` のうち、敵自身の攻撃・防御で死んで亡者になる兵の人数（入力の `raise` があるときだけ。`block` では亡者との相打ちの分を含まない。倒した・城が落ちた攻防では 0）
 */

/**
 * 攻防の計算結果。
 * @typedef {Object} BattleCalc
 * @property {BattleEvent[]} events 出来事の並び（起きた順）
 * @property {number} castleHp 攻防の後の城の HP
 * @property {number} enemyHp 攻防の後の敵の HP（城が落ちた攻防は入力のまま。先制の攻防では先に当たった後の値）
 * @property {boolean} enemyDefeated このフェーズで敵の HP が 0 になったか（負けでは false）
 * @property {'lose'|null} outcome 決着（城が落ちたら 'lose'、そうでなければ null。敵を倒しただけなら null）
 * @property {import('./cardBurn.js').BurnedCard[]} burned 実際に燃えた札の並び（城が落ちて負けで終わったときは空）
 * @property {import('./enemyParts.js').EnemyParts|null} enemyParts 攻防の後の親と子の HP（城が落ちた攻防は入力のまま。先制の攻防では先に当たった後の値。親子でない敵は null）
 * @property {number} minions 攻防の後の子の数（その攻防で生まれた数と、亡者の敵では亡者になった兵の人数。倒した攻防・生まれない敵は 0。敵の攻撃で城が落ちた攻防も 0（先制で `minionSpawn` が並んでいても 0）。兵器の一撃（`siegeFire`）で城が落ちた攻防は、生まれた数と亡者の人数がそのまま入る）
 * @property {import('./enemySiege.js').SiegeBattleResult|null} siege 攻防の後の兵器の HP と撃ったか（入力の `siege` がなければ null。敵の攻撃で城が落ちた攻防は入力のまま・撃っていない。先制の攻防では先に当たった後の HP）
 * @property {import('./enemyLegion.js').LegionBattleResult|null} legion 攻防の後の軍勢の人数と剣が当たった量（入力の `legion` がなければ null。人数の式は `legionResultOf`）
 * @property {boolean} endured この攻防で城が倒れずに残ったか（`endureFall` が働いた。残った後に同じ攻防で倒れても真）
 * @property {number} strikingAttack 敵に当たりに行けた剣の量（入力の攻撃から、当たる順の受け止めで倒れた剣と、空振りの剣を除いた量に、城の弓兵の矢（入力の `archer` の剣。空振りでは 0）を足した量。石化の攻防では弓兵の矢だけ。弓兵がいないふつうの敵では入力の攻撃と同じ。城が落ちた攻防も同じ式の値。先制の攻防では受け止めの前の剣の量 + 矢）
 */

/**
 * 攻防を計算する。引数は書き換えない。余った防御は消える。
 * 敵の防御の余りも消える（防御を持ち越す敵の余りは、`enemyBattle.js` の `AFTER_BATTLE` の行 `defenseStock` が出来事から求める。式は `enemyStock.js` の `stockAfterBattle`。この計算は変えない）。未知の敵の行動の種類は Error を投げる。親子の敵（入力の `enemyParts`）の親と子の合計が敵の HP と違うときも Error を投げる。
 * 子は自軍の剣では消せない（剣は敵にだけ当たる）。
 * 入力の `raise` があるときは、前から使ったポイントで使い切られた兵の人数を数え（`troopDeaths`）、出来事 `block`（`raisedByMinions`・`raised`）と `enemyBlock`（`raised`）に付ける。
 * 倒した・城が落ちた攻防では 0 にする。量 0 で並びに入らない出来事には付かない。合計の量の式は変えない。
 * 本体に当たった剣・使われなかった兵・修理・金貨は亡者にならない。
 * 敵の種類や識別子では分岐しない（設定を渡すだけ）。1体のポイントを知らない（量はポイントのまま）。
 * 倒したのは親と子の合計が 0 のときの1回だけで、親だけ・子だけが 0 になっても `enemyDefeat`・倒した数・点は数えない。
 * 攻撃（と襲う子）は、行動の当たる順 `strikeOrder` の並びに沿って自軍のゲージが順に受け止め（`absorbStrike`）、残りだけが城に当たる。盾の受け止めは `block`、盾以外は `intercept`。
 * 受け止められた剣・修理はその分だけ減り、残りだけがあとの敵への攻撃・回復に使われる。盾が並びになければ使われない。子の分・亡者は盾の受け止めで数える（当たる順に盾以外を持つ行動との組み合わせは今はない）。
 * 首ごとの量を持つ行動（入力の `enemyAction.bites`）は、`absorbStrike` の代わりに `absorbBites` で受け止め、出来事 `enemyAttack` に `bites` を付ける（受け止めた後の `block`・`intercept`・城の被害・残りの剣と修理の求め方は同じ）。
 * 全回復（入力の `enemyAction.regen`）は、修理・兵器の後に城が落ちず敵が倒れていないとき、敵の HP を最大 HP まで戻し、出来事 `enemyRegen` を最後に入れる。
 * 空振りの行動（入力の `evade`）では、受け止めの後に残った剣（先制の攻防では受け止めの前の剣）が 1 以上なら `swordMiss` を入れ、敵の防御での相殺・兵器への攻撃・敵への攻撃・撃破は起きない（修理と兵器の砲撃は今のとおり）。
 * 魅了（小）（入力の `beguile`）は攻防の頭に陣地の兵を奪う。奪われたゲージのポイントを自軍の剣・盾・修理から引き、`added` を敵の攻撃・防御に足す（足した後の量で以降の計算に乗る。加算・激昂の倍率はかけない）。`enemyAction.kind` が攻撃でなければ Error。
 * 軍勢（入力の `legion`）は敵の防御の次に剣を受ける（`legionHit`。前にいる人数は `legionFrontOf`、先制でない攻防は総攻撃で出た兵を除く）。総攻撃で攻めてくる人数 `legionAttackers` は `legionAttackersOf` の2か所の呼び出しだけから取り（頭は先に当たった量 0、先制の道は `strike.legionHit`）、攻防の後の軍勢は `legionResultOf` を呼ぶだけで、ここで人数を引き算しない・出来事の量から読み直さない。
 * 順序: 魅了（小）（あれば）→ 敵の行動（攻撃か振りかぶりか防御だけ）→ 敵の防御（量があれば）→ 石化（石化の行動のとき）→ 襲う子（あれば。ふつうの攻撃に上乗せし、盾の兵・城には子が先）→ 当たる順の受け止め → 石の盾が砕ける（石像があるとき）→ 結界の受け止め（あれば）→ 城の被害（0なら負け。城が一度だけ倒れないで残れば続ける）→ 札が燃える → 城の弓兵の矢（あれば） → （空振りなら空振り。でなければ）敵の防御での相殺 → 軍勢（あれば）→ 兵器への攻撃（あれば。壊れたら壊れた出来事）→ 敵への攻撃（防御・軍勢・兵器に当たった残り）
 * （0になったら撃破の出来事を入れて続ける。倒さず子を持つ敵なら生まれた子の出来事が続く）→ 回復 → 親方の直し（あれば）→ 兵器が撃つ（撃つときだけ。結界の残りが先に受け止める。城の HP が 0 になれば負け）→ 守りの修理（守りがあるとき）→ 全回復。
 * 城が一度だけ倒れない（入力の `endure`）は、城の被害・兵器の一撃で城の HP が 0 になった直後に `endureFall` を通し、残れば出来事 `endure` を入れて負けにせず、上の順のまま続ける（残る HP を求めるのも使ったかを決めるのも `endureFall` だけ。一度残ると同じ攻防の後の被害では倒れる）。
 * 結界・直しがないときの道・式・出来事は今のまま。
 * 英雄の守り（入力の `heroGuard`）があるときは、当たる順の受け止めを呼ばず（盾・剣・修理の兵は減らない）、石の盾も砕けず、城の被害も起きない。攻撃の合計（敵の攻撃 + 襲う子）が 1 以上なら `guarded` を入れる。
 * 兵器が撃つ攻防では城の HP を減らさず、威力を防いだ量として `siege: true` の `guarded` を入れる（`siege.fired` は真）。防いだ量の合計（頭打ちにしない）から `guardRepairOf` で修理の量（城の最大 HP までに収める）を求め、1 以上なら城の HP に足して `guardRepair` を入れる。
 * 守りがないときの道・式・出来事は今のまま。
 * 先制（入力の `firstStrike`）の順: 頭（魅了（小）→ 敵の行動 → 敵の防御 → 石化）→ `firstStrike` → 自軍の剣が敵へ当たる（矢 → 空振り → 相殺 → 軍勢（あれば）→ 兵器 → 本体 → 生まれた子 → 撃破。`swordRemain = attack`）→ 倒したら敵の攻撃の側・札が燃えるは起きない。倒せなければ襲う子 → 受け止め（先制の前の剣の兵の値。先に当たった剣も受け止めに入る）→ 石の盾 → 城の被害（0なら負け。`lose` の前に自軍の側の出来事が並び、結果の `minions` は 0）→ 札が燃える。続く回復・兵器・守りの修理・全回復は同じ。先制でないときの道・式・出来事は今のまま。
 * 城の弓兵（入力の `archer`）は剣の兵の受け止めの後に剣として足す（`swordAttack = 空振りでなければ 剣の兵の残り + 矢`）。敵の防御での相殺・兵器・本体は剣の兵と矢を合わせた量で求める（出来事の量も合わせた量。当たる順は剣の兵が先・矢が後）。
 * 亡者の数え（入力の `raise`）の剣の兵の死は剣の兵の分だけで数え、弓兵は亡者にならない。弓兵がいない（矢が 0）ときの道・式・出来事は今のまま。
 * @param {BattleInput} input 攻防の入力
 * @returns {BattleCalc} 計算結果
 */
export function computeBattle(input) {
  const { enemyAction, castleMaxHp } = input;
  const petrifying = enemyAction.petrify === true;
  const beguile = input.beguile ?? null;
  if (beguile !== null && enemyAction.kind !== 'attack') {
    throw new Error(`魅了（小）はふつうの攻撃のときだけ: ${enemyAction.kind}`);
  }
  const attack = petrifying ? 0 : input.attack - (beguile?.troops.attack?.points ?? 0);
  const defense = petrifying ? 0 : input.defense - (beguile?.troops.defense?.points ?? 0);
  const heal = petrifying ? 0 : input.heal - (beguile?.troops.heal?.points ?? 0);
  const burns = input.burns ?? [];
  const battleParts = input.enemyParts ?? null;
  if (battleParts) {
    if (battleParts.hp.parent + battleParts.hp.child !== input.enemyHp) {
      throw new Error('親と子の HP の合計が敵の HP と違う');
    }
  }
  const siegeInput = input.siege ?? null;
  const partsBefore = battleParts ? { parent: battleParts.hp.parent, child: battleParts.hp.child } : null;
  let castleHp = input.castleHp;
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
  if (beguile !== null) events.push({ type: 'beguile', amount: 0, troops: beguile.troops, added: beguile.added });
  if (enemyAction.kind === 'attack') {
    const enemyAttack = (legionInput !== null && legionInput.onslaught ? legionAttackers : enemyAction.amount) + (beguile?.added.amount ?? 0);
    attackEvent = { type: 'enemyAttack', amount: enemyAttack };
    events.push(attackEvent);
  } else if (enemyAction.kind === 'windup') {
    events.push({ type: 'enemyWindup', amount: 0 });
  } else if (enemyAction.kind === 'guard') {
    events.push({ type: 'enemyGuard', amount: 0 });
  } else {
    throw new Error(`未知の敵の行動の種類: ${enemyAction.kind}`);
  }
  if (enemyDefense > 0) events.push({ type: 'enemyDefend', amount: enemyDefense });
  if (petrifying) events.push({ type: 'petrify', amount: 0, amounts: { attack: input.attack, defense: input.defense, heal: input.heal } });

  const minions = input.minions ?? 0;
  const pools = { attack, defense, heal };
  const heroGuard = input.heroGuard ?? null;
  const barrier = input.barrier?.amount ?? 0;
  const archerPower = input.archer?.power ?? 0;
  const raise = input.raise ?? null;

  const firstStrike = input.firstStrike ?? null;
  const strikeBase = { archerPower, evade: enemyAction.evade, enemyDefense, siegeInput, enemyHp, battleParts, partsBefore, split: input.split };
  const strikeTaken = (/** @type {number} */ hp) => takeEnemyStrike({
    events, enemyAction, attackEvent, pools, total: (attackEvent === null ? 0 : attackEvent.amount) + minions, minions, heroGuard, stone: input.stone ?? null, barrier, castleHp: hp,
  });
  let absorb, blocked, share, blockEvent, guardedTotal, strike, burned;
  let barrierTaken = 0;

  if (firstStrike === null) {
    const taken = strikeTaken(castleHp);
    ({ absorb, blocked, share, blockEvent, guardedTotal, barrierTaken } = taken);
    const remainAttack = attack - absorb.taken.attack;
    castleHp -= taken.damage;
    ({ castleHp, endure, endured } = fallOnce(endure, endured, { events, castleHp, castleMaxHp }));
    if (castleHp === 0) {
      return lostBattle({
        events, raise, blockEvent, enemyBlockEvent: null, castleHp, enemyHp, endured,
        enemyParts: partsBefore, siege: siegeInput === null ? null : { hp: siegeInput.hp, fired: false },
        strikingAttack: enemyAction.evade ? 0 : remainAttack + archerPower,
        legion: legionResultOf(legionInput, legionAttackers, 0, false),
      });
    }
    burned = burns.slice();
    if (burned.length > 0) events.push({ type: 'cardBurn', amount: burned.length, burns: burned.slice() });
    strike = strikeEnemy({ events, swordRemain: remainAttack, legionFront: legionFrontOf(legionInput, false), ...strikeBase });
  } else {
    events.push({ type: 'firstStrike', amount: 0 });
    strike = strikeEnemy({ events, swordRemain: attack, legionFront: legionFrontOf(legionInput, true), ...strikeBase });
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
      ({ absorb, blocked, share, blockEvent, guardedTotal, barrierTaken } = taken);
      castleHp -= taken.damage;
      ({ castleHp, endure, endured } = fallOnce(endure, endured, { events, castleHp, castleMaxHp }));
      if (castleHp === 0) {
        return lostBattle({
          events, raise, blockEvent, enemyBlockEvent: strike.enemyBlockEvent, castleHp, enemyHp: strike.enemyHp, endured,
          enemyParts: strike.partsAfter, siege: siegeInput === null ? null : { hp: strike.siegeHp, fired: false },
          strikingAttack: strike.swordAttack,
          legion: legionResultOf(legionInput, legionAttackers, strike.legionHit, false),
        });
      }
      burned = burns.slice();
      if (burned.length > 0) events.push({ type: 'cardBurn', amount: burned.length, burns: burned.slice() });
    }
  }
  const remainHeal = heal - absorb.taken.heal;
  const { swordTroops, enemyBlocked, enemyBlockEvent, siegeHp, born, enemyDefeated, partsAfter } = strike;
  enemyHp = strike.enemyHp;

  let raisedTotal = 0;
  if (raise) {
    const byMinions = enemyDefeated ? 0 : troopDeaths(raise.shield, share.blocked);
    const byStrike = enemyDefeated ? 0 : troopDeaths(raise.shield, blocked) - byMinions;
    const bySword = enemyDefeated ? 0 : troopDeaths(raise.sword, Math.min(enemyBlocked, swordTroops));
    if (blockEvent) {
      blockEvent.raisedByMinions = byMinions;
      blockEvent.raised = byStrike;
    }
    if (enemyBlockEvent) enemyBlockEvent.raised = bySword;
    raisedTotal = byMinions + byStrike + bySword;
  }

  const healed = Math.min(remainHeal, castleMaxHp - castleHp);
  castleHp += healed;
  if (healed > 0) events.push({ type: 'heal', amount: healed });

  const mend = input.mend ?? null;
  const mended = mend === null ? 0 : Math.min(mend.amount, castleMaxHp - castleHp);
  castleHp += mended;
  if (mended > 0) events.push({ type: 'mend', amount: mended });

  const barrierLeft = barrier - barrierTaken;
  const siegeFire = siegeFireOf(siegeInput, siegeHp, enemyDefeated, castleHp);
  let outcome = /** @type {'lose'|null} */ (null);
  if (siegeFire !== null && heroGuard !== null) {
    guardedTotal += siegeInput.power;
    if (siegeInput.power > 0) events.push({ type: 'guarded', amount: siegeInput.power, siege: true });
  } else if (siegeFire !== null) {
    const siegeBarrier = Math.min(siegeInput.power, barrierLeft);
    if (siegeBarrier > 0) events.push({ type: 'barrier', amount: siegeBarrier, siege: true });
    const fired = Math.min(siegeFire, siegeInput.power - siegeBarrier);
    castleHp -= fired;
    events.push({ type: 'siegeFire', amount: fired });
    ({ castleHp, endure, endured } = fallOnce(endure, endured, { events, castleHp, castleMaxHp }));
    if (castleHp === 0) {
      events.push({ type: 'lose', amount: 0 });
      outcome = 'lose';
    }
  }
  if (heroGuard !== null) {
    const repaired = guardRepairOf(heroGuard, guardedTotal, castleMaxHp - castleHp);
    castleHp += repaired;
    if (repaired > 0) events.push({ type: 'guardRepair', amount: repaired });
  }

  if (outcome === null && !enemyDefeated) {
    const regen = regenAmountOf(enemyAction.regen === true, enemyHp, input.enemyMaxHp);
    if (regen > 0) {
      enemyHp += regen;
      events.push({ type: 'enemyRegen', amount: regen });
    }
  }

  return {
    events, castleHp, enemyHp, enemyDefeated, outcome, endured, burned, enemyParts: partsAfter, minions: born + raisedTotal,
    siege: siegeInput === null ? null : { hp: siegeHp, fired: siegeFire !== null },
    legion: legionResultOf(legionInput, legionAttackers, strike.legionHit, enemyDefeated),
    strikingAttack: strike.swordAttack,
  };
}

/**
 * 敵の攻撃の側（襲う子 → 当たる順の受け止め → 守り → 石の盾 → 城の被害）の出来事を `events` へ足し、受け止めの結果を返す内部の関数。
 * 城の HP は減らさない（受け取った城の HP で頭打ちにした被害 `damage` を返し、減らすのは呼ぶ側）。
 * 出来事の順: `minionAttack`（子が 1 以上）→ `block`・`intercept`（受け止めの順）→ `guarded`（守りがあり攻撃の合計が 1 以上）→ `stoneCrack` → `barrier`（結界が受け止めたとき）→ `castleDamage`。
 * 結界（`barrier`。0 で結界なし）は、当たる順の受け止めの残りを城に当たる直前に量まで受け止める。子の分は子が先に盾を抜け、結界 → 城の順に割る（`barrier` の `minions` と `castleDamage` の `minions`）。結界が 0 のときは今と同じ値。
 * 首ごとの量を持つ行動で守りがないときは `attackEvent.bites` に首ごとの結果を付ける。
 * @param {{ events: BattleEvent[], enemyAction: BattleInput['enemyAction'], attackEvent: BattleEvent|null, pools: { attack: number, defense: number, heal: number }, total: number, minions: number, heroGuard: import('./heroes.js').HeroGuard|null, stone: BattleInput['stone']|null, barrier: number, castleHp: number }} args 出来事の並び（書き足す）・敵の行動・敵の行動の出来事・受け止める自軍のゲージ・攻撃の合計（敵の攻撃 + 子）・襲う子の数・英雄の守り・石の盾・結界の量・その時点の城の HP
 * @returns {{ absorb: any, blocked: number, damage: number, share: { blocked: number, damage: number }, blockEvent: BattleEvent|null, guardedTotal: number, barrierTaken: number }} 受け止めの結果・盾が受け止めた量・城の被害・子の分の内訳（城の被害の分）・`block` の出来事（なければ null）・守りが防いだ量・結界が受け止めた量
 */
function takeEnemyStrike({ events, enemyAction, attackEvent, pools, total, minions, heroGuard, stone, barrier, castleHp }) {
  if (minions > 0) events.push({ type: 'minionAttack', amount: minions });
  const absorb = heroGuard !== null
    ? { taken: { attack: 0, defense: 0, heal: 0 }, rest: 0, steps: [] }
    : enemyAction.bites ? absorbBites(enemyAction.bites, pools) : absorbStrike(enemyAction.strikeOrder, pools, total);
  if (enemyAction.bites && heroGuard === null) attackEvent.bites = absorb.heads;
  const blocked = absorb.taken.defense;
  const barrierTaken = Math.min(absorb.rest, barrier);
  const damage = Math.min(absorb.rest - barrierTaken, castleHp);
  const passed = minionShares(minions, blocked, damage + barrierTaken);
  const barrierMinions = Math.min(passed.damage, barrierTaken);
  const share = { blocked: passed.blocked, damage: passed.damage - barrierMinions };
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
  const cracked = stone === null || heroGuard !== null ? 0 : Math.min(total, stone.points);
  if (cracked > 0) events.push({ type: 'stoneCrack', gauge: stone.gauge, amount: cracked });
  if (barrierTaken > 0) events.push({ type: 'barrier', amount: barrierTaken, ...(minions > 0 ? { minions: barrierMinions } : {}) });
  if (damage > 0) events.push({ type: 'castleDamage', amount: damage, ...(minions > 0 ? { minions: share.damage } : {}) });
  return { absorb, blocked, damage, share, blockEvent, guardedTotal, barrierTaken };
}

/**
 * 自軍の剣が敵へ当たる側（矢 → 空振り → 敵の防御での相殺 → 軍勢（あれば）→ 兵器 → 本体 → 子が生まれる → 撃破）の出来事を `events` へ足し、結果を返す内部の関数。
 * 空振りの行動では剣の兵と矢を 0 にして当てない（`swordMiss` だけ入る）。
 * 出来事の順: `archerShot` → `swordMiss` → `enemyBlock` → `legionHit`（軍勢がいるとき）→ `siegeHit` → `siegeBreak` → `enemyDamage`（親子なら `parts`）→ `minionSpawn` → `enemyDefeat`。
 * @param {{ events: BattleEvent[], swordRemain: number, legionFront: number, archerPower: number, evade: boolean, enemyDefense: number, siegeInput: import('./enemySiege.js').SiegeBattleInput|null, enemyHp: number, battleParts: import('./enemyParts.js').BattleParts|null, partsBefore: { parent: number, child: number }|null, split: { percent: number }|null|undefined }} args 出来事の並び（書き足す）・前にいる軍勢の人数（`legionFrontOf`。軍勢がなければ 0）・空振りで 0 にする前の剣の兵の残り（先制の順では `swordRemain = attack`、そうでなければ `attack − absorb.taken.attack`）・矢の量・空振りか・敵の防御・兵器の入力・敵の HP・親子の入力・攻防の前の親と子の HP・分裂の設定
 * @returns {{ swordTroops: number, swordAttack: number, enemyBlocked: number, enemyBlockEvent: BattleEvent|null, legionHit: number, siegeHit: number, siegeHp: number, dealt: number, enemyHp: number, partsAfter: any, born: number, enemyDefeated: boolean }} 当たった剣の兵（空振りは 0）・矢を足した量・相殺した量・`enemyBlock` の出来事（なければ null）・軍勢に当たった量・兵器に当たった量・兵器の HP・敵に当たった量・攻防の後の敵の HP・攻防の後の親と子の HP・生まれた子の数・倒したか
 */
function strikeEnemy({ events, swordRemain, legionFront, archerPower, evade, enemyDefense, siegeInput, enemyHp, battleParts, partsBefore, split }) {
  const swordTroops = evade ? 0 : swordRemain;
  const swordAttack = evade ? 0 : swordRemain + archerPower;
  if (archerPower > 0) events.push({ type: 'archerShot', amount: archerPower });

  if (evade && swordRemain + archerPower > 0) events.push({ type: 'swordMiss', amount: swordRemain + archerPower });

  const enemyBlocked = Math.min(swordAttack, enemyDefense);
  /** @type {BattleEvent|null} */
  let enemyBlockEvent = null;
  if (enemyBlocked > 0) {
    enemyBlockEvent = { type: 'enemyBlock', amount: enemyBlocked };
    events.push(enemyBlockEvent);
  }

  const legionHit = legionHitOf(legionFront, swordAttack - enemyBlocked);
  if (legionHit > 0) events.push({ type: 'legionHit', amount: legionHit });

  const siegeHit = siegeHitOf(siegeInput, swordAttack - enemyBlocked - legionHit);
  const siegeHp = siegeInput === null ? 0 : siegeInput.hp - siegeHit;
  if (siegeHit > 0) events.push({ type: 'siegeHit', amount: siegeHit });
  if (siegeHit > 0 && siegeHp === 0) events.push({ type: 'siegeBreak', amount: 0 });

  const dealt = Math.min(swordAttack - enemyBlocked - legionHit - siegeHit, enemyHp);
  const enemyHpAfter = enemyHp - dealt;
  let partsAfter = partsBefore;
  if (dealt > 0) {
    if (battleParts) {
      const splitDamage = splitPartDamage(battleParts, dealt);
      partsAfter = splitDamage.after;
      events.push({ type: 'enemyDamage', amount: dealt, parts: splitDamage.damages });
    } else {
      events.push({ type: 'enemyDamage', amount: dealt });
    }
  }

  const born = enemyHpAfter > 0 ? minionBirths(split, dealt) : 0;
  if (born > 0) events.push({ type: 'minionSpawn', amount: born });

  const enemyDefeated = enemyHpAfter === 0;
  if (enemyDefeated) events.push({ type: 'enemyDefeat', amount: 0 });

  return { swordTroops, swordAttack, enemyBlocked, enemyBlockEvent, legionHit, siegeHit, siegeHp, dealt, enemyHp: enemyHpAfter, partsAfter, born, enemyDefeated };
}

/**
 * 城が落ちたときの結果を作る内部の関数。亡者の入力があれば `block`（と `enemyBlock`）の亡者の数を 0 にし、出来事 `lose` を足す。
 * 亡者の数えの 0 埋め・`lose` の出来事・結果の値だけを持ち、敵の HP・親子・兵器の HP・`strikingAttack` は渡された「その時点の値」をそのまま結果にする。
 * @param {{ events: BattleEvent[], raise: BattleInput['raise']|null, blockEvent: BattleEvent|null, enemyBlockEvent: BattleEvent|null, castleHp: number, endured: boolean, enemyHp: number, enemyParts: import('./enemyParts.js').EnemyParts|{ parent: number, child: number }|null, siege: import('./enemySiege.js').SiegeBattleResult|null, legion: import('./enemyLegion.js').LegionBattleResult|null, strikingAttack: number }} args 出来事の並び（書き足す）・亡者の入力・`block` と `enemyBlock` の出来事（なければ null）・城の HP・倒れずに残ったか（その時点まで）・敵の HP・親と子の HP・兵器の結果・攻防の後の軍勢・敵に当たりに行けた剣の量
 * @returns {BattleCalc} 城が落ちた攻防の結果
 */
function lostBattle({ events, raise, blockEvent, enemyBlockEvent, castleHp, endured, enemyHp, enemyParts, siege, legion, strikingAttack }) {
  if (raise && blockEvent) {
    blockEvent.raisedByMinions = 0;
    blockEvent.raised = 0;
  }
  if (raise && enemyBlockEvent) enemyBlockEvent.raised = 0;
  events.push({ type: 'lose', amount: 0 });
  return { events, castleHp, enemyHp, enemyDefeated: false, outcome: 'lose', endured, burned: [], enemyParts, minions: 0, siege, legion, strikingAttack };
}

/**
 * 城が一度だけ倒れないの判定と残る HP を決める内部の関数（倒れないの判定と残る HP はここだけで決める）。
 * 城の HP が 0 で `endure` が null でなければ、残る HP `min(castleMaxHp, max(1, floor(castleMaxHp × percent / 100)))` を求め、出来事 `endure`（量は残る HP）を `events` へ足して、残った城の HP・使い切った入力（null）・残ったことを返す。そうでなければ受け取った値のまま返す（出来事は足さない）。
 * @param {{ events: BattleEvent[], castleHp: number, castleMaxHp: number, endure: { percent: number }|null }} args 出来事の並び（書き足す）・被害の後の城の HP・城の最大 HP・倒れないの入力（なければ null）
 * @returns {{ castleHp: number, endure: { percent: number }|null, endured: boolean }} 城の HP・残りの入力（残ったら null）・この呼び出しで残ったか
 */
function endureFall({ events, castleHp, castleMaxHp, endure }) {
  if (castleHp !== 0 || endure === null) return { castleHp, endure, endured: false };
  const hp = Math.min(castleMaxHp, Math.max(1, Math.floor((castleMaxHp * endure.percent) / 100)));
  events.push({ type: 'endure', amount: hp });
  return { castleHp: hp, endure: null, endured: true };
}

/**
 * `endureFall` を通し、この攻防でこれまでに残ったかの印（`endured`）に今回の結果を重ねて返す内部の関数（`computeBattle` の3か所の呼び出しを揃えるため。判定は `endureFall` のまま）。
 * @param {{ percent: number }|null} endure 倒れないの入力（残った後・なければ null）
 * @param {boolean} endured これまでに残ったか
 * @param {{ events: BattleEvent[], castleHp: number, castleMaxHp: number }} args 出来事の並び（書き足す）・被害の後の城の HP・城の最大 HP
 * @returns {{ castleHp: number, endure: { percent: number }|null, endured: boolean }} 城の HP・残りの入力・これまでに残ったか
 */
function fallOnce(endure, endured, { events, castleHp, castleMaxHp }) {
  const fall = endureFall({ events, castleHp, castleMaxHp, endure });
  return { castleHp: fall.castleHp, endure: fall.endure, endured: endured || fall.endured };
}
