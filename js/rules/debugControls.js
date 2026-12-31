/**
 * 責務: DEBUG タブから呼ばれる、ゲームの状態を書き換えるデバッグ用の操作（兵のゲージ・ステージを移る（ACT の中）・ACT を移る・ボスへ・敵の切り替え・次の行動の指定・戦闘のターンの番号・城と敵の HP（親子の敵は親と子の HP も）・親と子の HP を 0 にする・待っている子の数を足す／0 にする（子を持つ敵）・軍勢を足す（上限で止まる）／0 にする（軍勢を持つ敵）・持ち越した溜めの操作・復讐の剣の溜まった量を足す／0 にする（復讐の剣を持つ敵）・チャージ中のメテオの量を減らす／0 にする（メテオを持つ敵）・行動の数を足す（上限で止まる）／0 にする（行動の積み上げを持つ敵）・持ち場の火を足す（上限で止まる）／全部消す（残り火を持つ敵）・攻城兵器の操作（出す・このターン発動にする・HP を 1 にする）・強化の取る（上限で止まる）・すべて外す・3択を出す・ACT バフを出す・クリアの報酬を出す・ジョーカーを山札の一番上へ・英雄の休みの有無・今の遊びの姿が変わる英雄の強さ）と問い合わせ。
 * 段取り中だけ効き、行動の回数は使わない（ルール層）。
 */

import { enemyTypeIds, enemySpecOf } from './enemyTypes.js';
import { refreshIntent, stockedIntent } from './enemyIntent.js';
import { intentChoiceIds, planChosenIntent, chosenIntentOf } from './debugIntents.js';
import { ENEMY_SITUATIONS, enemySituationOf, partsWithTotal, zeroPart } from './enemyParts.js';
import { intentWithMinions, hasMinions } from './enemySplit.js';
import { carriesDefense } from './enemyStock.js';
import { hasSiege, spawnSiegeEngine } from './enemySiege.js';
import { advanceBurrow } from './enemyBurrow.js';
import { hasLegion, withLegionCount, intentWithLegion } from './enemyLegion.js';
import { hasRevenge, intentWithRevengeStock } from './enemyRevenge.js';
import { hasMeteor, intentWithMeteorPower } from './enemyMeteor.js';
import { studyWithOneMore, clearedStudy } from './enemyStudy.js';
import { embersWithMore, clearedEmbers } from './enemyEmbers.js';
import { currentMaxHpOf } from './castleHp.js';
import { actPlaceOf, stageNumberAt } from './actPlace.js';
import { actMapOf, routeFittedTo } from './actMap.js';
import { clearEliteOf } from './elites.js';
import { moveJokerToDeckTop } from './jokerDeck.js';
import { hasRewardPick } from './clearReward.js';
import { withoutHeroTroopsOf, heroSpecOf } from './heroes.js';
import { growthMarksOf } from './heroForms.js';
import { upgradeIds, takeUpgrade, clearUpgrades, fixedUpgradeValue, isUpgradeCapped, takenUpgradeList } from './upgrades.js';

/**
 * 段取り中か。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 段取り中なら true
 */
function isPlanning(game) {
  return game.stage === 'planning';
}

/**
 * 兵になるゲージの識別子の並び（力こぶの換算のゲージを除く）。
 * @param {{ gauges: readonly string[], muscleConversion: { gauge: string } }} config ルールの設定
 * @returns {string[]} ゲージの識別子の並び
 */
export function troopGaugeIds(config) {
  return config.gauges.filter((gauge) => gauge !== config.muscleConversion.gauge);
}

/**
 * 兵のゲージの値を指定した数にする。段取り中で、兵のゲージで、0 以上の整数のときだけ。
 * 上限はここでは決めない。行動の回数は使わない。そのゲージの精鋭はなくなる（値はすべて人数になる）。そのゲージの陣地の英雄もなくなる。
 * 今の値のままにしたときは何も変わらず、精鋭も消えない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {string} gauge ゲージの識別子
 * @param {number} count 新しい値
 * @returns {boolean} 書き換えたら true（条件外・今と同じ値なら false）
 */
export function setTroopGauge(game, gauge, count) {
  if (!isPlanning(game)) return false;
  if (!troopGaugeIds(game.config).includes(gauge)) return false;
  if (!Number.isInteger(count) || count < 0) return false;
  if (game.gauges[gauge] === count) return false;
  game.gauges[gauge] = count;
  game.elites = clearEliteOf(game.elites, gauge);
  game.heroTroops = withoutHeroTroopsOf(game.heroTroops, gauge);
  return true;
}

/**
 * ジョーカーを選んだ山札の一番上へ移す。段取り中で、山札の番号が 0 以上・山札の数未満の整数のときだけ。
 * 移し方は `moveJokerToDeckTop`（列・控えにある・攻防の後まで待っている・もう選んだ山札の一番上の札は動かさない）。行動の回数は使わない。
 * ジョーカーが2枚以上あれば、山札・捨て札にあって選んだ山札の一番上でない札を id の順に1枚動かす（押すたびに一番上の札が入れ替わる）。
 * ジョーカーが抜けて空になった山札は、次の操作の作り直しまで空のまま。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} d 山札の番号
 * @returns {boolean} 移したら true（条件外・何もしないなら false）
 */
export function putJokerOnDeck(game, d) {
  if (!isPlanning(game)) return false;
  if (!Number.isInteger(d) || d < 0 || d >= game.decks.length) return false;
  const next = moveJokerToDeckTop(game.decks, game.discard, game.jokerState, d);
  if (next === null) return false;
  game.jokerState = next;
  return true;
}

/**
 * 英雄の休みの有無を替える（`game.heroRestOn`。偽にすると `heroRows` が休みを 0 として答え、選べて・「〜は休み」も出ない。2つの枠とも効く）。
 * 段取り中で、今の値と違うときだけ。数えていた休み（`heroRoster.rests`）・出た回数は触らない（「あり」に戻すとその時点の休みが効く）。行動の回数は使わない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {boolean} on 休みを効かせるなら true
 * @returns {boolean} 替えたら true（条件外・今と同じなら false）
 */
export function setHeroRest(game, on) {
  if (!isPlanning(game)) return false;
  if (typeof on !== 'boolean') return false;
  if (game.heroRestOn === on) return false;
  game.heroRestOn = on;
  return true;
}

/**
 * 強さを選べる英雄（姿の表を持つ最初の英雄）の識別子。
 * @param {import('./config.js').Rules} config ルールの設定
 * @returns {string|null} 識別子。姿の表を持つ英雄がいなければ null
 */
function formHeroIdOf(config) {
  return Object.keys(config.heroes).find((id) => heroSpecOf(config, id).forms) ?? null;
}

/**
 * 強さの選択肢。1つ目は初めの強さ（伸びた回数 0。レベルは変えないので `level` は持たない）、続きは `growthMarksOf`（次に1回放つと次の姿になる所）。
 * @param {import('./config.js').Rules} config ルールの設定
 * @returns {{ level: number|null, appearances: number, power: number }[]} 選択肢の並び。姿の表を持つ英雄がいなければ空
 */
export function heroPowerChoices(config) {
  const id = formHeroIdOf(config);
  if (id === null) return [];
  const spec = heroSpecOf(config, id);
  return [{ level: null, appearances: 0, power: spec.power.start }, ...growthMarksOf(spec)];
}

/**
 * 強さを選べるか（段取り中で、姿の表を持つ最初の英雄がどれかの枠にいる）。状態は変えない。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 選べるなら true
 */
export function canSetHeroPower(game) {
  if (!isPlanning(game)) return false;
  const id = formHeroIdOf(game.config);
  return game.heroes.some((hero) => hero !== null && hero.id === id);
}

/**
 * 今の遊びの、姿の表を持つ最初の英雄の強さを選択肢の値にする。伸びた回数を入れ、その姿に要るレベルに足りなければレベルも上げる
 * （今のレベルのほうが高ければそのまま。初めの強さは回数だけ）。`changing` は偽にする。姿は回数とレベルから求まるので、ここでは決めない。
 * 英雄の記録には触れない。行動の回数は使わない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} index `heroPowerChoices` の番号
 * @returns {boolean} 書き換えたら true（条件外・番号の外なら false）
 */
export function setHeroPower(game, index) {
  if (!canSetHeroPower(game)) return false;
  const choice = heroPowerChoices(game.config)[index];
  if (!choice) return false;
  const id = formHeroIdOf(game.config);
  game.heroes = game.heroes.map((hero) => {
    if (hero === null || hero.id !== id) return hero;
    const level = choice.level === null ? hero.level : Math.max(hero.level, choice.level);
    return { ...hero, level, appearances: choice.appearances, changing: false };
  });
  return true;
}

/**
 * 切り替えられる敵の一覧（設定に書いた順）。
 * @param {import('./config.js').Rules} config ルールの設定
 * @returns {{ typeId: string, name: string }[]} 敵の種類の識別子と名前
 */
export function enemyChoices(config) {
  return enemyTypeIds(config).map((typeId) => ({ typeId, name: enemySpecOf(config, typeId).name }));
}

/**
 * 今の敵を指定した種類の敵（HP 満タン・決まりの状態は初期値）に入れ替え、ふつうに予告を決める。
 * 段取り中で、設定にある識別子で、今の敵の種類と違うときだけ。ステージの番号・通しのターンの番号・城の HP と本来の最大 HP・盤面・ゲージ・行動の回数・結果の集計は触らない（戦闘の記録は `spawnEnemy` で新しくなり、城の減った最大 HP は 0 に戻る）。戦闘のターンの番号は 1 に戻す。
 * 加算は今のステージの分。倒すと次のステージのふつうの敵になる。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {string} typeId 敵の種類の識別子
 * @returns {boolean} 入れ替えたら true
 */
export function switchEnemy(game, typeId) {
  if (!isPlanning(game)) return false;
  if (!enemyTypeIds(game.config).includes(typeId)) return false;
  if (typeId === game.enemy.typeId) return false;
  game.spawnEnemy(typeId);
  game.planIntent();
  return true;
}

/**
 * 通しの番号のステージへ入り、そのステージの敵（HP 満タン・決まりの状態は初期値）にして予告を決める共通の処理。
 * 選んだ道は行き先の段の長さに合わせ（`actMap.js` の `routeFittedTo`。同じ ACT なら重なる所までは今の道のまま）、道を選び終えた所から始める。敵は道の最後の地点の敵。
 * 段取り中で、道を選ぶのを待っておらず、行き先が今の通しの番号と違うときだけ。行き先は呼ぶ側が `actPlace.js` の答えで決める（区切りを数え直さない）。
 * 通しのターンの番号・城の HP と本来の最大 HP・盤面・ゲージ・行動の回数・結果の集計は触らない（戦闘の記録は `spawnEnemy` で新しくなり、城の減った最大 HP は 0 に戻る）。戦闘のターンの番号は 1 に戻る。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} target 行き先の通しの番号（ACT の表の中）
 * @returns {boolean} 移したら true
 */
function enterStageFor(game, target) {
  if (!isPlanning(game)) return false;
  if (game.isRoutePending() || target === game.stageNumber) return false;
  const { actIndex, actStage } = actPlaceOf(game.config.acts, target);
  const walked = actIndex === game.actPlace().actIndex ? game.route : [];
  const map = actMapOf(game.config, game.seed, actIndex);
  game.enterStage(target);
  game.route = routeFittedTo(map, walked, actStage);
  game.spawnEnemy(map.rows[actStage - 1].nodes[game.route[actStage - 1]].typeId);
  game.planIntent();
  return true;
}

/**
 * 今のステージで選んだ道を取り消し、道を選ぶのを待つ所へ戻す（地図の画面を出し直すため）。英雄は替えられるようにしない。
 * 段取り中で、道を選び終えているときだけ。選び直すと、その地点の敵（HP 満タン）との戦いが 1 ターン目から始まる。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 戻したら true
 */
export function undoRoute(game) {
  if (!isPlanning(game) || game.isRoutePending()) return false;
  game.route = game.route.slice(0, -1);
  return true;
}

/**
 * ステージの番号を今から delta だけ、今の ACT の中で移す。
 * 行き先は今の ACT のステージ1（`firstStage`）〜ボスのステージ（`bossStage`）に収める（ACT はまたがない）。
 * 段取り中で、delta が整数で、行き先が今と違うときだけ。触らない状態は `enterStageFor` と同じ。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} delta 移る数（整数。負なら戻る）
 * @returns {boolean} 移したら true
 */
export function moveStage(game, delta) {
  if (!isPlanning(game)) return false;
  if (!Number.isInteger(delta)) return false;
  const place = game.actPlace();
  const target = Math.min(place.bossStage, Math.max(place.firstStage, game.stageNumber + delta));
  return enterStageFor(game, target);
}

/**
 * ACT を今から delta だけ移し、その ACT のステージ1へ入る。
 * 行き先の ACT の行の番号は今の ACT の行の番号 + delta を表の範囲（0 〜 最後の行）に収める。ACT が変わらないとき（端で止まったとき）は何もしない。
 * 段取り中で、delta が整数のときだけ。行き先の通しの番号は `stageNumberAt` で求める。触らない状態は `enterStageFor` と同じ。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} delta 移る ACT の数（整数。負なら戻る）
 * @returns {boolean} 移したら true
 */
export function moveAct(game, delta) {
  if (!isPlanning(game)) return false;
  if (!Number.isInteger(delta)) return false;
  const { acts } = game.config;
  const actIndex = game.actPlace().actIndex;
  const targetIndex = Math.min(acts.length - 1, Math.max(0, actIndex + delta));
  if (targetIndex === actIndex) return false;
  return enterStageFor(game, stageNumberAt(acts, targetIndex, 1));
}

/**
 * 今の ACT のボスのステージ（`bossStage`）へ入る。段取り中で、今がボスのステージでないときだけ。触らない状態は `enterStageFor` と同じ。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 移したら true
 */
export function moveToBoss(game) {
  if (!isPlanning(game)) return false;
  return enterStageFor(game, game.actPlace().bossStage);
}

/**
 * 戦闘のターンの番号を指定した値にし、今の予告の攻撃の量を激昂の倍率で数え直す（乱数は呼ばない。元の番号に戻すと元の量）。
 * 段取り中で、1 以上の整数で、今の番号と違うときだけ。通しの番号・行動の回数・盤面・集計は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} turn 新しい番号（1 以上の整数）
 * @returns {boolean} 書き換えたら true
 */
export function setBattleTurn(game, turn) {
  if (!isPlanning(game)) return false;
  if (!Number.isInteger(turn) || turn < 1) return false;
  if (game.battleTurn === turn) return false;
  game.battleTurn = turn;
  if (game.enemy.intent) {
    game.enemy.intent = refreshIntent(enemySpecOf(game.config, game.enemy.typeId), game.enemy.intent, turn, game.config.rage);
  }
  return true;
}

/**
 * 今の敵の決まりの設定を返す。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {any} 行動の決まりの設定
 */
function currentBehavior(game) {
  return enemySpecOf(game.config, game.enemy.typeId).behavior;
}

/**
 * 今の敵に指定できる次の行動の識別子の並び（親と子を持つ敵は今の局面でできる行動だけ）。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {string[]} 識別子の並び
 */
export function intentChoiceIdsOf(game) {
  return intentChoiceIds(currentBehavior(game), enemySituationOf(game.enemy.parts));
}

/**
 * 敵の次の行動の選択肢の最大の数（全部の敵の、全部の局面の中で最も多いもの）。
 * @param {import('./config.js').Rules} config ルールの設定
 * @returns {number} 選択肢の数の最大
 */
export function intentChoiceSlotCount(config) {
  let max = 0;
  for (const typeId of enemyTypeIds(config)) {
    const { behavior } = enemySpecOf(config, typeId);
    for (const situation of [null, ...ENEMY_SITUATIONS]) {
      max = Math.max(max, intentChoiceIds(behavior, situation).length);
    }
  }
  return max;
}

/**
 * DEBUG で指定した行動の覚え（予告のオブジェクト → 指定した識別子）。モジュールの中に閉じる。
 * 「魅了」のように、指定しても予告の形から識別子を読み戻せない（敵についた量がないと空振りの形になる）行動を、
 * 同じ予告のオブジェクトの間だけ指定したとおりに見せるためのもの。予告が別のオブジェクトに置き換わる
 * （次のターンの `planIntent`・敵の切り替え・戦闘のターンの変更の数え直しなど）と、覚えは使われなくなる。
 * 弱い参照なので、置き換わった予告の覚えは残らない。ゲームの結果（予告の形）には関わらない。
 * @type {WeakMap<object, string>}
 */
const chosenIntentMemory = new WeakMap();

/**
 * 今の予告に当たる識別子。DEBUG で指定した予告のオブジェクトのままなら、指定した識別子（覚え）を返す。
 * そうでなければ予告の形から読み戻す（`chosenIntentOf`。今の決まりの状態も渡す。`cycle` は振りかぶりの長さ、`avenge` は復讐の剣までの残りのターンを状態から読む）。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {string|null} 識別子。予告がなければ null
 */
export function currentIntentChoice(game) {
  const { intent } = game.enemy;
  if (intent && chosenIntentMemory.has(intent)) return chosenIntentMemory.get(intent);
  return chosenIntentOf(currentBehavior(game), intent, game.enemy.behaviorState);
}

/**
 * 敵の次の行動を指定する。段取り中で、敵の HP が 0 より大きく、今の敵に指定できる識別子で、
 * 今の予告と違うときだけ、予告と決まりの状態を入れ替える（量の抽選は `game.random`。今の決まりの状態を `planChosenIntent` へ渡す）。
 * 加算と防御の量は `game.intentOf` で付ける。首を持つ敵の一斉攻撃は、今の首の数（`game.enemyHeads()?.count`）の本数に量を並べる
 * （首の数は HP から決まるので、HP の操作の後の HP のときの数。首を持たない敵は null を渡す）。
 * 軍勢を持つ敵の「総攻撃の構え」「総攻撃」は、今の軍勢の値（`game.legionView()`）の人数で作る（持たない敵は null を渡す）。
 * 入れ替えた予告のオブジェクトと指定した識別子を覚え（`chosenIntentMemory`）、`currentIntentChoice` が同じ予告の間は指定した識別子を返す
 * （「魅了」が空振りの形になっても選択肢の表示は「魅了」のまま）。
 * 予告を入れ替えた後に、穴掘りの状態を `advanceBurrow`（ターンの始まりと同じ引数の形）で入れ直す（穴掘りを持たない敵は null のまま）。
 * 2つの組（待機 `waiting`・城を攻撃する予定 `raid`）を重ねない決まり: 「穴を掘る」を選ぶと数を引き直して待機させ、`raid` は 0 にする（前の組を置き換える。
 * 一度選ぶとそのターンの城への攻撃の予定は消え、戻らない）。ほかを選ぶと待機は 0 にし、`raid` はそのまま。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {string} id 行動の識別子
 * @returns {boolean} 入れ替えたら true
 */
export function chooseEnemyIntent(game, id) {
  if (!isPlanning(game)) return false;
  if (!(game.enemy.hp > 0)) return false;
  if (!intentChoiceIdsOf(game).includes(id)) return false;
  if (currentIntentChoice(game) === id) return false;
  const { action, state } = planChosenIntent(
    currentBehavior(game), id, game.random, game.enemyUnitPoints(), game.enemy.behaviorState, game.enemyHeads()?.count ?? null,
    game.legionView());
  game.enemy.intent = game.intentOf(action);
  chosenIntentMemory.set(game.enemy.intent, id);
  game.enemy.behaviorState = state;
  game.enemy.burrow = advanceBurrow(
    enemySpecOf(game.config, game.enemy.typeId), game.enemy.burrow ?? null, game.enemy.intent, game.battleTurn, game.config.rage, game.random);
  return true;
}

/**
 * 体力を書き換える共通の処理（1 以上・最大 HP 以下の整数で、今の値と違うときだけ）。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {{ hp: number, maxHp: number }} target 城または敵
 * @param {number} hp 新しい HP
 * @returns {boolean} 書き換えたら true
 */
function setHp(game, target, hp) {
  if (!isPlanning(game)) return false;
  if (!Number.isInteger(hp) || hp < 1 || hp > target.maxHp) return false;
  if (target.hp === hp) return false;
  target.hp = hp;
  return true;
}

/**
 * 城の HP を指定した値にする（0 にはしない）。今の最大（本来の最大 − 減った分。`currentMaxHpOf`）を超える値は、今の最大で頭打ちにする
 * （DEBUG タブが本来の最大を渡すと、今の最大まで直す）。段取り中で、1 以上の整数で、頭打ちの後の値が今の HP と違うときだけ。減った最大 HP は変えない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} hp 新しい HP（1 以上の整数）
 * @returns {boolean} 書き換えたら true
 */
export function setCastleHp(game, hp) {
  if (!Number.isInteger(hp) || hp < 1) return false;
  return setHp(game, game.castle, Math.min(hp, currentMaxHpOf(game.castle)));
}

/**
 * 敵の HP を指定した値にする（0 にはしない）。親と子を持つ敵は、親と子の HP を `partsWithTotal` で決める
 * （満タンは親子とも最大。「1 にする」は親が生きていれば親 1・子 0、親が 0 なら子 1）。予告は変えない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} hp 新しい HP（1 以上・最大 HP 以下の整数）
 * @returns {boolean} 書き換えたら true
 */
export function setEnemyHp(game, hp) {
  const { enemy } = game;
  const brood = enemySpecOf(game.config, enemy.typeId).brood;
  const parts = enemy.parts;
  if (!brood || !parts) return setHp(game, enemy, hp);
  if (!setHp(game, enemy, hp)) return false;
  enemy.parts = partsWithTotal(brood, enemy.maxHp, parts, hp);
  return true;
}

/**
 * 親か子の HP を 0 にする共通の処理（段取り中で、親と子を持ち、その部分が 0 より大きいときだけ）。
 * もう片方が 0 のときは 1 を残す（倒したことにしない）。`hp` は合計にする。予告は変えない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {'parent'|'child'} part 0 にする側
 * @returns {boolean} 書き換えたら true（条件外・変わらないときは false）
 */
function zeroEnemyPart(game, part) {
  if (!isPlanning(game)) return false;
  const { enemy } = game;
  if (!enemy.parts || !(enemy.parts[part] > 0)) return false;
  const next = zeroPart(enemy.parts, part);
  if (next.parent === enemy.parts.parent && next.child === enemy.parts.child) return false;
  enemy.parts = next;
  enemy.hp = next.parent + next.child;
  return true;
}

/**
 * 子の HP を 0 にする（親が 0 なら 1 を残す）。予告は変えない（次のターンの予告から怒る）。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 書き換えたら true
 */
export function zeroEnemyChild(game) {
  return zeroEnemyPart(game, 'child');
}

/**
 * 親の HP を 0 にする（子が 0 なら 1 を残す）。今の予告が今の局面で指定できない行動になったときは、
 * ふつうに予告を決め直す（乱数はゲームの乱数）。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 書き換えたら true
 */
export function zeroEnemyParent(game) {
  if (!zeroEnemyPart(game, 'parent')) return false;
  if (!intentChoiceIdsOf(game).includes(currentIntentChoice(game))) game.planIntent();
  return true;
}

/**
 * 待っている子の数を書き換え、今の予告の子の数も合わせる共通の処理（段取り中で、子を持つ敵のときだけ呼ぶ）。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {any} spec 今の敵の設定
 * @param {number} minions 新しい子の数
 * @returns {void}
 */
function setEnemyMinions(game, spec, minions) {
  const { enemy } = game;
  enemy.minions = minions;
  if (enemy.intent) enemy.intent = intentWithMinions(spec, enemy.intent, minions);
}

/**
 * 待っている子・亡者（次のターンに襲う子スライム・亡者）を count 体足す。予告の子の数も合わせる。
 * 段取り中で、count が 1 以上の整数で、敵が子を持ち（`hasMinions(spec)`。設定に `split` か `raise` がある）、敵の HP が 0 より大きいときだけ。
 * 行動の回数・乱数・HP は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} count 足す数（1 以上の整数）
 * @returns {boolean} 足したら true（条件外・子を持たない敵なら false）
 */
export function addEnemyMinions(game, count) {
  if (!isPlanning(game)) return false;
  if (!Number.isInteger(count) || count < 1) return false;
  const spec = enemySpecOf(game.config, game.enemy.typeId);
  if (!hasMinions(spec)) return false;
  if (!(game.enemy.hp > 0)) return false;
  setEnemyMinions(game, spec, (game.enemy.minions ?? 0) + count);
  return true;
}

/**
 * 待っている子・亡者を 0 体にする。予告の子の数も合わせる。
 * 段取り中で、敵が子を持ち、子が 1 体以上いるときだけ。行動の回数・乱数・HP は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 0 にしたら true（条件外・子を持たない敵・もう 0 なら false）
 */
export function clearEnemyMinions(game) {
  if (!isPlanning(game)) return false;
  const spec = enemySpecOf(game.config, game.enemy.typeId);
  if (!hasMinions(spec)) return false;
  if (!(game.enemy.minions > 0)) return false;
  setEnemyMinions(game, spec, 0);
  return true;
}

/**
 * 軍勢の人数を書き換え、今の予告の人数も軍勢の数以下に合わせる共通の処理（段取り中で、軍勢を持つ敵のときだけ呼ぶ）。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {any} spec 今の敵の設定
 * @param {number} count 新しい人数（上限・0 に収める）
 * @returns {void}
 */
function setEnemyLegion(game, spec, count) {
  const { enemy } = game;
  enemy.legion = withLegionCount(spec, enemy.legion, count, enemy.maxHp);
  if (enemy.intent) enemy.intent = intentWithLegion(enemy.intent, enemy.legion);
}

/**
 * 軍勢を count 人足す（上限で止まる）。予告の人数も軍勢の数以下に合わせる（総攻撃・構えのとき）。
 * 段取り中で、count が 1 以上の整数で、敵が軍勢を持ち（`hasLegion(spec)`）、敵の HP が 0 より大きいときだけ。
 * 行動の回数・乱数・HP は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} count 足す人数（1 以上の整数）
 * @returns {boolean} 足したら true（条件外・軍勢を持たない敵なら false）
 */
export function addEnemyLegion(game, count) {
  if (!isPlanning(game)) return false;
  if (!Number.isInteger(count) || count < 1) return false;
  const spec = enemySpecOf(game.config, game.enemy.typeId);
  if (!hasLegion(spec)) return false;
  if (!(game.enemy.hp > 0)) return false;
  setEnemyLegion(game, spec, game.enemy.legion.count + count);
  return true;
}

/**
 * 軍勢を 0 人にする。予告の人数も軍勢の数以下に合わせる（総攻撃・構えのとき）。
 * 段取り中で、敵が軍勢を持ち、軍勢が 1 人以上いて、敵の HP が 0 より大きいときだけ。行動の回数・乱数・HP は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 0 にしたら true（条件外・軍勢を持たない敵・もう 0 なら false）
 */
export function clearEnemyLegion(game) {
  if (!isPlanning(game)) return false;
  const spec = enemySpecOf(game.config, game.enemy.typeId);
  if (!hasLegion(spec)) return false;
  if (!(game.enemy.hp > 0)) return false;
  if (!(game.enemy.legion.count > 0)) return false;
  setEnemyLegion(game, spec, 0);
  return true;
}

/**
 * 持ち越した溜めを書き換え、今の予告も溜めを付け直す共通の処理（`stockedIntent`。体当たりは溜めを足した威力全体にそのときの激昂の倍率をかけて数え直す。段取り中で、溜めを持ち越す敵のときだけ呼ぶ）。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {any} spec 今の敵の設定
 * @param {number} stock 新しい溜め（0 以上の整数）
 * @returns {void}
 */
function setEnemyStock(game, spec, stock) {
  const { enemy } = game;
  enemy.defenseStock = stock;
  if (enemy.intent) enemy.intent = stockedIntent(spec, enemy.intent, stock, game.battleTurn, game.config.rage);
}

/**
 * 持ち越した溜めを count だけ足す。予告も付け直す（防御を取る・攻撃・身をかがめるは防御、体当たりは溜めを足した威力全体にそのときの激昂の倍率がかかって威力が変わる）。
 * 段取り中で、count が 1 以上の整数で、溜めを持ち越す敵（`carriesDefense(spec)`）で、敵の HP が 0 より大きいときだけ。
 * 行動の回数・乱数・HP は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} count 足す量（1 以上の整数）
 * @returns {boolean} 足したら true（条件外・溜めを持ち越さない敵なら false）
 */
export function addEnemyStock(game, count) {
  if (!isPlanning(game)) return false;
  if (!Number.isInteger(count) || count < 1) return false;
  const spec = enemySpecOf(game.config, game.enemy.typeId);
  if (!carriesDefense(spec)) return false;
  if (!(game.enemy.hp > 0)) return false;
  setEnemyStock(game, spec, (game.enemy.defenseStock ?? 0) + count);
  return true;
}

/**
 * 持ち越した溜めを 0 にする。予告も付け直す（防御を取るのターンは今回足す量が残る）。
 * 段取り中で、溜めを持ち越す敵で、溜めが 1 以上のときだけ。行動の回数・乱数・HP は触らない。
 * 体当たりの攻撃の分は残る。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 0 にしたら true（条件外・溜めを持ち越さない敵・もう 0 なら false）
 */
export function clearEnemyStock(game) {
  if (!isPlanning(game)) return false;
  const spec = enemySpecOf(game.config, game.enemy.typeId);
  if (!carriesDefense(spec)) return false;
  if (!(game.enemy.defenseStock > 0)) return false;
  setEnemyStock(game, spec, 0);
  return true;
}

/**
 * 復讐の剣の溜まった量を書き換える共通の処理（段取り中で、復讐の剣を持つ敵のときだけ呼ぶ）。
 * 決まりの状態の `stock` と今の予告（`intentWithRevengeStock`。復讐の剣のターンは攻撃の量も同じ量になる）を必ず両方直す。残りのターンは変えない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} stock 新しい溜まった量（0 以上の整数）
 * @returns {void}
 */
function setEnemyRevenge(game, stock) {
  const { enemy } = game;
  enemy.behaviorState = { ...enemy.behaviorState, stock };
  if (enemy.intent) enemy.intent = intentWithRevengeStock(enemy.intent, stock);
}

/**
 * 復讐の剣の溜まった量を count だけ足す。今の予告の量も合わせる。
 * 段取り中で、count が 1 以上の整数で、敵が復讐の剣を持ち（`hasRevenge(spec)`）、敵の HP が 0 より大きいときだけ。
 * 行動の回数・乱数・HP は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} count 足す量（1 以上の整数）
 * @returns {boolean} 足したら true（条件外・復讐の剣を持たない敵なら false）
 */
export function addEnemyRevenge(game, count) {
  if (!isPlanning(game)) return false;
  if (!Number.isInteger(count) || count < 1) return false;
  if (!hasRevenge(enemySpecOf(game.config, game.enemy.typeId))) return false;
  if (!(game.enemy.hp > 0)) return false;
  setEnemyRevenge(game, game.enemy.behaviorState.stock + count);
  return true;
}

/**
 * 復讐の剣の溜まった量を 0 にする。今の予告の量も合わせる。
 * 段取り中で、敵が復讐の剣を持ち、溜まった量が 1 以上のときだけ。行動の回数・乱数・HP は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 0 にしたら true（条件外・復讐の剣を持たない敵・もう 0 なら false）
 */
export function clearEnemyRevenge(game) {
  if (!isPlanning(game)) return false;
  if (!hasRevenge(enemySpecOf(game.config, game.enemy.typeId))) return false;
  if (!(game.enemy.behaviorState.stock > 0)) return false;
  setEnemyRevenge(game, 0);
  return true;
}

/**
 * チャージ中のメテオの量を書き換える共通の処理（段取り中で、メテオを持つ敵で、敵の HP が 0 より大きく、今の予告がチャージで、
 * 量が 1 以上のときだけ。0 より下にはならない）。決まりの状態の `power` と今の予告（`intentWithMeteorPower`）を必ず両方直す。
 * 残りのターンは変えない。行動の回数・乱数・HP は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {(power: number) => number} nextOf 今の量から新しい量を求める関数
 * @returns {boolean} 書き換えたら true
 */
function setEnemyMeteor(game, nextOf) {
  if (!isPlanning(game)) return false;
  const { enemy } = game;
  if (!hasMeteor(enemySpecOf(game.config, enemy.typeId))) return false;
  if (!(enemy.hp > 0)) return false;
  if (enemy.intent?.variant !== 'gather' || !(enemy.behaviorState.power > 0)) return false;
  const power = Math.max(0, nextOf(enemy.behaviorState.power));
  enemy.behaviorState = { ...enemy.behaviorState, power };
  enemy.intent = intentWithMeteorPower(enemy.intent, power);
  return true;
}

/**
 * チャージ中のメテオの量を count だけ減らす（0 より下にはならない）。今の予告の量も合わせる。
 * 段取り中で、count が 1 以上の整数で、敵がメテオを持ち、敵の HP が 0 より大きく、今の予告がチャージで、量が 1 以上のときだけ。
 * 0 になると、攻防の後の次の行動はスタンになる。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {number} count 減らす量（1 以上の整数）
 * @returns {boolean} 減らしたら true（条件外・メテオを持たない敵・チャージ以外のターンなら false）
 */
export function reduceEnemyMeteor(game, count) {
  if (!Number.isInteger(count) || count < 1) return false;
  return setEnemyMeteor(game, (power) => power - count);
}

/**
 * チャージ中のメテオの量を 0 にする。今の予告の量も合わせる。
 * 段取り中で、敵がメテオを持ち、敵の HP が 0 より大きく、今の予告がチャージで、量が 1 以上のときだけ。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 0 にしたら true（条件外・メテオを持たない敵・チャージ以外のターン・もう 0 なら false）
 */
export function clearEnemyMeteor(game) {
  return setEnemyMeteor(game, () => 0);
}

/**
 * 敵が数えた行動の数を、1つの種類だけ 1 足す（上限で止まる）。
 * 段取り中で、敵の HP が 0 より大きく、敵が行動を数え（`game.enemy.study` が null でない）、知っている種類で、数が上限未満のときだけ。
 * 行動の回数・乱数・HP・予告・せりふの回数は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {string} kind 種類（`COUNT_KINDS`）
 * @returns {boolean} 足したら true（条件外・数えない敵・上限なら false）
 */
export function addEnemyStudy(game, kind) {
  if (!isPlanning(game)) return false;
  const { enemy } = game;
  if (!(enemy.hp > 0)) return false;
  const state = enemy.study ?? null;
  const next = studyWithOneMore(enemySpecOf(game.config, enemy.typeId), state, kind);
  if (next === state) return false;
  enemy.study = next;
  return true;
}

/**
 * 敵が数えた行動の数を全部 0 にする。
 * 段取り中で、敵の HP が 0 より大きく、敵が行動を数え、数が 1 つでもあるときだけ。行動の回数・乱数・HP・予告・せりふの回数は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 0 にしたら true（条件外・数えない敵・もう全部 0 なら false）
 */
export function clearEnemyStudy(game) {
  if (!isPlanning(game)) return false;
  const { enemy } = game;
  if (!(enemy.hp > 0)) return false;
  const state = enemy.study ?? null;
  if (state === null || Object.values(state).every((count) => count === 0)) return false;
  enemy.study = clearedStudy(state);
  return true;
}

/**
 * 持ち場に残る火を1回分（設定の `embers.count`。上限 `embers.max` まで）足す。立っている兵は燃えない。
 * 段取り中で、敵の HP が 0 より大きく、敵が残り火を持ち、知っている持ち場で、火が上限未満のときだけ。
 * 行動の回数・乱数・HP・予告・ゲージは触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {string} gauge 足す持ち場（ゲージの識別子）
 * @returns {boolean} 足したら true（条件外・火を持たない敵・上限なら false）
 */
export function addEnemyEmbers(game, gauge) {
  if (!isPlanning(game)) return false;
  const { enemy } = game;
  if (!(enemy.hp > 0)) return false;
  const state = enemy.embers ?? null;
  const next = embersWithMore(enemySpecOf(game.config, enemy.typeId), state, gauge);
  if (next === state) return false;
  enemy.embers = next;
  return true;
}

/**
 * 持ち場に残る火を全部消す（燃えた自動兵士の記録は残す）。
 * 段取り中で、敵の HP が 0 より大きく、敵が残り火を持ち、火が 1 つでもあるときだけ。行動の回数・乱数・HP・予告・ゲージは触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 消したら true（条件外・火を持たない敵・もう全部 0 なら false）
 */
export function clearEnemyEmbers(game) {
  if (!isPlanning(game)) return false;
  const { enemy } = game;
  if (!(enemy.hp > 0)) return false;
  const state = enemy.embers ?? null;
  if (state === null || Object.values(state.counts).every((count) => count === 0)) return false;
  enemy.embers = clearedEmbers(state);
  return true;
}

/**
 * 兵器を出す。段取り中で、攻城兵器を持つ敵（`hasSiege(spec)`）で、敵の HP が 0 より大きく、兵器がないときだけ、
 * 今のターンに兵器を出す（`spawnSiegeEngine`。出てから撃つまでのターンの抽選に `game.random` を 1 回。`untilNext` は null）。行動の回数・HP・予告は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 出したら true（条件外・兵器を持たない敵・兵器がすでにあるなら false）
 */
export function spawnEnemySiege(game) {
  if (!isPlanning(game)) return false;
  const spec = enemySpecOf(game.config, game.enemy.typeId);
  if (!hasSiege(spec)) return false;
  if (!(game.enemy.hp > 0)) return false;
  const siege = game.enemy.siege ?? null;
  if (siege === null || siege.engine !== null) return false;
  game.enemy.siege = { engine: spawnSiegeEngine(spec, game.stageBonus(), game.random), untilNext: null };
  return true;
}

/**
 * 今の兵器をこのターンに発動する（撃つまでのターンを 0 にする。威力は今のターンの激昂の倍率で求め直る）。
 * 段取り中で、兵器があり、撃つまでのターンが 1 以上のときだけ。行動の回数・乱数・HP・予告は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 変えたら true（条件外・兵器がない・もう発動するターンなら false）
 */
export function fireEnemySiegeNow(game) {
  if (!isPlanning(game)) return false;
  const engine = game.enemy.siege?.engine ?? null;
  if (engine === null || !(engine.turnsLeft > 0)) return false;
  engine.turnsLeft = 0;
  return true;
}

/**
 * 今の兵器の HP を 1 にする。段取り中で、兵器があり、HP が 1 より大きいときだけ。行動の回数・乱数・予告は触らない。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 変えたら true（条件外・兵器がない・もう 1 なら false）
 */
export function setEnemySiegeHpToOne(game) {
  if (!isPlanning(game)) return false;
  const engine = game.enemy.siege?.engine ?? null;
  if (engine === null || !(engine.hp > 1)) return false;
  engine.hp = 1;
  return true;
}

/**
 * DEBUG タブに並べる強化の識別子の並び（設定に書いた順）。
 * @param {import('./config.js').Rules} config ルールの設定
 * @returns {string[]} 強化の種類の識別子
 */
export function upgradeChoices(config) {
  return upgradeIds(config);
}

/**
 * 強化を1つ取る（DEBUG の「取る」。値は乱数なしの決まった値）。段取り中で、一覧にある識別子で、上限に着いていないときだけ（上限では何もしない）。
 * 自動兵士・アクションポイント・「次の戦闘の間」は次のターンの頭から効く（今のターンのゲージ・行動の数は変えない）。控えの枠はその場で増える。列もその場で右端に空の列が増える。
 * 精鋭の確率・能力は次に放つときから効く。城の最大 HP は、取ったときにすぐ最大 HP も今の HP も増える。
 * 常時の行動は次のターンの頭から効く。城が一度だけ倒れないは取るとすぐ効く。
 * ジョーカーを足す強化は、その場で山札に札が増える（ゲームの乱数で入る山札と位置を決める）。
 * 英雄の枠を足す強化は、枠の数はその場で増え、2つ目の枠は次に地図の画面が出たときから使える。
 * 控えに置くが無料は取るとすぐ効く（次に控えに置く操作から行動を使わない）。
 * ジョーカーがすぐ戻るは次に待っている札の行き先を決めるときから効く。
 * 総攻撃は取るとすぐ使える（放つボタンの下にバーが出る）。
 * 状態異常防御は取るとすぐ効く（次に起きる敵の妨害から防ぐ）。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {string} id 強化の種類の識別子
 * @returns {boolean} 取ったら true（条件外・上限なら false）
 */
export function addUpgrade(game, id) {
  if (!isPlanning(game)) return false;
  if (!upgradeIds(game.config).includes(id)) return false;
  if (isUpgradeCapped(game.config, game.upgrades, id)) return false;
  takeUpgrade(game, id, fixedUpgradeValue(game.config, game.upgrades, id, game.upgradeTotals()));
  return true;
}

/**
 * 取った強化をすべて外す。段取り中で、取った強化があるときだけ。控えは設定の枠の数に戻り（外した枠の札は捨て札の後ろへ）、「この戦闘の間」の足し分は 0 になる。今のターンの行動の数は変えない。
 * 列は設定の列の数に戻り（外した列の札は捨て札の後ろへ。ジョーカーがあれば数字は未定に、外した列を指す混乱の印は外れ、♫ の印は残りの列から選び直す）。
 * 常時の行動は次のターンの頭から戻る。城が一度だけ倒れないは、すべて外すと使ったか（`game.endureUsed`）も偽に戻る。
 * 足したジョーカーの札は、どこにあっても取り除く（列から抜いたときは列の残りの数字を求め直し、控えなら枠を空にする）。
 * 2つ目の枠を空にし、2人目の札を取り除く（ジョーカーを足す強化と両方取っていても、外した後のジョーカーは1つ目の枠の札だけ）。
 * 控えに置くが無料は、外すと次の操作から控えに置くのに行動を使う。
 * ジョーカーがすぐ戻るは、使った回数（`game.jokerReturnsUsed`）を 0 に戻す（待っている札は待ったまま。足した札は「ジョーカーを足す」の外すで取り除く）。
 * 総攻撃は、外すとバーが消え、このターンに使った回数（`game.releaseAllUsed`）も 0 に戻る。
 * 状態異常防御は、外すと次の妨害から防がず、使った回数（`game.ailmentGuardsUsed`）も 0 に戻る。
 * 外した結果、金貨を換える控えの英雄が効くようになれば、貯まっている金貨をその場で換える（`Game.enlistCoins`）。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 外したら true
 */
export function clearAllUpgrades(game) {
  if (!isPlanning(game)) return false;
  if (takenUpgradeList(game.config, game.upgrades).length === 0) return false;
  clearUpgrades(game);
  game.enlistCoins();
  return true;
}

/**
 * 3択を出す（選ぶと今の段取りへ戻る。ステージは進まない）。段取り中だけ。候補は今のプレイ用の乱数で引く。
 * @param {import('./Game.js').Game} game ゲーム
 * @returns {boolean} 3択の段階にしたら true
 */
export function openUpgradeChoice(game) {
  if (!isPlanning(game)) return false;
  game.offerUpgrades('normal', 'planning');
  return true;
}

/**
 * ACT バフを出す（選ぶと今の段取りへ戻る。ステージは進まない）。段取り中だけ。候補は今のプレイ用の乱数で引く。
 * 中断データには残らない（行き先が段取りなので、保存されても `isStageConsistent` で捨てられる）。
 * もらえる英雄は今のステージの ACT の段で決まる（もらえる英雄の表に行のない ACT では出ない）。`heroRaises` は DEBUG タブが記録から作って渡す。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} [heroRaises] 英雄ごとの、もらったら記録がどう変わるか（渡さなければ英雄はもらえない）
 * @returns {boolean} 3択の段階（ACT バフ）にしたら true
 */
export function openActBuff(game, heroRaises = {}) {
  if (!isPlanning(game)) return false;
  game.offerUpgrades('actBuff', 'planning', heroRaises);
  return true;
}

/**
 * クリアの報酬を出す（選んで「結果へ」を押すと今の段取りへ戻る。ステージは進まない）。段取り中で、選べる英雄が1人でもいるときだけ。乱数は使わない。
 * 中断データに控えるベストはない（`bests` は null）。`heroRaises` は DEBUG タブが記録から作って渡す。
 * @param {import('./Game.js').Game} game ゲーム
 * @param {Object<string, import('./heroRecord.js').HeroRaise|null>} heroRaises 英雄ごとの、もらったら記録がどう変わるか
 * @returns {boolean} 報酬の段階にしたら true（段取り中でない・選べる英雄がいなければ false）
 */
export function openClearReward(game, heroRaises) {
  if (!isPlanning(game)) return false;
  if (!hasRewardPick(heroRaises, game.config)) return false;
  game.offerClearReward('planning', null);
  return true;
}
