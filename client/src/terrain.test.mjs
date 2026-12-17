import assert from "node:assert/strict";
import test from "node:test";
import { generateMap } from "../../sim/src/map.mjs";
import { buildTerrainGeometry } from "./terrain.mjs";

test("terrain buffers match the map and flatten water", () => {
  const map = generateMap("ashcrown");
  const geo = buildTerrainGeometry(map);
  const n = map.size * map.size;
  assert.equal(geo.positions.length, n * 3);
  assert.equal(geo.colors.length, n * 3);
  assert.equal(geo.indices.length, (map.size - 1) * (map.size - 1) * 6);

  let water = -1;
  let land = -1;
  for (let i = 0; i < n; i++) {
    if (water < 0 && map.layers.water[i] === 1) water = i;
    if (land < 0 && map.layers.water[i] === 0) land = i;
    if (water >= 0 && land >= 0) break;
  }
  assert.ok(water >= 0 && land >= 0);

  const seaY = (map.rules.seaLevel / 255) * geo.heightScale;
  assert.ok(Math.abs(geo.positions[water * 3 + 1] - seaY) < 1e-5);
  const landY = (map.layers.height[land] / 255) * geo.heightScale;
  assert.ok(Math.abs(geo.positions[land * 3 + 1] - landY) < 1e-5);
  assert.notEqual(geo.colors[water * 3 + 2], geo.colors[land * 3 + 2]);

  const x = land % map.size;
  const y = Math.floor(land / map.size);
  assert.equal(geo.positions[land * 3], x - map.size / 2);
  assert.equal(geo.positions[land * 3 + 2], y - map.size / 2);
});
