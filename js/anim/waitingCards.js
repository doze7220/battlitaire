/**
 * 責務: 攻防の後まで待つ札（中央へ向かう・中央に並ぶ・行き先へ去る）の位置・倍率・光・揺れを、時間で動かして持つ。
 * どの札が待つか・どこへ行くか・並びの順は決めず、渡された値だけを使う。描画せず、ゲームの状態に触れない。
 */

import { ANIM_TIMING } from './animConfig.js';
import { clamp01, lerp, easeOutCubic, easeInOutQuad } from './easing.js';
import { HERO_CHANGE_ANIM } from './heroChangeConfig.js';
import { WAITING_CARD_LOOKS } from '../looks/waitingCardLooks.js';

/**
 * 補間する値の組。
 * @typedef {Object} WaitingCardPose
 * @property {number} x 左端
 * @property {number} y 上端（揺れを含まない）
 * @property {number} w 幅
 * @property {number} h 高さ
 * @property {number} scale 札の中身の倍率
 * @property {number} glow 光の濃さと揺れの割合（0〜1。列・行き先で 0、中央で 1）
 */

/**
 * 札1枚の動き。
 * @typedef {Object} WaitingEntry
 * @property {import('../rules/card.js').Card} card 札
 * @property {import('../rules/heroes.js').JokerHero|null} hero 放った時の英雄の値（姿が変わった攻防では、`changeHeroes` で変わった後の値に替わる）
 * @property {'incoming'|'rest'|'leaving'} phase 中央へ向かう途中・中央に着いた（寄る途中を含む）・行き先へ去る途中
 * @property {WaitingCardPose} from 今の動きの始めの値
 * @property {WaitingCardPose|null} to 今の動きの終わりの値（中央の置き場所が決まる前だけ null）
 * @property {number} elapsed 今の動きで経った時間（ms）
 * @property {number} duration 今の動きの時間（ms）
 * @property {boolean} [guest] 中央に出すだけの見本の札の印（`addGuest` で加えた札だけが持つ）
 */

/**
 * 中央の置き場所を、放った順の枚数分返す関数（`WaitingCardLayout.placesFor`）。
 * @typedef {(count: number) => Array<{x: number, y: number, w: number, h: number, scale: number}>} PlacesFor
 */

/**
 * 今の補間の値を返す。
 * @param {WaitingEntry} entry 札の動き
 * @returns {WaitingCardPose} 今の値
 */
function poseOf(entry) {
  const { from, to } = entry;
  const u = entry.duration <= 0 ? 1 : clamp01(entry.elapsed / entry.duration);
  const e = entry.phase === 'leaving' ? easeInOutQuad(u) : easeOutCubic(u);
  return {
    x: lerp(from.x, to.x, e),
    y: lerp(from.y, to.y, e),
    w: lerp(from.w, to.w, e),
    h: lerp(from.h, to.h, e),
    scale: lerp(from.scale, to.scale, e),
    glow: lerp(from.glow, to.glow, e),
  };
}

/**
 * 2つの値の組が同じか。
 * @param {WaitingCardPose} a 値の組
 * @param {WaitingCardPose} b 値の組
 * @returns {boolean}
 */
function samePose(a, b) {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h && a.scale === b.scale && a.glow === b.glow;
}

/**
 * 待つ札の動きの管理。盤面のシーンが1つ作り、攻防をまたいで持ち続ける。
 * 毎回の更新では `sync` → `ReleaseShow.update` → `join`（`departuresInLastUpdate` の値）→ `update` の順に呼ぶ。
 * `ids` は、ルール層の `waitingJokers` の id をその並び（放った順）のまま渡す。
 * 姿が変わる演出の口（`addGuest`・`changeHeroes`・`dropGuests`）は、攻防の演出のシーンだけが呼ぶ。見本の札は `ids` にも行き先にもないので、残っていても `sync`・`leave`・`clear` で消える。
 */
export class WaitingCards {
  /** 札を持たない状態で作る。 */
  constructor() {
    /** @type {WaitingEntry[]} 放った順（去る途中の札が先） */
    this.entries = [];
  }

  /**
   * 中央へ動き始めた札を加え、去る途中でない札を `ids` の順に並べ直して、今の位置から新しい位置へ寄せる。
   * `ids` にない札は加えない。同じ id の札がすでにあれば（去る途中を含む）、新しい札で置き換える。
   * @param {Array<{card: import('../rules/card.js').Card, rect: {x: number, y: number, w: number, h: number}, hero: import('../rules/heroes.js').JokerHero|null}>} departures 動き始めた札と列での矩形
   * @param {number[]} ids 待つ札の id（放った順）
   * @param {PlacesFor} placesFor 中央の置き場所
   * @returns {void}
   */
  join(departures, ids, placesFor) {
    const added = departures.filter((d) => ids.includes(d.card.id));
    if (added.length === 0) return;
    this.entries = this.entries.filter((entry) => added.every((d) => d.card.id !== entry.card.id));
    for (const { card, rect, hero } of added) {
      this.entries.push({
        card,
        hero,
        phase: 'incoming',
        from: { x: rect.x, y: rect.y, w: rect.w, h: rect.h, scale: 1, glow: 0 },
        to: null,
        elapsed: 0,
        duration: ANIM_TIMING.waitingCardMoveMs,
      });
    }
    this.arrange(ids, placesFor);
  }

  /**
   * `ids` にない札を外し、残りを `ids` の順に並べ直す。並びも枚数も変わらなければ何もしない。去る途中の札は対象外。
   * @param {number[]} ids 待つ札の id（放った順）
   * @param {PlacesFor} placesFor 中央の置き場所
   * @returns {void}
   */
  sync(ids, placesFor) {
    this.entries = this.entries.filter((entry) => entry.phase === 'leaving' || ids.includes(entry.card.id));
    this.arrange(ids, placesFor);
  }

  /**
   * 去る途中でない札を `ids` の順にして、置き場所が変わった札の行き先を替える（`join`・`sync` の内部の口）。
   * 向かう途中の札は向かう途中のまま、残りの時間（寄る時間より短ければ寄る時間）で新しい位置へ向かう。
   * `ids` にない見本の札（`addGuest`）は、並びの先頭（左端・手前）になる。
   * @param {number[]} ids 待つ札の id（放った順）
   * @param {PlacesFor} placesFor 中央の置き場所
   * @returns {void}
   */
  arrange(ids, placesFor) {
    const leaving = this.entries.filter((entry) => entry.phase === 'leaving');
    const staying = this.entries
      .filter((entry) => entry.phase !== 'leaving')
      .sort((a, b) => ids.indexOf(a.card.id) - ids.indexOf(b.card.id));
    this.entries = [...leaving, ...staying];
    const places = staying.length > 0 ? placesFor(staying.length) : [];
    staying.forEach((entry, i) => {
      const { x, y, w, h, scale } = places[i];
      const target = { x, y, w, h, scale, glow: 1 };
      if (entry.to === null) {
        entry.to = target;
        return;
      }
      if (samePose(entry.to, target)) return;
      entry.from = poseOf(entry);
      entry.to = target;
      entry.duration = entry.phase === 'incoming'
        ? Math.max(entry.duration - entry.elapsed, ANIM_TIMING.waitingCardShiftMs)
        : ANIM_TIMING.waitingCardShiftMs;
      entry.elapsed = 0;
    });
  }

  /**
   * 中央に出すだけの見本の札を加え、置き場所より少し小さい所（中心は同じ）から寄せる。並びの先頭になり、ほかの札は新しい位置へ寄る。
   * 寄っている間も中央に着いた札（`look` の `rest`）に入る。同じ id の札がすでにあれば置き換える。
   * @param {import('../rules/card.js').Card} card 見本の札
   * @param {import('../rules/heroes.js').JokerHero|null} hero 札に出す英雄の値
   * @param {number[]} ids 待つ札の id（放った順。見本の札は含めない）
   * @param {PlacesFor} placesFor 中央の置き場所
   * @returns {void}
   */
  addGuest(card, hero, ids, placesFor) {
    this.entries = this.entries.filter((entry) => entry.card.id !== card.id);
    /** @type {WaitingEntry} */
    const guest = {
      card,
      hero,
      phase: 'rest',
      from: { x: 0, y: 0, w: 0, h: 0, scale: 0, glow: 0 },
      to: null,
      elapsed: 0,
      duration: ANIM_TIMING.waitingCardShiftMs,
      guest: true,
    };
    this.entries.push(guest);
    this.arrange(ids, placesFor);
    const { x, y, w, h, scale } = guest.to;
    const k = HERO_CHANGE_ANIM.guestFromScale;
    guest.from = { x: x + (w * (1 - k)) / 2, y: y + (h * (1 - k)) / 2, w: w * k, h: h * k, scale: scale * k, glow: 0 };
  }

  /**
   * 指定した札の英雄の値を替える（位置と動きは変えない）。
   * @param {number[]} cardIds 替える札の id（見本の札を含む）
   * @param {import('../rules/heroes.js').JokerHero} hero 新しい英雄の値
   * @returns {void}
   */
  changeHeroes(cardIds, hero) {
    for (const entry of this.entries) {
      if (cardIds.includes(entry.card.id)) entry.hero = hero;
    }
  }

  /**
   * 見本の札を全部すぐ消し、残りを `ids` の順の置き場所へ寄せる。
   * @param {number[]} ids 待つ札の id（放った順）
   * @param {PlacesFor} placesFor 中央の置き場所
   * @returns {void}
   */
  dropGuests(ids, placesFor) {
    this.entries = this.entries.filter((entry) => entry.guest !== true);
    this.arrange(ids, placesFor);
  }

  /**
   * 全部の札を同時に、今の位置から行き先の矩形へ動かす（倍率は 1、光と揺れは 0 へ）。留まる札はなくなる。
   * `moves` にない札はすぐ外す。
   * @param {Array<{card: import('../rules/card.js').Card, rect: {x: number, y: number, w: number, h: number}}>} moves 札と行き先の矩形
   * @returns {void}
   */
  leave(moves) {
    this.entries = this.entries.filter((entry) => {
      if (entry.phase === 'leaving') return true;
      const move = moves.find((m) => m.card.id === entry.card.id);
      if (move === undefined) return false;
      const { x, y, w, h } = move.rect;
      entry.from = poseOf(entry);
      entry.to = { x, y, w, h, scale: 1, glow: 0 };
      entry.phase = 'leaving';
      entry.elapsed = 0;
      entry.duration = ANIM_TIMING.waitingCardLeaveMs;
      return true;
    });
  }

  /**
   * 全部の札をすぐ消す。
   * @returns {void}
   */
  clear() {
    this.entries = [];
  }

  /**
   * 時計を進める。中央に着いた札は留まる札になり、行き先に着いた札は外れる。
   * @param {number} ms 進める時間（ms。エンジンの `dt`）
   * @returns {void}
   */
  update(ms) {
    for (const entry of this.entries) {
      entry.elapsed = Math.min(entry.elapsed + ms, entry.duration);
      if (entry.phase === 'incoming' && entry.elapsed >= entry.duration) entry.phase = 'rest';
    }
    this.entries = this.entries.filter((entry) => entry.phase !== 'leaving' || entry.elapsed < entry.duration);
  }

  /**
   * 動いている札（向かう途中・寄る途中・去る途中）があるか。留まって揺れているだけの札は数えない。
   * @returns {boolean}
   */
  isBusy() {
    return this.entries.some((entry) => entry.elapsed < entry.duration);
  }

  /**
   * 描画用の見た目の値を作る。状態は変えない。同じ札が `rest` と `moving` の両方に入ることはない。
   * @param {number} gameTime ゲーム内の累積時間（ms。揺れに使う。エンジンが draw に渡す `time.gameTime`）
   * @returns {{rest: import('../view/waitingCardView.js').WaitingCardLook[], moving: import('../view/waitingCardView.js').WaitingCardLook[], pendingIds: number[]}}
   * `rest` は中央に着いた札（寄る途中を含む）、`moving` は中央へ向かう途中と行き先へ去る途中の札（どちらも放った順）。`pendingIds` は去る途中でまだ着いていない札の id
   */
  look(gameTime) {
    const sway = WAITING_CARD_LOOKS.swayPx * Math.sin((Math.PI * 2 * gameTime) / ANIM_TIMING.waitingCardSwayMs);
    const rest = [];
    const moving = [];
    const pendingIds = [];
    for (const entry of this.entries) {
      const { x, y, w, h, scale, glow } = poseOf(entry);
      const look = { card: entry.card, hero: entry.hero, x, y: y + sway * glow, w, h, scale, glow };
      (entry.phase === 'rest' ? rest : moving).push(look);
      if (entry.phase === 'leaving') pendingIds.push(entry.card.id);
    }
    return { rest, moving, pendingIds };
  }
}
