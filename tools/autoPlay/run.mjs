/** 責務: 1回の通し（ステージの始めから、クリア・最後のステージ・打ち切り・Error まで）を、ゲームと同じ順で進めて記録すること。 */

import { totalStagesOf } from '../../js/rules/actPlace.js';
import { RULES } from '../../js/rules/config.js';
import { Game } from '../../js/rules/Game.js';
import { heroPowerOf, lastFormNameOf } from '../../js/rules/heroForms.js';
import {
  grantHero,
  grantHeroExp,
  heroExpGainsOf,
  heroRaisesOf,
  heroRecordRows,
  selectedHeroOf,
} from '../../js/rules/heroRecord.js';
import { createRng, rngStateOfSeed } from '../../js/rules/rng.js';
import { passFallenBattle } from './afterFall.mjs';
import { pickHeroes, startRecordOf } from './heroPick.mjs';
import { playMove } from './moves.mjs';
import { chooseMove } from './player.mjs';
import { viewOf } from './playView.mjs';
import { pickUpgrade, unknownEffectsOf } from './upgradePick.mjs';

/** 1つのステージのターン数の上限。この数のターンで終わらなければ、その回を打ち切る */
export const MAX_STAGE_TURNS = 100;

/** 遊び手の乱数の種を、ゲームの種からずらす数。ゲームに渡す乱数の種（日付の 8 桁の数の近く）と重ならない大きさにする */
const PLAYER_SEED_OFFSET = 2 ** 40;

/**
 * 1回の通しの頼み（`postMessage` で渡せる値だけ）。
 * @typedef {Object} RunTask
 * @property {number} seed この回の種（敵の並びと、ゲーム・遊び手の乱数を決める）
 * @property {import('./player.mjs').PlayStyle} style 遊び手の性格
 * @property {{ id: string, level: number }[]} heroes 始めから持っている英雄とレベル
 * @property {string[]} prefer 優先して使う英雄の id
 */

/**
 * 1回の通しの行。
 * @typedef {Object} RunRow
 * @property {number} bias 攻守の傾向
 * @property {0|1} depth 読みの深さ
 * @property {number} seed 種
 * @property {'clear'|'fell'|'cutoff'|'error'} status 結果（`clear` は1度も落ちずに最後まで勝った、`fell` は落ちた後も最後まで進めた）
 * @property {number|null} fallStage 初めて落ちたステージの通しの番号（落ちていなければ null）
 * @property {string|null} fallEnemy 初めて落ちたときの敵の種類の識別子
 * @property {number|null} reach 到達ステージ（落ちたステージの通しの番号。クリアはステージの数 + 1。落ちる前の打ち切り・Error は null）
 * @property {number|null} turnsToFall 初めて落ちた攻防まで（クリアはクリアまで）のターン数
 * @property {number|null} opsToFall 同じ区間の操作の数（`playMove` 1回で 1。ひとりでに放つ分は数えない）
 * @property {number} stagesAfterFall 落ちた後のステージ数（`continued` でない `after` の行の数）
 * @property {number} turnsAfterFall 落ちた後のターン数（`after` の行の全部の和）
 * @property {number|null} newbiePower 見習い勇者の最後の強さ（打ち切り・Error は null。次の2つも同じ）
 * @property {boolean|null} newbieBrave 見習い勇者が次の姿（勇者）になったか
 * @property {boolean|null} newbieMaxed 見習い勇者の強さが最大に届いたか
 * @property {number|null} errorStage 打ち切り・Error のステージの通しの番号
 * @property {number|null} errorTurn 打ち切り・Error の、そのステージのターン（何ターン目か）。ステージに入る前の Error は 0
 * @property {string|null} errorMessage Error の文（打ち切りは null）
 */

/**
 * 1回の通しの中の1ステージの行。初めて落ちたのが変身の前だったステージだけ、落ちる前と後の2行になる。
 * @typedef {Object} StageRow
 * @property {number} bias 攻守の傾向
 * @property {0|1} depth 読みの深さ
 * @property {number} seed 種
 * @property {'clear'|'fell'|'cutoff'|'error'} status この回の結果
 * @property {'before'|'after'} part 初めて落ちるまで（落ちたステージを含む）か、落ちた後か
 * @property {number} stage ステージの通しの番号
 * @property {number} act ACT の番号
 * @property {number} actStage ACT の中のステージの番号
 * @property {string} enemy 敵の種類の識別子（ステージの始めの姿）
 * @property {boolean} won この行の中で落ちずに敵を倒したか
 * @property {number} turns ターン数
 * @property {boolean} rage 激昂まで続いたか
 * @property {number} castleLost 攻防ごとの、攻防の前より減った城の HP の和（直した分は引かない）
 * @property {number} castleMax この行の始めの城の本来の最大 HP
 * @property {string[]} fellEnemies 落ちたときの敵の種類の識別子の並び（落ちていなければ空）
 * @property {(string|null)[]} heroes 枠ごとの英雄の id（空の枠は null）
 * @property {number[]} heroReleases 枠ごとの、その英雄の札を放った回数
 * @property {boolean} continued 変身の前で初めて落ちたステージの、変身の後だけの行か
 */

/**
 * 1回の通しの結果（`postMessage` で渡せる値だけ）。
 * @typedef {Object} RunResult
 * @property {RunRow} run 通しの行
 * @property {StageRow[]} stages ステージの行（進んだ順）
 * @property {string[]} unknownEffects 3択に出た、取る順の一覧にない効き方の名前
 */

/**
 * 確かめ用の見る口（省ける。ゲームを書き換えなければ、結果は変わらない）。
 * @typedef {Object} RunWatch
 * @property {(game: Game) => void} [onTurnStart] ターンの始めに呼ぶ（ステージに入ったターンは、道を選んだ後）
 * @property {(game: Game, think: (gameLike: Game) => (import('./moves.mjs').Move|null)) => void} [beforeMove]
 *   手を選ぶ前に呼ぶ。`think` は、遊び手の乱数の今の状態の写しを使い、この回と同じ性格で `gameLike` の手を選ぶ
 */

/**
 * ステージの行を新しく作る（今の枠の英雄と城の最大 HP を控える）。
 * @param {RunRow} run この回の行
 * @param {Game} game ゲーム（書き換えない）
 * @param {'before'|'after'} part 落ちる前か後か
 * @param {string} enemy ステージの始めの姿の敵の種類の識別子
 * @param {boolean} continued 変身の後だけの行か
 * @returns {StageRow} 行（`status` は通しの終わりに入れる）
 */
function openStageRow(run, game, part, enemy, continued) {
  const { act, actStage } = game.actPlace();
  const heroes = game.heroes.map((hero) => hero?.id ?? null);
  return {
    bias: run.bias,
    depth: run.depth,
    seed: run.seed,
    status: run.status,
    part,
    stage: game.stageNumber,
    act,
    actStage,
    enemy,
    won: false,
    turns: 0,
    rage: false,
    castleLost: 0,
    castleMax: game.castle.maxHp,
    fellEnemies: [],
    heroes,
    heroReleases: heroes.map(() => 0),
    continued,
  };
}

/**
 * 放つ1回を、待たせた札の英雄ごとに 1 と数える（同じ英雄の札が何枚あっても 1。魅了で敵につく分は呼ばない）。
 * @param {StageRow} row 今の行（`heroReleases` を足す）
 * @param {import('../../js/rules/planningResults.js').ReleaseResult} release 放った結果
 * @returns {void}
 * @throws {Error} 放った札の英雄が、行の枠にいないとき
 */
function countRelease(row, release) {
  const ids = new Set(release.waiting.filter((waiting) => waiting.hero !== null).map((waiting) => waiting.hero.heroId));
  for (const id of ids) {
    const slot = row.heroes.indexOf(id);
    if (slot < 0) throw new Error(`countRelease: 枠にいない英雄の札が放たれました: ${id}`);
    row.heroReleases[slot] += 1;
  }
}

/**
 * 操作の結果から、放った結果を取り出す（放つ操作でなければ空）。
 * @param {{ type: string }} result `Game` の操作の結果
 * @returns {import('../../js/rules/planningResults.js').ReleaseResult[]} 放った結果の並び
 */
function releasesOf(result) {
  if (result.type === 'release') return [result];
  if (result.type === 'releaseAll') return result.releases;
  if (result.type === 'markRelease' && result.release !== null) return [result.release];
  return [];
}

/**
 * 見習い勇者の、通しの終わりの強さと姿。枠にいればその状態、いなければ預けた出た回数と記録のレベルで求める。
 * @param {Game} game ゲーム（書き換えない）
 * @param {import('../../js/rules/heroRecord.js').HeroRecord} record 英雄の記録
 * @returns {Pick<RunRow, 'newbiePower'|'newbieBrave'|'newbieMaxed'>} 強さ・勇者になったか・最大に届いたか
 */
function newbieOf(game, record) {
  const { id } = RULES.startHero;
  const spec = RULES.heroes[id];
  const hero = game.heroes.find((h) => h !== null && h.id === id)
    ?? { id, level: record.heroes[id].level, appearances: game.heroRoster.appearances[id] ?? 0, changing: false };
  const row = game.heroRows(heroRecordRows(record, RULES)).find((r) => r.id === id);
  return {
    newbiePower: heroPowerOf(spec, hero),
    newbieBrave: row.formId !== id,
    newbieMaxed: lastFormNameOf(spec, hero.appearances) !== null,
  };
}

/**
 * 1回の通しを行う。英雄の記録・ゲーム・乱数はこの回だけの新しい物で、回の外に何も持ち出さない。
 * 進む順はゲームの画面と同じ: 英雄を決める → 道を選ぶ（`chooseRoute`。行ける地点から遊び手の乱数で同じ確率で選ぶ） → 段取り → 印の列を放つ → 攻防 → 経験値 →
 * 次のフェーズ、または 3択 → 英雄をもらう → 選ぶ → 次のステージの英雄（`settleHero`）。
 * 城が落ちたら `passFallenBattle` で倒した扱いにして続ける。Error は投げず、`status: 'error'` にして返す。
 * @param {RunTask} task 頼み
 * @param {RunWatch} [watch] 確かめ用の見る口
 * @returns {RunResult} 結果
 */
export function playRun(task, watch = {}) {
  const { seed, style, heroes, prefer } = task;
  /** @type {RunRow} */
  const run = {
    bias: style.bias,
    depth: style.depth,
    seed,
    status: null,
    fallStage: null,
    fallEnemy: null,
    reach: null,
    turnsToFall: null,
    opsToFall: null,
    stagesAfterFall: 0,
    turnsAfterFall: 0,
    newbiePower: null,
    newbieBrave: null,
    newbieMaxed: null,
    errorStage: null,
    errorTurn: null,
    errorMessage: null,
  };
  /** @type {StageRow[]} */
  const stages = [];
  const unknownEffects = new Set();
  let game = null;
  let record = null;
  /** @type {StageRow|null} 今の行（まだ `stages` に入れていない行） */
  let row = null;
  let turns = 0;
  let ops = 0;
  let stageTurns = 0;

  /** ターンの始めを数え、見る口に知らせる。 */
  const startTurn = () => {
    turns += 1;
    stageTurns += 1;
    row.turns += 1;
    if (game.enemyRage().enraged) row.rage = true;
    watch.onTurnStart?.(game);
  };

  try {
    record = startRecordOf(heroes);
    game = new Game({ rng: createRng(rngStateOfSeed(seed)), seed, hero: selectedHeroOf(record) });
    const random = createRng(rngStateOfSeed(seed + PLAYER_SEED_OFFSET));

    while (run.status === null) {
      // ステージの始め
      stageTurns = 0;
      pickHeroes(game, heroRecordRows(record, RULES), prefer);
      const choices = game.routeChoices();
      if (!game.chooseRoute(choices[Math.floor(random.next() * choices.length)])) throw new Error('playRun: 進む道がありません');
      row = openStageRow(run, game, run.fallStage === null ? 'before' : 'after', game.enemy.typeId, false);
      startTurn();

      // ターンを、敵を倒す（か通しが終わる）まで繰り返す
      for (;;) {
        const memo = new Map();
        while (!game.isOutOfActions()) {
          if (watch.beforeMove) {
            const state = random.state();
            watch.beforeMove(game, (gameLike) => chooseMove(viewOf(gameLike), style, createRng(state).next, new Map()));
          }
          const move = chooseMove(viewOf(game), style, random.next, memo);
          if (move === null) throw new Error('playRun: できる手がありません');
          const result = playMove(game, move);
          ops += 1;
          for (const release of releasesOf(result)) countRelease(row, release);
        }
        if (game.canReleaseMarked()) {
          for (const release of releasesOf(game.releaseMarked())) countRelease(row, release);
        }
        const hpBefore = game.castle.hp;
        const battle = game.resolveBattle();
        if (battle === null) throw new Error('playRun: 攻防に入れません');
        row.castleLost += Math.max(0, hpBefore - game.castle.hp);

        const fell = battle.outcome === 'lose';
        const firstFall = fell && run.fallStage === null;
        if (fell) {
          row.fellEnemies.push(game.enemy.typeId);
          if (firstFall) {
            run.fallStage = game.stageNumber;
            run.fallEnemy = game.enemy.typeId;
            run.turnsToFall = turns;
            run.opsToFall = ops;
          }
          passFallenBattle(game);
        }

        const gain = game.takeBossExp(heroExpGainsOf(record, RULES));
        if (gain !== null) record = grantHeroExp(record, gain, RULES);
        if (row.fellEnemies.length === 0 && (game.canBeginUpgradeChoice() || game.outcome === 'clear')) row.won = true;

        if (!game.canStartNextPhase()) break;
        if (stageTurns >= MAX_STAGE_TURNS) {
          run.status = 'cutoff';
          run.errorStage = game.stageNumber;
          run.errorTurn = stageTurns;
          break;
        }
        if (game.startNextPhase() === null) throw new Error('playRun: 次のフェーズに進めません');
        if (firstFall) {
          // 倒した扱いの後に次のフェーズがあるのは変身だけ。変身の前で初めて落ちたので、落ちる前の行を閉じ、変身の後を落ちた後の行にする
          stages.push(row);
          row = openStageRow(run, game, 'after', row.enemy, true);
        }
        startTurn();
      }

      stages.push(row);
      row = null;
      if (run.status !== null) break;
      if (game.stage === 'over' || game.actPlace().finalStage) {
        run.status = run.fallStage === null ? 'clear' : 'fell';
        break;
      }

      // 3択から次のステージへ
      if (game.beginUpgradeChoice(heroRaisesOf(record, RULES)) === null) throw new Error('playRun: 3択を始められません');
      const gift = game.upgradeOffer.heroGift;
      if (gift !== null) record = grantHero(record, gift, RULES);
      for (const effect of unknownEffectsOf(game)) unknownEffects.add(effect);
      const choice = pickUpgrade(game);
      // ここから先の Error は次のステージに入る前のもの（ターン数は 0）
      stageTurns = 0;
      if (game.chooseUpgrade(choice) === null) throw new Error('playRun: 3択を選べません');
      game.settleHero(heroRecordRows(record, RULES));
    }
    if (run.status === 'clear') {
      run.reach = totalStagesOf(RULES.acts) + 1;
      run.turnsToFall = turns;
      run.opsToFall = ops;
    } else {
      run.reach = run.fallStage;
    }
    if (run.status !== 'cutoff') Object.assign(run, newbieOf(game, record));
  } catch (error) {
    run.status = 'error';
    run.reach = run.fallStage;
    run.errorStage = game?.stageNumber ?? null;
    run.errorTurn = game === null ? null : stageTurns;
    run.errorMessage = error instanceof Error ? error.message : String(error);
    if (row !== null) stages.push(row);
  }

  for (const stage of stages) stage.status = run.status;
  const after = stages.filter((stage) => stage.part === 'after');
  run.stagesAfterFall = after.filter((stage) => !stage.continued).length;
  run.turnsAfterFall = after.reduce((sum, stage) => sum + stage.turns, 0);
  return { run, stages, unknownEffects: [...unknownEffects] };
}
