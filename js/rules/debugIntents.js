/**
 * 責務: 行動の決まりの種類ごとに、指定できる次の行動の識別子と、指定した行動からの行動・決まりの状態の作り方、今の予告がどれに当たるかを持つ。
 * 渡された乱数だけを使う純粋な関数（ルール層。デバッグ用）。
 */

import {
  steadyAttackAction,
  windupAction,
  cycleAttackAction,
  clawAction,
  breathAction,
  inhaleAction,
  roarAction,
  chargeAction,
  heavyAction,
  guardAction,
  bigGuardAction,
  protectAction,
  rushAction,
  rageAction,
  bigRushAction,
  confusedAction,
  fortifyAction,
  crouchAction,
  tackleAction,
  takeoffAction,
  swoopAction,
  landedAction,
  glintAction,
  gazeAction,
  biteAction,
  braceAction,
  volleyAction,
  regrowAction,
  singAction,
  charmAction,
  beguiledAction,
  rallyAction,
  onslaughtAction,
  reignAction,
  hunkerAction,
  allOutAction,
  digAction,
  chantAction,
  stunAction,
  deathAction,
  slashAction,
  revengeAction,
  meteorCalmAction,
  gatherAction,
  meteorAction,
} from './enemyActions.js';
import { rollAmount } from './amountRoll.js';
import { rollBeguileCount } from './enemyBeguile.js';
import { rollRevengeTurnsLeft } from './enemyRevenge.js';
import { gatherPowerOf, maxGatherPowerOf } from './enemyMeteor.js';

/**
 * 決まりの種類ごとの、指定できる行動の表。
 * - `ids`: 指定できる行動の識別子の並び（毎回新しい配列。局面を読むのは `brood` だけ）
 * - `plan`: 識別子から `{ action, state }` を作る（表にない識別子は Error）
 * - `chosen`: 今の予告に当たる識別子（当たるものがなければ null。第3引数は今の決まりの状態で、`cycle`・`avenge` だけが読む）
 * @type {Readonly<Object<string, {
 *   ids: (behavior: any, situation: string|null) => string[],
 *   plan: (behavior: any, id: string, random: () => number, unit: number, state: object|null, heads: number|null, legion: import('./enemyLegion.js').LegionView|null) => { action: import('./combatants.js').EnemyAction, state: object },
 *   chosen: (behavior: any, intent: import('./combatants.js').EnemyAction, state: object|null) => string|null
 * }>>}
 */
const INTENT_TABLE = Object.freeze({
  steady: Object.freeze({
    ids: () => ['attackDefend'],
    plan: (behavior, id, random, unit) => {
      if (id !== 'attackDefend') throw new Error(`unknown intent id: ${id}`);
      return { action: steadyAttackAction(behavior, random, unit), state: {} };
    },
    chosen: () => 'attackDefend',
  }),
  assault: Object.freeze({
    ids: () => ['attack'],
    plan: (behavior, id, random, unit) => {
      if (id !== 'attack') throw new Error(`unknown intent id: ${id}`);
      return { action: steadyAttackAction(behavior, random, unit), state: {} };
    },
    chosen: () => 'attack',
  }),
  // 振りかぶり（巨人）。振りかぶりの長さ t ごとに「振りかぶり（t ターン）」`windup${t}` と「攻撃（t ターン）」`attack${t}` を指定できる（長さは設定 `windupTurns` の最小〜最大）。
  // どちらも量を1回引き（乱数は量の1回だけ。長さは指定で決まるので引かない）、割合は設定 `windupPercents[t]` を状態に写す。
  // 「振りかぶり」は長さ t の振りかぶりが今のターンに始まったことにし、「攻撃」は長さ t の量で今のターンに攻撃する。
  // 今の予告がどれに当たるかは、決まりの状態の `windupTurns`（今の振りかぶりの長さ）から読む
  cycle: Object.freeze({
    ids: (behavior) => {
      const { min, max } = behavior.windupTurns;
      const windups = [];
      const attacks = [];
      for (let t = min; t <= max; t += 1) {
        windups.push(`windup${t}`);
        attacks.push(`attack${t}`);
      }
      return [...windups, ...attacks];
    },
    plan: (behavior, id, random, unit) => {
      const { min, max } = behavior.windupTurns;
      for (let t = min; t <= max; t += 1) {
        if (id !== `windup${t}` && id !== `attack${t}`) continue;
        const amount = rollAmount(behavior.attackRange, random, unit);
        const percent = behavior.windupPercents[t];
        if (id === `windup${t}`) {
          return { action: windupAction(amount, percent), state: { countdown: t, windupTurns: t, amount, percent } };
        }
        return { action: cycleAttackAction(amount, percent), state: { countdown: 0, windupTurns: t, amount, percent } };
      }
      throw new Error(`unknown intent id: ${id}`);
    },
    chosen: (behavior, intent, state) => {
      if (!Number.isInteger(state?.windupTurns)) return null;
      return `${intent.kind === 'windup' ? 'windup' : 'attack'}${state.windupTurns}`;
    },
  }),
  inhale: Object.freeze({
    ids: () => ['claw', 'inhale', 'breath'],
    plan: (behavior, id, random, unit) => {
      let action;
      if (id === 'claw') action = clawAction(behavior, random, unit);
      else if (id === 'inhale') action = inhaleAction();
      else if (id === 'breath') action = breathAction(behavior, random, unit);
      else throw new Error(`unknown intent id: ${id}`);
      return { action, state: { lastVariant: action.variant } };
    },
    chosen: (behavior, intent) => intent.variant ?? null,
  }),
  // 咆哮から始まる（ダークドラゴン）。「咆哮」のほかは `inhale` の行と同じ形の行動を作る
  awaken: Object.freeze({
    ids: () => ['roar', 'claw', 'inhale', 'breath'],
    plan: (behavior, id, random, unit) => {
      let action;
      if (id === 'roar') action = roarAction();
      else if (id === 'claw') action = clawAction(behavior, random, unit);
      else if (id === 'inhale') action = inhaleAction();
      else if (id === 'breath') action = breathAction(behavior, random, unit);
      else throw new Error(`unknown intent id: ${id}`);
      return { action, state: { lastVariant: action.variant } };
    },
    chosen: (behavior, intent) => intent.variant ?? null,
  }),
  buildup: Object.freeze({
    ids: () => ['attack', 'charge', 'heavy'],
    plan: (behavior, id, random, unit) => {
      if (id === 'attack') {
        return { action: steadyAttackAction(behavior, random, unit), state: { turnsToHeavy: null, chargeTurns: 0 } };
      }
      if (id === 'charge') {
        return {
          action: chargeAction(),
          state: { turnsToHeavy: behavior.chargeTurns, chargeTurns: behavior.chargeTurns },
        };
      }
      if (id === 'heavy') {
        return {
          action: heavyAction(behavior, random, unit),
          state: { turnsToHeavy: 0, chargeTurns: behavior.chargeTurns },
        };
      }
      throw new Error(`unknown intent id: ${id}`);
    },
    chosen: (behavior, intent) => (intent.variant === 'heavy' || intent.variant === 'charge' ? intent.variant : 'attack'),
  }),
  either: Object.freeze({
    ids: () => ['attack', 'guard', 'bigGuard'],
    plan: (behavior, id, random, unit) => {
      let action;
      if (id === 'attack') action = steadyAttackAction(behavior, random, unit);
      else if (id === 'guard') action = guardAction(behavior, random, unit);
      else if (id === 'bigGuard') action = bigGuardAction(behavior, random, unit);
      else throw new Error(`unknown intent id: ${id}`);
      return { action, state: {} };
    },
    chosen: (behavior, intent) => {
      if (intent.kind === 'attack') return 'attack';
      return intent.variant === 'bigGuard' ? 'bigGuard' : 'guard';
    },
  }),
  // 親と子（猪の親子）。局面ごとにできる行動が違う（子がいる間・怒り・子だけ）。局面が null（親子でない・両方 0）なら空
  brood: Object.freeze({
    ids: (behavior, situation) => {
      if (situation === 'together') return ['youngAttack', 'protect'];
      if (situation === 'enraged') return ['rush', 'rage', 'bigRush'];
      if (situation === 'young') return ['youngAttack'];
      return [];
    },
    plan: (behavior, id, random, unit) => {
      let action;
      if (id === 'youngAttack') action = steadyAttackAction(behavior, random, unit);
      else if (id === 'protect') action = protectAction(behavior, random, unit);
      else if (id === 'rush') action = rushAction(behavior, random, unit);
      else if (id === 'rage') action = rageAction();
      else if (id === 'bigRush') action = bigRushAction(behavior, random, unit);
      else throw new Error(`unknown intent id: ${id}`);
      return { action, state: { lastVariant: action.variant ?? null } };
    },
    chosen: (behavior, intent) => {
      if (intent.kind === 'guard') return 'protect';
      if (intent.variant === 'rush' || intent.variant === 'rage' || intent.variant === 'bigRush') return intent.variant;
      return 'youngAttack';
    },
  }),
  // ゴブリンキング。「ふつう」は決まりの外れの枝と同じ乱数（1〜2回）で、攻撃が最大を引けば防御 0 になる。
  // 「穴を掘る」（`behavior.burrow` があるときだけ）は防御を防御の幅から1回引く（乱数は1回。穴掘りの数は引かない。数は `debugControls.js` の `chooseEnemyIntent` が引き直す）。
  // 決まりの状態は `{ dug }`（どの識別子も「穴を掘る」のときだけ真。次のターンは穴を掘らない）。
  // `chosen` は穴を掘る予告（`variant === 'dig'`）を `kind === 'guard'`（守りを固める）より先に見る。防御 0 の攻撃は「攻撃最高」と見る（防御の加算があるステージでは「ふつう」に見える）
  reign: Object.freeze({
    ids: (behavior) => (behavior.burrow ? ['normal', 'hunker', 'allOut', 'dig'] : ['normal', 'hunker', 'allOut']),
    plan: (behavior, id, random, unit) => {
      let action;
      if (id === 'normal') action = reignAction(behavior, random, unit);
      else if (id === 'hunker') action = hunkerAction(behavior, unit);
      else if (id === 'allOut') action = allOutAction(behavior, unit);
      else if (id === 'dig') action = digAction(behavior, random, unit);
      else throw new Error(`unknown intent id: ${id}`);
      return { action, state: { dug: id === 'dig' } };
    },
    chosen: (behavior, intent) => {
      if (intent.variant === 'dig') return 'dig';
      if (intent.kind === 'guard') return 'hunker';
      return intent.defense === 0 ? 'allOut' : 'normal';
    },
  }),
  // 混乱の周期（毒キノコ）。「混乱＋…」は混乱したことにして次の混乱までの間隔を引き直す。「攻撃と防御」は今の決まりの状態（次の混乱までの残り）をそのまま残す
  // 「混乱＋…」を選ぶと、その予告に印の列が付く。「攻撃と防御」は印を外す
  confuse: Object.freeze({
    ids: () => ['attackDefend', 'confuseGuard', 'confuseHeavy'],
    plan: (behavior, id, random, unit, state) => {
      if (id === 'attackDefend') {
        return { action: steadyAttackAction(behavior, random, unit), state: { untilConfuse: state.untilConfuse } };
      }
      let base;
      if (id === 'confuseGuard') base = bigGuardAction(behavior, random, unit);
      else if (id === 'confuseHeavy') base = heavyAction(behavior, random, unit);
      else throw new Error(`unknown intent id: ${id}`);
      return { action: confusedAction(base), state: { untilConfuse: rollAmount(behavior.confuseInterval, random) } };
    },
    chosen: (behavior, intent) => {
      if (intent.mark === undefined) return 'attackDefend';
      return intent.kind === 'guard' ? 'confuseGuard' : 'confuseHeavy';
    },
  }),
  // 防御を溜めて体当たり（ゴーレム）。「防御を取る」は回数が未開始なら引いて1回分を数え下ろし、間隔を引き直す（乱数の順は 量 → 回数 → 間隔）。
  // 「攻撃」は今の数え方をそのまま残す。「身をかがめる」は次のターンを体当たりにする。「体当たり」は並びを始め直す
  hoard: Object.freeze({
    ids: () => ['fortify', 'attack', 'crouch', 'tackle'],
    plan: (behavior, id, random, unit, state) => {
      if (id === 'fortify') {
        const action = fortifyAction(behavior, random, unit);
        const count = state?.fortifiesLeft ?? rollAmount(behavior.fortifyCount, random);
        const interval = rollAmount(behavior.fortifyInterval, random);
        return { action, state: { untilFortify: interval, fortifiesLeft: Math.max(0, count - 1), tackleNext: false } };
      }
      if (id === 'attack') {
        return {
          action: steadyAttackAction(behavior, random, unit),
          state: { untilFortify: state?.untilFortify ?? null, fortifiesLeft: state?.fortifiesLeft ?? null, tackleNext: false },
        };
      }
      if (id === 'crouch') {
        return { action: crouchAction(), state: { untilFortify: null, fortifiesLeft: null, tackleNext: true } };
      }
      if (id === 'tackle') {
        return {
          action: tackleAction(behavior, random, unit),
          state: { untilFortify: null, fortifiesLeft: null, tackleNext: false },
        };
      }
      throw new Error(`unknown intent id: ${id}`);
    },
    chosen: (behavior, intent) => {
      if (intent.variant === 'tackle') return 'tackle';
      if (intent.variant === 'crouch') return 'crouch';
      return intent.kind === 'guard' ? 'fortify' : 'attack';
    },
  }),
  // 飛び立ってから強襲（グリフォン）。「ふつう」は並びの数え方をそのまま残す（飛び立つ・強襲の続きの中なら戦闘の始まりと同じ数え方で始め直す）。
  // 「飛び立つ」の次は強襲、「強襲」の次は隙。「隙」は次の飛び立つまでの間隔を引き直す（乱数の順は 量 → 間隔）
  soar: Object.freeze({
    ids: () => ['normal', 'takeoff', 'swoop', 'landed'],
    plan: (behavior, id, random, unit, state) => {
      if (id === 'normal') {
        const inSequence = (state?.follow ?? null) !== null;
        return {
          action: steadyAttackAction(behavior, random, unit),
          state: { untilTakeoff: inSequence ? null : (state?.untilTakeoff ?? null), follow: null },
        };
      }
      if (id === 'takeoff') return { action: takeoffAction(), state: { untilTakeoff: 0, follow: 'swoop' } };
      if (id === 'swoop') return { action: swoopAction(behavior, random, unit), state: { untilTakeoff: 0, follow: 'landed' } };
      if (id === 'landed') {
        const action = landedAction(behavior, random, unit);
        const interval = rollAmount(behavior.takeoffInterval, random);
        return { action, state: { untilTakeoff: interval, follow: null } };
      }
      throw new Error(`unknown intent id: ${id}`);
    },
    chosen: (behavior, intent) =>
      intent.variant === 'takeoff' || intent.variant === 'swoop' || intent.variant === 'landed' ? intent.variant : 'normal',
  }),
  // 目が光ってから石化の視線（バジリスク）。「ふつう」は並びの数え方をそのまま残す（目が光る・視線の続きの中なら戦闘の始まりと同じ数え方で始め直す）。
  // 「目が光る」の次は視線（`follow: 'gaze'`）。「石化の視線」は次の目が光るまでの間隔を引き直す（乱数の順は 間隔のみ。量は引かない）
  glare: Object.freeze({
    ids: () => ['normal', 'glint', 'gaze'],
    plan: (behavior, id, random, unit, state) => {
      if (id === 'normal') {
        const inSequence = (state?.follow ?? null) !== null;
        return {
          action: steadyAttackAction(behavior, random, unit),
          state: { untilGlint: inSequence ? null : (state?.untilGlint ?? null), follow: null },
        };
      }
      if (id === 'glint') return { action: glintAction(behavior, random, unit), state: { untilGlint: 0, follow: 'gaze' } };
      if (id === 'gaze') {
        const action = gazeAction();
        const interval = rollAmount(behavior.glintInterval, random);
        return { action, state: { untilGlint: interval + 1, follow: null } };
      }
      throw new Error(`unknown intent id: ${id}`);
    },
    chosen: (behavior, intent) => (intent.variant === 'glint' || intent.variant === 'gaze' ? intent.variant : 'normal'),
  }),
  // 噛みつき・構え・一斉攻撃・全回復の準備（ヒュドラ）。「噛みつき」は並びの数え方をそのまま残す（構えの次・準備の途中なら戦闘の始まりと同じ数え方で始め直す）。
  // 「構え」の次は一斉攻撃（`follow: 'volley'`）。「一斉攻撃」は量を1つ引いて今の首の数（`heads`）だけ並べ、続けて次の構えまでの間隔を引き直す（乱数の順は 量 → 間隔）。
  // 「全回復の準備」は準備の1ターン目（`regenIn` は準備のターン数。状態は `multihead` の手順どおり。1ターンの準備なら間隔を引き直す）
  multihead: Object.freeze({
    ids: () => ['bite', 'brace', 'volley', 'regrow'],
    plan: (behavior, id, random, unit, state, heads) => {
      if (id === 'bite') {
        const inSequence = (state?.follow ?? null) !== null || (state?.regenLeft ?? 0) > 0;
        return {
          action: biteAction(behavior, random, unit),
          state: { untilBrace: inSequence ? null : (state?.untilBrace ?? null), follow: null, regenLeft: 0 },
        };
      }
      if (id === 'brace') return { action: braceAction(), state: { untilBrace: 0, follow: 'volley', regenLeft: 0 } };
      if (id === 'volley') {
        const action = volleyAction(behavior, random, unit, heads);
        const interval = rollAmount(behavior.braceInterval, random);
        return { action, state: { untilBrace: interval + 1, follow: null, regenLeft: 0 } };
      }
      if (id === 'regrow') {
        const regenIn = behavior.regenTurns;
        const action = regrowAction(behavior, random, unit, regenIn);
        if (regenIn === 1) {
          const interval = rollAmount(behavior.braceInterval, random);
          return { action, state: { untilBrace: interval + 1, follow: null, regenLeft: 0 } };
        }
        return { action, state: { untilBrace: state?.untilBrace ?? null, follow: null, regenLeft: regenIn - 1 } };
      }
      throw new Error(`unknown intent id: ${id}`);
    },
    chosen: (behavior, intent) =>
      intent.variant === 'bite' || intent.variant === 'brace' || intent.variant === 'volley' || intent.variant === 'regrow'
        ? intent.variant
        : null,
  }),
  // 歌い出してから魅了（セイレーン）。`behaviors/lure.js` の `planNext` と移り方を書き写している（`lure.js` と2か所をそろえること）。
  // 「ふつう」は並びの数え方をそのまま残す（歌い出す・魅了の続きの中なら戦闘の始まりと同じ数え方で始め直す）。
  // 「歌い出す」の次は魅了（`follow: 'charm'`。次のターンの始めに魅了が起きる）。「魅了」は次に歌い出すまでの間隔を引き直す（乱数の順は 量 → 間隔）。
  // 魅了を指定してもその場では束を放たない（敵についた量があれば予告の量になり、なければふつうの攻撃になる）。
  // 「ふつう＋魅了（小）」（`behavior.beguile` があるときだけ）は「ふつう」と同じ状態で、行動に魅了（小）の人数を付ける（確率は引かない。乱数の順は 量 → 人数。
  // 人数は `enemyBeguile.js` の `rollBeguileCount` で引く。`lure.js` の `planNext` のふつうの枝が確率に当たったときの行動と同じ形）。
  lure: Object.freeze({
    ids: (behavior) => (behavior.beguile ? ['normal', 'beguile', 'sing', 'charm'] : ['normal', 'sing', 'charm']),
    plan: (behavior, id, random, unit, state) => {
      if (id === 'normal' || id === 'beguile') {
        const inSequence = (state?.follow ?? null) !== null;
        const steady = steadyAttackAction(behavior, random, unit);
        return {
          action: id === 'beguile' ? beguiledAction(steady, rollBeguileCount(behavior.beguile, random)) : steady,
          state: { untilSing: inSequence ? null : (state?.untilSing ?? null), follow: null },
        };
      }
      if (id === 'sing') return { action: singAction(), state: { untilSing: 0, follow: 'charm' } };
      if (id === 'charm') {
        const action = charmAction(behavior, random, unit);
        const interval = rollAmount(behavior.singInterval, random);
        return { action, state: { untilSing: interval + 1, follow: null } };
      }
      throw new Error(`unknown intent id: ${id}`);
    },
    chosen: (behavior, intent) => {
      if (intent.variant === 'sing' || intent.variant === 'charm') return intent.variant;
      return intent.beguile !== undefined ? 'beguile' : 'normal';
    },
  }),
  // 軍勢と総攻撃（皇帝）。決まりの状態は持たない（`{}`）。`behaviors/muster.js` の `planNext` と同じ形の行動を作る。
  // 「ふつう」はふつうの攻撃（乱数は量の1回）。「総攻撃の構え」は今の軍勢の数（`legion.count`）の割合で攻めてくる人数を引く（乱数の順は 割合の1回。軍勢がなければ 0 人）。
  // 「総攻撃」は `legion.rally`（null なら今の軍勢の数）の人数で攻める（乱数なし）。次のターンの総攻撃は構えの攻防の後に `enemy.legion.rally` に入るので、ここでは状態に持たない
  muster: Object.freeze({
    ids: () => ['normal', 'rally', 'onslaught'],
    plan: (behavior, id, random, unit, state, heads, legion) => {
      const count = legion?.count ?? 0;
      let action;
      if (id === 'normal') action = steadyAttackAction(behavior, random, unit);
      else if (id === 'rally') action = rallyAction(behavior, random, count);
      else if (id === 'onslaught') action = onslaughtAction(legion?.rally ?? count, count);
      else throw new Error(`unknown intent id: ${id}`);
      return { action, state: {} };
    },
    chosen: (behavior, intent) => (intent.variant === 'rally' || intent.variant === 'onslaught' ? intent.variant : 'normal'),
  }),
  // デス詠唱（エルダーリッチ）。`behaviors/chant.js` の `planNext` と状態の形を書き写している（`chant.js` と2か所をそろえること）。確率は引かない。
  // 「ふつう」`normal`: ふだんの攻撃（乱数は量の1回）。状態の `rest`（間を空ける残りのターン）は今のまま残す（状態がなければ 0）。
  // 「デス詠唱（準備）」`chant`: 量を攻撃の幅から1回引き、デスの倍率（`chant.deathPercent`）を状態に写す（乱数は量の1回）。状態の `amount`・`percent` が次のターンのデスの量の元になる。
  // 「スタン」`stun`: 乱数なし。状態の `rest` に `chant.restTurns` を写す。
  // 「デス」`death`: 準備のターンと同じ求め方（量を攻撃の幅から1回引く）。加算・倍率・そのターンの激昂は `createIntent` がかける。状態の `rest` に `chant.restTurns` を写す。
  // `chosen` は予告の `variant` が `chant`・`stun`・`death` ならそれ、ほかは `normal`（ふだんの予告は `variant` を持たない）
  chant: Object.freeze({
    ids: () => ['normal', 'chant', 'stun', 'death'],
    plan: (behavior, id, random, unit, state) => {
      const chant = behavior.chant;
      if (id === 'normal') {
        return {
          action: steadyAttackAction(behavior, random, unit),
          state: { step: 'normal', rest: state?.rest ?? 0, amount: null, percent: null, broken: null },
        };
      }
      if (id === 'chant') {
        const amount = rollAmount(behavior.attackRange, random, unit);
        return {
          action: chantAction(amount, chant.deathPercent),
          state: { step: 'chant', rest: 0, amount, percent: chant.deathPercent, broken: null },
        };
      }
      if (id === 'stun') {
        return {
          action: stunAction(),
          state: { step: 'stun', rest: chant.restTurns, amount: null, percent: null, broken: null },
        };
      }
      if (id === 'death') {
        const amount = rollAmount(behavior.attackRange, random, unit);
        return {
          action: deathAction(amount, chant.deathPercent),
          state: { step: 'death', rest: chant.restTurns, amount: null, percent: null, broken: null },
        };
      }
      throw new Error(`unknown intent id: ${id}`);
    },
    chosen: (behavior, intent) =>
      intent.variant === 'chant' || intent.variant === 'stun' || intent.variant === 'death' ? intent.variant : 'normal',
  }),
  // 復讐の剣（黒騎士）。状態は `{ turnsLeft, stock }` で、どちらの行動も溜まった量 `stock` はそのまま残す（状態がなければ 0）。行動の予告と状態の `turnsLeft` は同じ値から作る。
  // 「復讐の剣」`revenge`: 残りを 0 にして今の `stock` を放つ（乱数は呼ばない）。
  // 「斬る」`slash`: 今が復讐の剣のターン（`turnsLeft` が 0）か、まだ決めていない（`null`。戦闘の中では起きず、`tools/listStages.mjs` が決まりの初めの状態で呼ぶときだけ）ときは
  // 残りを決め直し、ほかは今の残りをそのままにする（乱数の順は 来るターン → 量）。決め直しは 1 以上にそろえる（`waitTurns` が 0 だと抽選が 0 を返しうるため）。
  // `chosen` は状態の `turnsLeft` が 0 なら `revenge`、ほかは `slash`
  avenge: Object.freeze({
    ids: () => ['slash', 'revenge'],
    plan: (behavior, id, random, unit, state) => {
      const stock = state?.stock ?? 0;
      if (id === 'revenge') return { action: revengeAction(stock), state: { turnsLeft: 0, stock } };
      if (id !== 'slash') throw new Error(`unknown intent id: ${id}`);
      const current = state?.turnsLeft ?? null;
      const turnsLeft = current === null || current === 0
        ? Math.max(1, rollRevengeTurnsLeft(behavior.revenge, random))
        : current;
      return { action: slashAction(behavior, random, unit, stock, turnsLeft), state: { turnsLeft, stock } };
    },
    chosen: (behavior, intent, state) => (state?.turnsLeft === 0 ? 'revenge' : 'slash'),
  }),
  // メテオ（魔王）。`behaviors/starfall.js` の状態の形 `{ step, turnsLeft, power }` と乱数を呼ぶ順を書き写している（`starfall.js` と2か所をそろえること）。
  // 「ふだん」`calm`: ふだんの長さを引き直して1ターン目（乱数は長さ → 攻撃の量）。
  // 「チャージ」`gather`: チャージの長さを引き直して1ターン目で、量は長さ × `perTurn`（乱数は長さの1回）。
  // 「メテオ」`meteor`: 今がチャージで量が 1 以上ならその量、そうでなければ最大の量（`maxGatherPowerOf`）で落とす（乱数は呼ばない）。
  // 「スタン」`stun`: 乱数なし。
  // `chosen` は予告の `variant`（`gather`・`meteor`・`stun`）。`variant` を持たないふだんの予告は `calm`
  starfall: Object.freeze({
    ids: () => ['calm', 'gather', 'meteor', 'stun'],
    plan: (behavior, id, random, unit, state) => {
      if (id === 'calm') {
        const turnsLeft = rollAmount(behavior.meteor.calmTurns, random);
        return {
          action: meteorCalmAction(behavior, random, unit, turnsLeft),
          state: { step: 'calm', turnsLeft, power: 0 },
        };
      }
      if (id === 'gather') {
        const turnsLeft = rollAmount(behavior.meteor.gatherTurns, random);
        const power = gatherPowerOf(behavior.meteor, turnsLeft);
        return { action: gatherAction(power, turnsLeft), state: { step: 'gather', turnsLeft, power } };
      }
      if (id === 'meteor') {
        const power = state?.step === 'gather' && state.power >= 1 ? state.power : maxGatherPowerOf(behavior.meteor);
        return { action: meteorAction(power), state: { step: 'meteor', turnsLeft: 0, power } };
      }
      if (id === 'stun') return { action: stunAction(), state: { step: 'stun', turnsLeft: 0, power: 0 } };
      throw new Error(`unknown intent id: ${id}`);
    },
    chosen: (behavior, intent) => intent.variant ?? 'calm',
  }),
});

/**
 * 決まりの種類に対応する表の項目を引く。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @returns {{ ids: Function, plan: Function, chosen: Function }} 表の項目
 * @throws {Error} 未知の種類のとき
 */
function lookupIntent(behavior) {
  const impl = INTENT_TABLE[behavior.type];
  if (!impl) throw new Error(`unknown enemy behavior type: ${behavior.type}`);
  return impl;
}

/**
 * 指定できる次の行動の識別子の並びを返す。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @param {'together'|'enraged'|'young'|null} [situation] 親と子を持つ敵の今の局面（既定 null。`brood` 以外の決まりは読まない）
 * @returns {string[]} 識別子の並び（毎回新しい配列）
 * @throws {Error} 未知の種類のとき
 */
export function intentChoiceIds(behavior, situation = null) {
  return lookupIntent(behavior).ids(behavior, situation);
}

/**
 * 指定した行動から、行動と決まりの状態を作る。量の抽選は渡された乱数だけを使う。
 * 識別子は呼ぶ側が `intentChoiceIds` で確かめてから渡すこと。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @param {string} id 指定する行動の識別子
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量の抽選の刻み。既定 1。1 では今と同じ値）
 * @param {object|null} [state] 今の決まりの状態（`confuse` の「攻撃と防御」・`hoard` の「防御を取る」「攻撃」・`soar`・`glare`・`lure` の「ふつう」「ふつう＋魅了（小）」・`multihead` の「噛みつき」「全回復の準備」・`chant` の「ふつう」（間を空ける残りのターンを残す）・`avenge`（溜まった量と残りのターン）・`starfall` の「メテオ」（チャージ中の量）だけが読む。ほかは無視する。既定 null）
 * @param {number|null} [heads] 今の首の数（`multihead` の「一斉攻撃」だけが読む。首を持たない敵・ほかの行動は無視する。既定 null）
 * @param {import('./enemyLegion.js').LegionView|null} [legion] 今の軍勢の値（`muster` の「総攻撃の構え」「総攻撃」だけが読む。軍勢を持たない敵・ほかの行動は無視する。既定 null）
 * @returns {{ action: import('./combatants.js').EnemyAction, state: object }} 行動と、決まりの状態
 * @throws {Error} 未知の種類、または表にない識別子のとき
 */
export function planChosenIntent(behavior, id, random, unit = 1, state = null, heads = null, legion = null) {
  return lookupIntent(behavior).plan(behavior, id, random, unit, state, heads, legion);
}

/**
 * 今の予告がどの識別子に当たるかを返す。
 * @param {{ type: string }} behavior 行動の決まりの設定
 * @param {import('./combatants.js').EnemyAction|null} intent 今の予告
 * @param {object|null} [state] 今の決まりの状態（`cycle`（振りかぶりの長さ）・`avenge`（復讐の剣までの残りのターン）だけが読む。ほかは無視する。既定 null）
 * @returns {string|null} 当たる識別子。予告が null、または当たるものがなければ null
 * @throws {Error} 未知の種類のとき
 */
export function chosenIntentOf(behavior, intent, state = null) {
  const impl = lookupIntent(behavior);
  if (intent === null) return null;
  return impl.chosen(behavior, intent, state);
}
