/**
 * 責務: 予告・敵の見え方の札の定義（`EnemyLook.intent`）・兵器の値・数え下ろし・石像の消える数・次のターンの行動回数から引かれる数・首ごとの噛む先（`bites`）・穴掘りの値・「罠が効かない」印の答え（`trapPass`）・デス詠唱の中断までの残り（`chantLeft`）・復讐の剣の演出の量（`revengeStock`）・メテオの演出の量（`meteorPower`）から、1段目（メイン予告）の札の列と、サブ行動予告エリアに並べる物の列を組み立てる。
 * 描かず文字の幅も測らない。状態は変えず、ルール層・anim は import しない。
 */
/**
 * 足すときに書き足す所（予告の札の部分）:
 * - 部分の名前を足すときは、`js/view/intentCards.js` の `PART_BUILDERS` に1行と、`js/looks/enemyLooks.js` の `IntentPartName` に1つ。
 * - `omen` に出す文字の中の種類を足すときは、`js/view/battleText.js` の `OMEN_LABELS` に1行（敵の種類ごとに違う文字は `ENEMY_VARIANT_TEXTS` の `omen`）。`regen` のサブ行動予告エリアの文字は `battleText.js` の `regenCountText`、群れの文字は `regenLabelText`。復讐の剣（`revenge`）の文字は `battleText.js` の `revengeNameText`・`revengeAmountText`・`revengeTurnsText`。メテオ（`meteor`）の文字は `meteorNameText`・`meteorChargeLeadText`・`meteorAmountText`（残りのターンは `revengeTurnsText`）。
 * - `bites` の噛む先の絵を足すときは、`js/view/suitStyle.js` の `BITE_TARGET_SPRITES` に1行。
 * - 攻撃の量・数を出す部分を足すときは、量の文字の直後に、`trapPass` の当たる項目（`strike`・`coming`・`siege`・`raid`）が真なら `trapPassIcon()` を足す（どれを真にするかは `js/rules/trapGuard.js` が決める）。
 */

import { intentRallyText, intentAmountText, intentBadgeLabel, intentOmenLabel, regenLabelText, regenCountText, vanishCountText, theftNoteText, intentDefenseText, intentStockGainText, intentMinionText, intentMinionJoinText, markLabelText, countdownText, siegePowerText, siegeFuseText, burrowCountText, burrowNoteText, chantDeathLabelText, chantBreakText, revengeNameText, revengeAmountText, revengeTurnsText, meteorNameText, meteorChargeLeadText, meteorAmountText } from './battleText.js';
import { intentParts } from './intentParts.js';
import { SIDES, SPRITE_IDS } from './spriteView.js';
import { gaugeSprite, biteTargetSprite } from './suitStyle.js';
import { isSiegeBodyShown } from './siegeView.js';
import { ENEMY_LOOKS } from '../looks/enemyLooks.js';
import { INTENT_LOOKS } from '../looks/intentLooks.js';

/**
 * 札の中身の1つ。絵か文字。
 * 絵の draw は 'intent'（予告の絵。id は INTENT_IDS の値の文字）・'sprite'（スプライト。id は SPRITE_IDS の値の文字）・'mark'（列の印の絵。id は印の種類）・'trapPass'（「罠が効かない」印。id は罠の絵の SPRITE_IDS の値で、上に×を重ねて描く）。
 * id が null なら「？」を出す。side は絵の陣営（`SIDES` の値）。ユニットの絵（子・兵器・城）は敵の側なら左右反転して描かれる（子・兵器は `SIDES.enemy`、ほかは `SIDES.own`）。ユニットの絵でない物では使わない。
 * 文字の style は 'amount'（量の数字）・'name'（印の名前）・'label'（量の代わりの文字）・'gain'（溜めの「+量」）・'now'（「このターン」。文字の色は intentLooks.js の text.nowColor）。
 * @typedef {{ type: 'icon', draw: 'intent'|'sprite'|'mark'|'trapPass', id: string|null, side: string } | { type: 'text', text: string, style: 'amount'|'name'|'label'|'gain'|'now' }} IntentPiece
 */

/**
 * サブ行動予告エリアに出す文字（数え下ろし・「発動まで」・「全回復まで」・穴掘りの添え書き（「〜城へ」）・「中断まで」）。now が真なら「このターン発動」の文字の色（intentLooks.js の text.nowColor）で出す。
 * @typedef {{ text: string, now: boolean }} IntentNote
 */

/**
 * 並べる札1枚。
 * @typedef {Object} IntentCard
 * @property {IntentPiece[][]} groups 中身の並び。群れ（側）どうしの間は sideGap、群れの中の物どうしの間は gap
 */

/**
 * サブ行動予告エリアに右から並べる物1つ。札か、札に付く文字。
 * @typedef {{ type: 'card', card: IntentCard } | { type: 'note', note: IntentNote }} IntentSubItem
 */

/**
 * `intentCardsOf` の結果。main は1段目（メイン予告）に右から並べる札（先頭が右端）、sub はサブ行動予告エリアに右から並べる物（先頭が右端）。
 * @typedef {Object} IntentRows
 * @property {IntentCard[]} main 1段目に右から並べる札
 * @property {IntentSubItem[]} sub サブ行動予告エリアに右から並べる物
 */

/**
 * 部分の組み立ての結果。group は中身の群れ、moreGroups は group の次に続ける群れ（1部分が複数の群れを作るときだけ。省くと続けない）、note はその部分の札に付く文字（サブ行動予告エリアに出す文字。なければ null）、join は前に出た部分の群れに続けるか。
 * @typedef {{ group: IntentPiece[], moreGroups?: IntentPiece[][], note: IntentNote|null, join: boolean }} IntentPartResult
 */

/**
 * 部分の組み立ての材料。
 * @typedef {Object} IntentBuildContext
 * @property {string} typeId 敵の種類の識別子（部分 attack の量の代わりの文字と、部分 omen の敵ごとの文字を引く）
 * @property {import('../rules/combatants.js').EnemyIntent} action 予告
 * @property {ReturnType<typeof intentParts>} parts 出す側の判定
 * @property {import('../looks/enemyLooks.js').EnemyLook} look 敵の見え方
 * @property {Readonly<{ icon: string }>|null} actionLook 行動の種類の見た目（表にないときは null）
 * @property {import('./siegeView.js').SiegeDrawValues|null} siege 攻城兵器の値
 * @property {Readonly<Record<string, number>>|null} vanish 石像がある間の、ゲージごとの残りの消える数（なければ null）
 * @property {ReadonlyArray<{ head: number, target: string, amount: number }>|null} bites 首ごとの噛む先と量（`game.biteTargets()` の値。なければ null）
 * @property {number} theft 攻撃が全部城に通ったときに次のターンの行動回数から引かれる数（`game.theftForecast()` の値。0 なら出さない）
 * @property {number|null} countdown 攻撃までの残りターン数（null なら数え下ろしなし。部分 upcoming の札に付く数え下ろしに使う）
 * @property {{ count: number, now: boolean }|null} burrow 穴掘りの値（`burrowIntentOf` などで選ばれた値。null なら部分 burrow は出ない）
 * @property {number|null} chantLeft 「中断まで」の残り（攻防の演出の間の値。null なら予告の `breakLine` をそのまま出す。引き算しない）
 * @property {number|null} revengeStock 復讐の剣の溜まった量（攻防の演出の間の値。null なら予告の `revenge.stock` をそのまま出す。足し引きしない）
 * @property {number|null} meteorPower チャージのメテオの量（攻防の演出の間の値。null なら予告の `meteor.power` をそのまま出す。引き算しない）
 * @property {import('../rules/trapGuard.js').TrapPassMarks|null} trapPass 「罠が効かない」印の答え（`game.trapPassMarks()` の値。null なら印を出さない。真の項目の量の直後に印を足すだけで、防げるかを種類の名前から決め直さない）
 */

/**
 * 絵の物を作る。
 * @param {'intent'|'sprite'|'mark'|'trapPass'} draw 絵の描き方
 * @param {string|null} id 絵の識別子（null は「？」）
 * @param {string} [side=SIDES.own] 絵の陣営（`SIDES` の値。ユニットの絵を敵の側で反転して描くための印）
 * @returns {IntentPiece} 絵
 */
function icon(draw, id, side = SIDES.own) {
  return { type: 'icon', draw, id, side };
}

/**
 * 「罠が効かない」印を作る。量の文字の直後に置く。
 * @returns {IntentPiece} 印
 */
function trapPassIcon() {
  return icon('trapPass', SPRITE_IDS.trap);
}

/**
 * 文字の物を作る。
 * @param {string} str 出す文字
 * @param {'amount'|'name'|'label'|'gain'|'now'} style 文字の見た目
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
  /** 攻撃の側。絵と量、量のない行動は量の代わりの文字。 */
  attack: ({ action, typeId, parts, actionLook, trapPass }) => {
    if (!parts.attack) return null;
    const group = [icon('intent', actionLook !== null ? actionLook.icon : null)];
    const amount = intentAmountText(action);
    if (amount !== null) {
      group.push(text(amount, 'amount'));
      if (trapPass?.strike) group.push(trapPassIcon());
    } else {
      const label = intentBadgeLabel(action, typeId);
      if (label !== null) group.push(text(label, 'label'));
    }
    return { group, note: null, join: false };
  },
  /** 防御の側。防御の絵と量、溜めの「+量」。 */
  defense: ({ action, parts }) => {
    if (!parts.defense) return null;
    const group = [icon('intent', INTENT_LOOKS.defenseIcon), text(intentDefenseText(action), 'amount')];
    if (parts.gain) group.push(text(intentStockGainText(action), 'gain'));
    return { group, note: null, join: false };
  },
  /**
   * 首ごとの噛む先の絵と量。首ごとに [噛む先の絵, 量] の群れを作り、最初の群れの頭に行動の絵を置く（2本目からは moreGroups）。
   * 噛む先と量は渡された bites を読む（なければ予告の bites の量と「？」の絵）。合計は出さない。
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
    return { group: groups[0], moreGroups: groups.slice(1), note: null, join: false };
  },
  /** 全回復の準備。「全回復の準備」の文字の群れと、サブ行動予告エリアに出す「全回復まで あとN」。 */
  regen: ({ action, parts }) => {
    if (!parts.regen) return null;
    return { group: [text(regenLabelText(), 'label')], note: { text: regenCountText(action.regenIn), now: false }, join: false };
  },
  /** 総攻撃の構えで攻めてくる人数。軍勢の兵の絵（敵の見え方の群れの絵。なければ「？」）と人数。 */
  rally: ({ action, parts, look }) => {
    if (!parts.rally) return null;
    return { group: [icon('sprite', look.horde !== null ? look.horde.skin.body : null, SIDES.enemy), text(intentRallyText(action), 'amount')], note: null, join: false };
  },
  /** 当たる順。予告の strikeOrder のゲージごとの小さな絵（並びの順。表にないゲージは「？」）。 */
  strikeOrder: ({ action, parts }) => {
    if (!parts.strikeOrder) return null;
    return { group: action.strikeOrder.map((gauge) => icon('sprite', gaugeSprite(gauge))), note: null, join: false };
  },
  /** 子の数。敵の見え方の子の絵（なければ「？」）と数。前に出た部分があれば「+」でつなぐ。 */
  minions: ({ action, parts, look }) => {
    if (!parts.minions) return null;
    const group = [icon('sprite', look.minion !== null ? look.minion.skin.body : null, SIDES.enemy), text(intentMinionText(action), 'amount')];
    return { group, note: null, join: true };
  },
  /** 列の印。印の絵と名前。 */
  mark: ({ action, parts }) => {
    if (!parts.mark) return null;
    const kind = action.mark.kind;
    return { group: [icon('mark', kind), text(markLabelText(kind), 'name')], note: null, join: false };
  },
  /** 攻撃の札に添える中の種類の文字（「目が光る」。`battleText.js` の `OMEN_LABELS` の表と、敵の種類ごとの `ENEMY_VARIANT_TEXTS` で引く）。表にない中の種類では出ない。前に出た部分の次の群れになる。 */
  omen: ({ action, typeId }) => {
    const label = intentOmenLabel(action, typeId);
    if (label === null) return null;
    return { group: [text(label, 'label')], note: null, join: false };
  },
  /** 石像がある間の消える数。ゲージごとのスートの絵と「−N」を、1種類1群れにして並べる（`vanish` の並びの順。0 の種類は出さず、全部 0 なら出ない）。サブ行動予告エリアに出す文字は持たない。 */
  vanish: ({ vanish }) => {
    if (vanish === null) return null;
    const groups = [];
    for (const gauge of Object.keys(vanish)) {
      if (vanish[gauge] > 0) groups.push([icon('sprite', gaugeSprite(gauge)), text(vanishCountText(vanish[gauge]), 'amount')]);
    }
    if (groups.length === 0) return null;
    return { group: groups[0], moreGroups: groups.slice(1), note: null, join: false };
  },
  /** 次のターンの行動回数から引かれる数。「（AP −N）」を文字の見た目 label の群れで出す（渡された数を文字にするだけ。0 なら出ない）。サブ行動予告エリアに出す文字は持たない。 */
  theft: ({ theft }) => {
    if (theft < 1) return null;
    return { group: [text(theftNoteText(theft), 'label')], note: null, join: false };
  },
  /**
   * 来る攻撃の量。攻撃の絵（なければ「？」）と、予告の upcoming.amount（読むだけ。割合・加算・倍率はかけ直さない）。
   * 数え下ろしがあれば、サブ行動予告エリアで札のすぐ左に「攻撃まで あとN」を付ける。
   */
  upcoming: ({ action, parts, countdown }) => {
    if (!parts.upcoming) return null;
    const look = Object.prototype.hasOwnProperty.call(INTENT_LOOKS.actions, 'attack') ? INTENT_LOOKS.actions.attack : null;
    return {
      group: [icon('intent', look !== null ? look.icon : null), text(String(action.upcoming.amount), 'amount')],
      note: countdown !== null ? { text: countdownText(countdown), now: false } : null,
      join: false,
    };
  },
  /** 攻城兵器。兵器の絵（敵の見え方の兵器の絵。なければ「？」）と威力。サブ行動予告エリアで札のすぐ左に「発動まで」の文字。 */
  siege: ({ look, siege, trapPass }) => {
    // 兵器が落ちて現れるまで、札も「発動まで」の文字も出さない。
    if (siege === null || !isSiegeBodyShown(siege)) return null;
    const fires = siege.turnsLeft === 0;
    const group = [icon('sprite', look.siege !== null ? look.siege.sprite : null, SIDES.enemy), text(siegePowerText(siege.power), 'amount')];
    if (trapPass?.siege) group.push(trapPassIcon());
    return {
      group,
      note: { text: siegeFuseText(siege.turnsLeft), now: fires },
      join: false,
    };
  },
  /** 穴掘り。穴掘りの絵（敵の見え方の穴掘りの絵。見え方に burrow がなければ出ない）と数。サブ行動予告エリアで札のすぐ左に「次のターン城へ」／「このターン城へ」（now なら今のターンの文字の色）。 */
  burrow: ({ look, burrow, trapPass }) => {
    if (burrow === null || look.burrow === undefined || look.burrow === null) return null;
    const group = [icon('sprite', look.burrow.sprite, SIDES.enemy), text(burrowCountText(burrow.count), 'amount')];
    if (trapPass?.raid) group.push(trapPassIcon());
    return {
      group,
      note: { text: burrowNoteText(burrow.now), now: burrow.now },
      join: false,
    };
  },
  /**
   * デス詠唱の準備のターンのデスの量。行動の絵・「デス」・予告の upcoming.amount（読むだけ）。
   * サブ行動予告エリアに「中断まで N」（N は渡された chantLeft。null なら予告の breakLine。引き算しない）。
   */
  chant: ({ action, parts, actionLook, chantLeft }) => {
    if (!parts.chant) return null;
    const left = chantLeft !== null ? chantLeft : action.breakLine;
    return {
      group: [icon('intent', actionLook !== null ? actionLook.icon : null), text(chantDeathLabelText(), 'label'), text(String(action.upcoming.amount), 'amount')],
      note: { text: chantBreakText(left), now: false },
      join: false,
    };
  },
  /**
   * 復讐の剣。1枚の札に [「復讐の剣」と溜まった量] と [「あとNターン」か「このターン」] の群れを並べる。
   * 量は渡された revengeStock（null なら予告の revenge.stock）、残りのターンは予告の revenge.turnsLeft を読むだけ。
   * このターン（turnsLeft が 0）は、revengeStock が null なら量を出さず（1段目の攻撃の札が量を出す）「このターン」を出し、数があれば量だけを出す。
   */
  revenge: ({ action, parts, revengeStock }) => {
    if (!parts.revenge) return null;
    const { stock, turnsLeft } = action.revenge;
    const coming = turnsLeft > 0;
    const group = [text(revengeNameText(), 'name')];
    if (revengeStock !== null || coming) group.push(text(revengeAmountText(revengeStock !== null ? revengeStock : stock), 'amount'));
    if (revengeStock !== null && !coming) return { group, note: null, join: false };
    return { group, moreGroups: [[text(revengeTurnsText(turnsLeft), coming ? 'name' : 'now')]], note: null, join: false };
  },
  /**
   * メテオ。1枚の札に2つの群れを並べる。ふだんは [「チャージまで」]、チャージは [「メテオ」と量]、どちらも次の群れは [「あとNターン」]。
   * メテオのターン（turnsLeft が 0）は [「メテオ」] と [「このターン」]（量は1段目の攻撃の札が出す）。
   * ふだんかチャージかは予告の meteor.power が null かで決まる。チャージの量は渡された meteorPower（null なら予告の meteor.power）、残りのターンは予告の meteor.turnsLeft を読むだけ。
   */
  meteor: ({ action, parts, meteorPower, trapPass }) => {
    if (!parts.meteor) return null;
    const { power, turnsLeft } = action.meteor;
    const coming = turnsLeft > 0;
    const group = [text(coming && power === null ? meteorChargeLeadText() : meteorNameText(), 'name')];
    if (coming && power !== null) {
      group.push(text(meteorAmountText(meteorPower !== null ? meteorPower : power), 'amount'));
      if (trapPass?.coming) group.push(trapPassIcon());
    }
    return { group, moreGroups: [[text(revengeTurnsText(turnsLeft), coming ? 'name' : 'now')]], note: null, join: false };
  },
});

/**
 * 札の定義の1枚（部分の名前の並び）から、札1枚と、その札に付く文字を組み立てる。`look.intent.main`・`look.intent.sub` の両方に使う。
 * 出ない部分は札から抜け、部分が1つも出ない札は null。未知の部分の名前は Error。
 * @param {ReadonlyArray<string>} names 札の定義（左からの部分の名前の並び）
 * @param {IntentBuildContext} source 部分の組み立ての材料
 * @returns {{ card: IntentCard|null, notes: IntentNote[] }} card: 札（1つも出なければ null）、notes: 部分の順の、その札に付く文字
 */
function buildCard(names, source) {
  /** @type {IntentCard|null} */
  let card = null;
  /** @type {IntentNote[]} */
  const notes = [];
  for (const name of names) {
    if (!Object.prototype.hasOwnProperty.call(PART_BUILDERS, name)) {
      throw new Error(`intentCards: 未知の予告の札の部分 ${name}`);
    }
    const built = PART_BUILDERS[name](source);
    if (built === null) continue;
    if (card === null) {
      card = { groups: [built.group] };
    } else if (built.join && card.groups.length > 0) {
      const last = card.groups[card.groups.length - 1];
      last.push(text(intentMinionJoinText(), 'amount'), ...built.group);
    } else {
      card.groups.push(built.group);
    }
    if (built.moreGroups !== undefined) card.groups.push(...built.moreGroups);
    if (built.note !== null) notes.push(built.note);
  }
  return { card, notes };
}

/**
 * 予告と敵の札の定義から、1段目（メイン予告）に右から並べる札と、サブ行動予告エリアに右から並べる物を組み立てる。引数は書き換えず、毎回新しい配列を返す。描かず、文字の幅も測らない。
 * 定義（EnemyLook.intent.main・sub）の読み方:
 * - 部分を出すかどうかは intentParts の判定（attack・bites・defense・regen・rally・minions・mark・strikeOrder・omen・vanish・upcoming・chant・revenge・meteor）と、兵器の値があって体が見えるか（siege。isSiegeBodyShown）と、引かれる数が 1 以上か（theft）と、穴掘りの値があって敵の見え方に burrow があるか（burrow。サブ行動予告エリアで札のすぐ左に「次のターン城へ」／「このターン城へ」）。出ない部分は札から抜け、部分が1つも出ない札は並べない。
 * - 同じ札で、前に出た部分に続く minions は「+」（intentMinionJoinText）でつなぐ（前の部分の群れに「+」・子の絵・子の数を続ける。子を持つ敵の札の並び）。
 *   札の先頭に出る minions は子の絵・子の数だけ。ほかの部分は新しい群れ（側）になる。
 * - どの札がメイン予告かは、定義の main・sub のどちらに書いたかだけで決まる。
 * 戻り値の並び（右から）:
 * - main: look.intent.main の札を定義の順に。
 * - sub: 先頭に main の札に付く文字（部分の note。regen の「全回復まで あとN」）を定義の順に、続けて数え下ろし（countdown が null でなく main が空でないとき。ただし予告に来る攻撃の量（upcoming）が出て、定義の main か sub に部分 upcoming があるときは入れない。upcoming の部分の note が数え下ろしを持ち、画面では札のすぐ左に1つだけ出る）、その後に look.intent.sub の札を定義の順に、出た札ごとに札、その札に付く文字（siege の「発動まで あとN」。画面では札のすぐ左）の順に入れる。
 * - omen は、行動の中の種類が OMEN_LABELS か、その敵の ENEMY_VARIANT_TEXTS の omen（どちらも battleText.js）にあるときだけ、前の部分の次の群れとして文字（「目が光る」）を出す。
 * - bites は、予告の bites がある行動で首ごとの [噛む先の絵, 量] の群れを並べる（噛む先は引数 bites の `game.biteTargets()` の値。なければ「？」の絵）。regen は、予告の regenIn がある行動で「全回復の準備」の文字とサブ行動予告エリアの「全回復まで あとN」を出す。rally は、予告の rally がある行動で軍勢の兵の絵（見え方の `horde.skin`。なければ「？」）と人数の群れを出す。
 * - chant は、予告の chant が真の行動（デス詠唱の準備のターン）で、行動の絵・「デス」・デスの量の群れと、サブ行動予告エリアの「中断まで N」（N は引数 chantLeft。null なら予告の breakLine）を出す。
 * - revenge は、予告の revenge がある行動で「復讐の剣」と溜まった量・残りのターン（「あとNターン」／「このターン」）の札を出す（量は引数 revengeStock。null なら予告の値。部分の組み合わせは PART_BUILDERS の revenge）。
 * - meteor は、予告の meteor がある行動で「チャージまで」か「メテオ」と量・残りのターン（「あとNターン」／「このターン」）の札を出す（チャージの量は引数 meteorPower。null なら予告の値。部分の組み合わせは PART_BUILDERS の meteor）。
 * - vanish は、石像の消える数（vanish）が 1 以上の種類ごとに、スートの絵と「−N」の群れを並べた札を作る（全部 0 なら札を作らない）。
 * - 「罠が効かない」印（trapPass が null でないとき）は、量の文字の直後に足す: attack は `strike` が真で量が出ているとき、meteor は `coming` が真でチャージの量が出ているとき、siege は `siege`、burrow は `raid` が真のとき。
 * 敵の種類の識別子や子を持つ敵かでは分岐せず、敵ごとの違いは敵の見え方から、行動の種類ごとの違いは INTENT_LOOKS.actions から引く。
 * ENEMY_LOOKS にない敵の種類と、未知の部分の名前は Error。
 * @param {string} typeId 敵の種類の識別子
 * @param {import('../rules/combatants.js').EnemyIntent} action 敵の予告
 * @param {number|null} countdown 攻撃までの残りフェーズ数（null なら数え下ろしを出さない）
 * @param {import('./siegeView.js').SiegeDrawValues|null} siege 攻城兵器の値（なければ null。体が見えないうちは札を出さない）
 * @param {Readonly<Record<string, number>>|null} [vanish=null] 石像がある間の、ゲージごとの残りの消える数（なければ null）
 * @param {ReadonlyArray<{ head: number, target: string, amount: number }>|null} [bites=null] 首ごとの噛む先と量（`game.biteTargets()` の値。なければ null）
 * @param {number} [theft=0] 攻撃が全部城に通ったときに次のターンの行動回数から引かれる数（`game.theftForecast()` の値。0 なら出さない）
 * @param {{ count: number, now: boolean }|null} [burrow=null] 穴掘りの値（数と、このターン城を攻撃するか。なければ null。部分 burrow は null なら出ず、敵の見え方に burrow がなくても出ない）
 * @param {number|null} [chantLeft=null] 「中断まで」の残り（攻防の演出の間の値。null なら予告の breakLine を出す）
 * @param {number|null} [revengeStock=null] 復讐の剣の溜まった量（攻防の演出の間の値。null なら予告の revenge.stock を出す）
 * @param {number|null} [meteorPower=null] チャージのメテオの量（攻防の演出の間の値。null なら予告の meteor.power を出す）
 * @param {import('../rules/trapGuard.js').TrapPassMarks|null} [trapPass=null] 「罠が効かない」印の答え（`game.trapPassMarks()` の値か、攻防の前の写し。null なら印を出さない）
 * @returns {IntentRows} 1段目に右から並べる札と、サブ行動予告エリアに右から並べる物
 */
export function intentCardsOf(typeId, action, countdown, siege, vanish = null, bites = null, theft = 0, burrow = null, chantLeft = null, revengeStock = null, meteorPower = null, trapPass = null) {
  if (!Object.prototype.hasOwnProperty.call(ENEMY_LOOKS, typeId)) {
    throw new Error(`intentCards: 見え方のない敵の種類 ${typeId}`);
  }
  const look = ENEMY_LOOKS[typeId];
  const iconKey = typeof action.variant === 'string' ? action.variant : action.kind;
  const actionLook = Object.prototype.hasOwnProperty.call(INTENT_LOOKS.actions, iconKey) ? INTENT_LOOKS.actions[iconKey] : null;
  const source = { typeId, action, parts: intentParts(action), look, actionLook, siege, vanish, bites, theft, countdown, burrow, chantLeft, revengeStock, meteorPower, trapPass };
  /** @type {IntentCard[]} */
  const main = [];
  /** @type {IntentSubItem[]} */
  const sub = [];
  for (const names of look.intent.main) {
    const built = buildCard(names, source);
    if (built.card === null) continue;
    main.push(built.card);
    for (const note of built.notes) sub.push({ type: 'note', note });
  }
  const upcomingShown = source.parts.upcoming && [...look.intent.main, ...look.intent.sub].some((names) => names.includes('upcoming'));
  if (countdown !== null && main.length > 0 && !upcomingShown) {
    sub.push({ type: 'note', note: { text: countdownText(countdown), now: false } });
  }
  for (const names of look.intent.sub) {
    const built = buildCard(names, source);
    if (built.card === null) continue;
    sub.push({ type: 'card', card: built.card });
    for (const note of built.notes) sub.push({ type: 'note', note });
  }
  return { main, sub };
}
