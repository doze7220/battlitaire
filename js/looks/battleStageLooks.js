/**
 * 責務: 戦闘の段の、敵ごとでない見え方の値（識別子で引く背景の表・地面・城・自軍の兵と兵の動く範囲・敵の置き場の基準・子の帯・シールドマーク・怒りマーク・首ごとの数字・英雄の強さの数字・魅了の待つ弾の置き場所と光の縁と散る欠片・魅了（小）の「魅了！」の文字・デス詠唱の「中断！」とメテオの「不発！」の文字・城が倒れずに残ったときの「不屈！」の文字・敵の妨害を防いだときの「防いだ！」の文字・先頭で受け止める勇者の量の文字・盗まれた金貨の見え方・返しの光の見え方・返す印の位置と見え方・メテオの岩の見え方・敵のせりふの吹き出し・行動の積み上げの光の弾・変身で受け継いで強くなった量の文字）を凍結して持つ。
 * 何も import しない値の表だけで、組み立てる関数は持たない（組み立ては js/view/ が行う）。
 */

/**
 * 背景の1行（識別子で引く）。
 * @typedef {Object} BackdropLook
 * @property {string} sprite 背景のスプライトの識別子（`js/view/spriteView.js` の `SPRITE_IDS` の値の文字。`js/looks/` は何も import しないので文字で書く）
 */

/**
 * 戦闘の段の共通の見え方の値。すべて試遊で決め直す値。
 * @typedef {Object} BattleStageLooks
 * @property {Readonly<Record<string, Readonly<BackdropLook>>>} backdrops 背景の表。キーは背景の識別子（小文字と `_`。ACT の分かる名前。ACT の表の `id` と同じ文字でも別の物）で、識別子で引く（`js/view/actBackdrop.js` の `backdropOf`。表になければ Error）。どの ACT で使うかは ACT の表（`js/master/acts.js`）の `backdrop_id` が決める（ACT の表の識別子がここにあるかは確かめのスクリプトが見る）。どの背景も絵の範囲が同じであること（城の位置の倍率を共通の範囲から求めるため）。`backdropFitScale` が比べるのは `js/view/spriteView.js` の `SPRITE_TABLE` に手で書いた範囲だけで、背景の間で違うと起動の後に Error になる。絵のファイルの実際の範囲（`bounds`）は見ないので、違う範囲で描いた絵に差し替えても止まらず、絵がはみ出したり隙間が空いたりする
 * @property {{ offset: number }} ground 地面。`offset` は地面の下端（兵の足元の範囲の下端。groundY）から段の下端までの距離
 * @property {{ cx: number, centerDx: number, width: number, height: number, bottomDy: number, hitArea: { x: number, y: number, w: number, h: number }, guard: { pad: number, hitW: number }, archer: { dx: number, dy: number }, bowmen: { max: number, homes: ReadonlyArray<{ dx: number, dy: number }>, label: { dx: number, dy: number }, labelSize: number, labelColor: string, markSize: number, markGap: number, gainColor: string, lossColor: string, stroke: string, strokeWidth: number }, traps: { max: number, homes: ReadonlyArray<{ dx: number, dy: number }>, label: { dx: number, dy: number }, labelSize: number, labelColor: string, markSize: number, markGap: number, gainColor: string, lossColor: string, stroke: string, strokeWidth: number } }} castle 城。`cx` は城の置き場所の x（城の絵の原点の x。288 は盾の兵の陣地の左端（`troops.campsX.defense.x` の 300）から兵の半径 12 を引いた所＝盾の兵の陣地のすぐ左。陣地の値から求めず数のまま書く。テストプレイの後に微調整する値）、`centerDx` は城の枠の下端の中央の x の置き場所 `cx` からの前向きのずれ（右向きの絵の座標で前が正、後ろが負。城は自軍の側なので画面の右が前。倍率をかける前の原寸で、`layout.js` が背景の倍率をかけて使う。絵の原点を動かしたときは手で直す）、`width`・`height` は城の枠（足元を下端の中央に置く矩形。画面の px。倍率をかける前の原寸）の幅・高さ、`bottomDy` は城の枠の下端の基準の線（`layout.js` の `lineY`）からの下向きの距離（倍率をかける前の原寸）、`hitArea` は城の打撃のヒットマークを出す範囲の城の枠に対する割合（x・y は左上、w・h は幅・高さ）、`guard` は城の守りのドーム（`pad` はドームの城の枠の幅・高さへの余白の割合、`hitW` は防いだ当たり（敵の兵が止まる・ヒットマーク・石の着く所）の範囲のドームの右の縁から内側への幅 px。試遊で決め直す初期値）、`archer` は城の弓兵（城の上に立つ英雄）の足元の位置の城の枠に対する割合（`dx` は左端から、`dy` は上端から。試遊で決め直す初期値）、`bowmen` は金貨が換わった弓兵（試遊で決め直す初期値）で、`max` は描く体の数の上限、`homes` は体の足元の城の絵の原点（`BattleLayout.castlePlace`）からのずらし量（px。上・左は負。先頭から `max` 個までを使い、先頭の家から順に立てる）、`label` は人数の数字の右端と中心の高さの同じ原点からのずらし量、`labelSize`・`labelColor` は数字の大きさ（px）と色、`markSize`・`markGap` は増減の印の大きさと数字との間（px）、`gainColor`・`lossColor` は「+N」「−N」の色、`stroke`・`strokeWidth` は数字と印の縁の色と太さ（px）、`traps` は金貨が換わった罠（試遊で決め直す初期値）で、項目の意味は `bowmen` と同じ。ただし `homes` は罠の接地面の中央（罠の絵は城より先に描くので、城の絵と重ならない所に置く）、`label` は数字の右端でなく中心の点
 * @property {{ size: number, campsX: Readonly<Record<'heal'|'attack'|'defense'|'enemy'|'enemyGuard'|'flame', { x: number, w: number }>>, fieldH: number, contactHalfH: number, blockStepX: number, contactGap: number, attackAdvanceX: number, enemyAdvanceX: number, bulwark: { x: number, gapY: number, spanY: number } }} troops 自軍の兵と兵の動く範囲。`size` は兵の大きさ（直径）、`campsX` は役割ごとの陣地の x と幅（段の左端からの絶対値。兵の足元の中心が入る範囲。enemy は群れの敵の攻撃の兵、enemyGuard は群れの敵の守りの兵で並んだとき重ならないよう間を兵の大きさ以上空ける、flame はブレスの炎。ここは標準の値で、大きさの違う群れの敵は敵の区切りの `horde.place` の陣地を使う）、`fieldH` は兵の足元の範囲（陣地と攻防の演出で兵が動く範囲）の groundY から上への高さ（上端は背景の地面の上端（約 y 125）より約 20px 下）、`contactHalfH` は兵が城・敵に当たる・城に入るときの足元の y の範囲の兵の足元の範囲の中央から上下への幅、`blockStepX` は相打ちの相手が前へ踏み出す距離、`contactGap` は相打ちでぶつかる2体の間隔、`attackAdvanceX` は相打ちの相手のいない攻撃の兵が進む距離、`enemyAdvanceX` は相打ちにならない敵兵が左へ進む距離、`bulwark` は先頭で受け止める勇者が立つ所（初期値。試遊で決め直す。`x` は足元の中心の x、`gapY` は2体以上のときに基準の線を中央にして上下に並べる間（px）、`spanY` は並びの全体の高さの上限（px。超えるときは間を詰める））
 * @property {{ cx: number, figureTopPad: number, figureTopBox: number, hordeAreaX: { x: number, w: number } }} enemy 敵の置き場の基準。`cx` は絵の敵の置き場所の x（絵の原点の x。552 は置き場所 620・`centerDx` を足す前の猪の親子のうり坊の帯の左端（そのときの猪の体の枠の左端）に合わせた値。うり坊の帯は敵の体の枠から求めるので、帯から求めると堂々めぐりになるため数のまま書く。テストプレイの後に微調整する値。体の枠の中央の x は敵ごとの見え方の `figure.centerDx` だけここから前後にずれる）、`figureTopPad` と `figureTopBox` は敵の絵の高さの上限（groundY − (`figureTopPad` + `figureTopBox`)）を求める値（上の余白と枠の高さ）、`hordeAreaX` は標準の大きさの群れの敵の群れの足元の中心が入る範囲の x と幅（段の左端からの絶対値。縦は兵の足元の範囲いっぱい）
 * @property {{ bandMargin: number, hatchRise: number }} minion 子の帯。`bandMargin` は帯と当たる高さの間の余白（子を持つ敵・帯で並ぶ群れの敵で共通）、`hatchRise` は生まれ出る足元の y の体の枠の下端から上への高さ（絵の奥から出るように、絵の足元より少しだけ上）
 * @property {{ cols: number, fill: number }} shieldMark シールドマークの格子。`cols` は1行の最大の個数、`fill` は大きさの格子の1マスに対する割合
 * @property {{ size: number, inset: { x: number, y: number } }} rageMark 怒りマーク。`size` は怒りマークの絵の範囲（60 四方）の一辺の画面の px（絵の弧の見えている所は約 0.95 倍の四方）、`inset` は中心の体の角から内側へのずらし量（px。絵の体は右向きの絵の前の上の角（右上）から内側（後ろ・下）へ、敵の側で描くと画面では左上。群れの体は群れの範囲の左上から内側（右・下）へ。どちらにも同じ値）
 * @property {{ size: number, above: number, gap: number }} headLabel 首ごとの数字（首の絵の上端の上に出す「受け止め N」「城 -N」）。`size` は文字の大きさ（px）、`above` は首の絵の範囲の上端から数字の下端までの上向きの距離（px）、`gap` は同じ時刻に出る首の数字を首の番号の順に上へずらす間（px。2行ぶんの高さ `(size + 行の間 2) × 2` 以上にする）
 * @property {{ size: number, gap: number }} heroPowerLabel 英雄の頭の上の強さの数字（初期値。試遊で決め直す）。`size` は文字の大きさ（px）、`gap` は頭の上と文字の下端の間（px）。色・縁取りは `js/view/heroStyle.js` の `HERO_POWER_LABEL`
 * @property {{ spotX: number, spotY: number, rowGap: number, orbGap: number, rowWidth: number, orbSize: number, glowWidth: number, glowColor: string, scatterPieces: number, scatterPieceBudget: number, scatterDistance: number }} charm 魅了の待つ弾（敵の後ろで待つ弾）。`spotX`・`spotY` は先頭の待つ場所の右向きの絵の体の枠に対する比（x は枠の左端から幅に対する比で、後ろ＝左。2個目以降は絵の前（右向きの絵で右）へずれる。敵の側で描くと左右が入れ替わる。y は上端から高さに対する比）、`rowGap` は待つ側のゲージごとに上へずらす間（px）、`orbGap` は同じゲージの弾どうしを前へずらす間（px。多いときは `rowWidth` に収まるまで詰める）、`rowWidth` は1ゲージの列の先頭からの最大の幅（px）、`orbSize` は待つ弾の直径（px）、`glowWidth` は光の縁の太さ（px）、`glowColor` は光の縁の色、`scatterPieces` は散る1個の弾が分かれる欠片の数（上限）、`scatterPieceBudget` は散る弾全体の欠片の総数の上限、`scatterDistance` は欠片が散る距離（px）
 * @property {{ textX: number, textY: number, intentGapY: number, font: string, color: string, strokeColor: string, strokeWidth: number }} beguile 魅了（小）の「魅了！」の文字。`textX`・`textY` は文字の中心の敵の体の枠に対する比（x は左端から幅に対する比、y は上端から高さに対する比。ただし中心 y は予告の下端から `intentGapY` より上に出さない（`js/view/beguileView.js` の `drawBeguileCall`））、`intentGapY` は予告の下端（サブ行動予告エリアの下端。`BattleLayout.intentBottom`）から文字の中心までの最小の距離（px。文字の高さの半分と縁の太さの半分に、出る瞬間の倍率（`js/anim/battleAnimConfig.js` の `beguileCallPopScale`）をかけた値より大きくする（太字 44px・縁 6・倍率 1.4 で約 35）。字体・縁・その倍率を変えたら見直す）、`font` は字体、`color` は文字の色、`strokeColor`・`strokeWidth` は縁の色と太さ（px）。弾の大きさと光の縁は `charm` の値を使う
 * @property {{ textX: number, textY: number, intentGapY: number, font: string, color: string, strokeColor: string, strokeWidth: number }} chantBreak デス詠唱が止まったときの「中断！」の文字（メテオが不発になったときの「不発！」も共用。初期値。試遊で決め直す）。`textX`・`textY` は文字の中心の敵の体の枠に対する比（`beguile` と同じ。中心 y は予告の下端から `intentGapY` より上に出さない）、`intentGapY` は予告の下端から文字の中心までの最小の距離（px。`beguile` と同じく、文字の高さの半分と縁の太さの半分に、出る瞬間の倍率（`js/anim/battleAnimConfig.js` の `chantBreakCallPopScale`）をかけた値より大きくする（太字 44px・縁 6・倍率 1.4 で約 35）。字体・縁・その倍率を変えたら見直す）、`font` は字体、`color` は文字の色、`strokeColor`・`strokeWidth` は縁の色と太さ（px）
 * @property {{ offsetX: number, offsetY: number, font: string, color: string, strokeColor: string, strokeWidth: number }} endure 城が倒れずに残ったときの「不屈！」の文字（初期値。試遊で決め直す）。`offsetX`・`offsetY` は城の絵の原点（`BattleLayout.castlePlace`。足元の基準の線の上）から文字の中心までのずらし量（px。上は負）、`font` は字体、`color` は文字の色、`strokeColor`・`strokeWidth` は縁の色と太さ（px）
 * @property {{ offsetX: number, offsetY: number, font: string, color: string, strokeColor: string, strokeWidth: number }} ailmentGuardCall 敵の妨害を防いだときの「防いだ！」の文字（初期値。試遊で決め直す）。項目の意味は `endure` と同じ。「不屈！」と同時に出ても文字が重ならないよう、`endure` より下に置く（上は城の HP のゲージに重なる）
 * @property {{ gap: number, font: string, color: string, strokeColor: string, strokeWidth: number }} bulwarkCall 先頭で受け止める勇者の上の「受け止め N」の文字（初期値。試遊で決め直す）。x は `troops.bulwark.x`、`gap` は勇者の強さの数字（`heroPowerLabel`）の上端と文字の下端の間（px）、`font` は字体、`color` は文字の色、`strokeColor`・`strokeWidth` は縁の色と太さ（px）
 * @property {{ offsetX: number, offsetY: number, radius: number, rimWidth: number, rimColor: string, arrowWidth: number, arrowColor: string }} castleRiposte 城のそばの返す印（英雄の玉の色の小さい丸と返る矢印。初期値。試遊で決め直す）。`offsetX`・`offsetY` は城の絵の原点（`BattleLayout.castlePlace`）から丸の中心までのずらし量（px。上は負。守りのドーム・結界の数字・弓兵と重ならない、城の右上の空いた所）、`radius` は丸の半径（px）、`rimWidth`・`rimColor` は丸の縁の太さ（px）と色、`arrowWidth`・`arrowColor` は矢印の線の太さ（px）と色
 * @property {{ coinSize: number, arcH: number, spreadY: number }} theft 行動回数を奪われるときの金貨（城の当たりの範囲の中心から敵の体の中心へ飛ぶ）。`coinSize` は金貨の絵の長い方の辺（px）、`arcH` は弧の頂点の持ち上がり（px）、`spreadY` は着く位置を金貨の番号ごとに縦にずらす幅（px。試遊で決め直す初期値）
 * @property {{ radius: number, glowRadius: number, glowAlpha: number, arcH: number, tailCount: number, tailStep: number, color: string, glowColor: string }} riposte 英雄の返しの光（盾の兵の当たる位置から敵の体へ弧を描いて飛ぶ。初期値。試遊で決め直す）。`radius` は芯の半径（px）、`glowRadius` は外の光の半径（px）、`glowAlpha` は外の光の濃さ（0〜1）、`arcH` は弧の頂点の持ち上がり（px）、`tailCount` は尾の丸の数、`tailStep` は尾の丸の間（進み具合の差）、`color` は芯の色、`glowColor` は外の光と尾の色
 * @property {{ radius: number, glowRadius: number, coreColor: string, midColor: string, rimColor: string, midStop: number, glowColor: string, glowEdgeColor: string, tailLength: number, tailColor: string, tailEndColor: string, startDx: number, startDy: number, bulwarkDx: number, bulwarkDy: number, burstScale: number }} meteor メテオの岩（空から落ちて的に当たる光の岩。初期値。試遊で決め直す）。`radius` は岩の半径（px。兵の大きさ `troops.size` の2倍以上）、`glowRadius` は外の光の半径（px）、`coreColor`・`midColor`・`rimColor` は岩の中心・中ほど・縁の色、`midStop` は中ほどの色を置く位置（中心が 0、縁が 1）、`glowColor`・`glowEdgeColor` は外の光の中心と端の色、`tailLength` は尾の長さ（px）、`tailColor`・`tailEndColor` は尾の根元と先の色、`startDx`・`startDy` は落ち始めの位置の最初の的からのずれ（px）、`bulwarkDx`・`bulwarkDy` は勇者が受け止める間の岩の中心の、勇者の足元の高さの中央からのずれ（px。岩が来た右上の側へずらし、勇者の体と頭の上の数字に岩が重ならない長さにする。`radius` を変えたら見直す）、`burstScale` は消え終わりの大きさの倍率
 * @property {{ topY: number, maxW: number, minW: number, padX: number, padY: number, lineH: number, textSize: number, radius: number, tailW: number, tailH: number, fill: string, strokeColor: string, strokeWidth: number, textColor: string }} enemyLine 敵のせりふの吹き出し（敵の下に出し、しっぽは上向き。初期値。試遊で決め直す）。`topY` は板の上端の y、`maxW`・`minW` は板の最大・最小の幅、`padX`・`padY` は左右・上下の余白、`lineH` は1行の高さ、`textSize` は文字の大きさ（px。太字の sans-serif。板の幅の式は1字をこの幅として数える）、`radius` は角の丸み、`tailW`・`tailH` はしっぽの幅と高さ、`fill`・`strokeColor`・`textColor` は板・縁・文字の色、`strokeWidth` は縁の太さ（px）。中心 x は持たない（`enemy.cx` を `js/view/layout.js` が `createEnemyLineLayout` に渡す）。大きさの式は `js/view/enemyLineLayout.js` の `boxFor`
 * @property {{ size: number, centerRatio: number, radiusX: number, radiusY: number, periodMs: number, arcHeight: number, sinkFrom: number, sinkSpan: number }} studyOrbs 行動の積み上げの光の弾（敵の周りの楕円の道を回る。初期値。試遊で決め直す）。`size` は直径（px）、`centerRatio` は道の中心の y（体の枠の上端から高さの何割か。x は枠の中央）、`radiusX`・`radiusY` は道の横と縦の半径（px）、`periodMs` は1周の時間（ms）、`arcHeight` は生まれた所から席へ飛ぶ弧の高さ（px）、`sinkFrom` は体の奥の席へ飛ぶ弾が体の後ろへ沈み始める進み具合、`sinkSpan` は沈みきるまでの進み具合の幅
 * @property {{ dx: number, dy: number, pitch: number, iconSize: number, gap: number, maxW: number, font: string, color: string, strokeColor: string, strokeWidth: number }} learnedCall 変身で受け継いで強くなった量の文字（城と元の形態の体の間に、スートの絵と文字の行を縦に並べる。初期値。試遊で決め直す）。`dx`・`dy` は元の形態の体の枠の左上から、行の左端（絵の左端）と1行目の中心までのずらし量（px。左は負）、`pitch` は行の間、`iconSize` はスートの絵の長い方の辺、`gap` は絵と文字の間、`maxW` は文字の最大の幅（px）、`font` は字体、`color` は文字の色、`strokeColor`・`strokeWidth` は縁の色と太さ（px）
 */

/**
 * 戦闘の段の共通の見え方の値（凍結）。
 * @type {Readonly<BattleStageLooks>}
 */
export const BATTLE_STAGE_LOOKS = Object.freeze({
  backdrops: Object.freeze({
    act1: Object.freeze({ sprite: 'backgroundAct1' }),
    act2: Object.freeze({ sprite: 'backgroundAct2' }),
    act3: Object.freeze({ sprite: 'backgroundAct3' }),
    act4: Object.freeze({ sprite: 'backgroundAct4' }),
    act5: Object.freeze({ sprite: 'backgroundAct5' }),
    act6: Object.freeze({ sprite: 'backgroundAct6' }),
  }),
  ground: Object.freeze({ offset: 25 }),
  castle: Object.freeze({
    cx: 288,
    centerDx: -42.5,
    width: 145,
    height: 302,
    bottomDy: 107.5,
    hitArea: Object.freeze({ x: 0.15, y: 0.3, w: 0.7, h: 0.5 }),
    guard: Object.freeze({ pad: 0.12, hitW: 16 }),
    archer: Object.freeze({ dx: 0.5, dy: 0.25 }),
    bowmen: Object.freeze({
      max: 8,
      homes: Object.freeze([
        Object.freeze({ dx: -30, dy: -34 }),
        Object.freeze({ dx: -16, dy: -36 }),
        Object.freeze({ dx: -45, dy: -30 }),
        Object.freeze({ dx: -50, dy: 5 }),
        Object.freeze({ dx: -64, dy: 12 }),
        Object.freeze({ dx: -80, dy: 1 }),
        Object.freeze({ dx: -94, dy: 3 }),
        Object.freeze({ dx: -107, dy: 1 }),
      ]),
      label: Object.freeze({ dx: -22, dy: 48 }),
      labelSize: 20,
      labelColor: '#ffffff',
      markSize: 16,
      markGap: 2,
      gainColor: '#8dff9a',
      lossColor: '#ff7a6a',
      stroke: '#1a1008',
      strokeWidth: 4,
    }),
    traps: Object.freeze({
      max: 8,
      homes: Object.freeze([
        Object.freeze({ dx: 34, dy: 28 }),
        Object.freeze({ dx: 14, dy: 40 }),
        Object.freeze({ dx: 52, dy: 46 }),
        Object.freeze({ dx: 30, dy: 62 }),
        Object.freeze({ dx: 8, dy: 62 }),
        Object.freeze({ dx: 70, dy: 68 }),
        Object.freeze({ dx: 48, dy: 78 }),
        Object.freeze({ dx: 20, dy: 84 }),
      ]),
      label: Object.freeze({ dx: 34, dy: 108 }),
      labelSize: 20,
      labelColor: '#ffffff',
      markSize: 16,
      markGap: 2,
      gainColor: '#8dff9a',
      lossColor: '#ff7a6a',
      stroke: '#1a1008',
      strokeWidth: 4,
    }),
  }),
  troops: Object.freeze({
    size: 24,
    campsX: Object.freeze({
      heal: Object.freeze({ x: 20, w: 80 }),
      attack: Object.freeze({ x: 100, w: 90 }),
      defense: Object.freeze({ x: 300, w: 100 }),
      enemy: Object.freeze({ x: 455, w: 45 }),
      enemyGuard: Object.freeze({ x: 525, w: 35 }),
      flame: Object.freeze({ x: 470, w: 80 }),
    }),
    fieldH: 190,
    contactHalfH: 30,
    blockStepX: 30,
    contactGap: 20,
    attackAdvanceX: 250,
    enemyAdvanceX: 60,
    bulwark: Object.freeze({ x: 410, gapY: 40, spanY: 60 }),
  }),
  enemy: Object.freeze({
    cx: 552,
    figureTopPad: 12,
    figureTopBox: 40,
    hordeAreaX: Object.freeze({ x: 580, w: 110 }),
  }),
  minion: Object.freeze({ bandMargin: 10, hatchRise: 2 }),
  shieldMark: Object.freeze({ cols: 5, fill: 0.8 }),
  rageMark: Object.freeze({ size: 40, inset: Object.freeze({ x: 12, y: 12 }) }),
  headLabel: Object.freeze({ size: 20, above: 29, gap: 44 }),
  heroPowerLabel: Object.freeze({ size: 14, gap: 2 }),
  charm: Object.freeze({
    spotX: 0.1,
    spotY: 0.8,
    rowGap: 28,
    orbGap: 16,
    rowWidth: 64,
    orbSize: 22,
    glowWidth: 3,
    glowColor: 'rgba(255, 245, 200, 0.9)',
    scatterPieces: 6,
    scatterPieceBudget: 300,
    scatterDistance: 40,
  }),
  beguile: Object.freeze({
    textX: 0.5,
    textY: 0.3,
    intentGapY: 40,
    font: 'bold 44px sans-serif',
    color: '#ffd6f0',
    strokeColor: 'rgba(80, 20, 70, 0.9)',
    strokeWidth: 6,
  }),
  chantBreak: Object.freeze({
    textX: 0.5,
    textY: 0.3,
    intentGapY: 40,
    font: 'bold 44px sans-serif',
    color: '#e6d2ff',
    strokeColor: 'rgba(40, 10, 70, 0.9)',
    strokeWidth: 6,
  }),
  endure: Object.freeze({
    offsetX: -42.5,
    offsetY: -162.5,
    font: 'bold 44px sans-serif',
    color: '#fff2b0',
    strokeColor: 'rgba(90, 60, 10, 0.9)',
    strokeWidth: 6,
  }),
  ailmentGuardCall: Object.freeze({
    offsetX: -42.5,
    offsetY: -106.5,
    font: 'bold 44px sans-serif',
    color: '#d6f0ff',
    strokeColor: 'rgba(20, 50, 90, 0.9)',
    strokeWidth: 6,
  }),
  bulwarkCall: Object.freeze({
    gap: 4,
    font: 'bold 30px sans-serif',
    color: '#ffffff',
    strokeColor: 'rgba(20, 30, 60, 0.9)',
    strokeWidth: 5,
  }),
  castleRiposte: Object.freeze({ offsetX: 57, offsetY: -148, radius: 15, rimWidth: 2, rimColor: '#222222', arrowWidth: 3, arrowColor: '#ffffff' }),
  theft: Object.freeze({ coinSize: 28, arcH: 70, spreadY: 16 }),
  riposte: Object.freeze({ radius: 9, glowRadius: 18, glowAlpha: 0.45, arcH: 90, tailCount: 5, tailStep: 0.05, color: '#fff1d6', glowColor: '#ff5a3c' }),
  meteor: Object.freeze({
    radius: 70,
    glowRadius: 130,
    coreColor: '#fffbe6',
    midColor: '#ffb347',
    rimColor: '#b8321f',
    midStop: 0.55,
    glowColor: 'rgba(255, 140, 60, 0.75)',
    glowEdgeColor: 'rgba(255, 90, 40, 0)',
    tailLength: 260,
    tailColor: 'rgba(255, 170, 80, 0.85)',
    tailEndColor: 'rgba(255, 90, 40, 0)',
    startDx: 240,
    startDy: -360,
    bulwarkDx: 80,
    bulwarkDy: -52,
    burstScale: 1.8,
  }),
  enemyLine: Object.freeze({
    topY: 276,
    maxW: 304,
    minW: 120,
    padX: 12,
    padY: 6,
    lineH: 26,
    textSize: 20,
    radius: 12,
    tailW: 20,
    tailH: 10,
    fill: '#fdfaf2',
    strokeColor: '#2a2438',
    strokeWidth: 3,
    textColor: '#1c1826',
  }),
  studyOrbs: Object.freeze({ size: 12, centerRatio: 0.655, radiusX: 95, radiusY: 34, periodMs: 6000, arcHeight: 60, sinkFrom: 0.7, sinkSpan: 0.3 }),
  learnedCall: Object.freeze({
    dx: -202,
    dy: 109,
    pitch: 34,
    iconSize: 24,
    gap: 6,
    maxW: 186,
    font: 'bold 24px sans-serif',
    color: '#ffffff',
    strokeColor: 'rgba(30, 12, 52, 0.9)',
    strokeWidth: 5,
  }),
});
