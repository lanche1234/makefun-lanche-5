// The living state of the evening: the clock, the camera, the quest log, whatever is near
// enough to touch, the dialogue box, the particles and the festival. render.js paints this;
// main.js feeds it keys; shots.js drives it with an autopilot.

import { VIEW, WORLD, PLAYER, CLOCK, SPAWN } from './config.js';
import { makeRng, clamp, lerp } from './rng.js';
import { canStand } from './geo.js';
import { routeForPlayer } from './route.js';
import { createWorld, landmarkAt } from './world.js';
import { createPlayer, movePlayer } from './player.js';
import {
  NPCS, LANTERNS, LANTERN_BY_ID, createQuestState, targetFor, taskFor, lanternsLit,
  dialogueFor, lanternLines,
} from './quests.js';

export function duskFactor(clock) {
  return clamp((clock - CLOCK.duskStart) / (CLOCK.duskEnd - CLOCK.duskStart), 0, 1);
}

export function nightFactor(clock) {
  return clamp((clock - CLOCK.duskEnd) / (CLOCK.nightEnd - CLOCK.duskEnd), 0, 1);
}

export function formatClock(clock) {
  const total = ((clock % 1440) + 1440) % 1440;
  const hh = Math.floor(total / 60);
  const mm = Math.floor(total % 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function timeOfDay(clock) {
  if (clock < CLOCK.duskStart) return 'Golden hour';
  if (clock < CLOCK.duskEnd) return 'Dusk';
  if (clock < CLOCK.nightEnd) return 'Blue hour';
  return 'Night';
}

export function createGame(seed) {
  const world = createWorld(seed);
  const player = createPlayer();
  const log = createQuestState();
  const fxRng = makeRng((seed ^ 0x5bd1e995) | 0);
  const game = {
    seed,
    world,
    player,
    log,
    clock: CLOCK.start,
    time: 0,
    playSeconds: 0,
    screen: 'title',
    mapOpen: false,
    dialogue: null,
    target: null,
    route: [],
    near: null,
    toast: null,
    banner: null,
    particles: [],
    camera: { x: SPAWN.x, y: SPAWN.y - 20, zoom: PLAYER.footZoom },
    dustTimer: 0,
    bellUntil: -1,
    announcedDusk: false,
    announcedNight: false,
    completionAt: -1,
    targetFlash: 0,
  };

  const dustColors = ['rgba(220, 200, 160, 0.55)', 'rgba(200, 180, 140, 0.45)'];

  function canStandAt(x, y) {
    const r = PLAYER.radius;
    return canStand(x, y, world.blockers)
      && canStand(x + r, y, world.blockers)
      && canStand(x - r, y, world.blockers)
      && canStand(x, y + r, world.blockers)
      && canStand(x, y - r, world.blockers);
  }

  function clampCamera() {
    const halfW = VIEW.width / game.camera.zoom / 2;
    const halfH = VIEW.height / game.camera.zoom / 2;
    game.camera.x = clamp(game.camera.x, halfW, WORLD.width - halfW);
    game.camera.y = clamp(game.camera.y, halfH, WORLD.height - halfH);
  }

  function snapCamera() {
    const targetZoom = player.bike ? PLAYER.bikeZoom : PLAYER.footZoom;
    game.camera.zoom = targetZoom;
    game.camera.x = player.x;
    game.camera.y = player.y - 20;
    clampCamera();
  }

  function updateCamera(dt) {
    const targetZoom = player.bike ? PLAYER.bikeZoom : PLAYER.footZoom;
    game.camera.zoom += (targetZoom - game.camera.zoom) * Math.min(1, dt * 3);
    let lookX = 0;
    let lookY = 0;
    if (player.moving) {
      if (player.dir === 'left') lookX = -26;
      else if (player.dir === 'right') lookX = 26;
      else if (player.dir === 'up') lookY = -22;
      else lookY = 22;
    }
    const tx = player.x + lookX;
    const ty = player.y + lookY - 16;
    game.camera.x += (tx - game.camera.x) * Math.min(1, dt * 5.5);
    game.camera.y += (ty - game.camera.y) * Math.min(1, dt * 5.5);
    clampCamera();
  }

  function toast(text, kind = 'info', seconds = 3.6) {
    game.toast = { text, kind, until: game.time + seconds };
  }

  function banner(title, sub, seconds = 4) {
    game.banner = { title, sub, until: game.time + seconds };
  }

  function spawnParticles(x, y, count, color, speed, life, size, glow = false) {
    for (let i = 0; i < count; i += 1) {
      const angle = fxRng() * Math.PI * 2;
      const v = speed * (0.4 + fxRng() * 0.8);
      game.particles.push({
        x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - speed * 0.3,
        life: life * (0.6 + fxRng() * 0.6), maxLife: life, size: size * (0.6 + fxRng() * 0.7),
        color, glow,
      });
    }
  }

  function updateParticles(dt) {
    for (let i = game.particles.length - 1; i >= 0; i -= 1) {
      const p = game.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - dt * 1.6;
      p.vy = p.vy * (1 - dt * 1.6) - dt * 8;
      p.life -= dt;
      if (p.life <= 0) game.particles.splice(i, 1);
    }
  }

  function openDialogue(npcId, lines, effect) {
    game.dialogue = { npcId, lines, index: 0, effect, openedAt: game.time };
    player.moving = false;
  }

  function finishDialogue() {
    const done = game.dialogue;
    game.dialogue = null;
    if (done === null) return;
    if (done.effect === 'accept') {
      log.stage = 1;
      toast('New task · A Letter for Amberwind', 'quest', 4.2);
    } else if (done.effect === 'lanterns') {
      log.stage = 2;
      toast('New task · Three Lanterns', 'quest', 4.2);
    } else if (done.effect === 'complete') {
      log.completed = true;
      log.stage = 4;
      game.completionAt = game.time;
      game.screen = 'complete';
      game.bellUntil = game.time + 6;
      spawnParticles(1075, 1380, 40, 'rgba(239, 191, 78, 0.9)', 130, 1.6, 3.5, true);
    }
    game.target = targetFor(log);
  }

  function advanceDialogue() {
    const d = game.dialogue;
    if (d === null) return;
    d.index += 1;
    if (d.index >= d.lines.length) finishDialogue();
  }

  function talkTo(npcId) {
    const npc = NPCS.find((n) => n.id === npcId);
    const talk = dialogueFor(npcId, log);
    openDialogue(npcId, talk.lines, talk.effect);
    return npc;
  }

  function lightLantern(index) {
    if (log.lit[index]) return;
    log.lit[index] = true;
    log.lastLit = index;
    const lamp = LANTERNS[index];
    const lit = lanternsLit(log);
    spawnParticles(lamp.x, lamp.y - 10, 26, 'rgba(255, 196, 92, 0.95)', 90, 1.3, 3, true);
    if (lit >= 3) {
      log.stage = 3;
      toast('All three lanterns are lit · return to Wren', 'quest', 4.6);
    } else {
      toast(`Lantern lit · ${lit} / 3`, 'quest', 3.2);
    }
    const lines = lanternLines(index);
    openDialogue(null, lines, 'none');
    game.target = targetFor(log);
  }

  // The closest thing that E would act on right now.
  function findNear() {
    let best = null;
    let bestDist = Infinity;
    for (const npc of NPCS) {
      const d = Math.hypot(player.x - npc.x, player.y - npc.y);
      if (d < 82 && d < bestDist) {
        best = { kind: 'npc', id: npc.id, label: npc.name, prompt: `Talk to ${npc.name}`, x: npc.x, y: npc.y, d };
        bestDist = d;
      }
    }
    for (let i = 0; i < LANTERNS.length; i += 1) {
      if (log.lit[i]) continue;
      const lamp = LANTERNS[i];
      const d = Math.hypot(player.x - lamp.x, player.y - lamp.y);
      if (d < lamp.reach && d < bestDist) {
        best = { kind: 'lantern', id: lamp.id, label: lamp.name, prompt: lamp.prompt, x: lamp.x, y: lamp.y, d };
        bestDist = d;
      }
    }
    return best;
  }

  function tryInteract() {
    if (game.dialogue !== null) {
      advanceDialogue();
      return;
    }
    if (game.near === null) return;
    if (game.near.kind === 'npc') {
      talkTo(game.near.id);
      return;
    }
    const lamp = LANTERN_BY_ID[game.near.id];
    if (lamp === undefined) return;
    if (log.stage < 2) {
      openDialogue(null, [{ who: 'Kitefall', text: 'The lantern is dark. Wren and Bram will know when it should be lit.' }], 'none');
      return;
    }
    const index = LANTERNS.findIndex((l) => l.id === lamp.id);
    if (index >= 0) lightLantern(index);
  }

  function toggleBike() {
    player.bike = !player.bike;
    player.bikeSwitches += 1;
    toast(player.bike ? 'On the bicycle' : 'On foot', 'info', 1.5);
  }

  function update(dt, input = {}) {
    game.time += dt;
    if (game.mapOpen) {
      updateParticles(dt);
      return;
    }
    if (game.dialogue !== null) {
      if (input.advance) advanceDialogue();
      updateParticles(dt);
      return;
    }
    if (game.screen !== 'play') {
      updateParticles(dt);
      return;
    }
    game.playSeconds += dt;
    game.clock += dt * CLOCK.rate;
    const dusk = duskFactor(game.clock);
    if (!game.announcedDusk && game.clock >= CLOCK.duskStart) {
      game.announcedDusk = true;
      toast('Dusk settles over Kitefall · the lamps are coming on', 'info', 4.2);
    }
    if (!game.announcedNight && game.clock >= CLOCK.duskEnd) {
      game.announcedNight = true;
      toast('Night falls · fireflies over the meadows', 'info', 4.2);
    }
    if (input.bike) toggleBike();
    if (input.interact) tryInteract();
    const axis = { x: input.x ?? 0, y: input.y ?? 0 };
    const before = game.near;
    const moved = movePlayer(player, dt, axis, canStandAt);
    game.near = findNear();
    if (before === null && game.near !== null) game.targetFlash = game.time;
    if (moved > 0.01 && player.bike) {
      game.dustTimer -= dt;
      if (game.dustTimer <= 0) {
        game.dustTimer = 0.1;
        const back = player.dir === 'left' ? 1 : player.dir === 'right' ? -1 : 0;
        const backY = player.dir === 'up' ? 1 : player.dir === 'down' ? -1 : 0;
        game.particles.push({
          x: player.x + back * 14, y: player.y + 4 + backY * 8,
          vx: back * (18 + fxRng() * 16) + (fxRng() - 0.5) * 20,
          vy: backY * 12 + (fxRng() - 0.5) * 14 - 4,
          life: 0.55, maxLife: 0.55, size: 2 + fxRng() * 2,
          color: dustColors[Math.floor(fxRng() * dustColors.length)], glow: false,
        });
      }
    }
    game.target = targetFor(log);
    game.route = game.target === null ? [] : routeForPlayer(player.x, player.y, game.target.node);
    updateCamera(dt);
    updateParticles(dt);
    const lm = landmarkAt(world, player.x, player.y);
    if (lm !== null && !log.discovered[lm.id]) {
      log.discovered[lm.id] = true;
      log.discoveredCount += 1;
      banner(lm.name, lm.blurb);
      spawnParticles(player.x, player.y - 30, 10, 'rgba(255, 230, 160, 0.9)', 40, 1.1, 2.4, true);
      game.targetFlash = game.time;
    }
  }

  // The title screen lets the evening drift: waves, birds and a slow camera over the market.
  function updateTitle(dt) {
    game.time += dt;
    updateParticles(dt);
    const halfW = VIEW.width / 0.74 / 2;
    const halfH = VIEW.height / 0.74 / 2;
    game.camera.zoom = 0.74;
    game.camera.x = clamp(1010 + Math.sin(game.time * 0.05) * 150, halfW, WORLD.width - halfW);
    game.camera.y = clamp(1390 + Math.sin(game.time * 0.037) * 70, halfH, WORLD.height - halfH);
  }

  function start() {
    game.screen = 'play';
    game.clock = CLOCK.start;
    game.playSeconds = 0;
    snapCamera();
    game.near = findNear();
    game.target = targetFor(log);
  }

  function closeCompletion() {
    if (game.screen === 'complete') game.screen = 'play';
  }

  game.canStandAt = canStandAt;
  game.update = update;
  game.updateTitle = updateTitle;
  game.start = start;
  game.toggleBike = toggleBike;
  game.tryInteract = tryInteract;
  game.advanceDialogue = advanceDialogue;
  game.openDialogue = openDialogue;
  game.closeCompletion = closeCompletion;
  game.toast = toast;
  game.banner = banner;
  game.spawnParticles = spawnParticles;
  game.snapCamera = snapCamera;
  game.task = () => taskFor(log);
  game.litCount = () => lanternsLit(log);
  game.nearTarget = () => game.near;
  return game;
}
