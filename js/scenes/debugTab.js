/**
 * 責務: DEBUG タブ（MenuTab）を作り、領域の部品を盤面のデバッグの口（BoardDebug）と FPS の表示につなぐ。
 * ステージの表示（ACT N / STAGE M）の下に ACT のボタンの段とステージのボタン・始まりの場面を出すボタン、その下に先の並びの一覧、強化の段・英雄の段（英雄の記録の口 heroStore.js につなぐ。その回の英雄は変えない）・FPS の下に焼き付けで描くかのチェックボックス（troopBakes.js の設定）とルールの値の並びを足す。ルール層は import しない。
 */
import { Engine } from 'oz';
import { addRuleSliders } from './debugRuleSliders.js';
import { recordedHeroRows, recordedHeroRaises, setRecordedHeroUnlocked, setRecordedHeroLevel, unlockAllRecordedHeroes } from './heroStore.js';
import { createDebugLayout, DEBUG_FPS_POSITION } from '../view/debugLayout.js';
import { heroLevelText } from '../view/heroText.js';
import { DEBUG_TEXT, debugHeroRowText, jokerDeckText, lineupRowText, debugStageText, intentChoiceText, hpText, fpsText, stageStepText, upgradeAddText, minionAddText, stockAddText } from '../view/debugText.js';
import { upgradeTextOf } from '../view/upgradeText.js';
import { troopBakesEnabled, setTroopBakesEnabled } from '../view/troopBakes.js';

/**
 * 兵の数のスライダーの範囲。上限 99 は目安の値で、強化（札の +◯・コンボ・自動兵士・精鋭の上振れ）で超えうる
 * （超えた値はつまみが端に描かれ、数は値のまま）。数を変えると、そのゲージの精鋭はなくなる
 * （スライダーを今の値のままにしたときは何も変わらず、精鋭も消えない）。
 * `config.js` の値（数字の範囲・束の補正・行動回数・力こぶの換算・4スートそろいの量 `allSuitsBonus`・自動兵士の強化）を変えたら見直す。
 * DEBUG タブのスライダーの範囲で、ルールの値ではない。
 * @type {Readonly<{ min: number, max: number, step: number }>}
 */
export const TROOP_SLIDER = Object.freeze({ min: 0, max: 99, step: 1 });

/**
 * 戦闘のターンの番号のスライダーの範囲。DEBUG タブのスライダーの範囲で、ルールの値ではない。
 * 激昂（始まるターンのスライダーの上限 30 まで動かしても、10 ターン先まで試せる範囲）。41 ターン目以降へ進んだときは、つまみが端に描かれ数字は値のまま出る。
 * `config.js` の `rage` を変えたら見直す。
 * @type {Readonly<{ min: number, max: number, step: number }>}
 */
export const TURN_SLIDER = Object.freeze({ min: 1, max: 40, step: 1 });

/**
 * 「1 にする」ボタンの HP の値。
 * @type {number}
 */
export const HP_LOW = 1;

/**
 * ステージを移るボタンの移る数（`createDebugLayout` の `stageButtons` の順。今の ACT の中で動く）。DEBUG タブのボタンで、ルールの値ではない。
 * @type {readonly number[]}
 */
const STAGE_STEPS = Object.freeze([-5, -1, 1, 5]);

/**
 * ACT を移るボタンの移る数（`createDebugLayout` の `actButtons` の先頭から順。その次の1つは「ボスへ」）。DEBUG タブのボタンで、ルールの値ではない。
 * @type {readonly number[]}
 */
const ACT_STEPS = Object.freeze([-1, 1]);

/**
 * 「子・亡者 +5」ボタン1回で足す子の数。DEBUG タブのボタンで、ルールの値ではない。試遊で決め直す値。
 * @type {number}
 */
const MINION_STEP = 5;

/**
 * 「溜め +5」ボタン1回で足す溜めの量。DEBUG タブのボタンで、ルールの値ではない。試遊で決め直す値。
 * @type {number}
 */
const STOCK_STEP = 5;

/** 兵のスライダーを足す種類の並び（`createDebugLayout` の `troopSliders` の項目の順）。 */
const TROOP_KINDS = Object.freeze(['attack', 'defense', 'heal']);

/**
 * HP の表示と「1 にする」「満タンにする」のボタンを足す。
 * @param {object} area スクロールする領域のオブジェクト
 * @param {object} spec 配置・文字・操作の口
 * @param {{ x: number, y: number, width: number, height: number }} spec.value 表示の矩形
 * @param {{ one: object, full: object }} spec.buttons ボタンの矩形
 * @param {string} spec.label 表示の項目名
 * @param {() => { hp: number, maxHp: number }} spec.target HP を持つものを返す（読むだけ）
 * @param {(hp: number) => void} spec.setHp HP を指定する操作の口
 * @returns {void}
 */
function addHpControls(area, { value, buttons, label, target, setHp }) {
  area.addValue({
    ...value,
    label,
    read: target,
    format: (t) => hpText(t.hp, t.maxHp),
  });
  area.addButton({
    ...buttons.one,
    label: DEBUG_TEXT.hpToOne,
    onPress: () => setHp(HP_LOW),
  });
  area.addButton({
    ...buttons.full,
    label: DEBUG_TEXT.hpToFull,
    onPress: () => setHp(target().maxHp),
  });
}

/**
 * DEBUG タブの中身を足す。FPS の下に「焼き付けで描く」のチェックボックス（troopBakes.js の設定につなぐ）、
 * 最後にルールの値の並び（debugRuleSliders.js）を足す。
 * ステージの表示は `debugStageText(debug.stagePlace())`、ACT のボタンの段は「ACT −1」「ACT +1」「ボスへ」で、ステージのボタンは今の ACT の中で動く。「始まりの場面を出す」は `debug.replayLineup()` の後に窓を閉じる。
 * 兵の数の見出しは、兵が動いている間は変えられないと知らせる文字になる。先の並びの一覧の1行は `lineupRowText(debug.stageLineupRow(i))` の文字で、描くたびに読むだけ。
 * ジョーカーの段（見出しと、山札の並びの順にスートごとの「〜へ」ボタン。押すと `debug.putJokerOnDeck(d)`）は強化の段の下・FPS のチェックボックスの上に足す。
 * 英雄の段（見出し・「全部解放」・英雄ごとの状態の行と「解放する／未解放にする」「Lv −」「Lv ＋」）はジョーカーの段の下・FPS のチェックボックスの上に足す。
 * 変えるのは英雄の記録だけ（次のプレイから効く。その回の英雄 `game.hero` は変えない。デバッグなので保存しない）。初めの英雄は未解放にできない（押せない）。
 * 敵の選択肢の列は、敵の数に応じた段ごとに足す。強化の「{名前} を取る（今 N 回）」は強化の一覧から組み立てる（種類を足しても書き足さない）。
 * `Engine.fpsVisible`・`Engine.fpsPosition` への代入は FPS のチェックボックスの `write` の中だけ（ほかに `js/main.js` が起動の直後に `fpsVisible` を消す）。
 * @param {object} debug 盤面のデバッグの口（BoardDebug）
 * @param {object} tab addTabs が返したタブのオブジェクト
 * @param {() => void} close メニューの窓を閉じる関数（「3択を出す」が成り立ったとき・「始まりの場面を出す」を押したときに呼ぶ）
 * @returns {void}
 */
function buildDebugTab(debug, tab, close) {
  const heroIds = recordedHeroRows().map((row) => row.id);
  const layout = createDebugLayout(debug.enemyChoices().length, debug.upgradeIds().length, debug.deckSuits().length, heroIds.length);
  const area = tab.addScroll(layout.area);

  area.addValue({
    ...layout.troopNote,
    label: () => (debug.troopsLocked() ? DEBUG_TEXT.troopsLocked : DEBUG_TEXT.troopsHeading),
    read: () => '',
  });
  for (const kind of TROOP_KINDS) {
    area.addSlider({
      ...layout.troopSliders[kind],
      label: DEBUG_TEXT.troops[kind],
      min: TROOP_SLIDER.min,
      max: TROOP_SLIDER.max,
      step: TROOP_SLIDER.step,
      read: () => debug.troopCount(kind),
      write: (v) => debug.setTroops(kind, v),
    });
  }

  area.addValue({
    ...layout.stageLabel,
    label: DEBUG_TEXT.stage,
    read: () => debug.stagePlace(),
    format: debugStageText,
  });
  ACT_STEPS.forEach((delta, i) => {
    area.addButton({
      ...layout.actButtons[i],
      label: delta < 0 ? DEBUG_TEXT.actPrev : DEBUG_TEXT.actNext,
      onPress: () => debug.moveAct(delta),
    });
  });
  area.addButton({
    ...layout.actButtons[ACT_STEPS.length],
    label: DEBUG_TEXT.toBoss,
    onPress: () => debug.moveToBoss(),
  });
  STAGE_STEPS.forEach((delta, i) => {
    area.addButton({
      ...layout.stageButtons[i],
      label: stageStepText(delta),
      onPress: () => debug.moveStage(delta),
    });
  });

  area.addButton({
    ...layout.lineupIntroButton,
    label: DEBUG_TEXT.lineupIntro,
    onPress: () => {
      debug.replayLineup();
      close();
    },
  });

  area.addValue({ ...layout.lineupLabel, label: DEBUG_TEXT.lineup, read: () => '' });
  layout.lineupRows.forEach((r, i) => {
    area.addValue({ ...r, label: () => lineupRowText(debug.stageLineupRow(i)), read: () => '' });
  });

  area.addValue({ ...layout.enemyLabel, label: DEBUG_TEXT.enemy, read: () => '' });
  const enemies = debug.enemyChoices();
  for (const row of layout.enemyRows) {
    area.addChoices({
      ...row.rect,
      choices: enemies.slice(row.from, row.to).map((e) => ({ label: e.name, value: e.typeId })),
      read: () => debug.enemyTypeId(),
      write: (v) => debug.switchEnemy(v),
    });
  }

  area.addValue({ ...layout.intentLabel, label: DEBUG_TEXT.intent, read: () => '' });
  const slots = Array.from({ length: debug.intentSlotCount() }, (_, i) => i);
  area.addChoices({
    ...layout.intentChoices,
    choices: slots.map((i) => ({
      label: () => {
        const id = debug.intentChoiceAt(i);
        return id === null ? DEBUG_TEXT.noChoice : intentChoiceText(id);
      },
      value: i,
    })),
    read: () => debug.selectedIntentSlot(),
    write: (i) => debug.chooseIntentSlot(i),
  });

  area.addSlider({
    ...layout.battleTurn,
    label: DEBUG_TEXT.battleTurn,
    min: TURN_SLIDER.min,
    max: TURN_SLIDER.max,
    step: TURN_SLIDER.step,
    read: () => debug.battleTurn(),
    write: (v) => debug.setBattleTurn(v),
  });

  addHpControls(area, {
    value: layout.castleHp,
    buttons: layout.castleButtons,
    label: DEBUG_TEXT.castleHp,
    target: () => debug.castle(),
    setHp: (hp) => debug.setCastleHp(hp),
  });
  addHpControls(area, {
    value: layout.enemyHp,
    buttons: layout.enemyButtons,
    label: DEBUG_TEXT.enemyHp,
    target: () => debug.enemy(),
    setHp: (hp) => debug.setEnemyHp(hp),
  });
  area.addButton({
    ...layout.enemyPartButtons.child,
    label: DEBUG_TEXT.childToZero,
    onPress: () => debug.zeroEnemyChild(),
  });
  area.addButton({
    ...layout.enemyPartButtons.parent,
    label: DEBUG_TEXT.parentToZero,
    onPress: () => debug.zeroEnemyParent(),
  });
  area.addButton({
    ...layout.enemyMinionButtons.add,
    label: minionAddText(MINION_STEP),
    onPress: () => debug.addEnemyMinions(MINION_STEP),
  });
  area.addButton({
    ...layout.enemyMinionButtons.clear,
    label: DEBUG_TEXT.minionClear,
    onPress: () => debug.clearEnemyMinions(),
  });

  area.addButton({
    ...layout.enemyStockButtons.add,
    label: stockAddText(STOCK_STEP),
    onPress: () => debug.addEnemyStock(STOCK_STEP),
  });
  area.addButton({
    ...layout.enemyStockButtons.clear,
    label: DEBUG_TEXT.stockClear,
    onPress: () => debug.clearEnemyStock(),
  });

  area.addButton({
    ...layout.enemySiegeButtons.spawn,
    label: DEBUG_TEXT.siegeSpawn,
    onPress: () => debug.spawnEnemySiege(),
  });
  area.addButton({
    ...layout.enemySiegeButtons.fire,
    label: DEBUG_TEXT.siegeFire,
    onPress: () => debug.fireEnemySiegeNow(),
  });
  area.addButton({
    ...layout.enemySiegeButtons.hpOne,
    label: DEBUG_TEXT.siegeHpOne,
    onPress: () => debug.setEnemySiegeHpToOne(),
  });

  area.addValue({ ...layout.upgradeLabel, label: DEBUG_TEXT.upgrades, read: () => '' });
  area.addButton({
    ...layout.upgradeButtons.offer,
    label: DEBUG_TEXT.upgradeOffer,
    onPress: () => {
      if (debug.openUpgradeChoice()) close();
    },
  });
  area.addButton({
    ...layout.upgradeButtons.clear,
    label: DEBUG_TEXT.upgradeClear,
    onPress: () => debug.clearUpgrades(),
  });
  area.addButton({
    ...layout.upgradeButtons.actBuff,
    label: DEBUG_TEXT.actBuffOffer,
    onPress: () => {
      if (debug.openActBuff(recordedHeroRaises())) close();
    },
  });
  debug.upgradeIds().forEach((id, i) => {
    area.addButton({
      ...layout.upgradeAddButtons[i],
      label: () => upgradeAddText(upgradeTextOf(id).name, debug.upgradeCount(id)),
      onPress: () => debug.addUpgrade(id),
    });
  });

  area.addValue({ ...layout.jokerLabel, label: DEBUG_TEXT.joker, read: () => '' });
  debug.deckSuits().forEach((suit, d) => {
    area.addButton({
      ...layout.jokerButtons[d],
      label: jokerDeckText(suit),
      onPress: () => debug.putJokerOnDeck(d),
    });
  });

  area.addValue({ ...layout.heroLabel, label: DEBUG_TEXT.heroes, read: () => '' });
  area.addButton({
    ...layout.heroUnlockAll,
    label: DEBUG_TEXT.heroUnlockAll,
    onPress: () => unlockAllRecordedHeroes(),
  });
  heroIds.forEach((id, i) => {
    const rowOf = () => recordedHeroRows().find((r) => r.id === id);
    const heroRect = layout.heroRows[i];
    area.addValue({
      ...heroRect.label,
      label: () => {
        const row = rowOf();
        return debugHeroRowText(row.name, row.unlocked, heroLevelText(row.level, row.maxLevel));
      },
      read: () => '',
    });
    area.addButton({
      ...heroRect.toggle,
      label: () => (rowOf().unlocked ? DEBUG_TEXT.heroLock : DEBUG_TEXT.heroUnlock),
      enabled: () => {
        const row = rowOf();
        return row.lockable || !row.unlocked;
      },
      onPress: () => setRecordedHeroUnlocked(id, !rowOf().unlocked),
    });
    area.addButton({
      ...heroRect.levelDown,
      label: DEBUG_TEXT.heroLevelDown,
      onPress: () => setRecordedHeroLevel(id, rowOf().level - 1),
    });
    area.addButton({
      ...heroRect.levelUp,
      label: DEBUG_TEXT.heroLevelUp,
      onPress: () => setRecordedHeroLevel(id, rowOf().level + 1),
    });
  });

  area.addCheckbox({
    ...layout.fpsCheckbox,
    label: DEBUG_TEXT.fpsVisible,
    read: () => Engine.fpsVisible,
    write: (on) => {
      Engine.fpsPosition = DEBUG_FPS_POSITION;
      Engine.fpsVisible = on;
    },
  });
  area.addValue({
    ...layout.fpsValue,
    label: DEBUG_TEXT.fps,
    read: () => Engine.fps,
    format: fpsText,
  });

  area.addCheckbox({
    ...layout.bakeCheckbox,
    label: DEBUG_TEXT.bakedDrawing,
    read: () => troopBakesEnabled(),
    write: (on) => setTroopBakesEnabled(on),
  });

  addRuleSliders(area, debug, layout.ruleTop);
}

/**
 * DEBUG タブを作る。
 * @param {import('./boardDebug.js').BoardDebug} debug 盤面のデバッグの口
 * @returns {import('./MenuScene.js').MenuTab} 「DEBUG」タブ（名前と build）
 */
export function createDebugTab(debug) {
  return { label: DEBUG_TEXT.tab, build: (tab, close) => buildDebugTab(debug, tab, close) };
}
