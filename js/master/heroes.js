/**
 * 責務: マスターの英雄の表（1行＝英雄1種。名前・★・型・効き目・放った後の行き先）。
 * 何も import せず、凍結した行の並びだけを持つ（マスターデータ）。
 */
/**
 * 表の決まり（1ファイル＝1つの表・列の並び・`id` の書き方・値の型など）は `js/rules/masterRows.js` の先頭のコメントに従う。
 * 列の意味: `flag`＝0 無効・1 有効、`id`＝英雄の識別子（今のまま。`martialArtist`）、`name`＝英雄の名前（画面に出る）、`star`＝★（1〜3 の整数。画面に見せる）、
 * `type`＝型（`js/rules/heroes.js` の `HERO_TYPES` のキー）、`effect`＝効き目（`HERO_EFFECTS` のキー）、
 * `after`＝放った後の行き先（`js/rules/heroAfter.js` の `HERO_AFTERS` のキー）、`memo`＝効き目の短い説明（コードは読まない）。
 * 効き目が使う値（兵の強さ・割合・量・確率など）は英雄のスキルデータの表（`js/master/heroSkills.js`）に1行＝1値（レベルごとの値は1行＝1レベル）で書く。レベルの上限の列は持たない（スキルデータの表のレベルごとの行の数で決まる）。
 * 行の並びに意味がある: `RULES.heroes` の一覧の並び（英雄の一覧に出る並び）になる。並べ替えると一覧の並びが変わるので、スプレッドシートで並べ替えない。
 * 英雄の説明の文・見え方（絵・色）は画面の層（`js/view/heroText.js`・`js/view/heroStyle.js`）にある（ここには書かない）。
 * この分け方にした理由: 英雄によって持つ値の種類も数も違うので、英雄の表は名前・★・型・効き目・行き先だけにし、値は別の表に並べた（列が空だらけにならない）。
 * 英雄を外すとき（`flag` を 0 にするとき）は、英雄のスキルデータの表のその英雄の行も `flag` を 0 にし、定数の表（`js/master/constants.js`）の `start_hero_id` がその英雄なら別の英雄に直す。
 */

/**
 * 英雄の表。1行＝英雄1種（行の並びの意味は先頭のコメントを参照）。
 * @type {ReadonlyArray<Readonly<{flag: 0|1, id: string, name: string, star: number, type: string, effect: string, after: string, memo: string}>>}
 */
export const HEROES = Object.freeze([
  Object.freeze({ flag: 1, id: 'newbie', name: '見習い勇者', star: 1, type: 'release', effect: 'troop', after: 'discard', memo: '見習い勇者: 放つと剣の兵が1体出る（強さは出るたびに伸び、上限はレベルで決まる）' }),
  Object.freeze({ flag: 1, id: 'saint', name: '聖女', star: 3, type: 'release', effect: 'guard', after: 'discard', memo: '聖女: 放ったターンの攻防で敵の攻撃を全て防ぎ、防いだ量の一部を城の修理に回す' }),
  Object.freeze({ flag: 1, id: 'berserker', name: '狂戦士', star: 3, type: 'mix', effect: 'berserk', after: 'discard', memo: '狂戦士: 混ぜて放った束から出る兵をすべて剣にし、区切りごとの量に上乗せする' }),
  Object.freeze({ flag: 1, id: 'merchant', name: '商人', star: 2, type: 'column', effect: 'income', after: 'discard', memo: '商人: 列に置いている間、ターンの頭に金貨（力こぶ）が増え、放つと金貨の札1枚として数えて同じ量の金貨が入る' }),
  Object.freeze({ flag: 1, id: 'elf', name: 'エルフ', star: 2, type: 'column', effect: 'archer', after: 'discard', memo: 'エルフ: 列に置いている間、城の弓兵が攻防で剣として攻撃する' }),
  Object.freeze({ flag: 1, id: 'cavalry', name: '騎兵', star: 2, type: 'release', effect: 'vanguard', after: 'discard', memo: '騎兵: 放つと剣の兵として出て（強さはレベルで決まり、出るたびに伸びない）、そのターンの攻防で先制になる' }),
  Object.freeze({ flag: 1, id: 'paladin', name: '聖騎士', star: 3, type: 'mix', effect: 'berserk', after: 'discard', memo: '聖騎士: 混ぜて放った束から出る兵をすべて盾にし、区切りごとの量に上乗せする' }),
  Object.freeze({ flag: 1, id: 'warder', name: '結界師', star: 2, type: 'column', effect: 'barrier', after: 'discard', memo: '結界師: 列に置いている間、攻防で城に結界が張られ、敵の攻撃を城の手前で受け止める' }),
  Object.freeze({ flag: 1, id: 'foreman', name: '親方', star: 3, type: 'column', effect: 'mend', after: 'discard', memo: '親方: 列に置いている間、攻防の修理の段で城が直り、放つと修理の兵として出る（強さはレベルで決まり、出るたびに伸びない。札は修理の札1枚として数える）' }),
  Object.freeze({ flag: 1, id: 'prophet', name: '予言者', star: 2, type: 'hand', effect: 'peek', after: 'discard', memo: '予言者: 控えに置いている間、段取りの間に山札の2枚目以降が見える（放っても何も出ない）' }),
  Object.freeze({ flag: 1, id: 'martialArtist', name: '武道家', star: 2, type: 'release', effect: 'troop', after: 'hand', memo: '武道家: 放つと剣の兵として出て（強さはいつも 6）、攻防の後に、控えに空きがあれば確率で控えに戻る' }),
  Object.freeze({ flag: 1, id: 'general', name: '将軍', star: 2, type: 'mix', effect: 'rally', after: 'discard', memo: '将軍: 混ぜて放った束の剣が精鋭になる確率を上げる（今の確率に足してから倍率をかける）' }),
  Object.freeze({ flag: 1, id: 'enchanter', name: '強化術師', star: 3, type: 'mix', effect: 'enhance', after: 'discard', memo: '強化術師: 混ぜて放った束の数字の札1枚ごとに、出る兵を増やす' }),
  Object.freeze({ flag: 1, id: 'assassin', name: '暗殺者', star: 2, type: 'release', effect: 'pierce', after: 'discard', memo: '暗殺者: 放つと剣の兵として出て（強さはレベルで決まり、出るたびに伸びない）、敵の守りを抜けて本体に当たる' }),
  Object.freeze({ flag: 1, id: 'avenger', name: '復讐者', star: 3, type: 'release', effect: 'riposte', after: 'discard', memo: '復讐者: 放ったターンの攻防で、盾の兵が受けた量の割合を敵の本体に返す（兵は出ない）' }),
  Object.freeze({ flag: 1, id: 'alchemist', name: '錬金術師', star: 3, type: 'mix', effect: 'transmute', after: 'discard', memo: '錬金術師: 混ぜて放った束から出る兵をすべて金貨にし、区切りごとの量に上乗せする。本人も金貨を生む' }),
  Object.freeze({ flag: 1, id: 'beastTamer', name: '獣使い', star: 2, type: 'mix', effect: 'redirect', after: 'discard', memo: '獣使い: 混ぜて放った束の金貨だけを剣の兵（狼）に変え、金貨の札1枚ごとに兵を増やす' }),
  Object.freeze({ flag: 1, id: 'dwarf', name: 'ドワーフ', star: 2, type: 'mix', effect: 'redirect', after: 'discard', memo: 'ドワーフ: 混ぜて放った束の金貨だけを盾の兵に変え、金貨の札1枚ごとに兵を増やす' }),
  Object.freeze({ flag: 1, id: 'mercenary', name: '傭兵団長', star: 2, type: 'hand', effect: 'muster', after: 'discard', memo: '傭兵団長: 控えに置いている間、放った束の金貨が剣と盾の兵に交互になり、金貨の入った束ごとに兵が追加で出る（放っても何も出ない）' }),
  Object.freeze({ flag: 1, id: 'hunter', name: '狩人', star: 2, type: 'hand', effect: 'enlist', after: 'discard', memo: '狩人: 控えに置いている間、金貨が貯まるごとに弓兵が増え、金貨の入った束ごとに金貨が足される（放っても何も出ない）' }),
  Object.freeze({ flag: 1, id: 'trapper', name: '罠師', star: 2, type: 'hand', effect: 'enlist', after: 'discard', memo: '罠師: 控えに置いている間、金貨が貯まるごとに罠が増え、金貨の入った束ごとに金貨が足される（放っても何も出ない）' }),
]);
