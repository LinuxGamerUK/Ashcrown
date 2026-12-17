import assert from "node:assert/strict";
import test from "node:test";
import { placeHearth } from "./accord.mjs";
import { placeBuilding } from "./buildings.mjs";
import { createStalker } from "./beast.mjs";
import { generateMap } from "./map.mjs";
import { createPerson, plotAt, stepPerson } from "./person.mjs";
import { capture, restore, SaveRejected } from "./save.mjs";

function fresh(seed = "ashcrown") {
  const map = generateMap(seed);
  const hearth = placeHearth(map, 0);
  const plot = plotAt(map, hearth, 24);
  let buildings = [];
  buildings = placeBuilding(hearth, buildings, hearth.x + 2, hearth.y, "wall", plot);
  return {
    map,
    seed: map.seed,
    hearth,
    buildings,
    person: createPerson(hearth),
    plot,
    beast: createStalker(map, hearth),
    order: { x: hearth.x + 20, y: hearth.y },
  };
}

test("a snapshot is data, and the next tick matches", () => {
  const state = fresh();
  const snap = JSON.parse(JSON.stringify(capture(state)));
  const back = restore(state.map, snap);
  const site = { blocks: () => false, shelter: false, order: state.order };
  const live = stepPerson(state.person, state.hearth, state.plot, site);
  const loaded = stepPerson(back.person, back.hearth, back.plot, { ...site, order: back.order });
  assert.deepEqual(loaded.person, live.person);
  assert.deepEqual(loaded.plot, live.plot);
  assert.deepEqual(loaded.order, live.order);
  assert.equal(back.buildings.length, 1);
  assert.equal(back.buildings[0].kind, "wall");
});

test("a snapshot for another map is refused", () => {
  const state = fresh();
  const other = generateMap("other-ground");
  assert.throws(() => restore(other, capture(state)), SaveRejected);
});

test("a building outside the hearth is refused", () => {
  const state = fresh();
  const snap = capture(state);
  snap.buildings.push({ x: 0, y: 0, kind: "stake" });
  assert.throws(() => restore(state.map, snap), (err) => err instanceof SaveRejected && err.message === "outside the hearth");
});

test("a person off the map is refused", () => {
  const state = fresh();
  const snap = capture(state);
  snap.person.x = -1;
  assert.throws(() => restore(state.map, snap), SaveRejected);
});
