/**
 * 責務: 盤面の選択の状態（山札・控え・束）と、タップに応じた選択の遷移・ルール層の操作の呼び出し、
 * 選択（とシーンが持つマウスを乗せている山札）から持ち上げて見せる山札を選び、表示用の値（BoardUi。英雄の説明の窓を出すかとその中身を含む）を作ること。ルールの判定は書かず、game の問い合わせと操作（ジョーカーの見分け card.js の isJoker も）を呼ぶだけ。選択中の山札・控えの枠・束など、画面の操作の途中の状態はルール層の状態に入れず、シーンが持つ。
 */

import { isJoker } from '../rules/card.js';
import { heroGuideLines, heroNameLevelText } from '../view/heroText.js';

/**
 * 盤面の選択の状態。選択なしは null。
 * @typedef {null
 *   | { kind: 'deck', index: number }
 *   | { kind: 'hand', index: number }
 *   | { kind: 'run', column: number, from: number }} BoardSelection
 * 'run' の from は束の一番下の位置（束は常に全体が選ばれる。描画の枠用）。
 */

/**
 * タップを処理した結果。
 * @typedef {Object} TapStep
 * @property {BoardSelection} selection タップ後の選択の状態
 * @property {import('../rules/planningResults.js').PlanningResult|null} result 操作を呼んだときの結果（呼ばなかった・操作が null を返したときは null）
 */

/**
 * 行動が残っているときのタップを処理する（山札・控え・列・放つボタンの当たりだけを扱う）。ルール層の操作を呼ぶことがある。
 * @param {import('../rules/Game.js').Game} game ゲーム
 * @param {BoardSelection} selection 今の選択
 * @param {import('../view/layout.js').Hit|null} hit 当たったもの（何もなければ null）
 * @returns {TapStep} タップ後の選択と、操作の結果
 */
export function applyTap(game, selection, hit) {
  if (hit === null) return { selection: null, result: null };
  if (hit.kind === 'deck') return tapDeck(game, selection, hit.index);
  if (hit.kind === 'hand') return tapHand(game, selection, hit.index);
  if (hit.kind === 'column') return tapColumn(game, selection, hit.index, hit.cardIndex ?? null);
  if (hit.kind === 'release') return tapRelease(game, selection, hit.index);
  return { selection: null, result: null };
}

/**
 * 山札のタップ（同じ山札なら捨てる、別の山札なら選択を替える）。
 * @param {import('../rules/Game.js').Game} game ゲーム
 * @param {BoardSelection} selection 今の選択
 * @param {number} index 山札の番号
 * @returns {TapStep} タップ後の選択と、操作の結果
 */
function tapDeck(game, selection, index) {
  if (selection !== null && selection.kind === 'deck' && selection.index === index) {
    const result = game.canDiscard(index) ? game.discardTop(index) : null;
    return { selection: null, result };
  }
  if (game.canSelectDeck(index)) return { selection: { kind: 'deck', index }, result: null };
  return { selection: null, result: null };
}

/**
 * 控えの枠のタップ（山札の選択中に空き枠なら入れる、カード入りなら控えの選択）。
 * @param {import('../rules/Game.js').Game} game ゲーム
 * @param {BoardSelection} selection 今の選択
 * @param {number} slot 控えの枠の番号
 * @returns {TapStep} タップ後の選択と、操作の結果
 */
function tapHand(game, selection, slot) {
  if (selection !== null && selection.kind === 'deck' && game.canHold(selection.index, slot)) {
    return { selection: null, result: game.hold(selection.index, slot) };
  }
  if (selection !== null && selection.kind === 'hand' && selection.index === slot) {
    return { selection: null, result: null };
  }
  if (game.canSelectHandSlot(slot)) return { selection: { kind: 'hand', index: slot }, result: null };
  return { selection: null, result: null };
}

/**
 * 列のタップ（山札・控えの選択中は置く、束の選択中は移す、選択なしならカードから束を選ぶ）。
 * @param {import('../rules/Game.js').Game} game ゲーム
 * @param {BoardSelection} selection 今の選択
 * @param {number} column 列の番号
 * @param {number|null} cardIndex タップしたカードの列の中の番号（カードに当たらなければ null）
 * @returns {TapStep} タップ後の選択と、操作の結果
 */
function tapColumn(game, selection, column, cardIndex) {
  if (selection === null) {
    if (cardIndex !== null && game.canSelectRun(column, cardIndex)) {
      return { selection: { kind: 'run', column, from: game.runStart(column) }, result: null };
    }
    return { selection: null, result: null };
  }
  if (selection.kind === 'deck') {
    const result = game.placeableColumns(selection.index).includes(column)
      ? game.place(selection.index, column)
      : null;
    return { selection: null, result };
  }
  if (selection.kind === 'hand') {
    const result = game.handPlaceableColumns(selection.index).includes(column)
      ? game.placeFromHand(selection.index, column)
      : null;
    return { selection: null, result };
  }
  if (selection.kind === 'run') {
    if (column === selection.column) return { selection: null, result: null };
    const result = game.runTargetColumns(selection.column).includes(column)
      ? game.moveRun(selection.column, column)
      : null;
    return { selection: null, result };
  }
  return { selection: null, result: null };
}

/**
 * 「放つ」ボタンのタップ（放てれば放って選択を外す。放てなければ選択はそのまま）。
 * @param {import('../rules/Game.js').Game} game ゲーム
 * @param {BoardSelection} selection 今の選択
 * @param {number} column 列の番号
 * @returns {TapStep} タップ後の選択と、操作の結果
 */
function tapRelease(game, selection, column) {
  if (game.canRelease(column)) return { selection: null, result: game.release(column) };
  return { selection, result: null };
}

/**
 * 持ち上げて見せる山札の番号を求める（選んでいる山札と、マウスを乗せている山札のうち、ルール層が見せる札を返すもの。見せる札を決めるのはルール層の `game.peekCards` で、ここは読むだけ）。
 * @param {import('../rules/Game.js').Game} game ゲーム
 * @param {BoardSelection} selection 今の選択
 * @param {number|null} hoverDeck マウスを乗せている山札の番号（シーンが持つ。なければ null）
 * @returns {number[]} 持ち上げて見せる山札の番号（重複なし）
 */
export function peekDecksFor(game, selection, hoverDeck) {
  const selected = selection !== null && selection.kind === 'deck' ? selection.index : null;
  const decks = [];
  for (const d of [selected, hoverDeck]) {
    if (d === null || decks.includes(d)) continue;
    if (game.peekCards(d).length > 0) decks.push(d);
  }
  return decks;
}

/**
 * 選択とルール層の問い合わせから、盤面の描画用の値を作る（状態は変えない）。
 * 英雄の説明の窓の値（`heroTip`）は `heroTipFor` で作る。
 * 持ち上げて見せる札（`peekCards`）は `peekDecksFor` の山札だけ、ロックされた控えの枠（`lockedHandSlots`）はルール層の答えをそのまま渡す。
 * @param {import('../rules/Game.js').Game} game ゲーム
 * @param {BoardSelection} selection 今の選択
 * @param {number|null} [hoverDeck] マウスを乗せている山札の番号（シーンが持つ。省略・なければ null）
 * @returns {import('../view/boardView.js').BoardUi} 描画用の値
 */
export function boardUiFor(game, selection, hoverDeck = null) {
  const peekDecks = peekDecksFor(game, selection, hoverDeck);
  const deck = selection !== null && selection.kind === 'deck' ? selection.index : null;
  const hand = selection !== null && selection.kind === 'hand' ? selection.index : null;
  const run = selection !== null && selection.kind === 'run' ? selection : null;
  let placeableColumns = [];
  if (deck !== null) placeableColumns = game.placeableColumns(deck);
  else if (hand !== null) placeableColumns = game.handPlaceableColumns(hand);
  else if (run !== null) placeableColumns = game.runTargetColumns(run.column);
  const holdSlots = [];
  if (deck !== null) {
    game.hand.forEach((_, s) => {
      if (game.canHold(deck, s)) holdSlots.push(s);
    });
  }
  return {
    selectedDeck: deck,
    discardMode: deck !== null && game.canDiscard(deck),
    placeableColumns,
    holdSlots,
    selectedHandSlot: hand,
    selectedRun: run !== null ? { column: run.column, from: run.from } : null,
    releasable: game.columns.map((_, c) => game.canRelease(c)),
    heroTip: heroTipFor(game, selection),
    peekCards: game.decks.map((_, d) => (peekDecks.includes(d) ? game.peekCards(d) : [])),
    lockedHandSlots: game.lockedHandSlots(),
  };
}

/**
 * 英雄の説明の窓の値を作る（窓を出すかの判定と窓に出す値を作るのはここだけ）。窓の状態は持たず、選択の状態とルール層の問い合わせから毎回求める。
 * 出すのは、山札を選んでいて、その山札を選べて（段取りの間・行動が残る）、一番上の札がジョーカーのときだけ。控え・列の選択では出さない。
 * レベルはその回のジョーカーのレベル（`game.hero`。英雄の記録ではない）。英雄の識別子で分岐しない。
 * @param {import('../rules/Game.js').Game} game ゲーム
 * @param {BoardSelection} selection 今の選択
 * @returns {import('../view/heroTipView.js').HeroTip|null} 窓の値（出さないときは null）
 */
function heroTipFor(game, selection) {
  if (selection === null || selection.kind !== 'deck') return null;
  if (!game.canSelectDeck(selection.index)) return null;
  const top = game.visibleCards(selection.index)[0];
  if (top === undefined || !isJoker(top)) return null;
  const spec = game.config.heroes[game.hero.id];
  return {
    title: heroNameLevelText(spec.name, game.hero.level, spec.maxLevel),
    lines: heroGuideLines(game.hero.id),
  };
}
