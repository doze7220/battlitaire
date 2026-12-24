/**
 * 責務: 石像の演出の部品（石像の兵の種類の表・石像を家に置く・ターンの始まりの表示から引く量・視線で石になる・石の盾が砕ける段の組み立て・石像の人数の表示値）。
 * 石像の人数・精鋭・ポイント・上振れ・石になる量・砕ける量はルール層の `stoneTroops()` の値（`StoneView`）・出来事（`petrify`・`stoneCrack`）をそのまま読み、数え直さない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { OWN_KINDS, placeTroops, spendFront, staggerDelay, troopHome } from './troopRoster.js';
import { setTroopEnd } from './troopMotion.js';

/**
 * ゲージ → 石像の兵の種類の表（`OWN_KINDS` に入れないので、`finishTroops`・人数の表示・呼吸の対象にならず、動かず揺れない）。
 * ゲージの順が、石像を置く順。
 * @type {Readonly<Record<string, string>>}
 */
export const STONE_KINDS = Object.freeze({
  attack: 'attackStone',
  defense: 'defenseStone',
  heal: 'healStone',
});

/**
 * 石像を陣地の家 0〜に置く（ゲージごとに、ふつうの兵 `plain` 体 → 精鋭（`elites` の並びのまま）の順。渡した順が前からの並び＝砕ける順）。
 * 精鋭の石像には精鋭の印とポイントを付ける。家の位置は自軍の同じゲージの陣地（`troopHome`）で、大きさも自軍の同じゲージの兵と同じ。
 * あわせて、生きた兵の家の下駄 `roster.homeBase[ゲージ]` を石像の人数（`plain` + `count`）にする（生きた兵は石像の後ろの家に並ぶ）。
 * 人数・精鋭のポイントは `stoneView` の値を読むだけで、数え直さない。`stoneView` の状態（`'stone'`・`'thawed'`）は見ない（呼ぶ側が決める）。
 * 精鋭の印はここで直接付ける（`markEliteTroops` は前からの並びを並べ替えて、石像の並びが変わるので使わない）。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（その場で書き換える）
 * @param {import('../rules/enemyStone.js').StoneView} stoneView 石像の値（`game.stoneTroops()`）
 * @param {number} t 現れる時刻（ms。すぐ現れる）
 * @returns {void}
 */
export function placeStoneTroops(roster, stoneView, t) {
  for (const gauge of Object.keys(STONE_KINDS)) {
    const troop = stoneView.troops[gauge];
    if (troop === undefined) continue;
    const size = roster.layout.kindSizes[gauge] ?? 0;
    const bodies = [];
    for (let k = 0; k < troop.plain; k++) {
      const home = troopHome(roster, gauge, k);
      bodies.push({ x: home.x, y: home.y, size, points: 1 });
    }
    troop.elites.forEach((points, j) => {
      const home = troopHome(roster, gauge, troop.plain + j);
      bodies.push({ x: home.x, y: home.y, size, points, elite: true });
    });
    placeTroops(roster, STONE_KINDS[gauge], bodies, t);
    roster.homeBase[gauge] = troop.plain + troop.count;
  }
}

/**
 * ターンの始まりまでの、陣地の兵の人数の表示から引く量の元（ゲージごとの人数の数え上げと上振れ）。
 * 石像が解けるターン（状態が `'thawed'`）は、自動兵士の量 `gains[g]` に、解ける石像のポイント `stoneView.troops[g].points` を足したものを `counts[g]`、
 * 精鋭の上振れ `stoneView.troops[g].extra` を `extras[g]` にする。解ける分の数・上振れは `stoneView` の値を読むだけで、精鋭の並びから求め直さない。
 * 石像がない・状態が `'thawed'` でないときは、`counts` は自動兵士の量そのもの（写し）、`extras` は null。
 * @param {Object<string, number>} gains 燃えた後に立つ自動兵士の数（ゲージ → 人数。`game.autoTroopStart().standing`）
 * @param {import('../rules/enemyStone.js').StoneView|null} stoneView 石像の値（`game.stoneTroops()`）
 * @returns {{ counts: Object<string, number>, extras: Object<string, number>|null }} ゲージごとの量と、ゲージごとの上振れ（なければ null）
 */
export function turnStartHeld(gains, stoneView) {
  const counts = { ...gains };
  if (stoneView === null || stoneView.state !== 'thawed') return { counts, extras: null };
  const extras = {};
  for (const gauge of Object.keys(stoneView.troops)) {
    const troop = stoneView.troops[gauge];
    counts[gauge] = (gains[gauge] ?? 0) + troop.points;
    extras[gauge] = troop.extra;
  }
  return { counts, extras };
}

/**
 * 視線で、陣地の生きた自軍の兵（まだ終わり方のない `OWN_KINDS` の兵）を全員石像にする（攻防の段 `petrify` の組み立て）。
 * 段の始め `t` から `petrifyDelayMs` に、生きた兵を「その場で消える」終わり方にし（人数の表示は終わり方のポイントで減る）、
 * 同じ家（兵の `homeX`・`homeY`）・同じ大きさに石像の兵を置いて `stoneAppearMs` で濃くする。石像の兵は、ふつうの兵（ポイント 1）→ 精鋭（ポイントの昇順）の順に置く（前から砕ける順）。
 * 石になる量は出来事 `petrify` の `amounts`（ゲージごとのポイント）で、ここでは決め直さない。名簿の生きた兵のポイントの合計が `amounts` と違えば Error にする（照合だけ）。
 * 城の弓兵の兵（`archer`）は生きた兵に数えない（石にならず、終わり方も付けない。合計の照合にも入れない）。
 * 同じ名簿に2回呼ぶと石像が重なる（1回が前提）。DEBUG で石像がすでにあるときに視線が来ると、新しい石像は古い石像の後ろに並ぶ（生きた兵の家のまま）。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（その場で書き換える）
 * @param {{ attack: number, defense: number, heal: number }} amounts 出来事 `petrify` の `amounts`（石になるポイント）
 * @param {number} t 段の始まりの時刻（ms）
 * @returns {void}
 * @throws {Error} 生きた兵のポイントの合計が `amounts` と違うとき
 */
export function petrifyTroops(roster, amounts, t) {
  const at = t + BATTLE_ANIM.petrifyDelayMs;
  for (const gauge of OWN_KINDS) {
    const living = (roster.ranked[gauge] ?? []).filter((unit) => unit.end === null && !unit.archer);
    const total = living.reduce((sum, unit) => sum + unit.points, 0);
    if (total !== (amounts[gauge] ?? 0)) {
      throw new Error(`petrifyTroops: 生きた兵のポイント ${gauge}=${total} が石になる量 ${amounts[gauge] ?? 0} と違います`);
    }
    const isElite = (unit) => unit.elite && unit.points >= 2;
    const plain = living.filter((unit) => !isElite(unit));
    const elites = living.filter(isElite).sort((a, b) => a.points - b.points || a.index - b.index);
    const stoneKind = STONE_KINDS[gauge];
    const first = (roster.ranked[stoneKind] ?? []).length;
    placeTroops(
      roster,
      stoneKind,
      [...plain, ...elites].map((unit) => ({
        x: unit.homeX,
        y: unit.homeY,
        size: unit.size,
        points: isElite(unit) ? unit.points : 1,
        elite: isElite(unit),
      })),
      at,
    );
    for (const stone of roster.ranked[stoneKind].slice(first)) stone.appearMs = BATTLE_ANIM.stoneAppearMs;
    for (const unit of living) setTroopEnd(unit, 'vanish', at, roster.layout.fallOutY);
  }
}

/**
 * 石の盾が砕ける段（`stoneCrack`）の組み立て。`gauge` の石像の兵を前から（ふつうの兵 → 精鋭）`amount` ポイントぶん、
 * `crackStaggerMs`（広がりの上限 `crackStaggerMaxMs`）ずつずらして減らす（0 になった石像は今の倒れる動きで消え、残れば傷ついた姿になる）。
 * 砕ける量は出来事 `stoneCrack` の量で、ここでは決め直さない。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（その場で書き換える）
 * @param {string} gauge 砕けるゲージ（出来事 `stoneCrack` の `gauge`）
 * @param {number} amount 砕けるポイント（出来事の量）
 * @param {number} t 段の始まりの時刻（ms）
 * @returns {number} 段の長さ（ms）
 * @throws {Error} 石像の種類のないゲージのとき、石像のポイントが足りないとき
 */
export function crackStones(roster, gauge, amount, t) {
  const kind = STONE_KINDS[gauge];
  if (kind === undefined) throw new Error(`crackStones: 石像のないゲージです（${gauge}）`);
  const { crackStaggerMs, crackStaggerMaxMs, clashMs } = BATTLE_ANIM;
  const spent = spendFront(roster, kind, amount, (n) =>
    Array.from({ length: n }, (_, k) => t + staggerDelay(k, n, crackStaggerMs, crackStaggerMaxMs)),
  );
  let last = t;
  for (const entry of spent) last = Math.max(last, entry.time);
  return last - t + clashMs;
}

/**
 * 石像の人数の表示値の元（ゲージごとの、石像が現れる時刻と終わる時刻の昇順の並び）。
 * @typedef {Object} StoneCounter
 * @property {Object<string, number[]>} appear ゲージごとの、石像が現れる時刻（昇順。+1 される時刻）
 * @property {Object<string, number[]>} end ゲージごとの、石像の終わり方が始まる時刻（昇順。−1 される時刻。砕けて消える・解ける）
 */

/**
 * 名簿の石像の兵から、石像の人数の表示値の元を作る。時間割の組み立ての最後に1回だけ呼ぶ（終わり方がそろってから）。
 * 数え方は `CampTroops.stoneCounts` と同じ（終わり方のない兵、または終わり方の時刻より前の兵が石像）。傷ついて残った石像は数える。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @returns {StoneCounter} 人数の表示値の元
 */
export function createStoneCounter(roster) {
  const appear = {};
  const end = {};
  for (const gauge of Object.keys(STONE_KINDS)) {
    const list = roster.ranked[STONE_KINDS[gauge]] ?? [];
    appear[gauge] = list.map((unit) => unit.appearAt).sort((a, b) => a - b);
    end[gauge] = list.filter((unit) => unit.end !== null).map((unit) => unit.end.time).sort((a, b) => a - b);
  }
  return { appear, end };
}

/**
 * 時計の値での石像の人数をゲージごとに答える（人数の表示の「石N」。石像のないゲージは 0）。
 * @param {StoneCounter} counter `createStoneCounter` の戻り値
 * @param {number} clock 演出の時計の値（ms）
 * @returns {{ attack: number, defense: number, heal: number }} ゲージ → 石像の人数
 */
export function sampleStoneCounts(counter, clock) {
  const out = { attack: 0, defense: 0, heal: 0 };
  for (const gauge of Object.keys(STONE_KINDS)) {
    const appeared = counter.appear[gauge].filter((time) => time <= clock).length;
    const ended = counter.end[gauge].filter((time) => time <= clock).length;
    out[gauge] = appeared - ended;
  }
  return out;
}
