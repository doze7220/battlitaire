/**
 * 攻防の前の値の写しと、攻防の出来事の並びから演出の段の並びを組み立てる。
 * 敵の攻撃の段は敵ごとの見せ方の表から作り、札が燃える段は敵の攻撃と同時に始める。大きな一撃の印・メテオの岩が落ちる段（meteorFall。meteorFallShow.js）・ための段・子の段（minionShow.js）・兵器の段（siegeShow.js）・軍勢に当たる段（legionHit）・飛ぶ段（flightShow.js）・石像の段（視線で石になる・石の盾が砕ける。stoneShow.js）・全回復の段（regrow）・受け止めの段の首ごとの行・魅了（小）の段（beguile）・デスで兵が全員即死して寝返る段（death。魅了（小）の段の後・ための段の前に置く）も付ける。先制の攻防（出来事 `firstStrike`）は出来事の並びの順に組む。敵の妨害を防いだ段（`ailmentGuard`）と盗むを防いだ印（`theftGuarded`）も、結果を写して作る。敵の守りを抜ける兵の当たり（`by: 'pierce'` の `enemyDamage`）は段 `pierceHit`、英雄の返し（`by: 'riposte'`）は段 `riposteHit` にする。
 * 先頭で受け止める勇者の段（`bulwarkStand`・`bulwarkBlock`・`strikeBulwark`・`siegeBulwark`・`enemyAdvance`）は出来事 `bulwarkBlock` の量の写しで作る（出来事がない攻防の段の並びは変わらない。子の分は minionShow.js、兵器の一撃の分は siegeShow.js）。穴掘りの段（`diggerHit`・`burrowRaid`）は出来事の量の写しで作り、`burrowRaid` を並びの先頭に置く（出来事から段を作る部分は burrowShow.js）。守りで防いだ攻防の段（`guarded`・`guardRepair`）・城の結界の段・親方の直しの段は出来事の量の写しで作る。罠・弓兵・結界が受ける段は、出来事と段の項目の対応の表（frontStops.js）で同じ作りにする。城の弓兵の矢（`archerShot`）と弓兵の矢（`bowmenShot`）は自軍の突撃の量に足すだけで、段にはしない。待つ魅了の弾は写し（`charmIdle`）に持つだけで、散る段は時間割が作る。軍勢は写し（`legion`）に持つだけで、軍勢の体と表示値は時間割が作る。デス詠唱の中断の線は写し（`chant`）に持つだけで、「中断まで」の減りと「中断！」の記録は時間割が作る。復讐の剣の予告の値は写し（`revenge`）に持つだけで、溜まった量が増える記録は時間割が作る。メテオの予告の値は写し（`meteor`）に持つだけで、量が減る記録と「不発！」は時間割が作る。行動の積み上げの数は写し（`study`）に持つだけで、飛ぶ弾の記録は時間割が作る。城の最大 HP が減る・戻る印（`maxHpLost`・`maxHpBack`）は出来事の写しを段に付けるだけで、赤い部分の表示値は時間割が作る。ルールの判定や計算はせず、描画も状態の変更も行わない。
 */

import { insertDashSteps } from './dashSteps.js';
import { insertFlightSteps } from './flightShow.js';
import { insertMeteorFallSteps } from './meteorFallShow.js';
import { minionAttackSteps } from './minionShow.js';
import { enemyAttackShow, enemyDefenseShow, hasChargeShow, isHeavyAttack } from './enemyShows.js';
import { siegeStepsOf } from './siegeShow.js';
import { burrowRaidStepsOf } from './burrowShow.js';
import { FRONT_STOPS } from './frontStops.js';

/**
 * 攻防の前の値の写し。
 * @typedef {Object} BattleSnapshot
 * @property {number} castleHp 攻防の前の城の HP
 * @property {number} castleLostMaxHp 攻防の前の城の減った最大 HP（`game.castle.lostMaxHp` の写し）
 * @property {number} enemyHp 攻防の前の敵の HP
 * @property {{parent: number, child: number}|null} enemyParts 攻防の前の敵の親と子の HP の写し（`game.enemy.parts`。親子でない敵は null）
 * @property {number} enemyMaxHp 敵の最大 HP（絵の体の大きさ（縮み）を求める）
 * @property {string} enemyTypeId 攻防をする敵の種類の識別子
 * @property {number} enemyMinions 攻防の前に待っていた子の数（`game.enemy.minions`。子を持たない敵は 0。省かれた古い状態は 0）
 * @property {number} enemyUnit 攻防をする敵の1体のポイント（1 以上の整数。群れ・攻撃・守りの体の割り振りに使う）
 * @property {number} enemyDefense そのターンの敵の防御の量（加算の後。攻防の前の予告の `defense` の写し。絵を持つ敵のシールドの数）
 * @property {number} attack 攻防の前の攻撃ゲージの値（攻撃の兵のポイントの合計 = 人数 + 精鋭の上振れ）
 * @property {number} defense 攻防の前の防御ゲージの値（防御の兵のポイントの合計 = 人数 + 精鋭の上振れ）
 * @property {number} heal 攻防の前の修理ゲージの値（修理の兵のポイントの合計 = 人数 + 精鋭の上振れ）
 * @property {Object<string, {count: number, extra: number}>} elites 攻防の前のゲージごとの精鋭の数と上振れ（`game.eliteBoost()` の写し）
 * @property {Array<Array<*>>} columns 攻防の前の列ごとのカードの並びの写し（[0] が一番下）
 * @property {number[]} columnFires 攻防の前の火のある列の番号の並びの写し（`game.enemy.columnFires`。火がなければ空）
 * @property {Readonly<Record<string, number>>|null} embers 持ち場ごとの残り火の数（`game.emberCounts()` の写し。火を持たない敵は null）
 * @property {import('../rules/enemyStone.js').StoneView|null} [stone] 攻防の前の石像の値（`game.stoneTroops()`。石像がなければ null。省かれた古い写しは null）
 * @property {{hp: number, maxHp: number, power: number, turnsLeft: number, arrived: boolean}|null} siege 攻防の前の攻城兵器の値（`game.siegeEngine()`。兵器がなければ null）
 * @property {import('../rules/enemyHeads.js').HeadsView|null} [heads] 攻防の前の首の値（`game.enemyHeads()`。首を持たない敵は null。省かれた古い写しは null）
 * @property {Object<string, {count: number, suit: (string|null)}>|null} [charmIdle] 攻防の前に敵の後ろで待っていた魅了の弾（`game.charmedTroops()?.idle` の写し。待つ側のゲージごとの人数 `count` とスート `suit`。魅了のターンでなければ null。省かれた古い写しは null）
 * @property {Array<{head: number, aim: string, target: string, amount: number}>|null} [bites] 攻防の前の首ごとの噛む先（`game.biteTargets()`。攻防が使うのと同じ値。首を持たない敵・予告なしは null。省かれた古い写しは null）
 * @property {number} [theftForecast] 攻防の前の、攻撃が全部城に通ったときに次のターンの行動回数から引かれる数（`game.theftForecast()`。予告の札の「（AP −N）」に使う。省かれた古い写しは 0）
 * @property {{heroId: string, repairPercent: number}|null} [castleGuard] 攻防の前の城の守り（`game.castleGuard()` の写し。守りがなければ null。省かれた古い写しは null）
 * @property {import('../rules/heroes.js').HeroRiposte|null} [riposte] 攻防の前の英雄の返し（`game.castleRiposte()` の写し。返す印に使う。返しがなければ null。省かれた古い写しは null）
 * @property {{heroId: string, power: number}|null} [archer] 攻防の前の城の弓兵（`game.castleArcher()` の写し。弓兵がいなければ null。省かれた古い写しは null）
 * @property {{count: number, power: number}|null} [bowmen] 攻防の前の弓兵（金貨を換えた分。`game.castleBowmen()` の値。攻防の入力 `bowmen` と同じ。いなければ null。省かれた古い写しは null）
 * @property {{count: number}|null} [traps] 攻防の前の罠（金貨を換えた分。`game.castleTraps()` の値。攻防の入力 `traps` と同じ。なければ null。省かれた古い写しは null）
 * @property {import('../rules/trapGuard.js').TrapPassMarks|null} [trapPass] 攻防の前の予告の「罠が効かない」印の答え（`game.trapPassMarks()` の値。攻防の演出の間の予告の札に最後まで同じ値を出す。印を出さないときは null。省かれた古い写しは null）
 * @property {import('../rules/upgradeBoosts.js').CastleBarrier|null} [barrier] 攻防の前の城の結界（`game.castleBarrier()` の写し。攻防の入力 `barrier` と同じ値。結界がなければ null。省かれた古い写しは null）
 * @property {import('../rules/heroes.js').HeroFirstStrike|null} [firstStrike] 攻防の前の英雄の先制（`game.heroFirstStrike` の写し。攻防の入力 `firstStrike` と同じ値なので、null でなければ出来事 `firstStrike` がある。先制でなければ null。省かれた古い写しは null）
 * @property {import('../rules/enemyLegion.js').LegionView|null} [legion] 攻防の前の軍勢の値（`game.legionView()` の写し。軍勢を持たない敵は null。省かれた古い写しは null）
 * @property {{waiting: number, raid: number}|null} [burrow] 攻防の前の穴掘りの値（`game.enemy.burrow` の写し。穴掘りを持たない敵は null。省かれた古い写しは null）
 * @property {{total: number, heroIds: string[]}|null} [pierce] 攻防の前の陣地の、敵の守りを抜ける兵（`game.pierceTroops()` の写し。名簿の兵の印に使う。抜ける兵がいなければ null。省かれた古い写しは null）
 * @property {{total: number, formIds: string[]}|null} [bulwark] 攻防の前の陣地の、先頭で受け止める勇者（`game.bulwarkTroops()` の写し。名簿の兵の印に使う。いなければ null。省かれた古い写しは null）
 * @property {{line: number}|null} [chant] 攻防の前の予告の中断の線（予告の `breakLine` が整数のときだけ `{ line: breakLine }`。デス詠唱の準備のターン以外は null。省かれた古い写しは null）
 * @property {{stock: number, turnsLeft: number}|null} [revenge] 攻防の前の予告の復讐の剣の値（予告の `revenge` の写し。復讐の剣を持たない敵は null。省かれた古い写しは null）
 * @property {{power: number|null, turnsLeft: number}|null} [meteor] 攻防の前の予告のメテオの値（予告の `meteor` の写し。予告に `meteor` がない敵・スタンは null。省かれた古い写しは null）
 * @property {Readonly<Record<string, number>>|null} study 攻防の前の行動の積み上げの種類ごとの数の写し（`game.enemy.study`。数えない敵は null）
 */

/**
 * 演出の1段。
 * @typedef {Object} BattleStep
 * @property {'form'|'enemyMarch'|'minionMarch'|'block'|'castleHit'|'strikeBlock'|'strikeCastle'|'strikeIntercept'|'swordMiss'|'march'|'enemyBlock'|'shieldBlock'|'enemyHit'|'pierceHit'|'riposteHit'|'minionSpawn'|'heal'|'burn'|'charge'|'dash'|'dashBack'|'soar'|'flyAway'|'flyBack'|'legionHit'|'siegeHit'|'siegeFire'|'petrify'|'stoneCrack'|'regrow'|'guardRepair'|'beguile'|'endure'|'diggerHit'|'burrowRaid'|'death'|'ailmentGuard'|'meteorFall'|'emberLight'|'bulwarkStand'|'bulwarkBlock'|'strikeBulwark'|'siegeBulwark'|'enemyAdvance'} type 段の種類
 * @property {'parent'|'child'} [part] `enemyHit`・`pierceHit`・`riposteHit` のみ: 当たる先（出来事 `enemyDamage` に `parts` があるときだけ付く）
 * @property {number} amount 量（`bulwarkBlock`・`strikeBulwark`・`siegeBulwark` は先頭で受け止める勇者が受ける量（出来事 `bulwarkBlock` の量のうち、敵自身の分・子の分・兵器の分。写し）、`enemyAdvance` は勇者が受けた残りの敵の兵の量（敵の攻撃の量から敵自身の分の受けた量を引いた値）。`bulwarkStand`・`form`・`charge`・`soar`・`flyAway`・`flyBack`・`ailmentGuard` は 0、`burn` は燃える枚数（火が残るだけなら 0）、`emberLight` は持ち場に付く残り火の数（`BattleResult.embers` の `added` の写し。持ち場は `gauge`）、`minionMarch` は襲う子の数、`minionSpawn` は生まれた子の数、`strikeIntercept` は受け止めた量、`swordMiss` は空振りした剣の量、`petrify` は 0、`death` は即死した人数（出来事 `death` の `amount`＝寝返る人数の写し）、`stoneCrack` は砕けたポイント（出来事の量の写し）、`regrow` は全回復の量（出来事 `enemyRegen` の量の写し）、`guardRepair` は守りの修理の量（出来事 `guardRepair` の量の写し。親方の直し（出来事 `mend`）の量の写しも）、`endure` は倒れずに残る城の HP（出来事 `endure` の量の写し）、`diggerHit` は剣が穴掘りに当たる量（出来事 `diggerHit` の量の写し）、`burrowRaid` は守りで防いだ（`guarded`）ときは防いだ量・そうでなければ城の被害（結界で全部受け止めれば 0）。どちらも出来事の量の写し）。`heal`・`guardRepair` は、減った最大 HP だけを戻す（`maxHpBack` がある）とき 0
 * @property {string} [gauge] `strikeIntercept` のみ: 打たれる自軍の兵の種類（'attack'・'heal'。出来事 `intercept` の `gauge` の写し）。`stoneCrack` のみ: 砕ける石像のゲージ（出来事 `stoneCrack` の `gauge` の写し）。`emberLight` のみ: 残り火が付く持ち場（`BattleResult.embers` の `gauge` の写し）
 * @property {{attack: number, defense: number, heal: number}} [amounts] `petrify` のみ: 石になる自軍のポイント（出来事 `petrify` の `amounts` の写し。0 もそのまま）。`death` のみ: 即死する自軍の兵のポイント（出来事 `death` の `amounts` の写し）
 * @property {{attack: number, defense: number, heal: number}} [dead] `death` のみ: 即死する自軍の兵のゲージごとの人数（出来事 `death` の `dead` の写し。演出の名簿との照合に使う）
 * @property {Object<string, import('../rules/enemyBeguile.js').BeguileTroop>} [troops] `beguile` のみ: 奪われる兵（出来事 `beguile` の `troops` の写し）
 * @property {{amount: number, defense: number}} [added] `beguile` のみ: 敵の攻撃・防御に足す量（出来事 `beguile` の `added` の写し）
 * @property {{amount: number, defense: number}} [after] `beguile` のみ: 足した後の予告の量（出来事 `enemyAttack`・`enemyDefend` の量の写し。なければ 0）。予告の札に出す
 * @property {boolean} [heavy] 敵の攻撃の段（`enemyMarch`・`bulwarkBlock`（敵自身の分）・`strikeBulwark`・`block`・`castleHit`・`strikeBlock`・`strikeCastle`・`strikeIntercept`）と兵器の撃つ段（`siegeFire`）と視線の段（`petrify`。白い光を出す）のみ: 大きな一撃なら true（そうでなければ付けない）
 * @property {boolean} [breaks] `siegeHit` のみ: この当たりで兵器が壊れるなら true（出来事に `siegeBreak` があるときだけ付く）
 * @property {Array<{columnIndex: number, cardIndex: number, card: *}>} [burns] `burn` のみ: 燃える札の並び（燃える順。火が残るだけなら空）
 * @property {number[]} [fires] `burn` のみ: この段の始めに火が付く列の番号の並び（出来事 `columnFire` の `columns` の写し。火が残らなければ付けない）
 * @property {boolean} [together] `burn` のみ: 全部の札が同時に燃えるなら true（予告の `burn.all` が true。そうでなければ付けない）
 * @property {number} [enemyGuards] `form` のみ: 現れる敵の守りの数（守りを出す敵だけ）
 * @property {boolean} [halt] `enemyMarch` のみ: true なら敵の側の兵は出て並ぶところまで（先頭で受け止める勇者が敵自身の分を受ける攻防。進むのは段 `enemyAdvance`。`pairs` は 0。そうでなければ付けない）
 * @property {boolean} [passes] `siegeBulwark` のみ: この後に `siegeFire` の段（受けきれなかった残り）が続くなら true
 * @property {boolean} [fromBulwark] `siegeFire` のみ: 勇者が受けた石の残りが進むなら true（そうでなければ付けない）
 * @property {number} [pairs] `enemyAdvance`・`enemyMarch`・`minionMarch`・`march` のみ。`enemyAdvance` は盾の兵と相打ちで消し合うポイントの量。`enemyMarch` は防御の兵と相打ちで消し合うポイントの量（`block` の量から子の分を引いたもの。1体1ポイントなら組の数。なければ 0）。`minionMarch` は盾の兵と相打ちになる子の数（`block.minions`）。`march` は敵の守りと相打ちで消し合うポイントの量（`enemyBlock` の量。なければ 0）
 * @property {number} [count] `burrowRaid` のみ: 城を直接攻撃する穴掘りの数（出来事 `burrowRaid` の `count` の写し）
 * @property {boolean} [guarded] `castleHit`・`strikeCastle`・`siegeFire`・`burrowRaid` のみ: 守りで防いだ当たりなら true（敵の攻撃は守りのドームの縁で止まり、城の HP は減らない。罠が受ける段（`traps` の段）・弓兵が受ける段（`bowmen` の段）・結界の段（`barrier` の段）にも付く。そうでなければ付けない）
 * @property {number} [barrier] `castleHit`・`strikeCastle`・`siegeFire`・`burrowRaid` のみ（`burrowRaid` は穴掘りの直接攻撃で結界が受け止めた量の写し。守りがないときだけ付き、城の被害 `amount` とは別）: この段で城の結界が受け止める量（出来事 `barrier` の量（子の段は `minions`）の写し。結界が受け止めるときだけ付く）。`guarded` も付く段は結界の縁（守りのドームと同じ楕円の縁）で止まり、城の HP は減らない。`guarded` のない `siegeFire` は、城の被害 `amount` と別に結界が受け止めた量
 * @property {number} [traps] `castleHit`・`strikeCastle` のみ: この段で罠が受ける量（消える罠の数。出来事 `trapHit` の量（子の段は `minions`）の写し。罠が受けるときだけ付き、`guarded` も付く。段は守りのドームと同じ楕円の縁で止まり、城の HP は減らない）
 * @property {number} [bowmen] `castleHit`・`strikeCastle`・`siegeFire` では、この段で弓兵が受ける量（落ちる人数。出来事 `bowmenHit` の量（子の段は `minions`）の写し。弓兵が受けるときだけ付く）。`guarded` も付く段は守りのドームと同じ楕円の縁で止まり、城の HP は減らない。`guarded` のない `siegeFire` は、城の被害 `amount` と別に弓兵が受けた量。`march` では、弓兵の矢の量（出来事 `bowmenShot` の量の写し。段の `amount` に含まれる。矢があるときだけ付く）
 * @property {'enemy'|'flame'|'minion'} [kind] `enemyMarch`・`enemyAdvance`・`bulwarkBlock`・`block`・`castleHit` のみ: 敵の側の兵の種類（'minion' は子が受け止められる・相打ち・城への当たり）
 * @property {'offscreen'|'mouth'|'legion'} [from] `enemyMarch` のみ: 敵の側の兵の出る場所（'legion' は軍勢の兵と入れ替えて出る）
 * @property {'defense'|'attack'|'heal'|'castle'|'guard'|'bulwark'} [to] `dash`・`meteorFall` のみ: 絵が駆け寄る・岩が向かう行き先（防御の兵の前・剣の兵の前・修理の兵の前・城の置き場所・守りのドームの縁・先頭で受け止める勇者の前）
 * @property {boolean} [parallel] `burn`・`form`・札が燃えるのを防いだ `ailmentGuard` のみ: true なら次の段と同時に始める（`form` は敵の攻撃があれば攻撃の側と同時に現れる。攻撃の量が 0 なら守りだけが現れる）
 * @property {Array<{head: number, taken: number, castle: number}>} [bites] `block`・`castleHit`・`strikeBlock`・`strikeCastle`・`strikeIntercept` のみ: この段の噛む先を噛んだ首の行（出来事 `enemyAttack.bites` のうち噛む先が段に合う行の写し。合う行があるときだけ付く）
 * @property {number} [stolen] `castleHit`・`strikeCastle` のみ（出来事 `castleDamage` から作る段。盾・守り・結界の段には付けない）: 城に通った攻撃で次のターンの行動回数から引かれる数（攻防の結果の `stolenActions` の写し。1 以上のときだけ付く。金貨が飛ぶ演出の枚数の元）
 * @property {boolean} [theftGuarded] `castleHit`・`strikeCastle` のみ（`stolen` と同じ段）: 盗むを防いだ攻防（`BattleResult.ailmentGuarded` に `theft`）なら true（そうでなければ付けない）。金貨が飛び始めるはずの時刻に「防いだ！」を出す
 * @property {string} [ailment] `ailmentGuard` のみ: 防いだ妨害の種類（出来事 `ailmentGuard` の `ailment` の写し。'petrify'・'beguile'・'burn'）
 * @property {number} [raised] `block`・`strikeBlock` のみ: この段で倒れた盾の兵のうち亡者に変わる人数（出来事 `block` の `raised`（子の相打ちの段は `raisedByMinions`）の写し。出来事が持つときだけ付く）
 * @property {number} [maxHpLost] `castleHit`・`strikeCastle` のみ（出来事 `castleDamage` から作る段）: この段で城の最大 HP が減る量（出来事 `castleDamage` の `maxHpLost` の写し。出来事が持つときだけ付く）
 * @property {number} [maxHpBack] `heal`・`guardRepair`（親方の直しも）・`endure`・`enemyHit`・`pierceHit`・`riposteHit` のみ: この段で城の減った最大 HP を戻す量（出来事の `maxHpBack` の写し。出来事が持つときだけ付く。本体に当たる段の分は、敵を倒した出来事 `enemyDefeat` の値で、直前の当たりの段に付ける）
 */

/** 「自軍の突撃」を、その直前に差し込む出来事の種類（敵の守りを抜ける兵の当たり＝`by: 'pierce'` の `enemyDamage` も含み、段 `pierceHit` は突撃の段の後になる。剣の行進を全回復・守りの修理・親方の直しの前に置くため `enemyRegen`・`guardRepair`・`mend` を含む。穴掘りへの当たり `diggerHit` も含む。英雄の返し＝`by: 'riposte'` の `enemyDamage` は剣の当たりではないので、`buildBattleSteps` の判定の式で除く）。兵器が撃つ `guarded`・`barrier`・`bowmenHit`・`bulwarkBlock`（`siege` が真。`trapHit` は兵器の一撃では出ない）は種類では判らないので、`buildBattleSteps` の判定の式で足す。 */
const MARCH_BEFORE = new Set(['enemyBlock', 'diggerHit', 'swordMiss', 'legionHit', 'enemyDamage', 'heal', 'siegeHit', 'siegeFire', 'enemyRegen', 'guardRepair', 'mend']);

/** 先制の攻防で、敵の攻撃の出だしの段（燃える札・敵の行進・子の段）を直前に置く出来事の種類。`siege` が真でない `CASTLE_STOPS` の種類は種類では判らないので判定の式で足す。 */
const ENEMY_SIDE_START = new Set(['minionAttack', 'block', 'intercept', 'stoneCrack', 'castleDamage']);

/** 城の手前で敵の攻撃を止める出来事の種類。印 `siege` が真なら兵器の一撃の側、そうでなければ敵の攻撃の側（種類だけでは `ENEMY_SIDE_START`・`MARCH_BEFORE` のどちらの側か判らないもの）。 */
const CASTLE_STOPS = new Set(['guarded', 'bulwarkBlock', ...Object.keys(FRONT_STOPS)]);

/** 出来事 `enemyDamage` の印 `by` から段の種類への対応。ここにない印・印のない当たりは段 `enemyHit`。 */
const DAMAGE_STEP_BY = Object.freeze({
  pierce: 'pierceHit',
  riposte: 'riposteHit',
});

/** 出来事の種類から、量をそのまま持つ段の種類への対応（`enemyDamage` は `DAMAGE_STEP_BY` を見るので、ここに入れない）。 */
const EVENT_TO_STEP = {
  diggerHit: 'diggerHit',
  legionHit: 'legionHit',
  minionSpawn: 'minionSpawn',
  heal: 'heal',
  enemyRegen: 'regrow',
  guardRepair: 'guardRepair',
  mend: 'guardRepair',
  endure: 'endure',
};

/** 本体に当たる段の種類（敵を倒した出来事 `enemyDefeat` の `maxHpBack` を付ける先）。 */
const BODY_HIT_STEPS = new Set(['enemyHit', 'pierceHit', 'riposteHit']);

/** 首ごとの行の噛む先で、城を表す値（ルール層 `enemyHeads.js` の `BITE_CASTLE` と同じ文字。anim はルール層を import しないので文字で持つ）。 */
const BITE_TARGET_CASTLE = 'castle';

/**
 * 出来事 `enemyAttack.bites`（首ごとの行）のうち、噛む先が `target` の首の行を、段に付ける形（`bites: [{ head, taken, castle }]`）で返す。
 * 噛む先 → 段の対応はこの関数の呼び出し元（受け止めの段を作る所）だけに置き、値は行の写しで足し引きしない。
 * `enemyAttack` が `bites` を持たない（首ごとの量を持たない行動）とき・合う行がないときは空を返す（段にキーが増えない）。
 * @param {{bites?: Array<{head: number, target: string, taken: number, castle: number}>}|undefined} enemyAttack 出来事 `enemyAttack`（なければ undefined）
 * @param {string} target 段が受け持つ噛む先（'defense'・'attack'・'heal'・'castle'）
 * @returns {{bites: Array<{head: number, taken: number, castle: number}>}|{}} 合う行があれば `{ bites }`、なければ空
 */
function biteRowsOf(enemyAttack, target) {
  const rows = enemyAttack?.bites;
  if (rows === undefined) return {};
  const mine = rows.filter((row) => row.target === target).map((row) => ({ head: row.head, taken: row.taken, castle: row.castle }));
  return mine.length > 0 ? { bites: mine } : {};
}

/**
 * 出来事が亡者になる人数 `raised`（敵自身の攻撃で死んだ盾の分）を持つときだけ、段に付ける項目を返す（そのまま写す。引き算しない）。
 * @param {{raised?: number}} event 出来事（`block`。城の被害の段にも呼ばれるが `raised` を持たない）
 * @returns {{raised: number}|{}} `raised` を持つなら `{ raised }`、なければ空
 */
function raisedMarkOf(event) {
  return event.raised !== undefined ? { raised: event.raised } : {};
}

/**
 * 出来事が城の最大 HP の印（`maxHpLost`・`maxHpBack`）を持つときだけ、段に付ける項目を返す（そのまま写す。量を求め直さない）。
 * @param {{maxHpLost?: number, maxHpBack?: number}} event 出来事
 * @returns {{maxHpLost?: number, maxHpBack?: number}} 出来事が持つ印だけ。どちらもなければ空
 */
function maxHpMarkOf(event) {
  return {
    ...(event.maxHpLost !== undefined ? { maxHpLost: event.maxHpLost } : {}),
    ...(event.maxHpBack !== undefined ? { maxHpBack: event.maxHpBack } : {}),
  };
}

/**
 * 攻防の結果の `stolenActions`（次のターンの行動回数から引かれる数）が 1 以上のときだけ、城への当たりの段に付ける項目を返す（そのまま写す。数え直さない）。
 * @param {number|undefined} stolenActions 攻防の結果の `stolenActions`（省かれた古い結果は undefined）
 * @returns {{stolen: number}|{}} 1 以上なら `{ stolen }`、なければ空
 */
function stolenMarkOf(stolenActions) {
  return stolenActions !== undefined && stolenActions >= 1 ? { stolen: stolenActions } : {};
}

/**
 * 出来事 `ailmentGuard`（防いだ妨害）から段を作る（種類を写すだけで、防ぐかは決め直さない）。
 * @param {{ailment: string}} event 出来事 `ailmentGuard`
 * @returns {BattleStep} 段 `ailmentGuard`
 */
function ailmentGuardStepOf(event) {
  return { type: 'ailmentGuard', amount: 0, ailment: event.ailment };
}

/**
 * 攻防の前（`resolveBattle()` を呼ぶ前）の値を写す。読むだけで変更しない。
 * @param {import('../rules/Game.js').Game} game ゲーム
 * @returns {BattleSnapshot} 攻防の前の値
 */
export function snapshotBattle(game) {
  return {
    castleHp: game.castle.hp,
    castleLostMaxHp: game.castle.lostMaxHp,
    castleGuard: game.castleGuard(),
    riposte: game.castleRiposte(),
    enemyHp: game.enemy.hp,
    enemyParts: game.enemy.parts ? { parent: game.enemy.parts.parent, child: game.enemy.parts.child } : null,
    enemyMaxHp: game.enemy.maxHp,
    enemyTypeId: game.enemy.typeId,
    enemyMinions: game.enemy.minions ?? 0,
    enemyUnit: game.enemyUnitPoints(),
    enemyDefense: game.enemy.intent === null ? 0 : game.enemy.intent.defense,
    attack: game.gauges.attack ?? 0,
    defense: game.gauges.defense ?? 0,
    heal: game.gauges.heal ?? 0,
    elites: game.eliteBoost(),
    columns: game.columns.map((col) => col.slice()),
    columnFires: game.enemy.columnFires.slice(),
    embers: game.emberCounts(),
    siege: game.siegeEngine(),
    stone: game.stoneTroops(),
    heads: game.enemyHeads(),
    bites: game.biteTargets(),
    theftForecast: game.theftForecast(),
    pierce: game.pierceTroops(),
    charmIdle: game.charmedTroops()?.idle ?? null,
    archer: game.castleArcher(),
    barrier: game.castleBarrier(),
    bowmen: game.castleBowmen(),
    traps: game.castleTraps(),
    trapPass: game.trapPassMarks(),
    firstStrike: game.heroFirstStrike ?? null,
    legion: game.legionView(),
    burrow: game.enemy.burrow ? { waiting: game.enemy.burrow.waiting, raid: game.enemy.burrow.raid } : null,
    chant: Number.isInteger(game.enemy.intent?.breakLine) ? { line: game.enemy.intent.breakLine } : null,
    revenge: game.enemy.intent?.revenge ? { ...game.enemy.intent.revenge } : null,
    meteor: game.enemy.intent?.meteor ? { ...game.enemy.intent.meteor } : null,
    study: game.enemy.study ? { ...game.enemy.study } : null,
    bulwark: game.bulwarkTroops(),
  };
}

/**
 * 攻防の出来事の並びから、演出の段の並びを組み立てる。
 * `lose` に来たらそこで読むのをやめる。量が 0 の段は作らない（例外: 出来事 `columnFire` があるときの段 `burn` は、燃える札がなくても量 0 で置く。`death` は下の説明。出来事 `heal`・`mend`・`guardRepair` は、量が 0 でも `maxHpBack` があれば段を作る）。兵器の出来事（`siegeHit`・`siegeFire`。`siegeBreak` は `siegeHit` の `breaks` に写す）は `siegeStepsOf` で段にする。出来事 `legionHit`（剣が軍勢に当たった量）は段 `legionHit`（量の写し）にする。攻撃の見せ方が駆け寄りを持つときは、最後に駆け寄り・戻りの段を差し込む。
 * ための動きを見せる振りかぶりの攻防の先頭に `charge` の段を足す。敵の攻撃の段がなければ、札が燃える段は城の被害の後に置く。
 * 子の段（`minionAttackSteps`）は敵自身の打撃の段より先に置く。
 * 出来事 `bulwarkBlock`（`siege` が真でないもの。先頭で受け止める勇者が受けた量）があるときは、敵の攻撃の出だしの段の一番前に段 `bulwarkStand` を置く。出来事の位置では、敵自身の分（`amount − minions`）が 1 以上なら見せ方の `bulwarkStep` の段を作る（子の分は `minionAttackSteps`）。
 * 敵の側の兵・炎が出る見せ方で敵自身の分が 1 以上なら、`enemyMarch` に `halt: true` を付けて `pairs` を 0 にし、受ける段の後に、敵の攻撃の量の残りが 1 以上なら段 `enemyAdvance`（`pairs` は盾の兵との相打ちの量）を置く。
 * 兵器の一撃の分（`siege` が真）の段は `siegeStepsOf` が作る。
 * 出来事 `enemyDamage`（本体に通った量）は、印 `by` が `pierce`（敵の守りを抜ける兵）なら段 `pierceHit`、`riposte`（英雄の返し）なら段 `riposteHit`、ほかは段 `enemyHit` にする（量の写し。`parts` があれば当たる先ごとの段）。返しの当たりは自軍の突撃の段を差し込む合図にしない。
 * 先制でない攻防で返しが倒した（`by: 'riposte'` の `enemyDamage` の直後が `enemyDefeat`）ときは、剣が当たりに行かないので、自軍の突撃の段を作らない。
 * 出来事 `intercept`（盾以外の受け止め）は段 `strikeIntercept`、`swordMiss`（空振り）は段 `swordMiss` にし、自軍の突撃の量は攻防の前の攻撃から `intercept`（`gauge` が `attack`）の量と `petrify` の剣の量を引いた値にする。最後に飛ぶ段（`insertFlightSteps`）を差し込む。
 * 出来事 `petrify`（視線）は段 `petrify`（`amounts` の写し・白い光の `heavy`）、`stoneCrack`（石の盾が砕ける）は段 `stoneCrack` にする。石になる量・砕ける量は出来事の項目を読むだけで、決め直さない。
 * 出来事 `death`（デスで場の自軍の兵が全員即死して寝返る）は、人数が 0 でも置く（出来事 `death` は兵が 0 でも入る。量 0 の段を作らない一般則の例外）。魅了（小）の段の後・`charge`・`form`・敵の攻撃の出だしの段（燃える札・敵の行進・子の段）の前に段 `death`（`amount`・`amounts`・`dead` の写し）を置き、ループでは読み飛ばす（兵が倒れて亡者として起き上がった後に、亡者が襲い、デスの攻撃が城に当たる順にするため）。自軍の突撃の量からは `amounts.attack` を引く（石化と同じ。城の弓兵・弓兵がいれば矢の分の行進だけ残る）。デスの攻防は剣・盾の兵がいないので受け止めの段はできない。人数・ポイントは出来事の写しで、数え直さない。
 * 出来事 `guarded`（守りで防いだ。`siege` が真でないもの）は、量から子の分を引いた量が 1 以上なら見せ方の `castleStep` の段を `guarded: true` で作る（子の分は `minionAttackSteps`）。`guardRepair` は段 `guardRepair`。守りの段は出来事の量の写しで、量を求め直さない。
 * 出来事 `trapHit`（罠の受け止め）・`bowmenHit`（弓兵の受け止め）・`barrier`（結界の受け止め）は、`siege` が真でないものを同じ組み立てにする。量から子の分を引いた量が 1 以上なら、見せ方の `castleStep` の段を `guarded: true` と `FRONT_STOPS` の項目（`traps`・`bowmen`・`barrier`）で作る（子の分は `minionAttackSteps`、兵器の一撃の分は `siegeStepsOf`）。出来事の並びの順（罠 → 弓兵 → 結界 → 城の被害）がそのまま段の順になる。
 * `mend`（親方の直し）は段 `guardRepair`。どれも出来事の量の写しで、量を求め直さない。
 * 出来事 `enemyRegen`（全回復）は段 `regrow`（量の写し）にし、剣の行進を前に置く。出来事 `enemyAttack.bites`（首ごとの行）は、受け止めの段（`block`・`intercept`・`castleDamage` から作る段。段の種類は見せ方で変わる）に、
 * 噛む先が段に合う行を `bites: [{ head, taken, castle }]` として写す（噛む先 → 段の対応は `biteRowsOf` を呼ぶここだけ。量は出来事の値の写しで、数え直さない）。
 * 出来事 `beguile`（魅了（小））があれば、段の並びの一番先頭に段 `beguile`（`troops`・`added` の写しと、足した後の予告の量 `after`＝出来事 `enemyAttack`・`enemyDefend` の量の写し）を置き、ループでは読み飛ばす。
 * 自軍の突撃の量からは、奪われた剣のポイント（段の `troops.attack`）も引く。奪う兵・量は出来事の値を写すだけで、決め直さない。
 * 出来事 `archerShot`（城の弓兵の矢）からは段を作らない。自軍の突撃の量 `marchAmount` に矢の量を足し（剣の兵がいなくても弓兵が行進する）、相殺（`enemyBlock`）・兵器（`siegeHit`）・本体（`enemyHit`・`pierceHit`）の段は剣の兵と矢を合わせた出来事の量の写しのままにする。
 * 出来事 `bowmenShot`（弓兵の矢）も `archerShot` と同じ扱いで突撃の量に足し、段 `march` に `bowmen`（矢の量の写し）を付ける。
 * 攻防の結果の `stolenActions` が 1 以上なら、出来事 `castleDamage` から作る段（盾・守り・結界の段は除く）に `stolen`（その写し）を付ける。
 * 出来事 `endure`（城が一度だけ倒れないで残った）は段 `endure`（量は残る HP の写し。城の HP を数え直さない）にする。城の被害の段の後に並ぶ（駆け寄りの戻り `dashBack` が入るときはその後）。
 * 城の最大 HP の印は段に写す。`castleDamage` の `maxHpLost` はその出来事から作る段に、`heal`・`mend`・`guardRepair`・`endure` の `maxHpBack` はその段に、`enemyDefeat` の `maxHpBack` は直前に置いた本体に当たる段（`enemyHit`・`pierceHit`・`riposteHit`）の最後の1つに付ける。
 * 出来事 `cardBurn` と `columnFire`（列に火が残る）は、どちらかがあれば1つの段 `burn` にまとめる（`columnFire` があれば段に `fires`＝火が付く列の写しを付ける。置き場所は段 `burn` の決まりのまま。火の列は出来事から読むだけで、数え直さない）。
 * 出来事 `ailmentGuard`（防いだ妨害）は段 `ailmentGuard` にし、起きるはずだった段の位置に置く（魅了（小）は段の並びの一番先頭、石化は出来事の位置、札が燃えるは段 `burn` と同じ置き方で、敵の攻撃があれば `parallel`）。
 * `result.ailmentGuarded` に `theft` があれば、`stolen` を付けるのと同じ段に `theftGuarded: true` を付ける。
 * `result.embers`（残り火が付いた・防いだ）があるときだけ、段の並びの一番後ろに段を1つ足す。防いでいなければ段 `emberLight`（`gauge`・`amount` の写し）、防いだら段 `ailmentGuard`（`ailment` は `burn`）。
 * 演出の段はどれも出来事の1つの項目をそのまま写す。当たる順・空振りは出来事（`intercept`・`swordMiss`）と予告の項目（`evade`）を読むだけで、ここでは決め直さない（段の量は出来事の量の写し）。
 * 出来事の並びの頭の穴掘りの直接攻撃（`burrow: true` の `guarded`・`barrier`・`burrowRaid` と、続く `endure`・`lose`）は、最初に `burrowRaidStepsOf` で段（`burrowRaid`・`endure`）にして段の並びの一番先頭に置き、以後は読み残した並び（`rest`）だけを読む（ほかの段の組み立て・子の段へ穴掘りの出来事を渡さない）。`lose` まで読んだ（城が落ちた）ときは、その段だけを返して早く終える（敵の行動の出来事がなく、先制の確かめもしない）。
 * 出来事 `diggerHit`（剣が穴掘りに当たった量）は段 `diggerHit`（量の写し）にし、剣の行進を前に置く（相殺 `enemyBlock` の後・軍勢 `legionHit` の前に並ぶ）。
 * 先制の攻防（出来事 `firstStrike` があるとき。順は出来事の並びのまま読み、数え直さない）だけ組み立てが変わる。先制でない攻防の段の並びは今のまま。
 * 敵の攻撃の出だしの段（燃える札・敵の行進・子の段）は、敵の攻撃の側の最初の出来事（`ENEMY_SIDE_START`、または `siege` が真でない `CASTLE_STOPS` の種類の出来事）の前に置く（倒した攻防ではその出来事がないので出ない）。
 * 敵の守りが現れる段 `form` は並行にしない。突撃の量から剣の受け止め（`intercept` の `gauge` が `attack`）を引かず、その段も作らない（剣の兵は先に敵への当たりで使い切られているため）。
 * `firstStrike` からは段を作らない。攻防の前の写しの `firstStrike` と出来事が食い違えば Error にする（穴掘りの攻撃で城が落ちた攻防は、出来事 `firstStrike` を足す前に負けを返すが、その前に早く終えるので確かめない）。
 * @param {import('../rules/Game.js').BattleResult} result 攻防の結果
 * @param {BattleSnapshot} before 攻防の前の値
 * @returns {BattleStep[]} 段の並び
 * @throws {Error} 写しの `firstStrike` と出来事 `firstStrike` の有無が食い違うとき（穴掘りの攻撃で城が落ちた攻防を除く）、穴掘りの守り・結界の出来事の後に `burrowRaid` が無いとき
 */
export function buildBattleSteps(result, before) {
  /** @type {BattleStep[]} */
  const steps = [];
  const burrow = burrowRaidStepsOf(result.events);
  if (burrow.lost) return burrow.steps;
  const events = burrow.rest;
  const action = result.enemyAction;
  const show = enemyAttackShow(before.enemyTypeId, action.variant);
  const defenseShow = enemyDefenseShow(before.enemyTypeId);
  const heavy = action.kind === 'attack' && isHeavyAttack(before.enemyTypeId, action.variant);
  const heavyMark = heavy ? { heavy: true } : {};

  const enemyAttack = events.find((e) => e.type === 'enemyAttack');
  const enemyDefend = events.find((e) => e.type === 'enemyDefend');
  const beguile = events.find((e) => e.type === 'beguile');
  const firstStrike = events.some((e) => e.type === 'firstStrike');
  if (firstStrike !== ((before.firstStrike ?? null) !== null)) {
    throw new Error('buildBattleSteps: 攻防の前の先制の写しと出来事 firstStrike が食い違っています');
  }
  const beguileGuard = events.find((e) => e.type === 'ailmentGuard' && e.ailment === 'beguile');
  if (beguileGuard) steps.push(ailmentGuardStepOf(beguileGuard));
  if (beguile) {
    steps.push({
      type: 'beguile',
      amount: 0,
      troops: { ...beguile.troops },
      added: { amount: beguile.added.amount, defense: beguile.added.defense },
      after: { amount: enemyAttack?.amount ?? 0, defense: enemyDefend?.amount ?? 0 },
    });
  }
  const death = events.find((e) => e.type === 'death');
  if (death) {
    steps.push({ type: 'death', amount: death.amount, amounts: { ...death.amounts }, dead: { ...death.dead } });
  }
  if (events.some((e) => e.type === 'enemyWindup') && hasChargeShow(before.enemyTypeId, action.variant)) {
    steps.push({ type: 'charge', amount: 0 });
  }
  if (defenseShow.unit !== null && enemyDefend) {
    const formStep = { type: 'form', amount: 0, enemyGuards: enemyDefend.amount };
    steps.push(!firstStrike && enemyAttack && enemyAttack.amount > 0 ? { ...formStep, parallel: true } : formStep);
  }
  const blockEvent = events.find((e) => e.type === 'block');
  const enemyBlockEvent = events.find((e) => e.type === 'enemyBlock');
  const blockPairs = blockEvent ? blockEvent.amount - (blockEvent.minions ?? 0) : 0;
  const enemyBlockPairs = defenseShow.unit !== null && enemyBlockEvent ? enemyBlockEvent.amount : 0;
  const burnEvent = events.find((e) => e.type === 'cardBurn' && e.amount > 0);
  const fireEvent = events.find((e) => e.type === 'columnFire');
  const burnGuard = events.find((e) => e.type === 'ailmentGuard' && e.ailment === 'burn');
  /** @type {BattleStep|null} 札が燃える位置に置く段（燃える札・残る火の段か、防いだ段。どれもなければ null） */
  const burnStep = burnEvent || fireEvent
    ? {
        type: 'burn',
        amount: burnEvent ? burnEvent.amount : 0,
        burns: burnEvent ? [...burnEvent.burns] : [],
        ...(action.burn?.all === true ? { together: true } : {}),
        ...(fireEvent ? { fires: [...fireEvent.columns] } : {}),
      }
    : burnGuard
      ? ailmentGuardStepOf(burnGuard)
      : null;
  let burnPlaced = false;
  const bulwarkEvent = events.find((e) => e.type === 'bulwarkBlock' && e.siege !== true);
  /** 敵自身の分のうち、先頭で受け止める勇者が受ける量 */
  const bulwarkOwn = bulwarkEvent === undefined ? 0 : bulwarkEvent.amount - (bulwarkEvent.minions ?? 0);
  /** @type {BattleStep[]} 敵の攻撃の出だしの段（勇者が前に立つ・燃える札・敵の行進・子の段）。先制でなければ今の位置にそのまま足し、先制ならループで敵の攻撃の側の最初の出来事の前に足す */
  const opening = [];
  if (bulwarkEvent !== undefined) opening.push({ type: 'bulwarkStand', amount: 0 });
  if (enemyAttack && enemyAttack.amount > 0) {
    if (burnStep !== null) {
      opening.push({ ...burnStep, parallel: true });
      if (!firstStrike) burnPlaced = true;
    }
    if (show.unit !== null) {
      const haltMark = bulwarkOwn > 0 ? { halt: true } : {};
      opening.push({ type: 'enemyMarch', amount: enemyAttack.amount, pairs: bulwarkOwn > 0 ? 0 : blockPairs, kind: show.unit, from: show.from, ...heavyMark, ...haltMark });
    }
  }
  opening.push(...minionAttackSteps(events));
  let openingPlaced = !firstStrike;
  if (!firstStrike) steps.push(...opening);

  const marchAmount =
    before.attack -
    events.reduce((sum, e) => {
      if (!firstStrike && e.type === 'intercept' && e.gauge === 'attack') return sum + e.amount;
      if (e.type === 'petrify' || e.type === 'death') return sum + e.amounts.attack;
      if (e.type === 'beguile') return sum + (e.troops.attack?.points ?? 0);
      if (e.type === 'archerShot' || e.type === 'bowmenShot') return sum - e.amount;
      return sum;
    }, 0);
  const bowmenShot = events.find((e) => e.type === 'bowmenShot');
  /** @type {BattleStep} 自軍の突撃の段（弓兵の矢があれば `bowmen` を付ける） */
  const marchStep = { type: 'march', amount: marchAmount, pairs: enemyBlockPairs, ...(bowmenShot ? { bowmen: bowmenShot.amount } : {}) };
  const theftGuardMark = result.ailmentGuarded?.includes('theft') ? { theftGuarded: true } : {};
  const riposteKill = !firstStrike && events.some((e, i) => e.type === 'enemyDefeat' && events[i - 1]?.by === 'riposte');
  let marchDone = marchAmount <= 0 || riposteKill;
  let stoppedByLose = false;
  for (const event of events) {
    if (event.type === 'lose') {
      stoppedByLose = true;
      break;
    }
    if (event.type === 'beguile' || event.type === 'death') continue;
    if (!openingPlaced && (ENEMY_SIDE_START.has(event.type) || (CASTLE_STOPS.has(event.type) && event.siege !== true))) {
      steps.push(...opening);
      if (opening.some((s) => s.parallel === true)) burnPlaced = true;
      openingPlaced = true;
    }
    if (!marchDone && ((MARCH_BEFORE.has(event.type) && event.by !== 'riposte') || (CASTLE_STOPS.has(event.type) && event.siege === true))) {
      steps.push(marchStep);
      marchDone = true;
    }
    if (event.type === 'cardBurn' || event.type === 'columnFire' || (event.type === 'ailmentGuard' && event.ailment === 'burn')) {
      if (burnStep !== null && !burnPlaced) {
        steps.push(burnStep);
        burnPlaced = true;
      }
      continue;
    }
    if (event.type === 'ailmentGuard') {
      // 魅了（小）を防いだ段は先頭に置き済み。石化を防いだ段はここ（石化の段の位置）
      if (event.ailment === 'petrify') steps.push(ailmentGuardStepOf(event));
      continue;
    }
    if (event.type === 'bulwarkBlock' && event.siege !== true) {
      if (bulwarkOwn > 0) {
        const kindMark = show.unit !== null ? { kind: show.unit } : {};
        steps.push({ type: show.bulwarkStep, amount: bulwarkOwn, ...kindMark, ...heavyMark });
        const rest = enemyAttack.amount - bulwarkOwn;
        if (show.unit !== null && rest > 0) steps.push({ type: 'enemyAdvance', amount: rest, pairs: blockPairs, kind: show.unit });
      }
      continue;
    }
    if (event.type === 'block' || event.type === 'castleDamage') {
      const own = event.amount - (event.minions ?? 0);
      if (own > 0) {
        const type = event.type === 'block' ? show.blockStep : show.castleStep;
        const raisedMark = raisedMarkOf(event);
        const biteMark = biteRowsOf(enemyAttack, event.type === 'block' ? 'defense' : BITE_TARGET_CASTLE);
        const stolenMark = event.type === 'castleDamage' ? { ...stolenMarkOf(result.stolenActions), ...theftGuardMark } : {};
        const maxHpMark = maxHpMarkOf(event);
        steps.push(
          show.unit !== null
            ? { type, amount: own, kind: show.unit, ...heavyMark, ...raisedMark, ...biteMark, ...stolenMark, ...maxHpMark }
            : { type, amount: own, ...heavyMark, ...raisedMark, ...biteMark, ...stolenMark, ...maxHpMark },
        );
      }
      continue;
    }
    if (event.type === 'guarded' && event.siege !== true) {
      const own = event.amount - (event.minions ?? 0);
      if (own > 0) {
        steps.push(
          show.unit !== null
            ? { type: show.castleStep, amount: own, kind: show.unit, ...heavyMark, guarded: true }
            : { type: show.castleStep, amount: own, ...heavyMark, guarded: true },
        );
      }
      continue;
    }
    if (Object.hasOwn(FRONT_STOPS, event.type) && event.siege !== true) {
      const own = event.amount - (event.minions ?? 0);
      if (own > 0) {
        const stopMark = { guarded: true, [FRONT_STOPS[event.type]]: own };
        steps.push(
          show.unit !== null
            ? { type: show.castleStep, amount: own, kind: show.unit, ...heavyMark, ...stopMark }
            : { type: show.castleStep, amount: own, ...heavyMark, ...stopMark },
        );
      }
      continue;
    }
    if (event.type === 'intercept') {
      if (firstStrike && event.gauge === 'attack') continue;
      if (event.amount > 0) steps.push({ type: 'strikeIntercept', gauge: event.gauge, amount: event.amount, ...heavyMark, ...biteRowsOf(enemyAttack, event.gauge) });
      continue;
    }
    if (event.type === 'swordMiss') {
      if (event.amount > 0) steps.push({ type: 'swordMiss', amount: event.amount });
      continue;
    }
    if (event.type === 'petrify') {
      steps.push({ type: 'petrify', amount: 0, amounts: { ...event.amounts }, heavy: true });
      continue;
    }
    if (event.type === 'stoneCrack') {
      if (event.amount > 0) steps.push({ type: 'stoneCrack', gauge: event.gauge, amount: event.amount });
      continue;
    }
    if (event.type === 'enemyBlock') {
      if (event.amount > 0) steps.push({ type: defenseShow.blockStep, amount: event.amount });
      continue;
    }
    if (event.type === 'enemyDamage') {
      const type = DAMAGE_STEP_BY[event.by] ?? 'enemyHit';
      if (event.parts !== undefined) {
        for (const damage of event.parts) {
          if (damage.amount > 0) steps.push({ type, amount: damage.amount, part: damage.part });
        }
      } else if (event.amount > 0) {
        steps.push({ type, amount: event.amount });
      }
      continue;
    }
    if (event.type === 'enemyDefeat') {
      if (event.maxHpBack !== undefined) {
        const lastHit = steps.findLast((s) => BODY_HIT_STEPS.has(s.type));
        Object.assign(lastHit, maxHpMarkOf(event));
      }
      continue;
    }
    const siegeSteps = siegeStepsOf(event, events);
    if (siegeSteps !== null) {
      steps.push(...siegeSteps);
      continue;
    }
    const stepType = EVENT_TO_STEP[event.type];
    if (stepType !== undefined && (event.amount > 0 || event.maxHpBack !== undefined)) {
      steps.push({ type: stepType, amount: event.amount, ...maxHpMarkOf(event) });
    }
  }
  if (!marchDone && !stoppedByLose) {
    steps.push(marchStep);
  }
  const fallen = show.falls ? insertMeteorFallSteps(steps) : steps;
  /** @type {BattleStep[]} 残り火が付く段（防いだら「防いだ！」の段）。何も起きなければ空 */
  const emberSteps = [];
  if (result.embers) {
    emberSteps.push(result.embers.guarded
      ? ailmentGuardStepOf({ ailment: 'burn' })
      : { type: 'emberLight', gauge: result.embers.gauge, amount: result.embers.added });
  }
  return [...burrow.steps, ...insertFlightSteps(show.dashes ? insertDashSteps(fallen, stoppedByLose) : fallen, action, show, stoppedByLose), ...emberSteps];
}
