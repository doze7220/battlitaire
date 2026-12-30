/**
 * 責務: 魅了（小）の演出の部品（奪われる兵を名簿から選んで消す・光の弾と「魅了！」の時計の記録・時計からの見た目）。
 * 奪う兵・量は出来事 `beguile` の値（段の `troops`）をそのまま読み、決め直さない。位置は作らない（描画が求める）。描画も状態の変更もしない。
 */

import { BATTLE_ANIM } from './battleAnimConfig.js';
import { easeOutBack, easeOutCubic, lerp } from './easing.js';
import { setTroopEnd } from './troopMotion.js';
import { staggerDelay } from './troopRoster.js';

/**
 * 奪われる兵が変わる光の弾1個の記録（時間割の組み立てで作る）。
 * @typedef {Object} BeguileOrb
 * @property {string} gauge 奪われた兵のゲージ
 * @property {number} index 待つ側（`absorbed` が偽）のゲージの中の何番目か（0 から）。吸い込む側は 0
 * @property {string|null} suit 弾の色になるスート
 * @property {boolean} absorbed 敵へ吸い込まれる弾か（出来事の `use` が null でない）。偽なら敵の後ろで待つ
 * @property {number} fromX 飛び立つ位置の x（兵の家の x）
 * @property {number} fromY 飛び立つ位置の y（兵の家の足元から体の半分上）
 * @property {number} launch 飛び立つ時刻（ms。兵がこの時刻に消える）
 * @property {number} land 着く時刻（ms）
 */

/**
 * 魅了（小）の演出の記録。
 * @typedef {Object} BeguileTrack
 * @property {number} callStart 「魅了！」の文字が出る時刻（ms。段の始め）
 * @property {BeguileOrb[]} orbs 弾（奪われる順）
 * @property {Object<string, {count: number, suit: (string|null)}>|null} idle 待つ側のゲージごとの奪った人数とスート（待つ弾がなければ null）
 * @property {number|null} landAt 吸い込まれる弾が最後に着く時刻（ms。吸い込む弾がなければ null）
 * @property {{ amount: number, defense: number }} after 足した後の予告の量（段の `after` の写し）
 * @property {number} end 段の終わりの時刻（ms）
 */

/**
 * 時計での弾1個の見た目（位置は持たない。位置は view が求める）。
 * @typedef {Object} BeguileOrbLook
 * @property {string} gauge 奪われた兵のゲージ
 * @property {number} index 待つ側のゲージの中の何番目か
 * @property {string|null} suit 弾の色になるスート
 * @property {boolean} absorbed 敵へ吸い込まれる弾か
 * @property {number} fromX 飛び立つ位置の x
 * @property {number} fromY 飛び立つ位置の y
 * @property {number} progress 出発から行き先への進み具合（0〜1。直線の補間に使う）
 * @property {number} alpha 濃さ（0〜1）
 */

/**
 * 時計での魅了（小）の見た目。
 * @typedef {Object} BeguileLook
 * @property {{ scale: number, alpha: number }|null} call 「魅了！」の文字の倍率と濃さ（出ていないときは null）
 * @property {BeguileOrbLook[]} orbs 見える弾
 * @property {Object<string, {count: number, suit: (string|null)}>|null} idle 待つ側のゲージごとの奪った人数とスート（`BeguileTrack.idle` の写し）
 */

/**
 * 段の `troops` の1ゲージ分に合う兵を、名簿の生きた兵から選ぶ（照合だけ。選び方は決め直さない）。
 * ふつうの兵（精鋭でない、またはポイント 1。`petrifyTroops` と同じ見分け方）を前から `plain` 体、
 * 精鋭は `elites` の各ポイントと同じポイントの精鋭を番号の小さい方から1体ずつ選ぶ（同じポイントなら ほかの兵 → 先頭で受け止める勇者の兵（`bulwark`）→ 敵の守りを抜ける兵（`pierce`）の順。ルール層の `beguiledBulwarkOf`・`beguiledPierceOf` の数え方と同じ）。
 * 城の弓兵の兵（`archer`）は生きた兵に数えない（弓兵は魅了（小）で奪われない）。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿
 * @param {string} gauge ゲージ
 * @param {import('../rules/enemyBeguile.js').BeguileTroop} troop 奪われる兵（段の値）
 * @returns {import('./troopMotion.js').TroopUnit[]} 選んだ兵（ふつうの兵 → 精鋭の順）
 * @throws {Error} 兵が足りない・ポイントが合わないとき
 */
function chooseBeguiled(roster, gauge, troop) {
  const living = (roster.ranked[gauge] ?? []).filter((unit) => unit.end === null && !unit.archer);
  const isElite = (unit) => unit.elite && unit.points >= 2;
  const plain = living.filter((unit) => !isElite(unit));
  if (plain.length < troop.plain) {
    throw new Error(`buildBeguileTrack: ふつうの兵が足りません ${gauge}（必要 ${troop.plain}、いる ${plain.length}）`);
  }
  const chosen = plain.slice(0, troop.plain);
  const rankOf = (unit) => (unit.pierce ? 2 : unit.bulwark ? 1 : 0);
  const elites = living.filter(isElite).sort((a, b) => rankOf(a) - rankOf(b) || a.index - b.index);
  for (const points of troop.elites) {
    const at = elites.findIndex((unit) => unit.points === points);
    if (at < 0) throw new Error(`buildBeguileTrack: ポイント ${points} の精鋭がいません ${gauge}`);
    chosen.push(elites[at]);
    elites.splice(at, 1);
  }
  return chosen;
}

/**
 * 魅了（小）の段（`beguile`）の記録を作る。段の始め `t` から、段の `troops` の順（ゲージごと）に奪われる兵を名簿から選び、
 * 全体の k 番目（n 体）の飛び立ち `t + beguileLaunchMs + staggerDelay(k, n, beguileStaggerMs, beguileStaggerMaxMs)` にその場で消し
 * （人数の表示は終わり方のポイントで減る）、`beguileFlyMs` 後に着く弾の記録にする。
 * 敵へ吸い込む弾かは出来事の `use` だけで決める（ゲージの識別子は見ない）。待つ側の弾は、ゲージの中の番号 `index` を持つ。
 * 段の終わり `end` は `max(t + beguileCallMs, 最後の着く時刻 + beguileAfterMs)`。奪う兵・量は段の値を読むだけ。
 * @param {import('./troopRoster.js').TroopRoster} roster 名簿（選んだ兵に終わり方を付ける）
 * @param {{ troops: Object<string, import('../rules/enemyBeguile.js').BeguileTroop>, added: { amount: number, defense: number }, after: { amount: number, defense: number } }} step 段 `beguile`
 * @param {number} t 段の始めの時刻（ms）
 * @returns {BeguileTrack} 記録
 * @throws {Error} 名簿の兵が段の値と合わないとき
 */
export function buildBeguileTrack(roster, step, t) {
  const { beguileLaunchMs, beguileStaggerMs, beguileStaggerMaxMs, beguileFlyMs, beguileCallMs, beguileAfterMs } = BATTLE_ANIM;
  const picks = [];
  for (const gauge of Object.keys(step.troops)) {
    const troop = step.troops[gauge];
    for (const unit of chooseBeguiled(roster, gauge, troop)) picks.push({ gauge, troop, unit });
  }
  const orbs = [];
  const idle = {};
  const waiting = {};
  let landAt = null;
  let last = t;
  picks.forEach((pick, k) => {
    const { gauge, troop, unit } = pick;
    const launch = t + beguileLaunchMs + staggerDelay(k, picks.length, beguileStaggerMs, beguileStaggerMaxMs);
    const land = launch + beguileFlyMs;
    const absorbed = troop.use !== null;
    setTroopEnd(unit, 'vanish', launch, roster.layout.fallOutY);
    let index = 0;
    if (absorbed) {
      landAt = landAt === null ? land : Math.max(landAt, land);
    } else {
      index = waiting[gauge] ?? 0;
      waiting[gauge] = index + 1;
      idle[gauge] = { count: index + 1, suit: troop.suit };
    }
    orbs.push({ gauge, index, suit: troop.suit, absorbed, fromX: unit.homeX, fromY: unit.homeY - unit.size / 2, launch, land });
    last = Math.max(last, land);
  });
  return {
    callStart: t,
    orbs,
    idle: Object.keys(idle).length > 0 ? idle : null,
    landAt,
    after: { amount: step.after.amount, defense: step.after.defense },
    end: Math.max(t + beguileCallMs, last + beguileAfterMs),
  };
}

/**
 * 時計の値での魅了（小）の見た目を求める（位置は作らない。位置は view が求める＝`charmScatter.js` と同じ分け方）。
 * 「魅了！」: `callStart` からの経過で、倍率は `beguileCallPopScale` から 1 へ `easeOutBack`（`beguileCallPopMs`）、濃さは終わりの `beguileCallFadeMs` で 1 → 0。
 * `beguileCallMs` を過ぎれば（`callStart` より前も）null。弾: `launch` 前は出さない。飛ぶ間は `progress = easeOutCubic((clock − launch) / beguileFlyMs)`・濃さ 1。
 * 着いた後、吸い込む弾は `beguileAbsorbMs` で濃さ 1 → 0 にして消し、待つ弾は `progress = 1`・濃さ 1 で `scatterStart` の手前まで出す（散る段の開始から先は出さない）。
 * @param {BeguileTrack} track 記録
 * @param {number} clock 時計の値（ms）
 * @param {number} scatterStart 散る段の開始時刻（ms。散る段がなければ Infinity）
 * @returns {BeguileLook} 見た目
 */
export function sampleBeguile(track, clock, scatterStart) {
  const { beguileCallMs, beguileCallPopMs, beguileCallFadeMs, beguileCallPopScale, beguileFlyMs, beguileAbsorbMs } = BATTLE_ANIM;
  let call = null;
  const elapsed = clock - track.callStart;
  if (elapsed >= 0 && elapsed < beguileCallMs) {
    const pop = Math.min(1, elapsed / beguileCallPopMs);
    const fadeFrom = beguileCallMs - beguileCallFadeMs;
    call = {
      scale: lerp(beguileCallPopScale, 1, easeOutBack(pop)),
      alpha: elapsed > fadeFrom ? Math.max(0, (beguileCallMs - elapsed) / beguileCallFadeMs) : 1,
    };
  }
  const orbs = [];
  for (const orb of track.orbs) {
    if (clock < orb.launch) continue;
    let progress = 1;
    let alpha = 1;
    if (clock < orb.land) {
      progress = easeOutCubic((clock - orb.launch) / beguileFlyMs);
    } else if (orb.absorbed) {
      alpha = 1 - (clock - orb.land) / beguileAbsorbMs;
      if (alpha <= 0) continue;
    } else if (clock >= scatterStart) {
      continue;
    }
    orbs.push({
      gauge: orb.gauge,
      index: orb.index,
      suit: orb.suit,
      absorbed: orb.absorbed,
      fromX: orb.fromX,
      fromY: orb.fromY,
      progress,
      alpha,
    });
  }
  return { call, orbs, idle: track.idle };
}
