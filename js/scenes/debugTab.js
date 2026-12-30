/**
 * 責務: DEBUG タブ（MenuTab）を作る。一番上にカテゴリの切り替えの行（debugCategory.js の選んでいるカテゴリを前後へ移す）、その下にカテゴリごとの領域を重ねて今のカテゴリだけを出す。
 * 部品を盤面のデバッグの口（BoardDebug）・英雄の記録の口（heroStore.js）・FPS の表示・焼き付けの設定（troopBakes.js）につなぐ。ルール層は import しない。
 */
import { Engine } from 'oz';
import { DEBUG_CATEGORIES, debugCategoryIndex, isDebugCategory, stepDebugCategory } from './debugCategory.js';
import { addRuleCategory } from './debugRuleSliders.js';
import { recordedHeroRows, recordedHeroRaises, setRecordedHeroUnlocked, setRecordedHeroLevel, addRecordedHeroExp, unlockAllRecordedHeroes } from './heroStore.js';
import { createDebugLayout, DEBUG_FPS_POSITION } from '../view/debugLayout.js';
import { heroLevelText } from '../view/heroText.js';
import { DEBUG_TEXT, debugCategoryText, debugHeroRowText, debugHeroExpText, debugHeroRestText, debugHeroPowerText, jokerDeckText, lineupRowText, debugStageText, intentChoiceText, hpText, fpsText, stageStepText, upgradeAddText, minionAddText, stockAddText, legionAddText, revengeAddText, meteorReduceText, studyAddText, emberAddText } from '../view/debugText.js';
import { upgradeNameText } from '../view/upgradeText.js';
import { troopBakesEnabled, setTroopBakesEnabled } from '../view/troopBakes.js';

/**
 * 兵の数のスライダーの範囲。上限 99 は目安の値で、強化（札の +◯・コンボ・自動兵士・精鋭の上振れ）で超えうる
 * （超えた値はつまみが端に描かれ、数は値のまま）。数を変えると、そのゲージの精鋭はなくなる
 * （スライダーを今の値のままにしたときは何も変わらず、精鋭も消えない）。
 * 定数の表（`js/master/constants.js`。数字の範囲・束の補正・行動回数・力こぶの換算・4スートそろいの量）と強化の値の表（`js/master/upgradeValues.js`。自動兵士の強化）の値を変えたら見直す。
 * DEBUG タブのスライダーの範囲で、ルールの値ではない。
 * @type {Readonly<{ min: number, max: number, step: number }>}
 */
export const TROOP_SLIDER = Object.freeze({ min: 0, max: 99, step: 1 });

/**
 * 戦闘のターンの番号のスライダーの範囲。DEBUG タブのスライダーの範囲で、ルールの値ではない。
 * 激昂（始まるターンのスライダーの上限 30 まで動かしても、10 ターン先まで試せる範囲）。41 ターン目以降へ進んだときは、つまみが端に描かれ数字は値のまま出る。
 * 定数の表（`js/master/constants.js`）の `rage_from_turn`・`rage_step_percent` を変えたら見直す。
 * @type {Readonly<{ min: number, max: number, step: number }>}
 */
export const TURN_SLIDER = Object.freeze({ min: 1, max: 40, step: 1 });

/**
 * 「1 にする」ボタンの HP の値。
 * @type {number}
 */
export const HP_LOW = 1;

/**
 * ステージを移るボタンの移る数（`createDebugLayout` の `progress.stageButtons` の順。今の ACT の中で動く）。DEBUG タブのボタンで、ルールの値ではない。
 * @type {readonly number[]}
 */
const STAGE_STEPS = Object.freeze([-5, -1, 1, 5]);

/**
 * ACT を移るボタンの移る数（`createDebugLayout` の `progress.actButtons` の先頭から順。その次の1つは「ボスへ」）。DEBUG タブのボタンで、ルールの値ではない。
 * @type {readonly number[]}
 */
const ACT_STEPS = Object.freeze([-1, 1]);

/**
 * 「子・亡者 +5」ボタン1回で足す子の数。DEBUG タブのボタンで、ルールの値ではない。試遊で決め直す値。
 * @type {number}
 */
const MINION_STEP = 5;

/**
 * 「溜め +5」「復讐の溜まり +5」ボタン1回で足す量。DEBUG タブのボタンで、ルールの値ではない。試遊で決め直す値。
 * @type {number}
 */
const STOCK_STEP = 5;

/**
 * 「軍勢 +10」ボタン1回で足す軍勢の人数。DEBUG タブのボタンで、ルールの値ではない。試遊で決め直す値。
 * @type {number}
 */
const LEGION_STEP = 10;

/**
 * 「メテオの量 −10」ボタン1回で減らすメテオの量。DEBUG タブのボタンで、ルールの値ではない。試遊で決め直す値。
 * @type {number}
 */
const METEOR_STEP = 10;

/** 兵のスライダーと火を足すボタンを足す種類の並び（`createDebugLayout` の `own.troopSliders` の項目と `enemy.enemyEmberButtons.add` の順）。 */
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
 * カテゴリの切り替えの行（「←」ボタン・カテゴリ名の表示・「→」ボタン）をタブに直接足す（スクロールしない）。
 * 選んでいるカテゴリを変えるのは「←」「→」の `onPress` の中（`stepDebugCategory`）だけ。カテゴリ名の表示の `label` は読むだけ。
 * @param {object} tab addTabs が返したタブのオブジェクト
 * @param {import('../view/debugLayout.js').DebugLayout['switcher']} switcher 切り替えの行の矩形
 * @returns {void}
 */
function addCategorySwitcher(tab, switcher) {
  tab.addButton({
    ...switcher.prev,
    label: DEBUG_TEXT.categoryPrev,
    onPress: () => stepDebugCategory(-1),
  });
  tab.addValue({
    ...switcher.name,
    label: () => debugCategoryText(DEBUG_CATEGORIES[debugCategoryIndex()], debugCategoryIndex(), DEBUG_CATEGORIES.length),
    read: () => '',
  });
  tab.addButton({
    ...switcher.next,
    label: DEBUG_TEXT.categoryNext,
    onPress: () => stepDebugCategory(1),
  });
}

/**
 * 「進行」カテゴリの部品（ステージの表示・ACT とステージのボタン・始まりの場面を出すボタン・先の並びの一覧）を足す。
 * 「始まりの場面を出す」は `debug.replayLineup()` の後に窓を閉じる。先の並びの一覧の1行は `lineupRowText(debug.stageLineupRow(i))` の文字で、描くたびに読むだけ。
 * @param {object} area このカテゴリのスクロールする領域のオブジェクト
 * @param {object} debug 盤面のデバッグの口（BoardDebug）
 * @param {import('../view/debugLayout.js').DebugLayout['progress']} layout 進行の配置
 * @param {() => void} close メニューの窓を閉じる関数
 * @returns {void}
 */
function addProgressItems(area, debug, layout, close) {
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
}

/**
 * 「敵」カテゴリの部品（敵の選択肢の列・次の行動・戦闘のターン・敵の HP・子と親・子・亡者・溜め・兵器・軍勢・復讐の溜まり・メテオの量・行動の数・持ち場の火のボタン）を足す。
 * 敵の選択肢の列は、敵の数に応じた段ごとに足す。
 * @param {object} area このカテゴリのスクロールする領域のオブジェクト
 * @param {object} debug 盤面のデバッグの口（BoardDebug）
 * @param {import('../view/debugLayout.js').DebugLayout['enemy']} layout 敵の配置
 * @returns {void}
 */
function addEnemyItems(area, debug, layout) {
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

  area.addButton({
    ...layout.enemyLegionButtons.add,
    label: legionAddText(LEGION_STEP),
    onPress: () => debug.addEnemyLegion(LEGION_STEP),
  });
  area.addButton({
    ...layout.enemyLegionButtons.clear,
    label: DEBUG_TEXT.legionClear,
    onPress: () => debug.clearEnemyLegion(),
  });

  area.addButton({
    ...layout.enemyRevengeButtons.add,
    label: revengeAddText(STOCK_STEP),
    onPress: () => debug.addEnemyRevenge(STOCK_STEP),
  });
  area.addButton({
    ...layout.enemyRevengeButtons.clear,
    label: DEBUG_TEXT.revengeClear,
    onPress: () => debug.clearEnemyRevenge(),
  });

  area.addButton({
    ...layout.enemyMeteorButtons.reduce,
    label: meteorReduceText(METEOR_STEP),
    onPress: () => debug.reduceEnemyMeteor(METEOR_STEP),
  });
  area.addButton({
    ...layout.enemyMeteorButtons.clear,
    label: DEBUG_TEXT.meteorClear,
    onPress: () => debug.clearEnemyMeteor(),
  });

  debug.studyKinds().forEach((kind, i) => {
    area.addButton({
      ...layout.enemyStudyButtons.add[i],
      label: studyAddText(kind),
      onPress: () => debug.addEnemyStudy(kind),
    });
  });
  area.addButton({
    ...layout.enemyStudyButtons.clear,
    label: DEBUG_TEXT.studyClear,
    onPress: () => debug.clearEnemyStudy(),
  });

  TROOP_KINDS.forEach((gauge, i) => {
    area.addButton({
      ...layout.enemyEmberButtons.add[i],
      label: emberAddText(gauge),
      onPress: () => debug.addEnemyEmbers(gauge),
    });
  });
  area.addButton({
    ...layout.enemyEmberButtons.clear,
    label: DEBUG_TEXT.emberClear,
    onPress: () => debug.clearEnemyEmbers(),
  });
}

/**
 * 「自軍」カテゴリの部品（兵の数の見出しと3本のスライダー・城の HP・ジョーカーの段）を足す。
 * 兵の数の見出しは、兵が動いている間は変えられないと知らせる文字になる。ジョーカーの段は、山札の並びの順にスートごとの「〜へ」ボタン（押すと `debug.putJokerOnDeck(d)`）。
 * @param {object} area このカテゴリのスクロールする領域のオブジェクト
 * @param {object} debug 盤面のデバッグの口（BoardDebug）
 * @param {import('../view/debugLayout.js').DebugLayout['own']} layout 自軍の配置
 * @returns {void}
 */
function addOwnItems(area, debug, layout) {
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

  addHpControls(area, {
    value: layout.castleHp,
    buttons: layout.castleButtons,
    label: DEBUG_TEXT.castleHp,
    target: () => debug.castle(),
    setHp: (hp) => debug.setCastleHp(hp),
  });

  area.addValue({ ...layout.jokerLabel, label: DEBUG_TEXT.joker, read: () => '' });
  debug.deckSuits().forEach((suit, d) => {
    area.addButton({
      ...layout.jokerButtons[d],
      label: jokerDeckText(suit),
      onPress: () => debug.putJokerOnDeck(d),
    });
  });
}

/**
 * 「強化」カテゴリの部品（見出し・3択を出す・強化をすべて外す・ACT バフを出す・強化ごとの「取る」）を足す。
 * 強化の「{名前} を取る（今 N 回）」は強化の一覧から組み立てる（種類を足しても書き足さない）。ACT バフ（★の付いた強化）の名前は「★1 …」と★が付く（`upgradeNameText`、★は `debug.upgradeStar`）。「3択を出す」「ACT バフを出す」は成り立ったときに窓を閉じる。
 * @param {object} area このカテゴリのスクロールする領域のオブジェクト
 * @param {object} debug 盤面のデバッグの口（BoardDebug）
 * @param {import('../view/debugLayout.js').DebugLayout['upgrades']} layout 強化の配置
 * @param {() => void} close メニューの窓を閉じる関数
 * @returns {void}
 */
function addUpgradeItems(area, debug, layout, close) {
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
      label: () => upgradeAddText(upgradeNameText(id, debug.upgradeStar(id)), debug.upgradeCount(id)),
      onPress: () => debug.addUpgrade(id),
    });
  });
}

/**
 * 「英雄」カテゴリの部品（見出し・「全部解放」・「英雄の休み: あり／なし」・「クリアの報酬を出す」・今の遊びの見習い勇者の強さのボタン・英雄ごとの状態の行と「解放する／未解放にする」「Lv −」「Lv ＋」。経験値で育つ英雄の行だけ、下の段に経験値の表示と「経験値 ＋1」）を足す。
 * 英雄の記録（heroStore.js）を変える操作は次のステージから効く（プレイ中の英雄 `game.heroes` は変えない。デバッグなので保存しない）。初めの英雄は未解放にできない（押せない）。
 * 「英雄の休み」のボタンは盤面のデバッグの口（`debug.setHeroRest`）を呼び、その文字は `debug.heroRest()` を描くたびに読む。
 * 「クリアの報酬を出す」は成り立ったときに窓を閉じる（上げられる英雄がいなければ何も起きない）。
 * 強さのボタンは記録ではなくプレイ中の英雄を盤面のデバッグの口（`debug.setHeroPower`）で変える（選べないときは押せない）。
 * @param {object} area このカテゴリのスクロールする領域のオブジェクト
 * @param {object} debug 盤面のデバッグの口（BoardDebug）
 * @param {import('../view/debugLayout.js').DebugLayout['heroes']} layout 英雄の配置
 * @param {string[]} heroIds 英雄の識別子の並び（`layout.heroRows` と同じ順）
 * @param {() => void} close メニューの窓を閉じる関数
 * @returns {void}
 */
function addHeroItems(area, debug, layout, heroIds, close) {
  area.addValue({ ...layout.heroLabel, label: DEBUG_TEXT.heroes, read: () => '' });
  area.addButton({
    ...layout.heroUnlockAll,
    label: DEBUG_TEXT.heroUnlockAll,
    onPress: () => unlockAllRecordedHeroes(),
  });
  area.addButton({
    ...layout.heroRest,
    label: () => debugHeroRestText(debug.heroRest()),
    onPress: () => debug.setHeroRest(!debug.heroRest()),
  });
  area.addButton({
    ...layout.clearReward,
    label: DEBUG_TEXT.clearRewardOffer,
    onPress: () => {
      if (debug.openClearReward(recordedHeroRaises())) close();
    },
  });
  area.addValue({ ...layout.heroPowerLabel, label: DEBUG_TEXT.heroPower, read: () => '' });
  debug.heroPowerChoices().forEach((power, i) => {
    area.addButton({
      ...layout.heroPowerButtons[i],
      label: debugHeroPowerText(power),
      enabled: () => debug.canSetHeroPower(),
      onPress: () => debug.setHeroPower(i),
    });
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
    if (heroRect.expValue === null) return;
    area.addValue({
      ...heroRect.expValue,
      label: () => {
        const { now, need } = rowOf().exp;
        return debugHeroExpText(now, need);
      },
      read: () => '',
    });
    area.addButton({
      ...heroRect.expUp,
      label: DEBUG_TEXT.heroExpAdd,
      enabled: () => rowOf().exp.need !== null,
      onPress: () => addRecordedHeroExp(id),
    });
  });
}

/**
 * 「表示」カテゴリの部品（FPS のチェックボックスと値・焼き付けで描くかのチェックボックス）を足す。
 * `Engine.fpsVisible`・`Engine.fpsPosition` への代入は FPS のチェックボックスの `write` の中だけ（ほかに `js/main.js` が起動の直後に `fpsVisible` を消す）。
 * 焼き付けのチェックボックスは troopBakes.js の設定につなぐ。
 * @param {object} area このカテゴリのスクロールする領域のオブジェクト
 * @param {import('../view/debugLayout.js').DebugLayout['display']} layout 表示の配置
 * @returns {void}
 */
function addDisplayItems(area, layout) {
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
}

/**
 * DEBUG タブの中身を足す。一番上にカテゴリの切り替えの行を足し、その下にカテゴリごとのスクロールする領域を同じ矩形に重ねて足す
 * （進行・敵・自軍・強化・英雄・表示は領域1つずつ。ルールは debugRuleSliders.js が敵の組ごとの領域を足す）。
 * 各領域の `visible` は `isDebugCategory(id)` を読むだけで、選んでいるカテゴリを変えるのは「←」「→」の `onPress` の中だけ。
 * 窓やタブは作り直さない。部品の中身は盤面のデバッグの口・英雄の記録の口・FPS の表示・焼き付けの設定につなぐ。
 * @param {object} debug 盤面のデバッグの口（BoardDebug）
 * @param {object} tab addTabs が返したタブのオブジェクト
 * @param {() => void} close メニューの窓を閉じる関数（「3択を出す」・「ACT バフを出す」・「クリアの報酬を出す」が成り立ったとき、「始まりの場面を出す」を押したときに呼ぶ）
 * @returns {void}
 */
function buildDebugTab(debug, tab, close) {
  const heroRows = recordedHeroRows();
  const heroIds = heroRows.map((row) => row.id);
  const layout = createDebugLayout(debug.enemyChoices().length, debug.upgradeIds().length, debug.deckSuits().length, heroRows.map((row) => row.exp !== null));

  addCategorySwitcher(tab, layout.switcher);
  const categoryArea = (id) => tab.addScroll({ ...layout.area, visible: () => isDebugCategory(id) });

  addProgressItems(categoryArea('progress'), debug, layout.progress, close);
  addEnemyItems(categoryArea('enemy'), debug, layout.enemy);
  addOwnItems(categoryArea('own'), debug, layout.own);
  addUpgradeItems(categoryArea('upgrades'), debug, layout.upgrades, close);
  addHeroItems(categoryArea('heroes'), debug, layout.heroes, heroIds, close);
  addRuleCategory(tab, debug, layout.area, () => isDebugCategory('rules'));
  addDisplayItems(categoryArea('display'), layout.display);
}

/**
 * DEBUG タブを作る。タブの一番上にカテゴリの切り替えの行、その下に選んでいるカテゴリの領域だけが出る
 * （選んでいるカテゴリは debugCategory.js が持つ。変えるのは「←」「→」の `onPress` の中だけ）。
 * @param {import('./boardDebug.js').BoardDebug} debug 盤面のデバッグの口
 * @returns {import('./MenuScene.js').MenuTab} 「DEBUG」タブ（名前と build）
 */
export function createDebugTab(debug) {
  return { label: DEBUG_TEXT.tab, build: (tab, close) => buildDebugTab(debug, tab, close) };
}
