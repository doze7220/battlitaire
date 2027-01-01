/**
 * 責務: 盤面（一番上の帯・戦闘の段・最上部のゲージ・行動のゲージの帯・ソリティアの段）とタイトル画面・遊び方の画面の画面配置を一手に持ち、座標から「何に当たるか」を求める。
 * 敵・城・兵の見え方と予告の札の値は js/looks/ から読み、敵ごとの配置の組み立ては enemyFigures.js・hordePlaces.js・minionPlaces.js・siegePlaces.js・burrowPlaces.js に任せる。
 * ルール層は import せず、数の情報は引数で受け取る。状態は変えない。背景の倍率は actBackdrop.js から得る。campSlots.js は R2 列の式を味方の兵と共有するため import する。英雄の説明の窓と敵のせりふの吹き出しの配置の組み立ては heroTipLayout.js・enemyLineLayout.js に任せる。
 */

import { SIDES, sidePointX } from './spriteView.js';
import { backdropFitScale } from './actBackdrop.js';
import { bandSlot, campSlot } from './campSlots.js';
import { createEnemyFigures } from './enemyFigures.js';
import { createHordePlaces } from './hordePlaces.js';
import { createSiegePlaces } from './siegePlaces.js';
import { createBurrowPlaces } from './burrowPlaces.js';
import { createFigureBands, createMinionPlaces, isMinionInFront } from './minionPlaces.js';
import { handSlotRects } from './handLayout.js';
import { createDefeatLayout } from './defeatLayout.js';
import { createHeroTipLayout } from './heroTipLayout.js';
import { createEnemyLineLayout } from './enemyLineLayout.js';
import { scaledTopLeft, scaledX } from './figureScale.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';
import { INTENT_LOOKS } from '../looks/intentLooks.js';

/**
 * 矩形。
 * @typedef {Object} Rect
 * @property {number} x 左端
 * @property {number} y 上端
 * @property {number} w 幅
 * @property {number} h 高さ
 */

/**
 * 列1本の配置。
 * @typedef {Object} ColumnLayout
 * @property {number} x 左端
 * @property {number} y 領域の上端
 * @property {number} w 幅（カードの幅）
 * @property {number} h 領域の高さ
 * @property {number} step カードの重ねのずらし幅
 * @property {number} cardW カードの幅
 * @property {number} cardH カードの高さ
 * @property {number} slotW 列1本の受け持つ横幅（左右の余白を除いた幅を列の数で割った値。4本で 170、5本で 136。「混乱！」の文字の最大の幅の上限）
 */

/**
 * 放つ束の合計（1つの列分。放つボタンのすぐ上）の配置。
 * @typedef {Object} ReleaseForecastLayout
 * @property {Rect} plate 下地の板
 * @property {Array<{ iconX: number, numberRight: number, y: number }>} cells 2行2列の4つの所（左上・右上・左下・右下の順。アイコンの中心 x・数字の右端 x・中心 y）
 */

/**
 * 行動のゲージの配置（戦闘の段とソリティアの段の間の帯。押せない）。
 * @typedef {Object} ActionGaugeLayout
 * @property {Rect} band 帯（`sections.actionBar`）
 * @property {(count: number) => Rect[]} blocksFor 帯の中に `count` 個のブロックを左から並べた矩形の並びを返す純粋な関数（呼ぶたびに作り、覚えない。0 以下なら空。個数はそのターンの基本の行動回数で、描くたびにゲームから決まる）
 * @property {{x: number, y: number, size: number, statusGap: number}} label 帯の上の「ACTION POINT」のラベル（x は左端、y は中心、size は文字の大きさ px、statusGap はラベルと右の強化の表示の間 px）
 */

/**
 * 画面の最上部のゲージ（城と敵の HP・敵の名前と「激昂」・戦闘ごとの TURN の番号）の配置。
 * @typedef {Object} TopGaugeLayout
 * @property {Rect} castleBar 城の HP ゲージ（右端が根元）
 * @property {Rect} enemyBar 敵の HP ゲージ（左端が根元）
 * @property {{ x: number, y: number }} castleValue 城の HP の数字の左端・中心 y
 * @property {{ x: number, y: number }} enemyValue 敵の HP の数字の右端・中心 y
 * @property {{ x: number, y: number, maxW: number }} enemyName 敵の名前とレベルの左端・中心 y・最大の幅（敵の HP ゲージの下）
 * @property {Rect} siegeBar 攻城兵器の HP ゲージ（右上の敵の予告の下。`createBattleLayout` が `BattleLayout.intentBottom` から `SIEGE_GAUGE_GAP_Y` 下を渡す。左端が根元。兵器があるときだけ描く）
 * @property {{ x: number, y: number }} siegeText 攻城兵器の HP の文字の右端・中心 y（右詰め）
 * @property {{ x: number, y: number }} rage 「激昂」の文字の右端・中心 y（敵の HP ゲージの下）
 * @property {{ x: number, y: number }} phaseLabel 「PHASE」の中心
 * @property {{ x: number, y: number }} phaseValue 戦闘ごとの TURN の番号の中心
 * @property {Rect} turnBox 「TURN」と番号を囲む区画の見た目の矩形（中央にそろえる）
 * @property {Rect} turnHit 「TURN」の区画の押せる範囲（`turnBox` より広い。中央にそろえる）
 */

/**
 * 捨て札の重なりの形。
 * @typedef {Object} DiscardStackLayout
 * @property {number} step 下の札を1枚ごとに上へずらす幅（山札の裏の札の重なりと同じ）
 * @property {number} room 重なりに使える高さ（1枚ごとの幅の合計がこれを超えたら詰める）
 * @property {Rect} count 枚数の板（一番上の札の下寄りの中央）
 */

/**
 * 金貨のゲージの配置（行動のゲージの帯の中の、行動のゲージのすぐ下。押せない）。
 * @typedef {Object} CoinGaugeLayout
 * @property {Rect} bar ゲージ全体（金貨の玉の飛ぶ先はこの中心）
 * @property {Rect[]} blocks ブロックの矩形（先頭が左端。`coinBlockCount` 個。0 以下なら空）
 * @property {{ x: number, y: number }} label 「GOLD」のラベルの左端 x・中心 y（先頭のブロックに重ねて左寄せで描く）
 * @property {function(number): Rect} badge 右端から数えて i 番目の満タンのバッジの矩形（最後のブロックに重なる。i がいくつでも返す）
 * @property {{ x: number, y: number }} badgeCount バッジを丸1つにまとめたときの数字「×N」の右端 x・中心 y（右端の丸 `badge(0)` の左。右寄せで描く）
 */

/**
 * 控えの配置。
 * @typedef {Object} HandLayout
 * @property {Rect} area 控えの場所（上の行の控え1枠分の矩形。1枠のときの枠の矩形）
 * @property {function(number): Rect[]} slotsFor 控えの枠の数から、各枠の矩形（枠の番号順＝奥 → 手前。1枠は `area` の写し、2枠以上は縮めて斜めに重ねる。`handLayout.js` の `handSlotRects`）
 */

/**
 * 山札の裏の札の重なりの形。
 * @typedef {Object} DeckStackLayout
 * @property {number} step 裏の札の重ねのずらし幅（表の札の上へ1枚ごとに上へずらす px）
 * @property {number} maxCards 裏の札を重ねて描く最大の枚数（重なりの場所の高さ = step × maxCards）
 * @property {number} peekStep 持ち上げた札（山札の2枚目以降）を1枚ごとに上へずらす px
 */

/**
 * 当たり判定の結果。
 * `index` は山札・控えの枠・列・放つボタンの番号（'releaseAll'＝総攻撃のバーは 1 つだけなので常に 0）。`cardIndex` は列のときだけ意味を持ち、
 * 当たった列のカードの番号（下から数える。どのカードにも当たらなければ null）。
 * @typedef {{ kind: 'deck'|'hand'|'column'|'release'|'releaseAll', index: number, cardIndex?: (number|null) }} Hit
 */

/**
 * 戦闘の段での兵の配置。陣地は兵の足元の中心が入る矩形で、兵1体の大きさ・当たる位置・落ちて消える y を持つ。
 * @typedef {Object} TroopLayout
 * @property {number} size 兵の大きさ（直径）
 * @property {{ attack: Rect, defense: Rect, heal: Rect, enemy: Rect, enemyGuard: Rect, flame: Rect }} camps 役割ごとの陣地（enemy＝群れの敵の攻撃の兵、enemyGuard＝群れの敵の守りの兵、flame＝ブレスの炎）
 * @property {Object<string, Rect[]>} campBands 陣地の名前 → 帯の並び（帯を持つ陣地の家は `bandSlot` で決まる。帯を持つ陣地は `camps` に持たない。minion＝子の待つ場所の上下の帯で、子を持つ敵との攻防だけ）
 * @property {number} blockStepX 相打ちの相手が前へ踏み出す距離
 * @property {number} contactGap 相打ちでぶつかる2体の間隔（大きな体の敵は、体の大きさの差の半分だけ広げる）
 * @property {number} attackAdvanceX 相打ちの相手のいない攻撃の兵が進む距離
 * @property {number} enemyAdvanceX 相打ちにならない敵兵が左へ進む距離
 * @property {number} bulwarkX 先頭で受け止める勇者が立つ x（`BATTLE_STAGE_LOOKS.troops.bulwark.x`）
 * @property {function(number): Array<{ x: number, y: number }>} bulwarkPosts 先頭で受け止める勇者 count 体が立つ足元の点の並び（上から順。x は `bulwarkX`、y は基準の線を中央にした並び。毎回新しい配列。count が 0 以下なら空。立つ所を決めるのはここだけ）
 * @property {number} fieldTop 兵の足元の範囲（陣地と攻防の演出で兵が動く範囲）の上端の y
 * @property {number} fieldBottom 兵の足元の範囲の下端の y（groundY）
 * @property {number} contactTop 兵が城・敵に当たる・城に入るときの足元の y の上端（兵の足元の範囲の中央から `BATTLE_STAGE_LOOKS.troops.contactHalfH` 上。陣地での高さの割合のまま、この範囲へ縮めて当てる）
 * @property {number} contactBottom 兵が城・敵に当たる・城に入るときの足元の y の下端（兵の足元の範囲の中央から `BATTLE_STAGE_LOOKS.troops.contactHalfH` 下。陣地での高さの割合のまま、この範囲へ縮めて当てる）
 * @property {number} castleHitX 城に当たる位置の x（城の置き場所の x `castlePlace.x`。敵の側の兵・炎・襲う子と、体ごと突進する敵の絵の原点が、ここまで走り込む）
 * @property {number} offscreenX 敵の側の兵が現れる・帰る画面の外の x（段の右端 + 兵の大きさ。大きな体の敵は、その大きさ）
 * @property {Rect} castleHitArea 城の打撃のヒットマークを出す範囲（城の枠の内側）
 * @property {number} guardHitX 守りのドームの右の縁の x（兵が当たる高さの中央 `(contactTop + contactBottom) / 2` での楕円の縁。守りで防いだ敵の兵が止まる位置）
 * @property {Rect} guardHitArea 守りのドームの縁の当たりの範囲（防いだ打撃のヒットマーク・兵器の石が着く所。`castleHitArea` と同じ高さで、右端が `guardHitX`）
 * @property {{ x: number, y: number }} archerHome 城の弓兵の足元の点（凍結。城の枠と `BATTLE_STAGE_LOOKS.castle.archer` で決まる。攻防の名簿の弓兵の兵の家。`BattleLayout.castleArcher` の下端中央）
 * @property {ReadonlyArray<{ x: number, y: number }>} bowmenHomes 金貨が換わった弓兵の足元の点の並び（凍結。`BattleLayout.castleBowmen.homes` と同じ並び。多くても `BATTLE_STAGE_LOOKS.castle.bowmen.max` 個。攻防の演出で城に立つ弓兵の家）
 * @property {ReadonlyArray<{ x: number, y: number }>} trapHomes 金貨が換わった罠を置く点の並び（凍結。`BattleLayout.castleTraps.homes` と同じ並び。多くても `BATTLE_STAGE_LOOKS.castle.traps.max` 個）
 * @property {number} castleEntryX 修理の兵・帰る兵が城に入って消える位置の x（城の置き場所の x `castlePlace.x`）
 * @property {number} fallOutY 落ちる兵の足元がこれより下に来たら消える y（描く大きさが `size` より大きい兵は、その差だけ下へ延ばす）
 * @property {Object<string, number>} kindSizes 兵の種類 → 描く大きさ（直径。表にない種類・標準は空で、配置の兵の大きさのまま。子を持つ敵との攻防だけ minion・minionBorn）
 */

/**
 * 一番上の帯（スコアと歯車）の配置。
 * @typedef {Object} StatusBandLayout
 * @property {Rect} band 帯
 * @property {{ x: number, y: number }} scoreLabel スコアの見出しの左端・中心 y
 * @property {{ x: number, y: number }} scoreValue スコアの数字の左端・中心 y
 * @property {{ x: number, y: number, size: number }} gear 歯車の中心と大きさ（歯の先までの直径）
 * @property {Rect} gearHit 歯車の押せる範囲（見た目より広い。画面の右上の角から敵の HP ゲージの下端まで）
 */

/**
 * 敵の予告の枠の置き場所と大きさ（右上。「TURN」の区画と敵の名前の下。敵の位置・絵の動きによらない）。
 * メイン予告の札とサブ行動予告（数え下ろし・「全回復まで」・「発動まで」の文字とメイン以外の札）を、右から左へ1段に並べる。
 * @typedef {Object} IntentPanelLayout
 * @property {number} right 1枚目の札の右端の x（段の右端）
 * @property {number} left 段の左端の限り（人数の表示の枠の右。ここまでに入りきらなければ `intentView.js` が縮める）
 * @property {number} top 札の上端の y
 * @property {number} h 札の高さ
 * @property {number} padX 枠の左右の余白（人数の表示と同じ）
 * @property {number} iconW 絵の大きさ（四方。人数の表示と同じ）
 * @property {number} gap 絵と文字の間（人数の表示と同じ）
 * @property {number} sideGap 同じ枠の中の側と側の間（攻撃の側と防御の側）
 * @property {number} cardGap 札や文字の板どうしの間
 * @property {number} noteH サブ行動予告に出す文字の板の高さ
 * @property {number} notePadX サブ行動予告に出す文字の板の左右の余白
 * @property {number} noteMaxW サブ行動予告に出す文字の最大の幅
 */

/**
 * 最上段（戦闘）の配置。クオータービュー（斜め上から見下ろした地面。地面は回さず、左に城、右に敵。
 * 兵の陣地は右から防御 → 城 → 攻撃 → 修理の並び）。
 * @typedef {Object} BattleLayout
 * @property {Rect} area 段全体
 * @property {number} groundY 地面の下端の y（兵の足元の範囲の下端。兵を奥と手前に分けて描く境目）
 * @property {Rect} castle 城の枠（足元を下端の中央に置く矩形）
 * @property {{ x: number, y: number }} castlePlace 城の絵の原点の画面の位置（凍結。x は城の置き場所 `BATTLE_STAGE_LOOKS.castle.cx`、y は基準の線 `lineY`。`battleStageView.js` がこの点に城の絵を描く）
 * @property {{ cx: number, baseY: number, rx: number, ry: number }} castleGuard 城の守りのドームの楕円（凍結。`cx` は城の枠の中心の x、`baseY` は城の枠の下端、`rx`・`ry` は横・縦の半径。上半分を描く。描く側（守りの印）と動く側（防いだ段の当たりの位置 `troops.guardHitX`・`guardHitArea`）が同じ値を読む）
 * @property {{ x: number, y: number }} castleRiposte 返す印の丸の中心（凍結。城の絵の原点 `castlePlace` と `BATTLE_STAGE_LOOKS.castleRiposte` のずらし量で決まる。`castleRiposteView.js` が描く）
 * @property {Rect} castleArcher 城の弓兵の絵の矩形（凍結。大きさは兵の大きさ `troops.size`（四方）、下端が足元 `troops.archerHome`。段取りの間に `castleArcherView.js` が描く）
 * @property {Readonly<{ homes: ReadonlyArray<{ x: number, y: number }>, label: { x: number, y: number } }>} castleBowmen 金貨が換わった弓兵の体の足元の点の並びと、人数の数字の右端と中心の高さの点（凍結。城の絵の原点 `castlePlace` と `BATTLE_STAGE_LOOKS.castle.bowmen` のずらし量で決まる。家は先頭から多くても `max` 個。`castleBowmenView.js` が描く）
 * @property {Readonly<{ homes: ReadonlyArray<{ x: number, y: number }>, label: { x: number, y: number } }>} castleTraps 金貨が換わった罠の接地面の中央の点の並びと、数の数字の中心の点（凍結。城の絵の原点 `castlePlace` と `BATTLE_STAGE_LOOKS.castle.traps` のずらし量で決まる。家は先頭から多くても `max` 個。`castleTrapView.js` が描く）
 * @property {Object<string, import('./enemyFigures.js').EnemyFigure>} enemyFigures 敵の種類の識別子 → 敵の絵の配置（凍結。絵を持たない敵は含まれない）
 * @property {StatusBandLayout} statusBand 一番上の帯（スコアと歯車）の配置。戦闘の段 `area` のすぐ上
 * @property {{ x: number, y: number }} castleBarrierCount 城の結界の量の数字の右端と中心の高さ（凍結。守りのドーム `castleGuard` の左の肩の外側で、左上の人数の表示より下。`castleBarrierView.js` が描く）
 * @property {TopGaugeLayout} topGauges 画面の最上部のゲージ（城と敵の HP・敵の名前とレベル・戦闘ごとの TURN の番号）の配置
 * @property {IntentPanelLayout} intentPanel 敵の予告の枠の置き場所と大きさ（右上。敵の位置・絵の動きによらない）
 * @property {number} intentBottom 右上の敵の予告の段の下端の y（`intentPanel` の `top + h`。求めるのは `createBattleLayout` だけ）。予告の下に置く表示（攻城兵器の HP ゲージ・「魅了！」の文字）はこれより下に出す。
 * @property {TroopLayout} troops 兵の配置
 * @property {{ box: Rect, iconSize: number, items: Array<{ iconX: number, iconY: number, textX: number, textY: number }> }} troopCounter 人数の表示の配置（枠・アイコンの大きさ・攻撃・防御・修理の順の各項目のアイコン中心と文字の左端・中心 y）
 * @property {import('./defeatLayout.js').DefeatLayout} defeat 敵を倒したときの案内の配置（「〜を倒した！」・内訳の格子・合計・「タップで次へ」の位置。`defeatLayout.js` の `createDefeatLayout`）
 * @property {function(number, Rect): Rect[]} shieldRects シールドマーク count 個の矩形（body の矩形の中の格子。最後の行は中央にそろえる）
 * @property {Readonly<Record<string, import('./siegePlaces.js').SiegePlace>>} siegePlaces 兵器を持つ敵の種類の識別子 → 兵器の絵の配置（凍結。兵器を持たない敵は含まれない）
 * @property {Readonly<Record<string, import('./burrowPlaces.js').BurrowPlace>>} burrowPlaces 穴掘りを持つ敵の種類の識別子 → 穴掘りの配置（凍結。待つ家・城の前の穴の家・剣が当たって止まる x。穴掘りを持たない敵は含まれない）
 * @property {Object<string, import('./hordePlaces.js').HordePlace>} hordePlaces 群れの敵の種類の識別子 → 体の大きさと並ぶ場所（凍結。帯で並べる敵は `bands`・`front` を持ち `area` は null。焼き付けの大きさに troopView.js が読む）
 * @property {function(string, number): Array<{ x: number, footY: number, size: number, front: boolean }>} hordeSlots 群れの敵（識別子）の兵 count 体の並び（番号の順。x は中心、footY は足元の y、size はその敵の体の大きさ、front は絵の手前に描くか（帯で並べる敵の下の帯だけ真）。その敵の群れの足元の範囲の中の R2 列、帯で並べる敵は親の絵の上下の帯の家。表にない識別子は Error）
 * @property {Object<string, import('./minionPlaces.js').MinionPlace>} minionPlaces 子を持つ敵の種類の識別子 → 子の大きさと待つ場所の帯・絵の手前の範囲・生まれ出る位置（凍結。焼き付けの大きさに troopView.js が読む）
 * @property {function(string, number): Array<{ x: number, footY: number, size: number, front: boolean }>} minionSlots 子を持つ敵（識別子）の子 count 匹の並び（番号の順。x は中心、footY は足元の y、size は子の大きさ、front は絵の手前に描くか。上下の帯の家（偶数番が上・奇数番が下）で、番号だけで決まり数によらない。count が 0 以下なら空。表にない識別子は Error）
 * @property {function(string): TroopLayout} troopsFor その敵（識別子）との攻防で使う兵の配置（群れの配置も子の陣地も持たない敵・標準の敵は `troops` そのもの。子を持つ敵は子の陣地 `campBands.minion` と大きさを足した写し）
 * @property {import('./enemyLineLayout.js').EnemyLineLayout} enemyLine 敵のせりふの吹き出しの配置（中心 x は絵の敵の置き場所 `BATTLE_STAGE_LOOKS.enemy.cx`。敵の絵の動きによらない）
 * @property {number} rageMarkSize 怒りマークの大きさ（絵の範囲（60 四方）の一辺の画面の px。`BATTLE_STAGE_LOOKS.rageMark.size`）
 * @property {function(string, ('figure'|'horde'), number): ({ x: number, y: number }|null)} rageMarkCenter 怒りマークの中心（敵の種類の識別子・付ける体・体の倍率から。`'figure'` は縮んだ体の枠の前の上の角（右向きの絵の右上。敵の側で画面の左上）から内側へ、`'horde'` は群れの体が入る範囲の左上（体の数によらない）に `BATTLE_STAGE_LOOKS.rageMark.inset` を足した点。その体の行がなければ null。毎回新しいオブジェクト）
 */

/**
 * タイトル画面の配置。
 * @typedef {Object} TitleLayout
 * @property {{ width: number, height: number }} screen 画面の大きさ（背景を塗る範囲）
 * @property {{ x: number, y: number, maxW: number }} title ゲーム名の中心と最大の幅
 * @property {Rect} startButton 「はじめる」ボタンの矩形
 * @property {Rect} heroButton 「英雄」ボタンの矩形（「はじめる」の下、「遊び方」の上）
 * @property {Rect} howToButton 「遊び方」ボタンの矩形（「英雄」の下）
 * @property {Rect} settingsButton 「設定」ボタンの矩形（「遊び方」の下）
 * @property {Rect|null} resumeButton 「再開」ボタンの矩形（「はじめる」の上。中断データがないときは null）
 * @property {number|null} resumeTextY 「再開」の文字の中心 y（ボタンがないときは null）
 * @property {number|null} resumePlaceY 「再開」の下の STAGE・TURN の文字の中心 y（ボタンがないときは null）
 * @property {number} startTextMaxW ボタン（再開・はじめる・英雄・遊び方・設定）の文字の最大の幅
 * @property {function(number, number): ('resume'|'start'|'heroes'|'howTo'|'settings'|null)} titleHitTest 座標から、ボタンに当たったものを返す（'resume' は「再開」ボタンがあるときだけ）
 */

/**
 * 遊び方の画面の配置。
 * @typedef {Object} HowToLayout
 * @property {{ width: number, height: number }} screen 画面の大きさ（背景を塗る範囲）
 * @property {{ x: number, y: number, maxW: number }} heading 見出しの左端・中心 y・最大の幅（左寄せ）
 * @property {{ x: number, y: number, maxW: number }} pageNumber ページ番号の右端・中心 y・最大の幅（右寄せ）
 * @property {{ x: number, y: number, w: number }} rule 区切り線の左端・y・長さ
 * @property {Rect} art 絵の区画
 * @property {Rect} body 本文の範囲（絵の区画の下）
 * @property {Rect} prevButton 「まえへ」ボタンの矩形
 * @property {Rect} backButton 「タイトルへ」ボタンの矩形
 * @property {Rect} nextButton 「つぎへ」ボタンの矩形
 * @property {number} buttonTextMaxW ボタンの文字の最大の幅
 * @property {function(number, number): ('prev'|'back'|'next'|null)} howToHitTest 座標から、ボタンに当たったものを返す（押せるかは見ない）
 */

/**
 * 盤面の配置。
 * @typedef {Object} Layout
 * @property {{ width: number, height: number }} screen 画面の大きさ
 * @property {{ statusBand: Rect, battle: Rect, actionBar: Rect, solitaire: Rect }} sections 4つの領域（上から一番上の帯・戦闘・行動のゲージの帯・ソリティア）
 * @property {{ w: number, h: number }} card カードの幅と高さ
 * @property {Rect[]} decks 山札の表の札の矩形（選択枠・「捨てる」の帯・めくれ・飛ぶ札の始まり・精鋭の角・空き枠を出す。裏の札の重なりはこの上へ伸びる）
 * @property {DeckStackLayout} deckStack 山札の裏の札の重なりの形（描く側はこの値だけを読む）
 * @property {DiscardStackLayout} discardStack 捨て札の重なりの形と枚数の板
 * @property {Rect} discard 捨て札の領域
 * @property {ColumnLayout[]} columns 列の領域（その配置の列の数の分）
 * @property {HandLayout} hand 控えの枠
 * @property {Rect[]} releaseButtons 放つボタンの領域（その配置の列の数の分）
 * @property {ReleaseForecastLayout[]} releaseForecasts 放つボタンの上の、放つ束の合計の配置（その配置の列の数の分。押せない）
 * @property {Rect|null} releaseAllButton 総攻撃のバーの領域（放つボタンの下。左端は一番左の放つボタンの左端、右端は一番右の放つボタンの右端。バーのない配置は null）
 * @property {ActionGaugeLayout} actionGauge 行動のゲージの帯とブロックと帯の上のラベル
 * @property {CoinGaugeLayout} coinGauge 金貨のゲージ（行動のゲージのすぐ下）
 * @property {BattleLayout} battle 最上段（戦闘）
 * @property {import('./heroTipLayout.js').HeroTipLayout} heroTip 英雄の説明の窓の配置（山札の裏の札の重なりの場所の上。当たり判定には入れない）
 * @property {function(number, number): Rect[]} columnCardRects 列の番号と枚数から、下から順の各カードの矩形（長い列の詰めを含む。その配置の列の数の分）
 * @property {function(number, number, number[]=, number=): (Hit|null)} hitTest 座標（と列ごとのカードの枚数・控えの枠の数）から当たったものを返す（山札は表の札の矩形と重なりの場所を合わせた矩形で当たる。列・放つボタンはその配置の列の数の分。総攻撃のバーがある配置ではバーも）
 * @property {function(number, boolean=): Layout} forColumns 列の数と総攻撃のバーの有無（既定 false）から、列の部分（`columns`・`releaseButtons`・`releaseForecasts`・`releaseAllButton`・`columnCardRects`・`hitTest`）だけを作り直した配置を返す（純粋。列の数とバーの有無がどちらも同じならこの配置そのもの。ほかの項目は同じ物を共有し、覚えない。返した配置も `forColumns` を持つ）
 * @property {function(number, number): boolean} menuHitTest 座標がメニューを開く2つの所（最上部の「TURN」の区画の押せる範囲 `topGauges.turnHit`・一番上の帯の歯車の押せる範囲 `battle.statusBand.gearHit`。どちらも右端・下端は含まない）のどちらかに入るか（`hitTest` には混ぜない）
 * @property {function((string|null), number, number): boolean} enemyLineHitTest 座標が、渡した文の敵のせりふの吹き出しの板（`battle.enemyLine.boxFor`。しっぽは含まない。右端・下端は含まない）に入るか（文が null なら偽。`hitTest` には混ぜない）
 */

/** 一番上の帯（スコアと歯車）の高さ。戦闘の段はこの帯のすぐ下から始まる。試遊で決め直す。 */
const STATUS_BAND_H = 36;
/** 一番上の帯のスコアの見出し「SCORE」の左端 x。試遊で決め直す。 */
const SCORE_LABEL_X = 20;
/** 一番上の帯のスコアの数字の左端 x。試遊で決め直す。 */
const SCORE_VALUE_X = 86;
/** 歯車の中心の、画面の右端から内側への距離。試遊で決め直す。 */
const GEAR_INSET_X = 36;
/** 歯車の大きさ（歯の先までの直径）。試遊で決め直す。 */
const GEAR_SIZE = 28;
/** 歯車の押せる範囲の幅（画面の右端から。見た目より広い。下は敵の HP ゲージの下端まで）。試遊で決め直す。 */
const GEAR_HIT_W = 100;
/** 戦闘の段の高さ。背景の絵の見える高さと同じ値（`spriteView.js` の `SPRITE_TABLE` の背景の範囲の高さ）で、変えると背景の上端が帯から離れるか、背景の倍率が変わる。画面は上から一番上の帯・戦闘・行動のゲージの帯・ソリティア（残り）。 */
const BATTLE_H = 347;
/** 戦闘の段の下端の y。 */
const BATTLE_BOTTOM = STATUS_BAND_H + BATTLE_H;
/** 行動と金貨のゲージの帯（戦闘の段とソリティアの段の間）の高さ。ほかの段の位置・大きさは `BATTLE_H` とこの高さ・画面の大きさから計算する。試遊で決め直す。 */
const ACTION_BAR_H = 55;
/** 行動のゲージの帯の上端からブロックの上端までの距離。試遊で決め直す。 */
const ACTION_BLOCK_PAD_Y = 6;
/** 行動のゲージのブロックの高さ。試遊で決め直す。 */
const ACTION_BLOCK_H = 23;
/** 行動のゲージ・金貨のゲージのブロックどうしの間。試遊で決め直す。 */
const ACTION_BLOCK_GAP = 8;
/** 行動のゲージの帯の上端から「ACTION POINT」のラベルの中心までの上への距離（戦闘の段に少しはみ出す）。試遊で決め直す。 */
const ACTION_LABEL_DY = 4;
/** 「ACTION POINT」のラベルの文字の大きさ（px）。試遊で決め直す。 */
const ACTION_LABEL_SIZE = 14;
/** 「ACTION POINT」のラベルと、その右の強化の表示（「+1(10%)」など）の間（px）。試遊で決め直す。 */
const ACTION_STATUS_GAP = 8;
/** 行動のゲージのブロックの下端と金貨のゲージの上端の間。試遊で決め直す。 */
const COIN_GAUGE_GAP_Y = 7;
/** 金貨のゲージの太さ。試遊で決め直す。 */
const COIN_GAUGE_H = 11;
/** 金貨のゲージの左端から「GOLD」のラベルの左端までの距離（ラベルは先頭のブロックに重ねて描く）。試遊で決め直す。 */
const COIN_LABEL_INSET_X = 6;
/** 金貨のバッジの直径。試遊で決め直す。 */
const COIN_BADGE_SIZE = 12;
/** 金貨のバッジどうしの間と、ゲージの右端との間。試遊で決め直す。 */
const COIN_BADGE_GAP_X = 4;

/** 画面の上端から最上部の HP ゲージの上端までの距離。試遊で決め直す。 */
const TOP_GAUGE_Y = 44;
/** HP ゲージの太さ（変える1か所）。試遊で決め直す。 */
const HP_GAUGE_H = 20;
/** 左右の HP ゲージの間の「PHASE」の欄の幅。試遊で決め直す。 */
const TOP_GAUGE_CENTER_W = 100;
/** HP の数字の、ゲージの外側の端から内側への距離。試遊で決め直す。 */
const HP_VALUE_INSET = 8;
/** 敵の名前・「激昂」の行の中心 y（敵の HP ゲージの下）。試遊で決め直す。 */
const ENEMY_LABEL_Y = 80;
/** 敵の名前の最大の幅。試遊で決め直す。 */
const ENEMY_NAME_MAX_W = 220;
/** 右上の敵の予告の下端（`BattleLayout.intentBottom`）と攻城兵器の HP ゲージの上端の間（px）。数字（縁取り込み）はゲージの上端より約 5px 上まで出るので、それより大きくする。試遊で決め直す。 */
const SIEGE_GAUGE_GAP_Y = 8;
/** 攻城兵器の HP ゲージの高さ。 */
const SIEGE_GAUGE_H = 10;
/** 攻城兵器の HP の文字の欄の幅（敵の HP ゲージの幅から引いてゲージを短くする）。 */
const SIEGE_TEXT_W = 120;
/** 「PHASE」の文字の中心 y。試遊で決め直す。 */
const PHASE_LABEL_Y = 52;
/** フェーズの番号の中心 y。試遊で決め直す。 */
const PHASE_VALUE_Y = 78;
/** 「TURN」の区画の見た目の幅（中央にそろえる）。試遊で決め直す。 */
const TURN_BOX_W = 84;
/** 「TURN」の区画の見た目の高さ。試遊で決め直す。 */
const TURN_BOX_H = 58;
/** 「TURN」の区画の見た目の上端 y。試遊で決め直す。 */
const TURN_BOX_Y = 38;
/** 「TURN」の区画の押せる範囲の幅（中央にそろえる。見た目より広い）。試遊で決め直す。 */
const TURN_HIT_W = 120;
/** 「TURN」の区画の押せる範囲の高さ。試遊で決め直す。 */
const TURN_HIT_H = 124;
/** 「TURN」の区画の押せる範囲の上端 y。試遊で決め直す。 */
const TURN_HIT_Y = 0;
/** 最上部の HP ゲージの下端の y。ほかの定数から求める */
const TOP_GAUGES_BOTTOM = TOP_GAUGE_Y + HP_GAUGE_H;
/** 左右の余白 */
const SIDE_MARGIN = 20;
/** 上の行のカードの横の間隔 */
const ROW_GAP_X = 16;
/** 上の行（山札・捨て札・控えの場所）の控えの場所の数。控えの枠の数によらず1枠分で、2枠以上は場所の中に縮めて重ねる。 */
const HAND_ROW_SLOTS = 1;
/** カードの縦横比（高さ / 幅） */
const CARD_ASPECT = 1.4;
/** ソリティアの段の上の余白 */
const SOLITAIRE_PAD_TOP = 4;
/** ソリティアの段の下の余白 */
const SOLITAIRE_PAD_BOTTOM = 12;
/** 山札の裏の札の重ねのずらし幅（表の札の上へ、1枚ごとに上へずらす量）。残りの枚数がずれた重なりで目で分かる数ピクセル程度の値で、重なりの場所の高さ（この値 × `DECK_STACK_MAX`）が札の高さの 1/4 ぐらいになるようにする。試遊で決め直す。 */
const DECK_STACK_STEP = 4;
/** 捨て札の枚数の板の幅・高さと、札の下端との間。試遊で決め直す。 */
const DISCARD_COUNT_W = 46;
const DISCARD_COUNT_H = 24;
const DISCARD_COUNT_INSET_Y = 5;
/** 山札の裏の札を重ねて描く最大の枚数。重なりの場所の高さ（`DECK_STACK_STEP` × この枚数）を決める値。山札の札が増えても、重なりの場所はこの枚数分のままで、これより多く残っていてもこの枚数までしか描かない。試遊で決め直す。 */
const DECK_STACK_MAX = 9;
/** 予言者の常駐で持ち上げた札（山札の2枚目以降）を、表の札の上へ1枚ごとに上へずらす量。左上の数字とスートが読めるよう、列の重ねのずらし幅の初期値と同じ値。持ち上げた札は重なりの場所より上（ソリティアの段の上の余白・行動のゲージの帯・戦闘の段の下の方）にかかってよい（山札を選んでいる間だけの一時的な表示。手前に描く順は `boardView.js` の `drawBoard` を参照）。試遊で決め直す。 */
const DECK_PEEK_STEP = 36;
/** 上の行のカード（山札の表の札・捨て札・控え）の下端と列の上端の間隔 */
const ROW_GAP_Y = 12;
/** 放つボタンの高さ */
const RELEASE_H = 80;
/** 総攻撃のバーの高さ。試遊で決め直す。 */
const RELEASE_ALL_H = 44;
/** 放つボタンの下端と総攻撃のバーの間のすき間。試遊で決め直す。 */
const RELEASE_ALL_GAP = 8;
/** 列のカードの重ねのずらし幅の初期値 */
const COLUMN_STEP_DEFAULT = 36;
/** 放つ束の合計の板の幅（列が5本のときの1本の受け持つ幅 136 より狭くする）・高さ。高さの分だけ列の領域が低くなる。試遊で決め直す。 */
const FORECAST_W = 120;
const FORECAST_H = 50;
/** 放つ束の合計の板と、列の領域の下端・放つボタンの上端の間のすき間。試遊で決め直す。 */
const FORECAST_GAP_Y = 4;
/** 放つ束の合計の1つの所（板の半分の幅）の中の、左端からアイコンの中心まで・数字の右端までの距離。試遊で決め直す。 */
const FORECAST_ICON_DX = 16;
const FORECAST_NUMBER_DX = 54;
/** 放つ束の合計の、2つの行の中心の間。試遊で決め直す。 */
const FORECAST_ROW_STEP = 24;
/** 長い列で、重ね幅を保って残す上からの枚数 */
const COLUMN_KEEP_TOP = 3;

/** 右上の敵の予告の札の高さ。試遊で決め直す。 */
const INTENT_H = 34;
/** 「TURN」の区画の下端と、右上の敵の予告の段の上端の間。試遊で決め直す。 */
const INTENT_GAP_Y = 4;
/** 人数の表示の枠の右端と、右上の敵の予告の段の左端の限りの間。試遊で決め直す。 */
const INTENT_GAP_X = 6;
/** 人数の表示の枠の高さ。試遊で決め直す。 */
const BOX_H = 36;
/** 最上部の HP ゲージの下端と人数の表示の枠の上端の間。試遊で決め直す。 */
const TROOP_COUNTER_GAP_Y = 8;
/** 人数の表示の枠の幅（数 3桁 + 精鋭の上振れ「+99」が項目に収まる幅。右端は x 298。TURN の見た目の区画（turnBox）とは重ならない。画面の幅 720 では押せる範囲 turnHit は x 300〜420・y 0〜124 で、人数の表示の右端 x 298 とは重ならない）。試遊で決め直す。 */
const TROOP_COUNTER_W = 278;
/** 人数の表示のアイコンの大きさ（右上の敵の予告の枠も同じ値を使う） */
const TROOP_COUNTER_ICON = 24;
/** 人数の表示の枠の左右の余白（右上の敵の予告の枠も同じ値を使う）。試遊で決め直す。 */
const TROOP_COUNTER_PAD_X = 6;
/** 人数の表示のアイコンと文字の間隔（右上の敵の予告の枠も同じ値を使う） */
const TROOP_COUNTER_TEXT_GAP = 4;
/** 人数の表示の項目の数（攻撃・防御・修理） */
const TROOP_COUNTER_ITEMS = 3;

/** 城の結界の数字の中心の、人数の表示の枠の下端から下への距離。試遊で決め直す。 */
const BARRIER_COUNT_GAP_Y = 22;
/** 城の結界の数字の右端と、守りのドームの左の縁の間。試遊で決め直す。 */
const BARRIER_COUNT_GAP_X = 6;

/** タイトル画面のゲーム名の中心 y の、画面の高さに対する割合 */
const TITLE_TEXT_RATIO = 0.36;
/** タイトル画面の「はじめる」ボタンの幅 */
const TITLE_BUTTON_W = 360;
/** タイトル画面の「はじめる」ボタンの高さ */
const TITLE_BUTTON_H = 120;
/** タイトル画面の「はじめる」ボタンの上端 y の、画面の高さに対する割合（はじめる・英雄・遊び方・設定の4つが画面に収まる値） */
const TITLE_BUTTON_RATIO = 0.56;
/** 「はじめる」ボタンの文字の左右の余白 */
const TITLE_BUTTON_PAD_X = 24;
/** タイトル画面のボタンどうしの縦のすき間（再開・はじめる・英雄・遊び方・設定） */
const TITLE_HOWTO_GAP = 32;
/** タイトル画面の縁だけのボタン（英雄・遊び方・設定）の高さ */
const TITLE_HOWTO_H = 96;
/** タイトル画面の「再開」ボタンの高さ（「再開」と、その下の STAGE・TURN の2行が入る） */
const TITLE_RESUME_H = 140;
/** 「再開」ボタンの上端から「再開」の文字の中心 y までの距離 */
const TITLE_RESUME_LABEL_DY = 50;
/** 「再開」ボタンの上端から STAGE・TURN の文字の中心 y までの距離 */
const TITLE_RESUME_PLACE_DY = 104;

/** 遊び方の画面の左右の余白（本文・見出し・ボタンの列の左右の端） */
const HOWTO_PAD_X = 40;
/** 遊び方の画面の見出し・ページ番号の中心 y */
const HOWTO_HEADING_Y = 88;
/** 遊び方の画面のページ番号の最大の幅 */
const HOWTO_PAGE_NUMBER_W = 120;
/** 遊び方の画面の見出しとページ番号の間のすき間 */
const HOWTO_HEADING_GAP_X = 16;
/** 遊び方の画面の見出しの下の区切り線の y */
const HOWTO_RULE_Y = 140;
/** 遊び方の画面の中身（絵の区画）の上端 y */
const HOWTO_BODY_TOP = 164;
/** 遊び方の絵の区画の高さ */
const HOWTO_ART_H = 320;
/** 遊び方の絵の区画の下端と本文の上端の間のすき間 */
const HOWTO_ART_GAP = 24;
/** 遊び方の画面の本文の下端とボタンの上端の間のすき間 */
const HOWTO_BODY_GAP = 24;
/** 遊び方の画面のボタンの高さ */
const HOWTO_BUTTON_H = 100;
/** 遊び方の画面のボタンの下の余白 */
const HOWTO_BOTTOM_PAD = 40;
/** 遊び方の画面のボタン同士の横の間隔 */
const HOWTO_BUTTON_GAP_X = 16;
/** 遊び方の画面のボタンの文字の左右の余白 */
const HOWTO_BUTTON_PAD_X = 12;

/**
 * 点が矩形の中にあるか（右端・下端は含まない）。
 * @param {Rect} r 矩形
 * @param {number} x x 座標
 * @param {number} y y 座標
 * @returns {boolean} 含むなら true
 */
function inRect(r, x, y) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/**
 * 守りのドーム（楕円の上半分）の、高さ y での中心から縁までの横の距離を求める。
 * @param {{ baseY: number, rx: number, ry: number }} dome ドームの楕円
 * @param {number} y 高さ
 * @returns {number} 中心から縁までの距離（ドームより上なら 0）
 */
function domeHalfWidthAt(dome, y) {
  return dome.rx * Math.sqrt(Math.max(0, 1 - ((dome.baseY - y) / dome.ry) ** 2));
}

/**
 * 列のカードの y 座標（上端）を下から順に求める。描画と当たり判定の両方がこれを使う。
 * 収まる長さなら一定のずらし幅、収まらなければ一番上のカードを領域の下端にそろえ、
 * 上から COLUMN_KEEP_TOP 枚は重ね幅を保ち、残りは領域の上端までを均等に詰める。
 * @param {ColumnLayout} columnLayout 列の配置
 * @param {number} count 列のカードの枚数
 * @returns {number[]} 下から数えた各カードの上端 y（長さ count）
 */
export function columnCardYs(columnLayout, count) {
  const { y, h, step, cardH } = columnLayout;
  const ys = new Array(count);
  if (count <= 1 || (count - 1) * step + cardH <= h) {
    for (let i = 0; i < count; i++) ys[i] = y + step * i;
    return ys;
  }
  if (count <= COLUMN_KEEP_TOP) {
    const s = Math.max(0, (h - cardH) / (count - 1));
    for (let i = 0; i < count; i++) ys[i] = y + s * i;
    return ys;
  }
  const topY = y + h - cardH;
  for (let j = 0; j < COLUMN_KEEP_TOP; j++) ys[count - 1 - j] = topY - step * j;
  const m = count - COLUMN_KEEP_TOP;
  const s = Math.max(0, (ys[count - COLUMN_KEEP_TOP] - y) / m);
  for (let i = 0; i < m; i++) ys[i] = y + s * i;
  return ys;
}

/**
 * 画面の最上部のゲージの配置を作る。城の HP ゲージは中央の「PHASE」の欄の左（右端が根元）、
 * 敵の HP ゲージは右（左端が根元）で、長さは同じ。
 * 攻城兵器の HP ゲージは、渡された siegeTop に置く。
 * @param {number} width 画面の幅
 * @param {number} siegeTop 攻城兵器の HP ゲージの上端の y（`createBattleLayout` が予告の下端から求めて渡す）
 * @returns {TopGaugeLayout} 最上部のゲージの配置
 */
function createTopGaugeLayout(width, siegeTop) {
  const barW = width / 2 - TOP_GAUGE_CENTER_W / 2 - SIDE_MARGIN;
  const castleBar = { x: SIDE_MARGIN, y: TOP_GAUGE_Y, w: barW, h: HP_GAUGE_H };
  const enemyBar = { x: width / 2 + TOP_GAUGE_CENTER_W / 2, y: TOP_GAUGE_Y, w: barW, h: HP_GAUGE_H };
  return {
    castleBar,
    enemyBar,
    castleValue: { x: castleBar.x + HP_VALUE_INSET, y: castleBar.y + castleBar.h / 2 },
    enemyValue: { x: enemyBar.x + enemyBar.w - HP_VALUE_INSET, y: enemyBar.y + enemyBar.h / 2 },
    enemyName: { x: enemyBar.x, y: ENEMY_LABEL_Y, maxW: ENEMY_NAME_MAX_W },
    siegeBar: { x: enemyBar.x, y: siegeTop, w: enemyBar.w - SIEGE_TEXT_W, h: SIEGE_GAUGE_H },
    siegeText: { x: enemyBar.x + enemyBar.w, y: siegeTop + SIEGE_GAUGE_H / 2 },
    rage: { x: enemyBar.x + enemyBar.w, y: ENEMY_LABEL_Y },
    phaseLabel: { x: width / 2, y: PHASE_LABEL_Y },
    phaseValue: { x: width / 2, y: PHASE_VALUE_Y },
    turnBox: { x: (width - TURN_BOX_W) / 2, y: TURN_BOX_Y, w: TURN_BOX_W, h: TURN_BOX_H },
    turnHit: { x: (width - TURN_HIT_W) / 2, y: TURN_HIT_Y, w: TURN_HIT_W, h: TURN_HIT_H },
  };
}

/**
 * 一番上の帯（スコアと歯車）の配置を作る。歯車の押せる範囲は、渡された下端まで伸ばす。
 * @param {number} width 画面の幅
 * @param {number} hitBottom 歯車の押せる範囲の下端の y（敵の HP ゲージの下端）
 * @returns {StatusBandLayout} 一番上の帯の配置
 */
function createStatusBandLayout(width, hitBottom) {
  const centerY = STATUS_BAND_H / 2;
  return {
    band: { x: 0, y: 0, w: width, h: STATUS_BAND_H },
    scoreLabel: { x: SCORE_LABEL_X, y: centerY },
    scoreValue: { x: SCORE_VALUE_X, y: centerY },
    gear: { x: width - GEAR_INSET_X, y: centerY, size: GEAR_SIZE },
    gearHit: { x: width - GEAR_HIT_W, y: 0, w: GEAR_HIT_W, h: hitBottom },
  };
}

/**
 * 最上段（戦闘）の配置を作る。地面の下端（groundY）は段の下端から `BATTLE_STAGE_LOOKS.ground.offset` 上。敵の絵の体の枠の下端は、`createEnemyFigures` が基準の線 `lineY` から `bottomDy` 下に置く。
 * 兵の足元の範囲は groundY から `troops.fieldH` 上まで。
 * 城の枠（足元を下端の中央に置く幅 `castle.width`・高さ `castle.height` の矩形）は背景（全部の ACT の背景に共通の範囲。`backdropFitScale`）と同じ倍率で、足元（枠の下端の中央）の x を城の置き場所 `castle.cx` から `castle.centerDx`×倍率 だけ前へずらした所、y を基準の線 `lineY` から `castle.bottomDy`×倍率 下に置く。
 * 絵の敵の絵の原点（置き場所）の x は `enemy.cx`（体の枠の中央はそこから見え方の `centerDx` だけ前後にずれる。`createEnemyFigures`）、群れの敵の群れは種類ごとの範囲（標準は `enemy.hordeAreaX`。大きさの違う敵は見え方の `horde.place`。帯で並ぶ敵は親の絵の上下の帯）。
 * 怒りマークの大きさ（`rageMark.size`）と中心（rageMarkCenter。群れの敵は群れの体が入る範囲の左上を作るときに1回だけ求める）も持つ。
 * この関数が読む見え方は城・兵の共通の値（`BATTLE_STAGE_LOOKS`。js/looks/battleStageLooks.js）と予告の札の共通の値（`INTENT_LOOKS`。js/looks/intentLooks.js）だけ。敵ごとの見え方（`ENEMY_LOOKS`）は `createEnemyFigures` ほかが読んで組み立て、この関数は
 * `createEnemyFigures`・`createEnemyLineLayout`（敵のせりふの吹き出しの配置）・`createDefeatLayout`（敵を倒したときの案内の配置）・`createSiegePlaces`・`createBurrowPlaces`・`createMinionPlaces`・`createFigureBands`・`createHordePlaces` を呼ぶだけ。
 * 結果の画面の配置は resultLayout.js が持つ。
 * @param {number} width 画面の幅
 * @returns {BattleLayout} 戦闘の段の配置
 */
function createBattleLayout(width) {
  const { ground: groundLook, castle: castleLook, troops: troopLook, enemy: enemyLook, shieldMark, rageMark } = BATTLE_STAGE_LOOKS;
  const fieldH = troopLook.fieldH;
  const troopSize = troopLook.size;
  const groundY = BATTLE_BOTTOM - groundLook.offset;
  /**
   * 戦闘の段の基準の線の y（兵の足元の範囲の真ん中）。城（`castle.cx`）と絵の敵（`enemy.cx`）の置き場所の y で、
   * 城・絵の敵の絵の原点と、背景の原点（背景の範囲の y 0）がこの線に載る。
   * 城・絵の敵の枠の下端は、この線から `bottomDy` 下に置く（城は背景の倍率をかける）。
   * 背景の原点が線に来るのは、絵の範囲と段の高さから決まり、コードで線に合わせているのではない。
   * `ground.offset`・`troops.fieldH` を変えると城と敵は線と一緒に動くが、背景は動かない。
   * 兵が当たる高さの範囲・守りのドームの縁を求める高さもここから求める。この式（`groundY - fieldH / 2`）はここだけに書き、ほかで数え直さない。
   */
  const lineY = groundY - fieldH / 2;
  const area = { x: 0, y: STATUS_BAND_H, w: width, h: BATTLE_H };
  const backgroundScale = backdropFitScale(area);
  /** 城の枠の下端の中央の x。城の置き場所 `castle.cx` から `centerDx`（背景の倍率をかける。前が正で、城は自軍の側なので右）だけずれた所。城の枠の中央の x はここだけで求め、ほかは `castle`（`BattleLayout.castle`）から読む */
  const castleFootX = sidePointX(castleLook.cx, SIDES.own, castleLook.centerDx * backgroundScale);
  const castleFootY = lineY + castleLook.bottomDy * backgroundScale;
  const castle = {
    x: castleFootX - (castleLook.width * backgroundScale) / 2,
    y: castleFootY - castleLook.height * backgroundScale,
    w: castleLook.width * backgroundScale,
    h: castleLook.height * backgroundScale,
  };
  const castlePlace = Object.freeze({ x: castleLook.cx, y: lineY });
  /** 標準の群れの敵（見え方の `horde.place` が `null` の敵）の群れの足元の中心が入る範囲 */
  const hordeArea = { x: enemyLook.hordeAreaX.x, y: groundY - fieldH, w: enemyLook.hordeAreaX.w, h: fieldH };
  const counterBox = { x: SIDE_MARGIN, y: TOP_GAUGES_BOTTOM + TROOP_COUNTER_GAP_Y, w: TROOP_COUNTER_W, h: BOX_H };
  const counterItemW = (counterBox.w - TROOP_COUNTER_PAD_X * 2) / TROOP_COUNTER_ITEMS;
  const counterItems = [];
  for (let i = 0; i < TROOP_COUNTER_ITEMS; i++) {
    const iconX = counterBox.x + TROOP_COUNTER_PAD_X + counterItemW * i + TROOP_COUNTER_ICON / 2;
    const centerY = counterBox.y + counterBox.h / 2;
    counterItems.push({
      iconX,
      iconY: centerY,
      textX: iconX + TROOP_COUNTER_ICON / 2 + TROOP_COUNTER_TEXT_GAP,
      textY: centerY,
    });
  }
  const troopCounter = { box: counterBox, iconSize: TROOP_COUNTER_ICON, items: counterItems };
  const intentLook = INTENT_LOOKS.badge;
  const intentCountdown = INTENT_LOOKS.countdown;
  const enemyFigures = createEnemyFigures({
    lineY,
    placeX: enemyLook.cx,
    maxHeight: groundY - area.y - (enemyLook.figureTopPad + enemyLook.figureTopBox),
  });
  const intentPanel = Object.freeze({
    right: width - SIDE_MARGIN,
    left: counterBox.x + counterBox.w + INTENT_GAP_X,
    top: TURN_BOX_Y + TURN_BOX_H + INTENT_GAP_Y,
    h: INTENT_H,
    padX: TROOP_COUNTER_PAD_X,
    iconW: TROOP_COUNTER_ICON,
    gap: TROOP_COUNTER_TEXT_GAP,
    sideGap: intentLook.sideGapX,
    cardGap: intentLook.cardGapX,
    noteH: intentCountdown.plateH,
    notePadX: intentCountdown.platePadX,
    noteMaxW: intentCountdown.maxW,
  });
  // 予告の下に置く表示はこの値を読み、この式をほかで書かない。
  const intentBottom = intentPanel.top + intentPanel.h;

  const campTop = groundY - fieldH;
  const campH = fieldH;
  /**
   * 役割の陣地の矩形を作る。
   * @param {{ x: number, w: number }} def `BATTLE_STAGE_LOOKS.troops.campsX` の項目
   * @returns {Rect} 陣地の矩形
   */
  const campRect = (def) => ({ x: def.x, y: campTop, w: def.w, h: campH });
  const guardLook = castleLook.guard;
  const castleGuard = Object.freeze({
    cx: castle.x + castle.w / 2,
    baseY: castle.y + castle.h,
    rx: (castle.w / 2) * (1 + guardLook.pad),
    ry: castle.h * (1 + guardLook.pad),
  });
  const barrierCountY = counterBox.y + counterBox.h + BARRIER_COUNT_GAP_Y;
  const castleBarrierCount = Object.freeze({
    x: castleGuard.cx - domeHalfWidthAt(castleGuard, barrierCountY) - BARRIER_COUNT_GAP_X,
    y: barrierCountY,
  });
  const castleRiposte = Object.freeze({
    x: castlePlace.x + BATTLE_STAGE_LOOKS.castleRiposte.offsetX,
    y: castlePlace.y + BATTLE_STAGE_LOOKS.castleRiposte.offsetY,
  });
  const contactTop = lineY - troopLook.contactHalfH;
  const contactBottom = lineY + troopLook.contactHalfH;
  const guardHitX = castleGuard.cx + domeHalfWidthAt(castleGuard, lineY);
  const archerHome = Object.freeze({
    x: castle.x + castle.w * castleLook.archer.dx,
    y: castle.y + castle.h * castleLook.archer.dy,
  });
  const castleArcher = Object.freeze({
    x: archerHome.x - troopSize / 2,
    y: archerHome.y - troopSize,
    w: troopSize,
    h: troopSize,
  });
  const bowmenLook = castleLook.bowmen;
  const bowmenHomes = Object.freeze(bowmenLook.homes.slice(0, bowmenLook.max).map((home) => Object.freeze({ x: castlePlace.x + home.dx, y: castlePlace.y + home.dy })));
  const castleBowmen = Object.freeze({
    homes: bowmenHomes,
    label: Object.freeze({ x: castlePlace.x + bowmenLook.label.dx, y: castlePlace.y + bowmenLook.label.dy }),
  });
  const trapsLook = castleLook.traps;
  const trapHomes = Object.freeze(trapsLook.homes.slice(0, trapsLook.max).map((home) => Object.freeze({ x: castlePlace.x + home.dx, y: castlePlace.y + home.dy })));
  const castleTraps = Object.freeze({
    homes: trapHomes,
    label: Object.freeze({ x: castlePlace.x + trapsLook.label.dx, y: castlePlace.y + trapsLook.label.dy }),
  });
  const castleHitArea = {
    x: castle.x + castle.w * castleLook.hitArea.x,
    y: castle.y + castle.h * castleLook.hitArea.y,
    w: castle.w * castleLook.hitArea.w,
    h: castle.h * castleLook.hitArea.h,
  };
  /**
   * 先頭で受け止める勇者 count 体が立つ足元の点の並びを求める。基準の線を中央にして上下に `bulwark.gapY` ずつ離し、全体が `bulwark.spanY` を超えるときは間を詰める。
   * @param {number} count 立つ数
   * @returns {Array<{ x: number, y: number }>} 上から順の足元の点（count が 0 以下なら空）
   */
  function bulwarkPosts(count) {
    const { x, gapY, spanY } = troopLook.bulwark;
    const gap = count > 1 ? Math.min(gapY, spanY / (count - 1)) : 0;
    return Array.from({ length: Math.max(0, count) }, (_, i) => ({ x, y: lineY + (i - (count - 1) / 2) * gap }));
  }
  /** @type {TroopLayout} */
  const troops = {
    size: troopSize,
    archerHome,
    bowmenHomes,
    trapHomes,
    camps: {
      attack: campRect(troopLook.campsX.attack),
      defense: campRect(troopLook.campsX.defense),
      heal: campRect(troopLook.campsX.heal),
      enemy: campRect(troopLook.campsX.enemy),
      enemyGuard: campRect(troopLook.campsX.enemyGuard),
      flame: campRect(troopLook.campsX.flame),
    },
    blockStepX: troopLook.blockStepX,
    contactGap: troopLook.contactGap,
    attackAdvanceX: troopLook.attackAdvanceX,
    enemyAdvanceX: troopLook.enemyAdvanceX,
    bulwarkX: troopLook.bulwark.x,
    bulwarkPosts,
    fieldTop: groundY - fieldH,
    fieldBottom: groundY,
    contactTop,
    contactBottom,
    castleHitX: castlePlace.x,
    offscreenX: area.x + area.w + troopSize,
    castleHitArea,
    guardHitX,
    guardHitArea: { x: guardHitX - guardLook.hitW, y: castleHitArea.y, w: guardLook.hitW, h: castleHitArea.h },
    castleEntryX: castlePlace.x,
    fallOutY: BATTLE_BOTTOM + troopSize,
    campBands: {},
    kindSizes: {},
  };

  /** 群れの敵の標準の大きさと3つの範囲（標準の行はこのオブジェクトをそのまま持つ） */
  const standardPlace = Object.freeze({
    size: troopSize,
    area: hordeArea,
    bands: null,
    front: null,
    camps: Object.freeze({ enemy: troops.camps.enemy, enemyGuard: troops.camps.enemyGuard }),
  });
  /**
   * 帯で並べる群れの敵の、親の絵の上下の帯と絵の手前の範囲を返す（`createFigureBands` が帯と `front` を親の体の枠・当たる高さから作り、`createHordePlaces` へ渡す）。
   * 群れと親の絵は、その敵の見え方の別々の項目 `horde`・`figure` で描く。
   * @param {string} typeId 敵の種類の識別子（`enemyFigures` に行があるもの）
   * @returns {import('./minionPlaces.js').FigureBands} 帯と絵の手前の範囲
   * @throws {Error} 絵の行がないとき
   */
  const figureBands = (typeId) => {
    if (!Object.prototype.hasOwnProperty.call(enemyFigures, typeId)) {
      throw new Error(`帯で並べる群れの敵の絵の行がありません: ${typeId}`);
    }
    return createFigureBands(typeId, {
      groundY,
      fieldH,
      contactTop: troops.contactTop,
      contactBottom: troops.contactBottom,
      rect: enemyFigures[typeId].rect,
    });
  };
  const hordePlaces = createHordePlaces({ groundY, fieldH, standard: standardPlace, figureBands });
  /** 敵の種類の識別子 → その敵との攻防で使う兵の配置（標準の行は `troops` そのもの。作るときに1回だけ作る） */
  const troopsByType = {};
  for (const typeId of Object.keys(hordePlaces)) {
    const place = hordePlaces[typeId];
    if (place === standardPlace) {
      troopsByType[typeId] = troops;
      continue;
    }
    troopsByType[typeId] = Object.freeze({
      ...troops,
      camps: Object.freeze({ ...troops.camps, enemy: place.camps.enemy, enemyGuard: place.camps.enemyGuard }),
      kindSizes: Object.freeze({ enemy: place.size, enemyGuard: place.size }),
      contactGap: troopLook.contactGap + (place.size - troopSize) / 2,
      offscreenX: area.x + area.w + Math.max(troopSize, place.size),
    });
  }

  /**
   * シールドマーク count 個の矩形を求める。body の矩形の中に `shieldMark.cols` 個ずつの格子で並べ、
   * 格子全体を body の矩形の中心にそろえる（最後の行が埋まらないときはその行を中央にそろえる）。
   * @param {number} count シールドマークの数（敵の防御の量）
   * @param {Rect} body 並べる先の矩形（絵を持つ敵の `shieldArea`）
   * @returns {Rect[]} 各マークの矩形（左上の行から順。count が 0 以下なら空）
   */
  function shieldRects(count, body) {
    if (count <= 0) return [];
    const rows = Math.ceil(count / shieldMark.cols);
    const cell = Math.min(body.w / shieldMark.cols, body.h / rows);
    const size = cell * shieldMark.fill;
    const top = body.y + (body.h - cell * rows) / 2;
    const rects = [];
    for (let r = 0; r < rows; r++) {
      const n = Math.min(shieldMark.cols, count - r * shieldMark.cols);
      const left = body.x + (body.w - cell * n) / 2;
      for (let i = 0; i < n; i++) {
        rects.push({ x: left + cell * i + (cell - size) / 2, y: top + cell * r + (cell - size) / 2, w: size, h: size });
      }
    }
    return rects;
  }

  /**
   * 群れの敵の兵の群れの並びを求める。i 番目の位置は i だけで決まり、数 count によらない
   * （番号の大きい方から減らせば、残りの位置は動かない）。その敵の群れの足元の範囲の中を、
   * 味方の兵と同じ R2 列（campSlot。乱数なし）でばらけさせる。帯で並べる敵は、親の絵の上下の帯の家（bandSlot。偶数番が上・奇数番が下）。
   * @param {string} typeId 敵の種類の識別子（見え方の `horde` を持つもの）
   * @param {number} count 兵の数
   * @returns {Array<{ x: number, footY: number, size: number, front: boolean }>} 番号の順の各兵（x は中心、footY は足元の y、size はその敵の体の大きさ、front は絵の手前に描くか（帯で並べる敵の下の帯の家だけ真）。count が 0 以下なら空）
   * @throws {Error} 表にない識別子のとき
   */
  function hordeSlots(typeId, count) {
    if (!Object.prototype.hasOwnProperty.call(hordePlaces, typeId)) {
      throw new Error(`hordeSlots: 群れの配置を持たない敵 ${typeId}`);
    }
    const place = hordePlaces[typeId];
    if (count <= 0) return [];
    const slots = [];
    for (let i = 0; i < count; i++) {
      const p = place.bands !== null ? bandSlot(place.bands, i) : campSlot(place.area, i);
      slots.push({
        x: p.x,
        footY: p.y,
        size: place.size,
        front: place.front !== null && isMinionInFront(place.front, p.y, p.x),
      });
    }
    return slots;
  }

  /** 子を持つ敵の種類ごとの子の大きさと待つ場所の帯・絵の手前の範囲・生まれ出る位置 */
  const minionPlaces = createMinionPlaces({
    groundY,
    fieldH,
    contactTop: troops.contactTop,
    contactBottom: troops.contactBottom,
    figures: enemyFigures,
  });
  for (const typeId of Object.keys(minionPlaces)) {
    const place = minionPlaces[typeId];
    const base = Object.prototype.hasOwnProperty.call(troopsByType, typeId) ? troopsByType[typeId] : troops;
    troopsByType[typeId] = Object.freeze({
      ...base,
      campBands: Object.freeze({ ...base.campBands, minion: place.bands }),
      kindSizes: Object.freeze({ ...base.kindSizes, minion: place.size, minionBorn: place.size }),
    });
  }

  /**
   * 子を持つ敵の子の並びを求める。i 番目の位置は i だけで決まり、数 count によらない
   * （偶数番は上の帯・奇数番は下の帯の家で、帯の中は味方の兵と同じ R2 列（bandSlot。乱数なし）でばらけさせる）。
   * @param {string} typeId 敵の種類の識別子（見え方の `minion` を持つもの）
   * @param {number} count 子の数
   * @returns {Array<{ x: number, footY: number, size: number, front: boolean }>} 番号の順の各子（front は絵の手前に描くか。count が 0 以下なら空）
   * @throws {Error} 表にない識別子のとき
   */
  function minionSlots(typeId, count) {
    if (!Object.prototype.hasOwnProperty.call(minionPlaces, typeId)) {
      throw new Error(`minionSlots: 子の配置を持たない敵 ${typeId}`);
    }
    const place = minionPlaces[typeId];
    if (count <= 0) return [];
    const slots = [];
    for (let i = 0; i < count; i++) {
      const p = bandSlot(place.bands, i);
      slots.push({ x: p.x, footY: p.y, size: place.size, front: isMinionInFront(place.front, p.y, p.x) });
    }
    return slots;
  }

  /**
   * その敵との攻防で使う兵の配置を返す（群れの配置も子の陣地も持たない敵と標準の敵は `troops` そのもの。子を持つ敵は子の陣地 `campBands.minion` と大きさ `kindSizes` を足した写し）。
   * @param {string} typeId 敵の種類の識別子
   * @returns {TroopLayout} 兵の配置
   */
  function troopsFor(typeId) {
    return Object.prototype.hasOwnProperty.call(troopsByType, typeId) ? troopsByType[typeId] : troops;
  }

  /** 群れの敵の種類の識別子 → 群れの体が入る範囲の左上の角（足元の範囲を体の大きさで広げた矩形の左上。体の数によらない） */
  const hordeCornerTable = {};
  for (const typeId of Object.keys(hordePlaces)) {
    const place = hordePlaces[typeId];
    const feet = place.bands !== null ? place.bands : [place.area];
    hordeCornerTable[typeId] = Object.freeze({
      x: Math.min(...feet.map((r) => r.x)) - place.size / 2,
      y: Math.min(...feet.map((r) => r.y)) - place.size,
    });
  }
  const hordeCorners = Object.freeze(hordeCornerTable);

  /**
   * 怒りマークの中心を求める。絵の体は縮んだ体の枠（絵の原点を軸に縮めた枠。軸は `figureScale.js` が決める）の前の上の角（右向きの絵の右上。敵の側で描くと画面の左上）から内側（後ろ・下）へ、群れの体は群れの体が入る範囲の左上に、`rageMark.inset` を足す。
   * @param {string} typeId 敵の種類の識別子
   * @param {'figure'|'horde'} body 付ける体
   * @param {number} scale 絵の体の倍率（'horde' では使わない）
   * @returns {{ x: number, y: number }|null} 中心（その体の行がなければ null）
   */
  function rageMarkCenter(typeId, body, scale) {
    if (body === 'figure') {
      if (!Object.prototype.hasOwnProperty.call(enemyFigures, typeId)) return null;
      const fig = enemyFigures[typeId];
      return {
        x: sidePointX(scaledX(fig, sidePointX(fig.rect.x + fig.rect.w / 2, fig.side, fig.rect.w / 2), scale), fig.side, -rageMark.inset.x),
        y: scaledTopLeft(fig, scale).y + rageMark.inset.y,
      };
    }
    if (!Object.prototype.hasOwnProperty.call(hordeCorners, typeId)) return null;
    const corner = hordeCorners[typeId];
    return { x: corner.x + rageMark.inset.x, y: corner.y + rageMark.inset.y };
  }

  const topGauges = createTopGaugeLayout(width, intentBottom + SIEGE_GAUGE_GAP_Y);
  return {
    area,
    statusBand: createStatusBandLayout(width, topGauges.enemyBar.y + topGauges.enemyBar.h),
    groundY,
    castle,
    castlePlace,
    castleGuard,
    castleBarrierCount,
    castleRiposte,
    castleArcher,
    castleBowmen,
    castleTraps,
    topGauges,
    enemyFigures,
    enemyLine: createEnemyLineLayout(enemyLook.cx),
    intentPanel,
    intentBottom,
    troops,
    troopCounter,
    defeat: createDefeatLayout(area, SIDE_MARGIN),
    shieldRects,
    siegePlaces: createSiegePlaces({ groundY }),
    burrowPlaces: createBurrowPlaces(),
    hordePlaces,
    hordeSlots,
    minionPlaces,
    minionSlots,
    troopsFor,
    rageMarkSize: rageMark.size,
    rageMarkCenter,
  };
}

/**
 * 盤面の配置を作る（列の部分は `columnCount` 本。別の列の数の配置は返した配置の `forColumns` で引く）。画面は上から一番上の帯（`STATUS_BAND_H`）・戦闘（`BATTLE_H`）・行動のゲージの帯（`ACTION_BAR_H`）・ソリティア（残り）で、ほかの段の位置・大きさはそこと画面の大きさから計算する。
 * @param {Object} params 引数
 * @param {{ width: number, height: number }} params.screen 画面の大きさ
 * @param {number} params.deckCount 山札の数
 * @param {number} params.columnCount 列の数
 * @param {number} params.coinBlockCount 金貨のゲージのブロックの数（シーンがルール層の力こぶの換算の per を渡す）
 * @returns {Layout} 配置（行動のゲージのブロックの数は、描くたびに `actionGauge.blocksFor` へ渡す）
 */
export function createLayout({ screen, deckCount, columnCount, coinBlockCount }) {
  const W = screen.width;
  const H = screen.height;
  const sections = {
    statusBand: { x: 0, y: 0, w: W, h: STATUS_BAND_H },
    battle: { x: 0, y: STATUS_BAND_H, w: W, h: BATTLE_H },
    actionBar: { x: 0, y: BATTLE_BOTTOM, w: W, h: ACTION_BAR_H },
    solitaire: { x: 0, y: BATTLE_BOTTOM + ACTION_BAR_H, w: W, h: H - BATTLE_BOTTOM - ACTION_BAR_H },
  };

  /**
   * 矩形の中に count 個のブロックを左から並べた矩形の並びを作る（純粋。覚えない）。
   * @param {Rect} bar ブロックを並べる矩形
   * @param {number} count ブロックの数（0 以下なら空）
   * @returns {Rect[]} ブロックの矩形
   */
  const blocksIn = (bar, count) => {
    const blockCount = Math.max(0, count);
    const blockW = (bar.w - ACTION_BLOCK_GAP * (blockCount - 1)) / blockCount;
    return Array.from({ length: blockCount }, (_, i) => ({ x: bar.x + (blockW + ACTION_BLOCK_GAP) * i, y: bar.y, w: blockW, h: bar.h }));
  };
  const actionBlocks = { x: SIDE_MARGIN, y: sections.actionBar.y + ACTION_BLOCK_PAD_Y, w: W - SIDE_MARGIN * 2, h: ACTION_BLOCK_H };
  /** @type {ActionGaugeLayout} */
  const actionGauge = {
    band: sections.actionBar,
    blocksFor: (count) => blocksIn(actionBlocks, count),
    label: { x: SIDE_MARGIN, y: sections.actionBar.y - ACTION_LABEL_DY, size: ACTION_LABEL_SIZE, statusGap: ACTION_STATUS_GAP },
  };

  /** 金貨のゲージ（行動のゲージのブロックのすぐ下。ブロックの並べ方は行動のゲージと同じで、数が同じなら縦にそろう） */
  const coinBar = { x: SIDE_MARGIN, y: sections.actionBar.y + ACTION_BLOCK_PAD_Y + ACTION_BLOCK_H + COIN_GAUGE_GAP_Y, w: W - SIDE_MARGIN * 2, h: COIN_GAUGE_H };
  const coinCenterY = coinBar.y + coinBar.h / 2;
  /**
   * 右端から数えて i 番目の金貨のバッジの矩形を返す。
   * @param {number} i 右端からの番号（0 から）
   * @returns {Rect} バッジの矩形
   */
  const coinBadge = (i) => ({
    x: coinBar.x + coinBar.w - (COIN_BADGE_SIZE + COIN_BADGE_GAP_X) * (i + 1),
    y: coinCenterY - COIN_BADGE_SIZE / 2,
    w: COIN_BADGE_SIZE,
    h: COIN_BADGE_SIZE,
  });
  /** @type {CoinGaugeLayout} */
  const coinGauge = {
    bar: coinBar,
    blocks: blocksIn(coinBar, Math.floor(coinBlockCount)),
    label: { x: coinBar.x + COIN_LABEL_INSET_X, y: coinCenterY },
    badge: coinBadge,
    badgeCount: { x: coinBadge(0).x - COIN_BADGE_GAP_X, y: coinCenterY },
  };

  // カードの大きさは、上の行（山札・捨て札・控えの場所）が横幅に並ぶことから決める（控えの枠の数によらない）
  const n = deckCount + 1 + HAND_ROW_SLOTS;
  const cardW = Math.floor((W - SIDE_MARGIN * 2 - ROW_GAP_X * (n - 1)) / n);
  const cardH = Math.round(cardW * CARD_ASPECT);
  /** 山札の裏の札の重なりの場所の上端（ソリティアの段の上の余白の下） */
  const stackTop = sections.solitaire.y + SOLITAIRE_PAD_TOP;
  /** 山札の裏の札の重なりの場所の高さ（`DECK_STACK_STEP` × `DECK_STACK_MAX`） */
  const stackH = DECK_STACK_STEP * DECK_STACK_MAX;
  /** 上の行（山札の表の札・捨て札・控えの場所）の上端（重なりの場所の下） */
  const rowY = stackTop + stackH;
  /**
   * 上の行（山札・捨て札・控えの場所）の i 番目のカードの左端 x を返す。
   * @param {number} i 上の行での左からの番号
   * @returns {number} 左端 x
   */
  const rowX = (i) => SIDE_MARGIN + (cardW + ROW_GAP_X) * i;

  const decks = [];
  for (let i = 0; i < deckCount; i++) decks.push({ x: rowX(i), y: rowY, w: cardW, h: cardH });
  const discard = { x: rowX(deckCount), y: rowY, w: cardW, h: cardH };

  const handArea = { x: rowX(deckCount + 1), y: rowY, w: cardW, h: cardH };
  /** @type {HandLayout} */
  const hand = {
    area: handArea,
    slotsFor: (count) => handSlotRects(handArea, count),
  };

  /** 山札の当たりの矩形（表の札の矩形と、その上の重なりの場所を合わせたもの。山札が空でも同じ。`Layout` には返さない） */
  const deckHits = decks.map((d) => ({ x: d.x, y: stackTop, w: cardW, h: stackH + cardH }));

  /** 列の領域の上端（上の行のカードの下端から ROW_GAP_Y 下） */
  const columnTop = rowY + cardH + ROW_GAP_Y;
  const step = COLUMN_STEP_DEFAULT;

  const battle = createBattleLayout(W);

  /**
   * 列の部分（列・放つボタン・放つ束の合計・総攻撃のバー・列のカードの矩形・当たり判定）を、列の数 `count` と総攻撃のバーの有無 `releaseAll` から作る。列の x の式（列1本の受け持つ幅 `slotW` を等分した中にカードを中央寄せ）はここだけに書く。
   * 放つボタンの上端と列の領域の高さの式もここだけに書く。バーがあるときは、放つボタンをバーとすき間の分だけ上げ、列の領域をその分低くする。
   * @param {number} count 列の数
   * @param {boolean} releaseAll 総攻撃のバーを置くか
   * @returns {{ columns: ColumnLayout[], releaseButtons: Rect[], releaseForecasts: ReleaseForecastLayout[], releaseAllButton: Rect|null, columnCardRects: Layout['columnCardRects'], hitTest: Layout['hitTest'] }} 列の部分
   */
  function createColumnPart(count, releaseAll) {
    /** 放つボタンの上端 */
    const releaseY = sections.solitaire.y + sections.solitaire.h - SOLITAIRE_PAD_BOTTOM - RELEASE_H
      - (releaseAll ? RELEASE_ALL_H + RELEASE_ALL_GAP : 0);
    const areaH = releaseY - FORECAST_GAP_Y * 2 - FORECAST_H - columnTop;
    const pitch = (W - SIDE_MARGIN * 2) / count;
    const columns = [];
    const releaseButtons = [];
    /** @type {ReleaseForecastLayout[]} */
    const releaseForecasts = [];
    for (let i = 0; i < count; i++) {
      const x = SIDE_MARGIN + pitch * i + (pitch - cardW) / 2;
      columns.push({ x, y: columnTop, w: cardW, h: areaH, step, cardW, cardH, slotW: pitch });
      releaseButtons.push({ x, y: releaseY, w: cardW, h: RELEASE_H });
      const plate = { x: x + (cardW - FORECAST_W) / 2, y: releaseY - FORECAST_GAP_Y - FORECAST_H, w: FORECAST_W, h: FORECAST_H };
      const cells = [0, 1, 2, 3].map((k) => {
        const left = plate.x + (k % 2) * (FORECAST_W / 2);
        return { iconX: left + FORECAST_ICON_DX, numberRight: left + FORECAST_NUMBER_DX, y: plate.y + FORECAST_H / 2 + (k < 2 ? -1 : 1) * (FORECAST_ROW_STEP / 2) };
      });
      releaseForecasts.push({ plate, cells });
    }
    const releaseAllButton = releaseAll
      ? {
          x: columns[0].x,
          y: releaseY + RELEASE_H + RELEASE_ALL_GAP,
          w: columns[count - 1].x + cardW - columns[0].x,
          h: RELEASE_ALL_H,
        }
      : null;

    /**
     * 列のカードの矩形を下から順に求める（`columnCardYs` を使うので長い列の詰めを含む）。
     * @param {number} c 列の番号
     * @param {number} cardCount 列のカードの枚数
     * @returns {Rect[]} 下から数えた各カードの矩形（長さ cardCount）
     */
    function columnCardRects(c, cardCount) {
      const col = columns[c];
      return columnCardYs(col, cardCount).map((y) => ({ x: col.x, y, w: col.cardW, h: col.cardH }));
    }

    /**
     * 座標から当たったものを返す（放つボタン → 総攻撃のバー（ある配置だけ） → 山札 → 控えの枠 → 列 の順）。
     * 山札は、表の札の矩形とその上の重なりの場所（`DECK_STACK_MAX` 枚分。裏の札が描かれていない所を含む）を合わせた矩形で当たる（山札が空でも同じ）。
     * 控えの枠は後ろの番号（手前）から調べる（2枠以上で重なる所は手前の枠、奥の枠は手前に隠れていない所で当たる）。
     * @param {number} x x 座標
     * @param {number} y y 座標
     * @param {number[]} [columnLengths] 列ごとのカードの枚数（列のカードの当たりに使う）
     * @param {number} [handCount] 控えの枠の数（控えの枠の当たりに使う。既定 1）
     * @returns {Hit|null} 当たったもの。なければ null
     */
    function hitTest(x, y, columnLengths = [], handCount = 1) {
      for (let i = 0; i < releaseButtons.length; i++) {
        if (inRect(releaseButtons[i], x, y)) return { kind: 'release', index: i };
      }
      if (releaseAllButton !== null && inRect(releaseAllButton, x, y)) return { kind: 'releaseAll', index: 0 };
      for (let i = 0; i < deckHits.length; i++) {
        if (inRect(deckHits[i], x, y)) return { kind: 'deck', index: i };
      }
      const handSlots = hand.slotsFor(handCount);
      for (let i = handSlots.length - 1; i >= 0; i--) {
        if (inRect(handSlots[i], x, y)) return { kind: 'hand', index: i };
      }
      for (let i = 0; i < columns.length; i++) {
        if (!inRect(columns[i], x, y)) continue;
        const ys = columnCardYs(columns[i], columnLengths[i] ?? 0);
        let cardIndex = null;
        for (let k = ys.length - 1; k >= 0; k--) {
          if (y >= ys[k] && y < ys[k] + columns[i].cardH) {
            cardIndex = k;
            break;
          }
        }
        return { kind: 'column', index: i, cardIndex };
      }
      return null;
    }

    return { columns, releaseButtons, releaseForecasts, releaseAllButton, columnCardRects, hitTest };
  }

  /**
   * 座標がメニューを開く所（最上部の「TURN」の区画か、一番上の帯の歯車）の押せる範囲に入るかを返す（盤面の操作の `hitTest` とは別）。
   * @param {number} x x 座標
   * @param {number} y y 座標
   * @returns {boolean} 入れば true
   */
  function menuHitTest(x, y) {
    return inRect(battle.topGauges.turnHit, x, y) || inRect(battle.statusBand.gearHit, x, y);
  }

  /**
   * 座標が敵のせりふの吹き出しの板に入るかを返す（盤面の操作の `hitTest` とは別）。
   * @param {string|null} text 出ている文（出ていなければ null）
   * @param {number} x x 座標
   * @param {number} y y 座標
   * @returns {boolean} 入れば true（文が null なら false）
   */
  function enemyLineHitTest(text, x, y) {
    return text !== null && inRect(battle.enemyLine.boxFor(text), x, y);
  }

  /** 列の数に関わらず共有する項目（`screen`・`sections`・`card`・`decks`・`deckStack`・`discard`・`discardStack`・`hand`・`actionGauge`・`coinGauge`・`battle`・`heroTip`・`menuHitTest`・`enemyLineHitTest`） */
  const shared = {
    screen,
    sections,
    card: { w: cardW, h: cardH },
    decks,
    discardStack: Object.freeze({
      step: DECK_STACK_STEP,
      room: DECK_STACK_STEP * DECK_STACK_MAX,
      count: { x: discard.x + (discard.w - DISCARD_COUNT_W) / 2, y: discard.y + discard.h - DISCARD_COUNT_INSET_Y - DISCARD_COUNT_H, w: DISCARD_COUNT_W, h: DISCARD_COUNT_H },
    }),
    deckStack: Object.freeze({ step: DECK_STACK_STEP, maxCards: DECK_STACK_MAX, peekStep: DECK_PEEK_STEP }),
    discard,
    hand,
    actionGauge,
    coinGauge,
    battle,
    heroTip: createHeroTipLayout(W, stackTop),
    menuHitTest,
    enemyLineHitTest,
  };

  /**
   * 共有する項目に、列の数 `count` と総攻撃のバーの有無 `releaseAll` の列の部分を組み合わせた配置を作る。
   * @param {number} count 列の数
   * @param {boolean} releaseAll 総攻撃のバーを置くか
   * @returns {Layout} 配置（`forColumns` を持つ）
   */
  function assemble(count, releaseAll) {
    const part = createColumnPart(count, releaseAll);
    /** @type {Layout} */
    const layout = {
      ...shared,
      columns: part.columns,
      releaseButtons: part.releaseButtons,
      releaseForecasts: part.releaseForecasts,
      releaseAllButton: part.releaseAllButton,
      columnCardRects: part.columnCardRects,
      hitTest: part.hitTest,
      forColumns: (c, r = false) => (c === count && r === releaseAll ? layout : assemble(c, r)),
    };
    return layout;
  }

  return assemble(columnCount, false);
}

/**
 * タイトル画面の配置を作る。
 * @param {{ width: number, height: number }} screen 画面の大きさ
 * @param {boolean} hasResume 「再開」ボタンを置くか（中断データがあるとき true）
 * @returns {TitleLayout} タイトル画面の配置
 */
export function createTitleLayout(screen, hasResume) {
  const W = screen.width;
  const H = screen.height;
  const startButton = {
    x: (W - TITLE_BUTTON_W) / 2,
    y: H * TITLE_BUTTON_RATIO,
    w: TITLE_BUTTON_W,
    h: TITLE_BUTTON_H,
  };

  const heroButton = {
    x: startButton.x,
    y: startButton.y + startButton.h + TITLE_HOWTO_GAP,
    w: TITLE_BUTTON_W,
    h: TITLE_HOWTO_H,
  };

  const howToButton = {
    x: startButton.x,
    y: heroButton.y + heroButton.h + TITLE_HOWTO_GAP,
    w: TITLE_BUTTON_W,
    h: TITLE_HOWTO_H,
  };

  const settingsButton = {
    x: startButton.x,
    y: howToButton.y + howToButton.h + TITLE_HOWTO_GAP,
    w: TITLE_BUTTON_W,
    h: TITLE_HOWTO_H,
  };

  const resumeButton = hasResume
    ? {
        x: startButton.x,
        y: startButton.y - TITLE_HOWTO_GAP - TITLE_RESUME_H,
        w: TITLE_BUTTON_W,
        h: TITLE_RESUME_H,
      }
    : null;

  /**
   * 座標から、タイトル画面のボタンに当たったものを返す。
   * @param {number} x x 座標
   * @param {number} y y 座標
   * @returns {'resume'|'start'|'heroes'|'howTo'|'settings'|null} 当たったもの。なければ null
   */
  function titleHitTest(x, y) {
    if (resumeButton !== null && inRect(resumeButton, x, y)) return 'resume';
    if (inRect(startButton, x, y)) return 'start';
    if (inRect(heroButton, x, y)) return 'heroes';
    if (inRect(howToButton, x, y)) return 'howTo';
    return inRect(settingsButton, x, y) ? 'settings' : null;
  }

  return {
    screen,
    title: { x: W / 2, y: H * TITLE_TEXT_RATIO, maxW: W - SIDE_MARGIN * 2 },
    startButton,
    heroButton,
    howToButton,
    settingsButton,
    resumeButton,
    resumeTextY: resumeButton === null ? null : resumeButton.y + TITLE_RESUME_LABEL_DY,
    resumePlaceY: resumeButton === null ? null : resumeButton.y + TITLE_RESUME_PLACE_DY,
    startTextMaxW: TITLE_BUTTON_W - TITLE_BUTTON_PAD_X * 2,
    titleHitTest,
  };
}

/**
 * 遊び方の画面の配置を作る。
 * @param {{ width: number, height: number }} screen 画面の大きさ
 * @returns {HowToLayout} 遊び方の画面の配置
 */
export function createHowToLayout(screen) {
  const W = screen.width;
  const H = screen.height;
  const innerW = W - HOWTO_PAD_X * 2;
  const buttonW = (innerW - HOWTO_BUTTON_GAP_X * 2) / 3;
  const buttonY = H - HOWTO_BOTTOM_PAD - HOWTO_BUTTON_H;
  /**
   * 遊び方の画面の i 番目（0: まえへ、1: タイトルへ、2: つぎへ）のボタンの矩形を作る。
   * @param {number} i ボタンの番号
   * @returns {Rect} ボタンの矩形
   */
  const button = (i) => ({
    x: HOWTO_PAD_X + (buttonW + HOWTO_BUTTON_GAP_X) * i,
    y: buttonY,
    w: buttonW,
    h: HOWTO_BUTTON_H,
  });
  const prevButton = button(0);
  const backButton = button(1);
  const nextButton = button(2);

  /**
   * 座標から、遊び方の画面のボタンに当たったものを返す（押せるかどうかは見ない）。
   * @param {number} x x 座標
   * @param {number} y y 座標
   * @returns {'prev'|'back'|'next'|null} 当たったもの。なければ null
   */
  function howToHitTest(x, y) {
    if (inRect(prevButton, x, y)) return 'prev';
    if (inRect(backButton, x, y)) return 'back';
    return inRect(nextButton, x, y) ? 'next' : null;
  }

  const contentBottom = buttonY - HOWTO_BODY_GAP;
  const bodyTop = HOWTO_BODY_TOP + HOWTO_ART_H + HOWTO_ART_GAP;

  return {
    screen,
    heading: {
      x: HOWTO_PAD_X,
      y: HOWTO_HEADING_Y,
      maxW: innerW - HOWTO_PAGE_NUMBER_W - HOWTO_HEADING_GAP_X,
    },
    pageNumber: { x: W - HOWTO_PAD_X, y: HOWTO_HEADING_Y, maxW: HOWTO_PAGE_NUMBER_W },
    rule: { x: HOWTO_PAD_X, y: HOWTO_RULE_Y, w: innerW },
    art: { x: HOWTO_PAD_X, y: HOWTO_BODY_TOP, w: innerW, h: HOWTO_ART_H },
    body: {
      x: HOWTO_PAD_X,
      y: bodyTop,
      w: innerW,
      h: contentBottom - bodyTop,
    },
    prevButton,
    backButton,
    nextButton,
    buttonTextMaxW: buttonW - HOWTO_BUTTON_PAD_X * 2,
    howToHitTest,
  };
}
