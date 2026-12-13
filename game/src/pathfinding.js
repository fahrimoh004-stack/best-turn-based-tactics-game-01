// Movement: Dijkstra over terrain costs, blocked by water, walls and bodies.

import { BOARD, terrainAt } from "./config.js";
import { unitAt } from "./units.js";

const DIRS = [[1,0],[-1,0],[0,1],[0,-1]];
const key = (x, y) => x + "," + y;

export function reachableTiles(unit, units, map) {
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= BOARD.cols || ny >= BOARD.rows) continue;
      const terrain = terrainAt(map, nx, ny);
      if (!terrain.passable) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.id !== unit.id) continue;
      const cost = cur.cost + terrain.cost;
      if (cost > unit.move) continue;
      if (cost < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), cost);
        prev.set(key(nx, ny), { x: cur.x, y: cur.y });
        queue.push({ x: nx, y: ny, cost });
      }
    }
  }
  const tiles = [];
  for (const [k, cost] of dist) {
    const [x, y] = k.split(",").map(Number);
    tiles.push({ x, y, cost });
  }
  return { tiles, dist, prev };
}

export function pathTo(reach, unit, target) {
  if (!reach.dist.has(key(target.x, target.y))) return null;
  const path = [{ x: target.x, y: target.y }];
  let cur = target;
  while (!(cur.x === unit.x && cur.y === unit.y)) {
    cur = reach.prev.get(key(cur.x, cur.y));
    if (!cur) return null;
    path.unshift({ x: cur.x, y: cur.y });
  }
  return path;
}

export function attackTilesFrom(unit, from) {
  const tiles = [];
  for (let y = 0; y < BOARD.rows; y++) for (let x = 0; x < BOARD.cols; x++) {
    const d = Math.abs(x - from.x) + Math.abs(y - from.y);
    if (d >= unit.range[0] && d <= unit.range[1]) tiles.push({ x, y });
  }
  return tiles;
}

export function threatTiles(unit, units, map) {
  // Every tile this unit could attack after moving — used for danger hints.
  const seen = new Set();
  const out = [];
  for (const spot of reachableTiles(unit, units, map).tiles) {
    for (const t of attackTilesFrom(unit, spot)) {
      const k = key(t.x, t.y);
      if (!seen.has(k)) { seen.add(k); out.push(t); }
    }
  }
  return out;
}
