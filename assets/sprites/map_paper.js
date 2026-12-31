/**
 * ACT の地図の羊皮紙の絵（紙・焦げた縁・しみ・山・木・方位の印）。原点は紙の中心で、範囲は x −360〜360・y −640〜640。
 * つなぎの絵。同じ範囲で描いた絵に差し替えられる。
 */

/** 紙のしみ（x・y・半径・濃さ）。 */
const STAINS = [[-250, -420, 150, 0.1], [230, -150, 180, 0.08], [-180, 210, 200, 0.09], [260, 420, 150, 0.1], [40, -560, 120, 0.07]];

/** 山（x・y・大きさ）。 */
const MOUNTAINS = [[-318, -470, 34], [-286, -452, 26], [306, -330, 32], [274, -314, 24], [-316, 120, 30], [312, 250, 32], [336, 268, 22]];

/** 木（x・y・大きさ）。 */
const TREES = [[-322, -210, 15], [-300, -196, 12], [-334, -188, 11], [322, -20, 15], [300, -6, 12], [334, 4, 11], [-326, 330, 14], [-304, 344, 12], [318, -500, 13], [298, -488, 11]];

/**
 * 紙の縁の形（角の近くが少し波打つ四角）をなぞる。
 * @param {CanvasRenderingContext2D} ctx 描画先
 * @param {number} inset 縁の内側へ入る量
 */
function tracePaper(ctx, inset) {
  const x = 360 - inset;
  const y = 640 - inset;
  const steps = 24;
  const wave = (i) => Math.sin(i * 2.7) * 3 + Math.sin(i * 5.3) * 2;
  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) ctx.lineTo(-x + (2 * x * i) / steps, -y + wave(i));
  for (let i = 0; i <= steps; i += 1) ctx.lineTo(x + wave(i + 7), -y + (2 * y * i) / steps);
  for (let i = 0; i <= steps; i += 1) ctx.lineTo(x - (2 * x * i) / steps, y + wave(i + 13));
  for (let i = 0; i <= steps; i += 1) ctx.lineTo(-x + wave(i + 19), y - (2 * y * i) / steps);
  ctx.closePath();
}

/** 線画の山を1つ描く。 @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} s */
function drawMountain(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x - s, y + s * 0.6);
  ctx.lineTo(x - s * 0.1, y - s * 0.7);
  ctx.lineTo(x + s, y + s * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.1, y - s * 0.7);
  ctx.lineTo(x + s * 0.12, y - s * 0.1);
  ctx.lineTo(x - s * 0.05, y + s * 0.2);
  ctx.stroke();
}

/** 線画の木を1つ描く。 @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} s */
function drawTree(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 1.4);
  ctx.lineTo(x, y + s * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, s * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export default {
  /** 絵を描く。 @param {CanvasRenderingContext2D} ctx 描画先 */
  draw(ctx) {
    ctx.save();
    ctx.fillStyle = '#5b3b1f';
    ctx.fillRect(-360, -640, 720, 1280);
    tracePaper(ctx, 10);
    ctx.fillStyle = '#c99f62';
    ctx.fill();
    tracePaper(ctx, 18);
    ctx.fillStyle = '#eed9a8';
    ctx.fill();
    ctx.clip();
    const light = ctx.createRadialGradient(0, -40, 120, 0, 0, 760);
    light.addColorStop(0, 'rgba(255, 246, 215, 0.9)');
    light.addColorStop(0.6, 'rgba(244, 224, 178, 0.35)');
    light.addColorStop(1, 'rgba(170, 118, 62, 0.45)');
    ctx.fillStyle = light;
    ctx.fillRect(-360, -640, 720, 1280);
    for (const [x, y, r, a] of STAINS) {
      const stain = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
      stain.addColorStop(0, `rgba(160, 108, 52, ${a})`);
      stain.addColorStop(1, 'rgba(160, 108, 52, 0)');
      ctx.fillStyle = stain;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(122, 82, 40, 0.55)';
    ctx.fillStyle = 'rgba(214, 184, 126, 0.7)';
    for (const [x, y, s] of MOUNTAINS) drawMountain(ctx, x, y, s);
    ctx.fillStyle = 'rgba(176, 184, 112, 0.6)';
    for (const [x, y, s] of TREES) drawTree(ctx, x, y, s);
    ctx.restore();
  },
};
