/**
 * 責務: 放った兵の行き先を控えの英雄の値で変える計算（変わる量と、玉ごとの分けを求めるのはここだけ）。
 * ルール層の純粋な計算で、乱数は呼ばず、引数は書き換えない（何も import しない。型の参照だけ）。
 * 今の英雄の表に使う英雄はいない（控えで行き先を変える英雄を足すときに使う）。
 */

/**
 * 行き先を変えた後の値。
 * @typedef {Object} ConvertedRelease
 * @property {import('./release.js').ReleaseSegment[]} segments 区切りの並び（変わった玉だけ `converted` を持つ写し。`gauge`・`amount` などは変える前のまま）
 * @property {import('./release.js').AllSuitsBonus|null} allSuits 4スートそろいの加算（変わった part だけ `converted` を持つ）
 * @property {Object<string, number>} gains ゲージごとに足す人数（元のゲージの分は消え、先のゲージに変わった後の人数が足される）
 * @property {import('./elites.js').EliteDraw} draw 精鋭の抽選の結果（元のゲージの `counts`・`extra` を引いた値。先のゲージには足さない。`segments`・`allSuits` は元のまま）
 */

/**
 * 玉1つ（区切りか、4スートそろいの part）の、石像で消えた分を引いた後の値。
 * @typedef {Object} ConvertOrb
 * @property {number} index `calc.segments` か `allSuits.parts` の番号
 * @property {number} people 人数（精鋭を含む）
 * @property {number} elites そのうちの精鋭の数
 * @property {number} points ポイント（`people` + `elites` × (精鋭1体のポイント − 1)）
 */

/**
 * 玉1つの値を作る。
 * @param {number} index 玉の番号
 * @param {number} released 放った量
 * @param {number} drawn 抽選で精鋭になった数
 * @param {{ people: number, elites: number }|undefined} lost 石像で消えた分（なければ `undefined`）
 * @param {number} elitePoints 精鋭1体のポイント
 * @returns {ConvertOrb} 玉の値
 */
function orbOf(index, released, drawn, lost, elitePoints) {
  const people = released - (lost?.people ?? 0);
  const elites = drawn - (lost?.elites ?? 0);
  return { index, people, elites, points: people + elites * (elitePoints - 1) };
}

/**
 * 増えた分 `extra` を、玉のポイントの割合で下から順に配る（累計の切り捨ての差なので、和は必ず `extra`）。
 * @param {ConvertOrb[]} orbs ポイントが 1 以上の玉（下から順。1件以上）
 * @param {number} extra 配る量（0 以上の整数）
 * @returns {Map<ConvertOrb, number>} 玉ごとの分け前
 */
function sharesOf(orbs, extra) {
  const total = orbs.reduce((sum, orb) => sum + orb.points, 0);
  const shares = new Map();
  let cumulative = 0;
  let given = 0;
  for (const orb of orbs) {
    cumulative += orb.points;
    const upTo = Math.floor((extra * cumulative) / total);
    shares.set(orb, upTo - given);
    given = upTo;
  }
  return shares;
}

/**
 * 放った兵の行き先を、控えの英雄の値（元のゲージ・先のゲージ・割合）で変える。
 * 呼ぶ位置: 精鋭の抽選と石像の補正（`adjustRelease`）の後、記録・ゲージへ足す前。呼ぶのは `Game.releaseColumn` だけ。
 * - 元のゲージの区切りと4スートそろいの part の、石像で消えた分を引いたポイント（精鋭の強さを含む）の合計 P に対して、
 *   変わった後の人数は `floor(P × percent / 100)`（切り捨てはここ1回だけ）。全員ふつうの兵で、`draw` の先のゲージには足さない。
 * - 玉ごとの分け: 玉は自分のポイントのまま変わり、増えた分は区切りにポイントの割合で配る。
 *   区切りのポイントがすべて 0 のときだけ4スートそろいの part に配る。
 * - 割合は 100 以上が前提（下回る値の英雄を足すときは、増えた分の分け方を見直す）。
 * - 数えるもとは、いつも変える前の `calc`・`kept`（変わった兵がもう一度変わることはない）。
 * - `converts` が空なら、受けた `segments`・`allSuits`・`gains`・`draw` を同じオブジェクトのまま返す。
 * @param {import('./release.js').ReleaseCalc} calc 付け替え（`reshapeRelease`）の後の放つ計算
 * @param {{ gains: Object<string, number>, draw: import('./elites.js').EliteDraw, vanished: import('./enemyStone.js').VanishedTroops|null }} kept `adjustRelease` の結果
 * @param {readonly import('./heroes.js').HeroConvert[]} converts 行き先の変え方（`heroConvertsOf` の値。`from` は重ならない）
 * @returns {ConvertedRelease} 行き先を変えた後の値
 */
export function convertRelease(calc, kept, converts) {
  if (converts.length === 0) {
    return { segments: calc.segments, allSuits: calc.allSuits, gains: kept.gains, draw: kept.draw };
  }
  const segments = calc.segments.slice();
  const parts = calc.allSuits === null ? [] : calc.allSuits.parts.slice();
  const gains = { ...kept.gains };
  const counts = { ...kept.draw.counts };
  const extra = { ...kept.draw.extra };

  for (const { from, to, percent } of converts) {
    const elitePoints = kept.draw.points[from] ?? 1;
    const segmentOrbs = calc.segments.flatMap((segment, i) =>
      segment.gauge === from ? [orbOf(i, segment.amount, kept.draw.segments[i] ?? 0, kept.vanished?.segments[i], elitePoints)] : [],
    );
    const partOrbs = (calc.allSuits?.parts ?? []).flatMap((part, j) =>
      part.gauge === from ? [orbOf(j, calc.allSuits.amount, kept.draw.allSuits[j] ?? 0, kept.vanished?.allSuits[j], elitePoints)] : [],
    );
    const orbs = segmentOrbs.concat(partOrbs);
    const total = orbs.reduce((sum, orb) => sum + orb.points, 0);
    if (total === 0) continue;

    const converted = Math.floor((total * percent) / 100);
    for (const orb of orbs) {
      gains[from] -= orb.people;
      counts[from] = (counts[from] ?? 0) - orb.elites;
      extra[from] = (extra[from] ?? 0) - orb.elites * (elitePoints - 1);
    }
    gains[to] = (gains[to] ?? 0) + converted;

    const filled = segmentOrbs.filter((orb) => orb.points > 0);
    const shares = sharesOf(filled.length > 0 ? filled : partOrbs.filter((orb) => orb.points > 0), converted - total);
    /** 玉の `converted`（変わる前のポイントはそのまま、増えた分の分け前を足す）。 @type {(orb: ConvertOrb) => import('./release.js').ReleaseConverted} */
    const mark = (orb) => ({ gauge: to, points: orb.points, amount: orb.points + (shares.get(orb) ?? 0) });
    for (const orb of segmentOrbs) {
      if (orb.points > 0) segments[orb.index] = { ...segments[orb.index], converted: mark(orb) };
    }
    for (const orb of partOrbs) {
      if (orb.points > 0) parts[orb.index] = { ...parts[orb.index], converted: mark(orb) };
    }
  }

  const allSuits = calc.allSuits === null ? null : { ...calc.allSuits, parts };
  return { segments, allSuits, gains, draw: { ...kept.draw, counts, extra } };
}
