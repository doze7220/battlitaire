/**
 * 責務: マスターのボスから出る英雄の表（1行＝ボス×英雄。ACT バフの英雄の枠に、そのボスを倒した後に出る英雄）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝`<ボスの識別子>_<英雄の識別子>` を小文字と `_` に直したもの（`demon_lord_martial_artist`）、
 * `boss_enemy_id`＝敵の基本データの表（`js/master/enemies.js`）のボスの `id`、`hero_id`＝英雄の表（`js/master/heroes.js`）の `id`、`memo`＝ボスと英雄の名前（コードは読まない）。
 * 行の並びに意味がある: 同じボスの行の並びが、そのボスの `RULES.enemies[ボス].offerHeroes` の並び（ACT バフの英雄の枠に出る英雄の並び）。並べ替えると、同じ乱数の種でも出る英雄が変わるので、スプレッドシートで並べ替えない。
 * 行を足さないボスは英雄の枠に何も出ない（`offerHeroes` を持たない）。同じボスに同じ英雄は2行書けない。
 * ボスか英雄を外すとき（`flag` を 0 にするとき）は、その敵・英雄を指すこの表の行も `flag` を 0 にする（残っていると起動で Error になる）。
 * この分け方にした理由: 1つのボスに出る英雄の数が違うので、ボスの表の列にせず、1行＝ボス×英雄の別の表にした。
 */

/**
 * ボスから出る英雄の表。1行＝ボス×英雄（行の並びの意味は先頭のコメントを参照）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, boss_enemy_id: string, hero_id: string, memo: string}>>}
 */
export const BOSS_HEROES = Object.freeze([
  Object.freeze({ flag: 1, id: 'goblin_king_newbie', boss_enemy_id: 'goblinKing', hero_id: 'newbie', memo: 'ゴブリンキング（ハリボテ）: 見習い勇者' }),
  Object.freeze({ flag: 1, id: 'goblin_king_saint', boss_enemy_id: 'goblinKing', hero_id: 'saint', memo: 'ゴブリンキング（ハリボテ）: 聖女' }),
  Object.freeze({ flag: 1, id: 'goblin_king_berserker', boss_enemy_id: 'goblinKing', hero_id: 'berserker', memo: 'ゴブリンキング（ハリボテ）: 狂戦士' }),
  Object.freeze({ flag: 1, id: 'goblin_king_paladin', boss_enemy_id: 'goblinKing', hero_id: 'paladin', memo: 'ゴブリンキング（ハリボテ）: 聖騎士' }),
  Object.freeze({ flag: 1, id: 'goblin_king_foreman', boss_enemy_id: 'goblinKing', hero_id: 'foreman', memo: 'ゴブリンキング（ハリボテ）: 親方' }),
  Object.freeze({ flag: 1, id: 'goblin_king_martial_artist', boss_enemy_id: 'goblinKing', hero_id: 'martialArtist', memo: 'ゴブリンキング（ハリボテ）: 武道家' }),
  Object.freeze({ flag: 1, id: 'elder_lich_newbie', boss_enemy_id: 'elderLich', hero_id: 'newbie', memo: 'エルダーリッチ（ハリボテ）: 見習い勇者' }),
  Object.freeze({ flag: 1, id: 'elder_lich_saint', boss_enemy_id: 'elderLich', hero_id: 'saint', memo: 'エルダーリッチ（ハリボテ）: 聖女' }),
  Object.freeze({ flag: 1, id: 'elder_lich_berserker', boss_enemy_id: 'elderLich', hero_id: 'berserker', memo: 'エルダーリッチ（ハリボテ）: 狂戦士' }),
  Object.freeze({ flag: 1, id: 'elder_lich_paladin', boss_enemy_id: 'elderLich', hero_id: 'paladin', memo: 'エルダーリッチ（ハリボテ）: 聖騎士' }),
  Object.freeze({ flag: 1, id: 'elder_lich_foreman', boss_enemy_id: 'elderLich', hero_id: 'foreman', memo: 'エルダーリッチ（ハリボテ）: 親方' }),
  Object.freeze({ flag: 1, id: 'elder_lich_martial_artist', boss_enemy_id: 'elderLich', hero_id: 'martialArtist', memo: 'エルダーリッチ（ハリボテ）: 武道家' }),
  Object.freeze({ flag: 1, id: 'emperor_newbie', boss_enemy_id: 'emperor', hero_id: 'newbie', memo: '皇帝: 見習い勇者' }),
  Object.freeze({ flag: 1, id: 'emperor_saint', boss_enemy_id: 'emperor', hero_id: 'saint', memo: '皇帝: 聖女' }),
  Object.freeze({ flag: 1, id: 'emperor_berserker', boss_enemy_id: 'emperor', hero_id: 'berserker', memo: '皇帝: 狂戦士' }),
  Object.freeze({ flag: 1, id: 'emperor_paladin', boss_enemy_id: 'emperor', hero_id: 'paladin', memo: '皇帝: 聖騎士' }),
  Object.freeze({ flag: 1, id: 'emperor_foreman', boss_enemy_id: 'emperor', hero_id: 'foreman', memo: '皇帝: 親方' }),
  Object.freeze({ flag: 1, id: 'emperor_martial_artist', boss_enemy_id: 'emperor', hero_id: 'martialArtist', memo: '皇帝: 武道家' }),
  Object.freeze({ flag: 1, id: 'emperor_merchant', boss_enemy_id: 'emperor', hero_id: 'merchant', memo: '皇帝: 商人' }),
  Object.freeze({ flag: 1, id: 'emperor_elf', boss_enemy_id: 'emperor', hero_id: 'elf', memo: '皇帝: エルフ' }),
  Object.freeze({ flag: 1, id: 'emperor_cavalry', boss_enemy_id: 'emperor', hero_id: 'cavalry', memo: '皇帝: 騎兵' }),
  Object.freeze({ flag: 1, id: 'emperor_warder', boss_enemy_id: 'emperor', hero_id: 'warder', memo: '皇帝: 結界師' }),
  Object.freeze({ flag: 1, id: 'emperor_prophet', boss_enemy_id: 'emperor', hero_id: 'prophet', memo: '皇帝: 予言者' }),
  Object.freeze({ flag: 1, id: 'dragon_merchant', boss_enemy_id: 'dragon', hero_id: 'merchant', memo: 'ドラゴン（ハリボテ）: 商人' }),
  Object.freeze({ flag: 1, id: 'dragon_elf', boss_enemy_id: 'dragon', hero_id: 'elf', memo: 'ドラゴン（ハリボテ）: エルフ' }),
  Object.freeze({ flag: 1, id: 'dragon_cavalry', boss_enemy_id: 'dragon', hero_id: 'cavalry', memo: 'ドラゴン（ハリボテ）: 騎兵' }),
  Object.freeze({ flag: 1, id: 'dragon_warder', boss_enemy_id: 'dragon', hero_id: 'warder', memo: 'ドラゴン（ハリボテ）: 結界師' }),
  Object.freeze({ flag: 1, id: 'dragon_prophet', boss_enemy_id: 'dragon', hero_id: 'prophet', memo: 'ドラゴン（ハリボテ）: 予言者' }),
  Object.freeze({ flag: 1, id: 'black_knight_merchant', boss_enemy_id: 'blackKnight', hero_id: 'merchant', memo: '黒騎士（ハリボテ）: 商人' }),
  Object.freeze({ flag: 1, id: 'black_knight_elf', boss_enemy_id: 'blackKnight', hero_id: 'elf', memo: '黒騎士（ハリボテ）: エルフ' }),
  Object.freeze({ flag: 1, id: 'black_knight_cavalry', boss_enemy_id: 'blackKnight', hero_id: 'cavalry', memo: '黒騎士（ハリボテ）: 騎兵' }),
  Object.freeze({ flag: 1, id: 'black_knight_warder', boss_enemy_id: 'blackKnight', hero_id: 'warder', memo: '黒騎士（ハリボテ）: 結界師' }),
  Object.freeze({ flag: 1, id: 'black_knight_prophet', boss_enemy_id: 'blackKnight', hero_id: 'prophet', memo: '黒騎士（ハリボテ）: 予言者' }),
  Object.freeze({ flag: 1, id: 'demon_lord_merchant', boss_enemy_id: 'demonLord', hero_id: 'merchant', memo: '魔王（ハリボテ）: 商人' }),
  Object.freeze({ flag: 1, id: 'demon_lord_elf', boss_enemy_id: 'demonLord', hero_id: 'elf', memo: '魔王（ハリボテ）: エルフ' }),
  Object.freeze({ flag: 1, id: 'demon_lord_cavalry', boss_enemy_id: 'demonLord', hero_id: 'cavalry', memo: '魔王（ハリボテ）: 騎兵' }),
  Object.freeze({ flag: 1, id: 'demon_lord_warder', boss_enemy_id: 'demonLord', hero_id: 'warder', memo: '魔王（ハリボテ）: 結界師' }),
  Object.freeze({ flag: 1, id: 'demon_lord_prophet', boss_enemy_id: 'demonLord', hero_id: 'prophet', memo: '魔王（ハリボテ）: 予言者' }),
]);
