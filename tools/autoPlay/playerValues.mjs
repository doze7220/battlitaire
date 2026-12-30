/** 責務: 遊び手の考え方の値（手の良し悪しを決める重み）を持つことと、攻守の傾向（0〜100）から重みの組を作ること。 */

/**
 * 重みの組。`weightsOf` が作る。値の意味は `PLAYER_VALUES` の各項目のコメントを参照。
 * @typedef {Object} Weights
 * @property {number} castle
 * @property {number} fall
 * @property {number} shieldStock
 * @property {number} healStock
 * @property {number} attack
 * @property {number} kill
 * @property {number} side
 * @property {number} action
 * @property {number} coin
 * @property {number} coinStock
 * @property {number} goods
 * @property {number} keep
 * @property {number} smallStock
 * @property {number} shieldCap
 * @property {number} threatCap
 * @property {number} overShield
 * @property {number} threatStock
 * @property {number} threatRoll
 * @property {number} revengeWithin
 * @property {number} lowCastle
 * @property {number} meteorCut
 * @property {number} chantNear
 * @property {number} nextMinions
 * @property {number} open
 * @property {number} openCap
 * @property {number} hand
 * @property {number} reveal
 * @property {number} firsts
 * @property {number} releaseAt
 * @property {number} lastReleaseAt
 * @property {number} healNow
 * @property {number} charmLoss
 */

/**
 * 遊び手の考え方の値。`byBias` は攻守の傾向で変わる重み（攻守 0・50・100 の3点。間は直線で結ぶ）、`fixed` は攻守で変わらない値。
 */
export const PLAYER_VALUES = Object.freeze({
  byBias: Object.freeze({
    /** 城の HP 1 の重み（0 は予告の攻撃を見ない） */
    castle: Object.freeze([0, 1.1, 2.0]),
    /** 城が落ちる見込みの重さ */
    fall: Object.freeze([0, 120, 200]),
    /** 列に育てた盾 1 の重み */
    shieldStock: Object.freeze([0, 0.5, 0.9]),
    /** 列に育てたハンマー 1 の重み */
    healStock: Object.freeze([0, 0.35, 0.65]),
  }),
  fixed: Object.freeze({
    /** 敵に与えたダメージ 1 */
    attack: 1,
    /** 敵を倒す */
    kill: 14,
    /** 軍勢・兵器・穴掘りに当てた量 1 */
    side: 0.6,
    /** 次のターンの行動 1 */
    action: 4.5,
    /** 残った金貨 1 */
    coin: 0.7,
    /** 列の金貨 1 */
    coinStock: 0.8,
    /** 弓兵・罠 1 */
    goods: 1.2,
    /** 列に残す量を次のターンの値に直す割合 */
    keep: 0.86,
    /** 放つ手間（行動1つ）に見合わない小さい束を数える割合 */
    smallStock: 0.25,
    /** 備える盾の上限（大きい攻撃がないとき） */
    shieldCap: 12,
    /** 備える量の何倍までを、備えとして数えるか */
    threatCap: 1.1,
    /** 備える盾の上限を超えた盾を数える割合 */
    overShield: 0.15,
    /** 先の大きい攻撃があるときの、備えるゲージのうち「備える量 × `threatCap`」までの倍率 */
    threatStock: 1.6,
    /** 量が予告に出ない溜めの、次の攻撃の目安を幅のどこに見るか（0 が一番弱い。0 以上 1 未満） */
    threatRoll: 0.5,
    /** 復讐の剣に備え始める残りのターン数（残りが 1 以上この数以下のとき備える） */
    revengeWithin: 2,
    /** 城の HP が減っているほど、城の HP を重くする強さ */
    lowCastle: 0.8,
    /** メテオを溜めている間に削った量 1 の重み（`castle` にかける割合） */
    meteorCut: 0.5,
    /** デス詠唱の中断の線への近さ（0〜1）の重み（`castle` にかける倍率） */
    chantNear: 10,
    /** 次に襲う子 1 体の損の重み（`castle` にかける割合） */
    nextMinions: 0.5,
    /** 次に置ける数字の広さ（数字ごとの置ける列の数の和）1 */
    open: 0.5,
    /** 次に置ける数字の広さで、1つの数字の置ける列を数える上限 */
    openCap: 2,
    /** 控えの札1枚 */
    hand: 1,
    /** 新しい札を見る手を先にする差 */
    reveal: 0.05,
    /** 読み 1 で、2手目まで比べる1手目の数 */
    firsts: 8,
    /** 読み 0 が束を放つ境目 */
    releaseAt: 18,
    /** 読み 0 が、残りの行動が 1 のときに束を放つ境目 */
    lastReleaseAt: 9,
    /** 読み 0 が放つ列を選ぶときの、直せる HP 1 の重み（`castle` にかける割合） */
    healNow: 0.5,
    /** 魅了の印の列にある剣・盾 1 を、敵に渡す損として数える重み（`castle` にかける割合） */
    charmLoss: 0.5,
  }),
});

/**
 * 手の操作ごとの「新しい札の見えなさ」（`reveal` にかける倍率。山札の上を使う手は新しい札が見えるので 0）。
 * @type {Readonly<Record<import('./moves.mjs').Move['op'], number>>}
 */
export const BLINDNESS = Object.freeze({
  place: 0,
  hold: 0,
  discardTop: 0,
  placeFromHand: 1,
  moveRun: 1,
  release: 2,
  releaseAll: 2,
});

/** 攻守の傾向の中間の点（`byBias` の2番目の値の傾向）。両端は 0 とこの2倍 */
const MIDDLE_BIAS = 50;

/**
 * 攻守の傾向から重みの組を作る。
 * @param {number} bias 攻守の傾向（0 が攻め手、100 が守り手の整数）
 * @returns {Readonly<Weights>} 重みの組
 */
export function weightsOf(bias) {
  const weights = { ...PLAYER_VALUES.fixed };
  for (const [name, [low, middle, high]] of Object.entries(PLAYER_VALUES.byBias)) {
    weights[name] = bias <= MIDDLE_BIAS
      ? low + ((middle - low) * bias) / MIDDLE_BIAS
      : middle + ((high - middle) * (bias - MIDDLE_BIAS)) / MIDDLE_BIAS;
  }
  return Object.freeze(weights);
}
