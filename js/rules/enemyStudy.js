/**
 * 責務: 行動の積み上げ（敵がプレイヤーの行動を種類ごとに数える）の数えの部品（初期値・放った持ち場の記録・数えるかの判定・攻防の後の状態・画面に渡す値・形と設定の確かめ・DEBUG の足し引き）。
 * 数えるか・数えはここだけ。乱数を使わない純粋な関数で、引数を書き換えない（ルール層。import は `js/rules/` の中だけで、設定は引数で受ける）。
 */
/*
 * ファイルをまたぐ決まり: 数えるかは敵の設定 `study` を持つかだけで決め、敵の種類の識別子では分けない。
 * 種類の識別子と並びは、せりふと同じ `COUNT_KINDS`（`enemyLines.js`）。種類はスートの識別子なので、持ち場は設定の `suitGauge` で引く。
 * `config.js` は実行時に import しない（`buildEnemies.js` を通して循環する）。
 * 足す手順: `COUNT_KINDS` に種類を足すときは `studyUpsOf` の `conditions` にも条件を足し、城を直す出来事の種類を足すときは `potion` の並びにも足す。`COUNT_KINDS` に種類を足すときは、`js/anim/studyOrbShow.js` の `BIRTHS` にも行を足す。`js/view/debugLayout.js` の `enemyStudyButtons.add` の数と、`js/view/debugText.js` の `STUDY_ADD_TEXT` にも足す。`COUNT_KINDS` に種類を足すときは、`enemyLearned.js` の対応の表も見る。
 */
import { COUNT_KINDS } from './enemyLines.js';
import { bodyDamageOf } from './bodyDamage.js';
import { currentMaxHpOf } from './castleHp.js';
import { isCastleDamaged } from './battleRecord.js';

/**
 * 行動の積み上げの状態（`game.enemy.study`。種類の識別子（`COUNT_KINDS`）→ 数。数えない敵は状態そのものが null）。
 * @typedef {Readonly<Record<string, number>>} EnemyStudyState
 */

/**
 * 画面に渡す行動の積み上げの値。
 * @typedef {Object} EnemyStudyView
 * @property {ReadonlyArray<string>} kinds 種類の並び（`COUNT_KINDS`）
 * @property {number} max 種類ごとの上限
 * @property {EnemyStudyState} counts 種類ごとの数
 */

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 出来事の並びから、指定した種類の量の合計を求める。
 * @param {ReadonlyArray<{type: string, amount: number}>} events 攻防の出来事の並び
 * @param {ReadonlyArray<string>} types 出来事の種類
 * @returns {number} 量の合計
 */
function amountOf(events, types) {
  return events.reduce((sum, event) => (types.includes(event.type) ? sum + event.amount : sum), 0);
}

/**
 * 値が上限として使えるか（1 以上の整数）。上限の式はここだけ（起動の確かめと DEBUG の値の変更が使う）。
 * @param {unknown} value 調べる値
 * @returns {boolean} 1 以上の整数なら true
 */
export function isStudyMax(value) {
  return Number.isInteger(value) && /** @type {number} */ (value) >= 1;
}

/**
 * 行動の積み上げの設定が、求める形に合うかを答える（起動の確かめ用）。
 * @param {unknown} study 調べる値 `EnemySpec.study`（持たない敵は省く）
 * @returns {string|null} 合うか設定を持たなければ null、外れれば理由の文
 */
export function studySpecError(study) {
  if (study === undefined || study === null) return null;
  if (!isPlainObject(study) || !isStudyMax(study.max)) return '行動の積み上げの上限 study.max は 1 以上の整数にしてください';
  return null;
}

/**
 * 戦闘の始まりの状態を作る。
 * @param {{ study?: { max: number } }} spec 敵の設定
 * @returns {EnemyStudyState|null} 全部 0 の状態。設定を持たない敵は null
 */
export function createStudyState(spec) {
  if (spec.study === undefined) return null;
  return Object.fromEntries(COUNT_KINDS.map((kind) => [kind, 0]));
}

/**
 * 自分で放った束の人数を、このターンに自分で放って兵が出た持ち場の並びに足す。
 * 渡すのは、石像の補正と英雄の行き先の変更の後の人数（全員消えた束の持ち場は入らず、行き先が変われば変わった先が入る）。
 * @param {ReadonlyArray<string>} released 今の並び（ゲージの識別子）
 * @param {Readonly<Record<string, number>>} campGains 陣地に出たふつうの兵のゲージごとの人数
 * @param {Readonly<Record<string, number>>} heroGains 陣地に出た英雄の兵のゲージごとの人数
 * @returns {string[]} どちらかが 1 以上のゲージを、重ねずに足した新しい並び
 */
export function releasedGaugesAfter(released, campGains, heroGains) {
  const next = [...released];
  for (const gains of [campGains, heroGains]) {
    for (const [gauge, amount] of Object.entries(gains)) {
      if (amount >= 1 && !next.includes(gauge)) next.push(gauge);
    }
  }
  return next;
}

/**
 * この攻防で数が増える種類の並びを求める。数えるかを決めるのはここだけ（呼ぶのは攻防の組み立ての1回）。
 * どの種類も、数が上限未満で、その種類の持ち場に自分で放っていて、種類ごとの条件を満たすときに増える。
 * 盾は、勇者・弓兵・罠のどれかが 1 でも攻撃を受けた（出来事 `bulwarkBlock`・`bowmenHit`・`trapHit` がある）攻防では守りきった扱いにしない（結界が受けるのは守りきった扱いのまま）。
 * 敵を倒した攻防・城が落ちた攻防では数えない。「ふだん」の攻撃は、予告が攻撃で `variant` を持たないもの。
 * @param {Readonly<{ suitGauge: Readonly<Record<string, string>> }>} config ルールの設定
 * @param {{ study?: { max: number } }} spec 敵の設定
 * @param {EnemyStudyState|null} state 攻防の前の状態
 * @param {ReadonlyArray<string>} released このターンに自分で放って兵が出た持ち場（`releasedGaugesAfter` の並び）
 * @param {{ kind: string, variant?: string }} intent この攻防の予告
 * @param {import('./battle.js').BattleCalc} calc 攻防の計算結果
 * @param {number} castleMaxHp 城の本来の最大 HP（今の最大は、ここから `calc.castleLostMaxHp` を引いた値）
 * @returns {string[]} 増える種類の並び（`COUNT_KINDS` の順。なければ空）
 */
export function studyUpsOf(config, spec, state, released, intent, calc, castleMaxHp) {
  if (state === null || calc.enemyDefeated || calc.outcome === 'lose') return [];
  const { events } = calc;
  const ordinaryAttack = intent.kind === 'attack' && intent.variant === undefined;
  const conditions = {
    shield: () => ordinaryAttack && amountOf(events, ['enemyAttack']) >= 1 && !isCastleDamaged(events)
      && amountOf(events, ['bulwarkBlock', 'bowmenHit', 'trapHit']) === 0,
    sword: () => ordinaryAttack && amountOf(events, ['enemyBlock']) >= 1 && bodyDamageOf(events) === 0,
    // 直した量が 1 以上なら、直す時点の HP は最大より低かった（最大を超えた分は量に入らない）。
    potion: () => amountOf(events, ['heal', 'mend', 'guardRepair']) >= 1
      && calc.castleHp === currentMaxHpOf({ maxHp: castleMaxHp, lostMaxHp: calc.castleLostMaxHp }),
  };
  return COUNT_KINDS.filter((kind) => state[kind] < spec.study.max
    && released.includes(config.suitGauge[kind])
    && conditions[kind]());
}

/**
 * 攻防の後の状態を求める（上限は `studyUpsOf` が見ているので、ここでは足すだけ）。
 * @param {EnemyStudyState|null} state 攻防の前の状態
 * @param {ReadonlyArray<string>} ups この攻防で増える種類の並び（`studyUpsOf` の値）
 * @returns {EnemyStudyState|null} 新しい状態（状態が null なら null）
 */
export function studyAfterBattle(state, ups) {
  if (state === null) return null;
  return Object.fromEntries(COUNT_KINDS.map((kind) => [kind, state[kind] + (ups.includes(kind) ? 1 : 0)]));
}

/**
 * 画面に渡す値を作る（数は上限を超えることがある。描く側は上限までを描く）。
 * @param {{ study?: { max: number } }} spec 敵の設定
 * @param {EnemyStudyState|null} state 状態
 * @returns {EnemyStudyView|null} 画面に渡す値（状態が null なら null）
 */
export function studyViewOf(spec, state) {
  if (state === null) return null;
  return { kinds: COUNT_KINDS, max: spec.study.max, counts: { ...state } };
}

/**
 * 中断データの状態の形を確かめる。上限とは比べない（中断データは設定の数値と比べない）。
 * @param {{ study?: { max: number } }} spec 敵の設定
 * @param {unknown} value 確かめる値
 * @returns {boolean} 設定を持たない敵は null だけ、持つ敵はキーがちょうど `COUNT_KINDS` で値が 0 以上の整数なら true
 */
export function isStudyShape(spec, value) {
  if (spec.study === undefined) return value === null;
  if (!isPlainObject(value) || Object.keys(value).length !== COUNT_KINDS.length) return false;
  return COUNT_KINDS.every((kind) => Object.hasOwn(value, kind) && Number.isInteger(value[kind]) && value[kind] >= 0);
}

/**
 * 1つの種類の数を 1 足した状態を返す（DEBUG 用）。
 * @param {{ study?: { max: number } }} spec 敵の設定
 * @param {EnemyStudyState|null} state 今の状態
 * @param {string} kind 種類（`COUNT_KINDS`）
 * @returns {EnemyStudyState|null} 新しい状態。数えない敵・知らない種類・上限に届いているときは、渡された状態のまま
 */
export function studyWithOneMore(spec, state, kind) {
  if (state === null || !COUNT_KINDS.includes(kind) || state[kind] >= spec.study.max) return state;
  return studyAfterBattle(state, [kind]);
}

/**
 * 全部の数を 0 にした状態を返す（DEBUG 用）。
 * @param {EnemyStudyState|null} state 今の状態
 * @returns {EnemyStudyState|null} 全部 0 の状態（状態が null なら null）
 */
export function clearedStudy(state) {
  if (state === null) return null;
  return Object.fromEntries(COUNT_KINDS.map((kind) => [kind, 0]));
}
