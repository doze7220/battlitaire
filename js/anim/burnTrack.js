/**
 * 札が燃える段の時刻（明滅・飛び立ち・着く。1枚ずつと全部同時）と移動の記録の組み立てと、時計からの盤面の見た目（明滅の赤の矩形と炎の位置・大きさを含む）を求める。
 * 描画も状態の変更も行わない。燃える段の時刻の式はこのファイルの1か所だけに置く。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { createCardTween, sampleCardTween } from './cardTween.js';

/**
 * @typedef {{x: number, y: number, w: number, h: number}} Rect 矩形。
 */

/**
 * 燃える札1枚の記録。
 * @typedef {Object} BurnTrack
 * @property {*} card 燃える札
 * @property {number} columnIndex 燃える列の番号
 * @property {number} cardIndex 燃える時点のその列の下から数えた位置（1枚ずつのときは、その時点の一番上）
 * @property {Rect} from 燃える時点の札の矩形（全部同時のときは、燃える前の列の枚数で引いた矩形）
 * @property {Rect|null} tint 明滅で赤を重ねる矩形（1枚ずつのときは `from`。全部同時のときは、各列の `cardIndex` 0 の記録だけが列の札全体を囲む矩形を持ち、ほかは null）
 * @property {{x: number, y: number}} fireAt 明滅で出す炎の中心（1枚ずつのときは札の中心。全部同時のときは札の見えている帯の中心）
 * @property {number} flashStart 明滅が始まる時刻（ms。演出の時計の値）
 * @property {import('./cardTween.js').CardTween} tween 捨て札へ飛ぶ移動（`delay` は飛び立つ時刻）
 */

/**
 * 時計から求めた、燃える段の盤面の見た目。
 * @typedef {Object} BurnBoardLook
 * @property {Array<Array<*>>} columns 飛び立った札を除いた列ごとのカードの並び（渡した並びにない番号は、ここにもない）
 * @property {Array<{card: *, x: number, y: number, w: number, h: number}>} flying 飛んでいる札
 * @property {Array<{rect: Rect, alpha: number}>} tints 明滅中の、赤を重ねる矩形と濃さ（なければ空）
 * @property {Array<{x: number, y: number, size: number}>} fires 明滅中の炎の中心と大きさ（なければ空）
 * @property {number[]} discardPendingIds 捨て札にまだ着いていない札の id
 */

/**
 * 段の開始から k 枚目（0から）の、明滅・飛び立ち・着く時刻を求める。
 * 燃える段の時刻の式はここだけに置き、時間割と音のきっかけの両方がこれを呼ぶ。
 * @param {number} k 何枚目か（0から）
 * @returns {{flash: number, fly: number, arrive: number}} 段の開始からの時刻（ms）
 */
export function burnCardOffsets(k) {
  const flash = k * (BATTLE_ANIM.burnFlashMs + BATTLE_ANIM.burnFlyMs);
  const fly = flash + BATTLE_ANIM.burnFlashMs;
  const arrive = fly + BATTLE_ANIM.burnFlyMs;
  return { flash, fly, arrive };
}

/**
 * 燃える段の長さを求める。
 * @param {number} count 燃える枚数
 * @param {boolean} [together] 全部の札が同時に燃えるか（true なら何枚でも1枚分。0 枚なら 0）
 * @returns {number} 段の長さ（ms）
 */
export function burnStepDuration(count, together = false) {
  const slots = together ? Math.min(count, 1) : count;
  return slots * (BATTLE_ANIM.burnFlashMs + BATTLE_ANIM.burnFlyMs);
}

/**
 * 段の開始からの、燃える段のきっかけ（飛び立ち）の時刻の並びを求める。
 * @param {number} count 燃える枚数
 * @param {boolean} [together] 全部の札が同時に燃えるか（true なら1枚目の飛び立ちの1つだけ。0 枚なら空）
 * @returns {number[]} 段の開始からの時刻（ms）の並び
 */
export function burnCueOffsets(count, together = false) {
  const length = together ? Math.min(count, 1) : count;
  return Array.from({ length }, (_, k) => burnCardOffsets(k).fly);
}

/**
 * 燃える札の記録を1つ作る。
 * @param {{columnIndex: number, cardIndex: number, card: *}} burn 燃える札
 * @param {{from: Rect, tint: Rect|null, fireAt: {x: number, y: number}}} place 札の矩形・赤を重ねる矩形・炎の中心
 * @param {number} start 段の開始時刻（ms。演出の時計の値）
 * @param {{flash: number, fly: number}} off 段の開始からの明滅・飛び立ちの時刻（ms。`burnCardOffsets`）
 * @param {Rect} discard 捨て札の矩形
 * @returns {BurnTrack} 記録
 */
function createBurnTrack(burn, place, start, off, discard) {
  const { from, tint, fireAt } = place;
  const tween = createCardTween({
    card: burn.card,
    from,
    to: discard,
    delay: start + off.fly,
    duration: BATTLE_ANIM.burnFlyMs,
    dest: 'discard',
  });
  return {
    card: burn.card,
    columnIndex: burn.columnIndex,
    cardIndex: burn.cardIndex,
    from,
    tint,
    fireAt,
    flashStart: start + off.flash,
    tween,
  };
}

/**
 * 矩形の中心を返す。
 * @param {Rect} r 矩形
 * @returns {{x: number, y: number}} 中心
 */
function centerOf(r) {
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

/**
 * 全部の札が同時に燃えるときの記録を作る。札の矩形は燃える前の列の枚数で引く（長い列の詰めが変わらず、札の位置が動かない）。
 * 列の枚数は、並びの中のその列の `cardIndex` の最大 + 1。赤は重なりの部分だけ濃くならないように列ごとに1枚で重ね、炎は重なった札でも見えるように札ごとに見えている帯の中心に出す。
 * @param {Array<{columnIndex: number, cardIndex: number, card: *}>} burns 燃える札の並び（各列の中は上の札から順）
 * @param {number} start 段の開始時刻（ms。演出の時計の値）
 * @param {{discard: Rect, columnCardRects: function(number, number): Rect[]}} boardLayout 盤面の配置
 * @returns {BurnTrack[]} 記録の並び（burns の逆順。列の中が下の札から順になり、飛ぶ札が今の重なりのまま描かれる）
 */
function createTogetherTracks(burns, start, boardLayout) {
  /** @type {Map<number, number>} 列の番号 → 燃える前の枚数 */
  const counts = new Map();
  for (const b of burns) counts.set(b.columnIndex, Math.max(counts.get(b.columnIndex) ?? 0, b.cardIndex + 1));
  const rectsOf = new Map([...counts].map(([c, n]) => [c, boardLayout.columnCardRects(c, n)]));
  const off = burnCardOffsets(0);
  return [...burns].reverse().map((b) => {
    const rects = rectsOf.get(b.columnIndex);
    const from = rects[b.cardIndex];
    const next = rects[b.cardIndex + 1];
    const fireAt = next === undefined ? centerOf(from) : { x: centerOf(from).x, y: (from.y + next.y) / 2 };
    const last = rects[rects.length - 1];
    const tint = b.cardIndex === 0 ? { x: from.x, y: from.y, w: from.w, h: last.y + last.h - from.y } : null;
    return createBurnTrack(b, { from, tint, fireAt }, start, off, boardLayout.discard);
  });
}

/**
 * 燃える札の並びから、1枚ごとの記録を作る。
 * @param {Array<{columnIndex: number, cardIndex: number, card: *}>} burns 燃える札の並び（燃える順）
 * @param {number} start 段の開始時刻（ms。演出の時計の値）
 * @param {{discard: Rect, columnCardRects: function(number, number): Rect[]}} boardLayout 盤面の配置
 * @param {boolean} [together] 全部の札が同時に燃えるか
 * @returns {BurnTrack[]} 記録の並び（1枚ずつなら burns と同じ順、全部同時なら逆順）
 */
export function createBurnTracks(burns, start, boardLayout, together = false) {
  if (together) return createTogetherTracks(burns, start, boardLayout);
  return burns.map((b, k) => {
    const from = boardLayout.columnCardRects(b.columnIndex, b.cardIndex + 1)[b.cardIndex];
    return createBurnTrack(b, { from, tint: from, fireAt: centerOf(from) }, start, burnCardOffsets(k), boardLayout.discard);
  });
}

/**
 * 時計の値から、燃える段の盤面の見た目を求める。
 * @param {BurnTrack[]} tracks 記録の並び
 * @param {Array<Array<*>>} beforeColumns 燃える前の列の写し（書き換えない。攻防は全部の列。置いた札が燃えるときは火の列の番号の所だけを持つ）
 * @param {number} clock 演出の時計の値（ms）
 * @returns {BurnBoardLook} 盤面の見た目
 */
export function sampleBurnBoard(tracks, beforeColumns, clock) {
  const removed = beforeColumns.map(() => 0);
  /** @type {BurnBoardLook['flying']} */
  const flying = [];
  /** @type {BurnBoardLook['tints']} */
  const tints = [];
  /** @type {BurnBoardLook['fires']} */
  const fires = [];
  /** @type {number[]} */
  const discardPendingIds = [];
  for (const t of tracks) {
    const { delay, duration } = t.tween;
    if (clock >= delay) {
      removed[t.columnIndex] += 1;
      const s = sampleCardTween(t.tween, clock);
      if (!s.arrived) flying.push({ card: t.card, x: s.x, y: s.y, w: s.w, h: s.h });
    } else if (clock >= t.flashStart) {
      const progress = (clock - t.flashStart) / (delay - t.flashStart);
      const alpha = 0.5 - 0.5 * Math.cos(2 * Math.PI * BATTLE_ANIM.burnBlinks * progress);
      if (t.tint !== null) tints.push({ rect: t.tint, alpha });
      fires.push({ x: t.fireAt.x, y: t.fireAt.y, size: t.from.w * BATTLE_ANIM.burnFireRatio });
    }
    if (clock < delay + duration) discardPendingIds.push(t.card.id);
  }
  const columns = beforeColumns.map((col, c) => col.slice(0, col.length - removed[c]));
  return { columns, flying, tints, fires, discardPendingIds };
}
