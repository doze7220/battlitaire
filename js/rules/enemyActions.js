/**
 * 責務: 敵の行動（EnemyAction。攻撃・振りかぶり・防御だけと、その中の種類・印の求め・溜めを移す印）を作る小さな関数。
 * 行動の決まり・DEBUG の次の行動の指定から使う。渡された乱数だけを使う純粋な関数（ルール層）。
 * 行動の形（`kind`・`variant`・`guard`・`spendStock`・`burn`・`mark`・`strikeOrder`・`evade`・`petrify`・`bites`・`bitePercent`・`regenIn`・`charms`・`beguile`・`rally`・`fromLegion`・`dig`（穴を掘る印。`true` だけ。`variant: 'dig'` と組）・`chant`（デス詠唱の準備のターンの印。`true` だけ。`variant: 'chant'` と組）・`death`（デスの行動の印。`true` だけ。`variant: 'death'` と組）・`flatAmount`（量に加算と激昂をかけない印。`true` だけ）・`deepWound`（城に通った分だけ城の最大 HP も減らす印。`true` だけ）・`revenge`（復讐の剣の予告の値。`{ stock, turnsLeft }`）・`meteor`（メテオの予告の値。`{ power, turnsLeft }`。チャージは `variant: 'gather'`、メテオは `variant: 'meteor'` と `flatAmount`）・`upcoming`・`windupPercent`（`cycle` と `chant` が使う））を作るのはここだけ。新しい行動の形が要るときはここに関数を1つ足す。
 */

import { CONFUSE_MARK, SONG_MARK } from './columnMarks.js';
import { maxRollAmount, rollAmount } from './amountRoll.js';

/**
 * 振りかぶりの行動（巨人）を作る（乱数は呼ばない）。
 * `upcoming`（次の攻撃の量。加算の前・長さの割合の前）と `windupPercent`（振りかぶりの長さの割合）は、
 * 予告にするとき `createIntent` が `upcoming` を `{ baseAmount, amount }` に変え、`windupPercent` を取り除く。
 * @param {number} upcoming 振りかぶりの始まりに抽選した、次の攻撃の量（加算の前・割合の前。0 以上の整数）
 * @param {number} windupPercent 振りかぶりの長さの割合（1 以上の整数の百分率）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function windupAction(upcoming, windupPercent) {
  return { kind: 'windup', amount: 0, upcoming, windupPercent };
}

/**
 * 振りかぶりの後の攻撃の行動（巨人）を作る（乱数は呼ばない。量は振りかぶりの始まりに抽選済み）。
 * `windupPercent` は、予告にするとき `createIntent` が量にかけて取り除く。
 * @param {number} amount 振りかぶりの始まりに抽選した攻撃の量（加算の前・割合の前）
 * @param {number} windupPercent 振りかぶりの長さの割合（1 以上の整数の百分率）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function cycleAttackAction(amount, windupPercent) {
  return { kind: 'attack', amount, windupPercent };
}

/**
 * 爪の攻撃の行動を作る。量の抽選で `random()` を1回呼ぶ。
 * @param {{ claw: { range: { min: number, max: number } } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1。1 では今と同じ値）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function clawAction(behavior, random, unit = 1) {
  return { kind: 'attack', amount: rollAmount(behavior.claw.range, random, unit), variant: 'claw' };
}

/**
 * ブレスの攻撃の行動を作る。量の抽選で `random()` を1回呼ぶ。
 * 燃やす札の指定 `burn`（枚数の幅か全部と、任意の火を残す印 `fire`。形は `cardBurn.js`）は設定の写し（後から設定が変わっても予告は変わらない）。
 * 設定に `burn` がないブレス（`awaken`）の行動は `burn` を持たない（空の `burn` は付けない。`inhale` の敵は `specError` が `burn` を保証する）。
 * @param {{ breath: { range: { min: number, max: number }, burn?: import('./config.js').BurnSpec } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1。1 では今と同じ値）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function breathAction(behavior, random, unit = 1) {
  return {
    kind: 'attack',
    amount: rollAmount(behavior.breath.range, random, unit),
    variant: 'breath',
    ...(behavior.breath.burn === undefined ? {} : { burn: { ...behavior.breath.burn } }),
  };
}

/**
 * 吸い込む（振りかぶりの一種）の行動を作る（乱数は呼ばない）。
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function inhaleAction() {
  return { kind: 'windup', amount: 0, variant: 'inhale' };
}

/**
 * 「咆哮」（攻撃も防御もしない振りかぶりの一種。ダークドラゴン）の行動を作る（乱数は呼ばない）。
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function roarAction() {
  return { kind: 'windup', amount: 0, variant: 'roar' };
}

/**
 * ふつうの攻撃の行動を作る（毎ターン攻撃の決まり・溜めて大攻撃・攻撃か防御の決まりで共通）。量の抽選で `random()` を1回呼ぶ。
 * @param {{ attackRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1。1 では今と同じ値）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function steadyAttackAction(behavior, random, unit = 1) {
  return { kind: 'attack', amount: rollAmount(behavior.attackRange, random, unit) };
}

/**
 * 「斬る」（復讐の剣を持つ敵のふつうの攻撃）の行動を作る。量の抽選は `steadyAttackAction` と同じで `random()` を1回呼ぶ。
 * 予告に見せる復讐の剣の値 `revenge` を足す（予告にそのまま写る）。
 * @param {{ attackRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} unit 1体のポイント（量はこの倍数）
 * @param {number} stock いま溜まっている量（0 以上の整数）
 * @param {number} turnsLeft 復讐の剣までの残りターン（1 以上の整数）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function slashAction(behavior, random, unit, stock, turnsLeft) {
  return { ...steadyAttackAction(behavior, random, unit), revenge: { stock, turnsLeft } };
}

/**
 * 「復讐の剣」（溜まった量をそのまま返す攻撃）の行動を作る（乱数は呼ばない）。
 * 印 `flatAmount` があるので、予告の量にステージの加算も激昂の倍率もかからない。
 * 印 `deepWound` があるので、城に通った分だけ城の最大 HP も減る（「斬る」には付けない）。
 * @param {number} stock 溜まった量（0 以上の整数）
 * @returns {import('./combatants.js').EnemyAction} `{ kind: 'attack', amount: stock, variant: 'revenge', flatAmount: true, deepWound: true, revenge: { stock, turnsLeft: 0 } }` の新しい行動
 */
export function revengeAction(stock) {
  return { kind: 'attack', amount: stock, variant: 'revenge', flatAmount: true, deepWound: true, revenge: { stock, turnsLeft: 0 } };
}

/**
 * メテオを持つ敵のふだんの攻撃の行動を作る。量の抽選は `steadyAttackAction` と同じで `random()` を1回呼ぶ。
 * 予告に見せるメテオの値 `meteor`（量はまだないので `null`）を足す。`variant` は持たない。
 * @param {{ attackRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} unit 1体のポイント（量はこの倍数）
 * @param {number} turnsLeft このターンを含む、チャージまでの残りターン（1 以上の整数）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function meteorCalmAction(behavior, random, unit, turnsLeft) {
  return { ...steadyAttackAction(behavior, random, unit), meteor: { power: null, turnsLeft } };
}

/**
 * 「チャージ」（攻撃も防御もしない振りかぶりの一種。メテオの量を見せる）の行動を作る（乱数は呼ばない）。
 * @param {number} power いまのメテオの量（0 以上の整数）
 * @param {number} turnsLeft このターンを含む、メテオまでの残りターン（1 以上の整数）
 * @returns {import('./combatants.js').EnemyAction} `{ kind: 'windup', amount: 0, variant: 'gather', meteor: { power, turnsLeft } }` の新しい行動
 */
export function gatherAction(power, turnsLeft) {
  return { kind: 'windup', amount: 0, variant: 'gather', meteor: { power, turnsLeft } };
}

/**
 * 「メテオ」（削られずに残った量の攻撃）の行動を作る（乱数は呼ばない）。
 * 印 `flatAmount` があるので、予告の量にステージの加算も激昂の倍率もかからない。
 * @param {number} power 残った量（1 以上の整数）
 * @returns {import('./combatants.js').EnemyAction} `{ kind: 'attack', amount: power, variant: 'meteor', flatAmount: true, meteor: { power, turnsLeft: 0 } }` の新しい行動
 */
export function meteorAction(power) {
  return { kind: 'attack', amount: power, variant: 'meteor', flatAmount: true, meteor: { power, turnsLeft: 0 } };
}

/**
 * 溜める（振りかぶりの一種）の行動を作る（乱数は呼ばない）。
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function chargeAction() {
  return { kind: 'windup', amount: 0, variant: 'charge' };
}

/**
 * 大攻撃の行動を作る。量の抽選で `random()` を1回呼ぶ。
 * @param {{ heavyRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1。1 では今と同じ値）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function heavyAction(behavior, random, unit = 1) {
  return { kind: 'attack', amount: rollAmount(behavior.heavyRange, random, unit), variant: 'heavy' };
}

/**
 * 防御だけの行動を作る。防御の量（加算の前）の抽選で `random()` を1回呼ぶ。
 * @param {{ guardRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1。1 では今と同じ値）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function guardAction(behavior, random, unit = 1) {
  return { kind: 'guard', amount: 0, guard: rollAmount(behavior.guardRange, random, unit) };
}

/**
 * 大防御（防御だけの行動の一種）を作る。防御の量（加算の前）の抽選で `random()` を1回呼ぶ。
 * @param {{ bigGuardRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1。1 では今と同じ値）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function bigGuardAction(behavior, random, unit = 1) {
  return { kind: 'guard', amount: 0, guard: rollAmount(behavior.bigGuardRange, random, unit), variant: 'bigGuard' };
}

/**
 * 「子どもたちを守る」（親子の敵の防御だけの行動）を作る。防御の量（加算の前）の抽選で `random()` を1回呼ぶ。
 * @param {{ protectRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function protectAction(behavior, random, unit = 1) {
  return { kind: 'guard', amount: 0, guard: rollAmount(behavior.protectRange, random, unit), variant: 'protect' };
}

/**
 * 怒った親の突進の行動を作る。量の抽選で `random()` を1回呼ぶ。
 * @param {{ rushRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function rushAction(behavior, random, unit = 1) {
  return { kind: 'attack', amount: rollAmount(behavior.rushRange, random, unit), variant: 'rush' };
}

/**
 * 怒りを溜める（振りかぶりの一種）の行動を作る（乱数は呼ばない）。
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function rageAction() {
  return { kind: 'windup', amount: 0, variant: 'rage' };
}

/**
 * 大突進の行動を作る。量の抽選で `random()` を1回呼ぶ。
 * @param {{ bigRushRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function bigRushAction(behavior, random, unit = 1) {
  return { kind: 'attack', amount: rollAmount(behavior.bigRushRange, random, unit), variant: 'bigRush' };
}

/**
 * 行動に混乱の印の求め（種類だけで列はまだない）を付けた新しい行動を返す（乱数は呼ばない）。
 * 列は `enemyTurn.js` の `enemyIntentOf`（予告の組み立て）が `withMarkColumn` で選ぶ。
 * @param {import('./combatants.js').EnemyAction} action 元の行動（書き換えない）
 * @returns {import('./combatants.js').EnemyAction} `mark: { kind: 'confuse' }` を足した新しい行動
 */
export function confusedAction(action) {
  return { ...action, mark: { kind: CONFUSE_MARK } };
}

/**
 * 「防御を取る」（溜めに足す防御だけの行動。ゴーレム）を作る。足す量（加算の前）の抽選で `random()` を1回呼ぶ。
 * @param {{ fortifyRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function fortifyAction(behavior, random, unit = 1) {
  return { kind: 'guard', amount: 0, guard: rollAmount(behavior.fortifyRange, random, unit), variant: 'fortify' };
}

/**
 * 「身をかがめる」（体当たりの前の振りかぶり。ゴーレム）を作る（乱数は呼ばない）。
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function crouchAction() {
  return { kind: 'windup', amount: 0, variant: 'crouch' };
}

/**
 * 「体当たり」（溜めの全部を攻撃に移す攻撃。ゴーレム）を作る。量（攻撃の分。加算の前）の抽選で `random()` を1回呼ぶ。
 * `spendStock` は「この行動の予告で、溜めの全部を攻撃に移す」印。
 * @param {{ attackRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function tackleAction(behavior, random, unit = 1) {
  return { kind: 'attack', amount: rollAmount(behavior.attackRange, random, unit), variant: 'tackle', spendStock: true };
}

/**
 * 「飛び立つ」（振りかぶりの一種。グリフォン）の行動を作る（乱数は呼ばない）。
 * `evade` は「このターンの攻防で自軍の剣が当たらない（空振りする）」印。
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function takeoffAction() {
  return { kind: 'windup', amount: 0, variant: 'takeoff', evade: true };
}

/**
 * 「強襲」（飛び立った次のターンの攻撃。グリフォン）の行動を作る。量の抽選で `random()` を1回呼ぶ。
 * `strikeOrder` は、城より前に攻撃を受け止める自軍のゲージの並び（設定の写し。後から設定が変わっても予告は変わらない）。
 * @param {{ swoop: { range: { min: number, max: number }, strikeOrder: readonly string[] } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function swoopAction(behavior, random, unit = 1) {
  return {
    kind: 'attack',
    amount: rollAmount(behavior.swoop.range, random, unit),
    variant: 'swoop',
    strikeOrder: [...behavior.swoop.strikeOrder],
  };
}

/**
 * 「隙」（強襲の後の攻撃。グリフォン）の行動を作る。量の抽選で `random()` を1回呼ぶ。
 * @param {{ attackRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function landedAction(behavior, random, unit = 1) {
  return { kind: 'attack', amount: rollAmount(behavior.attackRange, random, unit), variant: 'landed' };
}

/**
 * 「目が光る」（石化の視線の前のターンの攻撃。バジリスク）の行動を作る。量の抽選で `random()` を1回呼ぶ。
 * @param {{ attackRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function glintAction(behavior, random, unit = 1) {
  return { kind: 'attack', amount: rollAmount(behavior.attackRange, random, unit), variant: 'glint' };
}

/**
 * 「石化の視線」（振りかぶりの一種。バジリスク）の行動を作る（乱数は呼ばない）。
 * `petrify` は「このターンの攻防の頭に、陣地にいる兵が石像になる」印。
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function gazeAction() {
  return { kind: 'windup', amount: 0, variant: 'gaze', petrify: true };
}

/**
 * 「噛みつき」（首1本の攻撃。ヒュドラ）の行動を作る。量の抽選で `random()` を1回呼ぶ。
 * `bites` は首ごとの加算前の量の配列（長さ 1）。噛む先は攻防と予告の札が `enemyHeads.js` の `biteTargetsOf` で決める。
 * @param {{ biteRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function biteAction(behavior, random, unit = 1) {
  const amount = rollAmount(behavior.biteRange, random, unit);
  return { kind: 'attack', amount, variant: 'bite', bites: [amount] };
}

/**
 * 「構え」（一斉攻撃の前の隙の振りかぶり。ヒュドラ）の行動を作る（乱数は呼ばない）。
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function braceAction() {
  return { kind: 'windup', amount: 0, variant: 'brace' };
}

/**
 * 「一斉攻撃」（今の首が全部、首ごとに噛む。ヒュドラ）の行動を作る。
 * ふつうの攻撃の量を噛みつきの幅（`biteRange`）から1つだけ抽選する（`random()` を1回呼ぶ。首の数によらない）。
 * `bites` はその加算前の量を首の数（`heads`）だけ並べた配列、`amount` はその合計、`bitePercent` は首1本の量の割合（設定 `volleyPercent` の写し）。
 * 首1本の量（加算・激昂をかけた量の `bitePercent` %、首ごとに切り上げ）は、予告にするとき `enemyIntent.js` が `enemyHeads.js` の `biteShareOf` で求める。
 * @param {{ biteRange: { min: number, max: number }, volleyPercent: number }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} unit 1体のポイント（量はこの倍数）
 * @param {number} heads 今の首の数（1 以上の整数。そうでなければ Error）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function volleyAction(behavior, random, unit, heads) {
  if (!Number.isInteger(heads) || heads < 1) throw new Error(`volleyAction: heads must be an integer >= 1 (got ${heads})`);
  const rolled = rollAmount(behavior.biteRange, random, unit);
  const bites = Array.from({ length: heads }, () => rolled);
  return { kind: 'attack', amount: rolled * heads, variant: 'volley', bites, bitePercent: behavior.volleyPercent };
}

/**
 * 「全回復の準備」（攻撃せず必ず防御する。ヒュドラ）の行動を作る。防御の量（加算の前）の抽選で `random()` を1回呼ぶ。
 * `regenIn` は、この準備の攻防の後に全回復するまでの攻防の回数（1 ならこの攻防の終わりに全回復）。
 * @param {{ prepGuardRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} unit 1体のポイント（量はこの倍数）
 * @param {number} regenIn 全回復までの攻防の回数（1 以上の整数）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function regrowAction(behavior, random, unit, regenIn) {
  return { kind: 'guard', amount: 0, guard: rollAmount(behavior.prepGuardRange, random, unit), variant: 'regrow', regenIn };
}

/**
 * 「歌い出す」（振りかぶりの一種。セイレーン）の行動を作る（乱数は呼ばない）。
 * `mark` は「♫ の印の求め」（種類だけで列はまだない。列は `enemyTurn.js` の `enemyIntentOf`（`INTENT_ADDITIONS` の3行目）が `columnMarks.js` の `withMarkColumn` で入れる。♫ は読むたびに選び直す）。
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function singAction() {
  return { kind: 'windup', amount: 0, variant: 'sing', mark: { kind: SONG_MARK } };
}

/**
 * 「魅了」（歌い出すの次のターンの攻撃。セイレーン）の行動を作る。量の抽選で `random()` を1回呼ぶ（ふつうの攻撃と同じ）。
 * `charms` は「ターンの始めに魅了で敵についた兵で量を決める」印（予告にするとき `enemyCharm.js` の `charmedIntent` が取り除く）。
 * ここの `amount` は魅了が空振りしたときのふつうの攻撃の量になる。
 * @param {{ attackRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function charmAction(behavior, random, unit = 1) {
  return { kind: 'attack', amount: rollAmount(behavior.attackRange, random, unit), variant: 'charm', charms: true };
}

/**
 * 「総攻撃の構え」（振りかぶりの一種。皇帝）の行動を作る。攻めてくる人数の割合の抽選で `random()` を1回呼ぶ。
 * `rally` は次のターンの総攻撃で攻めてくる人数（駆けつけた後の軍勢の数 `count` の割合を切り上げた値）。
 * @param {{ rallyPercent: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} count 駆けつけた後の軍勢の人数
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function rallyAction(behavior, random, count) {
  return {
    kind: 'windup',
    amount: 0,
    variant: 'rally',
    rally: Math.ceil((count * rollAmount(behavior.rallyPercent, random)) / 100),
  };
}

/**
 * 「総攻撃」（構えの次のターンの攻撃。皇帝）の行動を作る（乱数は呼ばない）。
 * `fromLegion` は「量が軍勢の人数で、ステージの加算も激昂の倍率もかけない」印（`createIntent`・`refreshIntent` が読む）。
 * @param {number} rally 構えの予告から残った、攻めてくる人数
 * @param {number} count 今の軍勢の人数（これを超えては攻めない）
 * @returns {import('./combatants.js').EnemyAction} 新しい行動
 */
export function onslaughtAction(rally, count) {
  return { kind: 'attack', amount: Math.min(rally, count), variant: 'onslaught', fromLegion: true };
}

/**
 * 行動に魅了（小）の人数を付けた新しい行動を返す（乱数は呼ばない）。
 * 付けるのは `kind: 'attack'` のふつうの攻撃だけ。奪う兵・足す量は `enemyBeguile.js` が攻防の頭に決める。
 * @param {import('./combatants.js').EnemyAction} action 元の行動（書き換えない）
 * @param {number} count 攻防の頭に奪う人数（1 以上の整数）
 * @returns {import('./combatants.js').EnemyAction} `beguile: count` を足した新しい行動
 */
export function beguiledAction(action, count) {
  return { ...action, beguile: count };
}

/**
 * ふだんの攻防（攻撃と防御を同時に出す。ゴブリンキング）の行動を作る。量はどちらも加算の前。
 * 乱数の順と回数: 1) 攻撃の量を `rollAmount(attackRange)` で引く（1回目）。
 * 2) 引いた量が攻撃の幅で引ける最大（`maxRollAmount`）と同じなら、防御は 0（計1回）。
 * 3) 最大でなければ、防御を `rollAmount(guardRange)` で引く（計2回）。
 * @param {{ attackRange: { min: number, max: number }, guardRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} `{ kind: 'attack', amount, guard }` の新しい行動
 */
export function reignAction(behavior, random, unit = 1) {
  const amount = rollAmount(behavior.attackRange, random, unit);
  const guard = amount === maxRollAmount(behavior.attackRange, unit) ? 0 : rollAmount(behavior.guardRange, random, unit);
  return { kind: 'attack', amount, guard };
}

/**
 * 「守りを固める」（攻撃 0 のターン。ゴブリンキング）の行動を作る（乱数は呼ばない）。
 * 防御は防御の幅で引ける最大（加算の前）。
 * @param {{ guardRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} `{ kind: 'guard', amount: 0, guard, variant: 'hunker' }` の新しい行動
 */
export function hunkerAction(behavior, unit = 1) {
  return { kind: 'guard', amount: 0, guard: maxRollAmount(behavior.guardRange, unit), variant: 'hunker' };
}

/**
 * 「穴を掘る」（攻撃 0 のターン。穴掘りが出て次のターンに城を直接攻撃する。ゴブリンキング）の行動を作る。防御の量（加算の前）の抽選で `random()` を1回呼ぶ。
 * `variant: 'dig'` は守りを固めるターンと見分ける印で、仕組み（穴掘り）が読むのは印 `dig: true`（`variant` の文字は読まない）。
 * 穴掘りの数の抽選は行動の外（`enemyTurn.js` の `TURN_ADVANCES` の行 `burrow`）で行う。
 * @param {{ guardRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {() => number} random 0以上1未満を返す乱数の関数
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} `{ kind: 'guard', amount: 0, guard, variant: 'dig', dig: true }` の新しい行動
 */
export function digAction(behavior, random, unit = 1) {
  return { kind: 'guard', amount: 0, guard: rollAmount(behavior.guardRange, random, unit), variant: 'dig', dig: true };
}

/**
 * 「デス詠唱の準備」（攻撃せず防御だけを出す。エルダーリッチ）の行動を作る（乱数は呼ばない）。
 * 防御の量 `guard` は持たず、防御は `createIntent` が設定の `defense` から抽選する（ふだんと同じ）。
 * `chant: true` は仕組み（中断の線・中断の判定）が読む印で、`variant: 'chant'` は画面の見分けに使う。
 * `upcoming`（次のデスの量。加算の前・倍率の前）と `windupPercent`（デスの倍率）は、予告にするとき `createIntent` が `upcoming` を `{ baseAmount, amount }` に変え、`windupPercent` を取り除く。
 * @param {number} upcoming 準備のターンに引いたふだんの攻撃の量（加算の前。0 以上の整数）
 * @param {number} deathPercent デスの倍率（1 以上の整数の百分率）
 * @returns {import('./combatants.js').EnemyAction} `{ kind: 'guard', amount: 0, variant: 'chant', chant: true, upcoming, windupPercent }` の新しい行動
 */
export function chantAction(upcoming, deathPercent) {
  return { kind: 'guard', amount: 0, variant: 'chant', chant: true, upcoming, windupPercent: deathPercent };
}

/**
 * 「スタン」（攻撃も防御もしない隙のターン。エルダーリッチの詠唱の中断と、メテオの不発）の行動を作る（乱数は呼ばない）。
 * 隙の判定（防御 0・防御の乱数なし）は行動の決まりの `isOpening` が `variant === 'stun'` で行う。
 * @returns {import('./combatants.js').EnemyAction} `{ kind: 'windup', amount: 0, variant: 'stun' }` の新しい行動
 */
export function stunAction() {
  return { kind: 'windup', amount: 0, variant: 'stun' };
}

/**
 * 「デス」（準備を止められなかった次のターンの攻撃。エルダーリッチ）の行動を作る（乱数は呼ばない。量は準備のターンに抽選済み）。
 * `windupPercent`（デスの倍率）は、予告にするとき `createIntent` が量にかけて取り除く。
 * `death: true` は仕組み（即死・寝返り。`enemyDeath.js`）が読む印で、`variant: 'death'` は画面の見分けに使う。
 * @param {number} amount 準備のターンに引いたふだんの攻撃の量（加算の前・倍率の前）
 * @param {number} deathPercent デスの倍率（1 以上の整数の百分率）
 * @returns {import('./combatants.js').EnemyAction} `{ kind: 'attack', amount, windupPercent, variant: 'death', death: true }` の新しい行動
 */
export function deathAction(amount, deathPercent) {
  return { kind: 'attack', amount, windupPercent: deathPercent, variant: 'death', death: true };
}

/**
 * 「攻撃最高」（防御 0。ゴブリンキング。DEBUG の指定用）の行動を作る（乱数は呼ばない）。
 * 攻撃は攻撃の幅で引ける最大（加算の前）。
 * @param {{ attackRange: { min: number, max: number } }} behavior 行動の決まりの設定
 * @param {number} [unit] 1体のポイント（量はこの倍数。既定 1）
 * @returns {import('./combatants.js').EnemyAction} `{ kind: 'attack', amount, guard: 0 }` の新しい行動
 */
export function allOutAction(behavior, unit = 1) {
  return { kind: 'attack', amount: maxRollAmount(behavior.attackRange, unit), guard: 0 };
}
