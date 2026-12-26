/**
 * 責務: 持ち場の残り火の炎の見た目の値（形 `EmberLook`、燃える炎の番号の割り振り、燃え終わっていない分を足した見た目）を作る。
 * 火の数は受け取った値を読むだけで、数え直さない。ルール層は import しない。
 */

/**
 * 炎1つの見た目。
 * @typedef {Object} EmberFlame
 * @property {string} gauge 持ち場（attack・defense・heal）
 * @property {number} slot 家の番号（0 から。兵と同じ家 `campSlot`）
 * @property {number} scale 大きさの倍率（ふだんは 1）
 * @property {number} alpha 濃さ（0〜1）
 */

/**
 * 残り火の見た目。描く側（`js/view/emberView.js`・`js/view/troopCountView.js`）が受けるのはいつもこの形で、火を持たない敵は `null` を渡す。
 * @typedef {Object} EmberLook
 * @property {Readonly<Record<string, number>>} counts 持ち場ごとの見えている炎の数（人数の表示の「火N」）
 * @property {ReadonlyArray<EmberFlame>} flames 描く炎の並び
 */

/**
 * 放った兵・自動兵士が燃える炎の、まだ燃え終わっていない1つ分。
 * @typedef {Object} EmberBurn
 * @property {string} gauge 持ち場
 * @property {number} slot 炎の番号
 * @property {number} endAt 兵と一緒に消える時刻（ms。呼ぶ側の時計）
 */

/**
 * 玉1つ分の燃える炎。
 * @typedef {Object} EmberOrbBurn
 * @property {string} gauge 燃える持ち場（行き先が変わった玉でも、変わる前の持ち場）
 * @property {number[]} slots 燃える炎の番号（長さは燃える人数。大きい順。ふつうの兵 → 精鋭の順に当てる）
 */

/**
 * 放った結果の玉ごとに、燃える炎の番号を割り振る。持ち場ごとに、先頭の番号は `embersLeft[g] + 燃えた数 − 1` で、玉の順（`sequence` → 4スートそろい）に小さくなる。
 * 燃える人数は結果の `vanished` を読むだけで、数え直さない。
 * 本人の金貨が兵になった玉・つないだ札の量の玉・追加の兵の玉（`effects[i].mintSegment` がある）は、その区切りの分を効き目の玉の順の位置で割り振り、`segments[mintSegment]` に入れる。
 * 金貨を分けたもう片方の兵の区切り（区切り・4スートそろいの part の `split.pair`）の分は、もとの玉の順の位置（もとの分のすぐ後）で割り振り、`segments[split.pair]` に入れる。
 * @param {{ sequence: ReadonlyArray<{type: string, index: number}>, segments: ReadonlyArray<{gauge: string, split?: {pair: (number|null)}}>, allSuits?: ({parts: ReadonlyArray<{gauge: string, split?: {pair: (number|null)}}>}|null), heroes?: ReadonlyArray<{gauge: string}>, effects?: ReadonlyArray<{mintSegment?: number}>, vanished?: (import('../rules/releaseVanish.js').VanishedTroops|null), embersLeft?: (Readonly<Record<string, number>>|null) }} result 放った結果（`ReleaseResult`）
 * @returns {{ segments: EmberOrbBurn[], allSuits: EmberOrbBurn[], heroes: EmberOrbBurn[] }|null} 区切り・4スートそろいの part・英雄と同じ添字の並び。燃えた兵がない（`embersLeft` がない）なら null
 */
export function burnSlotsOf(result) {
  const left = result.embersLeft ?? null;
  const vanished = result.vanished ?? null;
  if (left === null || vanished === null) return null;
  /** @type {Object<string, number>} 持ち場 → まだ割り振っていない番号の上端（この番号は含まない） */
  const next = {};
  for (const [gauge, amount] of Object.entries(vanished.gauges)) next[gauge] = left[gauge] + amount;
  const take = (gauge, count) => ({ gauge, slots: Array.from({ length: count }, () => --next[gauge]) });
  const segments = [];
  const heroes = [];
  const takeOne = (i) => { segments[i] = take(result.segments[i].gauge, vanished.segments[i].people); };
  const takePair = (split) => { if ((split?.pair ?? null) !== null) takeOne(split.pair); };
  const takeSegment = (i) => { takeOne(i); takePair(result.segments[i].split); };
  for (const part of result.sequence) {
    if (part.type === 'segment') {
      takeSegment(part.index);
    } else if (part.type === 'effect') {
      const mintSegment = result.effects[part.index].mintSegment;
      if (mintSegment !== undefined) takeSegment(mintSegment);
    } else if (part.type === 'hero') {
      heroes[part.index] = take(result.heroes[part.index].gauge, vanished.heroes[part.index] ? 1 : 0);
    }
  }
  const allSuits = (result.allSuits?.parts ?? []).map((part, j) => {
    const taken = take(part.gauge, vanished.allSuits[j].people);
    takePair(part.split);
    return taken;
  });
  return { segments, allSuits, heroes };
}

/**
 * 今の火（番号 0〜数−1）に、まだ燃え終わっていない分（`burns`）と、ターンの始まりを出す前の燃える分（`heldBurned`。番号は今の火の後ろ）を足した見た目を作る。引数は書き換えない。
 * @param {Readonly<Record<string, number>>|null} counts 持ち場ごとの今の火の数（`game.emberCounts()`）
 * @param {ReadonlyArray<EmberBurn>} burns 燃える兵の記録（`clock` が `endAt` 以上のものは足さない）
 * @param {Readonly<Record<string, number>>|null} heldBurned ターンの始まりの前の、燃える自動兵士の数（始まりを出した後は null）
 * @param {number} clock 時計の値（ms）
 * @returns {EmberLook|null} 火を持たない敵（`counts` が null）は null
 */
export function emberLookOf(counts, burns, heldBurned, clock) {
  if (counts === null) return null;
  /** @type {Object<string, number>} */
  const shown = {};
  /** @type {EmberFlame[]} */
  const flames = [];
  for (const [gauge, count] of Object.entries(counts)) {
    const slots = Array.from({ length: count }, (_, i) => i);
    for (const burn of burns) {
      if (burn.gauge === gauge && clock < burn.endAt) slots.push(burn.slot);
    }
    const held = heldBurned?.[gauge] ?? 0;
    for (let i = 0; i < held; i++) slots.push(count + i);
    shown[gauge] = slots.length;
    for (const slot of slots) flames.push({ gauge, slot, scale: 1, alpha: 1 });
  }
  return { counts: shown, flames };
}

/**
 * 攻防の演出の間の残り火の記録（時間割の項目 `embers`。作るのは `battleTimeline.js`）。
 * @typedef {Object} EmberBattleTrack
 * @property {Readonly<Record<string, number>>} before 攻防の前の持ち場ごとの火の数
 * @property {{at: number, gauge: string, amount: number}|null} light 火が付く時刻（演出の時計の ms）・持ち場・数（この攻防で付かなければ null）
 */

/**
 * 攻防の演出の間の見た目を作る。攻防の前の火に、時計が付く時刻以上になった分だけを足す。引数は書き換えない。
 * @param {EmberBattleTrack|null} track 時間割の項目 `embers`
 * @param {number} clock 演出の時計の値（ms）
 * @returns {EmberLook|null} 火を持たない敵（`track` が null）は null
 */
export function emberBattleLook(track, clock) {
  if (track === null) return null;
  const counts = { ...track.before };
  const light = track.light;
  if (light !== null && clock >= light.at) counts[light.gauge] += light.amount;
  return emberLookOf(counts, [], null, 0);
}
