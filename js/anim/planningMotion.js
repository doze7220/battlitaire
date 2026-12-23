/**
 * 責務: 操作前後の盤面の写しと段取りの操作の結果から、動き（カードの移動・山札のめくれ・長い列の詰め直し・火の列に置いた札が燃える動き）を組み立てる。放った札は releaseShow.js が見せる（控えに戻る英雄の札と、攻防の後に控えへ戻るジョーカーの移動はここで組み立てる）。
 * ルール層は import せず、描画も状態の変更も行わない。
 */

import { ANIM_TIMING } from './animConfig.js';
import { buildColumnSettle } from './columnSettle.js';
import { createCardTween } from './cardTween.js';
import { createDeckFlip } from './deckFlip.js';
import { createPlacedBurn } from './placedBurn.js';

/**
 * 操作の前後に読む盤面の写し。
 * @typedef {Object} BoardSnapshot
 * @property {number[]} columnLengths 列ごとのカードの枚数
 * @property {number[]} deckVisibleCounts 山札ごとの見えるカードの枚数
 * @property {number} handSize 控えの枠の数（`game.hand.length`。控えへ・控えからの動きの枠の矩形を引く）
 */

/**
 * 1回の操作から作られる動きの集まり。
 * @typedef {Object} Motion
 * @property {import('./cardTween.js').CardTween[]} tweens カードの移動
 * @property {import('./deckFlip.js').DeckFlip[]} flips 山札のめくれ
 * @property {import('./columnSettle.js').ColumnSettle[]} settles 列の詰め直し（列にもとからあったカードの移動）
 * @property {import('./placedBurn.js').PlacedBurn|null} burn 火の列に置いた札が燃える動き（燃えない操作は null）
 */

/**
 * 盤面の値を写し取る（読むだけ）。
 * @param {import('../rules/Game.js').Game} game ゲームの状態
 * @returns {BoardSnapshot} 盤面の写し
 */
export function snapshotBoard(game) {
  return {
    columnLengths: game.columns.map((col) => col.length),
    deckVisibleCounts: game.decks.map((_, d) => game.visibleCards(d).length),
    handSize: game.hand.length,
  };
}

/**
 * 操作の結果と前後の写しから、動きを組み立てる。
 * 控えへ入れる動きの先は操作後の控えの枠の数、控えから置く動きの元は操作前の控えの枠の数で引いた枠の矩形（2枠以上は縮めた枠）。
 * 山札のめくれは、カードが抜けてから `deckFlipDelayMs` の待ちの後に始まる（補充のめくれも同じ）。
 * 置く・控えから置く・束を移すで長い列の詰めが変わるときは、動くカードが着いた後（`cardMoveMs` の後）から
 * 列にもとからあったカードが新しい位置へ動く詰め直し（`settles`）を足す。
 * 束を移すときは移す元の列も同じ時刻から。攻防の演出中の燃える札では詰め直しは起きない。
 * 放つ結果で控えに戻った札（`result.returned`）があれば、放つ前の列の位置から操作後の控えの枠へ、`heroReturnDelayMs` の遅れの後に動く移動を足す（移動の間は控えのその札を隠す）。
 * 置いた札が燃えた結果（`result.burned`。置く・控えから置く・束を移す）は、操作の後の置き先の列が空なので、行き先を置いた札の枚数で引き、置き先の列の詰め直しは作らない。
 * 札が着く時刻（`cardMoveMs`）から燃える動き（`burn`）を作り、補充した山札（`refills`）のめくれだけは札の飛び立ち（`flyAt`）の後の `deckFlipDelayMs` に始める。
 * 総攻撃の結果（'releaseAll'）は、`releases` の列ごとに同じ移動を足し、補充のめくれは全部の `refills` の山札につき1回にする。
 * @param {import('../rules/planningResults.js').PlanningResult} result 操作の結果
 * @param {BoardSnapshot} before 操作前の写し
 * @param {BoardSnapshot} after 操作後の写し
 * @param {import('../view/layout.js').Layout} layout 画面の配置
 * @returns {Motion} 動き（知らない操作なら空）
 */
export function buildPlanningMotion(result, before, after, layout) {
  /** @type {Motion} */
  const motion = { tweens: [], flips: [], settles: [], burn: null };
  const move = ANIM_TIMING.cardMoveMs;
  /** めくる山札の番号（重複なし）。 */
  const flipDecks = new Set();
  /** 置いた札が火で燃えた操作か。 */
  const burned = result.burned === true;
  /**
   * 列に置いた札の行き先（置いた後の一番上の n 枚）の矩形を返す。燃えたときは、列に置いた札だけがあるものとして引く。
   * @param {number} c 列の番号
   * @param {number} n 置いた札の枚数
   * @returns {import('./cardTween.js').Rect[]} 下から順の矩形（長さ n）
   */
  const landingRects = (c, n) => {
    const L = burned ? n : after.columnLengths[c];
    return layout.columnCardRects(c, L).slice(L - n);
  };
  /**
   * 1枚の移動を motion に足す。
   * @param {*} card カード
   * @param {import('./cardTween.js').Rect} from 元
   * @param {import('./cardTween.js').Rect} to 先
   * @param {'column'|'hand'|'discard'} dest 先の種類
   * @param {number} [delay] 開始の遅れ（ms）
   * @returns {void}
   */
  const addTween = (card, from, to, dest, delay = 0) => {
    motion.tweens.push(createCardTween({ card, from, to, delay, duration: move, dest }));
  };

  /**
   * 列の詰め直し（動くカードが着いてから、列にもとからあったカードが動く）を、あれば motion に足す。
   * @param {number} c 列の番号
   * @returns {void}
   */
  const addSettle = (c) => {
    const settle = buildColumnSettle(
      layout, c, before.columnLengths[c], after.columnLengths[c], ANIM_TIMING.cardMoveMs, ANIM_TIMING.columnSettleMs,
    );
    if (settle !== null) motion.settles.push(settle);
  };

  /**
   * 1列の放つ結果で控えに戻った英雄の札があれば、放つ前の列の位置から控えの枠へ動く移動を motion に足す（玉と兵は releaseShow.js が今のまま見せる）。
   * @param {import('../rules/planningResults.js').ReleaseResult} release 1列の放つ結果
   * @returns {void}
   */
  const addReturn = (release) => {
    const back = release.returned ?? null;
    if (back === null) return;
    const c = release.columnIndex;
    const from = layout.columnCardRects(c, before.columnLengths[c])[back.cardIndex];
    addTween(release.cards[back.cardIndex], from, layout.hand.slotsFor(after.handSize)[back.slotIndex], 'hand', ANIM_TIMING.heroReturnDelayMs);
  };
  /**
   * 置いた札が燃えたときは燃える動きを、そうでなければ置き先の列の詰め直しを motion に足す。
   * @param {number} c 置き先の列の番号
   * @param {Array<*>} cards 置いた札（下から順）
   * @returns {void}
   */
  const addLanded = (c, cards) => {
    if (burned) motion.burn = createPlacedBurn(cards, c, move, layout);
    else addSettle(c);
  };

  /** 操作で起きた山札の補充（総攻撃は列ごとの結果にある）。 */
  let refills = result.refills ?? [];

  switch (result.type) {
    case 'place':
      addTween(result.card, layout.decks[result.deckIndex], landingRects(result.columnIndex, 1)[0], 'column');
      addLanded(result.columnIndex, [result.card]);
      flipDecks.add(result.deckIndex);
      break;
    case 'discard':
      addTween(result.card, layout.decks[result.deckIndex], layout.discard, 'discard');
      flipDecks.add(result.deckIndex);
      break;
    case 'hold':
      addTween(result.card, layout.decks[result.deckIndex], layout.hand.slotsFor(after.handSize)[result.slotIndex], 'hand');
      flipDecks.add(result.deckIndex);
      break;
    case 'placeFromHand':
      addTween(result.card, layout.hand.slotsFor(before.handSize)[result.slotIndex], landingRects(result.columnIndex, 1)[0], 'column');
      addLanded(result.columnIndex, [result.card]);
      break;
    case 'move': {
      const fromRects = layout.columnCardRects(result.fromColumn, before.columnLengths[result.fromColumn]);
      const toRects = landingRects(result.toColumn, result.cards.length);
      result.cards.forEach((card, k) => addTween(card, fromRects[result.fromIndex + k], toRects[k], 'column'));
      addLanded(result.toColumn, result.cards);
      addSettle(result.fromColumn);
      break;
    }
    case 'release':
      // 列の札をすべて放ち列が空になるので、残るカードがなく詰め直しは起きない（作らない）
      // 放った札は releaseShow.js が玉で見せる（ここでは補充のめくれだけを後の共通の処理で足す）
      addReturn(result);
      break;
    case 'releaseAll':
      result.releases.forEach(addReturn);
      refills = result.releases.flatMap((release) => release.refills ?? []);
      break;
    default:
      return motion;
  }

  for (const refill of refills) flipDecks.add(refill.deckIndex);
  /** 補充した山札の番号（札が燃えたときは、めくれを飛び立ちの後にする）。 */
  const refilled = new Set(refills.map((refill) => refill.deckIndex));
  for (const d of flipDecks) {
    if ((after.deckVisibleCounts[d] ?? 0) >= 1) {
      // 抜けたカードが半分ほど離れた頃にめくれ始める。待つ間は裏のまま（sampleDeckFlip）。補充のめくれも同じ
      const wait = motion.burn !== null && refilled.has(d) ? motion.burn.flyAt : 0;
      motion.flips.push(createDeckFlip({ deckIndex: d, delay: wait + ANIM_TIMING.deckFlipDelayMs, duration: ANIM_TIMING.deckFlipMs }));
    }
  }
  return motion;
}

/**
 * 攻防の後に控えへ戻るジョーカーの動き（捨て札の位置から控えの枠への移動1つ。遅れはなし）を組み立てる。
 * 先が控えなので、動いている間は控えのその札が隠れる。
 * @param {{ card: import('../rules/card.js').Card, slotIndex: number }} returned 控えに戻った札と枠の番号（`NextPhaseResult.returnedJoker`）
 * @param {number} handSize 控えの枠の数（戻った後の `game.hand.length`）
 * @param {import('../view/layout.js').Layout} layout 画面の配置
 * @returns {Motion} 動き
 */
export function buildJokerReturnMotion(returned, handSize, layout) {
  const tween = createCardTween({
    card: returned.card,
    from: layout.discard,
    to: layout.hand.slotsFor(handSize)[returned.slotIndex],
    delay: 0,
    duration: ANIM_TIMING.cardMoveMs,
    dest: 'hand',
  });
  return { tweens: [tween], flips: [], settles: [], burn: null };
}
