/** 責務: 人に見える物だけを持つゲームの写し（見えない札・本物の乱数・種・画面に出ない敵の予定を持たない）を作ることと、その写しを写すこと。 */

import { Game } from '../../js/rules/Game.js';
import { createBehaviorState } from '../../js/rules/enemyBehaviors.js';
import { enemySpecOf } from '../../js/rules/enemyTypes.js';

/**
 * 人に見える物だけを持つゲームの写し。`Game` の問い合わせと操作がそのまま使える。
 * `known[d]` は山札 `d` の、上から中身が分かっている札の残りの枚数。
 * @typedef {import('../../js/rules/Game.js').Game & { known: number[] }} PlayView
 */

/** 写しの乱数の列で、1回ごとに足す値（黄金比の小数部） */
const RANDOM_STEP = (Math.sqrt(5) - 1) / 2;

/** 写しの乱数の列の初めの値 */
const RANDOM_START = 0.5;

/**
 * 取った強化だけにした設定の控え（キーは強化の状態。取るたびに状態は新しいオブジェクトになる）。
 * @type {WeakMap<object, { base: object, reduced: object }>}
 */
const reducedConfigs = new WeakMap();

/**
 * 写しごとの決まった数列を作る。0.5 から始め、黄金比の小数部ずつ足して 1 で割った余りを返す。
 * 本物の乱数にも運にも頼らず、精鋭の数は確率どおりの割合に近くなる。写しを作る・写すたびに初めからになるので、
 * 同じ中身の写しは、そこまでの手の順によらず同じ答えを返す。
 * @returns {() => number} `[0, 1)` の値を返す関数
 */
function fixedSequence() {
  let next = RANDOM_START;
  return () => {
    const value = next;
    next = (next + RANDOM_STEP) % 1;
    return value;
  };
}

/**
 * 浅く写し、その場で書き換わる入れ物だけを新しくする（`structuredClone`・`Object.assign(Object.create(…))` は遅いので使わない）。
 * 新しくする入れ物: `decks` と各 `cards`・`discard`・`columns` の各列・`hand`・`gauges`・`waitingJokers`・`enemy`・`castle`・`known`。
 * ほかの項目と札・敵の中の入れ子は、ルール層が入れ直すだけで書き換えないので共有する。
 * ルール層の `Game` の操作に、その場で書き換わる入れ物が増えたら、ここに足す。
 * @param {import('../../js/rules/Game.js').Game|PlayView} source 元（書き換えない）
 * @returns {PlayView} 新しい写し（`decks`・`discard`・`known` は呼ぶ側が渡す元の中身の写し）
 */
function shallowCopy(source) {
  const copy = /** @type {any} */ ({ __proto__: Game.prototype, ...source });
  copy.decks = source.decks.map((deck) => ({ suit: deck.suit, cards: deck.cards.slice() }));
  copy.discard = source.discard.slice();
  copy.columns = source.columns.map((column) => column.slice());
  copy.hand = source.hand.slice();
  copy.gauges = { ...source.gauges };
  copy.waitingJokers = source.waitingJokers.slice();
  copy.enemy = { ...source.enemy };
  copy.castle = { ...source.castle };
  copy.random = fixedSequence();
  return copy;
}

/**
 * 設定の `upgrades` を、取った強化だけにした設定を返す（順は元の一覧のまま）。
 * 取っていない強化は合計が 0 なので答えは同じで、ルール層が強化の一覧を毎回たどる時間が減る。
 * @param {import('../../js/rules/Game.js').Game} game ゲーム（書き換えない）
 * @returns {object} 設定
 */
function takenConfigOf(game) {
  const cached = reducedConfigs.get(game.upgrades);
  if (cached && cached.base === game.config) return cached.reduced;
  const upgrades = Object.fromEntries(Object.entries(game.config.upgrades).filter(([id]) => Object.hasOwn(game.upgrades, id)));
  const reduced = { ...game.config, upgrades };
  reducedConfigs.set(game.upgrades, { base: game.config, reduced });
  return reduced;
}

/**
 * 敵の状態と予告から、段取りの間に画面に出ない物を除いた新しい敵を返す。
 * `resolveEnemyBattle` が読む物もあるので、遊び手が読まないだけでは足りず、写しに入れない。
 *
 * | 外す項目 | 写しでの形 | 理由 |
 * | --- | --- | --- |
 * | `intent.beguile`（魅了（小）で奪う人数） | 項目ごと取り除いた新しい予告 | 抽選はターンの始めに済むが、画面は攻防の演出の「魅了！」まで見せない。攻防の計算が読むので、残すと見込みに出る |
 * | `behaviorState`（次の溜め・歌などまでの数え、抽選済みの量） | 行動の決まりの初めの値 | 先の行動が分かる。攻防の計算の答えには使われない。画面に出る数え下ろし（`attackCountdown()`）は遊び手が使わない。初めの値からでは正しくないので、写しで `attackCountdown()` を呼ばない |
 * | `siege.untilNext`（次の攻城兵器までのターン） | `null`（`siege` が `null` ならそのまま） | 抽選済みの先の出来事。今出ている兵器 `engine` は画面に出るので残す |
 *
 * 予告か敵の状態に項目が増えたら、画面に出るかを見て、出ない物をこの表と下の処理に足す。
 * @param {import('../../js/rules/Game.js').Game} game ゲーム（書き換えない）
 * @returns {object} 新しい敵の状態
 */
function visibleEnemyOf(game) {
  const enemy = { ...game.enemy };
  if (enemy.intent && Object.hasOwn(enemy.intent, 'beguile')) {
    const intent = { ...enemy.intent };
    delete intent.beguile;
    enemy.intent = intent;
  }
  enemy.behaviorState = createBehaviorState(enemySpecOf(game.config, enemy.typeId).behavior);
  if (enemy.siege) enemy.siege = { ...enemy.siege, untilNext: null };
  return enemy;
}

/**
 * ゲームの、人に見える物だけを持つ写しを作る。遊び手は本物の `Game` でなくこれを受け取る。
 *
 * 写しに入れない物と理由:
 * - 見えていない札の中身と順: 人には分からない。山札ごとに、見えている札（`visibleCards`）と英雄が見せる札（`peekCards`）だけを順に入れ、
 *   その下に中身の分からない印の札 `{ id: 負の数, suit, rank: null }` を1枚置く。印の札があるので写しの山札は空にならず、補充も戻る抽選も起きない。
 *   印の札は置ける札ではないので、`known[d]` が 0 の山札は手の並びに出さない。
 * - 捨て札の中身: 空にする（写しでは補充が起きないので使わない）。
 * - `rng`・`seed`: `null`（先の抽選と敵の並びが分かる）。`random` は写しごとの決まった数列。
 * - 画面に出ない敵の予定: `visibleEnemyOf` の表。
 * @param {import('../../js/rules/Game.js').Game} game 本物のゲーム（書き換えない）
 * @returns {PlayView} 写し
 */
export function viewOf(game) {
  const known = [];
  const decks = game.decks.map((deck, d) => {
    const seen = [...game.visibleCards(d), ...game.peekCards(d)];
    known.push(seen.length);
    return { suit: deck.suit, cards: [...seen, { id: -(d + 1), suit: deck.suit, rank: null }] };
  });
  const view = shallowCopy(game);
  view.decks = decks;
  view.discard = [];
  view.known = known;
  view.rng = null;
  view.seed = null;
  view.config = takenConfigOf(game);
  view.enemy = visibleEnemyOf(game);
  return view;
}

/**
 * 写しの写しを作る。元の写しは、この写しへの操作で変わらない。乱数の列は初めからになる。
 * @param {PlayView} view 写し（書き換えない）
 * @returns {PlayView} 新しい写し
 */
export function copyView(view) {
  const copy = shallowCopy(view);
  copy.known = view.known.slice();
  return copy;
}
