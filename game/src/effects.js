// Everything that moves over the painted island: sea sparkles and foam, drifting clouds,
// seabirds, fireflies, the turning windmill, the lighthouse beam, lamp halos, the golden
// route chevrons, the quest marker and the little particles the world throws off.

import { VIEW, WORLD, COLORS, CLOCK } from './config.js';
import { hash2, clamp } from './rng.js';
import { landField } from './geo.js';
import { pointAlong, routeLength } from './route.js';

export function drawGlow(ctx, x, y, radius, rgb, alpha) {
  if (alpha <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  g.addColorStop(0.35, `rgba(${rgb}, ${alpha * 0.38})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

// In view of the camera? Used to skip off-screen work.
export function visible(camera, x, y, margin = 80) {
  const halfW = VIEW.width / camera.zoom / 2 + margin;
  const halfH = VIEW.height / camera.zoom / 2 + margin;
  return Math.abs(x - camera.x) < halfW && Math.abs(y - camera.y) < halfH;
}

export function drawSea(ctx, world, camera, time) {
  for (const s of world.sparkles) {
    if (!visible(camera, s.x, s.y)) continue;
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.3 + s.phase);
    const a = 0.12 + pulse * 0.32;
    const wobble = Math.sin(time * 0.4 + s.phase) * 7;
    ctx.strokeStyle = `rgba(224, 244, 238, ${a})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x - s.len * (0.4 + pulse * 0.6) + wobble, s.y);
    ctx.lineTo(s.x + s.len * (0.4 + pulse * 0.6) + wobble, s.y);
    ctx.stroke();
  }
  for (const f of world.shore) {
    if (!visible(camera, f.x, f.y)) continue;
    const pulse = Math.sin(time * 0.9 + f.phase);
    const a = 0.1 + Math.max(0, pulse) * 0.5;
    const drift = Math.sin(time * 0.6 + f.phase) * 4;
    ctx.fillStyle = `rgba(250, 246, 230, ${a})`;
    ctx.beginPath();
    ctx.ellipse(f.x + drift, f.y, 5 + pulse * 2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Clouds drift in screen space with a little parallax so the island feels wide.
export function drawClouds(ctx, world, camera, time) {
  for (const c of world.clouds) {
    const span = VIEW.width + 700;
    let sx = (c.x + time * c.speed - camera.x * 0.45) % span;
    if (sx < 0) sx += span;
    sx -= 350;
    let sy = (c.y - camera.y * 0.28 + 120) % (VIEW.height + 320);
    if (sy < 0) sy += VIEW.height + 320;
    sy -= 160;
    const s = c.scale;
    ctx.fillStyle = `rgba(255, 246, 224, ${0.09 + 0.05 * Math.sin(time * 0.2 + c.phase)})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 120 * s, 26 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(sx - 70 * s, sy + 8 * s, 70 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + 80 * s, sy + 6 * s, 80 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + 10 * s, sy - 18 * s, 70 * s, 24 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawBirds(ctx, world, camera, time) {
  for (const b of world.birds) {
    const a = b.phase + time * b.speed;
    const x = b.cx + Math.cos(a) * b.r;
    const y = b.cy + Math.sin(a * 1.3) * b.r * 0.45;
    if (!visible(camera, x, y, 40)) continue;
    const flap = Math.sin(time * b.flap + b.phase) * 4;
    ctx.strokeStyle = b.dark ? 'rgba(52, 44, 38, 0.75)' : 'rgba(250, 246, 236, 0.85)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 2 - flap);
    ctx.quadraticCurveTo(x - 5, y - 6, x, y);
    ctx.quadraticCurveTo(x + 5, y - 6, x + 11, y - 2 - flap);
    ctx.stroke();
  }
}

// Fireflies gather over grass in the dusk; the list is generated from the view's cells.
export function drawFireflies(ctx, camera, time, dusk) {
  if (dusk < 0.12) return;
  const cell = 210;
  const x0 = Math.floor((camera.x - VIEW.width / camera.zoom / 2 - 40) / cell);
  const x1 = Math.floor((camera.x + VIEW.width / camera.zoom / 2 + 40) / cell);
  const y0 = Math.floor((camera.y - VIEW.height / camera.zoom / 2 - 40) / cell);
  const y1 = Math.floor((camera.y + VIEW.height / camera.zoom / 2 + 40) / cell);
  for (let cy = y0; cy <= y1; cy += 1) {
    for (let cx = x0; cx <= x1; cx += 1) {
      const h = hash2(cx, cy, 99);
      if (h < 0.42) continue;
      const fx = (cx + hash2(cx, cy, 5)) * cell;
      const fy = (cy + hash2(cx, cy, 6)) * cell;
      if (landField(fx, fy) < 0.1) continue;
      const flicker = 0.5 + 0.5 * Math.sin(time * 2.4 + h * 40);
      const a = dusk * (0.25 + flicker * 0.75);
      const driftX = Math.sin(time * 0.7 + h * 12) * 8;
      const driftY = Math.cos(time * 0.5 + h * 9) * 6;
      drawGlow(ctx, fx + driftX, fy + driftY, 16, '255, 232, 130', a * 0.35);
      ctx.fillStyle = `rgba(255, 244, 178, ${a})`;
      ctx.beginPath();
      ctx.arc(fx + driftX, fy + driftY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawWindmill(ctx, world, time) {
  const { x, y } = world.windmill;
  const hubY = y - 6;
  const angle = time * 0.42;
  const sails = (shadow) => {
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(4, -4);
      ctx.lineTo(78, -13);
      ctx.lineTo(78, 9);
      ctx.lineTo(4, 5);
      ctx.closePath();
      if (shadow) {
        ctx.fill();
        continue;
      }
      ctx.fillStyle = '#f4ead2';
      ctx.fill();
      ctx.strokeStyle = 'rgba(110, 80, 50, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(110, 80, 50, 0.35)';
      ctx.lineWidth = 1.2;
      for (let d = 16; d < 74; d += 12) {
        ctx.beginPath();
        ctx.moveTo(d, -6 - (d / 78) * 5);
        ctx.lineTo(d, 4 + (d / 78) * 3);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(78, -2);
      ctx.stroke();
    }
  };
  ctx.save();
  ctx.translate(x + 9, hubY + 9);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(40, 30, 18, 0.12)';
  sails(true);
  ctx.restore();
  ctx.save();
  ctx.translate(x, hubY);
  ctx.rotate(angle);
  sails(false);
  ctx.restore();
  ctx.fillStyle = '#8b6f4f';
  ctx.beginPath();
  ctx.arc(x, hubY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b25f';
  ctx.beginPath();
  ctx.arc(x, hubY, 3, 0, Math.PI * 2);
  ctx.fill();
}

export function drawLighthouseBeam(ctx, world, time, lit, dusk) {
  if (!lit) return;
  const { x, y } = world.lighthouse;
  drawGlow(ctx, x, y, 150, '255, 220, 140', 0.32 + dusk * 0.25);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.5);
  ctx.globalCompositeOperation = 'lighter';
  for (let side = 0; side < 2; side += 1) {
    const dir = side === 0 ? 0 : Math.PI;
    const g = ctx.createLinearGradient(0, 0, Math.cos(dir) * 620, Math.sin(dir) * 620);
    const a = 0.16 + dusk * 0.2;
    g.addColorStop(0, `rgba(255, 228, 150, ${a})`);
    g.addColorStop(0.5, `rgba(255, 220, 130, ${a * 0.4})`);
    g.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(dir - 0.13) * 620, Math.sin(dir - 0.13) * 620);
    ctx.lineTo(Math.cos(dir + 0.13) * 620, Math.sin(dir + 0.13) * 620);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Halos for the village lamps at dusk and for the three festival lamps once lit.
export function drawLamps(ctx, game, time) {
  const dusk = clamp((game.clock - CLOCK.duskStart) / (CLOCK.duskEnd - CLOCK.duskStart), 0, 1);
  const lit = game.log.lit;
  for (const lamp of game.world.lamps) {
    let strength = 0;
    if (lamp.quest !== undefined) {
      const index = lamp.quest === 'bridge' ? 0 : lamp.quest === 'shrine' ? 1 : 2;
      if (lit[index]) strength = 0.55 + dusk * 0.45;
    } else if (lamp.auto) {
      strength = clamp((dusk - 0.15) * 1.6, 0, 1);
    }
    if (strength <= 0.02) continue;
    if (!visible(game.camera, lamp.x, lamp.y, lamp.r)) continue;
    const flicker = 0.92 + 0.08 * Math.sin(time * 7 + lamp.x * 0.13);
    drawGlow(ctx, lamp.x, lamp.y, lamp.r * flicker, '255, 178, 84', 0.3 * strength);
    drawGlow(ctx, lamp.x, lamp.y, lamp.r * 0.4, '255, 226, 150', 0.5 * strength);
    if (lamp.fire) {
      ctx.fillStyle = `rgba(255, 150, 60, ${0.55 + 0.35 * Math.sin(time * 11)})`;
      ctx.beginPath();
      ctx.moveTo(lamp.x - 7, lamp.y + 3);
      ctx.quadraticCurveTo(lamp.x - 2, lamp.y - 12 - Math.sin(time * 13) * 3, lamp.x, lamp.y - 16);
      ctx.quadraticCurveTo(lamp.x + 3, lamp.y - 8, lamp.x + 7, lamp.y + 3);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// Golden chevrons marching along the road route to the current objective.
export function drawRoute(ctx, game, time) {
  const route = game.route;
  if (route.length < 2) return;
  const total = routeLength(route);
  if (total < 40) return;
  const spacing = 46;
  const offset = (time * 52) % spacing;
  ctx.lineCap = 'round';
  for (let d = offset; d < total - 12; d += spacing) {
    const [x, y, angle] = pointAlong(route, d);
    if (!visible(game.camera, x, y, 30)) continue;
    const a = 0.35 + 0.45 * Math.sin((d / total) * Math.PI);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = `rgba(70, 44, 18, ${a * 0.5})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-9, -8);
    ctx.lineTo(2, 0);
    ctx.lineTo(-9, 8);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 205, 92, ${a})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-9, -8);
    ctx.lineTo(2, 0);
    ctx.lineTo(-9, 8);
    ctx.stroke();
    ctx.restore();
  }
}

// A floating gold diamond and a soft shaft of light over the thing to do next.
export function drawWaypoint(ctx, game, time) {
  const target = game.target;
  if (target === null) return;
  const x = target.x;
  const y = target.y;
  if (!visible(game.camera, x, y, 120)) return;
  const bob = Math.sin(time * 2.2) * 5;
  const pulse = 0.5 + 0.5 * Math.sin(time * 3);
  const g = ctx.createLinearGradient(0, y - 150, 0, y - 10);
  g.addColorStop(0, 'rgba(255, 214, 110, 0)');
  g.addColorStop(1, `rgba(255, 214, 110, ${0.2 + pulse * 0.12})`);
  ctx.fillStyle = g;
  ctx.fillRect(x - 16, y - 150, 32, 140);
  drawGlow(ctx, x, y - 8, 46 + pulse * 8, '255, 200, 90', 0.35);
  ctx.save();
  ctx.translate(x, y - 92 + bob);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = 'rgba(60, 40, 16, 0.5)';
  ctx.fillRect(-10, -10, 20, 20);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-8, -8, 16, 16);
  ctx.fillStyle = 'rgba(255, 250, 220, 0.8)';
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();
  // A small ground ring so the spot itself reads.
  ctx.strokeStyle = `rgba(255, 210, 110, ${0.35 + pulse * 0.35})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 20 + pulse * 6, 9 + pulse * 3, 0, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawParticles(ctx, game) {
  for (const p of game.particles) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    if (p.glow) {
      drawGlow(ctx, p.x, p.y, p.size * 5, '255, 214, 130', a * 0.5);
    }
    ctx.fillStyle = p.color;
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// The ringing festival bell: expanding gold rings over the post office.
export function drawBell(ctx, game, time) {
  if (time > game.bellUntil) return;
  const age = 6 - (game.bellUntil - time);
  for (let i = 0; i < 3; i += 1) {
    const t = ((age + i * 0.6) % 1.8) / 1.8;
    const r = 20 + t * 240;
    ctx.strokeStyle = `rgba(255, 214, 120, ${(1 - t) * 0.55})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(1075, 1380, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}
