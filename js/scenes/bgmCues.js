/**
 * 責務: 名前で BGM を流す・止める口と、敵と激昂の状態から戦闘の曲の名前を引くこと、BGM の音量を Sound に渡すこと（Sound.playBgm・stopBgm・bgmVolume を触るのはここだけ）。
 * シーンから呼ばれる音の補助モジュール（Scene を継承しない）。状態は持たず、ルールの判定はしない。どの曲をいつ流すかと、今流れている曲は musicFlow.js が持つ。
 * BGM を流す・止めるのは musicFlow.js の口を通してシーンの update・入力・init で行い、draw では行わない。
 */
import { Sound } from 'oz';
import { BATTLE_BGM, ENEMY_BATTLE_BGM } from '../audio/soundConfig.js';

/** タイトルの曲の名前（`BGM_FILES` の名前）。 @type {string} */
export const TITLE_BGM = 'title';

/** 地図の画面の曲の名前（`BGM_FILES` の名前）。 @type {string} */
export const MAP_BGM = 'map';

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
 * BGM の音量を Sound に渡す（流れている曲にもその場で効く）。
 * @param {number} v 音量（0〜1）
 * @returns {void}
 */
export function setBgmVolume(v) {
  Sound.bgmVolume = v;
}
