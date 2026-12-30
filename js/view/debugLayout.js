/**
 * 責務: DEBUG タブの切り替えの行・カテゴリごとの領域（全カテゴリで同じ矩形）と中の部品の位置・大きさ、FPS の表示の隅を値で持ち、
 * 敵・強化・山札の数と英雄ごとの経験値の段の有無からカテゴリごとの配置を、ルールの値の並びの矩形を項目の数から求める。座標は論理座標。import は menuLayout.js の MENU_LAYOUT だけ。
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

/** カテゴリの切り替えの行の高さ。試遊で決め直す値。 @type {number} */
const SWITCH_H = BUTTON_H;
/** 切り替えの行の「←」「→」の幅。試遊で決め直す値。 @type {number} */
const ARROW_W = 88;

/** 切り替えの行の矩形（窓の内側の原点。クレジットの領域の上端。スクロールしないので全幅）。 */
const SWITCHER = Object.freeze({
  prev: Object.freeze({ x: MENU_LAYOUT.creditArea.x, y: MENU_LAYOUT.creditArea.y, width: ARROW_W, height: SWITCH_H }),
  name: Object.freeze({
    x: MENU_LAYOUT.creditArea.x + ARROW_W + BUTTON_GAP,
    y: MENU_LAYOUT.creditArea.y,
    width: MENU_LAYOUT.creditArea.width - (ARROW_W + BUTTON_GAP) * 2,
    height: SWITCH_H,
  }),
  next: Object.freeze({
    x: MENU_LAYOUT.creditArea.x + MENU_LAYOUT.creditArea.width - ARROW_W,
    y: MENU_LAYOUT.creditArea.y,
    width: ARROW_W,
    height: SWITCH_H,
  }),
});
/** カテゴリの領域（切り替えの行の下から内側の下の余白まで。全カテゴリで同じ矩形）。 */
const AREA = Object.freeze({
  x: MENU_LAYOUT.creditArea.x,
  y: MENU_LAYOUT.creditArea.y + SWITCH_H + GAP,
  width: MENU_LAYOUT.creditArea.width,
  height: MENU_LAYOUT.creditArea.height - SWITCH_H - GAP,
});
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

/** 先の並びの一覧の行の数。試遊で決め直す値。 @type {number} */
const LINEUP_ROWS = 20;
/** 先の並びの一覧の1行の高さ（行の間は空けない）。試遊で決め直す値。 @type {number} */
const LINEUP_ROW_H = 56;
/** 敵の選択肢の1段に並べる数。試遊で決め直す値。 @type {number} */
const ENEMY_COLS = 2;

/**
 * DEBUG タブの配置（凍結。試遊で決め直す値）。`area`（カテゴリの領域。全カテゴリで同じ矩形）と `switcher`（切り替えの行）は
 * 窓の内側の原点から、カテゴリごとの項目の矩形は、そのカテゴリの領域の中身の左上が原点で y = 0 から積む。どれも `addSlider` などにそのまま広げて渡せる。
 * カテゴリの項目名（`progress`・`enemy`・`own`・`upgrades`・`heroes`・`display`）は、`js/scenes/debugCategory.js` の `DEBUG_CATEGORIES` の識別子と同じ
 * （`js/view/` から `js/scenes/` は import しないので、ここでそろえる）。`rules` はルールの値の数で変わるので `debugRuleLayout` で求め、項目を持たない。
 * `enemy.enemyRows` は敵の切り替えの段（上から順）で、`from`〜`to`（`to` は含まない）がその段に並ぶ敵の番号の範囲。
 * 最後の段が `ENEMY_COLS` に満たないときは、その数ぶんの幅にする。
 * `enemy` の `enemyHp` は `battleTurn` の下。`own` の `castleHp` は修理の兵のスライダーの下、`jokerLabel` は城の HP のボタンの下。
 * `upgrades.upgradeAddButtons` は強化の種類ごとの「取る」（1段に `UPGRADE_COLS` 個ずつ。今は1つずつで幅は全幅）。
 * `heroes.heroRest`（英雄の休みの有無のボタン）は「全部解放」（`heroUnlockAll`）の右の空き（同じ段の右半分）。
 * `heroes.clearReward`（クリアの報酬を出すボタン）は「全部解放」の段の下の段の左半分。
 * `heroes.heroPowerLabel` は「クリアの報酬を出す」の段の下の見出し、`heroes.heroPowerButtons` はそのすぐ下の3等分の幅の強さのボタン。
 * `heroes.heroRows` は英雄ごとに `label`＝全幅の状態の行、その下に `toggle`・`levelDown`・`levelUp`＝3等分の幅のボタン。
 * 経験値の段がある英雄だけ、ボタンの下の段に `expValue`＝左半分の経験値の表示、`expUp`＝右半分の「経験値 ＋1」を持つ（ほかの英雄は `null`）。
 * @typedef {Readonly<{
 *   area: Readonly<{ x: number, y: number, width: number, height: number }>,
 *   switcher: Readonly<{ prev: object, name: object, next: object }>,
 *   progress: Readonly<{
 *     stageLabel: object, actButtons: ReadonlyArray<object>, stageButtons: ReadonlyArray<object>,
 *     lineupIntroButton: object, lineupLabel: object, lineupRows: ReadonlyArray<object>
 *   }>,
 *   enemy: Readonly<{
 *     enemyLabel: object,
 *     enemyRows: ReadonlyArray<Readonly<{ rect: object, from: number, to: number }>>,
 *     intentLabel: object, intentChoices: object, battleTurn: object,
 *     enemyHp: object, enemyButtons: Readonly<{ one: object, full: object }>,
 *     enemyPartButtons: Readonly<{ child: object, parent: object }>,
 *     enemyMinionButtons: Readonly<{ add: object, clear: object }>,
 *     enemyStockButtons: Readonly<{ add: object, clear: object }>,
 *     enemySiegeButtons: Readonly<{ spawn: object, fire: object, hpOne: object }>,
 *     enemyLegionButtons: Readonly<{ add: object, clear: object }>,
 *     enemyRevengeButtons: Readonly<{ add: object, clear: object }>,
 *     enemyMeteorButtons: Readonly<{ reduce: object, clear: object }>,
 *     enemyStudyButtons: Readonly<{ add: ReadonlyArray<object>, clear: object }>,
 *     enemyEmberButtons: Readonly<{ add: ReadonlyArray<object>, clear: object }>
 *   }>,
 *   own: Readonly<{
 *     troopNote: object,
 *     troopSliders: Readonly<{ attack: object, defense: object, heal: object }>,
 *     castleHp: object, castleButtons: Readonly<{ one: object, full: object }>,
 *     jokerLabel: object, jokerButtons: ReadonlyArray<object>
 *   }>,
 *   upgrades: Readonly<{
 *     upgradeLabel: object, upgradeButtons: Readonly<{ offer: object, clear: object, actBuff: object }>,
 *     upgradeAddButtons: ReadonlyArray<object>
 *   }>,
 *   heroes: Readonly<{
 *     heroLabel: object, heroUnlockAll: object, heroRest: object, clearReward: object,
 *     heroPowerLabel: object, heroPowerButtons: ReadonlyArray<object>,
 *     heroRows: ReadonlyArray<Readonly<{
 *       label: object, toggle: object, levelDown: object, levelUp: object, expValue: object|null, expUp: object|null
 *     }>>
 *   }>,
 *   display: Readonly<{ fpsCheckbox: object, fpsValue: object, bakeCheckbox: object }>
 * }>} DebugLayout
 */

/**
 * 敵の数・強化の種類の数・山札の数・英雄ごとの経験値の段の有無から、DEBUG タブの配置（切り替えの行・カテゴリの領域・カテゴリごとの項目）を求める。
 * @param {number} enemyCount 敵の種類の数
 * @param {number} upgradeCount 強化の種類の数
 * @param {number} deckCount 山札の数（ジョーカーのボタンの数）
 * @param {ReadonlyArray<boolean>} heroExpRows 英雄ごとに経験値の段があるか（英雄の行の順。長さが英雄の行の数）
 * @returns {DebugLayout} 配置
 */
export function createDebugLayout(enemyCount, upgradeCount, deckCount, heroExpRows) {
  // 進行
  const actButtonsY = LABEL_H;
  const stageButtonsY = actButtonsY + BUTTON_H + GAP;
  const lineupIntroY = stageButtonsY + BUTTON_H + GAP;
  const lineupLabelY = lineupIntroY + BUTTON_H + GAP;
  const lineupRowsY = lineupLabelY + LABEL_H;
  const progress = Object.freeze({
    stageLabel: rect(0, LABEL_H),
    actButtons: Object.freeze(
      [0, 1, 2].map((i) => rect(actButtonsY, BUTTON_H, i * (THIRD_W + BUTTON_GAP), THIRD_W)),
    ),
    stageButtons: Object.freeze(
      [0, 1, 2, 3].map((i) => rect(stageButtonsY, BUTTON_H, i * (QUARTER_W + BUTTON_GAP), QUARTER_W)),
    ),
    lineupIntroButton: rect(lineupIntroY, BUTTON_H, 0, HALF_W),
    lineupLabel: rect(lineupLabelY, LABEL_H),
    lineupRows: Object.freeze(
      Array.from({ length: LINEUP_ROWS }, (_, i) => rect(lineupRowsY + i * LINEUP_ROW_H, LINEUP_ROW_H)),
    ),
  });

  // 敵
  const enemyChoicesY = LABEL_H;
  const rowCount = Math.max(1, Math.ceil(enemyCount / ENEMY_COLS));
  const enemyRows = [];
  for (let r = 0; r < rowCount; r += 1) {
    const from = r * ENEMY_COLS;
    const to = Math.min(enemyCount, from + ENEMY_COLS);
    const width = (ROW_W * (to - from)) / ENEMY_COLS;
    enemyRows.push(Object.freeze({
      rect: rect(enemyChoicesY + r * (CHOICES_H + GAP), CHOICES_H, 0, to - from > 0 ? width : ROW_W),
      from,
      to,
    }));
  }
  const enemyEndY = enemyChoicesY + rowCount * CHOICES_H + (rowCount - 1) * GAP;
  /** 次の行動の見出しの y。 */
  const intentLabelY = enemyEndY + GAP;
  /** 次の行動の選択肢の列の y（見出しのすぐ下）。 */
  const intentChoicesY = intentLabelY + LABEL_H;
  /** 戦闘のターンの番号のスライダーの y（次の行動の選択肢の下）。 */
  const battleTurnY = intentChoicesY + CHOICES_H + GAP;
  /** 敵の HP の表示の y。 */
  const enemyHpY = battleTurnY + SLIDER_H + GAP;
  /** 敵の HP のボタンの y（表示のすぐ下）。 */
  const enemyButtonsY = enemyHpY + LABEL_H;
  /** 子を 0 にする・親を 0 にするボタンの y（敵の HP のボタンの下）。 */
  const enemyPartButtonsY = enemyButtonsY + BUTTON_H + GAP;
  /** 「子・亡者 +5」「子・亡者を 0 にする」のボタンの y（子を 0 にする・親を 0 にするの下）。 */
  const enemyMinionButtonsY = enemyPartButtonsY + BUTTON_H + GAP;
  /** 溜め +5・溜めを 0 にするボタンの y（子・亡者のボタンの下）。 */
  const enemyStockButtonsY = enemyMinionButtonsY + BUTTON_H + GAP;
  /** 兵器のボタン（兵器を出す・このターン発動にする。2段目に兵器の HP を 1 にする）の1段目の y（溜めのボタンの下）。 */
  const enemySiegeButtonsY = enemyStockButtonsY + BUTTON_H + GAP;
  /** 兵器のボタンの2段目の y。 */
  const enemySiegeButtons2Y = enemySiegeButtonsY + BUTTON_H + GAP;
  /** 軍勢 +10・軍勢を 0 にするボタンの y（兵器のボタンの2段目の下）。 */
  const enemyLegionButtonsY = enemySiegeButtons2Y + BUTTON_H + GAP;
  /** 復讐の溜まり +5・復讐の溜まりを 0 にするボタンの y（軍勢のボタンの下）。 */
  const enemyRevengeButtonsY = enemyLegionButtonsY + BUTTON_H + GAP;
  /** 「メテオの量 −10」「メテオの量を 0 にする」のボタンの y（復讐の溜まりのボタンの下）。 */
  const enemyMeteorButtonsY = enemyRevengeButtonsY + BUTTON_H + GAP;
  /** 行動の数を足すボタン（種類ごと。3等分の幅）の段の y（メテオの量のボタンの下）。 */
  const enemyStudyButtonsY = enemyMeteorButtonsY + BUTTON_H + GAP;
  /** 行動の数を全部 0 にするボタンの段の y。 */
  const enemyStudyClearY = enemyStudyButtonsY + BUTTON_H + GAP;
  /** 持ち場の火を足すボタン（剣・盾・修理。3等分の幅）の段の y（行動の数を 0 にするボタンの下）。 */
  const enemyEmberButtonsY = enemyStudyClearY + BUTTON_H + GAP;
  /** 火を全部消すボタンの段の y。 */
  const enemyEmberClearY = enemyEmberButtonsY + BUTTON_H + GAP;
  const enemy = Object.freeze({
    enemyLabel: rect(0, LABEL_H),
    enemyRows: Object.freeze(enemyRows),
    intentLabel: rect(intentLabelY, LABEL_H),
    intentChoices: rect(intentChoicesY, CHOICES_H),
    battleTurn: rect(battleTurnY, SLIDER_H),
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
    enemyLegionButtons: Object.freeze({
      add: rect(enemyLegionButtonsY, BUTTON_H, 0, HALF_W),
      clear: rect(enemyLegionButtonsY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
    }),
    enemyRevengeButtons: Object.freeze({
      add: rect(enemyRevengeButtonsY, BUTTON_H, 0, HALF_W),
      clear: rect(enemyRevengeButtonsY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
    }),
    enemyMeteorButtons: Object.freeze({
      reduce: rect(enemyMeteorButtonsY, BUTTON_H, 0, HALF_W),
      clear: rect(enemyMeteorButtonsY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
    }),
    enemyStudyButtons: Object.freeze({
      add: Object.freeze(
        [0, 1, 2].map((i) => rect(enemyStudyButtonsY, BUTTON_H, i * (THIRD_W + BUTTON_GAP), THIRD_W)),
      ),
      clear: rect(enemyStudyClearY, BUTTON_H, 0, HALF_W),
    }),
    enemyEmberButtons: Object.freeze({
      add: Object.freeze(
        [0, 1, 2].map((i) => rect(enemyEmberButtonsY, BUTTON_H, i * (THIRD_W + BUTTON_GAP), THIRD_W)),
      ),
      clear: rect(enemyEmberClearY, BUTTON_H, 0, HALF_W),
    }),
  });

  // 自軍
  const attackY = LABEL_H + GAP;
  const defenseY = attackY + SLIDER_H + GAP;
  const healY = defenseY + SLIDER_H + GAP;
  /** 城の HP の表示の y（修理の兵のスライダーの下）。 */
  const castleHpY = healY + SLIDER_H + GAP;
  /** 城の HP のボタンの y（表示のすぐ下）。 */
  const castleButtonsY = castleHpY + LABEL_H;
  /** ジョーカーの見出しの y（城の HP のボタンの下）。 */
  const jokerLabelY = castleButtonsY + BUTTON_H + GAP;
  /** ジョーカーのボタンの y（見出しのすぐ下）。 */
  const jokerButtonsY = jokerLabelY + LABEL_H;
  const jokerCols = Math.max(1, deckCount);
  const jokerW = (ROW_W - BUTTON_GAP * (jokerCols - 1)) / jokerCols;
  const jokerButtons = [];
  for (let i = 0; i < deckCount; i += 1) {
    jokerButtons.push(rect(jokerButtonsY, BUTTON_H, i * (jokerW + BUTTON_GAP), jokerW));
  }
  const own = Object.freeze({
    troopNote: rect(0, LABEL_H),
    troopSliders: Object.freeze({
      attack: rect(attackY, SLIDER_H),
      defense: rect(defenseY, SLIDER_H),
      heal: rect(healY, SLIDER_H),
    }),
    castleHp: rect(castleHpY, LABEL_H),
    castleButtons: Object.freeze({
      one: rect(castleButtonsY, BUTTON_H, 0, HALF_W),
      full: rect(castleButtonsY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
    }),
    jokerLabel: rect(jokerLabelY, LABEL_H),
    jokerButtons: Object.freeze(jokerButtons),
  });

  // 強化
  /** 3択を出す・すべて外すボタンの y（見出しのすぐ下）。 */
  const upgradeButtonsY = LABEL_H;
  /** ACT バフを出すボタン（2段目の左の半分）の y。 */
  const upgradeButtons2Y = upgradeButtonsY + BUTTON_H + GAP;
  /** 強化の「取る」ボタンの最初の段の y。 */
  const upgradeAddY = upgradeButtons2Y + BUTTON_H + GAP;
  const upgradeAddButtons = [];
  for (let i = 0; i < upgradeCount; i += 1) {
    const row = Math.floor(i / UPGRADE_COLS);
    const col = i % UPGRADE_COLS;
    upgradeAddButtons.push(rect(upgradeAddY + row * (BUTTON_H + GAP), BUTTON_H, col * (UPGRADE_W + BUTTON_GAP), UPGRADE_W));
  }
  const upgrades = Object.freeze({
    upgradeLabel: rect(0, LABEL_H),
    upgradeButtons: Object.freeze({
      offer: rect(upgradeButtonsY, BUTTON_H, 0, HALF_W),
      clear: rect(upgradeButtonsY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
      actBuff: rect(upgradeButtons2Y, BUTTON_H, 0, HALF_W),
    }),
    upgradeAddButtons: Object.freeze(upgradeAddButtons),
  });

  // 英雄
  /** 全部解放のボタンの y（見出しのすぐ下）。 */
  const heroUnlockAllY = LABEL_H;
  /** クリアの報酬を出すボタンの y（全部解放の段の下）。 */
  const clearRewardY = heroUnlockAllY + BUTTON_H + GAP;
  /** 今の遊びの強さの見出しの y（クリアの報酬を出すボタンの下）。 */
  const heroPowerLabelY = clearRewardY + BUTTON_H + GAP;
  /** 強さのボタンの y（見出しのすぐ下）。 */
  const heroPowerButtonsY = heroPowerLabelY + LABEL_H;
  /** 英雄の最初の行の上端の y。 */
  const heroRowsY = heroPowerButtonsY + BUTTON_H + GAP;
  const heroRows = [];
  /** 次の英雄の行の上端の y（経験値の段がある行の次は、その段の分だけ下がる）。 */
  let top = heroRowsY;
  for (const hasExp of heroExpRows) {
    const buttonsY = top + LABEL_H;
    const expY = buttonsY + BUTTON_H + GAP;
    heroRows.push(Object.freeze({
      label: rect(top, LABEL_H),
      toggle: rect(buttonsY, BUTTON_H, 0, THIRD_W),
      levelDown: rect(buttonsY, BUTTON_H, THIRD_W + BUTTON_GAP, THIRD_W),
      levelUp: rect(buttonsY, BUTTON_H, (THIRD_W + BUTTON_GAP) * 2, THIRD_W),
      expValue: hasExp ? rect(expY, BUTTON_H, 0, HALF_W) : null,
      expUp: hasExp ? rect(expY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W) : null,
    }));
    top = hasExp ? expY + BUTTON_H + GAP : expY;
  }
  const heroes = Object.freeze({
    heroLabel: rect(0, LABEL_H),
    heroUnlockAll: rect(heroUnlockAllY, BUTTON_H, 0, HALF_W),
    heroRest: rect(heroUnlockAllY, BUTTON_H, HALF_W + BUTTON_GAP, HALF_W),
    clearReward: rect(clearRewardY, BUTTON_H, 0, HALF_W),
    heroPowerLabel: rect(heroPowerLabelY, LABEL_H),
    heroPowerButtons: Object.freeze(
      [0, 1, 2].map((i) => rect(heroPowerButtonsY, BUTTON_H, i * (THIRD_W + BUTTON_GAP), THIRD_W)),
    ),
    heroRows: Object.freeze(heroRows),
  });

  // 表示
  /** FPS の値の y。 */
  const fpsValueY = CHECK_H + GAP;
  /** 「焼き付けで描く」のチェックボックスの y（FPS の値のすぐ下）。 */
  const bakeCheckY = fpsValueY + LABEL_H + GAP;
  const display = Object.freeze({
    fpsCheckbox: rect(0, CHECK_H),
    fpsValue: rect(fpsValueY, LABEL_H),
    bakeCheckbox: rect(bakeCheckY, CHECK_H),
  });

  return Object.freeze({ area: AREA, switcher: SWITCHER, progress, enemy, own, upgrades, heroes, display });
}

/**
 * ルールの値の並び（元に戻すボタン・組の見出し・スライダー）の矩形を、組ごとの項目の数から求める。
 * 領域の中身の左上（y = 0）から、元に戻すボタン → 組ごとの見出しとスライダーの順に積む。
 * 大きさの定数は試遊で決め直す値の定数から計算する。
 * @param {number[]} groupSizes 組ごとの項目の数
 * @returns {Readonly<{
 *   resetButton: object,
 *   groups: ReadonlyArray<Readonly<{ heading: object, sliders: ReadonlyArray<object> }>>
 * }>} 矩形は領域の中身の左上が原点
 */
export function debugRuleLayout(groupSizes) {
  const resetButton = rect(0, BUTTON_H);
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
