/**
 * 責務: 首を持つ敵（ヒュドラ）の首（胴体の絵に重ねる首の絵）と、首ごとの数字（首の先に出す「受け止め N」「城 -N」）を、渡された姿勢のとおりに描く。
 * 状態は変えず、ルール層・anim は実行時に import しない。
 */

import { drawUnit, sidePointX, unitScaleOf } from './spriteView.js';
import { biteTakenText, biteCastleText } from './battleText.js';
import { BATTLE_STAGE_LOOKS } from '../looks/battleStageLooks.js';

/** 首ごとの数字の「受け止め N」の色。 */
const TAKEN_COLOR = '#ffffff';
/** 首ごとの数字の「城 -N」の色（城の被害の数字 `battleFxView.js` と同じ）。 */
const CASTLE_COLOR = '#ff5a4a';
/** 首ごとの数字の文字のふちの色。 */
const LABEL_OUTLINE_COLOR = 'rgba(0, 0, 0, 0.7)';
/** 首ごとの数字の文字のふちの太さ。 */
const LABEL_OUTLINE_WIDTH = 3;
/** 首ごとの数字で、2行（受け止め・城）の行どうしの間（文字の大きさに足す px）。 */
const LABEL_LINE_PAD = 2;

/**
 * 首ごとの数字の見た目。`taken`・`castle` は出来事 `enemyAttack.bites` の写しで、そのまま文字にする（足し引きしない）。
 * @typedef {Object} HeadLabelPose
 * @property {number} taken その首が受け止めた量（0 なら「受け止め」は描かない）
 * @property {number} castle その首から城へ行った量（0 なら「城」は描かない）
 * @property {number} alpha 不透明度（0〜1）
 * @property {number} rise 浮き上がった量（px）
 * @property {number} row 同じ時刻に出る数字を上へずらす段の番号（0 から。`row × headLabel.gap` px 上へずらす）
 */

/**
 * 首1本の姿勢。
 * @typedef {Object} HeadPose
 * @property {number} alpha 不透明度（0 なら描かない）
 * @property {number} scale 付け根を中心にした大きさ（生えるときの 0 → 1）
 * @property {number} reach 前（右向きの絵で右。敵の側で描くと画面の左）へ伸びた割合（0〜1。`figure.heads.reach` px を掛ける）
 * @property {number} drop 下がった量（px）
 * @property {number} tilt 付け根を中心にした傾き（ラジアン）
 * @property {HeadLabelPose|null} label 首ごとの数字（出していない間は null）
 */

/**
 * 休んでいる首の姿勢。
 * @type {Readonly<HeadPose>}
 */
const REST_POSE = Object.freeze({ alpha: 1, scale: 1, reach: 0, drop: 0, tilt: 0, label: null });

/**
 * 見えない首の姿勢。
 * @type {Readonly<HeadPose>}
 */
const HIDDEN_POSE = Object.freeze({ alpha: 0, scale: 1, reach: 0, drop: 0, tilt: 0, label: null });

/**
 * 段取りの間の首の姿勢の並びを作る。首 i が `count` 未満なら見える・ほかは見えない（`label` は null）。
 * 首の数はルール層の `enemyHeads()` の `count` を読むだけで、数え直さない。
 * @param {{ count: number, total: number }|null} heads `game.enemyHeads()` の値（首を持たない敵は null）
 * @returns {HeadPose[]|null} 首の番号の順の姿勢（`total` 個）。`heads` が null なら null
 */
export function restHeadPoses(heads) {
  if (heads === null) return null;
  const poses = [];
  for (let i = 0; i < heads.total; i++) poses.push(i < heads.count ? REST_POSE : HIDDEN_POSE);
  return poses;
}

/**
 * 首を、今の ctx の座標（胴体の絵の矩形と同じ座標）に描く。首ごとに、付け根へ移し、傾き・大きさ・不透明度をかけ、首の絵を描く。
 * 首の数・姿勢は渡された `poses` を読むだけで、数え直さない。`alpha` 0 の首は描かない。呼ぶ側が胴体と同じ変換（ずれ・姿勢）を掛けておく。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./enemyFigures.js').EnemyFigure} figure 敵の絵の配置（`heads` が null なら何もしない）
 * @param {ReadonlyArray<HeadPose>} poses 首の番号の順の姿勢
 * @returns {void}
 */
export function drawFigureHeads(ctx, figure, poses) {
  const heads = figure.heads;
  if (heads === null) return;
  const n = Math.min(poses.length, heads.spots.length);
  for (let i = 0; i < n; i++) {
    const pose = poses[i];
    if (!(pose.alpha > 0)) continue;
    const spot = heads.spots[i];
    ctx.save();
    ctx.translate(sidePointX(spot.x, figure.side, pose.reach * heads.reach), spot.y + pose.drop);
    ctx.rotate(pose.tilt);
    ctx.scale(pose.scale, pose.scale);
    ctx.globalAlpha *= pose.alpha;
    drawUnit(ctx, heads.sprite, 0, 0, figure.side);
    ctx.restore();
  }
}

/**
 * 首ごとの数字を描く。`label` が null でない首ごとに、首の先（付け根から前〔右向きの絵で右。敵の側で描くと画面の左〕へ `reach` × `figure.heads.reach` px〔`sidePointX` で陣営の向きにする〕、首の高さの分だけ上）の上へ、
 * 「城 -N」（`castle` が 1 以上のとき。下の行）と「受け止め N」（`taken` が 1 以上のとき。その上の行）を描く。
 * `rise` と `row × headLabel.gap` の分だけ上へずらし、不透明度は `label.alpha`。値は `label` の `taken`・`castle`（出来事 `enemyAttack.bites` の写し）をそのまま文字にし、足し引きしない。
 * 文字が伸び縮みしないよう、呼ぶ側は姿勢の伸び縮みの外（胴体と同じずれだけ）で呼ぶ。`label` を持つ首がなければ何も描かない（ctx に触れない）。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./enemyFigures.js').EnemyFigure} figure 敵の絵の配置（`heads` が null なら何もしない）
 * @param {ReadonlyArray<HeadPose>} poses 首の番号の順の姿勢
 * @returns {void}
 */
export function drawHeadLabels(ctx, figure, poses) {
  const heads = figure.heads;
  if (heads === null) return;
  const n = Math.min(poses.length, heads.spots.length);
  const { size, gap } = BATTLE_STAGE_LOOKS.headLabel;
  let saved = false;
  for (let i = 0; i < n; i++) {
    const pose = poses[i];
    const label = pose.label;
    if (label === null) continue;
    const lines = [];
    if (label.taken >= 1) lines.push({ text: biteTakenText(label.taken), color: TAKEN_COLOR });
    if (label.castle >= 1) lines.push({ text: biteCastleText(label.castle), color: CASTLE_COLOR });
    if (lines.length === 0) continue;
    if (!saved) {
      ctx.save();
      ctx.font = `bold ${size}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineJoin = 'round';
      ctx.lineWidth = LABEL_OUTLINE_WIDTH;
      ctx.strokeStyle = LABEL_OUTLINE_COLOR;
      saved = true;
    }
    const spot = heads.spots[i];
    const x = sidePointX(spot.x, figure.side, pose.reach * heads.reach);
    const baseY = spot.y + pose.drop - heads.height - label.rise - label.row * gap;
    ctx.globalAlpha = label.alpha;
    for (let k = 0; k < lines.length; k++) {
      const y = baseY - (lines.length - 1 - k) * (size + LABEL_LINE_PAD);
      ctx.fillStyle = lines[k].color;
      ctx.strokeText(lines[k].text, x, y);
      ctx.fillText(lines[k].text, x, y);
    }
  }
  if (saved) ctx.restore();
}

/**
 * 3択・結果の画面の絵に、全部の首（`figure.heads.spots` の数）を描く。胴体を枠に収めて描いたときの原点の位置と倍率（`unitFitPlacement` の結果）に、段の座標の絵の原点（`figure.origin`）を合わせて、休んでいる姿勢の首を描く。
 * 呼ぶ側は、同じ枠に胴体の絵を描いた後に呼ぶ。`figure.heads` が null なら何もしない。左右反転は `drawFigureHeads` が呼ぶ `drawUnit` の中で行い、ここでは反転しない。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {import('./enemyFigures.js').EnemyFigure} figure 敵の絵の配置（段の座標）
 * @param {{ originX: number, originY: number, scale: number }} placement 胴体の絵の原点の画面の位置と、エディタの px に対する倍率（`unitFitPlacement` の結果）
 * @returns {void}
 */
export function drawPortraitHeads(ctx, figure, placement) {
  if (figure.heads === null) return;
  const k = placement.scale / unitScaleOf(figure.sprite);
  ctx.save();
  ctx.translate(placement.originX, placement.originY);
  ctx.scale(k, k);
  ctx.translate(-figure.origin.x, -figure.origin.y);
  drawFigureHeads(ctx, figure, restHeadPoses({ count: figure.heads.spots.length, total: figure.heads.spots.length }));
  ctx.restore();
}
