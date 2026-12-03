/**
 * 責務: 陣地の石像の演出の部品（石像の兵の種類の表・石像を家に置く・ターンの始まりの表示から引く量）。
 * 石像の人数・精鋭・ポイント・上振れはルール層の `stoneTroops()` の値（`StoneView`）をそのまま読み、数え直さない。
 */

import { placeTroops, troopHome } from './troopRoster.js';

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
 * @param {Object<string, number>} gains 自動兵士の量（ゲージ → 人数。`game.autoTroopGains()`）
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
