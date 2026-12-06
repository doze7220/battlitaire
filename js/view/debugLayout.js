/**
 * 責務: DEBUG タブのスクロールする領域と中の部品（焼き付けのチェックボックスを含む）の位置・大きさ、FPS の表示の隅を
 * 値で持ち、敵・強化・山札・英雄の数から配置を、ルールの値の並びの矩形を項目の数から求める。座標は論理座標。import は menuLayout.js の MENU_LAYOUT だけ。
 */
import { MENU_LAYOUT } from './menuLayout.js';

/** 部品の間（見出しどうしの区切りの前）。試遊で決め直す値。 @type {number} */
const GAP = 16;
/** 領域の右端に空ける位置の表示の帯。試遊で決め直す値。 @type {number} */
const SCROLL_BAND = 12;
/** 文字の表示（見出し・HP・FPS の値）の高さ。試遊で決め直す値。 @type {number} */
const LABEL_H = 72;
/** スライダーの高さ。試遊で決め直す値。 @type {number} */
const SLIDER_H = 132;
/** 選択肢の列の高さ。試遊で決め直す値。 @type {number} */
const CHOICES_H = 88;
/** ボタンの高さ。試遊で決め直す値。 @type {number} */
const BUTTON_H = 88;
/** チェックボックスの高さ。試遊で決め直す値。 @type {number} */
const CHECK_H = 88;
/** 横に並べるボタンの間。試遊で決め直す値。 @type {number} */
const BUTTON_GAP = 16;

/** 領域（クレジットの領域と同じ、タブの列の下から内側の下の余白まで）。 */
const AREA = Object.freeze({ ...MENU_LAYOUT.creditArea });
/** 領域の中の部品の幅（位置の表示の帯を空ける）。 @type {number} */
const ROW_W = AREA.width - SCROLL_BAND;
/** 横に2つ並べるボタンの1つの幅。 @type {number} */
const HALF_W = (ROW_W - BUTTON_GAP) / 2;
/** 横に3つ並べるボタンの1つの幅。 @type {number} */
const THIRD_W = (ROW_W - BUTTON_GAP * 2) / 3;
/** 横に4つ並べるボタンの1つの幅。 @type {number} */
const QUARTER_W = (ROW_W - BUTTON_GAP * 3) / 4;
/** 強化の「取る」ボタンを横に並べる数（1 なら 1段に1つ。「ハンマーの精鋭の能力 を取る（今 0 回）」が 2列では縮みすぎるため）。試遊で決め直す値。 @type {number} */
const UPGRADE_COLS = 1;
/** 強化の「取る」ボタンの1つの幅。 @type {number} */
const UPGRADE_W = (ROW_W - BUTTON_GAP * (UPGRADE_COLS - 1)) / UPGRADE_COLS;

/**
 * 領域の中の矩形を作って凍結する。
 * @param {number} y 領域の中身の左上からの y
 * @param {number} height 高さ
 * @param {number} [x] x（既定 0）
 * @param {number} [width] 幅（既定 ROW_W）
 * @returns {Readonly<{ x: number, y: number, width: number, height: number }>} 矩形
 */
function rect(y, height, x = 0, width = ROW_W) {
  return Object.freeze({ x, y, width, height });
}

/** 兵の数の見出しの y。 */
const TROOP_NOTE_Y = 0;
/** 攻撃の兵のスライダーの y。 */
const ATTACK_Y = TROOP_NOTE_Y + LABEL_H + GAP;
/** 防御の兵のスライダーの y。 */
const DEFENSE_Y = ATTACK_Y + SLIDER_H + GAP;
/** 修理の兵のスライダーの y。 */
const HEAL_Y = DEFENSE_Y + SLIDER_H + GAP;
/** ステージの表示の y。 */
const STAGE_LABEL_Y = HEAL_Y + SLIDER_H + GAP;
/** ACT のボタン（ACT −1・ACT +1・ボスへ）の y（ステージの表示のすぐ下）。 */
const ACT_BUTTONS_Y = STAGE_LABEL_Y + LABEL_H;
/** ステージを移るボタンの y（ACT のボタンの段の下）。 */
const STAGE_BUTTONS_Y = ACT_BUTTONS_Y + BUTTON_H + GAP;
/** 先の並びの一覧の行の数。試遊で決め直す値。 @type {number} */
const LINEUP_ROWS = 20;
/** 先の並びの一覧の1行の高さ（行の間は空けない）。試遊で決め直す値。 @type {number} */
const LINEUP_ROW_H = 56;
/** 「始まりの場面を出す」ボタンの y（ステージを移るボタンの段の下）。 */
const LINEUP_INTRO_Y = STAGE_BUTTONS_Y + BUTTON_H + GAP;
/** 先の並びの一覧の見出しの y（「始まりの場面を出す」ボタンの下）。 */
const LINEUP_LABEL_Y = LINEUP_INTRO_Y + BUTTON_H + GAP;
/** 先の並びの一覧の最初の行の y（見出しのすぐ下）。 */
const LINEUP_ROWS_Y = LINEUP_LABEL_Y + LABEL_H;
/** 敵の見出しの y（一覧の下）。 */
const ENEMY_LABEL_Y = LINEUP_ROWS_Y + LINEUP_ROWS * LINEUP_ROW_H + GAP;
/** 敵の選択肢の列の y（見出しのすぐ下）。 */
const ENEMY_CHOICES_Y = ENEMY_LABEL_Y + LABEL_H;
/** 敵の選択肢の1段に並べる数。試遊で決め直す値。 @type {number} */
const ENEMY_COLS = 2;

/**
 * DEBUG タブの配置（凍結。試遊で決め直す値）。`area` は窓の内側の原点から、
 * ほかの矩形は領域の中身の左上が原点。どれも `addSlider` などにそのまま広げて渡せる。
 * `enemyRows` は敵の切り替えの段（上から順）で、`from`〜`to`（`to` は含まない）がその段に並ぶ敵の番号の範囲。
 * 最後の段が `ENEMY_COLS` に満たないときは、その数ぶんの幅にする。`upgradeLabel`・`upgradeButtons`（3択を出す・すべて外す＝1段目の半分の幅2つ、ACT バフを出す＝2段目の左の半分）・
 * `upgradeAddButtons`（強化の種類ごとの「取る」。2段目の下から。1段に `UPGRADE_COLS` 個ずつ。今は1つずつで幅は全幅）は敵の HP の下。
 * `enemyPartButtons`（子を 0 にする・親を 0 にする。半分の幅2つ）は敵の HP の「1 にする」「満タンにする」の下、
 * `enemyMinionButtons`（子スライム +5・子スライムを 0 にする。半分の幅2つ）はその下、
 * `enemyStockButtons`（溜め +5・溜めを 0 にする。半分の幅2つ）はさらにその下、
 * `enemySiegeButtons`（兵器を出す・このターン発動にする＝1段目の半分の幅2つ、兵器の HP を 1 にする＝2段目の左の半分）はその下で、強化以降は5段ぶん下がる。
 * `actButtons`（ACT −1・ACT +1・ボスへ。3等分の幅）はステージの表示のすぐ下で、`stageButtons`（ACT の中でステージを移る4つ）はその下。
 * `lineupIntroButton`（始まりの場面を出す。半分の幅）はステージを移るボタンの段のすぐ下。
 * `lineupLabel`・`lineupRows`（`LINEUP_ROWS` 行・行の間は空けない・全幅）はその下の先の並びの一覧で、
 * 敵の見出し以降はその分だけ下がる。
 * `jokerLabel`・`jokerButtons`（ジョーカーを山札の一番上へ移す。山札の数ぶんを1段に等分の幅で並べる）は強化の段の下・FPS のチェックボックスの上で、FPS 以降はその分下がる。
 * `heroLabel`・`heroUnlockAll`（全部解放。半分の幅）・`heroRows`（英雄ごとに `label`＝全幅の状態の行、その下に `toggle`・`levelDown`・`levelUp`＝3等分の幅のボタン）は
 * ジョーカーの段の下・FPS のチェックボックスの上で、FPS 以降は英雄の段の分だけ下がる。
 * `ruleTop` はルールの値の並びの始まりの y。強化の段は FPS のチェックボックスの上。
 * @typedef {Readonly<{
 *   area: Readonly<{ x: number, y: number, width: number, height: number }>,
 *   troopNote: object,
 *   troopSliders: Readonly<{ attack: object, defense: object, heal: object }>,
 *   stageLabel: object, actButtons: ReadonlyArray<object>, stageButtons: ReadonlyArray<object>,
 *   lineupIntroButton: object,
 *   lineupLabel: object, lineupRows: ReadonlyArray<object>,
 *   enemyLabel: object,
 *   enemyRows: ReadonlyArray<Readonly<{ rect: object, from: number, to: number }>>,
 *   intentLabel: object, intentChoices: object,
 *   battleTurn: object, castleHp: object, castleButtons: Readonly<{ one: object, full: object }>,
 *   enemyHp: object, enemyButtons: Readonly<{ one: object, full: object }>,
 *   enemyPartButtons: Readonly<{ child: object, parent: object }>,
 *   enemyMinionButtons: Readonly<{ add: object, clear: object }>,
 *   enemyStockButtons: Readonly<{ add: object, clear: object }>,
 *   enemySiegeButtons: Readonly<{ spawn: object, fire: object, hpOne: object }>,
 *   upgradeLabel: object, upgradeButtons: Readonly<{ offer: object, clear: object, actBuff: object }>,
 *   upgradeAddButtons: ReadonlyArray<object>,
 *   jokerLabel: object, jokerButtons: ReadonlyArray<object>,
 *   heroLabel: object, heroUnlockAll: object,
 *   heroRows: ReadonlyArray<Readonly<{ label: object, toggle: object, levelDown: object, levelUp: object }>>,
 *   fpsCheckbox: object, fpsValue: object, bakeCheckbox: object,
 *   ruleTop: number
 * }>} DebugLayout
 */

/**
 * 敵の数・強化の種類の数・山札の数・英雄の数から、DEBUG タブの配置を求める（敵の切り替えの段の数・強化の「取る」の段の数・英雄の行の数で、その下の y が変わる）。
 * @param {number} enemyCount 敵の種類の数
 * @param {number} upgradeCount 強化の種類の数
 * @param {number} deckCount 山札の数（ジョーカーのボタンの数）
 * @param {number} heroCount 英雄の種類の数（英雄の行の数）
 * @returns {DebugLayout} 配置
 */
export function createDebugLayout(enemyCount, upgradeCount, deckCount, heroCount) {
  const rowCount = Math.max(1, Math.ceil(enemyCount / ENEMY_COLS));
  const enemyRows = [];
  for (let r = 0; r < rowCount; r += 1) {
    const from = r * ENEMY_COLS;
    const to = Math.min(enemyCount, from + ENEMY_COLS);
    const width = (ROW_W * (to - from)) / ENEMY_COLS;
    enemyRows.push(Object.freeze({
      rect: rect(ENEMY_CHOICES_Y + r * (CHOICES_H + GAP), CHOICES_H, 0, to - from > 0 ? width : ROW_W),
      from,
      to,
    }));
  }
  const enemyEndY = ENEMY_CHOICES_Y + rowCount * CHOICES_H + (rowCount - 1) * GAP;
  /** 次の行動の見出しの y。 */
  const intentLabelY = enemyEndY + GAP;
  /** 次の行動の選択肢の列の y（見出しのすぐ下）。 */
  const intentChoicesY = intentLabelY + LABEL_H;
  /** 戦闘のターンの番号のスライダーの y（次の行動の選択肢の下）。 */
  const battleTurnY = intentChoicesY + CHOICES_H + GAP;
  /** 城の HP の表示の y。 */
  const castleHpY = battleTurnY + SLIDER_H + GAP;
  /** 城の HP のボタンの y（表示のすぐ下）。 */
  const castleButtonsY = castleHpY + LABEL_H;
  /** 敵の HP の表示の y。 */
  const enemyHpY = castleButtonsY + BUTTON_H + GAP;
  /** 敵の HP のボタンの y（表示のすぐ下）。 */
  const enemyButtonsY = enemyHpY + LABEL_H;
  /** 子を 0 にする・親を 0 にするボタンの y（敵の HP のボタンの下）。 */
  const enemyPartButtonsY = enemyButtonsY + BUTTON_H + GAP;
  /** 子スライムを足す・子スライムを 0 にするボタンの y（子を 0 にする・親を 0 にするの下）。 */
  const enemyMinionButtonsY = enemyPartButtonsY + BUTTON_H + GAP;
  /** 溜め +5・溜めを 0 にするボタンの y（子・亡者のボタンの下）。 */
  const enemyStockButtonsY = enemyMinionButtonsY + BUTTON_H + GAP;
  /** 兵器のボタン（兵器を出す・このターン発動にする。2段目に兵器の HP を 1 にする）の1段目の y（溜めのボタンの下）。 */
  const enemySiegeButtonsY = enemyStockButtonsY + BUTTON_H + GAP;
  /** 兵器のボタンの2段目の y。 */
  const enemySiegeButtons2Y = enemySiegeButtonsY + BUTTON_H + GAP;
  /** 強化の見出しの y。 */
  const upgradeLabelY = enemySiegeButtons2Y + BUTTON_H + GAP;
  /** 3択を出す・すべて外すボタンの y（見出しのすぐ下）。 */
  const upgradeButtonsY = upgradeLabelY + LABEL_H;
  /** ACT バフを出すボタン（2段目の左の半分）の y。 */
  const upgradeButtons2Y = upgradeButtonsY + BUTTON_H + GAP;
  /** 強化の「取る」ボタンの最初の段の y。 */
  const upgradeAddY = upgradeButtons2Y + BUTTON_H + GAP;
  const upgradeAddRows = Math.ceil(Math.max(0, upgradeCount) / UPGRADE_COLS);
  const upgradeAddButtons = [];
  for (let i = 0; i < upgradeCount; i += 1) {
    const row = Math.floor(i / UPGRADE_COLS);
    const col = i % UPGRADE_COLS;
    upgradeAddButtons.push(rect(upgradeAddY + row * (BUTTON_H + GAP), BUTTON_H, col * (UPGRADE_W + BUTTON_GAP), UPGRADE_W));
  }
  /** 強化の段の終わりの y（段がなければ 2段目のボタンの下）。 */
  const upgradeEndY = upgradeAddRows > 0
    ? upgradeAddY + upgradeAddRows * BUTTON_H + (upgradeAddRows - 1) * GAP
    : upgradeButtons2Y + BUTTON_H;
  /** ジョーカーの見出しの y（強化の段の下）。 */
  const jokerLabelY = upgradeEndY + GAP;
  /** ジョーカーのボタンの y（見出しのすぐ下）。 */
  const jokerButtonsY = jokerLabelY + LABEL_H;
  const jokerCols = Math.max(1, deckCount);
  const jokerW = (ROW_W - BUTTON_GAP * (jokerCols - 1)) / jokerCols;
  const jokerButtons = [];
  for (let i = 0; i < deckCount; i += 1) {
    jokerButtons.push(rect(jokerButtonsY, BUTTON_H, i * (jokerW + BUTTON_GAP), jokerW));
  }
  /** 英雄の見出しの y（ジョーカーのボタンの下）。 */
  const heroLabelY = jokerButtonsY + BUTTON_H + GAP;
  /** 全部解放のボタンの y（見出しのすぐ下）。 */
  const heroUnlockAllY = heroLabelY + LABEL_H;
  /** 英雄の最初の行の上端の y。 */
  const heroRowsY = heroUnlockAllY + BUTTON_H + GAP;
  /** 英雄の1行（状態の行とその下のボタン）の高さ＋間。 */
  const heroRowPitch = LABEL_H + BUTTON_H + GAP;
  const heroRows = [];
  for (let i = 0; i < heroCount; i += 1) {
    const top = heroRowsY + i * heroRowPitch;
    const buttonsY = top + LABEL_H;
    heroRows.push(Object.freeze({
      label: rect(top, LABEL_H),
      toggle: rect(buttonsY, BUTTON_H, 0, THIRD_W),
      levelDown: rect(buttonsY, BUTTON_H, THIRD_W + BUTTON_GAP, THIRD_W),
      levelUp: rect(buttonsY, BUTTON_H, (THIRD_W + BUTTON_GAP) * 2, THIRD_W),
    }));
  }
  /** 英雄の段の終わりの y（英雄がなければ「全部解放」の下）。 */
  const heroEndY = heroCount > 0
    ? heroRowsY + (heroCount - 1) * heroRowPitch + LABEL_H + BUTTON_H
    : heroUnlockAllY + BUTTON_H;
  /** FPS のチェックボックスの y。 */
  const fpsCheckY = heroEndY + GAP;
  /** FPS の値の y。 */
  const fpsValueY = fpsCheckY + CHECK_H + GAP;
  /** 「焼き付けで描く」のチェックボックスの y（FPS の値のすぐ下）。 */
  const bakeCheckY = fpsValueY + LABEL_H + GAP;
  return Object.freeze({
    area: AREA,
    troopNote: rect(TROOP_NOTE_Y, LABEL_H),
    troopSliders: Object.freeze({
      attack: rect(ATTACK_Y, SLIDER_H),
      defense: rect(DEFENSE_Y, SLIDER_H),
      heal: rect(HEAL_Y, SLIDER_H),
    }),
    stageLabel: rect(STAGE_LABEL_Y, LABEL_H),
    actButtons: Object.freeze(
      [0, 1, 2].map((i) => rect(ACT_BUTTONS_Y, BUTTON_H, i * (THIRD_W + BUTTON_GAP), THIRD_W)),
    ),
    stageButtons: Object.freeze(
      [0, 1, 2, 3].map((i) => rect(STAGE_BUTTONS_Y, BUTTON_H, i * (QUARTER_W + BUTTON_GAP), QUARTER_W)),
    ),
    lineupIntroButton: rect(LINEUP_INTRO_Y, BUTTON_H, 0, HALF_W),
    lineupLabel: rect(LINEUP_LABEL_Y, LABEL_H),
    lineupRows: Object.freeze(
      Array.from({ length: LINEUP_ROWS }, (_, i) => rect(LINEUP_ROWS_Y + i * LINEUP_ROW_H, LINEUP_ROW_H)),
    ),
    enemyLabel: rect(ENEMY_LABEL_Y, LABEL_H),
    enemyRows: Object.freeze(enemyRows),
    intentLabel: rect(intentLabelY, LABEL_H),
    intentChoices: rect(intentChoicesY, CHOICES_H),
    battleTurn: rect(battleTurnY, SLIDER_H),
    castleHp: rect(castleHpY, LABEL_H),
    castleButtons: Object.freeze({
      one: rect(castleButtonsY, BUTTON_H, 0, HALF_W),
      full: rect(castleButtonsY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
    }),
    enemyHp: rect(enemyHpY, LABEL_H),
    enemyButtons: Object.freeze({
      one: rect(enemyButtonsY, BUTTON_H, 0, HALF_W),
      full: rect(enemyButtonsY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
    }),
    enemyPartButtons: Object.freeze({
      child: rect(enemyPartButtonsY, BUTTON_H, 0, HALF_W),
      parent: rect(enemyPartButtonsY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
    }),
    enemyMinionButtons: Object.freeze({
      add: rect(enemyMinionButtonsY, BUTTON_H, 0, HALF_W),
      clear: rect(enemyMinionButtonsY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
    }),
    enemyStockButtons: Object.freeze({
      add: rect(enemyStockButtonsY, BUTTON_H, 0, HALF_W),
      clear: rect(enemyStockButtonsY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
    }),
    enemySiegeButtons: Object.freeze({
      spawn: rect(enemySiegeButtonsY, BUTTON_H, 0, HALF_W),
      fire: rect(enemySiegeButtonsY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
      hpOne: rect(enemySiegeButtons2Y, BUTTON_H, 0, HALF_W),
    }),
    upgradeLabel: rect(upgradeLabelY, LABEL_H),
    upgradeButtons: Object.freeze({
      offer: rect(upgradeButtonsY, BUTTON_H, 0, HALF_W),
      clear: rect(upgradeButtonsY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
      actBuff: rect(upgradeButtons2Y, BUTTON_H, 0, HALF_W),
    }),
    upgradeAddButtons: Object.freeze(upgradeAddButtons),
    jokerLabel: rect(jokerLabelY, LABEL_H),
    jokerButtons: Object.freeze(jokerButtons),
    heroLabel: rect(heroLabelY, LABEL_H),
    heroUnlockAll: rect(heroUnlockAllY, BUTTON_H, 0, HALF_W),
    heroRows: Object.freeze(heroRows),
    fpsCheckbox: rect(fpsCheckY, CHECK_H),
    fpsValue: rect(fpsValueY, LABEL_H),
    bakeCheckbox: rect(bakeCheckY, CHECK_H),
    ruleTop: bakeCheckY + CHECK_H + GAP,
  });
}

/**
 * ルールの値の並び（元に戻すボタン・組の見出し・スライダー）の矩形を、組ごとの項目の数から求める。
 * `ruleTop`（`createDebugLayout` の値。焼き付けのチェックボックスの下）から積む。
 * 大きさの定数は試遊で決め直す値の定数から計算する。
 * @param {number} ruleTop 並びの始まりの y（元に戻すボタンの y）
 * @param {number[]} groupSizes 組ごとの項目の数
 * @returns {Readonly<{
 *   resetButton: object,
 *   groups: ReadonlyArray<Readonly<{ heading: object, sliders: ReadonlyArray<object> }>>
 * }>} 矩形は領域の中身の左上が原点
 */
export function debugRuleLayout(ruleTop, groupSizes) {
  const resetButton = rect(ruleTop, BUTTON_H);
  let y = resetButton.y + BUTTON_H;
  const groups = groupSizes.map((size) => {
    y += GAP;
    const heading = rect(y, LABEL_H);
    y += LABEL_H;
    const sliders = [];
    for (let i = 0; i < size; i += 1) {
      if (i > 0) y += GAP;
      sliders.push(rect(y, SLIDER_H));
      y += SLIDER_H;
    }
    return Object.freeze({ heading, sliders: Object.freeze(sliders) });
  });
  return Object.freeze({ resetButton, groups: Object.freeze(groups) });
}

/**
 * FPS の表示の隅（Engine.fpsPosition に渡す。14章）。試遊で決め直す値。
 * 上の2つの隅は最上部の HP の数字と重なるので下の隅（左）にする。
 * @type {string}
 */
export const DEBUG_FPS_POSITION = 'bottom-left';
