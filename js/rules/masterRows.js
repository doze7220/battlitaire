/**
 * 責務: マスターの表（`js/master/`）を読む処理（表の形の確かめ・`flag` が 0 の行を飛ばした行の並び・`id` で行を引く、ほかの表を指す `id` を引く）。
 * マスターの行の読み方を決めるのはこのファイル（1行＝値1つの表の値の組み立ては `valueRows.js`）。何も import せず、状態を持たない純粋関数（ルール層）。
 */

/*
 * 表の決まり（`js/master/` のどの表も従う）
 *
 * 置き場と形
 * - 1ファイル＝1つの表（スプレッドシートの1シート）。1行を1つのオブジェクトにした行の配列で、
 *   行も配列も `Object.freeze` して `export const` する。入れ子にしない（行の値にオブジェクト・配列を入れない）。
 * - 各マスターの表のファイルの先頭は、この決まりを指す1文と、その表の列の意味と「なぜこの分け方にしたか」の1文だけを書く。
 *
 * 列
 * - 1つ目 `flag`（0＝無効・1＝有効）、2つ目 `id`、最後 `memo`。列は3つ以上。すべての行が同じ列を同じ順で持つ
 *   （スプレッドシートの見出しが1つなので）。
 * - `flag` が 0 の行は読むときに飛ばす（`activeRows`）。`flag` が 0 の行を `rowById` で引くと Error になる。
 * - `id` は表の中で重ならない（`flag` が 0 の行も含む）。一度決めたら変えない・使い回さない。
 * - `memo` はコードが読まない説明だけの列（意味・単位・使う所・画面での呼び名）。
 * - 列の名前は小文字と `_`（`max_hp`・`pool_id`）。数字は2文字目以降なら使ってよい。スプレッドシートの見出しにも同じ名前を使う。
 *
 * `id` の値の書き方
 * - 今のコードに識別子がある物（`RULES.enemies`・`upgrades`・`heroes` などのキー。`blackKnight`・`eliteSword` など）は、
 *   その識別子をそのまま `id` にする（camelCase のまま）。
 * - 新しく作る `id` は、列の名前と同じく小文字と `_`（例 `castle_max_hp`）。`RULES` の形が後で変わっても `id` は変えない。
 * - 識別子と組み合わせて作る行の `id` も新しく作る `id` なので、識別子の所も小文字と `_` に書き直す（例 `blackKnight` の攻撃の最小の行は
 *   `black_knight_attack_min`）。並びの値の行は後ろに 1 からの番号を付ける。ほかの表の行を指す列の値には、相手の `id` をそのまま書く（`blackKnight`）。
 *
 * 値
 * - 有限の数・文字・真偽・`null`（空のセル）だけ。関数・式は入れない。
 * - 増える物は行で足す（★ごとの点は★ごとに1行。`lv1` のような列にしない）。
 * - ほかの表を指すときは `id` の文字列で指し、指す先は1段まで、指した先の名前を `memo` に添える。
 *
 * import の向き
 * - マスターは何も import しない。マスターを import してよいのは `js/rules/config.js`（`RULES` を組み立てる）と
 *   `tools/` の開発用のスクリプトだけ。ほかのルール層は `config` の `RULES` を読む（DEBUG の写しが効くように）。
 *
 * 確かめる時点と確かめない線
 * - 表の形は `activeRows`・`rowById` を呼ぶたびに表全体を確かめる（覚えない＝状態を持たない）。決まりに合わない表は
 *   Error で起動を止める。`config.js` は import の時点で `RULES` を組み立てるので、ゲームの起動で必ず走る。
 * - 確かめるのは、表の形（配列・凍結・空でない）、行の形（プレーンなオブジェクト・凍結）、列の並び（全行で同じ・
 *   1つ目 `flag`・2つ目 `id`・最後 `memo`・3つ以上）、列の名前（`^[a-z][a-z0-9_]*$`）、`flag`（0 か 1）、
 *   `id`（空でない文字列・表の中で重ならない）、`memo`（文字列）、値の型（有限の数・文字・真偽・`null`）。
 * - 確かめないのは、`memo` の中身、`id` の書き方（既存の camelCase の識別子があるため）、ほかの表を指す `id` が実在するか
 *   （指す側の組み立てで `rowById`・`rowByRef` が確かめる）、値の範囲・意味（組み立てる側の型の確かめ）。
 *
 * 表を足すときの書き足す所
 * - `js/master/` に表のファイルを1つ作り、`js/rules/config.js` の組み立てから `activeRows`・`rowById`（ほかの表を指す `id` のときは `rowByRef`）で読む。
 * - `tools/check.mjs` は `js/master/**` の行で済むので書き足さない。
 */

/**
 * マスターの表の1行。列は表ごとに違うが、1つ目 `flag`・2つ目 `id`・最後 `memo` は共通。値は有限の数・文字・真偽・`null` だけ。
 * @typedef {Readonly<{flag: 0 | 1, id: string, memo: string}> & Readonly<Record<string, number | string | boolean | null>>} MasterRow
 */

/** 列の名前の書き方（小文字と `_`。数字は2文字目以降）。 */
const COLUMN_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;

/**
 * 表の形が決まりに合うかを確かめる（合わなければ Error）。
 * @param {ReadonlyArray<MasterRow>} table 確かめる表
 * @param {string} name Error の文に出す表の名前
 * @returns {void}
 * @throws {Error} 決まりに合わないとき（文に表の名前と行の添字・列の名前を含める）
 */
function assertMasterTable(table, name) {
  if (!Array.isArray(table) || !Object.isFrozen(table)) {
    throw new Error(`マスターの表 ${name}: 凍結した配列ではありません`);
  }
  if (table.length === 0) {
    throw new Error(`マスターの表 ${name}: 行がありません`);
  }
  const columns = Object.keys(table[0] ?? {});
  const ids = new Set();
  for (let index = 0; index < table.length; index++) {
    const row = table[index];
    const where = `マスターの表 ${name} の ${index} 行目`;
    if (row === null || typeof row !== 'object' || Array.isArray(row) || Object.getPrototypeOf(row) !== Object.prototype) {
      throw new Error(`${where}: プレーンなオブジェクトではありません`);
    }
    if (!Object.isFrozen(row)) {
      throw new Error(`${where}: 凍結されていません`);
    }
    const keys = Object.keys(row);
    if (keys.length !== columns.length || keys.some((key, at) => key !== columns[at])) {
      throw new Error(`${where}: 列の並びがほかの行と違います`);
    }
    if (keys.length < 3 || keys[0] !== 'flag' || keys[1] !== 'id' || keys[keys.length - 1] !== 'memo') {
      throw new Error(`${where}: 列は flag・id・…・memo の順で3つ以上が必要です`);
    }
    for (const key of keys) {
      if (!COLUMN_NAME_PATTERN.test(key)) {
        throw new Error(`${where}: 列の名前 ${key} が小文字と _ の書き方ではありません`);
      }
      const value = row[key];
      const valid = value === null || typeof value === 'string' || typeof value === 'boolean'
        || (typeof value === 'number' && Number.isFinite(value));
      if (!valid) {
        throw new Error(`${where}: 列 ${key} の値が有限の数・文字・真偽・null ではありません`);
      }
    }
    if (row.flag !== 0 && row.flag !== 1) {
      throw new Error(`${where}: flag が 0 か 1 ではありません`);
    }
    if (typeof row.id !== 'string' || row.id === '') {
      throw new Error(`${where}: id が空でない文字列ではありません`);
    }
    if (ids.has(row.id)) {
      throw new Error(`${where}: id ${row.id} が重なっています`);
    }
    ids.add(row.id);
    if (typeof row.memo !== 'string') {
      throw new Error(`${where}: memo が文字列ではありません`);
    }
  }
}

/**
 * 表の形を確かめ、`flag` が 1 の行だけの並びを返す（呼ぶたびに表全体を確かめる）。
 * @param {ReadonlyArray<MasterRow>} table マスターの表
 * @param {string} name Error の文に出す表の名前（例 `'constants'`）
 * @returns {ReadonlyArray<MasterRow>} `flag` が 1 の行の凍結した配列（行は元の凍結した行のまま。表の順）
 * @throws {Error} 表が決まりに合わないとき
 */
export function activeRows(table, name) {
  assertMasterTable(table, name);
  return Object.freeze(table.filter((row) => row.flag === 1));
}

/**
 * 表の形を確かめ、`id` の行を返す（呼ぶたびに表全体を確かめる）。
 * ゲームの中で黙って `undefined` を使わないため、引けない `id`（無い・`flag` が 0）は Error にする。
 * @param {ReadonlyArray<MasterRow>} table マスターの表
 * @param {string} name Error の文に出す表の名前（例 `'constants'`）
 * @param {string} id 引く行の `id`
 * @returns {MasterRow} `flag` が 1 の `id` の行（元の凍結した行）
 * @throws {Error} 表が決まりに合わないとき、`id` の行が無いとき、`id` の行の `flag` が 0 のとき（それぞれ違う文）
 */
export function rowById(table, name, id) {
  assertMasterTable(table, name);
  const row = table.find((candidate) => candidate.id === id);
  if (row === undefined) {
    throw new Error(`マスターの表 ${name}: id ${id} の行がありません`);
  }
  if (row.flag === 0) {
    throw new Error(`マスターの表 ${name}: id ${id} の行は flag が 0（無効）です`);
  }
  return row;
}

/**
 * ほかの表の行を指す `id`（指す側の列の値）から、指される側の行を引く。引けないときは、どの表のどの行が指していたかを文に含めて Error にする。
 * 今ある `rowById` を呼ぶので、表の形も確かめる（呼ぶたびに表全体）。
 * @param {ReadonlyArray<MasterRow>} table 指される側のマスターの表
 * @param {string} name Error の文に出す、指される側の表の名前
 * @param {string} id 指す側の列の値（指される側の行の `id`）
 * @param {string} where 指す側の表の名前と行の `id`（例 `heroSkills の行 saint_repair_percent_1`）
 * @returns {MasterRow} `flag` が 1 の `id` の行（元の凍結した行）
 * @throws {Error} 表が決まりに合わないとき、`id` の行が無いとき、`id` の行の `flag` が 0 のとき（文は `${where} が表 ${name} の id ${id} を引けません（元の文）`。`cause` に元の Error を付ける）
 */
export function rowByRef(table, name, id, where) {
  try {
    return rowById(table, name, id);
  } catch (error) {
    throw new Error(`${where} が表 ${name} の id ${id} を引けません（${error.message}）`, { cause: error });
  }
}
