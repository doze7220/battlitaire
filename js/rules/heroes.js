/**
 * 英雄の種類の表（`RULES.heroes`）を引くこと・型（発動の時点）の表 `HERO_TYPES` と効き目の表 `HERO_EFFECTS`・選んでいる英雄の状態・放った札から出る英雄と効き目（守り・付け替え・先制・返し・束だけを強くする2つ・本人が足す金貨・つないだ札の量。常駐の型が放ったときに出る兵も）と束に効いた区切り・敵の守りを抜ける兵と先頭で受け止める兵の判定・守りの修理の量・盾が受けた量から返す量・放つ計算でジョーカーをつなぐスート・ジョーカーの札に出す英雄の値を求める。
 * 常駐の型の判定と常駐の量（ターンの頭に足す量・城の弓兵・城の結界・城を直す量・山札の見える枚数・放った兵の行き先の変え方・束の金貨を兵に分ける値（分ける計算は `releaseMuster.js`）・金貨を換える英雄が足す金貨）・放ったジョーカーが控えに戻る確率・放った札の順の区切りと英雄・効き目の並び・陣地の英雄の精鋭への足し方とポイントの引き方・形の確かめも持つ（純粋関数。ルール層。乱数は呼ばない）。
 * 英雄の識別子で分岐しない（種類は表を引く）。同じ枠のジョーカーが何枚あっても効果は1回分（`heroCardIndexOf`）。枠ごとの効き目の合わせ方（付け替えが重なったら英雄ごとの束の一番上の札 `heroTopIndexOf` で上下を比べる）もここ。強さと姿は `heroForms.js` に聞く。import は `./card.js` と `./heroForms.js` だけ。
 */

import { isJoker, heroSlotOf } from './card.js';
import { heroPowerOf, heroFormOf, isPowerMaxed, heroAfterRelease, heroFormIdsOf, isChangingShape } from './heroForms.js';

/**
 * 枠の英雄の状態（`Game.heroes` の1つの枠。選んでいる英雄の状態）。
 * @typedef {Object} HeroState
 * @property {string} id 英雄の識別子（`RULES.heroes` のキー）。
 * @property {number} level レベル（1 以上）。
 * @property {number} appearances このプレイで出た回数（0 以上。強さが伸びた回数）。姿の表を持つ英雄は、強さが最大に届いた後の1回で止まる（数え方は `heroForms.js` の `heroAfterRelease`）。選んでいる英雄の分はここだけが持つ（選ばれていない英雄の分は `heroRoster.js` の `HeroRoster.appearances`）。
 * @property {boolean} changing 変わる前か（次の姿の強さに届いたが、まだ攻防が終わっていない間だけ真）。姿の表を持たない英雄はいつも偽。
 */

/**
 * 陣地に出た英雄1体。
 * @typedef {Object} HeroTroop
 * @property {string} heroId 英雄の識別子。
 * @property {string} gauge 出るユニットのゲージの識別子（兵が加わるゲージ）。
 * @property {number} power 強さ（兵のポイント。1 以上）。
 * @property {string} formId 出たときの姿の識別子（`heroForms.js` の `heroFormOf`。姿の表を持たない英雄は `heroId` と同じ値）。
 */

/**
 * 放った結果の英雄1体。
 * @typedef {HeroTroop & { cardIndex: number }} HeroRelease
 * `cardIndex` は放った札の並びの中の、ジョーカーの札の位置。
 */

/**
 * 放った札の順の区切り・英雄・兵を出さない効き目の玉の並びの1つ。
 * @typedef {Object} ReleasePart
 * @property {'segment'|'hero'|'effect'} type 区切りか英雄か、兵を出さない効き目の玉か。
 * @property {number} index `segments`・`troops`・`effects` の番号。
 * @property {string|null} gauge 飛ぶ先のゲージの識別子（`null` は城。`'effect'` だけ。束に効く効き目（`toBundle` が真の玉）は `null` でも城へ飛ばない）。
 */

/**
 * 城に掛かる守り（そのターンの敵の攻撃を全て防ぎ、防いだ量の一部で城を修理する）。
 * @typedef {Object} HeroGuard
 * @property {string} heroId 英雄の識別子。
 * @property {number} repairPercent 防いだ量のうち城の修理に回す百分率。
 */

/**
 * そのターンの攻防を先制にする印（自軍の剣が敵の攻撃より先に当たる）。
 * @typedef {Object} HeroFirstStrike
 * @property {string} heroId 英雄の識別子。
 */

/**
 * そのターンの攻防の返し（盾の兵が受けた量の割合を敵の本体に返す）。
 * @typedef {Object} HeroRiposte
 * @property {string} heroId 英雄の識別子。
 * @property {number} percent 受けた量のうち返す百分率。
 */

/**
 * 束の兵の付け替え先と上乗せ。
 * @typedef {Object} HeroReshape
 * @property {string} heroId 英雄の識別子。
 * @property {string} gauge 付け替え先のゲージの識別子。
 * @property {number} percent 区切りごとの量に上乗せする百分率（上乗せしない効き目は 0）。
 * @property {string|null} from 付け替える元のゲージの識別子（このゲージに行く区切り・4スートそろいの part だけを替える）。`null` は全部。
 * @property {number} cardExtra 替える区切りの数字の札1枚ごとに増やす量（増やさない効き目は 0）。
 */

/**
 * その束の剣などが精鋭になる確率を上げる効き目（放つ計算の間だけ。ゲームの状態に残さない）。
 * @typedef {Object} HeroRally
 * @property {string} heroId 英雄の識別子。
 * @property {string} gauge 確率を上げるゲージの識別子。
 * @property {number} addPercent 今の確率に足す百分率。
 * @property {number} factor 足した後に掛ける倍率。
 */

/**
 * その束の数字の札1枚ごとに兵を増やす効き目（放つ計算の間だけ。ゲームの状態に残さない）。
 * @typedef {Object} HeroEnhance
 * @property {string} heroId 英雄の識別子。
 * @property {number} amount 札1枚ごとに足す量。
 */

/**
 * 英雄本人がゲージへ足す量（本人の金貨）。英雄の兵ではないので、`troop`・陣地の英雄（`heroTroops`）・`heroPowersByGauge` に入れない。上乗せ・束の補正・強化はかからない。
 * 足す先が元のゲージを選ぶ付け替え（`HeroReshape.from`）の元と同じなら、金貨のままにせず付け替え先の兵の区切りになる（`releaseSlotHeroes` の `turnedMints`）。兵になった分は、区切りの1つとして精鋭の抽選（確率を上げる効き目を含む）・石像・残り火がかかる。金貨のままの分は精鋭（`elites`）に入らない。
 * 効き目の結果の `HeroEffectResult.mint` と `releaseHeroes` の戻り値の `mint` がこの形（足す先のゲージと量のオブジェクト）。玉の `HeroEffectRelease.mint` は量だけの数。
 * @typedef {Object} HeroMint
 * @property {string} heroId 英雄の識別子。
 * @property {string} gauge 足す先のゲージの識別子。
 * @property {number} amount 足す量。
 */

/**
 * 金貨などのまま足す本人の金貨に、札の位置を添えた形（`releaseSlotHeroes` の `mints`）。
 * @typedef {HeroMint & { cardIndex: number|null }} SlotMint
 * `cardIndex` は放った札の並びの中の、その英雄のジョーカーの札の位置（`null` は、札を持たない足す金貨。`releaseMuster.js` の `applyCoinHero` が足す）。
 */

/**
 * 付け替えで兵になる本人の金貨（`releaseSlotHeroes` が分ける。区切りにするのは `release.js` の `reshapeRelease`）。
 * @typedef {Object} TurnedMint
 * @property {string} heroId 本人の金貨を出した英雄の識別子。
 * @property {number} cardIndex 放った札の並びの中の、その英雄のジョーカーの札の位置。
 * @property {number} amount 兵になる量（1 以上）。
 */

/**
 * 列に置く英雄の札がつないだ区切りに足す量（放ったときの量）。ゲージへじかに足さず、`release.js` の `computeRelease` がその札の入った区切りの合計に足す。
 * @typedef {Object} HeroLinkGain
 * @property {string} heroId 英雄の識別子。
 * @property {number} amount 区切りに足す量。
 */

/**
 * 効き目の口が返す結果（1枚のジョーカー分）。
 * @typedef {Object} HeroEffectResult
 * @property {Omit<HeroTroop, 'formId'>|null} troop 出る兵（なければ `null`。姿の識別子 `formId` は `releaseHeroes` が付ける）。
 * @property {HeroGuard|null} guard 城の守り（なければ `null`）。
 * @property {HeroReshape|null} reshape 束の兵の付け替え（なければ `null`）。
 * @property {HeroFirstStrike|null} firstStrike そのターンの攻防を先制にする印（なければ `null`）。
 * @property {HeroRally|null} rally その束の精鋭の確率を上げる効き目（なければ `null`）。
 * @property {HeroEnhance|null} enhance その束の札ごとの兵を増やす効き目（なければ `null`）。
 * @property {HeroRiposte|null} riposte そのターンの攻防の返し（なければ `null`）。
 * @property {string|null} gauge 兵を出さない効き目の玉の飛ぶ先（`null` は城。`rally`・`enhance` を出す効き目は `null` でも城へ飛ばず、束に効く）。
 * @property {HeroMint|null} [mint] 本人がゲージへ足す量（オブジェクト。なければ `null` か省略。持つのは本人の金貨を出す効き目の行だけ）。
 * `troop` とは一緒に返さない（玉が兵の玉になり、量を見せる効き目の玉がなくなる）。
 * @property {HeroLinkGain|null} [linkGain] 札がつないだ区切りに足す量（なければ `null` か省略。持つのは `income` の口 `release` だけ）。`mint` と同じく `troop` とは一緒に返さない。
 */

/**
 * 城の弓兵（列に常駐する英雄。攻防で剣として攻撃する）。
 * @typedef {Object} HeroArcher
 * @property {string} heroId 英雄の識別子。
 * @property {number} power 弓兵の剣の量。
 */

/**
 * 城の結界（列に常駐する英雄。攻防で、当たる順の受け止めの後の敵の攻撃と兵器の一撃を城の手前で受け止める）。
 * @typedef {Object} HeroBarrier
 * @property {string} heroId 英雄の識別子。
 * @property {number} amount 結界の量。
 */

/**
 * 城を直す常駐（列に常駐する英雄。攻防の修理の段で城を直す）。
 * @typedef {Object} HeroMend
 * @property {string} heroId 英雄の識別子。
 * @property {number} amount 城を直す量。
 */

/**
 * 山札の見える枚数（控えに常駐する英雄。段取りの間、山札の一番上の後ろの札が見える）。
 * @typedef {Object} HeroPeek
 * @property {string} heroId 英雄の識別子。
 * @property {number} count 山札の一番上に足して見える枚数。
 */

/**
 * 放った兵の行き先の変え方（控えに常駐する英雄。変わる量と玉ごとの分けは `releaseConvert.js`）。
 * @typedef {Object} HeroConvert
 * @property {string} heroId 英雄の識別子。
 * @property {string} from 元のゲージの識別子（このゲージに行くはずの兵が変わる）。
 * @property {string} to 先のゲージの識別子。
 * @property {number} percent 元のポイントの合計に掛ける百分率（100 以上が前提）。
 */

/**
 * 常駐の口 `reside` が返す結果（常駐の型の英雄1体分）。
 * @typedef {Object} HeroResidence
 * @property {{gauge: string, amount: number}|null} income ターンの頭にゲージへ足す量（なければ `null`）。
 * @property {HeroArcher|null} archer 城の弓兵（なければ `null`）。
 * @property {HeroBarrier|null} barrier 城の結界（なければ `null`）。
 * @property {HeroMend|null} mend 城を直す量（なければ `null`）。
 * @property {HeroPeek|null} peek 山札の見える枚数（なければ `null`）。
 * @property {HeroConvert|null} convert 放った兵の行き先の変え方（なければ `null`）。
 * @property {HeroMuster|null} [muster] 束の金貨を兵に分ける値（なければ `null` か省略。持つのは `muster` の口 `reside` だけ）。
 * @property {HeroEnlist|null} [enlist] 金貨を換える英雄の値（なければ `null` か省略。持つのは `enlist` の口 `reside` だけ）。
 */

/**
 * 金貨を換える値（控えに常駐する英雄。どれが効くかは `coinHero.js`、換える計算と換わる先は `coinExchange.js`）。
 * @typedef {Object} HeroEnlist
 * @property {string} heroId 英雄の識別子。
 * @property {number} extra 金貨の入った束を放つたびに足す金貨。
 * @property {string} into 換わる先（`coinExchange.js` の `COIN_GOODS` の名前）。
 */

/**
 * 束の金貨を兵に分ける値（控えに常駐する英雄。分ける量と追加の兵は `releaseMuster.js`）。
 * @typedef {Object} HeroMuster
 * @property {string} heroId 英雄の識別子。
 * @property {string} from 分ける元のゲージの識別子（金貨）。
 * @property {string[]} gauges 分ける先の2つのゲージの識別子（`[先に出る, 次に出る]`）。
 * @property {number} extra 金貨の入った束ごとに追加で出る兵の数。
 */

/**
 * 放った結果の兵を出さない効き目の玉。
 * @typedef {Object} HeroEffectRelease
 * @property {string} heroId 英雄の識別子。
 * @property {number|null} cardIndex 放った札の並びの中の、ジョーカーの札の位置（札を持たない追加の兵の玉・足す金貨の玉は `null`）。
 * @property {string|null} gauge 飛ぶ先のゲージの識別子（`null` は城。`toBundle` が真の玉は `null` でも城へ飛ばない）。
 * @property {boolean} toBundle 真なら玉は飛ばず、放った束に効く（`rally`・`enhance` を出した効き目だけ真）。
 * @property {number} [mint] 本人がゲージへ足す量（数。足す先は玉の `gauge`。足す量があるときだけキーを持つ。`HeroEffectResult.mint` のオブジェクト `HeroMint` とは形が違う）。付け替えで兵になる本人の金貨は、`gauge` が付け替え先になり、この量は `gains` に区切りとして入っている（別に足さない）。つないだ札の量（`linkGain`）もこのキーに持ち、量は区切りとして `gains` に入る（別に足さない）。区切りのある玉の `gauge`・`mint` は `releaseEffectsOf` がその区切りにそろえる（兵に分けた区切りは、`mint` が分ける前の量 `split.total`）。控えの英雄が足す金貨の玉もこのキーに量を持つ（`releaseEffectsOf` が足す。`mintSegment` はなく、`gains` に入らない）。
 * @property {number} [recruits] 追加の兵の玉だけが持つ、追加の兵の数（分ける前の量。兵は `mintSegment` の区切りとその `split.pair` の区切りとして `gains` に入る。`releaseEffectsOf` が足す）。
 */

/**
 * 効き目の玉に、束に効いた所を付けた形（`releaseEffectsOf` の答え。画面が読む）。
 * @typedef {HeroEffectRelease & { boostedSegments: number[], elitePercent: number|null, mintSegment?: number }} BoostedEffectRelease
 * `mintSegment` は本人の金貨が兵になった玉・つないだ札の量の玉・追加の兵の玉だけが持つ、その量の区切りの番号（`segments` の添字）。
 * `boostedSegments` は効いた区切りの番号の並び（束に効かない効き目は空）。`elitePercent` は上がった後の精鋭の確率の百分率（確率を上げる効き目で効いた区切りがあるときだけ。ほかは `null`）。
 */

/**
 * 英雄の種類の表を引くための設定の構造型。
 * @typedef {Object} HeroConfig
 * @property {Readonly<Object<string, Readonly<import('./config.js').HeroSpec>>>} heroes 英雄の種類の表。
 * @property {Readonly<{id: string, level: number}>} startHero 英雄の記録の初め（`js/rules/heroRecord.js`）。`Game` に英雄を渡さないときの初めの英雄。
 */

/**
 * レベルごとの値の並びからそのレベルの値を引く（`values[min(レベル, 長さ) − 1]`。並びが短いときは最後の値、なければ 0）。
 * @param {readonly number[]|undefined} values レベルごとの値の並び（添字 0 がレベル 1）。
 * @param {number} level レベル（1 以上）。
 * @returns {number} そのレベルの値。
 */
export function levelValueOf(values, level) {
  if (!values) return 0;
  return values[Math.min(level, values.length) - 1] ?? 0;
}

/**
 * 守りの修理の量を求める。`min(room, floor(blocked × guard.repairPercent / 100))`。
 * 守りの修理の量を求めるのはここだけ（`battle.js` の `computeBattle` が防いだ量と残りの HP を渡す。画面・演出は出来事の量を読むだけ）。
 * @param {HeroGuard} guard 城に掛かる守り。
 * @param {number} blocked 防いだ量の合計。
 * @param {number} room 城の最大 HP までの残り。
 * @returns {number} 修理の量（0 以上）。
 */
export function guardRepairOf(guard, blocked, room) {
  return Math.max(0, Math.min(room, Math.floor((blocked * guard.repairPercent) / 100)));
}

/**
 * 盾の兵が受けた量から敵の本体に返す量を求める。`floor(blocked × riposte.percent / 100)`。
 * 返す量を求めるのはここだけ（画面・演出は出来事の量を読むだけ）。敵の残りの HP で切るのは呼ぶ側。
 * @param {HeroRiposte} riposte そのターンの攻防の返し。
 * @param {number} blocked 盾の兵が受けた量。
 * @returns {number} 返す量（0 以上の整数）。
 */
export function riposteAmountOf(riposte, blocked) {
  return Math.floor((blocked * riposte.percent) / 100);
}

/**
 * 型（発動の時点）の表（型の識別子 → `{ hook, resides }`）。`hook` はその型の英雄が効き目の表 `HERO_EFFECTS` で引く口の名前。
 * `resides` はその型の英雄が効く間ジョーカーがあるべき場所（`joker.js` の `jokerPlacesOf` が返す場所の名前 `'hand'`・`'column'`）で、`null` は放つ時点で効く型。
 * 型を足すときはここへ1行（`config.js` の先頭の「足すときに書き足す所（英雄の種類）」）と、使う効き目の行にその口。
 * 放った後の行き先 `after`（捨て札へ行くか、控えに戻るか）は型と別に英雄の種類の表に持ち、行き先の表と控えに戻る抽選は `heroAfter.js` の `HERO_AFTERS`・`drawsBackToHand`（放った札はどの行き先でも攻防の後まで待ち（魅了で敵についた束は待たずに捨て札へ入る）、行き先は `jokerReturn.js` の `settleWaiting` が決める）。
 * `release`: 放つと効く型。放った束のその枠の効き目を引く1枚（`heroCardIndexOf`）について効き目の `release` の口を引く（束のほかの札の兵は変えない）。
 * `mix`: 束に混ぜて放つと効く型。同じく `mix` の口を引く（その束から出る兵を変える）。
 * `hand`: 控えに常駐する型。控えにその枠のジョーカーが1枚でもある間、効き目の `reside` の口を引く（効き目の行が口 `release` を持てば、放ったときにその口を引く（`releaseHookOf`）。持たなければ放っても何も出ない）。
 * `column`: 列に常駐する型。列にその枠のジョーカーが1枚でもある間、効き目の `reside` の口を引く（効き目の行が口 `release` を持てば、放ったときにその口を引く（`releaseHookOf`）。持たなければ放っても何も出ない）。
 * @type {Readonly<Object<string, Readonly<{ hook: string, resides: string|null }>>>}
 */
export const HERO_TYPES = Object.freeze({
  release: Object.freeze({ hook: 'release', resides: null }),
  mix: Object.freeze({ hook: 'mix', resides: null }),
  hand: Object.freeze({ hook: 'reside', resides: 'hand' }),
  column: Object.freeze({ hook: 'reside', resides: 'column' }),
});

/**
 * 効き目の表（効き目の識別子 → 口の名前 → `(spec, hero) => 結果`）。放つ型の口（`release`・`mix`）は `HeroEffectResult`、口 `reside` は `HeroResidence` を返す。
 * 効き目を足すときはここへ1行（兵・守り・付け替え・先制・返し・束だけを強くする2つ（`rally`・`enhance`）・本人の金貨（`mint`）・つないだ札の量（`linkGain`）・金貨・弓兵・結界・城を直す量・見える枚数・行き先の変え方・金貨を兵に分ける値（`muster`）・金貨を換える値（`enlist`）のほかの結果を返すときは `Game.releaseColumn`・`Game` の常駐の問い合わせ・攻防・演出の見直しが要る）。
 * `troop`（口 `release`）: 兵が1体出る。`guard`（口 `release`）: そのターンの敵の攻撃を全て防ぐ（玉は城へ飛ぶ）。`berserk`（口 `mix`）: 束の兵を付け替えて上乗せする。
 * `transmute`（口 `mix`）: `berserk` と同じく束の兵を付け替えて上乗せし、本人も `spec.unit` のゲージへ `spec.mintAmounts` の量を足す（`mint`）。
 * `redirect`（口 `mix`）: 束の `spec.convertFrom` に行く分だけを `spec.unit` に付け替え、数字の札1枚ごとに `spec.cardExtras` の量を増やす（百分率の上乗せはない）。
 * `vanguard`（口 `release`）: 兵が1体出て（強さはレベルで決まり、出るたびに伸びない）、そのターンの攻防が先制になる。
 * `income`（口 `reside`・`release`）: 常駐している間、ターンの頭にゲージへ量を足す。放つと同じ量を、札がつないだ区切りに足す（`linkGain`）。`archer`（口 `reside`）: 列にある間、城の弓兵が攻防で剣として攻撃する。
 * `barrier`（口 `reside`）: 列にある間、攻防で城の結界が敵の攻撃を受け止める。`mend`（口 `reside`・`release`）: 列にある間、攻防の修理の段で城を直し、放つと兵が1体出る（強さはレベルで決まり、出るたびに伸びない）。
 * `peek`（口 `reside`）: 控えにある間、段取りの間に山札の一番上の後ろの札が見える（放っても何も出ない）。
 * `convert`（口 `reside`）: 控えにある間、放った `spec.convertFrom` の兵が `spec.convertTo` の兵に変わる（放っても何も出ない）。
 * `muster`（口 `reside`）: 控えにある間、放った束の `spec.convertFrom`（金貨）が `spec.musterFirst`・`spec.musterSecond` の兵に交互に分かれ、`spec.musterExtras` の兵が追加で出る（放っても何も出ない）。
 * `enlist`（口 `reside`）: 控えにある間、金貨が `spec.enlistInto` の物（弓兵・罠）に換わり、金貨の入った束に `spec.enlistCoins` の金貨が足される（放っても何も出ない）。
 * `pierce`（口 `release`）: 兵が1体出る（強さはレベルで決まり、出るたびに伸びない）。この兵の攻撃は敵の守りを抜ける（抜ける効き目の名前は `HERO_PIERCE_EFFECTS`）。
 * `riposte`（口 `release`）: 兵は出ず、そのターンの攻防で盾の兵が受けた量の割合を敵の本体に返す（玉は城へ飛ぶ）。
 * `rally`（口 `mix`）: その束の `spec.unit` の精鋭の確率を上げる。`enhance`（口 `mix`）: その束の数字の札1枚ごとに兵を増やす。どちらも兵も玉の飛ぶ先もなく、束に効く。
 * @type {Readonly<Object<string, Readonly<Object<string, (spec: Readonly<import('./config.js').HeroSpec>, hero: HeroState) => any>>>>}
 */
export const HERO_EFFECTS = Object.freeze({
  troop: Object.freeze({
    release: (spec, hero) => ({
      troop: { heroId: hero.id, gauge: spec.unit, power: heroPowerOf(spec, hero) },
      guard: null,
      reshape: null,
      firstStrike: null,
      rally: null,
      enhance: null,
      riposte: null,
      gauge: spec.unit,
    }),
  }),
  guard: Object.freeze({
    release: (spec, hero) => ({
      troop: null,
      guard: { heroId: hero.id, repairPercent: levelValueOf(spec.repairPercents, hero.level) },
      reshape: null,
      firstStrike: null,
      rally: null,
      enhance: null,
      riposte: null,
      gauge: null,
    }),
  }),
  berserk: Object.freeze({
    mix: (spec, hero) => ({
      troop: null,
      guard: null,
      reshape: { heroId: hero.id, gauge: spec.unit, percent: levelValueOf(spec.bonusPercents, hero.level), from: null, cardExtra: 0 },
      firstStrike: null,
      rally: null,
      enhance: null,
      riposte: null,
      gauge: spec.unit,
    }),
  }),
  transmute: Object.freeze({
    mix: (spec, hero) => ({
      troop: null,
      guard: null,
      reshape: { heroId: hero.id, gauge: spec.unit, percent: levelValueOf(spec.bonusPercents, hero.level), from: null, cardExtra: 0 },
      firstStrike: null,
      rally: null,
      enhance: null,
      riposte: null,
      mint: { heroId: hero.id, gauge: spec.unit, amount: levelValueOf(spec.mintAmounts, hero.level) },
      gauge: spec.unit,
    }),
  }),
  redirect: Object.freeze({
    mix: (spec, hero) => ({
      troop: null,
      guard: null,
      reshape: { heroId: hero.id, gauge: spec.unit, percent: 0, from: spec.convertFrom, cardExtra: levelValueOf(spec.cardExtras, hero.level) },
      firstStrike: null,
      rally: null,
      enhance: null,
      riposte: null,
      gauge: spec.unit,
    }),
  }),
  vanguard: Object.freeze({
    release: (spec, hero) => ({
      troop: { heroId: hero.id, gauge: spec.unit, power: levelValueOf(spec.vanguardPowers, hero.level) },
      guard: null,
      reshape: null,
      firstStrike: { heroId: hero.id },
      rally: null,
      enhance: null,
      riposte: null,
      gauge: spec.unit,
    }),
  }),
  income: Object.freeze({
    reside: (spec, hero) => ({
      income: { gauge: spec.gauge, amount: levelValueOf(spec.incomeAmounts, hero.level) },
      archer: null,
      barrier: null,
      mend: null,
      peek: null,
      convert: null,
    }),
    release: (spec, hero) => ({
      troop: null,
      guard: null,
      reshape: null,
      firstStrike: null,
      rally: null,
      enhance: null,
      riposte: null,
      linkGain: { heroId: hero.id, amount: levelValueOf(spec.incomeAmounts, hero.level) },
      gauge: spec.gauge,
    }),
  }),
  archer: Object.freeze({
    reside: (spec, hero) => ({
      income: null,
      archer: { heroId: hero.id, power: levelValueOf(spec.archerPowers, hero.level) },
      barrier: null,
      mend: null,
      peek: null,
      convert: null,
    }),
  }),
  barrier: Object.freeze({
    reside: (spec, hero) => ({
      income: null,
      archer: null,
      barrier: { heroId: hero.id, amount: levelValueOf(spec.barrierAmounts, hero.level) },
      mend: null,
      peek: null,
      convert: null,
    }),
  }),
  mend: Object.freeze({
    reside: (spec, hero) => ({
      income: null,
      archer: null,
      barrier: null,
      mend: { heroId: hero.id, amount: levelValueOf(spec.mendAmounts, hero.level) },
      peek: null,
      convert: null,
    }),
    release: (spec, hero) => ({
      troop: { heroId: hero.id, gauge: spec.unit, power: levelValueOf(spec.troopPowers, hero.level) },
      guard: null,
      reshape: null,
      firstStrike: null,
      rally: null,
      enhance: null,
      riposte: null,
      gauge: spec.unit,
    }),
  }),
  peek: Object.freeze({
    reside: (spec, hero) => ({
      income: null,
      archer: null,
      barrier: null,
      mend: null,
      peek: { heroId: hero.id, count: levelValueOf(spec.peekCounts, hero.level) },
      convert: null,
    }),
  }),
  rally: Object.freeze({
    mix: (spec, hero) => ({
      troop: null,
      guard: null,
      reshape: null,
      firstStrike: null,
      rally: { heroId: hero.id, gauge: spec.unit, addPercent: levelValueOf(spec.eliteAddPercents, hero.level), factor: spec.eliteFactor },
      enhance: null,
      riposte: null,
      gauge: null,
    }),
  }),
  enhance: Object.freeze({
    mix: (spec, hero) => ({
      troop: null,
      guard: null,
      reshape: null,
      firstStrike: null,
      rally: null,
      enhance: { heroId: hero.id, amount: levelValueOf(spec.cardExtras, hero.level) },
      riposte: null,
      gauge: null,
    }),
  }),
  pierce: Object.freeze({
    release: (spec, hero) => ({
      troop: { heroId: hero.id, gauge: spec.unit, power: levelValueOf(spec.piercePowers, hero.level) },
      guard: null,
      reshape: null,
      firstStrike: null,
      rally: null,
      enhance: null,
      riposte: null,
      gauge: spec.unit,
    }),
  }),
  riposte: Object.freeze({
    release: (spec, hero) => ({
      troop: null,
      guard: null,
      reshape: null,
      firstStrike: null,
      rally: null,
      enhance: null,
      riposte: { heroId: hero.id, percent: levelValueOf(spec.ripostePercents, hero.level) },
      gauge: null,
    }),
  }),
  convert: Object.freeze({
    reside: (spec, hero) => ({
      income: null,
      archer: null,
      barrier: null,
      mend: null,
      peek: null,
      convert: { heroId: hero.id, from: spec.convertFrom, to: spec.convertTo, percent: levelValueOf(spec.convertPercents, hero.level) },
    }),
  }),
  muster: Object.freeze({
    reside: (spec, hero) => ({
      income: null,
      archer: null,
      barrier: null,
      mend: null,
      peek: null,
      convert: null,
      muster: { heroId: hero.id, from: spec.convertFrom, gauges: [spec.musterFirst, spec.musterSecond], extra: levelValueOf(spec.musterExtras, hero.level) },
    }),
  }),
  enlist: Object.freeze({
    reside: (spec, hero) => ({
      income: null,
      archer: null,
      barrier: null,
      mend: null,
      peek: null,
      convert: null,
      enlist: { heroId: hero.id, extra: levelValueOf(spec.enlistCoins, hero.level), into: spec.enlistInto },
    }),
  }),
});

/**
 * 出る兵の攻撃が敵の守りを抜ける効き目の名前（`HERO_EFFECTS` のキー）。`heroPierceOf` が読む。
 * @type {ReadonlyArray<string>}
 */
const HERO_PIERCE_EFFECTS = Object.freeze(['pierce']);

/** 常駐の型の英雄を放ったときに引く効き目の口の名前。 */
const RESIDENT_RELEASE_HOOK = 'release';

/**
 * 英雄の種類から型の行を引く（`spec.type` → `HERO_TYPES`）。
 * @param {Readonly<import('./config.js').HeroSpec>} spec 英雄の種類の設定。
 * @returns {Readonly<{ hook: string, resides: string|null }>} 型の行。
 * @throws {Error} 表にない型のとき。
 */
function typeOf(spec) {
  const type = Object.hasOwn(HERO_TYPES, spec.type) ? HERO_TYPES[spec.type] : undefined;
  if (!type) throw new Error(`heroes: 知らない英雄の型 ${spec.type}`);
  return type;
}

/**
 * 英雄の種類から効き目の行を引く（`spec.effect` → `HERO_EFFECTS`）。
 * @param {Readonly<import('./config.js').HeroSpec>} spec 英雄の種類の設定。
 * @returns {Readonly<Object<string, (spec: Readonly<import('./config.js').HeroSpec>, hero: HeroState) => any>>} 効き目の行（口の名前 → 関数）。
 * @throws {Error} 表にない効き目のとき。
 */
function effectRowOf(spec) {
  const effect = Object.hasOwn(HERO_EFFECTS, spec.effect) ? HERO_EFFECTS[spec.effect] : undefined;
  if (!effect) throw new Error(`heroes: 知らない英雄の効き目 ${spec.effect}`);
  return effect;
}

/**
 * 放ったときに引く効き目の口を返す。放つ型（`resides` が `null`）は `effectHookOf`、常駐の型は効き目の行の口 `RESIDENT_RELEASE_HOOK`（なければ `null`）。
 * 放ったときの口を決めるのはここだけ。英雄の識別子で分岐しない。
 * @param {Readonly<import('./config.js').HeroSpec>} spec 英雄の種類の設定。
 * @returns {((spec: Readonly<import('./config.js').HeroSpec>, hero: HeroState) => any)|null} 口の関数（引く口がなければ `null`）。
 * @throws {Error} 表にない型・効き目のとき、放つ型で効き目が型の口を持たないとき。
 */
function releaseHookOf(spec) {
  if (typeOf(spec).resides === null) return effectHookOf(spec);
  const effect = effectRowOf(spec);
  return Object.hasOwn(effect, RESIDENT_RELEASE_HOOK) ? effect[RESIDENT_RELEASE_HOOK] : null;
}

/**
 * 英雄の種類から効き目の口の関数を引く（`spec.type` → `HERO_TYPES` の `hook` → `HERO_EFFECTS[spec.effect][hook]`）。英雄の識別子では分岐しない。
 * @param {Readonly<import('./config.js').HeroSpec>} spec 英雄の種類の設定。
 * @returns {(spec: Readonly<import('./config.js').HeroSpec>, hero: HeroState) => any} 効き目の口の関数（放つ型は `HeroEffectResult`、常駐の型は `HeroResidence` を返す）。
 * @throws {Error} 表にない型・効き目のとき、効き目が型の口を持たないとき。
 */
function effectHookOf(spec) {
  const type = typeOf(spec);
  const effect = effectRowOf(spec);
  const hook = Object.hasOwn(effect, type.hook) ? effect[type.hook] : undefined;
  if (!hook) throw new Error(`heroes: 型 ${spec.type} の口 ${type.hook} を効き目 ${spec.effect} が持たない`);
  return hook;
}

/**
 * 英雄の識別子から種類の設定を引く。
 * @param {HeroConfig} config 設定。
 * @param {string} id 英雄の識別子。
 * @returns {Readonly<import('./config.js').HeroSpec>} 英雄の種類の設定。
 * @throws {Error} 表にない識別子のとき。
 */
export function heroSpecOf(config, id) {
  const spec = Object.hasOwn(config.heroes, id) ? config.heroes[id] : undefined;
  if (!spec) throw new Error(`heroes: 知らない英雄の識別子 ${id}`);
  return spec;
}

/**
 * 選んでいる英雄の初めの状態を作る（`config.startHero` は読まない。何を渡すかは呼ぶ側が決める）。
 * @param {HeroConfig} config 設定。
 * @param {{id: string, level: number}} pick 選んでいる英雄の識別子とレベル（記録の読み方が 1〜maxLevel に収めたもの）。
 * @returns {HeroState} `{ id, level, appearances: 0, changing: false }`。
 * @throws {Error} 表にない識別子のとき、レベルが 1〜maxLevel の整数でないとき。
 */
export function createHeroState(config, pick) {
  const spec = heroSpecOf(config, pick.id);
  if (!Number.isInteger(pick.level) || pick.level < 1 || pick.level > spec.maxLevel) {
    throw new Error(`heroes: 英雄のレベルは 1〜maxLevel（${spec.maxLevel}）の整数で渡してください: ${pick.level}`);
  }
  return { id: pick.id, level: pick.level, appearances: 0, changing: false };
}

/**
 * 常駐の型の英雄の常駐の結果を求める。型の行の `resides` が `null`（放つ型）か `places` に入っていなければ `null`、入っていれば口 `reside` の結果を1回だけ引く。
 * 札が何枚あっても1回分（倍にならない）。1枚が山札・捨て札にあっても、もう1枚が型の場所にあれば効く。
 * 常駐しているか（ジョーカーが型の場所にあるか）を決めるのはここだけ。英雄の識別子では分岐しない。
 * @param {HeroState} hero 選んでいる英雄の状態。
 * @param {string[]} places その枠のジョーカーの札ごとの場所（`joker.js` の `jokerPlacesOf` の値）。
 * @param {HeroConfig} config 設定。
 * @returns {HeroResidence|null} 常駐の結果（常駐していなければ `null`）。
 */
export function heroResidenceOf(hero, places, config) {
  const spec = heroSpecOf(config, hero.id);
  const { resides } = typeOf(spec);
  if (resides === null || !places.includes(resides)) return null;
  return effectHookOf(spec)(spec, hero);
}

/**
 * 英雄のいる枠すべての常駐の結果を枠の順に並べる（常駐していない枠・空の枠は入れない）。常駐の6つの問い合わせ（`heroTurnGainsOf`・`heroArcherOf`・`heroBarrierOf`・`heroMendOf`・`heroPeekCountOf`・`heroConvertsOf`）がこれを通って合わせる。
 * @param {ReadonlyArray<HeroState|null>} heroes 枠ごとの英雄の状態（空の枠は `null`）。
 * @param {ReadonlyArray<string[]>} placesBySlot 枠ごとのジョーカーの札の場所の並び（`joker.js` の `jokerPlacesOf(piles, slot)`。添字＝枠の番号）。
 * @param {HeroConfig} config 設定。
 * @returns {HeroResidence[]} 常駐している枠の結果（枠の順）。
 */
function residencesOf(heroes, placesBySlot, config) {
  /** @type {HeroResidence[]} */
  const found = [];
  heroes.forEach((hero, slot) => {
    if (hero === null) return;
    const residence = heroResidenceOf(hero, placesBySlot[slot] ?? [], config);
    if (residence !== null) found.push(residence);
  });
  return found;
}

/**
 * ターンの頭にゲージへ足す常駐の量を求める。金貨の量を求めるのはここだけ（`Game.heroIncome` が呼ぶ。画面・演出は読むだけ）。
 * 重なったら量を足す（今の英雄の表では重ならない）。
 * @param {ReadonlyArray<HeroState|null>} heroes 枠ごとの英雄の状態（空の枠は `null`）。
 * @param {ReadonlyArray<string[]>} placesBySlot 枠ごとのジョーカーの札の場所の並び（`joker.js` の `jokerPlacesOf` の値の並び。添字＝枠の番号。`'deck'|'discard'|'column'|'hand'|'waiting'`）。
 * @param {HeroConfig} config 設定。
 * @returns {Object<string, number>} ゲージ → 足す量。常駐の量があり 1 以上のときだけ `{ [gauge]: amount }`、なければ `{}`。
 */
export function heroTurnGainsOf(heroes, placesBySlot, config) {
  /** @type {Object<string, number>} */
  const gains = {};
  for (const residence of residencesOf(heroes, placesBySlot, config)) {
    const income = residence.income;
    if (!income || income.amount < 1) continue;
    gains[income.gauge] = (gains[income.gauge] ?? 0) + income.amount;
  }
  return gains;
}

/**
 * 城の弓兵を求める。弓兵の剣の量を求めるのはここだけ（`Game.castleArcher` が呼ぶ。攻防・画面・演出は読むだけ）。
 * 重なったら量を足し、`heroId` は枠の順で最初に効いた英雄（今の英雄の表では重ならない）。
 * @param {ReadonlyArray<HeroState|null>} heroes 枠ごとの英雄の状態（空の枠は `null`）。
 * @param {ReadonlyArray<string[]>} placesBySlot 枠ごとのジョーカーの札の場所の並び（`joker.js` の `jokerPlacesOf` の値の並び。添字＝枠の番号）。
 * @param {HeroConfig} config 設定。
 * @returns {HeroArcher|null} 弓兵（常駐していて剣が 1 以上のときだけ。なければ `null`）。
 */
export function heroArcherOf(heroes, placesBySlot, config) {
  /** @type {HeroArcher|null} */
  let total = null;
  for (const residence of residencesOf(heroes, placesBySlot, config)) {
    const archer = residence.archer;
    if (!archer || archer.power < 1) continue;
    total = total === null ? { ...archer } : { heroId: total.heroId, power: total.power + archer.power };
  }
  return total;
}

/**
 * 英雄の結界を求める。英雄の結界の量を求めるのはここだけ（`Game.castleBarrier` が呼ぶ）。城のシールドと合わせるのは `upgradeBoosts.js` の `castleBarrierOf`（攻防・画面・演出は `Game.castleBarrier()` を読むだけ）。
 * 重なったら量を足し、`heroId` は枠の順で最初に効いた英雄（今の英雄の表では重ならない）。
 * @param {ReadonlyArray<HeroState|null>} heroes 枠ごとの英雄の状態（空の枠は `null`）。
 * @param {ReadonlyArray<string[]>} placesBySlot 枠ごとのジョーカーの札の場所の並び（`joker.js` の `jokerPlacesOf` の値の並び。添字＝枠の番号）。
 * @param {HeroConfig} config 設定。
 * @returns {HeroBarrier|null} 結界（常駐していて量が 1 以上のときだけ。なければ `null`）。
 */
export function heroBarrierOf(heroes, placesBySlot, config) {
  /** @type {HeroBarrier|null} */
  let total = null;
  for (const residence of residencesOf(heroes, placesBySlot, config)) {
    const barrier = residence.barrier;
    if (!barrier || barrier.amount < 1) continue;
    total = total === null ? { ...barrier } : { heroId: total.heroId, amount: total.amount + barrier.amount };
  }
  return total;
}

/**
 * 城を直す常駐の量を求める。城を直す量を求めるのはここだけ（`Game.castleMend` が呼ぶ。攻防・画面・演出は読むだけ）。
 * 重なったら量を足し、`heroId` は枠の順で最初に効いた英雄（今の英雄の表では重ならない）。
 * @param {ReadonlyArray<HeroState|null>} heroes 枠ごとの英雄の状態（空の枠は `null`）。
 * @param {ReadonlyArray<string[]>} placesBySlot 枠ごとのジョーカーの札の場所の並び（`joker.js` の `jokerPlacesOf` の値の並び。添字＝枠の番号）。
 * @param {HeroConfig} config 設定。
 * @returns {HeroMend|null} 城を直す量（常駐していて量が 1 以上のときだけ。なければ `null`）。
 */
export function heroMendOf(heroes, placesBySlot, config) {
  /** @type {HeroMend|null} */
  let total = null;
  for (const residence of residencesOf(heroes, placesBySlot, config)) {
    const mend = residence.mend;
    if (!mend || mend.amount < 1) continue;
    total = total === null ? { ...mend } : { heroId: total.heroId, amount: total.amount + mend.amount };
  }
  return total;
}

/**
 * 山札の一番上に足して見える枚数を求める。見える枚数を求めるのはここだけ（`Game.peekCards` が呼ぶ。画面は読むだけ）。
 * 重なったら枚数を足す（`heroId` は持たない。今の英雄の表では重ならない）。
 * @param {ReadonlyArray<HeroState|null>} heroes 枠ごとの英雄の状態（空の枠は `null`）。
 * @param {ReadonlyArray<string[]>} placesBySlot 枠ごとのジョーカーの札の場所の並び（`joker.js` の `jokerPlacesOf` の値の並び。添字＝枠の番号）。
 * @param {HeroConfig} config 設定。
 * @returns {number} 見える枚数（常駐していて 1 以上のときだけその数。なければ 0）。
 */
export function heroPeekCountOf(heroes, placesBySlot, config) {
  let total = 0;
  for (const residence of residencesOf(heroes, placesBySlot, config)) {
    const peek = residence.peek;
    if (peek && peek.count >= 1) total += peek.count;
  }
  return total;
}

/**
 * 放った兵の行き先の変え方を枠の順に並べる。行き先の変え方を求めるのはここだけ（量を変える計算は `releaseConvert.js`）。
 * 同じ元のゲージ（`from`）を変える英雄が重なったら、枠の順で最初の1つだけを残す（今の英雄の表では重ならない）。
 * 同じ英雄の札が何枚あっても1回分（`heroResidenceOf`）。
 * @param {ReadonlyArray<HeroState|null>} heroes 枠ごとの英雄の状態（空の枠は `null`）。
 * @param {ReadonlyArray<string[]>} placesBySlot 枠ごとのジョーカーの札の場所の並び（`joker.js` の `jokerPlacesOf` の値の並び。添字＝枠の番号）。
 * @param {HeroConfig} config 設定。
 * @returns {HeroConvert[]} 行き先の変え方（`from` は重ならない。いなければ空の配列）。
 */
export function heroConvertsOf(heroes, placesBySlot, config) {
  /** @type {HeroConvert[]} */
  const converts = [];
  for (const residence of residencesOf(heroes, placesBySlot, config)) {
    const convert = residence.convert;
    if (!convert || converts.some((found) => found.from === convert.from)) continue;
    converts.push(convert);
  }
  return converts;
}

/**
 * 放つ計算でジョーカーをつなぐスートを枠ごとに引く。区切りの組み立ては `release.js` の `runsOf`（`computeRelease`・`columnCardTotals` が使う）が行い、札の枠で並びを引く。
 * 添字は枠の番号。空の枠・`linkSuit` を持たない英雄は `null`。
 * @param {ReadonlyArray<HeroState|null>} heroes 枠ごとの英雄の状態（`Game.heroes`。空の枠は `null`）。
 * @param {HeroConfig} config 設定。
 * @returns {(string|null)[]} 枠ごとのつなぐスートの識別子（`heroes` と同じ長さ）。
 */
export function heroLinkSuitsOf(heroes, config) {
  return heroes.map((hero) => (hero === null ? null : (heroSpecOf(config, hero.id).linkSuit ?? null)));
}

/**
 * ジョーカーの札に出す英雄の値。
 * @typedef {Object} JokerHero
 * @property {string} heroId 英雄の識別子
 * @property {number} level レベル
 * @property {number|null} power 今放ったときに出る英雄の兵の強さ（兵が出ない英雄は null）
 * @property {string} formId 今の姿の識別子（姿の表を持たない英雄は `heroId` と同じ値）
 * @property {string} name 今の姿の名前
 * @property {boolean} maxed 強さがそれ以上伸びないか（姿の表を持たない英雄はいつも偽）
 */

/**
 * ジョーカーの札に出す英雄の値を求める。強さは `releaseHeroes` が今放ったその枠の効き目を引く1枚（`heroCardIndexOf`）に使うのと同じ口（`releaseHookOf`）・同じ状態（`hero`）で引くので、強さを数え直さない。
 * 口がない・結果に兵（`troop`）がない英雄は `power` が `null`。乱数は呼ばない・状態は変えない。英雄の識別子で分岐しない。
 * @param {HeroState} hero その札の枠の英雄の状態（書き換えない）。
 * @param {HeroConfig} config 設定。
 * @returns {JokerHero} 英雄の識別子・レベル・強さ・今の姿・伸びないか。
 */
export function jokerHeroOf(hero, config) {
  const spec = heroSpecOf(config, hero.id);
  const hook = releaseHookOf(spec);
  const troop = hook === null ? null : hook(spec, hero).troop;
  const form = heroFormOf(spec, hero);
  return { heroId: hero.id, level: hero.level, power: troop ? troop.power : null, formId: form.id, name: form.name, maxed: isPowerMaxed(spec, hero) };
}

/**
 * 放ったジョーカーが控えに戻る確率を引く。控えに戻る確率を求めるのはここだけ（控えに戻る抽選は `heroAfter.js` の `drawsBackToHand`。山札へ戻る抽選は `jokerDeck.js`）。
 * @param {HeroState} hero 選んでいる英雄の状態。
 * @param {HeroConfig} config 設定。
 * @returns {number} 確率（0〜1。英雄の種類が `handReturnChances` を持たなければ 0）。
 */
export function heroReturnChanceOf(hero, config) {
  return levelValueOf(heroSpecOf(config, hero.id).handReturnChances, hero.level);
}

/**
 * 放った札の中で、その枠の英雄の効き目を引く札の位置を返す（その枠のジョーカーのうち束の一番下の1枚）。
 * 同じ枠の札が何枚あっても、英雄の効き目を引く札はこの1枚だけ（効果は1回分）。それを決めるのはここだけ
 * （`releaseHeroes`・`releaseSlotHeroes` が呼ぶ）。英雄の識別子で分岐しない。
 * @param {import('./card.js').Card[]} cards 放った札（列の下から順）。
 * @param {number} slot 英雄の枠の番号（`card.js` の `heroSlotOf` の値）。
 * @returns {number} その枠のジョーカーの最初の位置（なければ -1）。
 */
export function heroCardIndexOf(cards, slot) {
  return cards.findIndex((card) => isJoker(card) && heroSlotOf(card) === slot);
}

/**
 * 放った札の中の、その枠のジョーカーのうち束の一番上（列の下から順の並びで一番後ろ）の位置を返す。
 * 付け替えが重なったときの上下を比べるのはこれだけ（効き目を引く札 `heroCardIndexOf`＝一番下の札とは別の比べ方。`releaseSlotHeroes` が呼ぶ）。
 * @param {import('./card.js').Card[]} cards 放った札（列の下から順）。
 * @param {number} slot 英雄の枠の番号（`card.js` の `heroSlotOf` の値）。
 * @returns {number} その枠のジョーカーの一番後ろの位置（なければ -1）。
 */
export function heroTopIndexOf(cards, slot) {
  return cards.findLastIndex((card) => isJoker(card) && heroSlotOf(card) === slot);
}

/**
 * 放った札の中のその枠の効き目を引く1枚（`heroCardIndexOf`）について1回だけ、型の口で効き目を引いて出る英雄と効き目を求める（同じ枠のほかのジョーカー・ほかの枠のジョーカーは何も出さない）。
 * 常駐の型（型の行の `resides` が `null` でない）の英雄は、効き目の行が口 `release` を持つときだけ放つ型と同じくその口を引き、持たなければ何も出ない（兵も効き目の玉も出さず、出た回数も数えない）。
 * 強さと出た兵の姿（`formId`）は出る前の状態で決まる（1回目は回数 0）。何かが残ったときだけ `heroAfterRelease` で数える。乱数は呼ばない。
 * 魅了（`toEnemy` が真）では守り・付け替え・先制・返し・束だけを強くする効き目（`rally`・`enhance`）・本人の金貨（`mint`）・つないだ札の量（`linkGain`）を捨てて兵だけを残す（守り・付け替え・返し・束だけを強くする効き目・本人の金貨・つないだ札の量の英雄は何も起きず、玉も出ない）。
 * @param {HeroState} hero その枠の英雄の状態（書き換えない）。
 * @param {number} slot 英雄の枠の番号（`card.js` の `heroSlotOf` の値）。
 * @param {import('./card.js').Card[]} cards 放った札（列の下から順）。
 * @param {HeroConfig} config 設定。
 * @param {boolean} [toEnemy] 魅了で敵につくときは `true`。
 * @param {boolean} [dropReshape] `true` なら魅了と同じく付け替えだけを捨てる（`releaseSlotHeroes` が付け替えの上下で負けた枠に使う）。本人の金貨（`mint`）とつないだ札の量（`linkGain`）は捨てないので、それを持つ効き目は玉が出て回数も数える。捨てた後に何も残らなければ玉も出さず、出た回数も数えない。
 * @returns {{ troops: HeroRelease[], effects: HeroEffectRelease[], guard: HeroGuard|null, reshape: HeroReshape|null, firstStrike: HeroFirstStrike|null, rally: HeroRally|null, enhance: HeroEnhance|null, riposte: HeroRiposte|null, mint: HeroMint|null, linkGain: HeroLinkGain|null, hero: HeroState }}
 *   出た英雄の並び・兵を出さない効き目の玉の並び・その放つで最後に出た守り・付け替え・先制・返し・束だけを強くする2つ・本人の金貨・つないだ札の量（なければ `null`）・新しい英雄の状態（何も出なければ同じオブジェクト）。
 */
export function releaseHeroes(hero, slot, cards, config, toEnemy = false, dropReshape = false) {
  const spec = heroSpecOf(config, hero.id);
  const hook = releaseHookOf(spec);
  if (hook === null) return { troops: [], effects: [], guard: null, reshape: null, firstStrike: null, rally: null, enhance: null, riposte: null, mint: null, linkGain: null, hero };
  /** @type {HeroRelease[]} */
  const troops = [];
  /** @type {HeroEffectRelease[]} */
  const effects = [];
  /** @type {HeroGuard|null} */
  let guard = null;
  /** @type {HeroReshape|null} */
  let reshape = null;
  /** @type {HeroFirstStrike|null} */
  let firstStrike = null;
  /** @type {HeroRally|null} */
  let rally = null;
  /** @type {HeroEnhance|null} */
  let enhance = null;
  /** @type {HeroRiposte|null} */
  let riposte = null;
  /** @type {HeroMint|null} */
  let mint = null;
  /** @type {HeroLinkGain|null} */
  let linkGain = null;
  let current = hero;
  const cardIndex = heroCardIndexOf(cards, slot);
  if (cardIndex >= 0) {
    const result = hook(spec, current);
    const troop = result.troop;
    const kept = toEnemy ? null : result.guard;
    const reshaped = toEnemy || dropReshape ? null : result.reshape;
    const struck = toEnemy ? null : result.firstStrike ?? null;
    const rallied = toEnemy ? null : result.rally ?? null;
    const enhanced = toEnemy ? null : result.enhance ?? null;
    const returned = toEnemy ? null : result.riposte ?? null;
    const minted = toEnemy ? null : result.mint ?? null;
    const linked = toEnemy ? null : result.linkGain ?? null;
    // 玉に見せる量（本人の金貨かつないだ札の量）
    const shown = minted ?? linked;
    if (troop) {
      troops.push({ ...troop, formId: heroFormOf(spec, current).id, cardIndex });
    } else if (kept || reshaped || struck || rallied || enhanced || returned || shown) {
      effects.push({ heroId: hero.id, cardIndex, gauge: result.gauge, toBundle: Boolean(rallied || enhanced), ...(shown ? { mint: shown.amount } : {}) });
    }
    if (troop || kept || reshaped || struck || rallied || enhanced || returned || shown) {
      if (kept) guard = kept;
      if (reshaped) reshape = reshaped;
      if (struck) firstStrike = struck;
      if (rallied) rally = rallied;
      if (enhanced) enhance = enhanced;
      if (returned) riposte = returned;
      if (minted) mint = minted;
      if (linked) linkGain = linked;
      current = heroAfterRelease(spec, current);
    }
  }
  return { troops, effects, guard, reshape, firstStrike, rally, enhance, riposte, mint, linkGain, hero: current };
}

/**
 * 英雄のいる枠ごとに `releaseHeroes` を通して、放った札から出る英雄と効き目を合わせる。枠ごとの効き目の合わせ方と、付け替えの上下の比べはここだけ。乱数は呼ばない。
 * 1. 枠の順に `releaseHeroes(hero, slot, cards, config, toEnemy)` を引く。
 * 2. 付け替え（`reshape`）が2つ以上の枠から出たら、`heroTopIndexOf` が一番大きい枠（束の上の札）の付け替えだけを残し、ほかの枠は `dropReshape` を真にして引き直す。
 *    例: 下から 聖騎士・狂戦士・聖騎士 は、聖騎士の一番上の札が上なので盾（聖騎士）の付け替えが効き、狂戦士の付け替えは効かない。負けた枠の英雄は、付け替えのほかに何も残らなければ玉も出ず、出た回数も数えない。本人の金貨（`mint`）を持つ英雄が負けたときは、`mint` が残り、玉が出て回数も数える。
 * 3. `troops`・`effects` は枠ごとの結果をつなぎ、`cardIndex` の小さい順（放った札の順）に並べ直す（`releaseSequenceOf`・`campHeroesOf`・`adjustRelease` はこの並びを読む）。
 * 4. 守り `guard`・先制 `firstStrike`・返し `riposte`・束だけを強くする `rally`・`enhance` は種類ごとに、出た枠が1つならそれ。同じ種類が2つ以上出たら（今の英雄の表では起きない）、その枠の効き目を引く札（`heroCardIndexOf`）が束の上の枠のもの。種類が違えばどちらも残る。
 * 5. 枠ごとの出た回数（と `changing`）は、その枠の英雄に書き戻した `heroes` で返す（同じ枠の札が何枚あっても1回分）。
 * 6. 本人の金貨 `mint` はどれも捨てない。残った付け替えが元のゲージを選ぶ形（`from` が `null` でない）で、本人の金貨の足す先がその元のゲージで量が 1 以上なら、兵になる分として `turnedMints` に分け（放った札の順）、その玉の `gauge` を付け替え先に替える（玉は写し。受けた値は書き換えない）。ほかは、札の位置を添えて `mints` に放った札の順で返す（`turnedMints` の分は含まない。ゲージごとに足し合わせるのは `mintGainsOf`）。
 * 7. つないだ札の量（`linkGain`）は、札の位置を添えて `linkGains` に放った札の順で並べる（区切りに足すのは `release.js` の `computeRelease`。`mints` には含まない）。
 * @param {ReadonlyArray<HeroState|null>} heroes 枠ごとの英雄の状態（空の枠は `null`。書き換えない）。
 * @param {import('./card.js').Card[]} cards 放った札（列の下から順）。
 * @param {HeroConfig} config 設定。
 * @param {boolean} [toEnemy] 魅了で敵につくときは `true`。
 * @returns {{ troops: HeroRelease[], effects: HeroEffectRelease[], guard: HeroGuard|null, reshape: HeroReshape|null, firstStrike: HeroFirstStrike|null, rally: HeroRally|null, enhance: HeroEnhance|null, riposte: HeroRiposte|null, mints: SlotMint[], turnedMints: TurnedMint[], linkGains: Array<{ cardIndex: number, amount: number }>, heroes: (HeroState|null)[] }}
 *   出た英雄の並び・兵を出さない効き目の玉の並び（どちらも放った札の順）・守り・付け替え・先制・返し・束だけを強くする2つ（なければ `null`）・金貨などのまま足す本人の分（札の位置つき。なければ空）・兵になる本人の金貨（なければ空）・つないだ札の量（札の位置と量。なければ空）・枠ごとに書き戻した英雄の状態（何も出なかった枠は同じオブジェクト）。
 */
export function releaseSlotHeroes(heroes, cards, config, toEnemy = false) {
  let results = heroes.map((hero, slot) => (hero === null ? null : releaseHeroes(hero, slot, cards, config, toEnemy)));
  const reshapeSlots = results.flatMap((result, slot) => (result !== null && result.reshape !== null ? [slot] : []));
  if (reshapeSlots.length >= 2) {
    const winner = reshapeSlots.reduce((best, slot) => (heroTopIndexOf(cards, slot) > heroTopIndexOf(cards, best) ? slot : best));
    results = results.map((result, slot) => {
      if (result === null || result.reshape === null || slot === winner) return result;
      return releaseHeroes(/** @type {HeroState} */ (heroes[slot]), slot, cards, config, toEnemy, true);
    });
  }
  /** @type {HeroRelease[]} */
  const troops = [];
  /** @type {HeroEffectRelease[]} */
  const effects = [];
  /** @type {HeroGuard|null} */
  let guard = null;
  /** @type {HeroReshape|null} */
  let reshape = null;
  /** @type {HeroFirstStrike|null} */
  let firstStrike = null;
  /** @type {HeroRally|null} */
  let rally = null;
  /** @type {HeroEnhance|null} */
  let enhance = null;
  /** @type {HeroRiposte|null} */
  let riposte = null;
  let guardAt = -1;
  let strikeAt = -1;
  let rallyAt = -1;
  let enhanceAt = -1;
  let riposteAt = -1;
  /** @type {SlotMint[]} */
  const owned = [];
  /** @type {Array<{ cardIndex: number, amount: number }>} */
  const linkGains = [];
  results.forEach((result, slot) => {
    if (result === null) return;
    troops.push(...result.troops);
    effects.push(...result.effects);
    const at = heroCardIndexOf(cards, slot);
    if (result.guard !== null && at > guardAt) {
      guard = result.guard;
      guardAt = at;
    }
    if (result.firstStrike !== null && at > strikeAt) {
      firstStrike = result.firstStrike;
      strikeAt = at;
    }
    if (result.rally !== null && at > rallyAt) {
      rally = result.rally;
      rallyAt = at;
    }
    if (result.enhance !== null && at > enhanceAt) {
      enhance = result.enhance;
      enhanceAt = at;
    }
    if (result.riposte !== null && at > riposteAt) {
      riposte = result.riposte;
      riposteAt = at;
    }
    if (result.reshape !== null) reshape = result.reshape;
    if (result.mint !== null) owned.push({ ...result.mint, cardIndex: at });
    if (result.linkGain !== null) linkGains.push({ cardIndex: at, amount: result.linkGain.amount });
  });
  // 本人の金貨の行き先は、残った付け替えが決まってから分ける
  /** @type {TurnedMint[]} */
  const turnedMints = [];
  /** @type {SlotMint[]} */
  const mints = [];
  for (const mint of owned) {
    const { cardIndex } = mint;
    if (reshape !== null && reshape.from === mint.gauge && mint.amount >= 1) {
      turnedMints.push({ heroId: mint.heroId, cardIndex, amount: mint.amount });
      const e = effects.findIndex((effect) => effect.cardIndex === cardIndex);
      effects[e] = { ...effects[e], gauge: reshape.gauge };
    } else {
      mints.push(mint);
    }
  }
  turnedMints.sort((a, b) => a.cardIndex - b.cardIndex);
  mints.sort((a, b) => a.cardIndex - b.cardIndex);
  troops.sort((a, b) => a.cardIndex - b.cardIndex);
  effects.sort((a, b) => a.cardIndex - b.cardIndex);
  linkGains.sort((a, b) => a.cardIndex - b.cardIndex);
  return {
    troops,
    effects,
    guard,
    reshape,
    firstStrike,
    rally,
    enhance,
    riposte,
    mints,
    turnedMints,
    linkGains,
    heroes: results.map((result, slot) => (result === null ? null : result.hero)),
  };
}

/**
 * 本人の金貨の並びを、ゲージごとに足し合わせる。引数は書き換えない。
 * @param {ReadonlyArray<HeroMint>} mints 本人の金貨の並び（`releaseSlotHeroes` の `mints`、兵に分けた後の残り。控えの英雄が足す金貨（`cardIndex` が `null`）も入る）。
 * @returns {Object<string, number>} ゲージ → 足す量（なければ `{}`）。
 */
export function mintGainsOf(mints) {
  /** @type {Object<string, number>} */
  const gains = {};
  for (const mint of mints) gains[mint.gauge] = (gains[mint.gauge] ?? 0) + mint.amount;
  return gains;
}

/**
 * 効き目の玉ごとに、束に効いた区切りの番号 `boostedSegments` と上がった後の精鋭の確率 `elitePercent` を付けた写しを返す（束に効いた所を求めるのはここだけ。画面・演出は読むだけ）。
 * `rally` を出した英雄の玉: ゲージが `rally.gauge` で `amount` が 1 以上の区切り。1つ以上あれば `elitePercent` は `status[rally.gauge].percent`、なければ `null`。
 * `enhance` を出した英雄の玉: `heroBonus` が 1 以上の区切り（`elitePercent` は `null`）。ほかの玉は空の並びと `null`。
 * 本人の金貨が兵になった玉とつないだ札の量の玉（`segments` に `mintCard` がその玉の `cardIndex` の区切りがある玉）には、その区切りの番号 `mintSegment` を付け、玉の `gauge` と `mint` をその区切りのゲージと量にそろえる（区切りが `split` を持てば `mint` は分ける前の量 `split.total`。ほかの玉にはキーを付けない。演出はこの番号で兵の精鋭・消えた数を読む）。
 * `hired` があれば、追加の兵の玉（`cardIndex: null`・`recruits`＝追加の兵の数・`mintSegment`）を並びの最後に足す（束に効かないので `boostedSegments` は空）。
 * `bonus` があれば、足す金貨の玉（`cardIndex: null`・`mint`＝足す量）を並びの最後に足す（区切りがないので `mintSegment` は持たない）。
 * どの玉がどの効き目かは `heroId` の突き合わせで決める（決まった識別子では分岐しない）。引数は書き換えない。乱数は呼ばない。
 * @param {readonly HeroEffectRelease[]} effects 兵を出さない効き目の玉の並び（`releaseSlotHeroes` の `effects`）。
 * @param {HeroRally|null} rally 束の精鋭の確率を上げる効き目（`releaseSlotHeroes` の `rally`）。
 * @param {HeroEnhance|null} enhance 束の札ごとの兵を増やす効き目（`releaseSlotHeroes` の `enhance`）。
 * @param {ReadonlyArray<{ gauge: string, amount: number, heroBonus?: number, mintCard?: number, split?: { total: number } }>} segments 区切りの並び（`computeRelease` の結果（付け替え・つないだ札の分の取り出し・金貨を兵に分けた後））。
 * @param {Readonly<Object<string, { percent: number }>>} status ゲージごとの精鋭の状態（`rally` を足した後の値）。
 * @param {{ heroId: string, segment: number }|null} [hired] 追加の兵（`releaseMuster.js` の `musterRelease` の値。省くと `null`）。
 * @param {{ heroId: string, gauge: string, amount: number }|null} [bonus] 足す金貨（`releaseMuster.js` の `applyCoinHero` の値。省くと `null`）。
 * @returns {BoostedEffectRelease[]} 効き目の玉の写し（並びは `effects` と同じ。追加の兵の玉・足す金貨の玉は最後）。
 */
export function releaseEffectsOf(effects, rally, enhance, segments, status, hired = null, bonus = null) {
  const indexesWhere = (test) => segments.flatMap((segment, i) => (test(segment) ? [i] : []));
  const balls = effects.map((source) => {
    const at = segments.findIndex((segment) => segment.mintCard === source.cardIndex);
    const effect = at < 0 ? source : { ...source, gauge: segments[at].gauge, mint: segments[at].split?.total ?? segments[at].amount, mintSegment: at };
    if (rally !== null && effect.heroId === rally.heroId) {
      const boostedSegments = indexesWhere((segment) => segment.gauge === rally.gauge && segment.amount >= 1);
      return { ...effect, boostedSegments, elitePercent: boostedSegments.length > 0 ? status[rally.gauge].percent : null };
    }
    if (enhance !== null && effect.heroId === enhance.heroId) {
      return { ...effect, boostedSegments: indexesWhere((segment) => (segment.heroBonus ?? 0) >= 1), elitePercent: null };
    }
    return { ...effect, boostedSegments: [], elitePercent: null };
  });
  if (hired !== null) {
    const { gauge, split } = segments[hired.segment];
    balls.push({ heroId: hired.heroId, cardIndex: null, gauge, toBundle: false, recruits: split.total, mintSegment: hired.segment, boostedSegments: [], elitePercent: null });
  }
  if (bonus !== null) {
    balls.push({ heroId: bonus.heroId, cardIndex: null, gauge: bonus.gauge, toBundle: false, mint: bonus.amount, boostedSegments: [], elitePercent: null });
  }
  return balls;
}

/**
 * 放った札の順に、区切りの最初の札・英雄の札・兵を出さない効き目の玉の札を並べる（演出が玉の並びに使う。演出は数え直さない）。
 * 区切りは `segments[s].cards.length` 枚（つないだジョーカーは区切りの札に数えず、英雄の札として扱う）ずつ数えて進み、札を持たない区切り（つないだジョーカーだけの区切りや、`detachLinks` が取り出した区切り）は玉にしないので飛ばす（その量は効き目の玉（`mintSegment`）が見せる）。
 * 札を持たない効き目の玉（`cardIndex` が `null`。追加の兵の玉・足す金貨の玉）は、札の並びの後ろに並びの順で足す。
 * 同じ枠の2枚目のジョーカーや、兵も効き目も残らなかったジョーカー（魅了で守り・付け替え・返し・束だけを強くする効き目が捨てられた英雄や、放っても何も出ない常駐の型の英雄など）は飛ばす。
 * @param {import('./card.js').Card[]} cards 放った札（列の下から順）。
 * @param {Array<{ gauge: string, cards: Array<*>, converted?: { gauge: string } }>} segments 区切りの並び（`computeRelease` の結果（付け替えと、つないだ札の分の取り出しの後）。行き先が変わった区切りは `convertRelease` の `converted` を持ち、玉は `converted.gauge` へ飛ぶ）。
 * @param {HeroRelease[]} troops 出た英雄の並び。
 * @param {HeroEffectRelease[]} [effects] 兵を出さない効き目の玉の並び。
 * @returns {ReleasePart[]} 放った札の順の区切りと英雄と効き目の玉。
 */
export function releaseSequenceOf(cards, segments, troops, effects = []) {
  /** @type {ReleasePart[]} */
  const parts = [];
  let s = -1;
  let remaining = 0;
  cards.forEach((card, i) => {
    if (isJoker(card)) {
      const k = troops.findIndex((troop) => troop.cardIndex === i);
      if (k >= 0) {
        parts.push({ type: 'hero', index: k, gauge: troops[k].gauge });
        return;
      }
      const e = effects.findIndex((effect) => effect.cardIndex === i);
      if (e >= 0) parts.push({ type: 'effect', index: e, gauge: effects[e].gauge });
      return;
    }
    if (remaining === 0) {
      s += 1;
      while (segments[s] && segments[s].cards.length === 0) s += 1;
      if (!segments[s]) return;
      parts.push({ type: 'segment', index: s, gauge: segments[s].converted?.gauge ?? segments[s].gauge });
      remaining = segments[s].cards.length;
    }
    remaining -= 1;
  });
  effects.forEach((effect, e) => {
    if (effect.cardIndex === null) parts.push({ type: 'effect', index: e, gauge: effect.gauge });
  });
  return parts;
}

/**
 * 陣地の英雄のうち、攻撃が敵の守りを抜ける兵の強さの合計と英雄の識別子を求める。抜ける兵を決めるのはここだけ（英雄の識別子で分岐しない。設定の `effect` が `HERO_PIERCE_EFFECTS` にあるか）。
 * 陣地の英雄の項目は増やさず、そのつど表から引く（保存の形を変えない）。引数は書き換えない。
 * @param {readonly HeroTroop[]} heroTroops 陣地の英雄。
 * @param {HeroConfig['heroes']} heroes 英雄の種類の表（`RULES.heroes`）。
 * @returns {{ total: number, heroIds: string[] }|null} `total` は抜ける兵の強さの合計、`heroIds` はその英雄の識別子（重なりなし）。抜ける兵がいなければ `null`。
 * @throws {Error} 表にない識別子のとき。
 */
export function heroPierceOf(heroTroops, heroes) {
  const piercing = heroTroops.filter((troop) => HERO_PIERCE_EFFECTS.includes(heroSpecOf(/** @type {HeroConfig} */ ({ heroes }), troop.heroId).effect));
  if (piercing.length === 0) return null;
  return {
    total: piercing.reduce((sum, troop) => sum + troop.power, 0),
    heroIds: [...new Set(piercing.map((troop) => troop.heroId))],
  };
}

/**
 * 陣地の英雄のうち、敵の攻撃を先頭で受け止める兵の強さの合計と姿の識別子を求める。受け止める兵を見分けるのはここだけ（英雄の識別子で分岐しない。出たときの姿の `bulwark` が真か）。
 * 陣地の英雄の項目は増やさず、そのつど表から引く（保存の形を変えない）。引数は書き換えない。
 * @param {readonly HeroTroop[]} heroTroops 陣地の英雄。
 * @param {HeroConfig['heroes']} heroes 英雄の種類の表（`RULES.heroes`）。
 * @returns {{ total: number, formIds: string[] }|null} `total` は受け止める兵の強さの合計、`formIds` はその姿の識別子（重なりなし）。受け止める兵がいなければ `null`。
 * @throws {Error} 表にない識別子のとき。
 */
export function heroBulwarkOf(heroTroops, heroes) {
  const bulwarks = heroTroops.filter((troop) => heroSpecOf(/** @type {HeroConfig} */ ({ heroes }), troop.heroId).forms?.[troop.formId]?.bulwark === true);
  if (bulwarks.length === 0) return null;
  return {
    total: bulwarks.reduce((sum, troop) => sum + troop.power, 0),
    formIds: [...new Set(bulwarks.map((troop) => troop.formId))],
  };
}

/**
 * 剣のゲージから、先頭で受け止める兵の分を除いたゲージの値を返す（受け止める兵を、剣で受ける兵に数えないときに使う）。引数は書き換えない。
 * @param {{ attack: number, defense: number, heal: number }} gauges 陣地のゲージの値。
 * @param {{ total: number }|null} bulwark `heroBulwarkOf` の値。
 * @returns {{ attack: number, defense: number, heal: number }} `attack` から `bulwark.total` を引いた（0 より小さくしない）写し。`bulwark` が `null` なら渡された `gauges` そのもの。
 */
export function gaugesBesideBulwark(gauges, bulwark) {
  if (bulwark === null) return gauges;
  return { ...gauges, attack: Math.max(0, gauges.attack - bulwark.total) };
}

/**
 * 英雄の並びを精鋭の状態に足す形にする（`addElites` に渡す形）。
 * @param {readonly HeroTroop[]} troops 英雄の並び。
 * @returns {{ counts: Object<string, number>, extra: Object<string, number> }} ゲージごとの英雄の数と Σ(強さ − 1)。
 */
export function heroElitesOf(troops) {
  /** @type {Object<string, number>} */
  const counts = {};
  /** @type {Object<string, number>} */
  const extra = {};
  for (const troop of troops) {
    counts[troop.gauge] = (counts[troop.gauge] ?? 0) + 1;
    extra[troop.gauge] = (extra[troop.gauge] ?? 0) + (troop.power - 1);
  }
  return { counts, extra };
}

/**
 * ゲージごとの英雄1体ずつの強さ（並びの順）を返す。
 * @param {readonly HeroTroop[]} troops 英雄の並び。
 * @returns {Object<string, number[]>} ゲージ → 強さの並び。
 */
export function heroPowersByGauge(troops) {
  /** @type {Object<string, number[]>} */
  const powers = {};
  for (const troop of troops) (powers[troop.gauge] ??= []).push(troop.power);
  return powers;
}

/**
 * そのゲージの英雄を除いた新しい並びを返す。
 * @param {readonly HeroTroop[]} troops 英雄の並び（書き換えない）。
 * @param {string} gauge 除くゲージの識別子。
 * @returns {HeroTroop[]} そのゲージを除いた並び。
 */
export function withoutHeroTroopsOf(troops, gauge) {
  return troops.filter((troop) => troop.gauge !== gauge);
}

/**
 * 放った英雄を陣地へ足す値を求める。放った英雄を陣地へ足す値を求めるのはここだけ（`Game.releaseColumn` は返った値を入れるだけ）。
 * 引数は書き換えない。
 * @param {readonly HeroRelease[]} released 放った英雄（`releaseSlotHeroes` の `troops`）。
 * @param {readonly HeroRelease[]} keptHeroes 補正の後に残った英雄。
 * @param {readonly boolean[]|null} vanishedHeroes `released` と同じ並びの消えたかの真偽（`null` は何も消えていない）。
 * @returns {{ gains: Object<string, number>, elites: { counts: Object<string, number>, extra: Object<string, number> }, troops: HeroTroop[], results: Array<HeroRelease & { vanished: boolean }> }}
 *   `gains` はゲージごとの強さの合計、`elites` は精鋭に足す形、`troops` は陣地の英雄に足す並び、`results` は結果の英雄。
 */
export function campHeroesOf(released, keptHeroes, vanishedHeroes) {
  /** @type {Object<string, number>} */
  const gains = {};
  for (const troop of keptHeroes) gains[troop.gauge] = (gains[troop.gauge] ?? 0) + troop.power;
  return {
    gains,
    elites: heroElitesOf(keptHeroes),
    troops: keptHeroes.map((troop) => ({
      heroId: troop.heroId,
      gauge: troop.gauge,
      power: troop.power,
      formId: troop.formId,
    })),
    results: released.map((troop, k) => ({ ...troop, vanished: vanishedHeroes?.[k] ?? false })),
  };
}

/**
 * 値がプレーンなオブジェクトで、キーがちょうど `keys` か。
 * @param {unknown} value 確かめる値。
 * @param {string[]} keys 期待するキー。
 * @returns {boolean} 合えば `true`。
 */
export function hasExactKeys(value, keys) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return false;
  const actual = Object.keys(value);
  return actual.length === keys.length && keys.every((key) => actual.includes(key));
}

/**
 * 値が選んでいる英雄の状態の形か確かめる（例外を投げない）。
 * @param {unknown} value 確かめる値。
 * @param {Pick<HeroConfig, 'heroes'>} config 設定。
 * @returns {boolean} キーがちょうど4つで、`id` が表のキー、`level` が 1 以上の整数、`appearances` が 0 以上の整数、`changing` が真偽で、ありうる形（`heroForms.js` の `isChangingShape`）なら `true`。
 */
export function isHeroState(value, config) {
  if (!hasExactKeys(value, ['id', 'level', 'appearances', 'changing'])) return false;
  const { id, level, appearances, changing } = /** @type {{ id: unknown, level: unknown, appearances: unknown, changing: unknown }} */ (value);
  return (
    typeof id === 'string' &&
    Object.hasOwn(config.heroes, id) &&
    Number.isInteger(level) &&
    /** @type {number} */ (level) >= 1 &&
    Number.isInteger(appearances) &&
    /** @type {number} */ (appearances) >= 0 &&
    typeof changing === 'boolean' &&
    isChangingShape(config.heroes[id], /** @type {HeroState} */ (value))
  );
}

/**
 * 値が陣地の英雄の並びの形か確かめる（例外を投げない）。
 * @param {unknown} value 確かめる値。
 * @param {Pick<HeroConfig, 'heroes'> & { gauges: readonly string[] }} config 設定。
 * @returns {boolean} 配列で、各要素がキーちょうど `heroId`・`gauge`・`power`・`formId`（表のキー・ゲージのどれか・1 以上の整数・その英雄が取りうる姿）なら `true`。
 */
export function isHeroTroops(value, config) {
  if (!Array.isArray(value)) return false;
  return value.every((item) => {
    if (!hasExactKeys(item, ['heroId', 'gauge', 'power', 'formId'])) return false;
    const { heroId, gauge, power, formId } = item;
    return (
      typeof heroId === 'string' &&
      Object.hasOwn(config.heroes, heroId) &&
      typeof gauge === 'string' &&
      config.gauges.includes(gauge) &&
      Number.isInteger(power) &&
      power >= 1 &&
      typeof formId === 'string' &&
      heroFormIdsOf(config.heroes[heroId], heroId).includes(formId)
    );
  });
}

/**
 * 陣地の英雄が精鋭の状態に収まるか確かめる（ゲージごとに英雄の数 ≤ 精鋭の数、Σ(強さ − 1) ≤ 上振れ）。例外を投げない。
 * @param {readonly HeroTroop[]} troops 陣地の英雄。
 * @param {Object<string, { count: number, extra: number }>} elites ゲージごとの精鋭の状態。
 * @returns {boolean} 収まれば `true`。
 */
export function heroTroopsFitElites(troops, elites) {
  const { counts, extra } = heroElitesOf(troops);
  for (const gauge of Object.keys(counts)) {
    const elite = elites?.[gauge];
    if (!elite) return false;
    if (counts[gauge] > elite.count || extra[gauge] > elite.extra) return false;
  }
  return true;
}
