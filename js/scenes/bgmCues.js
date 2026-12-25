/**
 * 責務: タイトル・戦闘（ふだん・激昂）の BGM を流し、名前で曲を流す・止める口を持ち、「はじめる」と HP が 0 になった瞬間に止め、BGM の音量を Sound に渡す（Sound.playBgm・stopBgm・bgmVolume を触るのはここだけ）。
 * シーンから呼ばれる音の補助モジュール（Scene を継承しない）。状態は持たず、ルールの判定はしない。どの曲が流れているかはエンジンが持つ。
 * BGM を流す・止めるのはシーンの update・入力・init（タイトル）で行い、draw では行わない。
 */
import { Sound } from 'oz';
import { BATTLE_BGM, ENEMY_BATTLE_BGM, BGM_TIMING } from '../audio/soundConfig.js';

/** タイトルの曲の名前（`BGM_FILES` の名前）。 @type {string} */
export const TITLE_BGM = 'title';

/** 勝った後（3択・報酬・結果の画面）の曲の名前（`BGM_FILES` の名前）。 @type {string} */
export const RESULT_BGM = 'result';

/**
 * 名前の曲を流す。同じ曲が流れていれば何もしない（エンジンの決まり）。どの曲をいつ流すかは `musicFlow.js` が決める。
 * @param {string} name 曲の名前（`BGM_FILES` の名前）
 * @param {number} fadeMs フェードインの長さ（ミリ秒。別の曲が流れていればクロスフェードの長さ）
 * @returns {void}
 */
export function playSong(name, fadeMs) {
  Sound.playBgm(name, { fadeMs });
}

/**
 * 流れている曲を止める。流れていなければエンジンが何もしない。
 * @param {number} fadeMs フェードアウトの長さ（ミリ秒）
 * @returns {void}
 */
export function stopSong(fadeMs) {
  Sound.stopBgm({ fadeMs });
}

/**
 * 敵の種類と激昂しているかから、戦闘の曲の名前を引く（純粋関数）。敵ごとの表（`ENEMY_BATTLE_BGM`）にあればその曲、なければ `BATTLE_BGM`。
 * @param {string} typeId 敵の種類の識別子（`game.enemy.typeId`）
 * @param {boolean} enraged 激昂しているか（`game.enemyRage().enraged`）
 * @returns {string} 曲の名前（`BGM_FILES` の名前）
 */
export function battleBgmName(typeId, enraged) {
  const table = Object.prototype.hasOwnProperty.call(ENEMY_BATTLE_BGM, typeId) ? ENEMY_BATTLE_BGM[typeId] : BATTLE_BGM;
  return table[enraged ? 'enraged' : 'normal'];
}

/**
 * タイトルの曲を流す。同じ曲が流れていれば何もしない（エンジンの決まり）。
 * @returns {void}
 */
export function playTitleBgm() {
  Sound.playBgm(TITLE_BGM, { fadeMs: BGM_TIMING.titleFadeInMs });
}

/**
 * 「はじめる」でタイトルの曲を短いフェードアウトで止める。「再開」でも止める。
 * @returns {void}
 */
export function stopTitleBgm() {
  Sound.stopBgm({ fadeMs: BGM_TIMING.startFadeOutMs });
}

/**
 * 敵と激昂の状態に合う戦闘の曲を流す（ステージの始まり・再開・敵の入れ替え）。同じ曲が流れていれば何もしない（エンジンの決まり）。
 * ステージの間はループで流れ続け（フェーズ・演出で途切れない）、次の敵のステージの始まりでその敵のふだんの曲になる。
 * @param {string} typeId 敵の種類の識別子（`game.enemy.typeId`）
 * @param {boolean} enraged 激昂しているか（`game.enemyRage().enraged`）
 * @returns {void}
 */
export function playBattleBgm(typeId, enraged) {
  Sound.playBgm(battleBgmName(typeId, enraged), { fadeMs: BGM_TIMING.stageFadeInMs });
}

/**
 * 敵と激昂の状態に合う戦闘の曲へ合わせる（ターンの始まり・DEBUG）。同じ曲が流れていれば何もせず、別の曲ならクロスフェードする。
 * @param {string} typeId 敵の種類の識別子（`game.enemy.typeId`）
 * @param {boolean} enraged 激昂しているか（`game.enemyRage().enraged`）
 * @returns {void}
 */
export function matchBattleBgm(typeId, enraged) {
  Sound.playBgm(battleBgmName(typeId, enraged), { fadeMs: BGM_TIMING.rageFadeMs });
}

/**
 * HP が 0 になった瞬間に BGM を短いフェードアウトで止める。流れていなければエンジンが何もしない。
 * @returns {void}
 */
export function stopBgmOnKnockout() {
  Sound.stopBgm({ fadeMs: BGM_TIMING.knockoutFadeOutMs });
}

/**
 * BGM の音量を Sound に渡す（流れている曲にもその場で効く）。
 * @param {number} v 音量（0〜1）
 * @returns {void}
 */
export function setBgmVolume(v) {
  Sound.bgmVolume = v;
}
