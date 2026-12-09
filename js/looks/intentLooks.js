/**
 * 責務: 予告の札の、敵ごとでない見え方の値（枠の中の側と側・枠と枠・段と段の間・札の色の種類・文字の色・枠の下の文字の板の大きさ・防御の側の絵・行動の種類ごとの絵と赤い札か）を凍結して持つ。
 * 何も import しない値の表だけで、組み立てる・描く関数は持たない。
 */

/**
 * 札の色の1種類。
 * @typedef {Object} IntentTone
 * @property {string} fill 札の塗りの色
 * @property {string} stroke 札の縁の色
 * @property {number} strokeWidth 札の縁の太さ
 * @property {string} textColor 量の数字・名前の文字の芯の色
 */

/**
 * 予告の札の、敵ごとでない見え方の値。
 * @typedef {Object} IntentLooks
 * @property {{ sideGapX: number, cardGapX: number, rowGapY: number }} badge
 *   枠の大きさ・間（sideGapX: 攻撃の側と防御の側の間、cardGapX: 枠と枠の間、
 *   rowGapY: 予告の枠の段と段の間（前の段の札の下の文字の板の下端と次の段の枠の上端の間））
 * @property {{ plain: IntentTone, emphasis: IntentTone, stone: IntentTone }} tones 札の色の種類（plain: ふつうの札、emphasis: ブレス・大攻撃・大突進・体当たりなどの赤い札、stone: 石像の消える数の灰色の札）
 * @property {{ labelColor: string, gainColor: string, nowColor: string }} text
 *   札の中の文字の色（labelColor: 量のない行動の文字（「身をかがめる」）の芯の色（橙）、gainColor: 防御の側の数字の右に添える溜めの「+量」の芯の色（水色）、
 *   nowColor: 札の下の「このターン発動」の文字の色）
 * @property {{ gapY: number, maxW: number, plateH: number, platePadX: number }} countdown
 *   札の下の文字（数え下ろし・「発動まで」）（gapY: 枠の下端と文字の板の上端の間、maxW: 文字の最大の幅、
 *   plateH: 札の下の文字の板の高さ、platePadX: その板の左右の余白）
 * @property {string} defenseIcon 防御の側の絵の識別子（spriteView.js の INTENT_IDS の値の文字）
 * @property {Readonly<Record<string, { icon: string, emphasis: boolean }>>} actions
 *   行動の種類ごとの札の見た目。引く鍵は、予告の variant が文字ならそれ、なければ kind。
 *   icon は予告の絵の識別子（spriteView.js の INTENT_IDS の値の文字）、emphasis は赤い札にするか。
 *   行動の中の種類（variant）・行動の kind を足すときはここに1行（手順は js/rules/config.js の先頭の『足すときに書き足す所（敵の種類）』）。
 *   表にない鍵は、絵は「？」、赤い札にしない
 */

/**
 * 予告の札の、敵ごとでない見え方の値。値はすべて試遊で決め直す。
 * @type {Readonly<IntentLooks>}
 */
export const INTENT_LOOKS = Object.freeze({
  badge: Object.freeze({
    sideGapX: 10,
    cardGapX: 6,
    rowGapY: 6,
  }),
  tones: Object.freeze({
    plain: Object.freeze({
      fill: 'rgba(20, 24, 36, 0.75)',
      stroke: 'rgba(255, 255, 255, 0.7)',
      strokeWidth: 2,
      textColor: '#ffffff',
    }),
    emphasis: Object.freeze({
      fill: 'rgba(170, 20, 20, 0.92)',
      stroke: '#ffe45c',
      strokeWidth: 3,
      textColor: '#ffe45c',
    }),
    stone: Object.freeze({
      fill: 'rgba(84, 90, 102, 0.9)',
      stroke: '#c9ced8',
      strokeWidth: 2,
      textColor: '#e6e9f0',
    }),
  }),
  text: Object.freeze({
    labelColor: '#ffb347',
    gainColor: '#8fd3ff',
    nowColor: '#ffe45c',
  }),
  countdown: Object.freeze({
    gapY: 2,
    maxW: 200,
    plateH: 26,
    platePadX: 6,
  }),
  defenseIcon: 'defend',
  actions: Object.freeze({
    attack: Object.freeze({ icon: 'attack', emphasis: false }),
    windup: Object.freeze({ icon: 'windup', emphasis: false }),
    claw: Object.freeze({ icon: 'claw', emphasis: false }),
    inhale: Object.freeze({ icon: 'inhale', emphasis: false }),
    breath: Object.freeze({ icon: 'breath', emphasis: true }),
    charge: Object.freeze({ icon: 'windup', emphasis: false }),
    heavy: Object.freeze({ icon: 'attack', emphasis: true }),
    rush: Object.freeze({ icon: 'attack', emphasis: false }),
    rage: Object.freeze({ icon: 'windup', emphasis: false }),
    bigRush: Object.freeze({ icon: 'attack', emphasis: true }),
    crouch: Object.freeze({ icon: 'windup', emphasis: false }),
    tackle: Object.freeze({ icon: 'attack', emphasis: true }),
    takeoff: Object.freeze({ icon: 'windup', emphasis: false }),
    swoop: Object.freeze({ icon: 'claw', emphasis: true }),
    landed: Object.freeze({ icon: 'attack', emphasis: false }),
    glint: Object.freeze({ icon: 'attack', emphasis: false }),
    gaze: Object.freeze({ icon: 'windup', emphasis: false }),
    bite: Object.freeze({ icon: 'claw', emphasis: false }),
    brace: Object.freeze({ icon: 'windup', emphasis: false }),
    volley: Object.freeze({ icon: 'claw', emphasis: true }),
    regrow: Object.freeze({ icon: 'defend', emphasis: false }),
    sing: Object.freeze({ icon: 'windup', emphasis: false }),
    charm: Object.freeze({ icon: 'attack', emphasis: false }),
  }),
});
