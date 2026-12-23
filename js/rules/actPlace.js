/**
 * 責務: ACT の表と通しのステージの番号から、何 ACT の何ステージか・ボスのステージか・最後の ACT か（`ActPlace`）と、クリアの決着を求める純粋関数（ルール層）。
 * ACT の区切りを求めるのはこのファイルだけ。何も覚えない。
 */

/**
 * ACT の区切りの答え（通しのステージの番号1つ分）。`Game.stage`（段階 'planning' など）と取り違えないよう、ACT の中の番号は `actStage` と呼ぶ。
 * @typedef {Object} ActPlace
 * @property {number} actIndex ACT の表の行の番号（0 から）。
 * @property {number} act 画面の ACT N の N（1 から。`actIndex + 1`）。
 * @property {number} actStage ACT の中のステージの番号（1 から。画面の STAGE M）。
 * @property {number} actStages その ACT のステージ数（ボスのステージを含む）。
 * @property {number} firstStage その ACT のステージ1の通しの番号。
 * @property {number} bossStage その ACT のボスのステージの通しの番号。
 * @property {boolean} boss ボスのステージか。
 * @property {boolean} lastAct 最後の ACT か。
 * @property {boolean} finalStage 最後の ACT のボスのステージか（クリアのステージ）。
 */

/**
 * ACT の表の形を確かめる（空・`stages` が 1 以上の整数でない行は Error）。
 * @param {readonly Readonly<import('./config.js').ActSpec>[]} acts ACT の表
 * @returns {void}
 * @throws {Error} 表が空、または `stages` が 1 以上の整数でない行があるとき
 */
function assertActs(acts) {
  if (!Array.isArray(acts) || acts.length === 0) {
    throw new Error('ACT の表が空、または配列ではありません');
  }
  for (let i = 0; i < acts.length; i += 1) {
    if (!Number.isInteger(acts[i].stages) || acts[i].stages < 1) {
      throw new Error(`ACT の表の ${i} 行目の stages が 1 以上の整数ではありません: ${acts[i].stages}`);
    }
  }
}

/**
 * 全 ACT のステージ数の合計を求める。
 * @param {readonly Readonly<import('./config.js').ActSpec>[]} acts ACT の表
 * @returns {number} 合計（通しの番号の最大）
 * @throws {Error} 表の形が正しくないとき
 */
export function totalStagesOf(acts) {
  assertActs(acts);
  let total = 0;
  for (const act of acts) {
    total += act.stages;
  }
  return total;
}

/**
 * 通しの番号が表の中にあるか（次のステージがあるか・DEBUG の一覧の終わり・中断データの確かめに使う）。
 * @param {readonly Readonly<import('./config.js').ActSpec>[]} acts ACT の表
 * @param {number} stageNumber 通しのステージの番号
 * @returns {boolean} 1 以上・合計以下の整数なら true
 * @throws {Error} 表の形が正しくないとき
 */
export function hasStage(acts, stageNumber) {
  return Number.isInteger(stageNumber) && stageNumber >= 1 && stageNumber <= totalStagesOf(acts);
}

/**
 * 通しの番号から ACT の区切りを求める（毎回新しいオブジェクト）。
 * ACT の区切りはここだけで求める。画面・結果の画面は `Game.actPlace()` を読み、ルール層の並び・DEBUG・中断データ・中断データから再開の場所を出すタイトルも、このファイルの関数を呼ぶ。どこも ACT の区切りを数え直さない。
 * @param {readonly Readonly<import('./config.js').ActSpec>[]} acts ACT の表
 * @param {number} stageNumber 通しのステージの番号（1 以上の整数）
 * @returns {ActPlace} ACT の区切り
 * @throws {Error} 表の形が正しくないとき、または番号が表の外のとき
 */
export function actPlaceOf(acts, stageNumber) {
  if (!hasStage(acts, stageNumber)) {
    throw new Error(`ステージの番号が ACT の表の外です: ${stageNumber}`);
  }
  let firstStage = 1;
  for (let i = 0; i < acts.length; i += 1) {
    const stages = acts[i].stages;
    const bossStage = firstStage + stages - 1;
    if (stageNumber <= bossStage) {
      const lastAct = i === acts.length - 1;
      const boss = stageNumber === bossStage;
      return {
        actIndex: i,
        act: i + 1,
        actStage: stageNumber - firstStage + 1,
        actStages: stages,
        firstStage,
        bossStage,
        boss,
        lastAct,
        finalStage: lastAct && boss,
      };
    }
    firstStage = bossStage + 1;
  }
  throw new Error(`ステージの番号が ACT の表の外です: ${stageNumber}`);
}

/**
 * ACT の行の番号と ACT の中の番号から通しの番号を求める（DEBUG の ACT の移動に使う）。
 * @param {readonly Readonly<import('./config.js').ActSpec>[]} acts ACT の表
 * @param {number} actIndex ACT の表の行の番号（0 から）
 * @param {number} actStage ACT の中のステージの番号（1 から）
 * @returns {number} 通しのステージの番号
 * @throws {Error} 表の形が正しくないとき、または番号が範囲の外のとき
 */
export function stageNumberAt(acts, actIndex, actStage) {
  assertActs(acts);
  if (!Number.isInteger(actIndex) || actIndex < 0 || actIndex >= acts.length) {
    throw new Error(`ACT の行の番号が範囲の外です: ${actIndex}`);
  }
  if (!Number.isInteger(actStage) || actStage < 1 || actStage > acts[actIndex].stages) {
    throw new Error(`ACT の中のステージの番号が範囲の外です: ${actStage}`);
  }
  let before = 0;
  for (let i = 0; i < actIndex; i += 1) {
    before += acts[i].stages;
  }
  return before + actStage;
}

/**
 * 攻防の計算の決着と、敵を倒したかと、今の ACT の区切りから、ゲームの決着を求める。クリアの決着を決めるのはここだけ。
 * クリアはステージ（最後の ACT のボスのステージ）で決まり、倒した敵の種類では決まらない。ACT の数・番号では分岐せず `place.finalStage` だけを見る。
 * @param {'lose'|null} calcOutcome 攻防の計算（`battle.js`）の決着
 * @param {boolean} enemyDefeated 敵を倒したか
 * @param {ActPlace} place 今のステージの `ActPlace`
 * @returns {'lose'|'clear'|null} 城が落ちたら 'lose'、落ちずに敵を倒し `place.finalStage` なら 'clear'、ほかは null
 */
export function battleOutcomeOf(calcOutcome, enemyDefeated, place) {
  if (calcOutcome === 'lose') {
    return 'lose';
  }
  if (enemyDefeated && place.finalStage) {
    return 'clear';
  }
  return null;
}
