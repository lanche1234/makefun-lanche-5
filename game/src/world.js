// The island itself. createWorld() grows the whole coast from a seed: the terrain canvas
// the renderer pans over, the landmarks, every solid thing, the lamp positions, the
// shoreline for the foam, and the little ambient lists (sparkles, clouds, birds).
// It runs once at boot; the result is plain data plus two canvases.

import { WORLD, BRIDGE, PIER, COLORS } from './config.js';
import { makeRng, fbm, hash2 } from './rng.js';
import { landField, riverDistance, inRiver, isWater, RIVER_PATH } from './geo.js';
import { ROADS } from './route.js';
import * as art from './art.js';

// Named places: a label, a discovery radius and a line of flavor for the atlas.
export const LANDMARKS = [
  { id: 'market', name: 'Kitefall Market', x: 955, y: 1490, r: 250, blurb: 'Post office, market stalls and the festival bell.' },
  { id: 'harbor', name: 'Harbor Pier', x: 960, y: 1800, r: 120, blurb: 'Fishing boats, crates and the morning catch.' },
  { id: 'farm', name: 'Amberwind Farm', x: 1300, y: 1120, r: 220, blurb: 'Windmill, fields and the lanterns for the hill.' },
  { id: 'bridge', name: 'Old Stone Bridge', x: 2465, y: 1280, r: 190, blurb: 'The only dry crossing of the Kitefall River.' },
  { id: 'light', name: 'Kitefall Light', x: 3300, y: 660, r: 220, blurb: 'The great lamp above the eastern cliffs.' },
  { id: 'shrine', name: 'Sunken Shrine', x: 2850, y: 1950, r: 190, blurb: 'Standing stones that remember every festival.' },
  { id: 'kite', name: 'Kite Tree', x: 700, y: 1020, r: 150, blurb: 'A wishing tree hung with kites of festivals past.' },
  { id: 'camp', name: "Wayfarer's Camp", x: 2060, y: 1620, r: 140, blurb: 'A quiet fire between the hills.' },
  { id: 'wreck', name: 'The Broken Gull', x: 2230, y: 2110, r: 150, blurb: 'A shipwreck slowly becoming beach.' },
];

const HOUSES = [
  { x: 1000, y: 1335, w: 150, h: 108, roof: COLORS.coral, post: true, chimney: true },
  { x: 755, y: 1340, w: 120, h: 94, roof: '#3f7c78', chimney: true },
  { x: 765, y: 1555, w: 122, h: 94, roof: '#c9a24a', chimney: true },
  { x: 1110, y: 1560, w: 116, h: 90, roof: '#8a5a78', chimney: true },
  { x: 690, y: 1205, w: 106, h: 86, roof: COLORS.coral },
  { x: 3180, y: 800, w: 112, h: 86, roof: '#3f7c78' },
];

const STALLS = [
  { x: 838, y: 1452, w: 82, h: 54, a: '#d9603f', b: '#f6ecd4' },
  { x: 884, y: 1560, w: 82, h: 54, a: '#3f7c78', b: '#f6ecd4' },
  { x: 1000, y: 1540, w: 82, h: 54, a: '#c9a24a', b: '#f6ecd4' },
];

const FIELDS = [
  { x: 1360, y: 920, w: 130, h: 110, crop: 'wheat' },
  { x: 1510, y: 940, w: 130, h: 110, crop: 'cabbage' },
  { x: 1150, y: 850, w: 120, h: 100, crop: 'lavender' },
];

const FARM = { windmillX: 1250, windmillY: 1060, barnX: 1430, barnY: 1160, barnW: 150, barnH: 104 };
const SHRINE = { x: 2850, y: 1950 };
const KITE = { x: 700, y: 1020 };
const CAMP = { x: 2060, y: 1620, fireX: 2118, fireY: 1640 };
const WRECK = { x: 2230, y: 2110 };
const LIGHTHOUSE = { x: 3300, y: 660 };

// The village lamp posts and the farm lamp light themselves at dusk; the three festival
// lamps are lit by the quest. Positions are the glowing part of each lamp.
const LAMPS = [
  { x: 905, y: 1435, r: 150, auto: true },
  { x: 1005, y: 1455, r: 150, auto: true },
  { x: 915, y: 1625, r: 150, auto: true },
  { x: 955, y: 1700, r: 150, auto: true },
  { x: 1230, y: 1100, r: 150, auto: true },
  { x: CAMP.fireX, y: CAMP.fireY, r: 170, auto: true, fire: true },
  { x: 2372, y: 1232, r: 190, quest: 'bridge' },
  { x: SHRINE.x, y: SHRINE.y - 10, r: 210, quest: 'shrine' },
  { x: LIGHTHOUSE.x, y: LIGHTHOUSE.y, r: 280, quest: 'light' },
];

function nearRoad(x, y, margin) {
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.points.length; i += 1) {
      const a = road.points[i];
      const b = road.points[i + 1];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = dx * dx + dy * dy;
      let t = len > 0 ? ((x - a[0]) * dx + (y - a[1]) * dy) / len : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      if (Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t)) < margin) return true;
    }
  }
  return false;
}

function inRect(x, y, r, pad = 0) {
  return x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;
}

function blocked(blockers, x, y, pad = 0) {
  for (const b of blockers) {
    if (b.r !== undefined) {
      if (Math.hypot(x - b.x, y - b.y) < b.r + pad) return true;
    } else if (inRect(x, y, b, pad)) return true;
  }
  return false;
}

// A soft, dithered sea-to-sand-to-grass wash, one pixel at a time.
function paintBase(ctx, rng) {
  const { width: w, height: h } = WORLD;
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const table = new Float32Array(256 * 256);
  for (let i = 0; i < table.length; i += 1) table[i] = rng();
  const seaDeep = [26, 68, 82];
  const seaMid = [42, 110, 120];
  const seaShallow = [86, 150, 152];
  const foam = [238, 234, 212];
  const wetSand = [206, 186, 146];
  const drySand = [232, 214, 170];
  const grass = [
    [170, 178, 104],
    [150, 165, 90],
    [130, 151, 78],
    [112, 136, 68],
  ];
  let i = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const f = landField(x, y);
      let c;
      if (f < -0.2) c = seaDeep;
      else if (f < -0.045) c = seaMid;
      else if (f < -0.012) c = seaShallow;
      else if (f < 0) c = foam;
      else if (f < 0.03) c = wetSand;
      else if (f < 0.072) c = drySand;
      else if (f < 0.13) c = grass[0];
      else if (f < 0.26) c = grass[1];
      else if (f < 0.46) c = grass[2];
      else c = grass[3];
      const n = table[((x >> 1) & 255) + (((y >> 1) & 255) << 8)];
      const dither = (hash2(x, y, 7) - 0.5) * 9 + (n - 0.5) * 12;
      data[i] = c[0] + dither;
      data[i + 1] = c[1] + dither;
      data[i + 2] = c[2] + dither * 0.8;
      data[i + 3] = 255;
      i += 4;
    }
  }
  ctx.putImageData(image, 0, 0);
}

function paintRiver(ctx) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(RIVER_PATH[0][0], RIVER_PATH[0][1]);
    for (let i = 1; i < RIVER_PATH.length; i += 1) ctx.lineTo(RIVER_PATH[i][0], RIVER_PATH[i][1]);
  };
  trace();
  ctx.strokeStyle = 'rgba(60, 50, 30, 0.18)';
  ctx.lineWidth = 62;
  ctx.stroke();
  trace();
  ctx.strokeStyle = '#c2ad82';
  ctx.lineWidth = 58;
  ctx.stroke();
  trace();
  ctx.strokeStyle = '#2f6f78';
  ctx.lineWidth = 46;
  ctx.stroke();
  trace();
  ctx.strokeStyle = '#3d8790';
  ctx.lineWidth = 32;
  ctx.stroke();
  trace();
  ctx.strokeStyle = 'rgba(190, 230, 220, 0.22)';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 34]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function paintRoads(ctx) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const road of ROADS) {
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(road.points[0][0], road.points[0][1]);
      for (let i = 1; i < road.points.length; i += 1) ctx.lineTo(road.points[i][0], road.points[i][1]);
    };
    trace();
    ctx.strokeStyle = 'rgba(70, 56, 32, 0.16)';
    ctx.lineWidth = 44;
    ctx.stroke();
    trace();
    ctx.strokeStyle = '#c6ae7c';
    ctx.lineWidth = 38;
    ctx.stroke();
    trace();
    ctx.strokeStyle = '#dcc58f';
    ctx.lineWidth = 32;
    ctx.stroke();
    trace();
    ctx.strokeStyle = 'rgba(245, 228, 182, 0.55)';
    ctx.lineWidth = 22;
    ctx.stroke();
    trace();
    ctx.strokeStyle = 'rgba(150, 120, 72, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([9, 15]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function scatterGrass(ctx, rng) {
  for (let i = 0; i < 9000; i += 1) {
    const x = 40 + rng() * (WORLD.width - 80);
    const y = 40 + rng() * (WORLD.height - 80);
    if (landField(x, y) < 0.085) continue;
    if (inRiver(x, y) || nearRoad(x, y, 24)) continue;
    ctx.strokeStyle = rng() < 0.5 ? 'rgba(92, 112, 52, 0.32)' : 'rgba(196, 206, 136, 0.34)';
    ctx.lineWidth = 1.4;
    for (let b = 0; b < 3; b += 1) {
      ctx.beginPath();
      ctx.moveTo(x + (rng() - 0.5) * 5, y);
      ctx.lineTo(x + (rng() - 0.5) * 8, y - 5 - rng() * 5);
      ctx.stroke();
    }
  }
}

function scatterFlowers(ctx, rng) {
  for (let i = 0; i < 420; i += 1) {
    const x = 60 + rng() * (WORLD.width - 120);
    const y = 60 + rng() * (WORLD.height - 120);
    if (landField(x, y) < 0.09 || inRiver(x, y) || nearRoad(x, y, 26)) continue;
    art.drawFlowers(ctx, rng, x, y, 2 + Math.floor(rng() * 3));
  }
}

// Trees grow in noisy groves, never on roads, fields, buildings or the shore.
function growTrees(ctx, rng, seed, blockers) {
  let planted = 0;
  let tries = 0;
  while (planted < 780 && tries < 9000) {
    tries += 1;
    const x = 50 + rng() * (WORLD.width - 100);
    const y = 50 + rng() * (WORLD.height - 100);
    const f = landField(x, y);
    if (f < 0.085) continue;
    if (inRiver(x, y) || nearRoad(x, y, 32)) continue;
    if (blocked(blockers, x, y, 26)) continue;
    let clearing = false;
    for (const lm of LANDMARKS) {
      if (Math.hypot(x - lm.x, y - lm.y) < lm.r * 0.62) {
        clearing = true;
        break;
      }
    }
    if (clearing) continue;
    const grove = fbm(x * 0.0019, y * 0.0019, 3, seed);
    if (grove < 0.5 && rng() > 0.12) continue;
    let kind = 'round';
    if (f < 0.11 && rng() < 0.65) kind = 'palm';
    else if ((y < 1150 || f > 0.36) && rng() < 0.5) kind = 'pine';
    art.drawTree(ctx, rng, x, y, kind, 0.82 + rng() * 0.5);
    planted += 1;
  }
  return planted;
}

// A lantern on the bridge parapet: the post is part of the island, the flame is runtime.
function drawBridgeLamp(ctx) {
  const x = 2372;
  const y = 1250;
  art.groundShadow(ctx, x + 3, y + 3, 10, 5, 0.2);
  ctx.fillStyle = '#5d4a34';
  ctx.fillRect(x - 3, y - 38, 6, 42);
  ctx.fillStyle = '#7c5c38';
  ctx.fillRect(x - 10, y - 44, 20, 6);
  ctx.fillStyle = '#8b6f4f';
  ctx.fillRect(x - 7, y - 58, 14, 14);
  ctx.fillStyle = '#c8d2c0';
  ctx.fillRect(x - 5, y - 56, 10, 10);
  ctx.strokeStyle = 'rgba(50, 36, 22, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 5, y - 56, 10, 10);
}

function paintShrinePath(ctx) {
  ctx.fillStyle = 'rgba(220, 210, 184, 0.7)';
  for (let i = 0; i < 9; i += 1) {
    const t = i / 8;
    const px = 2850 + Math.sin(t * 3.1) * 26 - 8;
    const py = 2040 - t * 70;
    ctx.beginPath();
    ctx.ellipse(px, py, 15 - i * 0.7, 8, 0.2 + t, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const blockers = [];
  const terrain = document.createElement('canvas');
  terrain.width = WORLD.width;
  terrain.height = WORLD.height;
  const ctx = terrain.getContext('2d');

  paintBase(ctx, rng);
  scatterGrass(ctx, rng);
  paintRiver(ctx);

  // Fields, with their fences, sit under the roads but over the grass.
  for (const field of FIELDS) {
    art.drawField(ctx, field.x, field.y, field.w, field.h, field.crop);
    art.drawFence(ctx, [
      [field.x - 6, field.y - 6], [field.x + field.w + 6, field.y - 6],
      [field.x + field.w + 6, field.y + field.h + 6], [field.x - 6, field.y + field.h + 6],
    ], true);
  }
  art.drawFence(ctx, [[1410, 1140], [1410, 1290], [1600, 1290], [1600, 1140]]);
  art.drawFence(ctx, [[1160, 1090], [1160, 1000], [1340, 1000]]);

  paintRoads(ctx);

  // Village square and houses.
  art.drawPlaza(ctx, 955, 1490, 165, 104, rng);
  for (const house of HOUSES) {
    art.drawHouse(ctx, house.x, house.y, house.w, house.h, {
      roof: house.roof, post: house.post, chimney: house.chimney,
    });
    blockers.push({ x: house.x, y: house.y, w: house.w, h: house.h });
  }
  for (const stall of STALLS) {
    art.drawStall(ctx, stall.x, stall.y, stall.w, stall.h, stall.a, stall.b);
    blockers.push({ x: stall.x - 4, y: stall.y, w: stall.w + 8, h: stall.h });
  }
  art.drawWell(ctx, 940, 1610);
  blockers.push({ x: 940, y: 1610, r: 20 });
  art.drawCrates(ctx, 880, 1672, rng);
  blockers.push({ x: 858, y: 1660, w: 64, h: 36 });
  art.drawCrates(ctx, 1018, 1688, rng);
  blockers.push({ x: 996, y: 1676, w: 64, h: 36 });
  art.drawBench(ctx, 1010, 1440);
  art.drawBench(ctx, 860, 1600, -1);

  // The pier reaches into the harbor; the boat floats beside its head.
  art.drawPier(ctx, PIER);
  art.drawBoat(ctx, 1038, 1852, 1);
  art.drawBoat(ctx, 870, 1806, -1);

  // Amberwind Farm.
  art.drawWindmillBase(ctx, FARM.windmillX, FARM.windmillY);
  blockers.push({ x: FARM.windmillX, y: FARM.windmillY, r: 34 });
  art.drawHouse(ctx, FARM.barnX, FARM.barnY, FARM.barnW, FARM.barnH, { roof: '#c2553b', chimney: false });
  blockers.push({ x: FARM.barnX, y: FARM.barnY, w: FARM.barnW, h: FARM.barnH });
  art.groundShadow(ctx, 1390, 1090, 18, 9, 0.2);
  ctx.fillStyle = '#e3c15a';
  ctx.beginPath();
  ctx.arc(1390, 1084, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 90, 30, 0.4)';
  ctx.lineWidth = 1.5;
  for (let i = -10; i <= 10; i += 5) {
    ctx.beginPath();
    ctx.moveTo(1390 + i, 1070);
    ctx.lineTo(1390 + i, 1098);
    ctx.stroke();
  }

  // The old stone bridge and its lantern post.
  art.drawBridge(ctx, BRIDGE);
  drawBridgeLamp(ctx);

  // Kitefall Light on the eastern cliffs.
  art.drawLighthouse(ctx, LIGHTHOUSE.x, LIGHTHOUSE.y);
  blockers.push({ x: LIGHTHOUSE.x, y: LIGHTHOUSE.y, r: 44 });
  art.drawRocks(ctx, rng, 3390, 760);
  art.drawRocks(ctx, rng, 3170, 590);
  art.drawSignpost(ctx, 3210, 900);

  // The Sunken Shrine.
  paintShrinePath(ctx);
  art.drawShrine(ctx, SHRINE.x, SHRINE.y);
  blockers.push({ x: SHRINE.x, y: SHRINE.y, r: 26 });
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    blockers.push({ x: SHRINE.x + Math.cos(a) * 118, y: SHRINE.y + Math.sin(a) * 84, r: 9 });
  }

  // The Kite Tree, the camp and the wreck are the quiet corners worth finding.
  art.drawKiteTree(ctx, rng, KITE.x, KITE.y);
  blockers.push({ x: KITE.x, y: KITE.y, r: 18 });
  art.drawBench(ctx, 770, 1078);
  art.drawCamp(ctx, CAMP.x, CAMP.y);
  blockers.push({ x: CAMP.x - 46, y: CAMP.y - 34, w: 92, h: 52 });
  blockers.push({ x: CAMP.fireX, y: CAMP.fireY, r: 14 });
  art.drawWreck(ctx, WRECK.x, WRECK.y);
  blockers.push({ x: WRECK.x, y: WRECK.y, r: 34 });

  // Signs and lamp posts (the lamp glass is part of the painting; the halo is runtime).
  for (const sign of [
    [918, 1400], [1160, 1246], [2320, 1214], [2668, 1190], [2762, 1420], [3308, 712],
  ]) {
    art.drawSignpost(ctx, sign[0], sign[1]);
  }
  for (const lamp of LAMPS) {
    if (lamp.auto) art.drawLampPost(ctx, lamp.x, lamp.y + 34);
  }

  // Trees last, so their crowns sit over the grass and never over a roof.
  const treeCount = growTrees(ctx, rng, seed, blockers);

  // A scatter of rocks and flowers for the walker to notice.
  for (let i = 0; i < 110; i += 1) {
    const x = 60 + rng() * (WORLD.width - 120);
    const y = 60 + rng() * (WORLD.height - 120);
    if (landField(x, y) < 0.09 || inRiver(x, y) || nearRoad(x, y, 30) || blocked(blockers, x, y, 30)) continue;
    art.drawRocks(ctx, rng, x, y);
  }
  scatterFlowers(ctx, rng);

  // Ambient lists.
  const shore = [];
  for (let y = 40; y < WORLD.height - 40; y += 11) {
    for (let x = 40; x < WORLD.width - 40; x += 11) {
      const f = landField(x, y);
      if (f > -0.03 && f < 0.012) shore.push({ x, y, phase: hash2(x, y, 3) * 6.283 });
    }
  }
  const sparkles = [];
  for (let i = 0; i < 520; i += 1) {
    const x = rng() * WORLD.width;
    const y = rng() * WORLD.height;
    if (landField(x, y) > -0.07) continue;
    sparkles.push({ x, y, phase: rng() * 6.283, len: 6 + rng() * 12 });
  }
  const clouds = [];
  for (let i = 0; i < 11; i += 1) {
    clouds.push({
      x: rng() * WORLD.width, y: 120 + rng() * 1900,
      speed: 5 + rng() * 9, scale: 0.7 + rng() * 0.9, phase: rng() * 6.283,
    });
  }
  const birds = [];
  for (let i = 0; i < 11; i += 1) {
    birds.push({
      cx: 300 + rng() * 3000, cy: 250 + rng() * 2100,
      r: 90 + rng() * 240, speed: 0.18 + rng() * 0.22, phase: rng() * 6.283,
      flap: 4 + rng() * 3, dark: rng() < 0.35,
    });
  }
  const chimneys = [
    { x: 1000 + 150 * 0.7 + 6, y: 1335 - 12 },
    { x: 755 + 120 * 0.7 + 6, y: 1340 - 12 },
    { x: 765 + 122 * 0.7 + 6, y: 1555 - 12 },
    { x: 1110 + 116 * 0.7 + 6, y: 1560 - 12 },
  ];

  // The map thumbnail used by the minimap and the atlas.
  const map = document.createElement('canvas');
  map.width = 820;
  map.height = 520;
  map.getContext('2d').drawImage(terrain, 0, 0, map.width, map.height);

  return {
    seed,
    terrain,
    map,
    blockers,
    landmarks: LANDMARKS,
    lamps: LAMPS,
    shore,
    sparkles,
    clouds,
    birds,
    chimneys,
    fields: FIELDS,
    trees: treeCount,
    windmill: { x: FARM.windmillX, y: FARM.windmillY },
    lighthouse: { x: LIGHTHOUSE.x, y: LIGHTHOUSE.y },
    bridgeLamp: { x: 2372, y: 1244 },
    shrine: { x: SHRINE.x, y: SHRINE.y },
    camp: CAMP,
    wreck: WRECK,
    kite: KITE,
  };
}

export function landmarkAt(world, x, y) {
  for (const lm of world.landmarks) {
    if (Math.hypot(x - lm.x, y - lm.y) < lm.r) return lm;
  }
  return null;
}
