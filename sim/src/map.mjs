import { hash2, hashSeed, mulberry32 } from "./prng.mjs";

// Chosen for ten homes with a gap between them, not taken from another game.
export const MAP_RULES = Object.freeze({
  size: 256,
  seaLevel: 112,
  homeRadius: 16,
  socketCount: 10,
  minDiskGap: 8,
  minExits: 2,
  foodPerSocket: 4,
  wreckCount: 24,
  wildlifeCount: 12,
  maxBuildableSpread: 0.28,
  slopeLimit: 42,
  placementTries: 48,
});

const WILDLIFE = ["grazer", "stalker", "burrower"];
const WRECKS = ["hull", "relay", "silo"];

export class SeedRejected extends Error {
  constructor(seed, reason) {
    super(`seed rejected: ${reason}`);
    this.name = "SeedRejected";
    this.seed = String(seed);
    this.reason = reason;
  }
}

function fade(t) {
  return t * t * (3 - 2 * t);
}

function valueNoise(x, y, seed) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = fade(x - x0);
  const ty = fade(y - y0);
  const v00 = hash2(x0, y0, seed);
  const v10 = hash2(x0 + 1, y0, seed);
  const v01 = hash2(x0, y0 + 1, seed);
  const v11 = hash2(x0 + 1, y0 + 1, seed);
  const a = v00 + (v10 - v00) * tx;
  const b = v01 + (v11 - v01) * tx;
  return a + (b - a) * ty;
}

function fbm(x, y, seed) {
  let amp = 0.55;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let octave = 0; octave < 5; octave++) {
    sum += amp * valueNoise(x * freq, y * freq, (seed + octave * 1013) >>> 0);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function idx(size, x, y) {
  return y * size + x;
}

function inBounds(size, x, y) {
  return x >= 0 && y >= 0 && x < size && y < size;
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function buildTerrain(size, seedNum, rules) {
  const n = size * size;
  const height = new Uint8Array(n);
  const water = new Uint8Array(n);
  const fertility = new Uint8Array(n);
  const buildable = new Uint8Array(n);
  const scale = 64;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const continental = fbm(x / scale, y / scale, seedNum);
      const ridge = fbm(x / 28, y / 28, (seedNum + 9001) >>> 0);
      const h = Math.max(0, Math.min(1, continental * 0.82 + ridge * 0.18));
      height[idx(size, x, y)] = Math.round(h * 255);
    }
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = idx(size, x, y);
      const h = height[i];
      const left = height[idx(size, Math.max(0, x - 1), y)];
      const right = height[idx(size, Math.min(size - 1, x + 1), y)];
      const up = height[idx(size, x, Math.max(0, y - 1))];
      const down = height[idx(size, x, Math.min(size - 1, y + 1))];
      const slope = Math.hypot(right - left, down - up);
      const isWater = h < rules.seaLevel ? 1 : 0;
      water[i] = isWater;
      if (isWater) {
        fertility[i] = 0;
        buildable[i] = 0;
        continue;
      }
      const flat = Math.max(0, 255 - slope * 4);
      const low = Math.max(0, 220 - h);
      fertility[i] = Math.round((flat * 0.55 + low * 0.45));
      buildable[i] = slope <= rules.slopeLimit && h < 210 ? 1 : 0;
    }
  }

  return { height, water, fertility, buildable };
}

function diskStats(terrain, size, x, y, radius, rules) {
  const r2 = radius * radius;
  let buildable = 0;
  let cells = 0;
  let exits = 0;
  const dirs = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1],
  ];
  for (const [dx, dy] of dirs) {
    const ox = x + Math.round((dx / Math.hypot(dx, dy)) * (radius + 1));
    const oy = y + Math.round((dy / Math.hypot(dx, dy)) * (radius + 1));
    if (inBounds(size, ox, oy) && terrain.buildable[idx(size, ox, oy)]) exits += 1;
  }
  for (let yy = y - radius; yy <= y + radius; yy++) {
    for (let xx = x - radius; xx <= x + radius; xx++) {
      if (!inBounds(size, xx, yy)) continue;
      if (dist2(x, y, xx, yy) > r2) continue;
      cells += 1;
      if (terrain.buildable[idx(size, xx, yy)]) buildable += 1;
    }
  }
  return { buildable, cells, exits, legal: exits >= rules.minExits };
}

function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

function placeSockets(terrain, size, rng, rules) {
  const margin = rules.homeRadius + 2;
  const minDist = rules.homeRadius * 2 + rules.minDiskGap;
  const minDist2 = minDist * minDist;
  const candidates = [];
  for (let y = margin; y < size - margin; y += 3) {
    for (let x = margin; x < size - margin; x += 3) {
      if (!terrain.buildable[idx(size, x, y)]) continue;
      const stats = diskStats(terrain, size, x, y, rules.homeRadius, rules);
      if (!stats.legal) continue;
      if (stats.buildable < stats.cells * 0.62) continue;
      candidates.push({ x, y, buildable: stats.buildable, exits: stats.exits });
    }
  }
  if (candidates.length < rules.socketCount) {
    throw new SeedRejected("", "not enough legal home sites");
  }

  let best = null;
  for (let attempt = 0; attempt < rules.placementTries; attempt++) {
    const order = candidates.slice();
    shuffle(order, rng);
    const placed = [];
    for (const site of order) {
      if (placed.length === rules.socketCount) break;
      let clear = true;
      for (const other of placed) {
        if (dist2(site.x, site.y, other.x, other.y) < minDist2) {
          clear = false;
          break;
        }
      }
      if (clear) placed.push(site);
    }
    if (placed.length < rules.socketCount) continue;
    const counts = placed.map((site) => site.buildable);
    const minB = Math.min(...counts);
    const maxB = Math.max(...counts);
    const spread = maxB === 0 ? 1 : (maxB - minB) / maxB;
    if (spread > rules.maxBuildableSpread) continue;
    best = placed;
    break;
  }
  if (!best) {
    throw new SeedRejected("", `could not place ${rules.socketCount} start sockets`);
  }
  return best;
}

function cellsInDisk(size, x, y, radius, predicate) {
  const found = [];
  const r2 = radius * radius;
  for (let yy = y - radius; yy <= y + radius; yy++) {
    for (let xx = x - radius; xx <= x + radius; xx++) {
      if (!inBounds(size, xx, yy)) continue;
      if (dist2(x, y, xx, yy) > r2) continue;
      if (xx === x && yy === y) continue;
      if (predicate(xx, yy)) found.push({ x: xx, y: yy });
    }
  }
  return found;
}

function placeFood(terrain, size, sockets, rules) {
  return sockets.map((site) => {
    const fertile = cellsInDisk(size, site.x, site.y, rules.homeRadius, (x, y) => {
      return terrain.buildable[idx(size, x, y)] === 1 && terrain.fertility[idx(size, x, y)] > 40;
    });
    fertile.sort((a, b) => {
      const fb = terrain.fertility[idx(size, b.x, b.y)] - terrain.fertility[idx(size, a.x, a.y)];
      if (fb !== 0) return fb;
      return a.y - b.y || a.x - b.x;
    });
    const picked = [];
    for (const cell of fertile) {
      if (picked.length === rules.foodPerSocket) break;
      const spaced = picked.every((other) => dist2(cell.x, cell.y, other.x, other.y) >= 9);
      if (spaced) picked.push(cell);
    }
    if (picked.length < rules.foodPerSocket) {
      throw new SeedRejected("", "a home disk could not feed itself");
    }
    return picked;
  });
}

function outsideHomes(size, sockets, rules, x, y) {
  const limit = rules.homeRadius + rules.minDiskGap;
  const limit2 = limit * limit;
  if (!inBounds(size, x, y)) return false;
  for (const site of sockets) {
    if (dist2(x, y, site.x, site.y) < limit2) return false;
  }
  return true;
}

function starterCamp(terrain, size, site, food, rules) {
  const taken = new Set([`${site.x},${site.y}`, ...food.map((cell) => `${cell.x},${cell.y}`)]);
  const found = [];
  const kinds = ["shelter", "wall"];
  for (let radius = 3; radius <= rules.homeRadius && found.length < kinds.length; radius++) {
    for (let step = 0; step < 16 && found.length < kinds.length; step++) {
      const x = site.x + Math.round(Math.cos((step / 16) * Math.PI * 2) * radius);
      const y = site.y + Math.round(Math.sin((step / 16) * Math.PI * 2) * radius);
      if (!inBounds(size, x, y)) continue;
      if (terrain.water[idx(size, x, y)]) continue;
      const key = `${x},${y}`;
      if (taken.has(key)) continue;
      taken.add(key);
      found.push({ x, y, kind: kinds[found.length] });
    }
  }
  return found;
}

function groveCover(terrain, size, sockets, rules) {
  const out = [];
  for (let y = 2; y < size - 2 && out.length < 80; y += 4) {
    for (let x = 2; x < size - 2 && out.length < 80; x += 4) {
      const i = idx(size, x, y);
      if (terrain.water[i] || terrain.fertility[i] < 170) continue;
      if (!outsideHomes(size, sockets, rules, x, y)) continue;
      out.push({ x, y, kind: "scrub" });
    }
  }
  return out;
}

function scatter(terrain, size, sockets, rng, count, kinds, rules, landOnly) {
  const placed = [];
  let guard = 0;
  while (placed.length < count && guard < count * 80) {
    guard += 1;
    const x = Math.floor(rng() * size);
    const y = Math.floor(rng() * size);
    if (landOnly && terrain.water[idx(size, x, y)]) continue;
    if (!outsideHomes(size, sockets, rules, x, y)) continue;
    if (placed.some((other) => dist2(x, y, other.x, other.y) < 64)) continue;
    placed.push({ x, y, kind: kinds[Math.floor(rng() * kinds.length)] });
  }
  if (placed.length < count) {
    throw new SeedRejected("", "not enough open ground outside the homes");
  }
  return placed;
}

export function biomeAt(map, x, y) {
  const size = map.size;
  const i = y * size + x;
  if (map.layers.water[i]) return "water";
  const h = map.layers.height[i];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
    if (map.layers.water[ny * size + nx]) return "shore";
  }
  if (h >= 176) return "highland";
  if (map.layers.fertility[i] >= 150) return "scrub";
  return "ash";
}

export function checksum(map) {
  let h = 2166136261;
  for (const layer of [map.layers.height, map.layers.water, map.layers.fertility]) {
    for (let i = 0; i < layer.length; i++) {
      h ^= layer[i];
      h = Math.imul(h, 16777619);
    }
  }
  return h >>> 0;
}

export function summarise(map) {
  let water = 0;
  for (let i = 0; i < map.layers.water.length; i++) water += map.layers.water[i];
  return {
    seed: map.seed,
    size: map.size,
    seaLevel: map.rules.seaLevel,
    homeRadius: map.rules.homeRadius,
    waterCells: water,
    wrecks: map.wrecks.length,
    wildlife: map.wildlife.length,
    checksum: checksum(map),
    sockets: map.sockets.map((site) => ({
      id: site.id,
      x: site.x,
      y: site.y,
      buildable: site.buildable,
      exits: site.exits,
      food: site.food.map((cell) => ({ x: cell.x, y: cell.y })),
    })),
  };
}

export function generateMap(seed, overrides = {}) {
  const rules = { ...MAP_RULES, ...overrides };
  const seedText = String(seed);
  const seedNum = hashSeed(seedText);
  const rng = mulberry32(seedNum);
  const size = rules.size;
  const terrain = buildTerrain(size, seedNum, rules);
  let sockets;
  let food;
  try {
    sockets = placeSockets(terrain, size, rng, rules);
    food = placeFood(terrain, size, sockets, rules);
  } catch (err) {
    if (err instanceof SeedRejected) err.seed = seedText;
    throw err;
  }
  const detailed = sockets.map((site, id) => ({
    id,
    x: site.x,
    y: site.y,
    buildable: site.buildable,
    exits: site.exits,
    food: food[id],
    camp: starterCamp(terrain, size, site, food[id], rules),
  }));
  let wrecks;
  let wildlife;
  let stones;
  let groves;
  try {
    wrecks = scatter(terrain, size, detailed, rng, rules.wreckCount, WRECKS, rules, true);
    wildlife = scatter(terrain, size, detailed, rng, rules.wildlifeCount, WILDLIFE, rules, true);
    stones = scatter(terrain, size, detailed, rng, 36, ["rock"], rules, true);
    groves = groveCover(terrain, size, detailed, rules);
  } catch (err) {
    if (err instanceof SeedRejected) err.seed = seedText;
    throw err;
  }
  return {
    seed: seedText,
    size,
    rules: {
      seaLevel: rules.seaLevel,
      homeRadius: rules.homeRadius,
      socketCount: rules.socketCount,
    },
    layers: {
      height: terrain.height,
      water: terrain.water,
      fertility: terrain.fertility,
    },
    sockets: detailed,
    wrecks,
    wildlife,
    stones,
    groves,
  };
}
