// The island's hand-drawn furniture. Every function paints one prop at a world position on
// the terrain canvas; the runtime sprites (people, bicycles, lamps, beams) live in sprites.js.
// Shapes are deliberately simple and a little wobbly: ink outlines, flat warm colour, soft shadows.

import { COLORS } from './config.js';
import { pick } from './rng.js';

export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function fillRound(ctx, x, y, w, h, r, fill) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function groundShadow(ctx, x, y, rx, ry, alpha = 0.16) {
  ctx.fillStyle = `rgba(38, 28, 18, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function canopyBlob(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// A round broadleaf: three overlapping crowns, a lit top-left and a dark underside.
export function drawTree(ctx, rng, x, y, kind, size = 1) {
  const r = 24 * size;
  groundShadow(ctx, x + r * 0.4, y + r * 0.3, r * 1.15, r * 0.55, 0.15);
  ctx.fillStyle = '#7a5632';
  ctx.fillRect(x - 3 * size, y - r * 0.4, 6 * size, r * 0.85);
  ctx.fillStyle = 'rgba(60, 40, 22, 0.35)';
  ctx.fillRect(x + 1 * size, y - r * 0.4, 3 * size, r * 0.85);
  if (kind === 'pine') {
    drawPineCrown(ctx, rng, x, y, r, size);
    return;
  }
  if (kind === 'palm') {
    drawPalmCrown(ctx, rng, x, y, r, size);
    return;
  }
  const base = pick(rng, ['#587d36', '#4f7434', '#628638', '#557b3a']);
  const lit = pick(rng, ['#7fa24a', '#86a94e', '#769a44']);
  const shade = '#3d5f2c';
  canopyBlob(ctx, x + r * 0.5, y - r * 0.7, r * 0.72, shade);
  canopyBlob(ctx, x - r * 0.5, y - r * 0.7, r * 0.72, base);
  canopyBlob(ctx, x, y - r * 1.15, r * 0.82, base);
  canopyBlob(ctx, x, y - r * 0.75, r, base);
  canopyBlob(ctx, x - r * 0.28, y - r * 1.25, r * 0.5, lit);
  canopyBlob(ctx, x - r * 0.62, y - r * 0.85, r * 0.32, lit);
  for (let i = 0; i < 9; i += 1) {
    const a = rng() * Math.PI * 2;
    const d = rng() * r * 0.85;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(230, 240, 180, 0.35)' : 'rgba(40, 66, 30, 0.35)';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y - r * 0.85 + Math.sin(a) * d * 0.7, 1.6 + rng() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(30, 45, 22, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y - r * 0.75, r, Math.PI * 0.95, Math.PI * 1.85);
  ctx.stroke();
}

function drawPineCrown(ctx, rng, x, y, r, size) {
  const dark = pick(rng, ['#2f5a3d', '#346041', '#2b5340']);
  const mid = '#3f6e49';
  const lit = '#528055';
  for (let layer = 0; layer < 3; layer += 1) {
    const w = r * (1.15 - layer * 0.24);
    const baseY = y - r * 0.15 - layer * r * 0.62;
    const tipY = baseY - r * 0.95;
    ctx.beginPath();
    ctx.moveTo(x, tipY);
    ctx.lineTo(x - w, baseY);
    ctx.quadraticCurveTo(x, baseY + r * 0.16, x + w, baseY);
    ctx.closePath();
    ctx.fillStyle = layer === 0 ? dark : mid;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, tipY);
    ctx.lineTo(x - w * 0.85, baseY - 2);
    ctx.lineTo(x - w * 0.15, baseY - 4);
    ctx.closePath();
    ctx.fillStyle = lit;
    ctx.globalAlpha = 0.35;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawPalmCrown(ctx, rng, x, y, r, size) {
  const lean = (rng() - 0.5) * 0.5;
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 5 * size;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * r * 2, y - r * 0.9, x + lean * r * 2.6, y - r * 1.7);
  ctx.stroke();
  const topX = x + lean * r * 2.6;
  const topY = y - r * 1.7;
  for (let i = 0; i < 7; i += 1) {
    const a = -Math.PI * 0.15 + (i / 6) * Math.PI * 1.3;
    const len = r * (1.25 + rng() * 0.3);
    const ex = topX + Math.cos(a) * len;
    const ey = topY + Math.sin(a) * len * 0.55 + r * 0.15;
    ctx.strokeStyle = i % 2 === 0 ? '#4f7f3e' : '#5d8f45';
    ctx.lineWidth = 6 * size;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo((topX + ex) / 2, topY - r * 0.45, ex, ey);
    ctx.stroke();
  }
  ctx.fillStyle = '#6b4c2c';
  ctx.beginPath();
  ctx.arc(topX, topY, 5 * size, 0, Math.PI * 2);
  ctx.fill();
}

// A gabled cottage: shadow, plastered wall with door and windows, striped roof and ridge.
export function drawHouse(ctx, x, y, w, h, opts = {}) {
  const roof = opts.roof ?? COLORS.coral;
  const wall = opts.wall ?? COLORS.wall;
  const roofH = h * 0.58;
  ctx.fillStyle = 'rgba(40, 30, 20, 0.18)';
  roundRectPath(ctx, x + 8, y + 10, w, h, 6);
  ctx.fill();
  ctx.fillStyle = wall;
  ctx.fillRect(x, y + roofH, w, h - roofH);
  ctx.fillStyle = 'rgba(100, 78, 50, 0.12)';
  ctx.fillRect(x, y + h - 7, w, 7);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x + w * 0.43, y + roofH + (h - roofH) * 0.22, w * 0.14, (h - roofH) * 0.78);
  ctx.fillStyle = 'rgba(255, 225, 150, 0.9)';
  ctx.fillRect(x + w * 0.16, y + roofH + 7, w * 0.15, h * 0.12);
  ctx.fillRect(x + w * 0.69, y + roofH + 7, w * 0.15, h * 0.12);
  ctx.strokeStyle = 'rgba(70, 50, 30, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + w * 0.16, y + roofH + 7, w * 0.15, h * 0.12);
  ctx.strokeRect(x + w * 0.69, y + roofH + 7, w * 0.15, h * 0.12);
  ctx.beginPath();
  ctx.moveTo(x - 6, y + roofH);
  ctx.lineTo(x + w * 0.16, y);
  ctx.lineTo(x + w * 0.84, y);
  ctx.lineTo(x + w + 6, y + roofH);
  ctx.closePath();
  ctx.fillStyle = roof;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 6, y + roofH);
  ctx.lineTo(x + w * 0.16, y);
  ctx.lineTo(x + w * 0.5, y);
  ctx.lineTo(x + w * 0.5, y + roofH);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 238, 205, 0.24)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(60, 40, 25, 0.3)';
  ctx.lineWidth = 1.5;
  for (let f = 0.25; f < 1; f += 0.22) {
    const yy = y + roofH * f;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.16 - 6 * f, yy);
    ctx.lineTo(x + w * 0.84 + 6 * f, yy);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y + 2);
  ctx.lineTo(x + w * 0.5, y + roofH);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(50, 32, 20, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + roofH);
  ctx.lineTo(x + w * 0.16, y);
  ctx.lineTo(x + w * 0.84, y);
  ctx.lineTo(x + w + 6, y + roofH);
  ctx.stroke();
  if (opts.chimney) {
    ctx.fillStyle = '#9b8f7b';
    ctx.fillRect(x + w * 0.7, y - 14, 12, 20);
    ctx.fillStyle = '#6f6555';
    ctx.fillRect(x + w * 0.7, y - 14, 12, 4);
  }
  if (opts.post) {
    fillRound(ctx, x + w * 0.3, y + roofH - 2, w * 0.4, 16, 3, '#f8edd4');
    ctx.strokeStyle = 'rgba(60, 40, 25, 0.5)';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, x + w * 0.3, y + roofH - 2, w * 0.4, 16, 3);
    ctx.stroke();
    ctx.fillStyle = COLORS.coral;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + roofH + 2);
    ctx.lineTo(x + w * 0.5 + 6, y + roofH + 6);
    ctx.lineTo(x + w * 0.5, y + roofH + 10);
    ctx.lineTo(x + w * 0.5 - 6, y + roofH + 6);
    ctx.closePath();
    ctx.fill();
  }
}

// A market stall: striped awning, wooden counter and a row of bright goods.
export function drawStall(ctx, x, y, w, h, awnA = '#d9603f', awnB = '#f6ecd4') {
  ctx.fillStyle = 'rgba(40, 30, 20, 0.18)';
  roundRectPath(ctx, x + 5, y + 6, w, h, 5);
  ctx.fill();
  ctx.fillStyle = '#a47344';
  ctx.fillRect(x, y + h * 0.55, w, h * 0.45);
  ctx.fillStyle = 'rgba(80, 50, 25, 0.25)';
  ctx.fillRect(x, y + h - 6, w, 6);
  ctx.fillStyle = '#7b5430';
  ctx.fillRect(x + 3, y + 2, 5, h * 0.55);
  ctx.fillRect(x + w - 8, y + 2, 5, h * 0.55);
  const stripes = 6;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? awnA : awnB;
    ctx.fillRect(x - 5 + (i * (w + 10)) / stripes, y, (w + 10) / stripes, h * 0.52);
  }
  ctx.fillStyle = 'rgba(40, 25, 15, 0.22)';
  ctx.beginPath();
  for (let i = 0; i < stripes; i += 1) {
    const cx = x - 5 + ((i + 0.5) * (w + 10)) / stripes;
    ctx.moveTo(cx - (w + 10) / stripes / 2, y + h * 0.52);
    ctx.arc(cx, y + h * 0.52, (w + 10) / stripes / 2, 0, Math.PI);
  }
  ctx.fill();
  const goods = ['#e8873f', '#f2c94c', '#c94b3f', '#7fa04a', '#f6ecd4', '#d98fb0'];
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = goods[i % goods.length];
    ctx.beginPath();
    ctx.arc(x + 8 + (i * (w - 16)) / 6, y + h * 0.74, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The windmill's stone tower; its four sails are drawn at runtime so they can turn.
export function drawWindmillBase(ctx, x, y) {
  groundShadow(ctx, x + 10, y + 12, 52, 26, 0.2);
  ctx.fillStyle = '#b3a58c';
  ctx.beginPath();
  ctx.arc(x, y, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2e7d0';
  ctx.beginPath();
  ctx.arc(x, y - 2, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 70, 50, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - 2, 34, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.fillStyle = 'rgba(120, 100, 76, 0.35)';
    ctx.fillRect(x + Math.cos(a) * 27 - 2, y - 2 + Math.sin(a) * 27 - 2, 4, 4);
  }
  ctx.fillStyle = '#7a5230';
  roundRectPath(ctx, x - 7, y + 14, 14, 20, 4);
  ctx.fill();
  ctx.fillStyle = '#b0563a';
  ctx.beginPath();
  ctx.arc(x, y - 6, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 235, 200, 0.25)';
  ctx.beginPath();
  ctx.arc(x - 6, y - 11, 9, 0, Math.PI * 2);
  ctx.fill();
}

// The lighthouse on its rock: stone base, banded tower and the glass lantern room.
export function drawLighthouse(ctx, x, y) {
  groundShadow(ctx, x + 14, y + 16, 78, 44, 0.2);
  ctx.fillStyle = '#8f8470';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 68, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b3a78f';
  ctx.beginPath();
  ctx.ellipse(x, y, 60, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(110, 150, 80, 0.35)';
  for (let i = 0; i < 14; i += 1) {
    const a = i * 2.4;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 50, y + Math.sin(a) * 36, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f7f0df';
  ctx.beginPath();
  ctx.arc(x, y, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c2553b';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(x, y, 32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90, 70, 50, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7a5230';
  roundRectPath(ctx, x - 8, y + 30, 16, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#d8ccb4';
  ctx.beginPath();
  ctx.arc(x, y, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fc2c4';
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(x - 5, y - 5, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8b6f4f';
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();
}

// A ring of standing stones on a low mound, with an altar and an unlit brazier.
export function drawShrine(ctx, x, y) {
  ctx.fillStyle = 'rgba(140, 160, 86, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x, y, 168, 124, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(180, 190, 110, 0.5)';
  ctx.beginPath();
  ctx.ellipse(x - 8, y - 10, 132, 96, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const sx = x + Math.cos(a) * 118;
    const sy = y + Math.sin(a) * 84;
    const tall = 30 + ((i * 7) % 12);
    ctx.fillStyle = 'rgba(40, 32, 22, 0.2)';
    ctx.beginPath();
    ctx.ellipse(sx + 7, sy + 8, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    fillRound(ctx, sx - 9, sy - tall / 2, 18, tall, 6, i % 2 === 0 ? '#b7ab94' : '#a79b84');
    ctx.fillStyle = 'rgba(255, 248, 230, 0.25)';
    ctx.fillRect(sx - 6, sy - tall / 2 + 3, 4, tall - 8);
    ctx.fillStyle = 'rgba(60, 48, 34, 0.5)';
    ctx.beginPath();
    ctx.arc(sx, sy - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(40, 32, 22, 0.2)';
  roundRectPath(ctx, x - 26, y - 8, 64, 42, 8);
  ctx.fill();
  fillRound(ctx, x - 32, y - 20, 64, 40, 8, '#c0b49d');
  ctx.fillStyle = 'rgba(255, 248, 230, 0.25)';
  roundRectPath(ctx, x - 28, y - 17, 56, 12, 5);
  ctx.fill();
  ctx.fillStyle = '#6e6252';
  ctx.beginPath();
  ctx.arc(x, y - 4, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4b4136';
  ctx.beginPath();
  ctx.arc(x, y - 4, 10, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = 'rgba(220, 210, 190, 0.6)';
    ctx.beginPath();
    ctx.ellipse(x - 120 + i * 58, y + 108 + (i % 2) * 8, 13, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The stone bridge over the Kitefall River, with parapets, posts and mossy joints.
export function drawBridge(ctx, bridge) {
  const { x, y, width: w, height: h } = bridge;
  ctx.fillStyle = 'rgba(12, 34, 38, 0.42)';
  roundRectPath(ctx, x - 8, y + 12, w + 16, h + 4, 8);
  ctx.fill();
  ctx.fillStyle = '#b6a98f';
  ctx.fillRect(x, y + 12, w, h - 24);
  ctx.strokeStyle = 'rgba(90, 78, 60, 0.45)';
  ctx.lineWidth = 1.5;
  for (let yy = y + 24; yy < y + h - 12; yy += 12) {
    ctx.beginPath();
    ctx.moveTo(x + 4, yy);
    ctx.lineTo(x + w - 4, yy);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i += 1) {
    const xx = x + 18 + i * 32;
    ctx.beginPath();
    ctx.moveTo(xx, y + 12);
    ctx.lineTo(xx, y + h - 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#d6cab2';
  ctx.fillRect(x, y, w, 15);
  ctx.fillRect(x, y + h - 15, w, 15);
  ctx.fillStyle = 'rgba(255, 248, 230, 0.35)';
  ctx.fillRect(x, y, w, 5);
  ctx.fillStyle = 'rgba(70, 56, 40, 0.55)';
  for (let i = 0; i < 9; i += 1) {
    ctx.fillRect(x + 8 + i * 30, y, 7, 15);
    ctx.fillRect(x + 8 + i * 30, y + h - 15, 7, 15);
  }
  ctx.fillStyle = '#cfc3aa';
  roundRectPath(ctx, x - 5, y - 5, 18, h + 10, 6);
  ctx.fill();
  roundRectPath(ctx, x + w - 13, y - 5, 18, h + 10, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(110, 140, 80, 0.5)';
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 20 + i * 30, y + 5 + (i % 2) * 4, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The wooden harbor pier, its posts and its planks.
export function drawPier(ctx, pier) {
  const { x, y, width: w, height: h } = pier;
  ctx.fillStyle = 'rgba(10, 32, 36, 0.35)';
  ctx.fillRect(x + 7, y + 8, w, h);
  ctx.fillStyle = '#b88958';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(90, 56, 28, 0.28)';
  for (let yy = y + 6; yy < y + h; yy += 9) ctx.fillRect(x, yy, w, 2);
  ctx.fillStyle = '#8a6138';
  ctx.fillRect(x, y, 5, h);
  ctx.fillRect(x + w - 5, y, 5, h);
  ctx.fillStyle = '#5f4226';
  for (let yy = y + 8; yy < y + h; yy += 24) {
    ctx.beginPath();
    ctx.arc(x - 2, yy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + w + 2, yy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath();
  ctx.arc(x + w - 12, y + 14, 6, 0, Math.PI * 2);
  ctx.fill();
}

// A fenced crop field with rows of whatever is growing.
export function drawField(ctx, x, y, w, h, crop) {
  const palettes = {
    wheat: ['#d8b65a', '#efd27c', '#b8933c'],
    cabbage: ['#6f9444', '#8fb257', '#55763a'],
    lavender: ['#8d76b6', '#a892cf', '#6f5c94'],
  };
  const [base, top, row] = palettes[crop] ?? palettes.wheat;
  ctx.fillStyle = 'rgba(70, 60, 35, 0.18)';
  roundRectPath(ctx, x + 5, y + 6, w, h, 6);
  ctx.fill();
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = row;
  for (let yy = y + 6; yy < y + h - 2; yy += 11) {
    for (let xx = x + 5; xx < x + w - 4; xx += 13) {
      ctx.beginPath();
      ctx.ellipse(xx + ((yy - y) % 22 === 0 ? 0 : 5), yy, 4, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = top;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(x, y, w, 6);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(70, 54, 30, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

// Post-and-rail fencing along a polyline.
export function drawFence(ctx, points, closed = false) {
  const segments = [];
  for (let i = 0; i + 1 < points.length; i += 1) segments.push([points[i], points[i + 1]]);
  if (closed) segments.push([points[points.length - 1], points[0]]);
  ctx.strokeStyle = '#9a7448';
  ctx.lineWidth = 2.5;
  for (const [a, b] of segments) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.round(len / 24));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const px = a[0] + (b[0] - a[0]) * t;
      const py = a[1] + (b[1] - a[1]) * t;
      ctx.fillStyle = '#7c5c38';
      ctx.fillRect(px - 2.5, py - 11, 5, 15);
    }
    ctx.beginPath();
    ctx.moveTo(a[0], a[1] - 7);
    ctx.lineTo(b[0], b[1] - 7);
    ctx.moveTo(a[0], a[1] - 2);
    ctx.lineTo(b[0], b[1] - 2);
    ctx.stroke();
  }
}

export function drawSignpost(ctx, x, y) {
  groundShadow(ctx, x + 4, y + 6, 14, 6, 0.2);
  ctx.fillStyle = '#7c5c38';
  ctx.fillRect(x - 3, y - 44, 6, 48);
  fillRound(ctx, x - 22, y - 52, 40, 14, 3, '#e8d7ae');
  fillRound(ctx, x - 6, y - 36, 38, 13, 3, '#dcc79a');
  ctx.fillStyle = COLORS.coral;
  ctx.beginPath();
  ctx.moveTo(x, y - 66);
  ctx.lineTo(x + 7, y - 58);
  ctx.lineTo(x, y - 50);
  ctx.lineTo(x - 7, y - 58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60, 40, 25, 0.6)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y - 50);
  ctx.quadraticCurveTo(x + 8, y - 40, x + 4, y - 30);
  ctx.stroke();
}

export function drawBoat(ctx, x, y, flip = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.fillStyle = 'rgba(8, 30, 34, 0.3)';
  ctx.beginPath();
  ctx.ellipse(4, 7, 48, 17, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a06a3f';
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 16, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b98a';
  ctx.beginPath();
  ctx.ellipse(0, -1, 34, 10, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 60, 30, 0.4)';
  ctx.lineWidth = 1.2;
  for (let i = -24; i <= 24; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, -9);
    ctx.lineTo(i, 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(-2, -38, 5, 38);
  ctx.fillStyle = '#f4ead2';
  roundRectPath(ctx, -8, -34, 17, 18, 4);
  ctx.fill();
  ctx.fillStyle = COLORS.coral;
  ctx.beginPath();
  ctx.moveTo(3, -44);
  ctx.lineTo(16, -39);
  ctx.lineTo(3, -34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawCamp(ctx, x, y) {
  groundShadow(ctx, x + 4, y + 6, 52, 26, 0.16);
  ctx.fillStyle = '#d9c7a2';
  ctx.beginPath();
  ctx.moveTo(x - 46, y + 16);
  ctx.lineTo(x, y - 34);
  ctx.lineTo(x + 46, y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b89f75';
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 16);
  ctx.lineTo(x, y - 12);
  ctx.lineTo(x + 14, y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(80, 60, 40, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 46, y + 16);
  ctx.lineTo(x, y - 34);
  ctx.lineTo(x + 46, y + 16);
  ctx.stroke();
  ctx.fillStyle = '#8f8574';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + 58 + Math.cos(a) * 13, y + 20 + Math.sin(a) * 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#6b4a2b';
  ctx.beginPath();
  ctx.ellipse(x + 58, y + 20, 10, 5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a47344';
  roundRectPath(ctx, x - 86, y + 10, 34, 9, 4);
  ctx.fill();
}

export function drawWreck(ctx, x, y) {
  groundShadow(ctx, x + 8, y + 10, 70, 30, 0.18);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.18);
  ctx.fillStyle = '#8a6a48';
  ctx.beginPath();
  ctx.moveTo(-58, 8);
  ctx.quadraticCurveTo(-30, -34, 30, -30);
  ctx.quadraticCurveTo(60, -28, 64, 6);
  ctx.quadraticCurveTo(30, 30, -20, 26);
  ctx.quadraticCurveTo(-50, 22, -58, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5f452c';
  ctx.lineWidth = 3;
  for (let i = -44; i <= 46; i += 15) {
    ctx.beginPath();
    ctx.moveTo(i, -24);
    ctx.lineTo(i + 4, 22);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(6, -26);
  ctx.lineTo(24, -70);
  ctx.stroke();
  ctx.fillStyle = 'rgba(244, 234, 210, 0.75)';
  ctx.beginPath();
  ctx.moveTo(12, -34);
  ctx.lineTo(48, -48);
  ctx.lineTo(34, -14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(80, 110, 60, 0.6)';
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath();
    ctx.arc(x - 50 + i * 14, y + 26 + (i % 3) * 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A broad tree hung with the kites of festivals past.
export function drawKiteTree(ctx, rng, x, y) {
  drawTree(ctx, rng, x, y, 'round', 2.3);
  const kites = ['#d9603f', '#efbf4e', '#3f7c78', '#e8873f', '#8d76b6', '#f6ecd4'];
  for (let i = 0; i < 6; i += 1) {
    const kx = x - 70 + i * 27;
    const ky = y - 66 - (i % 3) * 14;
    ctx.strokeStyle = 'rgba(60, 44, 30, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 40 + i * 15, y - 96);
    ctx.lineTo(kx, ky);
    ctx.stroke();
    ctx.fillStyle = kites[i];
    ctx.beginPath();
    ctx.moveTo(kx, ky - 9);
    ctx.lineTo(kx + 7, ky);
    ctx.lineTo(kx, ky + 11);
    ctx.lineTo(kx - 7, ky);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(50, 34, 22, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(kx, ky + 11);
    ctx.quadraticCurveTo(kx + 8, ky + 20, kx + 2, ky + 30);
    ctx.stroke();
  }
}

// The market square: warm cobbles with a kite mosaic underfoot.
export function drawPlaza(ctx, x, y, rx, ry, rng) {
  ctx.fillStyle = 'rgba(70, 58, 36, 0.14)';
  ctx.beginPath();
  ctx.ellipse(x + 5, y + 6, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8c49c';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 220; i += 1) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng());
    const px = x + Math.cos(a) * rx * d * 0.95;
    const py = y + Math.sin(a) * ry * d * 0.95;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(255, 246, 222, 0.5)' : 'rgba(150, 124, 84, 0.28)';
    ctx.beginPath();
    ctx.ellipse(px, py, 5 + rng() * 4, 3 + rng() * 2, rng() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(120, 96, 62, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.2);
  ctx.fillStyle = 'rgba(217, 96, 63, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(26, 0);
  ctx.lineTo(0, 34);
  ctx.lineTo(-26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(246, 236, 212, 0.75)';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(17, 0);
  ctx.lineTo(0, 22);
  ctx.lineTo(-17, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(217, 96, 63, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.quadraticCurveTo(16, 52, 4, 66);
  ctx.stroke();
  ctx.restore();
}

export function drawWell(ctx, x, y) {
  groundShadow(ctx, x + 3, y + 5, 24, 12, 0.2);
  ctx.fillStyle = '#a89b83';
  ctx.beginPath();
  ctx.arc(x, y, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfc3ab';
  ctx.beginPath();
  ctx.arc(x, y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c4b4f';
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(150, 200, 200, 0.35)';
  ctx.beginPath();
  ctx.arc(x - 4, y - 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7c5c38';
  ctx.fillRect(x - 16, y - 30, 4, 16);
  ctx.fillRect(x + 12, y - 30, 4, 16);
  ctx.fillStyle = '#b0563a';
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 28);
  ctx.lineTo(x, y - 42);
  ctx.lineTo(x + 22, y - 28);
  ctx.closePath();
  ctx.fill();
}

export function drawCrates(ctx, x, y, rng) {
  for (let i = 0; i < 3; i += 1) {
    const px = x + i * 18 - 18;
    const py = y + (i % 2) * 8;
    ctx.fillStyle = 'rgba(40, 30, 20, 0.18)';
    ctx.fillRect(px + 3, py + 4, 17, 17);
    ctx.fillStyle = i === 1 ? '#b88958' : '#a47344';
    ctx.fillRect(px, py, 17, 17);
    ctx.strokeStyle = 'rgba(70, 45, 22, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px, py, 17, 17);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 17, py + 17);
    ctx.stroke();
  }
  if (rng() > 0.4) {
    ctx.fillStyle = '#8a6138';
    ctx.beginPath();
    ctx.arc(x + 30, y + 16, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 210, 0.25)';
    ctx.beginPath();
    ctx.arc(x + 27, y + 13, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawRocks(ctx, rng, x, y) {
  for (let i = 0; i < 2 + Math.floor(rng() * 2); i += 1) {
    const px = x + (rng() - 0.5) * 30;
    const py = y + (rng() - 0.5) * 18;
    const r = 6 + rng() * 8;
    groundShadow(ctx, px + 3, py + 4, r * 1.1, r * 0.55, 0.16);
    ctx.fillStyle = i === 0 ? '#b5aa93' : '#9d927c';
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.7, rng() * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 250, 235, 0.3)';
    ctx.beginPath();
    ctx.ellipse(px - r * 0.25, py - r * 0.25, r * 0.45, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawBench(ctx, x, y, flip = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.fillStyle = 'rgba(40, 30, 20, 0.16)';
  ctx.fillRect(-18, 3, 40, 10);
  ctx.fillStyle = '#a47344';
  ctx.fillRect(-22, -4, 44, 7);
  ctx.fillRect(-22, -13, 44, 5);
  ctx.fillStyle = '#6d4727';
  ctx.fillRect(-19, 3, 5, 10);
  ctx.fillRect(14, 3, 5, 10);
  ctx.restore();
}

// A hanging lamp post; the runtime draws its halo when the evening comes.
export function drawLampPost(ctx, x, y) {
  groundShadow(ctx, x + 3, y + 4, 10, 5, 0.18);
  ctx.fillStyle = '#5d4a34';
  ctx.fillRect(x - 2, y - 36, 4, 38);
  ctx.fillStyle = '#7c5c38';
  ctx.fillRect(x - 8, y - 40, 16, 5);
  ctx.fillStyle = '#f7e3a1';
  ctx.beginPath();
  ctx.arc(x, y - 34, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60, 44, 30, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y - 34, 5, 0, Math.PI * 2);
  ctx.stroke();
}

// A flower bed of small bright dots around a point.
export function drawFlowers(ctx, rng, x, y, count = 6) {
  const palette = ['#f6ecd4', '#f2c94c', '#e8873f', '#d98fb0', '#b8c7e8'];
  for (let i = 0; i < count; i += 1) {
    const px = x + (rng() - 0.5) * 46;
    const py = y + (rng() - 0.5) * 30;
    ctx.fillStyle = pick(rng, palette);
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(70, 100, 50, 0.6)';
    ctx.fillRect(px - 0.8, py, 1.6, 5);
  }
}
