// The road network and the route-finder behind the golden chevrons on the road and the
// autopilot that stages the screenshots. Nine named places, nine road segments, and a
// small Dijkstra over them; routes are trimmed at the walker's own nearest road point.

export const NODES = {
  V: { x: 950, y: 1450, name: 'Kitefall Market' },
  H: { x: 960, y: 1730, name: 'Harbor Pier' },
  F: { x: 1190, y: 1180, name: 'Amberwind Farm' },
  J2: { x: 1850, y: 1240, name: 'Mill Road' },
  B: { x: 2358, y: 1278, name: 'Old Stone Bridge' },
  B2: { x: 2578, y: 1280, name: 'East Bridgehead' },
  E: { x: 2700, y: 1220, name: 'East Fork' },
  L: { x: 3300, y: 660, name: 'Kitefall Light' },
  S: { x: 2850, y: 1950, name: 'Sunken Shrine' },
};

// Every road is a polyline through both of its nodes; the same points are painted and walked.
export const ROADS = [
  {
    from: 'V', to: 'H', name: 'Harbor Lane',
    points: [[950, 1450], [953, 1560], [960, 1650], [960, 1730]],
  },
  {
    from: 'V', to: 'F', name: 'Mill Road',
    points: [[950, 1450], [980, 1370], [1030, 1280], [1100, 1210], [1190, 1180]],
  },
  {
    from: 'F', to: 'J2', name: 'High Field Road',
    points: [[1190, 1180], [1370, 1120], [1540, 1130], [1690, 1180], [1790, 1220], [1850, 1240]],
  },
  {
    from: 'V', to: 'J2', name: 'Market Road',
    points: [[950, 1450], [1110, 1410], [1320, 1330], [1570, 1270], [1850, 1240]],
  },
  {
    from: 'J2', to: 'B', name: 'Bridge Road',
    points: [[1850, 1240], [2040, 1255], [2220, 1268], [2358, 1278]],
  },
  {
    from: 'B', to: 'B2', name: 'Old Stone Bridge',
    points: [[2358, 1278], [2465, 1280], [2578, 1280]],
  },
  {
    from: 'B2', to: 'E', name: 'East Bridgehead',
    points: [[2578, 1280], [2650, 1250], [2700, 1220]],
  },
  {
    from: 'E', to: 'L', name: 'Light Road',
    points: [[2700, 1220], [2820, 1080], [2950, 930], [3100, 830], [3200, 740], [3300, 660]],
  },
  {
    from: 'E', to: 'S', name: 'Shrine Path',
    points: [[2700, 1220], [2760, 1380], [2800, 1600], [2830, 1800], [2850, 1950]],
  },
];

function polylineLength(points) {
  let total = 0;
  for (let i = 0; i + 1 < points.length; i += 1) {
    total += Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
  }
  return total;
}

// name -> [{ to, points, length }], both directions of every road.
const GRAPH = (() => {
  const graph = {};
  for (const key of Object.keys(NODES)) graph[key] = [];
  for (const road of ROADS) {
    graph[road.from].push({ to: road.to, points: road.points, length: polylineLength(road.points) });
    graph[road.to].push({ to: road.from, points: road.points.slice().reverse(), length: polylineLength(road.points) });
  }
  return graph;
})();

export function nearestNodeName(x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const [name, node] of Object.entries(NODES)) {
    const d = Math.hypot(x - node.x, y - node.y);
    if (d < bestDist) {
      bestDist = d;
      best = name;
    }
  }
  return best;
}

// The road route between two named places, as one continuous polyline.
export function findRoute(from, to) {
  if (from === to) return [[NODES[from].x, NODES[from].y]];
  const dist = {};
  const via = {};
  const open = new Set(Object.keys(NODES));
  for (const name of open) dist[name] = Infinity;
  dist[from] = 0;
  while (open.size > 0) {
    let current = null;
    let currentDist = Infinity;
    for (const name of open) {
      if (dist[name] < currentDist) {
        currentDist = dist[name];
        current = name;
      }
    }
    if (current === null || current === to) break;
    open.delete(current);
    for (const edge of GRAPH[current]) {
      const next = dist[current] + edge.length;
      if (next < dist[edge.to]) {
        dist[edge.to] = next;
        via[edge.to] = { from: current, points: edge.points };
      }
    }
  }
  if (via[to] === undefined) return [[NODES[from].x, NODES[from].y]];
  const pieces = [];
  let at = to;
  while (at !== from) {
    const step = via[at];
    if (step === undefined) break;
    pieces.unshift(step.points);
    at = step.from;
  }
  const out = [];
  for (const piece of pieces) {
    for (const point of piece) {
      const last = out[out.length - 1];
      if (last === undefined || last[0] !== point[0] || last[1] !== point[1]) out.push([point[0], point[1]]);
    }
  }
  return out;
}

// Keep only the part of a polyline that lies ahead of (x, y): the nearest point on the
// route, then every vertex after it.
export function trimFromNearest(points, x, y) {
  let best = { dist: Infinity, i: 0, px: x, py: y };
  for (let i = 0; i + 1 < points.length; i += 1) {
    const ax = points[i][0];
    const ay = points[i][1];
    const bx = points[i + 1][0];
    const by = points[i + 1][1];
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy;
    let t = len > 0 ? ((x - ax) * dx + (y - ay) * dy) / len : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + dx * t;
    const py = ay + dy * t;
    const d = Math.hypot(x - px, y - py);
    if (d < best.dist) best = { dist: d, i, px, py };
  }
  const out = [[best.px, best.py]];
  for (let i = best.i + 1; i < points.length; i += 1) out.push(points[i]);
  return out;
}

// The route to show (and to ride) from wherever the player stands to a named place.
// It starts at the nearest point of the road network, follows the road to whichever end
// of that stretch is cheaper, then takes the Dijkstra route to the destination.
export function routeForPlayer(x, y, targetNode) {
  let best = null;
  for (const road of ROADS) {
    const pts = road.points;
    for (let i = 0; i + 1 < pts.length; i += 1) {
      const ax = pts[i][0];
      const ay = pts[i][1];
      const bx = pts[i + 1][0];
      const by = pts[i + 1][1];
      const dx = bx - ax;
      const dy = by - ay;
      const len2 = dx * dx + dy * dy;
      let t = len2 > 0 ? ((x - ax) * dx + (y - ay) * dy) / len2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = ax + dx * t;
      const py = ay + dy * t;
      const d = Math.hypot(x - px, y - py);
      if (best === null || d < best.d) best = { d, road, i, t, px, py, segLen: Math.sqrt(len2) };
    }
  }
  if (best === null) return [];
  const { road, i, t, px, py, segLen } = best;
  const pts = road.points;
  let toFrom = t * segLen;
  for (let k = 0; k < i; k += 1) toFrom += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
  let toTo = (1 - t) * segLen;
  for (let k = i + 1; k + 1 < pts.length; k += 1) toTo += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
  const fromRoute = findRoute(road.from, targetNode);
  const toRoute = findRoute(road.to, targetNode);
  const useFrom = toFrom + polylineLength(fromRoute) <= toTo + polylineLength(toRoute);
  const out = [[px, py]];
  if (useFrom) {
    if (t > 0.001) out.push([pts[i][0], pts[i][1]]);
    for (let k = i - 1; k >= 0; k -= 1) out.push([pts[k][0], pts[k][1]]);
  } else {
    if (t < 0.999) out.push([pts[i + 1][0], pts[i + 1][1]]);
    for (let k = i + 2; k < pts.length; k += 1) out.push([pts[k][0], pts[k][1]]);
  }
  for (const point of useFrom ? fromRoute : toRoute) {
    const last = out[out.length - 1];
    if (last[0] !== point[0] || last[1] !== point[1]) out.push([point[0], point[1]]);
  }
  return out;
}

export function routeLength(points) {
  return polylineLength(points);
}

// A point at a given distance along a polyline, for the marching chevrons.
export function pointAlong(points, distance) {
  let remaining = distance;
  for (let i = 0; i + 1 < points.length; i += 1) {
    const ax = points[i][0];
    const ay = points[i][1];
    const bx = points[i + 1][0];
    const by = points[i + 1][1];
    const seg = Math.hypot(bx - ax, by - ay);
    if (seg <= 0) continue;
    if (remaining <= seg) {
      const t = remaining / seg;
      return [ax + (bx - ax) * t, ay + (by - ay) * t, Math.atan2(by - ay, bx - ax)];
    }
    remaining -= seg;
  }
  const last = points[points.length - 1];
  const before = points[Math.max(0, points.length - 2)];
  return [last[0], last[1], Math.atan2(last[1] - before[1], last[0] - before[0])];
}
