/**
 * 責務: 段取りの操作（置く・捨てる・放つ・総攻撃・控えに入れる・控えから置く・束を移す・ひとりでに放つ・魅了）の結果の型定義だけを持つ。
 * 実行時の処理は持たない。
 */

/**
 * 「置く」操作の結果。
 * @typedef {Object} PlaceResult
 * @property {'place'} type 操作の種類
 * @property {number} deckIndex 取った山札の番号
 * @property {number} columnIndex 置いた列の番号
 * @property {import('./card.js').Card} card 置いたカード
 * @property {number} actionsLeft 操作後の残り行動回数
 * @property {import('./piles.js').Refill[]} refills 操作後に起きた補充
 * @property {true} [burned] 火の列に置いて札が燃えたときだけ持つ（札は列に入らず捨て札へ移った）
 */

/**
 * 「捨てる」操作の結果。
 * @typedef {Object} DiscardResult
 * @property {'discard'} type 操作の種類
 * @property {number} deckIndex 捨てた山札の番号
 * @property {import('./card.js').Card} card 捨てたカード
 * @property {number} actionsLeft 操作後の残り行動回数
 * @property {import('./piles.js').Refill[]} refills 操作後に起きた補充
 */

/**
 * 「放つ」操作の結果。
 * @typedef {Object} ReleaseResult
 * @property {'release'} type 操作の種類
 * @property {number} columnIndex 放った列の番号
 * @property {import('./card.js').Card[]} cards 放ったカード（列の下から順）
 * @property {import('./release.js').ReleaseSegment[]} segments 区切りごとの計算結果（付け替えの効き目で付け替えた区切りは `gauge` が付け替え先・`amount` が上乗せ後の量・`reshaped` を持つ。`heroBonus` は束の札ごとの兵を増やす英雄の足し分の合計で、`sum` に含む。効き目がなければ 0。元のゲージを選ぶ付け替えで替えた区切りは `turned` を持つ。兵になった本人の金貨は、並びの後ろの区切り（`suit` が `null`・札なし・`turned`・`mintCard`）になる。つないだ札の分の区切りも `mintCard` を持つ。数字の札のある区切りにつないだ分は並びの最後の札なしの区切り（`suit`・`count` はもとの区切りと同じ）、つないだ札だけの区切りはその区切り自身。控えの英雄が金貨を兵に分けた区切りは、`amount` が先の兵の量になって `split`（分ける前の量 `total` と、もう片方の区切りの番号 `pair`）を持ち、もう片方の兵・兵に分けた本人の金貨・追加の兵は、並びの後ろの札なしの区切りになる）
 * @property {Object<string, number>} gains ゲージごとの加算量（付け替えの後の量。4スートそろいの加算を含む。人数だけで、精鋭の上振れは含まない）。石像・残り火で消える兵を引く前の放った量（`segments`・`allSuits`・`elites` と同じ基準）。英雄（`heroes`）と金貨のままの本人の金貨は含まない（金貨のままの分は、`mintSegment` のない `effects` の `mint` から数える）。付け替えで兵になった本人の金貨とつないだ札の量は、区切りとして含む。控えの英雄が兵に分けた金貨は兵のゲージに入り、追加の兵も含む。実際にゲージへ足した人数（英雄を除く）は `gains` から、`vanished.gauges` のうち英雄を除いた分（消えた英雄の数を引いた値）を引いた値で、英雄の強さは `heroes` から数える。控えの英雄で行き先が変わった分は `gains` に反映しないので、`segments`・`allSuits.parts` の `converted` から数える（`converted` のある玉の兵は、元のゲージに足さず `converted.gauge` に `converted.amount` 人を足し、その玉の精鋭は足さない）
 * @property {import('./release.js').AllSuitsBonus|null} allSuits 4スートそろいの加算（そろわない・量 0 なら `null`。金貨を兵に分けた part は、自分の量 `amount` と `split` を持つ。ほかの part の量は `allSuits.amount`）
 * @property {import('./elites.js').EliteDraw} elites 精鋭の抽選の結果（区切り・4スートそろいごとの精鋭の数、1体のポイント、ゲージごとの増えた数・上振れ。ゲージには `gains` に加えて上振れが足される）
 * @property {import('./enemyStone.js').VanishedTroops|null} vanished 石像がある間に消えた、または残り火で燃えた放った兵の量（`segments`・`allSuits` と同じ並び。`people` は精鋭を含む人数。`gauges` は英雄を含む人数、`heroes` は放った英雄と同じ並びの消えたかの真偽）。消えなければ（石像も残り火もない・消える数が 0）`null`
 * @property {Object<string, number>|null} embersLeft 残り火で兵が燃えたときの、燃えた後の持ち場ごとの火の数（`enemyEmbers.js` の `embersLeftOf`）。火を持たない敵・兵が燃えていなければ `null`
 * @property {Array<import('./heroes.js').HeroRelease & { vanished: boolean }>} heroes 放った英雄（英雄の枠ごとに1体。同じ枠の札が何枚あっても1回分。放った札の順。強さ・ゲージ・札の位置・石像や残り火で消えたか。英雄が出なければ空）
 * @property {import('./heroes.js').BoostedEffectRelease[]} effects 兵を出さない英雄の効き目の玉（兵を出さない効き目の英雄の枠ごとに1つ。同じ枠の札が何枚あっても1回分。放った札の順。`toBundle` が真の玉は飛ばず束に効き、効いた区切りの番号 `boostedSegments` と上がった後の精鋭の確率 `elitePercent` を持つ（`releaseEffectsOf` の値）。ほかの玉は `gauge` へ飛ぶ（`null` は城）。本人の金貨を生む玉は、ゲージ `gauge` へ足した量 `mint`（数。`gains` に含まない）を持つ。本人の金貨が兵になった玉は、`gauge` が付け替え先で、その区切りの番号 `mintSegment` も持ち、`mint` の量は `segments[mintSegment]` として `gains` に含む。つないだ札の量の玉も `mint`・`mintSegment` を持ち、`gauge`・`mint` はその区切りのゲージと量（`gains` に含む）。控えの英雄が兵に分けた本人の金貨の玉は、`mint` が分ける前の量。追加の兵の玉は、札を持たず（`cardIndex: null`）、追加の兵の数 `recruits` と `mintSegment` を持ち、並びの最後。控えの英雄が金貨の入った束に足す金貨の玉は、札を持たず（`cardIndex: null`）、足した量 `mint` を持ち（`mintSegment` はなく `gains` に含まない）、並びの最後）。魅了・効き目がなければ空
 * @property {import('./heroes.js').ReleasePart[]} sequence 放った札の順の区切り（`segments`）・英雄（`heroes`）・効き目（`effects`）の玉の並び。放つ演出の玉の順
 * @property {{ cardIndex: number, hero: import('./heroes.js').JokerHero|null }[]} waiting 攻防の後まで待たせた英雄の札（束の下から順。放った札の並びの位置 `cardIndex` と、放った時の札の英雄の値 `hero`。待つ札は捨て札に入らない。魅了では空）
 * @property {number} actionsLeft 操作後の残り行動回数
 * @property {import('./piles.js').Refill[]} refills 操作後に起きた補充
 * @property {import('./coinExchange.js').GoodsCounts} enlisted この放つで金貨を換えて増えた数（換わる先ごと。魅了・換えなければ全部 0）
 * @property {import('./enemyCharm.js').CharmTroops} [charmed] 魅了で放った結果だけが持つ、敵についた兵（ゲージごとの人数＋精鋭の上振れ。`charmedTroopsOf` の値）。この放つはゲージ・精鋭に足さず、最長の束・結果の記録にも入れない。ふつうの放つは持たない
 */

/**
 * 「総攻撃」操作の結果（放てる列を左から順に全部放つ。行動は合わせて1だけ減る）。
 * @typedef {Object} ReleaseAllResult
 * @property {'releaseAll'} type 操作の種類
 * @property {ReleaseResult[]} releases 列ごとの放った結果（左の列から順。1件以上。山札の補充は各結果の `refills` にあり、まとめ直さない）
 * @property {number} actionsLeft 操作後の残り行動回数（各結果の `actionsLeft` も同じ値）
 */

/**
 * 「控えに入れる」操作の結果。
 * @typedef {Object} HoldResult
 * @property {'hold'} type 操作の種類
 * @property {number} deckIndex 取った山札の番号
 * @property {number} slotIndex 入れた控えの枠の番号
 * @property {import('./card.js').Card} card 控えに入れたカード
 * @property {import('./coinExchange.js').GoodsCounts} enlisted 金貨を換えて増えた数（換わる先ごと。換えなければ全部 0）
 * @property {number} actionsLeft 操作後の残り行動回数
 * @property {import('./piles.js').Refill[]} refills 操作後に起きた補充
 */

/**
 * 「控えから置く」操作の結果。
 * @typedef {Object} HandPlaceResult
 * @property {'placeFromHand'} type 操作の種類
 * @property {number} slotIndex 取った控えの枠の番号
 * @property {number} columnIndex 置いた列の番号
 * @property {import('./card.js').Card} card 置いたカード
 * @property {number} actionsLeft 操作後の残り行動回数
 * @property {import('./coinExchange.js').GoodsCounts} enlisted 控えから出した後、金貨を換えて増えた数（換わる先ごと。換えなければ全部 0）
 * @property {true} [burned] 火の列に置いて札が燃えたときだけ持つ（札は列に入らず捨て札へ移った）
 * @property {import('./piles.js').Refill[]} [refills] 操作後に起きた補充（札が燃えたときだけ持つ）
 */

/**
 * 「束を移す」操作の結果。
 * @typedef {Object} MoveResult
 * @property {'move'} type 操作の種類
 * @property {number} fromColumn 移し元の列の番号
 * @property {number} fromIndex 移し元の列で、束の一番下だった位置
 * @property {number} toColumn 移し先の列の番号
 * @property {import('./card.js').Card[]} cards 移したカード（下から順）
 * @property {number} actionsLeft 操作後の残り行動回数
 * @property {true} [burned] 移し先が火の列で束が燃えたときだけ持つ（全部の札が移し先に入らず捨て札へ移った）
 * @property {import('./piles.js').Refill[]} [refills] 操作後に起きた補充（札が燃えたときだけ持つ）
 */

/**
 * 「ひとりでに放つ」操作の結果（行動を使い切った後、攻防の前に、印の列の束が行動を使わずに放たれる）。
 * @typedef {Object} MarkReleaseResult
 * @property {'markRelease'} type 操作の種類
 * @property {string} kind 印の種類（`columnMarks.js` の MARK_KINDS のキー）
 * @property {number} columnIndex 印の列の番号
 * @property {ReleaseResult|null} release 放った結果（自分で放つのと同じ形。行動の数は変わらない）。列が空で空振りか、防いだ（`guarded`）なら null
 * @property {boolean} guarded 状態異常防御で防いだか（真なら放たず、束は列に残る。列が空の空振りは偽）
 */

/**
 * 「魅了」の結果（次のターンの始めに、前の予告の ♫ の列の束が行動を使わずに放たれ、放った兵が敵につく）。
 * @typedef {Object} CharmResult
 * @property {string} kind 印の種類（`columnMarks.js` の MARK_KINDS のキー）
 * @property {number} columnIndex 放った（放つはずだった）列の番号
 * @property {ReleaseResult|null} release 放った結果（`charmed` を持つ。行動の数は変わらない）。列が空で空振りか、防いだ（`guarded`）なら null
 * @property {boolean} guarded 状態異常防御で防いだか（真なら放たず、束は列に残る。列が空の空振りは偽）
 */

/**
 * 段取りの操作の結果の和（「ひとりでに放つ」はタップの操作ではないので入れない）。操作は状態を変えるとともに「何が起きたか」を返し、演出はこの結果を見て動く。
 * @typedef {PlaceResult|DiscardResult|ReleaseResult|ReleaseAllResult|HoldResult|HandPlaceResult|MoveResult} PlanningResult
 */

export {};
