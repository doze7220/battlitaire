/**
 * 責務: 予告の札の、敵ごとでない見え方の値（枠の中の側と側・1段目の札と札の間・サブ行動予告エリアの位置と大きさ・文字の色・サブ行動予告エリアに出す文字の板の大きさ・防御の側の絵・行動の種類ごとの絵・「罠が効かない」印の×）を凍結して持つ。
 * 何も import しない値の表だけで、組み立てる・描く関数は持たない。
 */

/**
 * 予告の札の、敵ごとでない見え方の値。
 * @typedef {Object} IntentLooks
 * @property {{ sideGapX: number, cardGapX: number }} badge
 *   枠の大きさ・間（sideGapX: 札の中の攻撃の側と防御の側の間、cardGapX: 1段目の札と札の間）
 * @property {{ gapY: number, h: number, w: number, rightInset: number, itemGapX: number }} subArea
 *   サブ行動予告エリア（1段目の下の、数え下ろし・「全回復まで」・「発動まで」・「中断まで」の文字とメイン以外の札を右詰めで並べる枠）の位置と大きさ
 *   （gapY: 1段目の札の下端とエリアの上端の間、h: エリアの高さ、w: エリアの幅、
 *   rightInset: エリアの右端の余白（予告の枠の右端から内側へ）、itemGapX: エリアの中の物と物の間）
 * @property {{ labelColor: string, gainColor: string, nowColor: string }} text
 *   札の中の文字の色（labelColor: 量のない行動の文字（「身をかがめる」）の芯の色（橙）、gainColor: 防御の側の数字の右に添える溜めの「+量」の芯の色（水色）、
 *   nowColor: 「このターン発動」の文字の色）
 * @property {{ maxW: number, plateH: number, platePadX: number }} countdown
 *   サブ行動予告エリアに出す文字の板（数え下ろし・「全回復まで」・「発動まで」・「中断まで」）（maxW: 文字の最大の幅、
 *   plateH: 文字の板の高さ、platePadX: その板の左右の余白）
 * @property {{ color: string, width: number, edgeColor: string, edgeWidth: number, half: number }} trapPass
 *   「罠が効かない」印の、罠の絵に重ねる×（color: 線の色、width: 線の太さ、edgeColor: 縁の色、edgeWidth: 縁を含めた太さ、half: 印の中心から線の端までの縦と横の長さ）
 * @property {string} defenseIcon 防御の側の絵の識別子（spriteView.js の INTENT_IDS の値の文字）
 * @property {Readonly<Record<string, { icon: string }>>} actions
 *   行動の種類ごとの札の見た目。引く鍵は、予告の variant が文字ならそれ、なければ kind。
 *   icon は予告の絵の識別子（spriteView.js の INTENT_IDS の値の文字）。
 *   行動の中の種類（variant）・行動の kind を足すときはここに1行（手順は js/rules/config.js の先頭の『足すときに書き足す所（敵の種類）』）。
 *   表にない鍵は、絵は「？」
 */

/**
 * 予告の札の、敵ごとでない見え方の値。値はすべて試遊で決め直す。
 * @type {Readonly<IntentLooks>}
 */
export const INTENT_LOOKS = Object.freeze({
  badge: Object.freeze({
    sideGapX: 10,
    cardGapX: 6,
  }),
  subArea: Object.freeze({
    gapY: 6,
    h: 40,
    w: 278,
    rightInset: 0,
    itemGapX: 6,
  }),
  text: Object.freeze({
    labelColor: '#ffb347',
    gainColor: '#8fd3ff',
    nowColor: '#ffe45c',
  }),
  countdown: Object.freeze({
    maxW: 200,
    plateH: 26,
    platePadX: 6,
  }),
  trapPass: Object.freeze({
    color: '#ff3b30',
    width: 2.5,
    edgeColor: '#000000',
    edgeWidth: 4.5,
    half: 7,
  }),
  defenseIcon: 'defend',
  actions: Object.freeze({
    attack: Object.freeze({ icon: 'attack' }),
    windup: Object.freeze({ icon: 'windup' }),
    claw: Object.freeze({ icon: 'claw' }),
    inhale: Object.freeze({ icon: 'inhale' }),
    breath: Object.freeze({ icon: 'breath' }),
    charge: Object.freeze({ icon: 'windup' }),
    heavy: Object.freeze({ icon: 'attack' }),
    rush: Object.freeze({ icon: 'attack' }),
    rage: Object.freeze({ icon: 'windup' }),
    bigRush: Object.freeze({ icon: 'attack' }),
    crouch: Object.freeze({ icon: 'windup' }),
    tackle: Object.freeze({ icon: 'attack' }),
    takeoff: Object.freeze({ icon: 'windup' }),
    swoop: Object.freeze({ icon: 'claw' }),
    landed: Object.freeze({ icon: 'attack' }),
    glint: Object.freeze({ icon: 'attack' }),
    gaze: Object.freeze({ icon: 'windup' }),
    bite: Object.freeze({ icon: 'claw' }),
    brace: Object.freeze({ icon: 'windup' }),
    volley: Object.freeze({ icon: 'claw' }),
    regrow: Object.freeze({ icon: 'defend' }),
    sing: Object.freeze({ icon: 'windup' }),
    charm: Object.freeze({ icon: 'attack' }),
    rally: Object.freeze({ icon: 'windup' }),
    onslaught: Object.freeze({ icon: 'attack' }),
    hunker: Object.freeze({ icon: 'defend' }),
    dig: Object.freeze({ icon: 'windup' }),
    chant: Object.freeze({ icon: 'inhale' }),
    stun: Object.freeze({ icon: 'windup' }),
    death: Object.freeze({ icon: 'breath' }),
    revenge: Object.freeze({ icon: 'attack' }),
    gather: Object.freeze({ icon: 'windup' }),
    meteor: Object.freeze({ icon: 'attack' }),
    roar: Object.freeze({ icon: 'windup' }),
  }),
});
