// The island's ground truth: where the land ends, where the river runs, and what a
// person can stand on. The terrain painter and the walking code both ask these functions.

import { WORLD, RIVER, BRIDGE, PIER } from './config.js';

// The river enters from the northern sea, winds between the two halves of the island
// and leaves at the southern shore. The stone bridge is the only dry way across.
export const RIVER_PATH = [
  [2660, 480], [2632, 760], [2564, 980], [2496, 1160], [2465, 1280],
  [2478, 1460], [2544, 1660], [2618, 1860], [2680, 2060], [2702, 2300],
];

// Soft ellipses whose union is the island; the bay below the market is carved out after.
const LAND_BLOBS = [
  { x: 1800, y: 1300, rx: 1330, ry: 880 },
  { x: 620, y: 1500, rx: 470, ry: 420 },
  { x: 1500, y: 700, rx: 660, ry: 360 },
  { x: 3040, y: 800, rx: 500, ry: 460 },
  { x: 2870, y: 1860, rx: 520, ry: 440 },
  { x: 1500, y: 2100, rx: 500, ry: 300 },
];

// Positive inside the island, zero on the coastline, negative in the sea.
export function landField(x, y) {
  let best = -9;
  for (let i = 0; i < LAND_BLOBS.length; i += 1) {
    const b = LAND_BLOBS[i];
    const dx = (x - b.x) / b.rx;
    const dy = (y - b.y) / b.ry;
    const d = 1 - dx * dx - dy * dy;
    if (d > best) best = d;
  }
  const bx = (x - 900) / 430;
  const by = (y - 2140) / 380;
  const bay = 1 - bx * bx - by * by;
  if (bay > 0) best -= 0.85 * bay;
  best += 0.035 * Math.sin(x * 0.013 + y * 0.007) + 0.022 * Math.sin(x * 0.021 - y * 0.017 + 1.3);
  return best;
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  let t = len > 0 ? ((px - ax) * dx + (py - ay) * dy) / len : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  return Math.hypot(px - cx, py - cy);
}

export function distanceToPolyline(points, x, y) {
  let best = Infinity;
  for (let i = 0; i + 1 < points.length; i += 1) {
    const d = distToSegment(x, y, points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
    if (d < best) best = d;
  }
  return best;
}

export function riverDistance(x, y) {
  return distanceToPolyline(RIVER_PATH, x, y);
}

export function isWater(x, y) {
  return landField(x, y) < 0.012;
}

export function inRiver(x, y) {
  return riverDistance(x, y) < RIVER.width / 2;
}

export function onBridge(x, y) {
  return x >= BRIDGE.x && x <= BRIDGE.x + BRIDGE.width && y >= BRIDGE.y && y <= BRIDGE.y + BRIDGE.height;
}

export function onPier(x, y) {
  return x >= PIER.x && x <= PIER.x + PIER.width && y >= PIER.y && y <= PIER.y + PIER.height;
}

// Blockers are rectangles {x, y, w, h} or circles {x, y, r} in world units.
export function blockedBy(blockers, x, y) {
  for (let i = 0; i < blockers.length; i += 1) {
    const b = blockers[i];
    if (b.r !== undefined) {
      if (Math.hypot(x - b.x, y - b.y) < b.r) return true;
    } else if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) {
      return true;
    }
  }
  return false;
}

// Water, the river (except on the bridge), the sea, and solid things all stop a walker.
export function canStand(x, y, blockers) {
  if (x < 24 || y < 24 || x > WORLD.width - 24 || y > WORLD.height - 24) return false;
  if (onPier(x, y)) return !blockedBy(blockers, x, y);
  if (isWater(x, y)) return false;
  if (inRiver(x, y) && !onBridge(x, y)) return false;
  return !blockedBy(blockers, x, y);
}
