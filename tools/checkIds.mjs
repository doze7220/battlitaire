/**
 * 責務: 敵・背景・強化・英雄の識別子のつながり（マスターの表と、見え方・文字の表のキーが同じ集まりか）を確かめる開発用のスクリプト。
 * マスターの値の正しさは確かめず、識別子のつながりだけを見る。読むのは `js/master/`・`js/looks/`・`js/view/` だけ（ほかは `node:*`）。
 */
/**
 * 実行: `node tools/checkIds.mjs`（合格なら `checkIds: OK（…）` と終了コード 0、違いがあれば種類ごとに文を出して終了コード 1）。ゲームの実行時には読まない（`tools/check.mjs` の検査の対象外）。
 * 確かめるつながり: 敵（`ENEMIES` の `id` と `ENEMY_LOOKS`・`ENEMY_GUIDES`）、背景（`ACTS` の `backdrop_id`（重なりは1つに数える）と `BATTLE_STAGE_LOOKS.backdrops` のキー。どの ACT も使わない背景も見つかる）、強化（`UPGRADES` の `id` と `UPGRADE_TEXTS`、`UPGRADE_OFFER_SLOTS` の `slot`（重なりは1つに数える）と `UPGRADE_SLOT_TEXT`、`UPGRADE_OFFERS` の `id` と `UPGRADE_HEADING_TEXTS`）、英雄（`HEROES` の `id` と `HERO_FORMS` の `id` を合わせた集まりと `HERO_LOOKS`・`HERO_GUIDE_TEXTS`）。どれも `flag` が 0 の行も含め、並びの順は問わず同じ集まりかを見る。
 * 英雄の見え方の表 `js/view/heroStyle.js` は `assets/` のスプライトを import するので、`node:module` の `registerHooks` が使える Node（v22.15 以降。確かめた版は v24.15.0）が要る。読み込みの間だけ、`assets/` で始まる名前をプロジェクトの `assets/` の URL に読み替え（ほかの名前は読み替えない）、読み終えたら外す。
 */
import { registerHooks } from 'node:module';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** プロジェクトのルート（スクリプトの1つ上）。 */
const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * 2つの識別子の集まりを比べて、違いの文を作る（並びの順は問わない）。
 * @param {string} name 比べる相手の表の名前（文に入れる）
 * @param {string} masterName 基準にする表の名前（文に入れる）
 * @param {Iterable<string>} masterIds 基準にする表の識別子
 * @param {Iterable<string>} otherIds 相手の表の識別子
 * @param {string} what 識別子の呼び名（例: 敵の識別子）
 * @returns {string[]} 違いの文の並び（同じなら空。足りない文・余分な文の順）
 */
function idSetProblems(name, masterName, masterIds, otherIds, what) {
  const master = new Set(masterIds);
  const ids = new Set(otherIds);
  const missing = [...master].filter((id) => !ids.has(id));
  const extra = [...ids].filter((id) => !master.has(id));
  const problems = [];
  if (missing.length > 0) problems.push(`${name} に足りない${what}（${masterName} にある）: ${missing.join(', ')}`);
  if (extra.length > 0) problems.push(`${name} に余分な${what}（${masterName} にない）: ${extra.join(', ')}`);
  return problems;
}

/**
 * 敵の識別子のつながりの確かめ: `ENEMIES` の全行の `id`（`flag` が 0 の行も含む。無効の敵も見え方は残すため）と、`ENEMY_LOOKS`・`ENEMY_GUIDES` のキーを、並びの順は問わず同じ集まりか比べる。
 * @returns {Promise<string[]>} 違いの文の並び（同じなら空）
 */
async function checkEnemyIds() {
  const { ENEMIES } = await import('../js/master/enemies.js');
  const { ENEMY_LOOKS } = await import('../js/looks/enemyLooks.js');
  const { ENEMY_GUIDES } = await import('../js/view/enemyInfoText.js');
  const masterIds = ENEMIES.map((row) => row.id);
  const problems = [];
  problems.push(...idSetProblems('ENEMY_LOOKS', 'ENEMIES', masterIds, Object.keys(ENEMY_LOOKS), '敵の識別子'));
  problems.push(...idSetProblems('ENEMY_GUIDES', 'ENEMIES', masterIds, Object.keys(ENEMY_GUIDES), '敵の識別子'));
  return problems;
}

/**
 * 背景の識別子のつながりの確かめ: `ACTS` の全行の `backdrop_id`（`flag` が 0 の行も含む。重なりは1つに数える）と `BATTLE_STAGE_LOOKS.backdrops` のキーが、並びの順は問わず同じ集まりか比べる（どの ACT も使わない背景も違いになる）。
 * @returns {Promise<string[]>} 違いの文の並び（同じなら空）
 */
async function checkBackdropIds() {
  const { ACTS } = await import('../js/master/acts.js');
  const { BATTLE_STAGE_LOOKS } = await import('../js/looks/battleStageLooks.js');
  return idSetProblems('BATTLE_STAGE_LOOKS.backdrops', 'ACTS', ACTS.map((row) => row.backdrop_id), Object.keys(BATTLE_STAGE_LOOKS.backdrops), '背景の識別子');
}

/**
 * 強化の識別子のつながりの確かめ（`flag` が 0 の行も含め、並びの順は問わず同じ集まりか）: `UPGRADES` の `id` と `UPGRADE_TEXTS`、`UPGRADE_OFFER_SLOTS` の `slot`（重なりは1つに数える）と `UPGRADE_SLOT_TEXT`、`UPGRADE_OFFERS` の `id` と `UPGRADE_HEADING_TEXTS`。
 * @returns {Promise<string[]>} 違いの文の並び（同じなら空）
 */
async function checkUpgradeIds() {
  const { UPGRADES } = await import('../js/master/upgrades.js');
  const { UPGRADE_OFFER_SLOTS } = await import('../js/master/upgradeOfferSlots.js');
  const { UPGRADE_OFFERS } = await import('../js/master/upgradeOffers.js');
  const { UPGRADE_TEXTS, UPGRADE_SLOT_TEXT, UPGRADE_HEADING_TEXTS } = await import('../js/view/upgradeText.js');
  return [
    ...idSetProblems('UPGRADE_TEXTS', 'UPGRADES', UPGRADES.map((row) => row.id), Object.keys(UPGRADE_TEXTS), '強化の識別子'),
    ...idSetProblems('UPGRADE_SLOT_TEXT', 'UPGRADE_OFFER_SLOTS', UPGRADE_OFFER_SLOTS.map((row) => row.slot), Object.keys(UPGRADE_SLOT_TEXT), '枠の識別子'),
    ...idSetProblems('UPGRADE_HEADING_TEXTS', 'UPGRADE_OFFERS', UPGRADE_OFFERS.map((row) => row.id), Object.keys(UPGRADE_HEADING_TEXTS), '3択の識別子'),
  ];
}

/**
 * 英雄の識別子のつながりの確かめ（`flag` が 0 の行も含め、並びの順は問わず同じ集まりか）: `HEROES` の `id`（英雄の識別子）と `HERO_FORMS` の `id`（姿の識別子）を合わせた集まりと、`HERO_LOOKS`・`HERO_GUIDE_TEXTS`。
 * `js/view/heroStyle.js` が import する `assets/` で始まる名前だけを、読み込みの間プロジェクトの `assets/` の URL に読み替える（`node:module` の `registerHooks`。読み終えたら外す）。
 * @returns {Promise<string[]>} 違いの文の並び（同じなら空）
 */
async function checkHeroIds() {
  const assetsUrl = pathToFileURL(join(PROJECT_ROOT, 'assets') + sep).href;
  const hook = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier.startsWith('assets/')) {
        return nextResolve(new URL(specifier.slice('assets/'.length), assetsUrl).href, context);
      }
      return nextResolve(specifier, context);
    },
  });
  let HERO_LOOKS;
  try {
    ({ HERO_LOOKS } = await import('../js/view/heroStyle.js'));
  } finally {
    hook.deregister();
  }
  const { HEROES } = await import('../js/master/heroes.js');
  const { HERO_FORMS } = await import('../js/master/heroForms.js');
  const { HERO_GUIDE_TEXTS } = await import('../js/view/heroText.js');
  const masterIds = [...HEROES.map((row) => row.id), ...HERO_FORMS.map((row) => row.id)];
  return [
    ...idSetProblems('HERO_LOOKS', 'HEROES・HERO_FORMS', masterIds, Object.keys(HERO_LOOKS), '英雄・姿の識別子'),
    ...idSetProblems('HERO_GUIDE_TEXTS', 'HEROES・HERO_FORMS', masterIds, Object.keys(HERO_GUIDE_TEXTS), '英雄・姿の識別子'),
  ];
}

/**
 * 入口。4つの確かめを走らせ、違いがなければ OK を出し、あれば種類ごとに文を出して終了コード 1 にする。
 * @returns {Promise<void>}
 */
async function main() {
  const groups = [
    { title: '敵の識別子のつながりが違います', problems: await checkEnemyIds() },
    { title: '背景の識別子のつながりが違います', problems: await checkBackdropIds() },
    { title: '強化の識別子のつながりが違います', problems: await checkUpgradeIds() },
    { title: '英雄の識別子のつながりが違います', problems: await checkHeroIds() },
  ];
  if (groups.every((g) => g.problems.length === 0)) {
    console.log('checkIds: OK（敵・背景・強化・英雄の識別子のつながりが同じ）');
    return;
  }
  for (const g of groups) {
    if (g.problems.length === 0) continue;
    console.error(`checkIds: ${g.title}`);
    for (const p of g.problems) console.error(`  ${p}`);
  }
  process.exit(1);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
