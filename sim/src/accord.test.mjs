import assert from "node:assert/strict";
import test from "node:test";
import {
  PlacementRejected,
  inAccord,
  keepInside,
  nearestSocket,
  placeHearth,
  placeStake,
} from "./accord.mjs";
import { generateMap } from "./map.mjs";

test("a hearth can only sit on a start socket", () => {
  const map = generateMap("ashcrown");
  const hearth = placeHearth(map, 0);
  assert.equal(hearth.x, map.sockets[0].x);
  assert.equal(hearth.y, map.sockets[0].y);
  assert.equal(hearth.radius, map.rules.homeRadius);
  assert.throws(() => placeHearth(map, 10), PlacementRejected);
  assert.throws(() => placeHearth(map, 1.5), PlacementRejected);
});

test("a stake inside the radius stands and one outside does not", () => {
  const map = generateMap("ashcrown");
  const hearth = placeHearth(map, 4);
  const inside = placeStake(hearth, hearth.x + 4, hearth.y);
  assert.equal(inside.kind, "stake");
  assert.equal(inAccord(hearth, hearth.x, hearth.y), true);
  assert.equal(inAccord(hearth, hearth.x + hearth.radius + 2, hearth.y), false);
  assert.throws(
    () => placeStake(hearth, hearth.x + hearth.radius + 2, hearth.y),
    (err) => err instanceof PlacementRejected && err.message === "outside the hearth",
  );
});

test("moving the hearth drops stakes left outside", () => {
  const map = generateMap("ashcrown");
  const first = placeHearth(map, 0);
  const stakes = [placeStake(first, first.x + 3, first.y)];
  const second = placeHearth(map, 1);
  assert.deepEqual(keepInside(second, stakes), []);
  assert.deepEqual(keepInside(first, stakes), stakes);
});

test("a click counts only when it lands on a socket", () => {
  const map = generateMap("ashcrown");
  const site = map.sockets[2];
  assert.equal(nearestSocket(map, site.x, site.y, 6).id, site.id);
  assert.equal(nearestSocket(map, site.x + 3, site.y, 6).id, site.id);
  assert.equal(nearestSocket(map, 0, 0, 6), null);
});
