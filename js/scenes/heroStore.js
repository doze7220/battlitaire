/**
 * 責務: 英雄の記録を Storage に読み書きする唯一の所（今の記録から、最初のステージの英雄の選び・一覧の行を答え、選ぶ・DEBUG の書き換えを保存する口。もらう英雄として上がる中身・ボスで入る経験値を答え、もらった英雄・入った経験値を保存する）。デバッグ（Engine.debug）のときは保存せず、変えた記録をページを閉じるまで持つ。
 * 記録の形・読み方・書き換えの計算は rules/heroRecord.js の持ち分（ここは RULES を渡して呼ぶだけ）。記録を消す口（clearHeroRecord）も持つ。
 * シーンの補助（Scene を継承しない）。
 */
import { Engine, Storage } from 'oz';
import { RULES } from '../rules/config.js';
import {
  readHeroRecord,
  selectedHeroOf,
  selectHero,
  setHeroUnlocked,
  setHeroLevel,
  unlockAllHeroes,
  heroRecordRows,
  heroRaisesOf,
  grantHero,
  heroExpGainsOf,
  grantHeroExp,
} from '../rules/heroRecord.js';

/** 英雄の記録を Storage に入れる名前（このファイルだけが使う）。 @type {string} */
const HERO_RECORD_NAME = 'heroRecord';

/**
 * Storage.open の defaults に足す名前と既定値（記録なし）。
 * @type {Readonly<{heroRecord: null}>}
 */
export const HERO_RECORD_DEFAULTS = Object.freeze({ [HERO_RECORD_NAME]: null });

/**
 * デバッグで変えた記録。ページを閉じるまで。null はまだ変えていない（デバッグかどうかの印としては使わない）。
 * @type {import('../rules/heroRecord.js').HeroRecord|null}
 */
let unsavedRecord = null;

/**
 * 今の英雄の記録を読む（状態は変えない）。デバッグで変えた記録があればそれを、なければ Storage の値を、本物の設定（RULES）で確かめて返す。
 * Engine.debug は読まない（デバッグでも起動したときは保存された記録を読む）。壊れた値は初めの記録になり、例外は投げない。
 * @returns {import('../rules/heroRecord.js').HeroRecord} 記録（毎回新しいオブジェクト）
 */
function currentRecord() {
  return readHeroRecord(unsavedRecord ?? Storage.get(HERO_RECORD_NAME), RULES);
}

/**
 * 英雄の記録を書く。Engine.debug が真なら Storage には書かず unsavedRecord に持ち、偽なら Storage.set で保存する。
 * Engine.start の後（窓の部品の onPress・write と、起動の直後の applySaveVersion）だけ呼ぶ。英雄の記録で Storage.set を呼ぶのはこの関数だけ。
 * @param {import('../rules/heroRecord.js').HeroRecord|null} record 書く記録（null は記録なし）
 * @returns {void}
 */
function writeRecord(record) {
  if (Engine.debug) {
    unsavedRecord = record;
    return;
  }
  Storage.set(HERO_RECORD_NAME, record);
}

/**
 * 英雄の記録を消す（記録なし＝初めの記録に戻す。デバッグなら何もしない）。起動の直後の applySaveVersion から呼ばれる。
 * @returns {void}
 */
export function clearHeroRecord() {
  if (Engine.debug) return;
  writeRecord(null);
}

/**
 * 記録の選んでいる英雄とそのレベルを答える（新しいゲームの最初のステージの英雄の選び。状態は変えない）。
 * @returns {{id: string, level: number}} 英雄の識別子とレベル
 */
export function recordedHeroPick() {
  return selectedHeroOf(currentRecord());
}

/**
 * 英雄の一覧の行を表の順で答える（状態は変えない）。
 * @returns {import('../rules/heroRecord.js').HeroRecordRow[]} 行の並び
 */
export function recordedHeroRows() {
  return heroRecordRows(currentRecord(), RULES);
}

/**
 * もらう英雄として上がる中身を表の英雄ごとに答える（3択を始める時点の記録の写しを渡す口。状態は変えない）。
 * @returns {Object<string, import('../rules/heroRecord.js').HeroRaise|null>} 英雄の識別子 → 上げられる中身、上限なら null
 */
export function recordedHeroRaises() {
  return heroRaisesOf(currentRecord(), RULES);
}

/**
 * もらった英雄を記録する（解放して、`gift.nextLevel` に届いていなければそのレベルにする）。何度呼んでも結果は同じ。
 * @param {Pick<import('../rules/heroGift.js').HeroGift, 'id'|'nextLevel'>} gift もらう英雄
 * @returns {void}
 */
export function grantRecordedHero(gift) {
  writeRecord(grantHero(currentRecord(), gift, RULES));
}

/**
 * ボスを1体倒したときに入る経験値を表の英雄ごとに答える（`game.takeBossExp` へ渡す口。状態は変えない）。
 * @returns {Object<string, import('../rules/heroExp.js').HeroExpGain|null>} 英雄の識別子 → 入る経験値、経験値で育たない英雄・上限なら null
 */
export function recordedHeroExpGains() {
  return heroExpGainsOf(currentRecord(), RULES);
}

/**
 * 入る経験値を記録する（`gift` と同じく何度呼んでも結果は同じ）。null（このボスでは入らない）なら何も書かない。
 * @param {import('../rules/heroExp.js').HeroExpGain|null} gain 入る経験値（`game.heroExpGain`）
 * @returns {void}
 */
export function grantRecordedHeroExp(gain) {
  if (gain === null) return;
  writeRecord(grantHeroExp(currentRecord(), gain, RULES));
}

/**
 * 英雄1人にボス1体分の経験値を入れて記録する（DEBUG の「経験値 ＋1」。入る量と上限は `recordedHeroExpGains` の答えのまま）。
 * 経験値で育たない英雄・上限のレベル・表にない識別子では何も書かない。呼ぶたびに入る。
 * @param {string} id 英雄の識別子
 * @returns {void}
 */
export function addRecordedHeroExp(id) {
  grantRecordedHeroExp(recordedHeroExpGains()[id] ?? null);
}

/**
 * 英雄を選んで記録する。表にない・未解放の識別子では選びは変わらない。
 * @param {string} id 英雄の識別子
 * @returns {void}
 */
export function selectRecordedHero(id) {
  writeRecord(selectHero(currentRecord(), id, RULES));
}

/**
 * 英雄を解放／未解放にして記録する（初めの英雄は未解放にならない。表にない識別子は変わらない）。
 * @param {string} id 英雄の識別子
 * @param {boolean} unlocked 解放するか
 * @returns {void}
 */
export function setRecordedHeroUnlocked(id, unlocked) {
  writeRecord(setHeroUnlocked(currentRecord(), id, unlocked, RULES));
}

/**
 * 英雄のレベルを指定して記録する（1〜上限に収まる。表にない識別子は変わらない）。
 * @param {string} id 英雄の識別子
 * @param {number} level 新しいレベル
 * @returns {void}
 */
export function setRecordedHeroLevel(id, level) {
  writeRecord(setHeroLevel(currentRecord(), id, level, RULES));
}

/**
 * 表の英雄をすべて解放して記録する（レベル・選択は変えない）。
 * @returns {void}
 */
export function unlockAllRecordedHeroes() {
  writeRecord(unlockAllHeroes(currentRecord(), RULES));
}
