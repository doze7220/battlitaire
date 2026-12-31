/**
 * 責務: 効果音と BGM の名前とパスの一覧・SE と BGM の音量の初期値・BGM のフェードと待ち時間・ファンファーレの長さ・激昂していないとき・しているときの戦闘の曲の表（共通と敵ごと）・連鎖の音程の調整値・当たりの音と燃える音を間引く時間を1か所に凍結して持つ。
 * 値だけを持ち、oz も js/ のほかのファイルも import しない。音を鳴らさない。
 * 敵の種類の識別子ごとの当たりの音の高さ（ENEMY_HIT_RATE）も持つ。
 */

/**
 * 効果音の名前 → ページ（index.html）からの相対パス。`BGM_FILES` と合わせて `Assets.load` の `sounds` に渡す。
 * 音を差し替えるときは、同じ名前のファイルを置き換えるか、ここのパスを書き換える。
 * - ready: 「準備終了」のロゴが出たときの音
 * - battleStart: 「BATTLE!」のロゴが出たときの音
 * - win: 敵を倒したときのファンファーレ
 * - winBoss: ACT のボスを倒したときのファンファーレ
 * - winAll: 全クリアのファンファーレ
 * - lose: 負けたときのファンファーレ
 * - start: 「はじめる」などでゲームを始めるときのファンファーレ
 * - heroJoin: 英雄をもらうときのファンファーレ
 * - transform: 敵が次の形態に変身するときの音
 * - meteor: 魔王のメテオの音
 * - enrage: 敵が激昂に替わったときの音
 * - burn: 札や兵が燃えるときの音
 * @type {Readonly<Record<string, string>>}
 */
export const SOUND_FILES = Object.freeze({
  flip: './assets/sounds/flip.chip.json',
  place: './assets/sounds/place.chip.json',
  discard: './assets/sounds/discard.chip.json',
  release: './assets/sounds/release.chip.json',
  chain: './assets/sounds/chain.chip.json',
  ready: './assets/sounds/ready.chip.json',
  battleStart: './assets/sounds/battleStart.chip.json',
  block: './assets/sounds/block.chip.json',
  castleHit: './assets/sounds/castleHit.chip.json',
  enemyHit: './assets/sounds/enemyHit.chip.json',
  heal: './assets/sounds/heal.chip.json',
  win: './assets/sounds/win.chip.json',
  winBoss: './assets/sounds/winBoss.chip.json',
  winAll: './assets/sounds/winAll.chip.json',
  lose: './assets/sounds/lose.chip.json',
  start: './assets/sounds/start.chip.json',
  heroJoin: './assets/sounds/heroJoin.chip.json',
  giantAttack: './assets/sounds/giantAttack.chip.json',
  dragonClaw: './assets/sounds/dragonClaw.chip.json',
  dragonBreath: './assets/sounds/dragonBreath.chip.json',
  transform: './assets/sounds/transform.chip.json',
  meteor: './assets/sounds/meteor.chip.json',
  enrage: './assets/sounds/enrage.chip.json',
  burn: './assets/sounds/burn.chip.json',
  hammer: './assets/sounds/hammer.chip.json',
  fortDone: './assets/sounds/fortDone.chip.json',
});

/**
 * BGM の名前 → ページ（index.html）からの相対パス。効果音の一覧と同じ `Assets.load` の `sounds` に合わせて渡す（エンジンは SE と BGM を一覧で区別しない）。
 * 一覧を分けるのは BGM と効果音を見分けるためだけ。**`SOUND_FILES` と名前を重ねてはならない**（同じ `sounds` に入るため）。
 * @type {Readonly<Record<string, string>>}
 */
export const BGM_FILES = Object.freeze({
  title: './assets/bgm/title.chip.json',
  map: './assets/bgm/map.chip.json',
  stage: './assets/bgm/stage.chip.json',
  rage: './assets/bgm/rage.chip.json',
  boss: './assets/bgm/boss.chip.json',
  emperor: './assets/bgm/emperor.chip.json',
  demonLord: './assets/bgm/demonLord.chip.json',
  darkDragon: './assets/bgm/darkDragon.chip.json',
  result: './assets/bgm/result.chip.json',
});

/**
 * `Sound.seVolume` の初期値（0〜1）。試遊で決め直す。
 * 保存の初期値として `settingsStore.js` が使う。
 * @type {number}
 */
export const SE_VOLUME = 0.7;

/**
 * `Sound.bgmVolume` の初期値（0〜1）。試遊で決め直す。
 * 保存の初期値として `settingsStore.js` が使う。
 * @type {number}
 */
export const BGM_VOLUME = 0.5;

/**
 * 敵ごとの表（`ENEMY_BATTLE_BGM`）にない敵の、戦闘の曲の名前（`BGM_FILES` の名前）。
 * - normal: 敵が激昂していないとき
 * - enraged: 敵が激昂しているとき
 * @type {Readonly<{normal: string, enraged: string}>}
 */
export const BATTLE_BGM = Object.freeze({ normal: 'stage', enraged: 'rage' });

/**
 * 敵の種類の識別子 → その敵の戦闘の曲の名前（項目は `BATTLE_BGM` と同じで、どちらも書く）。表にない敵は `BATTLE_BGM`。
 * 識別子はルール層の値（`game.enemy.typeId`）を文字として書いたもので、`js/rules/` は import しない。
 * @type {Readonly<Record<string, Readonly<{normal: string, enraged: string}>>>}
 */
export const ENEMY_BATTLE_BGM = Object.freeze({
  goblinKing: Object.freeze({ normal: 'boss', enraged: 'rage' }),
  elderLich: Object.freeze({ normal: 'boss', enraged: 'rage' }),
  dragon: Object.freeze({ normal: 'boss', enraged: 'rage' }),
  blackKnight: Object.freeze({ normal: 'boss', enraged: 'rage' }),
  emperor: Object.freeze({ normal: 'emperor', enraged: 'emperor' }),
  demonLord: Object.freeze({ normal: 'demonLord', enraged: 'demonLord' }),
  darkDragon: Object.freeze({ normal: 'darkDragon', enraged: 'darkDragon' }),
});

/**
 * 敵の種類の識別子 → 攻防の当たりの音の再生速度 rate（1 で元の高さ、小さいほど低く長い）。表にない敵は 1。試遊で決め直す。
 * 識別子はルール層の値（`game.enemy.typeId`）を文字として書いたもので、`js/rules/` は import しない。
 * @type {Readonly<Record<string, number>>}
 */
export const ENEMY_HIT_RATE = Object.freeze({
  ogres: 0.7,
});

/**
 * ファンファーレの名前（`SOUND_FILES` の名前）→ 長さ（ミリ秒）。鳴り終わりを数えるために使う。
 * 値はデータの長さ（パートの `start + length` の最大）に合わせる。データを変えたらここも直す。
 * @type {Readonly<{start: number, win: number, winBoss: number, winAll: number, lose: number, heroJoin: number}>}
 */
export const FANFARE_MS = Object.freeze({
  start: 3050,
  win: 5292,
  winBoss: 6958,
  winAll: 9700,
  lose: 6811,
  heroJoin: 4000,
});

/**
 * BGM のフェードと待ち時間（すべてミリ秒。0 以上の有限数）。試遊で決め直す。
 * - startToStageMs: 再開した盤面で、敵の入り・TURN の表示が出るまでの待ち
 * - rageFadeMs: 激昂の曲とふだんの曲を切り替えるクロスフェードの長さ
 * - knockoutFadeOutMs: HP が 0 になった瞬間に BGM を止めるフェードアウト
 * - headFadeInMs: 曲を頭から始めるときのフェードイン（0 で頭からすぐ）
 * - switchFadeOutMs: 曲を替える・ファンファーレを鳴らす前に、今の曲を消す長さ
 * - startWaitCutMs: `start` の待ちから引く、シーンの切り替えで時計が遅れる分の見込み
 * @type {Readonly<{startToStageMs: number, rageFadeMs: number, knockoutFadeOutMs: number, headFadeInMs: number, switchFadeOutMs: number, startWaitCutMs: number}>}
 */
export const BGM_TIMING = Object.freeze({
  startToStageMs: 1200,
  rageFadeMs: 1000,
  knockoutFadeOutMs: 300,
  headFadeInMs: 0,
  switchFadeOutMs: 300,
  startWaitCutMs: 100,
});

/**
 * 放った束の連鎖の音程の上がり方。試遊で決め直す。
 * - stepSemitones: 1枚ごとに上げる半音の数（2 なら全音ずつ上がる）
 * - maxSemitones: 上げ幅の上限の半音の数（12 なら1オクターブ上で頭打ち。それ以降の枚は同じ高さ）
 * @type {Readonly<{stepSemitones: number, maxSemitones: number}>}
 */
export const CHAIN_PITCH = Object.freeze({
  stepSemitones: 2,
  maxSemitones: 12,
});

/**
 * 攻防の同じ当たりの音を、続けて鳴らすときに空ける最小の時間（ミリ秒）。判断は `js/scenes/hitSeGate.js`。
 * 50 は `update`（1回 1000/60 ミリ秒）の3回分。試遊で決め直す。
 * @type {number}
 */
export const HIT_SE_GAP_MS = 50;

/**
 * 燃える音を、続けて鳴らすときに空ける最小の時間（ミリ秒）。判断は `js/scenes/burnSeGate.js`。試遊で決め直す。
 * @type {number}
 */
export const BURN_SE_GAP_MS = 150;
