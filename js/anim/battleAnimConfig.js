/**
 * 攻防の演出の設定（段・兵の動き・亡者が待つ場所へ歩く時間・弾かれて落ちる距離・燃える札・段取りの間・自動兵士と攻城兵器の現れ方・駆けつける軍勢の兵が歩いて入る時間とずれ・総攻撃で軍勢の兵が押し寄せる時間・崩れ方・石像が解ける・消える兵の印・ターンの頭の金貨の「+N」の印・石像が現れる時間・視線で石になる・石の盾が砕ける時間・石の飛び方・敵の側の兵・打撃・ヒットマークの時間と大きさ、
 * 兵ごとの動きのずれ・攻撃の兵が当たる間隔、攻防のエフェクトの値・呼吸の深さと速さ・敵の絵の呼吸の深さと速さ、首が生える・首ごとの数字の時間と量（首が落ちる動きは兵と同じ弾んで落ちる式 `popHeight`・`popMs`・`fallAccel` を使う）、魅了の待つ弾が散る時間、魅了（小）の文字と弾の時間、行動回数を奪われるときの金貨が飛ぶ時間、城が倒れずに残る時間と「不屈！」の文字の時間、行動の積み上げの光の弾が飛ぶ時間、デス詠唱の「中断！」とメテオの「不発！」の文字の時間、メテオの岩が落ちる・押し進む・消える時間、デスで兵が倒れて亡者になる時間、城の弓兵の体が戻る時間と「−N」の印の時間と高さ、受け止める勇者が前に立つ時間と受け止めた量の呼びの時間と倍率、受け止めきれなかった石が城へ押し進む時間）を1か所に凍結して持つ。これらの数値は、ほかのファイルに書かない。
 */

/**
 * 攻防の演出の設定。時間の単位はミリ秒。
 * @typedef {Object} BattleAnimConfig
 * @property {number} marchMs 敵兵・攻撃の兵が、相打ちの相手の前（相手のいない兵は進む先）まで1体ずつ進む時間（ms。前から出る遅れは別）。試遊で決め直す。
 * @property {number} clashMs 相打ちの段で、最後の組が跳ねて落ち始めてから段が終わるまでの間（ms）。試遊で決め直す。
 * @property {number} hitMoveMs 残った兵が城・敵に当たる位置まで1体ずつ移動する時間（ms。着いた兵から跳ねて落ちる）。試遊で決め直す。
 * @property {number} minionHatchMs 生まれた子が、敵の絵の足元から待つ場所の家へ跳ぶ時間（ms。前から出る遅れは別）。試遊で決め直す。
 * @property {number} raiseWalkMs 亡者に変わった兵（亡者）が、倒れたその場から待つ場所の家へ歩く時間（ms）。試遊で決め直す。
 * @property {number} hpMs HP の表示が変わる時間の下限（ms。兵が当たる・城に入る間が長ければそちらに合わせる）。試遊で決め直す。
 * @property {number} stepGapMs 段と段の間（ms）。試遊で決め直す。
 * @property {number} endDelayMs 演出が終わってから次のフェーズへ進むまでの間（ms。決着していないとき）。試遊で決め直す。
 * @property {number} burnFlashMs 燃える札1枚が明滅する時間（ms）。全部の札が同時に燃えるときは、全部の札でこの1回分。試遊で決め直す。
 * @property {number} burnFlyMs 燃える札が捨て札へ飛ぶ時間（ms）。全部の札が同時に燃えるときは、全部の札が一緒に飛び、この1回分。試遊で決め直す。
 * @property {number} burnBlinks 燃える札1枚の明滅の回数（回）。全部の札が同時に燃えるときは、全部の札が一緒にこの回数だけ明滅する。試遊で決め直す。
 * @property {'hop'|'sway'} moveStyle 兵の移動の見せ方（'hop'＝弾む／'sway'＝揺れる）。未知の値は使う側で Error。
 * @property {number} hopHeight 弾む移動の持ち上がりの高さ（px）。試遊で決め直す。
 * @property {number} hopPeriodMs 弾む移動の1回の長さ（ms。脚の長さから回数を決める）。試遊で決め直す。
 * @property {number} swayAngle 揺れる移動の最大の傾き（rad）。試遊で決め直す。
 * @property {number} swayPeriodMs 揺れる移動の1回の長さ（ms。脚の長さから回数を決める）。試遊で決め直す。
 * @property {number} moveStaggerMs 兵が前から順に出るときの、1体ごとの遅れ（ms）。試遊で決め直す。
 * @property {number} moveStaggerMaxMs 前から順に出るときの、遅れの広がり全体の上限（ms）。試遊で決め直す。
 * @property {number} moveJitterMs 攻防で兵が出ていく・進む・帰る動きの、兵ごとの動き出しのずれの最大（ms。前からの遅れに足す）。試遊で決め直す。
 * @property {number} speedSpread 兵ごとの動きの長さのばらつきの幅（割合。0.15 なら基準の 0.85〜1.15 倍）。試遊で決め直す。
 * @property {number} popHeight 跳ねて落ちるときの、跳ねる高さ（px）。試遊で決め直す。
 * @property {number} popMs 跳ねて落ちるときに、頂点へ着くまでの時間（ms）。試遊で決め直す。
 * @property {number} fallAccel 跳ねた後に落ちる加速（px/ms²）。試遊で決め直す。
 * @property {number} knockDistance 倒れるとき、跳ね始めから消えるまでに進む向きと逆へ弾かれる横の距離の合計（px）。試遊で決め直す。
 * @property {number} fallStaggerMs 前から順に跳ねて落ちるときの、1組ごとの遅れ（ms）。試遊で決め直す。
 * @property {number} fallStaggerMaxMs 前から順に跳ねて落ちるときの、遅れの広がり全体の上限（ms）。試遊で決め直す。
 * @property {number} healMoveMs 修理の兵が城へ入るまで移動する時間（ms）。試遊で決め直す。
 * @property {number} returnMs 使われなかった兵が城へ帰るまで移動する時間（ms）。試遊で決め直す。
 * @property {number} landMs 段取りの間、弾けた玉から出た兵が家へ跳ぶ時間（ms）。試遊で決め直す。
 * @property {number} landStaggerMs 段取りの間、兵が1体ずつ飛び出すときの1体ごとの遅れ（ms）。試遊で決め直す。
 * @property {number} landStaggerMaxMs 段取りの間、飛び出す遅れの広がり全体の上限（ms）。試遊で決め直す。
 * @property {number} landJitterMs 段取りの間、兵が家へ跳ぶ動きの、兵ごとの動き出しのずれの最大（ms。前からの遅れに足す）。試遊で決め直す。
 * @property {number} autoTroopAppearMs 自動兵士が（ターンの始まりに）陣地の家へその場で濃くなって現れる時間（ms）。試遊で決め直す。
 * @property {number} stoneThawMs 石像が解けるとき、石像が消えて同じ家に生きた兵が濃くなって現れるまでの時間（ms）。試遊で決め直す。
 * @property {number} emberBurnMs 残り火で燃える兵が、持ち場の炎の所に着いて（自動兵士は現れきって）から、炎と一緒に消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} emberLightMs 攻防の最後に持ち場へ残り火が付く段の長さ（ms）。試遊で決め直す。
 * @property {number} vanishMarkMs 放った兵が消えるときの灰色の「−N」の印が、浮いて消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} vanishMarkRise 「−N」の印が浮き上がる高さ（px）。試遊で決め直す。
 * @property {number} coinIncomeMarkMs ターンの頭の金貨の「+N」の印（商人など常駐の英雄が足した量）が、浮いて消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} coinIncomeMarkRise 金貨の「+N」の印が浮き上がる高さ（px）。試遊で決め直す。
 * @property {number} stoneAppearMs 視線で兵が石像になるとき、石像が濃くなって現れる時間（ms）。試遊で決め直す。
 * @property {number} petrifyDelayMs 視線の段の始めから、陣地の生きた兵が消えて石像が現れ始めるまでの間（ms）。試遊で決め直す。
 * @property {number} petrifyAfterMs 石像が現れ始めてから、視線の段が終わるまでの間（ms。`stoneAppearMs` 以上にする）。試遊で決め直す。
 * @property {number} deathDelayMs デスの段の始めから、最初の兵が倒れる（亡者に替わる）までの間（ms）。試遊で決め直す。
 * @property {number} deathStaggerMs デスで兵が1体ずつ倒れるときの、1体ごとの遅れ（ms）。試遊で決め直す。
 * @property {number} deathStaggerMaxMs デスで兵が倒れる遅れの広がり全体の上限（ms）。試遊で決め直す。
 * @property {number} deathWalkMs デスで倒れた兵が替わった亡者が、倒れた所から待つ場所へ歩く時間（ms）。試遊で決め直す。
 * @property {number} deathAfterMs デスで最後の兵が倒れてから、デスの段が終わるまでの間（ms）。試遊で決め直す。
 * @property {number} crackStaggerMs 石の盾が砕けるとき、石像が前から1体ずつ減る間隔の上限（ms）。試遊で決め直す。
 * @property {number} crackStaggerMaxMs 石像が砕ける間隔の広がり全体の上限（ms）。試遊で決め直す。
 * @property {number} siegeArriveMs 攻城兵器が（ターンの始まりに）上から落ちて濃くなって現れる時間（ms）。試遊で決め直す。
 * @property {number} siegeDropH 攻城兵器が現れるときに落ちてくる高さ（px。始めは足元よりこの分だけ上）。試遊で決め直す。
 * @property {number} siegeBreakMs 攻城兵器が（壊れた・撃った・本体を倒したときに）傾いて沈みながら薄くなって消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} siegeBreakTilt 攻城兵器が崩れて消えるときの、足元を軸にした傾き（rad）。試遊で決め直す。
 * @property {number} siegeBreakSink 攻城兵器が崩れて消えるときの、沈む量（px）。試遊で決め直す。
 * @property {number} siegeShotMs 攻城兵器の石が飛ぶ時間（ms。城（守りで防いだ石はドームの縁）へ飛ぶ石と、受け止める勇者へ飛ぶ石の両方に使う）。試遊で決め直す。
 * @property {number} siegeShotArcH 攻城兵器の石の弧の高さ（px。真ん中で直線より上へ持ち上がる量）。試遊で決め直す。
 * @property {number} legionSortieMs 総攻撃で軍勢の兵が、並んでいた場所から陣地の家まで動く時間（ms。その敵の `show.pace.moveScale` を掛ける）。試遊で決め直す。
 * @property {number} legionArriveMs 段取りの間に、駆けつけた軍勢の兵が歩いて並ぶ場所へ入る時間（ms）。試遊で決め直す。
 * @property {number} legionArriveDx 駆けつける軍勢の兵の歩き始めの、並ぶ場所から右へのずれ（px）。試遊で決め直す。
 * @property {number} burrowArriveMs 段取りの間に、穴を掘った敵の穴掘りが右から待つ場所へ入る時間（ms）。試遊で決め直す。
 * @property {number} burrowArriveDx 穴掘りの歩き始めの、待つ場所から右へのずれ（px）。試遊で決め直す。
 * @property {number} burrowHoleFadeMs 足元の穴が現れる・消える時間（ms。待つ場所では着いた後に現れ、倒れた穴掘りの穴は消える。城の前の穴の現れる・消えるにも使う）。試遊で決め直す。
 * @property {number} burrowPopMs 城の前の穴から穴掘りが下から出てくる時間（ms）。試遊で決め直す。
 * @property {number} burrowVanishMs 城を攻撃した穴掘りが消える時間（ms）。城へ進む時間は `hitMoveMs` を使う。試遊で決め直す。
 * @property {number} burrowSinkMs 生き残った穴掘りが穴の中へ沈む時間（ms）。試遊で決め直す。
 * @property {number} enterMs 敵の側の兵（群れの敵の兵・炎）が画面の外・サラマンダーの口から陣地の家まで動く時間（ms。前から出る遅れは別。その敵の `show.pace.moveScale`（`enemyShows.js` の `enemyPace`）を掛ける）。試遊で決め直す。
 * @property {number} strikeStaggerMs 飛ぶもののない打撃で、防御の兵・城に1つずつ当たる間隔の上限（ms）。試遊で決め直す。
 * @property {number} strikeStaggerMaxMs 打撃の間隔の広がり全体の上限（ms）。試遊で決め直す。
 * @property {number} hitStaggerMs 攻撃の兵が敵（群れ・絵・シールド）に1体ずつ当たる間隔の上限（ms）。試遊で決め直す。
 * @property {number} hitStaggerMaxMs 敵に当たる間隔の広がり全体の上限（ms）。試遊で決め直す。
 * @property {number} hitMarkMs ヒットマークが出てから消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} hitMarkSize ヒットマークの大きさ（px。絵の長い方の辺）。試遊で決め直す。
 * @property {number} burnFireRatio 燃える札の上に出す炎の大きさの、札の幅に対する割合。全部の札が同時に燃えるときも、札ごとの炎をこの大きさで出す。試遊で決め直す。
 * @property {number} hitStopMs 普通の当たり1回のヒットストップ（ms）。試遊で決め直す。
 * @property {number} hitStopCapMs 普通の段の中で止まる時間の合計の上限（ms）。試遊で決め直す。
 * @property {number} heavyStopMs 大きな一撃の当たり1回のヒットストップ（ms）。試遊で決め直す。
 * @property {number} heavyStopCapMs 大きな一撃の段の中で止まる時間の合計の上限（ms）。試遊で決め直す。
 * @property {number} flashMs 当たりの白い光が出てから消えるまで（ms）。試遊で決め直す。
 * @property {number} flashSize 白い光の最大の直径（px）。試遊で決め直す。
 * @property {number} damagePopMs 「-1」が浮いて消えるまで（ms）。試遊で決め直す。
 * @property {number} damagePopRise 「-1」が浮き上がる高さ（px）。試遊で決め直す。
 * @property {number} damagePopSize 「-1」の文字の大きさ（px）。試遊で決め直す。
 * @property {number} sparkCount ダメージの当たり1回の粒の数。試遊で決め直す。
 * @property {number} repairSparkCount 修理の兵1体の粒の数。試遊で決め直す。
 * @property {number} sparkMs 粒が消えるまで（ms）。試遊で決め直す。
 * @property {number} sparkSpeed 粒の速さの最大（px/ms）。試遊で決め直す。
 * @property {number} sparkGravity 粒の落ちる加速（px/ms²。修理の粒は上へ）。試遊で決め直す。
 * @property {number} sparkSize 粒の大きさ（px。正方形の辺）。試遊で決め直す。
 * @property {number} sparkMax 同時に見える粒の数の上限。試遊で決め直す。
 * @property {number} shakeAmp 揺れの強さ（px）。試遊で決め直す。
 * @property {number} shakeMs 大きな一撃の当たりから揺れが収まるまで（ms）。試遊で決め直す。
 * @property {number} shakePeriodMs 揺れの1往復（ms）。試遊で決め直す。
 * @property {number} breathDepth 呼吸の深さ（縦の伸び縮みの割合）。試遊で決め直す。
 * @property {number} breathPeriodMs 呼吸の1回（ms）。試遊で決め直す。
 * @property {number} figureBreathDepth 絵の敵の待機の伸び縮みの深さ（縦の伸び縮みの割合）。試遊で決め直す。
 * @property {number} figureBreathPeriodMs 絵の敵の待機の伸び縮みの1回（ms）。試遊で決め直す。
 * @property {number} rushPower 踏み込みの加速の強さ（進み具合の累乗。1 で等速）。試遊で決め直す。
 * @property {number} chargeMs ための段の長さ（ms）。試遊で決め直す。
 * @property {number} chargeLean ための動きで後ろへ反る角度（rad）。試遊で決め直す。
 * @property {number} chargeSwell ための動きで膨らむ割合。試遊で決め直す。
 * @property {number} chargeDim ための段で戦闘の段が暗くなる濃さ（0〜1）。試遊で決め直す。
 * @property {number} fireFlashMs 撃つ瞬間の段の光が消えるまで（ms）。試遊で決め直す。
 * @property {number} fireFlashAlpha 撃つ瞬間の段の光の濃さ（0〜1）。試遊で決め直す。
 * @property {number} dentInMs スライムの体に当たってから、へこみが 0→1 になるまで（ms）。試遊で決め直す。
 * @property {number} dentOutMs へこみが 1→0 に戻るまで（ms。倒れ始めの手前でへこみを消す長さにも使う）。試遊で決め直す。
 * @property {number} dentSquash へこみの量 1 のときの縦の縮み（割合）。試遊で決め直す。
 * @property {number} dentWiden へこみの量 1 のときの横の広がり（割合）。試遊で決め直す。
 * @property {number} regrowMs 全回復の段で、敵の HP の表示が最大まで上がる時間と、首が生える（薄い状態から現れる）時間（ms）。試遊で決め直す。
 * @property {number} headLabelMs 首ごとの数字が出てから、浮き上がって消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} headLabelRise 首ごとの数字が浮き上がる高さ（px）。試遊で決め直す。
 * @property {number} charmScatterMs 攻防の終わりに、敵の後ろで待っていた魅了の弾が散って消える段の長さ（ms）。試遊で決め直す。
 * @property {number} beguileCallMs 魅了（小）の「魅了！」の文字が出てから消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} beguileCallPopMs 「魅了！」の文字がぽんと出る（大きさが戻る）時間（ms）。試遊で決め直す。
 * @property {number} beguileCallFadeMs 「魅了！」の文字が終わりで薄くなる時間（ms）。試遊で決め直す。
 * @property {number} beguileCallPopScale 「魅了！」の文字が出る瞬間の大きさの倍率（1 へ戻る）。試遊で決め直す。
 * @property {number} beguileLaunchMs 段の始めから、奪われる兵が光の弾になって飛び立ち始めるまでの間（ms）。試遊で決め直す。
 * @property {number} beguileStaggerMs 奪われる兵が1体ずつ飛び立つときの1体ごとの遅れ（ms）。試遊で決め直す。
 * @property {number} beguileStaggerMaxMs 飛び立つ遅れの広がり全体の上限（ms）。試遊で決め直す。
 * @property {number} beguileFlyMs 光の弾が敵へ飛ぶ時間（ms）。試遊で決め直す。
 * @property {number} beguileAbsorbMs 敵へ吸い込まれる弾（剣・盾）が着いてから消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} beguileAfterMs 最後の弾が着いてから、魅了（小）の段が終わるまでの間（ms）。試遊で決め直す。
 * @property {number} theftCoinsPerAction 行動回数が 1 減るごとに城から敵へ飛ぶ金貨の枚数。試遊で決め直す。
 * @property {number} theftCoinFlyMs 金貨が城から敵へ飛ぶ時間（ms）。試遊で決め直す。
 * @property {number} theftCoinStaggerMs 金貨が1枚ずつ出るときの1枚ごとの遅れ（ms）。試遊で決め直す。
 * @property {number} theftCoinStaggerMaxMs 金貨が出る遅れの広がり全体の上限（ms）。試遊で決め直す。
 * @property {number} studyOrbFlyMs 行動の積み上げの光の弾が、生まれた所から敵の周りの席まで飛ぶ時間（ms。着いた時刻にその種類のせりふが出る）。試遊で決め直す。
 * @property {number} riposteFlyMs 返しの光が盾の兵の当たる位置から敵の体へ飛ぶ時間（ms。着いた時刻に敵の HP の表示・体・数字が動く）。試遊で決め直す。
 * @property {number} endureDelayMs 城が倒れずに残る段で、城の HP が 0 のまま止まる間（ms。この後に HP が戻り始める）。試遊で決め直す。
 * @property {number} endureRiseMs 城の HP の表示が 0 から残る HP まで戻る時間（ms）。試遊で決め直す。
 * @property {number} endureCallMs 「不屈！」「防いだ！」の文字が出てから消えるまでの時間（ms。段 `ailmentGuard` の長さも決める）。試遊で決め直す。
 * @property {number} endureCallPopMs 「不屈！」「防いだ！」の文字がぽんと出る（大きさが戻る）時間（ms）。試遊で決め直す。
 * @property {number} endureCallFadeMs 「不屈！」「防いだ！」の文字が終わりで薄くなる時間（ms）。試遊で決め直す。
 * @property {number} endureCallPopScale 「不屈！」「防いだ！」の文字が出る瞬間の大きさの倍率（1 へ戻る）。試遊で決め直す。
 * @property {number} chantBreakCallMs デス詠唱が止まったときの「中断！」の文字（メテオの「不発！」も共用。以下の `chantBreakCall*` も同じ）が出てから消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} chantBreakCallPopMs 「中断！」「不発！」の文字がぽんと出る（大きさが戻る）時間（ms）。試遊で決め直す。
 * @property {number} chantBreakCallFadeMs 「中断！」「不発！」の文字が終わりで薄くなる時間（ms）。試遊で決め直す。
 * @property {number} chantBreakCallPopScale 「中断！」「不発！」の文字が出る瞬間の大きさの倍率（1 へ戻る）。試遊で決め直す。
 * @property {number} meteorFallMs メテオの岩が空から最初の的へ落ちる段の長さ（ms。岩が着くのはこの後の `stepGapMs` の終わり）。試遊で決め直す。
 * @property {number} meteorPushMs メテオの岩が前の的から次の的へ押し進む段の長さ（ms。同じく `stepGapMs` の終わりに着く）。試遊で決め直す。
 * @property {number} meteorFadeMs 最後の打撃の段が終わってから、メテオの岩が大きく薄くなって消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} bulwarkStandMs 受け止める勇者が前の立つ所へ進む時間（ms）。試遊で決め直す。
 * @property {number} bulwarkCallMs 受け止めた量の呼びが、最後の当たりから消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} bulwarkCallPopMs 受け止めた量の呼びが、大きく出てから元の大きさになるまでの時間（ms）。試遊で決め直す。
 * @property {number} bulwarkCallFadeMs 受け止めた量の呼びが、終わりに薄くなって消える時間（ms）。試遊で決め直す。
 * @property {number} bulwarkCallPopScale 受け止めた量の呼びが出るときの倍率。試遊で決め直す。
 * @property {number} siegePushMs 勇者が受けきれなかった兵器の石が、勇者から城（か縁）へ押し進む時間（ms）。`stepGapMs` より長くする（石の着く時刻が段の始めより前になるため）。試遊で決め直す。
 * @property {number} bowmenReturnMs 城の弓兵の体が城に戻る・空いた所に補うときに濃くなる時間（ms）。試遊で決め直す。
 * @property {number} bowmenMarkMs 攻防の間の城の弓兵と罠の「−N」の印が、浮いて消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} bowmenMarkRise 城の弓兵と罠の「−N」の印が浮き上がる高さ（px）。試遊で決め直す。
 * @property {number} trapSnapMs 攻撃を受けた罠が、少し広がって薄くなって消えるまでの時間（ms）。試遊で決め直す。
 * @property {number} trapSnapScale 消える罠が広がりきったときの大きさの倍率（1 から）。試遊で決め直す。
 * @property {number} trapAppearMs 空いた所に補う罠が濃くなる時間（ms）。試遊で決め直す。
 */

/**
 * 攻防の演出の設定（凍結）。値は試遊で決め直す。
 * @type {Readonly<BattleAnimConfig>}
 */
export const BATTLE_ANIM = Object.freeze({
  marchMs: 700,
  clashMs: 400,
  hitMoveMs: 350,
  minionHatchMs: 450,
  raiseWalkMs: 700,
  hpMs: 300,
  stepGapMs: 150,
  endDelayMs: 500,
  burnFlashMs: 400,
  burnFlyMs: 250,
  burnBlinks: 2,
  moveStyle: 'hop',
  hopHeight: 6,
  hopPeriodMs: 200,
  swayAngle: 0.2,
  swayPeriodMs: 300,
  moveStaggerMs: 12,
  moveStaggerMaxMs: 300,
  moveJitterMs: 300,
  speedSpread: 0.15,
  popHeight: 16,
  popMs: 150,
  fallAccel: 0.003,
  knockDistance: 50,
  fallStaggerMs: 15,
  fallStaggerMaxMs: 250,
  healMoveMs: 600,
  returnMs: 450,
  landMs: 400,
  landStaggerMs: 10,
  landStaggerMaxMs: 300,
  landJitterMs: 300,
  autoTroopAppearMs: 300,
  stoneThawMs: 400,
  emberBurnMs: 200,
  emberLightMs: 300,
  vanishMarkMs: 600,
  vanishMarkRise: 28,
  coinIncomeMarkMs: 900,
  coinIncomeMarkRise: 24,
  stoneAppearMs: 300,
  petrifyDelayMs: 350,
  petrifyAfterMs: 600,
  deathDelayMs: 350,
  deathStaggerMs: 30,
  deathStaggerMaxMs: 900,
  deathWalkMs: 700,
  deathAfterMs: 400,
  crackStaggerMs: 60,
  crackStaggerMaxMs: 500,
  siegeArriveMs: 300,
  siegeDropH: 60,
  siegeBreakMs: 500,
  siegeBreakTilt: 0.35,
  siegeBreakSink: 16,
  siegeShotMs: 600,
  siegeShotArcH: 120,
  legionSortieMs: 500,
  legionArriveMs: 500,
  legionArriveDx: 200,
  burrowArriveMs: 500,
  burrowArriveDx: 160,
  burrowHoleFadeMs: 200,
  burrowPopMs: 250,
  burrowVanishMs: 250,
  burrowSinkMs: 400,
  enterMs: 600,
  strikeStaggerMs: 90,
  strikeStaggerMaxMs: 1200,
  hitStaggerMs: 80,
  hitStaggerMaxMs: 1000,
  hitMarkMs: 250,
  hitMarkSize: 40,
  burnFireRatio: 0.6,
  hitStopMs: 30,
  hitStopCapMs: 150,
  heavyStopMs: 90,
  heavyStopCapMs: 450,
  flashMs: 120,
  flashSize: 30,
  damagePopMs: 600,
  damagePopRise: 28,
  damagePopSize: 22,
  sparkCount: 4,
  repairSparkCount: 3,
  sparkMs: 350,
  sparkSpeed: 0.15,
  sparkGravity: 0.0006,
  sparkSize: 4,
  sparkMax: 160,
  shakeAmp: 7,
  shakeMs: 260,
  shakePeriodMs: 45,
  breathDepth: 0.05,
  breathPeriodMs: 1600,
  figureBreathDepth: 0.025,
  figureBreathPeriodMs: 2000,
  rushPower: 2.2,
  chargeMs: 900,
  chargeLean: 0.12,
  chargeSwell: 0.08,
  chargeDim: 0.35,
  fireFlashMs: 220,
  fireFlashAlpha: 0.6,
  dentInMs: 60,
  dentOutMs: 220,
  dentSquash: 0.18,
  dentWiden: 0.08,
  regrowMs: 600,
  headLabelMs: 700,
  headLabelRise: 24,
  charmScatterMs: 600,
  beguileCallMs: 900,
  beguileCallPopMs: 150,
  beguileCallFadeMs: 250,
  beguileCallPopScale: 1.4,
  beguileLaunchMs: 250,
  beguileStaggerMs: 80,
  beguileStaggerMaxMs: 300,
  beguileFlyMs: 450,
  beguileAbsorbMs: 200,
  beguileAfterMs: 250,
  theftCoinsPerAction: 2,
  theftCoinFlyMs: 500,
  theftCoinStaggerMs: 80,
  theftCoinStaggerMaxMs: 300,
  riposteFlyMs: 500,
  studyOrbFlyMs: 500,
  endureDelayMs: 200,
  endureRiseMs: 500,
  endureCallMs: 1100,
  endureCallPopMs: 150,
  endureCallFadeMs: 250,
  endureCallPopScale: 1.4,
  chantBreakCallMs: 1000,
  chantBreakCallPopMs: 150,
  chantBreakCallFadeMs: 250,
  chantBreakCallPopScale: 1.4,
  meteorFallMs: 700,
  meteorPushMs: 250,
  meteorFadeMs: 400,
  bulwarkStandMs: 450,
  bulwarkCallMs: 900,
  bulwarkCallPopMs: 150,
  bulwarkCallFadeMs: 250,
  bulwarkCallPopScale: 1.4,
  siegePushMs: 250,
  bowmenReturnMs: 200,
  bowmenMarkMs: 900,
  bowmenMarkRise: 18,
  trapSnapMs: 180,
  trapSnapScale: 1.3,
  trapAppearMs: 200,
});
