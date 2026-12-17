import assert from "node:assert/strict";
import test from "node:test";
import { placeBuilding } from "./buildings.mjs";
import { createPerson, stepPerson } from "./person.mjs";

const hearth = { socketId: 0, x: 10, y: 10, radius: 16 };
const plot = { x: 14, y: 10, growth: 0 };

test("a shelter and a wall stand only inside the ring, and only one shelter", () => {
  let buildings = placeBuilding(hearth, [], 12, 12, "shelter", plot);
  buildings = placeBuilding(hearth, buildings, 11, 10, "wall", plot);
  assert.equal(buildings.length, 2);
  assert.throws(() => placeBuilding(hearth, buildings, 40, 40, "wall", plot), /outside the hearth/);
  assert.throws(() => placeBuilding(hearth, buildings, 10, 10, "stake", plot), /on the hearth/);
  assert.throws(() => placeBuilding(hearth, buildings, 14, 10, "stake", plot), /on the crop/);
  assert.throws(() => placeBuilding(hearth, buildings, 13, 13, "shelter", plot), /shelter already stands/);
  assert.throws(() => placeBuilding(hearth, buildings, 11, 10, "stake", plot), /occupied/);
});

test("a wall is not a tile the person can stand on", () => {
  const blocks = (x, y) => x === 12 && y === 10;
  let person = createPerson(hearth);
  person.food = 70;
  let field = { x: 14, y: 10, growth: 100 };
  const stood = new Set();
  for (let i = 0; i < 12 && !(person.x === 14 && person.y === 10); i++) {
    ({ person, plot: field } = stepPerson(person, hearth, field, { blocks }));
    stood.add(`${person.x},${person.y}`);
  }
  assert.equal(stood.has("12,10"), false);
  assert.equal(person.x, 14);
  assert.equal(person.y, 10);
});

test("a shelter makes rest come back faster at the hearth", () => {
  let person = createPerson(hearth);
  person.rest = 40;
  person.carrying = true;
  ({ person } = stepPerson(person, hearth, plot, { shelter: true }));
  assert.equal(person.carrying, false);
  assert.equal(person.rest, 43);
});
