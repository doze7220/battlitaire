/**
 * 責務: 攻防の穴掘り（穴掘りの城への直接攻撃）について、出来事の並びの頭から演出の段を作ることを持つ。
 * 描画も状態の変更（ゲームの状態）も行わず、ルールの判定や計算もしない（段は出来事の量の写し）。
 */

/**
 * 並びの頭の穴掘りの出来事かを返す（`burrow: true` の `guarded`・`barrier` と `burrowRaid`）。
 * @param {{type: string, burrow?: boolean}|undefined} event 出来事
 * @returns {boolean} 穴掘りの直接攻撃の出来事なら true
 */
function isBurrowHead(event) {
  if (event === undefined) return false;
  if (event.type === 'burrowRaid') return true;
  return (event.type === 'guarded' || event.type === 'barrier') && event.burrow === true;
}

/**
 * 穴掘りの出来事の並びの頭から、城への直接攻撃の段（`burrowRaid`）と、続く倒れない段（`endure`）を作る。
 * 出来事は `computeBattle` が並びの一番先頭に置く順（守りがあるとき `guarded`（`burrow: true`）→ `burrowRaid`、ないとき `barrier`（`burrow: true`。あれば）→ `burrowRaid` → `endure`／`lose`）で読む。
 * 段 `burrowRaid` は `{ type: 'burrowRaid', amount, count, guarded?, barrier? }` で、すべて出来事の量の写しで数え直さない:
 * 守りで防いだとき（`guarded`）は `amount` に防いだ量（出来事 `guarded` の量。城の HP は減らない）と `guarded: true`、
 * 守りがないときは `amount` に城の被害（出来事 `burrowRaid` の量。結界で全部受け止めれば 0）で、結界が受け止めた分（出来事 `barrier` の量）があれば `barrier` に写す。
 * `count` は直接攻撃した穴掘りの数（出来事 `burrowRaid` の `count`）。直接攻撃の段は量が 0 でも作る（穴掘りが城へ進む動きがあるため）。
 * 直後の `endure`（城が倒れずに残った）は量 1 以上なら段 `endure`（残る HP の写し）にし、`lose` まで読んだら `lost` を真にする（`lose` は読み終えて `rest` には残さない）。
 * 穴掘りの出来事が頭になければ、何も読まず `{ steps: [], rest: events, lost: false }` を返す。
 * @param {Array<{type: string, amount: number, burrow?: boolean, count?: number}>} events 攻防の出来事の並び全体
 * @returns {{steps: Array<{type: string, amount: number, count?: number, guarded?: boolean, barrier?: number}>, rest: Array<{type: string, amount: number}>, lost: boolean}} 作った段の並び・読み残した出来事の並び・`lose` まで読んだか
 */
export function burrowRaidStepsOf(events) {
  if (!isBurrowHead(events[0])) return { steps: [], rest: events, lost: false };
  let index = 0;
  /** @type {{type: string, amount: number}|null} */
  let guardedEvent = null;
  /** @type {{type: string, amount: number}|null} */
  let barrierEvent = null;
  while (index < events.length && isBurrowHead(events[index]) && events[index].type !== 'burrowRaid') {
    if (events[index].type === 'guarded') guardedEvent = events[index];
    else barrierEvent = events[index];
    index += 1;
  }
  const raid = events[index];
  if (raid === undefined || raid.type !== 'burrowRaid') {
    throw new Error('burrowRaidStepsOf: 穴掘りの守り・結界の出来事の後に burrowRaid がありません');
  }
  index += 1;
  /** @type {Array<{type: string, amount: number, count?: number, guarded?: boolean, barrier?: number}>} */
  const steps = [];
  if (guardedEvent !== null) {
    steps.push({ type: 'burrowRaid', amount: guardedEvent.amount, count: raid.count, guarded: true });
  } else if (barrierEvent !== null) {
    steps.push({ type: 'burrowRaid', amount: raid.amount, count: raid.count, barrier: barrierEvent.amount });
  } else {
    steps.push({ type: 'burrowRaid', amount: raid.amount, count: raid.count });
  }
  let lost = false;
  if (events[index]?.type === 'endure') {
    if (events[index].amount > 0) steps.push({ type: 'endure', amount: events[index].amount });
    index += 1;
  } else if (events[index]?.type === 'lose') {
    lost = true;
    index += 1;
  }
  return { steps, rest: events.slice(index), lost };
}
