/**
 * 責務: 曲とファンファーレの順番を持つ。ファンファーレが鳴り終わったら次の曲を流す時計はここだけに置く。
 * `Sound` は触らず `bgmCues.js`・`soundCues.js` の口を呼ぶ。最前面になりうるシーンが `update` で `updateMusic(dt)` を呼ぶ。
 */
import { BGM_TIMING, FANFARE_MS } from '../audio/soundConfig.js';
import { TITLE_BGM, MAP_BGM, RESULT_BGM, battleBgmName, playSong, stopSong } from './bgmCues.js';
import { START_SE, HERO_JOIN_SE, outcomeSeName, playFanfareSe, stopFanfareSe } from './soundCues.js';

/*
 * 状態は次の3つ。音の出口は1つなので、シーンをまたいで1組だけ持つ。
 * 曲の切り替えとファンファーレは、すべてこのファイルの口を通す（通さずに流すと `current` がずれる）。
 */

/**
 * 今流れている曲の名前（`BGM_FILES` の名前）。止めた後は null（エンジンに、今の曲を読む口がないため）。
 * @type {string|null}
 */
let current = null;

/**
 * ファンファーレが鳴り終わるまでの残り（ミリ秒）。0 なら鳴っていない。
 * @type {number}
 */
let waitMs = 0;

/**
 * ファンファーレが鳴り終わったら流す曲の名前。なければ null。
 * @type {string|null}
 */
let next = null;

/**
 * 鳴り終わっていないファンファーレがあれば止めて、次の曲の予約を捨てる。鳴っていなければ何もしない
 * （敵を倒したときの当たりの音の余韻などを切らないため）。
 * @returns {void}
 */
function cancelFanfare() {
  if (waitMs <= 0) return;
  stopFanfareSe();
  waitMs = 0;
  next = null;
}

/**
 * ファンファーレを鳴らし始める。前のファンファーレが残っていれば止め、曲が流れていれば消してから鳴らす。
 * @param {string} name ファンファーレの名前（`SOUND_FILES` の名前）
 * @param {number} lengthMs 次の曲まで待つ長さ（ミリ秒）
 * @param {string|null} nextName 鳴り終わったら流す曲の名前。なければ null
 * @returns {void}
 */
function beginFanfare(name, lengthMs, nextName) {
  cancelFanfare();
  if (current !== null) {
    stopSong(BGM_TIMING.switchFadeOutMs);
    current = null;
  }
  playFanfareSe(name);
  waitMs = lengthMs;
  next = nextName;
}

/**
 * 曲を替える。同じ曲なら何もしない。違えば、流れている曲を消しながら、新しい曲を頭から流す。
 * 流れている曲は先に `stopSong` で止める（そのまま流すと、エンジンのクロスフェードの長さが新しい曲の `fadeMs` になり、前の曲がすぐ切れる）。
 * @param {string} name 曲の名前（`BGM_FILES` の名前）
 * @returns {void}
 */
function switchSong(name) {
  if (current === name) return;
  if (current !== null) stopSong(BGM_TIMING.switchFadeOutMs);
  playSong(name, BGM_TIMING.headFadeInMs);
  current = name;
}

/**
 * 曲を頼む。ファンファーレが鳴っている間は予約だけし（後から頼んだ曲で書き換わる）、鳴っていなければすぐ替える。
 * @param {string} name 曲の名前（`BGM_FILES` の名前）
 * @returns {void}
 */
function requestSong(name) {
  if (waitMs > 0) {
    next = name;
    return;
  }
  switchSong(name);
}

/**
 * ファンファーレの残り時間を進め、鳴り終わったら予約の曲を頭から流す。鳴っていなければ何もしない。
 * 最前面になりうるシーンが、`update` の頭（早い戻りより前）で1回呼ぶ。演出の速さの倍率を掛けない `dt` を渡す。
 * @param {number} dt エンジンが `update` に渡す経過時間（ミリ秒）
 * @returns {void}
 */
export function updateMusic(dt) {
  if (waitMs <= 0) return;
  waitMs = Math.max(0, waitMs - dt);
  if (waitMs > 0 || next === null) return;
  const name = next;
  next = null;
  switchSong(name);
}

/**
 * タイトルの曲にする。ファンファーレが残っていれば止める。もう流れていれば何も起きない。
 * @returns {void}
 */
export function playTitleMusic() {
  cancelFanfare();
  switchSong(TITLE_BGM);
}

/**
 * ゲームを始めるファンファーレを鳴らす。曲は続けて呼ぶ `playMapMusic`・`playBattleMusic` の予約で決まる。
 * 待ちは、シーンの切り替えで時計が遅れる分（`startWaitCutMs`）だけ短くする。
 * @returns {void}
 */
export function startGameMusic() {
  beginFanfare(START_SE, FANFARE_MS.start - BGM_TIMING.startWaitCutMs, null);
}

/**
 * 地図の画面の曲にする。ファンファーレが鳴っている間は予約になる。もう流れていれば何も起きない。
 * @returns {void}
 */
export function playMapMusic() {
  requestSong(MAP_BGM);
}

/**
 * 敵と激昂の状態に合う戦闘の曲にする（ステージの始まり・再開・敵の入れ替え）。ファンファーレが鳴っている間は予約になる。
 * @param {string} typeId 敵の種類の識別子（`game.enemy.typeId`）
 * @param {boolean} enraged 激昂しているか（`game.enemyRage().enraged`）
 * @returns {void}
 */
export function playBattleMusic(typeId, enraged) {
  requestSong(battleBgmName(typeId, enraged));
}

/**
 * 敵と激昂の状態に合う戦闘の曲へ合わせる（ターンの始まり・DEBUG）。同じ曲なら何もせず、別の曲ならクロスフェードする。
 * ファンファーレが鳴っている間は予約になる（予約の曲はクロスフェードせず頭から流れる）。
 * @param {string} typeId 敵の種類の識別子（`game.enemy.typeId`）
 * @param {boolean} enraged 激昂しているか（`game.enemyRage().enraged`）
 * @returns {void}
 */
export function matchBattleMusic(typeId, enraged) {
  const name = battleBgmName(typeId, enraged);
  if (waitMs > 0) {
    next = name;
    return;
  }
  if (current === name) return;
  playSong(name, BGM_TIMING.rageFadeMs);
  current = name;
}

/**
 * HP が 0 になった瞬間に曲を短いフェードアウトで止め、次の曲の予約があれば捨てる。
 * @returns {void}
 */
export function stopMusicOnKnockout() {
  stopSong(BGM_TIMING.knockoutFadeOutMs);
  current = null;
  next = null;
}

/**
 * 決着・敵を倒したときのファンファーレを鳴らす。勝ちは鳴り終わったら結果の曲になり、負けは次の曲がない。決着も敵の撃破もなければ何もしない。
 * @param {'lose'|'clear'|null} outcome 決着
 * @param {object|null|undefined} defeat 敵を倒したときの情報
 * @param {boolean} boss 倒した敵がボスか（ルール層の `isBossSpec` の答え）
 * @returns {void}
 */
export function playOutcomeMusic(outcome, defeat, boss) {
  const name = outcomeSeName(outcome, defeat, boss);
  if (name === null) return;
  beginFanfare(name, FANFARE_MS[name], outcome === 'lose' ? null : RESULT_BGM);
}

/**
 * 英雄をもらうファンファーレを鳴らす。鳴り終わったら結果の曲になる。
 * @returns {void}
 */
export function playHeroJoinMusic() {
  beginFanfare(HERO_JOIN_SE, FANFARE_MS.heroJoin, RESULT_BGM);
}

/**
 * 結果の曲にする（3択・報酬・結果の画面）。ファンファーレが残っていれば止める。もう流れていれば何も起きない。
 * @returns {void}
 */
export function playResultMusic() {
  cancelFanfare();
  switchSong(RESULT_BGM);
}
