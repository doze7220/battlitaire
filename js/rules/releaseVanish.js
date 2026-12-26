/**
 * 責務: 敵の仕組みで放った兵が消える純粋な計算と、陣地の兵が立つ持ち場の並び（ルール層。import しない。乱数は呼ばない）。
 * 放った兵が消える順（ふつうの兵 → 精鋭 → 英雄）と割り振り・持ち場の並びの式はここだけ。
 */

/**
 * 敵の仕組みで放った兵が消えた量。
 * @typedef {Object} VanishedTroops
 * @property {Array<{ people: number, elites: number }>} segments `calc.segments` と同じ並び（`people` は消えた人数で精鋭を含み、`elites` はそのうちの精鋭）。
 * @property {Array<{ people: number, elites: number }>} allSuits 4スートそろいの `parts` と同じ並び（そろわなければ空）。
 * @property {Object<string, number>} gauges ゲージごとの消えた人数（精鋭・英雄を含む）。
 * @property {boolean[]} heroes 放った英雄（`kept.heroes`）と同じ並びの、消えたかの真偽。
 */

/**
 * 陣地の兵が立つ持ち場の並びを返す（ターンの頭に戻るゲージ。今は剣・盾・修理。金貨は入らない）。
 * @param {{ gauges: readonly string[], keptGauges: readonly string[] }} config ルールの設定
 * @returns {string[]} `config.gauges` のうち `config.keptGauges` にないもの（`config.gauges` の順）
 */
export function campGaugesOf(config) {
  return config.gauges.filter((gauge) => !config.keptGauges.includes(gauge));
}

/**
 * 放った兵が、ゲージごとの消せる数まで消える計算。精鋭の抽選の後に呼ぶ（抽選の乱数は変えない）。引数は書き換えない。
 * 消える量: ゲージ g ごとに、放った人数 R（区切り `seg.amount` の合計と、4スートそろいの part の量 `part.amount ?? allSuits.amount`）、
 * 精鋭 E（`kept.draw.counts[g]`）、消える数 L = min(limits[g], R)。消えるふつうの兵は min(L, R − E)、消える精鋭は残り。
 * 割り振り: 区切りの並び（列の下から）→ 4スートそろいの `parts` の並びの順に、ふつうの兵を先に全部、足りなければ精鋭を同じ順に。
 * 放った英雄（`kept.heroes`）は1人として数え（放った人数 R に足す。`gains` には入っていない）、消える順は「ふつうの兵 → 精鋭 → 英雄」。
 * 英雄は `kept.heroes` の前から消え、消えた英雄は戻り値の `heroes` から外し、`vanished.heroes` に真偽で出す。`vanished.gauges` の人数は英雄を含む。
 * 消える兵がないとき（消せる数が全部 0 ・放った兵がない）は、受けた `gains`・`draw`・`heroes` をそのまま（同じ参照で）返し、`vanished` は `null`。
 * 例: 消せる数 5・放った剣 3 人（精鋭 1）→ 3 人とも消え（ふつう 2・精鋭 1）、残りは 2。
 * @param {{ segments: Array<{ gauge: string, amount: number }>, allSuits: null|{ amount: number, parts: Array<{ gauge: string, amount?: number }> } }} calc `computeRelease` の結果
 * @param {{ gains: Object<string, number>, draw: import('./elites.js').EliteDraw, heroes?: import('./heroes.js').HeroRelease[] }} kept 消える前の結果（`heroes` は放った英雄。なければ空）
 * @param {Object<string, number>} limits ゲージ → 消せる数
 * @param {readonly string[]} gauges 消える持ち場の並び
 * @returns {{ gains: Object<string, number>, draw: import('./elites.js').EliteDraw, heroes: import('./heroes.js').HeroRelease[], vanished: VanishedTroops|null, left: Object<string, number> }}
 *   `gains` は消えた人数（英雄を除く）を引いた値、`draw` は消えた精鋭の分を引いた写し（`addElites` に渡す）、`heroes` は消えなかった英雄、`left` は `limits` から消えた数を引いた写し
 */
export function vanishFromRelease(calc, kept, limits, gauges) {
  const keptHeroes = kept.heroes ?? [];
  const segOut = calc.segments.map(() => ({ people: 0, elites: 0 }));
  const partOut = (calc.allSuits ? calc.allSuits.parts : []).map(() => ({ people: 0, elites: 0 }));
  const gains = { ...kept.gains };
  const counts = { ...kept.draw.counts };
  const extra = { ...kept.draw.extra };
  const left = { ...limits };
  const gaugesOut = {};
  const heroGone = keptHeroes.map(() => false);
  let total = 0;
  for (const gauge of gauges) {
    /** @type {Array<{ amount: number, elites: number, out: { people: number, elites: number } }>} */
    const items = [];
    calc.segments.forEach((seg, i) => {
      if (seg.gauge === gauge) items.push({ amount: seg.amount, elites: kept.draw.segments[i] ?? 0, out: segOut[i] });
    });
    if (calc.allSuits) {
      calc.allSuits.parts.forEach((part, j) => {
        if (part.gauge === gauge) items.push({ amount: part.amount ?? calc.allSuits.amount, elites: kept.draw.allSuits[j] ?? 0, out: partOut[j] });
      });
    }
    const heroIdx = [];
    keptHeroes.forEach((hero, k) => {
      if (hero.gauge === gauge) heroIdx.push(k);
    });
    const released = items.reduce((sum, item) => sum + item.amount, 0) + heroIdx.length;
    const elites = items.reduce((sum, item) => sum + item.elites, 0);
    const lost = Math.min(limits[gauge] ?? 0, released);
    gaugesOut[gauge] = lost;
    if (lost <= 0) continue;
    total += lost;
    const normalLost = Math.min(lost, released - elites - heroIdx.length);
    const eliteLost = Math.min(lost - normalLost, elites);
    const heroLost = lost - normalLost - eliteLost;
    let normalLeft = normalLost;
    let eliteLeft = eliteLost;
    for (let h = 0; h < heroLost; h++) heroGone[heroIdx[h]] = true;
    for (const item of items) {
      const n = Math.min(normalLeft, item.amount - item.elites);
      normalLeft -= n;
      item.out.people += n;
    }
    for (const item of items) {
      const n = Math.min(eliteLeft, item.elites);
      eliteLeft -= n;
      item.out.people += n;
      item.out.elites += n;
    }
    gains[gauge] = (gains[gauge] ?? 0) - normalLost - eliteLost;
    counts[gauge] = (counts[gauge] ?? 0) - eliteLost;
    extra[gauge] = (extra[gauge] ?? 0) - eliteLost * ((kept.draw.points[gauge] ?? 1) - 1);
    left[gauge] = (limits[gauge] ?? 0) - lost;
  }
  if (total === 0) return { gains: kept.gains, draw: kept.draw, heroes: keptHeroes, vanished: null, left };
  return {
    gains,
    draw: { ...kept.draw, counts, extra },
    heroes: keptHeroes.filter((hero, k) => !heroGone[k]),
    vanished: { segments: segOut, allSuits: partOut, gauges: gaugesOut, heroes: heroGone },
    left,
  };
}
