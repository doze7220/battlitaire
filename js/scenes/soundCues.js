/**
 * 責務: 段取り・連鎖・ひとりでに放つ・準備終了・BATTLE!・敵の攻撃の始まり・激昂・攻防・英雄の姿が変わるときの効果音を決め Sound.playSe で鳴らすこと、決着・敵を倒したとき・英雄をもらうときのファンファーレの名前を決めること、効果音の音量を Sound に渡すこと。
 * 光の弾の吸い込みと変身の音・ファンファーレを鳴らす・止めることと、音量の確かめの音も受け持つ。Sound.playSe・Sound.stopSe・Sound.seVolume を触るのはここだけ。燃える音は `playBurnSe` だけが鳴らし、間引くかは渡された BurnSeGate に尋ねる（burnSeGate.js）。
 * シーンから呼ばれる音の補助モジュール（Scene を継承しない）。ルールの判定はしない。連鎖・攻防のきっかけの音は draw では鳴らさない（鳴らす時は BoardScene.js・BattleShowScene.js の update のコメントを参照）。
 */
import { Sound } from 'oz';
import { CHAIN_PITCH, ENEMY_HIT_RATE } from '../audio/soundConfig.js';

/**
 * 段取りの操作の種類 → 音の名前。
 * @type {Readonly<Record<string, string>>}
 */
export const PLANNING_SE = Object.freeze({
  place: 'place',
  hold: 'place',
  placeFromHand: 'place',
  move: 'place',
  discard: 'discard',
  release: 'release',
  releaseAll: 'release',
});

/** 札や兵が燃えるときの音の名前。 @type {string} */
export const BURN_SE = 'burn';

/**
 * 攻防の段の種類（きっかけの type）→ 音の名前。
 * @type {Readonly<Record<string, string>>}
 */
export const BATTLE_CUE_SE = Object.freeze({
  block: 'block',
  bulwarkBlock: 'block',
  strikeBulwark: 'block',
  siegeBulwark: 'giantAttack',
  enemyBlock: 'block',
  shieldBlock: 'block',
  castleHit: 'castleHit',
  enemyHit: 'enemyHit',
  pierceHit: 'enemyHit',
  riposteHit: 'enemyHit',
  heal: 'heal',
  regrow: 'heal',
  burn: BURN_SE,
  emberLight: BURN_SE,
  strikeBlock: 'block',
  strikeCastle: 'castleHit',
  strikeIntercept: 'block',
  siegeHit: 'enemyHit',
  legionHit: 'enemyHit',
  diggerHit: 'enemyHit',
  burrowRaid: 'castleHit',
  siegeFire: 'giantAttack',
  petrify: 'dragonBreath',
  death: 'dragonBreath',
  beguile: 'release',
});

/** ボスでない敵を倒したときのファンファーレの名前。 @type {string} */
export const DEFEAT_SE = 'win';

/** ボスを倒して先へ続くときのファンファーレの名前。 @type {string} */
export const BOSS_DEFEAT_SE = 'winBoss';

/**
 * 決着（outcome）→ ファンファーレの名前。
 * @type {Readonly<Record<string, string>>}
 */
export const OUTCOME_SE = Object.freeze({
  lose: 'lose',
  clear: 'winAll',
});

/** ゲームスタート（「はじめる」）のファンファーレの名前（鳴らすのは `musicFlow.js`）。 @type {string} */
export const START_SE = 'start';

/** 英雄をもらうときのファンファーレの名前。 @type {string} */
export const HERO_JOIN_SE = 'heroJoin';

/** 変身の前に、光の弾が体へ吸い込まれるときの音の名前（魅了（小）で弾を吸い込む音と同じ）。試遊で決め直す。 @type {string} */
export const ABSORB_SE = 'release';

/** 敵が次の形態に変身するときの音の名前。 @type {string} */
export const TRANSFORM_SE = 'transform';

/** めくる（山札を選んだ）音の名前。 @type {string} */
export const FLIP_SE = 'flip';

/** 連鎖（放ったカード1枚ごと）の音の名前。 @type {string} */
export const CHAIN_SE = 'chain';

/** 「準備終了」のロゴが出たときの音の名前。 @type {string} */
export const READY_SE = 'ready';

/** 「BATTLE!」のロゴが出たときの音の名前。 @type {string} */
export const BATTLE_START_SE = 'battleStart';

/** 英雄の姿が変わるときの音の名前（「準備終了」と同じ）。試遊で決め直す。 @type {string} */
export const HERO_CHANGE_SE = 'ready';

/** 敵が激昂に替わったときの音の名前。 @type {string} */
export const ENRAGE_SE = 'enrage';

/**
 * タップの結果から鳴らす音の名前を決める（純粋関数）。
 * @param {import('./boardSelection.js').BoardSelection} prevSelection タップの前の選択
 * @param {import('./boardSelection.js').TapStep} step applyTap の戻り値
 * @returns {string|null} 音の名前。鳴らさないなら null
 */
export function planningSeName(prevSelection, step) {
  if (step.result !== null) return PLANNING_SE[step.result.type] ?? null;
  const sel = step.selection;
  if (sel !== null && sel.kind === 'deck') {
    const same = prevSelection !== null && prevSelection.kind === 'deck' && prevSelection.index === sel.index;
    if (!same) return FLIP_SE;
  }
  return null;
}

/**
 * タップの結果に応じた音があれば鳴らす。
 * @param {import('./boardSelection.js').BoardSelection} prevSelection タップの前の選択
 * @param {import('./boardSelection.js').TapStep} step applyTap の戻り値
 * @returns {void}
 */
export function playPlanningSe(prevSelection, step) {
  const name = planningSeName(prevSelection, step);
  if (name !== null) Sound.playSe(name);
}

/**
 * ひとりでに放つとき（印の列の束）の音を鳴らす（自分で放つのと同じ音）。
 * @returns {void}
 */
export function playMarkReleaseSe() {
  Sound.playSe(PLANNING_SE.release);
}

/**
 * 燃える音を鳴らす（置いた札が火で燃えて捨て札へ飛ぶとき・攻防の燃える札と残り火・段取りの間に残り火で兵（放った兵・自動兵士）が燃え始めるとき）。燃える音を鳴らすのはここだけ。
 * 間引かれたら鳴らさない。
 * @param {import('./burnSeGate.js').BurnSeGate} burnGate 燃える音の間引き（盤面のシーンが持つ1つ）
 * @returns {void}
 */
export function playBurnSe(burnGate) {
  if (burnGate.tryPass()) Sound.playSe(BURN_SE);
}

/**
 * 「準備終了」のロゴが出たときの音を鳴らす。
 * @returns {void}
 */
export function playReadySe() {
  Sound.playSe(READY_SE);
}

/**
 * 「BATTLE!」のロゴが出たときの音を鳴らす。
 * @returns {void}
 */
export function playBattleStartSe() {
  Sound.playSe(BATTLE_START_SE);
}

/**
 * 英雄の姿が変わる見せ方を始めるときの音を鳴らす（短い音なので、飛ばしても止めない）。
 * @returns {void}
 */
export function playHeroChangeSe() {
  Sound.playSe(HERO_CHANGE_SE);
}

/**
 * 敵が激昂に替わったときの音を鳴らす（鳴らすかは `boardFlow.js` の `BoardFlow.matchRage` が決める）。
 * @returns {void}
 */
export function playEnrageSe() {
  Sound.playSe(ENRAGE_SE);
}

/**
 * 連鎖の音の再生速度（音程）を、何枚目かから決める（純粋関数）。
 * 1枚目は 1。以降は1枚ごとに上げ、上限で頭打ち。ありえない値は 1。
 * @param {number} ordinal 何枚目か（1 始まりの整数）
 * @returns {number} 再生速度 rate
 */
export function chainSeRate(ordinal) {
  if (!Number.isInteger(ordinal) || ordinal < 1) return 1;
  const semitones = Math.min((ordinal - 1) * CHAIN_PITCH.stepSemitones, CHAIN_PITCH.maxSemitones);
  return 2 ** (semitones / 12);
}

/**
 * 連鎖の音を、何枚目かに応じた音程で鳴らす。
 * @param {number} ordinal 何枚目か（1 始まり）
 * @returns {void}
 */
export function playChainSe(ordinal) {
  Sound.playSe(CHAIN_SE, { rate: chainSeRate(ordinal) });
}

/**
 * 光の弾が体へ吸い込まれるときの音を鳴らす（変身の音が始まる前に鳴り終わる長さの音にする）。
 * @returns {void}
 */
export function playAbsorbSe() {
  Sound.playSe(ABSORB_SE);
}

/**
 * 敵が次の形態に変身するときの音を鳴らす。
 * @returns {void}
 */
export function playTransformSe() {
  Sound.playSe(TRANSFORM_SE);
}

/**
 * 変身の音を途中で止める（変身の演出を飛ばすとき）。エンジンに1つの音だけを止める方法はないので、鳴っている効果音が全部止まる（BGM は止まらない。吸い込みの間に飛ばしたときは吸い込みの音が止まる）。
 * 変身の演出（光の弾の吸い込みを含む）の間は、吸い込みと変身の音のほかの効果音を鳴らさないことが前提。
 * @returns {void}
 */
export function stopTransformSe() {
  Sound.stopSe();
}

/**
 * ファンファーレを鳴らす。いつ鳴らすか・次の曲は `musicFlow.js` が決める。
 * @param {string} name ファンファーレの名前（`SOUND_FILES` の名前）
 * @returns {void}
 */
export function playFanfareSe(name) {
  Sound.playSe(name);
}

/**
 * ファンファーレを途中で止める。エンジンに1つの音だけを止める方法はないので、鳴っている効果音が全部止まる（BGM は止まらない）。
 * 呼ぶのは、ファンファーレが鳴り終わっていないときの `musicFlow.js` だけ。
 * @returns {void}
 */
export function stopFanfareSe() {
  Sound.stopSe();
}

/**
 * 敵の種類の識別子 → 行動の中の種類の引き鍵 → 敵の攻撃の始まりの音の名前。
 * 引き方は enemyShows.js の enemyAttackShow と同じ。goblins・skeletons・slime など表にない敵は持たない（鳴らさない）。
 * 猪の親子（boar）は突進・大突進だけ鳴らし、子の攻撃（default）は持たない（鳴らさない）。
 * ゴーレム（golem）も default を持たず、ふつうの攻撃では鳴らさない。体当たり（tackle）だけ巨人の攻撃の音を鳴らす。
 * グリフォン（griffon）も default を持たず、ふつう・隙の攻撃と飛び立つは鳴らさない。強襲（swoop）だけ、最初の打撃で巨人の攻撃の音を鳴らす。
 * エルダーリッチ（elderLich）は毎ターンのふつうの攻撃（default）で巨人の攻撃の音を鳴らす。
 * ドラゴン（dragon）は爪（default）でドラゴンの爪の音、ドラゴンブレス（breath）でブレスの音を鳴らす。
 * ダークドラゴン（darkDragon）の爪（default）と闇のブレス（breath）の音は、ドラゴンと同じ。
 * 黒騎士（blackKnight）は default だけを持ち、斬る・復讐の剣（`revenge`。表にないので default を引く）とも巨人の攻撃の音を鳴らす。
 * 魔王（demonLord）はふつうの攻撃（default）でドラゴンの爪の音、メテオ（meteor）で専用の音を鳴らす。
 * ゴブリンキング（goblinKing）は剣のゴブリンが攻めてくる攻撃（`march`）なので表に持たない（鳴らさない）。
 * 皇帝（emperor）は総攻撃（onslaught）だけ巨人の攻撃の音を鳴らし、ふだんの剣の軍勢の兵の攻撃（default。敵の種類 `imperialSoldiers` とは別）は鳴らさない。
 * @type {Readonly<Record<string, Readonly<Record<string, string>>>>}
 */
export const ENEMY_ATTACK_SE = Object.freeze({
  wolf: Object.freeze({ default: 'dragonClaw' }),
  boar: Object.freeze({ rush: 'giantAttack', bigRush: 'giantAttack' }),
  giant: Object.freeze({ default: 'giantAttack' }),
  golem: Object.freeze({ tackle: 'giantAttack' }),
  salamander: Object.freeze({ default: 'dragonClaw', breath: 'dragonBreath' }),
  griffon: Object.freeze({ swoop: 'giantAttack' }),
  elderLich: Object.freeze({ default: 'giantAttack' }),
  emperor: Object.freeze({ onslaught: 'giantAttack' }),
  dragon: Object.freeze({ default: 'dragonClaw', breath: 'dragonBreath' }),
  blackKnight: Object.freeze({ default: 'giantAttack' }),
  demonLord: Object.freeze({ default: 'dragonClaw', meteor: 'meteor' }),
  darkDragon: Object.freeze({ default: 'dragonClaw', breath: 'dragonBreath' }),
});

/**
 * 敵の攻撃の始まりの音の名前を引く（純粋関数）。
 * @param {string} typeId 敵の種類の識別子
 * @param {string|null|undefined} variant 行動の中の種類
 * @returns {string|null} 音の名前。なければ null
 */
export function enemyAttackSeName(typeId, variant) {
  if (!Object.prototype.hasOwnProperty.call(ENEMY_ATTACK_SE, typeId)) return null;
  const table = ENEMY_ATTACK_SE[typeId];
  const key = typeof variant === 'string' && Object.prototype.hasOwnProperty.call(table, variant) ? variant : 'default';
  return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : null;
}

/**
 * きっかけの種類から鳴らす音の名前を決める（純粋関数）。
 * 'enemyAttackStart' は battleCues.js のきっかけの種類と同じ文字列。
 * @param {string} type きっかけの種類
 * @param {string} enemyTypeId この攻防の敵の種類の識別子
 * @param {string|null|undefined} variant 行動の中の種類
 * @returns {string|null} 音の名前。鳴らさないなら null
 */
export function battleCueSeName(type, enemyTypeId, variant) {
  if (type === 'enemyAttackStart') return enemyAttackSeName(enemyTypeId, variant);
  return BATTLE_CUE_SE[type] ?? null;
}

/**
 * 当たりの音の高さを変える段の種類（きっかけの type）の集合（修理・燃える札・敵の攻撃の始まりは含まない）。
 * 同じ音を短い間に何度も鳴らさないように間引く対象でもある（`playBattleCueSe`）。
 * @type {ReadonlySet<string>}
 */
export const HIT_CUE_TYPES = Object.freeze(
  new Set(['block', 'bulwarkBlock', 'strikeBulwark', 'enemyBlock', 'shieldBlock', 'castleHit', 'enemyHit', 'pierceHit', 'riposteHit', 'strikeBlock', 'strikeCastle', 'strikeIntercept', 'siegeHit', 'legionHit', 'diggerHit', 'burrowRaid']),
);

/**
 * 攻防のきっかけの音の再生速度を決める（純粋関数）。当たりの段で、敵が `ENEMY_HIT_RATE` の表にあればその値、ほかは 1。
 * @param {string} type きっかけの種類
 * @param {string} enemyTypeId この攻防の敵の種類の識別子
 * @returns {number} 再生速度 rate（1 で今と同じ鳴り方）
 */
export function battleCueSeRate(type, enemyTypeId) {
  if (!HIT_CUE_TYPES.has(type)) return 1;
  return Object.prototype.hasOwnProperty.call(ENEMY_HIT_RATE, enemyTypeId) ? ENEMY_HIT_RATE[enemyTypeId] : 1;
}

/**
 * 攻防のきっかけの種類に対応する音を鳴らす。対応表にない種類は鳴らさない。当たりの音の高さは `battleCueSeRate`。
 * 当たりの段（`HIT_CUE_TYPES`）だけは `gate` に音の名前で尋ね、間引かれたら鳴らさない。
 * 燃える音（`BURN_SE`）になる段は `playBurnSe` に任せ、`burnGate` で間引く。
 * @param {string} type きっかけの種類
 * @param {string} enemyTypeId この攻防の敵の種類の識別子
 * @param {string|null|undefined} variant 行動の中の種類
 * @param {import('./hitSeGate.js').HitSeGate} gate この攻防の当たりの音の間引き
 * @param {import('./burnSeGate.js').BurnSeGate} burnGate 燃える音の間引き（盤面のシーンが持つ1つ）
 * @returns {void}
 */
export function playBattleCueSe(type, enemyTypeId, variant, gate, burnGate) {
  const name = battleCueSeName(type, enemyTypeId, variant);
  if (name === null) return;
  if (name === BURN_SE) {
    playBurnSe(burnGate);
    return;
  }
  if (HIT_CUE_TYPES.has(type) && !gate.tryPass(name)) return;
  Sound.playSe(name, { rate: battleCueSeRate(type, enemyTypeId) });
}

/**
 * 決着・敵を倒したときのファンファーレの名前を決める（純粋関数。鳴らすのは `musicFlow.js` の `playOutcomeMusic`）。決着があれば決着で決め、敵を倒して先へ続くときはボスかどうかで分ける。
 * @param {'lose'|'clear'|null} outcome 決着
 * @param {object|null|undefined} defeat 敵を倒したときの情報
 * @param {boolean} boss 倒した敵がボスか（ルール層の `isBossSpec` の答え。敵を倒して先へ続くときだけ見る）
 * @returns {string|null} 音の名前。鳴らさないなら null
 */
export function outcomeSeName(outcome, defeat, boss) {
  if (outcome !== null && outcome !== undefined) return OUTCOME_SE[outcome] ?? null;
  if (defeat !== null && defeat !== undefined) return boss ? BOSS_DEFEAT_SE : DEFEAT_SE;
  return null;
}

/** とんかちの音の、打つ順の再生速度 rate（「とんてんかんてん」。足りなければ頭へ戻る）。試遊で決め直す。 @type {ReadonlyArray<number>} */
const HAMMER_RATES = Object.freeze([0.8, 1.2, 1, 1.2]);

/**
 * 地図の砦の工事の音を鳴らす。
 * @param {import('../anim/mapShow.js').MapCue} cue 合図
 * @returns {void}
 */
export function playMapCue(cue) {
  if (cue.type === 'hammer') Sound.playSe('hammer', { rate: HAMMER_RATES[cue.index % HAMMER_RATES.length] });
  else Sound.playSe('fortDone');
}

/** 効果音の音量を変えたときの確かめの音の名前（既存の効果音 `place`）。 @type {string} */
export const SE_VOLUME_CHECK_SE = 'place';

/**
 * 効果音の音量を Sound に渡す。
 * @param {number} v 音量（0〜1）
 * @returns {void}
 */
export function setSeVolume(v) {
  Sound.seVolume = v;
}

/**
 * 効果音の音量の確かめの音を鳴らす。
 * @returns {void}
 */
export function playSeVolumeCheckSe() {
  Sound.playSe(SE_VOLUME_CHECK_SE);
}
