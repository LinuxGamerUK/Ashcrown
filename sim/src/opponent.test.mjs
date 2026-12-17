import assert from "node:assert/strict";
import test from "node:test";
import { PlacementRejected } from "./accord.mjs";
import { generateMap } from "./map.mjs";
import { claimHearth, createRival, rivalAtHome, stepRival } from "./opponent.mjs";

test("a held socket cannot be claimed", () => {
  const map = generateMap("ashcrown");
  assert.throws(() => claimHearth(map, 1, [1]), (err) => err instanceof PlacementRejected && err.message === "socket is held");
});

test("the rival is not shown the player, and stays inside their own hearth", () => {
  assert.equal(stepRival.length, 1);
  const map = generateMap("ashcrown");
  let rival = createRival(map, 1);
  let peak = 0;
  for (let i = 0; i < 40; i++) {
    rival = stepRival(rival);
    peak = Math.max(peak, rival.plot.growth);
  }
  assert.equal(rival.person.alive, true);
  assert.equal(rivalAtHome(rival), true);
  assert.equal(peak, 100);
});
