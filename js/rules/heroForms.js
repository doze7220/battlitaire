/**
 * 責務: 英雄の強さの式・伸びの止まり・今の姿を答える（放った後の数え方・変わる前の印・姿の形の確かめも持つ）。答えるのはここだけで、ほかで数え直さない。
 * 何も import しない（ルール層の純粋関数）。英雄の識別子で分岐せず、姿が変わる英雄かは `HeroSpec.forms` を持つかだけで決める。
 */

/*
 * 強さは「段」を順にたどって求める。段は、初めの姿（`power.start`・`power.step`・そのレベルの最大）→ `needLevel` がそのレベル以下の姿（`forms` の順）。
 * 段ごとの回数は `ceil((最大 − 始まり) / 伸び)`（伸び 0 は 0 回）。伸びた回数（`HeroState.appearances`）を前の段から順に使い、残りが段の回数より少ない段か、最後の段で止まる。
 * 強さは `min(始まり + 伸び × 残り, 最大)` で、止まった段の番号が姿の番号（0 は初めの姿）。
 */

/** @typedef {Readonly<import('./config.js').HeroSpec>} Spec */
/** @typedef {import('./heroes.js').HeroState} HeroState */

/**
 * 段1つ分の強さの決まり。
 * @typedef {Object} Stage
 * @property {number} start 始まりの強さ。
 * @property {number} step 放つたびの伸び。
 * @property {number} max この段の最大の強さ。
 */

/**
 * そのレベルでの初めの姿の最大の強さ（`power.start` + 伸びの上限）。伸びの上限は `power.caps[min(レベル, 長さ) − 1]`（なければ 0）。
 * この式はここだけ（`buildHeroes.js` の `buildForms` も、姿の行の確かめにこれを呼ぶ）。
 * @param {Spec} spec 強さの決まり（`power`）を持つ英雄の種類の設定。
 * @param {number} level レベル（1 以上）。
 * @returns {number} 最大の強さ。
 */
export function firstMaxOf(spec, level) {
  const { start, caps } = spec.power;
  return start + (caps[Math.min(level, caps.length) - 1] ?? 0);
}

/**
 * そのレベルで使える段の並び（初めの姿 → 要るレベルに届いた姿）。
 * @param {Spec} spec 強さの決まり（`power`）を持つ英雄の種類の設定。
 * @param {number} level レベル（1 以上）。
 * @returns {Readonly<Stage>[]} 段の並び（添字が姿の番号）。
 */
function stagesOf(spec, level) {
  const { start, step } = spec.power;
  const later = Object.values(spec.forms ?? {}).filter((form) => form.needLevel <= level);
  return [{ start, step, max: firstMaxOf(spec, level) }, ...later.map((form) => form.power)];
}

/**
 * 段の回数（始まりから最大まで伸びるのに放つ回数）。
 * @param {Readonly<Stage>} stage 段。
 * @returns {number} 回数（伸びが 0 の段は 0）。
 */
function countOf(stage) {
  return stage.step === 0 ? 0 : Math.ceil((stage.max - stage.start) / stage.step);
}

/**
 * 段の並びの回数の合計。
 * @param {ReadonlyArray<Readonly<Stage>>} stages 段の並び。
 * @returns {number} 回数の合計。
 */
function totalCountOf(stages) {
  return stages.reduce((sum, stage) => sum + countOf(stage), 0);
}

/**
 * 伸びた回数が止まる段を求める。
 * @param {Spec} spec 強さの決まり（`power`）を持つ英雄の種類の設定。
 * @param {number} level レベル（1 以上）。
 * @param {number} appearances 伸びた回数（0 以上）。
 * @returns {{ stage: Readonly<Stage>, index: number, rest: number }} 止まった段・姿の番号・その段で使う残りの回数。
 */
function positionOf(spec, level, appearances) {
  const stages = stagesOf(spec, level);
  let index = 0;
  let rest = appearances;
  while (index < stages.length - 1 && rest >= countOf(stages[index])) {
    rest -= countOf(stages[index]);
    index += 1;
  }
  return { stage: stages[index], index, rest };
}

/**
 * 英雄の強さを求める（放つ前の状態を渡すと、今放ったときに出る強さ）。
 * 姿の表を持たない英雄は `power.start + min(power.step × hero.appearances, 伸びの上限)`。
 * @param {Spec} spec 強さの決まり（`power`）を持つ英雄の種類の設定。
 * @param {Pick<HeroState, 'level'|'appearances'>} hero 選んでいる英雄の状態。
 * @returns {number} 強さ。
 */
export function heroPowerOf(spec, hero) {
  const { stage, rest } = positionOf(spec, hero.level, hero.appearances);
  return Math.min(stage.start + stage.step * rest, stage.max);
}

/**
 * 今の姿を答える。`changing` が真（強さは届いたが、まだ攻防が終わっていない）の間は1つ前の姿。
 * @param {Spec} spec 英雄の種類の設定。
 * @param {HeroState} hero 選んでいる英雄の状態。
 * @returns {{ id: string, name: string }} 姿の識別子と名前。初めの姿と、姿の表を持たない英雄は、英雄の識別子と英雄の名前。
 */
export function heroFormOf(spec, hero) {
  if (spec.forms) {
    const { index } = positionOf(spec, hero.level, hero.appearances);
    const shown = Math.max(0, hero.changing ? index - 1 : index);
    if (shown > 0) {
      const id = Object.keys(spec.forms)[shown - 1];
      return { id, name: spec.forms[id].name };
    }
  }
  return { id: hero.id, name: spec.name };
}

/**
 * 強さがそのレベルではそれ以上伸びないか（伸びた回数が、使える段の回数の合計以上）。
 * @param {Spec} spec 英雄の種類の設定。
 * @param {Pick<HeroState, 'level'|'appearances'>} hero 選んでいる英雄の状態。
 * @returns {boolean} 伸びないなら `true`。姿の表を持たない英雄はいつも `false`。
 */
export function isPowerMaxed(spec, hero) {
  return Boolean(spec.forms) && hero.appearances >= totalCountOf(stagesOf(spec, hero.level));
}

/**
 * 放った後の英雄の状態を求める（伸びた回数を数え、次の姿の強さに届いたら `changing` を真にする）。回数の数え方はここだけ。
 * 1. 姿の表を持たない英雄は、いつも 1 足す。
 * 2. 姿の表を持つ英雄は、`changing` が真の間は数えない。
 * 3. 伸びた回数が、使える段の回数の合計以下なら 1 足し、超えていれば数えない（最大に届いた後の1回だけは数え、レベルが上がると続きから伸びる）。
 * @param {Spec} spec 英雄の種類の設定。
 * @param {HeroState} hero 放つ前の状態（書き換えない）。
 * @returns {HeroState} 放った後の状態（数えないときは同じオブジェクト）。
 */
export function heroAfterRelease(spec, hero) {
  const next = { ...hero, appearances: hero.appearances + 1 };
  if (!spec.forms) return next;
  if (hero.changing || hero.appearances > totalCountOf(stagesOf(spec, hero.level))) return hero;
  if (positionOf(spec, hero.level, next.appearances).index > positionOf(spec, hero.level, hero.appearances).index) next.changing = true;
  return next;
}

/**
 * 変わる前の印を戻す（姿を決めるとき）。
 * @param {HeroState} hero 英雄の状態（書き換えない）。
 * @returns {HeroState} `changing` を偽にした写し（偽なら同じオブジェクト）。
 */
export function settledHero(hero) {
  return hero.changing ? { ...hero, changing: false } : hero;
}

/**
 * 伸びた回数が最後の姿に届いていれば、その名前を答える（レベルは見ない）。
 * 初めの姿の最大は1つ目の姿の `power.start`（`buildHeroes.js` の `buildForms` が同じ値だと確かめる）。
 * @param {Spec} spec 英雄の種類の設定。
 * @param {number} appearances 伸びた回数（0 以上）。
 * @returns {string|null} 最後の姿の名前（届いていない・姿の表を持たなければ `null`）。
 */
export function lastFormNameOf(spec, appearances) {
  if (!spec.forms) return null;
  const forms = Object.values(spec.forms);
  const { start, step } = spec.power;
  const before = [{ start, step, max: forms[0].power.start }, ...forms.slice(0, -1).map((form) => form.power)];
  return appearances >= totalCountOf(before) ? forms[forms.length - 1].name : null;
}

/**
 * その英雄が取りうる姿の識別子の並び（形の確かめ用）。
 * @param {Spec} spec 英雄の種類の設定。
 * @param {string} heroId 英雄の識別子（初めの姿の識別子）。
 * @returns {string[]} 初めの姿を先頭にした、変わる順の並び。
 */
export function heroFormIdsOf(spec, heroId) {
  return [heroId, ...Object.keys(spec.forms ?? {})];
}

/**
 * `changing` の値がありうる形か（形の確かめ用）。
 * @param {Spec} spec 英雄の種類の設定。
 * @param {HeroState} hero 型を確かめ済みの英雄の状態。
 * @returns {boolean} `changing` が偽か、姿の表を持ち、伸びた回数が初めの姿より後の姿に届いていれば `true`。
 */
export function isChangingShape(spec, hero) {
  if (!hero.changing) return true;
  return Boolean(spec.forms) && positionOf(spec, hero.level, hero.appearances).index >= 1;
}

/**
 * 姿ごとの「次に1回放つと変わる」所を並べる（DEBUG 用）。
 * @param {Spec} spec 英雄の種類の設定。
 * @returns {{ level: number, appearances: number, power: number }[]} 姿の順の並び（`level` はその姿に要るレベル、`appearances` は伸びた回数、`power` はそのときの強さ。姿の表を持たなければ空）。
 */
export function growthMarksOf(spec) {
  const forms = Object.values(spec.forms ?? {});
  return forms.map((form, i) => {
    const level = form.needLevel;
    // この姿になる直前の段までの回数の合計から1回手前
    const appearances = totalCountOf(stagesOf(spec, level).slice(0, i + 1)) - 1;
    return { level, appearances, power: heroPowerOf(spec, { level, appearances }) };
  });
}
