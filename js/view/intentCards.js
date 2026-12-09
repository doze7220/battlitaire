/**
 * 責務: 予告・敵の見え方の札の定義（`EnemyLook.intent`）・兵器の値・数え下ろし・石像の消える数・首ごとの噛む先（`bites`）から、並べる札の列（札ごとの色・中身の並び・札の下の文字）を組み立てる。
 * 描かず文字の幅も測らない。状態は変えず、ルール層・anim は import しない。
 */
/**
 * 足すときに書き足す所（予告の札の部分）:
 * - 部分の名前を足すときは、`js/view/intentCards.js` の `PART_BUILDERS` に1行と、`js/looks/enemyLooks.js` の `IntentPartName` に1つ。
 * - `omen` に出す文字の中の種類を足すときは、`js/view/battleText.js` の `OMEN_LABELS` に1行。`regen` の札の下の文字は `battleText.js` の `regenCountText`、群れの文字は `regenLabelText`。
 * - `bites` の噛む先の絵を足すときは、`js/view/suitStyle.js` の `BITE_TARGET_SPRITES` に1行。
 */

import { intentAmountText, intentBadgeLabel, intentOmenLabel, regenLabelText, regenCountText, vanishCountText, intentDefenseText, intentStockGainText, intentMinionText, intentMinionJoinText, markLabelText, countdownText, siegePowerText, siegeFuseText } from './battleText.js';
import { intentParts } from './intentParts.js';
import { SIDES } from './spriteView.js';
import { gaugeSprite, biteTargetSprite } from './suitStyle.js';
import { markLookOf } from './markLooks.js';
import { isSiegeBodyShown } from './siegeView.js';
import { ENEMY_LOOKS } from '../looks/enemyLooks.js';
import { INTENT_LOOKS } from '../looks/intentLooks.js';

/**
 * 札の中身の1つ。絵か文字。
 * 絵の draw は 'intent'（予告の絵。id は INTENT_IDS の値の文字）・'sprite'（スプライト。id は SPRITE_IDS の値の文字）・'mark'（列の印の絵。id は印の種類）。
 * id が null なら「？」を出す。side は絵の陣営（`SIDES` の値）。ユニットの絵（子・兵器・城）は敵の側なら左右反転して描かれる（子・兵器は `SIDES.enemy`、ほかは `SIDES.own`）。ユニットの絵でない物では使わない。
 * 文字の style は 'amount'（量の数字）・'name'（印の名前）・'label'（量の代わりの文字）・'gain'（溜めの「+量」）。
 * @typedef {{ type: 'icon', draw: 'intent'|'sprite'|'mark', id: string|null, side: string } | { type: 'text', text: string, style: 'amount'|'name'|'label'|'gain' }} IntentPiece
 */

/**
 * 札の下の文字。align が 'center' は札の中央、'right' は札の右端に右詰め。now が真なら赤い札の数字の色で出す。
 * @typedef {{ text: string, align: 'center'|'right', now: boolean }} IntentNote
 */

/**
 * 並べる札1枚。
 * @typedef {Object} IntentCard
 * @property {import('../looks/intentLooks.js').IntentTone} tone 札の色
 * @property {IntentPiece[][]} groups 中身の並び。群れ（側）どうしの間は sideGap、群れの中の物どうしの間は gap
 * @property {IntentNote[]} notes 札の下の文字（数え下ろし・「発動まで」・「全回復まで」）
 */

/**
 * 部分の組み立ての結果。tone は札の色、group は中身の群れ、moreGroups は group の次に続ける群れ（1部分が複数の群れを作るときだけ。省くと続けない）、note は札の下の文字（なければ null）、join は前に出た部分の群れに続けるか。
 * @typedef {{ tone: import('../looks/intentLooks.js').IntentTone, group: IntentPiece[], moreGroups?: IntentPiece[][], note: IntentNote|null, join: boolean }} IntentPartResult
 */

/**
 * 部分の組み立ての材料。
 * @typedef {Object} IntentBuildContext
 * @property {import('../rules/combatants.js').EnemyIntent} action 予告
 * @property {ReturnType<typeof intentParts>} parts 出す側の判定
 * @property {import('../looks/enemyLooks.js').EnemyLook} look 敵の見え方
 * @property {Readonly<{ icon: string, emphasis: boolean }>|null} actionLook 行動の種類の見た目（表にないときは null）
 * @property {import('./siegeView.js').SiegeDrawValues|null} siege 攻城兵器の値
 * @property {Readonly<Record<string, number>>|null} vanish 石像がある間の、ゲージごとの残りの消える数（なければ null）
 * @property {ReadonlyArray<{ head: number, target: string, amount: number }>|null} bites 首ごとの噛む先と量（`game.biteTargets()` の値。なければ null）
 */

/**
 * 絵の物を作る。
 * @param {'intent'|'sprite'|'mark'} draw 絵の描き方
 * @param {string|null} id 絵の識別子（null は「？」）
 * @param {string} [side=SIDES.own] 絵の陣営（`SIDES` の値。ユニットの絵を敵の側で反転して描くための印）
 * @returns {IntentPiece} 絵
 */
function icon(draw, id, side = SIDES.own) {
  return { type: 'icon', draw, id, side };
}

/**
 * 文字の物を作る。
 * @param {string} str 出す文字
 * @param {'amount'|'name'|'label'|'gain'} style 文字の見た目
 * @returns {IntentPiece} 文字
 */
function text(str, style) {
  return { type: 'text', text: str, style };
}

/**
 * 部分の名前 → 組み立てる関数の表。出ないときは null を返す。
 * 足す手順はこのファイルの先頭に書く。
 * @type {Readonly<Record<string, function(IntentBuildContext): IntentPartResult|null>>}
 */
const PART_BUILDERS = Object.freeze({
  /** 攻撃の側。絵と量、量のない行動は量の代わりの文字。行動の種類が赤い札の種類なら赤い札。 */
  attack: ({ action, parts, actionLook }) => {
    if (!parts.attack) return null;
    const group = [icon('intent', actionLook !== null ? actionLook.icon : null)];
    const amount = intentAmountText(action);
    if (amount !== null) {
      group.push(text(amount, 'amount'));
    } else {
      const label = intentBadgeLabel(action);
      if (label !== null) group.push(text(label, 'label'));
    }
    const emphasized = actionLook !== null && actionLook.emphasis;
    return { tone: emphasized ? INTENT_LOOKS.tones.emphasis : INTENT_LOOKS.tones.plain, group, note: null, join: false };
  },
  /** 防御の側。防御の絵と量、溜めの「+量」。 */
  defense: ({ action, parts }) => {
    if (!parts.defense) return null;
    const group = [icon('intent', INTENT_LOOKS.defenseIcon), text(intentDefenseText(action), 'amount')];
    if (parts.gain) group.push(text(intentStockGainText(action), 'gain'));
    return { tone: INTENT_LOOKS.tones.plain, group, note: null, join: false };
  },
  /**
   * 首ごとの噛む先の絵と量。首ごとに [噛む先の絵, 量] の群れを作り、最初の群れの頭に行動の絵を置く（2本目からは moreGroups）。
   * 噛む先と量は渡された bites を読む（なければ予告の bites の量と「？」の絵）。札の色は行動の種類の赤い札か。合計は出さない。
   */
  bites: ({ action, parts, actionLook, bites }) => {
    if (!parts.bites) return null;
    const groups = action.bites.map((head, k) => {
      const given = bites !== null && bites[k] !== undefined ? bites[k] : null;
      return [
        icon('sprite', given !== null ? biteTargetSprite(given.target) : null),
        text(String(given !== null ? given.amount : head.amount), 'amount'),
      ];
    });
    groups[0].unshift(icon('intent', actionLook !== null ? actionLook.icon : null));
    const emphasized = actionLook !== null && actionLook.emphasis;
    return { tone: emphasized ? INTENT_LOOKS.tones.emphasis : INTENT_LOOKS.tones.plain, group: groups[0], moreGroups: groups.slice(1), note: null, join: false };
  },
  /** 全回復の準備。「全回復の準備」の文字の群れと、札の下の中央に「全回復まで あとN」。 */
  regen: ({ action, parts }) => {
    if (!parts.regen) return null;
    return { tone: INTENT_LOOKS.tones.plain, group: [text(regenLabelText(), 'label')], note: { text: regenCountText(action.regenIn), align: 'center', now: false }, join: false };
  },
  /** 当たる順。予告の strikeOrder のゲージごとの小さな絵（並びの順。表にないゲージは「？」）。札の色は先頭の部分が決める。 */
  strikeOrder: ({ action, parts }) => {
    if (!parts.strikeOrder) return null;
    return { tone: INTENT_LOOKS.tones.plain, group: action.strikeOrder.map((gauge) => icon('sprite', gaugeSprite(gauge))), note: null, join: false };
  },
  /** 子の数。敵の見え方の子の絵（なければ「？」）と数。前に出た部分があれば「+」でつなぐ。 */
  minions: ({ action, parts, look }) => {
    if (!parts.minions) return null;
    const group = [icon('sprite', look.minion !== null ? look.minion.skin.body : null, SIDES.enemy), text(intentMinionText(action), 'amount')];
    return { tone: INTENT_LOOKS.tones.plain, group, note: null, join: true };
  },
  /** 列の印。印の種類の色の札（表にない印はふつうの札）、印の絵と名前。 */
  mark: ({ action, parts }) => {
    if (!parts.mark) return null;
    const kind = action.mark.kind;
    const markLook = markLookOf(kind);
    const base = INTENT_LOOKS.tones.plain;
    const tone = markLook !== null
      ? { fill: markLook.badgeFill, stroke: markLook.badgeStroke, strokeWidth: base.strokeWidth, textColor: base.textColor }
      : base;
    return { tone, group: [icon('mark', kind), text(markLabelText(kind), 'name')], note: null, join: false };
  },
  /** 攻撃の札に添える中の種類の文字（「目が光る」。`battleText.js` の `OMEN_LABELS` の表で引く）。表にない中の種類では出ない。前に出た部分の次の群れになる。 */
  omen: ({ action }) => {
    const label = intentOmenLabel(action);
    if (label === null) return null;
    return { tone: INTENT_LOOKS.tones.plain, group: [text(label, 'label')], note: null, join: false };
  },
  /** 石像がある間の消える数。ゲージごとのスートの絵と「−N」を、1種類1群れにして並べる（`vanish` の並びの順。0 の種類は出さず、全部 0 なら出ない）。灰色の札で、札の下の文字は持たない。 */
  vanish: ({ vanish }) => {
    if (vanish === null) return null;
    const groups = [];
    for (const gauge of Object.keys(vanish)) {
      if (vanish[gauge] > 0) groups.push([icon('sprite', gaugeSprite(gauge)), text(vanishCountText(vanish[gauge]), 'amount')]);
    }
    if (groups.length === 0) return null;
    return { tone: INTENT_LOOKS.tones.stone, group: groups[0], moreGroups: groups.slice(1), note: null, join: false };
  },
  /** 攻城兵器。兵器の絵（敵の見え方の兵器の絵。なければ「？」）と威力。撃つターンは赤い札。札の下の右端に「発動まで」の文字。 */
  siege: ({ look, siege }) => {
    // 兵器が落ちて現れるまで、札も「発動まで」の文字も出さない。
    if (siege === null || !isSiegeBodyShown(siege)) return null;
    const fires = siege.turnsLeft === 0;
    return {
      tone: fires ? INTENT_LOOKS.tones.emphasis : INTENT_LOOKS.tones.plain,
      group: [icon('sprite', look.siege !== null ? look.siege.sprite : null, SIDES.enemy), text(siegePowerText(siege.power), 'amount')],
      note: { text: siegeFuseText(siege.turnsLeft), align: 'right', now: fires },
      join: false,
    };
  },
});

/**
 * 予告と敵の札の定義から、左から並べる札の列を組み立てる。引数は書き換えず、毎回新しい配列を返す。描かず、文字の幅も測らない。
 * 定義（EnemyLook.intent.cards）の読み方:
 * - 部分を出すかどうかは intentParts の判定（attack・bites・defense・regen・minions・mark・strikeOrder・omen・vanish）と兵器の値があって体が見えるか（siege。isSiegeBodyShown）。出ない部分は札から抜け、部分が1つも出ない札は並べない。
 * - 同じ札で、前に出た部分に続く minions は「+」（intentMinionJoinText）でつなぐ（前の部分の群れに「+」・子の絵・子の数を続ける。子を持つ敵の札の並び）。
 *   札の先頭に出る minions は子の絵・子の数だけ。ほかの部分は新しい群れ（側）になる。
 * - 札の色は、札の先頭に出る部分が決める（attack・bites は行動の種類の赤い札か、mark は印の種類の色（markLooks.js の markLookOf）、siege は撃つターンなら赤い札、ほかはふつうの札）。
 *   amount・name の文字の色は札の色に従う。
 * - 数え下ろし（countdown が null でない）は、先頭の札の下の中央（先頭の札の notes の最後）。
 * - omen は、行動の中の種類が OMEN_LABELS（battleText.js）にあるときだけ、前の部分の次の群れとして文字（「目が光る」）を出す。
 * - bites は、予告の bites がある行動で首ごとの [噛む先の絵, 量] の群れを並べる（噛む先は引数 bites の `game.biteTargets()` の値。なければ「？」の絵）。regen は、予告の regenIn がある行動で「全回復の準備」の文字と札の下の中央の「全回復まで あとN」を出す。
 * - vanish は、石像の消える数（vanish）が 1 以上の種類ごとに、スートの絵と「−N」の群れを並べた灰色の札を作る（全部 0 なら札を作らない）。
 * 敵の種類の識別子や子を持つ敵かでは分岐せず、敵ごとの違いは敵の見え方から、行動の種類ごとの違いは INTENT_LOOKS.actions から引く。
 * ENEMY_LOOKS にない敵の種類と、未知の部分の名前は Error。
 * @param {string} typeId 敵の種類の識別子
 * @param {import('../rules/combatants.js').EnemyIntent} action 敵の予告
 * @param {number|null} countdown 攻撃までの残りフェーズ数（null なら数え下ろしを出さない）
 * @param {import('./siegeView.js').SiegeDrawValues|null} siege 攻城兵器の値（なければ null。体が見えないうちは札を出さない）
 * @param {Readonly<Record<string, number>>|null} [vanish=null] 石像がある間の、ゲージごとの残りの消える数（なければ null）
 * @param {ReadonlyArray<{ head: number, target: string, amount: number }>|null} [bites=null] 首ごとの噛む先と量（`game.biteTargets()` の値。なければ null）
 * @returns {IntentCard[]} 左から並べる札
 */
export function intentCardsOf(typeId, action, countdown, siege, vanish = null, bites = null) {
  if (!Object.prototype.hasOwnProperty.call(ENEMY_LOOKS, typeId)) {
    throw new Error(`intentCards: 見え方のない敵の種類 ${typeId}`);
  }
  const look = ENEMY_LOOKS[typeId];
  const iconKey = typeof action.variant === 'string' ? action.variant : action.kind;
  const actionLook = Object.prototype.hasOwnProperty.call(INTENT_LOOKS.actions, iconKey) ? INTENT_LOOKS.actions[iconKey] : null;
  const source = { action, parts: intentParts(action), look, actionLook, siege, vanish, bites };
  /** @type {IntentCard[]} */
  const cards = [];
  for (const names of look.intent.cards) {
    /** @type {IntentCard|null} */
    let card = null;
    for (const name of names) {
      if (!Object.prototype.hasOwnProperty.call(PART_BUILDERS, name)) {
        throw new Error(`intentCards: 未知の予告の札の部分 ${name}`);
      }
      const built = PART_BUILDERS[name](source);
      if (built === null) continue;
      if (card === null) {
        card = { tone: built.tone, groups: [built.group], notes: [] };
      } else if (built.join && card.groups.length > 0) {
        const last = card.groups[card.groups.length - 1];
        last.push(text(intentMinionJoinText(), 'amount'), ...built.group);
      } else {
        card.groups.push(built.group);
      }
      if (built.moreGroups !== undefined) card.groups.push(...built.moreGroups);
      if (built.note !== null) card.notes.push(built.note);
    }
    if (card !== null) cards.push(card);
  }
  if (countdown !== null && cards.length > 0) {
    cards[0].notes.push({ text: countdownText(countdown), align: 'center', now: false });
  }
  return cards;
}
