/**
 * 責務: 敵の仕組みが陣地の兵（ゲージ・精鋭）へ及ぼす分の呼び合わせ（放つ結果の補正の表 `RELEASE_ADJUSTS`、ターンの頭に陣地の兵を足し引きする表 `TURN_START_TROOPS`。引く分は負の数）。
 * ゲームの状態は読むだけで書き換えず、補正した値と `game.enemy` に入れる値を返す。乱数は呼ばない（ルール層。import は `js/rules/` の中だけ）。
 */
/**
 * 足すときに書き足す所（陣地の兵への仕組み）:
 * - 放った兵を減らす・形を変える仕組みは `RELEASE_ADJUSTS` に1行、ターンの頭に兵を戻す・減らす仕組みは `TURN_START_TROOPS` に1行（減らす分は `gains` に負の数で返す）。
 * - 放った兵を陣地（ゲージ・精鋭）に入れず敵につける仕組み（魅了）は、この表ではなく `js/rules/Game.js` の `releaseColumn` の `toEnemy` で足す。
 *   敵についた兵の数え方は `js/rules/enemyCharm.js` の `charmedTroopsOf`（`adjustRelease` の補正の後の値を数える）。
 * - 攻防の頭に陣地の兵を奪う仕組み（魅了（小））は、この表ではなく `js/rules/enemyBattle.js` の `BATTLE_INPUTS` の行（例 `beguile`）で足す。
 *   陣地のゲージ・精鋭は書き換えず、攻防の入力から引く。奪う兵の求め方は `js/rules/enemyBeguile.js`。
 */

import { enemySpecOf } from './enemyTypes.js';
import { keepRelease, thawStone } from './enemyStone.js';
import { burnRelease, burnAutoTroops } from './enemyEmbers.js';

/**
 * 放つ結果の補正の表（敵の仕組みが、放った兵を減らす分）。各行 `{ key, adjust }` の `key` は `game.enemy` の項目名、
 * `adjust` は `(game, spec, calc, kept) => { kept, value }`。`value` は `game.enemy[key]` に入れる値。
 * `kept` は `{ gains, draw, heroes, vanished }`（`heroes` は放った英雄。消える仕組みが外す）。書いた順に通し、前の行の `kept` を受ける（初めは `{ gains: calc.gains, draw: 精鋭の抽選の結果, heroes: 放った英雄, vanished: null }`）。
 * その仕組みを持たない敵では、受けた `kept` をそのまま返す（補正なし）。どの行も乱数を呼ばず、`game` を書き換えない。
 * 行: 1. `stone`（石像。`keepRelease`。`game.enemy.stone ?? null` で受ける。`gains`・`draw` は消えた分を引いた値、`heroes` は消えなかった英雄、`vanished` は消えた量）／2. `embers`（残り火。`burnRelease`。`game.enemy.embers ?? null` で受ける。燃えた兵があれば `kept` は `stone` の行と同じ形で、`value` は火を減らした状態）。
 * @type {ReadonlyArray<Readonly<{
 *   key: string,
 *   adjust: (game: import('./Game.js').Game, spec: object, calc: object, kept: { gains: Object<string, number>, draw: import('./elites.js').EliteDraw, heroes: import('./heroes.js').HeroRelease[], vanished: object|null }) => { kept: { gains: Object<string, number>, draw: import('./elites.js').EliteDraw, heroes: import('./heroes.js').HeroRelease[], vanished: object|null }, value: unknown },
 * }>>}
 */
const RELEASE_ADJUSTS = Object.freeze([
  Object.freeze({
    key: 'stone',
    adjust: (game, spec, calc, kept) => {
      const out = keepRelease(game.enemy.stone ?? null, calc, kept, game.config);
      return { kept: { gains: out.gains, draw: out.draw, heroes: out.heroes, vanished: out.vanished }, value: out.stone };
    },
  }),
  Object.freeze({
    key: 'embers',
    adjust: (game, spec, calc, kept) => {
      const out = burnRelease(game.enemy.embers ?? null, calc, kept, game.config);
      return { kept: out.kept, value: out.state };
    },
  }),
]);

/**
 * ターンの頭に陣地の兵を足し引きする表（敵の仕組みが、持ち越した兵を陣地へ戻す分と、陣地の兵を減らす分）。各行 `{ key, back }` の `key` は `game.enemy` の項目名、
 * `back` は `(game, spec) => { value, gains, elites }`。`value` は `game.enemy[key]` に入れる値、`gains`（ゲージ → 足す人数。負の数は減らす）・`elites`（`addElites` に渡す `{ counts, extra }`）は足し引きするものがなければ `null`。
 * 書いた順に通し、どの行も攻防の前の `game` を読む。その仕組みを持たない敵では足し分なし・`value` は `null`。どの行も乱数を呼ばず、`game` を書き換えない。
 * 行: 1. `stone`（石像が解ける。`thawStone`。`game.enemy.stone ?? null` で受ける）／2. `embers`（残り火で自動兵士が燃える。`burnAutoTroops`。`game.enemy.embers ?? null` と `game.autoTroopGains()` を渡し、`gains` は燃えた分の負の数）。
 * @type {ReadonlyArray<Readonly<{
 *   key: string,
 *   back: (game: import('./Game.js').Game, spec: object) => { value: unknown, gains: Object<string, number>|null, elites: { counts: Object<string, number>, extra: Object<string, number> }|null },
 * }>>}
 */
const TURN_START_TROOPS = Object.freeze([
  Object.freeze({
    key: 'stone',
    back: (game) => {
      const out = thawStone(game.enemy.stone ?? null);
      return { value: out.stone, gains: out.gains, elites: out.elites };
    },
  }),
  Object.freeze({
    key: 'embers',
    back: (game) => {
      const out = burnAutoTroops(game.enemy.embers ?? null, game.autoTroopGains());
      return { value: out.state, gains: out.gains, elites: null };
    },
  }),
]);

/**
 * 放つ結果を、敵の仕組みで補正する（`RELEASE_ADJUSTS` の表を書いた順に通す）。
 * 呼ぶ位置: 精鋭の抽選（`drawElites`）の後・ゲージと精鋭の状態へ足す前。抽選の乱数の呼び出しは変えない（補正は抽選の結果を引くだけ）。
 * 呼ぶのは `Game.releaseColumn` だけ（ひとりでに放つ道 `releaseMarked` も `releaseColumn` を通る）。
 * @param {import('./Game.js').Game} game ゲーム（読むだけ。書き換えない）
 * @param {{ segments: Array<object>, gains: Object<string, number>, allSuits: object|null }} calc `computeRelease` の結果
 * @param {import('./elites.js').EliteDraw} draw 精鋭の抽選の結果
 * @param {import('./heroes.js').HeroRelease[]} [heroes] 放った英雄（`heroes.js` の `releaseSlotHeroes` の答えの `troops`。`Game.js` の `releaseColumn` が渡す。なければ空）
 * @returns {{ gains: Object<string, number>, draw: import('./elites.js').EliteDraw, heroes: import('./heroes.js').HeroRelease[], vanished: object|null, enemy: Object<string, unknown> }}
 *   `gains`・`draw` は補正の後（ゲージと精鋭の状態へ足す値）、`heroes` は補正の後に残った英雄（陣地へ足す。魅了では敵につく）、`vanished` は消えた兵の量（なければ `null`。形は `enemyStone.js` の `VanishedTroops`）、`enemy` は `game.enemy` に入れる値（`key` → `value`）
 */
export function adjustRelease(game, calc, draw, heroes = []) {
  const spec = enemySpecOf(game.config, game.enemy.typeId);
  let kept = { gains: calc.gains, draw, heroes, vanished: null };
  const enemy = {};
  for (const row of RELEASE_ADJUSTS) {
    const out = row.adjust(game, spec, calc, kept);
    kept = out.kept;
    enemy[row.key] = out.value;
  }
  return { gains: kept.gains, draw: kept.draw, heroes: kept.heroes, vanished: kept.vanished, enemy };
}

/**
 * ターンの頭に、敵の仕組みが陣地へ戻す兵と減らす兵を求める（`TURN_START_TROOPS` の表を書いた順に通し、ゲージごとに足し合わせる）。
 * 呼ぶ位置: ゲージの戻し・精鋭を空にする・自動兵士を足すの後、敵の入れ替えの後、`planIntent` の前。呼ぶのは `Game.advancePhase` だけ（コンストラクタ・DEBUG の予告の指定の道では呼ばない）。
 * @param {import('./Game.js').Game} game ゲーム（読むだけ。書き換えない）
 * @returns {{ gains: Object<string, number>, elites: { counts: Object<string, number>, extra: Object<string, number> }|null, enemy: Object<string, unknown> }}
 *   `gains` はゲージ → 足す人数（負の数は減らす。足し引きするものがなければ空のオブジェクト）、`elites` は `addElites` に渡す `{ counts, extra }`（なければ `null`）、`enemy` は `game.enemy` に入れる値（`key` → `value`）
 */
export function turnStartTroops(game) {
  const spec = enemySpecOf(game.config, game.enemy.typeId);
  const gains = {};
  let elites = null;
  const enemy = {};
  for (const row of TURN_START_TROOPS) {
    const out = row.back(game, spec);
    enemy[row.key] = out.value;
    if (out.gains) {
      for (const gauge of Object.keys(out.gains)) gains[gauge] = (gains[gauge] ?? 0) + out.gains[gauge];
    }
    if (out.elites) {
      if (!elites) elites = { counts: {}, extra: {} };
      for (const gauge of Object.keys(out.elites.counts)) {
        elites.counts[gauge] = (elites.counts[gauge] ?? 0) + out.elites.counts[gauge];
      }
      for (const gauge of Object.keys(out.elites.extra)) {
        elites.extra[gauge] = (elites.extra[gauge] ?? 0) + out.elites.extra[gauge];
      }
    }
  }
  return { gains, elites, enemy };
}
