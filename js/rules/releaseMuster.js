/**
 * 責務: 束に残った金貨を、控えの英雄の値で2つのゲージの兵に交互に分け、追加の兵を足す計算（分け方と追加の量を求めるのはここだけ）。
 * ルール層の純粋な計算で、乱数は呼ばず、引数は書き換えない（何も import しない。型の参照だけ）。
 */

/*
 * `releaseConvert.js` との分担
 * - `releaseConvert.js`（`convertRelease`）: 精鋭の抽選と石像・残り火の後に、元のゲージの兵を1つのゲージへ、割合の量で変える。区切り・part には `converted` が付く。
 * - このファイル（`musterRelease`）: 精鋭の抽選の前に、金貨を2つのゲージの兵に分ける。分けた兵はふつうの区切り・part になり、精鋭の抽選・石像・残り火がそのままかかる。
 * 一緒に使うときの注意: ここで分けた4スートそろいの part は、量を `part.amount`（この part だけの量）に持つ。`convertRelease` は part ごとの量を読まず `allSuits.amount` を使うので、
 * 両方を使う英雄を足すときは `releaseConvert.js` を `part.amount ?? allSuits.amount` に直す（今の英雄の表では同時に使わない）。
 */

/**
 * 分けた区切り・part の値。分けた兵の先の方（先に出るゲージの兵。先の兵が 0 人なら次の兵）と、追加の兵の先の区切りだけが持つ。
 * @typedef {Object} ReleaseSplit
 * @property {number} total 分ける前の量（式に出す）。
 * @property {number|null} pair もう片方の兵の区切りの番号（`segments` の添字。片方だけなら `null`）。
 */

/**
 * `musterRelease` の結果。
 * @typedef {Object} MusteredRelease
 * @property {import('./release.js').ReleaseCalc} calc 分けた後の計算（`gains` は分けた後の区切りと part から足し直した値）。
 * @property {import('./heroes.js').SlotMint[]} mints 金貨のまま残った本人の金貨。
 * @property {{ heroId: string, segment: number }|null} hired 追加の兵（`segment` は追加の兵の先の区切りの番号。追加がなければ `null`）。
 */

/**
 * 束に残った金貨を、2つのゲージの兵に1人ずつ交互に分け、追加の兵 `muster.extra` を足す。
 * 交互は束の中の通し番号で決まり（先に出るのは `muster.gauges[0]`）、分ける順は 区切り（並びの順。つないだ札の量の区切りを含む）→ 4スートそろいの part → 本人の金貨 → 追加の兵。
 * もとの区切り・part は先の兵の量に替えて `split` を持ち、もう片方の兵は札のない区切りとして並びの最後に足す（先の兵が 0 人なら、もとの場所を次の兵にする）。
 * 本人の金貨と追加の兵は札のない区切り（`suit: null`・`count` 0）にする。本人の金貨の先の区切りは `mintCard` を持つ。
 * 呼ぶ位置: 付け替え（`reshapeRelease`）と取り出し（`detachLinks`）の後、精鋭の抽選の前（`Game.releaseColumn`）。
 * @param {import('./release.js').ReleaseCalc} calc `detachLinks` の結果
 * @param {import('./heroes.js').HeroMuster|null} muster 効く控えの英雄の値（`coinHero.js` の `coinHeroOf` の `muster`）。`null` は分けない
 * @param {import('./heroes.js').SlotMint[]} mints 金貨のままの本人の金貨（`heroes.js` の `releaseSlotHeroes` の値）
 * @param {{ gauges: readonly string[] }} config ルールの設定
 * @returns {MusteredRelease} `muster` が `null` か、変える金貨が 0 なら、受けた `calc`・`mints` そのままで `hired` は `null`
 */
export function musterRelease(calc, muster, mints, config) {
  const unchanged = { calc, mints, hired: null };
  if (muster === null) return unchanged;

  const { from, gauges } = muster;
  const partAmount = (part) => part.amount ?? calc.allSuits.amount;
  const converted =
    calc.segments.reduce((sum, seg) => sum + (seg.gauge === from ? seg.amount : 0), 0) +
    (calc.allSuits?.parts ?? []).reduce((sum, part) => sum + (part.gauge === from ? partAmount(part) : 0), 0) +
    mints.reduce((sum, mint) => sum + (mint.gauge === from ? mint.amount : 0), 0);
  if (converted === 0) return unchanged;

  /** それまでに出た人数（交互の通し番号） */
  let out = 0;
  /** 並びの最後に足す区切り */
  const added = [];
  /** `added` に区切りを足し、`segments` の中の番号を返す */
  const append = (seg) => calc.segments.length + added.push(seg) - 1;
  /** 札のない区切りを作る */
  const looseSegment = (suit, gauge, count, amount) => ({ suit, gauge, cards: [], sum: amount, heroBonus: 0, count, bonus: 0, amount });
  /**
   * `n` 人を分ける。もう片方の兵があれば区切りにして足し、もとの場所に入れる値を返す。
   * @returns {{ gauge: string, amount: number, split: ReleaseSplit }}
   */
  const share = (n, suit, count) => {
    const first = Math.ceil((out + n) / 2) - Math.ceil(out / 2);
    const second = n - first;
    out += n;
    if (first === 0) return { gauge: gauges[1], amount: second, split: { total: n, pair: null } };
    const pair = second > 0 ? append(looseSegment(suit, gauges[1], count, second)) : null;
    return { gauge: gauges[0], amount: first, split: { total: n, pair } };
  };
  /** 札のない区切りを、もとの場所ごと足す（本人の金貨・追加の兵）。先の区切りの番号を返す */
  const appendShared = (n, extra) => {
    const { gauge, amount, split } = share(n, null, 0);
    return append({ ...looseSegment(null, gauge, 0, amount), split, ...extra });
  };

  const segments = calc.segments.map((seg) => (seg.gauge === from && seg.amount > 0 ? { ...seg, ...share(seg.amount, seg.suit, seg.count) } : seg));

  const allSuits =
    calc.allSuits === null
      ? null
      : {
          ...calc.allSuits,
          parts: calc.allSuits.parts.map((part) => (part.gauge === from ? { ...part, ...share(partAmount(part), part.suit, 0) } : part)),
        };

  const left = [];
  for (const mint of mints) {
    if (mint.gauge === from && mint.amount > 0) appendShared(mint.amount, { mintCard: mint.cardIndex });
    else left.push(mint);
  }

  const hired = muster.extra > 0 ? { heroId: muster.heroId, segment: appendShared(muster.extra, {}) } : null;

  const all = segments.concat(added);
  /** @type {Object<string, number>} */
  const gains = {};
  for (const gauge of config.gauges) gains[gauge] = 0;
  for (const seg of all) gains[seg.gauge] = (gains[seg.gauge] ?? 0) + seg.amount;
  for (const part of allSuits?.parts ?? []) gains[part.gauge] = (gains[part.gauge] ?? 0) + (part.amount ?? allSuits.amount);

  return { calc: { segments: all, gains, allSuits }, mints: left, hired };
}
