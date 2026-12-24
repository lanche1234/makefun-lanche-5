// The screenshot scenes behind ?shot=village|atlas|bridge|lighthouse&seed=N.
// Each scene starts a fresh game and plays it for real: an autopilot walks, mounts the
// bicycle, follows the same road routes the player sees, talks, lights lanterns and waits
// for dusk. Nothing is painted that the game would not paint itself; the same seed and
// the same fixed steps always produce the same frame.

import { STEP } from './config.js';
import { routeForPlayer } from './route.js';
import { NPC_BY_ID, LANTERNS } from './quests.js';
import { duskFactor } from './game.js';

const DT = STEP;

// The two talking destinations the autopilot needs; the lanterns already carry their own.
const WREN = { ...NPC_BY_ID.wren, node: 'V', stand: { x: 1085, y: 1514 }, reach: 80 };
const BRAM = { ...NPC_BY_ID.bram, node: 'F', stand: { x: 1310, y: 1208 }, reach: 80 };

function advanceAll(game) {
  let guard = 0;
  while (game.dialogue !== null && guard < 40) {
    game.update(DT, { advance: true });
    guard += 1;
  }
}

// Steer toward the point 70 units ahead along the full path (road route + the walk to
// the stand), measured from the player's own projection. A fixed carrot ahead never
// doubles back to a route point already passed.
function steer(game, dest, route) {
  const p = game.player;
  const path = route.concat([[dest.stand.x, dest.stand.y]]);
  const cum = [0];
  for (let i = 0; i + 1 < path.length; i += 1) {
    cum.push(cum[i] + Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]));
  }
  let best = { dist: Infinity, i: 0, t: 0, seg: 0 };
  for (let i = 0; i + 1 < path.length; i += 1) {
    const ax = path[i][0];
    const ay = path[i][1];
    const bx = path[i + 1][0];
    const by = path[i + 1][1];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let t = len2 > 0 ? ((p.x - ax) * dx + (p.y - ay) * dy) / len2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const d = Math.hypot(p.x - (ax + dx * t), p.y - (ay + dy * t));
    if (d < best.dist) best = { dist: d, i, t, seg: Math.sqrt(len2) };
  }
  const along = cum[best.i] + best.t * best.seg;
  const target = Math.min(cum[cum.length - 1], along + 70);
  for (let i = 0; i + 1 < path.length; i += 1) {
    if (target <= cum[i + 1] || i === path.length - 2) {
      const seg = cum[i + 1] - cum[i];
      const t = seg > 0 ? Math.max(0, Math.min(1, (target - cum[i]) / seg)) : 0;
      const x = path[i][0] + (path[i + 1][0] - path[i][0]) * t;
      const y = path[i][1] + (path[i + 1][1] - path[i][1]) * t;
      const dx = x - p.x;
      const dy = y - p.y;
      const len = Math.hypot(dx, dy);
      if (len < 0.5) return { x: 0, y: 0 };
      return { x: dx / len, y: dy / len };
    }
  }
  return { x: 0, y: 0 };
}

function navigate(game, dest, options = {}) {
  const { bike = true, maxSeconds = 80, stopWhen = null } = options;
  const steps = Math.ceil(maxSeconds / DT);
  let stuck = 0;
  let lastX = game.player.x;
  let lastY = game.player.y;
  let slideSide = 1;
  for (let i = 0; i < steps; i += 1) {
    if (game.dialogue !== null) {
      game.update(DT, { advance: true });
      continue;
    }
    if (bike && !game.player.bike) game.update(DT, { bike: true });
    if (stopWhen !== null && stopWhen(game)) return true;
    const p = game.player;
    const route = routeForPlayer(p.x, p.y, dest.node);
    const input = steer(game, dest, route);
    game.update(DT, input);
    if (stopWhen !== null && stopWhen(game)) return true;
    if (Math.hypot(dest.stand.x - p.x, dest.stand.y - p.y) < 8) return true;
    // A wall straight ahead of the carrot: slide sideways for a moment, alternating sides.
    if (Math.hypot(p.x - lastX, p.y - lastY) < 0.6) stuck += DT;
    else {
      stuck = 0;
      lastX = p.x;
      lastY = p.y;
    }
    if (stuck > 0.4) {
      const side = slideSide;
      slideSide = -slideSide;
      for (let k = 0; k < 24; k += 1) {
        game.update(DT, { x: -input.y * side, y: input.x * side });
      }
      stuck = 0;
      lastX = p.x;
      lastY = p.y;
    }
  }
  return false;
}

function interactAt(game, dest) {
  navigate(game, dest);
  game.update(DT, { interact: true });
  advanceAll(game);
}

function moveTo(game, x, y, maxSeconds = 10) {
  const steps = Math.ceil(maxSeconds / DT);
  for (let i = 0; i < steps; i += 1) {
    const p = game.player;
    const dx = x - p.x;
    const dy = y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) return true;
    game.update(DT, { x: dx / d, y: dy / d });
  }
  return false;
}

function settle(game, seconds) {
  const steps = Math.ceil(seconds / DT);
  for (let i = 0; i < steps; i += 1) game.update(DT, {});
}

function waitFor(game, ready, maxSeconds) {
  const steps = Math.ceil(maxSeconds / DT);
  for (let i = 0; i < steps; i += 1) {
    if (ready(game)) return true;
    game.update(DT, {});
  }
  return false;
}

// Cover: the letter accepted, the bicycle under the rider, the market and the windmill in one frame.
function stageVillage(game) {
  game.start();
  interactAt(game, WREN);
  if (!game.player.bike) game.update(DT, { bike: true });
  moveTo(game, 962, 1444);
  moveTo(game, 998, 1432);
  settle(game, 1.6);
}

// The island atlas opened at Amberwind Farm, with the bridge lantern as the next marker.
function stageAtlas(game) {
  game.start();
  interactAt(game, WREN);
  interactAt(game, BRAM);
  settle(game, 0.6);
  game.mapOpen = true;
}

// Riding the bicycle east across the Old Stone Bridge, the shrine route ahead.
function stageBridge(game) {
  game.start();
  interactAt(game, WREN);
  interactAt(game, BRAM);
  interactAt(game, LANTERNS[0]);
  navigate(game, LANTERNS[1], { stopWhen: (g) => g.player.x > 2472, maxSeconds: 30 });
  settle(game, 1.3);
}

// The evening's end: all three lanterns, the lamp lit at dusk, the narration still open.
function stageLighthouse(game) {
  game.start();
  interactAt(game, WREN);
  interactAt(game, BRAM);
  interactAt(game, LANTERNS[0]);
  interactAt(game, LANTERNS[1]);
  navigate(game, LANTERNS[2]);
  waitFor(game, (g) => duskFactor(g.clock) >= 0.62, 140);
  game.update(DT, { interact: true });
  settle(game, 0.5);
}

// The whole evening played to the end, for testing the festival screen (?shot=complete).
function stageComplete(game) {
  game.start();
  interactAt(game, WREN);
  interactAt(game, BRAM);
  interactAt(game, LANTERNS[0]);
  interactAt(game, LANTERNS[1]);
  interactAt(game, LANTERNS[2]);
  interactAt(game, WREN);
  settle(game, 0.8);
}

const SCENES = {
  village: stageVillage,
  atlas: stageAtlas,
  bridge: stageBridge,
  lighthouse: stageLighthouse,
  complete: stageComplete,
};

export function stageShot(name, game) {
  const scene = SCENES[name] ?? SCENES.village;
  scene(game);
  return name;
}
