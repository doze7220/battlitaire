/**
 * 責務: マスターの敵の基本データの表（1行＝敵1種。名前・★・ボスの印・元の最大 HP・1体のポイント・行動の決まりの種類・並びの組の鍵）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝敵の種類の識別子（`RULES.enemies` のキーのまま）、`name`＝敵の名前（画面に出る）、
 * `star`＝★（ボスだけ空）、`boss`＝ボスの印、`max_hp`＝元の最大 HP（ステージの加算の前）、
 * `unit_points`＝1体が受け持つポイント（空なら1体1ポイント）、`behavior`＝行動の決まりの種類（`js/rules/enemyBehaviors.js` の `BEHAVIORS` のキー）、
 * `motion`＝並びの組の鍵（空なら `behavior` と同じ）、`memo`＝説明（コードは読まない）。
 * 行の並びに意味がある: DEBUG タブの敵の並びは、この表の行の順になる（ボスは ACT の順に並べる。記録の敵の並びは倒した順で、この表の順ではない）。★の候補の並びは排出テーブルの中身の表（`js/master/enemyPoolMembers.js`）の行の順で、この表の順ではない。
 * この分け方にした理由: どの敵も持つ値だけを列にした。敵によって持つ・持たない値（防御・攻撃の幅・各行動の値など）は敵のスキルデータの表（`js/master/enemySkills.js`）に1行ずつ置けば、この表に空の列が増えない。
 * 敵を外すとき（`flag` を 0 にするとき）は、その敵を指すスキルデータの表・排出テーブルの中身の表の行も `flag` を 0 にする（残っていると起動で Error になる）。ほかに、定数の表の `star_order_first_star_<★>`（その★の最初の1体のとき）、ボスなら、ステージの表（`js/master/stages.js`）のボスの行の `boss_enemy_id` も、その敵を指さないようにする。
 */

/**
 * 敵の基本データの表。1行＝敵1種（行の並びの意味は先頭のコメントを参照）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, name: string, star: number|null, boss: boolean, max_hp: number, unit_points: number|null, behavior: string, motion: string|null, memo: string}>>}
 */
export const ENEMIES = Object.freeze([
  Object.freeze({ flag: 1, id: 'goblins', name: 'ゴブリンの軍勢', star: 1, boss: false, max_hp: 30, unit_points: null, behavior: 'steady', motion: null, memo: '毎ターン攻撃と防御' }),
  Object.freeze({ flag: 1, id: 'ogres', name: 'オーガの軍勢', star: 1, boss: false, max_hp: 32, unit_points: 2, behavior: 'steady', motion: null, memo: '1体が2ポイントを受け持つ（HP・攻撃・防御の量は 2 の倍数）' }),
  Object.freeze({ flag: 1, id: 'wolf', name: '狼の群れ', star: 1, boss: false, max_hp: 36, unit_points: null, behavior: 'buildup', motion: null, memo: 'ときどき溜めて、次に大攻撃' }),
  Object.freeze({ flag: 1, id: 'boar', name: '猪の親子', star: 1, boss: false, max_hp: 44, unit_points: null, behavior: 'brood', motion: 'buildup', memo: '行動の決まりは brood、並びの組は buildup（狼の群れと同じ組）' }),
  Object.freeze({ flag: 1, id: 'skeletons', name: '骸骨の軍勢', star: 1, boss: false, max_hp: 24, unit_points: null, behavior: 'either', motion: null, memo: '攻撃か防御だけのどちらか（ときどき大防御）' }),
  Object.freeze({ flag: 1, id: 'slime', name: 'スライム', star: 1, boss: false, max_hp: 40, unit_points: null, behavior: 'assault', motion: 'either', memo: '毎ターン攻撃だけ（assault）、並びの組は either（骸骨の軍勢と同じ組）。分裂で子スライムを持つ' }),
  Object.freeze({ flag: 1, id: 'imperialSoldiers', name: '帝国兵', star: 1, boss: false, max_hp: 32, unit_points: null, behavior: 'steady', motion: null, memo: '毎ターン攻撃と防御。守りが固い。攻城兵器は持たない' }),
  Object.freeze({ flag: 1, id: 'demonSoldiers', name: '魔族の兵', star: 1, boss: false, max_hp: 34, unit_points: null, behavior: 'steady', motion: null, memo: '毎ターン攻撃と防御。ゴブリンの軍勢より攻撃が強い' }),
  Object.freeze({ flag: 1, id: 'thieves', name: '盗賊団', star: 1, boss: false, max_hp: 32, unit_points: null, behavior: 'assault', motion: 'raid', memo: '毎ターン攻撃だけ（assault）、並びの組は盗賊団だけの raid。攻撃が城に通ると次のターンの行動回数を減らす' }),
  Object.freeze({ flag: 1, id: 'giant', name: '巨人', star: 2, boss: false, max_hp: 60, unit_points: null, behavior: 'cycle', motion: null, memo: '振りかぶり（長さは振りかぶるたびに選ぶ）の後に強い攻撃。長く振りかぶるほど重い' }),
  Object.freeze({ flag: 1, id: 'mushroom', name: '毒キノコ', star: 2, boss: false, max_hp: 56, unit_points: null, behavior: 'confuse', motion: null, memo: 'ときどき混乱のターン（強い攻撃か厚い守りに列の印）' }),
  Object.freeze({ flag: 1, id: 'necromancer', name: 'ネクロマンサー', star: 2, boss: false, max_hp: 52, unit_points: null, behavior: 'steady', motion: null, memo: '敵の攻撃で死んだ盾の兵が亡者になる' }),
  Object.freeze({ flag: 1, id: 'golem', name: 'ゴーレム', star: 2, boss: false, max_hp: 48, unit_points: null, behavior: 'hoard', motion: null, memo: '防御を持ち越して溜め、体当たりする' }),
  Object.freeze({ flag: 1, id: 'imperials', name: '帝国軍', star: 2, boss: false, max_hp: 56, unit_points: null, behavior: 'steady', motion: null, memo: '攻城兵器を持つ' }),
  Object.freeze({ flag: 1, id: 'salamander', name: 'サラマンダー', star: 2, boss: false, max_hp: 60, unit_points: null, behavior: 'inhale', motion: null, memo: '爪の攻撃と、吸い込んでからのブレス（列の札を燃やす）' }),
  Object.freeze({ flag: 1, id: 'griffon', name: 'グリフォン', star: 3, boss: false, max_hp: 84, unit_points: null, behavior: 'soar', motion: null, memo: '飛び立つ → 強襲 → 隙' }),
  Object.freeze({ flag: 1, id: 'basilisk', name: 'バジリスク', star: 3, boss: false, max_hp: 84, unit_points: null, behavior: 'glare', motion: null, memo: '目が光る → 石化の視線' }),
  Object.freeze({ flag: 1, id: 'hydra', name: 'ヒュドラ', star: 3, boss: false, max_hp: 84, unit_points: null, behavior: 'multihead', motion: null, memo: '首ごとに狙う先が決まり、首の数は HP から決まる' }),
  Object.freeze({ flag: 1, id: 'siren', name: 'セイレーン', star: 3, boss: false, max_hp: 84, unit_points: null, behavior: 'lure', motion: null, memo: '歌い出す → 魅了。ふつうのターンにときどき魅了（小）' }),
  Object.freeze({ flag: 1, id: 'goblinKing', name: 'ゴブリンキング', star: null, boss: true, max_hp: 80, unit_points: null, behavior: 'reign', motion: null, memo: 'ACT1 のボス（取り巻きを連れた王。毎ターン攻撃と防御）' }),
  Object.freeze({ flag: 1, id: 'elderLich', name: 'エルダーリッチ', star: null, boss: true, max_hp: 90, unit_points: null, behavior: 'chant', motion: null, memo: 'ACT2 のボス。ネクロマンサーの上位で、毎ターン攻撃と防御。敵の攻撃で死んだ盾の兵が亡者になる。ときどきデス詠唱（準備のターンに中断の線を通せばスタン、通さなければデス）' }),
  Object.freeze({ flag: 1, id: 'emperor', name: '皇帝', star: null, boss: true, max_hp: 100, unit_points: null, behavior: 'muster', motion: null, memo: 'ACT3 のボス。軍勢を盾にし、溜まると総攻撃' }),
  Object.freeze({ flag: 1, id: 'dragon', name: 'ドラゴン', star: null, boss: true, max_hp: 120, unit_points: null, behavior: 'inhale', motion: null, memo: 'ACT4 のボス。サラマンダーの上位で、爪の攻撃と、吸い込んでからのドラゴンブレス（列の札を全部燃やす）' }),
  Object.freeze({ flag: 1, id: 'blackKnight', name: '黒騎士', star: null, boss: true, max_hp: 105, unit_points: null, behavior: 'avenge', motion: null, memo: 'ACT5 のボス。与えたダメージを溜め、決まったターンに復讐の剣でそのまま返す。防御しない' }),
  Object.freeze({ flag: 1, id: 'demonLord', name: '魔王', star: null, boss: true, max_hp: 51, unit_points: null, behavior: 'starfall', motion: null, memo: 'ACT6 のボス。ふだんは攻撃と防御、数ターンごとにチャージに入ってメテオを落とす（チャージの間に通したダメージの分だけ弱くなり、0 なら不発で次のターンはスタン）。絵は仮' }),
  Object.freeze({ flag: 1, id: 'darkDragon', name: 'ダークドラゴン', star: null, boss: true, max_hp: 66, unit_points: null, behavior: 'awaken', motion: null, memo: '魔王の第二形態。咆哮から始まり、爪の攻撃と、吸い込んでからの闇のブレス（札は燃やさない）。絵は仮' }),
]);
