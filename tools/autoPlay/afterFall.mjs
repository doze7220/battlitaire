/** 責務: 城が落ちた敵を倒した扱いにすること。道具が本物の `Game` を直接書き換えるのはこのファイルの関数だけ（写しを作るのは `playView.mjs`）。 */

/**
 * 城が落ちた攻防の直後のゲームを、「敵を倒した」攻防の後の形に直す。敵の HP を 0 にし、城の HP を最大まで戻し
 * （その戦闘で減った最大 HP も戻す）、段階を `'result'`、決着を `null` にする。ほかは触れない（点・倒した数は足さない）。
 * この後は公開の操作で進める。変身する敵は、HP 0 から `Game` が次の姿を決める（`canStartNextPhase` が真になる）。
 * 最後のステージで呼んだ後は、先へ進めないこと（呼ぶ側がそこで通しを終える。クリアにしない）。
 * @param {import('../../js/rules/Game.js').Game} game 決着が `'lose'` のゲーム（書き換える）
 * @returns {void}
 * @throws {Error} 決着が `'lose'` でないとき
 */
export function passFallenBattle(game) {
  if (game.stage !== 'over' || game.outcome !== 'lose') throw new Error('passFallenBattle: 城が落ちたゲームではありません');
  game.enemy.hp = 0;
  game.castle.hp = game.castle.maxHp;
  game.castle.lostMaxHp = 0;
  game.stage = 'result';
  game.outcome = null;
}
