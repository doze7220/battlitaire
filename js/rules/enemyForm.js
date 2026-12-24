/**
 * 責務: 敵の次の形態（変身）の決まり（ルール層）。変身するか・次の形態・変身で続けるものと戻すものを決めるのはここだけ。
 * ステージに入ったターンの見分けと、次の形態の設定（`nextForm`）の誤りの確かめも持つ。乱数は呼ばない。
 */

import { createEnemy } from './combatants.js';
import { enemySpecOf } from './enemyTypes.js';
import { enemyLineRowsOf } from './enemyLines.js';
import { campGaugesOf } from './releaseVanish.js';

/**
 * 変身の攻防の後の敵か（敵の HP が 0 で、設定に次の形態 `nextForm` があり、負けでない）。状態は変えない。
 * 変身するかを決めるのはここだけ（敵の HP と設定から決まるので、保存する状態を持たない。ほかで敵の識別子や `nextForm` から数え直さない）。
 * 前提: 最大 HP を減らす攻撃を持つ敵には次の形態を持たせていない。持たせるときは、`battle.js` が敵を倒した攻防で城の減った最大 HP を 0 に戻すのを直す。
 * @param {Readonly<import('./config.js').Rules>} config ルールの設定
 * @param {{ typeId: string, hp: number }} enemy 敵の状態
 * @param {'lose'|null} [outcome] 攻防の計算の決着（`calc.outcome`。`'lose'` なら変身しない。攻防の後でなければ省く）
 * @returns {string|null} 次の形態の敵の識別子。変身しなければ null
 */
export function nextFormOf(config, enemy, outcome = null) {
  if (outcome === 'lose' || enemy.hp !== 0) return null;
  return enemySpecOf(config, enemy.typeId).nextForm ?? null;
}

/**
 * 敵を次の形態に替え、戦闘のターンを 1 に戻す（同じ盤面のまま戦いが続く。呼ぶのは `Game` の `advancePhase` だけで、`enterStage`・`spawnEnemy` は呼ばない）。
 * 戻すもの: 戦闘のターン（`battleTurn`。TURN の数字・激昂の数え）と、敵（今のステージの加算の後の HP 満タン・決まりの状態とせりふの状態などは次の形態の初めの値・予告は null）。
 * 受け継ぐもの: 次の形態が受け継ぐ強さの設定 `learned` を持つときは、替える前の敵の弾の数 `study` を `createEnemy` に渡して強さ `learned` を決める（換算は `enemyLearned.js`）。
 * 続けるもの（ここで触れない）: 戦闘の記録、ジョーカーが控えに戻った回数、敵の妨害を防いだ回数、城の HP と減った最大 HP、この戦闘の間の行動、城が一度だけ倒れない、英雄の選びの状態と休み、
 * 札とジョーカーの状態・英雄・強化・ステージの番号・通しのターン・結果の記録。
 * ゲージ・精鋭・陣地の英雄・行動回数などターンごとの値と待っている札は、ふつうの次のターンと同じく `advancePhase` が扱う。
 * @param {import('./Game.js').Game} game ゲーム（`enemy` と `battleTurn` を書き換える）
 * @param {string} typeId 次の形態の敵の識別子（`nextFormOf` の値）
 * @returns {void}
 */
export function takeNextForm(game, typeId) {
  game.enemy = createEnemy(typeId, enemySpecOf(game.config, typeId), game.stageBonus(), enemyLineRowsOf(game.config, typeId), campGaugesOf(game.config), game.enemy.study ?? null);
  game.battleTurn = 1;
}

/**
 * ステージに入ったターンか（戦闘の 1 ターン目で、まだ攻防を解決していない）。変身した後の TURN 1 は、戦闘の記録が続くので偽。
 * 「ステージに入ったターン」はこれで見分け、`battleTurn` だけで見分けない。
 * @param {{ battleTurn: number, battleRecord: { turns: number } }} state ゲームか中断データ
 * @returns {boolean} ステージに入ったターンなら true
 */
export function isStageEntryTurn({ battleTurn, battleRecord }) {
  return battleTurn === 1 && battleRecord.turns === 0;
}

/**
 * 次の形態の設定の誤り（知らない敵・自分自身・輪）を調べる。
 * @param {Readonly<Record<string, { nextForm?: string }>>} enemies 敵の識別子 → 敵の設定
 * @returns {string|null} 最初に見つけた誤りの文。なければ null
 */
export function nextFormProblem(enemies) {
  for (const id of Object.keys(enemies)) {
    const path = [id];
    let at = id;
    while (enemies[at].nextForm !== undefined) {
      const next = enemies[at].nextForm;
      if (!Object.hasOwn(enemies, next)) return `敵 ${at}: 次の形態 ${next} は敵の表にありません`;
      if (next === at) return `敵 ${at}: 次の形態が自分自身です`;
      if (path.includes(next)) return `敵 ${id}: 次の形態が輪になっています（${[...path, next].join(' → ')}）`;
      path.push(next);
      at = next;
    }
  }
  return null;
}
