/**
 * 敵ごとの攻防の見せ方・速さ・駆け寄りの値・飛び方の値は表示の設定（`js/looks/enemyLooks.js`）から引き、攻撃の見せ方ごとの段の作り方の表を持つ。引くだけで、描画も状態の変更もしない。
 * 大きな一撃（兵器の撃つ段を含む）・ための動き（群れの体のための動きを含む）の表も持つ。
 */

import { ENEMY_LOOKS } from '../looks/enemyLooks.js';

/**
 * 攻撃の見せ方ごとの段の作り方。
 * @typedef {Object} AttackShow
 * @property {'enemy'|'flame'|null} unit 出す敵の側の兵の種類（打撃は null）
 * @property {'offscreen'|'mouth'|'legion'|null} from 兵の出る場所（打撃は null。`legion`＝軍勢の兵と入れ替えて、その並んでいた場所から出る）
 * @property {'block'|'strikeBlock'} blockStep 相殺の段の種類
 * @property {'bulwarkBlock'|'strikeBulwark'} bulwarkStep 先頭で受け止める勇者が敵自身の分を受ける段の種類（敵の側の兵・炎が出る見せ方は `bulwarkBlock`、打撃は `strikeBulwark`）
 * @property {'castleHit'|'strikeCastle'} castleStep 城の被害の段の種類
 * @property {boolean} dashes 真なら絵が駆け寄る（駆け寄りの値は `enemyDash` で引く）
 * @property {boolean} soars 真なら最初の駆け寄りの前に飛び上がる段を入れる（飛び方の値は `enemyFlight` で引く。`flightShow.js` の `insertFlightSteps` が読む）
 * @property {boolean} falls 真なら打撃の段の前に空から岩が落ちる段を入れる（`meteorFallShow.js` の `insertMeteorFallSteps`。`battleSteps.js` が読む）
 */

/**
 * 攻撃の見せ方の表（見せ方の名前 → 段の作り方）。
 * @type {Readonly<Record<string, Readonly<AttackShow>>>}
 */
export const ATTACK_SHOWS = Object.freeze({
  march: Object.freeze({ unit: 'enemy', from: 'offscreen', blockStep: 'block', bulwarkStep: 'bulwarkBlock', castleStep: 'castleHit', dashes: false, soars: false, falls: false }),
  flames: Object.freeze({ unit: 'flame', from: 'mouth', blockStep: 'block', bulwarkStep: 'bulwarkBlock', castleStep: 'castleHit', dashes: false, soars: false, falls: false }),
  sortie: Object.freeze({ unit: 'enemy', from: 'legion', blockStep: 'block', bulwarkStep: 'bulwarkBlock', castleStep: 'castleHit', dashes: false, soars: false, falls: false }),
  strike: Object.freeze({ unit: null, from: null, blockStep: 'strikeBlock', bulwarkStep: 'strikeBulwark', castleStep: 'strikeCastle', dashes: false, soars: false, falls: false }),
  dash: Object.freeze({ unit: null, from: null, blockStep: 'strikeBlock', bulwarkStep: 'strikeBulwark', castleStep: 'strikeCastle', dashes: true, soars: false, falls: false }),
  swoop: Object.freeze({ unit: null, from: null, blockStep: 'strikeBlock', bulwarkStep: 'strikeBulwark', castleStep: 'strikeCastle', dashes: true, soars: true, falls: false }),
  meteor: Object.freeze({ unit: null, from: null, blockStep: 'strikeBlock', bulwarkStep: 'strikeBulwark', castleStep: 'strikeCastle', dashes: false, soars: false, falls: true }),
});

/**
 * 防御の見せ方ごとの段の作り方。
 * @typedef {Object} DefenseShow
 * @property {'enemyGuard'|null} unit 出す敵の側の守りの兵の種類（シールドは null）
 * @property {'enemyBlock'|'shieldBlock'} blockStep 敵の防御が攻撃を受け止める段の種類
 */

/**
 * 防御の見せ方の表（体の見せ方 → 防御の見せ方）。
 * @type {Readonly<Record<'horde'|'figure'|'brood'|'retinue'|'legion', Readonly<DefenseShow>>>}
 */
export const DEFENSE_SHOWS = Object.freeze({
  horde: Object.freeze({ unit: 'enemyGuard', blockStep: 'enemyBlock' }),
  figure: Object.freeze({ unit: null, blockStep: 'shieldBlock' }),
  brood: Object.freeze({ unit: null, blockStep: 'shieldBlock' }),
  retinue: Object.freeze({ unit: 'enemyGuard', blockStep: 'enemyBlock' }),
  legion: Object.freeze({ unit: null, blockStep: 'shieldBlock' }),
});

/**
 * 体の見せ方ごとの「群れの体を持つか」の表（`horde`・`brood`・`retinue`・`legion` は真、`figure` は偽）。
 * @type {Readonly<Record<'horde'|'figure'|'brood'|'retinue'|'legion', boolean>>}
 */
export const HORDE_BODIES = Object.freeze({
  horde: true,
  figure: false,
  brood: true,
  retinue: true,
  legion: true,
});

/**
 * 攻城兵器の撃つ段の見せ方の表（敵の種類に依らない）。`heavy` は撃つ段を大きな一撃にするか。
 * @type {Readonly<{heavy: boolean}>}
 */
export const SIEGE_SHOW = Object.freeze({ heavy: true });

/**
 * 敵の種類の見せ方（その敵の見え方の `show`）を引く。
 * @param {string} typeId 敵の種類の識別子
 * @param {string} name 呼び出し元の関数名（Error の文の頭）
 * @returns {Readonly<import('../looks/enemyLooks.js').ShowLook>}
 * @throws {Error} 見せ方のない敵の種類のとき
 */
function showOf(typeId, name) {
  if (!Object.prototype.hasOwnProperty.call(ENEMY_LOOKS, typeId)) {
    throw new Error(`${name}: 見せ方のない敵の種類 ${typeId}`);
  }
  return ENEMY_LOOKS[typeId].show;
}

/**
 * 敵の体の見せ方を返す。
 * @param {string} typeId 敵の種類の識別子
 * @returns {'horde'|'figure'|'brood'|'retinue'|'legion'} `horde`＝HP の群れ／`figure`＝絵／`brood`＝絵と群れの両方／`retinue`＝絵と群れの両方（守りは盾の兵が陣地に並ぶ）／`legion`＝絵と軍勢の群れの両方（群れは HP と別に数える）
 */
export function enemyBodyStyle(typeId) {
  return showOf(typeId, 'enemyBodyStyle').body;
}

/**
 * 敵が群れの体を持つか（体の見せ方が `horde`・`brood`・`retinue`・`legion`）を返す。
 * @param {string} typeId 敵の種類の識別子
 * @returns {boolean} 群れの体を持つなら true
 */
export function enemyHasHorde(typeId) {
  return HORDE_BODIES[showOf(typeId, 'enemyHasHorde').body];
}

/**
 * 敵の防御の見せ方（体の見せ方で決まる守りの兵・受け止める段）を返す。
 * @param {string} typeId 敵の種類の識別子
 * @returns {Readonly<DefenseShow>}
 */
export function enemyDefenseShow(typeId) {
  return DEFENSE_SHOWS[showOf(typeId, 'enemyDefenseShow').body];
}

/**
 * 敵の攻撃の見せ方（段の作り方）を返す。行動の中の種類が表になければ `default` を引く。`js/scenes/soundCues.js` の `ENEMY_ATTACK_SE` も同じ引き方。
 * @param {string} typeId 敵の種類の識別子
 * @param {string|undefined} variant 予告の行動の中の種類（なければ既定）
 * @returns {Readonly<AttackShow>}
 */
export function enemyAttackShow(typeId, variant) {
  const attacks = showOf(typeId, 'enemyAttackShow').attacks;
  const key =
    typeof variant === 'string' && Object.prototype.hasOwnProperty.call(attacks, variant)
      ? variant
      : 'default';
  return ATTACK_SHOWS[attacks[key]];
}

/**
 * 行動の中の種類を表の引き鍵にする（文字列ならそのまま、なければ `default`）。
 * 攻撃の見せ方（`enemyAttackShow`）と違い、表にない中の種類を `default` に置き換えない。
 * @param {string|undefined} variant 行動の中の種類
 * @returns {string} 引き鍵
 */
function variantKey(variant) {
  return typeof variant === 'string' ? variant : 'default';
}

/**
 * 敵の攻撃が大きな一撃かを返す（サラマンダーの爪のように表にない中の種類は false）。
 * @param {string} typeId 敵の種類の識別子
 * @param {string|undefined} variant 予告の行動の中の種類（なければ既定）
 * @returns {boolean} 大きな一撃なら true
 */
export function isHeavyAttack(typeId, variant) {
  return showOf(typeId, 'isHeavyAttack').heavy.includes(variantKey(variant));
}

/**
 * 攻城兵器の撃つ段が大きな一撃か（`SIEGE_SHOW.heavy`）を返す。
 * @returns {boolean} 大きな一撃なら true
 */
export function isHeavySiegeFire() {
  return SIEGE_SHOW.heavy;
}

/**
 * 振りかぶり・吸い込みの攻防で、ための動きを見せるかを返す。
 * @param {string} typeId 敵の種類の識別子
 * @param {string|undefined} variant 予告の行動の中の種類（なければ既定）
 * @returns {boolean} ための動きを見せるなら true
 */
export function hasChargeShow(typeId, variant) {
  return showOf(typeId, 'hasChargeShow').charge.includes(variantKey(variant));
}

/**
 * 体に当たるとへこむ敵かを返す（スライムだけ true）。
 * @param {string} typeId 敵の種類の識別子
 * @returns {boolean} へこむなら true
 */
export function enemyDents(typeId) {
  return showOf(typeId, 'enemyDents').dents;
}

/**
 * 敵の動きの速さと止めの長さの倍率（その敵の `show.pace`）を返す。`battleDirector.js` が `enemyPace(...).stopScale` を引いてヒットストップに渡す。
 * @param {string} typeId 敵の種類の識別子
 * @returns {Readonly<import('../looks/enemyLooks.js').PaceLook>} 倍率（`moveScale`・`stopScale`）
 * @throws {Error} 見せ方のない敵の種類のとき
 */
export function enemyPace(typeId) {
  return showOf(typeId, 'enemyPace').pace;
}

/**
 * 絵の敵の駆け寄りの値（その敵の `show.dash`）を返す。`battleTimeline.js` が引いて `figureDash.js` の `dashForward`・`dashBack` に渡す。
 * @param {string} typeId 敵の種類の識別子
 * @returns {Readonly<import('../looks/enemyLooks.js').DashLook>} 駆け寄りの値
 * @throws {Error} 見せ方のない敵の種類、または駆け寄りの値のない敵のとき
 */
export function enemyDash(typeId) {
  const dash = showOf(typeId, 'enemyDash').dash;
  if (dash === null) throw new Error(`enemyDash: 駆け寄りの値のない敵 ${typeId}`);
  return dash;
}

/**
 * 飛ぶ敵の飛び方の値（その敵の `show.flight`）を返す。`flightShow.js` の `addFlightLeg` が引いて `figureDash.js` の `riseTo` に渡す。
 * @param {string} typeId 敵の種類の識別子
 * @returns {Readonly<import('../looks/enemyLooks.js').FlightLook>} 飛び方の値
 * @throws {Error} 見せ方のない敵の種類、または飛び方の値のない敵のとき
 */
export function enemyFlight(typeId) {
  const flight = showOf(typeId, 'enemyFlight').flight;
  if (flight === null) throw new Error(`enemyFlight: 飛び方の値のない敵 ${typeId}`);
  return flight;
}

/**
 * 群れの体が、ための段の間にための姿勢（後ろへ反る・膨らむ）を見せるかを返す（狼の群れだけ true）。
 * @param {string} typeId 敵の種類の識別子
 * @returns {boolean} 群れの体がための姿勢を見せるなら true
 */
export function hasHordeChargeShow(typeId) {
  return showOf(typeId, 'hasHordeChargeShow').hordeCharge;
}
