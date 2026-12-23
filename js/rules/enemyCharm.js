/**
 * 責務: 魅了（放った兵が敵につくこと）の数え方・魅了のターンの予告の付け足し・画面と演出が読む値の分け方・中断データの形の確かめ（純粋関数。ルール層）。
 * 乱数は呼ばず、ゲームの状態も書き換えない。魅了で束を放つ操作そのものは `Game.js` の `charmMarked`・`releaseColumn`。敵についた兵の数えと、それで決まる予告の量を求めるのはここだけ（ほかで数え直さない）。
 */

import { activeMark, marksCharm } from './columnMarks.js';

/**
 * 魅了で敵についた兵が効くゲージ → 予告の項目の表。剣は魅了のターンの敵の攻撃（`amount`）、盾は敵の防御（`defense`）になる。
 * 表にないゲージ（回復・力こぶ）は効かず、敵の後ろで待って攻防の後に散る（`splitCharm` の `idle`）。
 * @type {Readonly<Object<string, 'amount'|'defense'>>}
 */
export const CHARM_USES = Object.freeze({ attack: 'amount', defense: 'defense' });

/**
 * 魅了で敵についた兵（`enemy.charm`）。ゲージごとの「人数＋精鋭の上振れ」で、`config.gauges` のキーを全部持つ（0 も入る）。保存はこの形（人数だけ）。
 * @typedef {Object<string, number>} CharmTroops
 */

/**
 * 待つ側（`CHARM_USES` にないゲージ）の兵と、そのゲージに加算するスート。
 * view はこの `suit` で `suitLook(suit).color` を引き、ゲージからスート・色を引く表を持たない（スートとゲージの対応の持ち主は `config.suitGauge`）。
 * @typedef {Object} CharmIdle
 * @property {number} count 待つ兵の人数（精鋭の上振れを含む。0 以上の整数）
 * @property {string|null} suit そのゲージに加算するスート（`config.suits` のうち `config.suitGauge[s] === gauge` の最初のスート。なければ `null`）
 */

/**
 * 画面・演出が読む魅了の値（`splitCharm` の戻り値）。
 * @typedef {Object} CharmSplit
 * @property {Object<string, number>} absorbed 敵に吸い込まれる側（`CHARM_USES` のキーのゲージ）ごとの人数
 * @property {Object<string, CharmIdle>} idle 待つ側（`CHARM_USES` にないゲージ）ごとの人数とスート
 */

/**
 * 前の予告の印が魅了する印（`charms`）なら、その印の種類と、今の列で選び直した列を返す（乱数は呼ばず、状態も変えない）。
 * 列は `activeMark` の決まりで選ぶ（♫ は今の列で `pickMarkColumn` を呼び直した列）。印のない敵・予告・魅了しない印では `null`。
 * @param {{ mark?: import('./columnMarks.js').ColumnMark }|null} intent 前のターンの予告（敵が入れ替わった直後などで `null` もありうる）
 * @param {import('./card.js').Card[][]} columns 今の列
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @param {import('./release.js').ReleaseBoost} boost 放つ計算の足し分（`releaseBoostOf` の値）
 * @returns {{ kind: string, column: number }|null} 魅了する印の種類と列。魅了しなければ `null`
 */
export function charmMarkOf(intent, columns, config, boost) {
  const mark = activeMark(intent, columns, config, boost);
  if (mark === null || !marksCharm(mark.kind)) return null;
  return mark;
}

/**
 * 放つ結果（`adjustRelease` に通した後の値）から、ゲージごとに魅了で敵についた兵（人数＋精鋭の上振れ）を数える（乱数は呼ばない）。
 * 数えるのはここだけ。ゲージ・精鋭の状態には足さない（呼ぶ側 `Game.releaseColumn` が `toEnemy` のときの結果の `charmed` に入れるだけ）。
 * 放った英雄（`kept.heroes`）は剣の兵として敵につく（各英雄の強さをそのゲージに足す）。
 * @param {{ gains: Object<string, number>, draw: { extra: Object<string, number> }, heroes?: ReadonlyArray<{ gauge: string, power: number }> }} kept `adjustRelease` の戻り値の `gains`・`draw`・`heroes`（任意）
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @returns {CharmTroops} `config.gauges` の各ゲージの人数（0 も入る）
 */
export function charmedTroopsOf(kept, config) {
  const troops = {};
  for (const gauge of config.gauges) {
    troops[gauge] = (kept.gains[gauge] ?? 0) + (kept.draw.extra[gauge] ?? 0);
  }
  for (const hero of kept.heroes ?? []) {
    troops[hero.gauge] = (troops[hero.gauge] ?? 0) + hero.power;
  }
  return troops;
}

/**
 * 予告に魅了を反映する（`enemyTurn.js` の `INTENT_ADDITIONS` の4行目。乱数は呼ばない）。
 * - 予告が `charms` を持たなければ同じオブジェクトを返す（魅了を持たない敵・行動は通るだけ）。
 * - `charm === null`（空振り。歌の魅了を防いだときも null になる）なら `variant`・`charms` を取り除いた予告（ふつうの攻撃。量・防御は抽選した値のまま）。
 * - そうでなければ `charms` を取り除き、`amount = baseAmount = 敵についた剣`・`defense = 敵についた盾`・`kind` は剣があれば `'attack'`、なければ `'guard'`・`variant: 'charm'`・`charmed: true`。
 *   魅了の量には加算も激昂の倍率もかけない（`refreshIntent` は `charmed` の予告をそのまま写す）。
 * @param {import('./combatants.js').EnemyIntent} intent `createIntent` が作った予告
 * @param {CharmTroops|null} charm 今のターンに魅了で敵についた兵（`game.enemy.charm`）
 * @returns {import('./combatants.js').EnemyIntent} 反映した予告（魅了を持たない予告は `intent` そのもの）
 */
export function charmedIntent(intent, charm) {
  if (intent.charms !== true) return intent;
  const { charms, variant, ...rest } = intent;
  if (charm === null) return rest;
  const attack = charm.attack ?? 0;
  return {
    ...rest,
    kind: attack > 0 ? 'attack' : 'guard',
    amount: attack,
    baseAmount: attack,
    defense: charm.defense ?? 0,
    variant: 'charm',
    charmed: true,
  };
}

/**
 * ゲージに加算するスートを `config.suitGauge` から逆に引く（乱数は呼ばない）。引くのはここだけ（`splitCharm`・`enemyBeguile.js` が使う）。
 * @param {string} gauge ゲージの識別子
 * @param {Readonly<{ suits: readonly string[], suitGauge: Readonly<Object<string, string>> }>} config ルールの設定
 * @returns {string|null} `config.suits` のうち `config.suitGauge[s] === gauge` の最初のスート。なければ `null`
 */
export function gaugeSuitOf(gauge, config) {
  return config.suits.find((s) => config.suitGauge[s] === gauge) ?? null;
}

/**
 * 魅了で敵についた兵を、画面・演出が読む値に分ける（`CHARM_USES` のキーのゲージは吸い込まれる側、ほかは待つ側）。乱数は呼ばない。
 * 待つ側のゲージには、そのゲージに加算するスートを `config.suitGauge` から逆に引いて添える（再開しても同じ色になる。保存は人数だけ）。
 * @param {CharmTroops|null} charm `game.enemy.charm`
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @returns {CharmSplit|null} 分けた値。`charm` が `null` なら `null`
 */
export function splitCharm(charm, config) {
  if (charm === null) return null;
  const absorbed = {};
  const idle = {};
  for (const gauge of config.gauges) {
    const count = charm[gauge] ?? 0;
    if (Object.hasOwn(CHARM_USES, gauge)) {
      absorbed[gauge] = count;
    } else {
      idle[gauge] = { count, suit: gaugeSuitOf(gauge, config) };
    }
  }
  return { absorbed, idle };
}

/**
 * 中断データの敵の `charm` の形が正しいか（どんな値でも例外を投げない）。
 * 確かめは片方向だけ: `value !== null` なら予告の `charmed === true`（敵についた兵があるのは魅了の予告のターンだけ）。
 * 逆（`charmed === true` なら `value !== null`）は求めない。攻防の後は `AFTER_BATTLE` が `enemy.charm` を `null` に戻すが、予告は `charmed: true` のまま残るので、
 * 魅了のターンに敵を倒した後の3択の段階（`stage: 'choosing'`）は「`charmed === true` で `charm === null`」になる。両方向を求めるとこのデータが必ず弾かれ、再開データが消えてしまう。
 * @param {unknown} value 調べる値
 * @param {{ charmed?: unknown }|null|undefined} intent 同じ敵の予告
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @returns {boolean} `null`、または `config.gauges` のキーだけを持ち値が 0 以上の整数のプレーンなオブジェクトで、予告が `charmed: true` なら true
 */
export function isCharmShape(value, intent, config) {
  if (value === null) return true;
  if (typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return false;
  if (!intent || intent.charmed !== true) return false;
  const keys = Object.keys(value);
  if (keys.length !== config.gauges.length) return false;
  const record = /** @type {Record<string, unknown>} */ (value);
  return config.gauges.every(
    (gauge) => Object.hasOwn(record, gauge) && Number.isInteger(record[gauge]) && /** @type {number} */ (record[gauge]) >= 0,
  );
}
