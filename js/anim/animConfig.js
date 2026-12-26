/**
 * 演出の時間の設定（カードの移動・めくれ・めくれの待ち・長い列の詰め直し・放つときの玉（玉に変わる・
 * 上る・合体・式・飛ぶ・弾ける・束に効く英雄の光）・4スートそろいの文字と玉・金貨の数字が増える時間・金貨が弓兵・罠に換わる時間と「+N」の印・「混乱！」の文字の時間と出始めの倍率・山札の持ち上がり・札の合計が変わった合図・待っている札の移動と揺れ）を1か所に凍結して持つ。演出の時間の数値は、ほかのファイルに書かない。
 */

/**
 * 演出の時間の設定。時間の単位はミリ秒（`markCallPopScale` は倍率、`enlistMarkRise` は px）。
 * @typedef {Object} AnimTiming
 * @property {number} cardMoveMs カード1枚が動く時間（ms）。試遊で決め直す。
 * @property {number} deckFlipMs 山札のめくれの時間（ms）。試遊で決め直す。
 * @property {number} deckFlipDelayMs 山札からカードが抜けてから、下のカードがめくれ始めるまでの待ち（ms。抜けたカードが半分ほど離れた頃が目安）。試遊で決め直す。
 * @property {number} columnSettleMs 長い列の詰め直しで、もとからあったカードが新しい位置へ動く時間（ms）。試遊で決め直す。
 * @property {number} orbStartDelayMs 放ってから1枚目の札が玉に変わるまでの間（ms）。試遊で決め直す。
 * @property {number} orbConvertStaggerMs 札が下から順に玉に変わるずらしの間隔の上限（ms）。試遊で決め直す。
 * @property {number} orbConvertMaxMs 玉に変わるずらしの広がり全体の上限（ms）。試遊で決め直す。
 * @property {number} orbRiseMs 玉が合体する位置まで上る時間（ms）。試遊で決め直す。
 * @property {number} orbMergeMs 集まった玉が大きい玉に育つ時間（ms）。試遊で決め直す。
 * @property {number} orbFormulaMs 合体した後、式を出したまま待つ時間（ms）。試遊で決め直す。
 * @property {number} orbFlyMs 大きい玉が飛ぶ先まで飛ぶ時間（ms）。試遊で決め直す。
 * @property {number} orbBurstMs 着いた玉が広がって消える時間（ms）。試遊で決め直す。
 * @property {number} orbBoostMs 束に効く英雄の玉から区切りの玉へ、光（小さい玉）が飛ぶ時間（ms）。試遊で決め直す。
 * @property {number} orbBoostBurstMs 区切りの玉に着いた光が広がって消える時間（ms）。札が玉に変わるずれ（`orbConvertMaxMs`）+ `orbBoostMs` + この時間が `orbFormulaMs` 以内なら、光は式を出している間に消える。試遊で決め直す。
 * @property {number} coinCountMs 金貨の玉が着いてから数字が増え終わるまでの時間（ms。0 なら着いた瞬間）。試遊で決め直す。
 * @property {number} enlistMs 控えに置いた・ターンの頭などで、玉を待たずに金貨が弓兵・罠に換わる時間（ms。いくつでも同じ）。試遊で決め直す。
 * @property {number} enlistMarkMs 弓兵・罠が増えた「+N」の印が、浮いて消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} enlistMarkRise 弓兵・罠の「+N」の印が浮き上がる高さ（px。時間ではなく高さ）。試遊で決め直す。
 * @property {number} allSuitsAppearMs 4スートそろいの文字と玉が現れる（倍率・直径が 0 から育つ）時間（ms）。試遊で決め直す。
 * @property {number} allSuitsHoldMs 4スートそろいの玉が現れてから、1つ目が飛び始めるまでの待ち（ms）。試遊で決め直す。
 * @property {number} allSuitsFlyStaggerMs 4スートそろいの玉が飛び始めるずらしの間隔（ms）。試遊で決め直す。
 * @property {number} allSuitsLabelMs 4スートそろいの文字を出している全体の時間（ms）。試遊で決め直す。
 * @property {number} allSuitsFadeMs 4スートそろいの文字が消える（濃さ 1→0）時間（ms。出している時間の終わりの部分）。試遊で決め直す。
 * @property {number} markCallMs 「混乱！」の文字を出している全体の時間（ms）。試遊で決め直す。
 * @property {number} markCallPopMs 「混乱！」の文字が出始めの倍率から 1 へ縮む時間（ms）。試遊で決め直す。
 * @property {number} markCallFadeMs 「混乱！」の文字が消える（濃さ 1→0）時間（ms。出している時間の終わりの部分）。試遊で決め直す。
 * @property {number} deckPeekMs 予言者の常駐で山札の2枚目以降が持ち上がる時間（ms。戻るときは動きなし）。試遊で決め直す。
 * @property {number} totalFlashDelayMs 操作してから、合計が変わった札の右上の数字が光り始めるまでの待ち（ms。置いた札が着く頃）。試遊で決め直す。
 * @property {number} totalFlashMs 合計が変わった札の右上の数字が光っている時間（ms。光りの強さが 1 から 0 へ下がる）。試遊で決め直す。
 * @property {number} markCallPopScale 「混乱！」の文字の出始めの倍率（時間ではなく倍率）。試遊で決め直す。
 * @property {number} waitingCardMoveMs 放った英雄の札が、列から画面の中央へ動く時間（ms）。試遊で決め直す。
 * @property {number} waitingCardShiftMs 中央の札が、枚数が変わって新しい位置へ寄る時間（ms）。試遊で決め直す。
 * @property {number} waitingCardLeaveMs 攻防の後に、中央の札が行き先（捨て札・控え）へ動く時間（ms）。試遊で決め直す。
 * @property {number} waitingCardSwayMs 中央の札の上下の揺れの周期（ms。演出の速さの設定に左右されない）。試遊で決め直す。
 */

/**
 * 演出の時間の設定（凍結）。値は試遊で決め直す。
 * @type {Readonly<AnimTiming>}
 */
export const ANIM_TIMING = Object.freeze({
  cardMoveMs: 250,
  deckFlipMs: 200,
  deckFlipDelayMs: 120,
  columnSettleMs: 200,
  orbStartDelayMs: 120,
  orbConvertStaggerMs: 40,
  orbConvertMaxMs: 280,
  orbRiseMs: 300,
  orbMergeMs: 200,
  orbFormulaMs: 600,
  orbFlyMs: 500,
  orbBurstMs: 200,
  orbBoostMs: 180,
  orbBoostBurstMs: 120,
  coinCountMs: 300,
  enlistMs: 500,
  enlistMarkMs: 900,
  enlistMarkRise: 18,
  allSuitsAppearMs: 150,
  allSuitsHoldMs: 300,
  allSuitsFlyStaggerMs: 80,
  allSuitsLabelMs: 900,
  allSuitsFadeMs: 200,
  markCallMs: 900,
  markCallPopMs: 150,
  markCallFadeMs: 250,
  deckPeekMs: 160,
  totalFlashDelayMs: 250,
  totalFlashMs: 400,
  markCallPopScale: 1.4,
  waitingCardMoveMs: 300,
  waitingCardShiftMs: 180,
  waitingCardLeaveMs: 300,
  waitingCardSwayMs: 1800,
});
