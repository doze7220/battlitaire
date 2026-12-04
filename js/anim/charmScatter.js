/**
 * 攻防の演出の終わりに散る、魅了の待つ弾の見た目の値（弾の並び・弾ごとの進み具合と透明度）だけを作る。
 * 散る段の時刻は決めず（時間割 `battleTimeline.js` の値を読むだけ）、位置も作らない。描画も状態の変更もしない。
 */

/**
 * 待つ弾1個の元の値（写しの待つ弾から作る）。
 * @typedef {Object} CharmScatterSeed
 * @property {string} gauge 待つ側のゲージの識別子
 * @property {number} index そのゲージの何番目の弾か（0 から。`charmIdleSpots` のそのゲージの並びの添字）
 * @property {string|null} suit 弾の色を決めるスート（写しの `suit` をそのまま写した値。ゲージからは引かない）
 */

/**
 * 散る弾1個の見た目の値。
 * @typedef {Object} CharmScatterOrb
 * @property {string} gauge 待つ側のゲージの識別子
 * @property {number} index そのゲージの何番目の弾か
 * @property {string|null} suit 弾の色を決めるスート
 * @property {number} progress 散る進み具合（0〜1）
 * @property {number} alpha 濃さ（1 から 0 へ）
 */

/**
 * 散る段の時間割の値（`BattleTimeline.charmScatter`）。
 * @typedef {Object} CharmScatterSpan
 * @property {number} start 散る段の開始の時刻（ms）
 * @property {number} duration 散る段の長さ（ms）
 */

/**
 * 時間割の待つ弾の写しから、弾の並び（ゲージ・何番目か・スート）を作る。待つ弾がなければ空の並び。
 * @param {Object<string, {count: number, suit: (string|null)}>|null} charmIdle 待つ弾の写し（時間割の `idleOrbs`。`before.charmIdle` か `beguile.idle`）
 * @returns {CharmScatterSeed[]} 弾の並び（ゲージの順、同じゲージは何番目かの順）
 */
export function createCharmScatterSeeds(charmIdle) {
  /** @type {CharmScatterSeed[]} */
  const seeds = [];
  if (charmIdle === null) return seeds;
  for (const gauge of Object.keys(charmIdle)) {
    const { count, suit } = charmIdle[gauge];
    for (let index = 0; index < count; index++) seeds.push({ gauge, index, suit });
  }
  return seeds;
}

/**
 * いまの演出の時計から、散る弾ごとの進み具合と透明度を返す。散る段の開始の前は空の並び（弾はまだ待っている）。
 * 段の終わりを過ぎれば進み具合 1・透明度 0。
 * @param {CharmScatterSeed[]} seeds 弾の並び（`createCharmScatterSeeds`）
 * @param {CharmScatterSpan|null} span 散る段の開始と長さ（時間割の `charmScatter`。なければ null）
 * @param {number} clock 演出の時計（ms）
 * @returns {CharmScatterOrb[]} 散る弾の並び
 */
export function sampleCharmScatter(seeds, span, clock) {
  if (span === null || clock < span.start) return [];
  const progress = span.duration <= 0 ? 1 : Math.min(1, (clock - span.start) / span.duration);
  return seeds.map((seed) => ({ gauge: seed.gauge, index: seed.index, suit: seed.suit, progress, alpha: 1 - progress }));
}
