import assert from "node:assert/strict";
import test from "node:test";
import { inAccord, placeHearth } from "./accord.mjs";
import { generateMap } from "./map.mjs";
import { createPerson, stepPerson, supplyAt } from "./person.mjs";

test("hunger kills at the hearth when there is nothing to haul", () => {
  const hearth = { socketId: 0, x: 10, y: 10, radius: 16 };
  let person = createPerson(hearth);
  let supply = { x: 12, y: 10, meals: 0 };
  let guard = 0;
  while (person.alive && guard < 120) {
    ({ person, supply } = stepPerson(person, hearth, supply));
    guard += 1;
  }
  assert.equal(person.alive, false);
  assert.equal(person.cause, "food");
  assert.equal(person.x, hearth.x);
  assert.equal(person.y, hearth.y);
});

test("a haul restores food and spends a meal", () => {
  const hearth = { socketId: 0, x: 10, y: 10, radius: 16 };
  let person = createPerson(hearth);
  person.food = 70;
  let supply = { x: 14, y: 10, meals: 1 };
  let guard = 0;
  while (supply.meals === 1 && guard < 30) {
    ({ person, supply } = stepPerson(person, hearth, supply));
    guard += 1;
  }
  assert.equal(supply.meals, 0);
  assert.equal(person.carrying, true);
  while (person.carrying && guard < 60) {
    ({ person, supply } = stepPerson(person, hearth, supply));
    guard += 1;
  }
  assert.equal(person.carrying, false);
  assert.ok(person.food > 70);
  assert.equal(person.alive, true);
});

test("rest falls on the walk and recovers at the hearth", () => {
  const hearth = { socketId: 0, x: 10, y: 10, radius: 16 };
  let person = createPerson(hearth);
  person.rest = 50;
  person.food = 70;
  const supply = { x: 16, y: 10, meals: 1 };
  ({ person } = stepPerson(person, hearth, supply));
  assert.equal(person.rest, 49);
  person = { ...person, carrying: true, x: 10, y: 10, rest: 40, food: 40 };
  ({ person } = stepPerson(person, hearth, { ...supply, meals: 0 }));
  assert.equal(person.carrying, false);
  assert.equal(person.rest, 42);
});

test("cold kills with no enemy", () => {
  const map = generateMap("ashcrown");
  const hearth = placeHearth(map, 0);
  let person = createPerson(hearth);
  person.x = 0;
  person.y = 0;
  assert.equal(inAccord(hearth, 0, 0), false);
  let supply = supplyAt(map, hearth, 0);
  let guard = 0;
  while (person.alive && guard < 80) {
    ({ person, supply } = stepPerson(person, hearth, supply));
    guard += 1;
  }
  assert.equal(person.alive, false);
  assert.equal(person.cause, "warmth");
});
