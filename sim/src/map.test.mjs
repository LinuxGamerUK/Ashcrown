import assert from "node:assert/strict";
import test from "node:test";
import { SeedRejected, checksum, generateMap } from "./map.mjs";

const SEED = "ashcrown";

function diskGap(map) {
  const min = map.rules.homeRadius * 2 + 8;
  for (let i = 0; i < map.sockets.length; i++) {
    for (let j = i + 1; j < map.sockets.length; j++) {
      const a = map.sockets[i];
      const b = map.sockets[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      assert.ok(d >= min, `sockets ${i} and ${j} are ${d} apart, minimum ${min}`);
    }
  }
}

test("the same seed builds the same map", () => {
  const a = generateMap(SEED);
  const b = generateMap(SEED);
  assert.equal(checksum(a), checksum(b));
  assert.deepEqual(
    a.sockets.map((site) => [site.x, site.y, site.food.length]),
    b.sockets.map((site) => [site.x, site.y, site.food.length]),
  );
  assert.deepEqual(a.wrecks, b.wrecks);
  assert.deepEqual(a.wildlife, b.wildlife);
});

test("a legal seed has ten separated homes with the same food count", () => {
  const map = generateMap(SEED);
  assert.equal(map.sockets.length, 10);
  assert.equal(map.wrecks.length, 24);
  assert.equal(map.wildlife.length, 12);
  diskGap(map);
  for (const site of map.sockets) {
    assert.equal(site.food.length, 4);
    assert.ok(site.exits >= 2);
    assert.equal(map.layers.water[site.y * map.size + site.x], 0);
    for (const food of site.food) {
      assert.ok(Math.hypot(food.x - site.x, food.y - site.y) <= map.rules.homeRadius);
    }
  }
  const limit = map.rules.homeRadius + 8;
  for (const wreck of map.wrecks) {
    for (const site of map.sockets) {
      assert.ok(Math.hypot(wreck.x - site.x, wreck.y - site.y) >= limit);
    }
    assert.equal(map.layers.water[wreck.y * map.size + wreck.x], 0);
  }
});

test("water has no fertility and covers the grid with land", () => {
  const map = generateMap(SEED);
  const n = map.size * map.size;
  assert.equal(map.layers.height.length, n);
  assert.equal(map.layers.water.length, n);
  assert.equal(map.layers.fertility.length, n);
  let water = 0;
  for (let i = 0; i < n; i++) {
    if (map.layers.water[i]) {
      water += 1;
      assert.equal(map.layers.fertility[i], 0);
    }
  }
  assert.ok(water > 0);
  assert.ok(water < n);
});

test("a map that cannot hold ten homes is rejected", () => {
  assert.throws(
    () => generateMap("too-small", { size: 48, homeRadius: 18, socketCount: 10 }),
    (err) => err instanceof SeedRejected && err.seed === "too-small",
  );
});

test("two seeds are not the same map", () => {
  const a = checksum(generateMap("ashcrown"));
  const b = checksum(generateMap("halcyon"));
  assert.notEqual(a, b);
});
