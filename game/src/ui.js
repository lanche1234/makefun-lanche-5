// The interface, all drawn on the same canvas: task card, minimap and clock, compass,
// location banners, the dialogue box, the full island atlas, and the title, pause and
// festival screens. Text is kept large and high-contrast so it reads at a glance.

import { VIEW, COLORS, FONTS, CLOCK, WORLD } from './config.js';
import { clamp } from './rng.js';
import { roundRectPath } from './art.js';
import { NPCS, LANTERNS, NPC_BY_ID } from './quests.js';
import { formatClock, timeOfDay, duskFactor, nightFactor } from './game.js';
import { NODES, ROADS } from './route.js';
import { PLAYER_PALETTE } from './player.js';

function panel(ctx, x, y, w, h, r, opts = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(18, 10, 4, 0.38)';
  ctx.shadowBlur = opts.blur ?? 26;
  ctx.shadowOffsetY = 9;
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = opts.fill ?? 'rgba(249, 239, 217, 0.95)';
  ctx.fill();
  ctx.restore();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = opts.edge ?? 'rgba(112, 82, 50, 0.92)';
  ctx.lineWidth = opts.lineWidth ?? 2.5;
  ctx.stroke();
  roundRectPath(ctx, x + 5, y + 5, w - 10, h - 10, Math.max(2, r - 4));
  ctx.strokeStyle = 'rgba(150, 118, 74, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function txt(ctx, value, x, y, size, color, opts = {}) {
  ctx.font = `${opts.weight ?? 400} ${size}px ${opts.family ?? FONTS.body}`;
  ctx.fillStyle = color;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if (opts.spacing !== undefined && 'letterSpacing' in ctx) ctx.letterSpacing = `${opts.spacing}px`;
  ctx.fillText(value, x, y);
  if (opts.spacing !== undefined && 'letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

function wrap(ctx, value, maxWidth) {
  const words = String(value).split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const trial = current === '' ? word : `${current} ${word}`;
    if (ctx.measureText(trial).width > maxWidth && current !== '') {
      lines.push(current);
      current = word;
    } else {
      current = trial;
    }
  }
  if (current !== '') lines.push(current);
  return lines;
}

function paragraph(ctx, value, x, y, maxWidth, lineHeight, size, color, opts = {}) {
  ctx.font = `${opts.weight ?? 400} ${size}px ${opts.family ?? FONTS.body}`;
  const lines = wrap(ctx, value, maxWidth);
  for (let i = 0; i < lines.length; i += 1) {
    ctx.font = `${opts.weight ?? 400} ${size}px ${opts.family ?? FONTS.body}`;
    ctx.fillStyle = color;
    ctx.textAlign = opts.align ?? 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(lines[i], x, y + i * lineHeight);
  }
  return lines.length;
}

function keyCap(ctx, label, x, y, opts = {}) {
  ctx.font = `700 13px ${FONTS.body}`;
  const w = Math.max(28, ctx.measureText(label).width + 16);
  roundRectPath(ctx, x, y - 15, w, 26, 7);
  ctx.fillStyle = opts.fill ?? '#3b2b20';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 236, 200, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = opts.color ?? '#f9efd9';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y - 1);
  return w;
}

function kiteEmblem(ctx, x, y, size, color = COLORS.coral) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.72, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size * 0.72, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 246, 220, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.55);
  ctx.lineTo(size * 0.4, 0);
  ctx.lineTo(0, size * 0.55);
  ctx.lineTo(-size * 0.4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.08);
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.quadraticCurveTo(size * 0.7, size * 1.7, size * 0.2, size * 2.3);
  ctx.stroke();
  ctx.restore();
}

function compass(ctx, x, y, r, color = '#f9efd9') {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(249, 239, 217, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.coral;
  ctx.beginPath();
  ctx.moveTo(0, -r + 4);
  ctx.lineTo(r * 0.34, 2);
  ctx.lineTo(-r * 0.34, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color;
  ctx.font = `700 ${Math.round(r * 0.72)}px ${FONTS.body}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, r * 0.55);
  ctx.restore();
}

function markerFor(ctx, x, y, discovered, target, time) {
  ctx.save();
  ctx.translate(x, y);
  if (target) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.4);
    ctx.fillStyle = 'rgba(60, 40, 16, 0.7)';
    ctx.beginPath();
    ctx.moveTo(0, -8 - pulse * 2);
    ctx.lineTo(7 + pulse * 2, 0);
    ctx.lineTo(0, 8 + pulse * 2);
    ctx.lineTo(-7 - pulse * 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(0, -6 - pulse * 2);
    ctx.lineTo(5 + pulse * 2, 0);
    ctx.lineTo(0, 6 + pulse * 2);
    ctx.lineTo(-5 - pulse * 2, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = discovered ? '#f0c45c' : 'rgba(70, 52, 34, 0.55)';
    ctx.strokeStyle = 'rgba(52, 36, 22, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, discovered ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function playerMarker(ctx, x, y, dir, scale = 1) {
  const angle = dir === 'right' ? 0 : dir === 'down' ? Math.PI / 2 : dir === 'left' ? Math.PI : -Math.PI / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(40, 28, 16, 0.7)';
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, -7);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff6dc';
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -5.5);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-5, 5.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTaskCard(ctx, game) {
  const task = game.task();
  const x = 18;
  const y = 16;
  const w = 348;
  panel(ctx, x, y, w, 126, 14, { fill: 'rgba(250, 240, 218, 0.94)' });
  ctx.fillStyle = COLORS.gold;
  roundRectPath(ctx, x + 14, y + 14, 6, 34, 3);
  ctx.fill();
  txt(ctx, 'TASK', x + 28, y + 24, 11, COLORS.coralDeep, { weight: 700, spacing: 2 });
  txt(ctx, task.title, x + 28, y + 46, 20, COLORS.ink, { family: FONTS.title, weight: 700 });
  paragraph(ctx, task.text, x + 28, y + 70, w - 46, 19, 14, COLORS.inkSoft);
  if (task.progress !== '') {
    txt(ctx, task.progress, x + w - 16, y + 24, 15, COLORS.goldDeep, { weight: 700, align: 'right' });
  }
  if (game.log.stage >= 2) {
    for (let i = 0; i < 3; i += 1) {
      const px = x + 36 + i * 22;
      const py = y + 112;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = game.log.lit[i] ? COLORS.gold : 'rgba(120, 96, 64, 0.25)';
      ctx.fillRect(-6, -6, 12, 12);
      ctx.strokeStyle = 'rgba(80, 58, 36, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-6, -6, 12, 12);
      ctx.restore();
    }
    const lit = game.litCount();
    txt(ctx, lit === 3 ? 'All three lanterns are burning.' : 'Light the three festival lanterns.', x + 108, y + 116, 12, COLORS.inkSoft);
  }
}

function drawMinimap(ctx, game) {
  const { world, player, camera } = game;
  const x = 1026;
  const y = 16;
  const w = 236;
  const h = 170;
  const scale = Math.min(w / WORLD.width, h / WORLD.height);
  const ox = x + (w - WORLD.width * scale) / 2;
  const oy = y + (h - WORLD.height * scale) / 2;
  ctx.save();
  roundRectPath(ctx, x - 4, y - 4, w + 8, h + 8, 14);
  ctx.fillStyle = '#2c3a3b';
  ctx.fill();
  ctx.strokeStyle = 'rgba(239, 191, 78, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.clip();
  ctx.fillStyle = '#2e6f78';
  ctx.fillRect(x, y, w, h);
  ctx.drawImage(world.map, ox, oy, WORLD.width * scale, WORLD.height * scale);
  ctx.fillStyle = 'rgba(255, 190, 110, 0.08)';
  ctx.fillRect(x, y, w, h);

  if (game.route.length > 1) {
    ctx.strokeStyle = 'rgba(70, 44, 18, 0.6)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < game.route.length; i += 1) {
      const px = ox + game.route[i][0] * scale;
      const py = oy + game.route[i][1] * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (const lm of world.landmarks) {
    markerFor(ctx, ox + lm.x * scale, oy + lm.y * scale, game.log.discovered[lm.id] === true, false, game.time);
  }
  if (game.target !== null) {
    const tx = ox + game.target.x * scale;
    const ty = oy + game.target.y * scale;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-4.5, -4.5, 9, 9);
    ctx.strokeStyle = 'rgba(60, 40, 16, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-4.5, -4.5, 9, 9);
    ctx.restore();
  }
  playerMarker(ctx, ox + player.x * scale, oy + player.y * scale, player.dir, 1.15);
  // the camera's little window
  const viewW = VIEW.width / camera.zoom;
  const viewH = VIEW.height / camera.zoom;
  ctx.strokeStyle = 'rgba(255, 246, 220, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(ox + (camera.x - viewW / 2) * scale, oy + (camera.y - viewH / 2) * scale, viewW * scale, viewH * scale);
  ctx.restore();
  compass(ctx, x + 22, y + 22, 16);

  // Clock card under the map.
  const cy = y + h + 10;
  roundRectPath(ctx, x - 4, cy, w + 8, 46, 12);
  ctx.fillStyle = 'rgba(42, 32, 24, 0.86)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(239, 191, 78, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const dusk = duskFactor(game.clock);
  const night = nightFactor(game.clock);
  if (night > 0.4) {
    ctx.fillStyle = '#f6e6b8';
    ctx.beginPath();
    ctx.arc(x + 26, cy + 23, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(42, 32, 24, 0.95)';
    ctx.beginPath();
    ctx.arc(x + 31, cy + 20, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = dusk > 0.3 ? '#ff9d5c' : '#ffd166';
    ctx.beginPath();
    ctx.arc(x + 26, cy + 23, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dusk > 0.3 ? '#ff9d5c' : '#ffd166';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + 26 + Math.cos(a) * 11, cy + 23 + Math.sin(a) * 11);
      ctx.lineTo(x + 26 + Math.cos(a) * 14, cy + 23 + Math.sin(a) * 14);
      ctx.stroke();
    }
  }
  txt(ctx, formatClock(game.clock), x + 52, cy + 22, 20, '#f9efd9', { family: FONTS.title, weight: 700 });
  txt(ctx, timeOfDay(game.clock), x + 52, cy + 38, 12, 'rgba(249, 239, 217, 0.7)');
  if (game.player.bike) {
    roundRectPath(ctx, x + w - 92, cy + 11, 82, 24, 8);
    ctx.fillStyle = 'rgba(239, 191, 78, 0.92)';
    ctx.fill();
    txt(ctx, 'Bicycle', x + w - 51, cy + 28, 13, '#3a2b21', { weight: 700, align: 'center' });
  }
}

function drawBannerAndToast(ctx, game) {
  const time = game.time;
  if (game.banner !== null && time < game.banner.until) {
    const remain = game.banner.until - time;
    const alpha = clamp(remain / 0.5, 0, 1) * clamp((4 - remain) / 0.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = `700 32px ${FONTS.title}`;
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(34, 24, 16, 0.8)';
    ctx.strokeText(game.banner.title, 640, 62);
    ctx.fillStyle = '#fdf3d8';
    ctx.fillText(game.banner.title, 640, 62);
    ctx.fillStyle = 'rgba(239, 191, 78, 0.9)';
    ctx.fillRect(560, 72, 160, 2);
    ctx.font = `italic 15px ${FONTS.title}`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(34, 24, 16, 0.75)';
    ctx.strokeText(game.banner.sub, 640, 94);
    ctx.fillStyle = '#f6e6c2';
    ctx.fillText(game.banner.sub, 640, 94);
    ctx.restore();
  }
  if (game.toast !== null && time < game.toast.until) {
    const remain = game.toast.until - time;
    const alpha = clamp(remain / 0.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 15px ${FONTS.body}`;
    const w = ctx.measureText(game.toast.text).width + 44;
    const x = 640 - w / 2;
    roundRectPath(ctx, x, 116, w, 32, 16);
    ctx.fillStyle = game.toast.kind === 'quest' ? 'rgba(170, 74, 42, 0.92)' : 'rgba(42, 32, 24, 0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 226, 170, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fdf3d8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(game.toast.text, 640, 133);
    ctx.restore();
  }
}

function drawInteractPrompt(ctx, game) {
  if (game.dialogue !== null || game.near === null) return;
  const label = game.near.prompt;
  ctx.font = `600 16px ${FONTS.body}`;
  const tw = ctx.measureText(label).width;
  const w = tw + 66;
  const x = 640 - w / 2;
  roundRectPath(ctx, x, 654, w, 38, 19);
  ctx.fillStyle = 'rgba(42, 32, 24, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(239, 191, 78, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  keyCap(ctx, 'E', x + 12, 673);
  txt(ctx, label, x + 52, 678, 16, '#f9efd9', { weight: 600 });
}

function portrait(ctx, who, x, y, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (who === 'Kitefall') {
    ctx.fillStyle = '#f0d9a8';
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    kiteEmblem(ctx, x, y - 2, r * 0.5, COLORS.coral);
  } else {
    const npc = NPCS.find((n) => n.name === who);
    const pal = npc !== undefined ? npc.palette : PLAYER_PALETTE;
    ctx.fillStyle = pal.coat;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = pal.scarf;
    ctx.fillRect(x - r, y + r * 0.35, r * 2, r * 0.3);
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(x, y - r * 0.08, r * 0.46, 0, Math.PI * 2);
    ctx.fill();
    if (pal.hat !== undefined) {
      ctx.fillStyle = pal.hat;
      ctx.beginPath();
      ctx.ellipse(x, y - r * 0.42, r * 0.72, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      roundRectPath(ctx, x - r * 0.34, y - r * 0.82, r * 0.68, r * 0.42, 5);
      ctx.fill();
      ctx.fillStyle = pal.hatBand;
      ctx.fillRect(x - r * 0.34, y - r * 0.52, r * 0.68, r * 0.12);
    } else {
      ctx.fillStyle = pal.hair;
      ctx.beginPath();
      ctx.arc(x, y - r * 0.24, r * 0.5, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#3a2b21';
    ctx.beginPath();
    ctx.arc(x - r * 0.16, y - r * 0.02, 2, 0, Math.PI * 2);
    ctx.arc(x + r * 0.16, y - r * 0.02, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(80, 58, 36, 0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDialogue(ctx, game) {
  const d = game.dialogue;
  if (d === null) return;
  const line = d.lines[d.index];
  const x = 188;
  const y = 546;
  const w = 904;
  const h = 152;
  panel(ctx, x, y, w, h, 18, { fill: 'rgba(250, 240, 218, 0.97)' });
  ctx.font = `700 17px ${FONTS.body}`;
  const nameW = ctx.measureText(line.who).width + 44;
  roundRectPath(ctx, x + 24, y - 18, nameW, 34, 10);
  ctx.fillStyle = COLORS.coralDeep;
  ctx.fill();
  txt(ctx, line.who, x + 24 + nameW / 2, y + 5, 17, '#fdf3d8', { weight: 700, align: 'center' });
  portrait(ctx, line.who, x + 66, y + 82, 38);
  paragraph(ctx, line.text, x + 124, y + 56, w - 176, 29, 20, COLORS.ink, { family: FONTS.title });
  txt(ctx, `${d.index + 1} / ${d.lines.length}`, x + w - 26, y + h - 22, 12, 'rgba(109, 88, 68, 0.8)', { align: 'right' });
  ctx.font = `700 13px ${FONTS.body}`;
  const hint = 'E / Space';
  const hw = ctx.measureText(hint).width + 26;
  keyCap(ctx, hint, x + w - 30 - hw, y + h - 14);
  txt(ctx, 'continue', x + w - 38 - hw, y + h - 18, 12, 'rgba(109, 88, 68, 0.8)', { align: 'right' });
}

function drawLandmarkRow(ctx, lm, discovered, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = discovered ? COLORS.gold : 'rgba(120, 96, 64, 0.25)';
  ctx.fillRect(-5, -5, 10, 10);
  ctx.strokeStyle = 'rgba(80, 58, 36, 0.6)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-5, -5, 10, 10);
  ctx.restore();
  txt(ctx, lm.name, x + 16, y + 5, 14, discovered ? COLORS.ink : 'rgba(90, 72, 52, 0.55)', { weight: discovered ? 600 : 400 });
}

function drawMapOverlay(ctx, game) {
  const { world } = game;
  const time = game.time;
  ctx.fillStyle = 'rgba(22, 16, 10, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 48, 22, 1184, 676, 22, { fill: 'rgba(248, 237, 214, 0.98)', blur: 30 });
  txt(ctx, 'Kitefall Coast', 88, 68, 36, COLORS.ink, { family: FONTS.title, weight: 700 });
  txt(ctx, 'ISLAND ATLAS', 358, 66, 12, COLORS.coralDeep, { weight: 700, spacing: 2.5 });
  txt(ctx, 'one evening, on foot or on two wheels', 1152, 66, 14, COLORS.inkSoft, { align: 'right', family: FONTS.title });
  ctx.strokeStyle = 'rgba(120, 90, 56, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(88, 84);
  ctx.lineTo(1152, 84);
  ctx.stroke();

  // The map proper.
  const mx = 88;
  const my = 100;
  const mw = 800;
  const mh = 578;
  const scale = Math.min(mw / WORLD.width, mh / WORLD.height);
  const ox = mx + (mw - WORLD.width * scale) / 2;
  const oy = my + (mh - WORLD.height * scale) / 2;
  ctx.save();
  roundRectPath(ctx, mx - 4, my - 4, mw + 8, mh + 8, 12);
  ctx.fillStyle = '#2c3a3b';
  ctx.fill();
  roundRectPath(ctx, mx, my, mw, mh, 8);
  ctx.clip();
  ctx.fillStyle = '#2e6f78';
  ctx.fillRect(mx, my, mw, mh);
  ctx.drawImage(world.map, ox, oy, WORLD.width * scale, WORLD.height * scale);
  ctx.fillStyle = 'rgba(255, 198, 120, 0.07)';
  ctx.fillRect(mx, my, mw, mh);
  // roads, drawn again so they read clearly at atlas size
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    for (let i = 0; i < road.points.length; i += 1) {
      const px = ox + road.points[i][0] * scale;
      const py = oy + road.points[i][1] * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(70, 44, 18, 0.55)';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = '#f0cf8a';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (game.route.length > 1) {
    ctx.beginPath();
    for (let i = 0; i < game.route.length; i += 1) {
      const px = ox + game.route[i][0] * scale;
      const py = oy + game.route[i][1] * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(70, 44, 18, 0.6)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  for (const lm of world.landmarks) {
    const px = ox + lm.x * scale;
    const py = oy + lm.y * scale;
    markerFor(ctx, px, py, game.log.discovered[lm.id] === true, false, time);
  }
  if (game.target !== null) {
    markerFor(ctx, ox + game.target.x * scale, oy + game.target.y * scale, true, true, time);
  }
  playerMarker(ctx, ox + game.player.x * scale, oy + game.player.y * scale, game.player.dir, 1.5);
  ctx.restore();
  for (const lm of world.landmarks) {
    const px = ox + lm.x * scale;
    const py = oy + lm.y * scale;
    const discovered = game.log.discovered[lm.id] === true;
    ctx.font = `600 12px ${FONTS.body}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const label = lm.name;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(250, 240, 218, 0.92)';
    ctx.strokeText(label, px + 10, py - 9);
    ctx.fillStyle = discovered ? '#3a2b21' : 'rgba(90, 72, 52, 0.7)';
    ctx.fillText(label, px + 10, py - 9);
  }
  compass(ctx, mx + mw - 34, my + 38, 26, COLORS.ink);
  // scale bar
  ctx.fillStyle = 'rgba(58, 43, 33, 0.7)';
  ctx.fillRect(mx + 18, my + mh - 26, 120, 3);
  ctx.fillRect(mx + 18, my + mh - 32, 3, 12);
  ctx.fillRect(mx + 135, my + mh - 32, 3, 12);
  txt(ctx, 'a five-minute ride', mx + 148, my + mh - 20, 11, 'rgba(58, 43, 33, 0.75)');

  // Sidebar: the task, the landmarks, the controls.
  const sx = 916;
  const task = game.task();
  txt(ctx, 'TASK', sx, 116, 11, COLORS.coralDeep, { weight: 700, spacing: 2 });
  let ty = 144;
  ctx.font = `700 19px ${FONTS.title}`;
  const titleLines = wrap(ctx, task.title, 262);
  for (const line of titleLines) {
    txt(ctx, line, sx, ty, 19, COLORS.ink, { family: FONTS.title, weight: 700 });
    ty += 24;
  }
  ty += 4;
  ty += paragraph(ctx, task.text, sx, ty, 262, 20, 14, COLORS.inkSoft) * 20 + 10;
  if (task.progress !== '') txt(ctx, task.progress, sx + 262, 116, 14, COLORS.goldDeep, { weight: 700, align: 'right' });
  ctx.strokeStyle = 'rgba(120, 90, 56, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, ty);
  ctx.lineTo(sx + 262, ty);
  ctx.stroke();
  ty += 28;
  txt(ctx, 'LANDMARKS', sx, ty, 11, COLORS.coralDeep, { weight: 700, spacing: 2 });
  txt(ctx, `${game.log.discoveredCount} / ${world.landmarks.length} found`, sx + 262, ty, 11, COLORS.inkSoft, { align: 'right' });
  ty += 24;
  for (const lm of world.landmarks) {
    drawLandmarkRow(ctx, lm, game.log.discovered[lm.id] === true, sx + 8, ty);
    ty += 24;
  }
  ty += 8;
  ctx.strokeStyle = 'rgba(120, 90, 56, 0.35)';
  ctx.beginPath();
  ctx.moveTo(sx, ty);
  ctx.lineTo(sx + 262, ty);
  ctx.stroke();
  ty += 26;
  txt(ctx, 'CONTROLS', sx, ty, 11, COLORS.coralDeep, { weight: 700, spacing: 2 });
  ty += 22;
  for (const [key, what] of [['WASD', 'walk and steer'], ['F', 'bicycle'], ['E', 'talk, light, read'], ['M / Esc', 'close the atlas']]) {
    txt(ctx, key, sx, ty, 13, COLORS.ink, { weight: 700 });
    txt(ctx, what, sx + 86, ty, 13, COLORS.inkSoft);
    ty += 22;
  }
  txt(ctx, 'Kitefall Coast · a small open world drawn in canvas', 1152, 682, 11, 'rgba(109, 88, 68, 0.75)', { align: 'right' });
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(22, 16, 10, 0.34)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, 'rgba(22, 16, 10, 0.1)');
  g.addColorStop(1, 'rgba(22, 16, 10, 0.5)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 316, 78, 648, 568, 26, { fill: 'rgba(249, 239, 217, 0.95)', blur: 34 });
  kiteEmblem(ctx, 640, 150, 30);
  txt(ctx, 'KITEFALL COAST', 640, 242, 62, COLORS.ink, { family: FONTS.title, weight: 700, align: 'center', spacing: 3 });
  txt(ctx, 'A lantern-lit island, one evening, on foot or on two wheels.', 640, 278, 17, COLORS.inkSoft, { family: FONTS.title, align: 'center' });
  ctx.strokeStyle = 'rgba(120, 90, 56, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(420, 300);
  ctx.lineTo(860, 300);
  ctx.stroke();
  const rows = [
    ['WASD / arrows', 'walk and steer'],
    ['F', 'mount or leave the bicycle'],
    ['E', 'talk, light, read'],
    ['M', 'open the island atlas'],
    ['Esc', 'pause'],
  ];
  let y = 342;
  for (const [key, what] of rows) {
    const w = keyCap(ctx, key, 452, y);
    txt(ctx, what, 452 + w + 18, y + 5, 16, COLORS.ink, { weight: 600 });
    y += 38;
  }
  ctx.strokeStyle = 'rgba(120, 90, 56, 0.4)';
  ctx.beginPath();
  ctx.moveTo(420, 542);
  ctx.lineTo(860, 542);
  ctx.stroke();
  const pulse = 0.65 + 0.35 * Math.sin(game.time * 3);
  ctx.globalAlpha = pulse;
  txt(ctx, 'Press Enter or click to begin', 640, 582, 22, COLORS.coralDeep, { family: FONTS.title, weight: 700, align: 'center' });
  ctx.globalAlpha = 1;
  txt(ctx, 'Wren needs a letter delivered before the Kite Festival.', 640, 614, 13, COLORS.inkSoft, { align: 'center' });
}

function drawPause(ctx, game) {
  ctx.fillStyle = 'rgba(22, 16, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 420, 170, 440, 372, 22);
  txt(ctx, 'Paused', 640, 226, 38, COLORS.ink, { family: FONTS.title, weight: 700, align: 'center' });
  const task = game.task();
  txt(ctx, task.title, 640, 266, 18, COLORS.coralDeep, { family: FONTS.title, weight: 700, align: 'center' });
  paragraph(ctx, task.text, 640, 294, 350, 22, 15, COLORS.inkSoft, { align: 'center' });
  txt(ctx, 'WASD move  ·  F bicycle  ·  E interact', 640, 356, 15, COLORS.ink, { align: 'center', weight: 600 });
  txt(ctx, 'M atlas  ·  Esc resume', 640, 382, 15, COLORS.ink, { align: 'center', weight: 600 });
  txt(ctx, `${formatClock(game.clock)} · ${timeOfDay(game.clock)}`, 640, 426, 15, COLORS.goldDeep, { align: 'center', weight: 700 });
  txt(ctx, 'Esc to resume', 640, 498, 18, COLORS.coralDeep, { family: FONTS.title, weight: 700, align: 'center' });
}

function drawComplete(ctx, game) {
  ctx.fillStyle = 'rgba(22, 16, 10, 0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 336, 128, 608, 464, 24);
  kiteEmblem(ctx, 640, 186, 28, COLORS.gold);
  txt(ctx, 'The Kite Festival Begins', 640, 258, 38, COLORS.ink, { family: FONTS.title, weight: 700, align: 'center' });
  txt(ctx, 'Three lanterns and a bell: the coast is awake.', 640, 290, 16, COLORS.inkSoft, { family: FONTS.title, align: 'center' });
  const minutes = Math.floor(game.playSeconds / 60);
  const seconds = Math.floor(game.playSeconds % 60);
  const stats = [
    ['Evening', `${minutes}:${String(seconds).padStart(2, '0')}`],
    ['Rode and walked', `${Math.round(game.player.distance)} m`],
    ['Lanterns lit', '3 / 3'],
    ['Landmarks found', `${game.log.discoveredCount} / ${game.world.landmarks.length}`],
  ];
  let y = 344;
  for (const [label, value] of stats) {
    txt(ctx, label, 456, y, 17, COLORS.inkSoft);
    txt(ctx, value, 824, y, 19, COLORS.ink, { weight: 700, align: 'right', family: FONTS.title });
    ctx.strokeStyle = 'rgba(120, 90, 56, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(456, y + 10);
    ctx.lineTo(824, y + 10);
    ctx.stroke();
    y += 40;
  }
  txt(ctx, 'The lanterns are lit, the bell has rung, and the island is yours.', 640, 524, 14, COLORS.inkSoft, { align: 'center' });
  txt(ctx, 'Press Enter to keep exploring', 640, 566, 19, COLORS.coralDeep, { family: FONTS.title, weight: 700, align: 'center' });
}

export function drawHud(ctx, game) {
  drawTaskCard(ctx, game);
  drawMinimap(ctx, game);
  drawBannerAndToast(ctx, game);
  if (game.screen === 'play') drawInteractPrompt(ctx, game);
  // The game's own name, small and gold, between the task card and the minimap.
  ctx.font = `700 16px ${FONTS.title}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(34, 24, 16, 0.7)';
  ctx.strokeText('KITEFALL COAST', 1006, 38);
  ctx.fillStyle = '#fdf3d8';
  ctx.fillText('KITEFALL COAST', 1006, 38);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  // A quiet controls strip in the bottom-left corner.
  if (game.dialogue === null) {
    roundRectPath(ctx, 18, 686, 472, 24, 12);
    ctx.fillStyle = 'rgba(40, 30, 22, 0.62)';
    ctx.fill();
    txt(ctx, 'WASD / arrows move   ·   F bicycle   ·   E interact   ·   M atlas   ·   Esc pause', 34, 702, 12, 'rgba(249, 239, 217, 0.92)', { weight: 600 });
  }
}

export { drawDialogue, drawMapOverlay, drawTitle, drawPause, drawComplete };
