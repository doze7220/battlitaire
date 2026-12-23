/**
 * 設定の敵の種類の一覧・ACT の排出テーブルから引く★ごとの候補・識別子からの設定の引き方を返す純粋関数をまとめる。
 * ボスの行かの問い合わせ（isBossSpec）も持つ。
 */

/**
 * 設定にある敵の種類の識別子を、書いた順に返す。
 * @param {{enemies: Readonly<Object<string, object>>}} config ルールの設定。
 * @returns {string[]} 敵の種類の識別子。
 */
export function enemyTypeIds(config) {
  return Object.keys(config.enemies);
}

/**
 * 敵の種類の設定がボスの行かを返す。
 * @param {{boss?: boolean}} spec 敵の種類の設定。
 * @returns {boolean} `boss === true` の行なら真。
 */
export function isBossSpec(spec) {
  return spec.boss === true;
}

/**
 * ACT の敵の排出テーブルの中身（敵の種類の識別子）を、テーブルの中身の順に返す。
 * @param {{actPools: readonly string[], enemyPools: Readonly<Object<string, readonly string[]>>}} config ルールの設定。
 * @param {number} actIndex ACT の表の行の番号。
 * @returns {readonly string[]} その ACT のテーブルの敵の種類の識別子（テーブルの中身の順）。
 * @throws {Error} その ACT の使うテーブルが `actPools` にない、またはテーブルが `enemyPools` にないとき。
 */
export function poolTypeIdsOf(config, actIndex) {
  const poolId = config.actPools[actIndex];
  if (poolId === undefined) {
    throw new Error(`poolTypeIdsOf: ACT ${actIndex} の使う排出テーブルが actPools にありません`);
  }
  if (!Object.prototype.hasOwnProperty.call(config.enemyPools, poolId)) {
    throw new Error(`poolTypeIdsOf: 排出テーブル ${poolId} が enemyPools にありません`);
  }
  return config.enemyPools[poolId];
}

/**
 * その ACT の排出テーブルのうち、指定した★の敵の種類の識別子を、テーブルの中身の順に返す。ボスの行は★によらず入らない。★の候補を絞るのはここだけ。
 * @param {{enemies: Readonly<Object<string, {star?: number, boss?: boolean}>>, actPools: readonly string[], enemyPools: Readonly<Object<string, readonly string[]>>}} config ルールの設定。
 * @param {number} actIndex ACT の表の行の番号。
 * @param {number} star ★。
 * @returns {string[]} その★の敵の種類の識別子（なければ空）。
 * @throws {Error} `poolTypeIdsOf` と同じ条件のとき。
 */
export function enemyTypeIdsOfStar(config, actIndex, star) {
  return poolTypeIdsOf(config, actIndex).filter(
    (typeId) => !isBossSpec(config.enemies[typeId]) && config.enemies[typeId].star === star,
  );
}

/**
 * 敵の種類の設定から、並びの組の鍵を求める。`motion` があればそれ、なければ `behavior.type`。
 * @param {{motion?: string, behavior: {type: string}}} spec 敵の種類の設定。
 * @returns {string} 並びの組の鍵。
 */
export function motionKeyOf(spec) {
  return spec.motion ?? spec.behavior.type;
}

/**
 * 渡した敵の候補を、動きの組の鍵（`motionKeyOf`）ごとに、渡した並びの順でまとめる（使うのは `stageOrder.js` だけ）。
 * @param {{enemies: Readonly<Object<string, {motion?: string, behavior: {type: string}}>>}} config ルールの設定。
 * @param {readonly string[]} typeIds 敵の種類の識別子の候補（並びの順）。
 * @returns {{key: string, typeIds: string[]}[]} 組ごとの鍵と敵の種類の識別子の並び（組の現れる順。候補が空なら空）。
 */
export function enemyMotionsOf(config, typeIds) {
  /** @type {Map<string, string[]>} */
  const groups = new Map();
  for (const typeId of typeIds) {
    const key = motionKeyOf(config.enemies[typeId]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(typeId);
  }
  return [...groups].map(([key, ids]) => ({ key, typeIds: ids }));
}

/**
 * 敵の種類の識別子から、敵の種類の設定を引く。
 * @param {{enemies: Readonly<Object<string, object>>}} config ルールの設定。
 * @param {string} typeId 敵の種類の識別子。
 * @returns {object} 敵の種類の設定。
 * @throws {Error} 設定にない識別子のとき。
 */
export function enemySpecOf(config, typeId) {
  if (!Object.prototype.hasOwnProperty.call(config.enemies, typeId)) {
    throw new Error(`enemySpecOf: 設定にない敵の種類です: ${typeId}`);
  }
  return config.enemies[typeId];
}
