/**
 * 責務: `masterRows.js` で読んだ行（1行＝値1つの表）から、設定の形（持ち主ごとの値のオブジェクト）を組み立てる処理（ルール層）。
 * 値の名前と置き場の対応（`ValueDef` の並び）は使う側の組み立てが持つ。何も import しない（`masterRows.js` 以外）、状態を持たない純粋関数。
 */

/*
 * 1行＝値1つの表の読み方（強化の値の表・英雄のスキルデータの表が使う。敵のスキルデータの表は形が違うので `buildEnemies.js` が読む）
 * - 表は「持ち主の表」（強化・英雄）と「値の表」の2つ。値の行は持ち主の `id` を列（`upgrade_id`・`hero_id`）で指し、
 *   `value_name`（値の名前）と `value`（値）を持つ。レベルごとの値の表は `level` の列も持つ。
 * - 使う側は、値の名前と置き場と種類の対応（`ValueDef` の並び）を1つだけ持つ。並びの順が、組み立てるオブジェクトのキーの順。
 * - 使う手順: `groupRowsByRef` で値の行を持ち主ごとにまとめ、持ち主1つずつ `readValueRows` で組み立てる。
 * - 確かめない線: 値の範囲・意味（最小 ≤ 最大、ゲージ・スートの識別子が使う側の一覧にあるかなど）は確かめない。
 */

import { activeRows, rowByRef } from './masterRows.js';

/**
 * 値の名前の1行。
 * @typedef {Object} ValueDef
 * @property {string} name 値の名前（値の表の `value_name`。`range` の幅は `<name>_min`・`<name>_max` の2行）
 * @property {ReadonlyArray<string>} path 組み立てるオブジェクトの中の置き場（例 `['power', 'start']`）
 * @property {'number'|'text'|'range'|'levels'} kind 種類（number＝数1行・text＝文字1行・range＝幅（`_min`・`_max` の数2行）・levels＝`level` 1 から1行ずつの数の並び）
 */

/**
 * 入れ子の置き場へ値を入れる（途中のオブジェクトは無ければ作る）。
 * @param {Record<string, any>} root 入れる先
 * @param {ReadonlyArray<string>} path 置き場
 * @param {unknown} value 入れる値
 * @returns {void}
 */
function setPath(root, path, value) {
  let target = root;
  for (let at = 0; at < path.length - 1; at++) {
    target[path[at]] ??= {};
    target = target[path[at]];
  }
  target[path[path.length - 1]] = value;
}

/**
 * 有効な値の行を、指す先（持ち主）の `id` ごとにまとめる。指す先は `rowByRef` で確かめる（引けない `id` は Error）。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} ownerTable 持ち主の表（指される側）
 * @param {string} ownerName Error の文に出す持ち主の表の名前
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} valueRows 値の表（指す側）
 * @param {string} valueName Error の文に出す値の表の名前
 * @param {string} column 値の行が持ち主の `id` を持つ列の名前（`upgrade_id`・`hero_id`）
 * @returns {Map<string, Array<import('./masterRows.js').MasterRow>>} 持ち主の `id` → その持ち主の値の行（表の順。`flag` が 0 の行は含まない）。値の行のない持ち主は入らない
 * @throws {Error} 表の形が決まりに合わないとき（`activeRows` の文）、持ち主を引けないとき（`rowByRef` の文）
 */
export function groupRowsByRef(ownerTable, ownerName, valueRows, valueName, column) {
  /** @type {Map<string, Array<import('./masterRows.js').MasterRow>>} */
  const groups = new Map();
  for (const row of activeRows(valueRows, valueName)) {
    const ownerId = row[column];
    rowByRef(ownerTable, ownerName, /** @type {string} */ (ownerId), `表 ${valueName} の行 ${row.id}（列 ${column}）`);
    const list = groups.get(/** @type {string} */ (ownerId)) ?? [];
    list.push(row);
    groups.set(/** @type {string} */ (ownerId), list);
  }
  return groups;
}

/**
 * 番号の列（`level`・`refill_count`）が 1 から抜け・重なりなく並ぶことを確かめ、番号の順の並びを返す。
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} rows 番号の列を持つ行（順は問わない。空の並びは返すだけ）
 * @param {string} column 番号の列の名前
 * @param {string} where Error の文に出す場所（表の名前など）
 * @returns {Array<import('./masterRows.js').MasterRow>} 番号 1・2・3… の順に並べた行の新しい配列
 * @throws {Error} 番号が 1 以上の整数でないとき・番号が重なるとき・1 から続かず抜けるとき（文に `where`・列の名前・行の `id` を含める）
 */
export function rowsInCountOrder(rows, column, where) {
  for (const row of rows) {
    const count = row[column];
    if (typeof count !== 'number' || !Number.isInteger(count) || count < 1) {
      throw new Error(`${where}: 行 ${row.id} の ${column} が 1 以上の整数ではありません`);
    }
  }
  const sorted = [...rows].sort((a, b) => /** @type {number} */ (a[column]) - /** @type {number} */ (b[column]));
  for (let at = 0; at < sorted.length; at++) {
    const count = sorted[at][column];
    if (at > 0 && count === sorted[at - 1][column]) {
      throw new Error(`${where}: ${column} ${count} の行が重なっています（${sorted[at - 1].id}・${sorted[at].id}）`);
    }
    if (count !== at + 1) {
      throw new Error(`${where}: ${column} が 1 から続いていません（${at + 1} がありません。行 ${sorted[at].id} の ${column} は ${count}）`);
    }
  }
  return sorted;
}

/**
 * 値の種類に合うかを返す（`number`・`range`・`levels` は数、`text` は文字）。
 * @param {ValueDef['kind']} kind 種類
 * @param {unknown} value 値
 * @returns {boolean} 合えば true
 */
function fitsKind(kind, value) {
  return kind === 'text' ? typeof value === 'string' : typeof value === 'number';
}

/**
 * 持ち主1つの値の行から、`defs` の順に、置き場へ値を入れたオブジェクトを返す。
 * `level` の列がない表（強化の値の表）では、`level` を空とみなす。
 * @param {string} where Error の文に出す持ち主の名前（例 `強化 eliteSword`）
 * @param {ReadonlyArray<Readonly<ValueDef>>} defs 値の名前と置き場と種類の対応（並びの順が、返すオブジェクトのキーの順）
 * @param {ReadonlyArray<import('./masterRows.js').MasterRow>} rows 持ち主1つの値の行（`value_name`・`value` と、あれば `level` を持つ）
 * @param {ReadonlyArray<string>} needs 要る値の名前（`defs` の `name`。行が無ければ Error）
 * @param {ReadonlyArray<string>} optional あってもよい値の名前（`needs` にも `optional` にもない値の行は Error）
 * @returns {Record<string, any>} 組み立てたオブジェクト（凍結しない。呼ぶ側が持ち主のほかの項目と合わせて凍結する）
 * @throws {Error} 知らない値の名前、値の型が種類と違う、`levels` でない名前の行に `level` がある、`levels` の `level` が 1 以上の整数でない・重なる・抜ける、
 *   `levels` でない名前の行が重なる、幅の片方だけがある、要る値の行が無い、要らない値の行がある（どの文にも `where` と値の名前、行があればその `id` を含める）
 */
export function readValueRows(where, defs, rows, needs, optional) {
  /** @type {Map<string, {def: Readonly<ValueDef>, part: 'whole'|'min'|'max'}>} */
  const lookup = new Map();
  for (const def of defs) {
    if (def.kind === 'range') {
      lookup.set(`${def.name}_min`, { def, part: 'min' });
      lookup.set(`${def.name}_max`, { def, part: 'max' });
    } else {
      lookup.set(def.name, { def, part: 'whole' });
    }
  }

  /** @type {Map<string, Array<import('./masterRows.js').MasterRow>>} */
  const rowsByName = new Map();
  for (const row of rows) {
    const valueName = /** @type {string} */ (row.value_name);
    const hit = lookup.get(valueName);
    if (hit === undefined) {
      throw new Error(`${where}: 行 ${row.id} の値の名前 ${valueName} は知らない値の名前です`);
    }
    if (!fitsKind(hit.def.kind, row.value)) {
      throw new Error(`${where}: 行 ${row.id}（値の名前 ${valueName}）の値の型が種類 ${hit.def.kind} と違います`);
    }
    const level = row.level ?? null;
    if (hit.def.kind !== 'levels' && level !== null) {
      throw new Error(`${where}: 行 ${row.id}（値の名前 ${valueName}）は levels でないのに level があります`);
    }
    const list = rowsByName.get(valueName) ?? [];
    list.push(row);
    rowsByName.set(valueName, list);
    if (hit.def.kind !== 'levels' && list.length > 1) {
      throw new Error(`${where}: 値の名前 ${valueName} の行が重なっています（${list.map((each) => each.id).join('・')}）`);
    }
  }

  /** @type {Record<string, any>} */
  const result = {};
  /** @type {Map<string, Array<import('./masterRows.js').MasterRow>>} */
  const presentNames = new Map();
  for (const def of defs) {
    /** @type {unknown} */
    let value;
    if (def.kind === 'range') {
      const minRows = rowsByName.get(`${def.name}_min`);
      const maxRows = rowsByName.get(`${def.name}_max`);
      if (minRows === undefined && maxRows === undefined) {
        continue;
      }
      if (minRows === undefined || maxRows === undefined) {
        const only = /** @type {Array<import('./masterRows.js').MasterRow>} */ (minRows ?? maxRows);
        throw new Error(`${where}: 幅の値 ${def.name} は最小（${def.name}_min）と最大（${def.name}_max）の両方が要ります（行 ${only[0].id} だけがあります）`);
      }
      value = { min: minRows[0].value, max: maxRows[0].value };
    } else {
      const list = rowsByName.get(def.name);
      if (list === undefined) {
        continue;
      }
      if (def.kind === 'levels') {
        for (const row of list) {
          if (row.level === undefined || row.level === null) {
            throw new Error(`${where}: 行 ${row.id}（値の名前 ${def.name}）は levels なのに level が空です`);
          }
        }
        value = rowsInCountOrder(list, 'level', `${where} の値の名前 ${def.name}`).map((row) => row.value);
      } else {
        value = list[0].value;
      }
    }
    presentNames.set(def.name, def.kind === 'range'
      ? [...(rowsByName.get(`${def.name}_min`) ?? []), ...(rowsByName.get(`${def.name}_max`) ?? [])]
      : (rowsByName.get(def.name) ?? []));
    setPath(result, def.path, value);
  }

  for (const name of needs) {
    if (!presentNames.has(name)) {
      throw new Error(`${where}: 要る値 ${name} の行がありません`);
    }
  }
  for (const [name, namedRows] of presentNames) {
    if (!needs.includes(name) && !optional.includes(name)) {
      throw new Error(`${where}: 要らない値 ${name} の行があります（行 ${namedRows.map((each) => each.id).join('・')}）`);
    }
  }
  return result;
}
