/**
 * 責務: 行動の決まり `multihead`（噛みつき・構え・一斉攻撃・全回復の準備の並び。ヒュドラ）の実装（状態の初期値・状態の形の確かめ・次の行動・数え下ろし・隙か）。
 * 渡された乱数だけを使う純粋な関数（ルール層）。
 */

import { biteAction, braceAction, volleyAction, regrowAction } from '../enemyActions.js';
import { rollAmount } from '../amountRoll.js';

/**
 * 値がプレーンなオブジェクト（`null`・配列・関数でない）か。
 * @param {unknown} value 調べる値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 噛みつき・構え・一斉攻撃・全回復の準備の決まり。
 * 状態 `{ untilBrace, follow, regenLeft }`: `untilBrace` はいま予告したターンから次の構えまでのターン数（null は並びが未開始＝戦闘の始まり）、
 * `follow` は次のターンが決まっているか（'volley'＝構えの次は一斉攻撃、null＝決まっていない）、
 * `regenLeft` は準備の残り（次のターンに予告する準備の `regenIn`。0 は準備中でない）。初期値 `{ untilBrace: null, follow: null, regenLeft: 0 }`。
 * 引数 `heads` は今の首の数（`Game.enemyHeads().count`。一斉攻撃で量を並べる首の数と、準備に入るか（1本）に使う）。
 * 並び: 噛みつきが続き、`firstBraceTurn` の幅のターン目に構え（隙）→ 一斉攻撃 → `braceInterval` の幅のターン数の噛みつきが続き、また構え。
 * 準備は構え・一斉攻撃より優先する: 首が1本（`heads === 1`）で準備中でないなら `regenTurns` ターンの準備に入る。
 * 準備は始めたら `regenLeft` で最後まで続ける（途中で首が増えても続ける）。最後の準備（`regenIn === 1`）の後は噛みつきから始まり、構えまでを引き直す。
 * 例（最初 2・間隔 2）: 1 噛みつき → 2 構え → 3 一斉攻撃 → 4 噛みつき → 5 噛みつき → 6 構え …。
 * 9 の攻防で首が1本になると、10 準備（あと2）→ 11 準備（あと1。攻防の終わりに全回復）→ 12 噛みつき …。
 * 乱数（この決まりの分。防御の乱数は `createIntent` が後で呼ぶ）:
 * 噛みつきは戦闘の最初のターンだけ最初の構えの抽選1回、量1回／構えは0回（隙なので防御の乱数も呼ばない）／
 * 一斉攻撃は量1回（噛みつきの幅から。首の数によらない）、続けて間隔1回／準備は防御の量1回（最後の準備は続けて間隔1回）。数え下ろしは持たない。
 * 隙は構えのターン（防御 0）。
 * @type {import('../enemyBehaviors.js').BehaviorImpl}
 */
export const multiheadBehavior = Object.freeze({
  initialState: () => ({ untilBrace: null, follow: null, regenLeft: 0 }),
  isState: (state) =>
    isPlainObject(state) &&
    (state.untilBrace === null || (Number.isInteger(state.untilBrace) && state.untilBrace >= 0)) &&
    (state.follow === null || state.follow === 'volley') &&
    Number.isInteger(state.regenLeft) &&
    state.regenLeft >= 0,
  planNext: (behavior, state, random, unit, situation, heads) => {
    const regenIn = state.regenLeft > 0 ? state.regenLeft : heads === 1 ? behavior.regenTurns : 0;
    if (regenIn > 0) {
      const action = regrowAction(behavior, random, unit, regenIn);
      if (regenIn === 1) {
        const interval = rollAmount(behavior.braceInterval, random);
        return { action, state: { untilBrace: interval + 1, follow: null, regenLeft: 0 } };
      }
      return { action, state: { untilBrace: state.untilBrace, follow: null, regenLeft: regenIn - 1 } };
    }
    if (state.follow === 'volley') {
      const action = volleyAction(behavior, random, unit, heads);
      const interval = rollAmount(behavior.braceInterval, random);
      return { action, state: { untilBrace: interval + 1, follow: null, regenLeft: 0 } };
    }
    const until = state.untilBrace === null ? rollAmount(behavior.firstBraceTurn, random) : state.untilBrace;
    const remaining = until - 1;
    if (remaining > 0) {
      return { action: biteAction(behavior, random, unit), state: { untilBrace: remaining, follow: null, regenLeft: 0 } };
    }
    return { action: braceAction(), state: { untilBrace: 0, follow: 'volley', regenLeft: 0 } };
  },
  countdown: () => null,
  isOpening: (action) => action.variant === 'brace',
  variants: () => Object.freeze(['bite', 'brace', 'volley', 'regrow']),
});
