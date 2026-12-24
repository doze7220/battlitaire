/**
 * 責務: 行動の決まり `lure`（歌い出してから魅了。セイレーン）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { beguiledAction, charmAction, singAction, steadyAttackAction } from '../enemyActions.js';
import { rollAmount } from '../amountRoll.js';
import { rollBeguile } from '../enemyBeguile.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 歌い出してから魅了の決まり（ふつう・歌い出す・魅了の並び）。
 * 状態 `{ untilSing, follow }`: `untilSing` はいま予告したターンから次に歌い出すターンまでのターン数（null は並びが未開始＝戦闘の始まり）、
 * `follow` は次のターンが決まっているか（'charm'＝歌い出すの次は魅了、null＝決まっていない）。初期値 `{ untilSing: null, follow: null }`。
 * 並び: 戦闘の最初は `firstSingTurn` の幅のターン目に歌い出す（それまではふつう）→ 魅了 → 魅了の後に `singInterval` の幅のターン数のふつうが続き、また歌い出す。
 * 例（最初 2・間隔 2）: 1 ふつう → 2 歌い出す → 3 魅了 → 4 ふつう → 5 ふつう → 6 歌い出す → 7 魅了 …（魅了から次の魅了までは間隔 + 2 ターン）。
 * 乱数: 戦闘の最初のターンは最初の歌い出しの抽選1回＋ふつうの量1回＋魅了（小）の確率1回（確率 0 以下は呼ばない）＋当たれば人数1回（ふつうと同じ）、ふつうは量1回＋魅了（小）の確率1回（確率 0 以下は呼ばない）＋当たれば人数1回、歌い出すは0回、魅了は量1回＋間隔1回。
 * 魅了（小）の抽選はふつうの枝だけ（当たれば行動に `beguile`＝奪う人数が付く）。魅了（小）の量・奪う兵は `enemyBeguile.js` が決める（ここは起きるかと人数の抽選を呼ぶだけ）。
 * 数え下ろしは持たない。
 * 隙は歌い出すターンだけ（防御を張らない。防御の乱数も呼ばない）。魅了は隙でない（予告の防御は魅了した盾に置き換わる）。
 * 魅了の量・♫ の列・敵につく兵は `enemyCharm.js` と `Game` が決める（ここは行動の並びだけ）。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const lureBehavior = Object.freeze({
  initialState: () => ({ untilSing: null, follow: null }),
  isState: (state) =>
    isPlainObject(state) &&
    (state.untilSing === null || (Number.isInteger(state.untilSing) && state.untilSing >= 0)) &&
    (state.follow === null || state.follow === 'charm'),
  planNext: (behavior, state, random, unit) => {
    if (state.follow === 'charm') {
      const action = charmAction(behavior, random, unit);
      const interval = rollAmount(behavior.singInterval, random);
      return { action, state: { untilSing: interval + 1, follow: null } };
    }
    const until = state.untilSing === null ? rollAmount(behavior.firstSingTurn, random) : state.untilSing;
    const remaining = until - 1;
    if (remaining > 0) {
      const steady = steadyAttackAction(behavior, random, unit);
      const beguile = rollBeguile(behavior.beguile, random);
      const action = beguile === null ? steady : beguiledAction(steady, beguile);
      return { action, state: { untilSing: remaining, follow: null } };
    }
    return { action: singAction(), state: { untilSing: 0, follow: 'charm' } };
  },
  countdown: () => null,
  isOpening: (action) => action.variant === 'sing',
  variants: () => Object.freeze(['sing', 'charm']),
});
