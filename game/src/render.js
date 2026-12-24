// The frame painter. It pans the pre-rendered island under the camera, lays the evening
// light over it, then draws the moving things in world space (people, lamps, sea, route,
// waypoint) and finally the interface in screen space. No game rule lives here.

import { VIEW, COLORS, FONTS, CLOCK, PLAYER } from './config.js';
import { clamp } from './rng.js';
import { drawPerson, drawPlayer } from './player.js';
import { NPCS } from './quests.js';
import { duskFactor, nightFactor } from './game.js';
import * as fx from './effects.js';
import {
  drawHud, drawDialogue, drawMapOverlay, drawTitle, drawPause, drawComplete,
} from './ui.js';

function rounded(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function makeGrain() {
  const grain = document.createElement('canvas');
  grain.width = 128;
  grain.height = 128;
  const g = grain.getContext('2d');
  let s = 1234567;
  for (let y = 0; y < 128; y += 1) {
    for (let x = 0; x < 128; x += 1) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const a = (s >>> 24) / 255;
      g.fillStyle = a > 0.5 ? `rgba(255, 244, 220, ${(a - 0.5) * 0.5})` : `rgba(70, 50, 30, ${(0.5 - a) * 0.5})`;
      g.fillRect(x, y, 1, 1);
    }
  }
  return grain;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const grain = makeGrain();
  let scale = 1;
  let offX = 0;
  let offY = 0;
  let vignette = null;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    scale = Math.min(w / VIEW.width, h / VIEW.height);
    offX = (w - VIEW.width * scale) / 2;
    offY = (h - VIEW.height * scale) / 2;
    vignette = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.98);
    vignette.addColorStop(0, 'rgba(26, 18, 10, 0)');
    vignette.addColorStop(1, 'rgba(26, 18, 10, 0.3)');
  }

  function toScreen(game, x, y) {
    return [
      (x - game.camera.x) * game.camera.zoom + VIEW.width / 2,
      (y - game.camera.y) * game.camera.zoom + VIEW.height / 2,
    ];
  }

  function drawTint(game) {
    const dusk = duskFactor(game.clock);
    const night = nightFactor(game.clock);
    if (dusk <= 0.001) return;
    ctx.save();
    ctx.fillStyle = `rgba(104, 64, 112, ${0.15 * dusk})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, `rgba(255, 156, 88, ${0.1 * dusk})`);
    g.addColorStop(0.55, 'rgba(255, 130, 90, 0)');
    g.addColorStop(1, `rgba(30, 26, 70, ${0.13 * dusk})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (night > 0) {
      ctx.fillStyle = `rgba(16, 20, 50, ${0.3 * night})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    ctx.restore();
  }

  function drawWorld(ctx, game, time) {
    const { world, camera, player } = game;
    const viewW = VIEW.width / camera.zoom;
    const viewH = VIEW.height / camera.zoom;
    const left = camera.x - viewW / 2;
    const top = camera.y - viewH / 2;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(world.terrain, left, top, viewW, viewH, 0, 0, VIEW.width, VIEW.height);
    drawTint(game);

    ctx.save();
    ctx.translate(VIEW.width / 2, VIEW.height / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    fx.drawSea(ctx, world, camera, time);
    fx.drawRoute(ctx, game, time);
    fx.drawWindmill(ctx, world, time);
    fx.drawLighthouseBeam(ctx, world, time, game.log.lit[2], duskFactor(game.clock));

    for (const npc of NPCS) {
      if (!fx.visible(camera, npc.x, npc.y, 60)) continue;
      const idle = Math.sin(time * 1.4 + npc.x * 0.01) * 0.7;
      drawPerson(ctx, npc.x, npc.y, npc.dir, 0, npc.palette, { bob: idle, moving: false, satchel: false });
    }
    drawPlayer(ctx, player, time);
    fx.drawLamps(ctx, game, time);
    fx.drawWaypoint(ctx, game, time);
    fx.drawFireflies(ctx, camera, time, duskFactor(game.clock));
    fx.drawParticles(ctx, game);
    fx.drawBell(ctx, game, time);
    ctx.restore();
  }

  function labelPill(text, x, y, options = {}) {
    const size = options.size ?? 14;
    ctx.font = `${options.weight ?? 600} ${size}px ${options.font ?? FONTS.body}`;
    const w = ctx.measureText(text).width + 26;
    ctx.globalAlpha = options.alpha ?? 1;
    rounded(ctx, x - w / 2, y - 14, w, 28, 14);
    ctx.fillStyle = 'rgba(48, 36, 26, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(239, 191, 78, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f8edd4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
    ctx.globalAlpha = 1;
  }

  function drawLabels(ctx, game) {
    const { world, player, camera } = game;
    for (const lm of world.landmarks) {
      const d = Math.hypot(player.x - lm.x, player.y - lm.y);
      if (d > 430) continue;
      const [sx, sy] = toScreen(game, lm.x, lm.y - 118);
      if (sx < -120 || sx > VIEW.width + 120 || sy < -60 || sy > VIEW.height + 60) continue;
      labelPill(lm.name, sx, sy, { alpha: clamp(1 - (d - 300) / 130, 0, 1) });
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const npc of NPCS) {
      const d = Math.hypot(player.x - npc.x, player.y - npc.y);
      if (d > 170) continue;
      const [sx, sy] = toScreen(game, npc.x, npc.y - 72);
      ctx.font = `700 13px ${FONTS.body}`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(40, 28, 18, 0.75)';
      ctx.strokeText(npc.name, sx, sy);
      ctx.fillStyle = '#fdf3d8';
      ctx.fillText(npc.name, sx, sy);
    }
  }

  function drawFrame(game) {
    resize();
    const time = game.time;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1d2b30';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offX, offY);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW.width, VIEW.height);
    ctx.clip();

    drawWorld(ctx, game, time);
    drawLabels(ctx, game);
    fx.drawClouds(ctx, game.world, game.camera, time);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // A whisper of paper grain over everything.
    ctx.save();
    ctx.globalAlpha = 0.07;
    for (let y = 0; y < VIEW.height; y += 128) {
      for (let x = 0; x < VIEW.width; x += 128) ctx.drawImage(grain, x, y);
    }
    ctx.restore();

    if (game.screen === 'title') {
      drawTitle(ctx, game);
    } else if (game.mapOpen) {
      drawMapOverlay(ctx, game);
    } else {
      drawHud(ctx, game);
      drawDialogue(ctx, game);
      if (game.screen === 'paused') drawPause(ctx, game);
      else if (game.screen === 'complete') drawComplete(ctx, game);
    }
    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw: drawFrame, toScreen };
}
