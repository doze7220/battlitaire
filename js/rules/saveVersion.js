/**
 * 責務: 保存データの型の番号と、保存された番号との違いから消す範囲を求める純粋な計算。
 * 保存には触れず、何も import しない（ルール層）。
 */
/**
 * 型の番号の決まり:
 * - 番号を決めるのはこのファイルの `SAVE_VERSION` だけ。形は2桁ずつの `XX.YY.ZZ`。
 * - `XX`: 英雄の記録の形が変わり、前の記録を読めないとき。遊び手の積み上げのすべてなので、避けられないときだけ上げる。
 * - `YY`: 前の最高記録と比べられなくなるとき（ACT の数・ステージ数・敵の強さの伸び・点の決まりを変えた）に上げる。
 * - `ZZ`: 中断データの形が変わるとき、または前の中断データを読み戻すと並び・敵が食い違うとき（顔ぶれ・★の抽選・敵の識別子・ACT の地図の作り方を変えた）に上げる。英雄のレベルの上限を下げた（前の中断データに上限を超えるレベルの英雄が残り、英雄を替えると Error になる）ときも上げる。
 * - 上の桁を上げたら、下の桁は `00` に戻す。
 */

/**
 * 今の保存データの型の番号（`XX.YY.ZZ`）。
 * @type {string}
 */
export const SAVE_VERSION = '01.14.01';

/**
 * 消す範囲（真なら消す）。設定（音量・演出の速さ）はどの場合も消さないので、ここには入れない。
 * @typedef {Object} SaveReset
 * @property {boolean} heroRecord 英雄の記録を消すか
 * @property {boolean} bestScores 最高記録を消すか
 * @property {boolean} suspend 中断データを消すか
 */

/**
 * 桁（上から `XX`・`YY`・`ZZ` の順）ごとの消す範囲（凍結）。
 * @type {ReadonlyArray<Readonly<SaveReset>>}
 */
const RESET_BY_PART = Object.freeze([
  Object.freeze({ heroRecord: true, bestScores: true, suspend: true }),
  Object.freeze({ heroRecord: false, bestScores: true, suspend: true }),
  Object.freeze({ heroRecord: false, bestScores: false, suspend: true }),
]);

/**
 * 番号がない・形が崩れているときに使う桁の位置（`RESET_BY_PART` の `YY` の行）。
 * @type {number}
 */
const UNKNOWN_PART = 1;

/**
 * 番号の形（2桁ずつの数字を `.` でつないだもの）。
 * @type {RegExp}
 */
const VERSION_PATTERN = /^\d{2}\.\d{2}\.\d{2}$/;

/**
 * 保存されていた番号と今の番号を比べ、消す範囲を求める（例外を投げない。大小は比べない）。
 * 同じなら `null`。文字列でない・形が崩れている（番号なしを含む）ときは `YY` の行。それ以外は上から見て初めに違う桁の行。
 * @param {unknown} stored 保存されていた番号（`null`・数・文字列など何でもよい）
 * @param {string} [current] 今の番号（既定は `SAVE_VERSION`）
 * @returns {Readonly<SaveReset>|null} 消す範囲。番号が同じなら `null`（何も消さず、何も書かない）
 */
export function saveResetOf(stored, current = SAVE_VERSION) {
  if (stored === current) return null;
  if (typeof stored !== 'string' || !VERSION_PATTERN.test(stored)) return RESET_BY_PART[UNKNOWN_PART];
  const storedParts = stored.split('.');
  const currentParts = current.split('.');
  for (let i = 0; i < RESET_BY_PART.length; i += 1) {
    if (storedParts[i] !== currentParts[i]) return RESET_BY_PART[i];
  }
  return null;
}
