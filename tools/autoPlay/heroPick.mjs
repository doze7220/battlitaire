/** 責務: 遊び手の始めの英雄の記録を作ることと、ステージの始めに使う英雄を選んで替えること。記録・休み・枠の決まりはルール層に任せる。 */

import { LEAD_HERO_SLOT, SECOND_HERO_SLOT } from '../../js/rules/card.js';
import { RULES } from '../../js/rules/config.js';
import { initialHeroRecord, setHeroLevel, setHeroUnlocked } from '../../js/rules/heroRecord.js';

/**
 * 1回の通しの始めの英雄の記録を作る。初めの記録に、指定の英雄を解放してレベルを入れる。
 * @param {readonly { id: string, level: number }[]} heroes 始めから持っている英雄とレベル（表にある id と、1〜上限の整数。確かめるのは引数を読む側）
 * @returns {import('../../js/rules/heroRecord.js').HeroRecord} 新しい記録
 */
export function startRecordOf(heroes) {
  let record = initialHeroRecord(RULES);
  for (const { id, level } of heroes) {
    record = setHeroUnlocked(record, id, true, RULES);
    record = setHeroLevel(record, id, level, RULES);
  }
  return record;
}

/**
 * 使える（解放済みで休んでいない）英雄の行。枠ごとの `pickable` は「ほかの枠で選ばれていない」も見るので、使える枠の答えを合わせる。
 * 休みはここで数え直さない。
 * @param {import('../../js/rules/Game.js').Game} game ゲーム（書き換えない）
 * @param {readonly import('../../js/rules/heroRecord.js').HeroRecordRow[]} recordRows 英雄の記録の行
 * @returns {import('../../js/rules/heroRoster.js').PlayHeroRow[]} 使える行（英雄の一覧の順）
 */
function usableRowsOf(game, recordRows) {
  const bySlot = Array.from({ length: game.heroSlotCount() }, (_, slot) => game.heroRows(recordRows, slot));
  return bySlot[LEAD_HERO_SLOT].filter((_, i) => bySlot.some((rows) => rows[i].pickable));
}

/**
 * 枠ごとに使いたい英雄。`prefer` があればその順で使える最初の英雄、いなければ見習い勇者。
 * なければ★の高い順 → レベルの高い順 → 一覧の順。2つ目の枠は1つ目の英雄を除いて同じ決まりで、いなければ空。
 * @param {import('../../js/rules/Game.js').Game} game ゲーム（書き換えない）
 * @param {readonly import('../../js/rules/heroRecord.js').HeroRecordRow[]} recordRows 英雄の記録の行
 * @param {readonly string[]} prefer 優先して使う英雄の id（先ほど優先。空なら★とレベルで選ぶ）
 * @returns {(string|null)[]} 使える枠の数の並び（空にする枠は null）
 */
function wantedHeroesOf(game, recordRows, prefer) {
  const usable = usableRowsOf(game, recordRows);
  let order;
  if (prefer.length > 0) {
    const usableIds = new Set(usable.map((row) => row.id));
    order = [...prefer.filter((id) => usableIds.has(id)), RULES.startHero.id];
  } else {
    // 並べ替えは安定なので、★とレベルが同じなら一覧の順のまま
    order = [...usable].sort((a, b) => b.star - a.star || b.level - a.level).map((row) => row.id);
  }
  const wanted = [];
  for (let slot = 0; slot < game.heroSlotCount(); slot += 1) {
    wanted.push(order.find((id) => !wanted.includes(id)) ?? null);
  }
  return wanted;
}

/**
 * ステージの始め（始まりの場面を閉じる前）に、使う英雄を選んで本物のゲームの枠を替える。今の枠と同じなら何もしない。
 * 2つ目の枠が望みと違えば先に空にしてから、1つ目 → 2つ目の順に入れる（2人が入れ替わるときも通る順）。
 * @param {import('../../js/rules/Game.js').Game} game ゲーム
 * @param {readonly import('../../js/rules/heroRecord.js').HeroRecordRow[]} recordRows 英雄の記録の行（`heroRecordRows` の値）
 * @param {readonly string[]} prefer 優先して使う英雄の id
 * @returns {void}
 * @throws {Error} ルール層が替えるのを断ったとき
 */
export function pickHeroes(game, recordRows, prefer) {
  const wanted = wantedHeroesOf(game, recordRows, prefer);
  /** 枠の英雄を替える（断られたら Error）。 @param {number} slot 枠の番号 @param {string|null} id 英雄の id（null は空にする） */
  const change = (slot, id) => {
    if (!game.changeHero(slot, id, recordRows)) throw new Error(`pickHeroes: 枠 ${slot} の英雄を ${id ?? '空'} に替えられません`);
  };
  const second = game.heroes[SECOND_HERO_SLOT];
  if (second !== null && second.id !== (wanted[SECOND_HERO_SLOT] ?? null)) change(SECOND_HERO_SLOT, null);
  if (game.heroes[LEAD_HERO_SLOT].id !== wanted[LEAD_HERO_SLOT]) change(LEAD_HERO_SLOT, wanted[LEAD_HERO_SLOT]);
  const want = wanted[SECOND_HERO_SLOT] ?? null;
  if (want !== null && game.heroes[SECOND_HERO_SLOT]?.id !== want) change(SECOND_HERO_SLOT, want);
}
