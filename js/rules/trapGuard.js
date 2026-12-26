/**
 * 責務: 罠で防げる攻撃かどうかの指定（`TRAP_STOPS`）と、その答え・指定の書き忘れの確かめ・予告の印の答え（ルール層。何も import しない）。
 * 罠で防げるかを決めるのはここだけ。当たる順（`enemyStrike.js`）・起動の確かめ（`buildEnemies.js`）・予告の印（`Game.trapPassMarks`）はこの答えを読み、画面・演出は決め直さない。
 */

/*
 * 足すときに書き足す所（敵の攻撃）
 * - 行動の決まりが出しうる中の種類（`variant`）を足したら、`TRAP_STOPS.strike` に1行（攻撃でない種類も書く。子・亡者だけが攻めてくるターンに使う。書き忘れは起動で Error）。
 * - 量を先に見せる構えを足したら、`COMING_ATTACKS` に1行（構えの種類 → 後で来る攻撃の種類）。
 * - `siege`・`raid` の指定を真に変えると受ける順と量の計算は合うが、演出（兵器の一撃・穴掘りの直接攻撃）に罠が受ける段を別に足す。
 *   足す所は、段を作る側と時間割の側の両方（時間割だけに足しても、段が `traps` を持たないので罠は減らない）。
 *   - 段を作る側: 出来事 `trapHit` を読んで段に `traps` を付ける。`siege` は `js/anim/siegeShow.js` の `siegeStepsOf`、
 *     `raid` は `js/anim/burrowShow.js` の `isBurrowHead`（`trapHit` も頭と認める）と `burrowRaidStepsOf`。
 *   - 時間割の側: `js/anim/battleTimeline.js` の `addSiegeFireStep`（`siege`）・`addBurrowRaidStep`（`raid`）で、当たりの時刻に罠を減らす `dropTraps`（`js/anim/trapShow.js`）を呼ぶ。
 */

/**
 * 当たり方ごとの、罠で防げるか。`strike` は敵の行動の攻撃（中の種類ごと。名前のないふだんの攻撃は常に防げる）、`siege` は兵器の一撃、`raid` は穴掘りの直接攻撃。
 */
const TRAP_STOPS = Object.freeze({
  strike: Object.freeze({
    // 攻撃
    claw: true,
    breath: false,
    heavy: true,
    rush: true,
    bigRush: true,
    tackle: true,
    swoop: false,
    landed: true,
    glint: true,
    charm: true,
    bite: true,
    volley: true,
    onslaught: true,
    revenge: true,
    meteor: false,
    death: true,
    // 攻撃でない種類
    inhale: true,
    roar: true,
    protect: true,
    rage: true,
    charge: true,
    bigGuard: true,
    fortify: true,
    crouch: true,
    takeoff: true,
    gaze: true,
    sing: true,
    brace: true,
    regrow: true,
    rally: true,
    hunker: true,
    dig: true,
    chant: true,
    stun: true,
    gather: true,
  }),
  siege: false,
  raid: false,
});

/** 量を先に見せる構えの種類 → 後で来る攻撃の種類。 */
const COMING_ATTACKS = Object.freeze({ gather: 'meteor' });

/**
 * 罠で防げる攻撃かを答える。
 * @param {'strike'|'siege'|'raid'} hit 当たり方
 * @param {string} [variant] 敵の行動の中の種類（`strike` のときだけ使う。省くとふだんの攻撃）
 * @returns {boolean} 防げれば真
 * @throws {Error} 知らない当たり方・`strike` で指定のない種類のとき
 */
export function trapsStop(hit, variant) {
  if (!Object.hasOwn(TRAP_STOPS, hit)) throw new Error(`未知の当たり方: ${hit}`);
  if (hit !== 'strike') return TRAP_STOPS[hit];
  if (variant === undefined) return true;
  if (!Object.hasOwn(TRAP_STOPS.strike, variant)) throw new Error(`罠で防げるかの指定がない行動の種類: ${variant}`);
  return TRAP_STOPS.strike[variant];
}

/**
 * 行動の中の種類の全部に、罠で防げるかの指定があるかを答える（起動の確かめ用。例外は投げない）。
 * @param {ReadonlyArray<string>} variants 行動の決まりが出しうる中の種類（`behaviorVariants` の値）
 * @returns {string|null} 全部にあれば null、なければ理由の文
 */
export function trapVariantProblem(variants) {
  const missing = variants.filter((variant) => !Object.hasOwn(TRAP_STOPS.strike, variant));
  if (missing.length === 0) return null;
  return `行動の中の種類 ${missing.join('・')} に、罠で防げるかの指定がありません（trapGuard.js の TRAP_STOPS.strike）`;
}

/**
 * 予告の「罠が効かない」印の答え。出すか（罠・罠師がいるか）は呼ぶ側が決める。
 * @typedef {Object} TrapPassMarks
 * @property {boolean} strike この予告の攻撃が罠で防げない（予告が攻撃でなければ偽）
 * @property {boolean} coming 量を先に見せる構えの、後で来る攻撃が罠で防げない（構えでなければ偽）
 * @property {boolean} siege 兵器の一撃が罠で防げない
 * @property {boolean} raid 穴掘りの直接攻撃が罠で防げない
 */

/**
 * 予告に付ける印を求める。引数は書き換えない。
 * @param {{ kind: string, variant?: string }} intent 予告
 * @returns {TrapPassMarks} 罠で防げないものが真
 */
export function trapPassMarksOf(intent) {
  return {
    strike: intent.kind === 'attack' && !trapsStop('strike', intent.variant),
    coming: Object.hasOwn(COMING_ATTACKS, intent.variant ?? '') && !trapsStop('strike', COMING_ATTACKS[intent.variant]),
    siege: !trapsStop('siege'),
    raid: !trapsStop('raid'),
  };
}
